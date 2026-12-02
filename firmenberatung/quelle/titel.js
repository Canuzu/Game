hooks.titel = (() => {
  const s = $('#titel');
  const cv = $('.particles', s), ctx = cv.getContext('2d');
  logoSVG($('.t-ribbon', s), { word: false });
  logoSVG($('.t-word', s), { ribbon: false, letters: true });
  const BOX = { x: 660, y: 28, k: 600 / 460 };
  let pts = null, raf = 0, t0 = 0, dust = [];
  const mouse = { x: -999, y: -999 };
  s.addEventListener('pointermove', (e) => { [mouse.x, mouse.y] = toStage(e); });
  s.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  function sample() {
    const off = document.createElement('canvas'); off.width = W; off.height = H;
    const c = off.getContext('2d');
    c.setTransform(BOX.k, 0, 0, BOX.k, BOX.x, BOX.y);
    c.fill(new Path2D(L.red), 'evenodd');
    const d = c.getImageData(0, 0, W, H).data, out = [], R = rng(7), stp = 3.4;
    for (let yy = 0; yy < H; yy += stp) for (let xx = 0; xx < W; xx += stp) {
      const x = Math.round(xx), y = Math.round(yy);
      if (d[(y * W + x) * 4 + 3] > 140) {
        const a = R() * Math.PI * 2, rad = 700 + R() * 900;
        const sx = 960 + Math.cos(a) * rad, sy = 330 + Math.sin(a) * rad * 0.62;
        const sw = (R() - 0.5) * 900;
        out.push({ tx: x + (R() - 0.5) * 1.6, ty: y + (R() - 0.5) * 1.6, sx, sy, cx: (sx + x) / 2 - Math.sin(a) * sw, cy: (sy + y) / 2 + Math.cos(a) * sw * 0.6, d: R() * 0.75 + Math.hypot(x - 1040, y - 160) / 1400 * 0.25, sz: 1.9 + R() * 1.6, sh: R() });
      }
    }
    return out;
  }
  function makeDust() {
    const R = rng(11); dust = [];
    for (let i = 0; i < 110; i++) dust.push({ x: 300 + R() * 1320, y: 40 + R() * 940, vx: (R() - 0.5) * 0.25, vy: -0.08 - R() * 0.25, r: 0.8 + R() * 2.2, a: 0.08 + R() * 0.22, ph: R() * 6.28 });
  }
  // Partikel nach Farbe und Deckkraft bündeln: wenige Füllvorgänge statt tausender Einzelfarben
  const BUCKETS = 6, COLS = ['#D82034', '#E8465A'];
  let skip = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000;
    if (t > 3.2 && lite()) { cancelAnimationFrame(raf); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); return; } // Leistungsmodus: kein Staub
    if (t > 3.2 && (skip ^= 1)) return; // nach dem Intro reicht der Staub mit halber Bildrate
    const k0 = fitCanvas(cv, ctx, W, H, t > 3.2 ? 0.5 : 0.75);
    ctx.clearRect(0, 0, W, H);
    const DUR = 1.25;
    if (t < 2.6) {
      const fade = t > 1.9 ? 1 - (t - 1.9) / 0.7 : 1;
      const paths = [];
      for (let c = 0; c < 2; c++) for (let b = 0; b < BUCKETS; b++) paths.push(new Path2D());
      for (const p of pts) {
        const k = clamp((t - p.d) / DUR, 0, 1);
        if (k <= 0) continue;
        const e = E.outCubic(k), ie = 1 - e;
        const x = ie * ie * p.sx + 2 * ie * e * p.cx + e * e * p.tx;
        const y = ie * ie * p.sy + 2 * ie * e * p.cy + e * e * p.ty;
        const sz = p.sz * (1 + (1 - k) * 1.4);
        paths[(p.sh > 0.85 ? BUCKETS : 0) + Math.min(BUCKETS - 1, (k * BUCKETS) | 0)].rect(x - sz / 2, y - sz / 2, sz, sz);
      }
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = COLS[c];
        for (let b = 0; b < BUCKETS; b++) {
          ctx.globalAlpha = (0.25 + 0.75 * ((b + 0.5) / BUCKETS)) * fade;
          ctx.fill(paths[c * BUCKETS + b]);
        }
      }
      ctx.globalAlpha = 1;
    }
    const da = clamp((t - 1.4) / 1.5, 0, 1);
    if (da > 0) {
      const dp = [new Path2D(), new Path2D(), new Path2D()];
      for (const p of dust) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, dd = dx * dx + dy * dy;
        if (dd < 22000) { const f = (22000 - dd) / 22000 * 0.9; p.vx += dx / Math.sqrt(dd + 1) * f; p.vy += dy / Math.sqrt(dd + 1) * f; }
        p.vx *= 0.96; p.vy = p.vy * 0.96 - 0.004;
        p.x += p.vx + Math.sin(now / 1700 + p.ph) * 0.15; p.y += p.vy;
        if (p.y < -10) { p.y = 1090; p.x = 300 + Math.random() * 1320; }
        if (p.x < -10 || p.x > 1930) p.x = 960;
        const path = dp[Math.min(2, ((p.a - 0.08) / 0.22 * 3) | 0)];
        path.moveTo(p.x + p.r, p.y); path.arc(p.x, p.y, p.r, 0, 6.283);
      }
      ctx.fillStyle = '#D82034';
      dp.forEach((path, i) => { ctx.globalAlpha = (0.1 + i * 0.07) * da; ctx.fill(path); });
      ctx.globalAlpha = 1;
    }
    void k0;
  }
  return {
    enter() {
      if (!pts) pts = sample();
      makeDust();
      s.classList.remove('play');
      void s.offsetWidth;
      s.classList.add('play');
      cancelAnimationFrame(raf);
      t0 = performance.now() - (reduce ? 2600 : 0);
      raf = requestAnimationFrame(frame);
    },
    leave() { cancelAnimationFrame(raf); s.classList.remove('play'); ctx.clearRect(0, 0, W, H); },
    final() { s.classList.add('play'); },
  };
})();

