// Ingresos de la empresa con «topes» (Luis, 11-12-2026): una sola cuenta para el panel (Informe) y el móvil (Negocio).
// Idea: lo que factura la empresa en el mes va llenando una barra por tramos.
//   Tope 1 · tu pago de encargado (TOPES.encargado, 1.500 € por defecto: lo dijo Luis de palabra).
//   Tope 2 · la furgoneta: el importe REAL del gasto fijo «Furgoneta» de fin_fijos (si no está, el tramo no sale y se avisa).
//   Tope 3 · lo pendiente de pagar al equipo por trabajos ya hechos (ayudantes que cobran por horas o días).
//            Es facturación, pero no es dinero limpio tuyo.
//   Después · todo lo que sobra es dinero limpio «extra», con un hito cada TOPES.paso (500 €).
// Para cambiar los importes, cambia TOPES aquí (y sube la versión ?v= de comun/topes.js en app.js y movil/pantallas.js).
export const TOPES = {
  encargado: 1500, // tu pago de encargado al mes (€)
  paso: 500, // cada cuánto hay un hito de dinero limpio (€)
  // texto de cada hito de dinero limpio: 1.º = 500 €, 2.º = 1.000 €, 3.º = 1.500 €…
  hitos: ['Meta lograda 🎯', 'Una locura 🔥', 'Mes de cine 🎬', 'Mes histórico 🚀'],
  hitoMas: 'Imparable 🏆',
};

const num = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v) || 0);
const r2 = (v) => Math.round(num(v) * 100) / 100;
const escT = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eF = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const eC = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
const eurT = (v) => (Math.abs(num(v) % 1) > 0.001 ? eC : eF).format(r2(v));

// El gasto fijo de la furgoneta (fin_fijos, activo, gasto). null si no existe.
export const furgonetaDe = (fijos = []) => fijos.find((f) => f.id === 'furgoneta' || /furgo/i.test(f.nombre || '')) || null;

// Lo que se debe al equipo por trabajos ya hechos. Misma regla que la función «payroll» de Tramo:
// quien cobra por horas o días (no fijo) → ganado en sus trabajos (job_participants.amount_earned) − todo lo pagado (settlements).
// Los sueldos fijos de cada mes (encargado, secretaría) NO entran aquí: el del encargado ya es el tope 1.
// Panel: usa D.nom (la respuesta de payroll) con desdeNominas(). Móvil: pendienteEquipo() con las tablas.
export function desdeNominas(nom, profiles = []) {
  if (!nom || !Object.keys(nom).length) return null;
  const por = [];
  for (const [id, s] of Object.entries(nom)) {
    if (!s || s.mode === 'fijo') continue;
    const imp = r2(s.pending);
    if (imp > 0.009) por.push({ nombre: s.employee?.full_name || profiles.find((p) => p.id === id)?.full_name || 'Alguien', imp });
  }
  return { total: r2(por.reduce((a, x) => a + x.imp, 0)), por: por.sort((a, b) => b.imp - a.imp), fijosPend: r2(Object.values(nom).filter((s) => s?.mode === 'fijo').reduce((a, s) => a + num(s.pending), 0)) };
}
export function pendienteEquipo({ profiles = [], parts = [], settlements = null } = {}) {
  if (!Array.isArray(settlements)) return null; // sin pagos leídos no se puede saber: mejor «sin dato» que inventar
  const por = [];
  for (const p of profiles) {
    if (!p.is_active || p.deleted_at || p.role === 'admin') continue;
    if (p.salary_type === 'mes' || p.payment_method === 'fijo') continue;
    const gen = parts.filter((x) => x.employee_id === p.id).reduce((a, x) => a + num(x.amount_earned), 0);
    const pag = settlements.filter((x) => x.employee_id === p.id).reduce((a, x) => a + num(x.amount), 0);
    const imp = r2(Math.max(0, gen - pag));
    if (imp > 0.009) por.push({ nombre: p.full_name || 'Alguien', imp });
  }
  return { total: r2(por.reduce((a, x) => a + x.imp, 0)), por: por.sort((a, b) => b.imp - a.imp) };
}

