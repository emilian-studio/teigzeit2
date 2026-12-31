'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], H = 3600e3, KNETEN = 25 / 60;
const nativ = window.webkit?.messageHandlers?.teig;   // Mac-App, sonst Browser

// ---------- Gebäck ----------
// g: Startwerte. prog: [Name, erstes Gehen, Kühlschrank, zweites Gehen] in Stunden
// prog mit fünftem Wert: Stunden für den Vorteig. basis: welches Backzeit-Modell gilt. eich: erprobte Backzeit aus dem Rezept
const ARTEN = {
  papapizza: { n: 'Papas Pizza', stk: 'Pizzen', eins: 'Pizza', form: 'Kugeln formen', basis: 'pizza', ofen: 'pizza', grad: 400, g: { anzahl: 6, gewicht: 240, wasser: 62, salz: 1.4, oel: 2, stock: 9, kalt: 0, stueck: 3, vor: 8 }, gew: [160, 400, 5],
    prog: [['12 Stunden', 3, 0, 3, 6], ['16 Stunden', 5, 0, 3, 8], ['20 Stunden', 9, 0, 3, 8], ['24 Stunden', 9, 0, 3, 12]] },
  papabrot: { n: 'Papas Brot', stk: 'Brote', eins: 'Brot', form: 'Laib formen', basis: 'brot', ofen: 'haus', grad: 220, eich: { min: 40, gewicht: 1150, grad: 220 }, g: { anzahl: 2, gewicht: 1150, wasser: 62, salz: 1.3, oel: 1.5, stock: 10.5, kalt: 0, stueck: 1.5, vor: 8, vollkorn: 8 }, gew: [300, 2500, 50],
    prog: [['12 Stunden', 4.5, 0, 1.5, 6], ['16 Stunden', 6.5, 0, 1.5, 8], ['20 Stunden', 10.5, 0, 1.5, 8], ['24 Stunden', 10.5, 0, 1.5, 12]] },
  pizza: { n: 'Pizza', stk: 'Pizzen', eins: 'Pizza', form: 'Kugeln formen', g: { anzahl: 4, gewicht: 250, wasser: 64, salz: 2.8, oel: 0, stock: 1, kalt: 43, stueck: 4 }, gew: [160, 400, 5],
    prog: [['4 Stunden', 2, 0, 2], ['8 Stunden', 2, 0, 6], ['24 Stunden', 18, 0, 6], ['24 Stunden', 1, 19, 4], ['48 Stunden', 1, 43, 4], ['72 Stunden', 1, 67, 4]] },
  brot: { n: 'Brot', stk: 'Brote', eins: 'Brot', form: 'Laib formen', g: { anzahl: 1, gewicht: 900, wasser: 70, salz: 2, oel: 0, stock: 10.5, kalt: 0, stueck: 1.5 }, gew: [300, 2000, 50],
    prog: [['5 Stunden', 3.5, 0, 1.5], ['12 Stunden', 10.5, 0, 1.5], ['24 Stunden', 22.5, 0, 1.5], ['24 Stunden', 2, 20, 2], ['48 Stunden', 2, 44, 2]] },
  flammkuchen: { n: 'Flammkuchen', stk: 'Flammkuchen', eins: 'Flammkuchen', form: 'Kugeln formen', g: { anzahl: 4, gewicht: 130, wasser: 56, salz: 2, oel: 4, stock: 1, kalt: 21, stueck: 2 }, gew: [80, 300, 5],
    prog: [['4 Stunden', 2.5, 0, 1.5], ['8 Stunden', 6, 0, 2], ['24 Stunden', 1, 21, 2], ['48 Stunden', 1, 45, 2]] },
  broetchen: { n: 'Brötchen', stk: 'Brötchen', eins: 'Brötchen', form: 'Brötchen formen', g: { anzahl: 9, gewicht: 90, wasser: 62, salz: 2, oel: 2, stock: 11, kalt: 0, stueck: 1 }, gew: [50, 150, 5],
    prog: [['5 Stunden', 4, 0, 1], ['12 Stunden', 11, 0, 1], ['14 Stunden', 1, 12, 1], ['24 Stunden', 1.5, 21.5, 1]] },
  focaccia: { n: 'Focaccia', stk: 'Bleche', eins: 'Focaccia', form: 'Aufs Blech geben', g: { anzahl: 1, gewicht: 800, wasser: 75, salz: 2.2, oel: 4, stock: 1.5, kalt: 19.5, stueck: 3 }, gew: [400, 1500, 50],
    prog: [['6 Stunden', 4, 0, 2], ['24 Stunden', 1.5, 19.5, 3], ['48 Stunden', 1.5, 43.5, 3]] }
};
const JE = ['anzahl', 'gewicht', 'wasser', 'salz', 'oel', 'stock', 'kalt', 'stueck', 'vor', 'vollkorn'], OHNE = { vor: 0, vollkorn: 0 };
const basis = art => ARTEN[art].basis || art;

