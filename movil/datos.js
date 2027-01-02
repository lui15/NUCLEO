import {resumenCasa, ajusteImagin, guardarVivienda, fijosConCasa, cuotaDeCasa, editarCasa, tarjetaCasa} from "../comun/vivienda.js";
// Núcleo en el móvil · datos y cuentas. Las fórmulas son las mismas que en el panel (../app.js): si cambia una allí, cámbiala aquí.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { calcPrestamos, esDebo } from '../comun/prestamos.js';
import { calcCaja, seisSaldos, filasCaja, realMes } from '../comun/caja.js';
import { crearAccesoSolicitudes } from '../comun/solicitudes.js?v=3';

// Proyecto de las solicitudes de las webs: tiene su propia sesión (la misma que usa el panel en este navegador)
const sol = createClient('https://obdetimymgchgqnlxbew.supabase.co', 'sb_publishable_vGYxgkMKDNJr1G0aq7vBMQ_lLUQfJqn', { auth: { storageKey: 'cos-sol', persistSession: true, autoRefreshToken: true } });

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const n = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v) || 0);
export const r2 = (v) => Math.round(n(v) * 100) / 100;
const eurF = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const eurC = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
export const eur = (v) => (Math.abs(n(v) % 1) > 0.001 ? eurC : eurF).format(r2(v));
const pad = (x) => String(x).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// la app puede quedarse abierta de un día para otro: la fecha se pide cada vez
export const hoy = () => ymd(new Date());
export const mesAct = () => hoy().slice(0, 7);
export const mesLabel = (m) => { const [y, mo] = m.split('-').map(Number); return cap(new Date(y, mo - 1, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(' de ', ' ')); };
export const mesNom = (m) => mesLabel(m).split(' ')[0].toLowerCase();
export const shiftMes = (m, d) => { const [y, mo] = m.split('-').map(Number); const t = new Date(y, mo - 1 + d, 1); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}`; };
export const dAdd = (s, k) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + k); return ymd(d); };
export const fechaDM = (s) => new Date(String(s).slice(0, 10) + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
export const hora = (s) => (s ? String(s).slice(0, 5) : '');
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export const N = { ok: false, error: {}, profiles: [], jobs: [], parts: [], expenses: [], eventos: [], metas: {}, inversiones: [], fin: null, banco: null, requests: [], solOk: false, peso: null, act: [], des: [], pc: null };
let sb = null, accesoSol = null;
export const conectar = (cliente) => { sb = cliente; accesoSol = crearAccesoSolicitudes(sb, sol); };
const chk = (...rs) => { for (const r of rs) if (r.error) throw r.error; };
async function todas(hacer) {
  const out = [];
  for (let i = 0; ; i += 1000) { const { data, error } = await hacer().range(i, i + 999); if (error) throw error; out.push(...data); if (data.length < 1000) return out; }
}

async function cargarNegocio() {
  const [p, j, jp, e, st] = await Promise.all([
    sb.from('profiles').select('id,full_name,role,account_status,is_active,deleted_at,salary_type,payment_method'),
    sb.from('jobs').select('id,job_type,client_name,client_phone,pickup_point,dropoff_point,work_point,job_date,start_time,status,price_type,price_amount,closed_price,total_cost,encargado_id,created_at').order('job_date', { ascending: false }),
    sb.from('job_participants').select('job_id,employee_id,amount_earned'),
    sb.from('expenses').select('id,expense_type,amount,expense_date,description,created_at').order('expense_date', { ascending: false }),
    sb.from('settlements').select('employee_id,amount,settlement_date,kind'), // (11-12) para lo pendiente de pagar al equipo (misma regla que payroll)
  ]);
  chk(p, j, jp, e);
  // si los pagos no se pueden leer, «sin dato» (null), nunca cero
  Object.assign(N, { profiles: p.data, jobs: j.data.map((x) => (/^(null|undefined)$/i.test(x.client_name || '') ? { ...x, client_name: null } : x)), parts: jp.data, expenses: e.data, settlements: st.error ? null : st.data });
}
async function cargarCentral() {
  const [ev, mt, inv] = await Promise.all([sb.from('cos_eventos').select('*').order('fecha'), sb.from('cos_metas').select('*'), sb.from('cos_inversiones').select('*').order('fecha', { ascending: false })]);
  chk(ev, mt, inv);
  N.eventos = ev.data; N.metas = Object.fromEntries(mt.data.map((x) => [x.mes, x])); N.inversiones = inv.data;
}
async function cargarDinero() {
  const desde = dAdd(hoy(), -120);
  const [c, f, d, m, mv, im, bm, cj] = await Promise.all([
    sb.from('fin_config').select('*').maybeSingle(), sb.from('fin_fijos').select('*').eq('activo', true).order('orden'), sb.from('fin_deudas').select('*').order('orden'),
    sb.from('fin_meses').select('*'), sb.from('fin_movs').select('*').order('fecha'),
    sb.from('fin_banco_importes').select('*').order('created_at', { ascending: false }).limit(60),
    todas(() => sb.from('fin_banco_movs').select('*').gte('fecha', desde).order('fecha', { ascending: false }).order('id')),
    sb.from('fin_caja').select('*').order('creado'),
  ]);
  chk(c, f, d, m, mv, im);
  N.fin = { config: c.data || {}, fijos: f.data.filter((x) => x.sentido !== 'ingreso'), ingFijos: f.data.filter((x) => x.sentido === 'ingreso'), deudas: d.data, meses: Object.fromEntries(m.data.map((x) => [x.mes, x])), movs: mv.data, caja: filasCaja(cj) };
  N.banco = { importes: im.data, movs: bm };
}
async function cargarSol() {
  N.requests = await accesoSol.listar();
  N.solOk = true;
}
// Peso y medidas de la báscula (27-12): solo lectura y aparte, para que un fallo aquí no afecte a lo demás
async function cargarPeso() {
  const { data, error } = await sb.from('cos_peso').select('fecha,kg,medidas').order('fecha', { ascending: false }).limit(60);
  if (error) throw error;
  N.peso = data;
}
// Personal (27-12): gimnasio, guitarra y sueño. Sin internet se guarda en el móvil y se envía al volver (la misma fila, sin repetirse).
const COLA = 'personal-cola', TABLA_N = { cos_actividades: ['act', 'inicio'], cos_descansos: ['des', 'acostado'] };
const cola = () => { try { return JSON.parse(localStorage.getItem(COLA) || '{}'); } catch { return {}; } }, ponCola = (c) => localStorage.setItem(COLA, JSON.stringify(c));
const sinRed = (e) => navigator.onLine === false || (!e?.code && /fetch|network|load failed/i.test(e?.message || ''));
function meterFila(tabla, fila) { const [k, o] = TABLA_N[tabla]; N[k] = [fila, ...N[k].filter((x) => x.id !== fila.id)].sort((a, b) => String(b[o]).localeCompare(String(a[o]))); }
export async function guardarFila(tabla, fila) {
  const { error } = await sb.from(tabla).upsert(fila), c = cola();
  if (error && !sinRed(error)) throw error;
  if (error) c[fila.id] = { tabla, fila }; else delete c[fila.id];
  ponCola(c); meterFila(tabla, { ...fila, pend: !!error }); return error ? 'cola' : 'ok';
}
export async function borrarFila(tabla, id) {
  const { error } = await sb.from(tabla).delete().eq('id', id); if (error) throw error;
  const c = cola(); delete c[id]; ponCola(c); const [k] = TABLA_N[tabla]; N[k] = N[k].filter((x) => x.id !== id);
}
async function cargarPersonal() {
  for (const { tabla, fila } of Object.values(cola())) await guardarFila(tabla, fila).catch((e) => console.warn('Personal: sigue pendiente', e?.code));
  const desde = new Date(Date.now() - 400 * 864e5).toISOString();
  const [a, d] = await Promise.all([todas(() => sb.from('cos_actividades').select('id,tipo,inicio,fin,nota,datos').gte('inicio', desde).order('inicio', { ascending: false }).order('id')), todas(() => sb.from('cos_descansos').select('id,acostado,levantado,nota').gte('acostado', desde).order('acostado', { ascending: false }).order('id'))]);
  N.act = a; N.des = d;
  for (const { tabla, fila } of Object.values(cola())) meterFila(tabla, { ...fila, pend: true });
}
export async function guardarPeso(fila) { const { error } = await sb.from('cos_peso').upsert({ ...fila, updated_at: new Date().toISOString() }); if (error) throw error; }
// El ordenador de Luis (27-12): su estado y las órdenes que se le mandan. La base comprueba que es él.
export async function cargarPc() {
  const { data, error } = await sb.from('cos_pc_estado').select('visto_at,estado').eq('id', 'laptop').maybeSingle(); if (error) throw error;
  const antes = JSON.stringify(N.pc?.estado || null); N.pc = data; return JSON.stringify(data?.estado || null) !== antes;
}
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export async function ordenPc(accion, datos, di) {
  const id = crypto.randomUUID(), T = () => sb.from('cos_pc_ordenes'), t0 = Date.now(); let recibida = false; // a Compay se le espera más: tiene que mirar la pantalla
  const { error } = await T().insert({ id, accion, datos }); if (error) return di('fallida', sinRed(error) ? 'no hay internet en el móvil, no se ha enviado' : error.message);
  di('enviada'); const fin = async (e, m, r) => { if (r) T().update({ respuesta: null }).eq('id', id).then(() => {}, () => {}); await cargarPc().catch(() => {}); di(e, m, r); };
  const mira = async () => { const { data } = await T().select('estado,motivo,respuesta').eq('id', id).maybeSingle(); return data; };
  while (Date.now() - t0 < (accion === 'noca' && recibida ? 13 * 60000 : 61000)) {
    await espera(Date.now() - t0 < 4000 ? 350 : Date.now() - t0 < 10000 ? 700 : 1500); const o = await mira().catch(() => null); if (!o) continue;
    if (o.estado === 'recibida') { recibida = true; di('recibida'); } else if (o.estado !== 'pendiente') return fin(o.estado === 'hecha' ? 'hecha' : 'fallida', o.motivo || '', o.respuesta);
  }
  // un minuto sin respuesta: se cancela para que no se haga después
  await T().update({ estado: 'cancelada', motivo: 'sin respuesta en un minuto', terminada_at: new Date().toISOString() }).eq('id', id).eq('estado', 'pendiente').then(() => {}, () => {});
  const o = await mira().catch(() => null); return fin(o?.estado === 'hecha' ? 'hecha' : 'fallida', o?.estado === 'hecha' ? '' : o?.estado === 'recibida' ? 'la recibió, pero no ha confirmado' : 'la laptop no contesta; orden cancelada');
}
export async function revisarSol(id, si) {
  const x = await accesoSol.revisar(id, si);
  const fila = N.requests.find(r => r.id === id);
  if (fila) fila.reviewed_at = x.reviewed_at ?? null;
}
export async function borrarSol(id) {
  await accesoSol.borrar(id);
  N.requests = N.requests.filter(x => x.id !== id);
}
export async function cargar(partes = ['negocio', 'central', 'dinero', 'sol', 'peso', 'personal', 'pc']) {
  const F = { negocio: cargarNegocio, central: cargarCentral, dinero: cargarDinero, sol: cargarSol, peso: cargarPeso, personal: cargarPersonal, pc: cargarPc };
  await Promise.all(partes.map((k) => F[k]().then(() => { delete N.error[k]; }, (e) => { console.warn('Tramo:', k, e); N.error[k] = e?.message || String(e); if (k === 'sol') N.solOk = false; })));
  N.ok = true;
}

// ================= negocio =================
export const TIPO = { mudanza: 'Mudanza', reforma: 'Reforma', montaje: 'Montaje' };
export const COL_TIPO = { mudanza: '#c2410c', reforma: '#15803d', montaje: '#1d4ed8' };
export const ESTADO = { pendiente: 'Pendiente', confirmado: 'Confirmado', en_curso: 'En curso', pendiente_revision: 'En revisión', finalizado: 'Finalizado', cancelado: 'Cancelado' };
export const WEB = { mudanzas360: 'Mudanzas360', obralocalmadrid: 'ObraLocal Madrid', armamuebles: 'ArmaMuebles', tramo: 'Tramo' };
export const nombre = (id) => N.profiles.find((p) => p.id === id)?.full_name || '';
export const lugar = (j) => (j.job_type === 'mudanza' ? [j.pickup_point, j.dropoff_point].filter(Boolean).join(' → ') : j.work_point) || '';
export const sinEncargado = (j) => !j.encargado_id && !N.parts.some((p) => p.job_id === j.id);
export const equipoDe = (j) => [...new Set([j.encargado_id, ...N.parts.filter((p) => p.job_id === j.id).map((p) => p.employee_id)].filter(Boolean))];
const ingresoJob = (j) => (j.status !== 'finalizado' ? 0 : n(j.closed_price ?? (j.price_type === 'fijo' ? j.price_amount : null) ?? j.total_cost));
export const precioJob = (j) => (j.status === 'finalizado' ? ingresoJob(j) : j.price_type === 'fijo' ? n(j.price_amount) : 0);
// Lo cobrado por trabajos terminados. Es lo único que cuenta para la meta del mes (Luis, 8-12).
export function empresaMes(m) {
  const js = N.jobs.filter((j) => j.job_date?.startsWith(m)), fin = js.filter((j) => j.status === 'finalizado');
  const ing = r2(fin.reduce((a, j) => a + ingresoJob(j), 0)), gas = r2(N.expenses.filter((e) => e.expense_date?.startsWith(m)).reduce((a, e) => a + n(e.amount), 0));
  const abiertos = js.filter((j) => ['confirmado', 'en_curso', 'pendiente_revision'].includes(j.status));
  return { ing, gas, ...realMes({ K: cajaEmp(), m, ing, gas }), nFin: fin.length, abiertos, previsto: r2(abiertos.reduce((a, j) => a + precioJob(j), 0)) };
}
// Lo facturado el mes pasado hasta el mismo día, para comparar igual con igual
export function facturadoAntes(m) {
  const ant = shiftMes(m, -1), dia = Number(hoy().slice(8));
  return r2(N.jobs.filter((j) => j.job_date?.startsWith(ant) && Number(j.job_date.slice(8, 10)) <= dia).reduce((a, j) => a + ingresoJob(j), 0));
}
const isoDow = (s) => ((new Date(s + 'T12:00').getDay() + 6) % 7) + 1;
function ocurre(ev, s) {
  if (s < ev.fecha || (ev.hasta && s > ev.hasta) || (ev.excepciones || []).includes(s)) return false;
  if (ev.repite === 'diario') return true;
  if (ev.repite === 'semanal') return (ev.dias_semana?.length ? ev.dias_semana : [isoDow(ev.fecha)]).includes(isoDow(s));
  if (ev.repite === 'mensual') return s.slice(8) === ev.fecha.slice(8);
  return s === ev.fecha;
}
// (21-12, Luis) Eventos en la pantalla principal, como los trabajos nuevos: los de hoy y mañana, y los creados en las últimas 24 h
// (con su próxima vez, hasta 30 días). Devuelve [{ ev, dia, nuevo }].
export function eventosAviso(ahora = new Date()) {
  const H = hoy(), M = dAdd(H, 1), L = [];
  for (const ev of N.eventos || []) {
    const ant = +ahora - Date.parse(ev.created_at), nuevo = ant >= 0 && ant < 86400000;
    let dia = null;
    for (let i = 0; i <= (nuevo ? 30 : 1) && !dia; i++) { const s = dAdd(H, i); if (ocurre(ev, s)) dia = s; }
    if (!dia || (dia === H && !ev.todo_el_dia && ev.hora_ini && hora(ev.hora_ini) < new Date().toTimeString().slice(0, 5))) continue;
    if (dia === H || dia === M || nuevo) L.push({ ev, dia, nuevo });
  }
  return L.sort((a, b) => a.dia.localeCompare(b.dia) || hora(a.ev.hora_ini || '').localeCompare(hora(b.ev.hora_ini || '')));
}
export const agendaDe = (s) => [
  ...N.jobs.filter((j) => j.job_date === s && j.status !== 'cancelado').map((j) => ({ t: hora(j.start_time), j })),
  ...N.eventos.filter((e) => ocurre(e, s)).map((ev) => ({ t: ev.todo_el_dia ? '' : hora(ev.hora_ini), ev })),
].sort((a, b) => a.t.localeCompare(b.t));

// Gimnasio: sale del calendario. Las próximas veces, hasta una semana
export const gimnasio = (dias = 7) => Array.from({ length: dias }, (_, i) => dAdd(hoy(), i)).flatMap((dia) => N.eventos.filter((e) => e.categoria === 'gimnasio' && ocurre(e, dia)).map((ev) => ({ dia, ev })));

// ================= mi dinero =================
export const bkDe = (b) => (/santander/i.test(b || '') ? 'Santander' : /imagin|caixa/i.test(b || '') ? 'Imagin' : /bbva/i.test(b || '') ? 'BBVA' : /efectivo/i.test(b || '') ? 'Efectivo' : 'Otro');
const enRango = (f, m) => (!f.desde || f.desde.slice(0, 7) <= m) && (!f.hasta || f.hasta.slice(0, 7) >= m);
const tocan = (L, m, pag) => L.filter((f) => typeof pag[f.id] === 'number' || (enRango(f, m) && (f.periodicidad !== 'anual' || (f.proxima_fecha || '').slice(0, 7) === m)));
export const fijosMes = (m, pag = {}) => fijosConCasa(tocan(N.fin.fijos, m, pag), pag);
export const ingFijosMes = (m, pag = {}) => tocan(N.fin.ingFijos, m, pag);
export function personalMes(m) {
  const F = N.fin; if (!F) return null;
  const md = F.meses[m] || {}, pag = cuotaDeCasa(md.pagados), nomina = md.nomina === null || md.nomina === undefined ? null : n(md.nomina);
  const mv = F.movs.filter((x) => x.mes === m), suma = (t, ok = () => true) => r2(mv.filter((x) => x.tipo === t && ok(x)).reduce((a, x) => a + n(x.monto), 0));
  const ahoMes = r2(mv.filter((x) => x.tipo === 'ahorro').reduce((a, x) => a + (x.sub === 'Retiro' ? -1 : 1) * n(x.monto), 0));
  const fijP = r2(fijosMes(m, pag).reduce((a, f) => a + (typeof pag[f.id] === 'number' ? pag[f.id] : 0), 0));
  const ingF = r2(ingFijosMes(m, pag).reduce((a, f) => a + (typeof pag[f.id] === 'number' ? pag[f.id] : 0), 0));
  const deudas = F.deudas.filter((d) => !esDebo(d)).map((d) => { const cob = r2(F.movs.filter((x) => x.tipo === 'cobro' && x.deuda_id === d.id).reduce((a, x) => a + n(x.monto), 0)); return { ...d, cob, pend: r2(Math.max(0, n(d.total) - cob)) }; });
  const varC = suma('variable', (x) => x.hecho && x.sub !== 'Traspaso'), extP = suma('extra', (x) => x.hecho && x.sub !== 'Traspaso'), cob = suma('cobro');
  return { m, pag, nomina, ref: n(F.config.sueldo_ref), deudas, varC, extP, cob, fijP, ingF, ahoMes, rec: r2((nomina || 0) + varC + cob + ingF), gas: r2(fijP + extP) };
}
export function casaMes(m) {
  const vivienda=N.fin?.meses?.[m]?.pagados?._vivienda; if(vivienda) return resumenCasa(vivienda);
  const total = n(N.fin.config.casa_total), parte = n(N.fin.fijos.find((f) => f.id === 'casa')?.monto); if (!total) return null;
  // lo que llega desde el día 25 cuenta para el mes siguiente, como la nómina
  const mesDe = (f) => (Number(f.slice(8, 10)) >= 25 ? shiftMes(f.slice(0, 7), 1) : f.slice(0, 7));
  const trans = N.banco.movs.filter((x) => x.destino === 'casa' && x.importe > 0 && mesDe(x.fecha) === m), herm = r2(trans.reduce((a, x) => a + n(x.importe), 0));
  const deben = r2(total - parte + n(N.fin.config.casa_internet));
  return { total, parte, herm, deben, faltan: r2(Math.max(0, deben - herm)), n: trans.length };
}
// Préstamos (11-12): la misma cuenta que el panel (comun/prestamos.js)
export const prestamos = () => calcPrestamos({ deudas: N.fin?.deudas || [], movs: N.fin?.movs || [], bancoMovs: N.banco?.movs || [] });
export function adelantos() {
  return prestamos().L.filter((p) => p.origen === 'banco' && p.sentido === 'me_deben').map((p) => ({ quien: p.quien, pagado: p.prestado, devuelto: p.devuelto, debe: r2(p.prestado - p.devuelto) }));
}
// Comida y Ocio son presupuesto (se gastan poco a poco): van en sus barras, no en la lista de pagos
const PRESUP = { comida: ['comida', 'restaurantes', 'supermercado'], ocio: ['ocio'] };
export function pagosMes(m) {
  const pm = personalMes(m); if (!pm) return null;
  const F = N.fin, esHoy = m === mesAct(), dHoy = Number(hoy().slice(8)), movsMes = N.banco.movs.filter((x) => x.fecha.startsWith(m));
  const sale = fijosMes(m, pm.pag).filter((f) => !PRESUP[f.id]).map((f) => {
    const ok = typeof pm.pag[f.id] === 'number', mv = movsMes.find((x) => x.fijo_id === f.id || (f.id === 'casa' && x.destino === 'casa' && x.importe < 0));
    const dia = f.dia || (f.proxima_fecha ? Number(f.proxima_fecha.slice(8)) : null), cta = mv ? bkDe(mv.banco) : f.banco ? bkDe(f.banco) : '';
    return { k: 'fijo', id: f.id, nombre: f.nombre, ok, dia, tarde: !ok && esHoy && dia && dia < dHoy, sub: [dia ? 'día ' + dia : '', cta && cta !== 'Otro' ? cta : ''].filter(Boolean).join(' · ') || 'Gasto fijo', imp: r2(ok ? pm.pag[f.id] : n(f.monto)) };
  });
  const enMes = (x) => (x.hecho ? x.mes === m : x.mes === m || (esHoy && x.mes < m));
  F.movs.filter((x) => enMes(x) && x.tipo === 'extra' && x.sub === 'Gasto variable').forEach((x) => sale.push({ k: 'var', id: x.id, nombre: x.concepto || 'Gasto variable', ok: !!x.hecho, sub: 'Gasto variable', imp: n(x.monto) }));
  const dn = n(F.config.dia_nomina) || 29, casa = casaMes(m);
  const entra = [{ k: 'nomina', id: 'nomina', nombre: 'Nómina', ok: pm.nomina !== null, sub: pm.nomina !== null ? 'Cobrada este mes' : `Suele llegar el ${dn}–30`, imp: pm.nomina ?? pm.ref }];
  if (casa) entra.push({ k: 'casa', id: 'casa', nombre: 'Casa', ok: !casa.faltan, sub: casa.faltan ? `Tus hermanos: ${eur(casa.herm)} de ${eur(casa.deben)}` : `Completa · ${casa.n} transferencias`, imp: casa.faltan || casa.herm });
  adelantos().filter((a) => a.debe > 0.009).forEach((a) => entra.push({ k: 'adelanto', id: a.quien, nombre: a.quien, ok: false, sub: `Cobrado ${eur(a.devuelto)} de ${eur(a.pagado)}`, pb: a.pagado > 0 ? (a.devuelto / a.pagado) * 100 : 0, imp: a.debe }));
  pm.deudas.filter((d) => d.pend > 0).forEach((d) => entra.push({ k: 'deuda', id: d.id, nombre: d.nombre, ok: false, sub: `Cobrado ${eur(d.cob)} de ${eur(d.total)}`, pb: n(d.total) > 0 ? (d.cob / n(d.total)) * 100 : 0, imp: d.pend }));
  ingFijosMes(m, pm.pag).forEach((f) => { const ok = typeof pm.pag[f.id] === 'number'; entra.push({ k: 'fijo', id: f.id, nombre: f.nombre, ok, sub: (f.hasta ? 'Ingreso temporal' : 'Ingreso fijo') + (f.dia ? ' · día ' + f.dia : ''), imp: r2(ok ? pm.pag[f.id] : n(f.monto)) }); });
  F.movs.filter((x) => enMes(x) && x.tipo === 'variable' && !x.hecho).forEach((x) => entra.push({ k: 'var', id: x.id, nombre: x.concepto || 'Ingreso', ok: false, sub: 'Pendiente de cobrar', imp: n(x.monto) }));
  F.movs.filter((x) => x.mes === m && x.hecho && x.sub !== 'Traspaso' && ['cobro', 'variable'].includes(x.tipo)).sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach((x) => {
    const d = x.tipo === 'cobro' && F.deudas.find((y) => y.id === x.deuda_id), b = bkDe(x.banco);
    entra.push({ k: x.tipo === 'variable' && x.sub === 'Ingreso variable' ? 'var' : 'cobro', id: x.id, nombre: d ? d.nombre : x.concepto || x.sub || 'Ingreso', ok: true, sub: `${fechaDM(x.fecha)}${b === 'Otro' ? '' : ' · ' + b}`, imp: n(x.monto) });
  });
  return { pm, sale: sale.sort((a, b) => (a.dia || 99) - (b.dia || 99)), entra };
}
export function presupuestos(m) {
  const pm = personalMes(m), ext = N.fin.movs.filter((x) => x.mes === m && x.tipo === 'extra' && x.hecho);
  return N.fin.fijos.filter((f) => PRESUP[f.id]).map((f) => ({ nombre: f.nombre, tope: n(f.monto), usado: r2(ext.filter((x) => PRESUP[f.id].includes(norm(x.sub))).reduce((a, x) => a + n(x.monto), 0) + (typeof pm.pag[f.id] === 'number' ? pm.pag[f.id] : 0)) }));
}
function efectivoMovs() {
  const F = N.fin, L = F.movs.filter((x) => bkDe(x.banco) === 'Efectivo' && x.hecho !== false && x.tipo !== 'ahorro').map((x) => ({ fecha: x.fecha || x.mes + '-01', nombre: x.concepto || x.sub || x.tipo, imp: x.tipo === 'extra' ? -n(x.monto) : n(x.monto), cta: 'Efectivo' }));
  const efe = new Set(F.fijos.filter((f) => bkDe(f.banco) === 'Efectivo').map((f) => f.id));
  for (const [mes, me] of Object.entries(F.meses)) for (const [id, v] of Object.entries(me.pagados || {})) if (efe.has(id) && typeof v === 'number') L.push({ fecha: mes + '-01', nombre: F.fijos.find((f) => f.id === id)?.nombre || id, imp: -n(v), cta: 'Efectivo' });
  return L;
}
// Lo apuntado a mano en un banco después de su último extracto (Nova, Mi dinero): baja o sube ya el saldo.
// Al importar el extracto siguiente deja de sumarse, porque el saldo del banco ya lo incluye (Luis, 9-12).
// (12-12) Lo enlazado a un movimiento del extracto ya está en su saldo, aunque se apunte después: no se suma otra vez.
const delExtracto = () => new Set((N.banco?.movs || []).flatMap((x) => [x.apuntado?.fin_mov, ...(x.apuntado?.fin_movs || [])]).filter(Boolean).map(String));
export const trasExtracto = (k, u, ya = delExtracto()) => r2(N.fin.movs.filter((x) => !(u && ya.has(String(x.id))) && x.hecho !== false && ['extra', 'variable', 'cobro'].includes(x.tipo) && bkDe(x.banco) === k && (!u || String(x.creado || '') > u.created_at)).reduce((a, x) => a + (x.tipo === 'extra' ? -1 : 1) * n(x.monto), 0));
// Saldos reales (26-12): la misma cuenta que el panel, comun/caja.js
export const cajaEmp = () => calcCaja({ caja: N.fin?.caja, efectivoAntes: N.fin?.config?.efectivo_empresa, jobs: N.jobs, expenses: N.expenses, total: ingresoJob });
export const saldosAhora = () => { const K = cajaEmp(); return { K, ...seisSaldos({ K, cuentas: cuentas().L, meDeben: prestamos().meDebenT }) }; };
export function cuentas() {
  const K = cajaEmp();
  const M = mesAct(), B = N.banco, mes = B.movs.filter((x) => x.fecha.startsWith(M) && !['transferencia', 'ignorar', 'casa'].includes(x.destino))
    // BBVA aún no tiene extractos: lo que entra y sale es lo apuntado a mano
    .concat(N.fin.movs.filter((x) => x.mes === M && x.hecho !== false && ['extra', 'variable', 'cobro'].includes(x.tipo) && bkDe(x.banco) === 'BBVA').map((x) => ({ banco: 'BBVA', importe: (x.tipo === 'extra' ? -1 : 1) * n(x.monto) })));
  const suma = (L, s, v) => r2(L.filter((x) => s * n(x[v]) > 0).reduce((a, x) => a + s * n(x[v]), 0));
  const L = ['Santander', 'Imagin', 'BBVA'].map((k) => { const u = B.importes.find((x) => x.banco === k), Mb = mes.filter((x) => bkDe(x.banco) === k); return { k, saldo: u && u.saldo_final !== null && u.saldo_final !== undefined ? r2(n(u.saldo_final) + trasExtracto(k, u) + K.banco(k, u.created_at) + (k === "Imagin" ? ajusteImagin(N.fin?.meses,u) : 0)) : k === 'BBVA' && N.fin.movs.some((x) => bkDe(x.banco) === k) ? r2(trasExtracto(k) + K.banco(k)) : null, nota: u ? `Según el extracto del ${fechaDM(u.created_at)}` : k === 'BBVA' ? 'Según lo que apuntes' : 'Sin extractos aún', ent: suma(Mb, 1, 'importe'), sal: suma(Mb, -1, 'importe') }; });
  const E = efectivoMovs(), Em = E.filter((x) => x.fecha.startsWith(M));
  L.push({ k: 'Efectivo', saldo: E.length ? r2(E.reduce((a, x) => a + x.imp, 0)) : null, nota: 'En mano', ent: suma(Em, 1, 'imp'), sal: suma(Em, -1, 'imp') });
  const A = N.fin.movs.filter((x) => x.tipo === 'ahorro').map((x) => ({ mes: x.mes, imp: (x.sub === 'Retiro' ? -1 : 1) * n(x.monto) })), Am = A.filter((x) => x.mes === M);
  L.push({ k: 'Ahorro', saldo: A.length ? r2(A.reduce((a, x) => a + x.imp, 0)) : null, nota: 'Lo que tienes apartado', ent: suma(Am, 1, 'imp'), sal: suma(Am, -1, 'imp') });
  return { L, hay: L.some((c) => c.saldo !== null), total: r2(L.reduce((a, c) => a + (c.saldo || 0), 0)) };
}
// «Transaccion Contactless En La Despensa, Madrid Es, Tarj. :*079921» → «La Despensa, Madrid»
const corto = (t) => String(t || '').replace(/^(Transaccion Contactless En|Compra( en)?) /i, '').replace(/(?: Es)?,? (?:Tarj\.|Tarjeta |Concepto[ :]|N[º°] Recibo|Ref\. ).*$/i, '').replace(/[:, ]+$/, '').trim() || 'Movimiento';
// Banco + efectivo + lo apuntado a mano que el banco aún no ha traído
export function movimientos() {
  const unidos = new Set(N.banco.movs.flatMap((x) => [x.apuntado?.fin_mov, ...(x.apuntado?.fin_movs || [])]).filter(Boolean));
  const CAT = { transferencia: 'Entre mis cuentas', casa: 'Casa', cobro: 'Te devolvieron', adelanto: 'Pago por otra persona', empresa: 'Empresa', nomina: 'Nómina', fijo: 'Gasto fijo' };
  return [
    ...N.banco.movs.filter((x) => x.destino !== 'ignorar').map((x) => ({ fecha: x.fecha, nombre: corto(x.contraparte || x.concepto), sub: x.categoria || CAT[x.destino] || '', cta: bkDe(x.banco), imp: n(x.importe), duda: x.clasif === 'pendiente' })),
    ...efectivoMovs(),
    ...N.fin.movs.filter((x) => x.hecho && ['extra', 'variable', 'cobro'].includes(x.tipo) && !['Efectivo', 'Otro'].includes(bkDe(x.banco)) && !unidos.has(x.id)).map((x) => ({ fecha: x.fecha, nombre: x.concepto || x.sub, sub: 'Apuntado a mano', cta: bkDe(x.banco), imp: x.tipo === 'extra' ? -n(x.monto) : n(x.monto) })),
    ...N.fin.movs.filter((x) => x.tipo === 'ahorro' && !unidos.has(x.id)).map((x) => ({ fecha: x.fecha, nombre: x.concepto || 'Ahorro', cta: 'Ahorro', imp: (x.sub === 'Retiro' ? -1 : 1) * n(x.monto) })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// ================= guardar (igual que el panel) =================
export const guardarCasa = (...args)=>guardarVivienda(sb,...args);
export async function guardarMes(m, patch) {
  // se relee la fila justo antes: si se ha marcado algo en el ordenador, no se pisa
  const { data: old, error: e1 } = await sb.from('fin_meses').select('*').eq('mes', m).maybeSingle(); if (e1) throw e1;
  const row = { mes: m, nomina: 'nomina' in patch ? patch.nomina : old?.nomina ?? null, pagados: { ...(old?.pagados || {}), ...(patch.pagados || {}) } };
  for (const k of Object.keys(row.pagados)) if (row.pagados[k] === null) delete row.pagados[k];
  const { error } = await sb.from('fin_meses').upsert(row); if (error) throw error;
}
// cierre del mes: solo toca la columna «cierre», sin pisar lo pagado ni la nómina
export async function guardarCierreMes(m, cierre) {
  const { data, error } = await sb.from('fin_meses').update({ cierre }).eq('mes', m).select('mes'); if (error) throw error;
  if (!data?.length) { const r = await sb.from('fin_meses').insert({ mes: m, pagados: {}, cierre }); if (r.error) throw r.error; }
  if (N.fin) N.fin.meses[m] = { ...(N.fin.meses[m] || { mes: m, pagados: {}, nomina: null }), cierre };
}
const meter = async (tabla, fila) => { const { error } = await sb.from(tabla).insert(fila); if (error) throw error; };
export const nuevoMov = (x) => meter('fin_movs', { hecho: true, ...x, mes: x.fecha.slice(0, 7) });
export async function cambiarMov(id, v) { const { error } = await sb.from('fin_movs').update(v).eq('id', id); if (error) throw error; }
export const nuevaNota = (texto) => meter('cos_notas', { texto: texto.slice(0, 2000), tipo: 'nota', para: 'bandeja', prioridad: 'media' });
export const nuevoEvento = (v) => meter('cos_eventos', { categoria: 'personal', repite: 'no', dias_semana: [], excepciones: [], hechos: [], ...v });
export async function guardarMeta(m, objetivo) { const { error } = await sb.from('cos_metas').upsert({ mes: m, objetivo, updated_at: new Date().toISOString() }); if (error) throw error; }

// Consultas mensuales de la vista Dinero: separadas del resumen antiguo del móvil.
export async function leerDineroMes(mes) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw new Error('Mes inválido');
  const desde = mes + '-01', hasta = shiftMes(mes, 1) + '-01';
  const rango = (tabla, campos, dia) => todas(() => sb.from(tabla).select(campos).gte(dia,desde).lt(dia,hasta).order(dia,{ascending:false}).order('id'));
  const lecturas = {
    banco: () => rango('fin_banco_movs','*','fecha'),
    manual: () => todas(() => sb.from('fin_movs').select('*').eq('mes',mes).order('fecha',{ascending:false}).order('id')),
    empresa: () => rango('expenses','id,expense_date,expense_type,description,amount','expense_date'),
    equipo: async () => {
      const columnas='id,employee_id,settlement_date,amount,kind,note';
      try { return await rango('settlements',columnas+',settlement_time','settlement_date'); }
      catch (e) { if (!['42703','PGRST204'].includes(e?.code)) throw e; return rango('settlements',columnas,'settlement_date'); }
    }
  };
  const salida={errores:{}};
  await Promise.all(Object.entries(lecturas).map(async ([k,consulta]) => {
    try { salida[k]=await consulta(); } catch { salida[k]=[]; salida.errores[k]=true; }
  }));
  return salida;
}
