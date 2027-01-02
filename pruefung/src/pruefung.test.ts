import { describe, expect, test } from "bun:test";
import { listeLesen } from "./liste.ts";
import { lizenzenPruefen, lizenzFrei, type Paket } from "./lizenzen.ts";
import { pullRequestPruefen } from "./pull-request.ts";
import type { Projekt, Punkt } from "./typen.ts";
import { auftragsIds, uebernahmePruefen, vorgabenVergleichen } from "./uebernahme.ts";
import { versionenPruefen } from "./versionen.ts";

const STANDARD: readonly Punkt[] = [
  { id: "A-01", punkt: "AGENTS.md", projektart: ["web", "andere"], dateien: ["AGENTS.md"] },
  { id: "T-01", punkt: "Tailwind", projektart: ["web"], pakete: ["tailwindcss"] },
  {
    id: "B-01",
    punkt: "Anmeldung",
    projektart: ["web"],
    pakete: { offen: ["@speicherstadt/auth-baseline"], geschlossen: ["better-auth"] },
  },
];
const KOPF = "| ID | Vorgabe | Herkunft | Stand | Paket | Beleg oder Grund | Okay Maik |";
const A = "| A-01 | AGENTS.md | Standard | übernommen | | `AGENTS.md` | |";
const T = "| T-01 | Tailwind | Vorgabe | offen | 1 | | |";
const B = "| B-01 | Anmeldung | Standard | abweichend | | nur ein Nutzer | |";

const liste = (zeilen: readonly string[], weg = "offen", art = "web"): string =>
  [
    "# Liste",
    `**Projektart:** ${art}`,
    `**Lizenzweg:** ${weg}`,
    "",
    KOPF,
    "|---|---|---|---|---|---|---|",
    ...zeilen,
    "",
  ].join("\n");

const projekt = (dateien: Readonly<Record<string, string>> = {}): Projekt => {
  const alle: Readonly<Record<string, string>> = {
    "AGENTS.md": "x",
    "package.json": "{}",
    "docs/uebernahme.md": liste([A, T, B]),
    "docs/pakete/01-start.md": "# Paket 1\n\n## Vorgaben\n\n- T-01: sichtbar\n",
    ...dateien,
  };
  return {
    dateien: Object.keys(alle),
    lesen: (pfad) => alle[pfad] ?? "",
    standard: STANDARD,
  };
};
const mitListe = (zeilen: readonly string[], weg?: string) =>
  uebernahmePruefen(projekt({ "docs/uebernahme.md": liste(zeilen, weg) }));
const eineMeldung = (fehler: readonly string[], text: string) => {
  expect(fehler).toHaveLength(1);
  expect(fehler[0]).toContain(text);
};

