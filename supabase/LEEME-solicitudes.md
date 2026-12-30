# Solicitudes de clientes sin pedir correo y contraseña

## Para Luis (lo que tienes que hacer tú)

Hoy Tramo te pide un segundo correo y contraseña para ver las solicitudes, porque están guardadas
en otra base de datos (la de GESTION-TRABAJO). Lo que está preparado es un «puente»: Tramo le pregunta
a Tramo, Tramo comprueba que eres tú, y Tramo va a buscar las solicitudes con una llave que solo
guarda él. Tú no vuelves a ver la pantalla de «Conectar las solicitudes».

Todo está preparado pero **apagado**: hasta que hagas estos pasos, Tramo funciona exactamente igual que ahora.

**Paso 1 · Copiar la llave de la base de solicitudes** (2 minutos)
1. Entra en supabase.com y abre el proyecto de **GESTION-TRABAJO** (el de las solicitudes).
2. Ve a *Project Settings* → *API Keys*.
3. Copia la clave **secreta** (pone `service_role` o empieza por `sb_secret_`). No la pegues en ningún
   chat ni documento: va solo en el paso 2.

**Paso 2 · Guardarla en Tramo como secreto** (2 minutos)
1. Abre el proyecto **Tramo** en supabase.com.
2. Ve a *Edge Functions* → *Secrets* → *Add new secret*.
3. Añade estos dos:
   - Nombre `SOL_URL` → valor `https://obdetimymgchgqnlxbew.supabase.co`
   - Nombre `SOL_SERVICE_KEY` → pega la clave secreta del paso 1.
4. Guarda.

**Paso 3 · Encender el puente**
Dile a Desarrollo «despliega la función de solicitudes y aplica el parche». Desarrollo publicará la
función en la base de datos y meterá el pequeño cambio en Tramo (panel y móvil). Hace falta tu «sí» expreso.

**Qué verás distinto:** en *Solicitudes* salen directamente las de las tres webs, sin pantalla de
correo y contraseña, en el ordenador y en el móvil. Desaparece el botón «Desconectar».

**Cómo se deshace:** basta con borrar el secreto `SOL_SERVICE_KEY` en Supabase. Tramo vuelve solo al
login de antes (no se pierde nada). La clave secreta da acceso total a esa base: si algún día crees
que alguien la ha visto, en GESTION-TRABAJO pulsa «regenerar» y vuelve a hacer el paso 2.

---

## Resumen técnico

**Archivos**
- `supabase/functions/solicitudes/index.ts` — Edge Function nueva (proyecto Tramo `cheyhtidyfthlgodzrhh`). NO desplegada.
- `supabase/parche-app-solicitudes.diff` — cambio en `app.js` (panel y panel dentro de la APK). NO aplicado.
- `supabase/parche-movil-solicitudes.diff` — cambio en `movil/datos.js` (pantallas propias del móvil). NO aplicado.

No se aplican ahora porque otro agente tiene cambios sin guardar en `app.js` y `movil/*`. Ambos parches
se han comprobado con `git apply --check` contra la copia de trabajo actual (11-12-2026) y aplican limpios.
Cuando el otro agente haga su commit: `git apply supabase/parche-app-solicitudes.diff supabase/parche-movil-solicitudes.diff`.
Si ya no aplican, los cambios son pocos y localizables (ver abajo).

**Función `solicitudes`**
- Autenticación: JWT de Tramo en `Authorization` → `auth.getUser` → exige `profiles.role = 'admin'`,
  `is_active` no falso, `deleted_at` nulo **y** fila en `fin_duenos` (mismo criterio que `anuncios`/`banco`).
  Hoy hay 1 perfil admin y es el mismo que está en `fin_duenos` (consulta de solo lectura, 11-12-2026).
- Secretos: `SOL_URL`, `SOL_SERVICE_KEY`. Si faltan → 503 `{ falta: true }` y la app usa el login antiguo.
- Acciones (POST JSON): `listar` → `{ ok, requests }` con las mismas columnas que leía la app
  (`id,source,name,phone,email,service,description,details,created_at,reviewed_at`, orden `created_at desc`);
  `revisar` `{ id, si }` → pone/quita `reviewed_at`; `borrar` `{ id }`. `id` se valida como UUID.
  Son exactamente las tres operaciones que hace hoy la app sobre `public.requests` (panel: listar, marcar
  revisada, borrar, y marcar revisada al crear un trabajo desde la solicitud; móvil: además desmarcar).
- CORS: `https://nucleopro.netlify.app`, `http://127.0.0.1:8770`, `http://localhost:8770`,
  `https://localhost` (APK Android: Capacitor con `androidScheme: "https"`, el panel embebido va en
  `https://localhost/panel/`), `capacitor://localhost` (por si hubiera iOS).
- Despliegue (cuando Luis lo apruebe): igual que `anuncios`, con verificación de JWT activada (por defecto).
  `supabase functions deploy solicitudes --project-ref cheyhtidyfthlgodzrhh` o con la herramienta MCP `deploy_edge_function`.
- Seguridad: la clave de servicio no sale nunca de la función; no hay acceso anónimo; no se abre RLS en
  ninguna base. Pendiente opcional: después de una semana funcionando, valorar quitar el login antiguo.

**Cambio en la app (interruptor `SOL_POR_FUNCION = true`)**
- `cargarSolicitudes()` (panel) / `cargarSol()` (móvil) prueban primero la función. Si responde `ok`,
  usan sus datos (`D.solVia = 'fn'`). Si falla por lo que sea (no desplegada, sin secretos, red), se marca
  `solFnNo` para esa carga y se sigue con el cliente `sol` y su login, igual que hoy.
- Las escrituras pasan por `solRevisar(id, si)` / `solBorrar(id)` (panel) y `revisarSol` / `borrarSol` (móvil),
  que usan la función o el cliente `sol` según de dónde vinieron los datos.
- En modo función se oculta «Desconectar» en Solicitudes. Para volver a lo de antes: `SOL_POR_FUNCION = false`.
- Tras aplicar el parche hay que regenerar la APK (`movil-apk`, `build.mjs`) para que el móvil lo lleve.

**Nota para `anuncios` y `banco` (no aplicada)**
Su lista `ORIGENES` no incluye el origen de la APK, así que desde el móvil el navegador bloquea la
respuesta (CORS). `nucleo-datos` ya lo tiene. Cambio sugerido en las dos:

```ts
const ORIGENES = ["https://nucleopro.netlify.app", "http://127.0.0.1:8770", "http://localhost:8770", "https://localhost", "capacitor://localhost"];
```

Ojo en `banco`: usa el origen también para decidir a dónde vuelve el navegador tras dar permiso al banco
(`volver`). Desde la APK eso sería `https://localhost`, que fuera de la app no existe. Si se añade, usar
para `volver` solo orígenes web:
`const volver = origin && origin.startsWith("http") && origin !== "https://localhost" && ORIGENES.includes(origin) ? origin : ORIGENES[0];`
Ambas requieren volver a desplegarse (con el «sí» de Luis).

**No comprobado**
- No se ha desplegado ni ejecutado la función (no hay Deno en este equipo; revisada a mano y con el mismo
  patrón que `anuncios`). Tras desplegar: probar `listar` desde el panel local y desde la APK.
- No se ha visto la clave secreta ni se ha escrito en ninguna base. Si GESTION-TRABAJO usa las claves
  nuevas `sb_secret_…`, supabase-js v2 las acepta igual que la `service_role`.
