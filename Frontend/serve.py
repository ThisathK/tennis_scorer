"""Serves the pages in public/ and passes /api/... on to your FastAPI backend.

The browser then sees one address, so api.py needs no changes.

    python3 serve.py                     page at http://127.0.0.1:5500
    python3 serve.py --host 0.0.0.0      also reachable from a phone on the same Wi-Fi
    python3 serve.py --backend http://127.0.0.1:9000
"""
import argparse
import urllib.error
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent / "public"


class Handler(SimpleHTTPRequestHandler):
    backend = ""

    def do_GET(self):
        if self.path.startswith("/api/"):
            return self.forward()
        super().do_GET()

    def list_directory(self, path):
        # A folder without an index.html is "not found", not a file listing.
        self.send_error(404)

    def end_headers(self):
        # Browsers check for changes on each load, so edits show up at once.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_POST(self):
        self.forward()

    def do_DELETE(self):
        self.forward()

    def forward(self):
        if not self.path.startswith("/api/"):
            return self.send_error(404)
        length = int(self.headers.get("Content-Length") or 0)
        request = urllib.request.Request(
            self.backend + self.path[len("/api"):],
            data=self.rfile.read(length) if length else None,
            method=self.command,
            headers={"Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(request, timeout=5) as r:
                status, body = r.status, r.read()
        except urllib.error.HTTPError as e:
            status, body = e.code, e.read()
        except OSError:
            status, body = 502, b'{"detail":"The scoring backend is not running"}'
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--host", default="127.0.0.1")
    p.add_argument("--port", type=int, default=5500)
    p.add_argument("--backend", default="http://127.0.0.1:8000")
    a = p.parse_args()
    Handler.backend = a.backend.rstrip("/")
    print(f"Home: http://127.0.0.1:{a.port}   Scorer: http://127.0.0.1:{a.port}/scorer/   Backend: {Handler.backend}")
    try:
        ThreadingHTTPServer((a.host, a.port), partial(Handler, directory=str(PUBLIC))).serve_forever()
    except KeyboardInterrupt:
        pass
