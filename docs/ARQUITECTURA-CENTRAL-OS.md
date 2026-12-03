# CENTRAL OS: arquitectura, modelo de datos y hoja de ruta

Versión 0.2 · 29-11-2026 · Documento de diseño previo a la programación

> **Cambio v0.2:** CENTRAL OS pasa a organizarse como una **empresa de agentes** y a **ejecutarse en local**, en tu propio ordenador. La **Parte B** (al final) explica la estructura de la empresa y la instalación local, y **sustituye** a lo que se dice sobre alojamiento en la nube en los apartados 0, 1, 8 y 12. El modelo de datos, los permisos, la memoria y las fases siguen igual.

> Este documento responde a los 13 puntos de la "Instrucción final". Separa lo que está **decidido**, lo que es **recomendación** y lo que hay que **verificar** antes de construir (sobre todo las integraciones). Aquí no se da nada por conectado hasta que se haya probado.

---

## 0. Resumen de decisiones

| Área | Decisión | Por qué |
|---|---|---|
| Forma del producto | **Monolito modular** (un repositorio, módulos con fronteras claras) + **un worker** aparte para trabajo en segundo plano | Para una persona con colaboradores puntuales, los microservicios multiplican coste y fallos sin aportar nada. Las fronteras entre módulos permiten separar servicios después sin reescribir. |
| Frontend | Next.js (App Router) + TypeScript, PWA instalable, mobile-first | Es lo que pediste y encaja: una sola base de código para móvil y escritorio, y no hay que pasar por las tiendas de aplicaciones al principio. |
| Base de datos | PostgreSQL en **Supabase, región UE (Frankfurt)** con RLS, pgvector, pg_cron y Vault | Auth con MFA, almacenamiento, RLS y búsqueda vectorial en una sola pieza, con datos alojados en la UE. |
| Cola de trabajos | **pg-boss** (cola sobre el propio Postgres) | Reintentos, programación y control de concurrencia sin añadir Redis. Se puede cambiar por otra cola más adelante. |
| n8n | **No va en el núcleo.** Se usará opcionalmente desde la fase 4 como "pegamento" para webhooks e integraciones periféricas | Los permisos, la autonomía y la auditoría tienen que vivir en código versionado y testeable. Si un flujo de n8n pudiera ejecutar acciones sensibles, se saltaría el sistema de autorizaciones. |
| IA | Capa propia `ai-gateway` independiente del proveedor. Modelo principal: Claude (Sonnet para el coordinador y los análisis, Haiku para clasificar y extraer) | Tool use estructurado y fiable. Con la capa de abstracción se puede cambiar de proveedor o usar modelos locales por tarea. |
| Agentes | **Un único bucle de orquestación.** Cada "agente" es una configuración (instrucciones + herramientas permitidas + alcance de permisos), no un proceso independiente | Es como se consigue que hables con una sola secretaria. Los especialistas se ejecutan en paralelo como subtareas cuando conviene. |
| Memoria | Primero los **datos estructurados** (las tablas son la verdad); por encima, `memory_facts` (hechos y decisiones con fuente) y embeddings para búsqueda semántica | Así se cumple la regla 5: las cifras salen de consultas SQL, nunca de lo que "recuerde" el modelo. |
| Seguridad de acciones | Cada herramienta declara su **clase de riesgo**. Un **guardián de políticas en código** decide si se ejecuta, se pide aprobación o se bloquea | Las reglas de autonomía no pueden depender del prompt, porque un prompt se puede manipular. |
| Despliegue | Web en Vercel (o Hetzner/Coolify UE); worker en un VPS de la UE (Hetzner) | Coste bajo, datos en la UE y posibilidad de pasar a servidores propios. |

---

## 1. Arquitectura general

```
┌────────────────────────── CLIENTES ──────────────────────────┐
│  PWA móvil (chat + micro)   Escritorio (dashboard)   Portal   │
│                                                colaboradores │
└──────────────┬───────────────────────────────────────────────┘
               │ HTTPS (sesión Supabase Auth + MFA)
┌──────────────▼───────────────── apps/web (Next.js) ───────────┐
│  UI · API routes · streaming del chat · webhooks entrantes    │
│  (WhatsApp, formularios web) → validan firma y encolan        │
└──────────────┬───────────────────────────────────────────────┘
               │
┌──────────────▼──────────── packages/core (dominio) ───────────┐
│  Módulos: personas · negocios · proyectos · agenda · tareas   │
│  finanzas · operaciones · comercial · documentos · inversiones│
│  ─────────────────────────────────────────────────────────── │
│  Registro de herramientas (tools) ← única vía para leer o     │
│  escribir datos, tanto para la UI como para la IA             │
│  Guardián de políticas (autonomía, límites, aprobaciones)     │
│  Auditoría (append-only)                                      │
└───────┬──────────────────────┬───────────────────┬────────────┘
        │                      │                   │
┌───────▼───────┐   ┌──────────▼─────────┐  ┌──────▼──────────┐
│ packages/ai   │   │ apps/worker        │  │ packages/       │
│ ai-gateway    │   │ pg-boss: jobs,     │  │ connectors      │
│ orquestador   │   │ cron, reintentos,  │  │ WhatsApp, Google│
│ agentes, STT, │   │ agentes autónomos, │  │ banca, email,   │
│ TTS, embeddings│  │ ingesta, informes  │  │ Tramo…          │
└───────┬───────┘   └──────────┬─────────┘  └──────┬──────────┘
        └──────────────┬───────┴───────────────────┘
               ┌───────▼────────────────────────────────┐
               │ Supabase (UE): Postgres + RLS + pgvector│
               │ Storage (documentos) · Vault (secretos) │
               └─────────────────────────────────────────┘
```

**Principio clave: "todo pasa por herramientas".** La interfaz y los agentes usan exactamente las mismas funciones del dominio (`finance.createTransaction`, `calendar.listEvents`…). Por eso lo que la IA puede hacer es justo lo que permiten los permisos, todo queda auditado y no puede haber funciones que solo parezcan conectadas.

### Estructura del repositorio

```
central-os/
  apps/web          Next.js (PWA, UI, API, webhooks)
  apps/worker       Node: cola, cron, agentes en segundo plano
  packages/core     dominio, tools, guardián de políticas, auditoría
  packages/ai       gateway de modelos, orquestador, prompts de agentes
  packages/db       migraciones SQL, tipos generados, seeds
  packages/connectors  un paquete por integración, interfaz común
  packages/ui       componentes compartidos
```
Monorepo con pnpm + Turborepo. Tests con Vitest y Playwright (flujos clave en móvil).

---

## 2. Módulos

**Núcleo universal** (siempre presente):

1. **Identidad y acceso**: usuarios, roles, membresías, MFA, sesiones.
2. **Organización**: `workspace` (tu "universo") → `businesses` → `projects`. Sirve para cualquier tipo de negocio.
3. **Contactos**: una sola tabla de personas y empresas con roles (cliente, colaborador, proveedor, médico…).
4. **Agenda y tareas**: eventos, recurrencia, recordatorios, conflictos, tareas y subtareas.
5. **Finanzas**: cuentas, transacciones, categorías, facturas, cobros, presupuestos económicos y objetivos.
6. **Documentos**: Storage + metadatos + texto extraído (OCR) + embeddings.
7. **Memoria y conversaciones**.
8. **Agentes, automatizaciones, aprobaciones, notificaciones y auditoría**.
9. **Integraciones**: registro de conectores con su estado.

**Módulos de dominio** (se activan por negocio):

- **Operaciones**: trabajos (`jobs`) de cualquier tipo, visitas, presupuestos, asignación de colaboradores. Cada tipo de trabajo (mudanza, reforma, transporte…) es una **plantilla de campos** (`job_types.schema` en JSON Schema), así que añadir un tipo nuevo no exige cambiar la base de datos.
- **Comercial**: leads, conversaciones (WhatsApp, formularios), embudo por etapas.
- **Conducción**: turnos, plataforma (Uber, Bolt, privado), kilómetros, ingresos y gastos asociados a un vehículo.
- **Inversiones**: un proyecto de tipo `investment` con capital comprometido, aportaciones y valoración.
- **Web y marketing**: sitios, métricas diarias importadas (GSC, GA4, Ads), auditorías.

