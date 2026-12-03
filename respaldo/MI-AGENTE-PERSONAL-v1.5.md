# MI AGENTE PERSONAL — Documento maestro de requisitos

**Versión 1.5** · 1 de diciembre de 2026 · basada en la versión 1.2 de Luis. Incluye las ideas del 1-12-2026 (010–021), lo que salió de la Fase 0 (022–027) y el plan completo de fases (sección 8).

> Este documento es la referencia del proyecto. Cada idea nueva de Luis se incorpora aquí con su número, su descripción, sus requisitos y su estado. No se inventan funcionalidades que Luis no haya pedido.

---

## 1. Objetivo general
Una aplicación de IA que funcione como una empresa digital: Luis habla con **un único asistente personal** (la Directora, con Gemini), que recibe sus instrucciones y las pasa a un **gerente general** (el agente Director), que reparte el trabajo entre **departamentos especializados** (los agentes) y devuelve los resultados. Luis conserva siempre el control de las decisiones.

## 2. Arquitectura (cómo queda en Núcleo)
| Pieza del documento | En Núcleo | Con qué funciona |
|---|---|---|
| Asistente personal | **Directora** (panel y app del móvil) | Gemini Live: voz y texto |
| Gerente general | **Director** | Claude Code en el PC |
| Departamentos | 13 agentes: Estrategia, Finanzas, Operaciones, Clientes, SEO, Marketing, Competencia, Desarrollo, Auditoría, Calidad, Agenda, Seguridad, Investigación y Datos | Claude Code en el PC, con turnos fijos |
| Bandeja central | Agentes › Bandeja | Supabase |

## 3. Flujo de comunicación (objetivo)
1. Luis habla con la Directora.
2. La Directora pasa la petición al Director.
3. El Director la analiza y la asigna al departamento.
4. El departamento trabaja y entrega el resultado al Director.
5. El Director informa a la Directora.
6. La Directora se lo presenta a Luis, que puede seguir preguntando o pedir cambios sobre ese mismo trabajo.

---

## 4. Lista maestra de funcionalidades

| N.º | Funcionalidad | Estado |
|---|---|---|
| 001 | Búsqueda inteligente de servicios cercanos | Definida · **falta** |
| 002 | Presentación de resultados e informes en la app | Definida · **parcial** |
| 003 | Gestión de llamadas, citas y recordatorios | Definida · **parcial** |
| 004 | Gerente general de IA | Definida · **parcial** |
| 005 | Comunicación entre departamentos | Definida · **parcial** |
| 006 | Bandeja central de trabajos | Definida · **parcial** |
| 007 | Conversación directa con un departamento sobre un trabajo | Definida · **parcial** |
| 008 | Reorganización de la interfaz | Definida · **en curso** |
| 009 | Asistente personal como único interlocutor principal | Definida · **parcial** |
| 010 | Rediseño de la página Empresa | Nueva · falta |
| 011 | Rediseño de Finanzas personales con historial completo | Nueva · falta |
| 012 | Rediseño del Banco (Santander e Imagin) | Nueva · falta |
| 013 | Análisis de los agentes debajo de cada web | Nueva · parcial |
| 014 | Calendario con colores vivos y leyenda de agentes | Nueva · parcial |
| 015 | Agentes: orden de pestañas y contadores que se borran | Nueva · **hecha** |
| 016 | Explicar el consumo de los agentes con el plan de Claude | Nueva · **hecha** |
| 017 | Auditoría de las webs a demanda | Nueva · falta |
| 018 | Del aviso a la solución: cambios preparados y subidos con aprobación | Nueva · falta |
| 019 | Equipo: barra de pagos por persona que se entienda | Nueva · falta |
| 020 | Núcleo como proyecto «en marcha» | Nueva · **hecha** |
| 021 | Directora: «agrega estas imágenes y mándaselas a Marketing» de verdad | Nueva · **falla** (ver Fase 0, A1) |
| 022 | Un solo menú y estructura nueva: cada dato en un solo sitio | Fase 0 · falta |
| 023 | «Hoy» empieza por lo que tienes que hacer hoy | Fase 0 · falta |
| 024 | Página de Clientes de verdad (lista de clientes con WhatsApp, llamada y correo) | Fase 0 · falta |
| 025 | Reglas visuales únicas: colores con significado, un juego de iconos, números y fechas iguales en todo el panel | Fase 0 · falta |
| 026 | Que los agentes gasten menos uso del plan (leer resúmenes, menos pasos, sin turnos repetidos) | Fase 0 · falta |
| 027 | Pantallas sin datos: una línea en vez de tarjetas y gráficas vacías | Fase 0 · falta |

