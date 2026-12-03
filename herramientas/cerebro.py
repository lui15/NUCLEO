"""Núcleo · Segundo cerebro: herramientas locales (sin IA, sin internet).

Uso:
  python cerebro.py estado              -> qué hay en 00 ENTRADA y qué archivos no tienen texto extraído
  python cerebro.py extraer [ruta...]   -> extrae texto de los archivos (o de todos los pendientes) a .nucleo/texto/
  python cerebro.py buscar "término"    -> busca en los textos y en el índice; devuelve líneas cortas con archivo y página
  python cerebro.py mover "origen" "Carpeta/Nombre nuevo.ext"  -> mueve y renombra (sin pisar) y traslada su texto

Todo queda en la carpeta del escritorio «NÚCLEO - CEREBRO». El texto extraído sirve para que Claude
consulte con pocas palabras: busca primero aquí y solo abre el original si hace falta.
"""
import hashlib, json, os, re, shutil, sys, unicodedata
from datetime import datetime
from pathlib import Path

RAIZ = Path(os.environ.get('NUCLEO_CEREBRO', Path.home() / 'Desktop' / 'NÚCLEO - CEREBRO'))
META = RAIZ / '.nucleo'
TEXTO = META / 'texto'
INDICE = META / 'indice.json'
ENTRADA = '00 ENTRADA'
OCULTOS = {'.nucleo', '.gitignore', 'LÉEME.txt', 'INDICE.md', 'desktop.ini', 'Thumbs.db'}
IMG = {'.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tif', '.tiff', '.gif', '.heic'}

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass


def archivos():
    for p in sorted(RAIZ.rglob('*')):
        rel = p.relative_to(RAIZ)
        if p.is_file() and not (set(rel.parts) & OCULTOS) and not p.name.startswith('~$'):
            yield p, rel


def huella(p):
    h = hashlib.sha1()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()[:16]


def txt_de(rel):
    return TEXTO / (str(rel).replace('\\', '/') + '.txt')


def leer_indice():
    try:
        return json.loads(INDICE.read_text(encoding='utf-8'))
    except Exception:
        return {'actualizado': None, 'documentos': []}


def guardar_indice(ix):
    META.mkdir(parents=True, exist_ok=True)
    ix['actualizado'] = datetime.now().isoformat(timespec='seconds')
    INDICE.write_text(json.dumps(ix, ensure_ascii=False, indent=1), encoding='utf-8')


_ocr = None
def ocr_imagen(img):
    global _ocr
    if _ocr is None:
        from rapidocr_onnxruntime import RapidOCR
        _ocr = RapidOCR()
    import numpy as np
    res, _ = _ocr(np.array(img.convert('RGB')))
    return '\n'.join(r[1] for r in (res or []))


def extraer_pdf(p):
    import pdfplumber
    out, ocr_usado = [], False
    with pdfplumber.open(p) as pdf:
        for i, pg in enumerate(pdf.pages, 1):
            t = (pg.extract_text() or '').strip()
            if len(t) < 25 or t.count('(cid:') > 20:  # escaneada o con letras ilegibles: reconocimiento de texto
                import pypdfium2 as pdfium
                doc = pdfium.PdfDocument(str(p))
                t = ocr_imagen(doc[i - 1].render(scale=2).to_pil()).strip()
                ocr_usado = True
            out.append(f'=== página {i} ===\n{t}')
    return '\n'.join(out), ('ocr' if ocr_usado else 'texto')


def extraer(p):
    e = p.suffix.lower()
    if e == '.pdf':
        return extraer_pdf(p)
    if e in IMG:
        from PIL import Image
        if e == '.heic':
            return '', 'no legible'
        return ocr_imagen(Image.open(p)), 'ocr'
    if e in ('.xlsx', '.xlsm'):
        import openpyxl
        wb = openpyxl.load_workbook(p, read_only=True, data_only=True)
        out = []
        for ws in wb.worksheets:
            out.append(f'=== hoja {ws.title} ===')
            for row in ws.iter_rows(values_only=True):
                if any(c is not None for c in row):
                    out.append(' | '.join('' if c is None else str(c) for c in row))
        return '\n'.join(out), 'texto'
    if e == '.xls':
        import xlrd
        wb = xlrd.open_workbook(p)
        out = []
        for ws in wb.sheets():
            out.append(f'=== hoja {ws.name} ===')
            out += [' | '.join(str(c) for c in ws.row_values(r)) for r in range(ws.nrows)]
        return '\n'.join(out), 'texto'
    if e == '.docx':
        import docx
        d = docx.Document(p)
        out = [x.text for x in d.paragraphs if x.text.strip()]
        for t in d.tables:
            out += [' | '.join(c.text for c in r.cells) for r in t.rows]
        return '\n'.join(out), 'texto'
    if e == '.pptx':
        import pptx
        out = []
        for i, s in enumerate(pptx.Presentation(p).slides, 1):
            out.append(f'=== diapositiva {i} ===')
            out += [sh.text for sh in s.shapes if getattr(sh, 'has_text_frame', False) and sh.text.strip()]
        return '\n'.join(out), 'texto'
    if e in ('.odt', '.ods', '.odp'):
        from odf.opendocument import load
        from odf import text as odt, teletype
        d = load(str(p))
        return '\n'.join(teletype.extractText(x) for x in d.getElementsByType(odt.P)), 'texto'
    if e == '.msg':
        import extract_msg
        m = extract_msg.Message(str(p))
        return f'De: {m.sender}\nFecha: {m.date}\nAsunto: {m.subject}\n\n{m.body}', 'texto'
    if e == '.eml':
        from email import policy
        from email.parser import BytesParser
        m = BytesParser(policy=policy.default).parse(open(p, 'rb'))
        b = m.get_body(preferencelist=('plain', 'html'))
        return f"De: {m['from']}\nFecha: {m['date']}\nAsunto: {m['subject']}\n\n{b.get_content() if b else ''}", 'texto'
    if e in ('.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.tsv'):
        for enc in ('utf-8', 'cp1252', 'latin-1'):
            try:
                return p.read_text(encoding=enc), 'texto'
            except UnicodeDecodeError:
                continue
    return '', 'no legible'


