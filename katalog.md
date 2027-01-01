# Katalog

Was es schon gibt. Vor jedem Paket hier suchen, danach in den Repos der
[Speicherstadt](https://github.com/Speicherstadt). Neue Fundstücke eintragen. Zuletzt geprüft: 01.01.2027.

„Offen“ in der Spalte Lizenzweg heißt: nicht für geschlossene Projekte.

## Bausteine

Aus [Speicherstadt/bausteine](https://github.com/Speicherstadt/bausteine), AGPL-3.0-only, Lizenzweg offen. Einbinden als
Paket aus dem Release mit fester Version.

| Name | Wofür | Nicht dafür |
|---|---|---|
| auth-baseline | sichere Grundeinstellung für Better Auth | |
| auth-security | Client-IP, Herkunftsprüfung, API-Tokens, Code für das erste Konto | |
| docs | Doku-Website auf Astro Starlight | wenige interne Nutzer, da reicht Markdown |
| einvoice | XRechnung und ZUGFeRD erzeugen und lesen | |
| gobd-kern | unveränderbare Aufbewahrung | Daten ohne Aufbewahrungspflicht |
| mail | Mail nur mit Verschlüsselung | |
| mcp | MCP-Endpunkt für KI-Zugänge | |
| operations | Zustandscheck, SQLite-Kopie im Betrieb, Backup-Status | |
| pdf | fremde PDFs sicher anzeigen und durchsuchen | PDFs erzeugen, dafür pdf-lib |
| secrets | gespeicherte Geheimnisse verschlüsseln | Apps, die keine speichern |
| images/backup | Backup mit restic und rclone samt Test der Rücksicherung | |

## Apps der Speicherstadt

Erst prüfen, ob eine davon die Aufgabe schon löst. AGPL-3.0, eigenständig betreiben ist bei jedem Lizenzweg möglich.

| App | Wofür |
|---|---|
| [haben](https://github.com/Speicherstadt/haben) | Buchhaltung |
| [soll](https://github.com/Speicherstadt/soll) | Zeiterfassung und Dienstplan, Vorbild für Aufbau und `packages/ui` |
| [belegt](https://github.com/Speicherstadt/belegt) | Dokumentenarchiv |
| [abgeholt](https://github.com/Speicherstadt/abgeholt) | Rechnungen aus Portalen abholen |
| [kontext](https://github.com/Speicherstadt/kontext) | Mail, Kalender, Kontakte |
| [schreibzeug](https://github.com/Speicherstadt/schreibzeug) | Dokumente und Tabellen |
| [kennwort](https://github.com/Speicherstadt/kennwort) | Passwörter |
| [stellwerk](https://github.com/Speicherstadt/stellwerk) | Syncthing verwalten |
| [steuerzentrale](https://github.com/Speicherstadt/steuerzentrale) | Apps betreiben und aktualisieren |
| [verzweigt](https://github.com/Speicherstadt/verzweigt) | Oberfläche für Forgejo |
| [fixpunkt](https://github.com/Speicherstadt/fixpunkt) | Massenermittlung auf Baustellen; ohne erkannte Lizenz |

## Abläufe

| Name | Wofür | Hinweis |
|---|---|---|
| [firsttris/workflows](https://github.com/firsttris/workflows) | Checks, Renovate-Preset, Release-Workflows | ohne Lizenz: aufrufen, nicht kopieren |
| [Speicherstadt/werkbank](https://github.com/Speicherstadt/werkbank) | Regeln, Vorlagen und Skills für die Mitarbeit | ohne Lizenz und ohne Tags: nichts kopieren |
| [paket-pruefen](skills/paket-pruefen/SKILL.md) | Gegenprüfung eines Pakets, auch Nachprüfung und Sicherheit | eigener Skill, Vorbild Werkbank |
| [fehler-eingrenzen](skills/fehler-eingrenzen/SKILL.md) | Ursache eines Fehlers finden und mit Test belegen | eigener Skill, Vorbild Werkbank |
| [firsttris/design](https://github.com/firsttris/design) | Farben und Schriften | AGPL-3.0-only; Vorbild ist Soll, deshalb nicht genutzt |

`docker-release.yml` von firsttris verlangt Docker Hub und testet das fertige Image nicht. Für ghcr.io ist der Ablauf aus
Zuwendung das Vorbild.

## Eigene Projekte

Code wird erst ausgelagert, wenn ein zweites Projekt ihn braucht. Zuwendung steht unter AGPL-3.0-only.

| Fundstelle | Wofür |
|---|---|
| [zuwendung: image-test.sh](https://github.com/MaikMoeller/zuwendung/blob/main/scripts/image-test.sh) | Image wie im Betrieb testen |
| [zuwendung: restore-test.sh](https://github.com/MaikMoeller/zuwendung/blob/main/scripts/restore-test.sh) | Rücksicherung testen |
| [zuwendung: release.yml](https://github.com/MaikMoeller/zuwendung/blob/main/.github/workflows/release.yml) | genau das getestete Image veröffentlichen |
| [zuwendung: e2e/axe.ts](https://github.com/MaikMoeller/zuwendung/blob/main/e2e/axe.ts) | Barrierefreiheit bei zwei Breiten, hell und dunkel |
