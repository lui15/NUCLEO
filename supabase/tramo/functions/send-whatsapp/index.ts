// =====================================================================
// send-whatsapp — Envía avisos de Tramo por WhatsApp Business Cloud API
// ---------------------------------------------------------------------
// La llama la base de datos (enqueue_whatsapp y el reintento de pg_cron)
// con la cabecera x-webhook-secret = WEBHOOK_SECRET.
//   { "log_id": "<uuid>" }        envía ese registro de notification_log
//   { "process_queue": true }     envía todo lo pendiente (máx. 20)
//
// Secretos (Edge Functions → Secrets):
//   WEBHOOK_SECRET            (ya existe, el mismo que usa send-push)
//   WHATSAPP_TOKEN            token permanente de un usuario del sistema de Meta
//   WHATSAPP_PHONE_NUMBER_ID  identificador del número en WhatsApp Manager
//   WHATSAPP_API_VERSION      opcional, por defecto v23.0
//
// Se despliega con verify_jwt = false (la protege el secreto).
// =====================================================================
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { fail, json, preflight } from "../_shared/http.ts";

interface LogRow {
  id: string;
  template_name: string;
  language_code: string;
  to_phone: string;
  variables: string[];
  attempts: number;
  max_attempts: number;
}

interface SendResult {
  ok: boolean;
  wamid?: string;
  retry: boolean;
  code?: string;
  message?: string;
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Errores de Meta que merece la pena reintentar más tarde
// https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes
const RETRY_CODES = new Set([
  "1", "2", "4", "17", "341", "80007", // temporales o límite de la API
  "130429", // límite de envío del número
  "131000", // error desconocido
  "131016", // servicio no disponible
  "131056", // demasiados mensajes al mismo número
  "133004", // servidor no disponible
]);

async function sendTemplate(row: LogRow, cfg: { token: string; phoneId: string; version: string }): Promise<SendResult> {
  const vars = Array.isArray(row.variables) ? row.variables : [];
  let res: Response;
  try {
    res = await fetch(`https://graph.facebook.com/${cfg.version}/${cfg.phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: row.to_phone.replace(/^\+/, ""),
        type: "template",
        template: {
          name: row.template_name,
          language: { code: row.language_code },
          components: vars.length
            ? [{ type: "body", parameters: vars.map((text) => ({ type: "text", text: String(text) })) }]
            : [],
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    return { ok: false, retry: true, code: "network", message: String((e as Error).message ?? e) };
  }

  const data = await res.json().catch(() => ({}));
  if (res.ok && data?.messages?.[0]?.id) {
    return { ok: true, wamid: data.messages[0].id, retry: false };
  }

  const err = data?.error ?? {};
  const code = String(err.code ?? res.status);
  const message = [err.message, err.error_data?.details].filter(Boolean).join(" · ") || `HTTP ${res.status}`;
  const retry = res.status === 429 || res.status >= 500 || RETRY_CODES.has(code);
  return { ok: false, retry, code, message };
}

Deno.serve(async (req: Request) => {
  const early = preflight(req);
  if (early) return early;

  const expected = Deno.env.get("WEBHOOK_SECRET") ?? "";
  const received = req.headers.get("x-webhook-secret") ?? "";
  if (!expected || !safeEqual(expected, received)) return fail("No autorizado", 401);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const body = await req.json().catch(() => ({}));
  const logId = typeof body.log_id === "string" ? body.log_id : null;
  if (!logId && body.process_queue !== true) return fail("log_id o process_queue requerido");

  const cfg = {
    token: Deno.env.get("WHATSAPP_TOKEN") ?? "",
    phoneId: Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") ?? "",
    version: Deno.env.get("WHATSAPP_API_VERSION") || "v23.0",
  };

  const { data: rows, error } = await admin.rpc("claim_whatsapp", { p_log: logId, p_limit: 20 });
  if (error) return fail(`No se pudo leer la cola: ${error.message}`, 500);
  const list = (rows ?? []) as LogRow[];

  let sent = 0, failed = 0, retried = 0;
  for (const row of list) {
    const r: SendResult = !cfg.token || !cfg.phoneId
      ? { ok: false, retry: true, code: "config", message: "Faltan WHATSAPP_TOKEN o WHATSAPP_PHONE_NUMBER_ID" }
      : await sendTemplate(row, cfg);

    await admin.rpc("finish_whatsapp", {
      p_log: row.id,
      p_ok: r.ok,
      p_wamid: r.wamid ?? null,
      p_retry: r.retry,
      p_error_code: r.code ?? null,
      p_error: r.message ?? null,
    });

    if (r.ok) sent++;
    else if (r.retry && row.attempts < row.max_attempts) retried++;
    else failed++;
  }

  return json({ processed: list.length, sent, retried, failed });
});