---

## 5. Detalle de cada funcionalidad

### 001 · Búsqueda inteligente de servicios
«Búscame un fisioterapeuta cerca de casa». Con permiso de ubicación, buscar profesionales cercanos, comparar distancia, precio (si existe), especialidad y valoraciones, ventajas y desventajas, y presentar las mejores opciones para que Luis elija. Vale para restaurantes, médicos, talleres y otros servicios.
**Estado:** falta. **Requisitos:** permiso de ubicación en el panel y en la app; búsqueda con Google (búsqueda y mapas) desde la Directora; resultado en tarjetas con mapa, distancia, valoración y botones de llamar o abrir en Maps. Nada se reserva sin confirmación.

### 002 · Presentación de resultados e informes
Los resultados se ven dentro de la app (resúmenes, comparaciones, recomendaciones, mapas, informes interactivos). PDF o Excel solo cuando la tarea lo pida.
**Estado:** parcial (informes en Markdown y Bandeja). **Falta:** vista de trabajo con resultado bien presentado, comparativas y mapas.

### 003 · Llamadas, citas y recordatorios
«Ponme un recordatorio mañana a las 11 para llamar al fisioterapeuta». Crear recordatorios, organizar llamadas, mostrar pendientes, avisar a Luis y pedir confirmación antes de reservas o compromisos externos.
**Estado:** parcial (la Directora apunta eventos en la agenda con confirmación). **Falta:** aviso en el móvil a la hora del recordatorio en la app Android.

### 004 · Gerente general de IA
El Director recibe las peticiones de la Directora, decide qué departamento las hace, supervisa, recibe los resultados y los devuelve a la Directora. Luis no habla directamente con el gerente.
**Estado:** parcial (el Director existe; hoy la Directora encarga directamente al departamento). **Falta:** que toda petición pase por el Director y que el resultado vuelva por él.

### 005 · Comunicación entre departamentos
Los agentes se piden cosas entre ellos para una tarea concreta.
**Estado:** parcial (encargos entre agentes). **Falta:** que el resultado vuelva al que lo pidió y cierre el trabajo original.

### 006 · Bandeja central de trabajos
Un apartado con todos los trabajos: **nuevos, en proceso, terminados, pendientes de aprobación, que necesitan modificaciones y rechazados**. Cada uno con nombre, departamento, fecha, estado, descripción, resultados y adjuntos. Luis puede abrir cualquiera.
**Estado:** parcial (la Bandeja actual muestra propuestas, información e informes). **Falta:** los trabajos (encargos) con esos 6 estados y su ficha completa.

### 007 · Conversación directa sobre un trabajo
Abrir un trabajo terminado y seguir con el departamento: preguntar por qué, pedir alternativas, cambiar público o presupuesto, pedir modificaciones o aprobar. El agente conserva el contexto de ese trabajo. Una vez aprobado, el departamento sigue ejecutando lo autorizado.
**Estado:** parcial (hay chat por agente, pero sin el contexto de un trabajo concreto).

### 008 · Reorganización de la interfaz
Interfaz moderna, limpia y ordenada; distinguir asistente, gerente, departamentos, conversaciones, bandeja de trabajos, pendientes, informes y sugerencias.
**Estado:** en curso (secciones nuevas: Equipo, Bandeja, Recomendaciones, Segundo cerebro, Empresa).

### 009 · Asistente personal como interlocutor principal
Luis habla sobre todo con la Directora; los chats de los agentes son secundarios.
**Estado:** parcial (la Directora hace encargos y consulta datos; falta que le cuente los resultados cuando llegan).

### 010 · Rediseño de Empresa
La meta del mes más visual y bonita; rojo para pérdidas y verde para ganancias; toda la página con más color y mejor orden (ahora se ve todo blanco).

### 011 · Finanzas personales con historial
Mejor diseño de toda la página. **Historial de todo lo que se ha hecho**: movimientos, pagos, cobros y cambios, con fecha.

### 012 · Banco (Santander e Imagin)
Que cada movimiento se vea claro: color y etiqueta de **entrada** o **salida**, cuenta y banco bien identificados (no «Santander» suelto debajo); mejor flujo para revisar y clasificar.

