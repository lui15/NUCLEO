// Préstamos (Luis, 11-12-2026): una sola cuenta para el panel, el móvil y Nova.
// Junta las dos fuentes que ya existían, sin duplicar importes:
//   1. Banco: fin_banco_movs con destino «adelanto» (categoría = la persona). Lo que sale = le prestas; lo que entra = te devuelve.
//      Si te lo devuelve en mano, se apunta en fin_movs como tipo «variable», sub «Traspaso» y concepto «Devolución de <persona>»
//      (Traspaso = no cuenta como ingreso, igual que el dinero que sale por el banco tampoco cuenta como gasto).
//   2. A mano: fin_deudas (total) + fin_movs tipo «cobro» con deuda_id (lo que te va pagando).
//      La salida del dinero (Nova o «+ Nuevo préstamo») es un fin_movs «extra» sub «Préstamo» (o «ahorro» Retiro) con el mismo deuda_id.
//   3. Lo que debes tú («Me prestan»): fin_deudas con sentido = 'debo'. Mientras no exista esa columna
//      (supabase/prestamos_sentido_fecha.sql, SIN APLICAR), se reconoce porque su id empieza por «debo-».
//      Lo que vas devolviendo: fin_movs «extra» sub «Traspaso» con deuda_id, o un movimiento del banco que sale,
//      apuntado como «adelanto» con categoría = id de la deuda.
const num = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v) || 0);
const r2 = (v) => Math.round(num(v) * 100) / 100;
export const sinTildeP = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
export const esDebo = (d) => (d && d.sentido ? d.sentido === 'debo' : String(d?.id || '').startsWith('debo-'));
export const DEVOL = 'Devolución de ';
// Fecha en que se creó un préstamo apuntado a mano: Nova y Núcleo ponen la hora (en base 36) al final del id
export const fechaDeId = (id) => { const t = parseInt(String(id || '').split('-').pop(), 36); return t > 1.6e12 && t < 4.1e12 ? new Date(t).toISOString().slice(0, 10) : null; };
const ordenH = (a, b) => String(b.fecha).localeCompare(String(a.fecha));

export function calcPrestamos({ deudas = [], movs = [], bancoMovs = [] } = {}) {
  const L = [];
  const deboIds = new Set(deudas.filter(esDebo).map((d) => d.id));
  // 1 · Banco (adelantos), por persona
  const por = {};
  const grupo = (quien) => (por[sinTildeP(quien)] ||= { quien, hist: [] });
  for (const x of bancoMovs) {
    if (x.destino !== 'adelanto' || deboIds.has(x.categoria)) continue;
    const imp = num(x.importe);
    grupo(x.categoria || 'Alguien').hist.push({ fecha: x.fecha, imp: Math.abs(imp), sale: imp < 0, cuenta: x.banco || '', texto: x.contraparte || x.concepto || '', origen: 'banco', id: x.id });
  }
  for (const x of movs) {
    if (x.deuda_id || x.sub !== 'Traspaso' || x.hecho === false || !String(x.concepto || '').startsWith(DEVOL)) continue;
    const quien = String(x.concepto).slice(DEVOL.length).trim(); if (!quien || !por[sinTildeP(quien)]) continue;
    grupo(quien).hist.push({ fecha: x.fecha, imp: num(x.monto), sale: x.tipo === 'extra', cuenta: x.banco || 'Efectivo', texto: 'En mano', origen: 'mano', id: x.id });
  }
  for (const g of Object.values(por)) {
    const out = r2(g.hist.filter((h) => h.sale).reduce((a, h) => a + h.imp, 0)), inn = r2(g.hist.filter((h) => !h.sale).reduce((a, h) => a + h.imp, 0));
    const debo = inn > out + 0.009; // si te pasaron dinero antes de que pagaras tú, eres tú quien lo debe
    const prestado = debo ? inn : out, devuelto = debo ? out : inn;
    const hist = g.hist.map((h) => ({ ...h, tipo: h.sale === !debo ? 'prestamo' : 'pago' })).sort(ordenH);
    const pres = hist.filter((h) => h.tipo === 'prestamo').map((h) => h.fecha).sort();
    L.push({ key: 'b:' + g.quien, origen: 'banco', quien: g.quien, nombre: g.quien, tipo: 'adelanto', sentido: debo ? 'debo' : 'me_deben', prestado, devuelto, falta: r2(Math.max(0, prestado - devuelto)), fecha: pres[0] || null, fechaAprox: false, ult: hist[0]?.fecha || null, hist });
  }
  // 2 · A mano (fin_deudas)
  for (const d of deudas) {
    const debo = esDebo(d);
    const hist = [];
    for (const x of movs) {
      if (x.deuda_id !== d.id || x.hecho === false) continue;
      const pago = debo ? x.tipo === 'extra' && x.sub === 'Traspaso' : x.tipo === 'cobro';
      const prest = !debo && ((x.tipo === 'extra' && x.sub !== 'Traspaso') || (x.tipo === 'ahorro' && x.sub === 'Retiro'));
      if (pago || prest) hist.push({ fecha: x.fecha, imp: num(x.monto), tipo: pago ? 'pago' : 'prestamo', cuenta: x.tipo === 'ahorro' ? 'Ahorro' : x.banco || '', texto: x.concepto || '', origen: 'mano', id: x.id });
    }
    if (debo) for (const x of bancoMovs) if (x.destino === 'adelanto' && x.categoria === d.id && num(x.importe) < 0) hist.push({ fecha: x.fecha, imp: Math.abs(num(x.importe)), tipo: 'pago', cuenta: x.banco || '', texto: x.contraparte || x.concepto || '', origen: 'banco', id: x.id });
    hist.sort(ordenH);
    const devuelto = r2(hist.filter((h) => h.tipo === 'pago').reduce((a, h) => a + h.imp, 0)), prestado = r2(d.total);
    const fPres = hist.filter((h) => h.tipo === 'prestamo').map((h) => h.fecha).sort()[0];
    const fecha = d.fecha || fPres || fechaDeId(d.id) || null;
    L.push({ key: 'd:' + d.id, origen: 'manual', deudaId: d.id, quien: d.nombre, nombre: d.nombre, tipo: d.tipo === 'trabajo' ? 'trabajo' : 'prestamo', sentido: debo ? 'debo' : 'me_deben', prestado, devuelto, falta: r2(Math.max(0, prestado - devuelto)), fecha, fechaAprox: !d.fecha && !fPres && !!fecha, ult: hist[0]?.fecha || fecha, hist, orden: d.orden });
  }
  for (const p of L) p.resuelto = p.falta <= 0.009;
  const act = (s) => L.filter((p) => p.sentido === s && !p.resuelto);
  const meDeben = act('me_deben'), debo = act('debo');
  return {
    L,
    meDeben, debo,
    meDebenT: r2(meDeben.reduce((a, p) => a + p.falta, 0)),
    deboT: r2(debo.reduce((a, p) => a + p.falta, 0)),
    // personas o trabajos distintos con algo pendiente
    deudores: new Set(meDeben.map((p) => sinTildeP(p.quien))).size,
  };
}
