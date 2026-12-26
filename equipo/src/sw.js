// =====================================================================
// Service worker de Tramo (app web instalada).
// Solo se encarga de los avisos: los recibe aunque la app esté cerrada y,
// al tocarlos, abre la pantalla correspondiente.
// =====================================================================

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let msg = {};
  try {
    msg = event.data ? event.data.json() : {};
  } catch {
    msg = { title: "Tramo", body: event.data ? event.data.text() : "" };
  }

  const data = msg.data || {};
  event.waitUntil(
    self.registration.showNotification(msg.title || "Tramo", {
      body: msg.body || "",
      tag: msg.tag || data.notification_id || undefined,
      icon: "/assets/icon/icon-192.png",
      badge: "/assets/icon/icon-192.png",
      data,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const route = (event.notification.data && event.notification.data.route) || "/notificaciones";
  const url = new URL(route.startsWith("/") ? route : "/notificaciones", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if ("focus" in w) {
          w.navigate(url).catch(() => undefined);
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