### 013 · Análisis de los agentes debajo de cada web
Debajo de cada web, el informe del responsable (SEO, con lo de Marketing y Competencia que toque): cómo va, qué ha cambiado, por qué búsquedas llega la gente y sus propuestas, todo unido, ordenado y bonito.

### 014 · Calendario
Colores más vivos en los turnos y una **leyenda de colores de los agentes** (como la de gimnasio) para saber de quién es cada turno.

### 015 · Agentes: orden y contadores — hecha
Orden de pestañas: Equipo de agentes, Bandeja, Recomendaciones. El número de Recomendaciones se borra al verlas.

### 016 · Consumo de los agentes — hecha
Con el plan de Claude no se paga por token: los turnos gastan del **límite de uso** del plan (cada 5 horas y semanal), el mismo que estas conversaciones. Se muestra «uso del mes» y, solo para comparar, lo que costaría por API («no lo pagas»).

### 017 · Auditoría de las webs a demanda
Poder mandar a Auditoría (con SEO y Desarrollo): «revísame todo lo de las webs»: qué falla, qué funciona y cómo arreglarlo.

### 018 · Del aviso a la solución
Cada problema detectado llega con su solución. Si la solución es de código, Desarrollo la prepara en una rama de GitHub, la comprueba y la deja **pendiente de aprobación**; con el «súbelo» de Luis, la publica (main → Hostinger) y lo confirma.

### 019 · Equipo: pagos por persona
La barra de pagos por persona debe dejar claro cuánto se ha pagado frente a lo que corresponde (sueldo), no compararse solo con quien más cobró.

### 020 · Núcleo en marcha — hecha
El proyecto Núcleo figura como «en marcha».

### 021 · La Directora pasa imágenes y documentos a un departamento
Luis habla con la Directora (voz o texto, en el móvil o en el ordenador), le sube una o varias imágenes o documentos y le dice: «mándaselas a Marketing para que analice este modelo de negocio y me diga qué piensa». La Directora debe crear el trabajo **con todos los adjuntos**, confirmarlo («se lo he pasado a Marketing con 2 imágenes»), y cuando Marketing termine, contarle el resultado.
**Estado:** por revisar. El 1-12 desde el móvil no se envió (la Directora lo confundió con una tarea de Tramo para Jostin); se corrigió en la APK 4.0, pero Luis indica que sigue sin mandarlo. Hay que comprobar: versión de la APK instalada, varias imágenes a la vez, que el adjunto llegue al agente y que la respuesta vuelva a la Directora. Se revisa en la Fase 0.

---

## 6. Principios
1. Luis habla sobre todo con su asistente personal. 2. El asistente es el intermediario con el gerente general. 3. El gerente coordina los departamentos. 4. Los departamentos hacen trabajo especializado. 5. Los agentes se comunican entre sí. 6. Los resultados se centralizan en la bandeja de trabajos. 7. Luis puede revisar y modificar los resultados. 8. Los agentes conservan el contexto de sus tareas. 9. Interfaz ordenada e intuitiva. 10. Luis conserva el control y la aprobación de lo importante.

## 7. Metodología
Etapa 1: recopilar y organizar las ideas (este documento). Etapa 2: arquitectura y flujos. Etapa 3: programar. Etapa 4: probar, corregir y optimizar.

## 8. Plan de trabajo completo (v1.5, propuesto el 1-12-2026 tras la Fase 0)
**No se implementa ninguna fase sin que Luis haya revisado la anterior.** Los códigos A1…, B1…, C1… y E1… son los puntos del informe `docs/FASE-0-DEPURACION.md`.

**Cambio respecto al orden anterior (lo decide Luis).** El orden era Trabajos → Webs → Diseño. Se propone hacer antes los arreglos urgentes y la estructura nueva. Así no se rehacen páginas que luego cambian de sitio, y la Bandeja de trabajos se construye ya en su sitio definitivo.

