// Núcleo Voz · service worker: guarda la app para abrir rápido y muestra los avisos.
const CACHE = 'nucleo-v1';
const APP = ['./', 'index.html', 'estilo.css?v=1', 'app.js?v=1', 'icono.svg', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(APP)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // los datos van siempre en directo
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { d = { titulo: 'Núcleo', cuerpo: e.data?.text() || '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Núcleo', { body: d.cuerpo || '', tag: d.etiqueta || 'nucleo', icon: 'icono-192.png', badge: 'icono-192.png', data: { url: d.url || './#avisos' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || './#avisos';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
