"""Núcleo · motor de los 14 agentes (activación manual, programada y por necesidad).

- `lanzar(clave, motivo)` arranca `claude -p … --agent <clave>` sin ventana, con las herramientas de su archivo
  (C:\\Users\\Luis\\.claude\\agents\\<clave>.md). Cada arranque es una EJECUCIÓN con su id: el agente la abre y la cierra
  en Supabase (cos_ejecucion_empieza / cos_ejecucion_fin) y aquí se guardan tokens, coste y resultado
  (registros/ejecuciones.jsonl) para que el panel los suba a cos_ejecuciones.
- Como mucho 3 agentes a la vez; el resto espera en cola. Límite: 40 pasos y 25 minutos por ejecución.
- `reloj()`: cada minuto mira registros/turnos.json (los días fijos que se editan en el panel) y arranca al que le toque.
  Agenda se arranca sola si hay documentos en «00 ENTRADA». Los agentes «a demanda» no se arrancan solos.
"""
import json, os, re, shutil, subprocess, threading, time, uuid, urllib.request
from datetime import datetime
from pathlib import Path

AGENTES = Path.home() / '.claude' / 'agents'
REGISTROS = Path.home() / '.claude' / 'nucleo' / 'registros'
TURNOS = REGISTROS / 'turnos.json'
HECHOS = REGISTROS / 'turnos_hechos.json'
EJECUCIONES = REGISTROS / 'ejecuciones.jsonl'
ENTRADA = Path.home() / 'Desktop' / 'NÚCLEO - CEREBRO' / '00 ENTRADA'
TRABAJO = Path(__file__).resolve().parent.parent  # central-os
MAX_A_LA_VEZ, PASOS_MAX, MINUTOS_MAX = 3, 30, 25
WEBS = TRABAJO.parent / 'WEBS DE TRABAJO'  # ARMAMUEBLES, OBRA-LOCAL-MADRID, MUDANZAS360 y _ramas
# Desarrollo programa en las webs: necesita acceso a su carpeta y más tiempo (compilar Angular tarda)
EXTRA = {'desarrollo': {'dirs': [WEBS], 'pasos': 90, 'minutos': 50}, 'seo': {'dirs': [WEBS]}, 'auditoria': {'dirs': [WEBS]}}

_en_marcha: dict[str, dict] = {}
_cola: list[dict] = []
_cerrojo = threading.Lock()
REGISTROS.mkdir(parents=True, exist_ok=True)


def _claude():
    return shutil.which('claude') or shutil.which('claude.cmd') or str(Path(os.environ.get('APPDATA', '')) / 'npm' / 'claude.cmd')


def _herramientas(clave):
    m = re.search(r'^tools:\s*(.+)$', (AGENTES / f'{clave}.md').read_text(encoding='utf-8'), re.M)
    return [t.strip() for t in m.group(1).split(',')] if m else []


def estado():
    with _cerrojo:
        ahora = time.time()
        return {'trabajando': {c: {'desde': int(ahora - d['inicio']), 'motivo': d['motivo'], 'id': d['id']} for c, d in _en_marcha.items()},
                'en_cola': [x['clave'] for x in _cola]}


def lanzar(clave, encargo=None, pedido='', motivo='manual'):
    if not re.fullmatch(r'[a-z]{3,20}', clave or '') or not (AGENTES / f'{clave}.md').exists():
        return {'ok': False, 'error': 'Ese agente no existe.'}
    if motivo not in ('manual', 'programada', 'necesidad', 'encargo'):
        motivo = 'manual'
    with _cerrojo:
        if clave in _en_marcha or any(x['clave'] == clave for x in _cola):
            return {'ok': True, 'ya': True}
        _cola.append({'clave': clave, 'encargo': encargo, 'pedido': pedido[:1500], 'motivo': motivo})
    _despachar()
    return {'ok': True, 'en_cola': clave not in _en_marcha}


