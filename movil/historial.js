// Finanzas e historiales del móvil (Luis, 12-12): empresa y personal juntos, por mes.
// Empresa = trabajos terminados, gastos y pagos al equipo de Tramo, y cargos del banco marcados «Empresa» que no estén ya apuntados.
// Personal = las mismas cuentas que «Mi dinero» (personalMes). El dinero de trabajos cuenta una sola vez: en el trabajo.
import { cajaEmp, N, esc, n, r2, eur, mesAct, mesLabel, mesNom, fechaDM, nombre, TIPO, precioJob, personalMes, fijosMes, ingFijosMes, bkDe, cuentas, guardarCierreMes } from './datos.js';

import { pagosSinGasto } from '../comun/caja.js';
const E = { tab: 'fin', ver: '', todo: {}, largas: new Set() };
const PUBLI = /publicidad|google\s*(ads|adwords)|meta\s*ads|facebook|facebk|instagram\s*ads|tiktok\s*ads|wallapop/i;
const GASTO = { combustible: 'Combustible', herramientas: 'Herramientas', material: 'Material', materiales: 'Material', publicidad: 'Publicidad', vehiculo: 'Vehículo', otros: 'Otros' };
const PAGO = { adelanto: 'Adelanto', salario: 'Salario', liquidacion: 'Liquidación' };
const dias = (a, b) => Math.abs(new Date(a + 'T12:00') - new Date(b + 'T12:00')) / 864e5;
const total = (L, s) => r2(L.filter((x) => !x.no && s * x.imp > 0).reduce((a, x) => a + s * x.imp, 0));

