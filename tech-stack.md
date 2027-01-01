# Technik

Die Standardwahl je Aufgabe. Etwas anderes ist erlaubt, wenn die dritte Spalte zutrifft. Der Grund steht dann in
`docs/uebernahme.md`.

| Aufgabe | Standard | Alternative und wann |
|---|---|---|
| Oberfläche | Solid 2 mit TanStack Router und Query | React, wenn eine nötige Bibliothek Solid nicht unterstützt |
| Gestaltung | Tailwind 4, Bauteile in `packages/ui`, Geist, lucide | Vorgaben der Plattform, etwa Home Assistant |
| Server | Bun, Hono, Zod | Python, wenn die Plattform es verlangt |
| Datenbank | SQLite mit Drizzle | PostgreSQL bei vielen gleichzeitigen Schreibern oder mehreren Diensten |
| PDF erzeugen | pdf-lib | |
| Diagramme | uPlot | |
| Sprache und Code | TypeScript, Paraglide, Biome | ruff bei Python |
| Tests | Vitest, Playwright mit axe | pytest bei Python |
| Auslieferung | Image auf ghcr.io, mit Digest genutzt | Docker Hub nur für Beiträge zur Speicherstadt |

`lucide-solid` unterstützt Solid 2 nicht (Stand 01.01.2027). Deshalb `lucide` mit einer eigenen Icon-Komponente nutzen.
Query und Router für Solid 2 sind noch Vorabversionen, feste Versionen stehen in Soll.

## Je nach Lizenzweg

| Aufgabe | offen | geschlossen |
|---|---|---|
| UI-Bauteile | nach Vorbild von Solls `packages/ui` | eigene Bauteile auf Kobalte (MIT) |
| Anmeldung | Bausteine auth-baseline und auth-security mit Better Auth | Better Auth (MIT), Härtung selbst bauen und prüfen |
| Mail | Baustein mail | nodemailer (MIT-0) |
| Zugang für KI | Baustein mcp | `@modelcontextprotocol/sdk` (MIT) |
| Zustandscheck | Baustein operations | eigener kleiner Endpunkt |
| Gespeicherte Geheimnisse | Baustein secrets | AES-256-GCM über Web Crypto |
| PDF anzeigen | Baustein pdf | pdfjs-dist (Apache-2.0) |
| E-Rechnung | Baustein einvoice | node-zugferd (MIT, noch Beta), vor dem Einsatz mit einem Validator prüfen |
| Backup | Backup-Image der Bausteine oder eigenes Skript | restic (BSD-2-Clause) mit eigenem Skript |

Die Alternativen sind nach Lizenz ausgewählt (geprüft am 01.01.2027), aber noch in keinem eigenen Projekt erprobt.
