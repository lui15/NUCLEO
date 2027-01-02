// Personal (Midnight, 27-12-2026): peso, gimnasio, guitarra y sueño. Lo pinta pantallas.js; las cuentas están en tiempos.js.
import { N, esc, r2, hoy, dAdd, fechaDM, hora, cap, cargar, gimnasio, guardarFila, borrarFila, guardarPeso } from './datos.js';
import { crono, durTxt, hhmm, diaDe, minutos, rango, solapa, periodo, mueve, resumen, barras, racha, sueno } from './tiempos.js?v=1';

let K = null; // piezas que presta pantallas.js
const $ = (id) => document.getElementById(id);
const V = { per: 'semana', ref: '', mesPeso: '' };
export const TA = {
  gimnasio: { t: 'Gimnasio', mi: 'Mi gimnasio', ico: 'gym', en: 'Entrenando', entro: 'Voy entrando al gimnasio', salgo: 'Ya salí del gimnasio', sigo: 'Seguir entrenando', una: 'entrenamiento', varias: 'entrenamientos', nota: '¿Qué has entrenado? (opcional)' },
  guitarra: { t: 'Guitarra', mi: 'Mi guitarra', ico: 'musica', en: 'Practicando', entro: 'Comenzar a practicar', salgo: 'Terminar práctica', sigo: 'Seguir practicando', una: 'práctica', varias: 'prácticas', nota: 'Canción o ejercicio (opcional)' },
};
const deTipo = (t) => (N.act || []).filter((x) => x.tipo === t);
export const activa = (t) => deTipo(t).find((x) => !x.fin) || null;
export const descanso = () => (N.des || []).find((x) => !x.levantado) || null;
const kilos = (v) => Number(v).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' kg';
const diaTxt = (s) => (s === hoy() ? 'Hoy' : s === dAdd(hoy(), 1) ? 'Mañana' : s === dAdd(hoy(), -1) ? 'Ayer' : cap(new Date(s + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })));
const rutina = () => (N.error.central ? [] : gimnasio(8));
const deHoy = () => rutina().find((x) => x.dia === hoy());
const enl = (h, t) => K.enl(h, t);
const boton = (a, t, ico = '', cl = 'btn') => `<button class="${cl} con-ico" data-per="${esc(a)}">${ico ? K.I(ico) : ''}<span>${esc(t)}</span></button>`;
const falloP = () => (N.error.personal ? '<div class="aviso-fallo" role="alert"><span>No he podido leer tus registros. Lo que falta no es cero.</span><button data-recargar>Reintentar</button></div>' : '');
const pend = (x) => (x.pend ? ' · pendiente de enviar' : '');

// Cronómetro de lo que está en marcha: sale en Personal, en su apartado y en Mi control
export function activaHTML(t) {
  const x = activa(t), A = TA[t]; if (!x) return '';
  const largo = minutos(x.inicio, Date.now()) > 240, g = t === 'gimnasio' && deHoy()?.ev.titulo;
  return `<section class="caja viva"><p class="viva-e"><i></i>${A.en}</p><b class="crono num" data-crono="${esc(x.inicio)}">${crono(Date.now() - new Date(x.inicio))}</b><p class="sub">Entrada ${hhmm(x.inicio)}${diaDe(x.inicio) !== hoy() ? ` del ${fechaDM(diaDe(x.inicio))}` : ''}${g ? ' · ' + esc(g) : ''}${pend(x)}</p>${largo ? '<p class="ojo">Lleva más de 4 horas. Si terminaste antes, al salir puedes poner la hora buena.</p>' : ''}${boton('fin:' + t, A.salgo, 'tarea')}<button class="lnk" data-hj="ses:${esc(x.id)}">Corregir hora de entrada</button></section>`;
}