export function lineas(m) {
  const K = cajaEmp(), L = [], banco = (N.banco?.movs || []).filter((x) => x.fecha?.startsWith(m));
  const emp = (o) => L.push({ amb: 'empresa', ...o }), per = (o) => L.push({ amb: 'personal', ...o });
  N.jobs.filter((j) => j.job_date?.startsWith(m) && j.status === 'finalizado').forEach((j) => {
    // lo que falta por cobrar no suma hasta que se cobra (Luis, 27-12)
    const p = K.pendientes.find((x) => x.job.id === j.id), tipo = TIPO[j.job_type] || 'Trabajo';
    emp({ f: j.job_date, t: j.client_name || tipo, cat: 'Trabajos', s: p ? `${tipo} · ${p.cobrado ? 'falta cobrar ' + eur(p.falta) : 'sin cobrar'}` : tipo, imp: p ? p.cobrado || p.total : precioJob(j), no: !!p && !p.cobrado, job: j.id });
  });
  K.movs.filter((x) => x.clase === 'pago_tarjeta' && x.fecha?.startsWith(m)).forEach((x) => emp({ f: x.fecha, t: x.concepto || 'Pago de la tarjeta', cat: 'Tarjeta', s: 'Pago de la tarjeta', imp: -n(x.importe) }));
  const conTarjeta = new Set(K.gastos.filter((g) => g.cuenta === 'Tarjeta').map((g) => g.id));
  const gastos = N.expenses.filter((x) => x.expense_date?.startsWith(m));
  gastos.forEach((x) => { const t = x.description || GASTO[x.expense_type] || 'Gasto', ads = x.expense_type === 'publicidad' || PUBLI.test(t), cat = ads ? 'Publicidad' : GASTO[x.expense_type] || 'Otros'; emp({ f: x.expense_date, t, cat, s: conTarjeta.has(x.id) ? `${cat} · con tarjeta, cuenta al pagarla` : cat, imp: -n(x.amount), ads, no: conTarjeta.has(x.id) }); });
  // si el pago ya está como gasto, no se repite
  pagosSinGasto(N.settlements || [], N.expenses).filter((x) => x.settlement_date?.startsWith(m)).forEach((x) => emp({ f: x.settlement_date, t: nombre(x.employee_id) || 'Equipo', cat: 'Equipo', s: PAGO[x.kind] || 'Pago al equipo', imp: -n(x.amount) }));
  // cargos del banco de la empresa: si ya hay un gasto igual apuntado, no se repiten
  const usados = new Set();
  banco.filter((x) => x.destino === 'empresa' && x.clasif !== 'pendiente').forEach((x) => {
    const imp = n(x.importe), t = x.contraparte || x.concepto || 'Banco';
    if (imp > 0) return emp({ f: x.fecha, t, s: 'Llegó al banco · ya cuenta en el trabajo', imp, no: true });
    const igual = gastos.find((g) => !usados.has(g.id) && Math.abs(n(g.amount) + imp) < 0.011 && dias(g.expense_date, x.fecha) <= 3);
    if (igual) return usados.add(igual.id);
    const ads = PUBLI.test(`${t} ${x.categoria || ''} ${x.concepto || ''}`), cat = ads ? 'Publicidad' : x.categoria || 'Otros';
    return emp({ f: x.fecha, t, cat, s: `${cat} · ${bkDe(x.banco)}`, imp, ads });
  });
  const pm = personalMes(m);
  if (!pm) return L;
  const cta = (b) => (b && bkDe(b) !== 'Otro' ? ' · ' + bkDe(b) : '');
  N.fin.movs.filter((x) => x.mes === m && (x.tipo === 'cobro' || (['extra', 'variable'].includes(x.tipo) && x.hecho && x.sub !== 'Traspaso'))).forEach((x) => {
    const imp = x.tipo === 'extra' ? -n(x.monto) : n(x.monto), t = x.concepto || x.sub || 'Apunte';
    if (x.sub === 'Cobro de trabajo') return emp({ f: x.fecha, t, s: 'Cobro que llegó al banco · ya cuenta en el trabajo', imp, no: true });
    const cat = x.tipo === 'cobro' ? 'Te devolvieron' : x.sub === 'Deudas' ? 'Pagando préstamos' : x.sub || 'Otros';
    return per({ f: x.fecha, t, cat, s: cat + cta(x.banco), imp, ads: imp < 0 && PUBLI.test(`${x.sub || ''} ${t}`) });
  });
  const fijo = (f, s) => {
    const v = pm.pag[f.id]; if (typeof v !== 'number') return;
    const mv = banco.find((x) => x.fijo_id === f.id);
    per({ f: mv?.fecha || '', t: f.nombre, cat: s > 0 ? 'Ingresos fijos' : /pr[eé]stamo/i.test(`${f.id} ${f.nombre}`) ? 'Pagando préstamos' : 'Gastos fijos', s: (s < 0 ? 'Gasto fijo' : 'Ingreso fijo') + cta(mv?.banco || f.banco), imp: s * v });
  };
  fijosMes(m, pm.pag).forEach((f) => fijo(f, -1));
  ingFijosMes(m, pm.pag).forEach((f) => fijo(f, 1));
  if (pm.nomina) { const mv = banco.find((x) => x.destino === 'nomina'); per({ f: mv?.fecha || '', t: 'Nómina', cat: 'Nómina', s: 'Nómina' + cta(mv?.banco), imp: pm.nomina }); }
  const prestamos = banco.filter((x) => x.destino === 'adelanto');
  prestamos.forEach((x) => { const imp = n(x.importe), q = x.categoria || x.contraparte || 'alguien'; per({ q, f: x.fecha, t: imp < 0 ? `Préstamo a ${q}` : `Me devolvió ${q}`, cat: imp < 0 ? 'Dinero prestado' : 'Te devolvieron', s: 'Préstamos · ' + bkDe(x.banco), imp }); });
  N.fin.movs.filter((x) => x.mes === m && x.tipo === 'ahorro' && x.sub === 'Retiro' && /pr[eé]stamo/i.test(x.concepto || '') && !prestamos.some((p) => Math.abs(n(p.importe) + n(x.monto)) < 0.011 && dias(p.fecha, x.fecha) <= 3)).forEach((x) => per({ q: /pr[eé]stamo (?:a|de) (\S+)/i.exec(x.concepto)?.[1], f: x.fecha, t: x.concepto, cat: 'Dinero prestado', s: 'Préstamos · de ahorros', imp: -n(x.monto) }));
  return compensar(L);
}

