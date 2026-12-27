// NOCA · Mi control (Midnight, 27-12-2026): sonidos, alarmas y pantalla del ordenador de Luis, y el paso a dormir y a despertar.
// Cada toque es una orden de una lista cerrada. El ordenador la recoge, la hace y contesta; sin respuesta en un minuto se cancela.
import { N, esc, hoy, fechaDM, cap, gimnasio, hora, ordenPc } from './datos.js';
import { hhmm, diaDe, minutos, durTxt, crono, sumaDias } from './tiempos.js?v=1';
import { activa, activaHTML, descanso, acostarse, TA } from './personal.js?v=1';

let K = null;
const $ = (id) => document.getElementById(id);
export const SONIDOS = [['lluvia', 'Lluvia'], ['tormenta', 'Tormenta'], ['olas', 'Olas'], ['bosque', 'Bosque'], ['chimenea', 'Chimenea'], ['blanco', 'Blanco'], ['marron', 'Marrón']];
const TIEMPOS = [[30, '30 min'], [60, '1 h'], [120, '2 h'], [240, '4 h'], [480, '8 h'], [0, 'Sin parar']];
const NOM = Object.fromEntries(SONIDOS), tTxt = (m) => TIEMPOS.find((x) => x[0] === m)?.[1] || durTxt(m);
let S = { cual: 'lluvia', volumen: 20, minutos: 480 }; try { S = { ...S, ...JSON.parse(localStorage.getItem('pc-sonido') || '{}') }; } catch { /* */ }
const O = []; // últimas órdenes de esta sesión, la más nueva primero
let todo = false, moviendo = false;
const pc = () => N.pc?.estado || {};
// El ordenador da señal cada minuto. Dos y medio sin señal = desconectado.
export const conectado = () => !!N.pc && Date.now() - new Date(N.pc.visto_at) < 150000;
const suena = () => (conectado() && pc().sonido?.suena ? pc().sonido : null);

// ---------- órdenes ----------
const EST = { esperando: ['Esperando a tu laptop', 'esp'], enviada: ['Orden enviada', 'esp'], recibida: ['La laptop la ha recibido', 'esp'], hecha: ['Hecho en la laptop', 'ok'], fallida: ['No se ha hecho', 'mal'] };
export async function orden(accion, datos = {}, titulo = 'Orden') {
  const o = { titulo, accion, datos, estado: 'esperando', motivo: '' }; O.unshift(o); O.length = Math.min(O.length, 4); pinta();
  await ordenPc(accion, datos, (estado, motivo = '', respuesta = '') => { o.respuesta = respuesta; if (o.estado !== estado || o.motivo !== motivo) { o.estado = estado; o.motivo = motivo; pinta(); } });
  if (o.estado === 'hecha') setTimeout(() => { const i = O.indexOf(o); if (i >= 0) { O.splice(i, 1); pinta(); } }, 6000);
  return o;
}
const ordenesHTML = () => O.map((o, i) => `<div class="ord ${EST[o.estado][1]}"><i></i><span><b>${esc(o.titulo)}</b><em>${o.accion === 'noca' && o.estado === 'recibida' ? 'NOCA está en ello' : EST[o.estado][0]}${o.motivo ? ': ' + esc(o.motivo) : ''}</em></span>${o.estado === 'fallida' ? `<button data-ctl="otra:${i}">Volver a intentar</button>` : ''}</div>`).join('');
const escribiendo = () => !!document.activeElement?.matches?.('.decide input,.decide textarea');
const pinta = () => { if (moviendo || escribiendo()) return; if (document.body.dataset.vista === 'control' && !K.D().open) K.pintar(); flota(); const e = $('ordHoja'); if (e) e.innerHTML = ordenesHTML(); };
// Lo que se ha mandado a la laptop va flotando encima de la barra: así ningún botón mueve la pantalla.
function flota() { let f = $('ordFlota'); if (!f) { f = document.createElement('div'); f.id = 'ordFlota'; f.className = 'nuc'; f.setAttribute('role', 'status'); $('app')?.append(f); } const h = ordenesHTML(); if (f.innerHTML !== h) f.innerHTML = h; }

