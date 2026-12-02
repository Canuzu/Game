"""Setzt index.html, deck.css und deck.js aus den Bausteinen zusammen.
Aufruf: python3 assemble.py   (danach: node build.mjs)"""
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(p, encoding='utf-8').read()


def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:80], s.count(a))
    return s.replace(a, b)


# ---------- HTML ----------
html = rd('shell.html').replace('<!--SYMBOLS-->', rd('symbols.html')).replace('<!--SLIDES-->', rd('slides.html'))
open('index.html', 'w', encoding='utf-8').write(html)

# ---------- CSS ----------
css = rd('base.css').replace('Sponsoringvorgespräch · Swiss Life Select', 'Ganzheitliche Unternehmensstrategie · Swiss Life Select')
open('deck.css', 'w', encoding='utf-8').write(css + '\n' + rd('slides.css'))

# ---------- JS ----------
a = rd('partA.js')
a = rep(a, 'Sponsoringvorgespräch · Swiss Life Select — Präsentations-Engine', 'Ganzheitliche Unternehmensstrategie · Swiss Life Select — Präsentations-Engine')
a = rep(a, "localStorage.getItem('slsDeck.' + k)", "localStorage.getItem('slsFirma.' + k)")
a = rep(a, "localStorage.setItem('slsDeck.' + k, JSON.stringify(v))", "localStorage.setItem('slsFirma.' + k, JSON.stringify(v))")
a = rep(a, "indexedDB.open('slsDeck', 1)", "indexedDB.open('slsFirma', 1)")
i0 = a.index('const DEFAULTS = {')
i1 = a.index("const val = (k) =>")
i1 = a.index('\n', i1) + 1
a = a[:i0] + """const DEFAULTS = {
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
""" + a[i1:]
a = rep(a, """const imgKey = (spec) => { const [a, b] = spec.split('|'); return isChor() && b ? b : a; };""", """const imgKey = (spec) => spec.split('|')[0];""")
a = rep(a, """  $$('.print-shirt', root).forEach((p) => { if (!p.firstChild) p.innerHTML = printLogo(false); });\n""", '')
a = rep(a, """  $$('[data-t]', root).forEach((e) => { e.textContent = w[e.dataset.t] ?? ''; });""", '')
a = rep(a, """  const w = words();\n""", '')
a = rep(a, """  document.body.classList.remove('mode-sport', 'mode-chor', 'mode-verein');
  document.body.classList.add('mode-' + (WORDS[S.art] ? S.art : 'sport'));
""", '')
a = rep(a, """  buildRefs();
  buildProducts();
  buildPhones();
""", """  buildContact();
""")
i0 = a.index('const WM = {')
i1 = a.index('};', i0) + 2
a = a[:i0] + """const WM = { // Lage des großen Bandes je Folie (gleitet von Folie zu Folie)
  agenda: [-1112, 458, 4.4, 0, 0.05], partner: [-760, 560, 3.6, -4, 0.04], bav: [1030, -634, 4, 0, 0.035], pflichten: [-720, 466, 4, -4, 0.045],
  nachweis: [1072, -446, 3.6, 4, 0.04], ordnung: [-670, 416, 4, 6, 0.045], analyse: [-762, 458, 4.4, 4, 0.05], gf: [1168, -456, 3.4, 4, 0.04],
  gfbeispiel: [-620, 566, 4, -6, 0.04], tantieme: [1072, -526, 3.6, 6, 0.035], mabav: [-722, 584, 3.4, 8, 0.04], rente: [1072, 174, 3.6, -8, 0.035],
  bkv: [-678, 524, 3.6, 4, 0.04], vorteile: [1030, -634, 4, 0, 0.04], gesamt: [-1112, 458, 4.4, 0, 0.035], kontakt: [1072, -446, 3.6, 4, 0.05],
};""" + a[i1:]

t = rd('titel.js')
t = rep(t, "hooks.titel = (() => {\n  const s = $('#titel');", "function particleLogo(id) {\n  const s = $('#' + id);")
t = t.rstrip()
assert t.endswith('})();'), t[-20:]
t = t[:-5] + '}\n'

c = rd('partC.js')
c = rep(c, "const CHAPTERS = { 1: ['I', 'Wir stellen uns vor'], 2: ['II', 'Wie sieht eure Vereinsstruktur aus?'], 3: ['III', 'Unser Sponsoringkonzept'], 4: ['IV', 'Wie geht es weiter?'] };",
        "const CHAPTERS = { 1: ['I', 'Allgemeines'], 2: ['II', 'Analyse und Zielsetzung'], 3: ['III', 'Geschäftsführerversorgung'], 4: ['IV', 'Tantieme nutzen'], 5: ['V', 'Mitarbeiterkonzept'], 6: ['VI', 'Vorteile auf einen Blick'] };")
i0 = c.index('const IMG_LABELS = {')
i1 = c.index('};', i0) + 2
c = c[:i0] + "const IMG_LABELS = { berater: 'Foto Ansprechpartner' };" + c[i1:]
c = rep(c, "i._t = setTimeout(() => { applySettings(); hooks.schritte.rebuild(); hooks.verein.loadAnswers(); if (slides[cur]) setStep(slides[cur], step, 0, true); }, 250);",
        "i._t = setTimeout(() => { applySettings(); if (slides[cur]) setStep(slides[cur], step, 0, true); }, 250);")
