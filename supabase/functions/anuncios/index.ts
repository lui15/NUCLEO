// =====================================================================
// anuncios — Trae de Windsor.ai las cifras de Google Ads y Meta Ads y las guarda en cos_anuncios.
// SOLO LECTURA: no crea, cambia ni paga anuncios.
//
// Secreto (Supabase → Edge Functions → Secrets), lo pones tú:
//   WINDSOR_API_KEY   tu clave de API de Windsor.ai (onboard.windsor.ai → API key)
// Ya existen: SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.
//
// POST con la sesión del dueño (es_dueno_finanzas). Trae desde el día 1 del mes pasado hasta hoy.
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGENES = ["https://nucleopro.netlify.app", "http://127.0.0.1:8770", "http://localhost:8770"];
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

// Cuentas conectadas en Windsor y a qué negocio pertenece cada una
const CUENTAS = [
  { plataforma: "google", conector: "google_ads", cuenta_id: "6532732064", negocio: "armamuebles", nombre: "ArmaMuebles" },
  { plataforma: "google", conector: "google_ads", cuenta_id: "8052213652", negocio: "mudanzas360", nombre: "Mudanzas360" },
  { plataforma: "google", conector: "google_ads", cuenta_id: "5523386862", negocio: "obralocal", nombre: "ObraLocal Madrid" },
  { plataforma: "meta", conector: "facebook", cuenta_id: "1042514743675418", negocio: null, nombre: "Tu cuenta de Meta" },
];
const CAMPOS: Record<string, string> = {
  google_ads: "date,account_id,campaign_id,campaign,campaign_status,spend,clicks,impressions,conversions",
  facebook: "date,account_id,campaign_id,campaign,campaign_status,spend,clicks,impressions,actions_lead",
};

function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ORIGENES.includes(origin) ? origin : ORIGENES[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}
const json = (o: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
const soloDigitos = (s: unknown) => String(s ?? "").replace(/\D/g, "");
const num = (v: unknown) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };

async function windsor(conector: string, desde: string, hasta: string, clave: string) {
  const u = new URL(`https://connectors.windsor.ai/${conector}`);
  u.searchParams.set("api_key", clave);
  u.searchParams.set("date_from", desde);
  u.searchParams.set("date_to", hasta);
  u.searchParams.set("fields", CAMPOS[conector]);
  const r = await fetch(u);
  if (!r.ok) throw new Error(`Windsor respondió ${r.status} para ${conector}`);
  const j = await r.json();
  return (j?.data ?? []) as Record<string, unknown>[];
}

async function sincronizar() {
  const clave = (Deno.env.get("WINDSOR_API_KEY") ?? "").trim();
  if (!clave) throw new Error("Falta el secreto WINDSOR_API_KEY");
  const hoy = new Date(), hasta = hoy.toISOString().slice(0, 10);
  const desde = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - 1, 1)).toISOString().slice(0, 10);
  const resumen: { plataforma: string; filas: number; error: string | null }[] = [];
  for (const conector of ["google_ads", "facebook"]) {
    const cuentas = CUENTAS.filter((c) => c.conector === conector);
    let error: string | null = null, filas = 0;
    try {
      const datos = await windsor(conector, desde, hasta, clave);
      const porCuenta = new Map(cuentas.map((c) => [c.cuenta_id, c]));
      const rows = datos.map((d) => {
        const c = porCuenta.get(soloDigitos(d.account_id)); if (!c || !d.campaign_id || !d.date) return null;
        return { plataforma: c.plataforma, campana_id: String(d.campaign_id), fecha: String(d.date).slice(0, 10), cuenta_id: c.cuenta_id, negocio: c.negocio,
          campana: String(d.campaign ?? "Sin nombre"), estado: d.campaign_status ? String(d.campaign_status).toUpperCase() : null,
          gasto: num(d.spend), clics: Math.round(num(d.clicks)), impresiones: Math.round(num(d.impressions)),
          contactos: num(conector === "facebook" ? d.actions_lead : d.conversions), actualizado: new Date().toISOString() };
      }).filter(Boolean);
      for (let i = 0; i < rows.length; i += 500) {
        const { error: e } = await admin.from("cos_anuncios").upsert(rows.slice(i, i + 500), { onConflict: "plataforma,campana_id,fecha" });
        if (e) throw e;
      }
      filas = rows.length;
    } catch (e) { error = e instanceof Error ? e.message : String(e); }
    await admin.from("cos_anuncios_cuentas").upsert(cuentas.map((c) => ({ plataforma: c.plataforma, cuenta_id: c.cuenta_id, negocio: c.negocio, nombre: c.nombre, ultima_sync: new Date().toISOString(), ultimo_error: error })), { onConflict: "plataforma,cuenta_id" });
    resumen.push({ plataforma: conector === "facebook" ? "meta" : "google", filas, error });
  }
  return resumen;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Solo POST" }, 405, origin);
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u, error: eu } = await admin.auth.getUser(token);
  if (eu || !u?.user) return json({ error: "Sin sesión" }, 401, origin);
  const { data: dueno } = await admin.from("fin_duenos").select("user_id").eq("user_id", u.user.id).maybeSingle();
  if (!dueno) return json({ error: "Solo el dueño" }, 403, origin);
  try { return json({ ok: true, resumen: await sincronizar() }, 200, origin); }
  catch (e) { return json({ error: e instanceof Error ? e.message : String(e) }, 500, origin); }
});
