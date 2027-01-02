import {header,controls,inbox,navAction} from './noca-ui.js';
// Compay · Mi control (Midnight, 27-12-2026): sonidos, alarmas y pantalla del ordenador de Luis, y el paso a dormir y a despertar.
// Cada toque es una orden de una lista cerrada. El ordenador la recoge, la hace y contesta; sin respuesta en un minuto se cancela.
import { N, esc, hoy, fechaDM, cap, gimnasio, hora, ordenPc } from './datos.js';
import { hhmm, diaDe, minutos, durTxt, crono, sumaDias } from './tiempos.js?v=1';
import { activa, activaHTML, descanso, acostarse, TA } from './personal.js?v=1';

let K = null;
const $ = (id) => document.getElementById(id);
// Los sonidos de Luis: la lista buena la da la laptop (ahí se añaden). Esta es la de partida, por si no da señal.
const BASE = [['lago', 'Lago'], ['mar', 'Mar'], ['zinc', 'Zinc'], ['bosque', 'Bosque'], ['malte', 'Malte Marten'], ['flauta', 'Flauta'], ['guitarra', 'Guitarra']];
const sonidos = () => (pc().sonidos?.length ? pc().sonidos.map((x) => [x.id, x.nombre]) : BASE), nom = (k) => sonidos().find((x) => x[0] === k)?.[1] || 'Vídeo de YouTube';
const elegido = () => { if (!sonidos().some((x) => x[0] === S.cual)) S.cual = sonidos()[0][0]; return S.cual; };
const TIEMPOS = [[30, '30 min'], [60, '1 h'], [120, '2 h'], [240, '4 h'], [480, '8 h'], [0, 'Sin parar']];
const tTxt = (m) => TIEMPOS.find((x) => x[0] === m)?.[1] || durTxt(m);
let S = { cual: 'lago', volumen: 45, minutos: 480 }; try { S = { ...S, ...JSON.parse(localStorage.getItem('pc-sonido') || '{}') }; } catch { /* */ }
const O = []; // últimas órdenes de esta sesión, la más nueva primero
let todo = false, moviendo = false;
// Lo que Luis acaba de tocar se ve cambiado al momento. Si la laptop no lo hace, vuelve solo a como estaba.
const YA = [];
const pc = () => YA.reduce((e, f) => f(e), N.pc?.estado || {});
async function alMomento(cambio, pide) { if (!conectado()) return pide(); YA.push(cambio); K.pintar(); try { return await pide(); } finally { YA.splice(YA.indexOf(cambio), 1); pinta(); } }
// El ordenador da señal cada minuto. Dos y medio sin señal = desconectado.
export const conectado = () => !!N.pc && Date.now() - new Date(N.pc.visto_at) < 150000;
const suena = () => (conectado() && pc().sonido?.suena ? pc().sonido : null);

// ---------- órdenes ----------
const EST = { esperando: ['Esperando a tu laptop', 'esp'], enviada: ['Orden enviada', 'esp'], recibida: ['La laptop la ha recibido', 'esp'], hecha: ['Hecho en la laptop', 'ok'], fallida: ['No se ha hecho', 'mal'] };
export async function orden(accion, datos = {}, titulo = 'Orden') {
  const o = { titulo, accion, datos, estado: 'esperando', motivo: '' }; O.unshift(o); O.length = Math.min(O.length, 4); pinta();
  await ordenPc(accion, datos, (estado, motivo = '', respuesta = '') => { o.respuesta = respuesta; if (o.estado !== estado || o.motivo !== motivo) { o.estado = estado; o.motivo = motivo; pinta(); } });
  const quita = () => { const i = O.indexOf(o); if (i >= 0) { O.splice(i, 1); pinta(); } }; if (o.estado === 'hecha') quita(); else setTimeout(quita, 15000);
  return o;
}
// Solo se enseña lo que ha fallado: lo que sale bien ya se ve en el propio botón.
const ordenesHTML = () => O.map((o, i) => o.estado !== 'fallida' ? '' : `<div class="ord ${EST[o.estado][1]}"><i></i><span><b>${esc(o.titulo)}</b><em>${o.accion === 'noca' && o.estado === 'recibida' ? 'Compay está en ello' : EST[o.estado][0]}${o.motivo ? ': ' + esc(o.motivo) : ''}</em></span>${o.estado === 'fallida' ? `<button data-ctl="otra:${i}">Volver a intentar</button>` : ''}</div>`).join('');
const escribiendo = () => !!document.activeElement?.matches?.('.decide input,.decide textarea,#nxMonth,#nxSearch,#nxMin');
const pinta = () => { if (moviendo || escribiendo()) return; if (['mensajes','control'].includes(document.body.dataset.vista) && !K.D().open) K.pintar(); flota(); const e = $('ordHoja'); if (e) e.innerHTML = ordenesHTML(); };
// Lo que se ha mandado a la laptop va flotando encima de la barra: así ningún botón mueve la pantalla.
function flota() { let f = $('ordFlota'); if (!f) { f = document.createElement('div'); f.id = 'ordFlota'; f.className = 'nuc'; f.setAttribute('role', 'status'); $('app')?.append(f); } const h = ordenesHTML(); if (f.innerHTML !== h) f.innerHTML = h; }

