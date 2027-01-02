globalThis.claseAvisoTramo = n => {
  const d = n.data || {};
  const flags = [n.type,d.type,d.tabla,n.etiqueta,d.ruta,n.ruta,n.url?.split('#')[1]].filter(Boolean).join(' ').toLowerCase();
  const decision = /propuesta|#?decides|por-mejorar|(?:agente|noca)[_-](?:decision|pregunta)/.test(flags);
  if(!decision && !n.agente && !d.agente && !/agente|noca|observaciones|te-informan|cos_avisos/.test(flags)) return '';
  return decision || [n,d].some(x=>[x.requiere_respuesta,x.requires_response].some(v=>/^(true|1)$/i.test(String(v)))) ? 'decision':'mensaje';
};
