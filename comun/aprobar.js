// Aprobar una propuesta de un agente: lo mismo en el panel y en el móvil (R7, 3-12-2026).
// Un solo encargo por aprobación. Los agentes ya no se encienden solos: el encargo queda
// apuntado y lo hace el agente cuando Luis abre su chat en Claude.

const WEB_NOMBRE = { armamuebles: 'ArmaMuebles', obralocal: 'ObraLocal Madrid', mudanzas360: 'Mudanzas360', todas: 'Las 3 webs' };
export const claveAgente = (nombre) => String(nombre || 'director').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim() || 'director';

// Devuelve { encargo, quien, estado } o lanza el error de Supabase.
export async function aprobarPropuesta(sb, o) {
  const ahora = new Date().toISOString();
  const web = o.web && WEB_NOMBRE[o.web];
  const quien = web ? 'desarrollo' : claveAgente(o.agente);
  const texto = web
    ? `Luis ha APROBADO la propuesta «${o.titulo}» (id ${o.id}) de ${o.agente} para ${web}. Qué hay que hacer: ${o.accion || ''}\nContexto: ${(o.descripcion || '').slice(0, 1200)}\nPrepáralo en una rama siguiendo «Cambios en las webs» de tus instrucciones. NO publiques: al terminar deja la propuesta en para_subir con rama y preparado. Si falta un dato real de Luis, pregúntaselo con un aviso y no lo inventes.`
    : `Luis ha APROBADO tu propuesta «${o.titulo}» (id ${o.id}). Qué hay que hacer: ${o.accion || ''}. Si hay que tocar código, encárgaselo a desarrollo; si hay que publicar, gastar o escribir a clientes, prepáralo y pide el visto bueno final.`;
  // Si ya hay un encargo abierto para esta propuesta (doble clic, o aprobada desde el otro aparato), no se crea otro.
  const { data: ya } = await sb.from('cos_encargos').select('*').eq('agente', quien).in('estado', ['pendiente', 'en_curso', 'esperando_aprobacion']).ilike('texto', `%(id ${o.id})%`).limit(1);
  let encargo = ya?.[0];
  if (!encargo) {
    const r = await sb.from('cos_encargos').insert({ agente: quien, texto: texto.slice(0, 3990), origen: 'sistema', titulo: `Aprobada: ${o.titulo}`.slice(0, 200) }).select().single();
    if (r.error) throw r.error;
    encargo = r.data;
  }
  const estado = 'aprobada'; // (4-12) pasa a «Aceptada»; el agente la pone en en_ejecucion al empezar
  const { error } = await sb.from('cos_oportunidades').update({ estado, decidida_at: ahora, updated_at: ahora }).eq('id', o.id);
  if (error) throw error;
  return { encargo, quien, estado };
}

// «Subir a la web» de una propuesta lista (para_subir): queda en «publicando» y apuntado para Desarrollo (mismo texto que el panel).
export async function pedirSubida(sb, o, desde = 'botón del panel') {
  const ahora = new Date().toISOString();
  const web = WEB_NOMBRE[o.web] || 'la web';
  const { error } = await sb.from('cos_oportunidades').update({ estado: 'publicando', decidida_at: ahora, updated_at: ahora }).eq('id', o.id);
  if (error) throw error;
  const texto = `Luis ha dicho SÚBELO (${new Date().toLocaleString('es-ES')}, ${desde}) a la propuesta «${o.titulo}» (id ${o.id}). Publica la rama ${o.rama || '(mira la propuesta)'} en ${web} siguiendo «Cambios en las webs» de tus instrucciones, compruébalo en directo y deja la propuesta en publicada con commit y url_publicada.`;
  const r = await sb.from('cos_encargos').insert({ agente: 'desarrollo', texto: texto.slice(0, 3990), origen: 'sistema', titulo: `Subir: ${o.titulo}`.slice(0, 200) }).select().single();
  if (r.error) throw r.error;
  return r.data;
}

export const nombreAgente = (clave) => ({ seo: 'SEO', auditoria: 'Auditoría', investigacion: 'Investigación', diseno: 'Diseño' })[clave] || (clave.charAt(0).toUpperCase() + clave.slice(1));
