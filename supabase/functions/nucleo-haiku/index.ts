// Tramo · NOCA con Claude Haiku (móvil y panel).
// La clave vive solo en los secretos de Supabase (ANTHROPIC_API_KEY). Solo la usa Luis y con un tope de gasto al mes.
// Las herramientas NO se ejecutan aquí: Haiku las pide y la app las hace con la sesión de Luis.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const MODELO = "claude-haiku-5-5";
const TOPE_MES = 2; // dólares al mes desde la app; la laptop lleva su propia cuenta (3). Entre las dos, los 5 que aprobó Luis.
const ORIGENES = ["https://nucleopro.netlify.app", "https://localhost", "http://127.0.0.1:8770", "http://localhost:8770"];
const MAX_BODY = 900_000, MAX_MENSAJES = 120;

function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return { "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0], "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}
const json = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });

// Dólares de una respuesta. Haiku cuesta cinco veces más si se le mandan de golpe más de 100.000 fichas.
function coste(u: Anthropic.Beta.BetaUsage) {
  const nuevo = u.input_tokens || 0, guarda = u.cache_creation_input_tokens || 0, lee = u.cache_read_input_tokens || 0;
  return ((nuevo + guarda + lee > 100_000 ? 5 : 1) * (nuevo * 0.1 + guarda * 0.125 + lee * 0.01 + (u.output_tokens || 0) * 0.5)) / 1e6;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, 405, { error: "Método no permitido" });

  const url = Deno.env.get("SUPABASE_URL")!;
  const sb = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return json(req, 401, { error: "Sesión no válida" });
  const { data: dueno } = await sb.rpc("es_dueno_finanzas");
  if (!dueno) return json(req, 403, { error: "Solo Luis" });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json(req, 413, { error: "La conversación es demasiado larga. Empieza una nueva." });
  // deno-lint-ignore no-explicit-any
  let b: any;
  try { b = JSON.parse(raw); } catch { return json(req, 400, { error: "Petición no válida" }); }

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json(req, 503, { error: "Falta poner la clave de Haiku en Supabase." });

  // Lo gastado se apunta en cos_config, que solo se lee desde el servidor.
  const caja = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const fila = "haiku_gasto_" + new Date().toISOString().slice(0, 7);
  const gastado = async () => {
    const { data, error } = await caja.from("cos_config").select("valor").eq("clave", fila).maybeSingle();
    if (error) throw new Error("cuenta");
    return Number(data?.valor) || 0;
  };
  let antes: number;
  try { antes = await gastado(); } catch { return json(req, 503, { error: "No puedo mirar lo gastado. Inténtalo otra vez." }); }
  if (b.estado === true) return json(req, 200, { clave: true, modelo: MODELO, gastado: antes, tope: TOPE_MES });
  if (antes >= TOPE_MES) return json(req, 402, { error: `Se ha llegado al tope de ${TOPE_MES} $ de este mes.` });

  if (!Array.isArray(b.messages) || !b.messages.length || b.messages.length > MAX_MENSAJES || b.messages[0]?.role !== "user" || typeof b.system !== "string" || !Array.isArray(b.tools) || b.tools.length > 80) return json(req, 400, { error: "Conversación no válida. Empieza una nueva." });

  const client = new Anthropic({ apiKey: key, timeout: 60_000, maxRetries: 2 });
  try {
    const r = await client.beta.messages.create({
      model: MODELO,
      max_tokens: 4000,
      thinking: { type: "disabled" }, // contesta antes: aquí se habla
      output_config: { effort: "low" },
      cache_control: { type: "ephemeral" },
      system: [{ type: "text", text: b.system, cache_control: { type: "ephemeral" } }],
      tools: b.tools,
      messages: b.messages,
    });
    const { error } = await caja.from("cos_config").upsert({ clave: fila, valor: String((await gastado().catch(() => antes)) + coste(r.usage)) }, { onConflict: "clave" });
    if (error) console.error("no se ha apuntado el gasto", error.message);
    return json(req, 200, { content: r.content, stop_reason: r.stop_reason });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return json(req, 502, { error: "La clave de Haiku no vale." });
    if (e instanceof Anthropic.RateLimitError) return json(req, 429, { error: "Haiku está saturado. Espera un momento." });
    if (e instanceof Anthropic.BadRequestError) {
      if (/credit balance/i.test(e.message)) return json(req, 402, { error: "Se ha acabado el saldo de Haiku. Hay que recargarlo en platform.claude.com." });
      console.error(e.message);
      return json(req, 400, { error: "Haiku no ha aceptado la petición." });
    }
    if (e instanceof Anthropic.APIError) return json(req, 502, { error: "Haiku no contesta ahora. Inténtalo otra vez." });
    console.error(e);
    return json(req, 500, { error: "Ha fallado la conexión con Haiku." });
  }
});
