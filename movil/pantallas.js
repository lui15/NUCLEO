import {renderUber, iniciarUber, resumenUberInicio, valorRangoUber,mesUber} from './uber.js?v=2';
import {solicitudDatos,solicitudMensaje,solicitudCanales} from '../comun/solicitud-contacto.js';
import {editarCasa, tarjetaCasa} from "../comun/vivienda.js";
import {guardarCasa} from "./datos.js";
// Núcleo en el móvil · pantallas nuevas (diseño aprobado por Luis el 8-12-2026): Inicio, Negocio, Mi dinero y Más, y las hojas del «+».
import { revisarSol, borrarSol, N, esc, n, r2, eur, hoy, mesAct, mesLabel, mesNom, shiftMes, dAdd, fechaDM, hora, cap, cargar, gimnasio, TIPO, COL_TIPO, ESTADO, WEB, nombre, lugar, sinEncargado, equipoDe, precioJob, empresaMes, facturadoAntes, agendaDe, eventosAviso, personalMes, casaMes, adelantos, pagosMes, presupuestos, cuentas, saldosAhora, movimientos, guardarMes, nuevoMov, cambiarMov, nuevaNota, nuevoEvento, guardarMeta } from './datos.js';
import { textoReal } from '../comun/caja.js';
import { calcTopes, topesHTML, pendienteEquipo, furgonetaDe } from '../comun/topes.js?v=3';
import { finanzasHTML, historialHTML, iniciarHistorial, guardarCierre } from './historial.js?v=20';
import { RANGOS, rangoDe, insignia } from './rangos.js?v=2';
import { iniciarPersonal, vPersonal, vArea, vSueno, vPeso, HOJAS, alAbrir } from './personal.js?v=1';
import { iniciarControl, vControl, vMensajes, HOJAS_C, despertarExtra, trasDespertar } from './control.js?v=11';
import { avisosTrabajo, telefonoWhatsApp } from '../comun/confirmar-trabajo.js?v=1';

