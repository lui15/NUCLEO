// CENTRAL OS — datos reales en directo desde Supabase (Tramo + Webby + Solicitudes + Finanzas).
// Las claves de abajo son las "publishable" de cada proyecto: son públicas por diseño;
// lo que protege los datos es tu sesión y las reglas RLS de cada tabla.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const TRAMO = { url: 'https://cheyhtidyfthlgodzrhh.supabase.co', key: 'sb_publishable_6HCszFYUY90QLTkNaeRKWA_FhJIgRsP' };
const SOL = { url: 'https://obdetimymgchgqnlxbew.supabase.co', key: 'sb_publishable_vGYxgkMKDNJr1G0aq7vBMQ_lLUQfJqn' };

const tramo = createClient(TRAMO.url, TRAMO.key, { auth: { storageKey: 'cos-tramo', persistSession: true, autoRefreshToken: true } });
const sol = createClient(SOL.url, SOL.key, { auth: { storageKey: 'cos-sol', persistSession: true, autoRefreshToken: true } });
const webby = tramo.schema('webby');

// ---------- utilidades ----------
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v) || 0);
const r2 = (v) => Math.round(n(v) * 100) / 100;
const eurF = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eurC = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = (v) => (Math.abs(n(v) % 1) > 0.001 ? eurC : eurF).format(r2(v));
const pad = (x) => String(x).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const HOY = new Date();
const HOYS = ymd(HOY);
const MES_ACT = HOYS.slice(0, 7);
const mesLabel = (m) => { const [y, mo] = m.split('-').map(Number); const s = new Date(y, mo - 1, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }); return s.charAt(0).toUpperCase() + s.slice(1); };
const mesCorto = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo - 1, 1).toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''); };
const shiftMes = (m, d) => { const [y, mo] = m.split('-').map(Number); const t = new Date(y, mo - 1 + d, 1); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}`; };
const fecha = (s) => (s ? new Date(String(s).slice(0, 10) + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }) : '');
const hora = (s) => (s ? String(s).slice(0, 5) : '');
const diasDesde = (iso) => Math.floor((HOY - new Date(iso)) / 86400000);
const TIPO = { mudanza: 'Mudanza', reforma: 'Reforma', montaje: 'Montaje' };
const ESTADO = { pendiente: 'Pendiente', confirmado: 'Confirmado', en_curso: 'En curso', pendiente_revision: 'En revisión', finalizado: 'Finalizado', cancelado: 'Cancelado' };
const ROL = { admin: 'Administrador', secretaria: 'Secretaría', encargado: 'Encargado', ayudante: 'Ayudante' };
const WEB = { mudanzas360: 'Mudanzas360', obralocalmadrid: 'ObraLocal Madrid', armamuebles: 'ArmaMuebles', tramo: 'Tramo' };
const WEB_TIPO = { mudanzas360: 'mudanza', obralocalmadrid: 'reforma', armamuebles: 'montaje' };

function toast(msg, bad) {
  const t = $('toast'); t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.className = 'toast'; }, 3200);
}
function errMsg(e) {
  const m = e?.message || String(e || 'Error');
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sin conexión con Supabase.';
  if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/Email not confirmed/i.test(m)) return 'Ese correo no está confirmado.';
  if (/JWT|session/i.test(m)) return 'La sesión ha caducado. Vuelve a entrar.';
  return m;
}

// ---------- estado ----------
const D = {
  me: null, profiles: [], jobs: [], parts: [], expenses: [],
  sites: [], metrics: [], queries: [], proposals: [],
  fin: { config: null, fijos: [], deudas: [], meses: {}, movs: [], ok: false },
  requests: [], solOk: false, solUser: null,
  errors: {},
};
let view = 'inicio';
let mesFin = MES_ACT;
let finTab = 'empresa';
let jobFilter = 'proximos';
let solFilter = 'pendientes';

// Webby devuelve como mucho 1000 filas por petición: paginamos.
async function all(q, size = 1000) {
  const out = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await q().range(from, from + size - 1);
    if (error) throw error;
    out.push(...data);
    if (data.length < size) return out;
  }
}

async function cargarTramo() {
  const [p, j, jp, e] = await Promise.all([
    tramo.from('profiles').select('id,full_name,role,account_status,is_active,deleted_at,salary_type,salary_rate,hire_date,phone'),
    tramo.from('jobs').select('id,job_type,client_name,client_phone,pickup_point,dropoff_point,work_point,job_date,start_time,status,price_type,price_amount,closed_price,total_cost,encargado_id,details,created_at').order('job_date', { ascending: false }),
    tramo.from('job_participants').select('job_id,employee_id,hours_or_days,amount_earned'),
    tramo.from('expenses').select('id,expense_type,description,amount,expense_date').order('expense_date', { ascending: false }),
  ]);
  for (const r of [p, j, jp, e]) if (r.error) throw r.error;
  D.profiles = p.data; D.jobs = j.data; D.parts = jp.data; D.expenses = e.data;
}
async function cargarWebby() {
  const desde = ymd(new Date(HOY.getTime() - 70 * 86400000));
  const [s, pr] = await Promise.all([
    webby.from('sites').select('id,nombre,dominio,color'),
    webby.from('proposals').select('id,site_id,titulo,estado,created_at').order('created_at', { ascending: false }),
  ]);
  if (s.error) throw s.error; if (pr.error) throw pr.error;
  D.sites = s.data; D.proposals = pr.data;
  D.metrics = await all(() => webby.from('metrics_daily').select('site_id,fecha,impresiones,clics,posicion_media,usuarios,sesiones,conversiones').gte('fecha', desde).order('fecha'));
  const desdeQ = ymd(new Date(HOY.getTime() - 35 * 86400000));
  D.queries = await all(() => webby.from('search_queries').select('site_id,fecha,consulta,impresiones,clics,posicion').gte('fecha', desdeQ).order('fecha'));
}
async function cargarFinanzas() {
  const [c, f, d, m, mv] = await Promise.all([
    tramo.from('fin_config').select('*').maybeSingle(),
    tramo.from('fin_fijos').select('*').eq('activo', true).order('orden'),
    tramo.from('fin_deudas').select('*').order('orden'),
    tramo.from('fin_meses').select('*'),
    tramo.from('fin_movs').select('*').order('fecha'),
  ]);
  for (const r of [c, f, d, m, mv]) if (r.error) throw r.error;
  D.fin = { config: c.data || { sueldo_ref: 0, objetivo_ahorro: 0, bancos: [] }, fijos: f.data, deudas: d.data, meses: Object.fromEntries(m.data.map((x) => [x.mes, x])), movs: mv.data, ok: true };
}
async function cargarSolicitudes() {
  const { data: s } = await sol.auth.getSession();
  D.solUser = s.session?.user || null;
  if (!D.solUser) { D.solOk = false; D.requests = []; return; }
  const { data, error } = await sol.from('requests').select('id,source,name,phone,email,service,description,details,created_at,reviewed_at').order('created_at', { ascending: false });
  if (error) throw error;
  D.requests = data; D.solOk = true;
}

async function cargarTodo() {
  const fuentes = { tramo: cargarTramo, webby: cargarWebby, finanzas: cargarFinanzas, solicitudes: cargarSolicitudes };
  const res = await Promise.allSettled(Object.values(fuentes).map((f) => f()));
  D.errors = {};
  Object.keys(fuentes).forEach((k, i) => { if (res[i].status === 'rejected') D.errors[k] = errMsg(res[i].reason); });
  render();
}

// ---------- cálculos ----------
const persona = (id) => D.profiles.find((p) => p.id === id);
const nombre = (id) => persona(id)?.full_name || '—';
const encargados = () => D.profiles.filter((p) => p.role === 'encargado' && p.is_active && p.account_status === 'activo' && !p.deleted_at);
function ingresoJob(j) {
  if (j.status !== 'finalizado') return 0;
  return n(j.closed_price ?? (j.price_type === 'fijo' ? j.price_amount : null) ?? j.total_cost);
}
function previstoJob(j) {
  if (j.status === 'cancelado') return 0;
  if (j.status === 'finalizado') return ingresoJob(j);
  return j.price_type === 'fijo' ? n(j.price_amount) : 0;
}
function mesesEmpresa() {
  const s = new Set();
  D.jobs.forEach((j) => j.job_date && s.add(j.job_date.slice(0, 7)));
  D.expenses.forEach((e) => e.expense_date && s.add(e.expense_date.slice(0, 7)));
  s.add(MES_ACT);
  return [...s].sort();
}
function empresaMes(m) {
  const js = D.jobs.filter((j) => j.job_date?.startsWith(m));
  const fin = js.filter((j) => j.status === 'finalizado');
  const ing = r2(fin.reduce((a, j) => a + ingresoJob(j), 0));
  const ex = D.expenses.filter((e) => e.expense_date?.startsWith(m));
  const gas = r2(ex.reduce((a, e) => a + n(e.amount), 0));
  const porTipo = {};
  ex.forEach((e) => { porTipo[e.expense_type] = r2((porTipo[e.expense_type] || 0) + n(e.amount)); });
  const porTrabajo = {};
  fin.forEach((j) => { porTrabajo[j.job_type] = r2((porTrabajo[j.job_type] || 0) + ingresoJob(j)); });
  const pendientes = js.filter((j) => ['confirmado', 'en_curso', 'pendiente_revision'].includes(j.status));
  return { m, ing, gas, margen: r2(ing - gas), nFin: fin.length, porTipo, porTrabajo, pendientes, previsto: r2(pendientes.reduce((a, j) => a + previstoJob(j), 0)) };
}
function personalMes(m) {
  const F = D.fin; if (!F.ok) return null;
  const md = F.meses[m] || { pagados: {} };
  const pag = md.pagados || {};
  const nomina = md.nomina === null || md.nomina === undefined ? null : n(md.nomina);
  const mv = F.movs.filter((x) => x.mes === m);
  const vars = mv.filter((x) => x.tipo === 'variable');
  const ext = mv.filter((x) => x.tipo === 'extra');
  const cobrosMes = mv.filter((x) => x.tipo === 'cobro');
  const aho = F.movs.filter((x) => x.tipo === 'ahorro');
  const sg = (x) => (x.sub === 'Retiro' ? -1 : 1);
  const ahoTotal = r2(aho.reduce((a, x) => a + sg(x) * n(x.monto), 0));
  const ahoMes = r2(aho.filter((x) => x.mes === m).reduce((a, x) => a + sg(x) * n(x.monto), 0));
  const fijT = r2(F.fijos.reduce((a, f) => a + n(f.monto), 0));
  const fijP = r2(F.fijos.reduce((a, f) => a + (typeof pag[f.id] === 'number' ? pag[f.id] : 0), 0));
  const fijPend = r2(F.fijos.reduce((a, f) => a + (typeof pag[f.id] === 'number' ? 0 : n(f.monto)), 0));
  const varC = r2(vars.filter((x) => x.hecho).reduce((a, x) => a + n(x.monto), 0));
  const extP = r2(ext.filter((x) => x.hecho).reduce((a, x) => a + n(x.monto), 0));
  const extPend = r2(ext.filter((x) => !x.hecho).reduce((a, x) => a + n(x.monto), 0));
  const cobM = r2(cobrosMes.reduce((a, x) => a + n(x.monto), 0));
  const deudas = F.deudas.map((d) => {
    const cob = r2(F.movs.filter((x) => x.tipo === 'cobro' && x.deuda_id === d.id).reduce((a, x) => a + n(x.monto), 0));
    return { ...d, cob, pend: r2(Math.max(0, n(d.total) - cob)) };
  });
  const debenT = r2(deudas.reduce((a, d) => a + d.pend, 0));
  const rec = r2((nomina || 0) + varC + cobM);
  const gas = r2(fijP + extP);
  const dis = r2(rec - gas - ahoMes);
  return { m, pag, nomina, vars, ext, varC, extP, extPend, fijT, fijP, fijPend, deudas, debenT, rec, gas, dis, trasPend: r2(dis - fijPend - extPend), ahoTotal, ahoMes, ref: n(F.config.sueldo_ref), obj: n(F.config.objetivo_ahorro) };
}
function websResumen() {
  const max = D.metrics.reduce((a, x) => (x.fecha > a ? x.fecha : a), '');
  if (!max) return { max: '', sitios: [] };
  const lim = ymd(new Date(new Date(max + 'T12:00').getTime() - 27 * 86400000));
  const prevLim = ymd(new Date(new Date(max + 'T12:00').getTime() - 55 * 86400000));
  const sitios = D.sites.map((s) => {
    const ms = D.metrics.filter((x) => x.site_id === s.id);
    const cur = ms.filter((x) => x.fecha >= lim);
    const prev = ms.filter((x) => x.fecha >= prevLim && x.fecha < lim);
    const sum = (a, k) => a.reduce((t, x) => t + n(x[k]), 0);
    const imp = sum(cur, 'impresiones');
    const pos = imp ? cur.reduce((t, x) => t + n(x.posicion_media) * n(x.impresiones), 0) / imp : null;
    const qs = {};
    D.queries.filter((q) => q.site_id === s.id && q.fecha >= lim).forEach((q) => {
      const k = q.consulta; const o = (qs[k] ||= { consulta: k, imp: 0, clics: 0, posW: 0 });
      o.imp += n(q.impresiones); o.clics += n(q.clics); o.posW += n(q.posicion) * n(q.impresiones);
    });
    const consultas = Object.values(qs).map((o) => ({ ...o, pos: o.imp ? o.posW / o.imp : null }));
    return {
      ...s, imp, clics: sum(cur, 'clics'), usuarios: sum(cur, 'usuarios'), conv: sum(cur, 'conversiones'), pos,
      impPrev: sum(prev, 'impresiones'), clicsPrev: sum(prev, 'clics'), dias: prev.length,
      serie: cur.map((x) => ({ f: x.fecha, v: n(x.impresiones), c: n(x.clics) })),
      top: consultas.sort((a, b) => b.imp - a.imp).slice(0, 6),
      cerca: consultas.filter((q) => q.pos && q.pos >= 8 && q.pos <= 25 && q.imp >= 5).sort((a, b) => a.pos - b.pos).slice(0, 6),
      props: D.proposals.filter((p) => p.site_id === s.id),
    };
  });
  return { max, lim, sitios };
}

// ---------- gráficos (SVG, sin librerías) ----------
function barrasMeses(rows) {
  // Ingresos vs gastos por mes: barras agrupadas, un solo eje.
  const W = 640, H = 230, L = 52, B = 30, T = 14, R = 8;
  const max = Math.max(1, ...rows.flatMap((r) => [r.ing, r.gas]));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const gw = (W - L - R) / rows.length, bw = Math.min(28, gw * 0.32);
  let g = '';
  for (let i = 0; i <= 4; i++) {
    const v = (top / 4) * i, yy = y(v);
    g += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" style="stroke:var(--grid)" stroke-width="1"/>`;
    g += `<text x="${L - 8}" y="${yy + 4}" text-anchor="end" font-size="11" style="fill:var(--mut)">${esc(eurF.format(v))}</text>`;
  }
  rows.forEach((r, i) => {
    const cx = L + gw * i + gw / 2;
    const bar = (v, x, col, lab) => {
      const h = Math.max(0, y(0) - y(v));
      return `<path d="M${x},${y(0)} v${-Math.max(0, h - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${Math.max(0, h - 4)} z" style="fill:var(${col})" data-tip="${esc(`${mesLabel(r.m)} · ${lab}: ${eur(v)}`)}"/>`;
    };
    g += bar(r.ing, cx - bw - 1, '--s3', 'ingresos') + bar(r.gas, cx + 1, '--s2', 'gastos');
    g += `<text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="12" style="fill:var(--mut)">${esc(mesCorto(r.m))}</text>`;
  });
  g += `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" style="stroke:var(--axis)" stroke-width="1"/>`;
  return `<div class="legend"><span><i style="background:var(--s3)"></i>Ingresos</span><span><i style="background:var(--s2)"></i>Gastos</span></div><div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ingresos y gastos por mes">${g}</svg></div>`;
}
function linea(serie, col = '--s1') {
  if (serie.length < 2) return '<div class="mut sm">Aún no hay suficientes días.</div>';
  const W = 300, H = 60, P = 4;
  const max = Math.max(1, ...serie.map((s) => s.v));
  const x = (i) => P + (W - 2 * P) * (i / (serie.length - 1));
  const y = (v) => H - P - (H - 2 * P) * (v / max);
  const d = serie.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(s.v).toFixed(1)}`).join(' ');
  const hits = serie.map((s, i) => `<rect x="${x(i) - (W / serie.length) / 2}" y="0" width="${W / serie.length}" height="${H}" fill="transparent" data-tip="${esc(`${fecha(s.f)}: ${s.v} impresiones · ${s.c} clics`)}"/>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Impresiones diarias"><path d="${d}" fill="none" style="stroke:var(${col})" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${hits}</svg></div>`;
}
// tooltip compartido
const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; document.body.appendChild(tip);
document.addEventListener('mousemove', (e) => {
  const t = e.target.closest?.('[data-tip]');
  if (!t) { tip.hidden = true; return; }
  tip.textContent = t.dataset.tip; tip.hidden = false;
  const x = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8);
  tip.style.left = x + 'px'; tip.style.top = (e.clientY - 34) + 'px';
});

