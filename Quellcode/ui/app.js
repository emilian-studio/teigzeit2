'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], H = 3600e3, KNETEN = .5;
const nativ = window.webkit?.messageHandlers?.teig;   // Mac-App, sonst Browser

// ---------- Gebäck ----------
// g: Startwerte. prog: [Name, erstes Gehen, Kühlschrank, zweites Gehen] in Stunden
// prog mit fünftem Wert: Stunden für den Vorteig. basis: welches Backzeit-Modell gilt. eich: erprobte Backzeit aus dem Rezept
const ARTEN = {
  papapizza: { n: 'Papas Pizza', stk: 'Pizzen', eins: 'Pizza', form: 'Kugeln formen', basis: 'pizza', ofen: 'pizza', grad: 400, g: { anzahl: 6, gewicht: 240, wasser: 62, salz: 1.4, oel: 2, stock: 9, kalt: 0, stueck: 3, vor: 8 }, gew: [160, 400, 5],
    prog: [['12 Stunden', 3, 0, 3, 6], ['16 Stunden', 5, 0, 3, 8], ['20 Stunden', 9, 0, 3, 8], ['24 Stunden', 9, 0, 3, 12]] },
  papabrot: { n: 'Papas Brot', stk: 'Brote', eins: 'Brot', form: 'Laib formen', basis: 'brot', ofen: 'haus', grad: 220, eich: { min: 40, gewicht: 2300, grad: 220 }, g: { anzahl: 1, gewicht: 2300, wasser: 62, salz: 1.3, oel: 1.5, stock: 10.5, kalt: 0, stueck: 1.5, vor: 8, vollkorn: 8 }, gew: [500, 4000, 50],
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
const kurzStd = v => v >= 10 ? Math.round(v) + ' h' : std(v);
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
  anzahl: [['anzahl', 'Wie viele?', 1, 20, 1]],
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
  oefen: [{ id: 'pizza', name: 'Pizzaofen', max: 450, typ: 'pizza', korr: 0 }, { id: 'haus', name: 'Haushaltsofen', max: 250, typ: 'haus', korr: 0 }], buch: [],
  stand: 0, verschoben: 0, auto: 1, ziel: 0, fertig: 0, frage: 0, zeitenOk: 0,
  zeiten: { schlaf: { von: '22:30', bis: '06:30', frei: '09:00' }, schule: { an: 1, tage: [1, 2, 3, 4, 5], von: '07:30', bis: '14:30' }, ferien: '', weg: [], da: [] }
};
try {
  const d = window.TEIG_DATEN || (!nativ && JSON.parse(localStorage.getItem('teigzeit2')));
  if (d) for (const k in z) if (typeof d[k] === typeof z[k] && d[k] !== null && Array.isArray(d[k]) === Array.isArray(z[k])) z[k] = d[k];
} catch (e) {}
// Stand 2: Papas Brot ist ein großer Laib statt zwei
if (z.stand < 2) {
  for (const q of [z.art === 'papabrot' ? z : 0, z.je.papabrot]) if (q && q.anzahl === 2 && q.gewicht === 1150) { q.anzahl = 1; q.gewicht = 2300; }
  if (z.bart === 'papabrot' && z.bgew === 1150) z.bgew = 2300;
  z.stand = 2; z.lauf = 0;
}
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
const GRUND = { nacht: 'in deine Schlafzeit', schule: 'in die Schulzeit', weg: 'in die Zeit, in der du unterwegs bist' };

// ---------- Planen ----------
const direkt = art => ['pizza', 'flammkuchen'].includes(basis(art));   // hier zählt der fertige Teig, sonst das fertige Gebäck
const backVorlauf = (art = z.art, gewicht = z.gewicht) => direkt(art) ? 0 : Math.ceil(backen(art, gewicht).min / 15) * 15 * 6e4;
let planfehler = null;
function planwunsch(art = z.art) {
  const A = ARTEN[art], g = { ...OHNE, ...A.g }, profile = A.prog.map(([, a, b, c, v = 0]) => [a, b, c, v]);
  if (g.vor) profile.push([1.5, 16, g.stueck, g.vor], [1.5, 38, g.stueck, g.vor]);
  return { jetzt: Date.now(), zt: z.zeiten, ideal: g, profile, knet: KNETEN, stueckMax: direkt(art) ? 8 : 3 };
}
// Passt der ganze Weg bis zum Backen in die freie Zeit?
function klappt(ziel, art = z.art) {
  const g = art === z.art ? z.gewicht : (z.je[art] || ARTEN[art].g).gewicht, o = planwunsch(art), T = ziel - backVorlauf(art, g), bk = backen(art, g), frei = (ms, m) => Planer.geht(Planer.waehrend(ms, m, z.zeiten));
  return T > Date.now() && frei(T - bk.vor * 6e4, bk.vor) && frei(T, direkt(art) ? 30 : bk.min) && !!Planer.suche({ ...o, T });
}
// Verwandtes Gebäck, das zum gewünschten Termin noch zu schaffen ist
const ausweg = () => Object.keys(ARTEN).find(k => k !== z.art && basis(k) === basis(z.art) && klappt(z.ziel, k));
// Legt die Gehzeiten so, dass alle Handgriffe passen. Gibt es keinen Weg, merkt sich planfehler den nächsten möglichen Termin.
function planen() {
  if (z.lauf) return;
  z.modus = 'hefe'; z.essen = z.ziel - backVorlauf();
  const o = planwunsch(), r = Planer.suche({ ...o, T: z.essen }); planfehler = null;
  if (r) { z.vor = r.vor; z.stock = r.stock; z.kalt = r.kalt; z.stueck = r.stueck; } else planfehler = { naechste: frueheste(o) };
}
function frueheste(o = planwunsch()) {
  const bk = backen(z.art, z.gewicht), T = Planer.naechste(o, Math.max(z.ziel - backVorlauf(), Date.now()), bk.vor, direkt(z.art) ? 30 : bk.min);
  return T && T + backVorlauf();
}
// Vorschlag ohne Zutun des Nutzers: ein unmöglicher Termin rückt gleich auf den nächsten möglichen
function vorschlagen() { if (!z.lauf && !(z.ziel > Date.now())) z.ziel = zielStandard(); machbar(); if (!z.lauf && z.auto && !klappt(z.ziel)) { const t = frueheste(); if (t) { z.ziel = t; planen(); } } }
function zielStandard() { const d = new Date(Date.now() + 24 * H); d.setHours(19, 0, 0, 0); return +d; }
// Neu rechnen. Bei selbst gewählten Zeiten rückt der Termin auf den nächsten Tag, an dem es noch klappt.
function machbar() {
  if (z.lauf) return;
  if (z.auto) return planen();
  planfehler = null; const d = new Date(z.ziel), noetig = (gesamt(rechnen().p) + vorlauf(z)) * H + backVorlauf();
  while (d - Date.now() < noetig) d.setDate(d.getDate() + 1);
  z.ziel = +d; z.essen = z.ziel - backVorlauf();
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

// Nur Handgriffe, also Momente, in denen man wirklich da sein muss
function schritte(p, start, wt, bk = backen(p.art, p.gewicht)) {
  const e = gesamt(p), viele = p.anzahl > 1, art = basis(p.art), laib = art === 'brot' || art === 'focaccia';
  const s = [...(p.vor ? [['vor', -vorlauf(p), 10, 'Vorteig mischen', 'Mehl, Wasser und die ganze Hefe verrühren, bis kein trockenes Mehl mehr da ist. Abdecken und bei Zimmertemperatur stehen lassen. Fertig ist er, wenn er viele Blasen hat und in der Mitte gerade leicht einsinkt.']] : []),
    ['knet', -KNETEN, 30, p.vor ? 'Hauptteig kneten' : 'Teig kneten', `${p.vor ? 'Alle restlichen Zutaten zum Vorteig geben. ' : ''}Nimm Wasser mit etwa ${zahl(wt)} °C. Alles 10 bis 15 Minuten glatt kneten, dann abdecken und bei Raumtemperatur stehen lassen.${pro() ? ` Der Teig soll danach etwa ${grad(p.teig)} haben.` : ''}${art === 'brot' && p.stock > 1.5 ? ' Wenn du noch da bist, in der ersten Stunde ein- bis zweimal von allen Seiten zur Mitte falten.' : ''}`]];
  if (p.kalt) s.push(['kalt', p.stock, 10, 'In den Kühlschrank', 'Luftdicht abdecken und kalt stellen. Der Teig geht dort langsam weiter.']);
  s.push(['form', p.stock + p.kalt, 30, ARTEN[p.art].form, (p.kalt ? 'Aus dem Kühlschrank holen. ' : '') + (art === 'focaccia' ? 'Teig auf ein geöltes Blech geben und sanft auseinanderziehen.' : viele ? 'Teig teilen und jedes Stück straff rund formen.' : 'Teig straff in Form bringen.') + ' Abdecken und weitergehen lassen.']);
  if (p.stueck * 60 > bk.vor) s.push(['ofen', e - bk.vor / 60, 5, 'Ofen vorheizen', `${bk.o.name} auf ${grad(bk.grad)}${bk.unter === 'blech' ? '' : `, ${UNAME[bk.unter]} mit aufheizen`}.`]);
  s.push(['back', e, direkt(p.art) ? 30 : 10, 'Backen', `Etwa ${dauer(bk.min)} bei ${grad(bk.grad)}${viele && !laib && art !== 'broetchen' ? ' je Stück' : ''}. Vorher Fingerprobe: Drück den Teig leicht ein. Kommt die Delle langsam zurück, ist er so weit. Springt sie sofort zurück, noch warten.`]);
  if (art === 'brot') s.push(['raus', e + bk.min / 60, 5, 'Brot aus dem Ofen', 'Auf einem Gitter mindestens eine Stunde auskühlen lassen, erst dann anschneiden.']);
  return s.map(([k, t, min, n, x]) => { const ms = start + t * H; return { k, t, ms, min, n, x, lage: Planer.waehrend(ms, min, z.zeiten) }; });
}
const PFARBE = { vor: 'var(--vor)', knet: 'var(--raum)', kalt: 'var(--kalt)', form: 'var(--form)', ofen: '#8e8e93', back: 'var(--gut)', raus: 'var(--gut)' };

// ---------- Anzeige ----------
function hinweis(sel, text, knopf, tun, knopf2, tun2) {
  const h = $(sel); h.hidden = !text; if (!text) return;
  h.firstElementChild.textContent = text; const b = h.children[1]; if (b) { b.hidden = !knopf; b.textContent = knopf || ''; b.onclick = tun; }
  const c = h.children[2]; if (c) { c.hidden = !knopf2; c.textContent = knopf2 || ''; c.onclick = tun2; }
}
const druecken = (b, an) => b.setAttribute('aria-pressed', !!an);
function setzeRegler(k, v, text, zu) {
  const i = $('#' + k), r = i.closest('.regler'); i.value = v; r.querySelector('output').textContent = text; r.querySelectorAll('input,button').forEach(x => x.disabled = zu);
  { const e = $('#' + k); e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min || 1)); }
}
const hefeName = () => z.hefeart === 'frisch' ? 'Frischhefe' : 'Trockenhefe';