const P={inversiones:'M3 17l6-6 4 4 8-8M15 7h6v6',banco:'M3 9l9-5 9 5M4 9h16M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 21h18',inicio:'M3 11 12 4l9 7v9H3zM9 20v-6h6v6',negocio:'M3 8h18v12H3zM8 8V5h8v3M3 13h18',dinero:'M3 6h18v13H3zM3 10h18M15 15h3',mas:'M4 7h16M4 12h16M4 17h16',plus:'M12 5v14M5 12h14',atras:'M15 5l-7 7 7 7',bell:'M6 9a6 6 0 1 1 12 0c0 6 2 8 2 8H4s2-2 2-8M10 21h4',nova:'M12 3v18M7 8v8M17 8v8M3 11v2M21 11v2',x:'M6 6l12 12M18 6L6 18',agentes:'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M17 14a6 6 0 0 1 5 6',webs:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',anuncios:'M4 10v4h3l9 5V5L7 10zM20 10v4',proyectos:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',informe:'M5 20V10M12 20V4M19 20v-7',cerebro:'M4 5h6l2 2h8v12H4z',ajustes:'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4',wid:'M7 3h10v18H7zM10 7h4v4h-4z',trabajos:'M2 6h12v11H2zM14 10h4l4 4v3h-8M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4',solicitudes:'M3 5h18v14H3zM3 7l9 7 9-7',calendario:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',equipo:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0',empresa:'M4 21V4h10v17M14 9h6v12M8 8h2M8 12h2M8 16h2M3 21h18',meta:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',captura:'M7 3H4v4M17 3h3v4M7 21H4v-4M17 21h3v-4M8 9h8M8 13h8M8 17h4',galeria:'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M16 9h.01',camara:'M3 7h4l2-3h6l2 3h4v13H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7',archivo:'M6 3h8l5 5v13H6zM14 3v5h5',visita:'M12 21s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12M12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4',evento:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 14s1 3 4 3 4-3 4-3M9 9h.01M15 9h.01',nota:'M5 4h14v16H5zM9 9h6M9 13h6',tarea:'M4 12l5 5L20 6',ahorro:'M12 3v12M7 10l5 5 5-5M4 20h16',busca:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5',
  menu:'M5.5 4h3A1.5 1.5 0 0 1 10 5.5v3A1.5 1.5 0 0 1 8.5 10h-3A1.5 1.5 0 0 1 4 8.5v-3A1.5 1.5 0 0 1 5.5 4M15.5 4h3A1.5 1.5 0 0 1 20 5.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 14 8.5v-3A1.5 1.5 0 0 1 15.5 4M5.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3A1.5 1.5 0 0 1 5.5 14M15.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5',
  actividad:'M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2M8.5 8V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V8M3 13h7M14 13h7M10 11.5h4v3h-4z',personal:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 21v-1a7 7 0 0 1 14 0v1',
  robot:'M12 6V3M10.5 3h3M7 6h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3M9 11v1.5M15 11v1.5M9 15.5h6M1.8 11v3.5M22.2 11v3.5',
  prioridad:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M12 11.9v.2',alarma:'M12 6a7 7 0 1 0 0 14 7 7 0 0 0 0-14M12 9.5V13l2.5 1.5M5 3 2.5 5.5M19 3l2.5 2.5M7 18.5 5 21M17 18.5l2 2.5',
  efectivo:'M4 6h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 18H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 6M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M6 9.5v.1M18 14.4v.1',libro:'M5 3h9l5 5v13H5zM14 3v5h5M8.5 12.5h7M8.5 16.5h7',
  peso:'M5 4h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 4M7.5 10a5 5 0 0 1 9 0h-9M12 10l1.5-2.5',empieza:'M8 5l11 7-11 7z',suena:'M8 5l11 7-11 7z',pausa:'M8 5v14M16 5v14',sol:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400',laptop:'M5 5h14v10H5zM2.500 19h19M5 15l-2.500 4M19 15l2.500 4',gym:'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',luna:'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5',musica:'M9 18V6l10-2v12M6.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M16.5 18.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5'};
export const I = (k) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;
export const CO = { inicio: '#d9430f', mas: '#a85f00', negocio: '#0f6a99', dinero: '#0f6b5b', avisos: '#0a6fb8', hablar: '#d9430f', notas: '#0a6fb8', ajustes: '#a85f00' };
const $ = (id) => document.getElementById(id);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
let X = null; // lo que presta app.js: toast, pintar, agentes(), porDecidir() y notas()
const E = { mes: mesAct(), cart: null, abierto: new Set(), act: 'empresa', din: 'personal' }; // act y din: pestaña abierta en Actividad y en Mi dinero
const G = { t: 'gasto', v: '', cat: 'Comida', cta: 'Efectivo' };

// ---------- piezas ----------
const COL_ICO = { bell: '#d9430f', calendario: '#0f6a99', informe: '#1e2f66', equipo: '#0f6b5b', trabajos: '#0f6a99', solicitudes: '#0f6b5b', tarea: '#0f6b5b', dinero: '#0f6a99', archivo: '#d9430f', ahorro: '#0f6b5b', meta: '#a85f00', proyectos: '#1e2f66' };
const card = (ico, t, h, x = '', id = '') => `<section class="card" style="--c:${COL_ICO[ico] || '#0f6a99'}"${id ? ` id="${id}"` : ''}><div class="ch"><h2><span class="ci">${I(ico)}</span>${esc(t)}</h2>${x}</div><div class="lista">${h}</div></section>`;
// pb = % cobrado (0 = no te han pagado nada, 100 = todo); solo para lo que te deben
const fila = ({ ini = '', t, s = '', r = '', hj = '', href = '', c = '', pb = null }) => { const tag = href ? 'a' : hj ? 'button' : 'div'; return `<${tag} class="f"${c ? ` style="--c:${c}"` : ''}${href ? ` href="${href}"` : hj ? ` data-hj="${esc(hj)}"` : ''}>${ini}<span class="t"><b>${esc(t)}</b><span>${esc(s)}</span>${pb === null ? '' : `<span class="cob" role="img" aria-label="${Math.round(pb)} % cobrado"><i style="width:${Math.max(0, Math.min(100, pb))}%"></i></span>`}</span>${r ? `<span class="r num">${r}</span>` : ''}</${tag}>`; };
const ico = (k) => `<span class="av ic">${I(k)}</span>`;
const av = (t) => `<span class="av">${esc(t)}</span>`;
const dia = (s) => { const [d, m] = fechaDM(s).replace('.', '').split(' '); return `<span class="dia"><b>${d}</b>${m}</span>`; };
const kpi = (l, v, i = '', cl = '') => `<div class="k ${cl}"><span>${esc(l)}</span><b class="num">${cif(v)}</b><i>${i}</i></div>`;
const vacio = (t) => `<div class="vacio">${esc(t)}</div>`;
const barra = (p) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
const anillo = (p) => `<div class="ring" role="img" aria-label="${p} % de la meta"><svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="34"/><circle cx="38" cy="38" r="34" pathLength="100" stroke-dasharray="${Math.min(100, p)} 100"${p ? '' : ' style="display:none"'}/></svg>${p} %</div>`;
const signo = (v) => `<span class="${v < 0 ? 'dn' : 'up'}">${v < 0 ? '−' : '+'}${eur(Math.abs(v))}</span>`;
const fallo = (...ks) => (ks.some((k) => N.error[k]) ? '<div class="aviso-fallo" role="alert"><span>No he podido cargar todos los datos. Lo que falta no es cero.</span><button data-recargar>Reintentar</button></div>' : '');
const cargando = () => '<div class="hueco" role="status" aria-label="Cargando"></div><div class="hueco b"></div><div class="hueco c"></div>';
const suma = (L) => r2(L.reduce((a, x) => a + x.imp, 0));
// Un trabajo: fecha, cliente e importe arriba; las direcciones y el equipo debajo, cada cosa en su línea
const jobFila = (j, conDia) => {
  const dirs = (j.job_type === 'mudanza' ? [j.pickup_point, j.dropoff_point] : [j.work_point]).filter(Boolean), eq = equipoDe(j).map((id) => nombre(id).split(' ')[0]).join(', '), h = conDia ? hora(j.start_time) : '';
  const r = sinEncargado(j) && j.status !== 'finalizado' ? '<span class="p mal">Sin encargado</span>' : precioJob(j) ? eur(precioJob(j)) : '';
  return `<button class="f job" style="--c:${COL_TIPO[j.job_type] || '#0f6a99'}" data-hj="${esc('job:' + j.id)}"><span class="jc">${conDia ? dia(j.job_date) : `<span class="dia h">${esc(hora(j.start_time) || '—')}</span>`}<span class="t"><b>${esc(j.client_name || 'Sin nombre')}</b><span>${esc([TIPO[j.job_type] || j.job_type, h].filter(Boolean).join(' · '))}</span></span>${r ? `<span class="r num">${r}</span>` : ''}</span>${dirs.length ? `<span class="jl">${dirs.map((d) => `<span>${esc(d)}</span>`).join('')}</span>` : ''}${eq ? `<span class="jp"><span>${esc(eq)}</span></span>` : ''}</button>`;
};
const cosaFila = (x) => (x.j ? jobFila(x.j) : fila({ ini: `<span class="dia h">${esc(x.t || '·')}</span>`, t: x.ev.titulo, s: x.ev.lugar || (x.t ? '' : 'Todo el día'), c: '#be185d' }));
const solFila = (r, pre = '') => fila({ ini: av((r.name || '?')[0].toUpperCase()), t: pre + (r.name || 'Sin nombre'), s: [r.service, WEB[r.source] || r.source].filter(Boolean).join(' · '), hj: 'sol:' + r.id, c: '#15803d' });
export const nuevas = () => (N.solOk ? N.requests.filter((r) => !r.reviewed_at).length : 0);

// ---------- INICIO ----------
const ocultos = () => { try { const o = JSON.parse(localStorage.getItem('hoy-ocultos') || '{}'); return o.dia === hoy() ? o.k : []; } catch { return []; } };
function pendientes() {
  const L = [], H = hoy();
  for (const r of N.requests.filter((x) => !x.reviewed_at)) L.push({ k: 'sol:' + r.id, t: 'Contestar a ' + (r.name || 'un cliente'), h: solFila(r, 'Contestar a ') });
  const otro = (k, o) => L.push({ k, t: o.t, h: fila(o) });
  for (const j of N.jobs) {
    if (j.status === 'pendiente_revision') otro('rev:' + j.id, { ini: av('!'), t: `Revisar ${(TIPO[j.job_type] || 'trabajo').toLowerCase()} · ${j.client_name || ''}`, s: 'Es del ' + fechaDM(j.job_date), hj: 'job:' + j.id, c: '#b45309' });
    else if (['confirmado', 'en_curso'].includes(j.status) && j.job_date >= H && j.job_date <= dAdd(H, 1) && sinEncargado(j)) otro('job:' + j.id, { ini: av('!'), t: `Falta encargado · ${j.client_name || ''}`, s: (j.job_date === H ? 'Hoy' : 'Mañana') + (j.start_time ? ' a las ' + hora(j.start_time) : ''), hj: 'job:' + j.id, c: '#b91c1c' });
  }
  const dudas = (N.banco?.movs || []).filter((x) => x.clasif === 'pendiente').length;
  if (dudas) otro('banco:' + dudas, { ini: av('€'), t: `${dudas} movimiento${dudas > 1 ? 's' : ''} del banco sin confirmar`, s: 'Falta decir qué fue', hj: 'movs', c: '#047857' });
  for (const a of X.agentes()) otro('ag:' + a.k, { ini: av(a.icono), t: a.titulo, s: a.sub, href: '#avisos', c: '#c2410c' });
  const oc = ocultos();
  return L.filter((x) => !oc.includes(x.k));
}
export function avisosTrabajosHTML(desde = 'inicio') {
  if (!N.ok || N.error.negocio) return '';
  const avisos = avisosTrabajo(N.jobs);
  if (!avisos.length) return '';
  const filas = avisos.map(({ j, nuevo, manana }) => {
    const tipo = TIPO[j.job_type] || 'Trabajo';
    const cliente = j.client_name || 'Cliente sin nombre';
    const cuando = manana ? 'Mañana' : j.job_date === hoy() ? 'Hoy' : fechaDM(j.job_date) || 'Sin fecha';
    const h = hora(j.start_time);
    const url = '#trabajos?' + new URLSearchParams({job:j.id, desde}).toString();
    const tieneWa = !!telefonoWhatsApp(j.client_phone);
    return `<article class="av-trabajo" style="--av-c:${COL_TIPO[j.job_type] || '#0f6a99'}" aria-label="${esc(tipo + ' · ' + cliente)}">
      <a class="av-trabajo-ficha" href="${esc(url)}" aria-label="Ver trabajo: ${esc(tipo + ' · ' + cliente)}">
        <div class="av-trabajo-meta"><span class="av-trabajo-dia">${esc(cuando)}</span>${nuevo ? '<span class="av-trabajo-nuevo">Nuevo trabajo</span>' : ''}<span class="av-trabajo-hora num">${esc(h || 'Sin hora')}</span></div>
        <div class="av-trabajo-info"><span>${esc(tipo)}</span><h3>${esc(cliente)}</h3>${manana ? `<p>${tieneWa ? 'Pide confirmación al cliente' : 'Falta un teléfono válido para confirmar por WhatsApp'}</p>` : ''}</div>
      </a>
      ${tieneWa ? `<a class="b2 wa av-trabajo-wa" href="${esc(url + '&wa=1')}">Confirmar por WhatsApp</a>` : ''}
    </article>`;
  }).join('');
  return card('bell', 'Avisos de trabajos', filas);
}
// (21-12, Luis) Los eventos (visitas, cosas personales…) salen aquí igual que un trabajo nuevo
function avisosEventosHTML() {
  if (!N.ok || N.error.central) return '';
  const L = eventosAviso();
  if (!L.length) return '';
  const H = hoy(), M = dAdd(H, 1);
  const filas = L.map(({ ev, dia, nuevo }) => {
    const cuando = dia === H ? 'Hoy' : dia === M ? 'Mañana' : cap(new Date(dia + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }));
    const h = ev.todo_el_dia ? 'Todo el día' : hora(ev.hora_ini) || 'Sin hora';
    const sub = [ev.lugar, ev.notas && ev.notas !== ev.lugar ? ev.notas : ''].filter(Boolean).join(' · ');
    return `<article class="av-trabajo" style="--av-c:#be185d" aria-label="${esc('Evento · ' + ev.titulo)}">
      <a class="av-trabajo-ficha" href="#calendario" aria-label="Ver en el calendario: ${esc(ev.titulo)}">
        <div class="av-trabajo-meta"><span class="av-trabajo-dia">${esc(cuando)}</span>${nuevo ? '<span class="av-trabajo-nuevo">Nuevo evento</span>' : ''}<span class="av-trabajo-hora num">${esc(h)}</span></div>
        <div class="av-trabajo-info"><span>${esc(ev.categoria === 'personal' ? 'Personal' : ev.categoria === 'visita' ? 'Visita' : 'Evento')}</span><h3>${esc(ev.titulo)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
      </a>
    </article>`;
  }).join('');
  return card('calendario', 'Próximos eventos', filas);
}
// Tu dinero ahora (26-12): empresa, ahorros y personal por separado. Para cobrar o cambiar la caja se abre Empresa.
const enl = (href, t) => `<a class="enl" href="${href}">${t}</a>`;
const caja = (h, x = '') => `<div class="caja${x}">${h}</div>`;
function saldosHTML(enInicio = true) {
  if (!N.fin || N.error.dinero || N.error.negocio) return '';
  const S = saldosAhora(), k = (href, l, v, i, cl) => `<a class="k ${cl}" href="${href}"><span>${l}</span><b class="num">${cif(v)}</b><i>${i}</i></a>`;
  return card('dinero', 'Tu dinero ahora', `<div class="g2">${k('#empresa-dinero', 'Empresa', S.K.efectivo === null ? '—' : eur(S.empresa), S.K.tarjeta && enInicio ? `debes ${eur(S.K.tarjeta)} de la tarjeta` : 'en efectivo', 'kc-petroleo')}${k('#dinero?ir=ahorro', 'Ahorros', eur(S.ahorro), 'apartado', 'kc-ambar')}${k('#dinero?t=personal', 'Personal', eur(S.personal), 'en efectivo', 'kc-turquesa')}${k('#empresa-dinero', 'Por cobrar', eur(S.K.lista ? S.porCobrar : S.otros), S.K.lista ? `trabajos ${eur(S.trabajos)} · otras ${eur(S.otros)}` : 'sin contar trabajos', 'kc-granate')}${k('#dinero?ir=efectivo', 'Total efectivo', eur(S.efectivo), 'empresa + ahorros + personal', 'kc-verde')}${k('#banco', 'En bancos', eur(S.banco), S.bancos.map((b) => `${b.k} ${b.saldo === null ? '—' : eur(b.saldo)}`).join(' · '), 'kc-violeta')}</div>`, enInicio ? enl('#dinero?t=general', 'Mi dinero ›') : '', 'saldos');
}
// Pestañas de una pantalla: g = grupo (act, din), L = [clave, texto]
const pestanas = (g, L) => `<div class="pest" role="group" aria-label="Vista">${L.map(([k, l]) => `<button type="button" data-tab="${g}:${k}" aria-pressed="${E[g] === k}">${l}</button>`).join('')}</div>`;
function vInicio() {
  if (!N.ok) return cargando();
  const m = mesAct(), H = hoy(), em = empresaMes(m), obj = n(N.metas[m]?.objetivo), p = obj ? Math.round((em.ing / obj) * 100) : 0;
  const ant = facturadoAntes(m), dif = ant ? Math.round(((em.ing - ant) / ant) * 100) : 0, ver = E.abierto.has('aten');
  const A = pendientes(), jh = N.jobs.filter((j) => j.job_date === H && j.status !== 'cancelado'), ag = agendaDe(H), man = agendaDe(dAdd(H, 1)), si = X.porDecidir();
  const van = [...new Set(jh.flatMap(equipoDe))], negOk = !N.error.negocio, meta = negOk && !N.error.central, pes = N.peso?.[0];
  const atencion = A.slice(0, ver ? 99 : 3).map((x) => `<div class="fx">${x.h}<button class="ico qui" data-ocultar="${esc(x.k)}" aria-label="Ocultar hasta mañana: ${esc(x.t)}">${I('x')}</button></div>`).join('') + (A.length > 3 ? `<button class="vt" data-abre="aten">${ver ? 'Ver menos' : `Ver los ${A.length}`}</button>` : '');
  return `${fallo('negocio', 'central', 'dinero')}
  ${A.length ? card('bell', 'Qué requiere tu atención', atencion, enl('#prioridades', 'Prioridades ›')) : ''}
  ${avisosTrabajosHTML()}
  ${card('calendario', 'Tu actividad hoy', `<div class="g3">${[['#trabajos', negOk ? jh.length : '—', 'Trabajos'], ['#solicitudes', N.solOk ? nuevas() : '—', 'Solicitudes'], ['#propuestas', si, 'Decisiones']].map((x) => `<a class="k" href="${x[0]}"><b class="num">${x[1]}</b><span>${x[2]}</span></a>`).join('')}</div>`, enl('#calendario', 'Ver agenda'))}
  ${saldosHTML()}
  ${meta ? card('informe', 'Objetivos del mes', caja(`${obj ? `<p class="lin">${I('negocio')}<b>Empresa · ${eur(em.ing)} de ${eur(obj)}</b><em class="num">${p} %</em></p>${barra(p)}` : `<p class="lin">${I('negocio')}<b>Empresa · ${eur(em.ing)}, sin meta puesta</b></p>`}
    ${((R) => `<p class="rango-l">${insignia(R.r)}<span>Rango <b style="--rc:${R.r.c}">${R.r.n}</b>${R.sig ? ` · faltan ${eur(R.falta)} para ${R.sig.n}` : ''}</span></p>`)(rangoDe(em.ing, RANGOS.empresa))}
    <p class="sub">Te queda ${eur(em.margen)} · ${esc(textoReal(em, eur))}</p>
    <p class="sub">${dif ? `<span class="${dif > 0 ? 'up' : 'dn'}">${dif > 0 ? '▲' : '▼'} ${Math.abs(dif)} %</span> frente al ${Number(H.slice(8))} de ${mesNom(shiftMes(m, -1))}` : `${em.nFin} trabajo${em.nFin === 1 ? '' : 's'} terminado${em.nFin === 1 ? '' : 's'}`}${em.previsto ? ` · por hacer ${eur(em.previsto)}` : ''}</p>
    <a class="sub" href="#actividad?t=uber">${resumenUberInicio()} ›</a>
    <button class="b2" data-hj="meta">${obj ? 'Cambiar meta' : 'Poner meta del mes'}</button>`), enl('#actividad?t=empresa', 'Actividad ›')) : ''}
  ${card('calendario', 'Lo siguiente', (ag.map(cosaFila).join('') || vacio('Hoy no tienes nada en la agenda.')) + (man.length ? `<p class="dia-sep">Mañana</p>${man.map(cosaFila).join('')}` : ''), enl('#calendario', 'Calendario ›'))}
  ${avisosEventosHTML()}
  ${van.length ? card('equipo', 'Equipo hoy', van.map((id) => fila({ ini: av(nombre(id)[0] || '?'), t: nombre(id), s: jh.filter((j) => equipoDe(j).includes(id)).map((j) => `${hora(j.start_time)} ${TIPO[j.job_type] || ''}`).join(' · ') })).join(''), enl('#equipo', 'Equipo ›')) : ''}
  ${pes ? fila({ ini: ico('peso'), t: `Peso · ${kilos(pes.kg)}`, s: 'Última medida, ' + fechaDM(pes.fecha), r: '›', href: '#peso' }) : ''}`;
}