// ---------- vistas ----------
const srcErr = (...k) => k.filter((x) => D.errors[x]).map((x) => `<div class="srcerr">No pude cargar <b>${esc(x)}</b>: ${esc(D.errors[x])}</div>`).join('');
const pill = (s) => `<span class="pill st-${esc(s)}">${esc(ESTADO[s] || s)}</span>`;
const lugar = (j) => (j.job_type === 'mudanza' ? [j.pickup_point, j.dropoff_point].filter(Boolean).join(' → ') : j.work_point) || '';

function vInicio() {
  const em = empresaMes(MES_ACT), ant = empresaMes(shiftMes(MES_ACT, -1));
  const pm = personalMes(MES_ACT);
  const prox = D.jobs.filter((j) => j.job_date >= HOYS && !['cancelado', 'finalizado'].includes(j.status)).sort((a, b) => (a.job_date + a.start_time).localeCompare(b.job_date + b.start_time)).slice(0, 6);
  const solPend = D.requests.filter((r) => !r.reviewed_at);
  const w = websResumen();
  const clics = w.sitios.reduce((a, s) => a + s.clics, 0);
  const alertas = [];
  if (D.solOk && solPend.length) solPend.forEach((r) => alertas.push(['warn', '📥', `Solicitud de <b>${esc(r.name)}</b> (${esc(WEB[r.source] || r.source)}) sin revisar desde hace ${diasDesde(r.created_at)} días.`, '#solicitudes']));
  if (!D.solOk && !D.errors.solicitudes) alertas.push(['', '🔌', 'Las solicitudes de las webs no están conectadas todavía.', '#solicitudes']);
  if (em.margen < 0) alertas.push(['bad', '📉', `Este mes la empresa va en negativo: ${eur(em.margen)}.`, '#finanzas']);
  else if (ant.ing && ant.margen < ant.ing * 0.1) alertas.push(['warn', '📉', `${mesLabel(ant.m)} dejó poco margen: ${eur(ant.margen)} de ${eur(ant.ing)} ingresados.`, '#finanzas']);
  if (pm && pm.nomina === null) alertas.push(['', '💶', `La nómina de ${mesLabel(MES_ACT)} no está marcada como cobrada.`, '#finanzas']);
  if (pm && pm.debenT > 0) alertas.push(['', '🤝', `Te deben ${eur(pm.debenT)} en total.`, '#finanzas']);
  const pr = D.proposals.filter((p) => p.estado === 'pr_abierto');
  if (pr.length) alertas.push(['', '🛠️', `${pr.length} mejora${pr.length > 1 ? 's' : ''} de webs esperando tu revisión en GitHub.`, '#webs']);

  return `${srcErr('tramo', 'webby', 'finanzas', 'solicitudes')}
  <div class="head"><div><h1>Hola, ${esc((D.me?.full_name || '').split(' ')[0] || 'jefe')} 👋</h1><div class="mut">${esc(HOY.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))} · datos en directo</div></div>
  <button class="btn" data-act="nuevoTrabajo">+ Nuevo trabajo</button></div>
  <div class="grid g4">
    <div class="kpi k2"><span>Ingresos ${esc(mesCorto(MES_ACT))} (finalizados)</span><b>${eur(em.ing)}</b><span>${em.nFin} trabajos · previsto ${eur(em.previsto)}</span></div>
    <div class="kpi k3"><span>Gastos empresa ${esc(mesCorto(MES_ACT))}</span><b>${eur(em.gas)}</b><span>margen ${eur(em.margen)}</span></div>
    <div class="kpi k1"><span>Solicitudes sin revisar</span><b>${D.solOk ? solPend.length : '—'}</b><span>${D.solOk ? `${D.requests.length} en total` : 'sin conectar'}</span></div>
    <div class="kpi k4"><span>Clics de Google (28 días)</span><b>${clics}</b><span>${w.sitios.reduce((a, s) => a + s.imp, 0).toLocaleString('es-ES')} veces visto</span></div>
  </div>
  <div class="grid g2" style="margin-top:16px">
    <section class="card"><h2>Próximos trabajos</h2><div class="list">${prox.length ? prox.map((j) => `<div class="item"><div class="grow"><b>${esc(TIPO[j.job_type])}</b> · ${esc(j.client_name)}<div class="mut sm">${esc(fecha(j.job_date))} ${esc(hora(j.start_time))} · ${esc(lugar(j))} · ${esc(nombre(j.encargado_id))}</div></div>${pill(j.status)}</div>`).join('') : '<div class="empty">No hay trabajos próximos.</div>'}</div></section>
    <section class="card"><h2>Lo que necesita tu atención</h2>${alertas.length ? alertas.map(([c, ic, t, href]) => `<a class="alert ${c}" href="${href}" style="color:inherit;text-decoration:none"><span class="ic">${ic}</span><span>${t}</span></a>`).join('') : '<div class="empty">Todo en orden ✓</div>'}</section>
  </div>
  <div class="grid g2" style="margin-top:16px">
    <section class="card"><h2>Empresa: ingresos y gastos</h2>${barrasMeses(mesesEmpresa().slice(-6).map(empresaMes))}</section>
    <section class="card"><h2>Tu dinero este mes</h2>${pm ? `<div class="grid g2">
      <div><div class="mut sm">Disponible</div><b style="font-size:24px" class="${pm.dis < 0 ? 'neg' : ''}">${eur(pm.dis)}</b><div class="mut sm">tras pagar lo pendiente: ${eur(pm.trasPend)}</div></div>
      <div><div class="mut sm">Hucha</div><b style="font-size:24px">${eur(pm.ahoTotal)}</b><div class="mut sm">objetivo ${eur(pm.obj)}/mes</div></div>
      <div><div class="mut sm">Fijos pagados</div><b>${eur(pm.fijP)}</b> <span class="mut sm">de ${eur(pm.fijT)}</span><div class="bar" style="margin-top:6px"><i style="width:${pm.fijT ? Math.min(100, (pm.fijP / pm.fijT) * 100) : 0}%"></i></div></div>
      <div><div class="mut sm">Te deben</div><b>${eur(pm.debenT)}</b></div></div>` : '<div class="empty">Finanzas personales no disponibles.</div>'}</section>
  </div>`;
}