Para añadir "una tienda de ropa" se crea un `business` con los módulos que necesite activados y, si hace falta, un módulo nuevo. El núcleo no se toca.

---

## 3. Modelo de datos

Convenciones:
- Todas las tablas llevan `id uuid`, `workspace_id`, `created_at`, `updated_at`, `created_by` y, si aplica, `deleted_at` (borrado lógico).
- **Dinero en céntimos enteros** (`amount_cents bigint`) + `currency char(3)`. Nunca `float`.
- Los registros de negocio llevan `business_id` y `project_id` (pueden ser nulos). Si un registro tiene que relacionarse con varias cosas, se usa `entity_links`.
- `source` en cada dato importado (`manual`, `voice`, `whatsapp`, `bank:<proveedor>`, `csv:uber`…) y `source_ref` para evitar duplicados.

### 3.1 Identidad y organización
| Tabla | Campos clave |
|---|---|
| `profiles` | id (= auth.users), nombre, zona horaria, idioma, preferencias de voz |
| `workspaces` | id, owner_id, nombre |
| `memberships` | user_id, workspace_id, role (`owner`, `admin`, `collaborator`, `viewer`) |
| `scoped_grants` | user_id, resource_type, resource_id, permisos[]: da a un colaborador acceso a **un** trabajo o proyecto concreto |
| `businesses` | nombre, tipo, módulos_activos[], datos fiscales, estado |
| `projects` | business_id?, tipo (`general`, `investment`, `study`, `website`…), objetivos, presupuesto, estado, fechas |
| `entity_links` | from_type, from_id, to_type, to_id, relación |

### 3.2 Contactos y comercial
| Tabla | Campos clave |
|---|---|
| `contacts` | tipo (persona/empresa), nombre, teléfonos[], emails[], NIF, notas |
| `contact_roles` | contact_id, business_id?, rol (`client`, `collaborator`, `supplier`, `doctor`…) |
| `addresses` | contact_id?, job_id?, dirección, planta, ascensor, coordenadas |
| `leads` | contact_id, business_id, canal, etapa, datos_recogidos jsonb, campos_faltantes[], valor estimado |
| `channels_threads` | canal (`whatsapp`, `web_form`, `email`), id externo, contact_id, lead_id, estado |
| `channel_messages` | thread_id, dirección (in/out), contenido, adjuntos, `trusted=false`, enviado_por (humano, agente o plantilla) |

### 3.3 Agenda y tareas
| Tabla | Campos clave |
|---|---|
| `calendars` | origen (`internal`, `google:<id>`), color, sincronización |
| `events` | calendar_id, título, inicio, fin, todo_el_día, ubicación, rrule, prioridad, tipo (`medical`, `visit`, `job`…), business_id?, job_id? |
| `reminders` | event_id o task_id, offset, canales[], estado |
| `tasks` | título, parent_id (subtareas), project_id?, asignado_a, vencimiento, prioridad, estado |
| `goals` | ámbito (personal/negocio), métrica, objetivo, periodo, progreso calculado |
| `learning_items` | tipo (curso, libro, vídeo), estado, url, progreso |

### 3.4 Finanzas
La separación que pediste entre facturado, cobrado, gasto, caja y beneficio se modela con tablas distintas en lugar de intentar deducirla:

| Tabla | Qué representa |
|---|---|
| `fin_accounts` | cuenta bancaria, tarjeta, efectivo, wallet de plataforma (Uber/Bolt) |
| `fin_categories` | jerarquía (Vehículo › Combustible), tipo ingreso/gasto, deducible |
| `fin_transactions` | **movimiento real de dinero** (caja): cuenta, fecha, importe ±, categoría, business_id, project_id, vehicle_id, contact_id, job_id, source, `confirmed bool` |
| `invoices` | **facturación** emitida o recibida: número, cliente, base, IVA, IRPF, vencimiento, estado |
| `payments` | relaciona transacciones con facturas (cobros y pagos parciales) |
| `budgets_fin` | presupuesto por categoría o negocio y periodo |
| `debts` | préstamos y deudas: principal, tipo de interés, cuotas |
| `tax_items` | modelos, periodos e importes estimados o pagados |
| `vehicles` | matrícula, tipo, uso (Uber, furgoneta mudanzas), km iniciales |

Fórmulas, implementadas como **vistas SQL** para que el asistente las consulte y no las calcule de memoria:
- *Facturado* = Σ `invoices` emitidas en el periodo.
- *Cobrado* = Σ `payments` de clientes en el periodo.
- *Flujo de caja* = Σ `fin_transactions` en el periodo.
- *Beneficio* (aprox. de gestión) = ingresos devengados − gastos devengados, por negocio.

### 3.5 Conducción
| Tabla | Campos clave |
|---|---|
| `driving_shifts` | plataforma, vehículo, inicio, fin, km_inicio, km_fin, ingresos brutos, propinas, comisión, nº viajes, source |
| `driving_trips` | opcional, si se importa el detalle |
| Vistas | €/hora, €/km, neto tras combustible y mantenimiento (proporcional a km), comparativa por plataforma |

### 3.6 Operaciones
| Tabla | Campos clave |
|---|---|
| `job_types` | business_id, nombre, `schema` jsonb (campos requeridos para presupuestar: origen, destino, plantas… o superficie, materiales…) |
| `jobs` | job_type_id, contact_id, lead_id?, estado (`lead → visita → presupuestado → aceptado → confirmado → programado → en curso → terminado → cobrado`), datos jsonb validados contra el schema, fechas |
| `visits` | job_id, fecha, notas, medidas jsonb |
| `quotes` | job_id, versión, opciones (bajo/medio/alto) con supuestos e incertidumbres, estado (`borrador` → `aprobado_por_ti` → `enviado` → `aceptado`/`rechazado`) |
| `job_assignments` | job_id, contact_id (colaborador), rol, pago acordado, estado (`propuesto`, `confirmado`, `rechazado`) |
| `job_costs` | job_id, transaction_id: rentabilidad por trabajo |

Dos reglas aplicadas **en código**, no solo en el prompt:
- Un `quote` solo pasa a `enviado` si antes pasó por `aprobado_por_ti`.
- El PDF de confirmación solo se genera si el `job` está en `confirmado`.

### 3.7 Inversiones, web y marketing
| Tabla | Campos clave |
|---|---|
| `investments` | project_id, capital comprometido, moneda (EUR/DOP/USD), tipo (terreno, inmueble, negocio) |
| `investment_flows` | aportación, gasto, ingreso, valoración, con fecha y tipo de cambio aplicado |
| `websites` | dominio, business_id, propiedades GSC/GA4 vinculadas |
| `web_metrics_daily` | site_id, fecha, fuente, métrica, dimensión, valor |
| `ad_metrics_daily` | campaña, fecha, coste, clics, conversiones |
| `audits` | site_id, tipo (SEO, técnica), hallazgos jsonb, puntuación |
| `attribution` | lead_id ↔ landing, utm, gclid: para saber qué páginas traen clientes y dinero |

### 3.8 Documentos
| Tabla | Campos clave |
|---|---|
| `documents` | storage_path, tipo MIME, categoría, fecha del documento, texto extraído, entidades vinculadas (vía `entity_links`), hash |
| `document_chunks` | document_id, contenido, `embedding vector` |

Búsqueda: *"fotos de la reforma del baño del mes pasado"* → el asistente traduce a filtros estructurados (job_type = reforma, fecha de la visita en el mes anterior, tipo = imagen) y, solo si hace falta, búsqueda semántica. Las imágenes pueden llevar una descripción generada por el modelo de visión para indexarlas.

