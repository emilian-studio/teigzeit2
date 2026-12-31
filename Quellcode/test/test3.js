let rot = 0; const ok = (b, t) => { if (!b) { rot = 1; console.log('FEHLER', t); } }, H = 3600e3, u = ms => new Date(ms).toLocaleString('de-DE', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const zt = () => ({ schlaf: { von: '22:30', bis: '06:30', frei: '09:00' }, schule: { an: 1, tage: [1, 2, 3, 4, 5], von: '07:30', bis: '14:30' }, ferien: '', weg: [], da: [] });
const pizza = { ideal: { vor: 8, stock: 9, kalt: 0, stueck: 3 }, profile: [[3, 0, 3, 6], [5, 0, 3, 8], [9, 0, 3, 8], [9, 0, 3, 12], [1.5, 16, 3, 8], [1.5, 38, 3, 8]] };
const brot = { ideal: { vor: 8, stock: 10.5, kalt: 0, stueck: 1.5 }, stueckMax: 3, profile: [[4.5, 0, 1.5, 6], [6.5, 0, 1.5, 8], [10.5, 0, 1.5, 8], [10.5, 0, 1.5, 12], [1.5, 16, 1.5, 8], [1.5, 38, 1.5, 8]] };
const t = (j, m, d, h, n = 0) => +new Date(j, m - 1, d, h, n);
for (const [d, w] of [['2027-1-1', 1], ['2027-3-26', 1], ['2027-3-29', 1], ['2027-5-6', 1], ['2027-5-17', 1], ['2027-3-28', 0], ['2026-12-31', 0], ['2026-4-6', 1]]) ok(Planer.feiertag(new Date(...d.split('-').map((x, i) => i === 1 ? x - 1 : +x))) === !!w, 'Feiertag ' + d);
ok(Planer.lage(t(2027, 1, 11, 10), zt()) === 'schule', 'Schule'); ok(Planer.lage(t(2027, 1, 9, 10), zt()) === 'frage', 'Samstag'); ok(Planer.lage(t(2027, 1, 11, 20), zt()) === 'da', 'Abend'); ok(Planer.lage(t(2027, 1, 11, 23), zt()) === 'nacht', 'Nacht');
ok(Planer.lage(t(2027, 1, 11, 10), { ...zt(), ferien: '2027-01-11' }) === 'frage', 'Ferien');
let keine = 0, n = 0; const t0 = Date.now();
for (const [name, o] of [['Pizza', pizza], ['Brot', brot]]) for (let tag = 11; tag < 18; tag++) for (const h of [16, 17, 18, 19, 20]) for (const vorher of [1, 2, 3]) {
  const T = t(2027, 1, tag, h), jetzt = t(2027, 1, tag - vorher, 16, 10), z = zt(), r = Planer.suche({ ...o, T, jetzt, zt: z }); n++;
  if (!r) { keine++; if (vorher > 1 && !(name === 'Pizza' && h === 16 && tag < 16)) ok(0, `${name} ${u(T)} trotz ${vorher} Tagen kein Plan`); continue; }
  const e = r.stock + r.kalt + r.stueck, zeiten = [T - (e + .5 + r.vor) * H, T - (e + .5) * H, ...(r.kalt ? [T - (r.kalt + r.stueck) * H] : []), T - r.stueck * H];
  ok(zeiten[0] >= jetzt && zeiten.every(x => Planer.geht(Planer.lage(x, z))), `${name} ${u(T)}: ${zeiten.map(u)}`);
  ok(r.vor >= 6 && r.vor <= 12 && (r.kalt || r.stock + r.stueck >= 6 && r.stock + r.stueck <= 12), name + ' Spanne ' + JSON.stringify(r));
  if (vorher === 2 && (h === 19) && [11, 13, 16].includes(tag)) console.log(name, 'fertig', u(T), '→', zeiten.map(u).join(' | '), JSON.stringify(r));
}
// Absage muss den Plan verschieben
{ const z = zt(), T = t(2027, 1, 16, 19), jetzt = t(2027, 1, 14, 16), a = Planer.suche({ ...pizza, T, jetzt, zt: z }), f = T - a.stueck * H; z.weg.push({ von: f - H, bis: f + 1.5 * H }); const b = Planer.suche({ ...pizza, T, jetzt, zt: z }), f2 = T - b.stueck * H; ok(f2 < f - H || f2 >= f + 1.5 * H, 'Absage'); }
{ const z = zt(), jetzt = t(2027, 1, 12, 17), T = Planer.naechste({ ...pizza, jetzt, zt: z }, jetzt, 30, 30); ok(T > jetzt && Planer.geht(Planer.lage(T, z)), 'nächste'); console.log('früheste Pizza ab Di 17:00:', u(T)); }
ok(!Planer.suche({ ...pizza, T: t(2027, 1, 12, 19), jetzt: t(2027, 1, 12, 12), zt: zt() }), 'zu knapp');
console.log(`${n} Pläne, ${keine} ohne Lösung bei nur einem Tag Vorlauf, ${Date.now() - t0} ms`); console.log(rot ? 'FEHLER gefunden' : 'alles ok'); if (rot) process.exitCode = 1;
