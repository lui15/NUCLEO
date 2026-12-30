# Tramo

Panel de control de Luis con sus datos reales, leídos en directo de Supabase. No guarda copias.
(Antes se llamó «CENTRAL OS» y después «Núcleo»; algunos nombres internos siguen así.)

## Cómo abrirlo

Doble clic en `iniciar.bat`: se abre el navegador en http://127.0.0.1:8770.
Deja abierta la ventana negra mientras lo uses.
Si Tramo ya está abierto, `iniciar.bat` solo abre el navegador. El servidor pide el puerto 8770 en exclusiva y nunca arranca un segundo.

Entra con tu **usuario y contraseña de Tramo** (solo funciona con la cuenta de administrador).
Las solicitudes de las webs se conectan una vez desde la sección **Solicitudes**, con el correo y la contraseña del panel de solicitudes.

## De dónde sale cada dato

| Sección | Proyecto de Supabase | Tablas |
|---|---|---|
| Trabajos, Equipo, Finanzas → Empresa | tramo | `jobs`, `profiles`, `job_participants`, `expenses` |
| Webs | tramo, esquema `webby` | `sites`, `metrics_daily`, `search_queries`, `proposals` |
| Finanzas → Personal | tramo | `fin_config`, `fin_fijos`, `fin_deudas`, `fin_meses`, `fin_movs` (solo el usuario de `fin_duenos`) |
| Solicitudes | lui15's Project (GESTION-TRABAJO) | `requests` |
| Agentes (avisos, informes, propuestas y encargos) | tramo | `cos_avisos`, `cos_informes`, `cos_oportunidades`, `cos_encargos`, `cos_agentes` |
| Proyectos e Inversiones | tramo | `cos_proyectos`, `cos_inversiones` |
| Calendario | tramo | `jobs` (trabajos, sin cancelados) + `cos_eventos` (tu agenda: gimnasio, citas, recordatorios; pueden repetirse cada día, semana o mes) |
| Segundo cerebro | tramo | `cos_notas` (notas, tareas, ideas, recordatorios y enlaces, ordenados con el método PARA: bandeja, proyectos, áreas, recursos, archivo) y `cos_ajustes` (qué avisos quieres) |
| Banco | tramo | `fin_banco_conexiones`, `fin_banco_movs`, `fin_banco_reglas` (+ `fin_banco_sesiones` y `fin_banco_estados`, que solo usa el servidor) |
| Campana 🔔 | tramo | `notifications` (tus avisos de Tramo y los de CENTRAL OS) |
| Mejoras | tramo | `cos_mejoras` (recomendaciones) + revisiones automáticas calculadas en la app |

Las tablas `fin_*` y `cos_*` solo las puede leer el usuario de `fin_duenos`.

**Agentes (desde el 3-12-2026):** hay 14 agentes y solo trabajan cuando Luis los abre en Claude Code. Tramo no los pone en marcha. Ellos dejan en Tramo sus avisos, informes y propuestas, y Luis les deja encargos (`cos_encargos`) que hacen al abrir su chat. La Torre, los turnos y el chat con agentes ya no se usan.

## Segundo cerebro y avisos

- **Apuntar:** botón ⚡ Apuntar, tecla `N` desde cualquier sitio, o la caja de la sección. Una cosa por línea.
- **Reparto automático por reglas (no es IA):** detecta fechas y horas en español ("mañana a las 10", "el lunes", "el 5/12", "en 2 horas", "por la tarde"), el tipo (tarea si empieza por verbo, idea, enlace, recordatorio) y a qué proyecto o área va según las palabras ("SEO" → Marketing, "pagar" → Finanzas, "ArmaMuebles" → ese proyecto…). Siempre lo revisas antes de guardar. Lo que no sabe dónde va se queda en la **Bandeja**.
- **Avisos al móvil:** se crean en la tabla `notifications` de Tramo, así que llegan como push a tu Android (app de Tramo) y a la campana 🔔. Supabase revisa cada minuto (tarea `central-os-avisos` de pg_cron, función `cos_tick`):
  - al apuntar algo (se puede apagar),
  - a la hora de cada recordatorio,
  - X minutos antes de los eventos del calendario con hora,
  - resumen del día por la mañana (trabajos, agenda, recordatorios y bandeja).
- **Buscador** (`Ctrl K` o `/`): busca en notas, trabajos, eventos, agentes, proyectos y mejoras.

## Banco (solo lectura)