// Ringabschnitte [Anteil, Farbe]; stand 0 bis 1 zeigt, wie viel davon schon geschafft ist. Kurze Abschnitte bleiben sichtbar.
function ring(sel, teile, stand, mitte) {
  const R = 97, U = 2 * Math.PI * R, summe = teile.reduce((a, t) => a + t[0], 0), roh = teile.map(t => Math.max(t[0] / summe, .035)), s = roh.reduce((a, b) => a + b, 0), luecke = teile.length > 1 ? 4 : 0;
  const bogen = (a, l, c, o) => l * U - luecke <= 0 ? '' : `<circle cx="114" cy="114" r="${R}" fill="none" stroke="${c}" stroke-width="22" opacity="${o}" stroke-dasharray="${(l * U - luecke).toFixed(2)} ${U.toFixed(2)}" stroke-dashoffset="${(-a * U).toFixed(2)}"/>`;
  // Ein einzelner Abschnitt bekommt den Verlauf Pink nach Orange
  const id = sel.slice(1) + '-verlauf', farbe = c => teile.length === 1 && c === 'var(--form)' ? `url(#${id})` : c;
  let a = 0, zeit = 0, x = `<defs><linearGradient id="${id}" x1="1" y1="0" x2="0" y2="1"><stop stop-color="#ff375f"/><stop offset="1" stop-color="#ff9f0a"/></linearGradient></defs>`;
  teile.forEach((t, i) => { const l = roh[i] / s, d = t[0] / summe, f = Math.max(0, Math.min(1, (stand - zeit) / d)); if (stand < 1) x += bogen(a, l, farbe(t[1]), .22); if (f > 0) x += bogen(a, f < 1 ? Math.max(l * f, .012 + luecke / U) : l, farbe(t[1]), 1); a += l; zeit += d; });
  $(sel).innerHTML = `<svg viewBox="0 0 228 228" aria-hidden="true">${x}</svg><div>${mitte}</div>`;
}

