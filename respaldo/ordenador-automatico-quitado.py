"""Ordena el Segundo cerebro en cuanto llega algo a «00 ENTRADA» (pedido de Luis, 3-12-2026).

Mientras el servidor de Núcleo está encendido, mira la carpeta cada 20 s. Cuando hay archivos nuevos y llevan
30 s sin cambiar (subida terminada), lanza al agente Agenda en Claude Code sin ventana (`claude -p --agent agenda`)
para que los lea, los mueva a su carpeta y les haga la ficha (skill segundo-cerebro).
- Solo puede: leer, editar archivos, ejecutar `python ...` (cerebro.py) y la base de datos para avisar a Luis.
- No reintenta el mismo lote si algo no se pudo ordenar (así no gasta en bucle).
- Registro: NÚCLEO - CEREBRO/.nucleo/ordenar.log
"""
import shutil, subprocess, threading, time
from datetime import datetime
from pathlib import Path

import cerebro

AGENTES = Path.home() / 'Desktop' / 'APP DE TRABAJO' / 'NÚCLEO - AGENTES'
HERRAMIENTAS = Path(__file__).resolve().parent
SQL = 'mcp__dece3fab-2f74-49a8-8563-90c34233931e__execute_sql'
PERMITIDAS = ['Read', 'Grep', 'Glob', 'Edit', 'Write', 'ToolSearch', 'Bash(python *)', SQL]
ESPERA, QUIETO, LIMITE = 20, 30, 25 * 60

PEDIDO = f"""Han llegado documentos nuevos a «00 ENTRADA» del Segundo cerebro. Ordénalos ahora, sin preguntar, siguiendo la skill segundo-cerebro (~/.claude/skills/segundo-cerebro/SKILL.md), apartado «Ordenar», pasos 1 a 7:
`python "{HERRAMIENTAS / 'cerebro.py'}" estado`, luego `extraer`, lee solo el .txt de cada uno, muévelo con `mover` a su carpeta con su nombre «AAAA-MM-DD Tipo Emisor (detalle).ext», añade su ficha a .nucleo/indice.json y actualiza INDICE.md.
Solo lo de 00 ENTRADA y lo que falte por fichar. Nunca borres nada; duplicados exactos a Otros/Duplicados. Cuentas y tarjetas: solo los 4 últimos dígitos.
Al terminar:
1. Carga con ToolSearch `select:{SQL}` y en el proyecto cheyhtidyfthlgodzrhh:
   - `update cos_encargos set estado = 'hecho', respuesta = '<resumen corto>', terminado_at = now() where agente = 'agenda' and estado = 'pendiente' and texto ilike 'Ordena el Segundo cerebro%';`
   - `select cos_avisar_luis('🗂️ Documentos ordenados', '<cuántos y a qué carpeta fue cada uno; vencimientos si hay>', 'observaciones');`
2. Añade una línea a `{AGENTES / 'HISTORIAL.md'}`: `AAAA-MM-DD · Agenda · ordenados N documentos (automático) · hecho`.
Responde en 3 líneas como mucho."""


def _log(texto):
    try:
        p = cerebro.RAIZ / '.nucleo' / 'ordenar.log'
        p.parent.mkdir(parents=True, exist_ok=True)
        with open(p, 'a', encoding='utf-8') as f:
            f.write(f'\n=== {datetime.now():%Y-%m-%d %H:%M:%S} ===\n{texto.strip()}\n')
    except OSError:
        pass


def _entrada():
    d = cerebro.RAIZ / cerebro.ENTRADA
    if not d.is_dir():
        return {}
    return {p.name: (p.stat().st_size, p.stat().st_mtime) for p in d.iterdir() if p.is_file() and not p.name.startswith(('.', '~$'))}


def _ordenar(nombres):
    """Devuelve True si terminó bien; si falla, se reintenta a los 10 minutos."""
    exe = shutil.which('claude')
    if not exe:
        _log('No encuentro el programa «claude»: no se puede ordenar solo.')
        return False
    _log('Ordenando: ' + ', '.join(sorted(nombres)))
    orden = [exe, '-p', '--agent', 'agenda', '--permission-mode', 'dontAsk', '--allowedTools', *PERMITIDAS,
             '--add-dir', str(cerebro.RAIZ), str(HERRAMIENTAS), str(AGENTES)]
    try:
        r = subprocess.run(orden, input=PEDIDO, capture_output=True, text=True, encoding='utf-8', errors='replace',
                           cwd=str(AGENTES / '12 Agenda'), timeout=LIMITE, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        _log(f'Terminado (código {r.returncode}).\n{r.stdout[-3000:]}\n{r.stderr[-1500:]}')
        if 'authenticate' in r.stdout + r.stderr:
            _log('Claude no tiene la sesión iniciada en este ordenador: abre una terminal, escribe «claude» y entra con tu cuenta.')
        return r.returncode == 0
    except subprocess.TimeoutExpired:
        _log('Se pasó de 25 minutos y lo he parado.')
    except OSError as e:
        _log(f'No se pudo lanzar: {e}')
    return False


def _vigilar():
    visto, intentado, fallo = {}, None, 0.0
    while True:
        try:
            ahora = _entrada()
            firma = tuple(sorted(ahora.items()))
            quieto = ahora and ahora == visto and all(time.time() - m > QUIETO for _, m in ahora.values())
            reintentar = fallo and time.time() - fallo > 600
            if quieto and (firma != intentado or reintentar):
                intentado = firma
                fallo = 0.0 if _ordenar(list(ahora)) else time.time()
                visto = _entrada()
                continue
            visto = ahora
        except Exception as e:  # nunca tumbar el servidor por esto
            _log(f'Error vigilando: {e}')
        time.sleep(ESPERA)


def arrancar():
    threading.Thread(target=_vigilar, daemon=True, name='ordenar-cerebro').start()