### 3.9 IA, agentes y gobierno
| Tabla | Campos clave |
|---|---|
| `conversations` / `messages` | hilo, tema, resumen continuo, mensajes con llamadas a herramientas |
| `memory_facts` | ámbito (personal, negocio, proyecto, cliente, financiero, decisión, preferencia), sujeto, enunciado, **fuente** (mensaje o registro), confianza, válido_desde/hasta, embedding |
| `agents` | clave, nombre, instrucciones (versionadas), herramientas permitidas[], modelo |
| `autonomy_policies` | agent_id, acción o clase de riesgo, nivel (1–4), límites jsonb (p. ej. `{"max_daily_spend_cents":1500}`), negocio o ámbito |
| `agent_runs` | agente, disparador (chat, cron, evento), padre (para paralelismo), estado, coste en tokens, resultado |
| `tool_calls` | run_id, herramienta, argumentos, resultado, decisión del guardián |
| `approval_requests` | acción propuesta exacta (argumentos congelados), motivo, riesgo, caduca_en, estado, decidido_por |
| `automations` | nombre, objetivo, cron o evento, agente responsable, permisos, estado (`activa`/`pausada`), último resultado |
| `notifications` | categoría, importancia, canal, programada_para, leída |
| `audit_log` | append-only (sin UPDATE ni DELETE por RLS): quién (usuario o agente), qué, antes/después, ip, run_id |
| `integrations` | proveedor, estado (`connected`, `pending`, `disconnected`, `error`), scopes, último_ok, último_error, referencia al secreto en Vault |

### 3.10 Relaciones principales
```
workspace ─< business ─< project ─< task
                │           └─< investment ─< investment_flows
                ├─< job_type ─< job ─< visit / quote / job_assignment ─> contact
                ├─< lead ─> contact ─< channel_thread ─< channel_message
                └─< fin_transaction >─ fin_account / category / vehicle / job / project
invoice ─< payment >─ fin_transaction
document ─< entity_links >─ (cualquier entidad)
agent ─< agent_run ─< tool_call ─> approval_request ─> audit_log
```

---

## 4. Sistema multiagente

### 4.1 Cómo funciona
1. **Entrada**: texto o voz. La voz pasa por STT y llega como texto, conservando el audio solo si lo pides.
2. **Coordinador** (Sonnet): recibe el mensaje, el contexto de la conversación, la memoria relevante y un **catálogo de herramientas y especialistas**. Decide entre:
   - responder directamente con herramientas de lectura, que es el caso más habitual ("¿qué tengo mañana?" es una sola llamada a `calendar.listEvents`);
   - delegar en uno o varios especialistas, **en paralelo** si no dependen entre sí ("¿cómo va mi negocio?" → finanzas + operaciones + web a la vez);
   - preguntarte cuando faltan datos.
3. **Especialista**: se ejecuta como un sub-run con sus instrucciones y **solo sus herramientas**. Devuelve datos estructurados (cifras con su consulta de origen, hallazgos, propuestas), no prosa.
4. **Síntesis**: el coordinador combina los resultados y marca qué es **dato confirmado**, qué es **estimación** y qué es **hipótesis**.
5. **Acciones**: todas pasan por el guardián de políticas (ver §6).

### 4.2 Catálogo de agentes (configuraciones)
| Agente | Herramientas principales | Riesgo máximo por defecto |
|---|---|---|
| Coordinador | todas las de lectura, delegar, crear tareas y eventos | escritura interna |
| Personal y administrativo | agenda, tareas, recordatorios, aprendizaje | escritura interna |
| Financiero | transacciones, facturas, vistas de KPIs, importación | escritura interna (nunca mueve dinero) |
| Conducción | turnos, importación CSV/PDF, vehículos | escritura interna |
| Operaciones | trabajos, visitas, presupuestos (borrador), colaboradores | escritura interna; enviar a un colaborador = externa |
| Comercial / WhatsApp | hilos, leads, respuestas con plantilla autorizada | externa (con política) |
| SEO / Analítica | lectura de GSC y GA4, crawler, auditorías | lectura (nivel 1–2) |
| Marketing / Ads | lectura de Ads; mutaciones en fase 6+ | financiera (requiere límites) |
| Técnico web | crawler, Lighthouse, comprobar formularios; despliegues en fase 6+ | externa |
| Investigador | búsqueda web, scraping (p. ej. Firecrawl), informes | lectura |
| Inversiones | proyectos de inversión, flujos, tipos de cambio | escritura interna |

### 4.3 Trabajo autónomo
El worker ejecuta las `automations` por cron o por evento (p. ej. "mensaje entrante de WhatsApp"). Cada ejecución es un `agent_run` con presupuesto de tokens y tiempo, reintentos con backoff e idempotencia (`source_ref`). Los resultados llegan como notificación o informe y las acciones que requieren permiso esperan en la **bandeja de aprobaciones**. Toda automatización tiene un interruptor de pausa y existe además un **botón de parada global**.

### 4.4 Defensa frente a inyección de instrucciones
- El contenido externo (mensajes de WhatsApp, webs, PDFs, emails) se guarda con `trusted=false` y entra al modelo envuelto y etiquetado como datos.
- **Separación de privilegios**: el run que lee un mensaje de un cliente desconocido solo tiene herramientas de clasificar y extraer y de borrador de respuesta. No puede enviar dinero, cambiar políticas ni leer tus finanzas personales.
- Ningún agente tiene una herramienta para modificar `autonomy_policies`, `memberships` o `integrations`. Esos cambios solo se hacen desde la UI, con sesión humana y MFA reciente.

---

## 5. Memoria persistente

| Nivel | Dónde vive | Cómo se recupera |
|---|---|---|
| Hechos de negocio (gastos, citas, trabajos…) | Tablas de dominio | SQL mediante herramientas tipadas |
| Hechos sueltos y decisiones ("prefiero no trabajar domingos", "decidimos cobrar 50 €/h") | `memory_facts` con fuente | filtro por ámbito + búsqueda semántica |
| Conversaciones | `messages` + resumen por hilo | el último resumen y los mensajes recientes de cada hilo; búsqueda por tema |
| Documentos | `document_chunks` | híbrido: filtros + vectores + texto completo (Postgres FTS) |
| Historial de agentes | `agent_runs`, `tool_calls`, `audit_log` | consulta directa |

Reglas:
- Al terminar cada conversación, un paso de extracción propone `memory_facts` nuevos. Los que contradicen otros anteriores **no los sobrescriben**: cierran el anterior (`válido_hasta`) y queda historial.
- Si algo no está registrado, el asistente lo dice ("No tengo registrada ninguna cita con el dentista"). No lo supone.
- **Cambio de tema sin perder contexto**: cada tema es un `conversation` con resumen propio. El coordinador detecta el cambio, abre o retoma el hilo y conserva el anterior.

---

## 6. Permisos y autonomía

### 6.1 Personas (RLS en Postgres)
- `owner`: todo su workspace.
- `collaborator`: **solo** las filas con un `scoped_grant` o un `job_assignment` a su nombre, y únicamente las tablas de operaciones y documentos de ese trabajo. Las tablas `fin_*`, `memory_facts`, `conversations`, `investments` y los demás negocios tienen políticas que **excluyen** el rol colaborador.
- Las políticas RLS tienen tests automáticos: un colaborador que intenta leer finanzas tiene que recibir 0 filas.

### 6.2 Agentes (guardián de políticas)
Cada herramienta declara una clase de riesgo:

| Clase | Ejemplos | Comportamiento por defecto |
|---|---|---|
| `read` | consultar agenda o KPIs | se ejecuta |
| `write_internal` | crear evento, registrar gasto, crear proyecto | se ejecuta y queda en auditoría; si es por voz, confirmación breve antes de guardar ("Registro 45 € de gasolina, furgoneta, hoy. ¿Ok?") |
| `write_external` | enviar WhatsApp, email, cambio en una web | se aprueba cada vez, salvo política de nivel 4 (p. ej. "respuestas FAQ autorizadas") |
| `financial` | presupuesto de Ads, aceptar un precio, compromisos económicos | siempre se aprueba, salvo dentro de un límite explícito (15 €/día) |
| `money_movement` | transferencias y pagos | **no se implementa.** Fuera de alcance: la app como mucho prepara la orden y la ejecutas tú en tu banco |
| `destructive` | borrar páginas o datos | aprobación + MFA reciente |

Niveles 1–4 → `autonomy_policies` por agente × clase o acción × ámbito, con límites cuantitativos. Las aprobaciones **congelan los argumentos**: lo que apruebas es exactamente lo que se ejecuta.

---

## 7. Integraciones: qué necesita cada una

Estado de partida de todas: **pendiente / sin verificar**. Cada conector implementa `connect()`, `healthCheck()`, `sync()` y `disconnect()`, y expone su estado en la UI.

