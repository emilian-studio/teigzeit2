# Teigzeit 2

Hefemenge, Gehzeit, Backzeit und Zeitplan für Pizza, Brot, Flammkuchen, Brötchen und Focaccia. Neuer Entwurf auf Grundlage von [Teigzeit](https://github.com/descentz111/teigzeit).

- Bedienung und Hinweise zur Genauigkeit: [Anleitung.md](Anleitung.md)
- Ausprobieren: `python -m http.server 8791 -d Quellcode/ui`, dann http://localhost:8791 öffnen
- Web-Oberfläche: `Quellcode/ui/`, ohne fremde Bibliotheken und offline nutzbar
- Mac-App bauen: `Quellcode/build_app.sh` (braucht die Xcode Command Line Tools)

Jeder Push auf `main` startet die Tests. Ist das Repo öffentlich und GitHub Pages auf „GitHub Actions“ gestellt, wird die Web-App danach veröffentlicht.
