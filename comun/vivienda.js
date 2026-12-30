// Todos los cálculos se hacen en céntimos. La cuota fija es la sexta persona.
const euros = n => (n/100).toLocaleString('es-ES',{style:'currency',currency:'EUR'});
const esc = s => String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const lista = ['Yo','Persona 2','Persona 3','Persona 4','Persona 5','Aportación fija'];
const claves = ['total','fija','alquiler','internet','otros'];
export function reparto(d) {
  const {total,fija,alquiler,internet,otros,personas}=d;
  const pagos=alquiler+internet+otros;
  if(personas.length!==6 || [...claves.map(k=>d[k]),...personas.flatMap(p=>[p.directo,p.recibido])].some(x=>!Number.isSafeInteger(x)||x<0||x>1e10)) throw Error('Revisa los importes.');
  if(total<=0||fija>total||pagos>total) throw Error('El total debe incluir todas las facturas y cubrir la aportación fija.');
  const resto=total-fija, base=Math.floor(resto/5);
  const filas=personas.map((p,i)=>{
    const cuota=i===5?fija:base+(i<resto%5?1:0);
    const directo=i?p.directo:pagos, recibido=i?p.recibido:0;
    const saldo=cuota-directo-recibido;
    return {...p,directo,recibido,cuota,saldo,estado:saldo<=0?'Completa':directo+recibido?'Parcial':'Pendiente'};
  });
  const sinAsignar=total-filas.reduce((s,p)=>s+p.directo,0);
  if(sinAsignar<0) throw Error('Las facturas asignadas superan el total. Comprueba si hay alguna repetida.');
  const recibido=filas.reduce((s,p)=>s+p.recibido,0);
  const parte=filas[0].cuota, objetivo=Math.max(0,pagos-parte);
  return {filas,parte,pagos,objetivo,recibido,sinAsignar,falta:Math.max(0,objetivo-recibido),exceso:Math.max(0,recibido-objetivo),poner:Math.max(0,parte-pagos)};
}
export function resumenCasa(d){
  const r=reparto(d);
  return {total:d.total/100,parte:r.parte/100,deben:r.objetivo/100,debenHerm:r.objetivo/100,herm:r.recibido/100,faltan:r.falta/100,n:r.filas.filter(p=>p.recibido).length,detalle:true};
}
// Solo ajustar recibos confirmados que todavía no estén incluidos en el último saldo bancario.
export function ajusteImagin(meses,ultimo){
  if(!ultimo?.created_at) return 0;
  let cents=0;
  for(const x of Object.values(meses||{})){
    const d=x.pagados?._vivienda;
    for(const k of ['alquiler','internet','otros']){
      if(d?.pagos?.[k] && Date.parse(d.pagos[k])>Date.parse(ultimo.created_at)) cents-=d[k];
    }
  }
  return cents/100;
}
export async function guardarVivienda(db,mes,d,anterior){
  const r=reparto(d);
  const tabla=()=>db.from('fin_meses');
  const {data:old,error}=await tabla().select('pagados').eq('mes',mes).maybeSingle();
  if(error) throw error;
  const conflicto=()=>Error('El mes ha cambiado en otro equipo. Recarga antes de guardar.');
  if((old?.pagados?._vivienda?.revision||'')!==(anterior?.revision||'')) throw conflicto();
  const pagados={...old?.pagados,casa:r.parte/100,_vivienda:{...d,revision:crypto.randomUUID()}};
  let q;
  if(!old) q=tabla().insert({mes,pagados});
  else {
    q=tabla().update({pagados}).eq('mes',mes);
    q=old.pagados==null?q.is('pagados',null):q.eq('pagados',JSON.stringify(old.pagados));
  }
  const out=await q.select('mes');
  if(out.error) throw out.error;
  if(!out.data?.length) throw conflicto();
}
const f=(label,id,v)=>`<label>${label}<input type="number" step="0.01" min="0" inputmode="decimal" name="${id}" value="${v==null?'':v/100}" placeholder="0,00"></label>`;
export function tarjetaCasa(m,d){
 const r=d&&reparto(d);
 return `<button type="button" data-vivienda="${m}" style="width:100%;display:flex;align-items:center;text-align:left;justify-content:space-between;padding:18px;border:1px solid #53633c;border-radius:18px;background:#17241e;color:#fff;gap:12px;margin:12px 0"><span><strong>Gastos de la casa</strong><small style="display:block;color:#cad3ce;margin-top:5px">${r?'Mi parte '+euros(r.parte)+' · Recibido '+euros(r.recibido):'Configurar reparto mensual'}</small></span><b style="color:#c6f432">${r?'Faltan '+euros(r.falta):'Abrir'} ›</b></button>`;
}
export function editarCasa(m,meses,guardar,refrescar){
 if(document.getElementById('hogar')) return;
 const old=meses[m]?.pagados?._vivienda;
 const d=old||{fija:20000,personas:lista.map(nombre=>({nombre}))};
 const box=document.createElement('dialog');
 box.id='hogar';
 const pago=(k,t)=>`<div>${f(t,k,d[k])}<label><input type="checkbox" name="p_${k}" ${d.pagos?.[k]?'checked':''}> Pagado desde Imagin y fuera del último extracto</label></div>`;
 box.innerHTML=`<style>
 #hogar{background:#101819;color:#edf4ee;border:1px solid #374643;border-radius:22px;width:min(94vw,670px);max-height:88dvh;margin:auto;padding:18px;overflow:auto;box-sizing:border-box;font:15px/1.45 system-ui;color-scheme:dark}
 #hogar::backdrop{background:#050a0ed9}#hogar *{box-sizing:border-box}
 #hogar header,#hogar .parH{display:flex;justify-content:space-between;align-items:center;gap:10px}
 #hogar .gridH{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 #hogar section{border-top:1px solid #324241;padding:13px 0}#hogar label,#hogar small{display:block;color:#becac9;font-size:13px}
 #hogar input:not([type=checkbox]){background:#1b282b;border:1px solid #435352;border-radius:10px;color:white;font:inherit;font-size:16px;padding:10px;width:100%;min-width:0;margin:5px 0}
 #hogar input[type=checkbox]{width:17px;height:17px;vertical-align:middle;accent-color:#c5f362}
 #hogar button{border:0;border-radius:12px;padding:11px 16px;background:#c5f362;color:#111;font-weight:700}
 #hogar output{background:#22372d;padding:14px;border-radius:14px;display:block;margin:12px 0}
 #hogar strong{color:#c5f362}#hogar [role=alert]{color:#ffb899}#hogar footer{position:sticky;bottom:-18px;background:#101819;padding:10px 0}
 </style><header><b>Gastos de la casa · ${m.slice(5)}/${m.slice(0,4)}</b><button type="button" aria-label="Cerrar">Cerrar</button></header>
 <form><p>Total del mes con todas las facturas incluidas. Se resta la aportación fija y se reparte el resto entre cinco.</p>
 <div class="gridH">${f('Total vivienda (€)','total',d.total)}${f('Aportación fija (€)','fija',d.fija)}</div>
 <h3>Mis facturas · Imagin</h3>
 <div class="gridH">${pago('alquiler','Alquiler (€)')}${pago('internet','Internet (€)')}${pago('otros','Otras facturas (€)')}</div>
 <small>Marca solo pagos nuevos. Si ya salen en el extracto, el banco ya los ha descontado.</small>
 <output aria-live="polite"></output>
 <h3>Aportaciones del mes</h3>
 <p>Indica lo recibido por persona en total, incluidos Bizum y transferencias del extracto. Los pagos directos son facturas que pagó esa persona. Estos totales no vuelven a mover el banco.</p>
 ${d.personas.map((p,i)=>`<section>${i?`<label>${i===5?'Persona con cuota fija':'Participante '+(i+1)}<input name="nombre${i}" value="${esc(p.nombre)}" maxlength="45" required></label><div class="gridH">${f('Me entregó (€)','recibido'+i,p.recibido)}${f('Pagó directamente (€)','directo'+i,p.directo)}</div>`:'<b>Luis · Mi parte</b>'}<div data-estado></div></section>`).join('')}
 <small>Al guardar se asigna solo tu cuota como gasto personal de este mes. Los céntimos sobrantes se reparten por orden. Si ya había un reparto, se sustituye.</small>
 <footer><div role="alert"></div><button style="width:100%" type="submit">Guardar reparto</button></footer></form>`;
 document.body.append(box);
 const form=box.querySelector('form'), out=box.querySelector('output'), error=box.querySelector('[role=alert]');
 const campo=k=>form.elements.namedItem(k);
 const leer=k=>{
   const el=campo(k);
   if(!el.validity.valid)throw Error('Usa importes positivos con dos decimales como máximo.');
   return Math.round(Number(el.value)*100);
 };
 function calcular(){
   const data={pagos:{},personas:lista.map((nombre,i)=>i?{nombre:campo('nombre'+i).value.trim(),directo:leer('directo'+i),recibido:leer('recibido'+i)}:{nombre,directo:0,recibido:0})};
   for(const k of claves)data[k]=leer(k);
   for(const k of ['alquiler','internet','otros'])if(campo('p_'+k).checked&&data[k])data.pagos[k]=old?.pagos?.[k]||new Date().toISOString();
   if(data.personas.some(x=>!x.nombre)||new Set(data.personas.map(x=>x.nombre.toLowerCase())).size!==6)throw Error('Pon un nombre distinto a cada persona.');
   const r=reparto(data);
   out.innerHTML=[['Mi parte',r.parte],['Mis facturas',r.pagos],['Necesito recibir',r.objetivo],['Ya recibido',r.recibido],['Pendiente de recibir',r.falta],['Recibido de más',r.exceso],['Aún debo aportar',r.poner],['Facturas sin asignar',r.sinAsignar]].map(([k,v],i)=>i>=5&&!v?'':`<div class="parH"><span>${k}</span><strong>${euros(v)}</strong></div>`).join('');
   box.querySelectorAll('[data-estado]').forEach((el,i)=>{
     const p=r.filas[i];
     el.textContent=euros(p.cuota)+' · '+p.estado+(p.saldo>0?' · Faltan '+euros(p.saldo):p.saldo<0&&i?' · A favor '+euros(-p.saldo):'');
   });
   return data;
 }
 function preview(){
   error.textContent='';
   try{return calcular()}catch(e){out.textContent=e.message;box.querySelectorAll('[data-estado]').forEach(el=>el.textContent='')}
 }
 form.oninput=preview;
 form.onsubmit=async e=>{
   e.preventDefault();
   const data=preview(), btn=form.querySelector('button');
   if(!data){error.textContent=out.textContent;return}
   if(btn.disabled)return;
   btn.disabled=true;
   try{await guardar(m,data,old);box.close();await refrescar()}
   catch(err){if(box.open)error.textContent=err.message;else alert('Se guardó. Recarga para ver los cambios.')}
   finally{btn.disabled=false}
 };
 box.querySelector('header button').onclick=()=>box.close();
 box.onclose=()=>box.remove();
 box.showModal();preview();
}

export function cuotaDeCasa(pag={}){
 if(!pag?._vivienda)return pag||{};
 return {...pag,casa:reparto(pag._vivienda).parte/100};
}
export function fijosConCasa(fijos,pag){
 if(!pag._vivienda)return fijos;
 const casa={...fijos.find(f=>f.id==='casa'),id:'casa',nombre:'Mi parte de la casa',monto:reparto(pag._vivienda).parte/100,banco:'Imagin'};
 return [...fijos.filter(f=>f.id!=='casa'),casa];
}
