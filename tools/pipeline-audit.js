// Audits the picture with the Chrome DevTools MCP server from .mcp.json: screenshot, console, colour and timing.
//   node tools/pipeline-audit.js <folder with racing.html> <out folder> <0 coast | 1 circuit> [scene]
// The scene is one of graphics-check.js's frozen moments, so two versions of the game can be compared.
const { spawn } = require('child_process'), fs = require('fs'), http = require('http'), path = require('path');
const [, , dir, out, track, scene = '0'] = process.argv, src = fs.readFileSync(path.join(__dirname, 'graphics-check.js'), 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
const SCENES = new Function(cut('const SCENES', 'const INIT') + ';return SCENES')(), INIT = cut('const INIT = ', 'async function record').replace('const INIT = ', '').trim().replace(/;$/, '');
const server = http.createServer((q, r) => { const f = path.join(path.resolve(dir), path.basename(q.url.split('?')[0]) || 'racing.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (f.endsWith('.html')) b = String(b).replace('<head>', `<head><script>(${INIT})();try{localStorage.setItem('corniche-track','${track}');localStorage.setItem('corniche-gfx','full')}catch{}</script>`); r.writeHead(200, { 'content-type': f.endsWith('js') ? 'text/javascript' : 'text/html' }); r.end(b); });
const mcp = spawn('node', [path.join(__dirname, 'mcp-browser.js'), 'devtools'], { stdio: ['pipe', 'pipe', 'ignore'] }); let buf = '', id = 0; const wait = new Map();
mcp.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); try { const m = JSON.parse(l); wait.get(m.id)?.(m); } catch {} } });
const rpc = (method, params) => new Promise((ok, no) => { const n = ++id; wait.set(n, m => m.error ? no(Error(m.error.message)) : ok(m.result)); mcp.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n'); });
let page;
const tool = async (name, args = {}) => { const r = await rpc('tools/call', { name, arguments: page === undefined ? args : { pageId: page, ...args } }), t = (r.content || []).map(c => c.text || '').join('\n'); if (r.isError) throw Error(name + ': ' + t); return t; };
// Runs in the page: sets up the scene, draws it, and measures the finished picture
const look = `async () => {
  for (let i = 0; i < 300 && !(window.racing?.film !== undefined && racing.garage?.() && racing.S && (${track} === 0 ? racing.garage().scanned : racing.spray && racing.field && racing.film)); i++) await new Promise(k => setTimeout(k, 100));
  const q = ${JSON.stringify(SCENES[scene])}, R = racing; if (R.S.mode !== 'race') R.start(); const S = R.S, p = S.p; R.live = true; S.cd = 0; S.t = 20; S.cheer = q.cheer || 0; S.shake = 0; S.bg = 0;
  Object.assign(p, { d: q.at * 200 + 37, x: q.x || 0, v: q.v * R.MAX, turn: q.turn || 0, side: (q.turn || 0) * .3, brake: !!q.brake, boost: false, slip: 0, gear: 5 });
  S.cars.forEach((c, k) => { c.d = p.d + (900 + k * k * 260) * (k === 10 ? -.2 : 1); c.x = [-.5, .45, 0, .6][k % 4]; c.v = R.MAX * .7; c.turn = 0; });
  __seed(1234); R.draw(0); R.draw(0); const t = Date.now(); R.draw(0); const ms = Date.now() - t, v = document.getElementById('view'), e = document.createElement('canvas'); e.width = 320; e.height = 180;
  const g = e.getContext('2d'); g.drawImage(v, 0, 0, 320, 180); const d = g.getImageData(0, 0, 320, 180).data, lin = x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
  let sat = 0, vivid = 0, purple = 0, blue = 0, white = 0, black = 0, n = 0; const mean = [0, 0, 0], lum = [];
  for (let i = 0; i < d.length; i += 4) { const a = d[i], b = d[i + 1], c = d[i + 2], M = Math.max(a, b, c), m = Math.min(a, b, c), s = M ? (M - m) / M : 0, h = M === m ? -1 : ((M === a ? (b - c) / (M - m) + 6 : M === b ? (c - a) / (M - m) + 2 : (a - b) / (M - m) + 4) % 6) * 60;
    n++; sat += s; if (s > .5 && M > 50) { vivid++; if (h >= 255 && h < 335) purple++; if (h >= 190 && h < 255) blue++; } if (m >= 250) white++; if (M <= 5) black++; [a, b, c].forEach((x, j) => mean[j] += x); lum.push(.2126 * lin(a) + .7152 * lin(b) + .0722 * lin(c)); }
  lum.sort((a, b) => a - b); const pc = x => +(100 * x / n).toFixed(2);
  return { ms, saturation: pc(sat), 'vivid %': pc(vivid), 'vivid purple %': pc(purple), 'vivid blue %': pc(blue), 'burnt white %': pc(white), 'crushed black %': pc(black), 'mean colour': mean.map(x => Math.round(x / n)), 'luminance 5/50/95 %': [.05, .5, .95].map(x => +lum[x * n | 0].toFixed(4)), 'gl error': __count.map(c => c.gl.getError()).filter(Boolean) };
}`;
(async () => {
  fs.mkdirSync(out, { recursive: true }); await new Promise(k => server.listen(0, '127.0.0.1', k)); const stop = c => { mcp.kill(); server.close(); process.exit(c); }; setTimeout(() => { console.log('timed out'); stop(1); }, 110000);
  await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'pipeline-audit', version: '1' } }); mcp.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  page = +((await tool('list_pages')).match(/^\s*(\d+):/m) || [0, 1])[1];
  await tool('resize_page', { width: 1280, height: 720 }).catch(() => {}); await tool('navigate_page', { type: 'url', url: `http://127.0.0.1:${server.address().port}/racing.html` });
  const text = await tool('evaluate_script', { function: look }), m = text.match(/\{[\s\S]*\}/), r = m ? JSON.parse(m[0]) : text;
  await tool('take_screenshot', { filePath: path.resolve(out, `devtools-t${track}-s${scene}.png`) });
  const log = (await tool('list_console_messages')).split('\n').filter(l => /error|warn/i.test(l) && !/favicon|404|GPU stall|ReadPixels/.test(l)); r.console = log;
  fs.writeFileSync(path.join(out, `devtools-t${track}-s${scene}.json`), JSON.stringify(r, null, 1)); console.log(`track ${track} scene ${scene}`, JSON.stringify(r)); stop(0);
})().catch(e => { console.log('FAILED', e.message); mcp.kill(); process.exit(1); });
