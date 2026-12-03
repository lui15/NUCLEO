# MI AGENTE PERSONAL — Documento maestro de requisitos

**Versión 1.6** · 1 de diciembre de 2026 · basada en la versión 1.2 de Luis. Incluye las ideas del 1-12-2026 (010–021), lo que salió de la Fase 0 (022–027) y el plan completo de fases (sección 8).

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
1. Luis habla con su asistente personal (voz o texto, con fotos si quiere).
2. El asistente le pasa el pedido **directamente** al agente que toca, y el agente empieza en ese momento.
3. El agente trabaja y deja su informe en el trabajo. A Luis le llega un aviso al móvil.
4. El asistente le cuenta el resultado, y Luis puede seguir hablando o pedir cambios sobre ese mismo trabajo.
5. Aparte, **el Director general** informa a Luis de cómo va toda la empresa y de qué está fallando, cuando él se lo pregunta y en su resumen periódico.

*(Cambiado el 2-12-2026 por decisión de Luis: antes todo pasaba por el Director.)*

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
| 021 | Directora: «agrega estas imágenes y mándaselas a Marketing» de verdad | Arreglada en Fase 1 · **falta probar en el móvil** |
| 022 | Un solo menú y estructura nueva: cada dato en un solo sitio | Fase 0 · falta |
| 023 | «Hoy» empieza por lo que tienes que hacer hoy | Fase 0 · falta |
| 024 | Página de Clientes de verdad (lista de clientes con WhatsApp, llamada y correo) | Fase 0 · falta |
| 025 | Reglas visuales únicas: colores con significado, un juego de iconos, números y fechas iguales en todo el panel | Fase 0 · falta |
| 026 | Que los agentes gasten menos uso del plan (leer resúmenes, menos pasos, sin turnos repetidos) | Fase 0 · falta |
| 027 | Pantallas sin datos: una línea en vez de tarjetas y gráficas vacías | Fase 0 · falta |
| 028 | El agente se enciende solo en cuanto recibe un pedido (también desde el móvil) | Fase 2 · falta |
| 029 | Informe de vuelta: aviso al móvil y la Directora te lo cuenta | Fase 2 · falta |
| 030 | Hablar con cualquier agente a través de la Directora (voz, texto, fotos) sobre un trabajo concreto | Fase 2 · falta |
| 031 | Hoy: lo que tienes que hacer desaparece cuando lo abres | Fase 7 · falta |
| 032 | Hoy: resumen de cada apartado (avisos pendientes, finanzas personales, empresa, proyectos, cada web en positivo o negativo, anuncios) | Fase 7 · falta |
| 033 | Empresa: importes de los movimientos en rojo (gasto) y verde (ganancia) | Fase 7 · falta |
| 034 | Solicitudes de clientes: las 3 webs en tarjetas bonitas (como en GESTION-TRABAJO) y debajo Nuevas / Revisadas / Todas | Fase 7 · falta |
| 035 | Banco: raya verde a la izquierda si es Imagin y roja si es Santander, y un diseño mucho mejor | Fase 7 · falta |
| 036 | Webs: resumen (visto, clics, visitantes, conversiones), luego «casi en primera página» y «las que más te enseñan»; filtro por días, semanas, mes y 3 meses; un aviso por web si los agentes tienen algo, que se abre aparte para resolverlo; pedir informe y auditoría de todas a la vez | Fase 7 · falta |
| 037 | «Tus pedidos» pasa a ser **Chat con mis agentes**: un chat con cada agente; pasar lo hablado (resumen) a otro agente, que empieza al momento; lo que se pide desde Nova va ahí; poder terminar una conversación | Fase 7 · falta |
| 038 | «Te traen ellos» cambia de nombre: análisis, informes y recomendaciones de cada turno; con un clic, al chat del agente que toca para trabajarlo, o descartarlo | Fase 7 · falta |
| 039 | Equipo de agentes: rediseño completo de la torre e historial de lo que ha hecho cada uno; que se vea el agente de anuncios | Fase 7 · falta |
| 040 | Recomendaciones: más bonitas y divididas por prioridad (todas, alta, media, baja) | Fase 7 · falta |
| 042 | Chat: el número de fuera se borra al entrar; cada agente conserva el suyo hasta abrir su chat | Hecha 2-12 |
| 043 | Apartado de Anuncios | Hecha 2-12 (sin datos de campañas hasta conectar Google Ads / Meta) |
| 044 | Botón de modo claro/oscuro visible | Hecha 2-12 (en la cabecera) |
| 045 | Los pagos fijos se marcan solos al leer el banco (mismo importe y banco) | Hecha 2-12 |
| 046 | Reorganizar el dinero: Mis cuentas (saldo por banco, de dónde entra y a dónde va) · Finanzas personales · Finanzas de la empresa · Inversiones; «¿Qué fue esto?» con sugerencia | Hecha 2-12 (Luis: «sí, las dos cosas») |
| 041 | Barra lateral sin fallos (al pasar el ratón las letras suben y se rompen) y animaciones en todo el panel | Fase 7 · falta |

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

