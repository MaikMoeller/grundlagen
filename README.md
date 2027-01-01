# grundlagen

Standards, Regeln, Vorlagen und Prüfungen für meine Projekte. Ein neues Projekt startet hiermit, statt alles neu zu
entwickeln. Vorbild ist [firsttris/workflows](https://github.com/firsttris/workflows).

| Datei | Wofür |
|---|---|
| [regeln.md](regeln.md) | die neun Regeln für jedes Projekt |
| [tech-stack.md](tech-stack.md) | Standardwahl je Aufgabe und wann etwas anderes erlaubt ist |
| [katalog.md](katalog.md) | was es schon gibt, wo es liegt und wann es passt |
| [standard.json](standard.json) | Standardpunkte mit ID, Grundlage der Prüfung |
| [vorlagen/](vorlagen) | Dateien für neue Projekte |
| [pruefung/](pruefung) | prüft Übernahmeliste, feste Versionen, Lizenzweg und Pull Request |
| [renovate/default.json5](renovate/default.json5) | Renovate-Preset |
| [skills/neues-projekt/](skills/neues-projekt/SKILL.md) | startet ein Projekt aus den Vorlagen |
| [skills/paket-pruefen/](skills/paket-pruefen/SKILL.md) | Ablauf für die Gegenprüfung eines Pakets |
| [skills/fehler-eingrenzen/](skills/fehler-eingrenzen/SKILL.md) | Ablauf für Fehler, deren Ursache nicht offensichtlich ist |

## In einem Projekt nutzen

```yaml
# Prüfung, für jede Technik; braucht einen Checkout mit fetch-depth: 0
- uses: MaikMoeller/grundlagen/pruefung@<Commit> # v1.0.0

# CI für Bun-Projekte, als eigener Job
uses: MaikMoeller/grundlagen/.github/workflows/web-ci.yml@<Commit> # v1.0.0
```

```json5
// .github/renovate.json5
extends: ["github>MaikMoeller/grundlagen//renovate/default.json5#v1.0.0"]
```

Lokal prüfen: `bun <Pfad zu grundlagen>/pruefung/pruefen.ts <Projektordner>`

## Was die Prüfung rot macht

1. Ein Punkt aus `standard.json` fehlt in `docs/uebernahme.md`.
2. Ein offener Punkt hat kein Paket oder steht dort nicht unter „## Vorgaben“.
3. Ein übernommener Punkt hat keinen vorhandenen Beleg, oder die zugehörige Abhängigkeit fehlt.
4. Eine Abweichung hat keinen Grund.
5. Eine Abweichung von einer Vorgabe hat kein Okay mit Datum.
6. Ein externer Workflow, ein Git-Paket oder ein Renovate-Preset hat keine feste Version.
7. Lizenzweg oder Projektart fehlt oder ist ungültig.
8. Ein geschlossenes Projekt nutzt eine Abhängigkeit, die nicht frei lizenziert ist.
9. Im Pull Request fehlen „Geprüft“, neue Abhängigkeiten oder bei Oberflächen die Screenshots.

Grenzen: Die Prüfung kennt die Projektnotiz nicht und kann ein Okay nicht auf Echtheit prüfen. Kopierten Code mit fremder
Lizenz erkennt sie nicht. Lizenzen von Abhängigkeiten liest sie nur bei npm-Paketen. Darauf achtet der Prüfer.

## Versionen

Jeder Stand bekommt einen unveränderlichen Tag wie `v1.0.0`. Projekte rufen den Commit auf, der Tag steht als Kommentar
dahinter. Renovate schlägt neue Stände vor.

## Lizenz

[MIT](LICENSE). Code unter AGPL gehört nicht hierher, sonst dürften geschlossene Projekte die Vorlagen nicht nutzen.
