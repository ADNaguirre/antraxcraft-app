#!/usr/bin/env python3
"""Pone en sw.js la huella de cada archivo de la app. Correrlo SIEMPRE antes de publicar: python3 herramientas/version.py
Sin esto los celulares no se enteran de que hay cambios. Con --revisar solo avisa si falta correrlo (sale con error)."""
import hashlib, json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent; sw = R / 'sw.js'; html = (R / 'index.html').read_text()
h = lambda f: hashlib.sha256((R / f).read_bytes()).hexdigest()[:12]
base = ['index.html'] + re.findall(r'<link rel="stylesheet" href="([^"]+)"', html) + re.findall(r'<script src="([^"]+)"', html)
base += ['fonts/figtree.woff2', 'fonts/grenze.woff2', 'fonts/antrax-pixel.woff2', 'fonts/antrax-pixel-negra.woff2', 'manifest.webmanifest', 'cartas.json', 'modpack.json',
         'icons/icon-192.png', 'img/logo-isla.webp', 'img/logo-taberna.webp', 'img/fondo-plaza.webp']
extra = sorted(str(p.relative_to(R)) for d in ('img', 'img/mini') for p in (R / d).iterdir() if p.is_file() and str(p.relative_to(R)) not in base)
L = lambda l: '{\n' + ',\n'.join(f"  '{f}': '{h(f)}'" for f in l) + '\n}'
t = sw.read_text()
n = re.sub(r'(// <huellas>\n).*?(// </huellas>)', lambda m: f"{m[1]}const BASE = {L(base)};\nconst EXTRA = {L(extra)};\n{m[2]}", t, flags=re.S)
if n != t:
    if '--revisar' in sys.argv: sys.exit('sw.js está atrasado: corre python3 herramientas/version.py')
    sw.write_text(n)
print(f'{len(base)} archivos de base y {len(extra)} extra')