def _despachar():
    with _cerrojo:
        while _cola and len(_en_marcha) < MAX_A_LA_VEZ:
            t = _cola.pop(0)
            eid = str(uuid.uuid4())
            prompt = (f'EJECUCION={eid} MOTIVO={t["motivo"]}. Haz tu turno siguiendo «Cada vez que te activan» de tus instrucciones. '
                      + (f'Te acaban de pedir el trabajo {t["encargo"]} (cos_encargos): hazlo primero siguiendo «Trabajos que te pide Luis» del contexto y deja tu informe en respuesta. Si no tienes nada más pendiente, no hagas el resto del turno. ' if t['encargo'] else '')
                      + (f'Indicación de Luis: {t["pedido"]} ' if t['pedido'] else '')
                      + 'Termina con 3 líneas para Luis.')
            base = REGISTROS / f'{datetime.now():%Y-%m-%d_%H%M}_{t["clave"]}'
            salida, err = open(f'{base}.json', 'w', encoding='utf-8'), open(f'{base}.log', 'w', encoding='utf-8')
            ex = EXTRA.get(t['clave'], {})
            cmd = [_claude(), '-p', prompt, '--agent', t['clave'], '--max-turns', str(ex.get('pasos', PASOS_MAX)), '--output-format', 'json']
            for carpeta in ex.get('dirs', []):
                cmd += ['--add-dir', str(carpeta)]
            cmd += ['--allowedTools', *_herramientas(t['clave'])]
            proc = subprocess.Popen(cmd, cwd=str(TRABAJO), stdout=salida, stderr=err, stdin=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            d = {'proc': proc, 'inicio': time.time(), 'id': eid, 'motivo': t['motivo'], 'base': base, 'f': (salida, err), 'clave': t['clave'], 'minutos': ex.get('minutos', MINUTOS_MAX)}
            _en_marcha[t['clave']] = d
            threading.Thread(target=_vigilar, args=(d,), daemon=True).start()


def _vigilar(d):
    cortada = False
    try:
        d['proc'].wait(timeout=d['minutos'] * 60)
    except subprocess.TimeoutExpired:
        d['proc'].kill(); cortada = True
    for f in d['f']:
        f.close()
    reg = {'id': d['id'], 'agente': d['clave'], 'motivo': d['motivo'], 'inicio': datetime.fromtimestamp(d['inicio']).astimezone().isoformat(),
           'fin': datetime.now().astimezone().isoformat(), 'cortada': cortada}
    try:
        j = json.loads(Path(f"{d['base']}.json").read_text(encoding='utf-8') or '{}')
        u = j.get('usage') or {}
        reg.update({'coste_usd': j.get('total_cost_usd'), 'tokens_entrada': (u.get('input_tokens') or 0) + (u.get('cache_read_input_tokens') or 0) + (u.get('cache_creation_input_tokens') or 0),
                    'tokens_salida': u.get('output_tokens'), 'resultado': (j.get('result') or '')[:3000], 'error': bool(j.get('is_error')), 'pasos': j.get('num_turns')})
    except (ValueError, OSError):
        reg.update({'error': True, 'resultado': 'No se pudo leer la salida del agente (mira el .log).'})
    # Límite de uso del plan de Claude: se marca como error y se reintenta solo cuando se renueva
    m = re.search(r'hit your .*limit.*?resets (\d{1,2}):(\d{2}) ?(am|pm)?', reg.get('resultado') or '', re.I)
    if m:
        reg['error'] = True
        h, mi = int(m.group(1)), int(m.group(2))
        if m.group(3) and m.group(3).lower() == 'pm' and h < 12: h += 12
        if m.group(3) and m.group(3).lower() == 'am' and h == 12: h = 0
        ahora = datetime.now(); objetivo = ahora.replace(hour=h, minute=mi, second=0, microsecond=0)
        espera = (objetivo - ahora).total_seconds() + 5 * 60
        if espera < 0: espera += 24 * 3600
        reg['resultado'] = f'Sin uso disponible en el plan de Claude: se reintenta solo a las {objetivo:%H:%M}. ' + reg['resultado']
        threading.Timer(espera, lambda c=d['clave'], mo=d['motivo']: lanzar(c, motivo=mo)).start()
    with open(EJECUCIONES, 'a', encoding='utf-8') as f:
        f.write(json.dumps(reg, ensure_ascii=False) + '\n')
    with _cerrojo:
        _en_marcha.pop(d['clave'], None)
    _despachar()


def ejecuciones(n=60):
    if not EJECUCIONES.exists():
        return []
    return [json.loads(l) for l in EJECUCIONES.read_text(encoding='utf-8').splitlines()[-n:] if l.strip()]


def guardar_turnos(turnos):
    limpios = []
    for t in turnos if isinstance(turnos, list) else []:
        if not re.fullmatch(r'[a-z]{3,20}', str(t.get('agente', ''))):
            continue
        limpios.append({'agente': t['agente'], 'tipo': t.get('tipo') if t.get('tipo') in ('semanal', 'mensual', 'demanda') else 'demanda',
                        'dias': [int(x) for x in (t.get('dias') or []) if 1 <= int(x) <= 7], 'dia_mes': t.get('dia_mes'),
                        'hora': str(t.get('hora') or '10:30')[:5], 'activo': bool(t.get('activo', True))})
    TURNOS.write_text(json.dumps(limpios, ensure_ascii=False, indent=1), encoding='utf-8')
    return {'ok': True, 'turnos': len(limpios)}


def _toca_hoy(t, ahora):
    if not t.get('activo', True):
        return False
    if t['tipo'] != 'demanda' and ahora.strftime('%H:%M') < t.get('hora', '10:30'):
        return False
    if t['tipo'] == 'semanal':
        return ahora.isoweekday() in t.get('dias', [])
    if t['tipo'] == 'mensual':
        return ahora.day == (t.get('dia_mes') or 0)
    if t['tipo'] == 'demanda' and t['agente'] == 'agenda':  # Agenda: cuando hay documentos sin ordenar (a cualquier hora)
        return bool(_huella_entrada())
    return False


def _huella_entrada():
    """Nombres, tamaños y fechas de lo que hay en 00 ENTRADA ('' si está vacía)."""
    if not ENTRADA.exists():
        return ''
    return '|'.join(sorted(f'{p.name}:{p.stat().st_size}:{int(p.stat().st_mtime)}' for p in ENTRADA.iterdir() if p.is_file() and not p.name.startswith('.')))


def reloj():
    while True:
        try:
            ahora = datetime.now()
            hoy = ahora.strftime('%Y-%m-%d')
            turnos = json.loads(TURNOS.read_text(encoding='utf-8')) if TURNOS.exists() else []
            hechos = json.loads(HECHOS.read_text(encoding='utf-8')) if HECHOS.exists() else {}
            for t in sorted(turnos, key=lambda x: x.get('hora', '')):
                demanda = t['tipo'] == 'demanda'
                # los turnos fijos, una vez al día; Agenda (a demanda), como mucho cada 15 minutos
                ya = (time.time() - float(hechos.get(t['agente'] + '@t', 0)) < 15 * 60 or hechos.get(t['agente'] + '@h') == _huella_entrada()) if demanda else hechos.get(t['agente']) == hoy
                if not ya and _toca_hoy(t, ahora):
                    pedido = 'Ordena los documentos nuevos de 00 ENTRADA (lo que llega del móvil o del panel): cada uno a su carpeta con su ficha.' if demanda else ''
                    if lanzar(t['agente'], pedido=pedido, motivo='necesidad' if demanda else 'programada').get('ok'):
                        hechos[t['agente']] = hoy
                        hechos[t['agente'] + '@t'] = time.time()
                        if demanda:
                            hechos[t['agente'] + '@h'] = _huella_entrada()
                        HECHOS.write_text(json.dumps(hechos), encoding='utf-8')
        except Exception as e:  # el reloj nunca debe pararse
            (REGISTROS / 'reloj_error.log').write_text(f'{datetime.now()} {e!r}\n', encoding='utf-8')
        time.sleep(60)


# ---------- Fase 2 · arranque inmediato: en cuanto llega un pedido (de Nova, del panel, del móvil o de otro agente) ----------
CONEXION = REGISTROS / 'reloj_supabase.json'   # url, clave pública y token privado del reloj (fuera del repositorio)
_lanzados_hora: dict[str, list[float]] = {}


def _pedidos_nuevos():
    c = json.loads(CONEXION.read_text(encoding='utf-8'))
    req = urllib.request.Request(c['url'] + '/rest/v1/rpc/cos_reloj_pendientes', data=json.dumps({'p_token': c['token']}).encode(),
                                 headers={'apikey': c['key'], 'Authorization': 'Bearer ' + c['key'], 'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read() or b'[]')


def vigilante():
    """Cada 20 s pregunta si hay pedidos nuevos y enciende al agente. Como mucho 6 arranques por agente y hora (evita bucles)."""
    while True:
        try:
            if CONEXION.exists():
                for p in _pedidos_nuevos():
                    clave = re.sub(r'[^a-z]', '', str(p.get('agente', '')).lower())
                    ahora = time.time()
                    h = [t for t in _lanzados_hora.get(clave, []) if ahora - t < 3600]
                    if len(h) >= 6:
                        continue  # se queda pendiente: lo hará en su turno
                    _lanzados_hora[clave] = h + [ahora]
                    lanzar(clave, encargo=p.get('id'), motivo='encargo')
        except Exception as e:  # sin internet o sin conexión: se vuelve a intentar
            (REGISTROS / 'vigilante_error.log').write_text(f'{datetime.now()} {e!r}' + chr(10), encoding='utf-8')
        time.sleep(20)


def arrancar_reloj():
    threading.Thread(target=reloj, daemon=True).start()
    threading.Thread(target=vigilante, daemon=True).start()
