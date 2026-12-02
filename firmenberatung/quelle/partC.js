/* ------------------------------------------------------------------------
   Kapitel-Übergang (Band-Wischer)
   ------------------------------------------------------------------------ */
const CHAPTERS = { 1: ['I', 'Wir stellen uns vor'], 2: ['II', 'Wie sieht eure Vereinsstruktur aus?'], 3: ['III', 'Unser Sponsoringkonzept'], 4: ['IV', 'Wie geht es weiter?'] };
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
const IMG_LABELS = {
  'uebergabe-nacht': 'Trikotübergabe (Flutlicht)', 'uebergabe-tor': 'Trikotübergabe (am Tor)', mannschaft: 'Mannschaftsfoto', 'vortrag-vereinsheim': 'Vorstellung im Vereinsheim',
  'held-fussball': 'Anzeige Sport', 'held-chor': 'Anzeige Chor', 'chor-probe': 'Chorprobe', 'uebergabe-chor': 'Übergabe Chor', 'koeln-ausblick': 'Kanzlei / Ausblick',
  'vortrag-chor': 'Vorstellung beim Chor', 'berater-buero': 'Berater im Büro', kundin: 'Zufriedene Kundin', paket: 'Lieferung (Chat)',
};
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
  i._t = setTimeout(() => { applySettings(); hooks.schritte.rebuild(); hooks.verein.loadAnswers(); if (slides[cur]) setStep(slides[cur], step, 0, true); }, 250);
}));
$('[data-act="reset-answers"]').addEventListener('click', () => { store.set('answers.' + (S.vereinName || '_'), {}); hooks.verein.loadAnswers(); });
$('[data-act="reset-all"]').addEventListener('click', async () => {
  S = Object.assign({}, DEFAULTS); store.set('settings', S);
  for (const k of Object.keys(custom)) { await idb.tx('readwrite', (st) => st.delete(k)); URL.revokeObjectURL(custom[k]); delete custom[k]; }
  applySettings(); hooks.schritte.rebuild(); fillSettings();
});

/* ------------------------------------------------------------------------
   Referentenansicht (zweites Fenster mit Notizen & Timer)
   ------------------------------------------------------------------------ */
const NOTES = {
  titel: 'Begrüßung und kurze Vorstellung. Ziel des Termins: Sponsoring vorstellen, euren Verein kennenlernen, nächste Schritte vereinbaren.',
  agenda: 'Ablauf in vier Teilen: erst wir, dann ihr, dann unser Konzept, dann die nächsten Schritte.',
  swisslife: 'Finanzkraft und Erfahrung der Swiss Life-Gruppe: gegründet 1857, Hauptsitz Zürich, 10 Mrd. CHF Eigenkapital, 250 Mrd. CHF verwaltetes Vermögen, 4 Mio. Kundinnen und Kunden, einer der größten Immobilienbesitzer der Schweiz.\nKlick: Länderkarte – Swiss Life in Europa.',
  premium: 'Swiss Life Select in Deutschland: über 35 Jahre Erfahrung, 1,6 Millionen Kunden, über 300 Standorte. Persönliche Best-Select-Beratung, Partner in allen Finanzfragen.',
  vergleich: 'Frage in die Runde: Wo holt ihr euch heute Finanzrat?\nInstitute (Banken/Versicherer): persönlich, aber begrenzte Produktpalette.\nVergleichsportale: große Auswahl, aber keine persönliche Beratung und Betreuung.\nKlick 1: Nachteile. Klick 2: Swiss Life Select verbindet das Beste aus beiden Welten.',
  finanzierung: 'Finanzierungen: Wir vergleichen die Angebote vieler Banken und Förderinstitute (z. B. KfW, NRW.BANK). Optional Erklärvideo.',
  bestselect: 'Best-Select-System: rund 90 Produktpartner, ein Ansprechpartner. Die Kugel lässt sich mit der Maus drehen.',
  hub: 'Alles aus einer Hand: Finanzen & Versicherung, Sponsoring, Expats-Beratung, Kooperation mit dbb beamtenbund und tarifunion, Immobilien Einkommen, Finanzierungen über Interhyp, Firmenberatung, Investment.',
  verein: 'Jetzt seid ihr dran: Fragen nacheinander stellen – jeder Klick blendet die nächste Frage ein. Antworten können direkt ins Feld getippt werden (werden lokal gespeichert).',
  konzept: 'Unser Sponsoringkonzept: 1.000 € Ausstattung über 11teamsports, Gegenleistung: mindestens 4 Tester, persönliche Übergabe vor Ort.',
  ausstattung: '1.000 € über 11teamsports: Der Verein sucht aus (Trikots, Taschen, Trainingsanzüge …).\nKlick: Logos werden „aufgedruckt“.',
  tester: 'Mindestens 4 Tester: Alter 18–35, sollten Vollzeit arbeiten.\nKlick 1: So sieht die Analyse aus (Altersvorsorge).\nKlick 2: Beispielhafter Vorteil – im Schnitt 5.000 € in fünf Jahren.\nKlick 3: Niemand muss Kunde werden!',
  besuch: 'Übergabe vor Ort: Wir kommen mit den Artikeln ins Vereinsheim und stellen uns allen vor – mit Fotos für eure Kanäle.',
  kanzlei: 'Alternativ: Termin in unserer Kanzlei über Köln.',
  kommunikation: 'Eine gemeinsame WhatsApp-Gruppe: Bestellstatus, Termine, Übergabe – alles transparent für alle.',
  schritte: () => `Die fünf Schritte – jeder Klick zeigt den nächsten:\n1. Ihr stimmt euch ab.\n2. Wir kommen ${words().meet} vorbei.\n3. Mindestens 4 Tester testen uns.\n4. Wir bestellen eure Ware.\n5. Wir stellen uns ${words().teamAll} vor.`,
  finale: 'Abschlussfrage stellen – und bewusst eine Pause lassen.\nKlick: Konfetti und „Wir freuen uns auf euch!“',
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
      d.getElementById('notes').textContent = note.replace('über Köln', 'über ' + val('ort'));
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
  // Standortpunkte vorab berechnen (sonst stockt die Deutschlandkarte beim ersten Öffnen)
  setTimeout(() => hooks.premium.prebuild(), 300);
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