| Integración | Qué hace falta | Limitaciones reales a tener en cuenta |
|---|---|---|
| **WhatsApp Business Platform (Cloud API)** | Cuenta Meta Business (verificada para subir límites), app en Meta for Developers, número dedicado o *coexistencia* con la app WhatsApp Business (verificar disponibilidad para tu número), plantillas aprobadas | Fuera de la ventana de 24 h desde el último mensaje del cliente solo se pueden enviar **plantillas aprobadas**, que se pagan por mensaje. Hace falta un webhook HTTPS público. La API oficial no permite automatizar tu WhatsApp personal. |
| **Google Calendar / Gmail** | Proyecto en Google Cloud, pantalla de consentimiento OAuth | En modo "Testing", los refresh tokens **caducan a los 7 días**. Para uso personal se puede publicar sin verificar (aparece un aviso) o pasar la verificación de Google para scopes sensibles. Gmail usa scopes restringidos, con una verificación más exigente. |
| **Google Search Console API** | OAuth con tu cuenta, propiedades verificadas | Datos con unos 2–3 días de retraso y muestreo en consultas de cola larga. |
| **Google Analytics 4 Data API** | OAuth, ID de propiedad | Cuotas por propiedad. Vincular visitas con clientes exige guardar UTM/gclid en el formulario y consentimiento de cookies. |
| **Google Ads API** | Cuenta de administrador (MCC), **developer token** con solicitud de acceso (Basic), OAuth | Lectura viable en cuanto se aprueba el token. La escritura conviene dejarla para la fase 6, con límites. |
| **Bancos (PSD2, solo lectura)** | Agregador regulado: GoCardless Bank Account Data, Enable Banking, Tink o Salt Edge (**verificar cuál acepta altas nuevas para particulares/autónomos en España**) | El consentimiento caduca (normalmente a los 90–180 días) y hay que renovarlo. Las categorías del banco no son fiables, así que se recategoriza con reglas + IA. Pagos (PIS): fuera de alcance. |
| **Uber / Bolt** | — | **No hay API pública de ganancias para conductores individuales.** Vía realista: importar los resúmenes semanales (CSV/PDF descargables) + registro por voz al cerrar el turno. Nada de scraping de sus apps, que incumpliría sus condiciones. |
| **Formularios de tus webs** | Endpoint webhook con firma HMAC por web | Sencillo. Hay que añadir campos ocultos UTM/gclid. |
| **Tramo / apps propias** | API o acceso a su base de datos Supabase | A definir: hay que ver qué expone hoy Tramo. |
| **Email saliente** | Resend / Postmark con dominio verificado (SPF/DKIM) | — |
| **Push móvil** | Web Push (VAPID) | En iPhone solo funciona con la PWA **instalada en la pantalla de inicio** (iOS 16.4+). |
| **Voz STT/TTS** | API de transcripción (p. ej. OpenAI, Deepgram) y de síntesis (OpenAI, ElevenLabs) | La Web Speech API del navegador no es fiable en una PWA de iOS. Se graba el audio y se transcribe en el servidor. |
| **Embeddings** | Proveedor de embeddings (Voyage, OpenAI) o modelo local | Anthropic no ofrece embeddings propios. |

---

## 8. Infraestructura, seguridad y RGPD
- **Datos en la UE**: Supabase en Frankfurt, VPS del worker en Hetzner (Alemania o Finlandia). Hay que revisar los DPA de cada proveedor de IA (transferencias internacionales; preferir opciones sin retención o con retención cero cuando estén disponibles).
- **Auth**: Supabase Auth con MFA TOTP obligatorio para el propietario; passkeys cuando estén disponibles. MFA "reciente" para acciones sensibles.
- **Secretos**: tokens OAuth y claves en **Supabase Vault** (cifrados), nunca en tablas en claro ni en el frontend. La `service_role` solo la usa el worker.
- **Cifrado**: TLS en tránsito y cifrado en reposo del proveedor. Cifrado adicional de columnas para datos especialmente sensibles (documentos de identidad, salud).
- **Copias**: con el plan Pro, backups diarios + PITR opcional; además, `pg_dump` cifrado semanal a un almacenamiento externo de la UE (p. ej. Hetzner Storage Box o Backblaze EU). **Probar la restauración** forma parte de la fase 1.
- **Monitorización**: Sentry (errores), logs del worker, panel de salud de integraciones y de costes de IA.
- **RGPD**: los datos de tus clientes y colaboradores te convierten en responsable del tratamiento. Hace falta registro de actividades, aviso legal en los formularios y en el primer mensaje de WhatsApp, plazo de conservación y una función de exportar y borrar los datos de un contacto.

---

## 9. MVP (fases 1 + 2 + núcleo de la 3)

**Objetivo**: que puedas usar CENTRAL OS desde el móvil cada día con **datos reales introducidos por ti**, sin integraciones externas salvo voz e IA.

Incluye:
1. Login con MFA, workspace, negocios y proyectos.
2. Chat con micrófono (STT) y respuesta hablada opcional (TTS), con streaming.
3. Herramientas: agenda (crear, consultar, conflictos), tareas, contactos, gastos e ingresos (manual + voz + foto de ticket con extracción), vehículos, turnos de conducción manuales, documentos (subir y buscar).
4. Memoria: `memory_facts` + resúmenes de conversación.
5. Recordatorios por push (PWA instalada) y resumen diario.
6. Auditoría, bandeja de aprobaciones (aunque haya poco que aprobar) y página de integraciones con estados reales.
7. Dashboard básico: hoy, semana, gasto e ingreso del mes por negocio.

**Criterios de aceptación** (se prueban con datos reales tuyos):
- "¿Qué tengo mañana?" → lista ordenada correcta, personal y negocios juntos.
- "Registra 45 € de gasolina en la furgoneta" → transacción correcta tras confirmar.
- "¿Cuánto gasté en combustible el mes pasado, comparado con el anterior?" → cifra igual a la de la consulta SQL, con desglose por vehículo.
- "Quiero estudiar una tienda de ropa" → proyecto creado con objetivos y tareas, editable.
- Un usuario colaborador de prueba **no puede** ver finanzas (test automático).

Queda fuera del MVP: WhatsApp, Google, bancos, Ads, multiagente en paralelo y automatizaciones autónomas. La arquitectura ya los contempla (tablas, guardián, conectores), así que se añaden sin rehacer nada.

---

## 10. Hoja de ruta

| Fase | Contenido | Para darla por cerrada | Estimación orientativa* |
|---|---|---|---|
| 1. Fundamentos | Monorepo, Supabase UE, migraciones núcleo, RLS + tests, auth MFA, storage, auditoría, guardián, CI | Tests RLS en verde, backup restaurado | 2–3 semanas |
| 2. Asistente | ai-gateway, coordinador, herramientas de lectura y escritura, voz, memoria, PWA + push | Criterios del MVP 1–4 | 3–4 semanas |
| 3. Gestión universal | Agenda completa (recurrencia), tareas, proyectos, finanzas (facturas, cobros, objetivos), documentos con búsqueda, dashboard | Informes mensuales cuadran con los datos | 4–5 semanas |
| 4. Operaciones | Tipos de trabajo, visitas, presupuestos bajo/medio/alto, colaboradores con portal, PDF, **WhatsApp**, formularios web, Google Calendar | Flujo lead → confirmado → PDF con un cliente real | 4–6 semanas (+ espera de aprobación de Meta) |
| 5. Multiagente | Especialistas en paralelo, automatizaciones, informes programados, niveles 3–4 | Automatización semanal estable 4 semanas seguidas | 3–4 semanas |
| 6. Marketing y web | GSC, GA4, Ads (lectura y luego escritura con límites), auditorías SEO y técnicas, atribución | Informe "qué página trae clientes y dinero" | 4–6 semanas |
| 7. Inteligencia | Comparativas cruzadas, anomalías, previsiones, objetivos | Detecta una anomalía real verificada | continuo |
| 8. Expansión | Nuevos negocios y módulos, banca PSD2, más usuarios, app nativa si hace falta | — | continuo |

*Para un desarrollador a tiempo parcial con asistencia de IA. No son plazos comprometidos.

---