function zeigen() {
  akt = rechnen(); const { p, e, vt, lang, fehler, rez, start, fenster, prozent } = akt, laeuft = !!z.lauf, A = ARTEN[z.art], bk = backen(z.art, z.gewicht), jetzt = Date.now();
  document.documentElement.dataset.stufe = z.stufe;
  $$('[data-stufe]').filter(b => b.tagName === 'BUTTON').forEach(b => druecken(b, b.dataset.stufe === z.stufe));
  $$('.eingabe').forEach(f => { f.disabled = laeuft; f.hidden = laeuft; });
  $('[data-arten=teig]').hidden = laeuft; $$('[data-arten=teig] button').forEach(b => druecken(b, b.dataset.art === z.art));
  $('#anzahl').max = Math.max({ papabrot: 6, brot: 6, focaccia: 6, broetchen: 30 }[z.art] || 20, z.anzahl); $('[for=anzahl] span').textContent = `Wie viele ${A.stk}?`; setzeRegler('anzahl', z.anzahl, z.anzahl);
  $('#f-wann').textContent = `${gross(tag(z.ziel))}, ${uhr(z.ziel)}`;
  $$('[data-feld]').forEach(w => [...w.children].forEach(b => druecken(b, b.dataset.w === String(z[w.dataset.feld]))));

  // Kopf mit Ring: Anteile der Gehphasen, bei laufendem Teig der Fortschritt
  const zeit = z.modus === 'zeit', los = start - vorlauf(p) * H, anfang = p.vor ? los : start, stand = laeuft ? Math.max(0, Math.min(1, (jetzt - anfang) / (p.essen - anfang))) : 1;
  const phasen = [[p.vor, 'var(--vor)', 'Vorteig'], [p.stock, 'var(--raum)', 'Ganzer Teig'], [p.kalt, 'var(--kalt)', 'Kühlschrank'], [p.stueck, 'var(--form)', 'Geformt']].filter(x => x[0]);
  $('#titel').textContent = A.n; $('#titel').hidden = !laeuft; $('#intro').hidden = laeuft || !!z.zeitenOk; zeigeWann();
  $('#r-ablauf').hidden = laeuft || !!planfehler; $('#r-rezept').hidden = !!planfehler && !laeuft; $('#laufkarte').hidden = !laeuft; $('#ring').hidden = laeuft;
  if (fehler) {
    ring('#ring', [[1, 'var(--kachel)']], 1, `<b class="lang">Geht nicht auf</b>`); $('#leg').textContent = '';
    $('#unter').textContent = fehler === 'viel' ? 'Mit so viel Hefe ist der Teig schon vor dem Formen reif.' : 'Mit so wenig Hefe wird der Teig auch nach drei Tagen nicht reif.';
  } else {
    if (planfehler) ring('#ring', [[1, 'var(--kachel)']], 1, `<b class="lang">Klappt nicht</b><span>${tag(z.ziel)}, ${uhr(z.ziel)} Uhr</span>`);
    else ring('#ring', phasen, 1, `<span>Start ${tag(los)}</span><b>${uhr(los)}</b><em>${gramm(rez.hefe)} Hefe</em>`);
    $('#leg').innerHTML = phasen.map(([h, c, n]) => `<span style="--c:${c}">${n} ${h % .5 ? std(h) : knapp(h) + ' h'}</span>`).join('');
    $('#unter').textContent = '';
  }
  $('#s-zeit').textContent = z.auto ? 'automatisch' : fehler ? 'geht nicht auf' : p.vor ? `${std(p.vor)} + ${std(e)}` : std(e); $('#s-mehr').textContent = `je ${zahl(z.gewicht)} g, ${grad(z.raum)}`; $('#s-rezept').textContent = fehler ? '' : `${gramm(rez.mehl)} Mehl, ${gramm(rez.hefe)} Hefe`;

  // Programme mit der jeweiligen Hefemenge
  $('#autobox').hidden = !!z.auto; $('#programme').hidden = zeit; $('#hefebox').hidden = !zeit;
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
  for (const k of ['gewicht']) if (document.activeElement !== $('#' + k)) $('#' + k).value = z[k];
  $('#s-temp').textContent = z.kalt ? `${grad(z.raum)}, ${grad(z.kuehl)}` : grad(z.raum);
  $('#s-phasen').textContent = [p.stock, p.kalt, p.stueck].filter(Boolean).map(std).join(' + ');
  $('#s-hefeart').textContent = hefeName();
  $('#s-zutat').textContent = `${z.wasser} %, ${zahl(z.salz, 1)} %, ${zahl(z.oel, 1)} %`;
  $('#s-kneten').textContent = `${z.maschine ? 'Maschine' : 'von Hand'}, Wasser ${zahl(akt.wt)} °C`;
  $('#s-kurve').textContent = fehler ? '' : `gut von ${uhr(start + fenster.von * H)} bis ${uhr(start + fenster.bis * H)}`;

  // Hinweise
  const liste = schritte(p, start, akt.wt, bk), stoert = liste.find(x => !Planer.geht(x.lage) && x.ms > jetzt), spaet = !laeuft && los < jetzt - 6e4, anders = !laeuft && planfehler && ausweg();
  const hinw = (laeuft ? [] : planfehler ? [anders ? `${A.n} klappt bis ${tag(z.ziel)} um ${uhr(z.ziel)} Uhr nicht. ${ARTEN[anders].n} geht schneller und klappt noch.` : `${A.n} klappt bis ${tag(z.ziel)} um ${uhr(z.ziel)} Uhr nicht, ohne dass du nachts, in der Schule oder unterwegs ran musst.`,
      planfehler.naechste && `${gross(tag(planfehler.naechste))} ${uhr(planfehler.naechste)}`, () => { z.ziel = planfehler.naechste; z.auto = 1; neu(); }, anders && `${ARTEN[anders].n} nehmen`, () => nimmArt(anders)]
    : fehler ? [fehler === 'viel' ? 'Nimm weniger Hefe oder lass den Teig kürzer gehen.' : 'Nimm mehr Hefe oder stell den Teig wärmer.']
    : spaet ? [`Dafür hättest du ${tag(los)} um ${uhr(los)} Uhr anfangen müssen.`, 'Ab jetzt rechnen', abJetzt]
    : stoert ? [`„${stoert.n}“ fällt ${tag(stoert.ms)} um ${uhr(stoert.ms)} Uhr ${GRUND[stoert.lage]}.`, ...(z.auto ? ['Andere Zeit vorschlagen', () => { z.ziel = frueheste() || z.ziel; neu(); }] : ['Automatisch planen', () => { z.auto = 1; neu(); }])]
    : prozent > 3 ? ['So kurz braucht der Teig sehr viel Hefe und schmeckt danach. Plane lieber mehr Zeit ein.']
    : akt.ende.alter > 45 ? ['So lange im Warmen hält kaum ein Mehl durch, der Teig wird klebrig. Kürzer gehen lassen oder den Kühlschrank nutzen.'] : []);
  hinweis('#hinweis', ...hinw); hinweis('#w-hinweis', ...hinw); $('#w-start').hidden = !!hinw.length; $('#w-start').textContent = `Du fängst ${tag(los)} um ${uhr(los)} Uhr an.`;
  // Nachfragen, wenn unklar ist, ob jemand zu Hause ist
  const offenF = !laeuft && !planfehler && !fehler && !spaet && z.zeitenOk && liste.find(x => x.lage === 'frage' && !['ofen', 'back', 'raus'].includes(x.k));
  $('#frage').hidden = !offenF;
  if (offenF) {
    $('#f-text').innerHTML = `<b>Bist du ${tag(offenF.ms)} um ${uhr(offenF.ms)} Uhr zu Hause?</b><small>Dann steht an: ${offenF.n}, etwa ${offenF.min} Minuten.</small>`;
    $('#f-ja').onclick = () => { z.zeiten.da.push({ von: offenF.ms - H, bis: offenF.ms + 1.5 * H }); neu(false); };
    $('#f-nein').onclick = () => { const w = { von: offenF.ms - H, bis: offenF.ms + 2 * H }; z.zeiten.weg.push(w); if (!z.auto) z.auto = 1; neu(); melden(planfehler ? 'Dann geht es zu dieser Zeit nicht' : 'Plan angepasst', 'Rückgängig', () => { z.zeiten.weg = z.zeiten.weg.filter(x => x !== w); neu(); }); };
  }
  $('#s-ablauf').textContent = `${liste.length} Schritte`;
  $('#ablauf').innerHTML = liste.map(x => `<li style="--c:${PFARBE[x.k]}"><span>${x.n}</span><time>${tag(x.ms)}, <b>${uhr(x.ms)}</b></time></li>`).join('');

  // Abwiegen, bei Rezepten mit Vorteig in zwei Schritten
  const kachel = ([n, v, x]) => `<div${x ? ' class="hefe"' : ''}><span>${n}</span><b>${gramm(v)}</b></div>`, mv = vt ? rez.mehl * vt.anteil : 0, wv = vt ? mv : rez.wasser, hv = vt ? rez.hefe * vt.hefe / vt.gesamt : rez.hefe;
  const korn = rez.mehl * z.vollkorn / 100, weiss = z.vollkorn ? 'Weißmehl' : basis(z.art) === 'pizza' && p.vor ? 'Pizzamehl' : 'Mehl';
  const teil1 = [[weiss, mv], ['Wasser', wv], [hefeName(), hv, 1]], teil2 = vt && [[weiss, rez.mehl - mv - korn], ...(korn ? [['Vollkornmehl', korn]] : []), ['Wasser', rez.wasser - wv], ['Salz', rez.salz], ...(p.oel ? [['Olivenöl', rez.oel]] : []), ...(vt.extra ? [[hefeName() + ' extra', rez.hefe - hv, 1]] : [])];
  const alles = [[weiss, rez.mehl - korn], ...(korn ? [['Vollkornmehl', korn]] : []), ['Wasser', rez.wasser], ['Salz', rez.salz], ...(p.oel ? [['Olivenöl', rez.oel]] : []), [hefeName(), rez.hefe, 1]];
  $('#rezept').innerHTML = vt ? '<h2>1. Vorteig</h2>' + teil1.map(kachel).join('') + '<h2>2. Hauptteig dazu</h2>' + teil2.map(kachel).join('') : '<h2>Abwiegen</h2>' + alles.map(kachel).join('');
  // Eine einzelne Kachel am Ende eines Abschnitts über beide Spalten ziehen
  { let n = 0; for (const k of $('#rezept').children) { n = k.tagName === 'H2' ? 0 : n + 1; if (n % 2 && (!k.nextElementSibling || k.nextElementSibling.tagName === 'H2')) k.style.gridColumn = '1/-1'; } }
  const ml = hv * 100, gl = Math.ceil(hv); $('#d-loesung').hidden = hv >= 2 || ml > wv;
  $('#loesung').textContent = `Löse ${gl} g Hefe in ${99 * gl} g Wasser auf und rühr gut um. Davon gibst du ${zahl(ml)} g in den ${vt ? 'Vorteig' : 'Teig'} und nimmst dort nur noch ${zahl(wv - ml * .99)} g normales Wasser dazu. Den Rest der Lösung schüttest du weg.`;
  const m = Teig.mehlTipp(akt.ende.alter), belegt = loest(z.art) === 'stueck';
  $('#s-mehl').textContent = belegt ? (pro() ? m.w : 'Eiweiß ' + m.eiweiss) : 'Type 550';
  $('#mehl').textContent = belegt ? `Nimm Pizzamehl (Tipo 00) oder Type 550 mit ${m.eiweiss} Eiweiß, das steht hinten auf der Packung. Je länger der Teig geht, desto mehr Eiweiß braucht er.${pro() ? ` Backstärke ${m.w}, Hefeanteil ${zahl(prozent * Teig.FAKTOR[z.hefeart], 3)} %.` : ''}`
    : `Weizenmehl Type 550 klappt immer. Bis zu ein Drittel kannst du durch Vollkorn oder Roggen ersetzen, dann 2 bis 3 % mehr Wasser nehmen und früher nachschauen: Vollkorn geht schneller.${pro() ? ` Hefeanteil ${zahl(prozent * Teig.FAKTOR[z.hefeart], 3)} %.` : ''}`;

  // Mein Teig: der laufende Teig mit dem nächsten Handgriff
  $('#start').hidden = laeuft || !!fehler || !!planfehler || spaet; $('#start small').textContent = offenF || !z.zeitenOk ? 'Vorher noch eine kurze Frage' : `Start ${tag(los)} um ${uhr(los)} Uhr`; $('#p-unter').hidden = !laeuft; $('#band').hidden = !laeuft; $('#leer').hidden = laeuft || !!z.frage; $('#nachher').hidden = laeuft || !z.frage; $('#laeuft').hidden = !laeuft;
  $('#p-titel').textContent = laeuft ? A.n : 'Mein Teig';
  if (laeuft) {
    const i = z.fertig, n = liste[i], rest = n && n.ms - jetzt, mengen = n && (n.k === 'vor' ? teil1 : n.k === 'knet' ? teil2 || alles : null), offen = $$('#plan details').map(d => d.open), dran = rest < 15 * 6e4, ungut = z.verschoben && liste.find((x, j) => j >= i && x.ms > jetzt && !Planer.geht(x.lage));
    const wann = n && (rest > 6e4 ? `in ${std(rest / H)}` : rest > -10 * 6e4 ? 'jetzt' : `seit ${std(-rest / H)}`);
    ring('#p-ring', phasen, stand, n ? `<b class="lang">${kurzStd(Math.max(1 / 60, Math.abs(rest) / H))}</b><span>${rest > 6e4 ? 'bis' : 'dran seit'}</span><em>${n.n}</em>` : '<b class="lang">Fertig</b>');
    $('#band').textContent = n ? `${A.n}: ${n.n} ${wann}` : `${A.n} ist fertig`;
    $('#p-unter').textContent = `${direkt(z.art) ? 'Teig fertig' : 'Fertig gebacken'} ${tag(z.ziel)} um ${uhr(z.ziel)} Uhr`;
    $('#jetztdran').hidden = !n; $('#jetztdran').style.setProperty('--c', n ? PFARBE[n.k] : '');
    if (n) {
      $('#j-wann').textContent = dran ? 'Jetzt dran' : `Als Nächstes, ${tag(n.ms)} um ${uhr(n.ms)} Uhr`; $('#j-name').textContent = n.n; $('#j-text').textContent = n.x;
      $('#j-mengen').innerHTML = mengen ? mengen.map(([a, v]) => `<li><span>${a}</span><b>${gramm(v)}</b></li>`).join('') : ''; $('#j-fertig').className = dran ? 'voll' : ''; $('#j-timer').hidden = n.k !== 'back';
      hinweis('#p-hinweis', ...(i === 0 && rest < -45 * 6e4 ? [`Du bist ${std(-rest / H)} zu spät dran. Fang jetzt an und tipp danach auf „Erledigt“, dann rückt alles nach hinten. Oder plane neu.`, 'Neu planen', neuPlanen] : i > 0 && rest < -90 * 6e4 && n.k !== 'raus' ? ['Du bist spät dran. Verlass dich jetzt auf die Fingerprobe statt auf die Uhr.']
        : ungut ? [`„${ungut.n}“ fällt jetzt ${tag(ungut.ms)} um ${uhr(ungut.ms)} Uhr ${GRUND[ungut.lage]}. Stell den ${ungut.k === 'knet' && p.vor ? 'Vorteig' : 'Teig'} vorher in den Kühlschrank und mach weiter, sobald du wieder kannst. Dort geht er viel langsamer.`] : []));
      const v = versatz; $('#versatz').hidden = !v;
      if (v) { $('#versatz b').textContent = `${v.n}: gerade erst gemacht?`; $('#versatz small').textContent = `Geplant war ${tag(v.ms)} um ${uhr(v.ms)} Uhr. Bei „Ja“ rückt der ganze Plan ${std(Math.abs(v.um) / H)} nach ${v.um > 0 ? 'hinten' : 'vorne'}.`; }
    } else hinweis('#p-hinweis');
    $('#plan').innerHTML = liste.map((x, j) => `<li class="${j < i ? 'vorbei' : j === i ? 'dran' : ''}" style="--c:${PFARBE[x.k]}"><time>${uhr(x.ms)}<small>${tag(x.ms)}</small></time><details${offen[j] ? ' open' : ''}><summary><span>${x.n}</span></summary><div>${esc(x.x)}</div></details></li>`).join('');
    $('#s-schritte').textContent = n ? `${i + 1} von ${liste.length}` : ''; $('#stopp').textContent = i ? 'Teig beenden' : 'Plan ändern'; $('#zurueck').hidden = !i;
  }
  $('#kalender').hidden = !laeuft || !!nativ;
  const pr = Math.round((z.korr - 1) * 100); $('#korr').hidden = !pr; $('#korr span').textContent = `Angepasst an deine Küche: ${pr > 0 ? '+' : '−'}${Math.abs(pr)} % Hefe.`;
  zeigeBacken(); malen(); zeigeRaeder();
}