| Fase | Qué se hace | Puntos | Cómo se prueba | Estado |
|---|---|---|---|---|
| **0 · Depuración** | Análisis completo: funcionamiento, diseño y organización | Informe Fase 0 | Luis lo revisa | **Hecha, falta tu visto bueno** |
| **1 · Arreglos urgentes** | Lo que falla o engaña, sin mover páginas de sitio. **Fotos a Marketing:** varias fotos, confirmación «enviado con N imágenes», aviso si falla; prueba contigo en el móvil. **Ficha del Director:** mostrar el turno fallido y «Reintentar». **Propuestas:** corregir las 3 «Completada» falsas; solo el agente marca «hecha». **Banco:** botón vacío fuera, tabla que no se sale en el móvil. **Todas las páginas:** fuera el marco naranja. **Cifras:** ▼100 % del día 1, negativos en rojo, puntos de miles. **Uso del plan:** menos gasto por turno y sin turnos repetidos. **Recomendaciones:** etiquetas repetidas y la de pagar Google. | A1–A9, B8, B9, B11, B12 · 021, 026 | Recorrido por cada punto en el panel y prueba de fotos en el móvil | **Hecha el 2-12** (falta la prueba de fotos con la APK 5.0 en el móvil) |
| **2 · Estructura nueva** | Primero, **un boceto para que Luis lo apruebe**: un solo menú con nombres, qué va en cada sección, nombres correctos y cada dato en un solo sitio. Después: «Hoy» con lo que hay que hacer, página de Clientes de verdad, «Solicitudes» separada de «Bandeja», menú del móvil con todas las secciones, reglas visuales únicas (colores, iconos, números, fechas) y pantallas vacías en una línea. | E1, E2, E3, E4, A10, B1, B5, C1, C2 · 008, 022–025, 027 | Luis aprueba el boceto; después, recorrido completo en ordenador, móvil y modo oscuro | Pendiente |
| **3 · Trabajos** | Circuito Directora → Director → departamento → Director → Directora. Bandeja de trabajos con 6 estados. Ficha y chat de cada trabajo. La Directora te cuenta el resultado cuando llega. «¿Lo subo?» para cambios de código. | 004, 005, 006, 007, 009, 018, B7 | Un encargo real de principio a fin | Pendiente |
| **4 · Páginas** | Empresa (meta bonita, rojo y verde). Finanzas personales con historial. Banco (entrada/salida, flujo en colores, instrucciones con el nombre Núcleo). Calendario (colores vivos y leyenda de agentes). Equipo (barra contra el sueldo). Segundo cerebro (carpetas vacías). | 010, 011, 012, 014, 019 · B2, B3, B4, B6, B10, B13, E2.4 | Página por página, con tus datos | Pendiente |
| **5 · Webs** | Informe del agente debajo de cada web (no el texto general) y auditoría de las webs a demanda. Que «Página 6» se entienda. | 013, 017 · C3, E3.4 | Auditoría real de las 3 webs | Pendiente |
| **6 · Funciones nuevas** | Búsqueda de servicios cercanos, resultados con mapas y comparativas, recordatorios que avisan en el móvil | 001, 002, 003 | Pruebas reales desde el móvil | Pendiente |

**Antes de cada fase:** copia de seguridad en `respaldo/`. **Al terminar cada fase:** resumen de lo hecho y de lo que no se pudo; Luis lo revisa antes de pasar a la siguiente.

**Cosas que tiene que hacer Luis:**
- Pausar la tarea programada «Resumen SEO diario de mis webs».
- En la Fase 1, tener el móvil a mano para la prueba de las fotos.

## 9. Circuito 018 · De la idea a la web publicada (lo primero que Luis quiere usar)

**Ejemplo:**
1. El agente de SEO avisa: «la gente busca *montaje de armarios PAX en Madrid* (140 veces al mes) y ArmaMuebles no tiene página para eso».
2. Luis contesta: «dale, trabaja en eso».
3. Se crea la página en el código de **ArmaMuebles** (no en otra web).
4. Luis la ve antes de publicarla y dice «súbelo».
5. Se publica en armamuebles.es (GitHub → Hostinger) y se comprueba en directo.
6. Semanas después, SEO mide si funcionó.

### Cómo queda el recorrido
| Paso | Quién | Qué pasa | Estado que ves |
|---|---|---|---|
| 1 | SEO, Competencia o Marketing | Propuesta con datos reales: **qué web**, qué tipo de cambio (página nueva, texto, técnica), qué búsqueda y cuántas veces se busca, de dónde sale el dato | Por decidir |
| 2 | Luis | «Dale» (o «no», o «cámbialo así»). Con la Directora, por voz, o con un botón | Aprobada |
| 3 | El agente que la propuso | Escribe el contenido: textos reales de Luis, sin precios ni reseñas inventadas | En preparación |
| 4 | Desarrollo | Abre una rama en la web que toca (`_ramas/ARMAMUEBLES`…), crea la página y la añade al sitemap, títulos y enlaces internos. Compila y pasa las comprobaciones de la skill `angular-development`. Sube **solo la rama** a GitHub | En desarrollo |
| 5 | Panel | Te enseña la página tal como quedará («Ver cómo queda», servida desde tu PC) y un resumen: qué cambia, en qué páginas, riesgo y cómo se deshace | **¿Lo subo?** |
| 6 | Luis | «Súbelo» (botón o voz) | Publicando |
| 7 | El panel (no el agente) | Junta la rama con `main` y la sube; Hostinger publica en unos 5 minutos; se comprueba en directo que la página está | Publicada · enlace |
| 8 | SEO | En sus turnos siguientes mide impresiones, clics y posición de esa búsqueda | Resultado medido |

