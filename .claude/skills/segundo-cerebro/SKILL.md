---
name: segundo-cerebro
description: Documentos del Segundo cerebro de Núcleo (extractos del banco, facturas, seguros, contratos, ITV, nóminas…) en la carpeta local «NÚCLEO - CEREBRO» del escritorio. Úsala cuando Luis diga «ordena el cerebro», «mira lo que he subido», en el orden semanal programado, o cuando pregunte por datos de sus documentos («¿cuánto pagué de seguro?», «¿qué me cobró el banco en octubre?»).
---

# Segundo cerebro · documentos

Herramienta: `python "C:\Users\Luis\Desktop\APP DE TRABAJO\central-os\herramientas\cerebro.py" <orden>` (abajo, `cerebro`).
Lee PDF (también escaneados, con reconocimiento de texto), fotos, Word, Excel, PowerPoint, OpenOffice, correos .msg/.eml, txt/csv. Sin internet.

## Dónde está
- `C:\Users\Luis\Desktop\NÚCLEO - CEREBRO\`
  - `00 ENTRADA\` → Luis suelta aquí lo que sea.
  - `Banco`, `Facturas`, `Impuestos`, `Seguros`, `Vehículos`, `Contratos`, `Clientes`, `Trabajo y nóminas`, `Personal`, `Otros` (+ las que se creen).
  - `.nucleo\indice.json` → una ficha por documento (lo que ve el panel).
  - `.nucleo\texto\<ruta>.txt` → texto extraído de cada archivo, con marcas `=== página N ===`.
- El panel lista la carpeta en vivo (`herramientas/servidor.py`, solo 127.0.0.1) y abre los archivos.
- La carpeta tiene `.gitignore` con `*`: **nunca** hacer commit de documentos, textos ni índice.

## Consultar (gastar pocas palabras: seguir este orden y parar en cuanto haya respuesta)
1. `cerebro buscar "<palabra>"` con 1–2 palabras clave (emisor, concepto, mes, matrícula). Devuelve fichas y líneas cortas con archivo y página. Prueba sinónimos antes de abrir nada.
2. Si hace falta contexto, usa Grep con `-C 3` sobre `.nucleo\texto\` limitado al archivo encontrado, o Read del `.txt` con `offset/limit` alrededor de la página.
3. Solo si el texto es dudoso (`lectura: ocr` con números raros, tablas rotas), abre el original con Read y `pages` de la página concreta.
- Nunca leer índices o textos enteros "por si acaso". Nunca abrir todos los extractos: buscar el mes/concepto.
- Para sumas (p. ej. «cuánto pagué de X este año») usa `buscar`, y suma con Python sobre las líneas encontradas, citando cada línea.
- Responder con la cifra, el archivo y la página. Si no está, decirlo.
- Contratos: las cifras de las **condiciones particulares** (primeras páginas y plan de amortización) mandan; los ejemplos ilustrativos («En un préstamo de 10.000 euros…») no son tus condiciones. Préstamo furgoneta: TIN 7,25 % (p.6 y p.30).
- Nóminas y contratos de trabajo: el nombre del archivo lleva el **empleador** (Juan María Monte Alonso, Roberto Baena Rodríguez); el trabajador siempre es Luis.

## Ordenar («ordena el cerebro» o el orden semanal del lunes)
1. `cerebro estado` → lista lo de `00 ENTRADA` y lo que falte por extraer o fichar. Si no hay nada, dilo y para.
2. `cerebro extraer` → saca el texto de todo lo pendiente (una sola vez por archivo; no se repite).
3. Por cada archivo de la entrada, lee **solo su `.txt`** (las primeras ~60 líneas suelen bastar para saber qué es). No abras el original salvo `no legible`; entonces Read del original (las fotos se ven directamente).
4. Decide carpeta y nombre `AAAA-MM-DD Tipo Emisor (detalle).ext` y ejecuta `cerebro mover "<origen>" "<Carpeta>/<Nombre>"` (no pisa nombres y mueve también su texto). Nunca borrar; duplicados exactos a `Otros/Duplicados`.
5. Añade su ficha a `.nucleo\indice.json` (con Python, sin reescribir a mano el resto):
```json
{ "archivo_ruta": "Banco/2026-11-30 Extracto BBVA cuenta 1234.pdf", "carpeta": "Banco",
  "fecha": "2026-11-30", "tipo": "Extracto", "emisor": "BBVA",
  "resumen": "Movimientos de noviembre de la cuenta …1234. 1 línea, con las palabras que alguien buscaría.",
  "datos": [ { "concepto": "Saldo final", "valor": "1.234,56 €" } ],
  "vence": null, "lectura": "ok" }
```
   - `lectura`: `ok` | `parcial` | `no legible`. `vence` solo si el documento la dice. `datos`: 1–4 cifras clave, no listas de movimientos.
   - Las fichas son la memoria barata: un buen `resumen` y `emisor` evitan volver a leer el texto.
6. Archivos que Luis movió a mano a una carpeta: si salen en «sin ficha», fíchalos igual (solo su `.txt`).
7. Actualiza `INDICE.md` (lista por carpeta, una línea por documento) y resume a Luis: cuántos, a dónde fue cada uno, vencimientos y lo que no se pudo leer.

## Reglas
- No inventar: cada cifra sale de un archivo concreto y se cita.
- Números de cuenta y tarjeta: solo los 4 últimos dígitos en fichas y respuestas. DNI, contraseñas, PIN: nunca en fichas.
- Nada de estos documentos se envía a Gemini ni a ningún servicio externo. Solo lectura: nunca actuar en el banco.