// ---------- Wann soll es fertig sein? ----------
const ZEITEN = [['12:30', 'Mittag'], ['16:00', 'Nachmittag'], ['19:00', 'Abend']], TAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const gross = s => s[0].toUpperCase() + s.slice(1);
let machbarkeit = {};   // Suche nur neu, wenn sich Gebäck, Zeiten, Ofen oder die halbe Stunde geändert haben
function chipKlappt(datum, zeit) {
  const k = JSON.stringify([z.art, z.gewicht, z.zeiten, z.ofen, z.grade, Math.floor(Date.now() / 18e5)]); if (machbarkeit.k !== k) machbarkeit = { k };
  return machbarkeit[datum + zeit] ??= klappt(+new Date(`${datum}T${zeit}`)) ? 1 : 0;
}
function zeigeWann() {
  const d = new Date(z.ziel), da = Planer.datum(d), t = uhr(z.ziel), zt = z.zeiten, kurzTag = i => i === 0 ? 'Heute' : i === 1 ? 'Morgen' : i === 2 ? 'Übermorgen' : null;
  $('#bt-wann').textContent = direkt(z.art) ? 'Wann soll der Teig fertig sein?' : `Wann ${z.anzahl > 1 ? 'sollen' : 'soll'} ${z.anzahl > 1 ? 'die ' + ARTEN[z.art].stk : { brot: 'das Brot', broetchen: 'das Brötchen', focaccia: 'die Focaccia' }[basis(z.art)]} fertig sein?`;
  $('#uhrzeiten').innerHTML = '<button data-uhr="frueh">So früh<small>es geht</small></button>' + ZEITEN.map(([v, n]) => { const nie = !z.lauf && !chipKlappt(da, v); return `<button data-uhr="${v}" aria-pressed="${v === t}"${nie ? ' class="nie"' : ''}>${n}<small>${nie ? 'geht nicht' : v}</small></button>`; }).join('');
  const s = zt.schule, reihe = s.tage.length === 5 && !s.tage.includes(0) && !s.tage.includes(6) ? 'Mo bis Fr' : s.tage.map(i => TAGE[i]).join(', '), schule = s.an && s.tage.length ? `Schule ${reihe} ${s.von} bis ${s.bis}` : 'keine Schule';
  $('#s-zeiten').textContent = zt.weg.length ? `${zt.weg.length}× unterwegs` : s.an ? `Schule bis ${s.bis}` : 'ohne Schule';
  $('#zeitfrage').hidden = !!z.zeitenOk || !!z.lauf; $('#zeitfrage small').textContent = `${schule}. Nachts von ${zt.schlaf.von} bis ${zt.schlaf.bis}, an freien Tagen bis ${zt.schlaf.frei}.`;
  $$('[data-zeit]').forEach(i => { const [a, b] = i.dataset.zeit.split('.'); if (document.activeElement !== i) i.value = b ? zt[a][b] : zt[a]; });
  $('#schultage').innerHTML = [1, 2, 3, 4, 5, 6].map(i => `<button data-st="${i}" aria-pressed="${!!s.an && s.tage.includes(i)}">${TAGE[i]}</button>`).join('');
  $('#wegliste').innerHTML = zt.weg.map((w, i) => `<li><span>${tag(w.von)}, ${uhr(w.von)} bis ${tag(w.von) === tag(w.bis) ? '' : tag(w.bis) + ', '}${uhr(w.bis)}</span><button data-weg="${i}" aria-label="Eintrag löschen">Löschen</button></li>`).join('');
}
const setzeZiel = (datum, zeit) => { const v = +new Date(`${datum}T${zeit}`); if (v) { z.ziel = v; neu(false); } };
$('#uhrzeiten').onclick = ev => { const b = ev.target.closest('button'); if (b?.dataset.uhr === 'frueh') soFrueh(); else if (b) setzeZiel(Planer.datum(new Date(z.ziel)), b.dataset.uhr); };
$('#z-passt').onclick = () => { z.zeitenOk = 1; neu(false); };
$('#z-aendern').onclick = () => { z.zeitenOk = 1; neu(false); blatt('zeiten'); };
$$('[data-zeit]').forEach(i => i.onchange = () => { const [a, b] = i.dataset.zeit.split('.'); if (!i.value && a !== 'ferien') return zeigeWann(); if (b) z.zeiten[a][b] = i.value; else z.zeiten[a] = i.value; z.zeitenOk = 1; neu(); });
$('#schultage').onclick = ev => { const i = +ev.target.dataset.st, s = z.zeiten.schule; if (!i) return; const t = s.an ? s.tage : []; s.tage = t.includes(i) ? t.filter(x => x !== i) : [...t, i].sort(); s.an = s.tage.length ? 1 : 0; z.zeitenOk = 1; neu(); };
$('#w-neu').onclick = () => {
  const t = $('#w-tag').value, v = +new Date(`${t}T${$('#w-von').value}`); let b = +new Date(`${t}T${$('#w-bis').value}`); if (!v || !b) return melden('Trag Tag, von und bis ein');
  if (b <= v) b += 24 * H; z.zeiten.weg.push({ von: v, bis: b }); z.zeiten.weg.sort((a, c) => a.von - c.von); neu();
};
$('#wegliste').onclick = ev => { const i = ev.target.dataset.weg; if (i != null) { z.zeiten.weg.splice(i, 1); neu(); } };

