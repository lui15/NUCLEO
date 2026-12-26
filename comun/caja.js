// Caja de la empresa (Luis, 26-12-2026): saldos reales para el panel y el móvil. Solo cálculo, sin pantalla.
// Tabla fin_caja (supabase/caja_empresa.sql). Cada fila es una de estas clases:
//   recuento      lo contado en mano: a partir de ahí se suma y se resta. No es un ingreso.
//   cobro         un cliente paga un trabajo (job_id). cuenta 'previo' = ya estaba cobrado antes del primer recuento.
//   gasto         solo dice con qué se pagó un gasto de Tramo (expense_id). El importe es el del gasto: no se repite.
//   pago_tarjeta  se paga lo que se debía de la tarjeta de empresa.
//   entrada/salida  dinero que entra o sale sin ser cobro ni gasto (no toca lo facturado).
// Reglas para no contar nada dos veces: facturar no mueve dinero, cobrar sí; un gasto con tarjeta baja el dinero al pagar la tarjeta.
// Los pagos al equipo (settlements) no se restan: Luis los apunta también como gasto.
const num = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v) || 0);
const r2 = (v) => Math.round(num(v) * 100) / 100;
const ms = (t) => (t ? Date.parse(t) || 0 : 0);
export const CUENTAS_CAJA = ['Efectivo', 'Santander', 'Imagin', 'BBVA'];
const SIGNO = { cobro: 1, entrada: 1, salida: -1, pago_tarjeta: -1 };

// Con qué se pagó un gasto si Luis no lo ha dicho: por el texto; si no pone nada, en efectivo
export const cuentaPorTexto = (t) => (/tarjeta/i.test(t || '') ? 'Tarjeta' : /bizum|transferencia/i.test(t || '') ? 'Banco' : 'Efectivo');
// Si fin_caja todavía no existe, la app sigue como antes; cualquier otro fallo se avisa
export function filasCaja({ data, error }) {
  if (!error) return data || [];
  if (['42P01', 'PGRST205'].includes(error.code)) return null;
  throw error;
}

// Pagos al equipo que no están ya apuntados como gasto (mismo importe, con 1 € de margen, y hasta 3 días de diferencia)
export function pagosSinGasto(pagos = [], gastos = []) {
  const usados = new Set();
  return pagos.filter((s) => {
    const g = gastos.find((x) => !usados.has(x.id) && Math.abs(num(x.amount) - num(s.amount)) <= 1 && Math.abs(new Date(x.expense_date) - new Date(s.settlement_date)) <= 3 * 864e5);
    if (g) usados.add(g.id);
    return !g;
  });
}

