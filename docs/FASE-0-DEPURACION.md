# Núcleo · Fase 0: depuración (informe del análisis)

> **2-12-2026 · Fase 1 aplicada:** A1 (falta probar en el móvil), A2, A3, A4, A5, A6, A7, A8, A9, B4, B7, B8, B9, B11 y B12. El resto va en las fases siguientes.

Fecha: 1-dic-2026. Revisión hecha sobre el panel en marcha (http://localhost:8770), con tus datos reales. Se comprobó:
- todas las páginas en ordenador;
- el móvil a 375 px;
- el modo oscuro;
- la consola de errores;
- la base de datos (encargos, ejecuciones, agentes);
- el código del flujo de imágenes (021).

**No se ha cambiado nada.** Marca lo que quieras arreglar, añade lo que eches en falta y se empieza.

---

## A. Lo que hay que arreglar (fallos reales)

| # | Dónde | Qué pasa | Arreglo propuesto |
|---|---|---|---|
| A1 | Directora → Marketing (021) | En la base de datos **no hay ni un solo encargo creado desde el móvil**: el único con foto lo creé yo desde el panel. Además, el código solo adjunta **la última** imagen subida, y la Directora no ve la imagen (no sabe qué contiene). Si Gemini decide no llamar a `encargar_a_agente`, no pasa nada y nadie te avisa. | Adjuntar **todas** las imágenes subidas en la conversación. Confirmación visible: «✅ Enviado a Marketing con 3 imágenes». Si no se crea el encargo, avisarte. Probarlo contigo en el móvil, paso a paso. |
| A2 | Agentes → ficha del Director | Pone «Aún no ha hecho su primer turno» y «Esperando su primer turno», pero sí lo hizo: falló (error 502 de la base de datos) y consumió unos 400 mil tokens. Un error no se ve en la ficha. | Mostrar «Último turno: falló (motivo)» y un botón «Reintentar». |
| A3 | Propuestas aprobadas | 3 propuestas de SEO/Competencia aparecen como «Completada» sin que nadie las hiciera; sus encargos siguen pendientes. Los botones Completada / Fallida / Cancelar confunden. | Que solo el agente marque «hecha» al terminar. Tú solo ves «Aprobar / Rechazar». Corregir esas 3. |
| A4 | Banco → «Por confirmar» | Botón verde grande **sin texto** (no hace nada visible). | Quitarlo cuando no hay nada por confirmar, o ponerle texto. |
| A5 | Banco y Finanzas en el móvil | La tabla de pagos se sale 13 px y **toda la página se mueve de lado**. | Meter la tabla en su caja con desplazamiento propio (como ya se hace en Equipo). |
| A6 | Todas las páginas | Al cambiar de página aparece un **marco naranja** alrededor de todo el contenido (es el foco del teclado). | Quitar ese marco en el contenedor principal. |
| A7 | Hoy → tarjeta «Ingresos Dic» | «0 € ▼100 %» el día 1 del mes: parece una caída cuando el mes no ha empezado. | Comparar con el mismo día del mes anterior, o no mostrar % los primeros días. |
| A8 | Hoy → «Te queda -47 €» | El número negativo sale en gris, no en rojo. | Rojo cuando es negativo (pediste rojo para pérdidas). |
| A9 | Cifras en todo el panel | Faltan los puntos de miles: «5000 €», «1360 €» (en otras partes sí sale «1.360 €»). | Un solo formato de números para todo el panel. |
| A10 | Móvil (navegador) | Arriba solo caben Hoy, Negocio, Dinero, Crecimiento: **Personal y Agentes no se ven**. La barra de abajo no tiene Calendario, Cerebro ni Agentes. | Barra de abajo con las 5 secciones principales y un «Más». |

## B. Lo que debería mejorar (confunde o se ve sin terminar)

| # | Dónde | Qué pasa | Propuesta |
|---|---|---|---|
| B1 | Banco | Repite la tabla entera de «Pagos y cobros», «Lo que tiene que entrar» y el bloque Casa que ya están en Resumen. | Banco = solo movimientos del banco; Resumen = pagos fijos y cobros. |
| B2 | Banco → «Flujo de caja» | La semana positiva (30/11) se pinta en rojo/naranja. | Verde si entra, rojo si sale. |
| B3 | Banco → «Bancos conectados» | Tarjeta vacía. | Quitarla o poner «Santander e Imagin: por extractos, último el 30-nov». |
| B4 | Banco → instrucciones | Queda el nombre viejo «CENTRAL OS». | Cambiar a Núcleo. |
| B5 | Hoy → «Tu equipo de agentes» | Enseña informes viejos de la Directora, no lo que hicieron los agentes. | Mostrar los últimos turnos reales (quién, cuándo, resultado). |
| B6 | Equipo → «Pagos por persona» | La barra de Cristhopher se mide contra lo que cobra Jostin, por eso parece a medias. | Medir cada barra contra su propio sueldo. |
| B7 | Agentes → Torre en el móvil | Pone «sin turnos» al Director, que tiene turno el domingo a las 12:00. Ese texto significa «aún no ha trabajado». | Decir «próximo: dom 12:00» o «último: hace 2 h». |
| B8 | Recomendaciones | La etiqueta sale repetida: «Finanzas · Finanzas», «SEO · SEO». | Mostrar solo el agente. |
| B9 | Recomendaciones | «Activa la facturación de Google AI Studio» te empuja a pagar. Es una decisión tuya, no una tarea. | Moverla a «Solo información» con el dato de uso real. |
| B10 | Calendario | La leyenda de abajo no incluye los colores de los agentes. Los turnos son pálidos y se cortan («Turno de Competen…»). | Leyenda de agentes, colores más vivos y nombre corto («Competencia»). |
| B11 | Gasto de los agentes | Competencia gastó unos 610 mil tokens y SEO unos 560 mil en un turno; el Director 400 mil para fallar. Con tu plan no pagas, pero **te come el límite de 5 horas**: por eso Marketing se quedó sin uso. | Limitar lo que lee cada agente (resúmenes, no tablas enteras) y bajar los pasos máximos. |
| B12 | Agenda | Se lanzó 2 veces por la misma captura duplicada. | Que no arranque si el archivo ya existe en el cerebro. |
| B13 | Segundo cerebro | La carpeta «Clientes» está vacía y aparece igual. | Ocultar las carpetas vacías o atenuarlas. |

## C. Detalles (pulido)

- C1. En modo oscuro aparece una rayita blanca junto a la pestaña activa del menú de arriba.
- C2. El botón flotante «Directora» tapa contenido en el móvil (por ejemplo, la tarjeta «Gastado en Dic»).
- C3. En Webs, el «Análisis de los agentes» de cada web enseña el mismo texto general de la Directora. Debería ser el informe del agente de SEO sobre **esa** web: es la fase 2.

## D. Lo que funciona bien

- No hay errores de consola en ninguna página, ni cifras rotas (NaN) ni pantallas en blanco.
- El modo oscuro está bien resuelto en todas las páginas revisadas.
- Proyectos: ya pone Núcleo «En marcha». Calendario: los turnos de los agentes salen cada día con su color. Segundo cerebro: las 35 fichas cuadran con las carpetas.
- La Bandeja separa bien «decide tú», «solo información» e informes, y el contador se borra.
- Los movimientos del banco se ven claros: borde de color, banco y botón Cambiar.
- Los agentes trabajan de verdad: Operaciones, SEO, Competencia, Marketing y Agenda tienen turnos reales guardados.

---

## E. Diseño y organización (segunda pasada)

### E1. Organización: dónde está cada cosa

| # | Problema | Propuesta |
|---|---|---|
| E1.1 | **Dos menús que hacen lo mismo**: arriba, 6 secciones (Hoy, Negocio, Dinero…); a la izquierda, 10 iconos sin nombre. Los iconos solo se entienden pasando el ratón. Encima, el botón de modo claro/oscuro ocupa el primer sitio del menú lateral. | Dejar un solo menú. Opción A: lateral con nombres visibles y agrupado por secciones. Opción B: el de arriba, con las páginas de cada sección como pestañas debajo. El modo oscuro va al menú del perfil. |
| E1.2 | Los nombres no coinciden con lo que abren. «Personal» abre el Calendario. «Crecimiento» abre Webs. El menú lateral sigue diciendo «Agentes · Propuestas · Mejoras», que son nombres viejos. «Clientes» abre «Solicitudes de las webs». | Cada botón con el nombre de la página que abre, y nombres actualizados. |
| E1.3 | **El dinero de la empresa está repartido en 3 sitios.** «Hoy» repite las tarjetas de Ingresos, Gastos, la gráfica de 6 meses y «Cómo va el mes». «Empresa» enseña lo mismo y más. «Banco» repite los pagos fijos de «Finanzas». | Cada dato vive en un solo sitio. «Hoy» solo resume, en una línea por tema, con un enlace al sitio completo. |
| E1.4 | **«Bandeja» significa dos cosas distintas**: las solicitudes de los clientes y lo que te mandan los agentes. | La de clientes se llama «Solicitudes»; «Bandeja» queda solo para los agentes. |
| E1.5 | **«Clientes» no es una página de clientes.** Es un contador de solicitudes de las webs. Los botones de WhatsApp, llamada y correo existen, pero solo dentro de cada solicitud y al final de la página, debajo de 4 tarjetas y 2 gráficas. No hay una lista de tus clientes (los de los trabajos de Tramo). | Página de clientes: lista con nombre, último trabajo, importe, estado y los 3 botones. Las solicitudes, como pestaña dentro. |
| E1.6 | «Proyectos» está en «Crecimiento» y «Segundo cerebro» en «Personal». No es lo que uno espera. | Reagrupar en la fase de diseño, junto con el documento maestro (asistente → gerente → departamentos). |

### E2. Jerarquía: qué se ve primero

| # | Problema | Propuesta |
|---|---|---|
| E2.1 | **«Hoy» no dice qué hacer hoy.** Arriba: 4 tarjetas de cifras y una gráfica enorme de 6 meses (julio a septiembre a cero). Lo útil queda abajo y hay que bajar para verlo: los avisos («la empresa va en negativo», «nómina sin marcar», «1.118 € de fijos sin pagar»), las propuestas y los trabajos de hoy. | Arriba, «Lo que tienes que hacer hoy»: avisos con botón, propuestas por decidir y trabajos de hoy. Debajo, las cifras. La gráfica grande, fuera de «Hoy». |
| E2.2 | **Tarjetas gigantes para datos pequeños.** Una tarjeta naranja enorme para «2 solicitudes». Gráficas de 6 y 12 meses con una sola barra. Inversiones: 4 tarjetas a 0 y 2 gráficas vacías. Empresa el día 1: unas 10 cajas con «0 €». | Si no hay datos, una sola línea («Aún no hay inversiones · Apuntar»). Si hay pocos datos, una lista en vez de una gráfica. |
| E2.3 | La primera tarjeta de cada página siempre es naranja degradada, aunque el dato no importe («Total recibidas 2», «Total invertido 0 €»). | Reservar el color para lo que pide acción o va mal (rojo) o bien (verde). |
| E2.4 | Las curvas de las gráficas son suavizadas: entre septiembre (0) y octubre se dibujan valores que no existieron. | Líneas rectas o barras por mes. |

### E3. Coherencia visual

| # | Problema | Propuesta |
|---|---|---|
| E3.1 | Iconos mezclados: emojis (🧠 📈 🗂 💡 📥) junto a iconos de línea en el mismo panel. Queda a medio hacer y «genérico». | Un solo juego de iconos de línea en todo el panel. Los emojis, solo si los usas tú en notas. |
| E3.2 | Los colores no significan siempre lo mismo. Bajar gastos sale en rojo con «▼ 90 %» (y es bueno). Una semana positiva sale en naranja. «-47 €» sale en negro y «-22,98 €» en rojo. | Regla única: verde = bueno, rojo = malo, gris = neutro. Siempre con signo y flecha, no solo color. |
| E3.3 | El mismo nombre da cifras distintas. «Gastado en Dic» en Banco = 0 €, y «Gastado» en Finanzas = 22,98 €: uno mira el banco y otro lo apuntado. | Nombres distintos («Según el banco» / «Apuntado por ti») o una sola cifra. |
| E3.4 | En Webs, la etiqueta roja «Página 6» quiere decir «posición media en la página 6 de Google». No se entiende. | «Sales en la página 6 de Google» con una frase de qué significa. |
| E3.5 | Todas las cajas tienen el mismo tamaño, borde y sombra: nada destaca y todo pesa igual. | Menos cajas, más listas y separadores. Caja solo para lo que se puede tocar. |
| E3.6 | En la cabecera hay un botón de rayo sin nombre: no se sabe qué hace. Junto a él, «En directo» aparece siempre. | Ponerle nombre al botón o quitarlo; «En directo» solo cuando se pierde la conexión. |

### E4. Textos

- «Requiere tu atención: 2 cosas hoy» no dice qué son: hay que poner las 2 cosas.
- Mezcla de tonos («Vas por detrás del ritmo del mes», «Bandeja al día ✓», «Nada pendiente»). Está bien, pero hay frases técnicas que sobran («datos en directo», «Conectado al panel de solicitudes»).
- Fechas en formatos distintos: «1 dic», «01-12-2026», «Martes, 1 de diciembre de 2026».

### Lo que está bien de diseño
La torre de agentes es lo más cuidado y con más personalidad. Las listas del Banco (borde de color y etiqueta del banco) y el calendario mensual se leen bien. El modo oscuro está bien hecho.

### Mi recomendación
Lo de E1 (organización) y E2.1 («Hoy» con lo que tienes que hacer) es lo que más cambia el día a día. Encaja con la **Fase 3 Diseño** del documento maestro. Mejor decidir ahora la estructura nueva (un menú, qué va en cada sitio) para no arreglar dos veces páginas que luego se mueven.

---

## Pendiente de ti

1. Marca qué arreglos de A, B y C quieres, y añade lo que falte.
2. Para el A1, una prueba contigo con el móvil: subes 2 fotos y dices «mándaselas a marketing».
3. Pausa tú la tarea programada «Resumen SEO diario de mis webs» (usa Supermetrics y yo no tengo permiso para pausarla).