## 8. Plan de trabajo completo (v1.6, 2-12-2026)
**No se pasa a la fase siguiente sin que Luis haya revisado la anterior.**
- Los códigos A1…, B1…, C1… y E1… son los del informe `docs/FASE-0-DEPURACION.md`; los números 001–030, los de la lista maestra.
- Antes de cada fase se hace copia en `respaldo/`. Al acabar, Luis recibe un resumen de lo hecho y de lo que no se pudo.
- Todo funciona con Claude Code en el ordenador de Luis (su plan) y con Gemini para la voz. **Sin API de pago.**

| Fase | Qué | Estado |
|---|---|---|
| 0 · Depuración | Análisis completo: funcionamiento, diseño y organización | ✅ Hecha |
| 1 · Arreglos urgentes | Lo que fallaba o engañaba | ✅ Hecha (falta probar las fotos con la APK 5.0) |
| ★ Circuito de las webs | Idea de un agente → «Dale» → Desarrollo lo prepara → «Súbelo» → publicado | ✅ Montado (falta la primera prueba real) |
| **2 · Hablar con tu equipo** | El flujo que quiere Luis: hablar con Nova y que el equipo trabaje y le informe | **Montada el 2-12** (probada con Operaciones y Marketing; falta probar desde el móvil con la APK 7.0) |
| 3 · Estructura nueva | Un solo menú, «Hoy» útil, Solicitudes de clientes, coherencia visual | **En curso (2-12):** hechos el menú único, «Hoy» y Solicitudes de clientes (Luis no quiere lista de clientes). Falta: iconos sin emojis, pantallas vacías en una línea, «En directo» y botón del rayo |
| 4 · Diseño de cada página | Empresa, Finanzas, Banco, Calendario, Equipo, Cerebro | **Casi hecha (2-12):** Empresa, Mis finanzas con historial, Banco, Calendario y Equipo. Falta: Segundo cerebro (carpetas vacías) |
| 5 · Webs | Informe del agente debajo de cada web y auditoría a demanda | **Hecha el 2-12** (probada con el informe de Mudanzas360; la auditoría está montada, aún sin lanzar) |
| 6 · Funciones nuevas | Servicios cercanos, mapas y comparativas, recordatorios | Pendiente |

### Fase 2 · Hablar con tu equipo (004, 005, 006, 007, 009, 021, 028, 029, 030)
**Cómo queda, con un ejemplo:**
1. Luis, en el móvil o en el ordenador, por voz o por escrito y con fotos si quiere: «Pon a trabajar al de los anuncios: quiero un informe nuevo de cómo van las campañas, y mira estas capturas».
2. La Directora (Gemini) contesta al momento: «Vale, se lo paso a Dirección general, que se lo asigna a Marketing. Empieza ahora».
3. **El agente se enciende solo en ese momento**, también si el pedido viene del móvil (basta con que el ordenador esté encendido). Si no lo está, empieza en cuanto se encienda.
4. El agente trabaja con el texto y las imágenes, y deja el **informe** en el trabajo.
5. Le llega un **aviso al móvil**: «Marketing ha terminado: informe de campañas».
6. Luis le pregunta a la Directora «¿qué dijo Marketing?» y ella se lo cuenta. O abre el trabajo, lo lee y sigue hablando sobre ese trabajo: «haz otra versión», «baja el presupuesto», «apruébalo».

**El papel del Director (gerente general):**
- Si cada pedido pasara antes por un turno del Director, cada encargo tardaría el doble y gastaría el doble del plan.
- Por eso se propone esto: **la Directora asigna al momento en nombre de Dirección general** (se ve «Dirección general → Marketing»), y el agente empieza ya.
- **El Director supervisa:** reparte los trabajos que necesitan a varios departamentos, revisa los resultados importantes y hace el resumen de la semana.
- **Decidido por Luis (2-12-2026):**
  - **El asistente personal habla directamente con cada agente.** Luis dice «habla con Marketing», «pídele a SEO…», y el asistente va directo a ese agente, le pasa el pedido con las fotos y el texto, y lo pone a trabajar. No pasa por el Director. Así es más rápido y gasta menos.
  - **El Director general es quien informa de todo.** Luis puede preguntarle, a través del asistente o en su chat, «¿cómo va todo?» o «¿qué está fallando?». El Director hace el análisis y la gestión de toda la empresa: lee lo que han hecho los agentes, detecta problemas y contradicciones, y da su informe. Al empezar cada turno, da el resumen de cómo va todo.
  - **El asistente se llama Nova** (elegido por Luis el 2-12-2026; antes «Directora»).

