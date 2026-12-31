# Teigzeit 2

Web-App (Vanilla JS, keine Abhängigkeiten, deutsch), dazu eine Mac-Hülle in Swift.

- **Tabu:** `descentz111/teigzeit` und den Mac-Ordner `Teigzeit` nie ändern, nie dorthin pushen.
- `Quellcode/ui/teig.js` Gärmodell (aus Teigzeit 1, ergänzt um `stockFuer`), `back.js` Backzeiten, `app.js` Oberfläche, `style.css`.
- `planer.js` legt Handgriffe um Nacht, Schule und Unterwegs herum (Raster 30 min ab Ofenzeit), Test `test3.js`.
- Erinnerungen nur über Kalenderdatei. ntfy.sh lehnt Anfragen von Webseiten ab (403, Absicht), echtes Push bräuchte einen eigenen kleinen Server.
- Icon-Quelle: `Quellcode/icon/icon.svg`.
- Tests: `cat ui/teig.js test/test.js > t.js && node t.js` und `cat ui/teig.js ui/back.js test/test2.js > t.js && node t.js`, jeweils in `Quellcode/`.
- Design: Apple-Fitness-Stil (vom Nutzer gewählt), immer dunkel. Ring-Funktion `ring()` in `app.js`, Phasenfarben als CSS-Variablen `--raum`, `--kalt`, `--form`.
- Tableiste ist eine schwebende Glaskapsel. `backdrop-filter` nie direkt auf `.kopf` setzen, sonst hängt die fixierte Leiste am Kopf. `reiter()` steuert Übergang (`.rein`, `--r`) und Markierung (`--i`); Schalter `.wahl` gleiten per `:has()` (`--n`, `--i`, bis 5 Knöpfe).
- Gebäck-Auswahl `.arten` steht oben und zeigt alle Sorten umgebrochen auf einen Blick (Wunsch des Nutzers), Anzahl per Schieber `#anzahl`. Im Datum-Fenster steht der Hinweis über den Rädern, damit sie beim Drehen nicht wegrutschen.
- Seiten zeigen sonst nur Ring, `.felder` und `.reihe`-Zeilen, alles andere liegt in Glas-Fenstern `#blatt-…` (`blatt(id)` öffnet, `blatt()` schließt, Knöpfe über `data-blatt`/`data-zu`). Drehräder: `RAEDER` in `app.js`; nur den inneren `span` drehen, sonst verrutschen die Einrastpunkte.
- Planen-Seite: `klappt()` prüft Termine (blasse Chips), `ausweg()` nennt verwandtes Gebäck, `vorschlagen()` statt `machbar()`, wenn der Nutzer den Termin nicht selbst gewählt hat. `#start` liegt außerhalb der Bereiche, weil deren Übergang fixierte Elemente mitzieht. `versatz` fragt nach verspätetem Abhaken.
- Wünsche: aufgeräumt, Details ausklappbar, wenig Hefe. Kein Umschalter Einfach/Pro mehr, es gibt nur noch den vollen Umfang (Wunsch des Nutzers).
- Eigene Rezepte des Nutzers: `papapizza`, `papabrot` in `ARTEN` mit Vorteig (`vor` in Stunden, Rechnung in `Teig.vorteig`). `eich` hält die erprobten 40 min beim Brot fest.
- Speicher: `localStorage` `teigzeit2`, Mac `Daten/teigzeit2.json`. Neue UI-Dateien auch in `sw.js` und `build_app.sh` eintragen.
- Stand: Mac-App ist noch nicht gebaut oder getestet, iPhone ist nur in Handygröße im Browser geprüft.