// ---------- Compay de la laptop: la misma que contesta WhatsApp y Wallapop ----------
export const LAP = { pedir: null }; // app.js pone aquí cómo se pregunta desde el chat
// En qué se queda activa: uno o varios a la vez. Se recuerda para el botón del widget.
const SITIOS = ['whatsapp', 'wallapop', 'anuncios'];
let elige = ['whatsapp', 'wallapop']; try { const g = JSON.parse(localStorage.getItem('noca-donde')).filter((x) => SITIOS.includes(x)); if (g.length) elige = g; } catch { /* la primera vez */ }
const enTxt = (d) => { const L = (d === 'todo' ? SITIOS : d.split('+')).map((x) => DONDE[x] || x); return L.length < 2 ? L[0] : L.slice(0, -1).join(', ') + ' y ' + L.at(-1); };
const nc = () => (conectado() ? pc().noca : null);
const DONDE = { whatsapp: 'WhatsApp', wallapop: 'Wallapop', anuncios: 'Anuncios', correo: 'Correo' };
export const nocaPc = async (d, titulo) => { const o = await orden('noca', d, titulo); if (d.que === 'trabajar' || d.que === 'parar') LAP.cambia?.(); return o; };
// Desde el widget: #control?noca=comenzar o parar
export const desdeWidget = (q) => (q === 'comenzar' ? nocaPc({ que: 'trabajar', donde: elige.join('+') }, 'Activo en ' + enTxt(elige.join('+'))) : q === 'parar' ? nocaPc({ que: 'parar' }, 'Parar Compay') : null);
export const QUE_HA_LLEGADO = (k) => ({ whatsapp: 'Mira WhatsApp y dime', wallapop: 'Mira las cuentas de Wallapop y dime' }[k] || 'Haz la ronda de mensajes (WhatsApp y Wallapop) y dime') + ' qué mensajes han llegado: quién ha escrito, qué quiere y quién espera respuesta. No abras las conversaciones ni propongas respuestas todavía.';
export const nocaEstado = () => { const n = nc(); return !conectado() ? 'La laptop está desconectada.' : !n ? 'Compay está apagado; se enciende al pedirle algo.' : n.sola ? `Activo en ${enTxt(n.donde)}${n.una ? ', hasta acabar lo pendiente' : ''}. ${n.haciendo || ''}` : n.ocupada ? 'Está haciendo lo que le has pedido.' : 'Parado: no contesta a nadie.'; };
// Lo que decide Luis: precio, visita, cierre o duda. Lo que va eligiendo se guarda aquí para que no se pierda al repintar.
const DEC = {}, DT = { precio: 'Pon precio', visita: 'Elige día', cierre: '¿Lo cierro?', duda: '¿Qué le digo?' };
const preguntas = () => { const n = nc(); return n?.preguntas || (n?.pregunta ? [n.pregunta] : []); };
const TR = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = { lugar: TR('M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'), dia: TR('M4 6h16v14H4ZM4 10h16M8 3v5M16 3v5'), plantas: TR('M4 20h5v-5h5v-5h5V5'), precio: TR('M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10.5h9M4 13.5h9'), visita: TR('M4 6h16v14H4ZM4 10h16M8 3v5M16 3v5'), cierre: TR('M5 12.5l4.5 4.5L19 7.5'), duda: TR('M4 5h16v11H9l-5 4ZM8 9h8M8 12h5') };
const HORAS = ['09:00', '10:00', '11:00', '12:00', '13:00', '16:00', '17:00', '18:00'];
const deciDe = (p) => (DEC[p.id] ||= { alto: p.recomendada ?? '', bajo: p.bajo ?? '', dias: [], dia: (p.opciones || []).map((x) => String(x).split('|')[0])[0] || '', mes: '', texto: '', error: '' });
const huecoTxt = (x) => { const [f, h] = x.split('|'); return `${cap(new Date(f + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''))} · ${h}`; };
const visto = (l) => esc(DONDE[l] || l);
const cabD = (p) => `<div class="d-cab"><span class="d-ic">${IC[p.tipo]}</span><div><b>${esc(p.cliente)}</b><em>${visto(p.lugar)}</em></div><span class="d-et">${DT[p.tipo]}</span></div>${p.resumen ? `<p class="d-que">${esc(p.resumen)}</p>` : ''}${p.datos?.length ? `<ul class="d-datos">${p.datos.map(([k, v]) => `<li>${IC[k] || ''}<span>${esc(v)}</span></li>`).join('')}</ul>` : ''}`;
// Calendario de la visita: punto = hueco libre que ha visto Compay; primero el día y luego la hora.
function calVisita(p, d) {
  const id = esc(p.id), H = hoy(), libres = new Set((p.opciones || []).map((x) => x.split('|')[0])), puestos = new Set(d.dias.map((x) => x.split('|')[0])); d.mes ||= (d.dia || H).slice(0, 7);
  const [a, m] = d.mes.split('-').map(Number), ini = (new Date(a, m - 1, 1).getDay() + 6) % 7, fin = new Date(a, m, 0).getDate(), hd = d.dia ? [...new Set([...HORAS, ...(p.opciones || []).concat(d.dias).filter((x) => x.startsWith(d.dia + '|')).map((x) => x.split('|')[1])])].sort() : [];
  return `<div class="d-mes"><button data-ctl="dmes:${id}|-1" aria-label="Mes anterior"${d.mes <= H.slice(0, 7) ? ' disabled' : ''}>‹</button><b>${cap(new Date(a, m - 1, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}</b><button data-ctl="dmes:${id}|1" aria-label="Mes siguiente">›</button></div>
  <div class="d-cal">${[...'LMXJVSD'].map((x) => `<em>${x}</em>`).join('')}${'<i></i>'.repeat(ini)}${Array.from({ length: fin }, (_, i) => { const f = `${d.mes}-${String(i + 1).padStart(2, '0')}`; return `<button data-ctl="ddia:${id}|${f}" class="${[libres.has(f) && 'libre', puestos.has(f) && 'puesto'].filter(Boolean).join(' ')}" aria-pressed="${f === d.dia}" aria-label="${fechaDM(f)}${libres.has(f) ? ', con hueco' : ''}"${f < H ? ' disabled' : ''}>${i + 1}</button>`; }).join('')}</div>
  ${d.dia ? `<p class="d-sub">${cap(new Date(d.dia + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))}</p><div class="d-horas">${hd.map((h) => { const x = d.dia + '|' + h; return `<button data-ctl="dhue:${id}|${x}" class="${(p.opciones || []).includes(x) ? 'libre' : ''}" aria-pressed="${d.dias.includes(x)}"${+new Date(x.replace('|', 'T')) <= Date.now() ? ' disabled' : ''}>${h}</button>`; }).join('')}</div>` : ''}
  <p class="nota-p"><i class="pt"></i>Con punto: hueco libre en tu agenda</p>${d.dias.length ? `<p class="d-sub">Le ofrecerá</p><div class="d-elegidos">${[...d.dias].sort().map((x) => `<button data-ctl="dhue:${id}|${esc(x)}" aria-label="Quitar ${huecoTxt(x)}">${huecoTxt(x)}<span aria-hidden="true">×</span></button>`).join('')}</div>` : ''}`;
}
// Lo que Compay ha mandado de verdad a los clientes, lo más nuevo primero.
export function contestadoHTML(cerrado = false) {
  const L = nc()?.contestado || []; if (!L.length) return '';
  const h = (x) => `${diaDe(x.t) === hoy() ? '' : fechaDM(diaDe(x.t)) + ' · '}${hhmm(x.t)}`, uno = (x) => `<details class="cont"><summary><span class="d-ic">${IC.duda}</span><span class="cont-t"><b>${esc(x.cliente)}</b><em>${visto(x.lugar)} · ${h(x)}</em><span>${esc(x.texto)}</span></span></summary><div class="cont-m">${x.dice ? `<p class="el">${esc(x.dice)}</p>` : ''}<p class="ella">${esc(x.texto)}</p></div></details>`;
  const mas = L.length > 3 ? `<details class="cont-mas"><summary>Ver ${L.length - 3} más</summary>${L.slice(3).map(uno).join('')}</details>` : '';
  return cerrado ? `<details class="cont-todo"><summary>Lo que he contestado <b>${L.length}</b></summary>${L.map(uno).join('')}</details>` : `<section class="contes"><h2>Lo que he contestado</h2>${L.slice(0, 3).map(uno).join('')}${mas}</section>`;
}
function decideHTML(p) {
  const d = deciDe(p), id = esc(p.id), campo = (k, t, x) => `<label class="c">${t}<input data-dec="${id}:${k}" value="${esc(String(d[k]))}" ${x}></label>`; if (d.hecho) return '';
  const C = {
    precio: () => `<div class="d-num"><span>Empiezo en</span><label><input data-dec="${id}:alto" value="${esc(String(d.alto))}" type="number" inputmode="numeric" min="5" step="1" aria-label="Precio alto en euros"><i>€</i></label></div><div class="d-ops" aria-label="Precios">${(p.opciones || []).map((x) => `<button data-ctl="dpre:${id}|${x}" aria-pressed="${+d.alto === x}"><b>${x} €</b>${x === p.recomendada ? '<em>Mejor</em>' : ''}</button>`).join('')}</div><label class="d-bajo"><span><b>No bajar de</b><em>Si se queja, baja poco a poco</em></span><input data-dec="${id}:bajo" value="${esc(String(d.bajo))}" type="number" inputmode="numeric" min="5" step="1" aria-label="Precio bajo en euros"><i>€</i></label><p class="nota-p">Te recomiendo ${p.recomendada} €: ${esc(p.motivo || '')}.</p>`,
    visita: () => `<p class="d-que mut">${esc(p.texto.replace(/ ¿Qué días puedes\?$/, ''))}</p>${calVisita(p, d)}`,
    cierre: () => `<p class="d-que">${esc(p.texto)}</p>`,
    duda: () => `<p class="d-que">${esc(p.texto)}</p><label class="c">Tu respuesta<textarea data-dec="${id}:texto" rows="3" maxlength="1000" placeholder="Dile que…">${esc(d.texto)}</textarea></label>`,
  };
  return `<div class="accion decide d-${p.tipo}" data-decide="${id}">${cabD(p)}${C[p.tipo]()}<p class="errh" role="alert">${esc(d.error)}</p><button class="ok" data-ctl="dsi:${id}">${{ precio: `Dar <span data-precio>${esc(String(d.alto))}</span> €`, visita: d.dias.length > 1 ? `Ofrecer ${d.dias.length} huecos` : d.dias.length ? 'Ofrecer este hueco' : 'Elige día y hora', cierre: 'Sí, ciérralo', duda: 'Que se lo diga' }[p.tipo]}</button><button class="d-no" data-ctl="dno:${id}">Lo llevo yo</button></div>`;
}
// Pregunta pendiente: lo que quiere enviar. Solo sale si Luis toca Enviar.
export const preguntaHTML = (items=preguntas()) => items.map((p) => (DT[p.tipo] ? decideHTML(p) : `<div class="accion"><div class="t">¿Lo envío? · ${esc(p.cliente)} (${esc(p.lugar)})</div><div>${esc(p.texto)}</div><div class="row"><button class="ok" data-ctl="nsi:${esc(p.id)}">Enviar</button><button class="no" data-ctl="nno:${esc(p.id)}">No</button></div></div>`)).join('');
export const nocaClave = () => JSON.stringify([nc()?.contestado?.[0]?.t, preguntas().map((p) => p.id), nc()?.sola, nc()?.haciendo]);
export const nocaLinea = () => (nc()?.sola ? `<p class="viva-e nolin"><i></i>Activo · ${esc(enTxt(nc().donde))}</p>` : '');
function nocaHTML() {
  const n = nc(), g = n?.grupo, P = g?.pendientes || [], u = g?.ultimo;
  return `${K.card('nova', 'Compay en la laptop', `<div class="caja">${n?.sola ? `<p class="viva-e"><i></i>Activo · ${esc(enTxt(n.donde))}</p>` : `<b class="rango-n">${!conectado() ? 'Sin conexión' : n?.ocupada ? 'Trabajando' : 'Parado'}</b>`}<p class="sub">${esc(n?.sola ? n.haciendo || 'Empiezo' : nocaEstado().replace(/^Parada: n/, 'N'))}</p>
  ${n?.sola ? '<button class="btn mt" data-ctl="nparar">Parar</button>' : `<div class="chips sel" role="group" aria-label="En qué trabaja">${SITIOS.map((k) => `<button data-ctl="nelige:${k}" aria-pressed="${elige.includes(k)}">${DONDE[k]}</button>`).join('')}</div><button class="btn mt" data-ctl="ncomenzar">Comenzar</button>`}</div>
  <p class="nota-p">Pide los datos y contesta lo corriente sola. Te avisa para el precio, los días de visita, cerrar un trabajo y lo serio.</p>`)}

  ${K.card('trabajos', 'Grupo Logística', `<div class="f alr"><span class="t"><b>Avisar solo</b><span>Trabajo nuevo, cancelado, 1 día, 2 h y 30 min antes</span></span><button class="intr" role="switch" aria-checked="${!!g?.activo}" aria-label="Avisar solo al grupo Logística" data-ctl="ngrupo"><i></i></button></div>${P.map((x) => `<div class="caja"><b>${esc(x.titulo)}</b><p class="sub pre">${esc(x.texto)}</p><button class="b2 mt" data-ctl="nenvia:${esc(x.clave)}">Enviar al grupo ahora</button></div>`).join('')}${P.length ? '' : K.vacio(g ? (g.error ? 'No he podido leer los trabajos.' : 'No hay ningún aviso que mandar ahora.') : 'Saldrá cuando Compay esté encendido.')}${u ? `<p class="nota-p">Último: ${esc(u.titulo)}, ${diaDe(u.cuando) === hoy() ? 'hoy' : fechaDM(diaDe(u.cuando))} a las ${hhmm(u.cuando)}. ${u.ok ? 'Enviado.' : esc(u.motivo)}</p>` : ''}`)}`;
}