describe("Übernahmeliste", () => {
  test("vollständige Liste ist in Ordnung", () => {
    expect(uebernahmePruefen(projekt())).toEqual([]);
  });
  test("fehlende Datei", () => {
    const ohne = { ...projekt(), dateien: ["AGENTS.md"] };
    eineMeldung(uebernahmePruefen(ohne), "fehlt");
  });
  test("Regel 1: Standardpunkt fehlt", () => {
    const dateien = { "docs/uebernahme.md": liste([A, B]), "docs/pakete/01-start.md": "" };
    eineMeldung(uebernahmePruefen(projekt(dateien)), "T-01");
  });
  test("Projektart andere braucht keine Web-Punkte", () => {
    const fehler = uebernahmePruefen(
      projekt({
        "docs/uebernahme.md": liste([A], "offen", "andere"),
        "docs/pakete/01-start.md": "",
      }),
    );
    expect(fehler).toEqual([]);
  });
  test("Regel 2: offen ohne Paket, ohne Auftrag, ohne Nennung", () => {
    eineMeldung(mitListe([A, T.replace("| 1 |", "| |"), B]), "kein Paket");
    eineMeldung(mitListe([A, T.replace("| 1 |", "| 7 |"), B]), "keinen Auftrag für Paket 7");
    eineMeldung(
      uebernahmePruefen(projekt({ "docs/pakete/01-start.md": "## Vorgaben\n\n- keine\n" })),
      "unter „## Vorgaben“",
    );
  });
  test("Regel 2: nur unter Nicht in diesem Paket oder auskommentiert zählt nicht", () => {
    expect(
      auftragsIds(
        "## Vorgaben\n- T-02: wie T-05\n### Mehr\n- [ ] T-03: x\n- T-04\n    - T-06: x\n## Nicht hier\n- T-01: x",
      ),
    ).toEqual(["T-02", "T-03"]);
    expect(auftragsIds("## Vorgaben\n<!-- T-01 -->\n```\nT-02\n```\n")).toEqual([]);
  });
  test("Auftrag nennt eine unbekannte ID", () => {
    eineMeldung(
      uebernahmePruefen(
        projekt({ "docs/pakete/01-start.md": "## Vorgaben\n\n- T-01: x\n- V-09: x\n" }),
      ),
      "V-09 steht nicht",
    );
  });
  test("Regel 3: Beleg fehlt oder zeigt ins Leere", () => {
    eineMeldung(mitListe([A.replace("`AGENTS.md`", "fertig"), T, B]), "keine Datei als Beleg");
    eineMeldung(mitListe([A.replace("`AGENTS.md`", "`weg.md`"), T, B]), "weg.md");
  });
  test("Regel 3: Abhängigkeit fehlt", () => {
    const zeile = "| T-01 | Tailwind | Vorgabe | übernommen | | `AGENTS.md` | |";
    const dateien = { "docs/uebernahme.md": liste([A, zeile, B]), "docs/pakete/01-start.md": "" };
    eineMeldung(uebernahmePruefen(projekt(dateien)), "tailwindcss");
    const da = { ...dateien, "apps/web/package.json": '{"devDependencies":{"tailwindcss":"4"}}' };
    expect(uebernahmePruefen(projekt(da))).toEqual([]);
  });
  test("Abhängigkeit richtet sich nach dem Lizenzweg", () => {
    const zeile = "| B-01 | Anmeldung | Standard | übernommen | | `AGENTS.md` | |";
    eineMeldung(mitListe([A, T, zeile]), "@speicherstadt/auth-baseline");
    eineMeldung(mitListe([A, T, zeile], "geschlossen"), "better-auth");
  });
  test("Regel 4: Abweichung ohne Grund", () => {
    eineMeldung(mitListe([A, T, B.replace("nur ein Nutzer", "-")]), "keinen Grund");
  });
  test("Regel 5: Abweichung von einer Vorgabe braucht ein echtes Datum", () => {
    const zeile = (okay: string) =>
      `| T-01 | Tailwind | Vorgabe | abweichend | | später | ${okay} |`;
    const fehler = (okay: string) =>
      uebernahmePruefen(
        projekt({
          "docs/uebernahme.md": liste([A, zeile(okay), B]),
          "docs/pakete/01-start.md": "",
        }),
      );
    eineMeldung(fehler(""), "Okay mit Datum");
    eineMeldung(fehler("2027-02-30"), "Okay mit Datum");
    eineMeldung(fehler("ja"), "Okay mit Datum");
    expect(fehler("2027-01-01")).toEqual([]);
  });
  test("Okay in der Zukunft zählt nicht", () => {
    const zeile = "| T-01 | Tailwind | Vorgabe | abweichend | | später | 2099-01-01 |";
    const dateien = { "docs/uebernahme.md": liste([A, zeile, B]), "docs/pakete/01-start.md": "" };
    eineMeldung(uebernahmePruefen(projekt(dateien)), "Okay mit Datum");
  });
  test("Zeilen außerhalb der Tabelle sind rot", () => {
    for (const zeile of ["| V-01 | Export | Vorgabe | offen | | | |", "V-01 | Export | Vorgabe"]) {
      eineMeldung(mitListe([A, T, B, "", zeile]), "außerhalb");
    }
    const ohneTrenner = liste([A, T, B]).replace("|---|---|---|---|---|---|---|\n", "");
    expect(listeLesen(ohneTrenner).fehler.length).toBeGreaterThan(0);
  });
  test("eigene andere Tabellen sind erlaubt, eine zweite mit ID nicht", () => {
    const aenderungen = ["", "| Datum | Änderung |", "|---|---|", "| 2027-01-01 | T-01 ergänzt |"];
    expect(mitListe([A, T, B, ...aenderungen])).toEqual([]);
    const zweite = ["", "| ID | Vorgabe |", "|---|---|", "| V-01 | Export |"];
    expect(mitListe([A, T, B, ...zweite]).join()).toContain("V-01");
  });
  test("eingerückter Codeblock zählt nicht, Ordner sind kein Beleg", () => {
    expect(auftragsIds("## Vorgaben\n  ```\n- T-01: x\n  ```\n- T-02: x")).toEqual(["T-02"]);
    const zeile = "| V-01 | Export | Vorgabe | übernommen | | `docs/` und `AGENTS.md` | |";
    eineMeldung(mitListe([A, T, B, zeile]), "docs/");
  });
  test("doppelte Paketnummer und geänderter Standardtext", () => {
    eineMeldung(uebernahmePruefen(projekt({ "docs/pakete/1-alt.md": "" })), "mehrfach");
    eineMeldung(mitListe([A, T.replace("Tailwind", "Farbwahl"), B]), "Tailwind");
    expect(mitListe([A, T.replace("Tailwind", "Tailwind 4"), B])).toEqual([]);
  });
  test("verlangte Datei fehlt oder ist leer", () => {
    eineMeldung(
      uebernahmePruefen(
        projekt({
          "AGENTS.md": " ",
          "docs/uebernahme.md": liste([A.replace("AGENTS.md`", "package.json`"), T, B]),
        }),
      ),
      "fehlt oder ist leer",
    );
  });
  test("Vergleich mit dem Stand vor dem Pull Request", () => {
    const vergleich = (zeilen: readonly string[]) =>
      vorgabenVergleichen(projekt(), projekt({ "docs/uebernahme.md": liste(zeilen) }));
    expect(vergleich([A, T, B])).toEqual([]);
    expect(vergleich([T])).toEqual([]);
    eineMeldung(vergleich([A, B]), "fehlt jetzt");
    eineMeldung(vergleich([A, T.replace("Vorgabe", "Standard"), B]), "muss es bleiben");
    eineMeldung(vergleich([A, T.replace("Tailwind", "Tailwind 9"), B]), "neuen Text");
  });
  test("doppelte ID, unbekannter Stand, falsche Herkunft", () => {
    eineMeldung(mitListe([A, A, T, B]), "mehrfach");
    eineMeldung(mitListe([A, T, B.replace("abweichend", "teilweise")]), "teilweise");
    eineMeldung(mitListe([A, T, B.replace("Standard", "Idee")]), "Herkunft");
  });
  test("Regel 7: Lizenzweg und Projektart", () => {
    eineMeldung(mitListe([A, T, B], "{{LIZENZWEG}}"), "Lizenzweg");
    eineMeldung(mitListe([A, T, B], "offen oder geschlossen"), "Lizenzweg");
    expect(listeLesen(liste([A], "offen", "app")).fehler.join()).toContain("Projektart");
    expect(listeLesen(`${liste([A])}\n**Lizenzweg:** geschlossen`).fehler).toHaveLength(1);
  });
  test("keine oder kaputte Tabelle", () => {
    expect(listeLesen("**Projektart:** web\n**Lizenzweg:** offen").fehler).toHaveLength(1);
    expect(listeLesen(liste(["| A-01 | zu kurz |"])).fehler.join()).toContain("7 Spalten");
    expect(listeLesen(liste([A.replace("AGENTS.md |", "a \\| b |")])).zeilen[0]?.vorgabe).toBe(
      "a | b",
    );
  });
});