En cualquier paso Luis puede abrir el trabajo y hablar con el agente sobre él (007).

### Estado (1-12-2026): **montado, falta la primera prueba real**
Funciona con Claude Code en el PC de Luis (su plan, sin API de pago) y su acceso a GitHub, igual que cuando lo pide en el chat.
- **Propuestas:** las propuestas saben a qué web van (`web`) y tienen los estados `en_ejecucion` → `para_subir` («¿Lo subo?») → `publicando` → `publicada`.
- **Al aprobar:** «Dale» manda la propuesta a Desarrollo, que arranca enseguida.
- **Al preparar:** Desarrollo trabaja en `_ramas\<WEB>` y sube **solo la rama**.
- **En el panel:** salen lo preparado, el enlace a los cambios en GitHub y el botón «🚀 Súbelo a la web».
- **Al publicar:** «Súbelo» le pide a Desarrollo que publique en `main`, lo compruebe en directo y avise a SEO para medir el resultado.
- **Acceso:** Desarrollo tiene acceso a `WEBS DE TRABAJO`, 90 pasos y 50 minutos.
- **Lo que se ha dejado fuera de momento, por sencillez:** el bloqueo técnico de `main` (9.5) y «Ver cómo queda» servido desde el PC (9.6). Hoy se revisan los cambios en GitHub.

### Cambios necesarios para que funcione (diseño inicial)
| # | Cambio | Dónde |
|---|---|---|
| 9.1 | Las propuestas llevan campos fijos: web, tipo de cambio, búsqueda o motivo, datos con fuente y qué se haría | `cos_oportunidades` + instrucciones de SEO, Competencia y Marketing |
| 9.2 | Tabla de trabajos con los estados de arriba, la rama, el commit, el enlace de GitHub y la URL publicada | Supabase (es la bandeja de trabajos, 006) |
| 9.3 | Al aprobar, el trabajo pasa en cadena: autor (contenido) → Desarrollo (código). Hoy el encargo vuelve solo al autor y nadie programa | Panel + `agentes.py` |
| 9.4 | Desarrollo puede trabajar en la carpeta de las webs: ahora los agentes arrancan en `central-os` y no tienen permiso para tocar `WEBS DE TRABAJO`. Además, más pasos y más tiempo para Desarrollo: compilar Angular no cabe en 40 pasos y 25 minutos | `agentes.py` |
| 9.5 | **Seguro técnico:** Desarrollo solo puede subir ramas, nunca `main`. Publicar lo hace el panel cuando tú pulsas «Súbelo». Se impone con una regla en git (gancho que bloquea `main`), no solo con instrucciones | Las 3 webs + `servidor.py` |
| 9.6 | «Ver cómo queda»: el panel sirve la compilación de la rama para verla antes de publicar | `servidor.py` |
| 9.7 | Botones «Dale», «Súbelo» y «Deshacer» en la ficha del trabajo; también por voz con la Directora | Panel + Directora |
| 9.8 | Comprobación en directo tras publicar y aviso de «publicada» (o de que Hostinger no la cogió) | `servidor.py` |
| 9.9 | Seguimiento: SEO mide el resultado de cada página publicada en sus turnos | Instrucciones de SEO |
| 9.10 | El flujo antiguo de Webby (GitHub Actions en las 3 webs) se queda sin uso. Necesitaría una clave de pago de la API; el nuevo funciona con tu plan desde el PC. **Proponer retirarlo**, con tu aprobación | Las 3 webs |

**Reglas que no cambian:** no se publica nada sin tu «súbelo». No se tocan teléfonos, precios, dominios, redirecciones ni se borran páginas sin decirlo expresamente. Nada de contenido inventado. Todo se puede deshacer (`git revert`).

**Primera prueba real:** una propuesta que ya está aprobada. Por ejemplo, «Publicar en las 3 webs el seguro y la garantía» de Competencia, empezando por una sola web.

---
*Fin del documento maestro — versión 1.5.*
