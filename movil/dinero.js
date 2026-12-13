import { esc, mesAct, mesLabel, N, leerDineroMes } from './datos.js';
import { construirDinero, filtrarDinero, totalesFlujo, totalesAhorro } from './dinero-modelo.js?v=2';

const modos = {
  general:{titulo:'Finanzas generales', sub:'Entradas y salidas de Personal y Empresa en un solo sitio. Publicidad va dentro de Empresa.'},
  personal:{titulo:'Mi dinero', sub:'Tus ingresos, gastos personales y ahorro.'},
  empresa:{titulo:'Dinero de empresa', sub:'Consulta lo que entra y sale, quién cobró y el gasto de publicidad.'},
};
const ambitos = {general:'Todo',empresa:'Empresa',personal:'Personal',publicidad:'Publicidad',revisar:'Por revisar',traspaso:'Traspasos',ahorro:'Ahorro',excluido:'Excluidos'};
const nombresOrigen = {banco:'Extracto bancario',manual:'Apuntes manuales',empresa:'Gastos de Tramo',equipo:'Pagos al equipo'};
const modosVista = {general:['general','personal','empresa','publicidad','revisar','traspaso','ahorro','excluido'],personal:['personal','ahorro'],empresa:['empresa','publicidad']};
const estados = Object.fromEntries(Object.keys(modos).map(m => [m,{mes:mesAct(),ambito:m,vista:'resumen',q:'',tipo:'',origen:'',cuenta:'',limite:25}]));
let legado = false;
let iniciado = false;
const cache = new Map();
const mount = () => document.getElementById('dinero-nuevo');
const fecha = f => /^\d{4}-\d{2}-\d{2}$/.test(f || '') ? new Date(f+'T12:00:00').toLocaleDateString('es-ES',{dateStyle:'medium'}) : 'Fecha no registrada';
const importe = (v,m) => m ? new Intl.NumberFormat('es-ES',{style:'currency',currency:m}).format(v) : new Intl.NumberFormat('es-ES',{minimumFractionDigits:2}).format(v)+' (sin moneda confirmada)';
const btn = (key,id,label,on) => `<button type="button" data-fin-${key}="${esc(id)}" aria-pressed="${on}">${esc(label)}</button>`;
const opt = (v,t,on) => `<option value="${esc(v)}"${on===v?' selected':''}>${esc(t)}</option>`;
const hueco = t => t ? `<p class="fin-estado">${esc(t)}</p>` : '';
const dato = (t,v) => v ? `<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>` : '';
const brutos = r => [
  r.origen === 'equipo' ? 'La cuenta y el trabajo no figuran en este registro.' : '',
  r.origen === 'banco' ? 'Fecha del extracto; no es la hora de compra ni confirma el destino del dinero.' : '',
  r.origen === 'empresa' ? 'Gasto registrado en Tramo; no se suma al extracto.' : '',
  r.origen === 'manual' && r.ambito !== 'ahorro' && r.cuenta !== 'Efectivo' ? 'Apunte sin confirmar en el banco; no se suma al extracto.' : '',
  r.pendiente ? 'Pendiente, aún no confirmado.' : '',
  r.sugerencia ? 'Parece publicidad. No cuenta en el total hasta clasificarlo como Empresa.' : ''
].filter(Boolean).join(' ');
function fila(r) {
  const sub = [fecha(r.fecha),r.hora ? r.hora.slice(0,5) : '',r.cuenta].filter(Boolean).join(' · ');
  return `<details class="fin-fila" data-fin-id="${esc(r.id)}"><summary><span><b>${esc(r.titulo)}</b><small>${esc(sub)}</small><small class="fin-etiqueta">${esc(r.categoria)}${r.enlaces?.length?' · Enlazado con apunte':''}${r.sugerencia?' · Posible publicidad':''}${r.pendiente?' · Pendiente':''}</small></span><strong class="${r.importe < 0?'fin-sale':'fin-entra'}">${esc(importe(r.importe,r.moneda))}</strong></summary>
  <div class="fin-det"><dl>${dato('Fuente',nombresOrigen[r.origen])}${dato('Ámbito',ambitos[r.ambito])}${dato('Concepto original',r.concepto)}${dato('Fecha',fecha(r.fecha))}${dato('Hora',r.hora?.slice(0,5) || (r.origen==='equipo'?'No registrada':''))}${dato('Cuenta',r.cuenta)}${dato('Importe',importe(r.importe,r.moneda))}</dl>${hueco(brutos(r))}</div></details>`;
}
const msg = (x,k) => x?.errores?.[k] ? hueco('No pude leer '+nombresOrigen[k].toLowerCase()+'. El dato no es cero.') : '';
const cifra = (t,n,m) => `<div><span>${esc(t)}</span><strong>${esc(importe(n/100,m))}</strong></div>`;
const metricas = (t,m,{neto=true,ads=null} = {}) => `<div class="fin-metricas">${cifra('Entradas',t.entradas,m)}${cifra('Salidas',t.salidas,m)}${neto?cifra('Flujo neto',t.entradas-t.salidas,m):''}${ads!==null?`<button type="button" data-fin-amb="publicidad"><span>De esas salidas, publicidad</span><strong>${esc(importe(ads/100,m))}</strong></button>`:''}</div>`;
function resumen(L, data, estado) {
  const modo=estado.modo, ambito=estado.ambito;
  const T=Object.entries(totalesFlujo(L)).filter(([,t]) => t[ambito]?.n);
  const scope=filtrarDinero(L,{ambito});
  const fuera=scope.filter(r=>r.origen==='empresa'||r.origen==='equipo'||r.origen==='manual'&&(r.cuenta!=='Efectivo'||r.pendiente)).length;
  const sinMoneda=scope.filter(r=>r.origen==='banco'&&!r.moneda&&!r.pendiente).length;
  const incompleto=!!(data.errores.banco||data.errores.manual);
  return `<div class="fin-bloque"><h2>${ambito==='general'?'Entradas y salidas del mes':ambitos[ambito]+' · Entradas y salidas'}</h2>
  <p>${esc(mesLabel(estado.mes))} · Banco clasificado y efectivo confirmado. No es el saldo de tus cuentas ni el beneficio.</p>
  ${incompleto?hueco('Resumen parcial: falta al menos una fuente de movimientos.'):''}
  ${T.length?T.map(([m,t])=>`<h3>${esc(m)}</h3>${metricas(t[ambito],m,{ads:ambito==='empresa'?t.publicidad.salidas:null})}${ambito==='general'?`<details class="fin-fila" open><summary><span><b>Desglose en ${esc(m)}</b><small>La publicidad ya está en las salidas de Empresa.</small></span></summary><div class="fin-det"><h3>Personal</h3>${metricas(t.personal,m,{neto:false})}<h3>Empresa</h3>${metricas(t.empresa,m,{neto:false,ads:t.publicidad.salidas})}</div></details>`:''}`).join(''):hueco(incompleto?'Sin cifras verificadas para este mes.':'No hay movimientos confirmados en este ámbito para el mes.')}
   ${ambito==='general'?tarjetaAhorro(L,data):''}
   ${fuera?hueco(`${fuera} ${fuera===1?'registro no entra':'registros no entran'} en el total: pendientes, apuntes sin conciliación o registros operativos. Están en Movimientos.`):''}
  ${sinMoneda?hueco(`${sinMoneda} ${sinMoneda===1?'movimiento no tiene':'movimientos no tienen'} moneda confirmada; se muestran en Movimientos sin sumarlos.`):''}
  ${(modo==='personal'?['banco','manual']:Object.keys(nombresOrigen)).map(k=>msg(data,k)).join('')}
  <button class="fin-accion" type="button" data-fin-vista="movimientos">${modo==='personal'?'Mis movimientos':'Ver movimientos'}</button>
  </div>`;
}
function tarjetaAhorro(L,data) {
  if(data.errores.manual) return hueco('No pude verificar el ahorro de este mes.');
  const t = totalesAhorro(L);
  return `<section class="fin-hucha" aria-label="Ahorro del mes"><h3>Ahorro del mes</h3>
  <div class="fin-metricas"><div><span>Apartado</span><strong>${esc(importe(t.apartado/100,'EUR'))}</strong></div><div><span>Retirado</span><strong>${esc(importe(t.retiro/100,'EUR'))}</strong></div><div><span>Ahorro neto</span><strong>${esc(importe(t.neto/100,'EUR'))}</strong></div></div>
  <p>Movimientos de la hucha: no se vuelven a sumar como ingresos ni gastos.</p></section>`;
}
function ahorro(L,data,estado) {
  const base=filtrarDinero(L,{ambito:'ahorro'});
  const t=totalesAhorro(base);
  return `<div class="fin-bloque"><h2>Ahorro del mes</h2><p>Los apartados y retiros de la hucha no cuentan como ingresos ni gastos y no se suman al saldo del banco.</p>
  ${msg(data,'manual') || (base.some(r=>!r.pendiente)?`<div class="fin-metricas">${cifra('Apartado',t.apartado,'EUR')}${cifra('Retirado',t.retiro,'EUR')}${cifra('Apartado neto',t.neto,'EUR')}</div>`:hueco('No hay apartados ni retiros confirmados en este mes.'))}
  ${base.slice(0,estado.limite).map(fila).join('')}
  ${base.length>estado.limite?'<button type="button" class="fin-accion" data-fin-mas>Ver 25 más</button>':''}</div>`;
}
function lista(L,data,estado) {
  const base = filtrarDinero(L,{ambito:estado.ambito});
  const pagos = estado.vista === 'pagos';
  const aplicados = pagos ? base.filter(r=>r.origen==='equipo') : filtrarDinero(L,estado);
  const origenes = estado.modo === 'personal' ? ['banco','manual'] : Object.keys(nombresOrigen);
  const cuentas = new Map(base.filter(r=>r.cuentaId).map(r=>[r.cuentaId,r.cuenta]));
  const opcionesCuenta = [...cuentas].map(([id,t],i,a)=>[id,a.some(([id2,v])=>id2!==id&&v===t)? t+' · cuenta '+(i+1):t]);
  const grupoActivo = estado.cuenta.startsWith('nombre:') ? estado.cuenta.slice(7) : '';
  if (grupoActivo) opcionesCuenta.unshift([estado.cuenta, grupoActivo + ' (todas sus cuentas)']);
  const titulo = pagos ? 'Pagos al equipo' : estado.ambito==='publicidad' ? 'Publicidad de empresa' : estado.modo==='personal' ? 'Mis movimientos' : estado.ambito==='general'?'Movimientos del mes':'Movimientos · '+ambitos[estado.ambito];
  const aviso = pagos
    ? 'Se muestra fecha y hora cuando están registradas. Estos pagos no se suman otra vez al banco.'
    : estado.ambito==='revisar' ? 'Falta clasificar estos registros. No están incluidos en las cifras de Empresa ni de Personal.'
    : estado.ambito==='traspaso' ? 'No cuentan como ingreso ni como gasto. Un mismo traslado puede tener una salida y una entrada.'
    : estado.ambito==='excluido' ? 'Marcados para ignorar en el banco. Se conservan aquí para consulta.'
    : estado.ambito==='publicidad' ? 'Cargos clasificados como publicidad de Empresa. Se distingue el extracto de los registros internos.'
    : 'Los movimientos muestran su fuente; los registros internos y pendientes no se suman otra vez al banco.';
  const visibles = aplicados.slice(0,estado.limite);
  return `<div class="fin-bloque"><h2>${esc(titulo)}</h2><p>${esc(aviso)}</p>${pagos?`<button type="button" class="fin-accion" data-fin-vista="movimientos">Volver a movimientos</button>`:`
  <form id="fin-busqueda" role="search"><label>Buscar por concepto o cuenta<input name="q" type="search" value="${esc(estado.q)}" placeholder="${estado.modo==='personal'?'Ej. nómina, comida':'Ej. Google Ads, nómina, combustible'}"></label><button class="fin-accion" type="submit">Buscar</button></form>
  <div class="fin-filtros"><label>Origen<select data-fin-filtro="origen">${opt('','Todos los orígenes',estado.origen)}${origenes.map(k=>opt(k,nombresOrigen[k],estado.origen)).join('')}</select></label>
  <label>Tipo<select data-fin-filtro="tipo">${opt('','Entradas y salidas',estado.tipo)}${opt('entrada','Entradas',estado.tipo)}${opt('salida','Salidas',estado.tipo)}</select></label>
  <label>Cuenta<select data-fin-filtro="cuenta">${opt('','Todas las cuentas',estado.cuenta)}${opcionesCuenta.map(([id,n])=>opt(id,n,estado.cuenta)).join('')}</select></label></div>`}
  ${(pagos?['equipo']:origenes).map(k=>msg(data,k)).join('')}
  <p class="fin-conteo" role="status">${visibles.length} de ${aplicados.length} registros visibles · ${esc(mesLabel(estado.mes))}</p>
  ${visibles.map(fila).join('') || hueco(pagos?'No aparecen pagos en los registros disponibles de este mes.':'No se encontraron movimientos con estos filtros.')}
  ${aplicados.length>estado.limite?'<button type="button" class="fin-accion" data-fin-mas>Ver 25 más</button>':''}
  ${estado.ambito === 'revisar'?'<a class="fin-accion" href="#banco">Abrir clasificación bancaria</a>':''}</div>`;
}
function pantalla(estado) {
  const modo=estado.modo, data=cache.get(estado.mes), listo=!!data&&!data.cargando;
  const L=listo?construirDinero(data,Object.fromEntries(N.profiles.map(x=>[x.id,x.full_name])),estado.mes):[];
  const pendientes=L.filter(x=>x.ambito==='revisar').length;
  const principal=['general','personal','empresa'].includes(estado.ambito);
  const grupos = modo==='general'
    ? `<div class="fin-selector" role="group" aria-label="Ámbito principal">${['general','personal','empresa'].map(k=>btn('amb',k,ambitos[k],estado.ambito===k||k==='empresa'&&estado.ambito==='publicidad')).join('')}</div>
       <div class="fin-atajos" role="group" aria-label="Grupos de movimientos">${['publicidad','revisar','ahorro','traspaso','excluido'].map(k=>btn('amb',k,k==='revisar'&&listo&&!data.errores.banco&&!data.errores.manual?`Por revisar · ${pendientes}`:ambitos[k],estado.ambito===k)).join('')}</div>`
    : modo==='empresa'?`<div class="fin-atajos" role="group" aria-label="Empresa">${btn('amb','empresa','Empresa',estado.ambito==='empresa')}${btn('amb','publicidad','Publicidad',estado.ambito==='publicidad')}</div>`
    : `<div class="fin-pest" role="group" aria-label="Mi dinero">${btn('vista','resumen','Mi mes',estado.ambito==='personal'&&estado.vista==='resumen')}${btn('vista','movimientos','Mis movimientos',estado.ambito==='personal'&&estado.vista==='movimientos')}${btn('amb','ahorro','Ahorro',estado.ambito==='ahorro')}</div>`;
  return `<header class="fin-cab">${modo==='general'?'<h1>Finanzas generales</h1>':modo==='empresa'?'<h2>Seguimiento de empresa</h2>':'<h2>Movimientos personales</h2>'}<p>${esc(modos[modo].sub)}</p></header>
  <div class="fin-bar"><label>Mes de los movimientos<input id="fin-mes" type="month" value="${esc(estado.mes)}" max="${mesAct()}"></label><button class="fin-accion" type="button" data-fin-actualizar>Actualizar</button></div>
  ${grupos}
  ${principal&&modo!=='personal'?`<div class="fin-pest" role="group" aria-label="Vista de Finanzas">${btn('vista','resumen',modo==='general'?'Mi mes':'Resumen',estado.vista==='resumen')}${btn('vista','movimientos',modo==='general'?'Mis movimientos':'Movimientos',estado.vista==='movimientos')}${estado.ambito==='empresa'?btn('vista','pagos','Pagos al equipo',estado.vista==='pagos'):''}</div>`:''}
  ${!listo?'<p class="fin-estado" role="status">Cargando movimientos del mes.</p>':estado.ambito==='ahorro'?ahorro(L,data,estado):principal&&estado.vista==='resumen'?resumen(L,data,estado):lista(L,data,estado)}
  <p class="fin-pie">La vista consulta los registros guardados. No mueve dinero ni reclasifica movimientos.</p>`;
}
function pintar() {
  const el=mount(); if(!el)return;
  const estado=estados[el.dataset.finModo]; if(!estado)return;
  const activo=document.activeElement, key=activo?.closest?.('#dinero-nuevo') ?
    ['amb','vista','filtro','actualizar','mas'].map(k=>['data-fin-'+k,activo.getAttribute('data-fin-'+k)]).find(([,v])=>v!==null) : null;
  const abiertos=new Set([...el.querySelectorAll('.fin-fila[data-fin-id][open]')].map(e=>e.dataset.finId));
  el.innerHTML=pantalla(estado);
  if(key) [...el.querySelectorAll('['+key[0]+']')].find(x=>x.getAttribute(key[0])===key[1])?.focus({preventScroll:true});
  if(abiertos.size) for(const d of el.querySelectorAll('.fin-fila[data-fin-id]')) if(abiertos.has(d.dataset.finId)) d.open=true;
}
function cargar(m, forzar=false) {
  const previo=cache.get(m);
  if(previo?.cargando || (previo && !forzar && Date.now()-previo.ts<60000)) return;
  cache.set(m,{cargando:true});
  const mostrar=()=>{const el=mount();if(el&&estados[el.dataset.finModo]?.mes===m)pintar();};
  leerDineroMes(m).then(data=>{
    cache.set(m,{...data,ts:Date.now()});
    if(cache.size>12) { const viejo=[...cache.keys()].find(k=>k!==m&&!cache.get(k).cargando); if(viejo)cache.delete(viejo); }
    mostrar();
  }).catch(()=>{
    cache.set(m,{errores:{banco:true,manual:true,empresa:true,equipo:true},ts:Date.now()});
    mostrar();
  });
}
function limpiar(estado) {Object.assign(estado,{q:'',tipo:'',origen:'',cuenta:'',limite:25});}
function legacyOpen() {return legado;}
function dineroHTML(modo = 'personal') {
  if(!Object.prototype.hasOwnProperty.call(modos,modo))modo='personal';
  const estado=estados[modo];
  queueMicrotask(()=>{if(mount()?.dataset.finModo===modo)cargar(estado.mes);});
  return `<section class="fin-movil" id="dinero-nuevo" data-fin-modo="${modo}">${pantalla(estado)}</section>`;
}
function abrirMovPersonal(cuenta) {
  const estado=estados.personal;
  const nombre=String(cuenta || '').trim();
  limpiar(estado);
  estado.ambito=nombre.toLowerCase()==='ahorro'?'ahorro':'personal';
  estado.vista='movimientos';
  if(nombre && estado.ambito==='personal') {
    const data=cache.get(estado.mes);
    const L=data&&!data.cargando?construirDinero(data,{},estado.mes):null;
    const filtro='nombre:'+nombre;
    if(!L||filtrarDinero(L,{ambito:'personal',cuenta:filtro}).length)estado.cuenta=filtro;
  }
  if(mount()?.dataset.finModo==='personal')pintar();
}
function iniciarDinero() {
  if(iniciado)return;iniciado=true;
  const estadoDe = x => estados[x?.closest?.('#dinero-nuevo')?.dataset.finModo];
  document.addEventListener('click', e=>{
    const b=e.target.closest?.('#dinero-nuevo button'), estado=estadoDe(b); if(!estado)return;
    const d=b.dataset;
    if(d.finAmb && modosVista[estado.modo].includes(d.finAmb)){estado.ambito=d.finAmb;estado.vista=['general','empresa','personal'].includes(d.finAmb)?'resumen':'movimientos';limpiar(estado);}
    else if(d.finVista){
      if(estado.modo==='personal')estado.ambito='personal';
      estado.vista=d.finVista;limpiar(estado);
    }
    else if('finMas' in d){estado.limite+=25;}
    else if('finActualizar' in d){cargar(estado.mes,true);}
    else return;
    pintar();
  });
  document.addEventListener('change',e=>{
    const x=e.target, estado=estadoDe(x);if(!estado)return;
    if(x.id==='fin-mes'){
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(x.value)||x.value>mesAct()){ x.value=estado.mes;return;}
      estado.mes=x.value;estado.limite=25;estado.cuenta='';cargar(estado.mes);pintar();
    } else if(['tipo','origen','cuenta'].includes(x.dataset.finFiltro)){
      estado[x.dataset.finFiltro]=x.value;estado.limite=25;pintar();
    }
  });
  document.addEventListener('submit',e=>{
    if(e.target.id!=='fin-busqueda')return;
    const estado=estadoDe(e.target);if(!estado)return;
    e.preventDefault();estado.q=new FormData(e.target).get('q')?.toString().trim()||'';estado.limite=25;pintar();
    mount()?.querySelector('input[type=search]')?.focus({preventScroll:true});
  });
  document.addEventListener('toggle', e=>{if(e.target.id==='fin-legado'&&e.target.isConnected)legado=e.target.open;},true);
}
// Solo para que cada render conozca su contexto sin depender del hash de navegación.
for (const [modo,estado] of Object.entries(estados))estado.modo=modo;

export { dineroHTML, legacyOpen, iniciarDinero, abrirMovPersonal };