// ---------- NOCA de la laptop: la misma que contesta WhatsApp y Wallapop ----------
export const LAP = { pedir: null }; // app.js pone aquí cómo se pregunta desde el chat
const nc = () => (conectado() ? pc().noca : null);
const DONDE = { todo: 'WhatsApp y Wallapop', whatsapp: 'WhatsApp', wallapop: 'Wallapop' };
let donde = 'todo';
export const nocaPc = (d, titulo) => orden('noca', d, titulo);
export const QUE_HA_LLEGADO = (k) => ({ whatsapp: 'Mira WhatsApp y dime', wallapop: 'Mira las cuentas de Wallapop y dime' }[k] || 'Haz la ronda de mensajes (WhatsApp y Wallapop) y dime') + ' qué mensajes han llegado: quién ha escrito, qué quiere y quién espera respuesta. No abras las conversaciones ni propongas respuestas todavía.';
export const nocaEstado = () => { const n = nc(); return !conectado() ? 'La laptop está desconectada.' : !n ? 'NOCA está apagada; se enciende al pedirle algo.' : n.sola ? `Trabajando sola en ${DONDE[n.donde]}${n.una ? ', hasta acabar lo pendiente' : ''}. ${n.haciendo || ''}` : n.ocupada ? 'Está haciendo lo que le has pedido.' : 'Parada: no contesta a nadie.'; };
// Lo que decide Luis: precio, visita, cierre o duda. Lo que va eligiendo se guarda aquí para que no se pierda al repintar.
const DEC = {}, DT = { precio: 'Pon precio', visita: '¿Qué días puedes ir?', cierre: '¿Cierro este trabajo?', duda: '¿Qué le digo?' };
const preguntas = () => { const n = nc(); return n?.preguntas || (n?.pregunta ? [n.pregunta] : []); };
const deciDe = (p) => (DEC[p.id] ||= { alto: p.recomendada ?? '', bajo: p.bajo ?? '', dias: [], texto: '', error: '' });
const huecoTxt = (x) => { const [f, h] = x.split('|'); return `${cap(new Date(f + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''))} · ${h}`; };
function decideHTML(p) {
  const d = deciDe(p), id = esc(p.id), campo = (k, t, x) => `<label class="c">${t}<input data-dec="${id}:${k}" value="${esc(String(d[k]))}" ${x}></label>`; if (d.hecho) return '';
  const C = {
    precio: () => `<p class="sub">Te recomiendo ${p.recomendada} €: ${esc(p.motivo || '')}</p><div class="chips sel" aria-label="Precio">${(p.opciones || []).map((x) => `<button data-ctl="dpre:${id}|${x}" aria-pressed="${+d.alto === x}">${x} €</button>`).join('')}</div><div class="dosc">${campo('alto', 'Precio alto (€)', 'type="number" inputmode="numeric" min="5" step="1"')}${campo('bajo', 'Precio bajo (€)', 'type="number" inputmode="numeric" min="5" step="1"')}</div><p class="nota-p">Empieza en el alto. Si se queja, baja poco a poco y nunca pasa del bajo.</p>`,
    visita: () => `<p class="sub">${esc(p.texto.replace(/ ¿Qué días puedes\?$/, ''))}</p><div class="chips sel" aria-label="Días">${[...new Set([...(p.opciones || []), ...d.dias])].sort().map((x) => `<button data-ctl="dhue:${id}|${esc(x)}" aria-pressed="${d.dias.includes(x)}">${huecoTxt(x)}</button>`).join('')}</div><label class="c">Otro día y hora<input type="datetime-local" data-dec="${id}:otro"></label>`,
    cierre: () => `<p>${esc(p.texto)}</p>`,
    duda: () => `<p>${esc(p.texto)}</p><label class="c">Tu respuesta<textarea data-dec="${id}:texto" rows="3" maxlength="1000" placeholder="Dile que…">${esc(d.texto)}</textarea></label>`,
  };
  return `<div class="accion decide" data-decide="${id}"><div class="t">${DT[p.tipo]} · ${esc(p.cliente)} (${esc(DONDE[p.lugar] || p.lugar)})</div>${p.resumen ? `<p>${esc(p.resumen)}</p>` : ''}${C[p.tipo]()}<p class="errh" role="alert">${esc(d.error)}</p><div class="row"><button class="ok" data-ctl="dsi:${id}">${{ precio: 'Dar este precio', visita: 'Ofrecer días', cierre: 'Sí, ciérralo', duda: 'Que se lo diga' }[p.tipo]}</button><button class="no" data-ctl="dno:${id}">Lo llevo yo</button></div></div>`;
}
// Pregunta pendiente: lo que quiere enviar. Solo sale si Luis toca Enviar.
export const preguntaHTML = () => preguntas().map((p) => (DT[p.tipo] ? decideHTML(p) : `<div class="accion"><div class="t">¿Lo envío? · ${esc(p.cliente)} (${esc(p.lugar)})</div><div>${esc(p.texto)}</div><div class="row"><button class="ok" data-ctl="nsi:${esc(p.id)}">Enviar</button><button class="no" data-ctl="nno:${esc(p.id)}">No</button></div></div>`)).join('');
export const nocaClave = () => JSON.stringify([preguntas().map((p) => p.id), nc()?.sola, nc()?.haciendo]);
export const nocaLinea = () => (nc()?.sola ? `<p class="viva-e nolin"><i></i>Contestando ${DONDE[nc().donde]}</p>` : '');
function nocaHTML() {
  const n = nc(), g = n?.grupo, P = g?.pendientes || [], u = g?.ultimo;
  return `${preguntaHTML()}${K.card('nova', 'NOCA en la laptop', `<div class="caja">${n?.sola ? `<p class="viva-e"><i></i>Activa · ${DONDE[n.donde]}</p>` : `<b class="rango-n">${!conectado() ? 'Sin conexión' : n?.ocupada ? 'Trabajando' : 'Parada'}</b>`}<p class="sub">${esc(n?.sola ? n.haciendo || 'Empiezo' : nocaEstado().replace(/^Parada: n/, 'N'))}</p>
  ${n?.sola ? '<button class="btn mt" data-ctl="nparar">Parar NOCA</button>' : `<div class="chips sel" aria-label="Dónde">${Object.entries({ todo: 'Todo', whatsapp: 'WhatsApp', wallapop: 'Wallapop' }).map(([k, t]) => `<button data-ctl="ndonde:${k}" aria-pressed="${donde === k}">${t}</button>`).join('')}</div><button class="btn mt" data-ctl="nsiempre">Quedarse activa</button><button class="b2 mt" data-ctl="nuna">Contestar lo pendiente y parar</button>`}</div>
  <button class="f" data-ctl="nllegado"><span class="t"><b>¿Qué ha llegado?</b><span>Mira los mensajes y te lo cuenta en el chat</span></span></button><button class="f" data-ctl="nprecios"><span class="t"><b>Precios y visitas</b><span>Lo que ha dado y cerrado esta semana</span></span></button><p class="nota-p">Pide los datos y contesta lo corriente sola. Te avisa para el precio, los días de visita, cerrar un trabajo y lo serio.</p>`)}
  ${K.card('trabajos', 'Grupo Logística', `<div class="f alr"><span class="t"><b>Avisar solo</b><span>Trabajo nuevo, cancelado, 1 día, 2 h y 30 min antes</span></span><button class="intr" role="switch" aria-checked="${!!g?.activo}" aria-label="Avisar solo al grupo Logística" data-ctl="ngrupo"><i></i></button></div>${P.map((x) => `<div class="caja"><b>${esc(x.titulo)}</b><p class="sub pre">${esc(x.texto)}</p><button class="b2 mt" data-ctl="nenvia:${esc(x.clave)}">Enviar al grupo ahora</button></div>`).join('')}${P.length ? '' : K.vacio(g ? (g.error ? 'No he podido leer los trabajos.' : 'No hay ningún aviso que mandar ahora.') : 'Saldrá cuando NOCA esté encendida.')}${u ? `<p class="nota-p">Último: ${esc(u.titulo)}, ${diaDe(u.cuando) === hoy() ? 'hoy' : fechaDM(diaDe(u.cuando))} a las ${hhmm(u.cuando)}. ${u.ok ? 'Enviado.' : esc(u.motivo)}</p>` : ''}`)}`;
}