c = rep(c, """$('[data-act="reset-answers"]').addEventListener('click', () => { store.set('answers.' + (S.vereinName || '_'), {}); hooks.verein.loadAnswers(); });\n""", '')
c = rep(c, "applySettings(); hooks.schritte.rebuild(); fillSettings();", "applySettings(); fillSettings();")
i0 = c.index('const NOTES = {')
i1 = c.index('\n};', i0) + 3
c = c[:i0] + """const NOTES = {
  titel: 'Begrüßung und kurze Vorstellung. Ziel des Termins: ein ganzheitliches Konzept für Geschäftsführung und Mitarbeiter vorstellen.',
  agenda: 'Sechs Teile: Allgemeines, Analyse und Zielsetzung, Geschäftsführerversorgung, Tantieme, Mitarbeiterkonzept, Vorteile und Gesamtkonzept.',
  partner: 'Starker Partner für KMU: bald 1 Mio. Vorsorgeverträge, fast 50.000 Kundenunternehmen (Quelle: MetallRente GmbH, Stand 30.09.2021). Rechts die aktuellen Auszeichnungen.',
  bav: 'Ebene 1: arbeitsrechtliche Versorgungszusage zwischen Arbeitgeber und Arbeitnehmer.\\nKlick: § 1 Abs. 1 Satz 3 BetrAVG – der Arbeitgeber haftet auch, wenn die Durchführung nicht unmittelbar über ihn erfolgt (Durchgriffshaftung).\\nKlick: Ebene 2 – Finanzierungsinstrument. Zusage und Finanzierung müssen deckungsgleich sein.',
  pflichten: 'Drei Pflichten des Arbeitgebers – je Klick eine:\\n1. Rechtsanspruch auf bAV (Entgeltumwandlung), § 1a BetrAVG\\n2. Nachweispflicht in Textform, § 2 NachwG\\n3. Auskunftspflichten, § 4a BetrAVG',
  nachweis: 'Nachweisgesetz: wesentliche Arbeitsbedingungen in Textform, Entgeltbestandteile getrennt angeben.\\nKlick: Was das konkret für die bAV bedeutet.',
  ordnung: 'Unsere Empfehlung: eine Versorgungsordnung. Vier Funktionen: klare Regelungen, Informationspflichten einhalten, Administration vereinfachen, Arbeitgeberverpflichtung begrenzen.',
  analyse: 'Zielbild: langfristige, steueroptimierte Versorgung und Absicherung für Geschäftsführung und Mitarbeiter – mitwachsend und liquiditätsschonend. Rechts: unser Marktzugang.',
  gf: 'Geschäftsführerversorgung: arbeitgeberfinanziert, steueroptimiert über die Firma, ohne Belastung des Privatvermögens.',
  gfbeispiel: 'Beispiel: 150 € netto werden zu 420,99 € Bruttobeitrag – Förderquote 64,38 %.\\nKlick: Förderquote und Netto-Brutto-Vergleich.',
  tantieme: 'Tantieme im Geschäftsführervertrag vereinbaren: z. B. 10–20 % des Jahresüberschusses, Regelung vor Beginn des Wirtschaftsjahres, mit dem Steuerberater abstimmen.\\nKlick: Drei Strategien – jedes Jahr neu anpassbar.',
  mabav: 'Muster-Mitarbeiter*in mit 3.500 € brutto: unter 150 € netto, Bruttobeitrag 322 €, Förderquote 53,82 %.\\nKlick: Ergebnis – 1.398 € monatliche Rente (Beispiel, 6 % p. a.).',
  rente: 'Rentenbezug zum 01.01.2062: 322 € monatlich, 142.646 € Einzahlung, 384.591 € Kapitalabfindung, 1.026 € dynamische Rente.\\nKlick: Tabelle mit 3, 6 und 9 % Wertentwicklung.',
  bkv: 'bKV: Mitarbeiterbindung, schnellere Wiedereingliederung, Absicherung ohne Gesundheitsprüfung. Leistungen rundherum.\\nKlick: Wirkung auf Zufriedenheit, Wertschätzung und Weiterempfehlung.',
  vorteile: 'Die acht Vorteile auf einen Blick – kurz zusammenfassen und Rückfragen einsammeln.',
  gesamt: 'Gesamtkonzept – jeder Klick ergänzt einen Baustein: Girokonto (Gehalt, Reserve), Depot, private Altersvorsorge, geförderte Altersvorsorge, Kapitalanlage.',
  kontakt: 'Kontaktdaten übergeben, nächsten Termin vereinbaren.',
  danke: 'Vielen Dank – offene Fragen klären.',
};""" + c[i1:]
c = rep(c, "d.getElementById('notes').textContent = note.replace('über Köln', 'über ' + val('ort'));", "d.getElementById('notes').textContent = note;")
c = rep(c, """  // Standortpunkte vorab berechnen (sonst stockt die Deutschlandkarte beim ersten Öffnen)
  setTimeout(() => hooks.premium.prebuild(), 300);
""", '')
for bad in ['buildRefs', 'buildProducts', 'buildPhones', 'hooks.schritte', 'hooks.verein', 'hooks.premium', 'words()', 'isChor', 'vereinName']:
    pass
js = a + '\n' + t + '\n' + rd('hooks.js') + '\n' + c
for bad in ['buildRefs', 'buildProducts', 'buildPhones', 'hooks.schritte', 'hooks.verein', 'hooks.premium', 'words()', 'isChor(', 'vereinName', 'printLogo']:
    assert bad not in js, bad
open('deck.js', 'w', encoding='utf-8').write(js)
print('ok', len(html), len(css), len(js))
