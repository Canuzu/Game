/* ==========================================================================
   Ganzheitliche Unternehmensstrategie · Swiss Life Select — Präsentations-Engine
   Keine Abhängigkeiten. Läuft offline per Doppelklick.
   ========================================================================== */
(() => {
'use strict';

const D = window.DECK_DATA;
const IMG = window.DECK_IMAGES;
const W = 1920, H = 1080;
const NS = 'http://www.w3.org/2000/svg';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const E = {
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inOutQuint: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
};
function rng(seed) { // deterministischer Zufall, damit Karten & Wolken immer gleich aussehen
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const fmt = (n, dec = 0, plain = false) =>
  plain ? String(Math.round(n)) : n.toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec });

const stage = $('#stage');
const slides = $$('.slide');
const N = slides.length;

/* ------------------------------------------------------------------------
   Einstellungen & Texte
   ------------------------------------------------------------------------ */
const store = {
  get(k, d) { try { const v = localStorage.getItem('slsFirma.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('slsFirma.' + k, JSON.stringify(v)); } catch { /* privat/blockiert */ } },
};
const DEFAULTS = {
  firma: '', beraterName: 'Justin Fest', rolle: 'Selbstständiger Berater', kanzlei: 'Finanzkanzlei für Swiss Life Select in Köln',
  schwerpunkte: 'Unternehmen und Selbstständige, Profisportler', mobil: '0176 444 265 12', mail: 'justin.fest@swisslife-select.de',
  geboren: 'Geboren am 24.07.1992 in Düren', wohnort: 'Köln',
};
let S = Object.assign({}, DEFAULTS, store.get('settings', {}));
(() => { // Schnelllink: …html?firma=Muster%20GmbH
  const q = new URLSearchParams(location.search);
  if (q.get('firma')) S.firma = q.get('firma');
})();
const val = (k) => (S[k] ?? '').trim();

/* ------------------------------------------------------------------------
   Logo-Bausteine
   ------------------------------------------------------------------------ */
const L = D.logo;
const VB = { full: '12 40 436 380', ribbon: '124 42 212 210', word: '12 252 436 166', corner: '10 38 440 384' };
function logoSVG(svg, { ribbon = true, word = true, select = true, white = false, letters = false, vb = 'full' } = {}) {
  let h = '';
  const ink = white ? '#fff' : '#000';
  const gry = white ? 'rgba(255,255,255,.82)' : '#808080';
  if (ribbon) h += `<path class="rb" fill="${white === 'all' ? '#fff' : '#D82034'}" fill-rule="evenodd" d="${L.red}"/>`;
  if (word) {
    if (letters) L.letters.black.forEach((l, i) => { h += `<path class="lt" style="--i:${i}" fill="${ink}" fill-rule="evenodd" d="${l.d}"/>`; });
    else h += `<path fill="${ink}" fill-rule="evenodd" d="${L.black}"/>`;
  }
  if (word && select) {
    if (letters) L.letters.grey.forEach((l, i) => { h += `<path class="lt g" style="--i:${i}" fill="${gry}" fill-rule="evenodd" d="${l.d}"/>`; });
    else h += `<path fill="${gry}" fill-rule="evenodd" d="${L.grey}"/>`;
  }
  svg.setAttribute('viewBox', VB[vb] || vb);
  svg.innerHTML = h;
  return svg;
}
function newSVG(cls, vb) { const s = document.createElementNS(NS, 'svg'); if (cls) s.setAttribute('class', cls); if (vb) s.setAttribute('viewBox', vb); return s; }
function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}
function h(tag, cls, html, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

/* ------------------------------------------------------------------------
   Bühne skalieren
   ------------------------------------------------------------------------ */
let scale = 1;
function fit() {
  scale = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `translate(-50%,-50%) scale(${scale})`;
}
addEventListener('resize', fit);
addEventListener('orientationchange', () => setTimeout(fit, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', fit);
fit();
const coarse = matchMedia('(pointer:coarse)').matches; // Tablet/Handy
const toStage = (e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };

/* ------------------------------------------------------------------------
   Hintergrund (Facetten), Wasserzeichen, Lichtkegel
   ------------------------------------------------------------------------ */
(function buildBg() {
  const s = newSVG(null, '0 0 1980 1140');
  s.setAttribute('preserveAspectRatio', 'none');
  const polys = [
    [[0, 0], [980, 0], [0, 640], 0.62, 'w'], [[1980, 0], [1980, 820], [1420, 0], 0.45, 'w'], [[1260, 0], [1660, 0], [1980, 420], [1980, 560], 0.3, 'w'],
    [[1980, 1140], [1080, 1140], [1980, 520], 0.06, 'g'], [[0, 1140], [760, 1140], [0, 720], 0.05, 'g'], [[1500, 1140], [1980, 880], [1760, 1140], 0.55, 'w'],
    [[0, 420], [420, 1140], [0, 1140], 0.28, 'w'], [[640, 1140], [1200, 790], [1540, 1140], 0.045, 'g'], [[520, 0], [860, 0], [300, 380], 0.25, 'w'],
    [[1980, 300], [1600, 1140], [1980, 1140], 0.035, 'g'],
  ];
  const defs = el('defs', {}, s);
  polys.forEach((p, i) => {
    const op = p[p.length - 2], kind = p[p.length - 1], pts = p.slice(0, -2);
    const g = el('linearGradient', { id: 'bgg' + i, x1: i % 2 ? '1' : '0', y1: '0', x2: i % 2 ? '0' : '1', y2: '1' }, defs);
    const c = kind === 'w' ? '#ffffff' : '#6b6b72';
    el('stop', { offset: '0', 'stop-color': c, 'stop-opacity': op }, g);
    el('stop', { offset: '1', 'stop-color': c, 'stop-opacity': 0 }, g);
    el('polygon', { points: pts.map((q) => q.join(',')).join(' '), fill: `url(#bgg${i})` }, s);
  });
  const rg = el('radialGradient', { id: 'bgr', cx: '.55', cy: '.4', r: '.8' }, defs);
  el('stop', { offset: '0', 'stop-color': '#fafafa' }, rg);
  el('stop', { offset: '1', 'stop-color': '#e6e6e9' }, rg);
  s.insertBefore(el('rect', { width: 1980, height: 1140, fill: 'url(#bgr)' }), s.children[1]);
  $('#bg').appendChild(s);
})();

const RIBBON_ONLY = L.red.split(/(?=M)/).filter((c) => !c.includes('Q')).join(''); // Band ohne Kreuz
$('#wm-p').setAttribute('d', RIBBON_ONLY);
$('#wm-p').setAttribute('fill-rule', 'evenodd');
const WM = { // Lage des großen Bandes je Folie (gleitet von Folie zu Folie)
  agenda: [-1112, 458, 4.4, 0, 0.05], partner: [-760, 560, 3.6, -4, 0.04], bav: [1030, -634, 4, 0, 0.035], pflichten: [-720, 466, 4, -4, 0.045],
  nachweis: [1072, -446, 3.6, 4, 0.04], ordnung: [-670, 416, 4, 6, 0.045], analyse: [-762, 458, 4.4, 4, 0.05], gf: [1168, -456, 3.4, 4, 0.04],
  gfbeispiel: [-620, 566, 4, -6, 0.04], tantieme: [1072, -526, 3.6, 6, 0.035], mabav: [-722, 584, 3.4, 8, 0.04], rente: [1072, 174, 3.6, -8, 0.035],
  bkv: [-678, 524, 3.6, 4, 0.04], vorteile: [1030, -634, 4, 0, 0.04], gesamt: [-1112, 458, 4.4, 0, 0.035], kontakt: [1072, -446, 3.6, 4, 0.05],
};
function setWatermark(id) {
  const g = $('#wm-g');
  const p = WM[id];
  if (!p) { g.style.opacity = 0; return; }
  const [x, y, s, r, o] = p;
  // Die Ebene zeigt nur den Bandausschnitt (ab Logo-Punkt 124/42) – Versatz mitdrehen und -skalieren
  const a = (r * Math.PI) / 180, ox = 124 * s, oy = 42 * s;
  const tx = x + ox * Math.cos(a) - oy * Math.sin(a), ty = y + ox * Math.sin(a) + oy * Math.cos(a);
  g.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) rotate(${r}deg) scale(${s})`;
  g.style.opacity = o;
}

let mouseT = 0;
function showHud(ms = 2600) {
  document.body.classList.add('mouse');
  clearTimeout(mouseT);
  mouseT = setTimeout(() => document.body.classList.remove('mouse'), ms);
}
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') showHud(); });
// Touch: jedes Tippen blendet die Bedienleiste (Übersicht, Einstellungen …) für ein paar Sekunden ein
addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') showHud(4000); });

/* ------------------------------------------------------------------------
   Bilder (inkl. eigener Fotos aus IndexedDB)
   ------------------------------------------------------------------------ */
const custom = {}; // key -> objectURL
const imgKey = (spec) => spec.split('|')[0];
const imgSrc = (k) => custom[k] || IMG[k];
function applyImages(root = document) {
  $$('img[data-img]', root).forEach((im) => {
    const k = imgKey(im.dataset.img);
    const src = imgSrc(k);
    if (im.getAttribute('src') !== src) im.src = src;
  });
  $$('[data-print]', root).forEach((p) => {
    const k = imgKey(p.dataset.print);
    p.dataset.k = k;
    p.style.display = custom[k] ? 'none' : '';
  });
}
const idb = {
  db: null,
  open() {
    return new Promise((res) => {
      try {
        const r = indexedDB.open('slsFirma', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('img');
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => res(null);
      } catch { res(null); }
    });
  },
  tx(mode, fn) {
    return new Promise((res) => {
      if (!this.db) return res(null);
      try {
        const t = this.db.transaction('img', mode); const st = t.objectStore('img');
        const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => res(null);
      } catch { res(null); }
    });
  },
};
async function loadCustomImages() {
  if (!(await idb.open())) return;
  const keys = (await idb.tx('readonly', (s) => s.getAllKeys())) || [];
  for (const k of keys) {
    const blob = await idb.tx('readonly', (s) => s.get(k));
    if (blob) custom[k] = URL.createObjectURL(blob);
  }
  applyImages();
}

/* ------------------------------------------------------------------------
   Texte binden & Überschriften zerlegen
   ------------------------------------------------------------------------ */
function splitText(node) {
  if (!node.dataset.src) node.dataset.src = node.innerHTML;
  node.innerHTML = node.dataset.src;
  fillTokens(node);
  let i = 0;
  const walk = (n) => {
    [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const parts = c.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const wi = document.createElement('span'); wi.className = 'wi'; wi.style.setProperty('--i', i++);
          wi.textContent = p; w.appendChild(wi); frag.appendChild(w);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1 && !c.classList.contains('w')) walk(c);
    });
  };
  walk(node);
}
function fillTokens(root = document) {

  $$('[data-bind]', root).forEach((e) => { e.textContent = val(e.dataset.bind); });
}
function applySettings() {
  fillTokens();
  $$('.split').forEach(splitText);
  $$('[data-show]').forEach((e) => { e.style.display = val(e.dataset.show) ? '' : 'none'; });
  applyImages();
  buildContact();
  $$('.slide').forEach((s) => { if (s.classList.contains('active')) setStep(s, step, 0, true); });
  presenter.update();
}

/* ------------------------------------------------------------------------
   Zahlen hochzählen
   ------------------------------------------------------------------------ */
function countUp(e, delay = 0) {
  const to = parseFloat(e.dataset.to), from = parseFloat(e.dataset.from || 0);
  const dec = +(e.dataset.dec || 0), plain = 'plain' in e.dataset;
  const dur = +(e.dataset.dur || 1700);
  cancelAnimationFrame(e._raf); clearTimeout(e._t);
  e.textContent = fmt(from, dec, plain);
  e._t = setTimeout(() => {
    const t0 = performance.now();
    const tick = (now) => {
      const t = clamp((now - t0) / dur, 0, 1);
      e.textContent = fmt(lerp(from, to, E.outExpo(t)), dec, plain);
      if (t < 1) e._raf = requestAnimationFrame(tick);
    };
    e._raf = requestAnimationFrame(tick);
  }, delay);
}
const delayOf = (e) => (parseFloat(getComputedStyle(e).getPropertyValue('--d')) || 0) * 1000;

/* ------------------------------------------------------------------------
   Folien-Hooks
   ------------------------------------------------------------------------ */
const hooks = {};
let step = 0, cur = -1;
const timers = new Set();
const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
const clearLater = () => { timers.forEach(clearTimeout); timers.clear(); };

function stepsOf(i) { return +slides[i].dataset.steps || 1; }
function setStep(s, n, dir, silent = false) {
  for (let k = 0; k < 8; k++) s.classList.toggle('st' + k, k === n);
  $$('[data-s]', s).forEach((x) => {
    const on = +x.dataset.s <= n;
    if (on === x.classList.contains('in')) return;
    x.classList.toggle('in', on);
    if (on && !silent) $$('.count', x).concat(x.classList.contains('count') ? [x] : []).forEach((c) => countUp(c, delayOf(x) + 150));
  });
  const hk = hooks[s.id];
  if (hk && hk.step) hk.step(s, n, dir, silent);
}

/* Canvas nur so groß rendern, wie er wirklich angezeigt wird (spart Zeichen- und Übertragungsarbeit) */
function fitCanvas(cv, ctx, w = W, h = H, q = 1) {
  const k = clamp(scale * (window.devicePixelRatio || 1), 0.5, 1) * q; // q < 1: bewusst niedrigere Auflösung für weiche Teilchen
  const bw = Math.round(w * k), bh = Math.round(h * k);
  if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
  ctx.setTransform(k, 0, 0, k, 0, 0);
  return k;
}


function particleLogo(id) {
  const s = $('#' + id);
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
}


/* ---------- 1 · Titel und 18 · Danke: Partikel formen das Swiss-Life-Band ---------- */
hooks.titel = particleLogo('titel');
hooks.danke = particleLogo('danke');

/* ---------- 8 · Analyse: Marktzugang als schwebende Blasen ---------- */
hooks.analyse = (() => {
  const s = $('#analyse'), box = $('.an-cloud', s);
  const B = [ // Wert, Beschriftung, Mittelpunkt, Radius
    [8000, 'Investmentfonds', 430, 400, 196, 0], [700, 'Privat- und Genossenschaftsbanken', 186, 646, 132, 1], [500, 'Versicherungs&shy;unternehmen', 690, 182, 116, 1],
    [300, 'Sparkassen', 566, 690, 100, 0], [150, 'Kapital&shy;gesellschaften', 722, 474, 90, 1], [90, 'Gesetzliche Kranken&shy;versicherungen', 128, 360, 82, 0],
    [40, 'Private Kranken&shy;versicherungen', 742, 706, 70, 1], [20, 'Bauspar&shy;kassen', 196, 146, 64, 0],
  ];
  box.innerHTML = B.map(([v, t, x, y, r, soft], i) => `<div class="bub${soft ? ' soft' : ''}" style="left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;--fs:${Math.round(r * 0.44)}px;--ls:${Math.max(14, Math.round(r * 0.125))}px;--fl:${5 + (i % 3) * 1.3}s;--dl:${i * 0.12}s;transition-delay:${0.5 + i * 0.12}s"><b><span class="cnt" data-to="${v}">0</span>+</b><span>${t}</span></div>`).join('');
  const nums = $$('.cnt', box);
  function on(animate) {
    box.classList.add('on');
    nums.forEach((n, i) => { n.dataset.dur = 1600; n.dataset.plain = ''; if (animate) countUp(n, 600 + i * 120); else n.textContent = n.dataset.to; });
  }
  return {
    enter() { box.classList.remove('on'); nums.forEach((n) => { n.textContent = '0'; }); },
    step(_, n, dir, silent) { if (n >= 0) later(() => on(!silent), silent ? 0 : 250); },
    leave() { box.classList.remove('on'); },
    final() { on(false); },
  };
})();

/* ---------- 9 · Geschäftsführerversorgung: Balken unter der Kurve ---------- */
(() => {
  const g = $('#gf .gf-bars');
  let h = '';
  for (let i = 0; i < 12; i++) {
    const x = 80 + i * 48, t = i / 11, y = 560 - (20 + 420 * Math.pow(t, 1.9));
    h += `<rect x="${x}" y="${y.toFixed(0)}" width="30" height="${(560 - y).toFixed(0)}" rx="6" style="transition-delay:${(0.4 + i * 0.07).toFixed(2)}s"/>`;
  }
  g.innerHTML = h;
})();

/* ---------- 10 / 12 · Donut-Diagramme ---------- */
const DN_COLS = ['#3B3B3F', '#D82034', '#8B1C34', '#E9939C'];
function buildDonut(box) {
  const vals = box.dataset.vals.split(',').map(Number), labels = box.dataset.labels.split('|');
  const total = vals.reduce((a, b) => a + b, 0), cx = 510, cy = 370, r = 228, C = 2 * Math.PI * r;
  let a0 = -90, segs = '', lbls = '';
  const gap = 0.6;
  vals.forEach((v, i) => {
    const sweep = (v / total) * 360, len = (sweep - gap) / 360 * C;
    segs += `<circle class="dn-seg" cx="${cx}" cy="${cy}" r="${r}" stroke="${DN_COLS[i]}" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${len.toFixed(1)}" transform="rotate(${(a0 + gap / 2).toFixed(2)} ${cx} ${cy})" style="transition-delay:${(0.35 + i * 0.32).toFixed(2)}s"/>`;
    const mid = ((a0 + sweep / 2) * Math.PI) / 180, right = Math.cos(mid) >= 0;
    const p1 = [cx + Math.cos(mid) * (r + 52), cy + Math.sin(mid) * (r + 52)], p2 = [cx + Math.cos(mid) * (r + 96), cy + Math.sin(mid) * (r + 96)];
    const p3 = [p2[0] + (right ? 40 : -40), p2[1]], tx = p3[0] + (right ? 12 : -12), anc = right ? 'start' : 'end';
    lbls += `<g class="dn-lbl" style="transition-delay:${(0.7 + i * 0.32).toFixed(2)}s"><path d="M${p1.map((q) => q.toFixed(0)).join(' ')}L${p2.map((q) => q.toFixed(0)).join(' ')}L${p3.map((q) => q.toFixed(0)).join(' ')}"/>
      <text x="${tx.toFixed(0)}" y="${(p3[1] - 8).toFixed(0)}" text-anchor="${anc}">${labels[i]}</text><text class="v" x="${tx.toFixed(0)}" y="${(p3[1] + 30).toFixed(0)}" text-anchor="${anc}">${fmt(v, 2)} €</text></g>`;
    a0 += sweep;
  });
  box.innerHTML = `<svg viewBox="0 0 1020 740">${segs}${lbls}<g class="dn-ctr"><text class="a" x="${cx}" y="${cy - 34}">Bruttobeitrag mtl.</text><text class="b" x="${cx}" y="${cy + 40}"><tspan class="dn-tot">0</tspan> €</text></g></svg>`;
  box._tot = +box.dataset.total;
}
function donutHook(id) {
  const s = $('#' + id), box = $('.donut', s);
  buildDonut(box);
  const tot = $('.dn-tot', box);
  let raf = 0;
  function draw(animate) {
    $$('.dn-seg', box).forEach((c) => { if (!animate) c.style.transition = 'none'; c.style.strokeDashoffset = 0; });
    $$('.dn-lbl', box).forEach((l) => { if (!animate) l.style.transition = 'none'; l.style.opacity = 1; });
    cancelAnimationFrame(raf);
    if (!animate) { tot.textContent = fmt(box._tot, 2); return; }
    const t0 = performance.now() + 400;
    const tick = (now) => { const t = clamp((now - t0) / 1800, 0, 1); tot.textContent = fmt(box._tot * E.outExpo(t), 2); if (t < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    sfxNone();
  }
  function reset() {
    cancelAnimationFrame(raf);
    $$('.dn-seg', box).forEach((c) => { c.style.transition = ''; c.style.strokeDashoffset = ''; });
    $$('.dn-lbl', box).forEach((l) => { l.style.transition = ''; l.style.opacity = ''; });
    tot.textContent = '0';
  }
  let drawn = false;
  return {
    enter() { reset(); drawn = false; },
    step(_, n, dir, silent) { if (!drawn) { drawn = true; requestAnimationFrame(() => draw(!silent && dir >= 0)); } },
    leave() { reset(); drawn = false; },
    final() { draw(false); },
  };
}
const sfxNone = () => {};
hooks.gfbeispiel = donutHook('gfbeispiel');
hooks.mabav = donutHook('mabav');

/* ---------- 14 · bKV: Leistungen kreisen um den Kern ---------- */
(() => {
  const ring = $('#bkv .bkv-ring');
  const L = [['i-cash', 'Krankenhaustagegeld'], ['i-hospital', 'Krankenhaus (bei Unfall)'], ['i-steth', 'Vorsorge'], ['i-dental', 'Zahnvorsorge & ‑behandlungen'],
    ['i-tooth', 'Zahnersatz'], ['i-plane', 'Reise'], ['i-glasses', 'Sehhilfen'], ['i-leaf', 'Heilpraktiker']];
  const R = 270;
  ring.innerHTML += L.map(([ic, t], i) => {
    const a = -Math.PI / 2 + (i / L.length) * Math.PI * 2;
    return `<div class="orb" style="--i:${i};transform:translate(${(Math.cos(a) * R).toFixed(1)}px,${(Math.sin(a) * R).toFixed(1)}px)"><span><svg class="ico"><use href="#${ic}"/></svg>${t}</span></div>`;
  }).join('');
})();

/* ---------- 16 · Gesamtkonzept: Fünfeck rund um den Vermögensaufbau ---------- */
hooks.gesamt = (() => {
  const s = $('#gesamt'), svg = $('.gk-svg', s), nodesBox = $('.gk-nodes', s);
  const C = [960, 600];
  const N_ = [ // Ankerpunkt (Mitte des Titels), Ausrichtung der Box, Symbol, Titel, Punkte (m = minus), Farbe
    { p: [960, 330], box: [780, 300], ic: 'i-wallet', t: 'Girokonto', pts: [['Reserve']], red: 1, top: 1 },
    { p: [1322, 520], box: [1330, 490], ic: 'i-bull', t: 'Depot', pts: [['Mittelfristig Liquidität'], ['Steuerlast + Kosten bei Wechsel der Anlage', 1]] },
    { p: [1215, 860], box: [1190, 830], ic: 'i-shield', t: 'Private Altersvorsorge', pts: [['Steuervorteil im Rentenalter'], ['Kapitalwahlrecht']], red: 1 },
    { p: [705, 860], box: [370, 830], ic: 'i-building', t: 'Geförderte Altersvorsorge', pts: [['Steuervorteil während der Sparphase'], ['nur Rentenzahlung', 1]] },
    { p: [598, 520], box: [220, 490], ic: 'i-houseup', t: 'Kapitalanlage', pts: [['Inflationsgeschützt'], ['Nach 10 Jahren steuerfrei'], ['Passives Einkommen'], ['Steuersenkung']], red: 1 },
  ];
  nodesBox.innerHTML = N_.map((n, i) => `<div class="gk-node${n.red ? ' red' : ''}${n.top ? ' top' : ''}" style="left:${n.box[0]}px;top:${n.box[1]}px"><div class="gk-chip"><i><svg class="ico"><use href="#${n.ic}"/></svg></i><b>${n.t}</b></div>
    <ul class="gk-pts">${n.pts.map(([t, m]) => `<li${m ? ' class="m"' : ''}>${t}</li>`).join('')}</ul></div>`).join('');
  const nodes = $$('.gk-node', nodesBox);
  // Kanten des Fünfecks + Speichen zur Mitte
  let d = '';
  N_.forEach((n, i) => {
    const m = N_[(i + 1) % N_.length];
    d += `<path class="gk-e" data-i="${i}" d="M${n.p[0]} ${n.p[1]}L${m.p[0]} ${m.p[1]}"/>`;
    d += `<path class="gk-sp" data-i="${i}" d="M${n.p[0]} ${n.p[1]}L${C[0]} ${C[1]}"/>`;
  });
  svg.innerHTML = `<defs><marker id="gkArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#D82034"/></marker></defs>${d}
    <path class="gk-flow" d="M1460 222 C 1330 222 1250 250 1150 300" marker-end="url(#gkArr)"/>
    <circle class="gk-dot" r="7" fill="#D82034"/>`;
  $('.gk-head', s).insertAdjacentHTML('afterend', '<div class="gk-gehalt"><small>Zufluss</small>Gehalt</div>');
  const edges = $$('.gk-e', svg), spokes = $$('.gk-sp', svg), flow = $('.gk-flow', svg), dot = $('.gk-dot', svg);
  function measure() { [...edges, ...spokes, flow].forEach((p) => { if (!p._len) { p._len = p.getTotalLength(); p.style.strokeDasharray = p._len; } }); }
  function setEdge(p, on, animate) {
    p.style.transition = animate ? 'stroke-dashoffset 1s cubic-bezier(.65,0,.35,1)' : 'none';
    p.style.strokeDashoffset = on ? 0 : p._len;
  }
  let raf = 0;
  function flowDots() {
    cancelAnimationFrame(raf);
    const L = flow._len, t0 = performance.now();
    const f = (now) => { const t = ((now - t0) / 1800) % 1, pt = flow.getPointAtLength(t * L); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); dot.style.opacity = t < 0.85 ? 1 : (1 - t) / 0.15; raf = requestAnimationFrame(f); };
    if (!lite() && !reduce) raf = requestAnimationFrame(f); else dot.style.opacity = 0;
  }
  function apply(n, animate) {
    measure();
    nodes.forEach((e, i) => { e.style.transitionDelay = animate && i === n ? '.35s' : '0s'; e.classList.toggle('on', i <= n); });
    spokes.forEach((p, i) => setEdge(p, i <= n, animate && i === n));
    edges.forEach((p, i) => setEdge(p, i < n || (n === N_.length - 1), animate && (i === n - 1 || (n === N_.length - 1 && i === n))));
    setEdge(flow, true, animate && n === 0);
  }
  return {
    enter() { measure(); [...edges, ...spokes, flow].forEach((p) => setEdge(p, false, false)); nodes.forEach((e) => e.classList.remove('on')); later(flowDots, 1200); },
    step(_, n, dir, silent) { apply(n, !silent); },
    leave() { cancelAnimationFrame(raf); },
    final() { apply(N_.length - 1, false); },
  };
})();

/* ---------- 17 · Kontakt ---------- */
function buildContact() {
  const sp = $('#kontakt .kt-sp');
  sp.innerHTML = val('schwerpunkte').split(',').map((x) => x.trim()).filter(Boolean).map((x) => `<span>${x.replace(/[<>&]/g, '')}</span>`).join('');
  $('#kontakt .kt-chips').style.display = sp.innerHTML ? '' : 'none';
  const tel = $('#kontakt [data-href="tel"]'), mail = $('#kontakt [data-href="mail"]');
  tel.href = 'tel:' + val('mobil').replace(/[^\d+]/g, ''); tel.style.display = val('mobil') ? '' : 'none';
  mail.href = 'mailto:' + val('mail'); mail.style.display = val('mail') ? '' : 'none';
}

/* ------------------------------------------------------------------------
   Kapitel-Übergang (Band-Wischer)
   ------------------------------------------------------------------------ */
const CHAPTERS = { 1: ['I', 'Allgemeines'], 2: ['II', 'Analyse und Zielsetzung'], 3: ['III', 'Geschäftsführerversorgung'], 4: ['IV', 'Tantieme nutzen'], 5: ['V', 'Mitarbeiterkonzept'], 6: ['VI', 'Vorteile auf einen Blick'] };
const wipe = $('#wipe');
$('.w-rib path', wipe).setAttribute('d', L.red);
$('.w-rib path', wipe).setAttribute('fill-rule', 'evenodd');
function chapterWipe(ch, swap) {
  return new Promise((done) => {
    const [n, t] = CHAPTERS[ch] || ['', ''];
    $('.w-n', wipe).textContent = n; $('.w-t', wipe).textContent = t;
    wipe.style.visibility = 'visible';
    const cin = $('.w-in', wipe), cout = $('.w-out', wipe), rib = $('.w-rib', wipe), ln = $('.w-n', wipe), lt = $('.w-t', wipe);
    const IN = 650, HOLD = 950, OUT = 700, FULL = 4.6; // Kreis (Ø 1000 px) deckt bei 4,6-facher Größe die ganze Bühne
    cout.style.visibility = 'hidden';
    cin.style.visibility = 'visible';
    cin.animate([{ transform: 'scale(0)' }, { transform: `scale(${FULL})` }], { duration: IN, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
    rib.animate([
      { transform: 'translate(-1500px,900px) rotate(-30deg) scale(.7)' },
      { transform: 'translate(-80px,40px) rotate(-8deg) scale(1)', offset: 0.45 },
      { transform: 'translate(1600px,-1000px) rotate(16deg) scale(1.3)' },
    ], { duration: IN + HOLD + OUT, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    const lab = { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' };
    ln.animate([{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 0.9, transform: 'none' }], { ...lab, delay: IN - 250 });
    lt.animate([{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { ...lab, delay: IN - 120 });
    setTimeout(swap, IN + 30);
    setTimeout(() => {
      ln.animate([{ opacity: 0.9 }, { opacity: 0, transform: 'translateY(-30px)' }], { duration: 400, fill: 'forwards' });
      lt.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-30px)' }], { duration: 400, fill: 'forwards' });
      cout.style.visibility = 'visible';
      cin.style.visibility = 'hidden';
      cout.animate([{ transform: `scale(${FULL})` }, { transform: 'scale(0)' }], { duration: OUT, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
    }, IN + HOLD);
    setTimeout(() => { wipe.style.visibility = 'hidden'; cout.style.visibility = 'hidden'; wipe.getAnimations({ subtree: true }).forEach((a) => a.cancel()); done(); }, IN + HOLD + OUT + 20);
  });
}

/* ------------------------------------------------------------------------
   Navigation
   ------------------------------------------------------------------------ */
let busy = false;
const brand = $('#brand');
logoSVG($('svg', brand), { vb: 'corner' });

function placeBrand(s, animateFromTitle) {
  const mode = s.dataset.logo;
  brand.classList.toggle('tab', mode === 'tab');
  brand.classList.toggle('hide', mode === 'none');
  if (animateFromTitle && !reduce) {
    // vom großen Titel-Logo in die Ecke fliegen (FLIP, Ursprung unten rechts)
    const k0 = 600 / 460;
    const fx1 = 660 + (10 + 440) * k0, fy1 = 28 + (38 + 384) * k0; // rechte untere Ecke des Logos im Titel
    const k = (384 * k0) / 110;
    brand.animate([
      { transform: `translate(${fx1 - (W - 46)}px,${fy1 - (H - 28)}px) scale(${k})`, opacity: 1 },
      { transform: 'none', opacity: 1 },
    ], { duration: 1150, easing: 'cubic-bezier(.65,0,.35,1)' });
  }
}

function prefetch(i) { // Fotos der aktuellen und der beiden nächsten Folien vorab dekodieren
  for (let k = i; k <= Math.min(N - 1, i + 2); k++) $$('img', slides[k]).forEach((im) => { if (im.decode && !im._dec) { im._dec = 1; im.decode().catch(() => {}); } });
}

function resetSlide(s) {
  s.classList.remove('quick');
  $$('[data-s]', s).forEach((x) => x.classList.remove('in'));
  for (let k = 0; k < 8; k++) s.classList.remove('st' + k);
}

function show(i, st = 0, opts = {}) {
  i = clamp(i, 0, N - 1);
  const prev = cur >= 0 ? slides[cur] : null;
  const next = slides[i];
  const dir = opts.dir ?? (i >= cur ? 1 : -1);
  st = clamp(st, 0, stepsOf(i) - 1);
  if (prev === next) { step = st; setStep(next, st, dir); afterChange(); return; }
  clearLater();
  if (prev) {
    const hk = hooks[prev.id];
    prev.classList.remove('active');
    prev.classList.add('leaving');
    const anim = prev.animate([
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: `translateX(${-dir * 70}px) scale(.985)` },
    ], { duration: opts.instant ? 1 : 520, easing: 'cubic-bezier(.4,0,.2,1)' });
    const done = () => { prev.classList.remove('leaving'); if (!prev.classList.contains('active')) { resetSlide(prev); hk && hk.leave && hk.leave(prev); } };
    anim.onfinish = done; anim.oncancel = done;
  }
  cur = i; step = st;
  if (coarse) prefetch(i);
  resetSlide(next);
  next.classList.toggle('quick', dir < 0);
  next.classList.add('active');
  next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: opts.instant ? 1 : 450, easing: 'ease-out' });
  void next.offsetWidth;
  const hk = hooks[next.id];
  if (hk && hk.enter) hk.enter(next, dir);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (slides[cur] !== next) return;
    // beim Rückwärtsgehen Zwischenschritte ohne Effekte setzen, letzten Schritt animieren
    if (st > 0 && dir < 0) setStep(next, st, dir, true); else setStep(next, st, dir);
  }));
  placeBrand(next, prev && prev.id === 'titel' && dir > 0);
  setWatermark(next.id);
  afterChange();
}

async function go(i, st = 0, dir) {
  if (busy) return;
  i = clamp(i, 0, N - 1);
  const prev = slides[cur];
  const next = slides[i];
  const d = dir ?? (i >= cur ? 1 : -1);
  if (prev && d > 0 && i === cur + 1 && +next.dataset.chapter > 0 && next.dataset.chapter !== prev.dataset.chapter && !reduce) {
    busy = true;
    await chapterWipe(next.dataset.chapter, () => show(i, st, { dir: d, instant: true }));
    busy = false;
    return;
  }
  show(i, st, { dir: d });
}
function next() {
  if (ovOn) return;
  if (step < stepsOf(cur) - 1) { step++; setStep(slides[cur], step, 1); afterChange(); }
  else if (cur < N - 1) go(cur + 1, 0, 1);
}
function prev() {
  if (ovOn) return;
  if (step > 0) { step--; setStep(slides[cur], step, -1); afterChange(); }
  else if (cur > 0) go(cur - 1, stepsOf(cur - 1) - 1, -1);
}

function afterChange() {
  const s = slides[cur];
  $('#progress').style.setProperty('--p', ((cur + (step + 1) / stepsOf(cur)) / N).toFixed(4));
  $('.hud-c').textContent = `${cur + 1} / ${N}`;
  $('.hud-t').textContent = s.dataset.title;
  try { history.replaceState(null, '', `#${cur + 1}${step ? '.' + (step + 1) : ''}`); } catch { /* file:// in manchen Browsern */ }
  presenter.update();
}

/* ------------------------------------------------------------------------
   Übersicht
   ------------------------------------------------------------------------ */
let ovOn = false;
function overview(on) {
  if (on === ovOn || busy) return;
  ovOn = on;
  const cols = 5, k = 0.172, cw = W / cols, gx = (cw - W * k) / 2, rows = Math.ceil(N / cols), ch = H / rows, gy = (ch - H * k) / 2;
  const cell = (i) => `translate(${((i % cols) * cw + gx).toFixed(1)}px,${(Math.floor(i / cols) * ch + gy).toFixed(1)}px) scale(${k})`;
  const EZ = 'cubic-bezier(.65,0,.35,1)';
  if (on) {
    clearLater();
    slides.forEach((s, i) => {
      s.getAnimations().forEach((a) => a.finish());
      s.classList.remove('leaving');
      s.classList.add('final');
      $$('[data-s]', s).forEach((x) => x.classList.add('in'));
      const hk = hooks[s.id];
      if (hk && hk.final) hk.final(s);
      s.classList.toggle('cur-ov', i === cur);
      if (!s.querySelector('.ov-num')) h('div', 'ov-num', String(i + 1), s);
    });
    stage.classList.add('ov');
    slides.forEach((s, i) => {
      const t = cell(i);
      s.style.transform = t;
      if (i === cur) s.animate([{ transform: 'none' }, { transform: t }], { duration: 850, easing: EZ });
      else s.animate([{ opacity: 0, transform: t + ' translateY(140px)' }, { opacity: 1, transform: t }], { duration: 700, delay: 250 + i * 28, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  } else {
    const target = slides[cur];
    slides.forEach((s) => { if (s !== target) s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' }); });
    target.style.zIndex = 50;
    const from = target.style.transform;
    target.style.transform = 'none';
    const a = target.animate([{ transform: from }, { transform: 'none' }], { duration: 800, easing: EZ });
    a.onfinish = () => {
      stage.classList.remove('ov');
      slides.forEach((s) => {
        s.getAnimations().forEach((an) => an.cancel());
        s.classList.remove('final', 'cur-ov', 'active');
        s.style.transform = ''; s.style.zIndex = '';
        resetSlide(s);
        const hk = hooks[s.id]; if (hk && hk.leave) hk.leave(s);
      });
      const c = cur; cur = -1;
      show(c, step, { dir: 1, instant: true });
    };
  }
}
slides.forEach((s, i) => s.addEventListener('click', (e) => {
  if (!ovOn) return;
  e.stopPropagation();
  slides[cur].classList.remove('cur-ov');
  cur = i; step = stepsOf(i) - 1;
  overview(false);
}));

/* ------------------------------------------------------------------------
   Eingaben: Tastatur, Klicker, Maus, Touch
   ------------------------------------------------------------------------ */
let numBuf = '', numT = 0;
const started = () => $('#start').classList.contains('gone');
function startDeck() {
  if (started()) return;
  $('#start').classList.add('gone');
  fullscreen(true);
  if (cur < 0) show(0, 0); else { const c = cur; cur = -1; show(c, step, { dir: 1 }); }
  perfProbe();
}

/* Leistungsmodus: misst die ersten Sekunden; ruckelt es deutlich, werden Dauer-Effekte abgeschaltet */
let toastT = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200);
}
function setLite(on, auto) {
  document.body.classList.toggle('lite', on);
  if (!auto) store.set('lite', on);
  toast(on ? 'Leistungsmodus an – Dauer-Effekte aus (L zum Umschalten)' : 'Leistungsmodus aus – alle Effekte an (L)');
}
const lite = () => document.body.classList.contains('lite');
function perfProbe() {
  if (store.get('lite', null) !== null) return; // eigene Wahl hat Vorrang
  let n = 0, slow = 0, last = 0;
  const f = (now) => {
    if (last && n > 10) { if (now - last > 34) slow++; }
    last = now;
    if (++n < 300) requestAnimationFrame(f);
    else if (slow / (n - 11) > 0.3 && !lite()) setLite(true, true);
  };
  requestAnimationFrame(f);
}
if (store.get('lite', false)) document.body.classList.add('lite');
$('#st-go').addEventListener('click', (e) => { e.stopPropagation(); startDeck(); });

const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsSupported = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function fullscreen(on) {
  try {
    const de = document.documentElement;
    if (on ?? !fsElement()) {
      if (de.requestFullscreen) de.requestFullscreen().catch(() => {});
      else if (de.webkitRequestFullscreen) de.webkitRequestFullscreen(); // ältere iPad-Safari
    } else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  } catch { /* nicht erlaubt (z. B. iPhone) */ }
}
['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => document.body.classList.toggle('fs', !!fsElement())));
// Knöpfe ausblenden, die das Gerät nicht kann (Vollbild auf dem iPhone, zweites Fenster auf dem Handy)
if (!fsSupported) $('#hud [data-act="fullscreen"]').hidden = true;
if (coarse && Math.min(screen.width, screen.height) < 600) $('#hud [data-act="presenter"]').hidden = true;

function panel(id, on) {
  const p = $('#' + id);
  const show_ = on ?? p.hidden;
  $$('.panel-ui').forEach((x) => { x.hidden = true; });
  p.hidden = !show_;
  if (show_ && id === 'settings') fillSettings();
}

addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (['input', 'textarea', 'select'].includes(tag)) { if (e.key === 'Escape') { e.target.blur(); $$('.panel-ui').forEach((x) => { x.hidden = true; }); } return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (!started()) {
    if ([' ', 'Enter', 'ArrowRight', 'PageDown', 'ArrowDown', 'F5'].includes(k)) { e.preventDefault(); startDeck(); }
    return;
  }
  if (!$('#settings').hidden || !$('#help').hidden) { if (k === 'Escape') panel('settings', false); return; }
  if (/^[0-9]$/.test(k)) { numBuf += k; clearTimeout(numT); numT = setTimeout(() => { numBuf = ''; }, 1500); return; }
  switch (k) {
    case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'n': case 'N':
      e.preventDefault(); if (ovOn) return; next(); break;
    case 'Enter':
      e.preventDefault();
      if (numBuf) { go(clamp(+numBuf - 1, 0, N - 1), 0); numBuf = ''; }
      else if (ovOn) overview(false); else next();
      break;
    case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace': case 'p': case 'P':
      e.preventDefault(); prev(); break;
    case 'Home': e.preventDefault(); go(0, 0, -1); break;
    case 'End': e.preventDefault(); go(N - 1, 0, 1); break;
    case 'f': case 'F': case 'F5': e.preventDefault(); fullscreen(); break;
    case 'o': case 'O': case 'Escape': if (k !== 'Escape' || ovOn) overview(!ovOn); break;
    case 'b': case 'B': case '.': $('#blank').classList.remove('white'); $('#blank').classList.toggle('on'); break;
    case 'w': case 'W': $('#blank').classList.add('white'); $('#blank').classList.toggle('on'); break;
    case 'e': case 'E': case 's': case 'S': panel('settings'); break;
    case 'r': case 'R': presenter.open(); break;
    case '?': case 'h': case 'H': panel('help'); break;
    case 'l': case 'L': setLite(!lite()); break;
    default:
  }
});

const isUI = (t) => t.closest('a,button,input,textarea,select,label,.sphere,.panel-ui,#hud');
let lastTap = { type: 'mouse', x: 0 };
stage.addEventListener('pointerdown', (e) => { lastTap = { type: e.pointerType, x: e.clientX, y: e.clientY, hud: document.body.classList.contains('mouse') }; });
stage.addEventListener('click', (e) => {
  if (ovOn || !started() || isUI(e.target)) return;
  if ($('#blank').classList.contains('on')) { $('#blank').classList.remove('on'); return; }
  if (lastTap.type !== 'mouse') {
    // Touch: unterer Rand = nur Menü zeigen, linkes Drittel = zurück, sonst weiter
    if (lastTap.y > innerHeight * 0.84) return;
    if (lastTap.x < innerWidth / 3) prev(); else next();
    return;
  }
  next();
});
stage.addEventListener('contextmenu', (e) => { if (ovOn) return; e.preventDefault(); prev(); });
let wheelAcc = 0, wheelT = 0;
addEventListener('wheel', (e) => {
  if (!started() || ovOn || e.target.closest('.panel-ui,.sphere')) return;
  wheelAcc += e.deltaY;
  if (Math.abs(wheelAcc) > 70 && performance.now() - wheelT > 650) { wheelT = performance.now(); wheelAcc > 0 ? next() : prev(); wheelAcc = 0; }
}, { passive: true });
let touch = null;
addEventListener('touchstart', (e) => {
  // Wischen nur auf der Bühne – nicht in Menüs, Eingabefeldern oder auf der drehbaren Kugel
  touch = e.touches.length === 1 && !isUI(e.target) && !ovOn ? [e.touches[0].clientX, e.touches[0].clientY] : null;
}, { passive: true });
addEventListener('touchend', (e) => {
  if (!touch || !started()) return;
  const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1];
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
  touch = null;
});
$('#hud').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'overview') overview(!ovOn);
  if (a === 'settings') panel('settings');
  if (a === 'presenter') presenter.open();
  if (a === 'fullscreen') fullscreen();
});
$$('.panel-ui .x').forEach((b) => b.addEventListener('click', () => { b.closest('.panel-ui').hidden = true; }));

/* ------------------------------------------------------------------------
   Einstellungen
   ------------------------------------------------------------------------ */
const IMG_LABELS = { berater: 'Foto Ansprechpartner' };
function fillSettings() {
  $$('[data-set]').forEach((i) => { i.value = S[i.dataset.set] ?? ''; });
  const box = $('.set-imgs');
  box.innerHTML = '';
  Object.keys(IMG_LABELS).forEach((k) => {
    const d = h('div', 'si', `<img src="${imgSrc(k)}" alt=""><span>${IMG_LABELS[k]}${custom[k] ? ' · eigenes Foto' : ''}</span><label>Foto wählen …<input type="file" accept="image/*"></label>${custom[k] ? '<button type="button">zurücksetzen</button>' : ''}`, box);
    $('input', d).addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      await idb.tx('readwrite', (st) => st.put(f, k));
      if (custom[k]) URL.revokeObjectURL(custom[k]);
      custom[k] = URL.createObjectURL(f);
      applySettings(); fillSettings();
    });
    const rb = $('button', d);
    if (rb) rb.addEventListener('click', async () => { await idb.tx('readwrite', (st) => st.delete(k)); URL.revokeObjectURL(custom[k]); delete custom[k]; applySettings(); fillSettings(); });
  });
}
$$('[data-set]').forEach((i) => i.addEventListener(i.tagName === 'SELECT' ? 'change' : 'input', () => {
  S[i.dataset.set] = i.value;
  store.set('settings', S);
  clearTimeout(i._t);
  i._t = setTimeout(() => { applySettings(); if (slides[cur]) setStep(slides[cur], step, 0, true); }, 250);
}));
$('[data-act="reset-all"]').addEventListener('click', async () => {
  S = Object.assign({}, DEFAULTS); store.set('settings', S);
  for (const k of Object.keys(custom)) { await idb.tx('readwrite', (st) => st.delete(k)); URL.revokeObjectURL(custom[k]); delete custom[k]; }
  applySettings(); fillSettings();
});

/* ------------------------------------------------------------------------
   Referentenansicht (zweites Fenster mit Notizen & Timer)
   ------------------------------------------------------------------------ */
const NOTES = {
  titel: 'Begrüßung und kurze Vorstellung. Ziel des Termins: ein ganzheitliches Konzept für Geschäftsführung und Mitarbeiter vorstellen.',
  agenda: 'Sechs Teile: Allgemeines, Analyse und Zielsetzung, Geschäftsführerversorgung, Tantieme, Mitarbeiterkonzept, Vorteile und Gesamtkonzept.',
  partner: 'Starker Partner für KMU: bald 1 Mio. Vorsorgeverträge, fast 50.000 Kundenunternehmen (Quelle: MetallRente GmbH, Stand 30.09.2021). Rechts die aktuellen Auszeichnungen.',
  bav: 'Ebene 1: arbeitsrechtliche Versorgungszusage zwischen Arbeitgeber und Arbeitnehmer.\nKlick: § 1 Abs. 1 Satz 3 BetrAVG – der Arbeitgeber haftet auch, wenn die Durchführung nicht unmittelbar über ihn erfolgt (Durchgriffshaftung).\nKlick: Ebene 2 – Finanzierungsinstrument. Zusage und Finanzierung müssen deckungsgleich sein.',
  pflichten: 'Drei Pflichten des Arbeitgebers – je Klick eine:\n1. Rechtsanspruch auf bAV (Entgeltumwandlung), § 1a BetrAVG\n2. Nachweispflicht in Textform, § 2 NachwG\n3. Auskunftspflichten, § 4a BetrAVG',
  nachweis: 'Nachweisgesetz: wesentliche Arbeitsbedingungen in Textform, Entgeltbestandteile getrennt angeben.\nKlick: Was das konkret für die bAV bedeutet.',
  ordnung: 'Unsere Empfehlung: eine Versorgungsordnung. Vier Funktionen: klare Regelungen, Informationspflichten einhalten, Administration vereinfachen, Arbeitgeberverpflichtung begrenzen.',
  analyse: 'Zielbild: langfristige, steueroptimierte Versorgung und Absicherung für Geschäftsführung und Mitarbeiter – mitwachsend und liquiditätsschonend. Rechts: unser Marktzugang.',
  gf: 'Geschäftsführerversorgung: arbeitgeberfinanziert, steueroptimiert über die Firma, ohne Belastung des Privatvermögens.',
  gfbeispiel: 'Beispiel: 150 € netto werden zu 420,99 € Bruttobeitrag – Förderquote 64,38 %.\nKlick: Förderquote und Netto-Brutto-Vergleich.',
  tantieme: 'Tantieme im Geschäftsführervertrag vereinbaren: z. B. 10–20 % des Jahresüberschusses, Regelung vor Beginn des Wirtschaftsjahres, mit dem Steuerberater abstimmen.\nKlick: Drei Strategien – jedes Jahr neu anpassbar.',
  mabav: 'Muster-Mitarbeiter*in mit 3.500 € brutto: unter 150 € netto, Bruttobeitrag 322 €, Förderquote 53,82 %.\nKlick: Ergebnis – 1.398 € monatliche Rente (Beispiel, 6 % p. a.).',
  rente: 'Rentenbezug zum 01.01.2062: 322 € monatlich, 142.646 € Einzahlung, 384.591 € Kapitalabfindung, 1.026 € dynamische Rente.\nKlick: Tabelle mit 3, 6 und 9 % Wertentwicklung.',
  bkv: 'bKV: Mitarbeiterbindung, schnellere Wiedereingliederung, Absicherung ohne Gesundheitsprüfung. Leistungen rundherum.\nKlick: Wirkung auf Zufriedenheit, Wertschätzung und Weiterempfehlung.',
  vorteile: 'Die acht Vorteile auf einen Blick – kurz zusammenfassen und Rückfragen einsammeln.',
  gesamt: 'Gesamtkonzept – jeder Klick ergänzt einen Baustein: Girokonto (Gehalt, Reserve), Depot, private Altersvorsorge, geförderte Altersvorsorge, Kapitalanlage.',
  kontakt: 'Kontaktdaten übergeben, nächsten Termin vereinbaren.',
  danke: 'Vielen Dank – offene Fragen klären.',
};
const presenter = (() => {
  let win = null, t0 = 0, iv = 0;
  const css = `body{margin:0;font:16px/1.45 'Source Sans 3','Segoe UI',Arial,sans-serif;background:#141518;color:#eee;display:grid;grid-template-rows:auto 1fr auto;height:100vh}
  header{display:flex;align-items:center;gap:20px;padding:16px 24px;background:#1d1e22}
  header b{font-size:30px;font-variant-numeric:tabular-nums}#clock{margin-left:auto;font-size:20px;opacity:.7}#timer{font-size:30px;font-weight:700;color:#ff5a6e;font-variant-numeric:tabular-nums}
  button{border:0;border-radius:10px;padding:10px 16px;background:#2c2d33;color:#fff;font:600 15px inherit;cursor:pointer}button:hover{background:#D82034}
  main{display:grid;grid-template-columns:1.3fr 1fr;gap:24px;padding:24px;overflow:auto}
  .now{font:600 34px/1.2 Georgia,serif;margin:0 0 8px}.stp{color:#ff8a98;font-weight:700;letter-spacing:.1em;text-transform:uppercase;font-size:13px}
  .notes{font-size:24px;line-height:1.5;white-space:pre-wrap;margin-top:18px}.next{background:#1d1e22;border-radius:14px;padding:18px}.next small{display:block;opacity:.6;text-transform:uppercase;letter-spacing:.12em;font-size:12px;margin-bottom:6px}.next div{font:600 22px Georgia,serif}
  footer{display:flex;gap:10px;padding:14px 24px;background:#1d1e22}`;
  function tick() {
    if (!win || win.closed) { clearInterval(iv); return; }
    const s = Math.floor((Date.now() - t0) / 1000);
    const d = win.document;
    d.getElementById('timer').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    d.getElementById('clock').textContent = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  }
  return {
    open() {
      if (win && !win.closed) { win.focus(); return; }
      win = open('', 'sls-referent', 'width=1100,height=720');
      if (!win) { alert('Bitte Pop-ups für diese Datei erlauben, um die Referentenansicht zu öffnen.'); return; }
      const d = win.document;
      d.open();
      d.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Referentenansicht</title><style>${css}</style></head><body><header><b id="num"></b><span id="timer">00:00</span><button id="reset">Timer neu</button><span id="clock"></span></header><main><section><div class="stp" id="stp"></div><h1 class="now" id="now"></h1><div class="notes" id="notes"></div></section><aside><div class="next"><small>Als Nächstes</small><div id="nx"></div></div></aside></main><footer><button id="b-prev">← Zurück</button><button id="b-next">Weiter →</button><button id="b-ov">Übersicht</button><button id="b-black">Schwarz</button></footer></body></html>`);
      d.close();
      t0 = Date.now();
      d.getElementById('reset').onclick = () => { t0 = Date.now(); };
      d.getElementById('b-prev').onclick = () => prev();
      d.getElementById('b-next').onclick = () => next();
      d.getElementById('b-ov').onclick = () => overview(!ovOn);
      d.getElementById('b-black').onclick = () => $('#blank').classList.toggle('on');
      d.addEventListener('keydown', (e) => {
        if (['ArrowRight', 'PageDown', ' ', 'ArrowDown'].includes(e.key)) { e.preventDefault(); next(); }
        if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(e.key)) { e.preventDefault(); prev(); }
      });
      clearInterval(iv); iv = setInterval(tick, 500); tick();
      this.update();
    },
    update() {
      if (!win || win.closed || cur < 0) return;
      const d = win.document, s = slides[cur], n = stepsOf(cur);
      d.getElementById('num').textContent = `${cur + 1} / ${N}`;
      d.getElementById('now').textContent = s.dataset.title;
      d.getElementById('stp').textContent = n > 1 ? `Schritt ${step + 1} von ${n}` : '';
      const note = typeof NOTES[s.id] === 'function' ? NOTES[s.id]() : NOTES[s.id] || '';
      d.getElementById('notes').textContent = note;
      const nx = step < n - 1 ? `${s.dataset.title} – Schritt ${step + 2}` : cur < N - 1 ? slides[cur + 1].dataset.title : 'Ende';
      d.getElementById('nx').textContent = nx;
    },
  };
})();

/* ------------------------------------------------------------------------
   Start
   ------------------------------------------------------------------------ */
document.documentElement.style.setProperty('--person', `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="15" r="9"/><path d="M6 46c0-10 8-17 18-17s18 7 18 17z"/></svg>')}")`);
logoSVG($('.st-logo'), { vb: 'full' });

window.__deck = { next, prev, go, overview: () => overview(!ovOn), get cur() { return cur; }, get step() { return step; }, N, show, setStep, slides };

(async function init() {
  applySettings();
  try { await document.fonts.ready; } catch { /* egal */ }
  $$('.split').forEach(splitText);
  loadCustomImages();
  // Fotos vorab dekodieren, damit der erste Folienwechsel nicht hakt.
  // Tablet/Handy: nur die nächsten Folien (schont den Arbeitsspeicher, sonst lädt Safari die Seite neu)
  if (!coarse) $$('img').forEach((im) => { if (im.decode) im.decode().catch(() => {}); });
  else prefetch(0);
  const m = /^#(\d+)(?:\.(\d+))?/.exec(location.hash);
  if (m) {
    $('#start').classList.add('gone');
    show(clamp(+m[1] - 1, 0, N - 1), m[2] ? +m[2] - 1 : 0, { dir: 1, instant: true });
  } else {
    cur = -1;
  }
})();
})();
