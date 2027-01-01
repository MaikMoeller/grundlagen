---
name: fehler-eingrenzen
description: Findet die Ursache eines Fehlers, die nicht offensichtlich ist, und endet mit einem Test, der vorher scheitert und nachher besteht. Nutzen bei falschen Ergebnissen, Abstürzen, Tests, die nur manchmal scheitern, oder wenn etwas langsamer geworden ist.
---

# Fehler eingrenzen

Steht die Ursache schon in der Fehlermeldung, reicht ein fehlschlagender Test und die Korrektur. Sonst gilt diese
Reihenfolge. Regeln im Projekt (`AGENTS.md`) gehen vor.

## 1. Festhalten

Was wurde getan, was kam heraus, was wurde erwartet? Auf welchem Stand, mit welchen Daten? Was davon ist beobachtet und was
vermutet? Zugangsdaten und echte Personendaten kommen nicht in Notizen, Tests oder Berichte.

## 2. Auslösen

Einen einzelnen Befehl bauen, der genau diesen Fehler zeigt. Er läuft ohne Zutun, möglichst schnell, mit erfundenen Daten in
einer Wegwerf-Umgebung und nie gegen den laufenden Betrieb. Am besten ist gleich ein Test im Projekt, sonst ein kurzes
Skript.

- Scheitert der Befehl aus einem anderen Grund als gemeldet, ist er noch nicht fertig.
- Hängt der Fehler an Uhrzeit, Zufall oder Reihenfolge, diese Werte festlegen.
- Tritt er nur manchmal auf, oft wiederholen und die Quote notieren. Sie ist der Vergleichswert für später.
- Bei Langsamkeit mehrmals messen und eine Grenze festlegen, ab der es zu langsam ist.

Gelingt das nicht, nicht auf Verdacht korrigieren. Melden, was versucht wurde und welche Angabe fehlt.

## 3. Verkleinern

Daten, Schritte und beteiligte Teile weglassen, solange der Fehler bleibt. Ging es früher, den Commit in
einem eigenen Worktree suchen: `git bisect start <schlecht> <gut>`, dann `git bisect run <Befehl>`, am Ende
`git bisect reset`.

## 4. Ursache belegen

- Mehrere mögliche Ursachen aufschreiben, nicht nur die erste. Zu jeder gehört eine Beobachtung, die sie widerlegen würde.
- Die billigste Prüfung zuerst, immer nur eine Sache auf einmal ändern.
- Ausgaben zur Suche mit einem eindeutigen Wort kennzeichnen, damit sie sich am Ende finden lassen.
- Belegt ist die Ursache, wenn sich der Fehler damit an- und abschalten lässt. Verschwindet er nur, ist noch nichts
  geklärt.

Nach drei widerlegten Vermutungen zurück zu Schritt 2: Oft prüft der Befehl das Falsche.

## 5. Beheben

1. Aus dem Auslöser wird ein dauerhafter Test, der jetzt scheitert. Ist das nicht möglich, steht der Grund im Bericht.
2. An der Ursache korrigieren, nicht an der Stelle, an der sie auffällt. Keine längeren Wartezeiten, stillen Wiederholungen
   oder abgeschwächten Tests.
3. Den ursprünglichen Ablauf aus Schritt 1 wiederholen, danach alle Prüfungen des Projekts. Bei Fehlern mit Quote genauso
   oft wie vorher.
4. Nach demselben Muster an anderen Stellen suchen. Gekennzeichnete Ausgaben und Hilfsskripte entfernen.

## Bericht

Ursache in einem Satz, Auslöser als Befehl, Test vorher und nachher, widerlegte Vermutungen, gleiche Stellen und was offen
bleibt. Ist die Ursache nicht belegt, steht das am Anfang.

## Herkunft

Eigener Text. Vorbild für den Grundgedanken, zuerst den Fehler auszulösen, ist der gleichnamige Skill der
[Werkbank](https://github.com/Speicherstadt/werkbank).