## 11. Riesgos técnicos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| El modelo "inventa" una cifra | Alto | Las cifras salen solo de herramientas. La respuesta cita la consulta. Hay tests de evaluación con preguntas y respuestas conocidas. |
| Inyección de instrucciones vía WhatsApp, webs o documentos | Alto | Separación de privilegios, `trusted=false`, el guardián en código y aprobaciones. |
| Fuga de datos a colaboradores | Alto | RLS por defecto denegada + tests automáticos. |
| Dependencia de un proveedor de IA | Medio | ai-gateway con varios proveedores y evaluaciones para comparar. |
| Coste de IA descontrolado (agentes autónomos) | Medio | Presupuesto de tokens por run y por día, alertas y modelos pequeños para tareas simples. |
| Integraciones que cambian o se cierran | Medio | Interfaz de conectores, health checks y estado visible. |
| Limitaciones de PWA en iOS (push, audio en segundo plano) | Medio | Probar pronto en iPhone real. Si hace falta, Capacitor o React Native más adelante. |
| Alcance enorme y proyecto que no se termina | **Alto** | Fases con criterios de cierre. Nada de la fase N+1 antes de usar la fase N a diario. |
| Errores de reconocimiento de voz en importes | Medio | Confirmación breve antes de guardar datos financieros dictados. |

---

## 12. Costes mensuales estimados (uso personal + colaboradores puntuales)

| Concepto | Estimación |
|---|---|
| Supabase Pro (recomendado: el plan gratis **pausa el proyecto tras 1 semana sin actividad** y no tiene backups) | ~25 $ |
| Vercel Pro (el plan Hobby no permite uso comercial) **o** web en el mismo VPS con Coolify | 0–20 $ |
| VPS worker Hetzner (CX22/CX32) | 5–10 € |
| IA (chat diario + automatizaciones moderadas) | 20–80 € (con límite configurable) |
| Voz STT + TTS | 5–15 € |
| Embeddings | < 2 € |
| WhatsApp Cloud API | variable: plantillas de marketing y utilidad de pago por mensaje; las respuestas de servicio dentro de la ventana de 24 h son gratuitas según las tarifas actuales de Meta (verificar) |
| Agregador bancario | 0–30 € según proveedor |
| Email transaccional, Sentry | 0 € en planes gratuitos al principio |
| **Total orientativo** | **~60–180 €/mes** |

Las cifras son orientativas a fecha de hoy; hay que confirmar los precios antes de contratar.

---

## 13. Cuentas y autorizaciones que tendrás que crear tú

Por orden de necesidad:
1. **Supabase**: proyecto nuevo en región UE (ver la decisión pendiente abajo).
2. **Anthropic API** (y un proveedor de STT/TTS/embeddings).
3. **GitHub** para el repositorio; **Vercel** o un VPS.
4. *(Fase 4)* **Meta Business + WhatsApp Cloud API**: conviene empezar el trámite pronto, porque la verificación tarda.
5. *(Fase 4)* **Google Cloud**: OAuth para Calendar. *(Fase 6)* GSC, GA4 y Google Ads (solicitar el developer token con antelación).
6. *(Fase 8)* Agregador bancario PSD2.

Yo no puedo crear estas cuentas ni introducir contraseñas o claves por ti: las das de alta tú y las claves se guardan en variables de entorno o Vault.

---

## 14. Decisiones pendientes (tuyas)

1. **¿Dónde vive la base de datos?** Según tus notas, tienes Supabase con el límite de 2 proyectos gratis y Webby vive en el proyecto "tramo". Recomiendo un **proyecto Supabase propio para CENTRAL OS en el plan Pro**: son datos personales y financieros muy sensibles, no conviene mezclarlos con Tramo, y el plan gratis se pausa. Alternativa más barata: un esquema `central` dentro de un proyecto existente, con menos aislamiento.
2. **Proveedor de voz**: OpenAI (más sencillo) frente a Deepgram + ElevenLabs (más calidad, dos cuentas).
3. **Hosting web**: Vercel Pro frente a todo en un VPS de Hetzner con Coolify (más barato y más control, algo más de mantenimiento).
4. **Carpeta del proyecto** en tu ordenador y nombre del repositorio.

---
---

# PARTE B (v0.2): EMPRESA DE AGENTES EJECUTÁNDOSE EN LOCAL

## B1. Tu máquina (comprobado el 29-11-2026)

| Componente | Valor | Qué permite |
|---|---|---|
| CPU | Intel i9-12900H (14 núcleos / 20 hilos) | De sobra para la base de datos, el worker, la web y la síntesis de voz |
| RAM | 32 GB | Todo el sistema (~8–12 GB) más un modelo de IA cargado |
| GPU | **RTX 4060 Laptop, 8 GB de VRAM** | Modelos de **7–8B** cómodos (Q4, ~5 GB), Whisper en GPU y embeddings. Modelos de 14B o más: lentos o no caben |
| Disco | 221 GB libres de 953 | Suficiente para modelos (~20 GB), datos y documentos al principio |
| Software | Docker 29 + WSL2 instalados; Ollama **no instalado** | La base para levantarlo todo con Docker Compose |

**Conclusión honesta:** puedes tener **todo corriendo en local**: datos, documentos, agentes, voz y automatizaciones. El punto débil es la **inteligencia del modelo local**. Un modelo de 8B clasifica, extrae datos de un ticket, transcribe y responde preguntas sencillas con herramientas de forma aceptable. Coordinar a varios agentes, razonar sobre finanzas cruzando datos o redactar análisis de negocio lo hace claramente peor que un modelo grande en la nube. Ver la decisión B6.

## B2. La empresa de agentes

CENTRAL OS se organiza como una empresa: tú eres el **propietario y presidente**, por encima hay una **directora general** (la secretaria con la que hablas) y debajo hay departamentos con puestos. Cada puesto es un agente con ficha propia.

```
                         TÚ (propietario · aprueba lo sensible)
                                        │
                     DIRECCIÓN GENERAL: "Secretaria ejecutiva"
                      (coordinadora · única con la que hablas)
                                        │
 ┌───────────┬──────────┬──────────────┼──────────────┬───────────┬────────────┐
ADMINISTR.  FINANZAS  OPERACIONES   COMERCIAL     MARKETING   TECNOLOGÍA  ESTRATEGIA
PERSONAL    · Contable · Jefe de    · Atención    · SEO       · Técnico   · Investigador
· Agenda    · Analista   operaciones  WhatsApp    · Analista    web         mercado
· Recorda-  · Conduc-  · Planifica-  · Gestor de    web       · Monitor   · Inversiones
  torios      ción       dor/colab.    presupuestos · Ads        sistema
· Aprendizaje           · Documentos                            (salud,
                                                                 backups)
```

### Ficha de cada agente (tabla `agents`, ampliada)
| Campo | Ejemplo (Contable) |
|---|---|
| `department`, `title`, `reports_to` | Finanzas · Contable · Directora general |
| `mission` | Registrar y categorizar todos los movimientos, detectar facturas pendientes |
| `tools` | `finance.*` (lectura y escritura interna), `documents.read`, `ocr.extract` |
| `autonomy` | Nivel 3 en registrar y categorizar; nivel 1 en todo lo demás |
| `model_profile` | `local-small` (clasificación) / `strong` (informe mensual) |
| `schedule` | Cada día a las 08:00 revisa tickets nuevos; el día 1 de cada mes prepara el cierre |
| `budget` | Tiempo y tokens máximos por ejecución y por día |
| `kpis` | % de movimientos sin categorizar, facturas vencidas detectadas |

### Cómo trabaja la empresa
- **Bandeja de tareas interna** (`agent_tasks`): la directora general asigna tareas a los departamentos y los agentes pueden pedirse ayuda entre sí **a través de ella**, nunca saltándose la jerarquía. Así cada encargo queda registrado y ninguno amplía sus permisos pidiéndoselo a otro agente.
- **Jornada laboral**: cada agente tiene horario (cron) y disparadores (mensaje nuevo, factura que vence…). Ejecuta, deja resultado y, si necesita algo de ti, abre una **solicitud de aprobación**.
- **Parte diario**: a la hora que elijas, la directora general te da un resumen de qué hizo cada departamento, qué queda pendiente y qué necesita tu aprobación, por texto o por voz.
- **Evaluación de desempeño**: cada agente tiene KPIs y una batería de pruebas (preguntas con respuesta conocida). Si cambias de modelo o de instrucciones, se repiten las pruebas antes de "contratar" la nueva versión.
- **Contratar un agente nuevo** = crear una ficha nueva (departamento, misión, herramientas, nivel de autonomía). No hace falta reprogramar el sistema.