// ---------- piezas ----------
export const pestNoca = v=>header(v,conectado());
export const pendientesAgente=()=>preguntas().filter(p=>!DEC[p.id]?.hecho);
export const vMensajes=()=>pestNoca('mensajes')+inbox(nc(),preguntas().filter(p=>!DEC[p.id]?.hecho),p=>preguntaHTML([p]));
const pr = () => { const p = pc().proxima; return p && p > Date.now() ? p : null; };
const cuando = (ms) => { const d = diaDe(ms); return d === hoy() ? 'Hoy' : d === sumaDias(hoy(), 1) ? 'Mañana' : cap(new Date(ms).toLocaleDateString('es-ES', { weekday: 'long' })); };
const alarmaDe = (ms) => { const h = hhmm(ms); return (pc().alarmas || []).find((a) => a.activa && a.hora === h); };
const diasTxt = (d) => (!d.length ? 'Una vez' : d.length === 7 ? 'Todos los días' : d.join() === '1,2,3,4,5' ? 'De lunes a viernes' : d.join() === '6,7' ? 'Fines de semana' : d.map((x) => 'LMXJVSD'[x - 1]).join(' '));
const chipHTML = () => { const c = conectado(), v = N.pc?.visto_at; return `<button class="lap ${c ? 'ok' : 'mal'}" data-ctl="comprobar"><i></i><span><b>${c ? 'Laptop conectada' : 'Laptop desconectada'}</b><em>${c ? 'Toca para comprobar' : v ? `Última señal: ${diaDe(v) === hoy() ? '' : fechaDM(diaDe(v)) + ', '}${hhmm(v)}` : 'Aún no ha dado señal'}</em></span></button>`; };
const mandos = (s) => `<div class="vol"><span class="num" id="volN">${s.volumen} %</span><input type="range" id="vol" min="0" max="100" step="5" value="${s.volumen}" aria-label="Volumen"></div>`;
const queda = (s) => (s.fin ? `Se apaga en ${durTxt(Math.max(1, Math.round((s.fin - Date.now()) / 60000)))}` : 'Sin parar');

