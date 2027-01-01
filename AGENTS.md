# Hinweise für Coding-Agenten

Dieses Repo ist öffentlich und die Grundlage für andere Projekte. Inhalt und Aufbau: [README](README.md).

## Nie

- Kundennamen, Preise, Serverdetails, Verträge, Personen oder Zugangsdaten eintragen, auch nicht in Beispiele, Tests,
  Issues oder Commit-Nachrichten.
- Code unter AGPL oder ohne Lizenz übernehmen. Fremde Workflows aufrufen, nicht kopieren.
- Einen veröffentlichten Tag verschieben.
- Auf `main` pushen, einen Pull Request eröffnen oder mergen ohne Okay des Maintainers.

## Arbeitsweise

- Bezeichner in der Prüfung, Doku und Meldungen auf Deutsch. Texte duzen und haben keine Gedankenstriche.
- Funktional, keine Klassen. Eine neue Prüfregel beginnt mit einem fehlschlagenden Test.
- Eine ID in `standard.json` behält ihre Bedeutung. Ein neuer Punkt macht alle Projekte beim nächsten Update rot, bis sie
  ihn entschieden haben. Das ist gewollt und gehört in die Release-Notiz.
- Code kommt erst hierher, wenn ihn ein zweites Projekt braucht.
- Vor dem Pull Request: `bun run check`