// Compromisos del mes: la barra por topes (encargado, furgoneta, equipo y luego dinero limpio) de comun/topes.js
function compromisos(em) {
  const T = calcTopes({ ing: em.margen, previsto: em.previsto, furgoneta: N.fin ? furgonetaDe(N.fin.fijos) : null, equipo: pendienteEquipo({ profiles: N.profiles, parts: N.parts, settlements: N.settlements }) });
  return card('dinero', 'Compromisos del mes', `<div class="k ver ancho topes">${topesHTML(T, { mes: mesNom(mesAct()), esc, eur, base: 'Te queda' })}</div>`);
}
// Rango del mes y escalera completa. valor null = sin datos todavía (no es cero)
function rangoHTML(quien, escala, valor, pie = '') {
  const R = rangoDe(valor, escala), sin = valor === null;
  return caja(`<div class="rango-c">${insignia(R.r)}<div><p class="rango-et">Nivel actual · ${quien}</p><b class="rango-g" style="--rc:${R.r.c}">${R.r.n}</b></div>${sin ? '' : `<em class="num">${R.p} %</em>`}</div>
    ${sin ? '<p class="rango-f">Sin jornadas apuntadas todavía</p>' : `<p class="rango-f num">Llevas ${eur(valor)}</p>${barra(R.p)}${R.sig ? `<p class="rango-x num"><span>${eur(R.r.desde)}</span><span>${eur(R.sig.desde)}</span></p>` : ''}<p class="rango-f">${R.sig ? `Te faltan ${eur(R.falta)} para ${R.sig.n}` : 'Estás en el rango más alto'}</p>`}
    ${pie ? `<p class="sub">${pie}</p>` : ''}`, ' rango');
}
function escaleraHTML(escala, valor) {
  const R = rangoDe(valor, escala), gs = [...new Set(escala.map((x) => x.g))], ga = gs.indexOf(R.r.g);
  return card('meta', 'Rangos del mes', caja(gs.map((g, k) => {
    const L = escala.filter((x) => x.g === g);
    return `<div class="esc-g${k > ga ? ' luego' : ''}"><div class="esc-f">${insignia(L[0], 0)}<div><b style="--rc:${L[0].c}">${g}</b><span>${L[0].nota}</span></div>${k === ga ? '<em>Estás aquí</em>' : k < ga ? '<em class="ok">Conseguido</em>' : ''}</div>
      <ol class="esc-p">${L.map((x) => { const i = escala.indexOf(x); return `<li class="${i === R.i ? 'ya' : i < R.i ? 'ok' : ''}"${i === R.i ? ' aria-current="step"' : ''}><b>${x.n}</b><span class="num">${x.desde ? eur(x.desde) : 'Inicio'}</span></li>`; }).join('')}</ol></div>`;
  }).join('')));
}
// ---------- ACTIVIDAD: mi empresa y Uber, por separado ----------
function vActividad() {
  if (!N.ok) return cargando();
  return `${pestanas('act', [['empresa', 'Mi empresa'], ['uber', 'Uber y Cabify']])}${E.act === 'uber' ? vUber() : vEmpresa()}`;
}
function nivelUber(v) {
  const R = rangoDe(v, RANGOS.uber), sin = v === null;
  return `<section class="u-nivel" style="--rc:${R.r.c};--ro:${R.r.o}">
    <div class="u-cab"><span>Tu nivel de ${mesUber()}</span>${sin ? '' : `<b class="num">${R.p} %</b>`}</div>
    <div class="u-med">${insignia(R.r)}</div><strong class="u-nom">${R.r.n}</strong>
    <p class="u-fal num">${sin ? 'Sin jornadas apuntadas todavía' : R.sig ? `Te faltan <b>${eur(R.falta)}</b> para ${R.sig.n}` : 'Estás en el rango más alto'}</p>
    <div class="u-bar"><i style="width:${sin ? 0 : R.p}%"></i></div>
    ${R.sig ? `<div class="u-ext num"><span>${eur(R.r.desde)}</span><b>${sin ? '' : eur(v)}</b><span>${eur(R.sig.desde)}</span></div>` : `<div class="u-ext num"><b>${eur(v)}</b></div>`}
    <ol class="u-pas">${RANGOS.uber.filter((x) => x.d === 1).map((x) => `<li${x.g === R.r.g ? ' class="ya" aria-current="step"' : ''}>${insignia(x, 0)}<b style="color:${x.c}">${x.g}</b><small class="num">${x.desde ? eur(x.desde) : 'Inicio'}</small></li>`).join('')}</ol></section>`;
}
function vUber() { const v = valorRangoUber(); return N.error.personal ? renderUber() : renderUber(nivelUber(v)) + escaleraHTML(RANGOS.uber, v); }
function vEmpresa() {
  const mes = mesAct(), H = hoy(), em = empresaMes(mes), obj = N.error.central ? 0 : n(N.metas[mes]?.objetivo), p = obj ? Math.round((em.ing / obj) * 100) : 0;
  const gn = N.expenses.filter((e) => e.expense_date?.startsWith(mes)).length;
  const prox = N.jobs.filter((j) => ['pendiente', 'confirmado', 'en_curso', 'pendiente_revision'].includes(j.status)).sort((a, b) => a.job_date.localeCompare(b.job_date)), ahora = prox.filter((j) => j.job_date.slice(0, 7) <= mes), luego = prox.filter((j) => j.job_date.slice(0, 7) > mes), sumaJ = (L) => eur(L.reduce((a, j) => a + precioJob(j), 0)), fin = N.jobs.filter((j) => j.status === 'finalizado' && j.job_date <= H).slice(0, 5);
  const sol = N.requests.filter((r) => !r.reviewed_at);
  const negocio = N.error.negocio ? '' : `${rangoHTML('Tramo', RANGOS.empresa, em.ing, obj ? `Meta de ${mesNom(mes)}: ${p} % de ${eur(obj)}` : 'Sin meta puesta')}
  ${card('dinero', 'Tus números', `<div class="g2">${kpi('Cobrado', eur(em.cobrado), `${em.nFin} trabajo${em.nFin === 1 ? '' : 's'} terminado${em.nFin === 1 ? '' : 's'}`, 'kc-verde')}${kpi('Pendiente', eur(em.falta), 'terminado y sin cobrar', 'kc-ambar')}${kpi('Gastos', eur(em.gasPagado), `${gn} apunte${gn === 1 ? '' : 's'}${em.gas - em.gasPagado > 0.009 ? ` · ${eur(r2(em.gas - em.gasPagado))} con tarjeta` : ''}`, 'kc-granate')}${kpi('Te queda', eur(em.margen), em.tarjeta ? `tras gastos y tarjeta (${eur(em.tarjeta)})` : 'tras gastos', 'kc-petroleo')}</div>`, enl('#dinero?t=empresa', 'Ver finanzas ›'), 'caja')}
  ${escaleraHTML(RANGOS.empresa, em.ing)}
  ${compromisos(em)}
  ${card('trabajos', 'Por hacer en ' + mesNom(mes), (ahora.length ? `<p class="sub">${ahora.length} trabajo${ahora.length === 1 ? '' : 's'} · ${sumaJ(ahora)}</p>` : '') + ahora.map((j) => jobFila(j, true)).join('') || vacio('No hay trabajos por hacer este mes.'), enl('#trabajos', 'Trabajos ›'))}
  ${luego.length ? card('calendario', 'Próximos meses', `<p class="sub">${luego.length} trabajo${luego.length === 1 ? '' : 's'} · ${sumaJ(luego)}</p>` + luego.map((j) => jobFila(j, true)).join('')) : ''}`;
  return `${fallo('negocio')}${negocio}
  ${card('solicitudes', 'Solicitudes nuevas', N.solOk ? sol.map((r) => solFila(r)).join('') || vacio('Todas contestadas.') : vacio('Solicitudes todavía no está conectado. Tu dinero y tus trabajos sí están al día.'), enl('#solicitudes', 'Solicitudes ›'))}
  ${N.error.negocio ? '' : card('tarea', 'Últimos terminados', fin.map((j) => jobFila(j, true)).join('') || vacio('Ninguno todavía.'))}
  ${N.error.negocio ? '' : historialHTML('empresa', mes)}
  <a class="b2" href="#trabajos">Crear o cambiar trabajos</a>`;
}

