"""Builds racing-track.js: the circuit's building materials, packed for the game.
   python3 tools/track-textures.py <folder for the downloads>
All are public domain (CC0) scans from polyhaven.com. Needs Pillow and numpy. Every material becomes two 512 x 512 pictures:
  colour: the scan's colour (linear light) divided by its own average and darkened by its occlusion map, stored as sRGB
          with the average at a quarter of full light. The game multiplies it by the paint it wants.
  relief: red and green are the normal map's x and y, blue is roughness.
Each set is one tall strip, top to bottom in the order below (MATS in racing.html)."""
import sys, os, io, base64, subprocess
import numpy as np
from PIL import Image
MATS = ['concrete_wall_008', 'brushed_concrete', 'corrugated_iron_02', 'painted_metal_shutter', 'white_plaster_02', 'leafy_grass', 'gravel_floor_02', 'asphalt_pit_lane']
SIZE, here = 512, sys.argv[1]
os.makedirs(here, exist_ok=True)
def get(name, kind):
    f = os.path.join(here, f'{name}_{kind}_1k.jpg')
    if not os.path.exists(f):
        subprocess.run(['curl', '-sfL', '-m', '60', '-o', f, f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_{kind}_1k.jpg'], check=True)
    return np.asarray(Image.open(f).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS)).astype(float) / 255
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-6) ** (1 / 2.4) - .055)
colour, relief = [], []
for name in MATS:
    d, n, a = lin(get(name, 'diff')), get(name, 'nor_gl'), get(name, 'arm') # arm: occlusion, roughness, metal
    d = d * (.35 + .65 * a[..., :1]); colour.append(srgb(np.clip(d / d.mean((0, 1)) * .25, 0, 1)))
    relief.append(np.dstack([n[..., 0], n[..., 1], a[..., 1]]))
def pack(l, q):
    b = io.BytesIO(); Image.fromarray((np.vstack(l) * 255 + .5).astype('uint8')).save(b, 'WEBP', quality=q, method=6)
    print(len(b.getvalue()) // 1024, 'KB'); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
open(os.path.join(os.path.dirname(__file__), '..', 'racing-track.js'), 'w').write(
    '// Building materials of the Grand Prix circuit: scans from Poly Haven (polyhaven.com), public domain (CC0): ' + ', '.join(MATS) + '.\n// Made by tools/track-textures.py\n'
    f"window.TRACKMATS={{size:{SIZE},n:{len(MATS)},colour:'{pack(colour, 72)}',relief:'{pack(relief, 78)}'}};\n")