function zeigeBacken() {
  const b = backen(z.bart, z.bgew), A = ARTEN[z.bart], r = REGLER.grad[0]; z.ofen = b.o.id;
  $$('[data-arten=backen] button').forEach(b => druecken(b, b.dataset.art === z.bart)); $('#bf-gewicht').textContent = `${zahl(z.bgew)} g`; $('#bf-ofen').textContent = b.o.name; $('#bf-grad').textContent = grad(b.grad); $('#s-oefen').textContent = z.oefen.length;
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

// ---------- Meldungen ----------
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
function neu(verschieben = true) {
  if (z.auto) machbar(); else if (!z.lauf) { planfehler = null; z.essen = z.ziel - backVorlauf(); if (verschieben && planStart(rechnen().p) - vorlauf(z) * H < Date.now()) machbar(); }
  zeigen(); sichern();
}
function abJetzt() { z.essen = Math.ceil((Date.now() + (gesamt(rechnen().p) + vorlauf(z)) * H) / 3e5) * 3e5; z.ziel = z.essen + backVorlauf(); zeigen(); sichern(); }
const plus = (k, d, n) => `<button class="pm" type="button" data-k="${k}" data-d="${d}" aria-label="${n} ${d < 0 ? 'verringern' : 'erhöhen'}">${d < 0 ? '−' : '+'}</button>`;
const stell = (k, n, e = '') => `<div class="stell"><label for="${k}">${n}</label><span>${plus(k, -1, n)}<input type="number" inputmode="numeric" id="${k}" aria-label="${n}${e}">${plus(k, 1, n)}</span></div>`;
$('#menge').innerHTML = stell('gewicht', 'Teig je Stück (g)'); $('#b-gewicht').innerHTML = stell('bgew', 'Teig je Stück (g)');
$$('[data-regler]').forEach(d => d.innerHTML = REGLER[d.dataset.regler].map(([k, n, a, b, s]) => `<div class="regler"><label for="${k}"><span>${n}</span><output for="${k}"></output></label><div>${plus(k, -1, n)}<input type="range" id="${k}" min="${a}" max="${b}" step="${k === 'stueck' || k === 'stock' ? 'any' : s}">${plus(k, 1, n)}</div></div>`).join(''));
const grenzen = k => k === 'anzahl' ? [1, 30, 1] : k === 'gewicht' ? ARTEN[z.art].gew : k === 'bgew' ? ARTEN[z.bart].gew : Object.values(REGLER).flat().find(r => r[0] === k).slice(2, 5);
const wert = k => k === 'grad' ? backen(z.bart, z.bgew).grad : k === 'haupt' ? gesamt(z) : z[k];
function setze(k, v) {
  const [lo, hi] = grenzen(k); v = +Math.max(lo, Math.min(hi, v)).toFixed(2);
  if (k === 'grad') { z.grade[backen(z.bart, z.bgew).key] = v; zeigen(); return sichern(); }
  if (['haupt', 'vor', 'stock', 'kalt', 'stueck'].includes(k)) z.auto = 0;
  if (k === 'haupt') { z.stock = Math.max(.5, v - z.kalt - z.stueck); return neu(); }
  z[k] = v; if (k === 'gewicht' && z.art === z.bart) z.bgew = v;
  k === 'bgew' ? (zeigeBacken(), sichern()) : neu(['vor', 'stock', 'kalt', 'stueck'].includes(k));
}
document.addEventListener('click', ev => { const b = ev.target.closest('.pm'); if (!b || b.disabled) return; const k = b.dataset.k, s = grenzen(k)[2]; if (k in z || k === 'grad' || k === 'haupt') setze(k, (Math.round(wert(k) / s) + +b.dataset.d) * s); });
$$('.regler input').forEach(i => {
  // Wer nur über den Schieber scrollt, soll nichts verstellen: Der Browser bricht dann ab und der alte Wert kommt zurück
  let vorher; i.onpointerdown = () => { vorher = [wert(i.id), z.auto]; };
  i.onpointercancel = () => { if (!vorher || wert(i.id) === vorher[0]) return; setze(i.id, vorher[0]); if (vorher[1] !== z.auto) { z.auto = vorher[1]; neu(); } };
  i.oninput = () => { const s = grenzen(i.id)[2]; setze(i.id, Math.round(i.value / s) * s); };
  if (i.step === 'any') i.onkeydown = ev => { const d = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5 }[ev.key]; if (d) { ev.preventDefault(); setze(i.id, z[i.id] + d); } };
});
for (const k of ['gewicht', 'bgew']) { const i = $('#' + k); i.onchange = () => { const v = Math.round(parseFloat(i.value)); setze(k, v > 0 ? v : z[k]); i.value = z[k]; }; }
function nimmBack(k) { z.bart = k; if (z.oefen.some(o => o.id === ARTEN[k].ofen)) z.ofen = ARTEN[k].ofen; z.bgew = k === z.art ? z.gewicht : z.je[k]?.gewicht ?? ARTEN[k].g.gewicht; zeigen(); sichern(); }
$$('[data-arten]').forEach(d => {
  d.innerHTML = Object.entries(ARTEN).map(([k, a]) => `<button data-art="${k}">${a.n}</button>`).join('');
  d.onclick = ev => { const k = ev.target.dataset.art; if (k) d.dataset.arten === 'backen' ? nimmBack(k) : k !== z.art && nimmArt(k); };
});
function nimmArt(k) {
  z.je[z.art] = Object.fromEntries(JE.map(f => [f, z[f]])); Object.assign(z, OHNE, ARTEN[k].g, z.je[k]); z.art = z.bart = k; z.bgew = z.gewicht; if (z.oefen.some(o => o.id === ARTEN[k].ofen)) z.ofen = ARTEN[k].ofen; machbar(); neu(false);
}
$('#programme').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const [, stock, kalt, stueck, vor = 0] = ARTEN[z.art].prog[b.dataset.i]; Object.assign(z, { stock, kalt, stueck, vor, auto: 0 }); machbar(); neu(false); $(`#programme [data-i="${b.dataset.i}"]`)?.focus({ preventScroll: true }); };
$$('[data-feld]').forEach(w => w.onclick = ev => {
  const v = ev.target.dataset.w, k = w.dataset.feld; if (v == null || v === String(z[k])) return;
  if (k === 'modus') z.auto = 0;
  if (k === 'modus' && v === 'zeit') z.hefeG = Math.max(.01, +akt.rez.hefe.toFixed(2));
  if (k === 'hefeart') z.hefeG = Math.max(.01, +(z.hefeG * Teig.FAKTOR[v] / Teig.FAKTOR[z.hefeart]).toFixed(2));
  z[k] = k === 'maschine' ? +v : v; neu();
});
$('#hefeschnell').innerHTML = [0.1, 0.3, 0.5, 1, 2].map(g => `<button type="button" data-g="${g}">${knapp(g)} g</button>`).join('');
$('#hefeschnell').onclick = ev => { const g = +ev.target.dataset.g; if (g) { z.hefeG = g; neu(); } };
$('#hefeG').oninput = ev => { const v = parseFloat(ev.target.value); if (v > 0 && v <= 100) { z.hefeG = v; neu(); } };
$('#autobox button').onclick = () => { z.auto = 1; neu(); };
function soFrueh() { z.auto = 1; z.ziel = Date.now() + 36e5; const t = frueheste(); if (t) z.ziel = t; neu(); }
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

