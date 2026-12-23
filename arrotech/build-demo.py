#!/usr/bin/env python3
"""Build arrotech-demo.html: a single file that opens by double-click.

Inlines Three.js as a classic script (exposing window.THREE) and the
no-JavaScript fallback images, so the page loads nothing from disk or network.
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
assert imp in s
s = s.replace(imp, '<script>\n' + classic + '\n</script>\n<script type="module">\nconst THREE = window.THREE;')
def data_uri(name, mime):
    return f"data:{mime};base64,{base64.b64encode((here / name).read_bytes()).decode()}"
ref = "url('still-desktop.jpg')"
assert ref in s
s = s.replace(ref, f"url('{data_uri('still-desktop.jpg', 'image/jpeg')}')")
frames = sorted((here / 'scroll-frames').glob('f*.webp'))
assert frames
for f in frames:
    ref = f'src="scroll-frames/{f.name}"'
    assert ref in s, ref
    s = s.replace(ref, f'src="{data_uri(f"scroll-frames/{f.name}", "image/webp")}"')
(here / 'arrotech-demo.html').write_text(s)
print('wrote arrotech-demo.html', len(s), 'bytes')