const kilos = (v) => Number(v).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' kg';
// ---------- PRIORIDADES: todo lo que espera por Luis, junto ----------
function vPrioridades() {
  if (!N.ok) return cargando();
  const A = pendientes(), nt = X.importantes();
  return `${fallo('negocio', 'central', 'dinero')}
  ${card('bell', 'Espera por ti', A.map((x) => `<div class="fx">${x.h}<button class="ico qui" data-ocultar="${esc(x.k)}" aria-label="Ocultar hasta mañana: ${esc(x.t)}">${I('x')}</button></div>`).join('') || vacio('Todo hecho por hoy.'))}
  ${nt.length ? card('nota', 'Notas importantes', nt.map((x) => fila({ ini: ico('nota'), t: x.texto.slice(0, 160), href: '#notas' })).join(''), enl('#notas', 'Notas ›')) : ''}`;
}

// ---------- MI DINERO ----------
const COL_CTA = { Santander: '#d8062c', Imagin: '#0f6a99', BBVA: '#0a2f6b', Efectivo: '#0d7a66', Ahorro: '#fca311', Empresa: '#b45309' };
// Cifra grande con los céntimos y el € más pequeños
const cif = (t) => String(t).replace(/(,\d+)?(\s?€)$/, '<u>$1$2</u>');
const tic = (L) => `<div class="tic" aria-hidden="true">${[...L].sort((a, b) => Number(b.ok) - Number(a.ok)).map((x) => `<i class="${x.ok ? 'si' : ''}"></i>`).join('')}</div>`;
const MARCA = ['fijo', 'var', 'nomina', 'deuda']; // casa y adelantos los da el banco: no se marcan a mano
const pagoFila = (l, x) => `<div class="f ${x.ok ? 'hecho' : ''}">${MARCA.includes(x.k) ? `<button class="cx" role="checkbox" aria-checked="${!!x.ok}" aria-label="${esc(x.nombre)}" data-cx="${l}|${x.k}|${esc(x.id)}"></button>` : '<span class="cx no" aria-hidden="true"></span>'}<span class="t"><b>${esc(x.nombre)}</b><span>${x.tarde ? '<em class="dn">Atrasado · </em>' : ''}${esc(x.sub || '')}</span>${x.pb === undefined ? '' : `<span class="cob" role="img" aria-label="${Math.round(x.pb)} % cobrado"><i style="width:${Math.max(0, Math.min(100, x.pb))}%"></i></span>`}</span><span class="r num">${eur(x.imp)}</span></div>`;
function listaPagos(l, L, txt) {
  const si = L.filter((x) => x.ok), no = L.filter((x) => !x.ok);
  return (no.map((x) => pagoFila(l, x)).join('') || vacio(l === 'sale' ? 'Todo pagado este mes.' : 'Todo cobrado este mes.')) + (si.length ? `<details data-det="${l}"${E.abierto.has(l) ? ' open' : ''}><summary>${txt} (${si.length}) · ${eur(suma(si))}</summary>${si.map((x) => pagoFila(l, x)).join('')}</details>` : '');
}
function cartera(L) {
  const est = (c, i) => `style="--c:${COL_CTA[c.k]};view-transition-name:cta${i}"`, mc = mesNom(mesAct()).slice(0, 3);
  const cara = (c) => `<span class="cab2"><span>${c.k}</span><b class="num">${c.saldo === null ? '—' : cif(eur(c.saldo))}</b></span><span class="nu">${esc(c.nota)}</span>${c.k === 'Empresa' ? '' : `<span class="mv"><span>Entró en ${mc}.<em class="num">${eur(c.ent)}</em></span><span>Salió en ${mc}.<em class="num">${eur(c.sal)}</em></span></span>`}`;
  if (E.cart === null) return `<div class="pila" id="pila">${L.map((c, i) => `<button class="cta" ${est(c, i)} data-cart="${i}" aria-label="Abrir ${c.k}, ${c.saldo === null ? 'sin saldo' : eur(c.saldo)}">${cara(c)}</button>`).join('')}</div>`;
  return `<div><div class="cuentas" id="carr" tabindex="0" aria-label="Mis tarjetas, desliza">${L.map((c, i) => `<article class="cta" ${est(c, i)}>${cara(c)}<div class="bl${c.k === 'Ahorro' ? ' tres' : ''}">${c.k === 'Ahorro' ? '<button data-hj="aho:Apartar">Apartar</button><button data-hj="aho:Sacar">Sacar</button>' : ''}${c.k === 'Empresa' ? '' : `<button data-mov-personal="${esc(c.k)}">Movimientos personales</button>`}</div></article>`).join('')}</div><div class="punt" aria-hidden="true">${L.map((c, i) => `<i class="${i === E.cart ? 'on' : ''}"></i>`).join('')}</div></div>`;
}
const movFila = (m) => fila({ ini: dia(m.fecha), t: m.nombre, s: [m.sub, m.cta === 'Otro' ? '' : m.cta].filter(Boolean).join(' · '), r: signo(m.imp) + (m.duda ? '<br><span class="p av2">¿Qué fue?</span>' : '') });
function mesBarras(L) {
  const top = Math.max(1, ...L.flatMap((x) => [x.rec, x.gas])), alto = (v) => Math.round((v / top) * 100);
  return `<div class="ley"><span>Ingresos</span><span>Gastos</span></div><div class="mm" aria-hidden="true">${[...L].reverse().map((x) => `<div><p><i style="height:${alto(x.rec)}%"></i><i style="height:${alto(x.gas)}%"></i></p>${cap(mesNom(x.m).slice(0, 3))}</div>`).join('')}</div>`;
}
// Mi dinero: General (todo junto), Personal (cuentas, pagos y cobros) y Empresa, sin mezclar
function vDinero() {
  const b = pestanas('din', [['general', 'General'], ['personal', 'Personal'], ['empresa', 'Empresa']]);
  if (!N.ok) return b + cargando();
  if (E.din === 'general') return b + saldosHTML(false) + finanzasHTML(E.mes);
  if (E.din === 'empresa') {
    const em = empresaMes(E.mes);
    return `${b}${fallo('negocio', 'dinero')}${N.error.negocio ? '' : card('empresa', 'Empresa en ' + mesNom(E.mes), `<div class="g2">${kpi('Facturado', eur(em.ing), `${em.nFin} trabajo${em.nFin === 1 ? '' : 's'} terminado${em.nFin === 1 ? '' : 's'}`, 'kc-verde')}${kpi('Pendiente', eur(em.falta), 'terminado y sin cobrar', 'kc-ambar')}${kpi('Gastos', eur(em.gasPagado), 'ya pagados', 'kc-granate')}${kpi('Te queda', eur(em.margen), 'cobrado menos gastos y tarjeta', 'kc-petroleo')}</div>`, enl('#actividad?t=empresa', 'Actividad ›'))}${historialHTML('empresa', E.mes, true)}<a class="b2" href="#empresa-dinero">Cobrar trabajos y ver la caja</a>`;
  }
  return b + vDineroLegado() + historialHTML('personal', E.mes);
}
function vDineroLegado() {
  if (!N.ok) return cargando();
  if (!N.fin) return fallo('dinero') || vacio('No hay datos de dinero.');
  const m = E.mes, esHoy = m === mesAct(), { pm, sale, entra } = pagosMes(m), C = cuentas(), fp = sale.filter((x) => !x.ok), fc = entra.filter((x) => !x.ok);
  const meses = [0, -1, -2, -3].map((k) => personalMes(shiftMes(m, k))).filter((x) => x.rec || x.gas);
  const casa = casaMes(m), ade = adelantos().filter((a) => a.debe > 0.009), deu = pm.deudas.filter((d) => d.pend > 0);
  const personas = (casa && !casa.detalle ? fila({ ini: av('C'), t: 'Casa', s: `Tú pones ${eur(casa.parte)} · te han pasado ${eur(casa.herm)} de ${eur(casa.deben)}`, pb: casa.deben > 0 ? (casa.herm / casa.deben) * 100 : 0, r: casa.faltan ? `Faltan ${eur(casa.faltan)}` : '<span class="p ok">Completa</span>' }) : '')
    + ade.map((a) => fila({ ini: av(a.quien[0]), t: a.quien, s: `Cobrado ${eur(a.devuelto)} de ${eur(a.pagado)}`, pb: a.pagado > 0 ? (a.devuelto / a.pagado) * 100 : 0, r: eur(a.debe) })).join('')
    + deu.map((d) => fila({ ini: av(d.nombre[0]), t: d.nombre, s: `Cobrado ${eur(d.cob)} de ${eur(d.total)}`, pb: Number(d.total) > 0 ? (d.cob / Number(d.total)) * 100 : 0, r: eur(d.pend), hj: 'cobro:' + d.id })).join('');
  const dt = (a, v) => (v ? `<div class="dt"><span>${a}</span><b class="num">${signo(v)}</b></div>` : '');
  return `${fallo('dinero')}
  <div class="par"><button style="--c:#b45309" data-ir="pagas"><span>Gastos pagados</span><b class="num">${sale.length - fp.length} de ${sale.length}</b><em>${fp.length ? `${eur(suma(fp))} te faltan` : 'Todo pagado'}</em>${tic(sale)}</button><button style="--c:#047857" data-ir="cobras"><span>Ingresos cobrados</span><b class="num">${entra.length - fc.length} de ${entra.length}</b><em>${fc.length ? `${eur(suma(fc))} te faltan` : 'Todo cobrado'}</em>${tic(entra)}</button></div>
  <div class="mesn"><button class="ico" data-mesd="-1" aria-label="Mes anterior">${I('atras')}</button><b>${mesLabel(m)}</b><button class="ico der" data-mesd="1" aria-label="Mes siguiente"${m >= shiftMes(mesAct(),1) ? ' disabled' : ''}>${I('atras')}</button></div>
  ${tarjetaCasa(m,pm.pag._vivienda)}
  <div class="g2">${kpi('Ingresos personales apuntados', eur(pm.rec), 'nómina y otros cobros registrados', 'ver kc-verde')}${kpi('Gastos personales apuntados', eur(pm.gas), 'pagos fijos y gastos anotados', 'kc-granate')}</div>
  <div class="ch suelto" id="tarjetas"><h2>Mis tarjetas</h2><button data-cart="${E.cart === null ? 0 : 'x'}">${E.cart === null ? 'Deslizar' : 'Apilar'}</button></div><p class="fin-nota-tarjetas">Las tarjetas muestran el saldo estimado de cada cuenta. Si una cuenta se usa para la empresa y para ti, su saldo no es solo personal.</p>${cartera(C.L)}

  ${card('archivo', 'Lo que pagas', listaPagos('sale', sale, 'Ya pagados'), '', 'pagas')}
  ${card('ahorro', 'Lo que cobras', listaPagos('entra', entra, 'Ya cobrados'), '', 'cobras')}
  ${personas ? card('equipo', 'Dinero con otras personas', personas) : ''}
  ${card('informe', 'Gasto del día a día', presupuestos(m).map((b) => `<div class="ch pre"><span>${esc(b.nombre)}</span><b class="num${b.usado > b.tope ? ' dn' : ''}">${eur(b.usado)} de ${eur(b.tope)}</b></div>${barra(b.tope ? (b.usado / b.tope) * 100 : 0)}`).join('') || vacio('Sin límites puestos.'))}
  ${card('proyectos', 'De dónde entra y a dónde va', dt('Nómina', pm.nomina) + dt('Te pagaron lo que te debían', pm.cob) + dt('Otros ingresos', r2(pm.varC + pm.ingF)) + dt('Gastos fijos', -pm.fijP) + dt('Comida, ocio y demás', -pm.extP) + dt('Apartado al ahorro', -pm.ahoMes) || vacio('Nada todavía este mes.'))}
  ${meses.length ? card('calendario', 'Mes a mes', mesBarras(meses) + meses.map((x) => fila({ t: mesLabel(x.m), s: `Ingresos ${eur(x.rec)} · gastos ${eur(x.gas)}`, r: signo(r2(x.rec - x.gas)) })).join('')) : ''}`;
}