**Lo que hay que construir:**
| # | Pieza | Qué hace |
|---|---|---|
| 2.1 | **Bandeja de trabajos** (006) | Cada pedido es un trabajo con número, departamento, fecha, adjuntos y estado: nuevo, en proceso, terminado, pendiente de tu aprobación, necesita cambios, rechazado. Sustituye a los «encargos» sueltos. |
| 2.2 | **Arranque inmediato** (028) | El servidor de Núcleo vigila los trabajos nuevos y enciende al agente en el momento, sin esperar a las 10:45 / 17:45. Pedidos del móvil incluidos. Como mucho 3 agentes a la vez; el resto espera en cola. |
| 2.3 | **Directora = puerta de entrada** (009, 004) | Entiende a quién va el pedido («el de los anuncios» = Marketing), lo asigna en nombre de Dirección general, adjunta todo lo que le has mandado (fotos, capturas, documentos, texto) y te confirma con detalle. Funciona igual en el móvil y en el ordenador. |
| 2.4 | **Informe de vuelta** (029) | Al terminar, el agente deja su informe en el trabajo y te llega un aviso al móvil. La Directora te lo resume cuando le preguntas, o al abrirla si hay algo nuevo. |
| 2.5 | **Conversación sobre un trabajo** (007, 030) | Abres un trabajo y sigues hablando con ese agente sobre él, con voz, texto o fotos. El agente recuerda el trabajo y se vuelve a encender con tu respuesta. |
| 2.6 | **Entre departamentos** (005) | Si Marketing necesita a SEO, le abre un subtrabajo. El resultado vuelve a Marketing y cierra el trabajo original. |
| 2.7 | **Aprobar desde la conversación** | «Apruébalo», «súbelo», «no»: lo que necesita tu visto bueno sigue el circuito (webs, gastos, publicaciones). Nunca se hace solo. |
| 2.8 | **Ver el estado al momento** | En la torre y en el móvil: quién está trabajando ahora, en qué y desde cuándo. |

**Estado (2-12-2026):**
- ✅ Bandeja de trabajos: pestaña «📋 Trabajos» en Agentes, con estados, ficha, conversación y Aprobar / Cambios / Rechazar.
- ✅ Arranque inmediato: el servidor vigila cada 20 s, como mucho 6 arranques por agente y hora.
- ✅ Nova pide directamente al agente y tiene `ver_trabajo`, `responder_trabajo` y `decidir_trabajo`.
- ✅ El informe vuelve a la ficha del trabajo y Nova te lo cuenta.
- ✅ Entre agentes: `pedido_por` y la respuesta vuelve sola (falta probarlo).
- ✅ Las fotos del móvil se encuentran aunque el ordenador las baje antes de crear el pedido (`cos_subidas`).
- ⚠️ **Aviso al móvil con la pantalla bloqueada:** la APK no recibe avisos push. Haría falta Firebase, que requiere que Luis cree un proyecto en Google. Mientras tanto, el aviso sale en el panel y Nova te lo cuenta al abrirla.

**Cómo se prueba:** 3 pedidos reales de principio a fin.
1. Desde el móvil, con 2 fotos, a Marketing.
2. Desde el ordenador, por voz, a SEO.
3. Uno que necesite a dos departamentos.

En cada uno se comprueba que el agente arranca solo, que llega el informe con aviso al móvil y que se puede seguir hablando sobre el trabajo.

### Fase 3 · Estructura nueva (008, 022–027)
Primero, **un boceto para que Luis lo apruebe**. Después:
- [ ] Un solo menú con nombres claros. Cada botón abre lo que dice, y el modo oscuro va al perfil (E1.1, E1.2).
- [ ] Cada dato en un solo sitio: el dinero de la empresa en Empresa, y Banco sin repetir lo de Finanzas (E1.3, B1).
- [ ] «Hoy» empieza por lo que tienes que hacer: avisos con botón, decisiones pendientes, trabajos de hoy y lo que han terminado los agentes (E2.1, B5, 023).
- [ ] Página de **Clientes** de verdad, con la lista de clientes y botones de WhatsApp, llamada y correo. Las solicitudes de las webs van aparte (E1.4, E1.5, 024).
- [ ] Menú del móvil con todas las secciones; el botón de la Directora no tapa nada (A10, C2).
- [ ] Reglas visuales únicas: un juego de iconos sin emojis mezclados, verde bueno / rojo malo / gris neutro, y fechas iguales en todo el panel (E3.1, E3.2, E4, 025).
- [ ] Pantallas sin datos en una línea, sin tarjetas ni gráficas vacías; el naranja solo para lo importante (E2.2, E2.3, 027).
- [ ] Botón del rayo con nombre (o fuera) y «En directo» solo si se pierde la conexión (E3.6).