// ---------- piezas ----------
export const pestNoca = (v) => `<div class="pest noca-p" role="group" aria-label="NOCA"><a href="#control"${v === 'control' ? ' aria-current="page"' : ''}>Mi control</a><a href="#hablar"${v === 'hablar' ? ' aria-current="page"' : ''}>Chat</a></div>`;
const pr = () => { const p = pc().proxima; return p && p > Date.now() ? p : null; };
const cuando = (ms) => { const d = diaDe(ms); return d === hoy() ? 'Hoy' : d === sumaDias(hoy(), 1) ? 'Mañana' : cap(new Date(ms).toLocaleDateString('es-ES', { weekday: 'long' })); };
const alarmaDe = (ms) => { const h = hhmm(ms); return (pc().alarmas || []).find((a) => a.activa && a.hora === h); };
const diasTxt = (d) => (!d.length ? 'Una vez' : d.length === 7 ? 'Todos los días' : d.join() === '1,2,3,4,5' ? 'De lunes a viernes' : d.join() === '6,7' ? 'Fines de semana' : d.map((x) => 'LMXJVSD'[x - 1]).join(' '));
const chipHTML = () => { const c = conectado(), v = N.pc?.visto_at; return `<button class="lap ${c ? 'ok' : 'mal'}" data-ctl="comprobar"><i></i><span><b>${c ? 'Laptop conectada' : 'Laptop desconectada'}</b><em>${c ? 'Toca para comprobar' : v ? `Última señal: ${diaDe(v) === hoy() ? '' : fechaDM(diaDe(v)) + ', '}${hhmm(v)}` : 'Aún no ha dado señal'}</em></span></button>`; };
const mandos = (s) => `<div class="vol"><span class="num" id="volN">${s.volumen} %</span><input type="range" id="vol" min="0" max="100" step="5" value="${s.volumen}" aria-label="Volumen"></div>`;
const queda = (s) => (s.fin ? `Se apaga en ${durTxt(Math.max(1, Math.round((s.fin - Date.now()) / 60000)))}` : 'Sin parar');