// ---------- Texte ----------
const std = v => { const m = Math.round(v * 60), h = Math.floor(m / 60), r = m % 60; return h ? h + ' h' + (r ? ' ' + r + ' min' : '') : r + ' min'; };
const zahl = (v, n = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });
const knapp = v => zahl(v, v % 1 ? 1 : 0);
const gramm = v => zahl(v, v < 1 ? 2 : v < 20 ? 1 : 0) + ' g';
const grad = v => knapp(v) + ' °C';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Backzeit: unter 3 min auf 5 s, unter 12 min auf halbe Minuten, sonst auf ganze
const dauer = m => {
  if (m < 3) { const s = Math.round(m * 12) * 5; return s < 100 ? s + ' s' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`; }
  return m < 12 ? knapp(Math.round(m * 2) / 2) + ' min' : Math.round(m) + ' min';
};
const pro = () => z.stufe === 'pro';

const REGLER = {
  temp: [['raum', 'Raumtemperatur', 16, 32, 0.5, grad], ['kuehl', 'Kühlschranktemperatur', 2, 12, 0.5, grad]],
  phasen: [['stock', 'Stockgare, ganzer Teig', 0.5, 30, 0.5, std], ['kalt', 'Kühlschrank', 0, 96, 0.5, v => v ? std(v) : 'nein'], ['stueck', 'Stückgare, geformt', 0.5, 24, 0.5, std]],
  zutat: [['wasser', 'Wasser', 50, 85, 1, v => v + ' %'], ['salz', 'Salz', 1, 3.5, 0.1, v => zahl(v, 1) + ' %'], ['oel', 'Olivenöl', 0, 8, 0.5, v => zahl(v, 1) + ' %'], ['vollkorn', 'Vollkorn vom Mehl', 0, 40, 1, v => v ? v + ' %' : 'keins']],
  zwei: [['vor', 'Vorteig', 4, 16, 0.5, std], ['haupt', 'Hauptteig', 5, 16, 0.5, std]],
  kneten: [['teig', 'Teig nach dem Kneten', 18, 28, 0.5, grad]],
  grad: [['grad', 'Temperatur', 180, 500, 5, grad]]
};
const TEIGREGLER = ['temp', 'phasen', 'zutat', 'kneten'].flatMap(k => REGLER[k]);

// ---------- Zustand ----------
let z = {
  stufe: 'einfach', art: 'papapizza', je: {}, ...OHNE, ...ARTEN.papapizza.g, raum: 21, kuehl: 5, teig: 24, maschine: 0, hefeart: 'frisch', modus: 'hefe', hefeG: 1, essen: 0, lauf: 0, korr: 1, vorschlag: 0,
  bart: 'papapizza', bgew: 240, ofen: 'pizza', grade: {}, unter: {}, belag: 1, braun: 1, umluft: 0, timer: { ende: 0, dauer: 0, wechsel: 0, text: '' },
  oefen: [{ id: 'pizza', name: 'Pizzaofen', max: 450, typ: 'pizza', korr: 0 }, { id: 'haus', name: 'Haushaltsofen', max: 250, typ: 'haus', korr: 0 }], buch: []
};
try {
  const d = window.TEIG_DATEN || (!nativ && JSON.parse(localStorage.getItem('teigzeit2')));
  if (d) for (const k in z) if (typeof d[k] === typeof z[k] && d[k] !== null && Array.isArray(d[k]) === Array.isArray(z[k])) z[k] = d[k];
} catch (e) {}
if (!ARTEN[z.art]) z.art = 'pizza';
if (!ARTEN[z.bart]) z.bart = z.art;
if (!z.oefen.length) z.oefen = [{ id: 'haus', name: 'Haushaltsofen', max: 250, typ: 'haus', korr: 0 }];

let uhrwerk;
function sichern() {
  clearTimeout(uhrwerk);
  uhrwerk = setTimeout(() => { if (nativ) nativ.postMessage({ typ: 'sichern', daten: JSON.stringify(z, null, 1) }); else try { localStorage.setItem('teigzeit2', JSON.stringify(z)); } catch (e) {} }, 200);
}

// ---------- Zeiten ----------
const gesamt = p => p.stock + p.kalt + p.stueck;
const vorlauf = p => KNETEN + (p.vor || 0);   // vom ersten Handgriff bis zum fertig gekneteten Teig
const planStart = p => p.essen - gesamt(p) * H;
const uhr = ms => new Date(ms).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const tag = ms => { const a = new Date(ms).setHours(12, 0, 0, 0), b = new Date().setHours(12, 0, 0, 0), d = Math.round((a - b) / 24 / H); return d === 0 ? 'heute' : d === 1 ? 'morgen' : new Date(ms).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }); };
const lokal = ms => new Date(ms - new Date(ms).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const fensterText = (s, f) => { const a = s + f.von * H, b = s + f.bis * H, zwei = tag(a) !== tag(b); return `${zwei ? tag(a) + ' ' : ''}${uhr(a)} bis ${zwei ? tag(b) + ' ' : ''}${uhr(b)} Uhr`; };
const nachts = ms => { const d = new Date(ms), h = d.getHours() + d.getMinutes() / 60; return h < 6.5 || h >= 23; };
// Gleiche Uhrzeit, frühester Tag, an dem der Teig noch rechtzeitig fertig wird
function machbar() {
  if (z.lauf) return;
  const d = new Date(z.essen || new Date().setHours(19, 0, 0, 0)), n = new Date();
  d.setFullYear(n.getFullYear(), n.getMonth(), n.getDate());
  const g = gesamt(rechnen().p);
  while (d - n < (g + vorlauf(z)) * H) d.setDate(d.getDate() + 1);
  z.essen = +d;
}

// ---------- Backen ----------
const ofen = () => z.oefen.find(o => o.id === z.ofen) || z.oefen[0];
function backen(art, gewicht, o = ofen(), g) {
  const A = ARTEN[art], key = o.id + '-' + art; art = basis(art);
  const r = Back.bereich(art, o.max), wahl = Back.unterlagen(art, o.typ), eich = A.eich ? A.eich.min / Back.backzeit({ art, ...A.eich, unter: 'blech' }).min : 1;
  g = Math.max(r.min, Math.min(r.max, g ?? z.grade[key] ?? (A.grad && o.id === A.ofen ? A.grad : r.tipp)));
  const unter = wahl.includes(z.unter[key]) ? z.unter[key] : wahl[0], belegt = art === 'pizza' || art === 'flammkuchen';
  const umluft = o.typ === 'haus' && unter !== 'topf' ? z.umluft : 0;
  const zeit = Back.backzeit({ art, gewicht, grad: g, unter, umluft, korr: o.korr, belag: belegt ? z.belag : 1, braun: z.braun });
  return { o, art, gewicht, key, r, wahl, unter, grad: g, umluft, belegt, eich, T: zeit.T, min: zeit.min * eich, von: zeit.von * eich, bis: zeit.bis * eich, vor: Back.vorheizen(o.typ, unter, g) };
}
const UNAME = { stein: 'Stein', stahl: 'Stahl', blech: 'Blech', topf: 'Topf' };
function backSchritte(b) {
  const auf = { stein: 'auf den heißen Stein', stahl: 'auf den heißen Stahl', blech: b.art === 'brot' ? 'auf das Blech' : b.art === 'broetchen' ? 'auf dem Blech' : 'auf dem Blech in den Ofen', topf: 'in den heißen Topf' }[b.unter], d = dauer(b.min);
  const s = [`${esc(b.o.name)} ${b.vor} Minuten auf ${grad(b.grad)} vorheizen${b.unter === 'blech' ? '' : `, ${UNAME[b.unter]} mit aufheizen`}.`];
  if (b.art === 'pizza' || b.art === 'flammkuchen') {
    s.push(b.art === 'pizza' ? `Pizza belegen und ${auf} schieben.` : `Teig sehr dünn ausrollen, dünn belegen und ${auf} schieben.`);
    if (b.grad >= 330) s.push(`Alle ${b.min < 2 ? '20' : '30'} Sekunden drehen, sonst verbrennt die Seite an der Flamme.`);
    s.push(`Nach ${dauer(b.von)} das erste Mal schauen, fertig nach etwa ${d}.`);
  } else if (b.art === 'brot') {
    s.push(`Laib einschneiden und ${auf} geben.`);
    s.push(b.unter === 'topf' ? `${dauer(b.min * .6)} mit Deckel backen, dann Deckel abnehmen und ${dauer(b.min * .4)} offen fertig backen.` : `Die ersten 10 Minuten mit Dampf backen: ein halbes Glas Wasser in eine heiße Schale im Ofen gießen. Danach Dampf ablassen.`);
    s.push(`Fertig nach etwa ${d}. Klopf unten auf das Brot: Es soll hohl klingen.`, 'Mindestens eine Stunde auf einem Gitter auskühlen lassen.');
  } else if (b.art === 'broetchen') s.push(`Einschneiden, mit Wasser besprühen und ${auf} backen.`, `Fertig nach etwa ${d}, wenn sie goldbraun sind.`);
  else s.push('Mit Öl beträufeln und mit den Fingern Dellen eindrücken.', `Fertig nach etwa ${d}, wenn Rand und Boden goldbraun sind.`);
  const k = Back.kern(b.art); if (k) s.push(`Mit Thermometer: innen ${k}.`);
  return s;
}

// ---------- Teig rechnen ----------
const loest = art => basis(art) === 'pizza' || art === 'flammkuchen' ? 'stueck' : 'stock';   // Phase, die sich bei „Hefe vorgeben“ anpasst
function rechnen(q = z) {
  let p = { ...q }, prozent, fehler; let feld = loest(q.art);
  if (q.vor) feld = 'stock';
  if (q.modus === 'zeit' && q.vor) {
    const r = Teig.vorteigFuer(q, q.hefeG, z.korr); if (r.fehler) fehler = r.fehler; else p.stock = Math.max(.5, Math.round(r.stunden * 12) / 12);
  } else if (q.modus === 'zeit') {
    let r = Teig[feld + 'Fuer'](q, q.hefeG / z.korr);
    // Mehr als 8 Stunden als Kugel laufen breit, dann lieber den ganzen Teig länger gehen lassen
    if (feld === 'stueck' && (r.stunden > 8 || r.fehler === 'wenig')) { const s = Teig.stockFuer({ ...q, stueck: Math.min(8, q.stueck) }, q.hefeG / z.korr); if (!s.fehler) { r = s; feld = 'stock'; p.stueck = Math.min(8, q.stueck); } }
    if (r.fehler) fehler = r.fehler; else { p[feld] = Math.max(1 / 12, Math.round(r.stunden * 12) / 12); prozent = r.prozent * z.korr; }
  }
  const e = gesamt(p), pts = Teig.verlauf(p, Math.max(6, e * 0.4)), ende = Teig.bei(pts, e);
  let vt = null;
  if (p.vor && !fehler) { vt = Teig.vorteig(p, Teig.hefeFuer(ende.eff, p.salz) * z.korr); prozent = vt.gesamt; }
  if (prozent == null) prozent = fehler ? q.hefeG / Teig.FAKTOR[q.hefeart] / Teig.rezept(q, 0).mehl * 100 : Teig.hefeFuer(ende.eff, p.salz) * z.korr;
  return { p, e, vt, lang: e + p.vor, pts, ende, prozent, fehler, feld, start: planStart(p), fenster: Teig.fenster(pts, ende.eff), rez: Teig.rezept(p, prozent), wt: Teig.wasserTemp(p) };
}
let akt;

function schritte(p, start, wt, bk = backen(p.art, p.gewicht)) {
  const e = gesamt(p), viele = p.anzahl > 1, art = basis(p.art), laib = art === 'brot' || art === 'focaccia', w = (a, b) => pro() ? a : b;
  const s = [...(p.vor ? [[-vorlauf(p), 'Vorteig mischen', 'Mehl, Wasser und die ganze Hefe für den Vorteig verrühren, bis kein trockenes Mehl mehr da ist. Abdecken und bei Zimmertemperatur stehen lassen. Fertig ist er, wenn er viele Blasen hat und in der Mitte gerade leicht einsinkt.']] : []),
    [-KNETEN, p.vor ? 'Hauptteig kneten' : 'Teig kneten', `${p.vor ? 'Alle restlichen Zutaten zum Vorteig geben. ' : ''}Nimm Wasser mit etwa ${zahl(wt)} °C. Alles 10 bis 15 Minuten glatt kneten.${pro() ? ` Der Teig soll danach etwa ${grad(p.teig)} haben.` : ''}`],
    [0, w('Stockgare beginnt', 'Teig gehen lassen'), 'Schüssel abdecken und bei Raumtemperatur stehen lassen.' + (art === 'brot' && p.stock > 1.5 ? ' In der ersten Stunde ein- bis zweimal von allen Seiten zur Mitte falten.' : '')]];
  if (p.kalt) s.push([p.stock, 'In den Kühlschrank', 'Luftdicht abdecken. Der Teig kühlt nur langsam ab und geht anfangs weiter.']);
  s.push([p.stock + p.kalt, ARTEN[p.art].form, (p.kalt ? 'Aus dem Kühlschrank holen. ' : '') + (art === 'focaccia' ? 'Teig auf ein geöltes Blech geben und sanft auseinanderziehen.' : viele ? 'Teig teilen und jedes Stück straff rund formen.' : 'Teig straff in Form bringen.') + ' Abdecken und weitergehen lassen.']);
  if (p.stueck * 60 > bk.vor) s.push([e - bk.vor / 60, 'Ofen vorheizen', `${bk.o.name} auf ${grad(bk.grad)}${bk.unter === 'blech' ? '' : `, ${UNAME[bk.unter]} mit aufheizen`}.`]);
  s.push([e, 'Backen', `Etwa ${dauer(bk.min)} bei ${grad(bk.grad)}${viele && !laib && art !== 'broetchen' ? ' je Stück' : ''}. Vorher Fingerprobe: Drück den Teig leicht ein. Kommt die Delle langsam zurück, ist er so weit. Springt sie sofort zurück, noch warten.`]);
  if (art === 'brot') s.push([e + bk.min / 60, 'Brot aus dem Ofen', 'Auf einem Gitter mindestens eine Stunde auskühlen lassen, erst dann anschneiden.']);
  return s.map(([t, n, x]) => ({ t, ms: start + t * H, n, x }));
}
const nachtSchritte = (p, bk) => schritte(p, planStart(p), 20, bk).filter(s => nachts(s.ms));
// Kleinste Änderung der Gehzeit, bei der kein Handgriff nachts anfällt
function tagsueber(p, bk = backen(p.art, p.gewicht)) {
  let best = null;
  const feld = p.kalt ? 'kalt' : 'stock', spiel = p.kalt ? 14 : Math.min(8, gesamt(p) / 3), mind = Math.min(2, p.stueck);
  for (let a = -spiel; a <= spiel; a += 0.5) for (let b = -2; b <= 6; b += 0.5) {
    const q = { ...p, [feld]: Math.round((p[feld] + a) * 2) / 2, stueck: p.stueck + b };
    if (q[feld] < (p.kalt ? 6 : 1) || q.stueck < mind || q[feld] > (p.kalt ? 96 : 30) || q.stueck > 24) continue;
    if (planStart(q) - vorlauf(q) * H < Date.now() || nachtSchritte(q, bk).length) continue;
    const kosten = Math.abs(a) + 2 * Math.abs(b);
    if (!best || kosten < best.kosten) best = { kosten, q };
  }
  // Geht es bei Raumtemperatur nicht auf, dann über Nacht in den Kühlschrank
  if (!best && !p.kalt) return tagsueber({ ...p, stock: 1, kalt: 19, stueck: loest(p.art) === 'stueck' ? 4 : 2 }, bk);
  return best?.q;
}

// ---------- Anzeige ----------
function hinweis(sel, text, knopf, tun) {
  const h = $(sel); h.hidden = !text; if (!text) return;
  h.firstElementChild.textContent = text; const b = h.children[1]; if (b) { b.hidden = !knopf; b.textContent = knopf || ''; b.onclick = tun; }
}
const druecken = (b, an) => b.setAttribute('aria-pressed', !!an);
function setzeRegler(k, v, text, zu) {
  const i = $('#' + k), r = i.closest('.regler'); i.value = v; r.querySelector('output').textContent = text; r.querySelectorAll('input,button').forEach(x => x.disabled = zu);
}
const hefeName = () => z.hefeart === 'frisch' ? 'Frischhefe' : 'Trockenhefe';

// Ringabschnitte [Anteil, Farbe]; stand 0 bis 1 zeigt, wie viel davon schon geschafft ist. Kurze Abschnitte bleiben sichtbar.
function ring(sel, teile, stand, mitte) {
  const R = 97, U = 2 * Math.PI * R, summe = teile.reduce((a, t) => a + t[0], 0), roh = teile.map(t => Math.max(t[0] / summe, .035)), s = roh.reduce((a, b) => a + b, 0), luecke = teile.length > 1 ? 4 : 0;
  const bogen = (a, l, c, o) => l * U - luecke <= 0 ? '' : `<circle cx="114" cy="114" r="${R}" fill="none" stroke="${c}" stroke-width="22" opacity="${o}" stroke-dasharray="${(l * U - luecke).toFixed(2)} ${U.toFixed(2)}" stroke-dashoffset="${(-a * U).toFixed(2)}"/>`;
  let a = 0, zeit = 0, x = '';
  teile.forEach((t, i) => { const l = roh[i] / s, d = t[0] / summe, f = Math.max(0, Math.min(1, (stand - zeit) / d)); if (stand < 1) x += bogen(a, l, t[1], .22); if (f > 0) x += bogen(a, f < 1 ? Math.max(l * f, .012 + luecke / U) : l, t[1], 1); a += l; zeit += d; });
  $(sel).innerHTML = `<svg viewBox="0 0 228 228" aria-hidden="true">${x}</svg><div>${mitte}</div>`;
}

function zeigen() {
  akt = rechnen(); const { p, e, vt, lang, fehler, rez, start, fenster, prozent } = akt, laeuft = !!z.lauf, A = ARTEN[z.art], bk = backen(z.art, z.gewicht), jetzt = Date.now();
  document.documentElement.dataset.stufe = z.stufe;
  $$('[data-stufe]').filter(b => b.tagName === 'BUTTON').forEach(b => druecken(b, b.dataset.stufe === z.stufe));
  $$('.eingabe').forEach(f => f.disabled = laeuft);
  $$('[data-arten=teig] button').forEach(b => { druecken(b, b.dataset.art === z.art); b.disabled = laeuft && b.dataset.art !== z.art; });
  $$('[data-feld]').forEach(w => [...w.children].forEach(b => druecken(b, b.dataset.w === String(z[w.dataset.feld]))));

  // Kopf mit Ring: Anteile der Gehphasen, bei laufendem Teig der Fortschritt
  const zeit = z.modus === 'zeit', los = start - vorlauf(p) * H, anfang = p.vor ? los : start, stand = laeuft ? Math.max(0, Math.min(1, (jetzt - anfang) / (p.essen - anfang))) : 1;
  const phasen = [[p.vor, 'var(--vor)', 'Vorteig'], [p.stock, 'var(--raum)', 'Ganzer Teig'], [p.kalt, 'var(--kalt)', 'Kühlschrank'], [p.stueck, 'var(--form)', 'Geformt']].filter(x => x[0]);
  $('#titel').textContent = z.art === 'focaccia' ? 'Focaccia' : A.n + 'teig';
  if (fehler) {
    ring('#ring', [[1, 'var(--kachel)']], 1, `<b class="lang">Geht nicht auf</b>`); $('#leg').textContent = '';
    $('#unter').textContent = fehler === 'viel' ? 'Mit so viel Hefe ist der Teig schon vor dem Formen reif.' : 'Mit so wenig Hefe wird der Teig auch nach drei Tagen nicht reif.';
  } else {
    ring('#ring', phasen, stand, zeit ? `<b class="lang">${std(lang)}</b><span>Gehzeit</span><em>${gramm(z.hefeG)} Hefe</em>` : `<b>${gramm(rez.hefe)}</b><span>${hefeName()}</span><em>${std(lang)}</em>`);
    $('#leg').innerHTML = phasen.map(([h, c, n]) => `<span style="--c:${c}">${n} ${std(h)}</span>`).join('');
    $('#unter').textContent = laeuft ? `In den Ofen ${tag(p.essen)} um ${uhr(p.essen)} Uhr.` : `${p.vor ? 'Mische den Vorteig' : 'Knete'} ${tag(los)} um ${uhr(los)} Uhr, dann kommt der Teig ${tag(p.essen)} um ${uhr(p.essen)} Uhr in den Ofen.`;
  }
  $('#s-zeit').textContent = fehler ? 'geht nicht auf' : p.vor ? `${std(p.vor)} + ${std(e)}` : std(e); $('#s-menge').textContent = `${z.anzahl} × ${zahl(z.gewicht)} g`;

  // Programme mit der jeweiligen Hefemenge
  $('#programme').hidden = zeit; $('#hefebox').hidden = !zeit;
  $('#programme').innerHTML = zeit ? '' : A.prog.map(([n, stock, kalt, stueck, vor = 0], i) => {
    const q = { ...z, stock, kalt, stueck, vor }, v = Teig.verlauf(q), b = Teig.hefeFuer(v[v.length - 1].eff, q.salz) * z.korr, h = Teig.rezept(q, vor ? Teig.vorteig(q, b).gesamt : b).hefe;
    return `<button data-i="${i}" aria-pressed="${stock === z.stock && kalt === z.kalt && stueck === z.stueck && vor === z.vor}"><i></i><span><b>${n}</b><small>${vor ? `${std(vor)} Vorteig, ${std(stock + stueck)} Hauptteig` : kalt ? 'im Kühlschrank' : stock + stueck > 9 ? 'bei Raumtemperatur, wenig Hefe' : 'bei Raumtemperatur'}</small></span><em>${gramm(h)}<small>Hefe</small></em></button>`;
  }).join('');
  if (document.activeElement !== $('#hefeG')) $('#hefeG').value = z.hefeG;
  $$('#hefeschnell button').forEach(b => druecken(b, +b.dataset.g === z.hefeG));
  $('#hefeerg').textContent = fehler ? 'Kein Ergebnis mit dieser Menge.' : `Der ${p.vor ? 'Hauptteig' : 'Teig'} braucht ${std(e)}: ${std(p.stock)} am Stück${p.kalt ? `, ${std(p.kalt)} im Kühlschrank` : ''}, ${std(p.stueck)} geformt.`;

  for (const [k, , , , , f] of TEIGREGLER) {
    const fest = zeit && k === akt.feld;
    setzeRegler(k, fest && !fehler ? p[k] : z[k], fest && fehler ? 'geht nicht auf' : f(fest ? p[k] : z[k]), fest || (k === 'kuehl' && !z.kalt));
  }
  $('#zwei').hidden = !z.vor; setzeRegler('vor', z.vor, std(z.vor)); setzeRegler('haupt', gesamt(p), fehler ? 'geht nicht auf' : std(e), zeit);
  for (const k of ['anzahl', 'gewicht']) if (document.activeElement !== $('#' + k)) $('#' + k).value = z[k];
  $('#s-temp').textContent = z.kalt ? `${grad(z.raum)}, ${grad(z.kuehl)}` : grad(z.raum);
  $('#s-phasen').textContent = [p.stock, p.kalt, p.stueck].filter(Boolean).map(std).join(' + ');
  $('#s-hefeart').textContent = hefeName();
  $('#s-zutat').textContent = `${z.wasser} %, ${zahl(z.salz, 1)} %, ${zahl(z.oel, 1)} %`;
  $('#s-kneten').textContent = `${z.maschine ? 'Maschine' : 'von Hand'}, Wasser ${zahl(akt.wt)} °C`;
  $('#s-kurve').textContent = fehler ? '' : `gut von ${uhr(start + fenster.von * H)} bis ${uhr(start + fenster.bis * H)}`;

  // Hinweise
  const nacht = laeuft || fehler ? [] : nachtSchritte(p, bk), spaet = !laeuft && los < jetzt - 6e4;
  const h = laeuft ? [] : fehler ? [fehler === 'viel' ? 'Nimm weniger Hefe oder lass den Teig kürzer gehen.' : 'Nimm mehr Hefe oder stell den Teig wärmer.']
    : spaet ? [`Dafür hättest du ${tag(los)} um ${uhr(los)} Uhr ${p.vor ? 'den Vorteig mischen' : 'kneten'} müssen.`, 'Ab jetzt rechnen', abJetzt]
    : prozent > 3 ? ['So kurz braucht der Teig sehr viel Hefe und schmeckt danach. Lass ihn lieber eine Stunde länger gehen.']
    : akt.ende.alter > 45 ? ['So lange im Warmen hält kaum ein Mehl durch, der Teig wird klebrig. Kürzer gehen lassen oder den Kühlschrank nutzen.']
    : nacht.length ? (() => { const q = z.modus === 'hefe' && tagsueber(p, bk); return [`„${nacht[0].n}“ fällt auf ${uhr(nacht[0].ms)} Uhr nachts.`, q && `Auf ${std(gesamt(q))}${q.kalt && !p.kalt ? ' mit Kühlschrank' : ''} ändern`, () => { z.stock = q.stock; z.kalt = q.kalt; z.stueck = q.stueck; neu(); }]; })() : [];
  hinweis('#hinweis', ...h); hinweis('#p-hinweis', ...h);

  // Abwiegen, bei Rezepten mit Vorteig in zwei Schritten
  const kachel = ([n, v, x]) => `<div${x ? ' class="hefe"' : ''}><span>${n}</span><b>${gramm(v)}</b></div>`, mv = vt ? rez.mehl * vt.anteil : 0, wv = vt ? mv : rez.wasser, hv = vt ? rez.hefe * vt.hefe / vt.gesamt : rez.hefe;
  const korn = rez.mehl * z.vollkorn / 100, weiss = z.vollkorn ? 'Weißmehl' : basis(z.art) === 'pizza' && p.vor ? 'Pizzamehl' : 'Mehl';
  if (vt) $('#rezept').innerHTML = '<h2>1. Vorteig</h2>' + [[weiss, mv], ['Wasser', wv], [hefeName(), hv, 1]].map(kachel).join('')
    + '<h2>2. Hauptteig dazu</h2>' + [[weiss, rez.mehl - mv - korn], ...(korn ? [['Vollkornmehl', korn]] : []), ['Wasser', rez.wasser - wv], ['Salz', rez.salz], ...(p.oel ? [['Olivenöl', rez.oel]] : []), ...(vt.extra ? [[hefeName() + ' extra', rez.hefe - hv, 1]] : [])].map(kachel).join('');
  else $('#rezept').innerHTML = [[weiss, rez.mehl - korn], ...(korn ? [['Vollkornmehl', korn]] : []), ['Wasser', rez.wasser], ['Salz', rez.salz], ...(p.oel ? [['Olivenöl', rez.oel]] : []), [hefeName(), rez.hefe, 1]]
    .map(kachel).join('');
  // Eine einzelne Kachel am Ende eines Abschnitts über beide Spalten ziehen
  if (vt) { let n = 0; for (const k of $('#rezept').children) { n = k.tagName === 'H2' ? 0 : n + 1; if (n % 2 && (!k.nextElementSibling || k.nextElementSibling.tagName === 'H2')) k.style.gridColumn = '1/-1'; } }
  const ml = hv * 100, gl = Math.ceil(hv); $('#d-loesung').hidden = hv >= 2 || ml > wv;
  $('#loesung').textContent = `Löse ${gl} g Hefe in ${99 * gl} g Wasser auf und rühr gut um. Davon gibst du ${zahl(ml)} g in den ${vt ? 'Vorteig' : 'Teig'} und nimmst dort nur noch ${zahl(wv - ml * .99)} g normales Wasser dazu. Den Rest der Lösung schüttest du weg.`;
  const m = Teig.mehlTipp(akt.ende.alter), belegt = loest(z.art) === 'stueck';
  $('#s-mehl').textContent = belegt ? (pro() ? m.w : 'Eiweiß ' + m.eiweiss) : 'Type 550';
  $('#mehl').textContent = belegt ? `Nimm Pizzamehl (Tipo 00) oder Type 550 mit ${m.eiweiss} Eiweiß, das steht hinten auf der Packung. Je länger der Teig geht, desto mehr Eiweiß braucht er.${pro() ? ` Backstärke ${m.w}, Hefeanteil ${zahl(prozent * Teig.FAKTOR[z.hefeart], 3)} %.` : ''}`
    : `Weizenmehl Type 550 klappt immer. Bis zu ein Drittel kannst du durch Vollkorn oder Roggen ersetzen, dann 2 bis 3 % mehr Wasser nehmen und früher nachschauen: Vollkorn geht schneller.${pro() ? ` Hefeanteil ${zahl(prozent * Teig.FAKTOR[z.hefeart], 3)} %.` : ''}`;

  // Zeitplan
  const liste = schritte(p, start, akt.wt, bk), offen = $$('#plan details').map(d => d.open);
  if (document.activeElement !== $('#essen')) $('#essen').value = lokal(z.essen);
  $('#start').textContent = p.vor ? 'Vorteig ist gemischt, Uhr starten' : 'Teig ist geknetet, Uhr starten'; $('#start').hidden = $('#jetzt').hidden = laeuft; $('#start').disabled = !!fehler; $('#stopp').hidden = !laeuft; $('#kalender').hidden = !!nativ || !!fehler;
  $('#plan').innerHTML = fehler ? '' : liste.map((s, i) => `<li class="${nachts(s.ms) ? 'nacht ' : ''}${s.ms < jetzt && laeuft ? 'vorbei' : ''}" style="--c:${s.t < -KNETEN ? 'var(--vor)' : s.t < 0 ? '#8e8e93' : s.t < p.stock ? 'var(--raum)' : s.t < p.stock + p.kalt ? 'var(--kalt)' : s.t < e ? 'var(--form)' : 'var(--gut)'}"><time>${uhr(s.ms)}<small>${tag(s.ms)}</small></time><details${offen[i] ? ' open' : ''}><summary><span>${s.n}</span></summary><div>${esc(s.x)}</div></details></li>`).join('');
  $('#band').hidden = $('#p-ring').hidden = !laeuft;
  if (laeuft) {
    const n = liste.find(s => s.ms > jetzt), r = Teig.reife(Teig.bei(akt.pts, (jetzt - start) / H).eff, akt.ende.eff);
    const t = n ? `${n.n} in ${std(Math.max(1 / 60, (n.ms - jetzt) / H))}` : jetzt < start + fenster.bis * H ? 'Der Teig ist reif' : 'Der Teig ist überreif';
    $('#p-titel').textContent = A.n + 'teig läuft'; ring('#p-ring', phasen, stand, n ? `<b class="lang">${std(Math.max(1 / 60, (n.ms - jetzt) / H))}</b><span>bis</span><em>${n.n}</em>` : `<b class="lang">${jetzt < start + fenster.bis * H ? 'reif' : 'überreif'}</b><span>jetzt backen</span>`); $('#band').textContent = `${A.n}teig läuft: ${t}`;
    $('#p-unter').textContent = jetzt < start ? 'Der Vorteig arbeitet. Er ist gut, wenn er viele Blasen hat und in der Mitte leicht einsinkt.' : `Der Teig ist zu etwa ${zahl(Math.min(r * 100, 200))} % reif. Gut backen lässt er sich ungefähr von ${fensterText(start, fenster)}.`;
  } else {
    $('#p-titel').textContent = 'Zeitplan'; $('#p-unter').textContent = fehler ? 'Erst muss die Hefemenge aufgehen.' : `${A.n}, ${std(lang)} Gehzeit. Gut backen lässt sich der Teig ungefähr von ${fensterText(start, fenster)}.`;
  }
  zeigeBacken(); zeigeBuch(); malen();
}

function zeigeBacken() {
  const b = backen(z.bart, z.bgew), A = ARTEN[z.bart], r = REGLER.grad[0]; z.ofen = b.o.id;
  $$('[data-arten=backen] button').forEach(x => druecken(x, x.dataset.art === z.bart));
  $('#b-unter').textContent = `${A.eins} mit ${zahl(z.bgew)} g Teig bei ${grad(b.grad)}, ${b.o.name}. Je nach Ofen zwischen ${dauer(b.von)} und ${dauer(b.bis)}.`;
  const brotig = !b.belegt;
  hinweis('#b-hinweis', b.o.typ === 'pizza' && brotig ? `Bei voller Hitze verbrennt ${A.n} außen, bevor es innen gar ist. Lass den Pizzaofen auf ${grad(b.grad)} abkühlen, miss den Stein und mach die Flamme klein oder aus.` : b.o.max < b.r.min ? `${b.o.name} erreicht die nötigen ${grad(b.r.min)} nicht.` : '');
  $('#ofenwahl').innerHTML = z.oefen.map(o => `<button data-id="${esc(o.id)}" aria-pressed="${o === b.o}">${esc(o.name)}<small>bis ${zahl(o.max)} °C</small></button>`).join('');
  $('#grad').min = b.r.min; $('#grad').max = b.r.max; r[2] = b.r.min; r[3] = b.r.max; setzeRegler('grad', b.grad, grad(b.grad), b.r.min === b.r.max);
  if (document.activeElement !== $('#bgew')) $('#bgew').value = z.bgew;
  $('#unterbox').hidden = b.wahl.length < 2;
  $('#unterlage').innerHTML = b.wahl.map(u => `<button data-u="${u}" aria-pressed="${u === b.unter}">${UNAME[u]}</button>`).join('');
  $$('[data-back]').forEach(w => [...w.children].forEach(x => druecken(x, +x.dataset.w === z[w.dataset.back])));
  $('#belagbox').hidden = !b.belegt; $('#umluftbox').hidden = b.o.typ !== 'haus' || b.unter === 'topf';
  $('#s-genau').textContent = z.belag === 1 && z.braun === 1 && !b.umluft ? 'normal' : 'angepasst';
  $('#b-schritte').innerHTML = backSchritte(b).map(s => `<li>${s}</li>`).join('');
  // Vergleich über alle Öfen
  const alle = z.oefen.map(o => backen(z.bart, z.bgew, o)), von = Math.min(...alle.map(x => x.r.min)), bis = Math.max(...alle.map(x => x.r.max)), weite = bis - von > 120 ? 25 : 10, werte = [von];
  for (let t = Math.floor(von / weite + 1) * weite; t < bis; t += weite) if (t - von > 5) werte.push(t);
  werte.push(bis);
  $('#tabelle').innerHTML = `<tr><th>Temperatur</th>${z.oefen.map(o => `<th>${esc(o.name)}</th>`).join('')}</tr>` + werte.map(t => `<tr${Math.abs(t - b.grad) < weite / 2 ? ' class="da"' : ''}><th scope="row">${grad(t)}</th>${alle.map(x => `<td>${t > x.r.max || t > x.o.max ? '–' : dauer(backen(z.bart, z.bgew, x.o, t).min)}</td>`).join('')}</tr>`).join('');
  $('#b-formel').textContent = `Richtwert für ${zahl(Back.ART[b.art].ref)} g auf heißem Stein, zwischen bekannten Temperaturen interpoliert. Mehr Teig verlängert die Zeit mit (Gewicht / ${zahl(Back.ART[b.art].ref)} g) hoch ${zahl(Back.ART[b.art].exp, 1)}. Umluft zählt wie 20 °C mehr. Gerechnet wird gerade mit ${grad(b.T)}.${b.eich === 1 ? '' : ` Dazu Faktor ${zahl(b.eich, 2)}, damit die 40 Minuten bei 220 °C aus dem Rezept herauskommen.`}`;
  zeigeTimer(b);
}

// ---------- Backtimer ----------
let ton, wach, takt;
const backTeile = b => b.art !== 'brot' ? [[1, 'var(--form)']] : b.unter === 'topf' ? [[.6, 'var(--raum)'], [.4, 'var(--form)']] : [[10 / b.min, 'var(--kalt)'], [1 - 10 / b.min, 'var(--form)']];
function zeigeTimer(b = backen(z.bart, z.bgew)) {
  const an = z.timer.ende > 0; $('#t-start').hidden = an; $('#t-stopp').hidden = $('#t-text').hidden = !an; clearInterval(takt);
  $('#b-leg').innerHTML = an || b.art !== 'brot' ? '' : b.unter === 'topf' ? `<span style="--c:var(--raum)">mit Deckel ${dauer(b.min * .6)}</span><span style="--c:var(--form)">offen ${dauer(b.min * .4)}</span>` : `<span style="--c:var(--kalt)">mit Dampf 10 min</span><span style="--c:var(--form)">ohne Dampf ${dauer(b.min - 10)}</span>`;
  if (an) { takt = setInterval(ticken, 250); ticken(); return; }
  const [w, m] = b.min < 100 / 60 ? [Math.round(b.min * 12) * 5, 'Sekunden'] : [dauer(b.min).replace(' min', ''), 'Minuten'];
  ring('#b-ring', backTeile(b), 1, `<b>${w}</b><span>${m}</span><em>${grad(b.grad)}</em>`);
}
function ticken() {
  const t = z.timer, rest = Math.ceil((t.ende - Date.now()) / 1000), a = Math.max(0, rest);
  ring('#b-ring', t.teile || [[1, 'var(--form)']], Math.min(.9999, 1 - a * 1000 / t.dauer), `<b role="timer">${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}</b><span>${a ? 'noch' : 'fertig'}</span>`);
  if (t.wechsel && Date.now() >= t.wechsel) { t.wechsel = 0; piepen(2); melden(t.text); sichern(); }
  $('#t-text').textContent = rest > 0 ? (t.wechsel ? `${t.text} um ${uhr(t.wechsel)} Uhr. ` : '') + 'Lass die App offen, sonst kommt kein Ton.' : 'Zeit ist um, schau nach.';
  if (rest <= 0) { if (!t.um) { t.um = 1; piepen(6); sichern(); } clearInterval(takt); }
}
function piepen(n) {
  navigator.vibrate?.(Array(n).fill([250, 150]).flat());
  if (!ton) return;
  for (let i = 0; i < n; i++) { const o = ton.createOscillator(), g = ton.createGain(), t = ton.currentTime + i * 0.45; o.frequency.value = 880; g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.connect(g).connect(ton.destination); o.start(t); o.stop(t + 0.36); }
}
const wachbleiben = async () => { try { if (z.timer.ende > Date.now()) wach = await navigator.wakeLock?.request('screen'); } catch (e) {} };
$('#t-start').onclick = () => {
  const b = backen(z.bart, z.bgew), n = Date.now(), ms = b.min * 6e4; try { ton ||= new (window.AudioContext || window.webkitAudioContext)(); ton.resume(); } catch (e) {}
  z.timer = { ende: n + ms, dauer: ms, teile: backTeile(b), wechsel: b.art === 'brot' ? n + (b.unter === 'topf' ? ms * .6 : 6e5) : 0, text: b.unter === 'topf' ? 'Deckel abnehmen' : 'Dampf ablassen' };
  wachbleiben(); zeigeTimer(b); sichern();
};
$('#t-stopp').onclick = () => { z.timer = { ende: 0, dauer: 0, wechsel: 0, text: '' }; wach?.release?.(); wach = null; zeigeTimer(); sichern(); };

// ---------- Notizen ----------
const URTEIL = { jung: 'zu wenig gegangen', gut: 'genau richtig', ueber: 'zu weit gegangen' };
let urteil = '';
const kurz = q => `${ARTEN[q.art].n}, ${std(q.e)}, ${gramm(q.hefe)} ${q.hefeart === 'frisch' ? 'Frischhefe' : 'Trockenhefe'}, ${grad(q.raum)}`;
let zuletzt = null;   // gerade beendeter Teig, damit die Notiz ihn und nicht die nächste Planung beschreibt
const jetzigerTeig = () => zuletzt || { art: z.art, e: akt.lang, hefe: akt.rez.hefe, hefeart: z.hefeart, raum: z.raum };
function zeigeBuch() {
  $('#n-was').textContent = kurz(jetzigerTeig()); $$('#n-urteil button').forEach(b => druecken(b, b.dataset.w === urteil)); $('#n-sichern').disabled = !urteil;
  const pr = Math.round((z.korr - 1) * 100), ab = v => (v > 0 ? '+' : '−') + Math.abs(v) + ' %';
  if (z.vorschlag && !z.lauf) hinweis('#korr', z.vorschlag > 1 ? 'Der Teig war zu jung. Soll die App künftig etwas mehr Hefe rechnen?' : 'Der Teig war zu weit. Soll die App künftig etwas weniger Hefe rechnen?', z.vorschlag > 1 ? '15 % mehr Hefe' : '15 % weniger Hefe', () => { z.korr = Math.max(.4, Math.min(2.5, +(z.korr * z.vorschlag).toFixed(3))); z.vorschlag = 0; neu(); });
  else if (pr && !z.lauf) hinweis('#korr', `Angepasst an deine Küche: ${ab(pr)} Hefe.`, 'Zurücksetzen', () => { z.korr = 1; neu(); });
  else hinweis('#korr');
  const offen = new Set($$('#buch details[open]').map(d => d.dataset.id));
  $('#buch').hidden = !z.buch.length;
  $('#buch').innerHTML = z.buch.filter(b => ARTEN[b.art]).map(b => `<details class="eintrag" data-id="${+b.id}"${offen.has(String(+b.id)) ? ' open' : ''}><summary><span>${ARTEN[b.art].n}, ${new Date(+b.id).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}</span><output>${URTEIL[b.urteil] || ''}</output></summary><div><p class="leise">${esc(kurz(b))}</p>${b.text ? `<p>${esc(b.text)}</p>` : ''}<button data-weg="${+b.id}">Löschen</button></div></details>`).join('');
}
$('#n-urteil').onclick = ev => { const w = ev.target.dataset.w; if (w) { urteil = w; zeigeBuch(); } };
$('#n-sichern').onclick = () => {
  z.buch.unshift({ id: Date.now(), ...jetzigerTeig(), urteil, text: $('#n-text').value.trim() });
  z.vorschlag = { jung: 1.15, ueber: 0.85, gut: 0 }[urteil]; urteil = ''; zuletzt = null; $('#n-text').value = ''; zeigeBuch(); sichern(); melden('Notiz gespeichert');
};
$('#buch').onclick = ev => { const id = +ev.target.dataset.weg; if (!id) return; const alt = z.buch; z.buch = alt.filter(b => b.id !== id); zeigeBuch(); sichern(); melden('Notiz gelöscht', 'Rückgängig', () => { z.buch = alt; zeigeBuch(); sichern(); }); };

let meldezeit;
function melden(text, knopf, tun) {
  const m = $('#meldung'), b = m.lastElementChild; m.hidden = false; m.firstElementChild.textContent = text; b.textContent = knopf || 'OK'; b.onclick = () => { m.hidden = true; tun?.(); };
  clearTimeout(meldezeit); meldezeit = setTimeout(() => m.hidden = true, 7000);
}

// ---------- Diagramm ----------
let zeiger = null;
function malen() {
  const svg = $('#svg'); if (!akt || !svg.clientWidth) return;   // zugeklappt
  const { p, e, pts, ende, start, fenster, fehler } = akt, B = Math.max(280, svg.clientWidth), L = 44, R = 10;
  const max = Math.min(pts[pts.length - 1].t, Math.max(e + 1, Math.min(fenster.bis + .5, e * 1.25 + 1))), x = t => L + t / max * (B - L - R);
  const o1 = 30, h1 = 140, o2 = 204, h2 = 60, hoehe = o2 + h2 + 24, yr = r => o1 + h1 - Math.min(r, 1.4) / 1.4 * h1, tMax = Math.max(p.raum, p.teig) + 2, yt = T => o2 + h2 - T / tMax * h2;
  svg.setAttribute('viewBox', `0 0 ${B} ${hoehe}`); svg.style.height = hoehe + 'px';
  let s = '';
  for (let d = new Date(start - 24 * H).setHours(23, 0, 0, 0); d < start + max * H; d = new Date(d).setDate(new Date(d).getDate() + 1)) {
    const a = Math.max(0, (d - start) / H), b = Math.min(max, (d - start) / H + 7.5);
    if (b > a) s += `<rect x="${x(a)}" y="${o1}" width="${x(b) - x(a)}" height="${o2 + h2 - o1}" fill="var(--kachel)"/>`;
  }
  if (!fehler) s += `<rect x="${x(fenster.von)}" y="${o1}" width="${Math.max(0, x(Math.min(max, fenster.bis)) - x(fenster.von))}" height="${h1}" fill="var(--gut)" opacity=".3"/>`;
  for (const [t, d, n] of [[0, p.stock, 'Stockgare'], [p.stock, p.kalt, 'Kühlschrank'], [p.stock + p.kalt, p.stueck, 'Stückgare'], [e, max - e, 'Backen']]) {
    if (!d) continue;
    s += `<line x1="${x(t)}" x2="${x(t)}" y1="8" y2="${o2 + h2}" stroke="var(--linie)" stroke-width="1.5"/>`;
    if (x(t + d) - x(t) > n.length * 7.4 + 8) s += `<text class="ph" x="${x(t) + 6}" y="20">${n}</text>`;
  }
  const schritt = Math.max(1, Math.ceil(pts.length / 500)), sicht = pts.filter((q, i) => q.t <= max && i % schritt === 0);
  const pfad = f => sicht.map((q, i) => (i ? 'L' : 'M') + x(q.t).toFixed(1) + ' ' + f(q).toFixed(1)).join('');
  for (const [y, t] of [[yr(1), '100 %'], [yr(.5), '50 %'], [yt(20), '20 °C'], [yt(5), '5 °C']]) s += `<line x1="${L}" x2="${B - R}" y1="${y}" y2="${y}" stroke="var(--linie)" stroke-dasharray="2 4"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${t}</text>`;
  s += `<path d="${pfad(q => yr(Teig.reife(q.eff, ende.eff)))}" fill="none" stroke="var(--akzent)" stroke-width="2.5"/><path d="${pfad(q => yt(q.T))}" fill="none" stroke="var(--kalt)" stroke-width="2"/>`;
  s += `<text x="${L + 6}" y="${o1 + 16}">Reife</text><text x="${L + 6}" y="${o2 - 8}">Teigtemperatur</text>`;
  const takt = [1, 2, 3, 6, 12, 24].find(k => (B - L - R) / max * k > 46) || 48, d0 = new Date(start); d0.setHours(0, 0, 0, 0);
  for (let k = 0, i = 0; i < 400; i++, k += takt) { const q = new Date(d0); q.setHours(k); const t = (q - start) / H; if (t < 0) continue; if (t > max) break; s += `<text x="${Math.min(x(t), B - 18)}" y="${o2 + h2 + 17}" text-anchor="middle">${uhr(+q)}</text>`; }
  if (z.lauf) { const t = (Date.now() - start) / H; if (t >= 0 && t <= max) s += `<line x1="${x(t)}" x2="${x(t)}" y1="${o1}" y2="${o2 + h2}" stroke="var(--tinte)" stroke-width="3"/>`; }
  if (zeiger != null) {
    const t = Math.max(0, Math.min(max, (zeiger - L) / (B - L - R) * max)), q = Teig.bei(pts, t), r = Teig.reife(q.eff, ende.eff);
    s += `<line x1="${x(t)}" x2="${x(t)}" y1="${o1}" y2="${o2 + h2}" stroke="var(--tinte)"/><circle cx="${x(t)}" cy="${yr(r)}" r="5" fill="var(--akzent)"/><circle cx="${x(t)}" cy="${yt(q.T)}" r="4" fill="var(--tinte)"/>`;
    $('#lese').textContent = `${tag(start + t * H)}, ${uhr(start + t * H)} Uhr: Reife ${zahl(r * 100)} %, Teig ${zahl(q.T, 1)} °C, nach ${std(t)}`;
  } else $('#lese').textContent = 'Grün: gutes Backfenster. Grau: Nacht. Tippen zeigt Werte.';
  svg.innerHTML = s;
}

// ---------- Eingaben ----------
function neu(verschieben = true) { if (verschieben && planStart(rechnen().p) - vorlauf(z) * H < Date.now()) machbar(); zeigen(); sichern(); }
function abJetzt() { z.essen = Math.ceil((Date.now() + (gesamt(rechnen().p) + vorlauf(z)) * H) / 3e5) * 3e5; zeigen(); sichern(); }
const plus = (k, d, n) => `<button class="pm" type="button" data-k="${k}" data-d="${d}" aria-label="${n} ${d < 0 ? 'verringern' : 'erhöhen'}">${d < 0 ? '−' : '+'}</button>`;
const stell = (k, n, e = '') => `<div class="stell"><label for="${k}">${n}</label><span>${plus(k, -1, n)}<input type="number" inputmode="numeric" id="${k}" aria-label="${n}${e}">${plus(k, 1, n)}</span></div>`;
$('#menge').innerHTML = stell('anzahl', 'Stück') + stell('gewicht', 'Teig je Stück (g)'); $('#b-gewicht').innerHTML = stell('bgew', 'Teig je Stück (g)');
$$('[data-regler]').forEach(d => d.innerHTML = REGLER[d.dataset.regler].map(([k, n, a, b, s]) => `<div class="regler"><label for="${k}"><span>${n}</span><output for="${k}"></output></label><div>${plus(k, -1, n)}<input type="range" id="${k}" min="${a}" max="${b}" step="${k === 'stueck' || k === 'stock' ? 'any' : s}">${plus(k, 1, n)}</div></div>`).join(''));
const grenzen = k => k === 'anzahl' ? [1, 30, 1] : k === 'gewicht' ? ARTEN[z.art].gew : k === 'bgew' ? ARTEN[z.bart].gew : Object.values(REGLER).flat().find(r => r[0] === k).slice(2, 5);
const wert = k => k === 'grad' ? backen(z.bart, z.bgew).grad : k === 'haupt' ? gesamt(z) : z[k];
function setze(k, v) {
  const [lo, hi] = grenzen(k); v = +Math.max(lo, Math.min(hi, v)).toFixed(2);
  if (k === 'grad') { z.grade[backen(z.bart, z.bgew).key] = v; zeigen(); return sichern(); }
  if (k === 'haupt') { z.stock = Math.max(.5, v - z.kalt - z.stueck); return neu(); }
  z[k] = v; if (k === 'gewicht' && z.art === z.bart) z.bgew = v;
  k === 'bgew' ? (zeigeBacken(), sichern()) : neu(k === 'vor');
}
document.addEventListener('click', ev => { const b = ev.target.closest('.pm'); if (!b || b.disabled) return; const k = b.dataset.k, s = grenzen(k)[2]; if (k in z || k === 'grad' || k === 'haupt') setze(k, (Math.round(wert(k) / s) + +b.dataset.d) * s); });
$$('.regler input').forEach(i => {
  i.oninput = () => { const s = grenzen(i.id)[2]; setze(i.id, Math.round(i.value / s) * s); };
  if (i.step === 'any') i.onkeydown = ev => { const d = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5 }[ev.key]; if (d) { ev.preventDefault(); setze(i.id, z[i.id] + d); } };
});
for (const k of ['anzahl', 'gewicht', 'bgew']) { const i = $('#' + k); i.onchange = () => { const v = Math.round(parseFloat(i.value)); setze(k, v > 0 ? v : z[k]); i.value = z[k]; }; }
$$('[data-arten]').forEach(d => {
  d.innerHTML = Object.entries(ARTEN).map(([k, a]) => `<button data-art="${k}">${a.n}</button>`).join('');
  d.onclick = ev => {
    const k = ev.target.dataset.art; if (!k) return;
    if (d.dataset.arten === 'backen') { z.bart = k; if (z.oefen.some(o => o.id === ARTEN[k].ofen)) z.ofen = ARTEN[k].ofen; z.bgew = k === z.art ? z.gewicht : z.je[k]?.gewicht ?? ARTEN[k].g.gewicht; zeigeBacken(); return sichern(); }
    if (k === z.art) return;
    z.je[z.art] = Object.fromEntries(JE.map(f => [f, z[f]])); Object.assign(z, OHNE, ARTEN[k].g, z.je[k]); z.art = z.bart = k; z.bgew = z.gewicht; if (z.oefen.some(o => o.id === ARTEN[k].ofen)) z.ofen = ARTEN[k].ofen; zuletzt = null; machbar(); neu(false);
  };
});
$('#programme').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const [, stock, kalt, stueck, vor = 0] = ARTEN[z.art].prog[b.dataset.i]; Object.assign(z, { stock, kalt, stueck, vor }); machbar(); neu(false); $(`#programme [data-i="${b.dataset.i}"]`)?.focus({ preventScroll: true }); };
$$('[data-feld]').forEach(w => w.onclick = ev => {
  const v = ev.target.dataset.w, k = w.dataset.feld; if (v == null || v === String(z[k])) return;
  if (k === 'modus' && v === 'zeit') z.hefeG = Math.max(.01, +akt.rez.hefe.toFixed(2));
  if (k === 'hefeart') z.hefeG = Math.max(.01, +(z.hefeG * Teig.FAKTOR[v] / Teig.FAKTOR[z.hefeart]).toFixed(2));
  z[k] = k === 'maschine' ? +v : v; neu();
});
$('#hefeschnell').innerHTML = [0.1, 0.3, 0.5, 1, 2].map(g => `<button type="button" data-g="${g}">${knapp(g)} g</button>`).join('');
$('#hefeschnell').onclick = ev => { const g = +ev.target.dataset.g; if (g) { z.hefeG = g; neu(); } };
$('#hefeG').oninput = ev => { const v = parseFloat(ev.target.value); if (v > 0 && v <= 100) { z.hefeG = v; neu(); } };
$('#essen').onchange = ev => { const v = +new Date(ev.target.value); if (v) { z.essen = v; neu(false); } };
$('#jetzt').onclick = abJetzt;
$('#ofenwahl').onclick = ev => { const b = ev.target.closest('button'); if (b) { z.ofen = b.dataset.id; zeigen(); sichern(); } };
$('#unterlage').onclick = ev => { const u = ev.target.dataset.u; if (u) { z.unter[backen(z.bart, z.bgew).key] = u; zeigen(); sichern(); } };
$$('[data-back]').forEach(w => w.onclick = ev => { if (ev.target.dataset.w) { z[w.dataset.back] = +ev.target.dataset.w; zeigen(); sichern(); } });
$$('button[data-stufe]').forEach(b => b.onclick = () => { z.stufe = b.dataset.stufe; zeigen(); sichern(); });

// Öfen bearbeiten
function zeigeOefen() {
  $('#oefen').innerHTML = z.oefen.map((o, i) => `<div class="ofen" data-i="${i}"><label>Name<input type="text" data-f="name" maxlength="30" value="${esc(o.name)}"></label><label>bis °C<input type="number" inputmode="numeric" data-f="max" min="200" max="500" value="${+o.max}"></label><label>Abweichung °C<input type="number" data-f="korr" min="-60" max="60" value="${+o.korr || 0}"></label>
    <div class="wahl"><button data-typ="haus" aria-pressed="${o.typ === 'haus'}">Haushaltsofen</button><button data-typ="pizza" aria-pressed="${o.typ === 'pizza'}">Pizzaofen</button></div>${z.oefen.length > 1 ? '<button class="weg">Entfernen</button>' : ''}</div>`).join('')
    + '<p class="leise">Abweichung: Wird dein Ofen heißer als eingestellt, trag zum Beispiel 15 ein, bleibt er kälter, −15.</p><button id="ofen-neu" style="margin-top:12px">Ofen hinzufügen</button>';
}
$('#oefen').onchange = ev => {
  const f = ev.target.dataset.f, o = z.oefen[ev.target.closest('.ofen')?.dataset.i]; if (!f || !o) return;
  const v = Math.round(parseFloat(ev.target.value));
  if (f === 'name') o.name = ev.target.value.trim() || 'Ofen'; else if (f === 'max') o.max = Math.max(200, Math.min(500, v || o.max)); else o.korr = Math.max(-60, Math.min(60, v || 0));
  ev.target.value = o[f]; zeigen(); sichern();
};
$('#oefen').onclick = ev => {
  const o = z.oefen[ev.target.closest('.ofen')?.dataset.i];
  if (ev.target.id === 'ofen-neu') z.oefen.push({ id: 'o' + Date.now(), name: 'Neuer Ofen', max: 275, typ: 'haus', korr: 0 });
  else if (ev.target.dataset.typ) o.typ = ev.target.dataset.typ;
  else if (ev.target.classList.contains('weg')) { const alt = z.oefen; z.oefen = alt.filter(x => x !== o); melden('Ofen entfernt', 'Rückgängig', () => { z.oefen = alt; zeigeOefen(); zeigen(); sichern(); }); }
  else return;
  zeigeOefen(); zeigen(); sichern();
};

// Teig starten und beenden
$('#start').onclick = () => {
  const p = rechnen().p, t = Date.now(); z.lauf = t; z.essen = t + (gesamt(p) + (p.vor ? vorlauf(p) : 0)) * H; zeigen(); sichern(); scrollTo(0, 0);
  nativ?.postMessage({ typ: 'erinnern', liste: schritte(p, akt.start, akt.wt).filter(s => s.ms > t + 1000).map(s => ({ zeit: s.ms, titel: s.n, text: s.x })) });
};
$('#stopp').onclick = () => {
  const alt = { lauf: z.lauf, essen: z.essen }; zuletzt = jetzigerTeig(); z.lauf = 0; z.essen = 0; nativ?.postMessage({ typ: 'erinnernAus' }); machbar(); zeigen(); sichern(); reiter('buch');
  melden('Teig beendet', 'Rückgängig', () => { Object.assign(z, alt); zuletzt = null; zeigen(); sichern(); reiter('plan'); nativ?.postMessage({ typ: 'erinnern', liste: schritte(akt.p, akt.start, akt.wt).filter(s => s.ms > Date.now()).map(s => ({ zeit: s.ms, titel: s.n, text: s.x })) }); });
};
$('#band').onclick = () => reiter('plan');
$('#svg').onpointerdown = $('#svg').onpointermove = ev => { zeiger = ev.clientX - $('#svg').getBoundingClientRect().left; malen(); };
$('#svg').onpointerleave = () => { zeiger = null; malen(); };
$('#d-kurve').ontoggle = malen; addEventListener('resize', malen);

$('#begriffe').innerHTML = [['Gehen lassen', 'Der Teig steht und die Hefe macht ihn luftig. Erst als ganzer Teig, dann noch einmal geformt.'], ['Vorteig', 'Etwas Mehl, Wasser und die Hefe gehen schon mal vor. Das gibt mehr Geschmack und spart Hefe. Danach kommt der Rest dazu.'], ['Reif', 'Der Teig ist genau richtig zum Backen: locker, aber noch nicht zusammengefallen.'], ['Fingerprobe', 'Drück mit dem Finger leicht in den Teig. Kommt die Delle langsam zurück, kann er in den Ofen.'],
  ['Frischhefe und Trockenhefe', 'Frischhefe ist der weiche Würfel aus dem Kühlregal, Trockenhefe das Pulver im Tütchen.'], ['Wenig Hefe', 'Dauert länger, dafür schmeckt der Teig besser und liegt leichter im Magen.'], ['Pro', 'Oben rechts umschalten, wenn du Wasser, Salz, Gehphasen und den Verlauf selbst einstellen willst.']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');

function reiter(t) {
  document.body.dataset.tab = t; $$('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === t)); $$('[data-seite]').forEach(s => s.hidden = s.dataset.seite !== t); scrollTo(0, 0); malen();
}
$$('.tabs button').forEach(b => b.onclick = () => reiter(b.dataset.tab));

// ---------- Kalenderdatei mit Erinnerungen ----------
function kalender() {
  const utc = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''), txt = s => s.replace(/([,;\\])/g, '\\$1');
  // Zeilen länger als 75 Byte müssen laut RFC 5545 umbrochen werden
  const falten = l => { let r = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 74) { r += '\r\n '; n = 1; } r += c; n += b; } return r; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Teigzeit2//DE', ...schritte(akt.p, akt.start, akt.wt).filter(s => s.ms > Date.now()).flatMap((s, i) =>
    ['BEGIN:VEVENT', `UID:${s.ms}-${i}@teigzeit2`, 'DTSTAMP:' + utc(Date.now()), 'DTSTART:' + utc(s.ms), 'DTEND:' + utc(s.ms + 9e5), 'SUMMARY:' + txt(ARTEN[z.art].n + ': ' + s.n), 'DESCRIPTION:' + txt(s.x),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + txt(s.n), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR'].map(falten).join('\r\n') + '\r\n';
}
const alsApp = navigator.standalone || matchMedia('(display-mode:standalone)').matches;
$('#kalender').onclick = async () => {
  const datei = new File([kalender()], 'Teigzeit.ics', { type: 'text/calendar' });
  // In der Home-Bildschirm-App gibt es keine Downloads, dort über das Teilen-Menü
  if (alsApp && navigator.canShare?.({ files: [datei] })) { try { await navigator.share({ files: [datei] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = datei.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
};
if (!nativ) {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  let gesehen; try { gesehen = localStorage.getItem('teigzeit2-installieren'); } catch (e) {}
  if (/iPhone|iPod/.test(navigator.userAgent) && !alsApp && !gesehen) $('#installieren').hidden = false;
  $('#installieren button').onclick = () => { $('#installieren').hidden = true; try { localStorage.setItem('teigzeit2-installieren', '1'); } catch (e) {} };
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { zeigen(); wachbleiben(); } });
if (!z.lauf && planStart(rechnen().p) - vorlauf(z) * H < Date.now()) machbar();
if (innerWidth > 860) $('#d-zeit').open = true;
zeigeOefen(); zeigen(); reiter(z.timer.ende ? 'backen' : z.lauf ? 'plan' : 'teig'); sichern();
setInterval(() => { if (!document.activeElement?.closest?.('#programme,#plan,#buch')) zeigen(); }, 30000);
