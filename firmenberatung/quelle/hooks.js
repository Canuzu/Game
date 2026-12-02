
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
