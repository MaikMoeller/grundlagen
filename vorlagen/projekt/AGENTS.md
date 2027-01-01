# Hinweise für Coding-Agenten

{{NAME}}: {{ZWECK}}

Plan: `docs/plan.md`. Vorgaben und ihr Stand: `docs/uebernahme.md`. Ablauf: `docs/mitwirken.md`. Es gelten die
[Regeln](https://github.com/MaikMoeller/grundlagen/blob/{{STAND}}/regeln.md) und der
[Technik-Standard](https://github.com/MaikMoeller/grundlagen/blob/{{STAND}}/tech-stack.md) aus `grundlagen`.

## Nie

- Eine Vorgabe weglassen oder ändern ohne Grund in `docs/uebernahme.md` und Okay des Maintainers.
- Gegen den Lizenzweg in `docs/uebernahme.md` verstoßen. Fremder Code nur mit passender Lizenz und Herkunft in `NOTICE`.
- Echte Personen-, Kunden- oder Betriebsdaten in Code, Tests, Doku oder Commits. Beispiele sind erfunden.
- `.env`-Dateien oder Zugangsdaten lesen, ausgeben oder committen.
- Einen Test überspringen, abschwächen oder löschen, um grün zu werden.
- Auf `main` pushen, einen Pull Request eröffnen oder mergen ohne Okay des Maintainers.

## Arbeitsweise

- Erst im [Katalog](https://github.com/MaikMoeller/grundlagen/blob/{{STAND}}/katalog.md) suchen, dann bauen.
- Bezeichner, Kommentare und Commits auf Englisch, Doku, Pull Requests und Oberfläche auf Deutsch.
- Texte duzen und haben keine Gedankenstriche.
- Ein Bugfix beginnt mit einem fehlschlagenden Test. Ist die Ursache unklar, gilt der Skill
  [fehler-eingrenzen](https://github.com/MaikMoeller/grundlagen/blob/{{STAND}}/skills/fehler-eingrenzen/SKILL.md).
- Die Gegenprüfung läuft nach dem Skill
  [paket-pruefen](https://github.com/MaikMoeller/grundlagen/blob/{{STAND}}/skills/paket-pruefen/SKILL.md).