function vTrabajos() {
  let js = D.jobs.slice();
  if (jobFilter === 'proximos') js = js.filter((j) => j.job_date >= HOYS && j.status !== 'cancelado').sort((a, b) => (a.job_date + a.start_time).localeCompare(b.job_date + b.start_time));
  else if (jobFilter === 'revision') js = js.filter((j) => j.status === 'pendiente_revision');
  else if (jobFilter === 'finalizados') js = js.filter((j) => j.status === 'finalizado');
  else if (jobFilter === 'cancelados') js = js.filter((j) => j.status === 'cancelado');
  const tabs = [['proximos', 'Próximos'], ['revision', 'En revisión'], ['finalizados', 'Finalizados'], ['cancelados', 'Cancelados'], ['todos', 'Todos']];
  return `${srcErr('tramo')}<div class="head"><div><h1>Trabajos</h1><div class="mut">${D.jobs.length} en Tramo</div></div><button class="btn" data-act="nuevoTrabajo">+ Nuevo trabajo</button></div>
  <div class="tabs" style="margin-bottom:12px">${tabs.map(([k, l]) => `<button data-jf="${k}" class="${jobFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <section class="card tw"><table><thead><tr><th>Fecha</th><th>Trabajo</th><th>Cliente</th><th>Lugar</th><th>Encargado</th><th>Estado</th><th class="r">Importe</th></tr></thead><tbody>
  ${js.length ? js.map((j) => `<tr><td class="num">${esc(fecha(j.job_date))}<div class="mut xs">${esc(hora(j.start_time))}</div></td><td>${esc(TIPO[j.job_type])}</td><td>${esc(j.client_name)}<div class="mut xs">${esc(j.client_phone)}</div></td><td>${esc(lugar(j))}</td><td>${esc(nombre(j.encargado_id))}</td><td>${pill(j.status)}</td><td class="r num">${j.status === 'finalizado' ? eur(ingresoJob(j)) : j.price_type === 'fijo' && j.price_amount ? `<span class="mut">${eur(j.price_amount)}</span>` : j.price_amount ? `<span class="mut">${eur(j.price_amount)}/${esc(j.price_type)}</span>` : '—'}</td></tr>`).join('') : '<tr><td colspan="7" class="empty">Nada en esta lista.</td></tr>'}
  </tbody></table></section>
  <p class="mut sm">Para cerrar, aprobar o cancelar un trabajo usa la app de Tramo: ahí están los botones con sus reglas.</p>`;
}

function vSolicitudes() {
  if (!D.solOk) {
    return `${srcErr('solicitudes')}<div class="head"><div><h1>Solicitudes de las webs</h1><div class="mut">Mudanzas360 · ObraLocal Madrid · ArmaMuebles</div></div></div>
    <section class="card" style="max-width:460px"><h2>Conectar el panel de solicitudes</h2>
    <p class="mut sm">Es otro proyecto de Supabase, con su propio usuario. Entra con el correo y la contraseña que usas en la app de solicitudes (GESTION-TRABAJO).</p>
    <form id="solForm" class="grid"><label>Correo<input id="solEmail" type="email" autocomplete="email" required></label>
    <label>Contraseña<input id="solPass" type="password" autocomplete="current-password" required></label><button class="btn">Conectar</button><div class="err" id="solErr"></div></form></section>`;
  }
  let rs = D.requests;
  if (solFilter === 'pendientes') rs = rs.filter((r) => !r.reviewed_at); else if (solFilter === 'revisadas') rs = rs.filter((r) => r.reviewed_at);
  return `${srcErr('solicitudes')}<div class="head"><div><h1>Solicitudes de las webs</h1><div class="mut">${D.requests.length} en total · ${D.requests.filter((r) => !r.reviewed_at).length} sin revisar</div></div><button class="btn2 sm" data-act="solSalir">Desconectar solicitudes</button></div>
  <div class="tabs" style="margin-bottom:12px">${[['pendientes', 'Sin revisar'], ['revisadas', 'Revisadas'], ['todas', 'Todas']].map(([k, l]) => `<button data-sf="${k}" class="${solFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="grid">${rs.length ? rs.map((r) => `<section class="card"><div class="row" style="justify-content:space-between"><div><b>${esc(r.name)}</b> · ${esc(WEB[r.source] || r.source)} · ${esc(r.service || '')}<div class="mut sm">${esc(new Date(r.created_at).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }))} · ${esc(r.phone)}${r.email ? ' · ' + esc(r.email) : ''}</div></div>
  <div class="row">${r.reviewed_at ? '<span class="pill st-finalizado">Revisada</span>' : `<button class="btn2 sm" data-rev="${esc(r.id)}">Marcar revisada</button>`}<button class="btn sm" data-conv="${esc(r.id)}">Convertir en trabajo</button></div></div>
  ${r.description ? `<pre class="mut sm" style="white-space:pre-wrap;font:inherit;margin:10px 0 0">${esc(r.description)}</pre>` : ''}</section>`).join('') : '<section class="card"><div class="empty">No hay solicitudes en esta lista.</div></section>'}</div>`;
}

