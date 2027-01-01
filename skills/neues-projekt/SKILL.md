---
name: neues-projekt
description: Startet ein neues Code-Projekt aus dem Repo grundlagen, mit Übernahmeliste, Paketauftrag, CI und festen Versionen. Nutzen, wenn ein neues Programm, eine App oder ein Kundenprojekt beginnt oder ein bestehendes Repo an grundlagen angeschlossen wird.
---

# Neues Projekt

Arbeitsordner ist ein aktueller Klon von `MaikMoeller/grundlagen`. Zuerst `regeln.md`, `tech-stack.md` und `katalog.md`
lesen.

## Ablauf

1. **Klären.** Projektnotiz lesen. Offene Entscheidungen einzeln mit Empfehlung fragen. Immer klären:
   - Lizenzweg `offen` oder `geschlossen`. Bei Kundenprojekten nachfragen, ob der Kunde den Quellcode weitergeben darf.
   - Projektart `web` oder `andere`.
   - Sichtbarkeit des Repos.
2. **Suchen.** Katalog, Speicherstadt und Bibliotheken nach fertigen Lösungen durchsuchen. Löst eine vorhandene App die
   Aufgabe, das zuerst vorschlagen und hier anhalten.
3. **Freigeben lassen.** Jede technische Vorgabe der Projektnotiz als nummerierte Liste zeigen, mit Lizenzweg, Projektart
   und Suchergebnis. Vor dem Okay wird nichts angelegt.
4. **Anlegen.** Nur lokal, der Zielordner muss leer sein:

   ```bash
   bun skills/neues-projekt/anlegen.ts --ziel <Ordner> --name <Name> --zweck "<ein Satz>" \
     --projektart web --lizenzweg offen
   ```

   Es gilt die neueste Version von `grundlagen`. Gibt es noch keine oder soll ein anderer Stand gelten, den vollen Commit
   mit `--commit <Commit>` angeben.

   Danach im Zielordner `git init -b main`. Bei `web` auch `bun install`. Bei `offen` den Lizenztext holen:
   `gh api licenses/agpl-3.0 --jq .body > LICENSE`
5. **Vorgaben übertragen.** Die freigegebene Liste kommt in `docs/uebernahme.md`. Passt ein Standardpunkt,
   wird dessen Herkunft `Vorgabe`. Sonst eine neue Zeile V-01, V-02 und so weiter. Private Angaben bleiben draußen.
6. **Pakete schneiden.** Jede offene ID bekommt ein Paket und steht dort unter „## Vorgaben“. Suchergebnis und Pakete in
   `docs/plan.md` eintragen. Was nicht passt, wird `abweichend` mit Grund.
7. **Plan zeigen.** Die Übernahmeliste noch einmal mit der Notiz vergleichen. Vor dem Okay zum Plan kein Code.
8. **Prüfen.** `bun pruefung/pruefen.ts <Projektordner>` und bei `web` im Projekt `bun run check`.
9. **Veröffentlichen, erst nach Okay.** GitHub-Repo anlegen und pushen. Bei eigenen Projekten `main` schützen: nur über Pull
   Request, Checks müssen grün sein, nur Squash. Private Meldung von Sicherheitslücken einschalten.

## Bestehendes Repo anschließen

`anlegen.ts` in einen leeren Ordner unter dem Temp-Pfad laufen lassen. Nur fehlende Dateien übernehmen und vorhandene nie
überschreiben. Jeden Punkt am Code prüfen und mit Beleg, Paket oder Grund eintragen. Danach weiter bei Schritt 7.
