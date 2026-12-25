// =====================================================================
// whatsapp-webhook — Recibe de Meta el estado de los mensajes enviados
// ---------------------------------------------------------------------
// GET  : verificación del webhook (hub.mode / hub.verify_token / hub.challenge)
// POST : estados sent / delivered / read / failed → notification_log
//        La firma X-Hub-Signature-256 se comprueba con WHATSAPP_APP_SECRET.
//
// Secretos:
//   WHATSAPP_VERIFY_TOKEN  texto que eliges tú y pegas también en Meta
//   WHATSAPP_APP_SECRET    "Clave secreta de la app" (Meta → Configuración básica)
//
// Se despliega con verify_jwt = false (Meta no manda JWT; la protege la firma).
// =====================================================================
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const text = (body: string, status = 200) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain" } });

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function validSignature(raw: string, header: string | null, secret: string): Promise<boolean> {
  if (!header?.startsWith("sha256=") || !secret) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const hex = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  return safeEqual(hex, header.slice(7).toLowerCase());
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);

  // ---------- Verificación inicial desde el panel de Meta ----------
  if (req.method === "GET") {
    const verify = Deno.env.get("WHATSAPP_VERIFY_TOKEN") ?? "";
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token") ?? "";
    const challenge = url.searchParams.get("hub.challenge") ?? "";
    if (mode === "subscribe" && verify && safeEqual(token, verify)) return text(challenge);
    return text("Forbidden", 403);
  }

  if (req.method !== "POST") return text("Method not allowed", 405);

  const raw = await req.text();
  const ok = await validSignature(raw, req.headers.get("x-hub-signature-256"), Deno.env.get("WHATSAPP_APP_SECRET") ?? "");
  if (!ok) return text("Invalid signature", 401);

  let payload: any;
  try {
    payload = JSON.parse(raw);
  } catch {
    return text("Bad JSON", 400);
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  let updated = 0;
  for (const entry of payload?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      for (const s of change?.value?.statuses ?? []) {
        if (!s?.id || !s?.status) continue;
        const err = s.errors?.[0];
        const at = s.timestamp ? new Date(Number(s.timestamp) * 1000).toISOString() : new Date().toISOString();
        const { data } = await admin.rpc("whatsapp_status_update", {
          p_wamid: s.id,
          p_status: String(s.status),
          p_at: at,
          p_error_code: err?.code != null ? String(err.code) : null,
          p_error: err ? [err.title, err.message, err.error_data?.details].filter(Boolean).join(" · ") : null,
        });
        if (data === true) updated++;
      }
    }
  }

  // Meta reintenta si no recibe 200: respondemos siempre 200 tras validar la firma
  return new Response(JSON.stringify({ updated }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