function vEquipo() {
  const act = D.profiles.filter((p) => p.is_active && !p.deleted_at).sort((a, b) => (a.role + a.full_name).localeCompare(b.role + b.full_name));
  const m = MES_ACT, mA = shiftMes(m, -1);
  const cuenta = (id, mm) => D.jobs.filter((j) => j.job_date?.startsWith(mm) && j.status !== 'cancelado' && (j.encargado_id === id || D.parts.some((p) => p.job_id === j.id && p.employee_id === id))).length;
  const pagos = (p) => {
    const first = p.full_name.split(' ')[0].toLowerCase();
    if (first.length < 3) return 0;
    return r2(D.expenses.filter((e) => e.expense_type === 'otros' && e.expense_date?.startsWith(mA) && new RegExp(`\\b${first.replace(/[^a-záéíóúñ]/gi, '')}\\b`, 'i').test(e.description || '')).reduce((a, e) => a + n(e.amount), 0));
  };
  return `${srcErr('tramo')}<div class="head"><div><h1>Equipo</h1><div class="mut">${act.length} personas activas en Tramo</div></div></div>
  <section class="card tw"><table><thead><tr><th>Nombre</th><th>Rol</th><th>Cuenta</th><th>Sueldo</th><th class="r">Trabajos ${esc(mesCorto(mA))}</th><th class="r">Trabajos ${esc(mesCorto(m))}</th><th class="r">Pagos apuntados ${esc(mesCorto(mA))}*</th></tr></thead><tbody>
  ${act.map((p) => `<tr><td><b>${esc(p.full_name)}</b>${p.hire_date ? `<div class="mut xs">desde ${esc(fecha(p.hire_date))}</div>` : ''}</td><td>${esc(ROL[p.role] || p.role)}</td><td>${p.account_status === 'activo' ? '<span class="pill st-finalizado">Activa</span>' : `<span class="pill st-cancelado">${esc(p.account_status)}</span>`}</td><td class="num">${p.salary_rate ? `${eur(p.salary_rate)}/${esc(p.salary_type)}` : '<span class="mut">—</span>'}</td><td class="r num">${cuenta(p.id, mA)}</td><td class="r num">${cuenta(p.id, m)}</td><td class="r num">${pagos(p) ? eur(pagos(p)) : '<span class="mut">—</span>'}</td></tr>`).join('')}
  </tbody></table></section>
  <p class="mut sm">* Los pagos a trabajadores están apuntados en Tramo como gastos “otros” con el nombre en el texto (por ejemplo “pago a Jostin”). Esta columna los busca por el nombre, así que es aproximada.</p>`;
}

function vWebs() {
  const w = websResumen();
  return `${srcErr('webby')}<div class="head"><div><h1>Webs</h1><div class="mut">Datos de Google vía Webby${w.max ? ` · últimos 28 días hasta el ${esc(fecha(w.max))}` : ''}</div></div></div>
  <div class="grid g3">${w.sitios.map((s, i) => `<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(s.nombre)}</h2><a class="sm" href="https://${esc(s.dominio)}" target="_blank" rel="noopener">${esc(s.dominio)}</a></div>
    <div class="grid g2" style="margin:12px 0;gap:10px">
      <div><div class="mut xs">Veces visto</div><b style="font-size:20px">${s.imp.toLocaleString('es-ES')}</b>${s.dias >= 20 ? `<div class="xs ${s.imp >= s.impPrev ? 'pos' : 'neg'}">${s.imp >= s.impPrev ? '▲' : '▼'} vs 28 días antes</div>` : ''}</div>
      <div><div class="mut xs">Clics</div><b style="font-size:20px">${s.clics}</b></div>
      <div><div class="mut xs">Posición media</div><b>${s.pos ? s.pos.toFixed(1) : '—'}</b><div class="mut xs">${s.pos ? `página ${Math.ceil(s.pos / 10)} de Google` : ''}</div></div>
      <div><div class="mut xs">Visitantes · conversiones</div><b>${s.usuarios} · ${s.conv}</b></div>
    </div>
    <div class="mut xs">Impresiones por día</div>${linea(s.serie, ['--s1', '--s2', '--s3'][i % 3])}
    <h3 style="margin-top:14px">Búsquedas casi en primera página</h3>${s.cerca.length ? `<table class="sm"><tbody>${s.cerca.map((q) => `<tr><td>${esc(q.consulta)}</td><td class="r num">pos ${q.pos.toFixed(1)}</td><td class="r num mut">${q.imp} imp</td></tr>`).join('')}</tbody></table>` : '<div class="mut sm">Ninguna entre las posiciones 8 y 25 todavía.</div>'}
    <h3 style="margin-top:14px">Las que más te enseñan</h3><table class="sm"><tbody>${s.top.map((q) => `<tr><td>${esc(q.consulta)}</td><td class="r num">${q.imp} imp</td><td class="r num mut">pos ${q.pos ? q.pos.toFixed(0) : '—'}</td></tr>`).join('')}</tbody></table>
    <div class="mut sm" style="margin-top:12px">Mejoras de Webby: ${s.props.length ? Object.entries(s.props.reduce((a, p) => ((a[p.estado] = (a[p.estado] || 0) + 1), a), {})).map(([k, v]) => `${v} ${esc(k.replace('_', ' '))}`).join(' · ') : 'ninguna'}</div>
  </section>`).join('') || '<section class="card"><div class="empty">Sin datos de webs.</div></section>'}</div>`;
}

