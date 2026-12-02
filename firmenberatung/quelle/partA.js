/* ==========================================================================
   Sponsoringvorgespräch · Swiss Life Select — Präsentations-Engine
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
  get(k, d) { try { const v = localStorage.getItem('slsDeck.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('slsDeck.' + k, JSON.stringify(v)); } catch { /* privat/blockiert */ } },
};
const DEFAULTS = {
  vereinName: '', art: 'sport', beraterName: '', kontakt: '', ort: 'Köln', kanzleiName: '', adresse: '',
  refs: 'VfL Berghausen-Gimborn 1949 e. V., The Wizards · 1. BBC Düren, SV Linde 1957 e. V., SpVg Porz 1919 e. V., Sportfreunde Hörn',
};
let S = Object.assign({}, DEFAULTS, store.get('settings', {}));
(() => { // Schnelllinks: …html?verein=SV%20Beispiel&art=chor&berater=Max%20Muster
  const q = new URLSearchParams(location.search);
  const map = { verein: 'vereinName', art: 'art', berater: 'beraterName', ort: 'ort', kontakt: 'kontakt' };
  for (const [k, v] of Object.entries(map)) if (q.get(k)) S[v] = q.get(k);
})();

const WORDS = {
  sport: {
    team: 'Mannschaft', teams: 'Mannschaften', teamAll: 'der gesamten Mannschaft', meet: 'zum Training oder Spiel',
    gear: 'Taschen, Trikots, Trainingsanzüge …', home: 'Vereinsheim', branche: 'Mannschaft/Verein',
    h1: 'Kreisliga auf dem Platz.', h2: 'Europameister im Trikot.', stickerB: 'deinen Verein!', group: 'SV Musterstadt',
  },
  chor: {
    team: 'Chor', teams: 'Stimmgruppen bzw. Ensembles', teamAll: 'dem gesamten Chor', meet: 'zur Probe oder zum Auftritt',
    gear: 'Chorkleidung, Notenmappen, Taschen …', home: 'Proberaum', branche: 'Chor/Verein',
    h1: 'Gemeindesaal bei der Probe.', h2: 'Philharmonie im Outfit.', stickerB: 'deinen Chor!', group: 'Chor Musterstadt',
  },
  verein: {
    team: 'Gruppe', teams: 'Abteilungen bzw. Gruppen', teamAll: 'allen Mitgliedern', meet: 'zu einem Treffen oder einer Veranstaltung',
    gear: 'Vereinskleidung, Taschen, Ausstattung …', home: 'Vereinsheim', branche: 'Gruppe/Verein',
    h1: 'Ehrenamt im Alltag.', h2: 'Profi-Auftritt im Outfit.', stickerB: 'deinen Verein!', group: 'Verein Musterstadt',
  },
};
const words = () => WORDS[S.art] || WORDS.sport;
const isChor = () => S.art === 'chor';
const VAL_DEFAULTS = { ort: () => 'Köln', kanzleiName: () => 'Finanzkanzlei für Swiss Life Select', adresse: () => val('ort') };
const val = (k) => (S[k] || '').trim() || (VAL_DEFAULTS[k] ? VAL_DEFAULTS[k]() : '');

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
const WM = { // Lage des großen Bandes je Folie (Morph-artiges Gleiten)
  agenda: [-1112, 458, 4.4, 0, 0.05], swisslife: [1030, -634, 4, 0, 0.045], premium: [-620, 566, 4, -6, 0.05],
  vergleich: [1072, -446, 3.6, 4, 0.045], finanzierung: [-670, 416, 4, 6, 0.045], bestselect: [-720, 466, 4, -4, 0.045],
  hub: [-722, 584, 3.4, 8, 0.045], verein: [1026, -495, 3.8, -4, 0.045], konzept: [-762, 458, 4.4, 4, 0.05],
  ausstattung: [1072, -526, 3.6, 6, 0.04], tester: [-720, 466, 4, -6, 0.045], besuch: [1168, -456, 3.4, 4, 0.045],
  kommunikation: [1072, 174, 3.6, -8, 0.045], schritte: [-678, 524, 3.6, 4, 0.04],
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
const imgKey = (spec) => { const [a, b] = spec.split('|'); return isChor() && b ? b : a; };
const imgSrc = (k) => custom[k] || IMG[k];
function applyImages(root = document) {
  $$('.print-shirt', root).forEach((p) => { if (!p.firstChild) p.innerHTML = printLogo(false); });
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
        const r = indexedDB.open('slsDeck', 1);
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
  const w = words();
  $$('[data-t]', root).forEach((e) => { e.textContent = w[e.dataset.t] ?? ''; });
  $$('[data-bind]', root).forEach((e) => { e.textContent = val(e.dataset.bind); });
}
function applySettings() {
  document.body.classList.remove('mode-sport', 'mode-chor', 'mode-verein');
  document.body.classList.add('mode-' + (WORDS[S.art] ? S.art : 'sport'));
  fillTokens();
  $$('.split').forEach(splitText);
  $$('[data-show]').forEach((e) => { e.style.display = val(e.dataset.show) ? '' : 'none'; });
  applyImages();
  buildRefs();
  buildProducts();
  buildPhones();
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