// (12-12, Luis) lo prestado y devuelto dentro del mismo mes no es gasto ni ingreso; si se devuelve otro mes,
// queda como gasto el mes que se presta y como ingreso el mes que se cobra
function compensar(L) {
  const out = [...L];
  out.filter((x) => x.cat === 'Dinero prestado' && x.q).sort((a, b) => a.f.localeCompare(b.f)).forEach((p) => {
    const quien = p.q.toLowerCase();
    let resto = -p.imp, devuelto = 0;
    for (const d of out) {
      if (resto <= 0 || d.cat !== 'Te devolvieron' || d.no || d.f < p.f || !(d.q?.toLowerCase() === quien || d.t.toLowerCase().includes(quien))) continue;
      const usa = r2(Math.min(resto, d.imp));
      resto = r2(resto - usa); devuelto = r2(devuelto + usa); d.imp = r2(d.imp - usa);
      if (!d.imp) { d.no = true; d.imp = usa; d.s = 'Prestado y devuelto este mes · no cuenta'; }
    }
    if (!devuelto) return;
    if (resto) p.imp = -resto; else { p.no = true; p.s = 'Prestado y devuelto este mes · no cuenta'; }
  });
  return out;
}

// ---------- piezas ----------
const dinero = (v) => `<span class="${v < 0 ? 'hz-sale' : 'hz-entra'}">${v < 0 ? '−' : '+'}${eur(Math.abs(v))}</span>`;
function diasHistorial(L, amb) {
  const dias = new Map();
  for (const x of L) {
    const f = x.f || '';
    if (!dias.has(f)) dias.set(f, []);
    dias.get(f).push(x);
  }
  return `<div class="hz-empresa-dias">${[...dias].map(([f, lista]) => `<section class="hz-empresa-dia">
    <h3 class="hz-fecha">${f ? `<time datetime="${esc(f)}">${esc(fechaDM(f))}</time>` : 'Sin fecha registrada'}</h3>
    <ul class="hz-empresa-movs">${lista.map((x) => {
      const tipo = x.no ? 'banco' : x.imp < 0 ? 'gasto' : x.imp > 0 ? 'ingreso' : 'neutro';
      const etiqueta = x.no ? (x.amb === 'empresa' ? 'Banco · no suma al total' : 'No suma al total')
        : x.amb === 'personal' && ['Dinero prestado', 'Te devolvieron'].includes(x.cat) ? x.cat
        : ({ gasto: 'Gasto', ingreso: 'Ingreso', neutro: 'Movimiento' })[tipo];
      const texto = `<span class="hz-indicador" aria-hidden="true">${x.no ? '↔' : x.imp < 0 ? '↗' : x.imp > 0 ? '↙' : '·'}</span>
        <span class="hz-empresa-t"><strong>${esc(x.t)}</strong><small>${esc(x.s || '')}</small><span class="hz-mov-marcas">${amb === 'general' ? `<span class="hz-tipo hz-ambito ${x.amb}">${x.amb === 'empresa' ? 'Empresa' : 'Personal'}</span>` : ''}<span class="hz-tipo">${etiqueta}</span></span></span>
        <span class="hz-empresa-importe num">${x.no || !x.imp ? esc(eur(Math.abs(x.imp))) : dinero(x.imp)}${x.job ? '<span aria-hidden="true" class="hz-ir-ficha">›</span>' : ''}</span>`;
      return `<li class="hz-empresa-mov ${tipo}">${x.job ? `<button type="button" class="hz-empresa-fila" data-hj="job:${esc(x.job)}">${texto}</button>` : `<div class="hz-empresa-fila">${texto}</div>`}</li>`;
    }).join('')}</ul></section>`).join('')}</div>`;
}
const flechas = (m) => `<div class="mesn"><button class="ico" type="button" data-mesd="-1" aria-label="Mes anterior">‹</button><b>${esc(mesLabel(m))}</b><button class="ico" type="button" data-mesd="1" aria-label="Mes siguiente"${m >= mesAct() ? ' disabled' : ''}>›</button></div>`;
const fallo = () => (['negocio', 'dinero'].some((k) => N.error[k]) ? '<div class="aviso-fallo" role="alert"><span>No he podido cargar todos los datos. Lo que falta no es cero.</span><button data-recargar>Reintentar</button></div>' : '');
const par = (ing, gas, filtro) => {
  const c = (k, l, v, cl) => (filtro ? `<button type="button" class="hz-c ${cl}" data-hzver="${k}" aria-pressed="${E.ver === k}">` : `<div class="hz-c ${cl}">`) + `<span>${l}</span><b class="num">${esc(eur(v))}</b>` + (filtro ? '</button>' : '</div>');
  return `<div class="hz-par">${c('ing', 'Ingresos', ing, 'in')}${c('gas', 'Gastos', gas, 'out')}</div>`;
};