function vFinanzas() {
  const tabs = `<div class="tabs" style="margin-bottom:14px"><button data-ft="empresa" class="${finTab === 'empresa' ? 'on' : ''}">Empresa (Tramo)</button><button data-ft="personal" class="${finTab === 'personal' ? 'on' : ''}">Personal</button></div>`;
  const mesNav = `<div class="row"><button class="btn2" data-mes="-1" aria-label="Mes anterior">‹</button><b style="min-width:9em;text-align:center">${esc(mesLabel(mesFin))}</b><button class="btn2" data-mes="1" aria-label="Mes siguiente">›</button></div>`;
  const head = `<div class="head"><div><h1>Finanzas</h1><div class="mut">${finTab === 'empresa' ? 'Ingresos de trabajos finalizados y gastos apuntados en Tramo' : 'Solo las ves tú'}</div></div>${mesNav}</div>`;
  if (finTab === 'empresa') {
    const e = empresaMes(mesFin);
    const meses = mesesEmpresa().map(empresaMes);
    const tiposG = Object.entries(e.porTipo).sort((a, b) => b[1] - a[1]);
    const maxT = Math.max(1, ...tiposG.map((t) => t[1]));
    const GT = { pago_vehiculo: 'Pago de vehículo', combustible: 'Combustible', material: 'Material', herramientas: 'Herramientas', mantenimiento: 'Mantenimiento', peajes_parking: 'Peajes y parking', alquiler_equipo: 'Alquiler de equipo', otros: 'Otros (sobre todo pagos a trabajadores)' };
    return `${srcErr('tramo')}${head}${tabs}
    <div class="grid g4"><div class="kpi k2"><span>Ingresos</span><b>${eur(e.ing)}</b><span>${e.nFin} trabajos finalizados</span></div><div class="kpi k3"><span>Gastos</span><b>${eur(e.gas)}</b><span>${tiposG.length} tipos</span></div><div class="kpi ${e.margen >= 0 ? 'k1' : 'k3'}"><span>Te queda</span><b>${eur(e.margen)}</b><span>${e.ing ? Math.round((e.margen / e.ing) * 100) + '% de lo ingresado' : '—'}</span></div><div class="kpi k4"><span>Pendiente de cobrar</span><b>${eur(e.previsto)}</b><span>${e.pendientes.length} trabajos abiertos</span></div></div>
    <div class="grid g2" style="margin-top:16px">
      <section class="card"><h2>Ingresos y gastos por mes</h2>${barrasMeses(meses.slice(-6))}</section>
      <section class="card"><h2>En qué se fue el dinero</h2>${tiposG.length ? tiposG.map(([k, v]) => `<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>${esc(GT[k] || k)}</span><b class="num">${eur(v)}</b></div><div class="bar"><i style="width:${(v / maxT) * 100}%;background:var(--s2)"></i></div></div>`).join('') : '<div class="empty">Sin gastos este mes.</div>'}
      <h3 style="margin-top:16px">De dónde vino</h3>${Object.entries(e.porTrabajo).map(([k, v]) => `<div class="row" style="justify-content:space-between;margin:4px 0"><span>${esc(TIPO[k] || k)}</span><b class="num">${eur(v)}</b></div>`).join('') || '<div class="empty">Sin ingresos este mes.</div>'}</section>
    </div>
    <section class="card tw" style="margin-top:16px"><h2>Mes a mes</h2><table><thead><tr><th>Mes</th><th class="r">Trabajos</th><th class="r">Ingresos</th><th class="r">Gastos</th><th class="r">Te queda</th></tr></thead><tbody>${meses.slice().reverse().map((x) => `<tr><td>${esc(mesLabel(x.m))}</td><td class="r num">${x.nFin}</td><td class="r num">${eur(x.ing)}</td><td class="r num">${eur(x.gas)}</td><td class="r num ${x.margen < 0 ? 'neg' : 'pos'}">${eur(x.margen)}</td></tr>`).join('')}</tbody></table>
    <p class="mut sm">La cuota de la furgoneta (326 €) la tienes apuntada en tus finanzas personales, no en Tramo, así que aquí no se resta.</p></section>`;
  }
  const p = personalMes(mesFin);
  if (!p) return `${srcErr('finanzas')}${head}${tabs}<section class="card"><div class="empty">Finanzas personales no disponibles.</div></section>`;
  const F = D.fin;
  return `${srcErr('finanzas')}${head}${tabs}
  <div class="grid g4"><div class="kpi k2"><span>Recibido</span><b>${eur(p.rec)}</b><span>${p.nomina === null ? 'nómina sin cobrar' : 'nómina ' + eur(p.nomina)}</span></div><div class="kpi k3"><span>Gastado</span><b>${eur(p.gas)}</b><span>faltan ${eur(p.fijPend + p.extPend)}</span></div><div class="kpi k1"><span>Disponible</span><b>${eur(p.dis)}</b><span>tras pagar lo pendiente: ${eur(p.trasPend)}</span></div><div class="kpi k4"><span>Hucha</span><b>${eur(p.ahoTotal)}</b><span>este mes ${eur(p.ahoMes)}</span></div></div>
  <div class="grid g2" style="margin-top:16px">
    <section class="card"><h2>Nómina</h2><div class="mut sm">Referencia ${eur(p.ref)} al mes.</div>
      <div class="row" style="margin-top:8px"><input id="nomIn" type="number" step="0.01" min="0" inputmode="decimal" value="${p.nomina ?? p.ref}" style="max-width:160px" aria-label="Importe de la nómina"><button class="btn" data-act="nomina">${p.nomina === null ? 'Marcar cobrada' : 'Cambiar importe'}</button>${p.nomina !== null ? '<button class="btn2" data-act="nominaOff">Desmarcar</button>' : ''}</div>
      <h2 style="margin-top:20px">Gastos fijos</h2><div class="list">${F.fijos.map((f) => { const on = typeof p.pag[f.id] === 'number'; return `<div class="item"><button class="chk ${on ? 'on' : ''}" data-fijo="${esc(f.id)}" aria-label="${on ? 'Desmarcar' : 'Marcar pagado'} ${esc(f.nombre)}">${on ? '✓' : ''}</button><div class="grow">${esc(f.nombre)}<div class="mut xs">${esc(f.banco || 'sin banco')}</div></div><b class="num">${eur(f.monto)}</b></div>`; }).join('')}</div>
      <div class="row" style="justify-content:space-between;border-top:2px dashed var(--line);margin-top:6px;padding-top:8px"><b>Pagado</b><b class="num">${eur(p.fijP)} de ${eur(p.fijT)}</b></div></section>
    <section class="card"><h2>Te deben</h2><div class="list">${p.deudas.map((d) => `<div class="item" style="display:block"><div class="row" style="justify-content:space-between"><span><b>${esc(d.nombre)}</b> <span class="mut xs">${d.tipo === 'prestamo' ? 'préstamo' : 'trabajo'}</span></span><b class="num">${d.pend ? 'debe ' + eur(d.pend) : '<span class="pos">Cobrado ✓</span>'}</b></div><div class="bar" style="margin:6px 0"><i style="width:${n(d.total) ? Math.min(100, (d.cob / n(d.total)) * 100) : 0}%"></i></div><div class="mut xs">Cobrado ${eur(d.cob)} de ${eur(d.total)}</div>${d.pend ? `<div class="row" style="margin-top:6px"><input type="number" step="0.01" min="0" inputmode="decimal" placeholder="Importe" id="cob-${esc(d.id)}" style="max-width:130px" aria-label="Importe cobrado de ${esc(d.nombre)}"><button class="btn2 sm" data-cobro="${esc(d.id)}">Apuntar cobro</button><button class="btn2 sm" data-cobrotodo="${esc(d.id)}">Me pagó todo</button></div>` : ''}</div>`).join('')}</div>
      <div class="row" style="justify-content:space-between;border-top:2px dashed var(--line);margin-top:6px;padding-top:8px"><b>Pendiente</b><b class="num">${eur(p.debenT)}</b></div>
      <h2 style="margin-top:20px">Hucha</h2><div class="mut sm">Objetivo ${eur(p.obj)} al mes.${p.trasPend > 0 && p.ahoMes < p.obj ? ` Con lo que te queda este mes (${eur(p.trasPend)}) podrías apartar ${eur(Math.max(0, Math.min(p.obj - p.ahoMes, p.trasPend - 50)))}.` : ''}</div>
      <div class="row" style="margin-top:8px"><input id="ahoIn" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Importe" style="max-width:130px" aria-label="Importe para la hucha"><button class="btn2" data-act="apartar">Apartar</button><button class="btn2" data-act="sacar">Sacar</button></div></section>
  </div>
  <section class="card" style="margin-top:16px"><h2>Movimientos de ${esc(mesLabel(mesFin))}</h2>
    <div class="list">${F.movs.filter((x) => x.mes === mesFin).map((x) => `<div class="item"><span class="dot" style="background:var(${x.tipo === 'extra' ? '--s2' : x.tipo === 'ahorro' ? '--s7' : '--s3'})"></span><div class="grow">${esc(x.concepto || x.sub || x.tipo)}<div class="mut xs">${esc([x.tipo, x.sub, fecha(x.fecha), x.hecho ? '' : 'pendiente'].filter(Boolean).join(' · '))}</div></div><b class="num ${x.tipo === 'extra' || x.sub === 'Retiro' ? 'neg' : ''}">${x.tipo === 'extra' || x.sub === 'Retiro' ? '−' : '+'}${eur(x.monto)}</b></div>`).join('') || '<div class="empty">Sin movimientos este mes.</div>'}</div>
    <form id="movForm" class="form" style="margin-top:12px"><label>Tipo<select id="mvTipo"><option value="variable">Ingreso extra / incentivo</option><option value="extra">Gasto extraordinario</option></select></label>
    <label>Concepto<input id="mvCon" maxlength="80" required placeholder="Ej. Festivo del día 8"></label>
    <label>Importe (€)<input id="mvMon" type="number" step="0.01" min="0.01" required inputmode="decimal"></label>
    <label>Fecha<input id="mvFec" type="date" required value="${mesFin === MES_ACT ? HOYS : mesFin + '-01'}"></label>
    <label class="full" style="display:flex;align-items:center;gap:8px;color:var(--ink)"><input type="checkbox" id="mvHecho" checked style="width:20px;height:20px"> Ya cobrado / pagado</label>
    <div class="full"><button class="btn">Apuntar</button></div></form></section>`;
}

// ---------- crear trabajo ----------
function abrirModal(html) { $('modalCard').innerHTML = html; $('modal').hidden = false; $('modalCard').querySelector('input,select,button')?.focus(); }
function cerrarModal() { $('modal').hidden = true; $('modalCard').innerHTML = ''; }
$('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') cerrarModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('modal').hidden) cerrarModal(); });