export function vPersonal() {
  if (!N.ok) return K.cargando();
  const L = N.peso || [], u = L[0], d = descanso(), g = deHoy(), sig = rutina().find((x) => x.dia > hoy()), s = sueno(N.des || [], hoy()), ult = (N.des || []).find((x) => x.levantado), [a, b] = periodo('semana', hoy());
  const area = (t) => { const R = resumen(deTipo(t), a, b), n = t === 'guitarra' ? R.dias : R.n, x = activa(t); return `<a class="k area${x ? ' si' : ''}" href="#${t}">${K.ico(TA[t].ico)}<span>${TA[t].t}</span><i>${x ? `En marcha desde las ${hhmm(x.inicio)}` : n ? `${n} ${t === 'guitarra' ? (n === 1 ? 'día' : 'días') : n === 1 ? 'vez' : 'veces'} · ${durTxt(R.min)} esta semana` : 'Nada esta semana'}</i></a>`; };
  const hizo = resumen(deTipo('gimnasio'), hoy(), hoy());
  return `${K.fallo('central')}${falloP()}
  ${d ? `<section class="caja viva"><p class="viva-e"><i></i>Descansando</p><b class="crono num" data-crono="${esc(d.acostado)}">${crono(Date.now() - new Date(d.acostado))}</b><p class="sub">Te acostaste a las ${hhmm(d.acostado)}${pend(d)}</p>${boton('despertar', 'Me desperté', 'sol')}</section>` : ''}
  ${activaHTML('gimnasio')}${activaHTML('guitarra')}
  ${K.card('meta', 'Mis mediciones', (N.error.peso ? K.vacio('No he podido leer tu peso. Lo que falta no es cero.') : u ? `<a class="caja peso-c" href="#peso"><div class="rango-c"><div><p class="rango-et">Último peso · ${esc(u.fecha === hoy() ? 'hoy' : fechaDM(u.fecha))}</p><b class="peso-n num">${kilos(u.kg)}</b></div>${K.ico('peso')}</div><p class="sub">${cambioTxt(L)}</p></a>` : K.vacio('Todavía no hay ninguna medida guardada.')) + `<button class="btn con-ico" data-hj="peso">${K.I('peso')}<span>Registrar medidas de hoy</span></button>`, enl('#peso', 'Ver historial ›'))}
  ${K.card('calendario', 'Hoy', `${K.fila({ ini: K.ico('gym'), t: hizo.n ? `Entrenado · ${durTxt(hizo.min)}` : g ? g.ev.titulo : 'Hoy toca descansar', s: [g && !hizo.n && g.ev.hora_ini ? 'A las ' + hora(g.ev.hora_ini) : '', sig ? `Siguiente: ${diaTxt(sig.dia).toLowerCase()}, ${sig.ev.titulo.toLowerCase()}` : ''].filter(Boolean).join(' · ') || 'Sin más sesiones en el calendario', href: '#gimnasio' })}
  ${K.fila({ ini: K.ico('luna'), t: ult ? `Mi sueño · ${durTxt(minutos(ult.acostado, ult.levantado))}` : 'Mi sueño', s: ult ? `De ${hhmm(ult.acostado)} a ${hhmm(ult.levantado)} · ${diaTxt(diaDe(ult.levantado)).toLowerCase()}${s.con > 1 ? ` · media ${durTxt(s.media)}` : ''}` : 'Todavía sin registros', href: '#sueno' })}`)}
  ${K.card('proyectos', 'Mis áreas', `<div class="g2">${area('gimnasio')}${area('guitarra')}<div class="k pend">${K.ico('tarea')}<span>Hábitos</span><i>Sin registros todavía</i></div><div class="k pend">${K.ico('prioridad')}<span>Objetivos</span><i>Sin registros todavía</i></div></div>`)}`;
}