describe("feste Versionen", () => {
  const SHA = "a".repeat(40);
  const fehler = (pfad: string, text: string) => versionenPruefen(projekt({ [pfad]: text }));
  const workflow = (uses: string) =>
    fehler(
      ".github/workflows/ci.yml",
      `jobs:\n  a:\n    steps:\n      - uses: ${uses}\n      - run: x`,
    );
  test("Commit mit Kommentar und lokale Actions sind in Ordnung", () => {
    expect(workflow(`a/b@${SHA} # v1.0.0`)).toEqual([]);
    expect(workflow("./.github/actions/x")).toEqual([]);
    expect(workflow(`docker://x@sha256:${"b".repeat(64)}`)).toEqual([]);
  });
  test.each(["a/b@main", "a/b@v4", "a/b", `a/b@${"a".repeat(7)}`, "docker://x:1"])(
    "%s ist rot",
    (uses) => {
      expect(workflow(uses)).toHaveLength(1);
    },
  );
  test("Commit ohne Kommentar ist rot", () => {
    eineMeldung(workflow(`a/b@${SHA}`), "Kommentar");
  });
  test("aufgerufene Workflows, Kurzschreibweise und eigene Actions", () => {
    expect(fehler(".github/workflows/a.yaml", "jobs: {a: {uses: a/b/c.yml@main}}")).toHaveLength(1);
    expect(fehler("x/action.yml", "runs: {steps: [{uses: a/b@v1}]}")).toHaveLength(1);
    expect(fehler(".github/workflows/a.yml", "a: [")).toHaveLength(1);
  });
  test("Eingabefeld namens uses zählt nicht, beliebiger Kommentar ist keine Version", () => {
    const eingabe = "jobs: {a: {steps: [{run: x, with: {uses: report}}]}}";
    expect(fehler(".github/workflows/a.yml", eingabe)).toEqual([]);
    eineMeldung(workflow(`a/b@${SHA} # TODO`), "Kommentar");
  });
  test.each([
    "git+https://x.org/a/b.git",
    "https://x.org/a/b.git",
    "https://github.com/a/b",
    "a/b",
  ])("Git-Paket %s braucht einen Commit", (quelle) => {
    const mit = (ref: string) =>
      fehler("package.json", JSON.stringify({ dependencies: { x: `${quelle}${ref}` } }));
    expect(mit("")).toHaveLength(1);
    expect(mit("#main")).toHaveLength(1);
    expect(mit(`#${SHA}`)).toEqual([]);
  });
  test("übliche Quellen sind keine Git-Pakete", () => {
    const dependencies = {
      a: "^1.2.3",
      b: "workspace:*",
      c: "npm:@a/b@1.0.0",
      d: "file:../d",
      e: "./e",
      f: "https://github.com/a/b/releases/download/v1/b.tgz",
    };
    expect(fehler("package.json", JSON.stringify({ dependencies }))).toEqual([]);
  });
  test("Renovate-Presets an jeder Stelle", () => {
    const preset =
      '{packageRules: [{extends: ["github>a/b#main"]}], extends: ["config:recommended"]}';
    expect(fehler("renovate/default.json5", preset)).toHaveLength(1);
    expect(fehler("package.json", '{"renovate":{"extends":["github>a/b"]}}')).toHaveLength(1);
    expect(fehler("renovate.json", "{")).toHaveLength(1);
  });
  test("Git-Pakete und Renovate", () => {
    expect(fehler("package.json", '{"dependencies":{"x":"github:a/b#v1"}}')).toHaveLength(1);
    expect(fehler("package.json", `{"dependencies":{"x":"github:a/b#${SHA}"}}`)).toEqual([]);
    const renovate = (ref: string) =>
      fehler(".github/renovate.json5", `{extends: ["github>a/b//c.json5${ref}"]}`);
    expect(renovate("")).toHaveLength(1);
    expect(renovate("#v1")).toHaveLength(1);
    expect(renovate("#main")).toHaveLength(1);
    expect(renovate("#v1.2.3")).toEqual([]);
    expect(renovate(`#${SHA}`)).toEqual([]);
  });
});

