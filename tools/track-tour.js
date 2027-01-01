// Photographs the Grand Prix circuit from many places round the lap, without the race in the way.
//   node tools/track-tour.js <folder with racing.html> <output folder> <places, such as 60,300,700> [across, -1.7 to 1.7] [blur]
// Without "blur" the camera stands still, so surfaces can be judged. Prints draw calls, triangles and errors for each place.
const fs = require('fs'), path = require('path'), http = require('http');
const [, , dir, out, places, across = '0', blur] = process.argv;
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(path.resolve(dir), path.basename(q.url.split('?')[0]) || 'racing.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('js') ? 'text/javascript' : 'text/html' }); r.end(fs.readFileSync(f)); });
  await new Promise(k => server.listen(0, '127.0.0.1', k));
  const browser = await require('playwright').chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); let wrong = 0;
  page.setDefaultTimeout(60000); page.on('pageerror', e => { wrong++; console.log('ERROR', e.message); }); page.on('console', m => { if (/error|warning/.test(m.type()) && !/favicon|404|ReadPixels|GPU stall/.test(m.text())) { wrong++; console.log('ERROR', m.text().slice(0, 900)); } });
  await page.addInitScript(() => { let clock = 0; performance.now = () => clock += 100; window.requestAnimationFrame = () => 0; try { (localStorage.setItem('corniche-track', 1),localStorage.setItem('corniche-gfx','full')); } catch {} });
  await page.goto(`http://127.0.0.1:${server.address().port}/racing.html`);
  await page.waitForFunction(() => window.racing?.film && racing.field, null, { polling: 200 });
  fs.mkdirSync(out, { recursive: true });
  for (const at of places.split(',').map(Number)) {
    const r = await page.evaluate(([at, x, v]) => {
      const R = racing; if (!R.S || R.S.mode !== 'race') R.start(); const S = R.S; S.cd = 0; S.t = 20 + at; S.cheer = 0; S.shake = 0;
      Object.assign(S.p, { d: at * 200 + 37, x, v: v * R.MAX, turn: 0, side: 0, slip: 0 }); S.cars.forEach((c, k) => { c.d = S.p.d + 60000 + k * 3000; }); R.draw(0); R.draw(0);
      return { stats: { ...R.field }, png: document.getElementById('view').toDataURL('image/png') };
    }, [at, +across, blur ? .9 : 0]);
    fs.writeFileSync(path.join(out, `p${at}.png`), Buffer.from(r.png.split(',')[1], 'base64')); console.log('place', at, JSON.stringify(r.stats));
  }
  console.log('errors:', wrong || 'none'); await browser.close(); server.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
