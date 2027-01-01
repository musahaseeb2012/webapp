"""Builds racing-trees.js: the trees round the Grand Prix circuit, from scanned models.
   python3 tools/trees.py <folder for the downloads> <folder where "npm i meshoptimizer" was run>
The models are public domain (CC0), from polyhaven.com: jacaranda_tree, tree_small_02, fir_sapling_medium (a and b). They have up to
three million triangles each, so they are rebuilt here, in place:
  wood:   trunk and limbs keep their own mesh and bark, simplified by meshoptimizer. Twigs too thin to see are left out.
  leaves: every frond or leafy twig becomes one flat leaf piece with its own position, size and angle, and the model's own picture.
          The fir's needles are gathered into sprigs, and each gets one of the sprigs in the model's picture.
The leaves are stored in random order, so a distant tree is the first part of the list, a little larger.
Stored per tree, in units of its height: wood as position, normal, uv, layer; leaves as three corners, picture and how hidden they are."""
import sys, os, io, json, base64, zlib, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
here, mo = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(here, exist_ok=True); R = np.random.default_rng(7)
def curl(u, f):
    assert u.startswith(('https://dl.polyhaven.org/', 'https://api.polyhaven.com/'))
    if not os.path.exists(f): os.makedirs(os.path.dirname(f), exist_ok=True); subprocess.run(['curl', '-sfL', '-m', '280', '-o', f, u], check=True)
def fetch(n):
    d = f'{here}/{n}'; curl('https://api.polyhaven.com/files/' + n, d + '/files.json'); q = json.load(open(d + '/files.json')); g = q['gltf']['1k']['gltf']
    jobs = [(g['url'], f'{d}/{n}.gltf')] + [(v['url'], f'{d}/{k}') for k, v in g['include'].items() if '..' not in k and k.endswith(('.bin', 'diff_1k.jpg'))]
    jobs += [(q[k]['1k']['png']['url'], d + '/alpha.png') for k in q if k.endswith('alpha')]; list(ThreadPoolExecutor(8).map(lambda j: curl(*j), jobs))