const sperre = (pakete: Readonly<Record<string, object>>, wurzel = ["x"]): string =>
  JSON.stringify({
    workspaces: { "": { dependencies: Object.fromEntries(wurzel.map((name) => [name, "1"])) } },
    packages: Object.fromEntries(
      Object.entries(pakete).map(([name, info]) => [name, [`${name}@1`, "", info, "h"]]),
    ),
  });

describe("Lizenzweg geschlossen", () => {
  const paket = (lizenz: string, name = "x"): Paket => ({ name, version: "1", lizenz });
  const fehler = (pakete: readonly Paket[], weg = "geschlossen", mehr: readonly string[] = []) =>
    lizenzenPruefen(
      projekt({
        "docs/uebernahme.md": liste([A, T, B, ...mehr], weg),
        "package.json": '{"dependencies":{"x":"1"}}',
        "bun.lock": sperre({ x: {} }),
      }),
      pakete,
    );
  test.each([
    ["MIT", true],
    ["(MIT OR GPL-3.0)", true],
    ["MIT AND ISC", true],
    ["(MIT OR Apache-2.0) AND ISC", true],
    ["MIT OR GPL-2.0 AND ISC", true],
    ["GPL-2.0 OR MIT AND ISC", true],
    ["MIT OR ISC AND GPL-2.0", true],
    ["GPL-2.0 AND MIT OR ISC", true],
    ["(MIT OR (GPL-2.0 AND Apache-2.0)) AND ISC", true],
    ["Apache-2.0 WITH LLVM-exception", true],
    ["Apache-2.0 WITH LLVM-exception AND ISC", true],
    ["Eigene-1.0 OR MIT", true],
    ["AGPL-3.0-only", false],
    ["MIT AND GPL-2.0", false],
    ["GPL-2.0 AND (MIT OR ISC)", false],
    ["MIT WITH LLVM-exception", false],
    ["Apache-2.0 WITH Classpath-exception-2.0", false],
    ["unbekannt", false],
    ["mit", false],
    ["", false],
  ])("Ausdruck %s ist %s", (ausdruck, frei) => {
    expect(lizenzFrei(ausdruck)).toBe(frei);
  });
  test.each([
    "MIT ISC",
    "MIT AND",
    "(MIT",
    "MIT)",
    "MIT OR",
    "AND MIT",
    "MIT AND OR ISC",
    "MIT () ISC",
    "()",
    "MIT WITH",
    "GPL-2.0 WITH AND OR MIT",
    "GPL-2.0 WITH OR OR MIT",
    "MIT OR MIT WITH AND",
    "MIT WITH LLVM-exception ISC",
    "(MIT) WITH LLVM-exception",
    "MIT OR MIT???",
    "MIT OR (ISC",
  ])("fehlerhafter Ausdruck %s ist nicht frei", (ausdruck) => {
    expect(() => lizenzFrei(ausdruck)).not.toThrow();
    expect(lizenzFrei(ausdruck)).toBe(false);
  });
  test("offen prüft keine Lizenzen", () => {
    expect(fehler([paket("AGPL-3.0-only")], "offen")).toEqual([]);
  });
  test("AGPL und unbekannte Lizenz sind rot", () => {
    expect(fehler([paket("AGPL-3.0-only")])).toHaveLength(1);
    expect(fehler([paket("unbekannt")])).toHaveLength(1);
    expect(fehler([paket("MIT")])).toEqual([]);
  });
  test("Ausnahme gilt für unklare Lizenzen, nie für AGPL", () => {
    const zeile = ["| V-01 | Lizenz `x` | Standard | abweichend | | im Repo steht MIT | |"];
    expect(fehler([paket("unbekannt")], "geschlossen", zeile)).toEqual([]);
    expect(fehler([paket("AGPL-3.0-only")], "geschlossen", zeile)).toHaveLength(1);
  });
  test("nicht installiert ist rot", () => {
    eineMeldung(fehler([]), "nicht installiert");
    eineMeldung(fehler([{ name: "x", version: "2", lizenz: "MIT" }]), "nicht installiert");
    const ohneSperre = projekt({
      "docs/uebernahme.md": liste([A, T, B], "geschlossen"),
      "package.json": '{"dependencies":{"x":"1"}}',
    });
    eineMeldung(lizenzenPruefen(ohneSperre, []), "bun.lock fehlt");
  });
  test("Pflichtpaket für dieses System muss da sein, fremde und optionale nicht", () => {
    const nur = (pakete: Readonly<Record<string, object>>) =>
      lizenzenPruefen(
        projekt({
          "docs/uebernahme.md": liste([A, T, B], "geschlossen"),
          "bun.lock": sperre(pakete),
        }),
        [],
      );
    eineMeldung(nur({ x: { os: process.platform, cpu: process.arch } }), "nicht installiert");
    eineMeldung(nur({ x: { os: ["!aix"] } }), "nicht installiert");
    expect(nur({ x: { os: "aix" } })).toEqual([]);
    expect(nur({ x: { os: `!${process.platform}` } })).toEqual([]);
    expect(nur({ x: { optionalDependencies: { y: "1" } }, y: {} })).toHaveLength(1);
    expect(nur({ x: { dependencies: { "@a/y": "1" } }, "@a/y": {} })).toHaveLength(2);
    expect(nur({ x: { dependencies: { y: "1" } }, "x/y": {} })).toHaveLength(2);
  });
  test("eigenes Paket unter AGPL ist rot, UNLICENSED nicht", () => {
    const mit = (lizenz: string) =>
      lizenzenPruefen(
        projekt({
          "docs/uebernahme.md": liste([A, T, B], "geschlossen"),
          "packages/a/package.json": `{"license":"${lizenz}"}`,
        }),
        [],
      );
    expect(mit("AGPL-3.0-only")).toHaveLength(1);
    expect(mit("UNLICENSED")).toEqual([]);
  });
  test("jeder Eintrag einer alten Lizenzliste gilt für sich", () => {
    const mit = (lizenzen: readonly object[]) =>
      lizenzenPruefen(
        projekt({
          "docs/uebernahme.md": liste([A, T, B], "geschlossen"),
          "packages/a/package.json": JSON.stringify({ licenses: lizenzen }),
        }),
        [],
      );
    expect(mit([{ type: "GPL-3.0" }, { type: "ISC OR MIT" }])).toHaveLength(1);
    expect(mit([{ type: "Apache-2.0" }, { type: "ISC OR MIT" }])).toEqual([]);
    expect(mit([{ type: "UNLICENSED" }])).toEqual([]);
  });
  test("ein kaputter Eintrag macht die ganze Lizenzliste unfrei", () => {
    const mit = (...lizenzen: readonly string[]) =>
      lizenzenPruefen(
        projekt({
          "docs/uebernahme.md": liste([A, T, B], "geschlossen"),
          "packages/a/package.json": JSON.stringify({
            licenses: lizenzen.map((type) => ({ type })),
          }),
        }),
        [],
      );
    expect(mit("MIT) OR (MIT", "GPL-3.0")).toHaveLength(1);
    expect(mit("GPL-3.0", "MIT) OR (MIT")).toHaveLength(1);
    expect(mit("MIT) OR (MIT", "GPL-3.0", "MIT) OR (MIT")).toHaveLength(1);
    expect(mit("(MIT", "GPL-3.0) OR MIT")).toHaveLength(1);
    expect(mit("MIT", "ISC AND")).toHaveLength(1);
  });
  test("Bausteine sind auch ohne Lizenzangabe rot", () => {
    const mitBaustein = projekt({
      "docs/uebernahme.md": liste([A, T, B], "geschlossen"),
      "package.json":
        '{"dependencies":{"umbenannt":"https://github.com/Speicherstadt/bausteine/x.tgz"}}',
    });
    expect(lizenzenPruefen(mitBaustein, [paket("MIT")]).join()).toContain("umbenannt ist");
  });
});

