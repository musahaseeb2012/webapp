// Draws the same frozen moments of a race and records, for each, the picture and what it asked of the graphics chip.
//   node tools/graphics-check.js record <folder with racing.html> <output folder> <track 0|1> [scene numbers, 0,3,5]
//   node tools/graphics-check.js compare <before folder> <after folder>
// Everything that could differ between two runs (chance, clocks, the quality watcher) is held still, so two versions of
// the game can be compared pixel by pixel. Needs Playwright and its Chromium, which Claude Code cloud sessions have.
const fs = require('fs'), path = require('path'), http = require('http');
const SCENES = [ // share of the lap or segment, across, speed (share of top), rivals ahead (segments), turn, extras
  { at: 60, v: .92 }, { at: 6, v: .05, grid: 1 }, { at: 262, v: .6, turn: .8 }, { at: 420, x: -.7, v: .8, turn: -1 }, { at: 700, v: .9, boost: 1 },
  { at: 905, x: .8, v: .7 }, { at: 1180, v: .95, turn: .4 }, { at: 1440, v: .5, brake: 1, turn: 1 }, { at: 1800, x: 1.3, v: .4 }, { at: 2300, v: 1, cheer: 1 },
];
const INIT = () => {
  let n = 1; window.__seed = s => { n = s; }; Math.random = () => (n = n * 16807 % 2147483647) / 2147483647;
  let clock = 0; performance.now = () => clock += 100; // reads as a slow device, so rivals use few photographs and loading is short
  window.requestAnimationFrame = () => 0;
  const all = window.__count = [], tri = (m, k) => m === 4 ? k / 3 : m === 5 ? Math.max(0, k - 2) : 0;
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const P = C.prototype, wrap = (name, f) => { const was = P[name]; if (was) P[name] = function (...a) { f(this.__n || (this.__n = all.push({ draws: 0, triangles: 0, vertices: 0, upload: 0 }), all[this.__n - 1].gl = this, this.__n), a); return was.apply(this, a); }; };
    const add = (i, t, v) => { const q = all[i - 1]; q.draws++; q.triangles += t; q.vertices += v; };
    wrap('drawArrays', (i, a) => add(i, tri(a[0], a[2]), a[2])); wrap('drawElements', (i, a) => add(i, tri(a[0], a[1]), a[1]));
    wrap('drawArraysInstanced', (i, a) => add(i, tri(a[0], a[2]) * a[3], a[2] * a[3])); wrap('drawElementsInstanced', (i, a) => add(i, tri(a[0], a[1]) * a[4], a[1] * a[4]));
  }
};
async function record(dir, out, track, only) {
  const server = http.createServer((q, r) => { const f = path.join(path.resolve(dir), path.basename(q.url.split('?')[0]) || 'racing.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('js') ? 'text/javascript' : 'text/html' }); r.end(fs.readFileSync(f)); });
  await new Promise(k => server.listen(0, '127.0.0.1', k));
  const browser = await require('playwright').chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  const wrong = m => { errors.push(m); console.log('ERROR', m.slice(0, 600)); };
  page.setDefaultTimeout(45000); page.on('pageerror', e => wrong(e.stack || e.message)); page.on('console', m => /error|warning/.test(m.type()) && !/favicon|404|ReadPixels|GPU stall/.test(m.text()) && wrong(m.text()));
  await page.addInitScript(INIT); await page.addInitScript(t => { try { (localStorage.setItem('corniche-track', t),localStorage.setItem('corniche-gfx','full')); } catch {} }, track);
  await page.goto(`http://127.0.0.1:${server.address().port}/racing.html`);
  await page.waitForFunction(() => window.racing?.film && racing.spray && racing.field && racing.car?.rivals === 12, null, { polling: 200 });
  fs.mkdirSync(out, { recursive: true }); const rows = [];
  for (const i of only || SCENES.keys()) {
    const r = await page.evaluate(([q, i, track]) => {
      const R = racing; if (!R.S || R.S.mode !== 'race') R.start(); const S = R.S, p = S.p; R.live = true; S.cd = 0; S.t = 20 + i; S.cheer = q.cheer || 0; S.shake = 0; S.bg = i * .1;
      Object.assign(p, { d: q.at * 200 + 37, x: q.x || 0, v: q.v * R.MAX, turn: q.turn || 0, side: (q.turn || 0) * .3, brake: !!q.brake, boost: !!q.boost, slip: 0, gear: 5 });
      S.cars.forEach((c, k) => { c.d = p.d + (q.grid ? 400 + k * 620 : 900 + k * k * 260) * (k === 10 ? -.2 : 1); c.x = [-.5, .45, 0, .6][k % 4]; c.v = R.MAX * .7; c.turn = 0; });
      __seed(1234 + i); R.draw(0); R.draw(0); const from = __count.map(c => ({ ...c })); __seed(99 + i); const c2 = CanvasRenderingContext2D.prototype, was = c2.drawImage; let images = 0; c2.drawImage = function (...a) { images++; return was.apply(this, a); };
      const t0 = Date.now(); R.draw(0); __count.forEach(c => { const e = c.gl.getError(); if (e) console.error('GL ' + e); }); const ms = Date.now() - t0; c2.drawImage = was;
      const per = __count.map((c, k) => ({ size: c.gl.canvas.width + 'x' + c.gl.canvas.height, draws: c.draws - (from[k]?.draws || 0), triangles: Math.round(c.triangles - (from[k]?.triangles || 0)), vertices: c.vertices - (from[k]?.vertices || 0) })).filter(c => c.draws);
      const sum = k => per.reduce((a, b) => a + b[k], 0);
      return { scene: i, draws: sum('draws'), triangles: sum('triangles'), vertices: sum('vertices'), images, ms, per, png: document.getElementById('view').toDataURL('image/png') };
    }, [SCENES[i], i, track]);
    fs.writeFileSync(path.join(out, `t${track}-s${i}.png`), Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; rows.push(r);
    console.log(`track ${track} scene ${i}: ${r.draws} draws, ${r.triangles} triangles, ${r.vertices} vertices, ${r.images} images, ${r.ms} ms`);
  }
  fs.writeFileSync(path.join(out, `t${track}-s${rows.map(r => r.scene).join('_')}.json`), JSON.stringify({ rows, errors }, null, 1)); console.log('errors:', errors.length ? errors : 'none');
  await browser.close(); server.close();
}
async function compare(a, b) {
  const browser = await require('playwright').chromium.launch(), page = await browser.newPage();
  for (const f of fs.readdirSync(a).filter(f => f.endsWith('.png') && fs.existsSync(path.join(b, f)))) {
    const r = await page.evaluate(async u => {
      const d = []; for (const s of u) { const i = new Image(); i.src = s; await i.decode(); const e = new OffscreenCanvas(i.width, i.height), g = e.getContext('2d'); g.drawImage(i, 0, 0); d.push(g.getImageData(0, 0, i.width, i.height).data); }
      let max = 0, sum = 0, over = 0, any = 0; for (let i = 0; i < d[0].length; i += 4) { const q = Math.max(...[0, 1, 2].map(k => Math.abs(d[0][i + k] - d[1][i + k]))); max = Math.max(max, q); sum += q * q; if (q) any++; if (q > 8) over++; }
      const n = d[0].length / 4; return { max, changed: (any / n * 100).toFixed(3) + '%', visible: (over / n * 100).toFixed(3) + '%', psnr: sum ? (10 * Math.log10(65025 * n / sum)).toFixed(1) : 'identical' };
    }, [a, b].map(d => 'data:image/png;base64,' + fs.readFileSync(path.join(d, f)).toString('base64')));
    console.log(f, JSON.stringify(r));
  }
  await browser.close();
}
const [, , mode, a, b, track, only] = process.argv;
(mode === 'record' ? record(a, b, +track || 0, only && only.split(',').map(Number)) : mode === 'compare' ? compare(a, b) : Promise.reject(new Error('Use: record | compare'))).catch(e => { console.error(e.message); process.exit(1); });
