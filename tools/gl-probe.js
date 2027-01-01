// Counts what the game asks of the graphics chip. Run it in the page before or after the game loads, then call
// await glProbe.measure(5) for averages over 5 seconds. It only watches: the game does not load it.
(() => {
  if (window.glProbe) return;
  const sum = { draws: 0, triangles: 0, instances: 0, images: 0 };
  const tris = (gl, mode, n) => mode === gl.TRIANGLES ? n / 3 : mode === gl.TRIANGLE_STRIP || mode === gl.TRIANGLE_FAN ? Math.max(0, n - 2) : 0;
  const wrap = (proto, name, count, copies) => {
    const was = proto && proto[name]; if (!was) return;
    proto[name] = function (...a) { const k = copies === undefined ? 1 : a[copies]; sum.draws++; sum.instances += copies === undefined ? 0 : k; sum.triangles += tris(this, a[0], a[count]) * k; return was.apply(this, a); };
  };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    wrap(C.prototype, 'drawArrays', 2); wrap(C.prototype, 'drawElements', 1); wrap(C.prototype, 'drawRangeElements', 3);
    wrap(C.prototype, 'drawArraysInstanced', 2, 3); wrap(C.prototype, 'drawElementsInstanced', 1, 4);
  }
  const c2 = CanvasRenderingContext2D.prototype, was = c2.drawImage;
  c2.drawImage = function (...a) { sum.images++; return was.apply(this, a); };
  window.glProbe = {
    total: () => ({ ...sum }), // everything counted so far
    measure: (seconds = 5) => new Promise(done => {
      const gaps = [], from = { ...sum }; let start = 0, last = 0;
      const tick = t => {
        if (!start) { start = last = t; Object.assign(from, sum); return requestAnimationFrame(tick); }
        gaps.push(t - last); last = t;
        if (t - start < seconds * 1000) return requestAnimationFrame(tick);
        const n = gaps.length, per = k => Math.round((sum[k] - from[k]) / n); gaps.sort((a, b) => a - b);
        done({ fps: +(n * 1000 / (t - start)).toFixed(1), worstFrameMs: Math.round(gaps[Math.min(n - 1, Math.floor(n * .99))]), frames: n,
          perFrame: { webglDrawCalls: per('draws'), triangles: per('triangles'), instances: per('instances'), canvas2dImages: per('images') } });
      };
      requestAnimationFrame(tick);
    }),
  };
})();
