// El historial distingue jornadas, días libres y lecturas iniciales; importes en céntimos.
export const UMBRAL=410000, PORCENTAJE=0.5;
export const cents=x=>{if(x===null||x===undefined||String(x).trim()==='')return null;const v=Number(String(x).replace(',','.'));return Number.isFinite(v)&&v>=0&&v<=999999?Math.round(v*100):null};
export function diferencia(anterior,actual){if(!Number.isSafeInteger(anterior)||!Number.isSafeInteger(actual)||anterior<0||actual<0)return null;if(actual<anterior)throw Error('El acumulado ha bajado. Comprueba si cambió el periodo o hubo un ajuste.');return actual-anterior}
export const estado=x=>x.datos?.estado||(x.fin?'anterior':'abierta');
export const fechaFila=x=>x.datos?.dia||String(x.inicio||'').slice(0,10);
export const esUber=x=>x.tipo==='uber';
export function ultimoAcumulado(L,dia=null){return L.filter(x=>esUber(x)&&['cerrada','base'].includes(estado(x))&&(!dia||(fechaFila(x)<dia || (estado(x)==='base'&&fechaFila(x)===dia)))).sort((a,b)=>fechaFila(b).localeCompare(fechaFila(a))||String(b.fin).localeCompare(String(a.fin)))[0]||null;}
export function resumenUber(L,mes,base=null){
 const filas=L.filter(x=>esUber(x)&&fechaFila(x).startsWith(mes)), jornadas=filas.filter(x=>estado(x)==='cerrada'), libres=filas.filter(x=>estado(x)==='libre'), lecturas=filas.filter(x=>estado(x)==='base'&&x.datos?.contabilizarMes);
 const ini=lecturas.sort((a,b)=>fechaFila(a).localeCompare(fechaFila(b)))[0];
 const u=jornadas.reduce((s,x)=>s+(Number.isSafeInteger(x.datos.uber)?x.datos.uber:0),ini?.datos?.contabilizarMes?ini.datos.uberActual:0);
 const c=jornadas.reduce((s,x)=>s+(Number.isSafeInteger(x.datos.cabify)?x.datos.cabify:0),ini?.datos?.contabilizarMes?ini.datos.cabifyActual:0);
 const total=u+c,extra=Math.round(Math.max(0,total-UMBRAL)*PORCENTAJE);
 const minutos=jornadas.reduce((s,x)=>s+Math.max(0,(new Date(x.fin)-new Date(x.inicio))/60000),0);
 return {u,c,total,extra,falta:Math.max(0,UMBRAL-total),jornadas:jornadas.length,libres:libres.length,minutos,base,nomina:base===null?null:base+extra,objetivo:total>=UMBRAL,parcial:!ini&&jornadas.length>0&&fechaFila(jornadas.slice().sort((a,b)=>fechaFila(a).localeCompare(fechaFila(b)))[0]).slice(8)!=='01'};
}