export function vControl() {
  const p = pr(), a = p && alarmaDe(p), s = suena(), d = descanso(), son = conectado() && pc().sonando, m = s ? { ...S, ...s } : S;
  if (son) return `<section class="oscura"><p>${esc(pc().nombre || 'Alarma')}</p><b class="hora num" data-reloj>${hhmm(Date.now())}</b><p>Alarma sonando en la laptop</p><button class="btn" data-ctl="despierto">Me desperté · apagar alarma</button><button class="b2" data-ctl="posponer">10 minutos más</button></section>`;
  if (d && !todo) return `<section class="oscura"><p>Descansando desde las ${hhmm(d.acostado)}</p><b class="hora num" data-reloj>${hhmm(Date.now())}</b><p>${p ? `Alarma: ${cuando(p).toLowerCase()} a las ${hhmm(p)}` : conectado() ? 'Sin alarma puesta' : 'La laptop no da señal'}</p>${s ? `<p>${NOM[s.cual] || 'Sonido'} · ${s.volumen} % · ${queda(s).toLowerCase()}</p>` : ''}<button class="b2 suave" data-per="despertar">Me desperté</button>${s ? '<button class="b2 suave" data-ctl="parar">Parar sonido</button>' : ''}<button class="lnk" data-ctl="todo">Ver todos los mandos</button></section>`;
  const L = [...(pc().alarmas || [])].sort((x, y) => x.hora.localeCompare(y.hora));
  return `${pestNoca('control')}${chipHTML()}
  ${d ? `<section class="caja viva"><p class="viva-e"><i></i>Descansando</p><b class="crono num" data-crono="${esc(d.acostado)}">${crono(Date.now() - new Date(d.acostado))}</b><button class="btn" data-per="despertar">Me desperté</button></section>` : ''}
  <section class="caja reloj"><div><p class="rango-et">Tu hora</p><b class="hora num" data-reloj>${hhmm(Date.now())}</b><p class="sub">${cap(new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }))}</p></div><div><p class="rango-et">Próxima alarma</p><b class="hora nar num">${p ? hhmm(p) : '—'}</b><p class="sub">${p ? `${cuando(p)}${a?.nombre ? ' · ' + esc(a.nombre) : ''}` : conectado() ? 'Ninguna puesta' : 'Sin conexión'}</p></div></section>
  ${activaHTML('gimnasio')}${activaHTML('guitarra')}
  ${nocaHTML()}
  ${K.card('nova', 'Sonido de descanso', `<div class="caja"><div class="rango-c"><div><b class="rango-n">${NOM[m.cual] || 'Lluvia'}</b><p class="sub">${s ? queda(s) : 'Preparado · ' + tTxt(S.minutos)}</p></div><button class="play" data-ctl="${s ? 'parar' : 'poner'}" aria-label="${s ? 'Parar' : 'Poner'} ${NOM[m.cual]}">${K.I(s ? 'pausa' : 'suena')}</button></div>${mandos(m)}<div class="chips sel" aria-label="Sonido">${SONIDOS.map(([k, t]) => `<button data-ctl="cual:${k}" aria-pressed="${m.cual === k}">${t}</button>`).join('')}</div><div class="chips sel" aria-label="Cuánto tiempo">${TIEMPOS.map(([k, t]) => `<button data-ctl="min:${k}" aria-pressed="${m.minutos === k}">${t}</button>`).join('')}</div></div>${d ? '' : `<button class="btn con-ico" data-hj="dormir">${K.I('luna')}<span>Me voy a dormir</span></button>`}`)}
  ${K.card('bell', 'Alarmas', L.map((x) => `<div class="f alr${x.activa ? '' : ' no'}"><button class="alr-t" data-hj="alarma:${esc(x.id)}"><b class="num">${x.hora}</b><span>${esc(x.nombre || 'Alarma')} · ${diasTxt(x.dias)}${x.salta ? ` · se salta la del ${fechaDM(diaDe(x.salta))}` : ''}</span></button><button class="intr" role="switch" aria-checked="${!!x.activa}" aria-label="Alarma de las ${x.hora}" data-ctl="act:${esc(x.id)}"><i></i></button></div>`).join('') + (L.length ? '' : K.vacio(N.pc ? 'No hay alarmas puestas.' : 'Saldrán cuando la laptop dé señal.')) + `<button class="b2 con-ico" data-hj="alarma:nueva">${K.I('plus')}<span>Programar alarma</span></button>${L.length ? `<p class="nota-p">${conectado() ? 'Guardadas en la laptop.' : 'Es lo último que se sabe de la laptop.'} Suenan aunque no haya internet, si está encendida.</p>` : ''}`)}
  ${K.card('trabajos', 'Mi laptop', `<div class="g3">${[['abrir', 'Personal Space', 'laptop', !!pc().pantalla], ['dia', 'Modo día', 'sol', pc().vista === 'dia'], ['noche', 'Modo noche', 'luna', pc().vista === 'noche']].map(([k, t, i, on]) => `<button class="k tilec${on && conectado() ? ' si' : ''}" data-ctl="${k}">${K.I(i)}<span>${t}</span></button>`).join('')}</div>`)}
  ${activa('gimnasio') && activa('guitarra') ? '' : K.card('tarea', 'Acciones rápidas', ['gimnasio', 'guitarra'].filter((t) => !activa(t)).map((t) => `<button class="f" data-per="empezar:${t}">${K.ico(TA[t].ico)}<span class="t"><b>${TA[t].entro}</b><span>Empieza a contar ahora</span></span></button>`).join(''), K.enl('#personal', 'Ver Personal ›'))}`;
}