// ---------- MÁS ----------
const conCierre = (f) => () => { guardarCierre(); return f(); };
const subt = () => cap(new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
// [pintar, título, subtítulo]
export const PANTALLAS = { inicio: [conCierre(vInicio), 'Hola, Luis', subt], actividad: [vActividad, 'Actividad', () => mesLabel(mesAct())], dinero: [conCierre(vDinero), 'Mi dinero', () => mesLabel(E.mes)], personal: [vPersonal, 'Personal', subt], gimnasio: [vArea('gimnasio'), 'Mi gimnasio', subt], guitarra: [vArea('guitarra'), 'Mi guitarra', subt], sueno: [vSueno, 'Mi sueño', subt], peso: [vPeso, 'Mis mediciones', subt], control: [vControl, 'Mi control', () => 'Mando remoto'], prioridades: [vPrioridades, 'Prioridades', subt] };
export const PRINCIPALES = ['inicio', 'actividad', 'dinero', 'personal'];
export const TITULO_MENU = 'Todos tus accesos';
const MENU = () => [['Organización', [['#notas', 'Notas', 'nota'], ['#prioridades', 'Prioridades', 'prioridad'], ['#calendario', 'Calendario', 'calendario'], ['#notas?f=rec', 'Recordatorios', 'alarma']]],
  ['Empresa', [['#trabajos', 'Trabajos', 'trabajos'], ['#solicitudes', 'Solicitudes', 'solicitudes', X.sinVer()], ['#equipo', 'Equipo', 'agentes'], ['#webs', 'Webs', 'webs']]],
  ['Dinero', [['#banco', 'Cuentas', 'banco'], ['#dinero?ir=efectivo', 'Efectivo', 'efectivo'], ['#inversiones', 'Inversiones', 'inversiones'], ['#dinero?ir=ahorro', 'Ahorros', 'ahorro']]],
  ['Herramientas', [['#proyectos', 'Proyectos', 'cerebro'], ['#cerebro', 'Cerebro', 'libro'], ['#avisos', 'Agentes', 'robot', X.agentes().length], ['#informe', 'Informe', 'informe']]]];
const menuHTML = () => `<p class="menu-sub">Entra directamente, sin buscar entre pantallas.</p>${MENU().map(([t, l], i) => `<h3 class="menu-g">${t}</h3><div class="menu${i ? '' : ' nar'}">${l.map(([h, n2, ic, g]) => `<a href="${h}">${I(ic)}<span>${n2}</span>${g ? `<em class="gl">${g > 99 ? '99+' : g}</em>` : ''}</a>`).join('')}</div>`).join('')}<div class="menu fil">${[['#anuncios', 'Anuncios', 'anuncios'], ['#empresa-dinero', 'Caja', 'empresa'], ['#ajustes', 'Ajustes', 'ajustes']].map(([h, t, ic]) => `<a href="${h}">${I(ic)}<span>${t}</span></a>`).join('')}</div><button class="btn cta-menu" data-hj="mas">${I('plus')}Añadir registro</button>`;

// ---------- hojas ----------
const campo = (l, id, t = 'text', v = '', x = '') => `<label class="c">${l}<input id="${id}" type="${t}" value="${esc(v)}" ${t === 'number' ? 'inputmode="decimal" step="0.01" min="0"' : ''} ${x}></label>`;
const guardar = (a, t = 'Guardar') => `<p class="errh" id="errh" role="alert"></p><button class="btn" data-guardar="${esc(a)}">${t}</button>`;
const SVG_WA = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3Z"/></svg>';
const SVG_TEL = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>';
const dato = (a, b) => (b ? `<div class="dt"><span>${a}</span><b>${esc(b)}</b></div>` : '');
const CATS = { gasto: ['Comida', 'Ocio', 'Combustible', 'Transporte', 'Casa', 'Suscripciones', 'Otros'], ingreso: ['Trabajo', 'Comisiones', 'Propinas', 'Bizum', 'Otros'] };
const baldosas = (L) => L.map((x) => `<button style="--c:${x[3]}" ${x[0].startsWith('sube:') ? `data-sube="${x[0].slice(5)}"` : `data-hj="${x[0]}"`}><span class="tile">${I(x[2])}</span>${x[1]}</button>`).join('');
const H = {
  menu: () => [TITULO_MENU, menuHTML()],
  mas: () => ['¿Qué quieres añadir?', `<div class="add"><div class="gi"><button class="g" data-hj="apuntar:gasto"><span aria-hidden="true">−</span>Gasto</button><button class="n" data-hj="apuntar:ingreso"><span aria-hidden="true">+</span>Ingreso</button></div>
    <div><h3>Subir al Segundo cerebro</h3><div class="sub4">${baldosas([['sube:captura', 'Captura', 'captura', '#047857'], ['sube:galeria', 'Galería', 'galeria', '#be185d'], ['sube:camara', 'Cámara', 'camara', '#1d4ed8'], ['sube:archivo', 'Archivo', 'archivo', '#b45309']])}</div></div>
    <div><h3>Crear</h3><div class="r4">${baldosas([['nota', 'Nota', 'nota', '#9d174d'], ['evento', 'Evento', 'evento', '#be185d'], ['aho:Apartar', 'Ahorro', 'ahorro', '#0f766e'], ['meta', 'Meta', 'meta', '#c2410c']])}</div></div></div>`],
  apuntar: (t) => {
    if (t) Object.assign(G, { t, v: '', cat: CATS[t][0] });
    const ch = (L, k) => `<div class="chips">${L.map((x) => `<button data-g="${k}:${x}" aria-pressed="${G[k] === x}">${x}</button>`).join('')}</div>`;
    return ['Apuntar', `<div class="dos"><button data-hj="apuntar:gasto" aria-pressed="${G.t === 'gasto'}">Gasto</button><button data-hj="apuntar:ingreso" aria-pressed="${G.t === 'ingreso'}">Ingreso</button></div><div class="cantidad num" id="imp" aria-live="polite"></div>${ch(CATS[G.t], 'cat')}${ch(['Efectivo', 'Santander', 'Imagin', 'BBVA'], 'cta')}<p class="sub" id="ctaNota"></p><div class="tec">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map((x) => `<button data-kp="${x}"${x === '⌫' ? ' aria-label="Borrar cifra"' : x === ',' ? ' aria-label="Coma"' : ''}>${x}</button>`).join('')}</div>${guardar('apuntar', 'Guardar ' + G.t)}`];
  },
  nota: () => ['Nota', `<label class="c">¿Qué tienes en la cabeza?<textarea id="hNota" maxlength="2000"></textarea></label>${guardar('nota')}`],
  evento: () => ['Evento personal', campo('Qué', 'hTit', 'text', '', 'maxlength="120"') + campo('Fecha', 'hFec', 'date', hoy()) + campo('Hora (vacío: todo el día)', 'hHora', 'time') + guardar('evento')],
  aho: (t) => [t === 'Sacar' ? 'Sacar del ahorro' : 'Apartar al ahorro', campo('Cuánto (€)', 'hImp', 'number') + guardar('aho:' + t)],
  meta: () => ['Meta de ' + mesNom(mesAct()), `<p class="sub">Cuenta solo lo cobrado por trabajos.</p>${campo('Meta total (€)', 'hImp', 'number', N.metas[mesAct()]?.objetivo ?? '')}${guardar('meta')}`],
  nomina: () => { const p = personalMes(E.mes); return ['Nómina de ' + mesNom(E.mes), campo('Cuánto te ha llegado (€)', 'hImp', 'number', p.nomina ?? p.ref) + guardar('nomina', p.nomina === null ? 'Marcar cobrada' : 'Cambiar') + (p.nomina !== null ? '<button class="b2 rojo mt" data-guardar="nominaOff">Desmarcar</button>' : '')]; },
  cobro: (id) => { const d = personalMes(E.mes).deudas.find((x) => x.id === id); return [d.nombre, `<p class="sub">Te debe ${eur(d.pend)}. Cobrado ${eur(d.cob)} de ${eur(d.total)}.</p>${campo('Cuánto te ha pagado (€)', 'hImp', 'number', d.pend)}<label class="c">¿Cómo te lo dio?<select id="hBan"><option value="">Al banco (sale en el extracto)</option><option value="Efectivo">En efectivo, en mano</option></select></label>${guardar('cobro:' + id, 'Apuntar cobro')}`]; },
  job: (id) => { const j = N.jobs.find((x) => x.id === id), tel = (j.client_phone || '').replace(/[^\d+]/g, ''), dir = j.job_type === 'mudanza' ? j.pickup_point : j.work_point; return [`${TIPO[j.job_type] || ''} · ${j.client_name || ''}`, dato('Estado', ESTADO[j.status]) + dato('Fecha', `${fechaDM(j.job_date)} ${hora(j.start_time)}`) + dato('Lugar', lugar(j)) + dato('Equipo', equipoDe(j).map(nombre).join(', ') || 'Sin encargado') + dato('Importe', precioJob(j) ? eur(precioJob(j)) : j.price_amount ? `${eur(j.price_amount)} por ${j.price_type}` : '') + `<div class="fila">${tel ? `<a class="b2" href="tel:${esc(tel)}">Llamar</a>` : ''}${dir ? `<a class="b2" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dir)}">Cómo llegar</a>` : ''}</div>`]; },
  sol: (id) => {
    const r = N.requests.find((x) => x.id === id), tel = String(r.phone || '').replace(/[^\d+]/g, ''), wa = tel ? (tel.startsWith('+') ? tel.slice(1) : tel.length === 9 ? '34' + tel : tel) : '';
    const web = WEB[r.source] || 'nuestra web', serv = r.service ? ` de ${r.service.toLowerCase()}` : '', sinWa = /no tengo whatsapp/i.test(r.description || ''), d = r.details || {};
    const msg = solicitudMensaje(r, web), canales=solicitudCanales(r), datosSol=solicitudDatos(r);
    const donde = [d.origen || d.recogida, d.destino || d.entrega].filter(Boolean).join(' → ') || d.zona || d.direccion || '';
    return [r.name || 'Solicitud', dato('Web', web) + dato('Qué pide', r.service) + dato('Dónde', donde) + dato('Llegó', fechaDM(r.created_at)) + (datosSol.mudanza ? dato('Recogida', datosSol.ao) + dato('Entrega', datosSol.ad) + dato('Fecha solicitada', datosSol.fecha) + dato('Tamaño', datosSol.tamano) + dato('Falta confirmar', datosSol.faltan.join(' · ')) : '') + (r.description ? `<p class="sub sol-txt">${esc(r.description)}</p>` : '')
      + `<details class="sol-desc"><summary>Mensaje preparado</summary><p style="white-space:pre-wrap">${esc(msg)}</p></details><div class="contacto">${wa && canales.wa ? `<a class="b2 wa" target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}?text=${encodeURIComponent(msg)}">${SVG_WA}WhatsApp</a>` : ''}${tel && canales.tel ? `<a class="b2 tel" href="tel:${esc(tel)}">${SVG_TEL}Llamar</a>` : ''}${r.email && canales.mail ? `<a class="b2" href="mailto:${esc(r.email)}?subject=${encodeURIComponent('Tu presupuesto' + serv + ' · ' + web)}&body=${encodeURIComponent(msg)}">Correo</a>` : ''}</div>`
      + (sinWa ? '<p class="sub">Pidió que le contestes por correo (no tiene WhatsApp).</p>' : '')
      + `<button class="btn mt" data-soljob="${esc(id)}">Crear trabajo con esta solicitud</button><div class="fila"><button class="b2" data-solrev="${esc(id)}|${r.reviewed_at ? 0 : 1}">${r.reviewed_at ? 'Volver a nueva' : 'Marcar como vista'}</button><button class="b2 rojo" data-solborra="${esc(id)}">Eliminar</button></div>`];
  },
  movs: (cta) => { const L = movimientos().filter((x) => !cta || x.cta === cta); return [cta ? 'Movimientos · ' + cta : 'Movimientos', `<div class="lista">${L.slice(0, 120).map(movFila).join('') || vacio('Sin movimientos.')}</div>`]; },
  ...HOJAS, ...HOJAS_C,
};
const D = () => $('d');
const cierra = () => D().open && D().close();
export const hojaAbierta = () => D().open;
export const cerrarHoja = cierra;
function hoja(s) {
  const i = s.indexOf(':'), k = i < 0 ? s : s.slice(0, i); let r;
  try { r = H[k](i < 0 ? '' : s.slice(i + 1)); } catch (e) { console.warn(e); return X.toast('Aún no han cargado los datos.', true); }
  D().dataset.hoja = k; D().innerHTML = `<div class="hj"><div class="top"><h2 id="dtit">${esc(r[0])}</h2><button class="ico" data-x aria-label="Cerrar">${I('x')}</button></div>${r[1]}</div>`;
  if (!D().open) D().showModal();
  D().scrollTop = 0; if (k === 'apuntar') importe(); alAbrir();
}
const num = (t) => r2(parseFloat(String(t || '').replace(',', '.')));
function importe() {
  const e = $('imp'); if (!e) return;
  e.textContent = (G.v || '0') + ' €'; e.classList.toggle('o', !G.v);
  D().querySelector('[data-guardar]').disabled = !(num(G.v) > 0);
  $('ctaNota').textContent = ['Efectivo', 'BBVA'].includes(G.cta) ? '' : `Ojo: si luego subes el extracto de ${G.cta}, puede salir dos veces.`;
}
// Guarda, avisa y recarga esa parte
async function hacer(fn, ok, partes = ['dinero'], deshacer = null) {
  try { await fn(); } catch (e) { X.toast('No se ha guardado: ' + (e?.message || e), true); return false; }
  cierra(); X.toast(ok, false, deshacer ? { texto: 'Deshacer', hacer: () => hacer(deshacer, 'Deshecho', partes) } : null);
  await cargar(partes); X.pintar(); return true;
}
async function alGuardar(a, b) {
  const i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), arg = a.slice(i + 1), err = (t) => { $('errh').textContent = t; }, imp = num($('hImp')?.value), m = E.mes;
  if (['aho', 'nomina', 'cobro', 'meta'].includes(k) && !(imp > 0)) return err('Escribe el importe.');
  const A = {
    apuntar: () => { const v = num(G.v), g = G.t === 'gasto'; return [() => nuevoMov({ tipo: g ? 'extra' : 'variable', sub: G.cat, concepto: G.cat, monto: v, fecha: hoy(), banco: G.cta }), `${g ? 'Gasto' : 'Ingreso'} de ${eur(v)} apuntado`]; },
    nota: () => { const t = $('hNota').value.trim(); return t ? [() => nuevaNota(t), 'Nota guardada', []] : err('Escribe algo.'); },
    evento: () => { const t = $('hTit').value.trim(), f = $('hFec').value, h = $('hHora').value; return !t ? err('Escribe qué es.') : !f ? err('Pon la fecha.') : [() => nuevoEvento({ titulo: t, fecha: f, todo_el_dia: !h, hora_ini: h || null }), `Apuntado: ${t}`, ['central']]; },
    aho: () => { const s = arg === 'Sacar'; return [() => nuevoMov({ tipo: 'ahorro', sub: s ? 'Retiro' : 'Aportación mensual', concepto: s ? 'Saqué de la hucha' : 'A la hucha', monto: imp, fecha: hoy() }), s ? `Sacaste ${eur(imp)} del ahorro` : `${eur(imp)} al ahorro`]; },
    meta: () => [() => guardarMeta(mesAct(), imp), 'Meta guardada', ['central']],
    nomina: () => [() => guardarMes(m, { nomina: imp }), `Nómina: ${eur(imp)}`],
    nominaOff: () => [() => guardarMes(m, { nomina: null }), 'Nómina desmarcada'],
    cobro: () => { const d = personalMes(m).deudas.find((x) => x.id === arg), ban = $('hBan').value; return imp > d.pend ? err(`Solo te debe ${eur(d.pend)}.`) : [() => nuevoMov({ tipo: 'cobro', deuda_id: d.id, concepto: 'Cobro de ' + d.nombre, monto: imp, fecha: m === mesAct() ? hoy() : m + '-01', ...(ban ? { banco: ban } : {}) }), `Apuntado: ${d.nombre} te pagó ${eur(imp)}`]; },
  };
  const r = A[k](); if (!r) return;
  b.disabled = true;
  if (!(await hacer(...r))) { b.disabled = false; err('No se ha guardado. Prueba otra vez.'); } else if (k === 'nota') X.notas();
}
let ocupado = false;
async function marcar(l, k, id) {
  if (k === 'nomina') return hoja('nomina');
  if (k === 'deuda') return hoja('cobro:' + id);
  if (ocupado) return; ocupado = true;
  const m = E.mes;
  if (k === 'fijo') {
    const f = [...N.fin.fijos, ...N.fin.ingFijos].find((x) => x.id === id), antes = (N.fin.meses[m]?.pagados || {})[id], on = typeof antes === 'number';
    await hacer(() => guardarMes(m, { pagados: { [id]: on ? null : r2(f.monto) } }), `${f.nombre}: ${on ? 'vuelve a pendiente' : l === 'sale' ? 'pagado' : 'cobrado'}`, ['dinero'], () => guardarMes(m, { pagados: { [id]: on ? antes : null } }));
  } else {
    const x = N.fin.movs.find((y) => y.id === id), on = !x.hecho, antes = { hecho: x.hecho, fecha: x.fecha, mes: x.mes };
    await hacer(() => cambiarMov(id, on ? { hecho: true, ...(m === mesAct() ? { fecha: hoy(), mes: m } : {}) } : { hecho: false }), `${x.concepto}: ${on ? (l === 'sale' ? 'pagado' : 'cobrado') : 'vuelve a pendiente'}`, ['dinero'], () => cambiarMov(id, antes));
  }
  ocupado = false;
}
function aCart(i) {
  const ya = () => { const m = $('main'), y = $('tarjetas')?.getBoundingClientRect().top; E.cart = i; X.pintar(); const h = $('tarjetas'); if (h) { m.scrollTop += h.getBoundingClientRect().top - y; const f = 110 - h.getBoundingClientRect().top; if (f > 0) m.scrollTop -= f; } const c = $('carr'); if (c && i !== null) c.scrollLeft = c.children[i].offsetLeft - c.offsetLeft - 16; };
  if (document.startViewTransition && !quieto && !document.hidden) document.startViewTransition(ya); else ya();
}
// El widget abre un apartado concreto (#negocio?ir=caja, #dinero?ir=ahorro, #dinero?ir=pagas): se espera a que cargue y se baja hasta él
let espIr = 0;
// (9-12) Un aviso de solicitud abre su ficha (WhatsApp, llamar, crear trabajo…) en cuanto está cargada
let espSol;
export function abrirSol(id, k = 0) {
  clearTimeout(espSol);
  if (N.requests?.some((r) => r.id === id)) return hoja('sol:' + id);
  if (k < 40) espSol = setTimeout(() => abrirSol(id, k + 1), 300);
}
// Entrar en una pestaña concreta: #dinero?t=general, #actividad?t=uber
const arriba = () => { const m = document.getElementById('main'); if (m) m.scrollTop = 0; };
export function verPestana(vista, t) {
  if (t) arriba();
  if (vista === 'dinero' && ['general', 'personal', 'empresa'].includes(t)) E.din = t;
  if (vista === 'actividad' && ['empresa', 'uber'].includes(t)) E.act = t;
}
const PARTE = { caja: 'caja', tarjetas: 'tarjetas', ahorro: 'tarjetas', efectivo: 'saldos', pagas: 'pagas', cobras: 'cobras' };
export function irParte(ir, k = 0) {
  clearTimeout(espIr);
  if (!PARTE[ir]) return;
  if (!k) { if (ir === 'caja') E.act = 'empresa'; else E.din = ir === 'efectivo' ? 'general' : 'personal'; X.pintar(); }
  if (!$(PARTE[ir])) { if (k < 40) espIr = setTimeout(() => irParte(ir, k + 1), 250); return; }
  if (ir === 'ahorro') { E.cart = 4; X.pintar(); const c = $('carr'); if (c?.children[4]) c.scrollLeft = c.children[4].offsetLeft - c.offsetLeft - 16; }
  $(PARTE[ir]).scrollIntoView();
}
export const abrirMenu = () => hoja('menu');
document.addEventListener('click',e=>{
  const btn=e.target.closest?.('[data-vivienda]');
  if(btn && N.fin) editarCasa(btn.dataset.vivienda,N.fin.meses,guardarCasa,async()=>{await cargar(['dinero']);X.pintar()});
});
export function iniciar(prestado) {
  X = prestado;
  const kit = { I, card, fila, ico, dia, vacio, enl, fallo, cargando, hoja, cierra, D, X, pintar: () => X.pintar(), despertarExtra, trasDespertar };
  iniciarPersonal(kit); iniciarControl(kit); iniciarUber(kit);
  iniciarHistorial(() => X.pintar());
  let arrastre = false; // tras deslizar la pila, el toque no cuenta
  document.addEventListener('click', (e) => {
    if (e.target === D()) return cierra();
    const b = e.target.closest('button, a'); if (!b) return;
    const x = b.dataset;
    if (b.tagName === 'A') { if (b.closest('#d')) cierra(); return; }
    if ('x' in x) cierra();
    else if (x.hj && x.hj.startsWith('job:')) { cierra(); const origen = location.hash.split('?')[0]; location.hash = '#trabajos?job=' + encodeURIComponent(x.hj.slice(4)) + '&desde=' + encodeURIComponent(origen); }
    else if (x.hj) hoja(x.hj);
    else if (x.soljob) { cierra(); location.hash = '#solicitudes?conv=' + encodeURIComponent(x.soljob); }
    else if (x.solrev) { const [id, si] = x.solrev.split('|'); hacer(() => revisarSol(id, si === '1'), si === '1' ? 'Marcada como vista' : 'Vuelve a nueva', ['sol']); }
    else if (x.solborra) {
      if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { if (document.contains(b)) { b.dataset.seguro = ''; b.textContent = 'Eliminar'; } }, 4000); return; }
      hacer(() => borrarSol(x.solborra), 'Solicitud eliminada', ['sol']);
    }
    else if (x.guardar) alGuardar(x.guardar, b);
    else if (x.kp) { if (x.kp === '⌫') G.v = G.v.slice(0, -1); else if (x.kp === ',') { if (!G.v.includes(',')) G.v = (G.v || '0') + ','; } else if (G.v.replace(',', '').length < 7 && !/,\d\d$/.test(G.v)) G.v = G.v === '0' ? x.kp : G.v + x.kp; importe(); }
    else if (x.g) { const [q, z] = x.g.split(':'); G[q] = z; D().querySelectorAll(`[data-g^="${q}:"]`).forEach((o) => o.setAttribute('aria-pressed', o === b)); importe(); }
    else if (x.cx) { const [l, k, ...id] = x.cx.split('|'); marcar(l, k, id.join('|')); }
    else if (x.tab) { const [g, z] = x.tab.split(':'); E[g] = z; arriba(); X.pintar(); document.querySelector(`[data-tab="${x.tab}"]`)?.focus({ preventScroll: true }); }
    else if (x.cart) { if (arrastre) arrastre = false; else aCart(x.cart === 'x' ? null : Number(x.cart)); }
    else if (x.mesd) { const s = shiftMes(E.mes, Number(x.mesd)); if (s <= shiftMes(mesAct(),1)) { E.mes = s; X.pintar(); } }
    else if (x.movPersonal) { $('hz-personal')?.scrollIntoView({behavior: quieto ? 'auto' : 'smooth'}); }
    else if (x.ir) $(x.ir)?.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' });
    else if (x.abre) { if (!E.abierto.delete(x.abre)) E.abierto.add(x.abre); X.pintar(); }
    else if (x.ocultar) { localStorage.setItem('hoy-ocultos', JSON.stringify({ dia: hoy(), k: [...ocultos(), x.ocultar] })); X.pintar(); }
    else if ('recargar' in x) { b.disabled = true; cargar().then(X.pintar); }
  });
  document.addEventListener('toggle', (e) => { const l = e.target.dataset?.det; if (l) { if (e.target.open) E.abierto.add(l); else E.abierto.delete(l); } }, true);
  document.addEventListener('scroll', (e) => { const c = e.target; if (c.id !== 'carr') return; const u = c.children.length - 1, i = c.scrollLeft + c.clientWidth > c.scrollWidth - 8 ? u : Math.round(c.scrollLeft / (c.children[0].offsetWidth + 10)); E.cart = i; document.querySelectorAll('.punt i').forEach((p, j) => p.classList.toggle('on', j === i)); }, true);
  // deslizar la pila de lado la abre en carrusel
  let px = null;
  document.addEventListener('pointerdown', (e) => { px = e.target.closest?.('#pila') ? e.clientX : null; arrastre = false; });
  document.addEventListener('pointerup', (e) => { if (px !== null && Math.abs(e.clientX - px) > 40) { arrastre = true; aCart(Math.max(0, [...document.querySelectorAll('#pila .cta')].indexOf(e.target.closest('.cta')))); } px = null; });
  // arrastrar la hoja hacia abajo la cierra
  let hy = null; const d = D();
  d.addEventListener('pointerdown', (e) => { if (e.target.closest('.top') && !e.target.closest('button')) { hy = { y: e.clientY, t: e.timeStamp }; d.setPointerCapture(e.pointerId); } });
  d.addEventListener('pointermove', (e) => { if (hy) { d.style.transition = 'none'; d.style.transform = `translateY(${Math.max(0, e.clientY - hy.y)}px)`; } });
  const suelta = (e) => { if (!hy) return; const q = e.clientY - hy.y, v = q / Math.max(1, e.timeStamp - hy.t); hy = null; d.style.transition = ''; d.style.transform = ''; if (e.type === 'pointerup' && (q > 90 || (q > 20 && v > 0.4))) cierra(); };
  d.addEventListener('pointerup', suelta); d.addEventListener('pointercancel', suelta);
}
