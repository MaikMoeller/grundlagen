# Regeln

Sie gelten in jedem Projekt, das `grundlagen` nutzt. „Maik“ ist der Maintainer.

1. **Erst suchen, dann bauen.** Reihenfolge: [Katalog](katalog.md) und Bausteine, Speicherstadt-App, etablierte
   Bibliothek, Eigenbau. Der Plan nennt für jede größere Funktion, was gefunden wurde und warum es passt oder nicht. Ohne
   Suchergebnis beginnt kein Paket.
2. **Keine Vorgabe geht verloren.** Jede Vorgabe aus der Projektnotiz bekommt eine ID in `docs/uebernahme.md` und steht als
   Abnahmekriterium in einem Paketauftrag. Was ein Paket nicht erledigt, steht dort unter „Nicht in diesem Paket“ mit
   Grund und neuem Paket.
3. **Abweichen nur mit Grund.** Abweichungen vom Standard stehen mit Grund in `docs/uebernahme.md`. Bei einer Vorgabe von
   Maik kommt das Okay vor der Umsetzung, mit Datum.
4. **Prüfer sehen das Ganze.** Sie bekommen Projektnotiz, Auftrag, Übernahmeliste und Diff. Erste Prüffrage: Enthält der
   Auftrag alle Vorgaben, die hierher gehören? Darf ein Prüfer die Notiz nicht sehen, bekommt er eine bereinigte Liste
   der Vorgaben.
5. **Oberflächen erst als Entwurf.** Vor dem Bau gibt Maik einen Entwurf für Handy und Desktop frei. Zur Abnahme gibt es
   Screenshots bei 390 und 1280 px, hell und dunkel, mit erfundenen Daten.
6. **Maschinen prüfen Maschinelles.** Was sich eindeutig prüfen lässt, prüft die CI. Ein Fehler, der zweimal auftritt,
   bekommt einen Test oder eine Prüfregel.
7. **Auslagern beim zweiten Mal.** Gemeinsamer Code wird ausgelagert, wenn ein zweites Projekt ihn wirklich braucht. Bis
   dahin steht die Fundstelle im Katalog.
8. **Nur feste Versionen.** Externe Actions und Workflows mit vollem Commit, die Version als Kommentar. Nie `@main`,
   `@master` oder wandernde Tags. Images mit Version, eigene Images zusätzlich mit Digest.
9. **Keine Kundendaten in `grundlagen`.** Das Repo ist öffentlich. Kundennamen, Preise, Serverdetails und Verträge gehören
   nicht hinein, auch nicht in Beispiele, Tests, Issues oder Commit-Nachrichten.

## Lizenzweg

Jedes Projekt legt ihn vor der ersten Codezeile in `docs/uebernahme.md` fest.

| Lizenzweg | Bedeutung |
|---|---|
| offen | Das Projekt steht unter AGPL. Bausteine und Code aus Soll sind erlaubt, die Herkunft steht in `NOTICE`. |
| geschlossen | Nur eigener Code und frei lizenzierte Bibliotheken wie MIT. Kein Code unter AGPL, auch nicht kopiert. |

Die CI liest bei geschlossenen Projekten die Lizenzen aller Pakete aus `bun.lock`. Pakete für andere Betriebssysteme,
Bibliotheken anderer Sprachen und hineinkopierten Code prüft der Prüfer.

Der Wechsel von offen zu geschlossen ist später nur möglich, wenn aller fremde AGPL-Code wieder heraus ist.
