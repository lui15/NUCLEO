// Borrador de contacto a partir de los datos enviados por el cliente; nunca envía mensajes.
const clean=x=>typeof x==='string'?x.trim():'';
const value=(...a)=>a.map(clean).find(Boolean)||'';
const has=x=>!!clean(x)&&!/^(?:no (?:lo )?s[eé]|pendiente|por confirmar|sin especificar|no indicado)$/i.test(clean(x));
const exact=x=>has(x)&&/\d/.test(x);
export function solicitudDatos(r){
 const d=r.details&&typeof r.details==='object'?r.details:{},mudanza=r.source==='mudanzas360'||/mudanza|porte|transport/i.test(r.service||'');
 const origen=value(d.origen,d.recogida),destino=value(d.destino,d.entrega),fecha=value(d.fecha,d.cuando);
 const acceso=(planta,ascensor)=>[has(planta)?'Planta '+planta:'',has(ascensor)?ascensor:''].filter(Boolean).join(' · ');
 const ao=acceso(d.plantaOrigen,d.ascensorOrigen),ad=acceso(d.plantaDestino,d.ascensorDestino);
 const faltan=[];
 if(mudanza){
  if(!exact(origen))faltan.push('Dirección de recogida');
  if(!exact(destino))faltan.push('Dirección de entrega');
  if(!has(d.plantaOrigen)||!has(d.ascensorOrigen)||!has(d.plantaDestino)||!has(d.ascensorDestino))faltan.push('Pisos y ascensores');
  if(!has(d.fecha)&&!has(d.cuando)||/flexible|sin fecha|por confirmar/i.test(fecha))faltan.push('Fecha');
  faltan.push('Fotos o vídeo / lista de enseres');
 }
 const fotos=Array.isArray(d.fotos)?d.fotos.length:0;
 return {mudanza,origen,destino,fecha,ao,ad,tamano:value(d.tamano),extras:Array.isArray(d.extras)?d.extras.filter(x=>has(x)).join(', '):'',notas:value(d.notas),faltan,fotos};
}
export function solicitudMensaje(r,web='nuestra web'){
 const d=r.details||{},a=solicitudDatos(r),nom=clean(r.name).split(/\s+/)[0],saludo=nom?'Hola '+nom+',':'Hola,';
 const servicio=clean(r.service)||'servicio';
 if(a.mudanza){
  const pedidos=[];
  if(!exact(a.origen)&&!exact(a.destino))pedidos.push('Las direcciones completas de recogida y entrega.');
  else if(!exact(a.origen))pedidos.push('La dirección completa de recogida.');
  else if(!exact(a.destino))pedidos.push('La dirección completa de entrega.');
  const acc=[];
  if(!has(d.plantaOrigen)||!has(d.ascensorOrigen))acc.push('recogida');
  if(!has(d.plantaDestino)||!has(d.ascensorDestino))acc.push('entrega');
  if(acc.length)pedidos.push('El piso y si hay ascensor en '+acc.join(' y ')+'.');
  if(a.faltan.includes('Fecha'))pedidos.push('El día aproximado de la mudanza.');
  pedidos.push('Fotos o un vídeo de los muebles y cajas que hay que trasladar. Si no tienes fotos, una lista detallada también me sirve.');
  return saludo+' soy Luis de '+web+'. Gracias por enviarme tu solicitud de '+servicio.toLowerCase()+'. Tengo los datos del formulario. Para poder darte un presupuesto ajustado, ¿me puedes enviar lo siguiente?\n\n'+pedidos.map(v=>'• '+v).join('\n')+'\n\nCon eso puedo valorar mejor el trabajo y darte el presupuesto. ¡Gracias!';
 }
 return saludo+' soy Luis de '+web+'. Gracias por enviarme tu solicitud de '+servicio.toLowerCase()+'. Para poder darte un presupuesto ajustado, ¿me puedes enviar fotos o un vídeo de lo que necesitas hacer y, si las tienes, las medidas? Cuéntame también cualquier detalle que no hayas puesto en el formulario. ¡Gracias!';
}
export function solicitudCanales(r){
 const ds=r.details||{},c=Array.isArray(ds.contactoPor)?ds.contactoPor.map(x=>String(x).toLowerCase()):null;
 const sinWa=/no tengo whatsapp/i.test(r.description||'');
 return {wa:!sinWa&&(!c?.length||c.includes('whatsapp')),tel:!c?.length||c.includes('llamada')||c.includes('telefono'),mail:!c?.length||c.includes('correo')||c.includes('email')};
}
