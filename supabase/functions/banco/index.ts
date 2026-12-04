// =====================================================================
// banco — Conexión de SOLO LECTURA con tus bancos a través de Enable Banking (PSD2).
//
// Secretos (Supabase → Edge Functions → Secrets), los pones tú:
//   ENABLEBANKING_APP_ID       id de tu aplicación en enablebanking.com
//   ENABLEBANKING_PRIVATE_KEY  contenido del archivo .pem que te descargó Enable Banking
// Ya existen en el proyecto: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y WEBHOOK_SECRET
// (este último lo usa la tarea programada para sincronizar sola).
//
// Se despliega con verify_jwt = false porque el banco vuelve aquí sin sesión (GET ?code&state).
// Cada petición se protege así:
//   · GET  ?code&state → solo si "state" lo creó antes el dueño (caduca en 30 min)
//   · POST con sesión del dueño (comprobada con es_dueno_finanzas)
//   · POST con x-webhook-secret = WEBHOOK_SECRET (la tarea programada)
// Nunca ve tu usuario ni tu contraseña del banco: eso se escribe en la página del banco.
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";

const EB = "https://api.enablebanking.com";
const URL_FN = `${Deno.env.get("SUPABASE_URL")}/functions/v1/banco`;
const ORIGENES = ["https://nucleopro.netlify.app", "http://127.0.0.1:8770", "http://localhost:8770"];
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ORIGENES.includes(origin) ? origin : ORIGENES[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    Vary: "Origin",
  };
}
const json = (o: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

// ---------- firma JWT (RS256) ----------
const b64url = (b: Uint8Array) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const derLen = (n: number) => { if (n < 128) return [n]; const b: number[] = []; while (n > 0) { b.unshift(n & 255); n >>= 8; } return [0x80 | b.length, ...b]; };
const tlv = (tag: number, c: Uint8Array) => new Uint8Array([tag, ...derLen(c.length), ...c]);
function pkcs1aPkcs8(p1: Uint8Array) {
  const alg = [0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00];
  return tlv(0x30, new Uint8Array([0x02, 0x01, 0x00, ...alg, ...tlv(0x04, p1)]));
}
let clave: CryptoKey | null = null;
async function claveRSA() {
  if (clave) return clave;
  let pem = (Deno.env.get("ENABLEBANKING_PRIVATE_KEY") ?? "").replace(/\\n/g, "\n").trim();
  if (!pem) throw new Falta("Falta el secreto ENABLEBANKING_PRIVATE_KEY");
  if (!pem.includes("BEGIN")) { try { const d = atob(pem.replace(/\s+/g, "")); if (d.includes("BEGIN")) pem = d; } catch { /* no era base64 del archivo */ } }
  const pkcs1 = /BEGIN RSA PRIVATE KEY/.test(pem);
  const body = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  let der: Uint8Array;
  try { der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0)); } catch { throw new Falta("ENABLEBANKING_PRIVATE_KEY no parece un archivo .pem válido"); }
  if (pkcs1) der = pkcs1aPkcs8(der);
  try { clave = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]); }
  catch { throw new Falta("No pude leer la clave privada (ENABLEBANKING_PRIVATE_KEY)"); }
  return clave;
}
async function jwt() {
  const kid = (Deno.env.get("ENABLEBANKING_APP_ID") ?? "").trim();
  if (!kid) throw new Falta("Falta el secreto ENABLEBANKING_APP_ID");
  const now = Math.floor(Date.now() / 1000);
  const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const data = `${enc({ typ: "JWT", alg: "RS256", kid })}.${enc({ iss: "enablebanking.com", aud: "api.enablebanking.com", iat: now, exp: now + 3600 })}`;
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", await claveRSA(), new TextEncoder().encode(data)));
  return `${data}.${b64url(sig)}`;
}
class Falta extends Error {}
class ErrEB extends Error { constructor(public status: number, public cuerpo: Record<string, unknown>) { super(String(cuerpo?.message ?? cuerpo?.error ?? `Enable Banking respondió ${status}`)); } }
async function eb(path: string, init: RequestInit = {}) {
  const r = await fetch(EB + path, { ...init, headers: { Authorization: `Bearer ${await jwt()}`, "Content-Type": "application/json", Accept: "application/json", ...(init.headers ?? {}) } });
  const txt = await r.text();
  let j: Record<string, unknown>; try { j = JSON.parse(txt); } catch { j = { message: txt.slice(0, 300) }; }
  if (!r.ok) throw new ErrEB(r.status, j);
  return j as any;
}