describe("Pull Request", () => {
  const pr = { text: "## Geprüft\n\nbun run check", vonBot: false, geaendert: [], neuePakete: [] };
  test("Geprüft ist Pflicht, Kommentare aus der Vorlage zählen nicht", () => {
    expect(pullRequestPruefen(pr)).toEqual([]);
    expect(pullRequestPruefen({ ...pr, text: "## Geprüft\n<!-- x -->\n" })).toHaveLength(1);
    expect(pullRequestPruefen({ ...pr, text: "", vonBot: true })).toEqual([]);
  });
  test("Codeblock zählt als Prüfbericht, ähnlicher Paketname nicht als Nennung", () => {
    expect(pullRequestPruefen({ ...pr, text: "## Geprüft\n\n```\n36 pass\n```" })).toEqual([]);
    const text = `${pr.text}\n\n## Neue Abhängigkeiten\n\npreact, MIT`;
    expect(pullRequestPruefen({ ...pr, text, neuePakete: ["react"] })).toHaveLength(1);
  });
  test("neue Abhängigkeit und Screenshots", () => {
    expect(pullRequestPruefen({ ...pr, neuePakete: ["hono"] })).toHaveLength(1);
    const text = `${pr.text}\n\n## Neue Abhängigkeiten\n\nhono, MIT\n`;
    expect(pullRequestPruefen({ ...pr, text, neuePakete: ["hono"] })).toEqual([]);
    const geaendert = ["apps/web/src/a.tsx"];
    expect(pullRequestPruefen({ ...pr, geaendert })).toHaveLength(1);
    const mitBild = `${pr.text}\n\n## Screenshots\n\n![390](https://x/a.png) ![1280](https://x/b.png)`;
    const einBild = `${pr.text}\n\n## Screenshots\n\n![390](https://x/a.png)`;
    expect(pullRequestPruefen({ ...pr, geaendert, text: einBild })).toHaveLength(1);
    expect(pullRequestPruefen({ ...pr, geaendert, text: mitBild })).toEqual([]);
    const mitText = (bilder: string) =>
      pullRequestPruefen({ ...pr, geaendert, text: `${pr.text}\n\n## Screenshots\n\n${bilder}` });
    expect(mitText("![390](a.png) ![1280](a.png)")).toHaveLength(1);
    expect(mitText("```\n![390](a.png) ![1280](b.png)\n```")).toHaveLength(1);
    expect(mitText('390 <img width="9" src="a.png"> 1280 <img src="b.png">')).toEqual([]);
    const ohne = `${pr.text}\n\n## Screenshots\n\nKeine sichtbare Änderung: nur umbenannt`;
    expect(pullRequestPruefen({ ...pr, geaendert, text: ohne })).toEqual([]);
    expect(pullRequestPruefen({ ...pr, geaendert: ["apps/web/src/a.test.tsx"] })).toEqual([]);
  });
});