def cmd_extraer(rutas):
    objetivos = [(RAIZ / r, Path(r)) for r in rutas] if rutas else [
        (p, rel) for p, rel in archivos() if not txt_de(rel).exists()]
    for p, rel in objetivos:
        try:
            t, modo = extraer(p)
        except Exception as ex:
            t, modo = '', f'error: {type(ex).__name__}'
        t = re.sub(r'\n{3,}', '\n\n', t or '').strip()
        if not t and modo in ('texto', 'ocr'):
            modo = 'no legible'
        dst = txt_de(rel)
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(f'# {rel}\n# lectura: {modo} · {len(t)} caracteres\n{t}\n', encoding='utf-8')
        print(f'{modo:12} {len(t):>7} car.  {rel}')
    if not objetivos:
        print('Nada pendiente de extraer.')


def cmd_estado():
    ix = leer_indice()
    en_ix = {d.get('archivo_ruta') for d in ix['documentos']}
    entrada, sin_txt, sin_ix = [], [], []
    for p, rel in archivos():
        r = str(rel).replace('\\', '/')
        if rel.parts[0] == ENTRADA:
            entrada.append(r)
        else:
            if not txt_de(rel).exists():
                sin_txt.append(r)
            if r not in en_ix and not r.startswith('Otros/Duplicados/'):
                sin_ix.append(r)
    print(f'Raíz: {RAIZ}')
    print(f'En {ENTRADA}: {len(entrada)}'); [print('  ', x) for x in entrada]
    print(f'Ordenados sin texto extraído: {len(sin_txt)}'); [print('  ', x) for x in sin_txt]
    print(f'Ordenados sin ficha en el índice: {len(sin_ix)}'); [print('  ', x) for x in sin_ix]
    print(f'Fichas en el índice: {len(ix["documentos"])} · actualizado {ix["actualizado"]}')


def sin_tildes(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')


def cmd_buscar(termino, maximo=40):
    q = sin_tildes(termino)
    n = 0
    for d in leer_indice()['documentos']:
        blob = sin_tildes(json.dumps(d, ensure_ascii=False))
        if q in blob:
            print(f"[ficha] {d.get('archivo_ruta')} · {d.get('resumen', '')[:140]}")
            n += 1
    for t in sorted(TEXTO.rglob('*.txt')) if TEXTO.exists() else []:
        pag = '?'
        for linea in t.read_text(encoding='utf-8', errors='ignore').splitlines():
            m = re.match(r'=== (página|hoja|diapositiva) (.+) ===', linea)
            if m:
                pag = m.group(2); continue
            if q in sin_tildes(linea):
                rel = str(t.relative_to(TEXTO))[:-4].replace('\\', '/')
                print(f'{rel} [p.{pag}] {linea.strip()[:160]}')
                n += 1
                if n >= maximo:
                    print(f'… corto en {maximo}; afina la búsqueda.'); return
    if not n:
        print('Sin resultados.')


def cmd_mover(origen, destino):
    src, dst = RAIZ / origen, RAIZ / destino
    dst.parent.mkdir(parents=True, exist_ok=True)
    base, k = dst, 2
    while dst.exists():
        dst = base.with_name(f'{base.stem} ({k}){base.suffix}'); k += 1
    shutil.move(src, dst)
    t_src, t_dst = txt_de(Path(origen)), txt_de(dst.relative_to(RAIZ))
    if t_src.exists():
        t_dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(t_src, t_dst)
    print(str(dst.relative_to(RAIZ)).replace('\\', '/'))


def listado():
    """Lista en vivo para el panel: todos los archivos + su ficha del índice si la tienen."""
    ix = leer_indice()
    fichas = {d.get('archivo_ruta'): d for d in ix['documentos']}
    out = []
    for p, rel in archivos():
        r = str(rel).replace('\\', '/')
        st = p.stat()
        out.append({'ruta': r, 'carpeta': rel.parts[0] if len(rel.parts) > 1 else '', 'nombre': p.name,
                    'ext': p.suffix.lower().lstrip('.'), 'tam': st.st_size,
                    'mod': datetime.fromtimestamp(st.st_mtime).isoformat(timespec='seconds'),
                    'texto': txt_de(rel).exists(), 'ficha': fichas.get(r)})
    carpetas = sorted(x.name for x in RAIZ.iterdir() if x.is_dir() and x.name not in OCULTOS) if RAIZ.exists() else []
    return {'raiz': str(RAIZ), 'actualizado': ix['actualizado'], 'carpetas': carpetas, 'archivos': out}


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0] == 'estado':
        cmd_estado()
    elif a[0] == 'extraer':
        cmd_extraer(a[1:])
    elif a[0] == 'buscar' and len(a) > 1:
        cmd_buscar(' '.join(a[1:]))
    elif a[0] == 'mover' and len(a) == 3:
        cmd_mover(a[1], a[2])
    elif a[0] == 'listado':
        print(json.dumps(listado(), ensure_ascii=False, indent=1))
    else:
        print(__doc__)
