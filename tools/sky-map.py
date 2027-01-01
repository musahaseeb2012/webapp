"""Turns a Poly Haven HDRI into the sky of the Grand Prix circuit and writes it into racing.html.
   curl -o sky.hdr https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/8k/the_sky_is_on_fire_8k.hdr
   python3 tools/sky-map.py sky.hdr

Everything happens in linear light, before anything is rounded to 8 bits:
  1. White balance: one gain per channel. KEEP says how much of the sky's own colour stays.
  2. Day for night, as film does it: contrast is raised (DEPTH), so the plain sky sinks while lit clouds stay, and what is dark turns
     navy (NAVY), the glow ember red (EMBER). This is a grade, not what the camera measured: the photograph was taken a little after sunset.
  3. Exposure: the light the whole sky throws on level ground becomes 1.
  4. The brightest gap low in the cloud is turned to the middle of the picture, where the game puts its glow.
Two pictures are stored: the whole sky, for lighting and reflections, and at full 8K sharpness the part the camera can see.
Values are stored as logarithms (LOW to HIGH, 11.2 stops), so each step is the same 3.1% in shade and in highlights."""
import sys, io, re, base64
import numpy as np
from PIL import Image
KEEP, LOW, HIGH = .7, .01, 24.
DEPTH, NAVY, EMBER = 2.5, np.array([.50, .72, 1.3]), np.array([1.5, .72, .52])
def load(path, part):  # Radiance RGBE, the top part of the picture only
    b = open(path, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); _, h, _, w = b[i:j].split(); h, w = int(h), int(w)
    d = np.frombuffer(b, np.uint8); o = j + 1; rows = int(h * part); R = np.zeros((rows, 4, w), np.uint8)
    for y in range(rows):
        assert b[o] == 2 and b[o + 1] == 2; o += 4
        for c in range(4):
            x = 0; row = R[y, c]
            while x < w:
                n = b[o]; o += 1
                if n > 128: row[x:x + n - 128] = b[o]; o += 1; x += n - 128
                else: row[x:x + n] = d[o:o + n]; o += n; x += n
    e = R[:, 3].astype(np.int32)
    return ((R[:, :3] + .5) * np.ldexp(1., e - 136)[:, None]).astype(np.float32).transpose(0, 2, 1) * (e > 0)[..., None], h
a, H = load(sys.argv[1], .52); W = a.shape[1]; el = np.pi / 2 - (np.arange(len(a)) + .5) / H * np.pi
up = np.clip(np.sin(el), 0, None) * np.cos(el); mean = lambda q: (q.mean(1) * up[:, None]).sum(0) / up.sum()
g = mean(a); lum = np.array([.2126, .7152, .0722]); gain = (g @ lum) / g; gain = gain ** (1 - KEEP); a *= gain; a /= mean(a) @ lum
y = (a @ lum)[..., None]; y0 = np.median(y[el > .1]); warm = np.clip((a[..., :1] / np.maximum(a[..., 2:], 1e-5) - .95) / 1.5, 0, 1) # warm: 1 where the clouds glow
low = np.clip(el / .30, 0, 1)[:, None, None]; low = low * low * (3 - 2 * low) # the band where the sun went down
c = y / y0; c = c / (1 + c / 3.2); c = c ** DEPTH * (.26 + .74 * low) # bright parts flatten out, so nothing burns
hue = np.maximum(a, 1e-5) / np.maximum(y, 1e-5); ember = hue ** .6 * EMBER; ember /= (ember @ lum)[..., None]; navy = hue ** .3 * NAVY; navy /= (navy @ lum)[..., None]
a = c * (navy * .5 * (1 - warm) + ember * warm); a /= mean(a) @ lum
band = np.minimum(a[(el > .02) & (el < .35)] @ lum, 8); k = np.ones(W // 12) / (W // 12); s = np.convolve(np.tile(band.mean(0), 3), k, 'same')[W:2 * W]
a = np.roll(a, W // 2 - int(s.argmax()), 1)
def shrink(q, n): h, w = len(q) // n * n, q.shape[1]; return q[:h].reshape(h // n, n, w // n, n, 3).mean((1, 3))
def pack(q, quality):
    v = np.clip(np.log(np.maximum(q, 1e-6) / LOW) / np.log(HIGH / LOW), 0, 1) * 255; f = io.BytesIO()
    Image.fromarray((v + .5).astype(np.uint8)).save(f, 'WEBP', quality=quality, method=6); return 'data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()
cols = W * 132 // 360 // 2 * 2; top = int(H * 45 / 180); front = a[top:int(H * 91 / 180), W // 2 - cols // 2:W // 2 + cols // 2]
whole = shrink(a, W // 2048); print('gain', gain.round(3), 'brightest', a.max().round(1), 'sky', whole.shape, 'front', front.shape)
data = [pack(whole, 95), pack(front, 92)]; print('kilobytes', [len(d) // 1024 for d in data])
if len(sys.argv) > 2: Image.fromarray((np.clip(front * .07, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(sys.argv[2])
page = open('racing.html').read()
new = "<!-- The sky: The Sky Is On Fire, an HDRI by Greg Zaal, polyhaven.com, public domain (CC0). Made by tools/sky-map.py -->\n<script>const SKYMAP='%s',SKYFRONT='%s';</script>" % tuple(data)
page, n = re.subn(r"<!-- The sky: .*?-->\n<script>const SKYMAP=.*?</script>", lambda m: new, page, flags=re.S); assert n == 1
open('racing.html', 'w').write(page)