### Lo que los agentes NO hacen
- **No se reprograman a sí mismos ni modifican CENTRAL OS**: el código lo cambias tú (con Claude Code). Un agente que pudiera editar el sistema podría quitarse sus propias restricciones.
- No mueven dinero, no cambian permisos ni políticas y no aceptan precios en tu nombre (ver §6).

## B3. Instalación local

Todo se levanta con **Docker Compose** en tu portátil, salvo Ollama, que conviene instalar nativo en Windows para usar la GPU sin complicaciones.

| Servicio | Tecnología | Recursos aprox. |
|---|---|---|
| Base de datos + Auth + Storage | **Supabase self-hosted** (Postgres 16 + pgvector + RLS) | 2–3 GB RAM |
| Web / PWA | Next.js (modo producción) | 0,5 GB |
| Worker (cola, cron, agentes) | Node + pg-boss | 0,5–1 GB |
| Modelos de IA | **Ollama** (nativo, GPU) | 5–6 GB de VRAM |
| Transcripción de voz | **faster-whisper** (large-v3-turbo, GPU) | ~1,5 GB de VRAM |
| Voz de respuesta | **Piper** (voces en español, CPU) | < 0,5 GB |
| Embeddings | `bge-m3` (multilingüe) vía Ollama | ~1 GB |
| Automatizaciones auxiliares (opcional) | n8n self-hosted | 0,5 GB |
| Proxy HTTPS | Caddy | mínimo |
| Acceso desde el móvil | **Tailscale** (red privada) | — |
| Solo los webhooks públicos (WhatsApp, formularios) | **Cloudflare Tunnel** limitado a esas rutas | — |

¿Por qué Supabase self-hosted y no un Postgres a pelo? Porque es el mismo código que en la nube: si algún día quieres mover CENTRAL OS a un servidor, no se reescribe nada.

**Reparto de la GPU (8 GB):** Ollama carga un modelo de chat de ~5 GB, Whisper ocupa ~1,5 GB y los embeddings ~0,5–1 GB. Cabe justo. Si se queda corto, Ollama descarga los modelos que no se están usando y los vuelve a cargar en pocos segundos.

### Perfiles de modelo (se configuran por agente)
| Perfil | Uso | Local | Opción en la nube |
|---|---|---|---|
| `local-small` | clasificar, extraer datos, consultas simples, resúmenes | modelo de 7–8B con buen tool calling (p. ej. la familia Qwen3 de 8B; se elige con pruebas) | — |
| `vision` | tickets, facturas y fotos de visitas | modelo de visión de ~7B | — |
| `strong` | coordinadora, análisis financieros y de negocio, presupuestos | 8B (calidad limitada) | Claude Sonnet vía API |

El `ai-gateway` del diseño original permite cambiar de perfil **por agente** sin tocar el código.

## B4. Qué cambia por funcionar en local

| Tema | Consecuencia | Solución |
|---|---|---|
| **El portátil tiene que estar encendido** | Si se suspende o se apaga, los agentes no trabajan y WhatsApp no recibe nada | Desactivar la suspensión con el cargador conectado, arrancar los servicios al iniciar Windows, controlar las horas de reinicio de Windows Update. A medio plazo: un mini-PC o un servidor pequeño dedicado |
| **Acceso desde el móvil fuera de casa** | La app no está en internet | Tailscale: el móvil entra a tu red privada sin abrir puertos. La app **no** queda expuesta públicamente |
| **Webhooks de WhatsApp y formularios** | Meta y tus webs necesitan una URL pública HTTPS | Cloudflare Tunnel **solo** para `/webhooks/*`, con verificación de firma. Si el portátil está apagado, Meta reintenta durante un tiempo y después se pierden mensajes, así que el tiempo encendido importa |
| **Push en iPhone** | Web Push pasa por los servidores de Apple y Google (es inevitable) | Sin cambios: el contenido sensible no va en la notificación, solo un aviso |
| **Copias de seguridad** | Si el portátil se rompe o lo roban, se pierde todo | `pg_dump` + documentos **cifrados** cada noche a un disco externo y una copia cifrada fuera de casa (p. ej. Backblaze/Hetzner en la UE). Probar la restauración en la fase 1 |
| **Seguridad física** | Los datos están en tu portátil | Activar **BitLocker** en el disco, contraseña de Windows fuerte y MFA en la app |
| **Integraciones externas** | Google, Meta y los bancos siguen estando en internet | Los conectores corren en local y llaman a esas APIs; las claves se guardan cifradas en local |
| **Privacidad** | Ventaja grande: con modelos locales tus datos **no salen de tu ordenador** | Si usas Claude para el perfil `strong`, solo se envía lo necesario para esa consulta, y puedes marcar ámbitos como "solo local" (p. ej. salud o documentos personales) |

## B5. Costes en local

| Concepto | Estimación mensual |
|---|---|
| Servidores en la nube | **0 €** |
| Electricidad (portátil 24/7, ~50–90 W) | ~10–15 € |
| Copia de seguridad externa cifrada | 0–5 € |
| Cloudflare Tunnel, Tailscale (plan personal) | 0 € |
| Claude API para el perfil `strong` (opcional, con límite) | 0–40 € |
| WhatsApp (plantillas) | variable, según Meta |
| **Total** | **~10–60 €/mes** (frente a ~60–180 € en la nube) |

## B6. Decisión clave: qué cerebro usa la directora general

1. **Híbrido (recomendado):** datos, documentos, voz y agentes rutinarios en local. La coordinadora y los análisis complejos usan Claude, con ámbitos marcados como "solo local" y un límite de gasto. Es lo más parecido a una "secretaria" que entienda bien lo que le dices.
2. **100 % local:** nada sale de tu ordenador salvo las integraciones. Tiene más privacidad y cuesta casi 0 €, pero con 8 GB de VRAM la coordinadora se equivocará más: entenderá peor peticiones ambiguas y elegirá peor las herramientas. Se puede empezar así y cambiar un agente al perfil `strong` cuando se quede corto, sin tocar el código.

## B7. Ajustes a la hoja de ruta

- **Fase 1** suma: Docker Compose con todos los servicios, Ollama + Whisper + Piper, Tailscale, BitLocker, backup nocturno cifrado probado y arranque automático al encender.
- **Fase 2** suma: pruebas comparativas de modelos locales con 30–50 preguntas reales tuyas ("¿qué tengo mañana?", "registra 45 € de gasolina"…) para elegir el modelo y ver si el perfil `strong` local basta.
- **Fase 5 (multiagente)** pasa a ser **"Puesta en marcha de la empresa"**: organigrama, fichas de agente, bandeja de tareas interna, jornadas, parte diario y evaluaciones de desempeño.
- Lo demás se mantiene.

---
---

# PARTE C (v0.3, borrador para validar): LA TORRE CENTRAL OS

> Sustituye al organigrama plano de B2. La empresa se organiza en **plantas**. Cada planta es un área con un **gerente** y **empleados** especializados. El trabajo se hace mediante **procesos con etapas** definidos de antemano. Pendiente de tu validación antes de implementarlo.

## C1. Reglas de la jerarquía

1. **Tú → Directora general → Gerentes → Empleados.** Tú solo hablas con la directora. Puedes "bajar" a cualquier planta para mirar, pero las órdenes entran siempre por arriba.
2. **Los empleados responden a su gerente.** Si un empleado necesita algo de otra planta, se lo pide a su gerente, el gerente se lo pide al de la otra planta y queda registrado.
3. **El gerente es el dueño de los procesos de su planta**: decide qué empleado hace cada etapa, revisa el resultado y solo sube a la directora lo terminado o lo que necesita decisión.
4. **Las etapas con 🔒 requieren tu aprobación.** La lista de etapas 🔒 la decides tú (niveles de autonomía, §6). Los agentes no pueden cambiarla.
5. **Un empleado es una configuración, no un programa**: instrucciones + herramientas + permisos + modelo. Tener 50 empleados no cuesta 50 veces más. Solo consume recursos el que está trabajando, y en local se ejecutan **por turnos en una cola** (la GPU de 8 GB atiende uno o dos a la vez).
6. **Todo proceso deja rastro**: qué etapa, qué empleado, cuánto tardó, qué produjo y quién aprobó.