// Teig übernehmen, abhaken und beenden
const nativPlan = () => nativ?.postMessage({ typ: 'erinnern', liste: schritte(akt.p, akt.start, akt.wt).filter((s, i) => i >= z.fertig && s.ms > Date.now() + 1000).map(s => ({ zeit: s.ms, titel: s.n, text: s.x })) });
let versatz = null;   // zuletzt abgehakter Schritt, der deutlich neben dem Plan lag
$('#laufkarte button').onclick = () => reiter('plan');
$('#start').onclick = () => {
  const f = [$('#zeitfrage'), $('#frage')].find(x => !x.hidden);
  if (f) { f.scrollIntoView({ block: 'center', behavior: ruhig.matches ? 'auto' : 'smooth' }); if (!ruhig.matches) f.animate([{}, { transform: 'scale(1.03)' }, {}], { duration: 450, delay: 250, easing: 'ease-in-out' }); return; }
  z.lauf = Date.now(); z.fertig = 0; z.frage = 0; zeigen(); sichern(); reiter('plan'); nativPlan();
};
function beenden() { z.lauf = 0; z.fertig = 0; z.verschoben = 0; versatz = null; nativ?.postMessage({ typ: 'erinnernAus' }); }
function neuPlanen() { beenden(); z.auto = 1; vorschlagen(); zeigen(); sichern(); reiter('teig'); }
const merken = () => { const alt = { lauf: z.lauf, essen: z.essen, ziel: z.ziel, fertig: z.fertig, frage: 0, stock: z.stock, kalt: z.kalt, stueck: z.stueck, vor: z.vor, modus: z.modus, auto: z.auto, verschoben: z.verschoben }; return () => { Object.assign(z, alt); versatz = null; zeigen(); sichern(); reiter('plan'); nativPlan(); }; };
$('#stopp').onclick = () => { const zurueck = merken(), hatte = z.fertig, gebacken = hatte > schritte(akt.p, akt.start, akt.wt).findIndex(s => s.k === 'back'); beenden();
  // Nach dem Teig nur fragen, wenn er auch gebacken wurde, sonst verstellt die Antwort die Hefe grundlos
  if (gebacken) z.frage = 1; vorschlagen(); zeigen(); sichern(); reiter(gebacken ? 'plan' : 'teig'); if (hatte) melden('Teig beendet', 'Rückgängig', zurueck); };
