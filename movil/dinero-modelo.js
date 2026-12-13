// Modelo de flujo: Banco, efectivo y registros operativos tienen distinta evidencia.
const norm = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const PERSONAL = new Set(['personal','fijo','casa','cobro','adelanto','inversion','nomina']);
const ADS = /\b(publicidad|gasto publicitario|pauta publicitaria|marketing digital)\b|\b(google\s*(ads|adwords)|meta\s*ads|facebook\s*(ads|\*\s*ads)|instagram\s*ads|tiktok\s*ads|microsoft\s*ads)/;
const ADS_POS = v => ADS.test(norm(v));
const NOMBRE = {personal:'Gasto personal',fijo:'Pago fijo',casa:'Casa',cobro:'Devolución',adelanto:'Adelanto',inversion:'Inversión',nomina:'Nómina',empresa:'Empresa',ingreso:'Ingreso sin ámbito confirmado',transferencia:'Traspaso',ignorar:'Excluido'};
const TIPOGASTO = {publicidad:'Publicidad',combustible:'Combustible',herramientas:'Herramientas',materiales:'Materiales',vehiculo:'Vehículo',furgoneta:'Furgoneta',otros:'Otros gastos'};
const cuenta = v => String(v || 'Cuenta no registrada').replace(/\b[A-Z]{2}\d{2}(?:[ -]?\d){12,30}\b/gi, m => '•••• ' + m.replace(/\D/g,'').slice(-4)).replace(/\d{8,}/g, m => '•••• ' + m.slice(-4));
const moneda = v => /^[A-Za-z]{3}$/.test(String(v || '')) ? String(v).toUpperCase() : null;
const mesValido = v => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(v || ''));
const efectivo = r => norm(r.cuenta) === 'efectivo';