export function calcCaja({ caja = null, efectivoAntes = null, jobs = [], expenses = [], total = (j) => num(j.closed_price ?? j.total_cost) } = {}) {
  const antes = efectivoAntes === null || efectivoAntes === undefined ? null : r2(efectivoAntes);
  const vacio = { lista: false, efectivo: antes, tarjeta: 0, pendientes: [], pendiente: null, gastos: [], movs: [], recuento: null, banco: () => 0 };
  const R = (caja || []).filter((x) => x.clase === 'recuento').sort((a, b) => ms(a.creado) - ms(b.creado));
  if (!R.length) return vacio;
  const primero = ms(R[0].creado), ult = R[R.length - 1], desde = ms(ult.creado);
  const marca = new Map(caja.filter((x) => x.clase === 'gasto').map((x) => [x.expense_id, x]));
  const gastos = expenses.filter((e) => ms(e.created_at) > primero).map((e) => { const m = marca.get(e.id); return { ...e, cuenta: m ? m.cuenta : cuentaPorTexto(e.description), marcaId: m?.id || null }; });
  const movs = caja.filter((x) => SIGNO[x.clase] && x.cuenta !== 'previo');
  const suma = (cuenta, t) => r2(movs.filter((x) => x.cuenta === cuenta && ms(x.creado) > t).reduce((a, x) => a + SIGNO[x.clase] * num(x.importe), 0)
    - gastos.filter((g) => g.cuenta === cuenta && ms(g.created_at) > t).reduce((a, g) => a + num(g.amount), 0));
  const tarjeta = r2(gastos.filter((g) => g.cuenta === 'Tarjeta').reduce((a, g) => a + num(g.amount), 0) - movs.filter((x) => x.clase === 'pago_tarjeta' && ms(x.creado) > primero).reduce((a, x) => a + num(x.importe), 0));
  const cob = {};
  caja.filter((x) => x.clase === 'cobro' && x.job_id).forEach((x) => { cob[x.job_id] = r2((cob[x.job_id] || 0) + num(x.importe)); });
  const pendientes = jobs.filter((j) => j.status === 'finalizado').map((j) => ({ job: j, total: r2(total(j)), cobrado: cob[j.id] || 0 }))
    .map((x) => ({ ...x, falta: r2(x.total - x.cobrado) })).filter((x) => x.falta > 0.009).sort((a, b) => String(a.job.job_date).localeCompare(String(b.job.job_date)));
  return {
    lista: true, recuento: ult, efectivo: r2(num(ult.importe) + suma('Efectivo', desde)), tarjeta: Math.max(0, tarjeta),
    pendientes, pendiente: r2(pendientes.reduce((a, x) => a + x.falta, 0)),
    gastos: gastos.sort((a, b) => ms(b.created_at) - ms(a.created_at)), movs: movs.sort((a, b) => ms(b.creado) - ms(a.creado)),
    // Lo que la empresa ha movido en un banco después del último extracto (el extracto siguiente ya lo trae)
    banco: (k, desdeISO = null) => suma(k, Math.max(primero, ms(desdeISO))),
  };
}
// (Luis, 27-12-2026) «Te queda» de un mes: lo cobrado de sus trabajos, menos los gastos y menos lo pagado de la tarjeta.
// Lo que falta por cobrar no cuenta hasta que se cobra. Un gasto con tarjeta cuenta al pagar la tarjeta, no dos veces.
export function realMes({ K, m, ing = 0, gas = 0 }) {
  const del = (f) => String(f || '').startsWith(m), s = (l, v) => r2(l.reduce((a, x) => a + num(v(x)), 0));
  const falta = K?.lista ? s(K.pendientes.filter((x) => del(x.job.job_date)), (x) => x.falta) : 0;
  const tarjeta = K?.lista ? s(K.movs.filter((x) => x.clase === 'pago_tarjeta' && del(x.fecha)), (x) => x.importe) : 0;
  const conTarjeta = K?.lista ? s(K.gastos.filter((g) => g.cuenta === 'Tarjeta' && del(g.expense_date)), (g) => g.amount) : 0;
  const cobrado = r2(ing - falta), gasPagado = r2(gas - conTarjeta);
  return { real: !!K?.lista, cobrado, falta, tarjeta, gasPagado, margen: r2(cobrado - gasPagado - tarjeta) };
}
export const textoReal = (e, eur) => (e.real ? `cobrado ${eur(e.cobrado)} · gastos ${eur(e.gasPagado)}${e.tarjeta ? ` · tarjeta ${eur(e.tarjeta)}` : ''}` : 'facturado menos gastos');
// Los seis saldos que Luis quiere ver juntos
export function seisSaldos({ K, cuentas, meDeben = 0 }) {
  const v = (k) => cuentas.find((c) => c.k === k)?.saldo ?? 0;
  const bancos = cuentas.filter((c) => !['Efectivo', 'Ahorro'].includes(c.k));
  return { empresa: num(K.efectivo), ahorro: num(v('Ahorro')), personal: num(v('Efectivo')), efectivo: r2(num(K.efectivo) + num(v('Ahorro')) + num(v('Efectivo'))),
    trabajos: num(K.pendiente), otros: r2(meDeben), porCobrar: r2(num(K.pendiente) + num(meDeben)), bancos, banco: r2(bancos.reduce((a, c) => a + num(c.saldo), 0)) };
}