def load(n):
    g = json.load(open(f'{here}/{n}/{n}.gltf')); b = np.memmap(f'{here}/{n}/{n}.bin', np.uint8, 'r'); out = {}
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]); k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(b[o:o + a['count'] * k * t.itemsize].tobytes(), t).reshape(-1, k)
    for nd in g['nodes']:
        if 'mesh' in nd: out[nd['name']] = {g['materials'][p['material']]['name'][len(n) + 1:]: [acc(p['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')] + [acc(p['indices']).reshape(-1, 3).astype(np.int64)] for p in g['meshes'][nd['mesh']]['primitives']}
    return out
def pieces(P, I): # which vertices hang together
    lab = np.arange(len(P))
    while True:
        m = lab[I].min(1); new = lab.copy()
        for k in range(3): np.minimum.at(new, I[:, k], m)
        new = new[new]
        if (new == lab).all(): return np.unique(lab, return_inverse=True)[1]
        lab = new
def simplify(P, U, I, n): # down to about n triangles, along the model's own vertices
    f = here + '/tmp'; P.astype('<f4').tofile(f + 'p'); I.astype('<u4').tofile(f + 'i')
    js = f"""import{{MeshoptSimplifier as M}}from{json.dumps(mo + '/node_modules/meshoptimizer/index.js')};import fs from'fs';await M.ready;const r=(x,T)=>{{const b=fs.readFileSync(x);return new T(b.buffer,b.byteOffset,b.byteLength/4)}};
const p=r({json.dumps(f + 'p')},Float32Array),i=r({json.dumps(f + 'i')},Uint32Array);const[o,e]=M.simplify(i,p,3,{n * 3},1,['Permissive']);fs.writeFileSync({json.dumps(f + 'o')},Buffer.from(o.buffer,o.byteOffset,o.byteLength));"""
    subprocess.run(['node', '--input-type=module', '-e', js], check=True); return np.fromfile(f + 'o', '<u4').reshape(-1, 3).astype(np.int64)
def leaf_planes(P, U, lab, want, rects): # each piece whose uv box is one of want -> where the corners of the whole picture lie
    k = lab.max() + 1; cnt = np.bincount(lab, minlength=k).astype(float); lo = np.full((k, 2), 9.); hi = -lo; np.minimum.at(lo, lab, U); np.maximum.at(hi, lab, U); box = np.round(np.hstack([lo, hi]) * 64).astype(int); out = []
    add = lambda v: np.stack([np.bincount(lab, v[:, j], k) for j in range(v.shape[1])], 1)
    mu, mp = add(U) / cnt[:, None], add(P) / cnt[:, None]; du, dp = U - mu[lab], P - mp[lab]
    uu = add(np.stack([du[:, 0] ** 2, du[:, 0] * du[:, 1], du[:, 1] ** 2], 1)); up = add(np.hstack([du[:, :1] * dp, du[:, 1:] * dp]))
    det = uu[:, 0] * uu[:, 2] - uu[:, 1] ** 2; a = (uu[:, 2:3] * up[:, :3] - uu[:, 1:2] * up[:, 3:]) / det[:, None]; b = (uu[:, :1] * up[:, 3:] - uu[:, 1:2] * up[:, :3]) / det[:, None]
    for w, (pic, r) in zip(want, rects):
        for i in np.flatnonzero((np.abs(box - np.array(w)) <= 1).all(1)):
            c = lambda u, v: mp[i] + a[i] * (u - mu[i, 0]) + b[i] * (v - mu[i, 1]); out.append((c(r[0], r[1]), c(r[2], r[1]), c(r[0], r[3]), pic))
    return out
# pictures of leaves: layer, and the part of it in uv
PICS = [(4, (0, .33, .43, .70)), (4, (.24, .585, 1, 1)), (4, (.16, 0, 1, .48)), (5, (.55, .04, .85, .67)), (6, (.305, .40, .645, .78)), (6, (.635, .45, .96, .835)), (6, (.65, .035, .94, .37)), (6, (.19, .04, .43, .315))]
def sprigs(P, lab, n): # needles -> n groups -> one picture each, pointing away from the trunk
    k = lab.max() + 1; c = np.stack([np.bincount(lab, P[:, j], k) for j in range(3)], 1) / np.bincount(lab, minlength=k)[:, None]; cen = c[R.choice(k, n, False)].astype('f4'); c = c.astype('f4'); own = None
    for _ in range(7):
        own = np.concatenate([((q ** 2).sum(1)[:, None] - 2 * q @ cen.T + (cen ** 2).sum(1)[None]).argmin(1) for q in np.array_split(c, 24)]); m = np.maximum(np.bincount(own, minlength=n), 1)
        cen = (np.stack([np.bincount(own, c[:, j], n) for j in range(3)], 1) / m[:, None]).astype('f4')
    out = []
    for i in range(n):
        q = c[own == i]
        if len(q) < 6: continue
        m = q.mean(0); w = np.linalg.svd(q - m, full_matrices=False)[2]; a, b = w[0], w[1]; t = np.array([m[0], .35 * np.hypot(m[0], m[2]), m[2]]); a = a if a @ t > 0 else -a
        e = (q - m) @ np.stack([a, b], 1); l0, l1 = np.percentile(e[:, 0], [2, 98]) + np.array([-.07, .07]); r = np.abs(e[:, 1]).max() + .07; r = max(r, .42 * (l1 - l0))
        pic = 4 + int(R.integers(4)); tip, base = m + a * l1, m + a * l0; out.append((tip - b * r, tip + b * r, base - b * r, pic))
    return out
def hidden(c, H): # how much foliage lies between a leaf and the open air, above and around
    s = H / 22; g = np.floor(c / s).astype(int); lo = g.min(0) - 1; g -= lo; V = np.zeros(g.max(0) + 2); np.add.at(V, tuple(g.T), 1); V /= np.percentile(V[V > 0], 80); out = np.zeros(len(c)); D = [(0, 1, 0), (1, .5, 0), (-1, .5, 0), (0, .5, 1), (0, .5, -1)]
    for d in D:
        t = np.zeros(len(c))
        for k in range(1, 7):
            q = np.floor(g + np.array(d) * k).astype(int); ok = ((q >= 0) & (q < V.shape)).all(1); t[ok] += V[tuple(q[ok].T)]
        out += np.exp(-t * .55)
    return out / len(D)
def build(wood, leaves, nleaf, targets, bark): # wood: [P, N, U, I, layer, repeat]
    H = max(P[:, 1].max() for P, *_ in wood); H = max(H, max(max(q[0][1], q[1][1]) for q in leaves)); leaves = [leaves[i] for i in R.permutation(len(leaves))]; total = len(leaves); leaves = leaves[:nleaf]; grow = (total / len(leaves)) ** .5 * .82 if total > nleaf else 1.
    A, B, C = (np.array([q[i] for q in leaves]) for i in range(3)); M = (B + C) / 2; A, B, C = (M + (q - M) * grow for q in (A, B, C)); pic = np.array([q[3] for q in leaves], np.uint8); hid = hidden(M, H)
    q16 = lambda v: np.clip(np.round(v / H * 24000), -32767, 32767).astype('<i2'); L = np.hstack([q16(A), q16(B), q16(C)]).tobytes() + pic.tobytes() + (np.clip(hid, 0, 1) * 255).astype(np.uint8).tobytes(); W = []
    for t in targets:
        tot = sum(len(I) for *_, I, _ in wood); V, J, o = [], [], 0
        for (P, N, U, I, lay), share in zip(wood, bark):
            s = simplify(P, U, I, max(int(t * share), 12)); ids, inv = np.unique(s, return_inverse=True); n = N[ids]; n = n / np.maximum(np.linalg.norm(n, axis=1), 1e-6)[:, None]; u = U[ids]
            V.append(np.concatenate([q16(P[ids]).view('<u2'), np.round(u * 1024).astype(np.int64).astype('<i2').view('<u2')], 1).tobytes() + (n * 127).round().astype(np.int8).tobytes() + np.full(len(ids), lay, np.uint8).tobytes()); J.append((len(ids), inv.reshape(-1).astype('<u2')))
            assert len(ids) < 65536
        W.append([[len(v) // 14, len(j[1])] for v, j in zip(V, J)]); L += b''.join(v + j[1].tobytes() for v, j in zip(V, J)) 
    print(len(leaves), 'of', total, 'leaves; wood', [sum(x[1] for x in w) // 3 for w in W], 'height', round(float(H), 1)); return L, dict(leaves=len(leaves), wood=W)
list(map(fetch, ['jacaranda_tree', 'tree_small_02', 'fir_sapling_medium']))
def thick(m, size, far=0): # drop the twigs: pieces shorter than size
    P, N, U, I = m; lab = pieces(P, I); k = lab.max() + 1; a = np.full((k, 3), 1e9); b = -a; np.minimum.at(a, lab, P); np.maximum.at(b, lab, P); keep = np.linalg.norm(b - a, axis=1) > size; return [P, N, U, I[keep[lab[I[:, 0]]]]]
out, meta = [], []
def done(r): out.append(r[0]); meta.append(r[1])
j = load('jacaranda_tree')['jacaranda_tree_LOD0']; P, N, U, I = j['leaves']
done(build([j['trunk'] + [0], thick(j['branches'], .9) + [1]], leaf_planes(P, U, pieces(P, I), [(0, 20, 26, 44), (15, 49, 64, 64), (19, 14, 64, 31)], PICS[:3]), 11000, [5200, 1800, 500, 90], [.5, .5]))
j = load('tree_small_02')['tree_small_02_LOD0']; P, N, U, I = j['leaves']
done(build([j['trunk'] + [2], thick(j['branches'], .3) + [2]], leaf_planes(P, U, pieces(P, I), [(35, 3, 54, 40)], PICS[3:4]), 7000, [3600, 1300, 400, 70], [.6, .4]))
for k, n in (('a', 4200), ('b', 2900)):
    j = load('fir_sapling_medium')[f'fir_sapling_medium_{k}_LOD0']; P, N, U, I = j['twigs']; done(build([j['branches'] + [3]], sprigs(P, pieces(P, I), n), n, [3000, 1200, 380, 60], [1]))
def pic(n, f, alpha=False, size=1024):
    a = Image.open(f'{here}/{n}/textures/{n}_{f}diff_1k.jpg').convert('RGB')
    if alpha:
        m = Image.open(f'{here}/{n}/alpha.png'); m = (np.asarray(m).astype(float) / (65535 if m.mode.startswith('I') else 255)); m = m[..., 0] if m.ndim > 2 else m; c = np.asarray(a).astype(float); k = m > .5; f2 = c.copy()
        mean = c[k].mean(0); w = k[..., None].astype(float); v, q = c * w, w # let the leaves' colour bleed outwards, so edges are not black from afar
        for s in (2, 4, 8, 16, 32, 64):
            sm = lambda x: np.stack([np.asarray(Image.fromarray(x[..., i].astype('f4')).resize((1024 // s,) * 2, Image.BOX).resize((1024, 1024), Image.BILINEAR)) for i in range(x.shape[2])], 2); V, Q = sm(v), sm(q); z = (w[..., 0] < .5) & (Q[..., 0] > .02) & (f2 == c).all(2); f2[z] = (V / np.maximum(Q, 1e-6))[z]
        f2[(~k) & (f2 == c).all(2)] = mean; a = Image.fromarray(np.dstack([f2, m * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    a = a.resize((size, size), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'WEBP', quality=80, method=6, exact=True); print(f, len(b.getvalue()) // 1024, 'KB'); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
layers = [pic('jacaranda_tree', 'trunk_', size=512), pic('jacaranda_tree', 'branches_', size=512), pic('tree_small_02', '', size=512), pic('fir_sapling_medium', 'branches_', size=512), pic('jacaranda_tree', 'leaves_', True), pic('tree_small_02', 'leaves_', True), pic('fir_sapling_medium', 'twigs_', True)]
data = zlib.compress(b''.join(out), 9); size = [len(x) for x in out]; print('meshes', len(data) // 1024, 'KB')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'racing-trees.js'), 'w').write('// Trees: scanned models from Poly Haven (polyhaven.com), public domain (CC0): jacaranda_tree, tree_small_02, fir_sapling_medium, by Rob Tuytel and Rico Cilliers.\n// Made by tools/trees.py\n'
    + 'window.TREES=' + json.dumps(dict(pics=[[l] + list(r) for l, r in PICS], sizes=size, trees=meta, layers=layers, data=base64.b64encode(data).decode()), separators=(',', ':')) + ';\n')
