#!/usr/bin/env python3
"""Local dev server with live reload.

  python3 scripts/dev_server.py [port]        (default 8000)

Serves the repo with caching off and tells open pages to reload whenever a
file changes. Binds to all interfaces, so the Apolosign on the same Wi-Fi can
load http://<this-mac's-ip>:8000/ too. Standard library only.
"""
import os
import socket
import sys
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WATCH = (".html", ".css", ".js", ".json", ".webmanifest")
SKIP = {".git", ".venv", "node_modules", "__pycache__"}


def snapshot() -> dict:
    """mtime of every watched file, keyed by repo-relative path."""
    out = {}
    for dirpath, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP]
        for f in files:
            if f.endswith(WATCH):
                full = os.path.join(dirpath, f)
                try:
                    out[os.path.relpath(full, ROOT).replace(os.sep, "/")] = os.stat(full).st_mtime
                except OSError:
                    pass
    return out


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_range(self, rng):
        """Byte ranges for audio, so music can resume mid-track after a reload."""
        path = self.translate_path(self.path.split("?")[0])
        try:
            size = os.path.getsize(path)
            start_s, _, end_s = rng[6:].partition("-")
            start = int(start_s or 0)
            end = min(int(end_s) if end_s else size - 1, size - 1)
            if start > end:
                raise ValueError
        except (OSError, ValueError):
            return self.send_error(416)
        self.send_response(206)
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        try:
            with open(path, "rb") as f:
                f.seek(start)
                left = end - start + 1
                while left > 0:
                    chunk = f.read(min(1 << 16, left))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, fmt, *args):
        if "/__reload" not in (args[0] if args else ""):
            sys.stderr.write("%s  %s\n" % (time.strftime("%H:%M:%S"), fmt % args))

    def do_GET(self):
        if self.path != "/__reload":
            rng = self.headers.get("Range", "")
            if rng.startswith("bytes=") and self.path.split("?")[0].endswith(".mp3"):
                return self.send_range(rng)
            return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.end_headers()
        last = snapshot()
        try:
            while True:
                time.sleep(0.5)
                now = snapshot()
                if now != last:
                    changed = sorted(k for k in now.keys() | last.keys() if now.get(k) != last.get(k))
                    last = now
                    time.sleep(0.2)  # let the editor finish writing
                    # pages decide for themselves whether the change concerns them
                    self.wfile.write(("data: " + "|".join(changed) + "\n\n").encode())
                else:
                    self.wfile.write(b": ping\n\n")  # detect closed tabs
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass


def lan_ip() -> str:
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    server = ThreadingHTTPServer(("0.0.0.0", port), partial(Handler, directory=str(ROOT)))
    server.daemon_threads = True
    print(f"Serving {ROOT}")
    print(f"  this Mac:   http://localhost:{port}/")
    print(f"  Apolosign:  http://{lan_ip()}:{port}/")
    print(f"  demo data:  http://localhost:{port}/?demo")
    server.serve_forever()