// ing = facturado del mes (trabajos terminados); previsto = por confirmar (trabajos del mes aún sin cerrar, precio fijo)
// furgoneta = fila de fin_fijos o null; equipo = { total, por } o null (sin dato)
export function calcTopes({ ing = 0, previsto = 0, furgoneta = null, equipo = null, cfg = TOPES } = {}) {
  ing = r2(ing); previsto = r2(previsto);
  const tramos = [];
  let fin = 0;
  const add = (k, nombre, imp, extra = {}) => { const desde = fin; fin = r2(fin + imp); tramos.push({ k, nombre, imp: r2(imp), desde, hasta: fin, ...extra }); };
  add('enc', 'Tu pago de encargado', num(cfg.encargado));
  if (furgoneta) add('fur', 'Furgoneta', num(furgoneta.monto));
  if (equipo) add('eq', 'Pendiente al equipo', equipo.total, { por: equipo.por, sin: equipo.total <= 0.009 });
  const cubre = fin; // hasta aquí, facturación que no es dinero limpio
  const limpio = r2(Math.max(0, ing - cubre));
  const nHitos = Math.max(cfg.hitos.length, Math.floor(limpio / cfg.paso) + 1);
  const hitos = Array.from({ length: nHitos }, (_, i) => ({ k: 'h' + (i + 1), extra: cfg.paso * (i + 1), total: r2(cubre + cfg.paso * (i + 1)), nombre: cfg.hitos[i] || cfg.hitoMas }));
  // tramo que se está llenando y cuánto falta para el siguiente tope
  const PARA = { enc: 'cubrir tu pago de encargado', fur: 'cubrir la furgoneta', eq: 'pagar al equipo' };
  const marcas = [...tramos.filter((t) => t.imp > 0).map((t) => ({ k: t.k, para: PARA[t.k], total: t.hasta })), ...hitos.map((h) => ({ k: h.k, para: `${eurT(h.extra)} limpios (${h.nombre})`, total: h.total }))];
  const sig = marcas.find((m) => m.total > ing + 0.009) || null;
  const logrados = marcas.filter((m) => m.total <= ing + 0.009);
  // escala de la barra: como mínimo hasta el 2.º hito limpio («una locura»), y siempre hasta el siguiente tope de lo previsto
  const conPrev = ing + previsto;
  const tope2 = hitos[1]?.total || cubre + cfg.paso * 2;
  const escala = Math.max(tope2, (marcas.find((m) => m.total > conPrev + 0.009) || marcas[marcas.length - 1]).total);
  return { ing, previsto, tramos, cubre, limpio, hitos, marcas, sig, falta: sig ? r2(sig.total - ing) : 0, logrados, escala, furgoneta, equipo, cfg };
}

