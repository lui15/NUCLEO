// Núcleo · datos para la Directora del móvil (APK).
// Gemini Live corre en el móvil y, cuando necesita un dato, el móvil llama aquí. Se ejecuta con la sesión de
// Luis (RLS). Lo que crea cosas (evento, tarea, nota) NO se guarda aquí: vuelve como «acción» y el móvil la
// guarda solo cuando Luis dice que sí. A Gemini no se le devuelven teléfonos ni correos de clientes.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

const ORIGENES = ["https://localhost", "http://127.0.0.1:8770", "http://localhost:8770", "http://127.0.0.1:8771", "http://localhost:8771"];
// Nombres que usa el panel → nombres internos
const ALIAS: Record<string, string> = { proponer_evento: "apuntar_evento", proponer_tarea: "mandar_tarea", guardar_nota_rapida: "guardar_nota" };

// ---------- utilidades de fecha (hora de Madrid) ----------
const madrid = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { hoy: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
};
const okF = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const okM = (s: string) => (/^\d{4}-\d{2}$/.test(s || "") ? s : madrid().hoy.slice(0, 7));
const dAdd = (s: string, k: number) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
const isoDow = (s: string) => ((new Date(s + "T12:00:00Z").getUTCDay() + 6) % 7) + 1;
const n = (v: unknown) => (v === null || v === undefined || v === "" ? 0 : Number(v) || 0);
const r2 = (v: number) => Math.round(v * 100) / 100;
const hora = (t: string | null) => (t ? String(t).slice(0, 5) : "");
const finMes = (m: string) => dAdd(okM(m) + "-01", 40).slice(0, 7) + "-01";

// deno-lint-ignore no-explicit-any
type R = any;
const ingresoJob = (j: R) => (j.status !== "finalizado" ? 0 : n(j.closed_price ?? (j.price_type === "fijo" ? j.price_amount : null) ?? j.total_cost));
const previstoJob = (j: R) => (j.status === "cancelado" ? 0 : j.status === "finalizado" ? ingresoJob(j) : j.price_type === "fijo" ? n(j.price_amount) : 0);
const lugar = (j: R) => (j.job_type === "mudanza" ? [j.pickup_point, j.dropoff_point].filter(Boolean).join(" → ") : j.work_point) || "";
function ocurre(ev: R, s: string) {
  if (s < ev.fecha || (ev.hasta && s > ev.hasta) || (ev.excepciones || []).includes(s)) return false;
  if (ev.repite === "no" || !ev.repite) return s === ev.fecha;
  if (ev.repite === "diario") return true;
  if (ev.repite === "semanal") return (ev.dias_semana?.length ? ev.dias_semana : [isoDow(ev.fecha)]).includes(isoDow(s));
  if (ev.repite === "mensual") return s.slice(8) === ev.fecha.slice(8);
  return false;
}
const chk = (...rs: { error: unknown }[]) => { for (const r of rs) if (r.error) throw r.error; };
const sinTildes = (t: string) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");