$('#j-fertig').onclick = () => {
  const zurueck = merken(), liste = schritte(akt.p, akt.start, akt.wt), n = liste[z.fertig], um = Math.round((Date.now() - n.ms) / 3e5) * 3e5; z.fertig++;
  versatz = Math.abs(um) >= 30 * 6e4 && ['vor', 'knet', 'kalt', 'form'].includes(n.k) ? { n: n.n, ms: n.ms, um } : null;
  if (z.fertig >= liste.length) { beenden(); z.frage = 1; vorschlagen(); }
  zeigen(); sichern(); nativ && z.lauf && nativPlan(); scrollTo(0, 0);
  if (!ruhig.matches) $(z.lauf ? '#jetztdran' : '#nachher').animate([{ opacity: 0, transform: 'translateX(28px)' }, {}], { duration: 380, easing: 'cubic-bezier(.22,.8,.2,1)' });
  melden(`${n.n} erledigt`, 'Rückgängig', zurueck);
};
$('#v-ja').onclick = () => { const zurueck = merken(), um = versatz.um; versatz = null; z.essen += um; z.ziel += um; z.verschoben = 1; zeigen(); sichern(); nativPlan(); melden(`Plan um ${std(Math.abs(um) / H)} verschoben`, 'Rückgängig', zurueck); };
$('#v-nein').onclick = () => { versatz = null; zeigen(); };
$('#zurueck').onclick = () => { versatz = null; if (z.fertig) { z.fertig--; zeigen(); sichern(); nativPlan(); } };
$('#j-timer').onclick = () => { z.bart = z.art; z.bgew = z.gewicht; zeigen(); reiter('backen'); };
$('#leer button').onclick = () => reiter('teig');
$('#nachher').onclick = ev => { const w = ev.target.dataset.w; if (!w) return; const alt = z.korr; z.korr = Math.max(.4, Math.min(2.5, +(z.korr * { jung: 1.15, gut: 1, ueber: .85 }[w]).toFixed(3))); z.frage = 0; zeigen(); sichern(); reiter('teig'); if (w !== 'gut') melden(`Ab jetzt ${w === 'jung' ? 'etwas mehr' : 'etwas weniger'} Hefe`, 'Rückgängig', () => { z.korr = alt; zeigen(); sichern(); }); };
$('#korr button').onclick = () => { z.korr = 1; neu(); };
$('#band').onclick = () => reiter('plan');
$('#svg').onpointerdown = $('#svg').onpointermove = ev => { zeiger = ev.clientX - $('#svg').getBoundingClientRect().left; malen(); };
$('#svg').onpointerleave = () => { zeiger = null; malen(); };
$('#d-kurve').ontoggle = malen; addEventListener('resize', malen);

