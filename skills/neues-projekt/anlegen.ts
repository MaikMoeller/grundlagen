#!/usr/bin/env bun
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { LIZENZWEGE, PROJEKTARTEN, type Punkt } from "../../pruefung/src/typen.ts";
import standard from "../../standard.json";

const AUFRUF = `bun anlegen.ts --ziel <Ordner> --name <Name> --zweck <Satz> --projektart ${PROJEKTARTEN.join("|")} --lizenzweg ${LIZENZWEGE.join("|")} [--commit <Commit>]`;
const WURZEL = resolve(import.meta.dir, "../..");

const ende = (text: string): never => {
  console.error(text);
  process.exit(2);
};

const { values } = parseArgs({
  options: {
    ziel: { type: "string" },
    name: { type: "string" },
    zweck: { type: "string" },
    projektart: { type: "string" },
    lizenzweg: { type: "string" },
    commit: { type: "string" },
  },
});

const pflicht = (wert: string | undefined): string =>
  wert && !/[\r\n{}]/.test(wert) ? wert : ende(AUFRUF);
const wahl = <T extends string>(wert: string | undefined, erlaubt: readonly T[]): T =>
  erlaubt.find((moeglich) => moeglich === wert) ?? ende(AUFRUF);

const git = (...args: string[]): string => {
  const lauf = Bun.spawnSync(["git", ...args], { cwd: WURZEL });
  return lauf.success ? lauf.stdout.toString().trim() : "";
};

/** Ohne --commit gilt die neueste Version; ein Stand ohne Version ist nur für Tests gedacht */
const version = (): { commit: string; version: string; stand: string } => {
  if (values.commit) {
    return /^[0-9a-f]{40}$/.test(values.commit)
      ? { commit: values.commit, version: "ohne Version", stand: values.commit }
      : ende("--commit braucht den vollen Commit");
  }
  const tag = git("tag", "--list", "v*.*.*", "--sort=-v:refname").split("\n")[0];
  return tag
    ? { commit: git("rev-parse", `${tag}^{commit}`), version: tag, stand: tag }
    : ende("grundlagen hat noch keine Version, --commit angeben");
};

const ziel = resolve(pflicht(values.ziel));
const name = pflicht(values.name);
const projektart = wahl(values.projektart, PROJEKTARTEN);
const lizenzweg = wahl(values.lizenzweg, LIZENZWEGE);
const quelle = version();
const punkte = (standard.punkte as readonly Punkt[]).filter((punkt) =>
  punkt.projektart.includes(projektart),
);

if (existsSync(ziel) && readdirSync(ziel).some((datei) => datei !== ".git")) {
  ende(`${ziel} ist nicht leer`);
}

const werte: Readonly<Record<string, string>> = {
  NAME: name,
  KENNUNG: name
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, ""),
  ZWECK: pflicht(values.zweck),
  PROJEKTART: projektart,
  LIZENZWEG: lizenzweg,
  LIZENZ: lizenzweg === "offen" ? "AGPL-3.0-only" : "UNLICENSED",
  LIZENZTEXT:
    lizenzweg === "offen"
      ? "AGPL-3.0-only, siehe [LICENSE](LICENSE)."
      : "Alle Rechte vorbehalten. Lizenzen fremder Bibliotheken bleiben unberührt.",
  COMMIT: quelle.commit,
  VERSION: quelle.version,
  STAND: quelle.stand,
  ZEILEN: punkte
    .map((punkt) => `| ${punkt.id} | ${punkt.punkt} | Standard | offen | 1 | | |`)
    .join("\n"),
  KRITERIEN: punkte.map((punkt) => `- ${punkt.id}: ${punkt.punkt}`).join("\n"),
};

const fuellen = (text: string): string =>
  text.replace(/\{\{([A-Z]+)\}\}/g, (_, feld: string) => werte[feld] ?? ende(`${feld} unbekannt`));

const kopieren = (vorlage: string): void => {
  const ordner = join(WURZEL, "vorlagen", vorlage);
  for (const pfad of readdirSync(ordner, { recursive: true, encoding: "utf8" })) {
    if (statSync(join(ordner, pfad)).isDirectory()) continue;
    const neu = join(ziel, pfad === "gitignore" ? ".gitignore" : pfad);
    mkdirSync(dirname(neu), { recursive: true });
    writeFileSync(neu, fuellen(readFileSync(join(ordner, pfad), "utf8")));
  }
};

kopieren("projekt");
if (projektart === "web") kopieren("web");
console.log(`${name} liegt in ${ziel}, grundlagen ${quelle.version} (${quelle.commit})`);