export function bancoFila(x) {
  const cat = String(x.categoria || ''), d = norm(x.destino), t = String(x.contraparte || x.concepto || 'Movimiento bancario');
  const ads = [cat,t,x.concepto].some(ADS_POS), revisado = x.clasif !== 'pendiente';
  const ambito = d === 'ignorar' ? 'excluido'
    : !revisado ? 'revisar' : d === 'transferencia' ? 'traspaso'
    : d === 'empresa' ? 'empresa' : PERSONAL.has(d) ? 'personal' : 'revisar';
  return { id:'b:' + x.id, origen:'banco', fecha:x.fecha, importe:num(x.importe), moneda:moneda(x.moneda),
    titulo:t, concepto:x.concepto, cuenta:cuenta(x.cuenta_nombre || x.banco), cuentaId:String(x.cuenta_uid || x.banco || ''), cuentaGrupo:String(x.banco || ''),
    categoria:ambito === 'empresa' && ads ? 'Publicidad' : cat || NOMBRE[d] || 'Sin clasificar',
    ambito, ads:ambito === 'empresa' && ads, sugerencia:ambito === 'revisar' && ads,
    pendiente:!revisado,
    enlaces:[x.apuntado?.fin_mov,...(Array.isArray(x.apuntado?.fin_movs) ? x.apuntado.fin_movs : [])].filter(Boolean).map(String)
  };
}
export function apunteFila(x) {
  const tipo = norm(x.tipo), sub = String(x.sub || ''), cat = norm(sub), t = String(x.concepto || sub || 'Apunte manual');
  const ads = [t,sub].some(ADS_POS);
  // El campo de ámbito es opcional: permite respetar una etiqueta explícita si la fuente la incorpora.
  // El catálogo fin_movs es personal; no se supone que un cargo de publicidad dudoso sea personal.
  const explicito = norm(x.ambito);
  const traspaso = cat === 'traspaso' && !x.deuda_id;
  const personal = /^(nomina|casa|comida|ocio|salud|ropa)$/.test(cat) && !ads && explicito !== 'revisar';
  const ambito = tipo === 'ahorro' ? 'ahorro' : traspaso ? 'traspaso' : explicito === 'empresa' ? 'empresa' : personal || explicito === 'personal' ? 'personal' : 'revisar';
  const importe = ['extra','gasto'].includes(tipo) || tipo === 'ahorro' && cat === 'retiro' ? -Math.abs(num(x.monto)) : num(x.monto);
  return { id:'m:' + x.id, origen:'manual', fecha:x.fecha || null, mes:x.mes, importe, moneda:'EUR', titulo:t, concepto:x.concepto,
    cuenta:cuenta(tipo === 'ahorro' ? 'Ahorro' : x.banco), cuentaId:String(x.banco || ''), cuentaGrupo:String(x.banco || ''), categoria:sub || 'Apunte manual',
    ambito, ads:ambito === 'empresa' && ads, sugerencia:ambito === 'revisar' && ads, pendiente:x.hecho !== true };
}
export function gastoFila(x) {
  const ads = [x.expense_type,x.description].some(ADS_POS);
  return {id:'g:' + x.id, origen:'empresa', fecha:x.expense_date, ambito:'empresa', importe:-Math.abs(num(x.amount)), moneda:'EUR',
    titulo:x.description || TIPOGASTO[x.expense_type] || x.expense_type || 'Gasto de empresa', cuenta:'Cuenta no registrada',
    categoria:ads ? 'Publicidad' : TIPOGASTO[x.expense_type] || x.expense_type || 'Gasto de empresa', ads};
}
export function pagoFilaDinero(x, nombres = {}) {
  const categoria = ({adelanto:'Adelanto',salario:'Salario',liquidacion:'Liquidación'})[x.kind] || 'Pago al equipo';
  return {id:'p:' + x.id, origen:'equipo', fecha:x.settlement_date, hora:x.settlement_time, ambito:'empresa',
    importe:-Math.abs(num(x.amount)), moneda:'EUR', titulo:nombres[x.employee_id] || 'Colaborador',
    concepto:x.note, cuenta:'Cuenta no registrada', categoria};
}
export function construirDinero(datos, nombres, mes) {
  const b = (datos.banco || []).map(bancoFila);
  const ids = new Set(b.filter(r => r.ambito !== 'excluido').flatMap(r => r.enlaces));
  // La hucha se presenta aparte, aun cuando el apunte tiene vínculo bancario; nunca entra al flujo.
  const m = (datos.manual || []).map(x => ({ id:x.id, fila:apunteFila(x) })).filter(x => x.fila.ambito === 'ahorro' || !ids.has(String(x.id))).map(x => x.fila);
  return [...b,...m,...(datos.empresa || []).map(gastoFila),...(datos.equipo || []).map(x => pagoFilaDinero(x,nombres))]
    .filter(x => mesValido(mes) && (x.fecha || x.mes || '').slice(0,7) === mes)
    .sort((a,b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.hora || '').localeCompare(a.hora || '') || a.id.localeCompare(b.id));
}
export function filtrarDinero(L, f) {
  const q = norm(f.q);
  return L.filter(r => {
    if (f.ambito === 'publicidad' ? !(r.ambito === 'empresa' && r.ads)
      : f.ambito === 'general' ? !['empresa','personal'].includes(r.ambito) : r.ambito !== f.ambito) return false;
    if (f.origen && r.origen !== f.origen) return false;
    if (f.cuenta && (f.cuenta.startsWith('nombre:') ? ![r.cuenta,r.cuentaGrupo,r.cuentaId].some(c=>norm(c)===norm(f.cuenta.slice(7))) : r.cuentaId !== f.cuenta)) return false;
    if (f.tipo === 'entrada' && r.importe <= 0 || f.tipo === 'salida' && r.importe >= 0) return false;
    return !q || norm([r.titulo,r.concepto,r.cuenta,r.categoria,r.fecha,r.hora].join(' ')).includes(q);
  });
}
const bloque = () => ({entradas:0, salidas:0, n:0});
function sumar(acum, cents) {
  if (cents > 0) acum.entradas += cents;
  if (cents < 0) acum.salidas -= cents;
  acum.n++;
}
export function totalesFlujo(L, { incluirEfectivo = true } = {}) {
  const R = {};
  for (const r of L) {
    if (!['empresa','personal'].includes(r.ambito) || r.pendiente || !r.moneda) continue;
    if (r.origen !== 'banco' && !(incluirEfectivo && r.origen === 'manual' && efectivo(r))) continue;
    const t = R[r.moneda] ||= {general:bloque(), personal:bloque(), empresa:bloque(), publicidad:bloque()};
    const cents = Math.round(r.importe * 100);
    sumar(t.general, cents);
    sumar(t[r.ambito], cents);
    if (r.ambito === 'empresa' && r.ads && cents < 0) sumar(t.publicidad, cents);
  }
  return R;
}
export function totalesBanco(L) {
  return Object.fromEntries(Object.entries(totalesFlujo(L,{incluirEfectivo:false})).map(([m,t]) =>
    [m,{entradas:t.general.entradas,salidas:t.general.salidas,publicidad:t.publicidad.salidas}]));
}
export function totalesAhorro(L) {
  const t = {apartado:0, retiro:0};
  for (const r of L) {
    if (r.ambito !== 'ahorro' || r.pendiente) continue;
    const cents = Math.round(r.importe * 100);
    if (cents > 0) t.apartado += cents;
    if (cents < 0) t.retiro -= cents;
  }
  return {...t, neto:t.apartado-t.retiro};
}
