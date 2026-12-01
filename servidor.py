"""Servidor local para jugar PictoAdivina en el navegador (http://localhost:8000/codigo/frontend/)."""

import functools
import http.server
import os
import sys
import threading
import webbrowser

RAIZ = os.path.dirname(os.path.abspath(__file__))
TIPOS = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
         ".json": "application/json", ".wasm": "application/wasm", ".zip": "application/zip", ".png": "image/png",
         ".woff2": "font/woff2", ".py": "text/plain; charset=utf-8", ".svg": "image/svg+xml",
         ".webmanifest": "application/manifest+json"}


class Manejador(http.server.SimpleHTTPRequestHandler):
    """Sirve los archivos del proyecto con los tipos MIME correctos (en Windows el registro a veces los cambia)."""

    extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map, **TIPOS)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


def main():
    abrir = "--sin-navegador" not in sys.argv
    puertos = [int(a) for a in sys.argv[1:] if a.isdigit()] or list(range(8000, 8011))
    manejador = functools.partial(Manejador, directory=RAIZ)
    for puerto in puertos:
        try:
            servidor = http.server.ThreadingHTTPServer(("127.0.0.1", puerto), manejador)
        except OSError:
            continue
        url = "http://localhost:%d/codigo/frontend/" % puerto
        print("PictoAdivina está listo en", url)
        print("Para cerrar el juego, cierra esta ventana o presiona Ctrl + C.")
        if abrir:
            threading.Timer(1.0, lambda: webbrowser.open(url)).start()
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass
        return
    print("No se encontró un puerto libre entre", puertos[0], "y", puertos[-1])


if __name__ == "__main__":
    main()