// ---------- hojas ----------
export const HOJAS_C = {
  dormir: () => {
    const p = pr(), a = p && alarmaDe(p), c = conectado(), g = gimnasio(2).find((x) => x.dia > hoy());
    return ['Me voy a dormir', `<div class="caja dur"><b class="num">${p ? durTxt(minutos(Date.now(), p)) : 'Sin alarma'}</b><p class="sub">${p ? `Hasta la alarma de las ${hhmm(p)}${a?.nombre ? ' · ' + esc(a.nombre) : ''}` : c ? 'Puedes dormir sin alarma o ponerla antes.' : 'La laptop no da señal: no sé qué alarma hay puesta.'}</p></div>${p ? '' : '<button class="b2" data-hj="alarma:nueva">Poner una alarma</button>'}
    <label class="c">Sonido<select id="dS"><option value="">Sin sonido</option>${SONIDOS.map(([k, t]) => `<option value="${k}"${S.cual === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <div class="dosc"><label class="c">Volumen<select id="dV">${[5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100].concat([5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100].includes(S.volumen) ? [] : S.volumen).sort((x, y) => x - y).map((v) => `<option value="${v}"${v === S.volumen ? ' selected' : ''}>${v} %</option>`).join('')}</select></label><label class="c">Se apaga en<select id="dM">${TIEMPOS.map(([k, t]) => `<option value="${k}"${S.minutos === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <label class="ck"><input type="checkbox" id="dN" checked><span>Pantalla de noche en la laptop</span></label>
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
  orden('parar_sonido', {}, 'Parar el sonido'); orden('dia', {}, 'Pantalla de día');
}
export async function dormir({ sonido = S.cual, volumen = S.volumen, min = S.minutos, noche = true } = {}) {
  if (sonido) S.cual = sonido; S.volumen = volumen; S.minutos = min; recuerda(); todo = false;
  const ok = await acostarse(); location.hash = '#control'; if (!ok) return { error: 'No se ha guardado el descanso.' };
  const r = await Promise.all([sonido && orden('sonido', { cual: sonido, volumen, minutos: min }, `Poner ${NOM[sonido].toLowerCase()}`), noche && orden('noche', {}, 'Pantalla de noche')].filter(Boolean));
  return { descanso_guardado: true, ordenador: r.map((o) => ({ que: o.titulo, estado: EST[o.estado][0], motivo: o.motivo })) };
}
const recuerda = () => localStorage.setItem('pc-sonido', JSON.stringify(S));

async function accion(s, b) {
  const i = s.indexOf(':'), k = i < 0 ? s : s.slice(0, i), a = i < 0 ? '' : s.slice(i + 1), A = pc().alarmas || [], x = A.find((y) => y.id === a), err = (t) => { const e = $('errh'); if (e) e.textContent = t; };
  const poner = () => orden('sonido', { cual: S.cual, volumen: S.volumen, minutos: S.minutos }, `Poner ${NOM[S.cual].toLowerCase()}`);
  const deHoja = async (d, t) => { b.disabled = true; const o = await orden('alarmas', d, t); b.disabled = false; if (o.estado === 'hecha') { if (document.contains(b)) K.cierra(); K.X.toast('Guardado en la laptop'); } else err('No ha llegado a la laptop. Los cambios siguen aquí: vuelve a intentarlo.'); };
  const caja = () => { const j = a.indexOf('|'), id = j < 0 ? a : a.slice(0, j), p = preguntas().find((y) => y.id === id); return { p, d: p && deciDe(p), v: j < 0 ? '' : a.slice(j + 1) }; };
  const repinta = (p) => { const e = document.querySelector(`[data-decide="${p.id}"]`); if (e) e.outerHTML = decideHTML(p); };
  const decide = async (p, d, datos, titulo) => { d.error = ''; d.hecho = true; repinta(p); const o = await nocaPc({ que: 'decide', id: p.id, ...datos }, titulo); if (o.estado === 'fallida') { d.hecho = false; d.error = 'No ha llegado: ' + (o.motivo || 'vuelve a intentarlo'); } pinta(); K.X.repintaChat?.(); if (o.estado !== 'fallida') K.X.toast(datos.si ? 'NOCA sigue con ' + p.cliente : 'Se lo dejas a mano: ' + p.cliente); };
  const F = {
    dpre: () => { const { p, d, v } = caja(); if (!p) return; d.alto = +v; if (d.bajo === '' || +d.bajo > +v) d.bajo = +v; repinta(p); },
    dhue: () => { const { p, d, v } = caja(); if (!p) return; d.dias = d.dias.includes(v) ? d.dias.filter((y) => y !== v) : [...d.dias, v]; repinta(p); },
    dno: () => { const { p, d } = caja(); if (p) return decide(p, d, { si: false }, 'Lo llevas tú'); },
    dsi: () => {
      const { p, d } = caja(); if (!p) return; const mal = (t) => { d.error = t; repinta(p); }, A1 = +d.alto, B1 = +d.bajo;
      if (p.tipo === 'precio') { if (![A1, B1].every((y) => Number.isInteger(y) && y >= 5 && y <= 20000)) return mal('Pon los dos precios en euros, sin decimales.'); if (B1 > A1) return mal('El precio bajo no puede ser mayor que el alto.'); return decide(p, d, { si: true, precio: A1, bajo: B1 }, `Precio para ${p.cliente}`); }
      if (p.tipo === 'visita') return d.dias.length ? decide(p, d, { si: true, huecos: d.dias }, `Días para ${p.cliente}`) : mal('Elige al menos un día.');
      if (p.tipo === 'duda') return d.texto.trim() ? decide(p, d, { si: true, texto: d.texto.trim() }, `Respuesta para ${p.cliente}`) : mal('Escribe qué le digo.');
      return decide(p, d, { si: true }, `Cerrar el trabajo de ${p.cliente}`);
    },
    ndonde: () => { donde = a; K.pintar(); }, nsiempre: () => nocaPc({ que: 'trabajar', donde }, 'Quedarse activa en ' + DONDE[donde]), nuna: () => nocaPc({ que: 'trabajar', donde, una: true }, 'Contestar lo pendiente en ' + DONDE[donde]), nparar: () => nocaPc({ que: 'parar' }, 'Parar NOCA'),
    nllegado: () => { location.hash = '#hablar'; LAP.pedir?.(QUE_HA_LLEGADO(donde), '¿Qué ha llegado?'); }, nprecios: () => { location.hash = '#hablar'; LAP.pedir?.('', 'Precios y visitas de esta semana', 'precios'); },
    nsi: () => { b.closest('.row')?.remove(); return nocaPc({ que: 'decide', id: a, si: true }, 'Enviar el mensaje'); }, nno: () => { b.closest('.row')?.remove(); return nocaPc({ que: 'decide', id: a, si: false }, 'No enviar el mensaje'); },
    ngrupo: () => { const si = b.getAttribute('aria-checked') !== 'true'; return nocaPc({ que: 'grupo', activo: si }, si ? 'Avisar solo al grupo' : 'Dejar de avisar al grupo'); },
    nenvia: () => { b.disabled = true; return nocaPc({ que: 'grupo_envia', clave: a }, 'Enviar al grupo Logística'); },
    comprobar: () => orden('comprobar', {}, 'Comprobar la conexión'), otra: () => { const o = O[+a]; if (o) { O.splice(+a, 1); orden(o.accion, o.datos, o.titulo); } },
    todo: () => { todo = true; K.pintar(); }, poner, parar: () => orden('parar_sonido', {}, 'Parar el sonido'),
    cual: () => { S.cual = a; recuerda(); if (suena()) poner(); else K.pintar(); }, min: () => { S.minutos = +a; recuerda(); if (suena()) poner(); else K.pintar(); },
    abrir: () => orden('abrir', {}, 'Mostrar Personal Space'), dia: () => orden('dia', {}, 'Pantalla de día'), noche: () => orden('noche', {}, 'Pantalla de noche'),
    despierto: () => { if (descanso()) K.hoja('levantar'); else orden('apagar_alarma', {}, 'Apagar la alarma').then((o) => o.estado === 'fallida' && K.X.toast('No he podido apagarla. Apágala en la laptop.', true)); },
    posponer: () => orden('posponer_alarma', { minutos: 10 }, '10 minutos más'),
    noches: () => { const v = { sonido: $('dS').value, volumen: +$('dV').value, min: +$('dM').value, noche: $('dN').checked }; K.cierra(); dormir(v); },
    act: () => x && orden('alarmas', { poner: { ...x, activa: !x.activa } }, `${x.activa ? 'Quitar' : 'Poner'} la alarma de las ${x.hora}`),
    diaA: () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'),
    guardaA: () => { const h = $('aH').value, dias = [...$('aD').children].filter((e) => e.getAttribute('aria-pressed') === 'true').map((e) => +e.dataset.n); if (!/^\d\d:\d\d/.test(h)) return err('Pon la hora.'); if (A.some((y) => y.id !== a && y.hora === h.slice(0, 5) && String(y.dias) === String(dias))) return err('Ya tienes una alarma igual.'); return deHoja({ poner: { id: a || crypto.randomUUID(), hora: h.slice(0, 5), dias, nombre: $('aN').value.trim(), activa: true } }, `Alarma de las ${h.slice(0, 5)}`); },
    saltaA: () => deHoja({ saltar: a, cuando: pr() }, 'Saltar la próxima'),
    quitaA: () => { if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Toca otra vez'; return; } return deHoja({ quitar: a }, `Quitar la alarma de las ${x?.hora || ''}`); },
  };
  return F[k]?.();
}
// Lo que puede pedir NOCA hablando: la misma lista cerrada
export async function desdeNoca({ accion: q, sonido, volumen, minutos: min, hora: h, dias, nombre }) {
  const v = Number.isFinite(volumen) && volumen > 0 ? Math.min(100, Math.round(volumen)) : S.volumen, c = SONIDOS.find(([k, t]) => [k, t.toLowerCase(), k === 'olas' ? 'mar' : ''].includes(String(sonido || '').toLowerCase()))?.[0];
  if (q === 'poner_sonido' && sonido && !c) return { error: 'Ese sonido no está.', sonidos: SONIDOS.map((x) => x[1]) };
  if (q === 'poner_alarma' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(h || '')) return { error: 'Dime la hora de la alarma.' };
  if (q === 'poner_sonido') { S = { cual: c || S.cual, volumen: v, minutos: Number.isFinite(min) ? min : S.minutos }; recuerda(); }
  if (q === 'volumen') { S.volumen = v; recuerda(); }
  const M = { poner_sonido: () => ['sonido', { ...S }, `Poner ${NOM[S.cual].toLowerCase()}`], parar_sonido: () => ['parar_sonido', {}, 'Parar el sonido'], volumen: () => ['volumen', { volumen: v }, `Volumen al ${v} %`], modo_noche: () => ['noche', {}, 'Pantalla de noche'], modo_dia: () => ['dia', {}, 'Pantalla de día'], abrir_personal_space: () => ['abrir', {}, 'Mostrar Personal Space'], poner_alarma: () => ['alarmas', { poner: { id: crypto.randomUUID(), hora: h, dias: (dias || []).filter((x) => x > 0 && x < 8), nombre: String(nombre || '').slice(0, 40), activa: true } }, `Alarma de las ${h}`], apagar_alarma: () => ['apagar_alarma', {}, 'Apagar la alarma'], comprobar: () => ['comprobar', {}, 'Comprobar la conexión'] }[q];
  if (!M) return { error: 'Eso no lo puedo hacer en el ordenador.' };
  const o = await orden(...M()); return { estado: EST[o.estado][0], motivo: o.motivo || undefined };
}

export function iniciarControl(k) {
  K = k;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-ctl]'); if (b) accion(b.dataset.ctl, b); });
  document.addEventListener('input', (e) => { const q = e.target.dataset?.dec; if (q) { const j = q.indexOf(':'), k = q.slice(j + 1), d = DEC[q.slice(0, j)]; if (d && k !== 'otro') { d[k] = e.target.value; if (k === 'alto') for (const b of e.target.closest('.decide').querySelectorAll('.chips button')) b.setAttribute('aria-pressed', parseInt(b.textContent) === +d.alto); } } if (e.target.id === 'vol') { moviendo = true; $('volN').textContent = e.target.value + ' %'; } });
  document.addEventListener('change', (e) => { const q = e.target.dataset?.dec || ''; if (q.endsWith(':otro') && e.target.value) { const id = q.slice(0, -5), p = preguntas().find((y) => y.id === id), d = p && deciDe(p), v = e.target.value.slice(0, 16).replace('T', '|'); if (d) { if (new Date(e.target.value) <= new Date()) d.error = 'Ese día ya ha pasado.'; else { d.error = ''; if (!d.dias.includes(v)) d.dias.push(v); } document.querySelector(`[data-decide="${id}"]`).outerHTML = decideHTML(p); } return; } if (e.target.id !== 'vol') return; moviendo = false; S.volumen = +e.target.value; recuerda(); if (suena()) orden('volumen', { volumen: S.volumen }, `Volumen al ${S.volumen} %`); });
  setInterval(() => { for (const e of document.querySelectorAll('[data-reloj]')) e.textContent = hhmm(Date.now()); }, 5000);
}
export const puedePintar = () => !moviendo && !escribiendo();
export const alSalir = () => { todo = false; };
