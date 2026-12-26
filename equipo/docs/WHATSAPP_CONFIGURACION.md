# Avisos por WhatsApp en Tramo — configuración

WhatsApp es un canal **extra**: el push y el centro de notificaciones siguen igual.
Mientras no termines estos pasos **no se envía nada** (todas las plantillas empiezan apagadas).

## Qué ya está hecho

| Pieza | Estado |
|---|---|
| `send-whatsapp` (Edge Function) | Desplegada, `verify_jwt = false`, protegida con `WEBHOOK_SECRET` |
| `whatsapp-webhook` (Edge Function) | Desplegada, `verify_jwt = false`, protegida con la firma de Meta |
| Teléfono y "Avisos por WhatsApp" en el perfil | Hecho en la Fase 2 |
| Cola, registro y reintentos (`EJECUTAR_EN_SQL_EDITOR_11.sql`) | **Pendiente de ejecutar en el SQL Editor** |

## 1. Ejecutar el SQL 11

Supabase → SQL Editor → pega entero `supabase/EJECUTAR_EN_SQL_EDITOR_11.sql` → **Run**.
Si sale el aviso "Potential issue detected", pulsa **Run this query**.

Crea:
- `whatsapp_templates`: qué aviso va con qué plantilla (todas apagadas).
- `notification_log`: un registro por mensaje con estado `QUEUED → SENT → DELIVERED → READ` o `FAILED`.
- Un trigger que encola el WhatsApp cuando se crea un aviso.
- La tarea `tramo-whatsapp-reintentos` (cada 5 min): reintenta tras 1, 5, 15 y 60 min, con un máximo de 5 intentos.

## 2. Cuenta de Meta (lo haces tú)

1. **Meta Business** (business.facebook.com): crea o usa tu empresa y verifícala.
2. **developers.facebook.com** → *Crear app* → tipo **Empresa** → añade el producto **WhatsApp**.
3. **WhatsApp → Configuración de la API**: añade y verifica el **número de teléfono** de la empresa.
   El número no puede estar usándose en la app normal de WhatsApp ni en WhatsApp Business.
4. Copia el **Identificador del número de teléfono** (Phone number ID).
5. **Token permanente**: Business Settings → *Usuarios del sistema* → crea uno (Admin) → *Generar token*
   para tu app con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`.
   (El token temporal del panel caduca en 24 h; no lo uses.)
6. **Clave secreta de la app**: App → Configuración → Básica → *Clave secreta de la app*.

## 3. Secretos en Supabase

Supabase → Edge Functions → **Secrets** → añade:

| Nombre | Valor |
|---|---|
| `WHATSAPP_TOKEN` | El token permanente del paso 2.5 |
| `WHATSAPP_PHONE_NUMBER_ID` | El identificador del paso 2.4 |
| `WHATSAPP_APP_SECRET` | La clave secreta del paso 2.6 |
| `WHATSAPP_VERIFY_TOKEN` | Un texto largo inventado por ti (lo vuelves a pegar en Meta) |
| `WHATSAPP_API_VERSION` | Opcional. Por defecto `v23.0` |

`WEBHOOK_SECRET` ya existe (lo usa el push), no lo cambies.

## 4. Webhook en Meta

App → WhatsApp → **Configuración** → Webhook → *Editar*:
- **URL de devolución de llamada:** `https://cheyhtidyfthlgodzrhh.supabase.co/functions/v1/whatsapp-webhook`
- **Token de verificación:** el mismo texto que pusiste en `WHATSAPP_VERIFY_TOKEN`
- Pulsa *Verificar y guardar* y después **suscríbete al campo `messages`**.

## 5. Plantillas (WhatsApp Manager → Plantillas de mensajes)

Créalas con **categoría: Utilidad** e **idioma: Español (ESP) — `es_ES`**.
El nombre tiene que ser exactamente el de la tabla. Variables: `{{1}}` = nombre, `{{2}}` = texto del aviso.
Meta pide un ejemplo para cada variable: usa `Ana` y `Mudanza · García · 02/12/2026 09:00`.

| Aviso | Nombre de la plantilla | Texto |
|---|---|---|
| Asignación | `tramo_trabajo_asignado` | Hola {{1}}, tienes un trabajo asignado en Tramo: {{2}}. Abre la app para ver los detalles. |
| Reasignación | `tramo_trabajo_reasignado` | Hola {{1}}, ya no eres el encargado de este trabajo: {{2}}. Abre la app si necesitas más información. |
| Cambio de fecha, hora o dirección | `tramo_trabajo_modificado` | Hola {{1}}, ha cambiado un trabajo tuyo en Tramo: {{2}}. Revisa los detalles en la app. |
| Cancelación | `tramo_trabajo_cancelado` | Hola {{1}}, se ha cancelado este trabajo: {{2}}. No tienes que acudir. Abre la app para más información. |
| Pendiente de revisión (a oficina) | `tramo_trabajo_revision` | Hola {{1}}, hay un trabajo pendiente de revisión en Tramo: {{2}}. Entra en la app para aprobarlo o devolverlo. |
| Devuelto al encargado | `tramo_trabajo_devuelto` | Hola {{1}}, te han devuelto un trabajo para corregirlo: {{2}}. Abre la app para ver qué falta. |
| Finalizado (a oficina) | `tramo_trabajo_finalizado` | Hola {{1}}, se ha aprobado y finalizado este trabajo: {{2}}. Puedes ver el resumen en la app. |
| Recordatorio | `tramo_recordatorio_trabajo` | Hola {{1}}, te recordamos este trabajo: {{2}}. Abre la app para ver la dirección y los detalles. |

Meta cobra cada mensaje de plantilla de utilidad según el país; consulta su tarifa antes de activarlas todas.

## 6. Activar

Cuando Meta marque una plantilla como **Aprobada**, actívala en el SQL Editor:

```sql
update public.whatsapp_templates set enabled = true, updated_at = now()
 where template_name = 'tramo_trabajo_asignado';
```

Para activar todas a la vez:

```sql
update public.whatsapp_templates set enabled = true, updated_at = now();
```

Para apagar WhatsApp en cualquier momento: lo mismo con `enabled = false`.

## 7. Probar

1. En la app, en **Ajustes → Contacto y avisos**, pon tu móvil y activa *Avisos por WhatsApp*
   (o hazlo a un trabajador desde *Empleados*).
2. Asígnale un trabajo desde otra cuenta (los avisos nunca van a quien hace la acción).
3. Comprueba el registro:

```sql
select created_at, event_type, to_phone, status, attempts, error_code, error_message
  from public.notification_log order by created_at desc limit 20;
```

| Lo que ves | Qué significa |
|---|---|
| `SENT` → `DELIVERED` → `READ` | Todo bien |
| `QUEUED` con `error_code = config` | Faltan `WHATSAPP_TOKEN` o `WHATSAPP_PHONE_NUMBER_ID` |
| `FAILED` con `132001` | La plantilla no existe o no está aprobada con ese nombre e idioma |
| `FAILED` con `131026` | Ese número no puede recibir el mensaje (no tiene WhatsApp, etc.) |
| `FAILED` con `190` | Token caducado o sin permisos |
| `FAILED` con `131030` | En modo de pruebas: el número no está en la lista de destinatarios permitidos |