- Conexión con **Enable Banking** (PSD2, gratis en modo personal). Función `supabase/functions/banco` (verify_jwt desactivado porque el banco vuelve a ella sin sesión; se protege con un `state` de un solo uso, con la sesión del dueño o con `WEBHOOK_SECRET` para la tarea programada).
- Secretos que pones tú en Supabase: `ENABLEBANKING_APP_ID` y `ENABLEBANKING_PRIVATE_KEY` (contenido del `.pem`). Nunca van en estos archivos.
- Dirección de vuelta que hay que registrar en la app de Enable Banking: `https://cheyhtidyfthlgodzrhh.supabase.co/functions/v1/banco`.
- Se sincroniza sola a las 7:30 y 19:30 (tarea `central-os-banco`) y con el botón. Solo guarda movimientos ya cargados (no los pendientes). La primera vez baja ~90 días.
- Cada movimiento: si una regla lo reconoce se apunta solo; si no, queda **por confirmar** y te llega un aviso “¿Qué fue esto?”.
- Dónde se apunta: gasto personal → `fin_movs` tipo `extra`; ingreso → `fin_movs` tipo `variable`; nómina → `fin_meses.nomina`; gasto fijo → `fin_meses.pagados`; inversión → `cos_inversiones`; empresa, entre mis cuentas e ignorar → solo se marcan. Al cambiarlo se deshace lo anterior.
- Aviso 14, 7 y 2 días antes de que caduque el permiso del banco.

## Extractos (Santander e Imagin)

- En Banco → “Subir extracto”: Excel (.xlsx/.xls) o CSV descargado del banco. La app detecta las columnas (Fecha, Concepto, Importe o Cargo/Abono, Saldo), enseña una vista previa y lo importa con `fin_banco_importar` sin repetir movimientos.
- Lo importado entra en el mismo circuito que la conexión directa: reglas, “¿Qué fue esto?” y apuntes en finanzas.
- Cada lunes a las 9:00 (tarea `central-os-pedir-extractos`) llega un aviso si hace más de N días (ajustable, 7 por defecto) que no subes el de algún banco. Historial en `fin_banco_importes`.
- También lee PDF con texto (pdf.js desde jsDelivr): saca las líneas que empiezan por fecha y, si los importes no llevan signo, lo deduce del saldo. Un PDF escaneado (foto) no se puede leer: pasarlo por el chat.

## Gastos fijos anuales

- `fin_fijos.periodicidad` = `mensual` o `anual`, con `proxima_fecha`. Los anuales solo cuentan en el mes de su cobro y se ven en Finanzas → Personal → “Pagos anuales”.
- Aviso al móvil 30, 7 y 1 día antes y el mismo día (tarea `central-os-fijos-anuales`, 8:00 UTC).
- Si el banco apunta el pago, la próxima fecha pasa sola al año siguiente.
- Ahora: **Dominios webs (DonDominio)**, 25,23 €/año, próximo cobro 03/11/2027 (regla de banco “dondominio”).
- **Hosting webs (Hostinger)**: Business Web Hosting, 18,99 € + IVA = 22,98 € al mes, renovación automática; próximo cargo 03/01/2027 (regla de banco “hostinger”).

## Qué puede cambiar

- **Crear trabajos** (y convertir una solicitud en trabajo). Pide confirmación: al crearlo, Tramo avisa al encargado.
- **Marcar una solicitud como revisada.**
- **Calendario:** crear, editar y borrar eventos de tu agenda, quitar un solo día de un evento que se repite y marcar días como hechos (por ejemplo, el gimnasio).
- **Segundo cerebro:** crear, editar, mover, fijar, marcar como hecha, archivar y borrar notas; cambiar los ajustes de avisos; enviar un aviso de prueba.
- **Finanzas personales:** nómina, fijos pagados, cobros de deudas, hucha y movimientos.

Cerrar, aprobar o cancelar trabajos se hace en la app de Tramo.

## Nova (asistente de voz)

- Botón flotante de Nova en el panel y en la app del móvil. Piensa con Claude Haiku a través de la función `nucleo-haiku`; la clave nunca llega al navegador. Al hablar, oye y lee en alto el propio móvil o navegador.
- Las claves se guardan **solo** como secretos en Supabase (Edge Functions → Secrets). Nunca van en estos archivos.
- **No crea nada sola.** Si le pides un trabajo, abre el formulario relleno y tú lo confirmas.
- Las funciones `directora`, `nucleo-voz`, `nucleo-eleven` y `nucleo-push` siguen en `supabase/functions/`, pero ninguna app las llama (pendiente de revisar con Seguridad, R29).

## Archivos

- `index.html`, `estilo.css` y `app.js`: el panel del ordenador.
- `comun/`: piezas compartidas con el móvil (Nova en directo y sus herramientas).
- `movil/`: la app del móvil; `movil-apk/`: la compila como APK de Android (`build.mjs` + Capacitor).
- `herramientas/servidor.py` (servidor local) y `herramientas/cerebro.py` (Segundo cerebro).
- `supabase/functions/`: funciones de Supabase (banco, datos, Nova…).
- `docs/`: notas de arquitectura de la primera versión («CENTRAL OS»).

Las copias de seguridad viejas (`respaldo/`), los prototipos (`app/`, `oficina/`) y el inventario de skills se movieron el 3-12-2026 a `APP DE TRABAJO\ARCHIVO NÚCLEO\`, fuera del proyecto. Las versiones anteriores del código están en el historial de git.