## C2. Las plantas

| Planta | Área | Gerente | Empleados |
|---|---|---|---|
| **Ático (P7)** | Dirección general | **Directora general** | Coordinadora de procesos · Control de calidad · Auditor |
| **P6** | Marketing | **Gerente de marketing** | 13 en 4 equipos (SEO, Analítica, Publicidad, Marca y lanzamientos) |
| **P5** | Comercial | **Gerente comercial** | Recepción de leads · Cualificador · Presupuestador · Redactor de propuestas · Seguimiento · Reseñas |
| **P4** | Operaciones | **Gerente de operaciones** | Planificador · Coordinador de colaboradores · Logística y material · Control de calidad de obra · Postventa |
| **P3** | Finanzas | **Director financiero** | Contable · Conciliador bancario · Facturación y cobros · Fiscal · Analista financiero · Conducción y vehículos |
| **P2** | Estrategia e inversiones | **Director de estrategia** | Investigador de mercado · Analista de competencia · Analista de viabilidad · Gestor de inversiones · Gestor de proyectos |
| **P1** | Vida personal | **Asistente personal** | Agenda · Salud · Recordatorios · Viajes · Aprendizaje · Trámites |
| **Planta baja** | Recepción y archivo | **Jefa de recepción** | Recepcionista · Archivista · Memoria |
| **Sótano** | Sala de máquinas (Tecnología) | **Jefe de sistemas** | Monitor · Copias de seguridad · Seguridad · Integraciones · Control de costes de IA |

**Total: 9 gerentes + 52 empleados = 61 agentes** (más que los 19 de antes porque ahora cada etapa tiene su especialista).

### Ático: Dirección general
- **Directora general**: habla contigo, reparte el trabajo entre plantas y te da el parte diario.
- **Coordinadora de procesos**: vigila que ningún proceso se quede atascado en una etapa y reclama al gerente correspondiente.
- **Control de calidad**: antes de que una respuesta te llegue, comprueba que las cifras salen de datos reales y marca qué es dato, estimación o hipótesis.
- **Auditor**: solo lectura. Revisa el registro de acciones y avisa si algo se salió de sus permisos.

### P6: Marketing
Marketing trabaja para **todos tus negocios y webs** (hoy armamuebles, obralocalmadrid y mudanzas360) y para **cada negocio nuevo** que crees. Cada web es como un "cliente interno" del departamento.

| Equipo | Empleados | Qué hacen |
|---|---|---|
| **SEO** | Jefe de SEO (subgerente) · Auditor técnico · Arquitecto de estructura · Investigador de palabras clave · Redactor de contenidos · SEO local | Que tus páginas aparezcan en Google: rastreo, indexación, velocidad, estructura de la web, enlazado interno, contenidos, Google Business Profile |
| **Analítica** | Analista web · Especialista en conversión · Analista de atribución | De dónde entran los clientes, por qué página llegan, dónde se quedan, dónde se van, qué formularios fallan y **qué canal trae clientes y dinero** |
| **Publicidad** | Gestor de Google Ads · Creativo de anuncios | Campañas, palabras clave, coste por cliente, anuncios nuevos, siempre dentro de tu límite de gasto |
| **Marca y lanzamientos** | Lanzador de negocios · Gestor de redes (futuro) | Poner en marcha el marketing de un negocio nuevo: nombre, mensaje, web inicial, SEO local, primera campaña |

### P5: Comercial
- **Recepción de leads**: lee WhatsApp y formularios.
- **Cualificador**: recoge los datos que exige cada tipo de trabajo (mudanza: origen, destino, plantas, ascensor, inventario, fotos; reforma: superficie, medidas, estado, materiales, fotos).
- **Presupuestador**: calcula las opciones baja, media y alta, con supuestos e incertidumbres.
- **Redactor de propuestas**: prepara el PDF.
- **Seguimiento**: recuerda al cliente a las 24 h, a las 72 h y a los 7 días.
- **Reseñas**: tras un trabajo terminado y cobrado, pide una reseña **real** al cliente.

### P4: Operaciones
- **Planificador**: calendario de trabajos y visitas.
- **Coordinador de colaboradores**: asigna, confirma y controla los pagos acordados.
- **Logística y material**: furgoneta, material y desplazamientos.
- **Control de calidad de obra**: fotos de antes y después, y checklist de cierre.
- **Postventa**: incidencias y reclamaciones.

### P3: Finanzas
- **Contable**: registra movimientos (voz, ticket, banco).
- **Conciliador bancario**: cuadra los movimientos del banco con los registros.
- **Facturación y cobros**: facturas, vencimientos y avisos de impago.
- **Fiscal**: estima IVA e IRPF trimestrales. Es orientación, no asesoría oficial.
- **Analista financiero**: beneficio real, comparativas y anomalías.
- **Conducción y vehículos**: turnos de Uber y Bolt, combustible, mantenimiento, €/hora y €/km.

### P2: Estrategia e inversiones
- **Investigador de mercado** y **Analista de competencia**: demanda, precios publicados, reseñas y competidores.
- **Analista de viabilidad**: números de un negocio nuevo (inversión, costes, punto de equilibrio), siempre marcados como estimación.
- **Gestor de inversiones**: República Dominicana, inmuebles y otros proyectos.
- **Gestor de proyectos**: crea proyectos con objetivos, tareas y fechas, y vigila que avancen.

### P1: Vida personal
- **Agenda**.
- **Salud**: citas médicas y dentista. Es un ámbito **solo local**: estos datos no se envían nunca a un modelo en la nube.
- **Recordatorios**, **Viajes** y **Aprendizaje** (cursos, libros, vídeos).
- **Trámites**: ITV, seguros, renovaciones y documentos que caducan.

### Planta baja: Recepción y archivo
- **Recepcionista**: todo lo que entra (WhatsApp, formularios, emails, documentos, fotos) pasa por aquí. Lo clasifica y lo envía a la planta correcta.
- **Archivista**: guarda y relaciona documentos y fotos.
- **Memoria**: extrae y guarda hechos y decisiones importantes de tus conversaciones (§5).

### Sótano: Sala de máquinas
- **Monitor**: salud de los servicios.
- **Copias de seguridad**: backup nocturno y prueba de restauración.
- **Seguridad**: accesos y alertas.
- **Integraciones**: estado de las conexiones con WhatsApp, Google y el banco.
- **Control de costes de IA**: tokens y gasto por agente y por día.

## C3. Procesos con etapas

Cada proceso es una **plantilla** (tabla `process_definitions`) con sus etapas. Cada etapa tiene: empleado responsable, entrada, salida esperada, duración típica y si requiere 🔒 tu aprobación. Cada vez que se ejecuta queda registrado (`process_runs` + `stage_runs`).

### Marketing

**M1. Auditoría SEO completa** (mensual por web; semanal la versión ligera)
| # | Etapa | Responsable | Produce |
|---|---|---|---|
| 1 | Rastreo de la web | Auditor técnico | Mapa de todas las URLs, estados y redirecciones |
| 2 | Revisión técnica | Auditor técnico | Indexación, velocidad, móvil, errores, HTTPS, sitemap, robots |
| 3 | Revisión de estructura | Arquitecto de estructura | Jerarquía de páginas, URLs, enlazado interno, encabezados, datos estructurados |
| 4 | Revisión de contenido | Redactor de contenidos | Páginas flojas, duplicadas o que no responden a lo que busca la gente |
| 5 | Posiciones y oportunidades | Investigador de palabras clave | Qué búsquedas suben y bajan, y cuáles casi llegan a la primera página |
| 6 | Comparativa con competidores | Investigador de palabras clave | Qué tienen ellos que tú no |
| 7 | Priorización | Jefe de SEO | Lista de mejoras ordenada por impacto y esfuerzo |
| 8 | Informe y plan | Jefe de SEO → Gerente de marketing | Informe para tu parte diario |
| 9 | 🔒 Aprobación | Tú | Qué mejoras se hacen (o autonomía nivel 4 para las técnicas) |
| 10 | Ejecución | Auditor técnico / Arquitecto / Redactor | Cambios aplicados en la web |
| 11 | Verificación a 2–4 semanas | Jefe de SEO | ¿Mejoró la posición o el tráfico? Resultado medido, no supuesto |