// (12-12, Luis) cada vez que se abre la app se guarda con cuánto va el mes; al acabar el mes queda esa última cifra
const cifras = (lista, C, m) => {
  const neto = (a) => { const l = lista.filter((x) => x.amb === a); return r2(total(l, 1) - total(l, -1)); };
  const tengo = r2(C.reduce((a, c) => a + c.saldo, 0));
  return { total: r2(tengo + neto('empresa')), personal: tengo, empresa: neto('empresa'), ahorro: C.find((c) => c.k === 'Ahorro')?.saldo ?? null, cuentas: Object.fromEntries(C.map((c) => [c.k, c.saldo])) };
};
let guardando = '';
export function guardarCierre() {
  if (!N.ok || !N.fin || !N.banco || ['negocio', 'central', 'dinero'].some((k) => N.error[k])) return;
  const m = mesAct(), C = cuentas().L.filter((c) => c.saldo != null);
  if (!C.length) return;
  const c = cifras(lineas(m), C, m), igual = JSON.stringify(c), antes = N.fin.meses[m]?.cierre;
  if (guardando === m + igual || (antes && ['total', 'personal', 'empresa', 'ahorro'].every((k) => antes[k] === c[k]))) return;
  guardando = m + igual;
  guardarCierreMes(m, { ...c, fecha: new Date().toISOString() }).catch((e) => { guardando = ''; console.warn('Tramo: cierre', e); });
}