let borrador = null;
function formTrabajo(pre = {}) {
  const encs = encargados();
  const b = { job_type: 'mudanza', client_name: '', client_phone: '', pickup_point: '', dropoff_point: '', work_point: '', job_date: '', start_time: '', encargado_id: encs.length === 1 ? encs[0].id : '', price_type: 'fijo', price_amount: '', details: '', ...pre };
  abrirModal(`<h2>Nuevo trabajo</h2>${pre._origen ? `<div class="alert"><span class="ic">📥</span><span>${pre._origen === 'la directora' ? 'Datos preparados por la directora' : `Datos sacados de la solicitud de ${esc(pre._origen)}`}. Revísalos antes de crear.</span></div>` : ''}
  <form id="jobForm" class="form" style="margin-top:12px">
    <label>Tipo<select id="jType">${Object.entries(TIPO).map(([k, l]) => `<option value="${k}"${b.job_type === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Encargado<select id="jEnc" required><option value="">Elige…</option>${encs.map((p) => `<option value="${esc(p.id)}"${b.encargado_id === p.id ? ' selected' : ''}>${esc(p.full_name)}</option>`).join('')}</select></label>
    <label>Cliente<input id="jCli" required maxlength="120" value="${esc(b.client_name)}"></label>
    <label>Teléfono<input id="jTel" required maxlength="30" inputmode="tel" value="${esc(b.client_phone)}"></label>
    <label class="full mud">Recogida<input id="jPick" maxlength="200" value="${esc(b.pickup_point)}"></label>
    <label class="full mud">Entrega<input id="jDrop" maxlength="200" value="${esc(b.dropoff_point)}"></label>
    <label class="full obra">Dirección del trabajo<input id="jWork" maxlength="200" value="${esc(b.work_point)}"></label>
    <label>Fecha<input id="jDate" type="date" required value="${esc(b.job_date)}"></label>
    <label>Hora<input id="jTime" type="time" required value="${esc(b.start_time)}"></label>
    <label>Cómo se cobra<select id="jPT"><option value="fijo"${b.price_type === 'fijo' ? ' selected' : ''}>Precio fijo</option><option value="hora"${b.price_type === 'hora' ? ' selected' : ''}>Por hora</option><option value="dia"${b.price_type === 'dia' ? ' selected' : ''}>Por día</option></select></label>
    <label>Precio (€)<input id="jPA" type="number" min="0" step="0.01" required inputmode="decimal" value="${esc(b.price_amount)}"></label>
    <label class="full">Detalles<textarea id="jDet" maxlength="2000">${esc(b.details)}</textarea></label>
    <div class="err full" id="jErr"></div>
    <div class="full row"><button class="btn">Revisar antes de crear</button><button type="button" class="btn2" data-act="cerrar">Cancelar</button></div>
  </form>`);
  const sync = () => { const mud = $('jType').value === 'mudanza'; document.querySelectorAll('#jobForm .mud').forEach((x) => (x.hidden = !mud)); document.querySelectorAll('#jobForm .obra').forEach((x) => (x.hidden = mud)); };
  $('jType').onchange = sync; sync();
  $('jobForm').onsubmit = (e) => {
    e.preventDefault();
    const t = $('jType').value;
    const j = {
      job_type: t, client_name: $('jCli').value.trim(), client_phone: $('jTel').value.trim(),
      pickup_point: t === 'mudanza' ? $('jPick').value.trim() || null : null,
      dropoff_point: t === 'mudanza' ? $('jDrop').value.trim() || null : null,
      work_point: t !== 'mudanza' ? $('jWork').value.trim() || null : null,
      job_date: $('jDate').value, start_time: $('jTime').value, encargado_id: $('jEnc').value,
      price_type: $('jPT').value, price_amount: r2(parseFloat($('jPA').value)), details: $('jDet').value.trim() || null,
    };
    const err = !j.client_name ? 'Falta el nombre del cliente.' : !j.client_phone ? 'Falta el teléfono.' : t === 'mudanza' && (!j.pickup_point || !j.dropoff_point) ? 'Pon recogida y entrega.' : t !== 'mudanza' && !j.work_point ? 'Pon la dirección del trabajo.' : !j.job_date || !j.start_time ? 'Pon fecha y hora.' : j.job_date < HOYS ? 'La fecha ya ha pasado.' : !j.encargado_id ? 'Elige un encargado.' : !(j.price_amount > 0) ? 'Pon el precio.' : '';
    if (err) { $('jErr').textContent = err; return; }
    borrador = { ...j, _origen: pre._origen, _reqId: pre._reqId };
    confirmarTrabajo();
  };
}
function confirmarTrabajo() {
  const j = borrador;
  abrirModal(`<h2>¿Creo este trabajo?</h2>
  <dl class="ficha"><dt>Tipo</dt><dd>${esc(TIPO[j.job_type])}</dd><dt>Cliente</dt><dd>${esc(j.client_name)} · ${esc(j.client_phone)}</dd><dt>Lugar</dt><dd>${esc(lugar(j))}</dd><dt>Cuándo</dt><dd>${esc(fecha(j.job_date))} a las ${esc(j.start_time)}</dd><dt>Encargado</dt><dd>${esc(nombre(j.encargado_id))}</dd><dt>Precio</dt><dd>${eur(j.price_amount)}${j.price_type === 'fijo' ? ' (fijo)' : ' por ' + esc(j.price_type)}</dd>${j.details ? `<dt>Detalles</dt><dd style="white-space:pre-wrap;font-weight:400">${esc(j.details)}</dd>` : ''}</dl>
  <div class="alert warn"><span class="ic">🔔</span><span>Se guardará en Tramo como <b>confirmado</b> y <b>${esc(nombre(j.encargado_id))}</b> recibirá un aviso en el móvil al momento.</span></div>
  <div class="row" style="margin-top:14px"><button class="btn" id="jOk">Sí, crear trabajo</button><button class="btn2" data-act="volverForm">Cambiar algo</button></div>`);
  $('jOk').onclick = async () => {
    $('jOk').disabled = true;
    const { _origen, _reqId, ...row } = borrador;
    const { error } = await tramo.from('jobs').insert({ ...row, created_by: D.me?.id }).select('id').single();
    if (error) { toast('No se pudo crear: ' + errMsg(error), true); $('jOk').disabled = false; return; }
    if (_reqId && D.solOk) await sol.from('requests').update({ reviewed_at: new Date().toISOString() }).eq('id', _reqId);
    cerrarModal(); borrador = null; toast('Trabajo creado ✓ y encargado avisado');
    await Promise.allSettled([cargarTramo(), cargarSolicitudes()]); render();
  };
}
function desdeSolicitud(r) {
  const d = r.details || {};
  const tipo = WEB_TIPO[r.source] || 'mudanza';
  const zona = d.zona || d.direccion || '';
  const desc = [r.service, r.description].filter(Boolean).join('\n');
  formTrabajo({
    job_type: tipo, client_name: r.name || '', client_phone: (r.phone || '').replace(/\s+/g, ' ').trim(),
    pickup_point: d.origen || d.recogida || (tipo === 'mudanza' ? zona : ''), dropoff_point: d.destino || d.entrega || '',
    work_point: tipo !== 'mudanza' ? zona : '', job_date: /^\d{4}-\d{2}-\d{2}$/.test(d.fecha || '') && d.fecha >= HOYS ? d.fecha : '',
    details: desc.slice(0, 2000), _origen: `${r.name} (${WEB[r.source] || r.source})`, _reqId: r.id,
  });
}

// ---------- acciones de finanzas ----------
async function guardarMes(patch) {
  const old = D.fin.meses[mesFin] || { mes: mesFin, nomina: null, pagados: {} };
  const row = { mes: mesFin, nomina: 'nomina' in patch ? patch.nomina : old.nomina, pagados: { ...(old.pagados || {}), ...(patch.pagados || {}) } };
  for (const k of Object.keys(row.pagados)) if (row.pagados[k] === null) delete row.pagados[k];
  const { error } = await tramo.from('fin_meses').upsert(row);
  if (error) throw error;
}
async function nuevoMov(m) {
  const { error } = await tramo.from('fin_movs').insert(m);
  if (error) throw error;
}
const fechaMov = () => (mesFin === MES_ACT ? HOYS : mesFin + '-01');
async function accion(fn, ok) {
  try { await fn(); if (ok) toast(ok); await cargarFinanzas(); render(); } catch (e) { toast('No se pudo guardar: ' + errMsg(e), true); }
}

// ---------- eventos ----------
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,[data-jf],[data-sf],[data-ft]');
  if (!t) return;
  const ds = t.dataset;
  if (ds.act === 'nuevoTrabajo') return formTrabajo();
  if (ds.act === 'cerrar') return cerrarModal();
  if (ds.act === 'volverForm') return formTrabajo(borrador);
  if (ds.jf) { jobFilter = ds.jf; return render(); }
  if (ds.sf) { solFilter = ds.sf; return render(); }
  if (ds.ft) { finTab = ds.ft; return render(); }
  if (ds.mes) { mesFin = shiftMes(mesFin, Number(ds.mes)); return render(); }
  if (ds.conv) { const r = D.requests.find((x) => x.id === ds.conv); if (r) desdeSolicitud(r); return; }
  if (ds.rev) {
    const { error } = await sol.from('requests').update({ reviewed_at: new Date().toISOString() }).eq('id', ds.rev);
    if (error) return toast('No se pudo marcar: ' + errMsg(error), true);
    toast('Marcada como revisada'); await cargarSolicitudes(); return render();
  }
  if (ds.act === 'solSalir') { await sol.auth.signOut(); D.solOk = false; D.requests = []; return render(); }
  if (ds.act === 'nomina') { const v = r2(parseFloat($('nomIn').value)); if (!(v > 0)) return toast('Escribe el importe de la nómina.', true); return accion(() => guardarMes({ nomina: v }), `Nómina de ${mesLabel(mesFin)}: ${eur(v)}`); }
  if (ds.act === 'nominaOff') return accion(() => guardarMes({ nomina: null }), 'Nómina desmarcada');
  if (ds.fijo) {
    const f = D.fin.fijos.find((x) => x.id === ds.fijo); if (!f) return;
    const on = typeof (D.fin.meses[mesFin]?.pagados || {})[f.id] === 'number';
    return accion(() => guardarMes({ pagados: { [f.id]: on ? null : r2(f.monto) } }), on ? `${f.nombre}: desmarcado` : `${f.nombre}: pagado ✓`);
  }
  if (ds.cobro || ds.cobrotodo) {
    const id = ds.cobro || ds.cobrotodo; const p = personalMes(mesFin); const d = p.deudas.find((x) => x.id === id); if (!d) return;
    const v = ds.cobrotodo ? d.pend : r2(parseFloat($('cob-' + id)?.value));
    if (!(v > 0)) return toast('Escribe cuánto te pagó.', true);
    if (v > d.pend) return toast(`${d.nombre} solo te debe ${eur(d.pend)}.`, true);
    return accion(() => nuevoMov({ tipo: 'cobro', deuda_id: d.id, concepto: 'Cobro de ' + d.nombre, monto: v, fecha: fechaMov(), hecho: true }), `Apuntado: ${d.nombre} te pagó ${eur(v)}`);
  }
  if (ds.act === 'apartar' || ds.act === 'sacar') {
    const v = r2(parseFloat($('ahoIn').value)); if (!(v > 0)) return toast('Escribe el importe.', true);
    const sacar = ds.act === 'sacar';
    return accion(() => nuevoMov({ tipo: 'ahorro', sub: sacar ? 'Retiro' : 'Aportación mensual', concepto: sacar ? 'Saqué de la hucha' : 'A la hucha', monto: v, fecha: fechaMov(), hecho: true }), sacar ? `Sacaste ${eur(v)} de la hucha` : `${eur(v)} a la hucha`);
  }
});
document.addEventListener('submit', async (e) => {
  if (e.target.id === 'movForm') {
    e.preventDefault();
    const m = { tipo: $('mvTipo').value, concepto: $('mvCon').value.trim(), monto: r2(parseFloat($('mvMon').value)), fecha: $('mvFec').value, hecho: $('mvHecho').checked };
    if (!(m.monto > 0) || !m.fecha || !m.concepto) return toast('Revisa concepto, importe y fecha.', true);
    m.sub = m.tipo === 'variable' ? 'Otros conceptos' : 'Otros';
    return accion(() => nuevoMov(m), 'Apuntado ✓');
  }
  if (e.target.id === 'solForm') {
    e.preventDefault();
    $('solErr').textContent = '';
    const { error } = await sol.auth.signInWithPassword({ email: $('solEmail').value.trim(), password: $('solPass').value });
    if (error) { $('solErr').textContent = 'No se pudo entrar: ' + errMsg(error); return; }
    try { await cargarSolicitudes(); delete D.errors.solicitudes; } catch (er) { D.errors.solicitudes = errMsg(er); }
    render();
  }
});

// ---------- directora (chat con Claude) ----------
// La conversación vive solo en esta pestaña. Claude pide herramientas; la app las ejecuta aquí,
// con tu sesión, sobre los datos ya cargados. proponer_trabajo solo abre el formulario.
const CHAT = { msgs: [], ocupado: false, error: '', cerebro: localStorage.getItem('cos-cerebro') === 'claude' ? 'claude' : 'gemini' };
// Con Gemini (plan gratis) no se envían teléfonos ni correos de clientes.
const privado = () => CHAT.cerebro === 'gemini';
const SUGERENCIAS = ['¿Cómo va el negocio este mes?', '¿Qué trabajos tengo esta semana?', '¿Hay solicitudes sin responder?', '¿Quién me debe dinero?', '¿Qué web va mejor en Google?'];
const TOOL_LABEL = { resumen_empresa: 'Mirando las cuentas de la empresa', buscar_trabajos: 'Buscando trabajos', ver_equipo: 'Mirando el equipo', ver_solicitudes: 'Mirando las solicitudes', ver_webs: 'Mirando las webs', finanzas_personales: 'Mirando tus finanzas', proponer_trabajo: 'Preparando el formulario del trabajo' };
const okMes = (m) => (/^\d{4}-\d{2}$/.test(m || '') ? m : MES_ACT);
const jobCorto = (j) => ({ fecha: j.job_date, hora: hora(j.start_time), tipo: j.job_type, estado: j.status, cliente: j.client_name, telefono: privado() ? '(oculto)' : j.client_phone, lugar: lugar(j), encargado: nombre(j.encargado_id), precio: j.price_amount ? `${j.price_amount} € ${j.price_type}` : null, cobrado: j.status === 'finalizado' ? ingresoJob(j) : null, detalles: j.details ? String(j.details).slice(0, 300) : null });

const HERRAMIENTAS = {
  resumen_empresa({ mes }) {
    if (D.errors.tramo) return { error: D.errors.tramo };
    const e = empresaMes(okMes(mes));
    return { mes: e.m, ingresos_finalizados: e.ing, trabajos_finalizados: e.nFin, gastos: e.gas, margen: e.margen, gastos_por_tipo: e.porTipo, ingresos_por_tipo_trabajo: e.porTrabajo, trabajos_abiertos: e.pendientes.length, previsto_de_trabajos_abiertos: e.previsto, nota: 'Los pagos a trabajadores están en gastos tipo "otros". La cuota de la furgoneta (326 €) se paga desde las finanzas personales, no está aquí.', meses_con_datos: mesesEmpresa().map((m) => { const x = empresaMes(m); return { mes: m, ingresos: x.ing, gastos: x.gas, margen: x.margen }; }) };
  },
  buscar_trabajos({ desde, hasta, estado, tipo, texto }) {
    if (D.errors.tramo) return { error: D.errors.tramo };
    const t = (texto || '').toLowerCase();
    let js = D.jobs.filter((j) => (!desde || j.job_date >= desde) && (!hasta || j.job_date <= hasta) && (!estado || j.status === estado) && (!tipo || j.job_type === tipo));
    if (t) js = js.filter((j) => [j.client_name, privado() ? '' : j.client_phone, j.pickup_point, j.dropoff_point, j.work_point, j.details].join(' ').toLowerCase().includes(t));
    js.sort((a, b) => (a.job_date + a.start_time).localeCompare(b.job_date + b.start_time));
    return { total: js.length, trabajos: js.slice(0, 40).map(jobCorto), recortado: js.length > 40 };
  },
  ver_equipo() {
    if (D.errors.tramo) return { error: D.errors.tramo };
    const meses = [shiftMes(MES_ACT, -1), MES_ACT];
    return D.profiles.filter((p) => p.is_active && !p.deleted_at).map((p) => ({
      nombre: p.full_name, rol: p.role, cuenta: p.account_status, sueldo: p.salary_rate ? `${p.salary_rate} €/${p.salary_type}` : null,
      trabajos_por_mes: Object.fromEntries(meses.map((m) => [m, D.jobs.filter((j) => j.job_date?.startsWith(m) && j.status !== 'cancelado' && (j.encargado_id === p.id || D.parts.some((x) => x.job_id === j.id && x.employee_id === p.id))).length])),
      gastos_que_lo_mencionan: D.expenses.filter((e) => p.full_name.split(' ')[0].length > 2 && (e.description || '').toLowerCase().includes(p.full_name.split(' ')[0].toLowerCase())).map((e) => ({ fecha: e.expense_date, importe: e.amount, texto: e.description })).slice(0, 20),
    }));
  },
  ver_solicitudes({ solo_pendientes }) {
    if (!D.solOk) return { error: 'Las solicitudes no están conectadas en esta sesión.' };
    const rs = D.requests.filter((r) => !solo_pendientes || !r.reviewed_at);
    return { total: rs.length, solicitudes: rs.slice(0, 30).map((r) => ({ web: WEB[r.source] || r.source, fecha: r.created_at.slice(0, 10), dias: diasDesde(r.created_at), revisada: !!r.reviewed_at, nombre: r.name, telefono: privado() ? '(oculto)' : r.phone, email: privado() ? '(oculto)' : r.email, servicio: r.service, descripcion: String(r.description || '').slice(0, 800) })) };
  },
  ver_webs() {
    if (D.errors.webby) return { error: D.errors.webby };
    const w = websResumen();
    return { hasta: w.max, webs: w.sitios.map((s) => ({ web: s.nombre, dominio: s.dominio, impresiones_28d: s.imp, impresiones_28d_anteriores: s.impPrev, clics_28d: s.clics, posicion_media: s.pos ? +s.pos.toFixed(1) : null, visitantes: s.usuarios, conversiones: s.conv, busquedas_que_mas_aparecen: s.top.map((q) => ({ busqueda: q.consulta, impresiones: q.imp, clics: q.clics, posicion: q.pos ? +q.pos.toFixed(1) : null })), casi_en_primera_pagina: s.cerca.map((q) => ({ busqueda: q.consulta, posicion: +q.pos.toFixed(1), impresiones: q.imp })), mejoras_webby: s.props.map((p) => ({ titulo: p.titulo, estado: p.estado })) })) };
  },
  finanzas_personales({ mes }) {
    const p = personalMes(okMes(mes));
    if (!p) return { error: D.errors.finanzas || 'Finanzas no disponibles.' };
    return { mes: p.m, nomina_cobrada: p.nomina, nomina_referencia: p.ref, recibido: p.rec, gastado: p.gas, disponible: p.dis, disponible_tras_pagar_pendientes: p.trasPend, fijos_total: p.fijT, fijos_pagados: p.fijP, fijos_pendientes: D.fin.fijos.filter((f) => typeof p.pag[f.id] !== 'number').map((f) => ({ nombre: f.nombre, importe: n(f.monto), banco: f.banco })), extras_pagados: p.extP, extras_pendientes: p.extPend, me_deben: p.deudas.map((d) => ({ quien: d.nombre, tipo: d.tipo, total: n(d.total), cobrado: d.cob, pendiente: d.pend })), me_deben_total: p.debenT, hucha_total: p.ahoTotal, hucha_este_mes: p.ahoMes, objetivo_ahorro_mensual: p.obj, movimientos: D.fin.movs.filter((x) => x.mes === p.m).map((x) => ({ tipo: x.tipo, concepto: x.concepto, importe: n(x.monto), fecha: x.fecha, hecho: x.hecho })) };
  },
  proponer_trabajo(a) {
    const encs = encargados();
    const q = (a.encargado || '').toLowerCase().trim();
    const enc = encs.find((p) => q && p.full_name.toLowerCase().includes(q)) || (encs.length === 1 ? encs[0] : null);
    formTrabajo({
      job_type: a.tipo, client_name: a.cliente || '', client_phone: a.telefono || '', pickup_point: a.recogida || '', dropoff_point: a.entrega || '',
      work_point: a.lugar || '', job_date: /^\d{4}-\d{2}-\d{2}$/.test(a.fecha || '') ? a.fecha : '', start_time: /^\d{2}:\d{2}$/.test(a.hora || '') ? a.hora : '',
      encargado_id: enc?.id || '', price_type: a.tipo_precio || 'fijo', price_amount: a.precio > 0 ? a.precio : '', details: a.detalles || '', _origen: 'la directora',
    });
    return { ok: true, nota: 'He abierto el formulario con estos datos. Luis tiene que revisarlo y pulsar confirmar; todavía NO está creado.', encargado_asignado: enc?.full_name || 'ninguno: Luis debe elegirlo', encargados_activos: encs.map((p) => p.full_name) };
  },
};

function mdLite(t) {
  return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,4}\s*(.+)$/gm, '<b>$1</b>');
}
function vDirectora() {
  const items = [];
  for (const m of CHAT.msgs) {
    for (const b of Array.isArray(m.content) ? m.content : []) {
      if (m.role === 'user' && b.type === 'text') items.push(`<div class="msg yo">${esc(b.text.replace(/^\(Hoy es [^)]*\)\n/, ''))}</div>`);
      else if (m.role === 'assistant' && b.type === 'text' && b.text.trim()) items.push(`<div class="msg ella">${mdLite(b.text)}</div>`);
      else if (m.role === 'assistant' && b.type === 'tool_use') items.push(`<div class="tool">🔎 ${esc(TOOL_LABEL[b.name] || b.name)}</div>`);
    }
  }
  return `<div class="chat">
    <div class="head" style="margin-bottom:8px"><div><h1>Directora</h1><div class="mut sm">Pregúntale por tus trabajos, webs, equipo o dinero. Lee tus datos en directo; no crea nada sin tu confirmación.</div></div>
      <div class="row"><label class="row" style="gap:6px;color:var(--ink)">Cerebro <select id="cerebro" style="width:auto;height:34px" aria-label="Cerebro de la directora"><option value="gemini"${CHAT.cerebro === 'gemini' ? ' selected' : ''}>Gemini (gratis)</option><option value="claude"${CHAT.cerebro === 'claude' ? ' selected' : ''}>Claude (de pago)</option></select></label>${CHAT.msgs.length ? '<button class="btn2 sm" data-act="chatNuevo">Nueva conversación</button>' : ''}</div></div>
    ${CHAT.cerebro === 'gemini' ? '<div class="mut xs" style="margin:-4px 0 8px">Con Gemini gratis no se envían teléfonos ni correos de clientes. Google puede usar lo que envías para mejorar sus productos.</div>' : ''}
    <div class="chat-log" id="chatLog">${items.length ? items.join('') : `<div class="mut">Hola, soy tu directora. ¿En qué te ayudo?</div><div class="sugs">${SUGERENCIAS.map((s) => `<button data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}
    ${CHAT.ocupado ? '<div class="typing">Pensando…</div>' : ''}${CHAT.error ? `<div class="alert bad"><span class="ic">⚠️</span><span>${esc(CHAT.error)}</span></div>` : ''}</div>
    <form class="chat-in" id="chatForm"><textarea id="chatTxt" rows="1" placeholder="Escribe a la directora…" aria-label="Mensaje para la directora" ${CHAT.ocupado ? 'disabled' : ''}></textarea><button class="btn" ${CHAT.ocupado ? 'disabled' : ''}>Enviar</button></form>
  </div>`;
}
function pintarChat() {
  if (view !== 'directora') return;
  render();
  const log = $('chatLog'); if (log) log.scrollTop = log.scrollHeight;
  if (!CHAT.ocupado) $('chatTxt')?.focus();
}
async function preguntar(texto) {
  if (CHAT.ocupado || !texto.trim()) return;
  CHAT.error = '';
  CHAT.msgs.push({ role: 'user', content: [{ type: 'text', text: `(Hoy es ${HOY.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${HOYS})\n${texto.trim()}` }] });
  CHAT.ocupado = true; pintarChat();
  try {
    for (let vuelta = 0; vuelta < 8; vuelta++) {
      const { data, error } = await tramo.functions.invoke('directora', { body: { messages: CHAT.msgs, cerebro: CHAT.cerebro } });
      if (error) { let m = error.message; try { const p = await error.context?.json?.(); if (p?.error) m = p.error; } catch { /* sin JSON */ } throw new Error(m); }
      CHAT.msgs.push({ role: 'assistant', content: data.content });
      pintarChat();
      if (data.stop_reason === 'refusal') { CHAT.error = 'La directora no puede responder a eso.'; break; }
      if (data.stop_reason === 'pause_turn') continue;
      if (data.stop_reason !== 'tool_use') { if (data.stop_reason === 'max_tokens') CHAT.error = 'La respuesta se cortó por larga.'; break; }
      const results = data.content.filter((b) => b.type === 'tool_use').map((b) => {
        let out;
        try { const f = HERRAMIENTAS[b.name]; out = f ? f(b.input || {}) : { error: 'Herramienta desconocida' }; } catch (e) { out = { error: errMsg(e) }; }
        return { type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(out), ...(out?.error ? { is_error: true } : {}) };
      });
      CHAT.msgs.push({ role: 'user', content: results });
    }
  } catch (e) {
    CHAT.error = errMsg(e);
    // Quita la pregunta que no tuvo respuesta para no dejar la conversación a medias.
    while (CHAT.msgs.length && CHAT.msgs[CHAT.msgs.length - 1].role === 'user') CHAT.msgs.pop();
  } finally { CHAT.ocupado = false; pintarChat(); }
}
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'chatForm') return;
  e.preventDefault(); preguntar($('chatTxt').value);
});
document.addEventListener('change', (e) => {
  if (e.target.id !== 'cerebro') return;
  // Cada cerebro guarda la conversación a su manera: al cambiar, se empieza una nueva.
  CHAT.cerebro = e.target.value; localStorage.setItem('cos-cerebro', CHAT.cerebro);
  CHAT.msgs = []; CHAT.error = ''; pintarChat();
});
document.addEventListener('keydown', (e) => {
  if (e.target.id === 'chatTxt' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); preguntar(e.target.value); }
});
document.addEventListener('click', (e) => {
  const s = e.target.closest('[data-sug]'); if (s) return preguntar(s.dataset.sug);
  if (e.target.closest('[data-act="chatNuevo"]')) { CHAT.msgs = []; CHAT.error = ''; pintarChat(); }
});

// ---------- render y rutas ----------
const VISTAS = { inicio: vInicio, directora: vDirectora, trabajos: vTrabajos, solicitudes: vSolicitudes, equipo: vEquipo, webs: vWebs, finanzas: vFinanzas };
function render() {
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.v === view));
  const pend = D.requests.filter((r) => !r.reviewed_at).length;
  $('bSol').hidden = !pend; $('bSol').textContent = pend;
  $('main').innerHTML = VISTAS[view]();
}
function ruta() { const v = location.hash.slice(1); view = VISTAS[v] ? v : 'inicio'; render(); $('main').focus({ preventScroll: true }); scrollTo(0, 0); }
addEventListener('hashchange', ruta);
$('reload').onclick = async () => { $('reload').disabled = true; await cargarTodo(); $('reload').disabled = false; toast('Datos actualizados'); };
$('logout').onclick = async () => { await tramo.auth.signOut(); await sol.auth.signOut(); location.reload(); };

// ---------- entrar ----------
async function entrar() {
  const { data } = await tramo.auth.getSession();
  if (!data.session) { $('login').hidden = false; $('app').hidden = true; $('lgUser').focus(); return; }
  const uid = data.session.user.id;
  const { data: me, error } = await tramo.from('profiles').select('id,full_name,role').eq('id', uid).maybeSingle();
  if (error || !me) { await tramo.auth.signOut(); $('lgErr').textContent = 'No encuentro tu perfil en Tramo.'; $('login').hidden = false; return; }
  if (me.role !== 'admin') { await tramo.auth.signOut(); $('lgErr').textContent = 'CENTRAL OS es solo para el administrador.'; $('login').hidden = false; return; }
  D.me = me;
  $('who').textContent = me.full_name;
  $('login').hidden = true; $('app').hidden = false;
  $('main').innerHTML = '<div class="mut">Cargando tus datos…</div>';
  ruta();
  await cargarTodo();
}
$('loginForm').onsubmit = async (e) => {
  e.preventDefault();
  $('lgErr').textContent = ''; $('lgBtn').disabled = true;
  try {
    // Mismo inicio de sesión que la app de Tramo: usuario + contraseña vía la función "login".
    const { data, error } = await tramo.functions.invoke('login', { body: { username: $('lgUser').value.trim().toLowerCase(), password: $('lgPass').value } });
    if (error) { let m = error.message; try { const p = await error.context?.json?.(); if (p?.error) m = p.error; } catch { /* sin JSON */ } throw new Error(m); }
    const { error: se } = await tramo.auth.setSession(data.session);
    if (se) throw se;
    $('lgPass').value = '';
    await entrar();
  } catch (er) { $('lgErr').textContent = errMsg(er); } finally { $('lgBtn').disabled = false; }
};
entrar();
