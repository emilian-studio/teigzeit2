// Aufruf aus Quellcode/: cat ui/teig.js ui/back.js test/test2.js > t.js && node t.js
(function () {
  const T = globalThis.Teig, B = globalThis.Back, out = []; let bad = 0;
  const ok = (n, b, x) => { if (!b) bad++; out.push((b ? 'ok    ' : 'FEHLER ') + n + '  ' + (x ?? '')); };
  const z = (art, gewicht, grad, unter, m = {}) => B.backzeit({ art, gewicht, grad, unter, ...m }).min;
  // Bereiche: übliche Rezeptangaben in Minuten
  for (const [n, a, lo, hi] of [
    ['Pizza 450 °C Stein', ['pizza', 250, 450, 'stein'], 1, 1.6], ['Pizza 250 °C Blech', ['pizza', 250, 250, 'blech'], 9, 13], ['Pizza 250 °C Stahl', ['pizza', 250, 250, 'stahl'], 5, 7.5],
    ['Flammkuchen 250 °C Blech', ['flammkuchen', 130, 250, 'blech'], 8, 12], ['Flammkuchen 400 °C', ['flammkuchen', 130, 400, 'stein'], 1, 2.5],
    ['Brot 500 g', ['brot', 500, 220, 'stein'], 30, 40], ['Brot 1000 g', ['brot', 1000, 220, 'topf'], 50, 62], ['Brot 1500 g', ['brot', 1500, 220, 'stein'], 60, 75],
    ['Brötchen 80 g', ['broetchen', 80, 230, 'blech'], 15, 20], ['Focaccia 800 g', ['focaccia', 800, 220, 'blech'], 20, 25]]) { const v = z(...a); ok(n, v >= lo && v <= hi, v.toFixed(2) + ' min'); }
  for (const art in B.ART) {
    let vor = Infinity, faellt = true; const r = B.bereich(art, 500);
    for (let t = r.min; t <= r.max; t += 5) { const v = z(art, B.ART[art].ref, t, B.unterlagen(art, 'haus')[0]); if (!(v < vor)) faellt = false; vor = v; }
    ok(art + ': heißer geht schneller', faellt);
    ok(art + ': mehr Teig dauert länger', z(art, B.ART[art].ref * 1.5, 230, B.unterlagen(art, 'haus')[0]) > z(art, B.ART[art].ref, 230, B.unterlagen(art, 'haus')[0]));
    ok(art + ': Unterlagen haben Faktoren', ['haus', 'pizza'].every(t => B.unterlagen(art, t).every(u => B.UNTER[art][u] > 0)));
  }
  ok('Umluft entspricht 20 °C mehr', Math.abs(z('brot', 750, 200, 'stein', { umluft: 1 }) - z('brot', 750, 220, 'stein')) < 1e-9);
  ok('Haushaltsofen begrenzt Pizza auf 250', B.bereich('pizza', 250).max === 250 && B.bereich('pizza', 250).tipp === 250);
  const g = { raum: 21, kuehl: 5, teig: 24, anzahl: 1, gewicht: 900, wasser: 70, salz: 2, oel: 0, hefeart: 'frisch' };
  for (const [n, stock, kalt, stueck] of [['Brot über Nacht', 10.5, 0, 1.5], ['Brot 24 h kalt', 2, 20, 2]]) {
    const p = { ...g, stock, kalt, stueck }, v = T.verlauf(p), h = T.rezept(p, T.hefeFuer(v[v.length - 1].eff, p.salz)).hefe, r = T.stockFuer(p, h);
    ok(n + ': Umkehrung trifft', Math.abs(r.stunden - stock) < 0.1, h.toFixed(2) + ' g -> ' + r.stunden.toFixed(2) + ' h');
  }
  ok('Brot: zu viel Hefe erkannt', T.stockFuer({ ...g, stock: 2, kalt: 20, stueck: 2 }, 40).fehler === 'viel');
  ok('Brot: zu wenig Hefe erkannt', T.stockFuer({ ...g, stock: 2, kalt: 0, stueck: 2 }, 0.005).fehler === 'wenig');
  // Rezepte mit Vorteig: 6 bis 12 h Vorteig, 6 bis 12 h Hauptteig bei Zimmertemperatur
  const pz = { ...g, anzahl: 6, gewicht: 240, wasser: 62, salz: 1.4, oel: 2 };
  const vt = (vor, haupt, m = {}) => { const p = { ...pz, vor, kalt: 0, stueck: 3, stock: haupt - 3, ...m }, v = T.verlauf(p), b = T.hefeFuer(v[v.length - 1].eff, p.salz), x = T.vorteig(p, b); return { ...x, b, p, gramm: T.rezept(p, x.gesamt).hefe, mehl: T.rezept(p, x.gesamt).mehl }; };
  for (const [a, b] of [[6, 6], [6, 12], [8, 8], [8, 12], [12, 6], [12, 12]]) { const x = vt(a, b); ok(`Vorteig ${a} h + Teig ${b} h`, x.anteil >= .1 && x.anteil <= .4 && x.gramm > .1 && x.gramm < 5 && Math.abs(3 * x.hefe + x.extra - x.b) < 1e-9, `${(x.anteil * x.mehl).toFixed(0)} g Mehl, Hefe ${x.gramm.toFixed(2)} g, davon im Hauptteig ${(x.extra * x.mehl / 100).toFixed(2)} g`); }
  ok('Vorteig: länger braucht weniger Hefe', vt(12, 12).gramm < vt(8, 12).gramm && vt(8, 12).gramm < vt(8, 8).gramm);
  ok('Vorteig: wärmer braucht weniger Hefe', vt(8, 12, { raum: 25 }).gramm < vt(8, 12).gramm);
  const vx = vt(8, 12); ok('Vorteig: Umkehrung trifft 9 h', Math.abs(T.vorteigFuer(vx.p, vx.gramm).stunden - 9) < .1, T.vorteigFuer(vx.p, vx.gramm).stunden);
  ok('Vorteig: zu viel Hefe erkannt', T.vorteigFuer(vx.p, 60).fehler === 'viel');
  out.push(bad ? bad + ' Fehler' : 'alles ok'); console.log(out.join('\n')); if (bad) process.exitCode = 1;
})();