// Tarjeta (misma pieza en el panel y en el móvil; el estilo va en estilo.css y en movil/nucleo.css)
export function topesHTML(T, { mes = '', esc = escT, eur = eurT, base = 'Facturado' } = {}) {
  const P = (v) => `${Math.max(0, Math.min(100, (v / T.escala) * 100)).toFixed(2)}%`;
  const seg = [...T.tramos.filter((t) => t.imp > 0), { k: 'limpio', desde: T.cubre, hasta: T.escala }];
  const lleno = Math.min(T.ing, T.escala), prev = Math.min(T.ing + T.previsto, T.escala);
  const actual = T.tramos.find((t) => t.imp > 0 && T.ing < t.hasta) || null;
  const llenando = actual ? `Llenando: ${esc(actual.nombre.toLowerCase())}` : `¡Topes cubiertos! Ya es dinero limpio`;
  const sigTxt = T.sig ? `Faltan <b class="num">${eur(T.falta)}</b> para ${esc(T.sig.para)}` : '';
  const ok = (total) => T.ing + 0.009 >= total;
  // (12-12, Luis) las metas van por orden: cada barra empieza en 0 % y no sube hasta que la anterior está completa
  const meta = (desde, total) => {
    const p = total > desde ? Math.max(0, Math.min(100, Math.floor(((T.ing - desde) / (total - desde)) * 100))) : (ok(total) ? 100 : 0);
    const txt = ok(total) ? '100 %' : T.ing + 0.009 < desde ? `0 % · empieza al llegar a ${eur(desde)}` : `${p} % · faltan ${eur(r2(total - T.ing))}`;
    return `<span class="tp-meta"><span class="tp-mb" role="img" aria-label="${p} %"><i style="width:${p}%"></i></span><span class="num">${txt}</span></span>`;
  };
  const filaT = (t) => `<li class="${ok(t.hasta) ? 'si' : ''}${t === actual ? ' ahora' : ''}"><span class="tp-pt tp-${t.k}" aria-hidden="true"></span><span class="tp-n">${esc(t.nombre)}${t.k === 'eq' ? `<small>${t.sin ? 'sin pendiente' : esc(t.por.map((x) => `${x.nombre.split(' ')[0]} ${eur(x.imp)}`).join(' · '))}</small>` : t.k === 'enc' ? '<small>Lo que te pagas tú</small>' : t.k === 'fur' ? '<small>Gasto fijo de Mi dinero</small>' : ''}</span><span class="tp-i num">${t.sin ? '0 €' : '+' + eur(t.imp)}<small>${ok(t.hasta) ? '✓ cubierto' : 'hasta ' + eur(t.hasta)}</small></span>${meta(t.desde, t.hasta)}</li>`;
  // se ven los 2 primeros hitos (500 y 1.000) y, según se van logrando, el siguiente
  const verH = T.hitos.filter((h, i) => i < 2 || ok(T.hitos[i - 1].total));
  const filaH = (h) => `<li class="hito${ok(h.total) ? ' si' : ''}"><span class="tp-pt tp-limpio" aria-hidden="true"></span><span class="tp-n">${esc(h.nombre)}<small>${eur(h.extra)} limpios para ti</small></span><span class="tp-i num">${eur(h.total)}<small>${ok(h.total) ? '✓ logrado' : base === 'Facturado' ? 'facturado' : 'te quede'}</small></span>${meta(r2(h.total - T.cfg.paso), h.total)}</li>`;
  const avisos = [];
  if (!T.furgoneta) avisos.push('No encuentro el gasto fijo «Furgoneta» en Mi dinero: ese tope no sale.');
  if (!T.equipo) avisos.push('No he podido leer lo que se debe al equipo: ese tope no sale (no es cero).');
  return `<div class="tp" role="group" aria-label="Ingresos del mes con topes">
    <div class="tp-cab"><span class="tp-tit">Ingresos${mes ? ' de ' + esc(mes) : ''} · topes</span>${T.previsto > 0 ? `<span class="tp-prev"><i class="tp-rayas" aria-hidden="true"></i>+${eur(T.previsto)} por confirmar</span>` : ''}</div>
    <div class="tp-dos"><div><span class="tp-lab">${esc(base)}</span><b class="tp-val num">${eur(T.ing)}</b></div><div class="tp-limpio-c"><span class="tp-lab">Limpio para ti</span><b class="tp-val num">${eur(T.limpio)}</b></div></div>
    <div class="tp-barra" role="img" aria-label="${esc(`${base} ${eur(T.ing)}${T.previsto ? ` y ${eur(T.previsto)} por confirmar` : ''}. ${actual ? 'Llenando ' + actual.nombre : 'Topes cubiertos'}.`)}">
      ${seg.map((s) => { const w = s.hasta - s.desde, f = w > 0 ? Math.max(0, Math.min(1, (lleno - s.desde) / w)) * 100 : 0; return `<span class="tp-s tp-${s.k}" style="left:${P(s.desde)};width:calc(${P(s.hasta)} - ${P(s.desde)})"><i style="width:${f.toFixed(1)}%"></i></span>`; }).join('')}
      ${prev > lleno ? `<span class="tp-prevb" style="left:${P(lleno)};width:calc(${P(prev)} - ${P(lleno)})"></span>` : ''}
      ${T.marcas.filter((m) => m.total < T.escala).map((m) => `<i class="tp-m${ok(m.total) ? ' si' : ''}" style="left:${P(m.total)}"></i>`).join('')}
    </div>
    <div class="tp-esc"><span>0 €</span><span>${eur(T.escala)}</span></div>
    <p class="tp-ahora"><b>${llenando}</b>${sigTxt ? `<span>${sigTxt}</span>` : ''}</p>
    <ol class="tp-lista">${T.tramos.map(filaT).join('')}${verH.map(filaH).join('')}</ol>
    ${avisos.length ? `<p class="tp-aviso">${avisos.map(esc).join(' ')}</p>` : ''}
    <p class="tp-nota">Limpio = lo que queda tras cubrir los topes. Tu pago de encargado: ${eur(T.cfg.encargado)} · un hito cada ${eur(T.cfg.paso)} limpios.</p>
  </div>`;
}