function listaLarga(clave, L, max, render) {
  const abierta = E.largas.has(clave), id = 'hz-larga-' + clave;
  return `<div>${render(L.slice(0, max))}</div>${L.length > max ? `<button type="button" class="hz-mas" data-hzlarga="${clave}" aria-expanded="${abierta}" aria-controls="${id}"><span>${abierta ? 'Ver menos' : `Ver más (${L.length - max})`}</span><span class="hz-chev" aria-hidden="true"></span></button><div id="${id}"${abierta ? ' class="hz-extra"' : ' hidden'}>${abierta ? render(L.slice(max)) : ''}</div>` : ''}`;
}
function resumen(lista, m) {
  // (12-12, Luis) en el mes actual «Te queda» es lo que HAY en ahorros y cuentas; lo que entró y aún no está
  // apuntado línea a línea sale como «sin detallar» para que las cifras cuadren y se vea cuánto falta por apuntar
  const cierre = m === mesAct() ? null : N.fin?.meses?.[m]?.cierre;
  const C = m === mesAct() ? cuentas().L.filter((c) => c.saldo != null) : [];
  const tengo = C.length ? r2(C.reduce((a, c) => a + c.saldo, 0)) : cierre?.personal ?? null;
  // el dinero de la empresa va siempre aparte (Luis): «tengo» es solo lo personal y lo de la empresa se suma al final
  const neto = (a) => { const l = lista.filter((x) => x.amb === a); return r2(total(l, 1) - total(l, -1)); };
  const falta = tengo == null ? 0 : r2(tengo - neto('personal'));
  const L = falta ? [...lista, { amb: 'personal', f: '', t: 'Sin detallar', cat: falta > 0 ? 'Otros ingresos' : 'Otros', s: 'Sin detallar', imp: falta }] : lista;
  const ing = total(L, 1), gas = total(L, -1), ads = r2(L.filter((x) => x.ads && !x.no).reduce((a, x) => a - x.imp, 0)), pm = personalMes(m), queda = cierre?.total ?? (tengo == null ? r2(ing - gas) : r2(tengo + neto('empresa')));
  const bloque = (amb, titulo) => {
    const l = L.filter((x) => x.amb === amb), i = total(l, 1), g = total(l, -1);
    return `<section class="hz-caja hz-amb-caja ${amb}"><h2>${titulo}</h2>
      <div class="hz-l"><span>Ingresos</span><b class="num hz-entra">${esc(eur(i))}</b></div>
      <div class="hz-l"><span>Gastos</span><b class="num hz-sale">${esc(eur(g))}</b></div>
      <div class="hz-l tot"><span>${amb === 'personal' && tengo != null ? 'Saldo personal' : 'Diferencia del mes'}</span><b class="num">${esc(eur(r2(i - g)))}</b></div></section>`;
  };
  const cuadro = (titulo, sentido) => {
    const c = Object.create(null);
    L.filter((x) => !x.no && sentido * x.imp > 0).forEach((x) => { c[x.cat] = r2((c[x.cat] || 0) + sentido * x.imp); });
    const o = Object.entries(c).sort((a, b) => b[1] - a[1]), max = o[0]?.[1] || 1;
    return o.length ? `<section class="hz-caja hz-categorias${sentido > 0 ? ' entra' : ''}"><h2>${titulo}</h2>
      ${listaLarga(m + (sentido > 0 ? '-ingresos' : '-gastos'), o, 5, (filas) => filas.map(([k,v]) => `<div class="hz-l"><span>${esc(k)}</span><b class="num">${esc(eur(v))}</b></div><div class="hz-barra"><i style="width:${Math.max(3, (v / max) * 100)}%"></i></div>`).join(''))}</section>` : '';
  };
  // (12-12, Luis) este mes se enseña lo que HAY en ahorros (incluye lo de meses anteriores), no lo movido en el mes
  const hay = m === mesAct() ? cuentas().L.find((c) => c.k === 'Ahorro')?.saldo : cierre?.ahorro, aho = hay ?? pm?.ahoMes;
  const tieneSaldo = tengo != null || cierre?.total != null;
  const dineroSinSigno = (v) => (v < 0 ? '−' : '') + esc(eur(Math.abs(v)));
  return `<section class="hz-hero hz-fin-hero${queda < 0 ? ' neg' : ''}"><span>${tieneSaldo ? 'Total combinado' : 'Diferencia del mes'}</span><b class="num">${dineroSinSigno(queda)}</b>
    <small>${tieneSaldo ? 'Saldo personal (incluido el ahorro) + diferencia registrada de la empresa. No es un saldo bancario.' : 'Ingresos registrados menos gastos del mes.'}</small></section>
  ${par(ing, gas)}
  <div class="hz-par hz-fin-datos"><div class="hz-c ads"><span>Publicidad</span><b class="num">${esc(eur(ads))}</b><small>Ya incluida en gastos</small></div><div class="hz-c aho"><span>${hay != null ? 'Saldo de ahorro' : 'Ahorro del mes'}</span><b class="num">${aho != null ? dineroSinSigno(aho) : '—'}</b></div></div>
  ${bloque('empresa', 'Empresa · aparte')}${bloque('personal', 'Personal')}
  ${cuadro('De dónde entra', 1)}${cuadro('En qué se va', -1)}`;

}

