// Bandeja «Para ti» de Agentes: lo mismo en el panel y en el móvil (rediseño de Diseño, 4-12-2026).
// Una sola cuenta: pendientes = cosas nuevas (sin abrir) + propuestas sin decidir.
// Estados iguales para todo: nuevo (sin abrir) → visto (al abrirlo) → hecho (botón «Hecho»/decidir).

// Los 15 agentes de Núcleo, en el orden de la maqueta (foto, color y qué hacen en una línea).
export const AGENTES15 = [
  ['director', 'Director', '👔', '#7c5cff', 'Reparte el trabajo y te resume todo'],
  ['seo', 'SEO', '🔎', '#f59e0b', 'Cómo salen tus webs en Google'],
  ['marketing', 'Marketing', '📣', '#ff6a3d', 'Anuncios, reseñas y captar clientes'],
  ['finanzas', 'Finanzas', '💶', '#2a78d6', 'Ingresos, gastos y cuánto queda'],
  ['clientes', 'Clientes', '🤝', '#0d9488', 'Solicitudes y presupuestos'],
  ['competencia', 'Competencia', '🕵️', '#e11d48', 'Qué hacen los rivales'],
  ['desarrollo', 'Desarrollo', '🛠️', '#475569', 'Arreglos en Núcleo, Tramo y webs'],
  ['diseno', 'Diseño', '🎨', '#db2777', 'Cómo se ven y se usan las pantallas'],
  ['operaciones', 'Operaciones', '🏗️', '#16a34a', 'Trabajos, plazos y equipo'],
  ['agenda', 'Agenda', '📅', '#06b6d4', 'Fechas, vencimientos y cerebro'],
  ['estrategia', 'Estrategia', '♟️', '#a855f7', 'Oportunidades para crecer'],
  ['investigacion', 'Investigación', '🧭', '#c026d3', 'Busca datos y compara'],
  ['calidad', 'Calidad', '✅', '#65a30d', 'Revisa que los datos cuadren'],
  ['seguridad', 'Seguridad', '🔒', '#334155', 'Accesos y riesgos'],
  ['auditoria', 'Auditoría', '🔍', '#0284c7', 'Revisa a todo el equipo'],
].map(([k, n, i, c, d]) => ({ k, n, i, c, d }));
const POR_CLAVE = Object.fromEntries(AGENTES15.map((a) => [a.k, a]));
const sinAcentos = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
// «Marketing y Anuncios», «Investigación y Datos», «seo»… → ficha del agente (o Director si no se reconoce)
export function agenteDe(nombre) {
  const q = sinAcentos(nombre);
  return POR_CLAVE[q] || AGENTES15.find((a) => q && (sinAcentos(a.n) === q || q.startsWith(sinAcentos(a.n)) || q.startsWith(a.k))) || POR_CLAVE.director;
}

// Tipo de cada tarjeta: etiqueta, clase de color y qué es (una frase)
export const TIPO_AG = {
  prop: ['💡 Propuesta · espera tu sí', 'p-prop', 'Propuesta: quiere cambiar algo y necesita tu sí.'],
  subir: ['🚀 Lista · ¿la subo?', 'p-prop', 'Propuesta aprobada y preparada: falta tu sí para subirla a la web.'],
  marcha: ['🚀 En marcha', 'p-esp', 'Propuesta aprobada: el agente la hará cuando abras su chat en Claude.'],
  av: ['🔔 Aviso', 'p-av', 'Aviso: te cuenta algo que ha visto.'],
  urg: ['🔴 Aviso urgente', 'p-urg', 'Aviso urgente: conviene mirarlo hoy.'],
  inf: ['📄 Informe', 'p-inf', 'Informe: un análisis para leer con calma.'],
  resp: ['💬 Respuesta', 'p-resp', 'Respuesta: lo que te contestó a lo que le pediste.'],
  esp: ['⏳ Esperando en Claude', 'p-esp', 'Encargo tuyo: lo hará cuando abras su chat en Claude.'],
};
// Filtros de la lista (Todo · Propuestas · Avisos · Informes · Respuestas y encargos)
export const FILTROS_AG = [['todo', 'Todo'], ['prop', '💡 Propuestas'], ['av', '🔔 Avisos'], ['inf', '📄 Informes'], ['resp', '💬 Respuestas y encargos']];
export const enFiltro = (f, i) => f === 'todo' || !f || (f === 'prop' ? ['prop', 'subir', 'marcha'].includes(i.tipo) : f === 'av' ? ['av', 'urg'].includes(i.tipo) : f === 'resp' ? ['resp', 'esp'].includes(i.tipo) : i.tipo === f);

const DECIDIR = ['nueva', 'para_subir'], MARCHA = ['aprobada', 'en_ejecucion', 'publicando'], CERRADA = ['hecha', 'publicada', 'rechazada', 'descartada', 'cancelada', 'fallida'];
const ESPERA = ['pendiente', 'en_curso', 'esperando_aprobacion', 'cambios'];
const AGENTE_ORIGEN = ['agente'];
const HACE30 = () => new Date(Date.now() - 30 * 864e5).toISOString();

