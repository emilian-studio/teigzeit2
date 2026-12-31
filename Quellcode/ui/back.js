// Backzeit-Modell von Teigzeit 2. Ohne Oberfläche, damit es sich einzeln testen lässt.
// Stützpunkte: [°C, Minuten] für die Referenzmenge auf heißem Stein bei Ober-/Unterhitze. Richtwerte aus üblichen Rezepten.
(function (g) {
  const ART = {
    pizza: { punkte: [[220, 12], [250, 8], [300, 5], [350, 3], [400, 2], [450, 1.25]], ref: 250, exp: 0.5, min: 220, max: 500, tipp: 430 },
    flammkuchen: { punkte: [[220, 11], [250, 7], [300, 4], [350, 2.5], [400, 1.6], [450, 1.1]], ref: 130, exp: 0.5, min: 220, max: 450, tipp: 350 },
    brot: { punkte: [[180, 62], [200, 53], [220, 45], [230, 42], [250, 37]], ref: 750, exp: 0.6, min: 180, max: 250, tipp: 220 },
    broetchen: { punkte: [[200, 24], [220, 20], [230, 18], [250, 15]], ref: 80, exp: 0.4, min: 200, max: 250, tipp: 230 },
    focaccia: { punkte: [[200, 27], [220, 22], [230, 20], [250, 17], [280, 13]], ref: 800, exp: 0.5, min: 200, max: 280, tipp: 230 }
  };
  // Faktor gegenüber heißem Stein: Stahl leitet schneller, ein Blech ist beim Einschießen kälter
  const UNTER = {
    pizza: { blech: 1.35, stein: 1, stahl: 0.75 }, flammkuchen: { blech: 1.4, stein: 1, stahl: 0.8 },
    brot: { blech: 1.05, topf: 1.05, stein: 1 }, broetchen: { blech: 1, stein: 0.95 }, focaccia: { blech: 1 }
  };
  const unterlagen = (art, typ) => {
    if (typ === 'haus') return Object.keys(UNTER[art]);
    return { pizza: ['stein'], flammkuchen: ['stein'], brot: ['stein', 'topf'], broetchen: ['stein', 'blech'], focaccia: ['blech'] }[art];
  };
  // Zwischen den Stützpunkten wird der Logarithmus der Zeit linear verbunden, außerhalb verlängert.
  function kurve(punkte, T) {
    let i = 1; while (i < punkte.length - 1 && T > punkte[i][0]) i++;
    const [a, x] = punkte[i - 1], [b, y] = punkte[i];
    return Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * (T - a) / (b - a));
  }
  const bereich = (art, max) => ({ min: ART[art].min, max: Math.min(ART[art].max, Math.max(max, ART[art].min)), tipp: Math.min(ART[art].tipp, Math.max(max, ART[art].min)) });
  // p: art, gewicht (g je Stück), grad (Einstellung am Ofen), unter, umluft, korr (°C), belag, braun
  function backzeit(p) {
    const a = ART[p.art], T = p.grad + (p.umluft ? 20 : 0) + (p.korr || 0);
    const min = kurve(a.punkte, T) * Math.pow(p.gewicht / a.ref, a.exp) * (UNTER[p.art][p.unter] || 1) * (p.belag || 1) * (p.braun || 1);
    return { min, von: min * 0.85, bis: min * 1.2, T };
  }
  const vorheizen = (typ, unter, grad) => typ === 'pizza' ? (grad > 300 ? 30 : 20) : unter === 'blech' ? 15 : 45;
  const kern = art => ({ brot: '96 bis 98 °C', broetchen: '95 bis 97 °C', focaccia: '94 bis 96 °C' })[art];
  g.Back = { ART, UNTER, unterlagen, bereich, backzeit, vorheizen, kern };
})(typeof window === 'undefined' ? globalThis : window);
