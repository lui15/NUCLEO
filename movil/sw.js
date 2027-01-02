// Núcleo Voz · service worker: guarda la app para abrir rápido y muestra los avisos.
importScripts('./clase-aviso.js');
const CACHE = 'nucleo-v52';
const APP = ['./', 'index.html', 'estilo.css?v=5','nucleo.css?v=45','midnight.css?v=10','noca-ui.css?v=47','agente.png','icono-192.png','app.js?v=97', 'icono.svg', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(APP)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // los datos van siempre en directo
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { d = { titulo: 'Tramo', cuerpo: e.data?.text() || '' }; }
  const tipo = self.claseAvisoTramo(d), pide = tipo === 'decision';
  const prefijo = pide ? 'Agente · Necesita tu respuesta' : tipo ? 'Agente · Mensaje' : 'Tramo';
  const icon = tipo ? 'agente.png' : 'icono-192.png';
  e.waitUntil(self.registration.showNotification(prefijo + (d.titulo && d.titulo!==prefijo ? ' · '+d.titulo : ''), {
    body:d.cuerpo || '', tag:d.etiqueta && d.etiqueta!=='nucleo' ? (tipo||'tramo')+'-'+d.etiqueta : undefined,
    icon, badge:icon, vibrate:pide?[180,120,240]:[90], data:{url:d.url || (pide?'./#propuestas':tipo?'./#avisos':'./#notificaciones')}
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || './#avisos';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
