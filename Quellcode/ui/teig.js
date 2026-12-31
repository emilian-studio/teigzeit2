// Gärmodell von Teigzeit. Ohne Oberfläche, damit es sich einzeln testen lässt.
// Zeiten in Stunden, Temperaturen in °C, Hefe in % Frischhefe bezogen auf Mehl.
(function (g) {
  const T_MIN = -3.15, T_MAX = 45, C = 0.2;      // Ratkowsky-Modell für das Hefewachstum
  const EXP = 1.5;                               // doppelte Zeit braucht rund ein Drittel der Hefe
  const K = 0.22 * Math.pow(8, EXP);             // Eichpunkt: 0,22 % Frischhefe, 8 h bei 24 °C
  const FAKTOR = { frisch: 1, trocken: 1 / 3 };  // 21 g frisch entsprechen 7 g trocken

  const roh = T => T <= T_MIN || T >= T_MAX ? 0
    : Math.pow((T - T_MIN) * (1 - Math.exp(C * (T - T_MAX))), 2);
  const REF = roh(24);
  const rate = T => roh(T) / REF;                // 1 = Gärtempo bei 24 °C
  const salzBremse = s => Math.max(0.6, 1 - 0.08 * (s - 2.8));
  const tau = kg => Math.pow(kg / 0.25, 0.45);   // Trägheit des Teigs beim Abkühlen/Aufwärmen

  // Liefert Punkte {t, T, eff, reif} von 0 bis Ende plus Nachlauf bei Raumtemperatur.
  function verlauf(p, nachlauf = 0) {
    const ende = p.stock + p.kalt + p.stueck, n = Math.ceil((ende + nachlauf) * 20);
    const dt = (ende + nachlauf) / n;
    const masse = p.anzahl * p.gewicht / 1000, einzel = p.gewicht / 1000;
    let T = p.teig, eff = 0, mehl = 0;
    const pts = [{ t: 0, T, eff, alter: 0 }];
    for (let i = 0; i < n; i++) {
      const m = (i + 0.5) * dt;
      const kalt = m >= p.stock && m < p.stock + p.kalt;
      const ziel = kalt ? p.kuehl : p.raum;
      const neu = ziel + (T - ziel) * Math.exp(-dt / tau(m < p.stock + p.kalt ? masse : einzel));
      const mitte = (T + neu) / 2;
      eff += rate(mitte) * dt; mehl += Math.pow(2, (mitte - 24) / 10) * dt; T = neu;
      pts.push({ t: (i + 1) * dt, T, eff, alter: mehl });
    }
    return pts;
  }
  function bei(pts, t) {
    const dt = pts[1].t, i = Math.max(0, Math.min(pts.length - 1, t / dt)), a = Math.floor(i), b = Math.min(a + 1, pts.length - 1), f = i - a;
    const m = k => pts[a][k] + (pts[b][k] - pts[a][k]) * f;
    return { t, T: m('T'), eff: m('eff'), alter: m('alter') };
  }
  const hefeFuer = (eff, salz) => K / Math.pow(eff * salzBremse(salz), EXP);
  const effFuer = (hefe, salz) => Math.pow(K / hefe, 1 / EXP) / salzBremse(salz);

  function rezept(p, frischProzent) {
    const h = frischProzent * FAKTOR[p.hefeart] / 100;
    const mehl = p.anzahl * p.gewicht / (1 + p.wasser / 100 + p.salz / 100 + p.oel / 100 + h);
    return { mehl, wasser: mehl * p.wasser / 100, salz: mehl * p.salz / 100, oel: mehl * p.oel / 100, hefe: mehl * h };
  }
  // Umkehrung: vorhandene Hefemenge -> nötige Stückgare. null, wenn es nicht aufgeht.
  function stueckFuer(p, hefeGramm) {
    const f = hefeGramm / FAKTOR[p.hefeart];
    const mehl = (p.anzahl * p.gewicht - hefeGramm) / (1 + (p.wasser + p.salz + p.oel) / 100);
    const soll = effFuer(f / mehl * 100, p.salz);
    const pts = verlauf({ ...p, stueck: 0 }, 72), vor = p.stock + p.kalt;
    if (bei(pts, vor).eff >= soll) return { fehler: 'viel' };
    const x = pts.find(q => q.eff >= soll);
    if (!x) return { fehler: 'wenig' };
    return { stunden: x.t - vor, prozent: f / mehl * 100 };
  }
  // Wie stueckFuer, passt aber die erste Gehzeit an. Für Brot & Co., wo ein langes zweites Gehen den Laib breit laufen lässt.
  function stockFuer(p, hefeGramm) {
    const f = hefeGramm / FAKTOR[p.hefeart];
    const mehl = (p.anzahl * p.gewicht - hefeGramm) / (1 + (p.wasser + p.salz + p.oel) / 100);
    const soll = effFuer(f / mehl * 100, p.salz);
    const eff = s => { const v = verlauf({ ...p, stock: s }); return v[v.length - 1].eff; };
    let a = 0.5, b = 72;
    if (eff(a) >= soll) return { fehler: 'viel' };
    if (eff(b) < soll) return { fehler: 'wenig' };
    while (b - a > 0.02) { const m = (a + b) / 2; if (eff(m) < soll) a = m; else b = m; }
    return { stunden: b, prozent: f / mehl * 100 };
  }
  // Vorteig aus gleich viel Mehl und Wasser. Er soll nach p.vor Stunden reif sein und dann genug Hefe für den Hauptteig mitbringen.
  // Bis zur Reife verdreifacht sich die Hefe etwa (Schätzwert). bedarf: Hefe in %, die der Hauptteig ohne Vorteig bräuchte.
  const WACHSTUM = 3, ANTEIL = [0.1, 0.4];
  function vorteig(p, bedarf) {
    const reif = hefeFuer(rate(p.raum) * p.vor, 0), wunsch = bedarf / (WACHSTUM * reif);
    const anteil = Math.max(ANTEIL[0], Math.min(ANTEIL[1], wunsch));
    const hefe = Math.min(reif, bedarf / (WACHSTUM * anteil)) * anteil, extra = Math.max(0, bedarf - WACHSTUM * hefe);
    return { anteil, hefe, extra: extra < 1e-9 ? 0 : extra, gesamt: hefe + extra };
  }
  // Umkehrung mit Vorteig: Hefemenge -> Stunden für das erste Gehen des Hauptteigs
  function vorteigFuer(p, hefeGramm, korr = 1) {
    const f = s => { const q = { ...p, stock: s }, v = verlauf(q), g = vorteig(q, hefeFuer(v[v.length - 1].eff, p.salz) * korr).gesamt; return { g, gramm: rezept(q, g).hefe }; };
    let a = 0.5, b = 48;
    if (f(a).gramm <= hefeGramm) return { fehler: 'viel' };
    if (f(b).gramm > hefeGramm) return { fehler: 'wenig' };
    while (b - a > 0.02) { const m = (a + b) / 2; if (f(m).gramm > hefeGramm) a = m; else b = m; }
    return { stunden: b };
  }
  function mehlTipp(alter) {
    if (alter < 7) return { w: 'W 200–240', eiweiss: '11–12 %' };
    if (alter < 13) return { w: 'W 240–280', eiweiss: '12–12,5 %' };
    if (alter < 25) return { w: 'W 280–320', eiweiss: '12,5–13,5 %' };
    return { w: 'W 320 und mehr', eiweiss: 'ab 13,5 %' };
  }
  const reife = (eff, effEnde) => Math.pow(eff / effEnde, EXP);
  function fenster(pts, effEnde) {
    const von = pts.find(q => reife(q.eff, effEnde) >= 0.85), bis = pts.find(q => reife(q.eff, effEnde) >= 1.3);
    return { von: von.t, bis: bis ? bis.t : pts[pts.length - 1].t };
  }
  // Schüttwasser nach der Dreier-Regel, Mehl hat Raumtemperatur.
  const wasserTemp = p => Math.max(2, Math.min(40, 3 * p.teig - 2 * p.raum - (p.maschine ? 9 : 4)));
  g.Teig = { rate, verlauf, bei, hefeFuer, effFuer, rezept, stueckFuer, stockFuer, vorteig, vorteigFuer, mehlTipp, reife, fenster, wasserTemp, FAKTOR };
})(typeof window === 'undefined' ? globalThis : window);
