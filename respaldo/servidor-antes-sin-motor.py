"""Servidor local de Núcleo: sirve el panel y, solo en este ordenador (127.0.0.1), la carpeta NÚCLEO - CEREBRO.

  /                 -> archivos del panel (central-os)
  /api/cerebro      -> lista en vivo de tus documentos (JSON)
  /cerebro/<ruta>   -> abre un documento en el navegador
  /api/cerebro/lectura?ruta=... -> si ya se ha leído un archivo subido (texto u OCR) y un trocito
  /api/agentes/trabajar (POST) y /api/agentes/estado -> arranca agentes con Claude Code y dice cuáles trabajan
"""
import json, os, sys, threading, urllib.parse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import cerebro  # noqa: E402
import agentes  # noqa: E402

PANEL = Path(__file__).resolve().parent.parent
PUERTO = int(os.environ.get('NUCLEO_PUERTO', '8770'))
HOSTS = {f'127.0.0.1:{PUERTO}', f'localhost:{PUERTO}'}
RELEYENDO = None


class Nucleo(SimpleHTTPRequestHandler):
    def _host_ok(self):
        if self.headers.get('Host', '') in HOSTS:
            return True
        self.send_error(403, 'Solo desde este ordenador')
        return False

    def do_GET(self):
        if not self._host_ok():
            return
        ruta = urllib.parse.urlsplit(self.path).path
        if ruta == '/api/cerebro':
            cuerpo = json.dumps(cerebro.listado(), ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(cuerpo)))
            self.end_headers()
            self.wfile.write(cuerpo)
            return
        if ruta == '/api/cerebro/lectura':
            rel = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get('ruta', [''])[0]
            t = cerebro.txt_de(Path(rel))
            info = {'ruta': rel, 'listo': t.exists()}
            if t.exists():
                lineas = t.read_text(encoding='utf-8', errors='replace').split(chr(10), 2)
                info['lectura'] = lineas[1].replace('# lectura: ', '') if len(lineas) > 1 else ''
                info['extracto'] = (lineas[2] if len(lineas) > 2 else '')[:400]
                if urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get('completo'):
                    info['texto'] = (lineas[2] if len(lineas) > 2 else '')[:200000]
            cuerpo = json.dumps(info, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(cuerpo)))
            self.end_headers()
            self.wfile.write(cuerpo)
            return
        if ruta == '/api/agentes/estado':
            return self._json(200, agentes.estado())
        if ruta == '/api/agentes/ejecuciones':
            return self._json(200, {'ejecuciones': agentes.ejecuciones()})
        if ruta.startswith('/cerebro/'):
            rel = urllib.parse.unquote(ruta[len('/cerebro/'):])
            raiz = cerebro.RAIZ.resolve()
            p = (raiz / rel).resolve()
            if raiz not in p.parents or not p.is_file() or '.nucleo' in p.relative_to(raiz).parts:
                self.send_error(404)
                return
            ctype = self.guess_type(str(p))
            self.send_response(200)
            self.send_header('Content-Type', ctype)
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(p.stat().st_size))
            self.end_headers()
            with open(p, 'rb') as f:
                self.copyfile(f, self.wfile)
            return
        super().do_GET()

    def _json(self, codigo, datos):
        cuerpo = json.dumps(datos, ensure_ascii=False).encode('utf-8')
        self.send_response(codigo)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_POST(self):
        """«Releer todo» (documentos) y «Ponte a trabajar» (agentes). Solo desde este ordenador."""
        if not self._host_ok():
            return
        origen = self.headers.get('Origin', '')
        ruta = urllib.parse.urlsplit(self.path).path
        if origen not in {f'http://{h}' for h in HOSTS} or ruta not in ('/api/cerebro/releer', '/api/agentes/trabajar', '/api/agentes/turnos'):
            self.send_error(403)
            return
        if ruta == '/api/agentes/trabajar':
            largo = int(self.headers.get('Content-Length', '0') or 0)
            try:
                datos = json.loads(self.rfile.read(min(largo, 20000)) or b'{}')
            except ValueError:
                return self._json(400, {'ok': False, 'error': 'Petición no válida'})
            return self._json(200, agentes.lanzar(str(datos.get('clave', '')), datos.get('encargo'), str(datos.get('pedido', '')), str(datos.get('motivo', 'manual'))))
        if ruta == '/api/agentes/turnos':
            largo = int(self.headers.get('Content-Length', '0') or 0)
            try:
                datos = json.loads(self.rfile.read(min(largo, 50000)) or b'{}')
            except ValueError:
                return self._json(400, {'ok': False})
            return self._json(200, agentes.guardar_turnos(datos.get('turnos')))
        global RELEYENDO
        if RELEYENDO and RELEYENDO.is_alive():
            return self._json(200, {'ok': True, 'ya': True})
        rutas = [str(rel).replace('\\', '/') for _, rel in cerebro.archivos()]
        RELEYENDO = threading.Thread(target=cerebro.cmd_extraer, args=(rutas,), daemon=True)
        RELEYENDO.start()
        return self._json(200, {'ok': True, 'total': len(rutas)})

    def do_PUT(self):
        """Recibe un archivo arrastrado en el panel y lo deja en 00 ENTRADA (sin pisar ninguno)."""
        if not self._host_ok():
            return
        origen = self.headers.get('Origin', '')
        if urllib.parse.urlsplit(self.path).path != '/api/cerebro/subir' or origen not in {f'http://{h}' for h in HOSTS}:
            self.send_error(403)
            return
        nombre = Path(urllib.parse.unquote(self.headers.get('X-Nombre', ''))).name.strip()
        largo = int(self.headers.get('Content-Length', '0') or 0)
        if not nombre or nombre.startswith('.') or largo <= 0 or largo > 300 * 1024 * 1024:
            self.send_error(400, 'Archivo no válido (máx. 300 MB)')
            return
        destino = cerebro.RAIZ / cerebro.ENTRADA
        destino.mkdir(parents=True, exist_ok=True)
        p, k = destino / nombre, 2
        while p.exists():
            p = destino / f'{Path(nombre).stem} ({k}){Path(nombre).suffix}'; k += 1
        restante = largo
        with open(p, 'wb') as f:
            while restante:
                trozo = self.rfile.read(min(restante, 1 << 20))
                if not trozo:
                    break
                f.write(trozo); restante -= len(trozo)
        if restante:
            p.unlink(missing_ok=True)
            self.send_error(400, 'Subida incompleta')
            return
        rel = f'{cerebro.ENTRADA}/{p.name}'
        # Lo lee ya (texto u OCR) en segundo plano; ordenarlo en su carpeta lo hace Claude Code.
        threading.Thread(target=cerebro.cmd_extraer, args=([rel],), daemon=True).start()
        cuerpo = json.dumps({'ok': True, 'nombre': p.name, 'ruta': rel}, ensure_ascii=False).encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_HEAD(self):
        if self._host_ok():
            super().do_HEAD()

    def log_message(self, *a):
        pass


if __name__ == '__main__':
    print(f'Núcleo en http://127.0.0.1:{PUERTO}/  (deja esta ventana abierta)')
    agentes.arrancar_reloj()  # turnos fijos de los agentes
    ThreadingHTTPServer(('127.0.0.1', PUERTO), partial(Nucleo, directory=str(PANEL))).serve_forever()