**M2. Mejora de la estructura de una web**
1. Inventario de páginas y de lo que busca la gente.
2. Propuesta de nueva estructura (categorías, servicios por zona).
3. Mapa de redirecciones, para que no se pierda posicionamiento.
4. 🔒 Tu aprobación.
5. Implementación.
6. Comprobación de enlaces rotos e indexación.
7. Seguimiento durante 4 semanas.

**M3. Página nueva**
1. Investigación de palabras clave.
2. Guion de la página.
3. Redacción.
4. Revisión de calidad: sin datos inventados, solo reseñas reales.
5. 🔒 Aprobación.
6. Publicación.
7. Solicitud de indexación.
8. Seguimiento de posiciones.

**M4. Viaje del cliente** (semanal, el proceso que pediste para ver "cómo entran y dónde se quedan")
| # | Etapa | Responsable | Pregunta que responde |
|---|---|---|---|
| 1 | Fuentes de entrada | Analista web | ¿Llegan desde Google orgánico, anuncios, Maps, directo, redes? |
| 2 | Páginas de aterrizaje | Analista web | ¿Por qué página entran? |
| 3 | Recorrido | Especialista en conversión | ¿Qué páginas visitan después y cuánto tiempo pasan? |
| 4 | Abandonos | Especialista en conversión | ¿En qué página o en qué campo del formulario se van? |
| 5 | Contactos | Analista de atribución | ¿Cuántos rellenan el formulario o escriben por WhatsApp? |
| 6 | Clientes y dinero | Analista de atribución | ¿Cuántos de esos contactos acabaron contratando y por cuánto? (cruce con Comercial y Finanzas) |
| 7 | Conclusiones | Gerente de marketing | Qué páginas y canales dan dinero y cuáles no |

**M5. Optimización de anuncios** (cada 2–3 días)
1. Recogida de datos.
2. Diagnóstico.
3. Propuesta (pausar, ajustar o crear anuncios).
4. 🔒 Aprobación si se supera tu límite o se crea algo nuevo.
5. Aplicación.
6. Medición a 7 días.

**M6. Lanzamiento de un negocio nuevo** (lo inicia Estrategia cuando tú dices "sí")
1. Posicionamiento y mensaje.
2. Nombre y marca.
3. Web mínima con estructura SEO.
4. Ficha de Google Business Profile.
5. Campaña de prueba con presupuesto pequeño 🔒.
6. Medición a 30 días.
7. Decisión: seguir, ajustar o parar.

### Comercial

**V1. Del mensaje al trabajo confirmado**
| # | Etapa | Responsable |
|---|---|---|
| 1 | Recepción y clasificación | Recepcionista (planta baja) → Recepción de leads |
| 2 | Identificar al cliente (nuevo o existente) | Recepción de leads |
| 3 | Recoger los datos que faltan | Cualificador |
| 4 | ¿Hace falta visita? Si sí, se programa | Cualificador → Planificador (P4) |
| 5 | **Presupuesto (proceso V2)** | Presupuestador |
| 6 | 🔒 Tu aprobación del precio | Tú |
| 7 | Envío al cliente | Redactor de propuestas |
| 8 | Seguimiento a 24 h, 72 h y 7 días | Seguimiento |
| 9 | El cliente acepta precio, fecha y condiciones | Seguimiento |
| 10 | 🔒 Confirmación final | Tú |
| 11 | PDF de confirmación y envío | Redactor de propuestas |
| 12 | Traspaso a Operaciones | Gerente comercial → Gerente de operaciones |

**V2. Presupuesto** (subproceso de V1)
1. Comprobar que los datos están completos según el tipo de trabajo.
2. Calcular horas, personas, vehículos y material.
3. Aplicar tus tarifas y costes reales registrados en Finanzas.
4. Comparar con trabajos parecidos anteriores.
5. Preparar las opciones baja, media y alta, cada una con sus supuestos.
6. Señalar las incertidumbres ("sin fotos del trastero, +/- 2 h").
7. Revisión del gerente comercial.
8. 🔒 Tu aprobación.

**V3. Reseña tras el trabajo**
1. El trabajo está cerrado y cobrado.
2. Mensaje de agradecimiento.
3. Petición de reseña real.
4. Se registra si la deja.

### Operaciones

**O1. Ejecución de un trabajo**
1. Preparación: material, vehículo y ruta.
2. Asignación del equipo.
3. 🔒 Envío de la propuesta a los colaboradores.
4. Confirmación de los colaboradores.
5. Comprobación el día anterior (cliente, equipo, clima, acceso).
6. Ejecución, con fotos de antes y después.
7. Cierre con checklist.
8. Aviso de cobro a Finanzas.
9. Petición de reseña a Comercial (V3).
10. Cálculo de la rentabilidad del trabajo.

### Finanzas

**F1. Gasto por voz o ticket**
1. Captura.
2. Extracción de importe, fecha, comercio y categoría.
3. Confirmación contigo.
4. Registro.
5. Comprobación de duplicados.

**F2. Cierre mensual** (día 1)
1. Revisar que no quede nada sin categorizar.
2. Conciliación con el banco.
3. Facturas pendientes de cobro y de pago.
4. Beneficio por negocio y por actividad (incluida la conducción).
5. Comparativa con meses anteriores.
6. Detección de anomalías.
7. Revisión del director financiero.
8. Informe para ti.

**F3. Cobros**
1. La factura vence.
2. Recordatorio amable al cliente 🔒 (o automático si lo autorizas).
3. Segundo aviso.
4. Escalado a ti.

### Estrategia

**E1. Estudio de un negocio nuevo**
1. Idea y objetivo.
2. Investigación de mercado.
3. Competencia.
4. Demanda (búsquedas y zona).
5. Números de viabilidad, siempre marcados como estimación.
6. Riesgos.
7. Recomendación.
8. 🔒 Tu decisión.
9. Si dices sí: el Gestor de proyectos crea el proyecto y Marketing arranca el proceso M6.

### Vida personal

**P1. Cita nueva**
1. Captura.
2. Comprobación de conflictos.
3. Creación.
4. Recordatorios a 7 días, 1 día y 2 horas.
5. Después de la cita, pregunta qué toca ahora (próxima revisión).

### Sótano

**T1. Revisión nocturna**
1. Copia de seguridad.
2. Prueba de restauración (semanal).
3. Estado de las integraciones.
4. Gasto de IA del día.
5. Errores de agentes.
6. Informe al parte diario.

## C4. Cambios en el modelo de datos

| Tabla | Nuevo |
|---|---|
| `floors` | planta, nombre, orden, gerente |
| `teams` | equipo dentro de una planta (p. ej. SEO dentro de Marketing), subgerente |
| `agents` | + `floor_id`, `team_id`, `manager_id`, `level` (`director`, `gerente`, `subgerente`, `empleado`) |
| `process_definitions` | nombre, planta dueña, disparador (petición, cron, evento), versión |
| `stage_definitions` | proceso, orden, nombre, rol responsable, requiere aprobación, duración típica, subproceso |
| `process_runs` | ejecución de un proceso: negocio o web afectada, estado, inicio y fin |
| `stage_runs` | ejecución de cada etapa: empleado, fase (analizando, ejecutando…), progreso, resultado, aprobación vinculada |

La oficina 3D leerá exactamente estas tablas: plantas → equipos → empleados → procesos → etapas.

## C5. Cómo se verá en la oficina 3D (propuesta)
- **Vista torre**: el edificio en corte, con las 9 plantas a la vista. Cada planta se ilumina según su actividad y muestra un número con sus procesos en curso.
- **Entrar en una planta**: ascensor animado. Dentro, el despacho del gerente y las mesas de los empleados por equipos.
- **Encargos entre plantas**: viajan por el hueco del ascensor.
- **Panel de procesos**: cada proceso como una tira de etapas (1 → 2 → 3 …) con la etapa actual iluminada, el empleado que la hace, su fase y el tiempo que lleva.