// ---------- sincronizar ----------
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((x) => x.toString(16).padStart(2, "0")).join("");
const ymd = (d: Date) => d.toISOString().slice(0, 10);
async function sincronizar(conexionId?: string) {
  let q = admin.from("fin_banco_conexiones").select("*").eq("estado", "activa");
  if (conexionId) q = admin.from("fin_banco_conexiones").select("*").eq("id", conexionId);
  const { data: cons, error } = await q;
  if (error) throw error;
  const resumen: Record<string, unknown>[] = [];
  for (const c of cons ?? []) {
    const { data: ses } = await admin.from("fin_banco_sesiones").select("session_id").eq("conexion_id", c.id).maybeSingle();
    if (!ses) { await admin.from("fin_banco_conexiones").update({ estado: "error", ultimo_error: "Falta la sesión: vuelve a conectar" }).eq("id", c.id); continue; }
    if (c.valid_until && new Date(c.valid_until) < new Date()) { await admin.from("fin_banco_conexiones").update({ estado: "caducada", ultimo_error: "El permiso del banco caducó: vuelve a conectar" }).eq("id", c.id); continue; }
    const primera = !c.ultima_sync;
    const nuevos: string[] = [];
    const cuentas = Array.isArray(c.cuentas) ? c.cuentas : [];
    let fallo: string | null = null;
    for (const cu of cuentas) {
      try {
        const { data: ult } = await admin.from("fin_banco_movs").select("fecha").eq("cuenta_uid", cu.uid).order("fecha", { ascending: false }).limit(1).maybeSingle();
        const desde = ult ? new Date(new Date(ult.fecha).getTime() - 5 * 864e5) : new Date(Date.now() - 89 * 864e5);
        let key: string | null = null, paginas = 0;
        const filas: Record<string, unknown>[] = [];
        do {
          const p = new URLSearchParams({ date_from: ymd(desde) }); if (key) p.set("continuation_key", key);
          const r = await eb(`/accounts/${encodeURIComponent(cu.uid)}/transactions?${p}`);
          for (const t of (r.transactions ?? []) as any[]) {
            if (t.status && t.status !== "BOOK") continue; // los pendientes cambian: solo apunto los ya cargados
            const amt = Number(t.transaction_amount?.amount ?? 0); if (!amt) continue;
            const sale = t.credit_debit_indicator === "DBIT";
            const fecha = t.booking_date ?? t.value_date ?? t.transaction_date; if (!fecha) continue;
            const contra = (sale ? t.creditor?.name : t.debtor?.name) ?? null;
            const concepto = [...(Array.isArray(t.remittance_information) ? t.remittance_information : []), t.note].filter(Boolean).join(" ").trim() || t.bank_transaction_code?.description || null;
            const id = await sha(`${cu.uid}|${t.entry_reference ?? [fecha, amt, t.credit_debit_indicator, concepto, contra, t.balance_after_transaction?.amount].join("|")}`);
            filas.push({ id, conexion_id: c.id, banco: c.aspsp, cuenta_uid: cu.uid, cuenta_nombre: cu.nombre ?? null, fecha, importe: sale ? -Math.abs(amt) : Math.abs(amt), moneda: t.transaction_amount?.currency ?? "EUR", concepto: concepto?.slice(0, 300) ?? null, contraparte: contra?.slice(0, 140) ?? null });
          }
          key = r.continuation_key ?? null; paginas++;
        } while (key && paginas < 30);
        for (let i = 0; i < filas.length; i += 200) {
          const { data: ins, error: e2 } = await admin.from("fin_banco_movs").upsert(filas.slice(i, i + 200), { onConflict: "id", ignoreDuplicates: true }).select("id");
          if (e2) throw e2;
          nuevos.push(...(ins ?? []).map((x: any) => x.id));
        }
        try {
          const b = await eb(`/accounts/${encodeURIComponent(cu.uid)}/balances`);
          const orden = ["CLAV", "ITAV", "XPCD", "CLBD", "ITBD"];
          const bal = ((b.balances ?? []) as any[]).sort((x, y) => (orden.indexOf(x.balance_type) + 99) % 99 - (orden.indexOf(y.balance_type) + 99) % 99)[0];
          if (bal) { cu.saldo = Number(bal.balance_amount?.amount); cu.saldo_fecha = bal.reference_date ?? bal.last_change_date_time ?? new Date().toISOString(); }
        } catch { /* el saldo es opcional */ }
      } catch (e) {
        fallo = e instanceof ErrEB ? `${e.message} (${e.status})` : String((e as Error).message ?? e);
        if (e instanceof ErrEB && (e.status === 401 || e.status === 403 || /EXPIRED|CLOSED|REVOKED/i.test(JSON.stringify(e.cuerpo)))) {
          await admin.from("fin_banco_conexiones").update({ estado: "caducada", ultimo_error: "El banco ya no da permiso: vuelve a conectar" }).eq("id", c.id);
        }
      }
    }
    await admin.from("fin_banco_conexiones").update({ cuentas, ultima_sync: new Date().toISOString(), ultimo_error: fallo }).eq("id", c.id);
    const { data: proc } = await admin.rpc("fin_banco_procesar", { p_ids: nuevos, p_primera: primera });
    resumen.push({ banco: c.aspsp, nuevos: nuevos.length, ...(proc ?? {}), error: fallo });
  }
  return resumen;
}