export function vControl() {
  const p = pr(), a = p && alarmaDe(p), s = suena(), d = descanso(), son = conectado() && pc().sonando, m = s ? { ...S, ...s } : { ...S, cual: elegido() };
  if (son) return `<section class="oscura"><p>${esc(pc().nombre || 'Alarma')}</p><b class="hora num" data-reloj>${hhmm(Date.now())}</b><p>Alarma sonando en la laptop</p><button class="btn" data-ctl="despierto">Me desperté · apagar alarma</button><button class="b2" data-ctl="posponer">10 minutos más</button></section>`;
  if (d && !todo) return `<section class="oscura"><p>Descansando desde las ${hhmm(d.acostado)}</p><b class="hora num" data-reloj>${hhmm(Date.now())}</b><p>${p ? `Alarma: ${cuando(p).toLowerCase()} a las ${hhmm(p)}` : conectado() ? 'Sin alarma puesta' : 'La laptop no da señal'}</p>${s ? `<p>${esc(nom(s.cual))} · ${s.volumen} % · ${queda(s).toLowerCase()}</p>` : ''}<button class="b2 suave" data-per="despertar">Me desperté</button>${s ? '<button class="b2 suave" data-ctl="parar">Parar sonido</button>' : ''}<button class="lnk" data-ctl="todo">Ver todos los mandos</button></section>`;
  const L = [...(pc().alarmas || [])].sort((x, y) => x.hora.localeCompare(y.hora));
  return `${pestNoca('control')}
  ${controls({p,alarm:p?cuando(p)+(a?.nombre?' · '+esc(a.nombre):''):'Sin alarma',m,playing:!!s,sounds:sonidos(),times:TIEMPOS,online:conectado(),n:nc(),selected:elige,mode:pc().vista,rest:d})}
  ${d?'<button class="btn" data-per="despertar">Me desperté</button>':''}
  <div id="nxAlarms">${K.card('bell', 'Alarmas', L.map((x) => `<div class="f alr${x.activa ? '' : ' no'}"><button class="alr-t" data-hj="alarma:${esc(x.id)}"><b class="num">${x.hora}</b><span>${esc(x.nombre || 'Alarma')} · ${diasTxt(x.dias)}${x.salta ? ` · se salta la del ${fechaDM(diaDe(x.salta))}` : ''}</span></button><button class="intr" role="switch" aria-checked="${!!x.activa}" aria-label="Alarma de las ${x.hora}" data-ctl="act:${esc(x.id)}"><i></i></button></div>`).join('') + (L.length ? '' : K.vacio(N.pc ? 'No hay alarmas puestas.' : 'Saldrán cuando la laptop dé señal.')) + `<button class="b2 con-ico" data-hj="alarma:nueva">${K.I('plus')}<span>Programar alarma</span></button>${L.length ? `<p class="nota-p">${conectado() ? 'Guardadas en la laptop.' : 'Es lo último que se sabe de la laptop.'} Suenan aunque no haya internet, si está encendida.</p>` : ''}`)}
  </div><details id="nxMore"><summary>Logística, anuncios y más</summary>${chipHTML()}${nocaHTML()}${activaHTML('gimnasio')}${activaHTML('guitarra')}
  ${K.card('trabajos', 'Mi laptop', `<div class="g3">${[['abrir', 'Personal Space', 'laptop', !!pc().pantalla], ['dia', 'Modo activo', 'sol', pc().vista === 'dia'], ['noche', 'Modo descanso', 'luna', pc().vista === 'noche']].map(([k, t, i, on]) => `<button class="k tilec${on && conectado() ? ' si' : ''}" data-ctl="${k}">${K.I(i)}<span>${t}</span></button>`).join('')}</div>`)}
  ${activa('gimnasio') && activa('guitarra') ? '' : K.card('tarea', 'Acciones rápidas', ['gimnasio', 'guitarra'].filter((t) => !activa(t)).map((t) => `<button class="f" data-per="empezar:${t}">${K.ico(TA[t].ico)}<span class="t"><b>${TA[t].entro}</b><span>Empieza a contar ahora</span></span></button>`).join(''), K.enl('#personal', 'Ver Personal ›'))}</details>`;
}