// Une propuestas, avisos, informes y encargos en una sola lista con el mismo formato:
// { k, tipo, tabla, id, agente (clave), titulo, texto, fecha, estado: 'nuevo'|'visto'|'hecho', x (fila original), ids (filas a marcar leídas) }
export function bandejaAgentes({ opps = [], avisos = [], informes = [], encargos = [] } = {}) {
  const d30 = HACE30(), L = [];
  for (const o of opps) {
    const f = o.decidida_at || o.updated_at || o.created_at;
    if (DECIDIR.includes(o.estado)) L.push({ k: `opp:${o.id}`, tipo: o.estado === 'para_subir' ? 'subir' : 'prop', tabla: 'cos_oportunidades', id: o.id, agente: agenteDe(o.web ? 'desarrollo' : o.agente).k, titulo: o.titulo, texto: o.descripcion || '', fecha: o.created_at, estado: 'nuevo', x: o });
    else if (MARCHA.includes(o.estado)) L.push({ k: `opp:${o.id}`, tipo: 'marcha', tabla: 'cos_oportunidades', id: o.id, agente: agenteDe(o.web ? 'desarrollo' : o.agente).k, titulo: o.titulo, texto: o.descripcion || '', fecha: f, estado: 'visto', x: o });
    else if (CERRADA.includes(o.estado) && f >= d30) L.push({ k: `opp:${o.id}`, tipo: 'prop', tabla: 'cos_oportunidades', id: o.id, agente: agenteDe(o.agente).k, titulo: o.titulo, texto: o.descripcion || '', fecha: f, estado: 'hecho', x: o });
  }
  for (const a of avisos) {
    if (a.archivado && a.created_at < d30) continue;
    L.push({ k: `av:${a.id}`, tipo: a.nivel === 'urgente' ? 'urg' : 'av', tabla: 'cos_avisos', id: a.id, agente: agenteDe(a.agente).k, titulo: a.titulo, texto: a.texto || '', fecha: a.created_at, estado: a.archivado ? 'hecho' : a.leido ? 'visto' : 'nuevo', x: a, ids: [a.id] });
  }
  for (const r of informes) {
    if (r.archivado && r.created_at < d30) continue;
    L.push({ k: `inf:${r.id}`, tipo: 'inf', tabla: 'cos_informes', id: r.id, agente: agenteDe(r.agente).k, titulo: r.titulo, texto: r.resumen || '', fecha: r.created_at, estado: r.archivado ? 'hecho' : r.leido ? 'visto' : 'nuevo', x: r, ids: [r.id] });
  }
  // Encargos: uno por conversación (el primero y sus seguimientos); solo los que pidió Luis o el sistema por él.
  const M = Object.fromEntries(encargos.map((e) => [e.id, e])), G = {};
  const raiz = (e) => { let x = e, n = 0; while (x?.padre_id && M[x.padre_id] && n++ < 12) x = M[x.padre_id]; return x; };
  for (const e of encargos) { const r = raiz(e); (G[r.id] ||= { r, items: [] }).items.push(e); }
  for (const { r, items } of Object.values(G)) {
    if (AGENTE_ORIGEN.includes(r.origen)) continue;
    items.sort((a, b) => a.created_at.localeCompare(b.created_at));
    const ult = items[items.length - 1], conResp = items.filter((x) => x.respuesta), sinLeer = conResp.filter((x) => !x.leido);
    const fecha = [...items].map((x) => x.terminado_at || x.updated_at || x.created_at).sort().pop();
    const cerrado = r.cerrada || ['rechazado', 'descartado'].includes(ult.estado) || (!conResp.length && !ESPERA.includes(ult.estado));
    if (cerrado && fecha < d30) continue;
    const tipo = conResp.length ? 'resp' : 'esp';
    L.push({ k: `enc:${r.id}`, tipo, tabla: 'cos_encargos', id: r.id, agente: agenteDe(ult.agente || r.agente).k, titulo: r.titulo || String(r.texto || '').slice(0, 90), texto: r.texto || '', respuesta: conResp.length ? conResp[conResp.length - 1].respuesta : '', fecha,
      estado: cerrado ? 'hecho' : sinLeer.length ? 'nuevo' : 'visto', x: r, items, ids: sinLeer.map((x) => x.id) });
  }
  return L;
}
// Los avisos ya no cuentan aquí: van solo a la campana (Luis, 4-12)
export const pendienteAg = (i) => i.estado === 'nuevo' && !['marcha', 'av', 'urg'].includes(i.tipo);
// Grupo de la lista: 0 espera tu sí · 1 nuevo · 2 visto sin terminar
export const grupoAg = (i) => (['prop', 'subir'].includes(i.tipo) && i.estado !== 'hecho' ? 0 : i.estado === 'nuevo' ? 1 : 2);
export const GRUPOS_AG = ['Espera tu sí', 'Nuevo', 'Visto, sin terminar'];
export const ordenAg = (a, b) => grupoAg(a) - grupoAg(b) || String(b.fecha).localeCompare(String(a.fecha));
// El número que sale en el menú, en Inicio y en el móvil
export const pendientesAgentes = (datos) => bandejaAgentes(datos).filter(pendienteAg);
// Rutas viejas de los avisos de la campana que llevan a Agentes (para marcarlas si el aviso no trae data.id)
export const RUTAS_AG = ['#agentes', '#observaciones', '#propuestas', '#por-mejorar', '#respuestas', '#pedidos', '#avisos-agentes', '#mejoras', '#torre'];