export function finanzasHTML(m) {
  if (!N.ok) return '<div class="hueco" role="status" aria-label="Cargando"></div><div class="hueco b"></div>';
  const L = lineas(m), t = (k, l) => `<button type="button" data-hztab="${k}" aria-pressed="${E.tab === k}">${l}</button>`;
  const vistas = L.filter((x) => (E.ver === 'ing' ? x.imp > 0 && !x.no : E.ver === 'gas' ? x.imp < 0 && !x.no : true)).sort((a,b) => (b.f || '').localeCompare(a.f || ''));
  const mov = () => `${par(total(L, 1), total(L, -1), true)}
    <section class="hz-caja lista-hz hz-fin-movs"><h2>Movimientos <small>${vistas.length}</small></h2>
      ${E.ver ? '<button type="button" class="hz-mas" data-hzver="">Ver todos los movimientos</button>' : ''}
      ${vistas.length ? diasHistorial(vistas, 'general') : '<div class="vacio">No hay movimientos con este filtro.</div>'}</section>`;
  return `${fallo()}<div class="hz hz-fin">${flechas(m)}<div class="hz-tabs" role="group" aria-label="Vista">${t('fin', 'Finanzas')}${t('mov', 'Movimientos')}</div>
    ${E.tab === 'fin' ? resumen(L, m) : mov()}</div>`;

}

// Historial de un lado (empresa o personal) para Negocio y Mi dinero
export function historialHTML(amb, m, conMes = false) {
  if (!N.ok) return '';
  const L = lineas(m).filter((x) => x.amb === amb), orden = [...L].sort((a, b) => (b.f || '').localeCompare(a.f || ''));
  const todo = !!E.todo[amb], ver = orden.slice(0, 8);
  return `<section class="hz hz-caja hz-historial" id="hz-${amb}"><h2>${amb === 'empresa' ? 'Historial de la empresa' : 'Tu historial'}</h2>${conMes ? flechas(m) : `<p class="hz-sub">${esc(mesLabel(m))}</p>`}
  ${par(total(L, 1), total(L, -1))}${ver.length ? diasHistorial(ver, amb) : '<div class="vacio">Sin movimientos este mes.</div>'}
  ${orden.length > 8 ? `<button type="button" class="hz-mas" data-hztodo="${amb}" aria-expanded="${todo}" aria-controls="hz-lista-${amb}"><span>${todo ? 'Ver menos' : `Ver más (${orden.length - 8})`}</span><span class="hz-chev" aria-hidden="true"></span></button><div id="hz-lista-${amb}"${todo ? ' class="hz-extra"' : ' hidden'}>${todo ? diasHistorial(orden.slice(8), amb) : ''}</div>` : ''}</section>`;
}

export function iniciarHistorial(pintar) {
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-hztab],[data-hzver],[data-hztodo],[data-hzlarga]'); if (!b) return;
    const atributo = ['data-hztab','data-hzver','data-hztodo','data-hzlarga'].find((a) => b.hasAttribute(a));
    const valor = b.getAttribute(atributo);
    if (atributo === 'data-hztab') { E.tab = valor; E.ver = ''; }
    else if (atributo === 'data-hzlarga') { if (E.largas.has(valor)) E.largas.delete(valor); else E.largas.add(valor); }
    else if (atributo === 'data-hzver') E.ver = E.ver === valor ? '' : valor;
    else E.todo[valor] = !E.todo[valor];
    pintar();
    const actual = document.querySelector(`[${atributo}="${CSS.escape(valor)}"]`);
    actual?.focus({ preventScroll: true });
    if (actual?.getAttribute('aria-expanded') === 'true') {
      const detalle = document.getElementById(actual.getAttribute('aria-controls'));
      const destino = detalle?.firstElementChild;
      const alto = destino?.getBoundingClientRect().top; // solo si lo nuevo queda tapado abajo, y lo justo
      if (alto > innerHeight - 190) document.getElementById('main').scrollBy({ top: alto - innerHeight * .55, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth' });
    }
  });
}
