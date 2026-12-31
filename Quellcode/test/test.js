// Aufruf aus Quellcode/: cat ui/teig.js test/test.js > /tmp/t.js && osascript -l JavaScript /tmp/t.js   (oder node)
(function () {
  const T = globalThis.Teig, out = []; let bad = 0;
  const ok = (n, b, x) => { if (!b) bad++; out.push((b ? 'ok    ' : 'FEHLER ') + n + '  ' + (x ?? '')); };
  const g = { raum: 21, kuehl: 5, teig: 24, anzahl: 4, gewicht: 250, wasser: 64, salz: 2.8, oel: 0, hefeart: 'frisch' };
  const y = (stock, kalt, stueck, m = {}) => { const p = { ...g, ...m, stock, kalt, stueck }; return T.hefeFuer(T.bei(T.verlauf(p), stock + kalt + stueck).eff, p.salz); };
  // Bereiche: übliche Rezeptangaben in % Frischhefe
  for (const [n, a, lo, hi] of [['4 h', [2, 0, 2], .5, 1.3], ['8 h bei 25 °C (AVPN ca. 0,17)', [2, 0, 6, { raum: 25 }], .12, .3], ['24 h Raum', [18, 0, 6], .03, .12],
    ['24 h kalt', [1, 19, 4], .25, .7], ['48 h kalt', [1, 43, 4], .12, .4], ['72 h kalt', [1, 67, 4], .08, .3]]) { const v = y(...a); ok(n, v >= lo && v <= hi, v.toFixed(3) + ' %'); }
  ok('wärmer braucht weniger Hefe', y(2, 0, 6, { raum: 28 }) < y(2, 0, 6, { raum: 18 }));
  const p = { ...g, stock: 1, kalt: 43, stueck: 4 }, r = T.rezept(p, y(1, 43, 4)), s = T.stueckFuer(p, r.hefe);
  ok('Umkehrung trifft 4 h', Math.abs(s.stunden - 4) < .1, s.stunden.toFixed(2));
  ok('Zutaten ergeben 1000 g', Math.abs(r.mehl + r.wasser + r.salz + r.oel + r.hefe - 1000) < 1e-6);
  ok('zu viel Hefe erkannt', T.stueckFuer(p, 60).fehler === 'viel');
  ok('zu wenig Hefe erkannt', T.stueckFuer({ ...p, kalt: 0 }, .02).fehler === 'wenig');
  const v = T.verlauf(p, 20), f = T.fenster(v, T.bei(v, 48).eff); ok('Backfenster umschließt Ende', f.von < 48 && f.bis > 48, f.von.toFixed(1) + '–' + f.bis.toFixed(1));
  out.push(bad ? bad + ' Fehler' : 'alles ok'); if (typeof process !== 'undefined') console.log(out.join('\n')); return out.join('\n');
})();