// ---------- hojas ----------
export const HOJAS_C = {
  dormir: () => {
    const p = pr(), a = p && alarmaDe(p), c = conectado(), g = gimnasio(2).find((x) => x.dia > hoy());
    return ['Me voy a dormir', `<div class="caja dur"><b class="num">${p ? durTxt(minutos(Date.now(), p)) : 'Sin alarma'}</b><p class="sub">${p ? `Hasta la alarma de las ${hhmm(p)}${a?.nombre ? ' · ' + esc(a.nombre) : ''}` : c ? 'Puedes dormir sin alarma o ponerla antes.' : 'La laptop no da señal: no sé qué alarma hay puesta.'}</p></div>${p ? '' : '<button class="b2" data-hj="alarma:nueva">Poner una alarma</button>'}
    <label class="c">Sonido<select id="dS"><option value="">Sin sonido</option>${sonidos().map(([k, t]) => `<option value="${esc(k)}"${elegido() === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    <div class="dosc"><label class="c">Volumen<select id="dV">${[5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100].concat([5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100].includes(S.volumen) ? [] : S.volumen).sort((x, y) => x - y).map((v) => `<option value="${v}"${v === S.volumen ? ' selected' : ''}>${v} %</option>`).join('')}</select></label><label class="c">Se apaga en<select id="dM">${TIEMPOS.map(([k, t]) => `<option value="${k}"${S.minutos === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <label class="ck"><input type="checkbox" id="dN" checked><span>Modo descanso en la laptop</span></label>
    ${g ? `<p class="sub">Mañana: ${esc(g.ev.titulo)}${g.ev.hora_ini ? ' a las ' + hora(g.ev.hora_ini) : ''}.</p>` : ''}${c ? '' : '<p class="ojo">La laptop está desconectada. Tu descanso se guarda igual, pero el sonido y la pantalla no se pondrán.</p>'}
    <button class="btn" data-ctl="noches">Buenas noches</button><button class="b2 mt" data-x>Todavía no</button>`];
  },
  alarma: (id) => {
    const x = (pc().alarmas || []).find((y) => y.id === id) || { id: '', hora: '07:00', dias: [1, 2, 3, 4, 5], nombre: '', activa: true }, p = pr(), esta = x.id && p && alarmaDe(p)?.id === x.id;
    return [x.id ? 'Cambiar alarma' : 'Programar alarma', `<label class="c">Hora<input id="aH" type="time" class="grandota" value="${x.hora}"></label><p class="sub">Repetir</p><div class="dsem" id="aD">${[...'LMXJVSD'].map((t, i) => `<button data-ctl="diaA" data-n="${i + 1}" aria-pressed="${x.dias.includes(i + 1)}" aria-label="${['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'][i]}">${t}</button>`).join('')}</div><p class="sub">Sin ningún día marcado suena una sola vez.</p><label class="c">Nombre<input id="aN" maxlength="40" value="${esc(x.nombre)}" placeholder="Hora de levantarse"></label><div id="ordHoja"></div><p class="errh" id="errh" role="alert"></p><button class="btn" data-ctl="guardaA:${esc(x.id)}">Guardar alarma</button>${esta ? `<button class="b2 mt" data-ctl="saltaA:${esc(x.id)}">Saltar la de ${cuando(p).toLowerCase()}</button>` : ''}${x.id ? `<button class="b2 rojo mt" data-ctl="quitaA:${esc(x.id)}">Quitar alarma</button>` : ''}<p class="nota-p">Solo queda guardada cuando la laptop lo confirma.</p>`];
  },
};
// Al levantarse: si queda poco para la alarma, ofrece saltarla
export const despertarExtra = () => { const p = pr(), a = p && alarmaDe(p); return a && conectado() && !pc().sonando && p - Date.now() < 3 * 36e5 ? `<label class="ck"><input type="checkbox" id="pSalta" checked><span>Saltar la alarma de las ${hhmm(p)}</span></label>` : ''; };
export function trasDespertar(salta) {
  todo = false; const p = pr(), a = p && alarmaDe(p); location.hash = '#control';
  if (pc().sonando) orden('apagar_alarma', {}, 'Apagar la alarma');
  if (salta && a) orden('alarmas', { saltar: a.id, cuando: p }, `Saltar la alarma de las ${hhmm(p)}`);
  orden('parar_sonido', {}, 'Parar el sonido'); orden('dia', {}, 'Modo activo');
}
export async function dormir({ sonido = elegido(), volumen = S.volumen, min = S.minutos, noche = true } = {}) {
  if (sonido) S.cual = sonido; S.volumen = volumen; S.minutos = min; recuerda(); todo = false;
  const ok = await acostarse(); location.hash = '#control'; if (!ok) return { error: 'No se ha guardado el descanso.' };
  const r = await Promise.all([sonido && orden('sonido', { cual: sonido, volumen, minutos: min }, `Poner ${nom(sonido)}`), noche && orden('noche', { callado: true }, 'Modo descanso')].filter(Boolean));
  return { descanso_guardado: true, ordenador: r.map((o) => ({ que: o.titulo, estado: EST[o.estado][0], motivo: o.motivo })) };
}
const recuerda = () => localStorage.setItem('pc-sonido', JSON.stringify(S));

async function accion(s, b) {
  const i = s.indexOf(':'), k = i < 0 ? s : s.slice(0, i), a = i < 0 ? '' : s.slice(i + 1), A = pc().alarmas || [], x = A.find((y) => y.id === a), err = (t) => { const e = $('errh'); if (e) e.textContent = t; };
  const poner = () => { const d = { cual: elegido(), volumen: S.volumen, minutos: S.minutos }, fin = d.minutos ? Date.now() + d.minutos * 60000 : null; return alMomento((e) => ({ ...e, sonido: { ...d, suena: true, fin } }), () => orden('sonido', d, `Poner ${nom(d.cual)}`)); };
  const deHoja = async (d, t) => { b.disabled = true; const o = await orden('alarmas', d, t); b.disabled = false; if (o.estado === 'hecha') { if (document.contains(b)) K.cierra(); } else err('No ha llegado a la laptop. Los cambios siguen aquí: vuelve a intentarlo.'); };
  const caja = () => { const j = a.indexOf('|'), id = j < 0 ? a : a.slice(0, j), p = preguntas().find((y) => y.id === id); return { p, d: p && deciDe(p), v: j < 0 ? '' : a.slice(j + 1) }; };
  const repinta = (p) => { const e = document.querySelector(`[data-decide="${p.id}"]`); if (e) e.outerHTML = decideHTML(p); };
  const decide = async (p, d, datos, titulo) => { d.error = ''; d.hecho = true; repinta(p); const o = await nocaPc({ que: 'decide', id: p.id, ...datos }, titulo); if (o.estado === 'fallida') { d.hecho = false; d.error = 'No ha llegado: ' + (o.motivo || 'vuelve a intentarlo'); } pinta(); K.X.repintaChat?.(); if (o.estado !== 'fallida') K.X.toast(datos.si ? 'Compay sigue con ' + p.cliente : 'Se lo dejas a mano: ' + p.cliente); };
  const F = {
    dpre: () => { const { p, d, v } = caja(); if (!p) return; d.alto = +v; if (d.bajo === '' || +d.bajo > +v) d.bajo = +v; repinta(p); },
    ddia: () => { const { p, d, v } = caja(); if (!p) return; d.dia = v; d.error = ''; repinta(p); },
    dmes: () => { const { p, d, v } = caja(); if (!p) return; const [y, m] = d.mes.split('-').map(Number), x = new Date(y, m - 1 + +v, 1); d.mes = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; repinta(p); },
    dhue: () => { const { p, d, v } = caja(); if (!p) return; d.dias = d.dias.includes(v) ? d.dias.filter((y) => y !== v) : [...d.dias, v]; d.error = ''; repinta(p); },
    dno: () => { const { p, d } = caja(); if (p) return decide(p, d, { si: false }, 'Lo llevas tú'); },
    dsi: () => {
      const { p, d } = caja(); if (!p) return; const mal = (t) => { d.error = t; repinta(p); }, A1 = +d.alto, B1 = +d.bajo;
      if (p.tipo === 'precio') { if (![A1, B1].every((y) => Number.isInteger(y) && y >= 5 && y <= 20000)) return mal('Pon los dos precios en euros, sin decimales.'); if (B1 > A1) return mal('El precio bajo no puede ser mayor que el alto.'); return decide(p, d, { si: true, precio: A1, bajo: B1 }, `Precio para ${p.cliente}`); }
      if (p.tipo === 'visita') return d.dias.length ? decide(p, d, { si: true, huecos: d.dias }, `Días para ${p.cliente}`) : mal('Toca un día y una hora.');
      if (p.tipo === 'duda') return d.texto.trim() ? decide(p, d, { si: true, texto: d.texto.trim() }, `Respuesta para ${p.cliente}`) : mal('Escribe qué le digo.');
      return decide(p, d, { si: true }, `Cerrar el trabajo de ${p.cliente}`);
    },
    nelige: () => { const q = SITIOS.filter((x) => (x === a ? !elige.includes(x) : elige.includes(x))); if (!q.length) return K.X.toast('Deja marcado al menos uno.'); elige = q; localStorage.setItem('noca-donde', JSON.stringify(q)); K.pintar(); },
    ncomenzar: () => { const donde = elige.join('+'); return alMomento((e) => ({ ...e, noca: { ...e.noca, sola: true, donde } }), () => desdeWidget('comenzar')); }, nparar: () => alMomento((e) => ({ ...e, noca: { ...e.noca, sola: false } }), () => nocaPc({ que: 'parar' }, 'Parar Compay')),
    nllegado: () => { location.hash = '#hablar'; LAP.pedir?.(QUE_HA_LLEGADO('todo'), '¿Qué ha llegado?'); }, nprecios: () => { location.hash = '#hablar'; LAP.pedir?.('', 'Precios y visitas de esta semana', 'precios'); },
    nsi: () => { b.closest('.row')?.remove(); return nocaPc({ que: 'decide', id: a, si: true }, 'Enviar el mensaje'); }, nno: () => { b.closest('.row')?.remove(); return nocaPc({ que: 'decide', id: a, si: false }, 'No enviar el mensaje'); },
    ngrupo: () => { const si = b.getAttribute('aria-checked') !== 'true'; return alMomento((e) => ({ ...e, noca: { ...e.noca, grupo: { ...e.noca?.grupo, activo: si } } }), () => nocaPc({ que: 'grupo', activo: si }, si ? 'Avisar solo al grupo' : 'Dejar de avisar al grupo')); },
    nenvia: () => { b.disabled = true; return nocaPc({ que: 'grupo_envia', clave: a }, 'Enviar al grupo Logística'); },
    comprobar: () => orden('comprobar', {}, 'Comprobar la conexión'), otra: () => { const o = O[+a]; if (o) { O.splice(+a, 1); orden(o.accion, o.datos, o.titulo); } },
    todo: () => { todo = true; K.pintar(); }, poner, parar: () => alMomento((e) => ({ ...e, sonido: null }), () => orden('parar_sonido', {}, 'Parar el sonido')),
    cual: () => { const s = suena(); S.cual = a; if (s) { S.volumen = s.volumen; S.minutos = s.minutos; } recuerda(); if (s) poner(); else K.pintar(); },
    min: () => { const s = suena(); S.minutos = +a; recuerda(); if (s) orden('sonido', { cual: s.cual, volumen: s.volumen, minutos: S.minutos }, `${nom(s.cual)}: ${tTxt(S.minutos).toLowerCase()}`); else K.pintar(); },
    abrir: () => orden('abrir', {}, 'Mostrar Personal Space'), dia: () => alMomento((e) => ({ ...e, vista: 'dia', pantalla: true, sonido: null }), () => orden('dia', {}, 'Modo activo')), noche: () => alMomento((e) => ({ ...e, vista: 'noche', pantalla: true }), () => orden('noche', {}, 'Modo descanso')),
    despierto: () => { if (descanso()) K.hoja('levantar'); else orden('apagar_alarma', {}, 'Apagar la alarma').then((o) => o.estado === 'fallida' && K.X.toast('No he podido apagarla. Apágala en la laptop.', true)); },
    posponer: () => orden('posponer_alarma', { minutos: 10 }, '10 minutos más'),
    noches: () => { const v = { sonido: $('dS').value, volumen: +$('dV').value, min: +$('dM').value, noche: $('dN').checked }; K.cierra(); dormir(v); },
    act: () => x && alMomento((e) => ({ ...e, alarmas: (e.alarmas || []).map((y) => (y.id === a ? { ...y, activa: !x.activa } : y)) }), () => orden('alarmas', { poner: { ...x, activa: !x.activa } }, `${x.activa ? 'Quitar' : 'Poner'} la alarma de las ${x.hora}`)),
    diaA: () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'),
    guardaA: () => { const h = $('aH').value, dias = [...$('aD').children].filter((e) => e.getAttribute('aria-pressed') === 'true').map((e) => +e.dataset.n); if (!/^\d\d:\d\d/.test(h)) return err('Pon la hora.'); if (A.some((y) => y.id !== a && y.hora === h.slice(0, 5) && String(y.dias) === String(dias))) return err('Ya tienes una alarma igual.'); return deHoja({ poner: { id: a || crypto.randomUUID(), hora: h.slice(0, 5), dias, nombre: $('aN').value.trim(), activa: true } }, `Alarma de las ${h.slice(0, 5)}`); },
    saltaA: () => deHoja({ saltar: a, cuando: pr() }, 'Saltar la próxima'),
    quitaA: () => { if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Toca otra vez'; return; } return deHoja({ quitar: a }, `Quitar la alarma de las ${x?.hora || ''}`); },
  };
  return F[k]?.();
}
// Lo que puede pedir Compay hablando: la misma lista cerrada
export async function desdeNoca({ accion: q, sonido, volumen, minutos: min, hora: h, dias, nombre, alarma, enlace }) {
  if (q === 'poner_video') { const o = await orden('sonido', { cual: 'youtube', enlace: String(enlace || ''), ...(volumen > 0 ? { volumen: Math.min(100, Math.round(volumen)) } : {}), ...(min >= 0 ? { minutos: Math.min(1440, Math.round(min)) } : {}) }, 'Vídeo de fondo'); return { estado: EST[o.estado][0], motivo: o.motivo || undefined }; }
  if (q === 'guardar_sonido' || q === 'borrar_sonido') { const si = q === 'guardar_sonido', o = await orden('sonido', si ? { guardar: { nombre: String(nombre || sonido || ''), enlace: String(enlace || '') } } : { borrar: String(sonido || nombre || '-') }, `${si ? 'Guardar' : 'Quitar'} el sonido ${nombre || sonido || ''}`); return { estado: EST[o.estado][0], motivo: o.motivo || undefined }; }
  if (q === 'ver_sonidos') { const s = suena(); return { sonidos: sonidos().map((x) => x[1]), sonando: s ? `${nom(s.cual)} al ${s.volumen} %, ${queda(s).toLowerCase()}` : conectado() ? 'nada' : 'no se sabe: la laptop no da señal' }; }
  const verAl = () => ({ alarmas: (pc().alarmas || []).map((a) => ({ hora: a.hora, dias: diasTxt(a.dias), nombre: a.nombre || undefined, puesta: a.activa })), proxima: pr() ? `${cuando(pr())} a las ${hhmm(pr())}` : 'ninguna', sonando: !!pc().sonando, suenan: 'al 100 %, y al apagarlas el volumen vuelve a como estaba' });
  if (q === 'ver_alarmas') return conectado() ? verAl() : { error: 'La laptop no da señal: no sé qué alarmas hay puestas.' };
  if (['cambiar_alarma', 'quitar_alarma', 'activar_alarma', 'desactivar_alarma'].includes(q)) {
    const A = pc().alarmas || [], son = alarma ? A.filter((a) => a.hora === alarma) : A.length === 1 ? A : [], a = son[0];
    if (son.length !== 1) return { error: son.length ? 'Hay varias a esa hora: que Luis lo haga en Mi control.' : 'Di la hora de la alarma.', ...verAl() };
    if (h && !/^([01]\d|2[0-3]):[0-5]\d$/.test(h)) return { error: 'Esa hora no vale.' };
    const o = q === 'quitar_alarma' ? await orden('alarmas', { quitar: a.id }, `Quitar la alarma de las ${a.hora}`) : await orden('alarmas', { poner: { ...a, ...(q === 'cambiar_alarma' ? { hora: h || a.hora, dias: Array.isArray(dias) ? dias.filter((x) => x > 0 && x < 8) : a.dias, nombre: String(nombre || a.nombre || '').slice(0, 40) } : {}), activa: q !== 'desactivar_alarma' } }, `Alarma de las ${h || a.hora}`);
    return { estado: EST[o.estado][0], motivo: o.motivo || undefined };
  }
  const v = Number.isFinite(volumen) && volumen > 0 ? Math.min(100, Math.round(volumen)) : S.volumen, llano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(), pide = llano(sonido), c = pide && (sonidos().find(([k, t]) => k === pide || llano(t) === pide) || sonidos().find(([, t]) => pide.includes(llano(t)) || llano(t).includes(pide)))?.[0];
  if (q === 'poner_sonido' && sonido && !c) return { error: 'Ese sonido no está.', sonidos: sonidos().map((x) => x[1]) };
  if (q === 'poner_alarma' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(h || '')) return { error: 'Dime la hora de la alarma.' };
  if (q === 'poner_sonido') { S = { cual: c || elegido(), volumen: v, minutos: Number.isFinite(min) ? min : S.minutos }; recuerda(); }
  if (q === 'volumen') { S.volumen = v; recuerda(); }
  const M = { poner_sonido: () => ['sonido', { ...S }, `Poner ${nom(S.cual)}`], parar_sonido: () => ['parar_sonido', {}, 'Parar el sonido'], volumen: () => ['volumen', { volumen: v }, `Volumen al ${v} %`], modo_noche: () => ['noche', {}, 'Modo descanso'], modo_dia: () => ['dia', {}, 'Modo activo'], abrir_personal_space: () => ['abrir', {}, 'Mostrar Personal Space'], poner_alarma: () => ['alarmas', { poner: { id: crypto.randomUUID(), hora: h, dias: (dias || []).filter((x) => x > 0 && x < 8), nombre: String(nombre || '').slice(0, 40), activa: true } }, `Alarma de las ${h}`], apagar_alarma: () => ['apagar_alarma', {}, 'Apagar la alarma'], comprobar: () => ['comprobar', {}, 'Comprobar la conexión'] }[q];
  if (!M) return { error: 'Eso no lo puedo hacer en el ordenador.' };
  const o = await orden(...M()); return { estado: EST[o.estado][0], motivo: o.motivo || undefined };
}

export function iniciarControl(k) {
  K = k;
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-nx]'); if(!b)return;
    const key=b.dataset.nx;
    if(key==='alarms'){$('nxAlarms').scrollIntoView({block:'center',behavior:'smooth'});return}
    if(key==='switch'){
      const channel=b.dataset.channel,n=nc();
      if(!n?.sola)return accion('nelige:'+channel,b);
      const old=n.donde==='todo'?SITIOS:n.donde.split('+');
      const next=SITIOS.filter(x=>x===channel?!old.includes(x):old.includes(x));
      if(!next.length)return accion('nparar',b);
      elige=next;localStorage.setItem('noca-donde',JSON.stringify(next));
      return accion('ncomenzar',b);
    }
    navAction(key,b);K.pintar();if(key==='search')$('nxSearch')?.focus()
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='nxMin')accion('min:'+e.target.value,e.target);
    if(e.target.id==='nxMonth'){navAction('month',e.target);K.pintar()}
  });
  document.addEventListener('input',e=>{
    if(e.target.id!=='nxSearch')return;
    const pos=e.target.selectionStart;navAction('query',e.target);K.pintar();$('nxSearch').focus();$('nxSearch').setSelectionRange(pos,pos)
  });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-ctl]'); if (b) accion(b.dataset.ctl, b); });
  document.addEventListener('input', (e) => { const q = e.target.dataset?.dec; if (q) { const j = q.indexOf(':'), k = q.slice(j + 1), d = DEC[q.slice(0, j)]; if (d) { d[k] = e.target.value; if (k === 'alto') { const c = e.target.closest('.decide'); for (const b of c.querySelectorAll('.d-ops button')) b.setAttribute('aria-pressed', parseInt(b.textContent) === +d.alto); c.querySelector('[data-precio]').textContent = d.alto || '—'; } } } if (e.target.id === 'vol') { moviendo = true; $('volN').textContent = e.target.value + ' %'; } });
  document.addEventListener('change', (e) => { if (e.target.id !== 'vol') return; moviendo = false; S.volumen = +e.target.value; recuerda(); if (suena()) orden('volumen', { volumen: S.volumen }, `Volumen al ${S.volumen} %`); });
  setInterval(() => { for (const e of document.querySelectorAll('[data-reloj]')) e.textContent = hhmm(Date.now()); }, 5000);
}
export const puedePintar = () => !moviendo && !escribiendo();
export const alSalir = () => { todo = false; };