// ---------- servidor ----------
Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  const url = new URL(req.url);

  // Vuelta desde la página del banco
  if (req.method === "GET") {
    const state = url.searchParams.get("state") ?? "", code = url.searchParams.get("code"), err = url.searchParams.get("error");
    const { data: st } = await admin.from("fin_banco_estados").select("*").eq("state", state).maybeSingle();
    const volver = (q: Record<string, string>) => Response.redirect(`${st?.volver ?? ORIGENES[0]}/?${new URLSearchParams(q)}#banco`, 302);
    if (!state || !st) return volver({ banco: "error", msg: "Enlace caducado o no válido. Vuelve a pulsar Conectar." });
    await admin.from("fin_banco_estados").delete().eq("state", state);
    if (Date.now() - new Date(st.created_at).getTime() > 30 * 60e3) return volver({ banco: "error", msg: "Tardaste demasiado. Vuelve a pulsar Conectar." });
    if (err || !code) return volver({ banco: "error", msg: url.searchParams.get("error_description") ?? err ?? "El banco no dio permiso" });
    try {
      const s = await eb("/sessions", { method: "POST", body: JSON.stringify({ code }) });
      const cuentas = ((s.accounts ?? []) as any[]).map((a) => ({ uid: a.uid, nombre: a.name ?? a.product ?? null, iban: a.account_id?.iban ? `···${String(a.account_id.iban).slice(-4)}` : null, moneda: a.currency ?? "EUR" }));
      const { data: con, error } = await admin.from("fin_banco_conexiones").insert({ aspsp: st.aspsp, valid_until: s.access?.valid_until ?? null, cuentas, estado: "activa" }).select("id").single();
      if (error) throw error;
      await admin.from("fin_banco_sesiones").insert({ conexion_id: con.id, session_id: s.session_id });
      if (!cuentas.length) return volver({ banco: "aviso", msg: "Conectado, pero el banco no devolvió cuentas. En modo personal solo se ven las cuentas que vinculaste al activar tu app en Enable Banking." });
      let txt = "";
      try { const r = await sincronizar(con.id); txt = r[0] ? ` · ${r[0].nuevos} movimientos` : ""; } catch { /* la primera descarga puede tardar: se reintenta luego */ }
      return volver({ banco: "ok", msg: `${st.aspsp} conectado (${cuentas.length} ${cuentas.length === 1 ? "cuenta" : "cuentas"})${txt}` });
    } catch (e) {
      return volver({ banco: "error", msg: e instanceof Falta ? e.message : `No se pudo abrir la sesión: ${(e as Error).message}` });
    }
  }

  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405, origin);
  let body: Record<string, any> = {}; try { body = await req.json(); } catch { /* vacío */ }

  // Tarea programada
  const secreto = Deno.env.get("WEBHOOK_SECRET");
  if (secreto && req.headers.get("x-webhook-secret") === secreto) {
    try { return json({ ok: true, resumen: await sincronizar() }, 200, origin); }
    catch (e) { return json({ error: (e as Error).message }, 500, origin); }
  }

  // La app: solo el dueño
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sin sesión" }, 401, origin);
  const { data: u, error: eu } = await admin.auth.getUser(token);
  if (eu || !u?.user) return json({ error: "Sesión no válida: vuelve a entrar" }, 401, origin);
  const { data: dueno } = await admin.from("fin_duenos").select("user_id").eq("user_id", u.user.id).maybeSingle();
  if (!dueno) return json({ error: "Solo el dueño puede usar el banco" }, 403, origin);

  try {
    switch (body.accion) {
      case "estado": {
        const out: Record<string, unknown> = { appId: !!Deno.env.get("ENABLEBANKING_APP_ID"), clave: !!Deno.env.get("ENABLEBANKING_PRIVATE_KEY"), cron: !!secreto, redirect: URL_FN };
        try { const a = await eb("/application"); out.app = { nombre: a.name, entorno: a.environment, activa: a.active, redirects: a.redirect_urls, redirectOk: (a.redirect_urls ?? []).includes(URL_FN) }; }
        catch (e) { out.errorApp = e instanceof Falta ? e.message : (e as Error).message; }
        return json(out, 200, origin);
      }
      case "bancos": {
        const r = await eb("/aspsps?country=ES&psu_type=personal");
        return json({ bancos: ((r.aspsps ?? []) as any[]).map((a) => ({ name: a.name, logo: a.logo, dias: a.maximum_consent_validity ? Math.floor(a.maximum_consent_validity / 86400) : null, beta: !!a.beta })) }, 200, origin);
      }
      case "conectar": {
        const nombre = String(body.aspsp ?? "").slice(0, 120); if (!nombre) return json({ error: "Elige un banco" }, 400, origin);
        const lista = await eb("/aspsps?country=ES&psu_type=personal");
        const a = ((lista.aspsps ?? []) as any[]).find((x) => x.name === nombre);
        if (!a) return json({ error: "Ese banco no está en la lista de Enable Banking" }, 400, origin);
        const dias = Math.min(180, Math.max(1, Math.floor((a.maximum_consent_validity ?? 7776000) / 86400)));
        const state = crypto.randomUUID() + crypto.randomUUID();
        const volver = origin && ORIGENES.includes(origin) ? origin : ORIGENES[0];
        await admin.from("fin_banco_estados").delete().lt("created_at", new Date(Date.now() - 3600e3).toISOString());
        await admin.from("fin_banco_estados").insert({ state, aspsp: nombre, volver });
        const r = await eb("/auth", { method: "POST", body: JSON.stringify({ access: { valid_until: new Date(Date.now() + dias * 864e5 - 60e3).toISOString() }, aspsp: { name: nombre, country: "ES" }, state, redirect_url: URL_FN, psu_type: "personal", language: "es" }) });
        return json({ url: r.url, dias }, 200, origin);
      }
      case "sincronizar":
        return json({ resumen: await sincronizar(body.id ? String(body.id) : undefined) }, 200, origin);
      case "desconectar": {
        const id = String(body.id ?? "");
        const { data: ses } = await admin.from("fin_banco_sesiones").select("session_id").eq("conexion_id", id).maybeSingle();
        if (ses) { try { await eb(`/sessions/${encodeURIComponent(ses.session_id)}`, { method: "DELETE" }); } catch { /* si ya caducó, da igual */ } }
        await admin.from("fin_banco_sesiones").delete().eq("conexion_id", id);
        await admin.from("fin_banco_conexiones").update({ estado: "revocada" }).eq("id", id);
        return json({ ok: true }, 200, origin);
      }
      default:
        return json({ error: "Acción desconocida" }, 400, origin);
    }
  } catch (e) {
    if (e instanceof Falta) return json({ error: e.message, falta: true }, 200, origin);
    if (e instanceof ErrEB) return json({ error: `Enable Banking: ${e.message}`, status: e.status }, 502, origin);
    return json({ error: (e as Error).message }, 500, origin);
  }
});