// ---------- gimnasio y guitarra ----------
const barrasHTML = (B, txt) => { const top = Math.max(1, ...B.map((x) => x.min || 0)); return `<div class="caja"><div class="bv" role="img" aria-label="${esc(txt)}">${B.map((x) => `<div class="${x.min ? 'si' : ''}"><em>${x.min ? (x.min < 60 ? x.min + 'm' : (x.min / 60).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + 'h') : ''}</em><p><i style="height:${x.min ? Math.max(6, Math.round((x.min / top) * 100)) : 0}%"></i></p><span>${esc(x.t)}</span></div>`).join('')}</div></div>`; };
const perTxt = (a, b) => (V.per === 'anio' ? a.slice(0, 4) : V.per === 'mes' ? cap(new Date(a + 'T12:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(' de ', ' ')) : `${fechaDM(a)} – ${fechaDM(b)}`);
const pestPer = (a, b) => `<div class="pest" role="group" aria-label="Periodo">${[['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']].map(([k, t]) => `<button type="button" data-per="ver:${k}" aria-pressed="${V.per === k}">${t}</button>`).join('')}</div>
  <div class="mesn"><button class="ico" data-per="mueve:-1" aria-label="Anterior">${K.I('atras')}</button><b>${esc(perTxt(a, b))}</b><button class="ico der" data-per="mueve:1" aria-label="Siguiente"${b >= hoy() ? ' disabled' : ''}>${K.I('atras')}</button></div>`;
export const vArea = (t) => () => {
  if (!N.ok) return K.cargando();
  const A = TA[t], L = deTipo(t), [a, b] = periodo(V.per, V.ref || hoy()), R = resumen(L, a, b), ra = t === 'guitarra' ? racha(L, hoy()) : 0, g = t === 'gimnasio' ? rutina().filter((x) => x.dia < dAdd(hoy(), 7)) : [];
  const S = [...R.S].sort((x, y) => y.inicio.localeCompare(x.inicio)), k = (l, v, i, c) => `<div class="k ${c}"><span>${l}</span><b class="num">${v}</b><i>${i}</i></div>`;
  return `${falloP()}${activaHTML(t) || boton('empezar:' + t, A.entro, 'empieza')}
  <button class="b2 con-ico" data-hj="ses:nueva:${t}">${K.I('plus')}<span>Apuntar una que ya hice</span></button>
  ${pestPer(a, b)}
  <div class="g2">${t === 'guitarra' ? k('Días practicados', R.dias, ra > 1 ? `${ra} días seguidos` : `${R.n} ${R.n === 1 ? A.una : A.varias}`, 'kc-verde') : k('Entrenamientos', R.n, `en ${R.dias} ${R.dias === 1 ? 'día' : 'días'}`, 'kc-verde')}${k('Tiempo total', durTxt(R.min), R.n ? `media ${durTxt(Math.round(R.min / R.n))}` : 'sin registros', 'kc-petroleo')}</div>
  ${barrasHTML(barras(V.per, R, a, b), `${A.t}: ${durTxt(R.min)} en este periodo`)}
  ${K.card('calendario', t === 'guitarra' ? 'Prácticas' : 'Entrenamientos', S.slice(0, 60).map((x) => K.fila({ ini: K.dia(x.dia), t: x.nota || A.t, s: `${hhmm(x.inicio)} – ${hhmm(x.fin)}${x.datos?.corta ? ' · corto' : ''}${pend(x)}`, r: durTxt(x.min), hj: 'ses:' + x.id })).join('') || K.vacio('No hay nada apuntado en este periodo.'))}
  ${g.length ? K.card('informe', 'Tu rutina', g.map(({ dia, ev }) => K.fila({ ini: K.ico('gym'), t: ev.titulo, s: diaTxt(dia) + (ev.hora_ini && !ev.todo_el_dia ? ' · ' + hora(ev.hora_ini) : '') })).join(''), enl('#calendario', 'Cambiar ›')) : ''}`;
};

// ---------- sueño ----------
export function vSueno() {
  if (!N.ok) return K.cargando();
  const L = (N.des || []).filter((x) => x.levantado), s = sueno(L, hoy()), u = L[0], d = descanso();
  return `${falloP()}${d ? `<section class="caja viva"><p class="viva-e"><i></i>Descansando</p><b class="crono num" data-crono="${esc(d.acostado)}">${crono(Date.now() - new Date(d.acostado))}</b><p class="sub">Te acostaste a las ${hhmm(d.acostado)}</p>${boton('despertar', 'Me desperté', 'sol')}<button class="lnk" data-hj="sue:${esc(d.id)}">Corregir la hora</button></section>` : `<button class="btn con-ico" data-hj="dormir">${K.I('luna')}<span>Me voy a dormir</span></button>`}
  <button class="b2 con-ico" data-hj="sue:nuevo">${K.I('plus')}<span>Apuntar una noche</span></button>
  <div class="g2"><div class="k kc-petroleo"><span>Último descanso</span><b class="num">${u ? durTxt(minutos(u.acostado, u.levantado)) : '—'}</b><i>${u ? `${hhmm(u.acostado)} – ${hhmm(u.levantado)}` : 'sin registros'}</i></div><div class="k kc-verde"><span>Media de 7 días</span><b class="num">${s.media === null ? '—' : durTxt(s.media)}</b><i>${s.con ? `con ${s.con} ${s.con === 1 ? 'noche' : 'noches'}` : 'sin registros'}</i></div></div>
  ${barrasHTML(s.D.map((x) => ({ t: 'DLMXJVS'[new Date(x.f + 'T12:00').getDay()], min: x.min })), 'Descanso de los últimos 7 días')}
  ${K.card('calendario', 'Historial', L.slice(0, 60).map((x) => K.fila({ ini: K.dia(diaDe(x.levantado)), t: durTxt(minutos(x.acostado, x.levantado)), s: `De ${hhmm(x.acostado)} a ${hhmm(x.levantado)}${pend(x)}`, hj: 'sue:' + x.id })).join('') || K.vacio('Todavía no hay ninguna noche guardada.'))}
  <p class="nota-p">Es el tiempo entre que te acuestas y te levantas, no el sueño exacto.</p>`;
}

// ---------- peso ----------
export const MEDIDAS = [['imc', 'IMC', ''], ['grasa_corporal_pct', 'Grasa corporal', ' %'], ['grasa_subcutanea_pct', 'Grasa subcutánea', ' %'], ['grasa_visceral', 'Grasa visceral', ''], ['masa_muscular_kg', 'Masa muscular', ' kg'], ['musculo_esqueletico_pct', 'Músculo esquelético', ' %'], ['masa_osea_kg', 'Masa ósea', ' kg'], ['peso_sin_grasa_kg', 'Peso sin grasa', ' kg'], ['edad_metabolica', 'Edad metabólica', ' años'], ['tasa_metabolica_kcal', 'Metabolismo basal', ' kcal'], ['agua_pct', 'Agua corporal', ' %'], ['proteina_pct', 'Proteína', ' %']];
const dif = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${kilos(Math.abs(v))}`;
const cambioTxt = (L) => (L.length > 1 ? `${dif(r2(L[0].kg - L[1].kg))} desde el ${fechaDM(L[1].fecha)}` : 'Es la primera medida: el cambio saldrá con la siguiente.');
const color = (v) => (v < -0.05 ? ['baja', 'Baja'] : Math.abs(v) <= 0.5 ? ['leve', 'Variación leve'] : ['sube', 'A revisar']);
export function vPeso() {
  if (!N.ok) return K.cargando();
  if (N.error.peso) return K.fallo('peso');
  const L = N.peso || [], u = L[0], pri = L[L.length - 1], m = V.mesPeso || hoy().slice(0, 7), dias = new Set(L.map((x) => x.fecha)), [a, b] = periodo('mes', m + '-01'), hueco = (new Date(a + 'T12:00').getDay() + 6) % 7;
  const sem = L.filter((x) => x.fecha > dAdd(hoy(), -7)), med = u ? MEDIDAS.filter(([k]) => u.medidas?.[k] !== undefined && u.medidas[k] !== null) : [];
  const cal = Array.from({ length: hueco }, () => '<i></i>').join('') + Array.from({ length: +b.slice(8) }, (_, i) => { const f = `${m}-${String(i + 1).padStart(2, '0')}`; return dias.has(f) ? `<button class="si" data-hj="peso:${f}" aria-label="${i + 1}, con medida">${i + 1}</button>` : `<span${f === hoy() ? ' class="hoy"' : ''}>${i + 1}</span>`; }).join('');
  return `${u ? `<section class="caja"><div class="rango-c"><div><p class="rango-et">Último peso · ${fechaDM(u.fecha)}</p><b class="peso-n num">${kilos(u.kg)}</b></div>${K.ico('peso')}</div><p class="sub">${cambioTxt(L)}${L.length > 2 ? ` · ${dif(r2(u.kg - pri.kg))} desde el principio` : ''}</p>${sem.length >= 3 ? `<p class="sub">Media de 7 días: <b>${kilos(r2(sem.reduce((s, x) => s + Number(x.kg), 0) / sem.length))}</b> (${sem.length} medidas)</p>` : ''}</section>` : K.vacio('Todavía no hay ninguna medida guardada.')}
  <button class="btn con-ico" data-hj="peso">${K.I('peso')}<span>Registrar medidas de hoy</span></button>
  <div class="mesn"><button class="ico" data-per="mesPeso:-1" aria-label="Mes anterior">${K.I('atras')}</button><b>${cap(new Date(a + 'T12:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(' de ', ' '))}</b><button class="ico der" data-per="mesPeso:1" aria-label="Mes siguiente"${m >= hoy().slice(0, 7) ? ' disabled' : ''}>${K.I('atras')}</button></div>
  <section class="caja"><div class="calp" aria-label="Días con medida">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => `<em>${x}</em>`).join('')}${cal}</div><p class="sub"><span class="punto"></span>${(() => { const n = L.filter((x) => x.fecha.startsWith(m)).length; return `${n} ${n === 1 ? 'día' : 'días'} con medida este mes`; })()}</p></section>
  ${K.card('informe', 'Evolución', L.slice(0, 60).map((x, i) => { const v = L[i + 1] ? r2(x.kg - L[i + 1].kg) : null, c = v === null ? null : color(v); return K.fila({ ini: K.dia(x.fecha), t: kilos(x.kg), s: v === null ? 'Primera medida' : c[1], r: v === null ? '' : `<span class="cam ${c[0]}">${dif(v)}</span>`, hj: 'peso:' + x.fecha }); }).join('') || K.vacio('Aquí saldrán tus cambios.'))}
  ${med.length ? K.card('proyectos', 'Todas las medidas', `<div class="caja">${med.map(([k, l, s]) => `<div class="dt"><span>${l}</span><b class="num">${Number(u.medidas[k]).toLocaleString('es-ES')}${s}</b></div>`).join('')}</div><p class="nota-p">Son estimaciones de la báscula, no un diagnóstico médico.</p>`) : ''}`;
}

// ---------- hojas ----------
const horas = (f, h1, h2, l1, l2, abierta) => `<label class="c">Día${abierta ? '' : ' de entrada'}<input id="pF" type="date" value="${f}" max="${hoy()}"></label><div class="dosc"><label class="c">${l1}<input id="p1" type="time" value="${h1}"></label>${abierta ? '' : `<label class="c">${l2}<input id="p2" type="time" value="${h2}"></label>`}</div>`;
const pieza = (a, t) => `<p class="errh" id="errh" role="alert"></p><button class="btn" data-per="${esc(a)}">${esc(t)}</button>`;
const borra = (x) => `<button class="b2 rojo mt" data-per="${x}">Borrar este registro</button>`;
const buscaA = (id) => (N.act || []).find((x) => x.id === id);
export const HOJAS = {
  fin: (t) => { const x = activa(t), A = TA[t], ya = Date.now(); return [t === 'gimnasio' ? 'Terminar gimnasio' : 'Terminar guitarra', `<div class="caja dur"><b class="num" id="pDur"></b><p class="sub" id="pAv"></p></div>${horas(diaDe(x.inicio), hhmm(x.inicio), hhmm(ya), 'Entrada', 'Salida')}<p class="sub">¿Terminaste antes?</p><div class="chips">${[0, 15, 30, 45].map((m) => `<button data-per="antes:${m}" data-ya="${ya}" aria-pressed="${!m}">${m ? `Hace ${m} min` : 'Ahora'}</button>`).join('')}</div><label class="c">${A.nota}<input id="pN" maxlength="200" value="${esc(x.nota || '')}"></label>${pieza('guardaFin:' + x.id, 'Confirmar y guardar')}<button class="b2 mt" data-x>${A.sigo}</button>`]; },
  ses: (a) => {
    const nueva = a.startsWith('nueva:'), t = nueva ? a.slice(6) : buscaA(a).tipo, x = nueva ? null : buscaA(a), A = TA[t], ya = Date.now(), ab = x && !x.fin;
    return [nueva ? `Apuntar ${t === 'gimnasio' ? 'gimnasio' : 'guitarra'}` : ab ? 'Corregir la entrada' : 'Corregir ' + A.una, `${ab ? '' : '<div class="caja dur"><b class="num" id="pDur"></b><p class="sub" id="pAv"></p></div>'}${horas(x ? diaDe(x.inicio) : hoy(), x ? hhmm(x.inicio) : hhmm(ya - 36e5), x?.fin ? hhmm(x.fin) : hhmm(ya), 'Entrada', 'Salida', ab)}${ab ? '' : `<label class="c">${A.nota}<input id="pN" maxlength="200" value="${esc(x?.nota || '')}"></label>`}${pieza(nueva ? 'guardaNueva:' + t : ab ? 'guardaEntrada:' + x.id : 'guardaSes:' + x.id, 'Guardar')}${x ? borra('borraSes:' + x.id) : ''}`];
  },
  sue: (a) => { const x = a === 'nuevo' ? null : N.des.find((y) => y.id === a), ab = x && !x.levantado; return [x ? (ab ? 'Corregir la hora' : 'Mi descanso') : 'Apuntar una noche', `${ab ? '' : '<div class="caja dur"><b class="num" id="pDur"></b><p class="sub" id="pAv"></p></div>'}${horas(x ? diaDe(x.acostado) : dAdd(hoy(), -1), x ? hhmm(x.acostado) : '23:30', x?.levantado ? hhmm(x.levantado) : '07:00', 'Me acosté', 'Me levanté', ab)}${pieza('guardaSue:' + (x?.id || 'nuevo'), 'Guardar')}${x ? borra('borraSue:' + x.id) : ''}`]; },
  levantar: () => { const x = descanso(); return ['Mi descanso', `<div class="caja dur"><b class="num" id="pDur"></b><p class="sub" id="pAv"></p></div>${horas(diaDe(x.acostado), hhmm(x.acostado), hhmm(Date.now()), 'Me acosté', 'Me levanté')}${K.despertarExtra()}${pieza('guardaLev:' + x.id, 'Guardar y empezar el día')}<button class="b2 mt" data-x>Todavía no me levanto</button><button class="lnk" data-per="borraSue:${esc(x.id)}">Lo puse sin querer: borrar este descanso</button>`]; },
  peso: (f) => { const d = f || hoy(), x = (N.peso || []).find((y) => y.fecha === d), v = (k) => (x?.medidas?.[k] ?? '').toString().replace('.', ','); return [x ? `Medidas del ${fechaDM(d)}` : 'Registrar medidas', `<p class="sub">Solo el peso es obligatorio. Lo que dejes vacío se queda sin dato.</p><label class="c">Día<input id="wF" type="date" value="${d}" max="${hoy()}"${f ? ' disabled' : ''}></label><label class="c">Peso (kg)<input id="wK" inputmode="decimal" autocomplete="off" value="${x ? String(x.kg).replace('.', ',') : ''}"></label><details${x ? ' open' : ''}><summary>Las otras 12 medidas</summary><div class="dosc medi">${MEDIDAS.map(([k, l, s]) => `<label class="c">${l}${s ? ` (${s.trim()})` : ''}<input data-med="${k}" inputmode="decimal" autocomplete="off" value="${esc(v(k))}"></label>`).join('')}</div></details>${pieza('guardaPeso', 'Guardar')}<p class="nota-p">También puedes seguir mandándome la captura de la báscula al chat del ordenador y se guarda aquí.</p>`]; },
};
// Duración en vivo mientras se cambian las horas
export function alAbrir() { if ($('pDur')) mide(); }
const lee = () => rango($('pF')?.value, $('p1')?.value, $('p2')?.value);
function mide() { const r = lee(); $('pDur').textContent = r.error ? '—' : durTxt(r.min); $('pAv').textContent = r.error || (r.nocturno ? 'La salida es del día siguiente.' : r.min > 360 && !$('dtit').textContent.includes('descanso') && !$('dtit').textContent.includes('noche') ? 'Es mucho rato: revisa las horas antes de guardar.' : 'Duración'); }

// ---------- acciones ----------
const err = (t) => { const e = $('errh'); if (e) e.textContent = t; else K.X.toast(t, true); };
const fallaDe = (e) => (e?.code === '23505' ? 'Ya hay una en marcha.' : 'No se ha guardado: ' + (e?.message || e));
async function guarda(tabla, fila, ok) {
  let r; try { r = await guardarFila(tabla, fila); } catch (e) { if (e?.code === '23505') await cargar(['personal']); err(fallaDe(e)); K.pintar(); return false; }
  K.cierra(); K.X.toast(r === 'cola' ? 'Sin internet: queda guardado en el móvil y se enviará solo.' : ok); K.pintar(); return true;
}
const limpia = (x) => ({ id: x.id, tipo: x.tipo, inicio: x.inicio, fin: x.fin ?? null, nota: x.nota || null, datos: x.datos || {} });
const corrige = (x, r) => (minutos(0, x.inicio) === minutos(0, r.inicio) && (!x.fin || minutos(0, x.fin) === minutos(0, r.fin)) ? x.datos || {} : { ...(x.datos || {}), antes: [...(x.datos?.antes || []), { inicio: x.inicio, fin: x.fin ?? null, cuando: new Date().toISOString() }].slice(-10) });
export async function empezar(t) {
  if (activa(t)) return { ya: true };
  const x = { id: crypto.randomUUID(), tipo: t, inicio: new Date().toISOString(), fin: null, nota: null, datos: {} };
  return { ok: await guarda('cos_actividades', x, t === 'gimnasio' ? 'Apuntado. ¡A entrenar!' : 'Apuntado. ¡A practicar!') };
}
// Lo usan los botones y Compay. hace = minutos desde que terminó de verdad.
export async function terminar(t, hace = 0, nota = '') {
  const x = activa(t); if (!x) return { error: 'No hay nada en marcha.' };
  const fin = new Date(Date.now() - hace * 60000).toISOString(); if (minutos(x.inicio, fin) < 1) return { error: 'Tiene que durar al menos un minuto.' };
  const ok = await guarda('cos_actividades', { ...limpia(x), fin, nota: nota || x.nota }, 'Guardado: ' + durTxt(minutos(x.inicio, fin))); return ok ? { ok, duracion: durTxt(minutos(x.inicio, fin)) } : { error: 'No se ha guardado.' };
}
export async function apuntarHecho(t, min, nota = '') {
  if (!(min >= 1 && min <= 720)) return { error: 'Dime cuántos minutos.' };
  const fin = Date.now(), ini = fin - min * 60000, c = solapa(deTipo(t), '', ini, fin); if (c) return { error: `Ya tienes apuntado de ${hhmm(c.inicio)} a ${hhmm(c.fin)}.` };
  if (activa(t)) return { error: 'Hay una en marcha: termínala.' };
  return { ok: await guarda('cos_actividades', { id: crypto.randomUUID(), tipo: t, inicio: new Date(ini).toISOString(), fin: new Date(fin).toISOString(), nota: nota || null, datos: {} }, `Apuntado: ${durTxt(min)}`) };
}
export async function acostarse() { if (descanso()) return true; return guarda('cos_descansos', { id: crypto.randomUUID(), acostado: new Date().toISOString(), levantado: null, nota: null }, 'Buenas noches, Luis.'); }
export async function levantarse(r) { const x = descanso(); if (!x) return false; const a = r?.inicio || x.acostado, l = r?.fin || new Date().toISOString(); return guarda('cos_descansos', { id: x.id, acostado: a, levantado: l, nota: x.nota || null }, 'Descanso guardado: ' + durTxt(minutos(a, l))); }
const kg = (t) => { const v = parseFloat(String(t || '').trim().replace(',', '.')); return Number.isFinite(v) ? r2(v) : null; };

async function accion(s, b) {
  const i = s.indexOf(':'), k = i < 0 ? s : s.slice(0, i), a = i < 0 ? '' : s.slice(i + 1), x = buscaA(a), seguro = (t) => { if (b.dataset.seguro === t) return true; b.dataset.seguro = t; b.textContent = t; return false; };
  const conHoras = async (L, id, hacer, k1, k2) => { const r = lee(); if (r.error) return err(r.error); const c = solapa(L, id, r.inicio, r.fin, k1, k2); if (c) return err(`Se pisa con otro registro: de ${hhmm(c[k1 || 'inicio'])} a ${hhmm(c[k2 || 'fin'])}.`); return hacer(r); };
  const nota = () => $('pN')?.value.trim() || null;
  const A = {
    ver: () => { V.per = a; V.ref = ''; K.pintar(); }, mueve: () => { V.ref = mueve(V.per, V.ref || hoy(), +a); if (V.ref > hoy()) V.ref = hoy(); K.pintar(); },
    mesPeso: () => { V.mesPeso = mueve('mes', (V.mesPeso || hoy().slice(0, 7)) + '-01', +a).slice(0, 7); K.pintar(); },
    empezar: () => empezar(a), fin: () => K.hoja('fin:' + a), despertar: () => K.hoja('levantar'),
    antes: () => { $('p2').value = hhmm(+b.dataset.ya - +a * 60000); K.D().querySelectorAll('[data-per^="antes:"]').forEach((o) => o.setAttribute('aria-pressed', o === b)); mide(); },
    guardaFin: () => conHoras(deTipo(x.tipo), a, (r) => { const corta = x.tipo === 'gimnasio' && r.min < 20; if (corta && !seguro('Sí, guardar como entrenamiento corto')) return err('Son menos de 20 minutos. ¿Seguro que has terminado?'); return guarda('cos_actividades', { ...limpia(x), inicio: r.inicio, fin: r.fin, nota: nota(), datos: { ...corrige({ ...x, fin: null }, r), ...(corta ? { corta: true } : {}) } }, 'Guardado: ' + durTxt(r.min)); }),
    guardaNueva: () => conHoras(deTipo(a), '', (r) => guarda('cos_actividades', { id: crypto.randomUUID(), tipo: a, inicio: r.inicio, fin: r.fin, nota: nota(), datos: { a_mano: true } }, 'Guardado: ' + durTxt(r.min))),
    guardaSes: () => conHoras(deTipo(x.tipo), a, (r) => { const d = { ...corrige(x, r) }; if (x.tipo === 'gimnasio' && r.min < 20) d.corta = true; else delete d.corta; return guarda('cos_actividades', { ...limpia(x), inicio: r.inicio, fin: r.fin, nota: nota(), datos: d }, 'Corregido: ' + durTxt(r.min)); }),
    guardaEntrada: () => { const t = new Date(`${$('pF').value}T${$('p1').value}:00`); if (!(+t <= Date.now())) return err('Esa hora todavía no ha llegado.'); if (Date.now() - t > 864e5) return err('No puede ser de hace más de un día.'); return guarda('cos_actividades', { ...limpia(x), inicio: t.toISOString(), datos: corrige(x, { inicio: t.toISOString() }) }, 'Entrada corregida'); },
    borraSes: () => seguro('¿Seguro? Toca otra vez para borrarlo') && quita('cos_actividades', a), borraSue: () => seguro('¿Seguro? Toca otra vez para borrarlo') && quita('cos_descansos', a),
    guardaSue: () => { const y = N.des.find((z) => z.id === a); if (y && !y.levantado) { const t = new Date(`${$('pF').value}T${$('p1').value}:00`); return +t <= Date.now() && Date.now() - t < 864e5 ? guarda('cos_descansos', { id: y.id, acostado: t.toISOString(), levantado: null, nota: null }, 'Hora corregida') : err('Revisa la hora: tiene que ser de las últimas 24 horas.'); } return conHoras(N.des, a, (r) => guarda('cos_descansos', { id: y?.id || crypto.randomUUID(), acostado: r.inicio, levantado: r.fin, nota: y?.nota || null }, 'Guardado: ' + durTxt(r.min)), 'acostado', 'levantado'); },
    guardaLev: () => conHoras(N.des, a, async (r) => { const salta = $('pSalta')?.checked; if (await levantarse(r)) K.trasDespertar(salta); }, 'acostado', 'levantado'),
    guardaPeso: async () => {
      const f = $('wF').value, p = kg($('wK').value), ya = N.peso.find((y) => y.fecha === f), ant = N.peso.find((y) => y.fecha < f), med = {};
      if (!f || f > hoy()) return err('Revisa el día.'); if (!(p >= 20 && p <= 400)) return err('Escribe el peso en kilos.');
      for (const e of K.D().querySelectorAll('[data-med]')) { const t = e.value.trim(); if (!t) continue; const v = kg(t); if (v === null || v < 0 || (e.dataset.med.endsWith('_pct') && v > 100)) return err(`Revisa «${e.closest('label').textContent.trim()}».`); med[e.dataset.med] = v; }
      if (ya && Number(ya.kg) !== p && !seguro('Sí, cambiar la de ese día')) return err(`Ese día ya tiene ${kilos(ya.kg)}. Se cambiará por ${kilos(p)}.`);
      if (!ya && ant && Math.abs(p - ant.kg) > 5 && !seguro('Sí, es correcto')) return err(`Son ${dif(r2(p - ant.kg))} desde la última vez. ¿Está bien escrito?`);
      try { await guardarPeso({ fecha: f, kg: p, medidas: { ...(ya?.medidas || {}), ...med } }); } catch (e) { return err(fallaDe(e)); }
      K.cierra(); K.X.toast('Guardado: ' + kilos(p)); await cargar(['peso']); K.pintar();
    },
  };
  if (!A[k]) return; if (b.dataset.va) return; b.dataset.va = '1';
  try { await A[k](); } finally { delete b.dataset.va; }
}
async function quita(t, id) { try { await borrarFila(t, id); } catch (e) { return err(fallaDe(e)); } K.cierra(); K.X.toast('Borrado'); K.pintar(); }

export function iniciarPersonal(k) {
  K = k;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-per]'); if (b) accion(b.dataset.per, b); });
  document.addEventListener('input', (e) => { if (['pF', 'p1', 'p2'].includes(e.target.id) && $('pDur')) mide(); });
  setInterval(() => { if (document.hidden) return; for (const e of document.querySelectorAll('[data-crono]')) e.textContent = crono(Date.now() - new Date(e.dataset.crono)); }, 1000);
}