describe("Befunde der dritten Gegenprüfung", () => {
  const SHA = "a".repeat(40);
  test("ein Codeblock endet erst mit einer reinen Schlusszeile", () => {
    const text = "## Vorgaben\n~~~md\n~~~ts\n- T-01: x\n~~~~\n- T-02: x";
    expect(auftragsIds(text)).toEqual(["T-02"]);
  });
  test("eingerückte und unterstrichene Überschriften beenden die Vorgaben", () => {
    expect(auftragsIds("## Vorgaben\n- T-01: x\n  ## Nicht hier\n- T-02: x")).toEqual(["T-01"]);
    expect(auftragsIds("## Vorgaben\n- T-01: x\n\nNicht hier\n---\n- T-02: x")).toEqual(["T-01"]);
    expect(auftragsIds("## Vorgaben\n- T-01: x\n---\n")).toEqual(["T-01"]);
  });
  test("Vorgabe direkt unter einer fremden Tabelle ist rot", () => {
    const fremd = ["", "| Datum | Änderung |", "|---|---", "| 2027-01-01 | neu |"];
    expect(mitListe([A, T, B, ...fremd])).toEqual([]);
    const verirrt = "| V-09 | Export | Vorgabe | offen | | | |";
    eineMeldung(mitListe([A, T, B, ...fremd, verirrt]), "V-09");
  });
  test("Git-Quellen in Katalogen", () => {
    const mit = (ref: string) => {
      const x = `git+https://x.org/a/b.git${ref}`;
      return [
        { workspaces: { packages: ["apps/*", "apps/web"], catalog: { x } } },
        { workspaces: { catalogs: { test: { x } } } },
        { catalog: { x } },
        { catalogs: { test: { x } } },
        { overrides: { y: { x } } },
      ].map((inhalt) => versionenPruefen(projekt({ "package.json": JSON.stringify(inhalt) })));
    };
    for (const fehler of mit("#main")) expect(fehler).toHaveLength(1);
    for (const fehler of mit(`#${SHA}`)) expect(fehler).toEqual([]);
    const ordner = JSON.stringify({ workspaces: ["apps/web"] });
    expect(versionenPruefen(projekt({ "package.json": ordner }))).toEqual([]);
  });
  test("gleichnamige Version nur im optionalen Teil und Anhang eines fremden Systempakets", () => {
    const mit = (packages: object, pakete: readonly Paket[]) =>
      lizenzenPruefen(
        projekt({
          "docs/uebernahme.md": liste([A, T, B], "geschlossen"),
          "bun.lock": JSON.stringify({
            workspaces: { "": { dependencies: { p: "4" }, optionalDependencies: { o: "1" } } },
            packages,
          }),
        }),
        pakete,
      );
    const p: Paket = { name: "p", version: "4", lizenz: "MIT" };
    const optional = {
      o: ["o@1", "", { dependencies: { p: "2" } }, "h"],
      p: ["p@4", "", {}, "h"],
      "o/p": ["p@2", "", {}, "h"],
    };
    expect(mit(optional, [p])).toEqual([]);
    eineMeldung(mit(optional, []), "p@4");
    const fremd = {
      p: ["p@4", "", { os: "aix", dependencies: { q: "1" } }, "h"],
      q: ["q@1", "", {}, "h"],
    };
    expect(mit(fremd, [])).toEqual([]);
  });
  test("Bilder im eingerückten Code und gleiche Ziele zählen nicht, 390px schon", () => {
    const mit = (bilder: string) =>
      pullRequestPruefen({
        text: `## Geprüft\n\nja\n\n## Screenshots\n\n${bilder}`,
        vonBot: false,
        geaendert: ["apps/web/src/a.tsx"],
        neuePakete: [],
      });
    expect(mit("    ![390](a.png)\n    ![1280](b.png)")).toHaveLength(1);
    expect(mit("    ![390](a.png) ![1280](b.png)")).toHaveLength(1);
    expect(mit("\r\n    ![390](a.png) ![1280](b.png)")).toHaveLength(1);
    expect(mit("Text\n\n    ![390](a.png) ![1280](b.png)")).toHaveLength(1);
    expect(mit("  ![390](a.png) ![1280](b.png)")).toEqual([]);
    expect(mit("![390](a.png) ![1280](<a.png>)")).toHaveLength(1);
    expect(mit("![390px](a.png) ![1280px](b.png)")).toEqual([]);
  });
});
