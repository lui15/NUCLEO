// =====================================================================
// solicitudes — Núcleo lee las «Solicitudes de clientes» de las webs SIN un segundo login.
//
// Por qué: las solicitudes viven en otro proyecto de Supabase (GESTION-TRABAJO, obdetimymgchgqnlxbew)
// con su propio usuario. La sesión de Luis en Tramo no vale allí. Esta función hace de puente:
//   1. Recibe la sesión de Tramo (cabecera Authorization) y comprueba que es Luis:
//      perfil con role = 'admin', activo, sin borrar, y además en fin_duenos (igual que anuncios y banco).
//   2. Con la clave de servicio de la base de solicitudes (SECRETO, nunca en el código) lee o cambia
//      la tabla public.requests y devuelve lo mismo que la app leía antes desde `sol`.
//
// Secretos (Supabase → proyecto Tramo → Edge Functions → Secrets), los pone Luis:
//   SOL_URL           https://obdetimymgchgqnlxbew.supabase.co
//   SOL_SERVICE_KEY   clave secreta (service_role o sb_secret_…) del proyecto de las solicitudes
// Ya existen solos: SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY (los de Tramo).
//
// POST { accion: "listar" }                       → { ok, requests: [...] }
// POST { accion: "revisar", id, si = true }       → { ok, reviewed_at }   (marca o desmarca como revisada)
// POST { accion: "borrar", id }                   → { ok }
// Sin sesión válida de Luis no devuelve nada. No es pública.
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";

// Panel web (Netlify), panel local, y la app Android (Capacitor con androidScheme "https" → https://localhost).
// capacitor://localhost es el origen de Capacitor en iPhone; se deja por si algún día hay app de iOS.
const ORIGENES = [
  "https://nucleopro.netlify.app",
  "http://127.0.0.1:8770",
  "http://localhost:8770",
  "https://localhost",
  "capacitor://localhost",
];
const COLUMNAS = "id,source,name,phone,email,service,description,details,created_at,reviewed_at";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const tramo = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ORIGENES.includes(origin) ? origin : ORIGENES[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}
const json = (o: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Cliente de la base de solicitudes, solo si están los secretos
function clienteSol() {
  const url = (Deno.env.get("SOL_URL") ?? "").trim();
  const clave = (Deno.env.get("SOL_SERVICE_KEY") ?? "").trim();
  if (url.replace(/\/$/, "") !== "https://obdetimymgchgqnlxbew.supabase.co" || !clave) return null;
  return createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}

// ¿La sesión es de Luis? (admin + dueño). Devuelve el id o null.
async function esLuis(req: Request): Promise<string | null> {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const { data: u, error } = await tramo.auth.getUser(token);
  if (error || !u?.user) return null;
  const [{ data: p }, { data: d }] = await Promise.all([
    tramo.from("profiles").select("role,is_active,deleted_at").eq("id", u.user.id).maybeSingle(),
    tramo.from("fin_duenos").select("user_id").eq("user_id", u.user.id).maybeSingle(),
  ]);
  if (!p || p.role !== "admin" || p.is_active === false || p.deleted_at || !d) return null;
  return u.user.id;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Solo POST" }, 405, origin);

  if (!(await esLuis(req))) return json({ error: "Solo el dueño puede ver las solicitudes" }, 403, origin);

  const sol = clienteSol();
  // falta: true → la app sabe que la función existe pero aún no tiene los secretos, y sigue con el login de antes
  if (!sol) return json({ error: "Faltan los secretos SOL_URL y SOL_SERVICE_KEY", falta: true }, 503, origin);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* vacío = listar */ }
  const accion = String(body.accion ?? "listar");
  const id = String(body.id ?? "");

  try {
    if (accion === "listar") {
      const requests = [];
      for (let i = 0; ; i += 250) {
        const { data, error } = await sol.from("requests").select(COLUMNAS).order("created_at", { ascending: false }).order("id").range(i, i + 249);
        if (error) throw error;
        requests.push(...(data ?? []));
        if (!data || data.length < 250) break;
      }
      return json({ ok: true, requests }, 200, origin);
    }
    if (accion === "revisar") {
      if (!UUID.test(id)) return json({ error: "Solicitud no válida" }, 400, origin);
      const reviewed_at = body.si === false ? null : new Date().toISOString();
      const { error } = await sol.from("requests").update({ reviewed_at }).eq("id", id);
      if (error) throw error;
      return json({ ok: true, reviewed_at }, 200, origin);
    }
    if (accion === "borrar") {
      if (!UUID.test(id)) return json({ error: "Solicitud no válida" }, 400, origin);
      const { error } = await sol.from("requests").delete().eq("id", id);
      if (error) throw error;
      return json({ ok: true }, 200, origin);
    }
    return json({ error: "Acción desconocida" }, 400, origin);
  } catch (e) {
    console.error("Falló una operación del puente de Solicitudes.");
    return json({ error: "No se pudo completar la consulta." }, 502, origin);
  }
});
