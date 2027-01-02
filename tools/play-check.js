// Plays the game the way a person would, then fast-forwards to the flag: node tools/play-check.js <track 0|1> [phone] [slow] [folder for pictures]
// slow: leave the quality to the game, as on a first visit; otherwise Ultra
// Menu, start, real controls, pause and resume, three laps, results, race again, and a change of track and back.
const path = require('path'), { chromium, devices } = require('playwright');
(async () => {
  const track = +process.argv[2] || 0, phone = process.argv.includes('phone'), slow = process.argv.includes('slow'), out = process.argv.slice(3).find(a => a !== 'phone' && a !== 'slow'), name = `track ${track}${phone ? ' phone' : ''}${slow ? ' slow' : ''}`;
  const browser = await chromium.launch(), page = await (await browser.newContext(phone ? devices['iPhone 13 landscape'] : { viewport: { width: 960, height: 540 } })).newPage(), errors = [];
  page.setDefaultTimeout(40000); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => /error|warning/.test(m.type()) && !/GPU stall|ReadPixels/.test(m.text()) && errors.push(m.text()));
  const ok = (what, v) => { console.log(`${name}: ${v ? 'ok  ' : 'FAIL'} ${what}`); if (!v) process.exitCode = 1; }, state = () => page.evaluate(() => { const { mode, p, over, track, cd } = racing.S; return { mode, v: p.v, d: p.d, x: p.x, fin: p.fin, laps: racing.S.laps.length, over, track, cd, t: racing.S.t }; });
  if (!slow) await page.addInitScript(() => localStorage.setItem('corniche-gfx', 'full'));
  await page.goto('file://' + path.resolve(__dirname, '../racing.html')); await page.waitForFunction(() => window.racing?.S && !document.getElementById('menu').hidden);
  await page.waitForFunction(([t, slow]) => slow ? racing.garage() : t ? racing.field && racing.film : racing.garage()?.scanned || racing.car, [track, slow]);
  await page.evaluate(t => { document.getElementById('track' + t).click(); document.getElementById('boxA').click(); document.getElementById('bStart').click(); }, track);
  let s = await state(); ok('race starts on the chosen track', s.mode === 'race' && s.track === track);
  await page.evaluate(() => { while (racing.S.cd > 0) racing.step(1 / 60); }); // skip the countdown
  const gas = v => page.keyboard[v ? 'down' : 'up']('ArrowUp');
  const d0 = (await state()).d;
  if (phone) { const [x, y] = await page.evaluate(() => { const e = document.getElementById('pG').getBoundingClientRect(); return [e.x + e.width / 2, e.y + e.height / 2]; }), cdp = await page.context().newCDPSession(page); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await page.waitForTimeout(8000); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else { await gas(1); await page.waitForTimeout(8000); const x = (await state()).x; await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1500); await page.keyboard.up('ArrowRight'); ok('steering moves the car', (await state()).x > x); await gas(0); }
  s = await state(); ok(`gas drives the car (${Math.round(s.v / 12000 * 260)} km/h)`, s.v > 300 && s.d > d0);
  if (track) { await page.waitForFunction(() => racing.field, null, { timeout: 60000 }).catch(() => {}); ok('the 3D stadium is drawn, whatever the quality', await page.evaluate(() => !!racing.field && racing.field.drawn > 500));
    await page.waitForFunction(() => racing.field?.trees, null, { timeout: 60000 }).catch(() => {}); ok('the trees are the scanned models, whatever the quality', await page.evaluate(() => racing.field?.trees?.length === 4)); }
  if (out) await page.screenshot({ path: path.join(out, `play-${track}${phone ? '-phone' : ''}.png`) });
  await page.evaluate(() => document.getElementById('bPause').click()); const a = await state(); await page.waitForTimeout(700); const b = await state(); ok('pause holds the race', a.t === b.t && a.d === b.d);
  await page.evaluate(() => document.getElementById('bResume').click()); await page.waitForFunction(t => racing.S.t > t, b.t, { timeout: 15000 }).catch(() => {}); ok('resume continues', (await state()).t > b.t); // the race clock: the car may have rolled to a stop
  const drawn = await page.evaluate(async () => { const t = Date.now(); let n = 0, i = 0; while (!racing.S.p.fin && i < 40000 && Date.now() - t < 150000) { for (let k = 0; k < 900 && !racing.S.p.fin; k++, i++) racing.step(1 / 60, racing.pilot()); racing.draw(1 / 60); n++; await new Promise(r => setTimeout(r)); } return { n, i }; });
  s = await state(); ok(`three laps to the flag (${s.laps} laps, ${Math.round(drawn.i / 60)} s of racing, ${drawn.n} pictures)`, s.fin && s.laps === 3);
  await page.evaluate(() => { for (let i = 0; i < 1200 && document.getElementById('done').hidden; i++) racing.step(1 / 60); }); await page.waitForFunction(() => !document.getElementById('done').hidden); ok('results appear', true);
  await page.evaluate(() => document.getElementById('bAgain').click()); s = await state(); ok('race again', s.mode === 'race' && !s.fin && s.laps === 0);
  await page.evaluate(t => { racing.choose(1 - t); racing.draw(0); racing.draw(.016); racing.choose(t); racing.draw(0); }, track); ok('change track and back', true);
  ok('no errors' + (errors.length ? ': ' + [...new Set(errors)].join(' | ').slice(0, 800) : ''), !errors.length); await browser.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
