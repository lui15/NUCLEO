// Borrador manual: solo datos de cara al cliente. No abre ni envía WhatsApp por sí solo.
const limpio = (v) => String(v ?? '').trim();
const fechaISO = (v) => {
  const s = limpio(v);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  const d = new Date(s + 'T12:00:00Z');
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s ? s : '';
};
const zona = 'Europe/Madrid';
export function diaOperativo(instante = new Date(), siguiente = false) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('es-ES', { timeZone: zona, year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(instante).map(({type,value}) => [type,value]));
  const d = new Date(p.year + '-' + p.month + '-' + p.day + 'T12:00:00Z');
  if (siguiente) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
export function telefonoWhatsApp(valor) {
  const s = limpio(valor);
  if (!/^\+?[\d ()\u00a0.-]+$/.test(s)) return '';
  const d = s.replace(/\D/g, '');
  if (s.startsWith('+')) return /^[1-9]\d{7,14}$/.test(d) ? d : '';
  if (d.startsWith('00')) return /^[1-9]\d{7,14}$/.test(d.slice(2)) ? d.slice(2) : '';
  if (/^[6789]\d{8}$/.test(d)) return '34' + d;
  return /^34[6789]\d{8}$/.test(d) ? d : '';
}
export function enlaceWhatsApp(telefono, texto) {
  const t = telefonoWhatsApp(telefono);
  return t && limpio(texto) ? 'https://wa.me/' + t + '?text=' + encodeURIComponent(limpio(texto)) : '';
}
const interna = /(?:notas? (?:internas?|del equipo)|uso interno|encargad[oa]|trabajadores|participantes|reparto|sueldos?|n[oó]mina|comisi[oó]n|coste interno)\s*[:=]/iu;
function detalleCliente(valor) {
  return limpio(valor).split(/(?:notas? (?:internas?|del equipo)|uso interno)\s*[:=]/iu)[0].split(/\r?\n/).flatMap((linea) => {
    const p = linea.search(interna);
    if (p === 0 || linea.trimStart().search(interna) === 0) return [];
    const parte = (p < 0 ? linea : linea.slice(0, p)).trim();
    return /https?:\/\/|(?:\+34\s*)?(?:[6789][ .-]*)\d(?:[ .-]*\d){7}/iu.test(parte) ? [] : [parte];
  }).filter(Boolean).join('\n');
}
const oficios = { mudanza:'la mudanza', montaje:'el montaje', reforma:'la reforma' };
export function borradorConfirmacion(j, instante = new Date()) {
  const nombre = limpio(j.client_name).split(/\s+/)[0];
  const fecha = fechaISO(j.job_date);
  const hh = limpio(j.start_time).match(/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/)?.[0]?.slice(0,5);
  const mud = j.job_type === 'mudanza';
  const detalle = detalleCliente(j.details);
  const df = fecha ? new Intl.DateTimeFormat('es-ES',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(fecha + 'T12:00:00Z')) : '';
  const cuando = fecha && fecha === diaOperativo(instante, true) ? ' de mañana' : '';
  const filas = [
    df && '📅 Fecha: ' + df,
    hh && (mud ? '🕦 Hora de recogida: ' : '🕦 Hora: ') + hh,
    mud && limpio(j.pickup_point) && '📍 Recogida: ' + limpio(j.pickup_point),
    mud && limpio(j.dropoff_point) && '🏁 Entrega: ' + limpio(j.dropoff_point),
    !mud && limpio(j.work_point) && '📍 Dirección: ' + limpio(j.work_point),
    detalle && (mud ? '📦 Qué vamos a transportar:\n' : '📝 Qué vamos a hacer:\n') + detalle
  ].filter(Boolean);
  return [
    (nombre ? 'Hola, ' + nombre : 'Hola') + ' 😊 Te escribo para confirmar ' + (oficios[j.job_type] || 'el trabajo') + cuando + '.',
    ...filas,
    '¿Me confirmas que te va bien así? Si necesitas cambiar la hora o hay algún detalle que debamos tener en cuenta, dímelo por aquí.'
  ].join('\n\n');
}
export function avisosTrabajo(jobs, ahora = new Date()) {
  const hoy = diaOperativo(ahora), manana = diaOperativo(ahora, true);
  return jobs.flatMap(j => {
    if (!j.id || !['pendiente','confirmado'].includes(j.status) || fechaISO(j.job_date) < hoy) return [];
    const ant = +ahora - Date.parse(j.created_at);
    const nuevo = ant >= 0 && ant < 86400000;
    return nuevo || j.job_date === manana ? [{ j, nuevo, manana: j.job_date === manana }] : [];
  }).sort((a,b) => Number(b.manana) - Number(a.manana) || a.j.job_date.localeCompare(b.j.job_date) || limpio(a.j.start_time).localeCompare(limpio(b.j.start_time)));
}
