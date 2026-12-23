#!/usr/bin/env python3
"""Build arrotech-demo.html: a single file that opens by double-click.

Inlines Three.js as a classic script (exposing window.THREE) and the
no-JavaScript still image, so the page loads nothing from disk or network.
"""
import base64, pathlib, re

here = pathlib.Path(__file__).parent
lib = (here / 'vendor/three.module.min.js').read_text()
i = lib.rindex('export{'); j = lib.index('}', i)
pairs = []
for part in lib[i + 7:j].split(','):
    m = re.fullmatch(r'(\S+)\s+as\s+(\S+)', part.strip())
    local, name = (m.group(1), m.group(2)) if m else (part.strip(),) * 2
    pairs.append(f'{name}:{local}')
classic = ('(function(){\n' + lib[:i] + '\nwindow.THREE=Object.freeze({' + ','.join(pairs) + '});\n'
           + lib[j + 1:].lstrip(';') + '\n})();')
assert '</script' not in classic

s = (here / 'index.html').read_text()
imp = "<script type=\"module\">\nimport * as THREE from './vendor/three.module.min.js';"
assert imp in s and "url('still.webp')" in s
s = s.replace(imp, '<script>\n' + classic + '\n</script>\n<script type="module">\nconst THREE = window.THREE;')
still = base64.b64encode((here / 'still.webp').read_bytes()).decode()
s = s.replace("url('still.webp')", f"url('data:image/webp;base64,{still}')")
(here / 'arrotech-demo.html').write_text(s)
print('wrote arrotech-demo.html', len(s), 'bytes')