### Fase 4 · Diseño de cada página (lo que Luis pidió el 1-12)
- [ ] **Empresa** (010): meta del mes más visual y bonita, rojo para pérdidas y verde para ganancias, más color y mejor orden.
- [ ] **Finanzas personales** (011): rediseño completo e **historial de todo lo hecho** (movimientos, pagos, cobros y cambios, con fecha). Que «Gastado» no dé cifras distintas según la página (E3.3).
- [ ] **Banco** (012): Santander e Imagin bien identificados, cada movimiento con color y etiqueta de **entrada** o **salida**, flujo de caja en verde y rojo, «Bancos conectados» útil (B2, B3).
- [ ] **Calendario** (014): colores más vivos, **leyenda con el color de cada agente**, nombres que no se corten (B10).
- [ ] **Equipo** (019): barra de pagos de cada persona contra su propio sueldo; la de Cristhopher deja de salir a medias (B6).
- [ ] **Segundo cerebro**: carpetas vacías atenuadas (B13).
- [ ] **Gráficas**: líneas rectas o barras por mes, sin curvas que inventan valores (E2.4).

### Fase 5 · Webs (013, 017)
- [ ] Debajo de cada web, **el informe de su agente**, unido y ordenado: cómo va, qué ha cambiado, por qué búsquedas llega la gente y sus propuestas (C3).
- [ ] Que «Página 6» se entienda: «sales en la página 6 de Google» (E3.4).
- [ ] **Auditoría a demanda**: «revísame todo lo de las webs» a Auditoría, SEO y Desarrollo, con qué falla, qué funciona y cómo arreglarlo. Cada arreglo entra por el circuito de las webs («Dale» → «Súbelo»).

### Fase 7 · Retoques pantalla por pantalla (pedidos por Luis el 2-12-2026) — 031 a 041
**Bien como están:** Nova, Equipo y Mis finanzas.

**Orden de trabajo:**
1. Barra lateral y animaciones (afecta a todo).
2. Hoy.
3. Empresa.
4. Solicitudes de clientes.
5. Banco.
6. Webs.
7. Chat con mis agentes.
8. Recomendaciones e informes.
9. Equipo de agentes.
10. Recomendaciones por prioridad.

**Avance 2-12:** hechos todos (031–041). Marketing se llama «Marketing y Anuncios». El título publicado de oficinas en Mudanzas360 se queda (Luis: «publica»).

**Incidente 2-12, 3:11:** Desarrollo publicó en mudanzas360.es el título nuevo de /mudanzas-oficinas-madrid/ (commit 129b73e). La orden llegó desde el panel con un botón de «siguiente paso» que había escrito el propio agente y que incluía «Luis ha dicho SÚBELO».

Cerrado así:
- el panel bloquea esos botones y lleva a Propuestas;
- Desarrollo ya no puede poner él mismo `publicando`;
- los agentes no pueden proponer «súbelo» como paso.

**Pendiente recomendado:** que publique el servidor de Núcleo al pulsar «Súbelo», no el agente (bloqueo técnico de `main`, punto 9.5).

**Duda:** el agente de anuncios es Marketing (lleva también los anuncios desde el equipo de 14). En la torre se mostrará como «Marketing y anuncios».

### Fase 6 · Funciones nuevas (001, 002, 003)
- [ ] Búsqueda de servicios cercanos («un fisioterapeuta cerca de casa») con distancia, valoraciones y botones de llamar y abrir en Maps.
- [ ] Resultados presentados en la app: comparativas, mapas e informes.
- [ ] Recordatorios que avisan en el móvil a su hora.

### Pendientes sueltos
- **Luis:** instalar la APK 5.0 y probar las fotos.
- **Luis:** pausar la tarea «Resumen SEO diario de mis webs».
- **Luis:** pasar los datos de las 2 propuestas de webs aprobadas: tiempos reales de montaje de cocinas y qué seguro y garantía tiene.
- **Para más adelante, opcional:** bloqueo técnico de `main` y «Ver cómo queda» antes de publicar, en el circuito de las webs.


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
*Fin del documento maestro — versión 1.6.*
