# Tramo en iPhone sin App Store (app web instalable)

Tramo se puede usar en iPhone sin App Store, sin Mac y sin pagar los 99 € de Apple.
Desde Safari se añade a la pantalla de inicio. A partir de ahí:

- tiene su propio icono y se abre a pantalla completa, sin la barra de Safari;
- entra directo con tu sesión, sin pedir contraseña ni huella;
- **recibe avisos** aunque esté cerrada: trabajos nuevos, cambios, recordatorio del día antes…

Requisito: **iOS 16.4 o superior** (Ajustes › General › Información › Versión de iOS).

---

## 1. Publicar la web (una vez)

El iPhone necesita una dirección `https://`. El proyecto ya está preparado para Netlify (`netlify.toml`):

1. Entra en <https://app.netlify.com> → **Add new site** → **Import from Git** → GitHub → `lui15/tramo`.
2. Rama `main`. Netlify lee el resto del `netlify.toml` (compila con `ng build` y publica `www/browser`).
3. Al terminar te da una dirección tipo `https://tramo-xxxx.netlify.app`. Puedes cambiarla en **Site configuration → Change site name**.

Cada vez que se sube algo a `main`, la web se actualiza sola.

## 2. Instalarla en cada iPhone

1. Abre la dirección en **Safari**. En Chrome no funciona: Apple solo permite instalar apps web desde Safari.
2. Inicia sesión con tu usuario.
3. Toca **Compartir** (el cuadrado con la flecha hacia arriba) → **Añadir a pantalla de inicio** → **Añadir**.
4. Cierra Safari y abre **Tramo desde el icono nuevo**.
5. En Inicio aparece la tarjeta **«Activa los avisos»** → **Activar** → **Permitir**.

Listo. El estado también se ve en **Ajustes › Contacto y avisos**.

> En Safari, sin instalar, Inicio muestra una tarjeta que explica estos pasos. Apple solo permite avisos cuando la app se abre desde el icono de la pantalla de inicio.

## 3. Android y ordenador

- **Android (Chrome):** se puede usar la APK o esta misma web. En Chrome: menú ⋮ → **Instalar aplicación**.
- **Ordenador (Chrome / Edge):** icono de instalar en la barra de direcciones. Los avisos se activan con la misma tarjeta.

## Cómo funciona por dentro

| Pieza | Dónde |
|---|---|
| Manifiesto (nombre, icono, pantalla completa) | `src/manifest.webmanifest` |
| Iconos (incluido el de iPhone, 180 px) | `src/assets/icon/` |
| Service worker: recibe el aviso y abre la pantalla al tocarlo | `src/sw.js` |
| Activar avisos y guardar la suscripción (`device_tokens`, plataforma `web`) | `src/app/services/web-push.service.ts` |
| Tarjeta «Instala Tramo» / «Activa los avisos» | `src/app/components/web-push-card.component.ts` |
| Envío (Web Push estándar, cifrado y firmado con VAPID) | `supabase/functions/_shared/webpush.ts` + `send-push` |
| Clave privada VAPID | Vault de Supabase, `tramo_vapid_private` (nunca en el código) |

## Problemas frecuentes

| Qué pasa | Solución |
|---|---|
| No sale «Añadir a pantalla de inicio» | Ábrela en **Safari**, no en Chrome ni dentro de WhatsApp |
| No aparece el botón «Activar» | Ábrela desde el icono de inicio, no desde Safari, y comprueba que tienes iOS 16.4 o superior |
| Pulsé «No permitir» | iPhone: Ajustes › Notificaciones › Tramo › Permitir notificaciones |
| Dejan de llegar avisos | Abre Tramo una vez desde el icono: la suscripción se renueva sola |