$('#begriffe').innerHTML = [['Gehen lassen', 'Der Teig steht und die Hefe macht ihn luftig. Erst als ganzer Teig, dann noch einmal geformt.'], ['Vorteig', 'Etwas Mehl, Wasser und die Hefe gehen schon mal vor. Das gibt mehr Geschmack und spart Hefe. Danach kommt der Rest dazu.'], ['Reif', 'Der Teig ist genau richtig zum Backen: locker, aber noch nicht zusammengefallen.'], ['Fingerprobe', 'Drück mit dem Finger leicht in den Teig. Kommt die Delle langsam zurück, kann er in den Ofen.'],
  ['Frischhefe und Trockenhefe', 'Frischhefe ist der weiche Würfel aus dem Kühlregal, Trockenhefe das Pulver im Tütchen.'], ['Wenig Hefe', 'Dauert länger, dafür schmeckt der Teig besser und liegt leichter im Magen.'], ['Vorteig und Kühlschrank', 'Passt es mit deinen Zeiten nicht anders, plant die App den Teig über den Kühlschrank. Dort geht er viel langsamer.'], ['Pro', 'Oben rechts umschalten, wenn du Wasser, Salz, Gehphasen und den Verlauf selbst einstellen willst.']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');

// ---------- Glas-Fenster von unten ----------
let vorherFokus = null;
function blatt(id) {
  const auf = $('.blatt.auf'), neu = id && $('#blatt-' + id);
  if (auf) { auf.classList.remove('auf'); auf.style.transform = ''; }
  for (const e of [$('main'), $('.kopf'), $('#start')]) e.inert = !!neu;
  $('#schleier').classList.toggle('auf', !!neu);
  if (neu) { if (!auf) vorherFokus = document.activeElement; neu.classList.add('auf'); neu.querySelector('.blattinhalt').scrollTop = 0; zeigeRaeder(); malen(); neu.focus({ preventScroll: true }); }
  else if (auf) vorherFokus?.focus?.({ preventScroll: true });
}
document.addEventListener('click', ev => { const b = ev.target.closest('[data-blatt],[data-zu]'); if (b) blatt(b.dataset.blatt); });
$('#schleier').onclick = () => blatt();
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') blatt(); });
// Am Griff nach unten ziehen schließt
$$('.griff').forEach(g => {
  const b = g.parentElement; let y0 = null;
  g.onpointerdown = ev => { y0 = ev.clientY; g.setPointerCapture(ev.pointerId); b.style.transition = 'none'; };
  g.onpointermove = ev => { if (y0 != null) b.style.transform = `translateY(${Math.max(0, ev.clientY - y0)}px)`; };
  g.onpointerup = g.onpointercancel = ev => { if (y0 == null) return; const weit = ev.clientY - y0 > 80; y0 = null; b.style.transition = ''; b.style.transform = ''; if (weit) blatt(); };
});

// ---------- Drehräder ----------
const ZH = 36, zweist = v => String(v).padStart(2, '0');
const zielTeil = f => { const d = new Date(z.ziel); f(d); d.setSeconds(0, 0); z.ziel = +d; neu(false); };
const tagePlus = i => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); return d; };
const MONAT = ['Jan.', 'Feb.', 'März', 'April', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
// liste: [Wert, Text, blass]; ist: gewählter Platz; setze: neuer Wert
const RAEDER = {
  tag: { liste: () => Array.from({ length: 14 }, (_, i) => { const d = tagePlus(i), k = Planer.datum(d); return [i, i < 3 ? ['Heute', 'Morgen', 'Übermorgen'][i] : `${TAGE[d.getDay()]}, ${d.getDate()}. ${MONAT[d.getMonth()]}`, !z.lauf && !ZEITEN.some(([v]) => chipKlappt(k, v))]; }),
    ist: () => Math.round((new Date(z.ziel).setHours(12, 0, 0, 0) - tagePlus(0)) / 24 / H), setze: i => zielTeil(d => { const t = tagePlus(i); d.setFullYear(t.getFullYear(), t.getMonth(), t.getDate()); }) },
  stunde: { liste: () => { const k = Planer.datum(new Date(z.ziel)); return Array.from({ length: 24 }, (_, i) => [i, zweist(i), !z.lauf && !chipKlappt(k, zweist(i) + ':00') && !chipKlappt(k, zweist(i) + ':30')]); }, ist: () => new Date(z.ziel).getHours(), setze: v => zielTeil(d => d.setHours(v)) },
  minute: { liste: () => Array.from({ length: 12 }, (_, i) => [i * 5, zweist(i * 5)]), ist: () => Math.floor(new Date(z.ziel).getMinutes() / 5), setze: v => zielTeil(d => d.setMinutes(v)) }
};
// Gedreht wird nur der Text im Inneren: Transformationen auf den Zeilen selbst verschieben die Einrastpunkte
function drehen(r) {
  const m = r.scrollTop / ZH, i = Math.max(0, Math.min(r.children.length - 1, Math.round(m)));
  [...r.children].forEach((c, j) => { const d = j - m; if (Math.abs(d) < 5) c.firstChild.style.transform = `rotateX(${Math.max(-75, Math.min(75, -d * 24))}deg)`; c.classList.toggle('an', j === i); });
  return i;
}
function zeigeRaeder() {
  if (!$('.blatt.auf .rad')) return;
  $$('.blatt.auf .rad').forEach(r => {
    const R = RAEDER[r.dataset.rad], l = R.liste(), html = l.map(([, t, blass]) => `<div${blass ? ' class="nie"' : ''}><span>${t}</span></div>`).join('');
    if (r.inhalt !== html) { const y = r.scrollTop; r.innerHTML = html; r.inhalt = html; r.scrollTop = y; }
    const i = Math.max(0, Math.min(l.length - 1, R.ist()));
    if (!r.dreht && Math.abs(r.scrollTop - i * ZH) > 1) r.scrollTop = i * ZH;
    drehen(r); r.setAttribute('aria-valuenow', i); r.setAttribute('aria-valuetext', l[i][1]);
  });
}
$$('.rad').forEach(r => {
  const R = RAEDER[r.dataset.rad];
  r.addEventListener('scroll', () => {
    if (!r.children.length) return;
    r.dreht && clearTimeout(r.dreht); drehen(r);
    r.dreht = setTimeout(() => { r.dreht = 0; const i = drehen(r); if (r.closest('.blatt.auf') && i !== R.ist()) R.setze(R.liste()[i][0]); }, 120);
  }, { passive: true });
  r.onclick = ev => { const i = [...r.children].indexOf(ev.target.closest('.rad>div')); if (i >= 0) r.scrollTo({ top: i * ZH, behavior: ruhig.matches ? 'auto' : 'smooth' }); };
  r.onkeydown = ev => { const d = { ArrowDown: 1, ArrowUp: -1 }[ev.key]; if (d) { ev.preventDefault(); r.scrollTo({ top: (Math.round(r.scrollTop / ZH) + d) * ZH }); } };
});

const ruhig = matchMedia('(prefers-reduced-motion:reduce)');
let reinzeit;
function reiter(t) {
  const alle = $$('.tabs button').map(b => b.dataset.tab), vorher = alle.indexOf(document.body.dataset.tab), i = alle.indexOf(t);
  document.body.dataset.tab = t; $('#meldung').hidden = true; blatt(); $('.tabs').style.setProperty('--i', i); $$('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === t));
  $$('[data-seite]').forEach(s => { s.hidden = s.dataset.seite !== t; if (i !== vorher) { s.classList.toggle('rein', !s.hidden); s.style.setProperty('--r', vorher < 0 ? 0 : Math.sign(i - vorher)); } });
  if (i !== vorher) { clearTimeout(reinzeit); reinzeit = setTimeout(() => $$('.rein').forEach(s => s.classList.remove('rein')), 1000); }
  scrollTo(0, 0); malen();
}
// Tippen auf den offenen Tab scrollt nach oben, wie bei Apple
$$('.tabs button').forEach(b => b.onclick = () => b.dataset.tab === document.body.dataset.tab ? scrollTo({ top: 0, behavior: ruhig.matches ? 'auto' : 'smooth' }) : reiter(b.dataset.tab));

// ---------- Kalenderdatei mit Erinnerungen ----------
function kalender() {
  const utc = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''), txt = s => s.replace(/([,;\\])/g, '\\$1');
  // Zeilen länger als 75 Byte müssen laut RFC 5545 umbrochen werden
  const falten = l => { let r = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 74) { r += '\r\n '; n = 1; } r += c; n += b; } return r; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Teigzeit2//DE', ...schritte(akt.p, akt.start, akt.wt).filter((s, i) => i >= z.fertig && s.ms > Date.now()).flatMap(s =>
    ['BEGIN:VEVENT', `UID:${z.lauf}-${s.k}@teigzeit2`, 'DTSTAMP:' + utc(Date.now()), 'DTSTART:' + utc(s.ms), 'DTEND:' + utc(s.ms + s.min * 6e4), 'SUMMARY:' + txt(ARTEN[z.art].n + ': ' + s.n), 'DESCRIPTION:' + txt(s.x),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + txt(s.n), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR'].map(falten).join('\r\n') + '\r\n';
}
const alsApp = navigator.standalone || matchMedia('(display-mode:standalone)').matches;
$('#kal-los').onclick = async () => {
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
z.zeiten.weg = z.zeiten.weg.filter(w => w.bis > Date.now()); z.zeiten.da = z.zeiten.da.filter(w => w.bis > Date.now());
vorschlagen(); history.scrollRestoration = 'manual';
$('#w-tag').value = Planer.datum(new Date(Date.now() + 24 * H));
zeigeOefen(); zeigen(); reiter(z.timer.ende ? 'backen' : z.lauf || z.frage ? 'plan' : 'teig'); sichern();
setInterval(() => { if (!document.activeElement?.closest?.('#programme,#plan,.wann')) { if (!z.lauf && z.auto && planStart(z) - vorlauf(z) * H < Date.now()) machbar(); zeigen(); } }, 30000);
