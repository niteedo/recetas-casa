#!/usr/bin/env python3
"""Genera docs/ (lo que publica GitHub Pages) a partir de src/ y web/."""
import hashlib, json, pathlib, shutil
R = pathlib.Path(__file__).resolve().parent; D = R / "docs"
shutil.rmtree(D, ignore_errors=True); shutil.copytree(R / "src", D); shutil.copytree(R / "web", D, dirs_exist_ok=True)
s = (D / "index.html").read_text()
def cambia(a, b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a, b)
cambia("<style>", '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icono-192.png">\n<link rel="apple-touch-icon" href="icono-192.png">\n<meta name="apple-mobile-web-app-title" content="Recetas">\n<meta name="theme-color" content="#d33820">\n<meta name="robots" content="noindex">\n<link rel="stylesheet" href="nube.css">\n<style>')
cambia('<script src="app.js"></script>', "".join(f'<script src="lib/firebase-{x}-compat.js"></script>\n' for x in ("app", "auth", "firestore")) + '<script src="config.js"></script>\n<script src="nube.js"></script>\n<script src="app.js"></script>')
(D / "index.html").write_text(s)
(D / "semilla.json").write_text(json.dumps({p.stem: json.loads(p.read_text()) for p in sorted((R / "semilla").glob("*.json"))}, ensure_ascii=False))
(D / ".nojekyll").write_text("")
h = hashlib.sha1(b"".join(p.read_bytes() for p in sorted(D.rglob("*")) if p.is_file())).hexdigest()[:8]
(D / "sw.js").write_text((D / "sw.js").read_text().replace("__V__", h)); print("docs/ listo", h)
