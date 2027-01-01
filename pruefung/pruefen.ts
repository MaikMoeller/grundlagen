#!/usr/bin/env bun
import { readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import standard from "../standard.json";
import { installiert, lizenzenPruefen } from "./src/lizenzen.ts";
import { type PullRequest, pullRequestPruefen } from "./src/pull-request.ts";
import type { Projekt } from "./src/typen.ts";
import { abhaengigkeiten, uebernahmePruefen, vorgabenVergleichen } from "./src/uebernahme.ts";
import { versionenPruefen } from "./src/versionen.ts";

// bun pruefung/pruefen.ts [--nur-versionen] [Projektordner]
// --nur-versionen prüft grundlagen selbst, das keine Übernahmeliste hat
const nurVersionen = process.argv.includes("--nur-versionen");
const ordner = resolve(process.argv.slice(2).find((teil) => !teil.startsWith("--")) ?? ".");

const git = (...args: string[]): string => {
  const lauf = Bun.spawnSync(["git", "-c", "core.quotePath=false", ...args], { cwd: ordner });
  if (!lauf.success) {
    console.error(`git ${args[0]} fehlgeschlagen: ${lauf.stderr.toString().trim()}`);
    process.exit(2);
  }
  return lauf.stdout.toString();
};
const zeilen = (text: string): string[] => text.split("\n").filter(Boolean);

const projekt: Projekt = {
  dateien: [
    ...new Set(zeilen(git("ls-files", "--cached", "--others", "--exclude-standard"))),
  ].filter((pfad) => statSync(join(ordner, pfad), { throwIfNoEntry: false })?.isFile()),
  lesen: (pfad) => readFileSync(join(ordner, pfad), "utf8"),
  standard: standard.punkte as Projekt["standard"],
};

const pullRequest = (): { pr: PullRequest; vorher: Projekt } | undefined => {
  const ereignis = process.env.GITHUB_EVENT_PATH;
  if (process.env.GITHUB_EVENT_NAME !== "pull_request" || !ereignis) return undefined;
  const { pull_request: pr } = JSON.parse(readFileSync(ereignis, "utf8"));
  const basis = git("merge-base", pr.base.sha, "HEAD").trim();
  const vorher: Projekt = {
    ...projekt,
    dateien: zeilen(git("ls-tree", "-r", "--name-only", basis)),
    lesen: (pfad) => git("show", `${basis}:${pfad}`),
  };
  const alt = abhaengigkeiten(vorher);
  const geaendert = {
    text: pr.body ?? "",
    vonBot: pr.user.type === "Bot",
    geaendert: zeilen(git("diff", "--name-only", basis, "HEAD")),
    neuePakete: [...abhaengigkeiten(projekt)]
      .filter(([name, quelle]) => !alt.has(name) && !quelle.startsWith("workspace:"))
      .map(([name]) => name),
  };
  return { pr: geaendert, vorher };
};

const allesPruefen = (): readonly string[] => {
  const pakete = [
    "node_modules",
    ...projekt.dateien
      .filter((pfad) => pfad.endsWith("/package.json"))
      .map((pfad) => pfad.replace(/package\.json$/, "node_modules")),
  ].flatMap((pfad) => installiert(join(ordner, pfad)));
  const anfrage = pullRequest();
  return [
    ...uebernahmePruefen(projekt),
    ...lizenzenPruefen(projekt, pakete),
    ...(anfrage
      ? [...pullRequestPruefen(anfrage.pr), ...vorgabenVergleichen(anfrage.vorher, projekt)]
      : []),
  ];
};

const fehler = [...versionenPruefen(projekt), ...(nurVersionen ? [] : allesPruefen())];

if (fehler.length > 0) {
  const vorsatz = process.env.GITHUB_ACTIONS ? "::error::" : "FEHLER ";
  console.error(fehler.map((text) => `${vorsatz}${text}`).join("\n"));
  console.error(`\n${fehler.length} Fehler`);
  process.exit(1);
}
console.log(nurVersionen ? "Versionen in Ordnung" : "Alle Prüfungen in Ordnung");