// ---------- herramientas (se ejecutan con la sesión de Luis) ----------
async function ejecutar(sb: SupabaseClient, nombre: string, a: R, acciones: R[]): Promise<R> {
  const perfiles = async () => { const r = await sb.from("profiles").select("id,full_name,role,account_status,is_active,deleted_at"); chk(r); return r.data as R[]; };
  switch (nombre) {
    case "resumen_empresa": {
      const m = okM(a.mes), desde = m + "-01", hasta = finMes(m);
      const [j, e] = await Promise.all([
        sb.from("jobs").select("job_type,status,price_type,price_amount,closed_price,total_cost,job_date").gte("job_date", desde).lt("job_date", hasta),
        sb.from("expenses").select("expense_type,amount").gte("expense_date", desde).lt("expense_date", hasta),
      ]);
      chk(j, e);
      const fin = (j.data as R[]).filter((x) => x.status === "finalizado");
      const ing = r2(fin.reduce((t, x) => t + ingresoJob(x), 0)), gas = r2((e.data as R[]).reduce((t, x) => t + n(x.amount), 0));
      const porTipo: R = {}; (e.data as R[]).forEach((x) => { porTipo[x.expense_type] = r2((porTipo[x.expense_type] || 0) + n(x.amount)); });
      const abiertos = (j.data as R[]).filter((x) => ["confirmado", "en_curso", "pendiente_revision"].includes(x.status));
      return { mes: m, ingresos_finalizados: ing, trabajos_finalizados: fin.length, gastos: gas, margen: r2(ing - gas), gastos_por_tipo: porTipo, trabajos_abiertos: abiertos.length, previsto_de_abiertos: r2(abiertos.reduce((t, x) => t + previstoJob(x), 0)), nota: "Pagos a trabajadores en gastos tipo otros." };
    }
    case "buscar_trabajos": {
      let q = sb.from("jobs").select("job_date,start_time,job_type,status,client_name,client_phone,pickup_point,dropoff_point,work_point,price_type,price_amount,closed_price,total_cost,encargado_id,details").order("job_date").order("start_time").limit(200);
      if (okF(a.desde)) q = q.gte("job_date", a.desde);
      if (okF(a.hasta)) q = q.lte("job_date", a.hasta);
      if (a.estado) q = q.eq("status", a.estado);
      const [r, ps] = await Promise.all([q, perfiles()]); chk(r);
      const t = String(a.texto || "").toLowerCase();
      let js = r.data as R[];
      if (t) js = js.filter((j) => [j.client_name, j.client_phone, j.pickup_point, j.dropoff_point, j.work_point, j.details].join(" ").toLowerCase().includes(t));
      const nom = (id: string) => ps.find((p) => p.id === id)?.full_name || null;
      return { total: js.length, trabajos: js.slice(0, 25).map((j) => ({ fecha: j.job_date, hora: hora(j.start_time), tipo: j.job_type, estado: j.status, cliente: j.client_name, lugar: lugar(j), encargado: nom(j.encargado_id), precio: j.price_amount ? `${j.price_amount} € ${j.price_type}` : null, cobrado: j.status === "finalizado" ? ingresoJob(j) : null, detalles: j.details ? String(j.details).slice(0, 200) : null })) };
    }
    case "ver_agenda": {
      const d = okF(a.desde) ? a.desde : madrid().hoy;
      let h = okF(a.hasta) ? a.hasta : d; if (h < d) h = d; if (dAdd(d, 31) < h) h = dAdd(d, 31);
      const [j, ev] = await Promise.all([
        sb.from("jobs").select("job_date,start_time,job_type,client_name,status,pickup_point,dropoff_point,work_point").gte("job_date", d).lte("job_date", h).neq("status", "cancelado"),
        sb.from("cos_eventos").select("titulo,categoria,fecha,todo_el_dia,hora_ini,hora_fin,repite,dias_semana,hasta,excepciones,hechos").lte("fecha", h),
      ]);
      chk(j, ev);
      const dias: R = {};
      for (let s = d; s <= h; s = dAdd(s, 1)) {
        const l: R[] = [];
        (j.data as R[]).filter((x) => x.job_date === s).forEach((x) => l.push({ hora: hora(x.start_time) || "sin hora", que: `${x.job_type} de ${x.client_name}`, donde: lugar(x), tipo: "trabajo" }));
        (ev.data as R[]).filter((e) => ocurre(e, s)).forEach((e) => l.push({ hora: e.todo_el_dia ? "todo el día" : hora(e.hora_ini), que: e.titulo, tipo: e.categoria, hecho: (e.hechos || []).includes(s) }));
        if (l.length) dias[s] = l.sort((x, y) => String(x.hora).localeCompare(String(y.hora)));
      }
      return { desde: d, hasta: h, dias };
    }
    case "finanzas_personales": {
      const m = okM(a.mes);
      const [c, f, dd, me, mv] = await Promise.all([
        sb.from("fin_config").select("sueldo_ref,objetivo_ahorro").maybeSingle(),
        sb.from("fin_fijos").select("id,nombre,monto,periodicidad,proxima_fecha").eq("activo", true),
        sb.from("fin_deudas").select("id,nombre,tipo,total"),
        sb.from("fin_meses").select("nomina,pagados").eq("mes", m).maybeSingle(),
        sb.from("fin_movs").select("tipo,sub,concepto,monto,fecha,hecho,mes,deuda_id"),
      ]);
      chk(c, f, dd, me, mv);
      const pag = (me.data?.pagados || {}) as R, movs = mv.data as R[], mm = movs.filter((x) => x.mes === m);
      const FM = (f.data as R[]).filter((x) => x.periodicidad !== "anual" || String(x.proxima_fecha || "").slice(0, 7) === m || typeof pag[x.id] === "number");
      const sg = (x: R) => (x.sub === "Retiro" ? -1 : 1);
      const nomina = me.data?.nomina == null ? null : n(me.data.nomina);
      const varC = r2(mm.filter((x) => x.tipo === "variable" && x.hecho).reduce((t, x) => t + n(x.monto), 0));
      const ext = mm.filter((x) => x.tipo === "extra");
      const extP = r2(ext.filter((x) => x.hecho).reduce((t, x) => t + n(x.monto), 0)), extPend = r2(ext.filter((x) => !x.hecho).reduce((t, x) => t + n(x.monto), 0));
      const cobM = r2(mm.filter((x) => x.tipo === "cobro").reduce((t, x) => t + n(x.monto), 0));
      const fijP = r2(FM.reduce((t, x) => t + (typeof pag[x.id] === "number" ? pag[x.id] : 0), 0));
      const pendientes = FM.filter((x) => typeof pag[x.id] !== "number");
      const fijPend = r2(pendientes.reduce((t, x) => t + n(x.monto), 0));
      const ahoMes = r2(movs.filter((x) => x.tipo === "ahorro" && x.mes === m).reduce((t, x) => t + sg(x) * n(x.monto), 0));
      const ahoTotal = r2(movs.filter((x) => x.tipo === "ahorro").reduce((t, x) => t + sg(x) * n(x.monto), 0));
      const deben = (dd.data as R[]).map((d) => { const cob = r2(movs.filter((x) => x.tipo === "cobro" && x.deuda_id === d.id).reduce((t, x) => t + n(x.monto), 0)); return { quien: d.nombre, pendiente: r2(Math.max(0, n(d.total) - cob)) }; }).filter((d) => d.pendiente > 0);
      const rec = r2((nomina || 0) + varC + cobM), gas = r2(fijP + extP), dis = r2(rec - gas - ahoMes);
      return { mes: m, nomina_cobrada: nomina, recibido: rec, gastado: gas, disponible: dis, disponible_tras_pendientes: r2(dis - fijPend - extPend), fijos_pagados: fijP, fijos_pendientes: pendientes.map((x) => ({ nombre: x.nombre, importe: n(x.monto) })), extras_pendientes: extPend, me_deben: deben, hucha_total: ahoTotal, hucha_este_mes: ahoMes, objetivo_ahorro: n(c.data?.objetivo_ahorro) };
    }
    case "ver_tareas": {
      const [t, ps] = await Promise.all([sb.from("tareas").select("asignada_a,titulo,estado,prioridad,fecha_limite,respuesta,created_at").neq("estado", "cancelada").order("created_at", { ascending: false }).limit(20), perfiles()]);
      chk(t);
      const nom = (id: string) => ps.find((p) => p.id === id)?.full_name || "—";
      return { tareas: (t.data as R[]).map((x) => ({ para: nom(x.asignada_a), que: x.titulo, estado: x.estado, urgente: x.prioridad === "urgente", antes_del: x.fecha_limite, respuesta: x.respuesta })), personas: ps.filter((p) => p.is_active && !p.deleted_at && p.account_status === "activo" && p.role !== "admin").map((p) => `${p.full_name} (${p.role})`) };
    }
    case "ver_avisos": {
      const [i, o, nt] = await Promise.all([
        sb.from("cos_informes").select("tipo,agente,titulo,resumen,leido,created_at").order("created_at", { ascending: false }).limit(5),
        sb.from("cos_oportunidades").select("id,titulo,agente,area,beneficio,coste,riesgo,accion,created_at").eq("estado", "nueva").order("created_at", { ascending: false }).limit(10),
        sb.from("cos_notas").select("texto,tipo,prioridad,created_at").eq("hecha", false).order("created_at", { ascending: false }).limit(10),
      ]);
      chk(i, o, nt);
      return { informes: (i.data as R[]).map((x) => ({ ...x, created_at: x.created_at.slice(0, 10) })), propuestas_por_decidir: o.data, notas_sin_hacer: nt.data };
    }
    case "ver_webs": {
      const w = sb.schema("webby");
      const desde = dAdd(madrid().hoy, -60);
      const [s, m] = await Promise.all([w.from("sites").select("id,nombre"), w.from("metrics_daily").select("site_id,fecha,impresiones,clics,posicion_media").gte("fecha", desde)]);
      chk(s, m);
      const max = (m.data as R[]).reduce((t, x) => (x.fecha > t ? x.fecha : t), "");
      if (!max) return { error: "Sin datos de Google todavía." };
      const lim = dAdd(max, -27), prev = dAdd(max, -55);
      return { hasta: max, webs: (s.data as R[]).map((x) => {
        const ms = (m.data as R[]).filter((y) => y.site_id === x.id), cur = ms.filter((y) => y.fecha >= lim), pv = ms.filter((y) => y.fecha >= prev && y.fecha < lim);
        const sum = (a: R[], k: string) => a.reduce((t, y) => t + n(y[k]), 0);
        const imp = sum(cur, "impresiones");
        return { web: x.nombre, impresiones_28d: imp, impresiones_28d_anteriores: sum(pv, "impresiones"), clics_28d: sum(cur, "clics"), clics_28d_anteriores: sum(pv, "clics"), posicion_media: imp ? +(cur.reduce((t, y) => t + n(y.posicion_media) * n(y.impresiones), 0) / imp).toFixed(1) : null };
      }) };
    }
    case "apuntar_evento": {
      if (!okF(a.fecha)) return { error: "Falta una fecha válida." };
      const hi = /^\d{2}:\d{2}$/.test(a.hora_inicio || "") ? a.hora_inicio : "", hf = /^\d{2}:\d{2}$/.test(a.hora_fin || "") ? a.hora_fin : "";
      acciones.push({ tipo: "evento", datos: { titulo: String(a.titulo).slice(0, 140), categoria: a.categoria, fecha: a.fecha, todo_el_dia: !hi, hora_ini: hi || null, hora_fin: hf || null, repite: "no", notas: a.notas || null } });
      return { preparado: true, nota: "Preparado y visible en la pantalla de Luis. Pregúntale si lo guardas; con su sí llama a guardar_formulario." };
    }
    case "mandar_tarea": {
      const ps = (await perfiles()).filter((p) => p.is_active && !p.deleted_at && p.account_status === "activo" && p.role !== "admin");
      const q = String(a.para || "").toLowerCase().trim();
      const p = ps.find((x) => q && (x.full_name.toLowerCase().includes(q) || x.role === q || (q.startsWith("secretar") && x.role === "secretaria")));
      if (!p) return { error: "No encuentro a esa persona.", personas: ps.map((x) => `${x.full_name} (${x.role})`) };
      acciones.push({ tipo: "tarea", para: p.full_name, datos: { asignada_a: p.id, titulo: String(a.titulo).slice(0, 140), detalle: a.detalle || null, fecha_limite: okF(a.fecha_limite) ? a.fecha_limite : null, prioridad: a.urgente ? "urgente" : "normal" } });
      return { preparado: true, para: p.full_name, nota: "Preparada y visible en la pantalla de Luis. Pregúntale si la manda; con su sí llama a guardar_formulario." };
    }
    case "guardar_nota": {
      acciones.push({ tipo: "nota", datos: { texto: String(a.texto).slice(0, 2000), tipo: a.tipo, prioridad: a.prioridad, para: "bandeja" } });
      return { preparado: true, nota: "Preparada. Pregúntale si la guarda; con su sí llama a guardar_formulario." };
    }
    case "buscar_documentos": {
      let q = sb.from("cos_documentos").select("ruta,carpeta,nombre,clase,tipo,emisor,fecha,vence,resumen,datos").order("fecha", { ascending: false, nullsFirst: false }).limit(25);
      if (a.carpeta) q = q.ilike("carpeta", `%${String(a.carpeta).replace(/[%_,()]/g, "")}%`);
      const t = String(a.texto || "").replace(/[%_,()]/g, "").trim();
      if (t) q = q.or(`nombre.ilike.%${t}%,tipo.ilike.%${t}%,emisor.ilike.%${t}%,resumen.ilike.%${t}%,carpeta.ilike.%${t}%`);
      const r = await q; chk(r);
      return { total: (r.data as R[]).length, documentos: r.data, nota: "Son las fichas, no el documento entero; las cuentas van enmascaradas." };
    }
    case "encargar_a_agente": {
      const clave = String(a.agente || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
      const ag = await sb.from("cos_agentes").select("clave,nombre").neq("estado", "archivado").not("clave", "is", null);
      const x = (ag.data as R[] || []).find((g) => g.clave === clave || String(g.nombre).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === clave);
      if (!x) return { error: "No encuentro a ese agente.", agentes: (ag.data as R[] || []).map((g) => g.nombre) };
      const adj = a.adjuntar_ultimo && a._ultimo ? [{ tipo: "movil", ruta: a._ultimo }] : [];
      const ins = await sb.from("cos_encargos").insert({ agente: x.clave, texto: String(a.texto || "").slice(0, 4000), origen: "directora", adjuntos: adj });
      if (ins.error) return { error: ins.error.message };
      return { ok: true, agente: x.nombre, nota: "Encargo apuntado. Lo hará en su próximo turno (o cuando Luis lo ponga a trabajar desde el ordenador)." };
    }
    case "ver_encargos": {
      let q = sb.from("cos_encargos").select("agente,texto,estado,respuesta,created_at").order("created_at", { ascending: false }).limit(12);
      if (a.agente) q = q.eq("agente", String(a.agente).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, ""));
      const r = await q; chk(r); return { encargos: r.data };
    }
    case "poner_a_trabajar":
      return { error: "Desde el móvil no puedo arrancarlo al momento: lo hará en su próximo turno o cuando Luis pulse «Ponte a trabajar» en el ordenador." };
    case "decidir_propuesta": {
      const r = await sb.from("cos_oportunidades").select("id,titulo,estado,agente,accion").eq("id", a.id).maybeSingle();
      if (r.error || !r.data) return { error: "No encuentro esa propuesta." };
      if (!["aprobada", "rechazada"].includes(a.decision)) return { error: "La decisión debe ser aprobada o rechazada." };
      const up = await sb.from("cos_oportunidades").update({ estado: a.decision, nota_luis: a.nota || null, decidida_at: new Date().toISOString() }).eq("id", a.id);
      if (up.error) return { error: up.error.message };
      if (a.decision === "aprobada") {
        const clave = sinTildes(r.data.agente) || "direccion";
        await sb.from("cos_encargos").insert({ agente: clave, texto: `Luis ha APROBADO tu propuesta «${r.data.titulo}». Ponte a trabajar en ella: ${r.data.accion || ""}. Si hay que tocar código, encárgaselo a desarrollo; si hay que publicar, gastar o escribir a clientes, prepáralo y pide el visto bueno final.`, origen: "sistema" });
      }
      return { ok: true, titulo: r.data.titulo, estado: a.decision };
    }
  }
  return { error: "Herramienta desconocida" };
}

const sinContacto = (x: R): R => (Array.isArray(x) ? x.map(sinContacto) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => !/^(telefono|email|phone|client_phone|correo)$/i.test(k)).map(([k, v]) => [k, sinContacto(v)])) : x);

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
  let body: { herramienta?: string; args?: R } = {};
  try { body = await req.json(); } catch { return json(req, 400, { error: "JSON no válido" }); }
  const nombre = ALIAS[body.herramienta || ""] || body.herramienta || "";
  if (nombre === "proponer_trabajo") return json(req, 200, { result: { error: "Los trabajos nuevos se crean desde el panel del ordenador o desde Tramo. Dile a Luis que lo haga allí." }, acciones: [] });
  if (nombre === "ver_solicitudes") return json(req, 200, { result: { error: "Las solicitudes de las webs solo se ven en el panel del ordenador." }, acciones: [] });
  const acciones: R[] = [];
  try {
    const result = await ejecutar(sb, nombre, body.args || {}, acciones);
    return json(req, 200, { result: sinContacto(result), acciones });
  } catch (e) {
    return json(req, 200, { result: { error: (e as Error)?.message || "Error leyendo los datos" }, acciones: [] });
  }
});
