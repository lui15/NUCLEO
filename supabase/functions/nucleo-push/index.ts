// Núcleo · avisos al móvil (Web Push).
// - La base de datos la llama (con un secreto del vault) cuando llega un informe, una propuesta o una tarea hecha.
// - El móvil la llama con la sesión de Luis para pedir la clave pública o mandarse un aviso de prueba.
// Las claves VAPID se generan aquí la primera vez y se guardan en el vault de Supabase.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGENES = ["https://nucleopro.netlify.app", "https://nucleo.armamuebles.es", "http://127.0.0.1:8771", "http://localhost:8771"];
const URL_APP = "https://nucleo.armamuebles.es";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return { "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0], "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}
const json = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });

async function claves() {
  let { data } = await admin.rpc("cos_push_claves");
  if (!data?.publica) {
    const k = webpush.generateVAPIDKeys();
    await admin.rpc("cos_push_guardar_claves", { publica: k.publicKey, privada: k.privateKey });
    ({ data } = await admin.rpc("cos_push_claves"));
  }
  return data as { publica: string; privada: string; secreto: string };
}

async function enviar(k: { publica: string; privada: string }, aviso: { titulo: string; cuerpo: string; url: string; etiqueta: string }) {
  webpush.setVapidDetails("mailto:avisos@armamuebles.es", k.publica, k.privada);
  const { data: subs } = await admin.from("cos_push").select("id,endpoint,p256dh,auth");
  let ok = 0;
  await Promise.all((subs || []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(aviso), { TTL: 86400, urgency: "normal" });
      ok++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) await admin.from("cos_push").delete().eq("id", s.id); // suscripción caducada
    }
  }));
  return { enviados: ok, suscripciones: subs?.length || 0 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, 405, { error: "Método no permitido" });
  const k = await claves();
  let body: Record<string, string> = {};
  try { body = await req.json(); } catch { /* vacío */ }

  // 1) Llamada desde la base de datos
  const sec = req.headers.get("x-nucleo-secreto");
  if (sec) {
    if (sec !== k.secreto) return json(req, 401, { error: "No autorizado" });
    return json(req, 200, await enviar(k, { titulo: String(body.titulo || "Núcleo").slice(0, 120), cuerpo: String(body.cuerpo || "").slice(0, 300), url: URL_APP + String(body.url || "/"), etiqueta: String(body.etiqueta || "nucleo").slice(0, 60) }));
  }

  // 2) Llamada desde el móvil de Luis
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return json(req, 401, { error: "Sesión no válida" });
  const { data: esDueno } = await sb.rpc("es_dueno_finanzas");
  if (!esDueno) return json(req, 403, { error: "Solo Luis" });
  if (body.accion === "clave") return json(req, 200, { publica: k.publica });
  if (body.accion === "prueba") return json(req, 200, await enviar(k, { titulo: "🔔 Núcleo", cuerpo: "Los avisos del móvil funcionan.", url: URL_APP + "/#avisos", etiqueta: "prueba" }));
  return json(req, 400, { error: "Acción no válida" });
});
