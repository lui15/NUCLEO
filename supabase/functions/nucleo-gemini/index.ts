// Núcleo · voz en directo con Gemini Live.
// Devuelve a Luis (y solo a Luis) un token efímero de un solo uso para abrir la conversación desde el navegador.
// La clave GEMINI_API_KEY vive solo en los secretos de Supabase; el navegador nunca la ve.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const MODELO = "gemini-3.8-live";
const ORIGENES = ["https://nucleopro.netlify.app", "http://127.0.0.1:8770", "http://localhost:8770", "https://localhost"];

function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return { "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0], "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}
const json = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, 405, { error: "Método no permitido" });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return json(req, 401, { error: "Sesión no válida" });
  const { data: dueno } = await sb.rpc("es_dueno_finanzas");
  if (!dueno) return json(req, 403, { error: "Solo Luis" });

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json(req, 503, { error: "Falta la clave de Gemini: guarda GEMINI_API_KEY en los secretos de Supabase." });

  const ahora = Date.now();
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens", {
    method: "POST",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      uses: 3, // la conexión inicial y hasta 2 reconexiones (cada ~10 min) con reanudación de sesión
      expireTime: new Date(ahora + 35 * 60 * 1000).toISOString(),
      newSessionExpireTime: new Date(ahora + 2 * 60 * 1000).toISOString(),
      // En REST la restricción se llama bidiGenerateContentSetup (el SDK la llama liveConnectConstraints).
      // Solo se fija el modelo; la voz, las instrucciones y las herramientas las pone el panel al conectar.
      bidiGenerateContentSetup: { model: `models/${MODELO}` },
      // Sin fieldMask Google bloquea TODA la configuración y descarta la del panel; así solo se bloquea el modelo.
      fieldMask: "model",
    }),
  });
  const t = await r.text();
  if (!r.ok) return json(req, 502, { error: `Gemini ${r.status}: ${t.slice(0, 400)}` });
  let d: { name?: string } = {};
  try { d = JSON.parse(t); } catch { /* */ }
  if (!d.name) return json(req, 502, { error: "Gemini no devolvió el token." });
  return json(req, 200, { token: d.name, modelo: MODELO });
});
