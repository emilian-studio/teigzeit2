// Zeitplaner von Teigzeit 2: legt die Handgriffe so, dass keiner in Nacht, Schule oder Unterwegs fällt. Ohne Oberfläche testbar.
(function (g) {
  const H = 3600e3, HALB = H / 2, VORTEIG = [6, 12], HAUPT = [6, 12];   // Spannen aus Papas Rezepten in Stunden
  const min = s => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
  const datum = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Bundesweite Feiertage, Ostern nach der Gaußschen Osterformel
  function feiertag(d) {
    if (['1-1', '5-1', '10-3', '12-25', '12-26'].includes(`${d.getMonth() + 1}-${d.getDate()}`)) return true;
    const j = d.getFullYear(), a = j % 19, b = j / 100 | 0, c = j % 100, h = (19 * a + b - (b / 4 | 0) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * (c / 4 | 0) - h - c % 4) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, x = h + l - 7 * m + 114;
    const ostern = Date.UTC(j, (x / 31 | 0) - 1, x % 31 + 1), t = Math.round((Date.UTC(j, d.getMonth(), d.getDate()) - ostern) / 24 / H);
    return [-2, 1, 39, 50].includes(t);
  }
  const schultag = (d, zt) => !!zt.schule.an && zt.schule.tage.includes(d.getDay()) && !feiertag(d) && !(zt.ferien && datum(d) <= zt.ferien);

  // 'nacht', 'schule', 'weg': geht nicht. 'frage': unklar, ob jemand da ist. 'da': passt
  function lage(ms, zt) {
    const d = new Date(ms), m = d.getHours() * 60 + d.getMinutes(), s = schultag(d, zt), v = min(zt.schlaf.von), b = min(s ? zt.schlaf.bis : zt.schlaf.frei);
    if (v > b ? m >= v || m < b : m >= v && m < b) return 'nacht';
    if (zt.weg.some(w => ms >= w.von && ms < w.bis)) return 'weg';
    if (s && m >= min(zt.schule.von) && m < min(zt.schule.bis)) return 'schule';
    if (zt.da.some(w => ms >= w.von && ms < w.bis)) return 'da';
    return m >= (s ? min(zt.schule.bis) : 600) && m < 1080 ? 'frage' : 'da';
  }
  const ORDNUNG = ['nacht', 'schule', 'weg', 'frage', 'da'];
  // Lage über die ganze Dauer eines Handgriffs, der ungünstigste Moment zählt
  const waehrend = (ms, minuten, zt) => { const a = lage(ms, zt), b = lage(ms + Math.max(0, minuten - 1) * 6e4, zt); return ORDNUNG.indexOf(a) < ORDNUNG.indexOf(b) ? a : b; };
  const geht = l => l === 'frage' || l === 'da';

  // T: Zeitpunkt für den Ofen. ideal: {vor, stock, kalt, stueck}. profile: erprobte Abläufe [stock, kalt, stueck, vor]
  function suche({ T, jetzt, zt, ideal, profile, knet = .5, stueckMax = 8 }) {
    const N = Math.min(300, Math.floor((T - jetzt) / HALB)), mach = d => Array.from({ length: N + 1 }, (_, i) => { const l = waehrend(T - i * HALB, d, zt); return geht(l) ? l === 'frage' ? 3 : 0 : Infinity; });
    if (N < 4) return null;
    const lang = mach(30), kurz = mach(10), summe = p => p[0] + p[1] + p[2] + p[3], soll = ideal.stock + ideal.kalt + ideal.stueck + ideal.vor, k2 = knet * 2;
    let best = null;
    for (const p of profile) {
      const [s0, k0, f0, v0] = p, grund = 4 * Math.abs(Math.log(summe(p) / soll)) + (k0 && !ideal.kalt ? 3 : 0);
      const fMax = Math.min(stueckMax, f0 + 4), sMax = k0 ? 4 : v0 ? HAUPT[1] : Math.min(24, s0 + 6), kMin = k0 ? Math.max(8, k0 * .6) : 0, kMax = k0 ? Math.min(80, k0 * 1.5) : 0;
      for (let f = f0 >= 3 ? 2 : 1;   /* Kugeln brauchen zwei Stunden, sonst federn sie zurück */ f <= fMax; f += .5) {
        const cf = grund + 1.2 * Math.abs(f - f0) + lang[f * 2]; if (!(cf < (best?.kosten ?? 1e9))) continue;
        for (let k = Math.ceil(kMin * 2) / 2; k <= kMax; k += .5) {
          const ck = cf + (k0 ? .1 * Math.abs(k - k0) + kurz[(f + k) * 2] : 0); if (!(ck < (best?.kosten ?? 1e9))) continue;
          for (let s = Math.max(1, s0 - 6); s <= sMax; s += .5) {
            if (v0 && !k0 && (s + f < HAUPT[0] || s + f > HAUPT[1])) continue;
            const i = (f + k + s) * 2 + k2, cs = ck + .6 * Math.abs(s - s0) + lang[i]; if (!(cs < (best?.kosten ?? 1e9))) continue;
            if (!v0) { best = { kosten: cs, vor: 0, stock: s, kalt: k, stueck: f }; continue; }
            for (let v = VORTEIG[0]; v <= VORTEIG[1]; v += .5) { const c = cs + .5 * Math.abs(v - v0) + kurz[i + v * 2]; if (c < (best?.kosten ?? 1e9)) best = { kosten: c, vor: v, stock: s, kalt: k, stueck: f }; }
          }
        }
      }
    }
    return best;
  }
  // Frühester Ofenzeitpunkt ab ab, für den es einen Plan gibt und man auch beim Backen da ist
  function naechste(o, ab, heizen, backen) {
    let T = Math.ceil(ab / HALB) * HALB;
    for (let i = 0; i < 240; i++, T += HALB) if (geht(waehrend(T - heizen * 6e4, heizen, o.zt)) && geht(waehrend(T, backen, o.zt)) && suche({ ...o, T })) return T;
    return 0;
  }
  g.Planer = { lage, waehrend, geht, suche, naechste, feiertag, schultag, datum };
})(typeof window === 'undefined' ? globalThis : window);
