import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LISTE, listeLesen } from "./liste.ts";
import type { Projekt } from "./typen.ts";
import { abhaengigkeiten } from "./uebernahme.ts";

export type Paket = { name: string; version: string; lizenz: string };

/** Frei nutzbar in geschlossenen Projekten; MPL-2.0 gilt nur für die eigenen Dateien der Bibliothek */
const FREI = new Set([
  "MIT",
  "MIT-0",
  "ISC",
  "0BSD",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "Apache-2.0",
  "BlueOak-1.0.0",
  "CC0-1.0",
  "CC-BY-3.0",
  "CC-BY-4.0",
  "MPL-2.0",
  "OFL-1.1",
  "Python-2.0",
  "Unlicense",
  "Zlib",
]);

const lizenznameGueltig = (name: string): boolean =>
  !["AND", "OR", "WITH"].includes(name) &&
  /^(?:[A-Za-z0-9.-]+\+?|DocumentRef-[A-Za-z0-9.-]+:LicenseRef-[A-Za-z0-9.-]+)$/.test(name);

/** SPDX-Ausdruck mit Klammern, Vorrang von WITH und AND; undefined heißt ungültig */
const auswerten = (ausdruck: string): boolean | undefined => {
  try {
    const teile = ausdruck.replace(/[()]/g, " $& ").trim().split(/\s+/);
    let stelle = 0;

    const nameOderKlammer = (): boolean | undefined => {
      const name = teile[stelle];
      if (name === "(") {
        stelle += 1;
        const wert = oder();
        if (wert === undefined || teile[stelle] !== ")") return undefined;
        stelle += 1;
        return wert;
      }
      if (name === undefined || !lizenznameGueltig(name)) return undefined;
      stelle += 1;
      if (teile[stelle] !== "WITH") return FREI.has(name);

      stelle += 1;
      const ausnahme = teile[stelle];
      if (
        ausnahme === undefined ||
        ["AND", "OR", "WITH"].includes(ausnahme) ||
        !/^[A-Za-z0-9.-]+$/.test(ausnahme)
      )
        return undefined;
      stelle += 1;
      return name === "Apache-2.0" && ausnahme === "LLVM-exception";
    };

    const und = (): boolean | undefined => {
      let wert = nameOderKlammer();
      while (wert !== undefined && teile[stelle] === "AND") {
        stelle += 1;
        const rechts = nameOderKlammer();
        wert = rechts === undefined ? undefined : wert && rechts;
      }
      return wert;
    };

    const oder = (): boolean | undefined => {
      let wert = und();
      while (wert !== undefined && teile[stelle] === "OR") {
        stelle += 1;
        const rechts = und();
        wert = rechts === undefined ? undefined : wert || rechts;
      }
      return wert;
    };

    const wert = oder();
    return stelle === teile.length ? wert : undefined;
  } catch {
    return undefined;
  }
};

export const lizenzFrei = (ausdruck: string): boolean => auswerten(ausdruck) === true;

const lizenzAus = (inhalt: Record<string, unknown>): string => {
  const wert = inhalt.license ?? inhalt.licenses;
  if (typeof wert === "string") return wert;
  const liste = (Array.isArray(wert) ? wert : [wert]) as ({ type?: string } | undefined)[];
  const lizenzen = liste.map((eintrag) => eintrag?.type ?? "unbekannt");
  if (lizenzen.length === 1) return lizenzen.join();
  // Ein kaputter Eintrag könnte Klammern der anderen schließen; das Komma macht die Liste ungültig
  return lizenzen.every((lizenz) => auswerten(lizenz) !== undefined)
    ? lizenzen.map((lizenz) => `(${lizenz})`).join(" AND ")
    : lizenzen.join(", ");
};

const paketLesen = (ordner: string): Paket[] => {
  const pfad = join(ordner, "package.json");
  if (!existsSync(pfad)) return [];
  const inhalt = JSON.parse(readFileSync(pfad, "utf8")) as Record<string, unknown>;
  return [
    {
      name: String(inhalt.name ?? ordner),
      version: String(inhalt.version ?? ""),
      lizenz: lizenzAus(inhalt),
    },
  ];
};

/** Alle installierten Pakete; Verknüpfungen (eigene Pakete, Buns zweiter Weg) werden übersprungen */
export const installiert = (modules: string): Paket[] => {
  if (!existsSync(modules)) return [];
  return readdirSync(modules, { withFileTypes: true })
    .filter((eintrag) => eintrag.isDirectory() && eintrag.name !== ".bin")
    .flatMap((eintrag) => {
      const ordner = join(modules, eintrag.name);
      if (eintrag.name === ".bun") {
        return readdirSync(ordner).flatMap((name) =>
          installiert(join(ordner, name, "node_modules")),
        );
      }
      if (eintrag.name.startsWith("@")) return installiert(ordner);
      if (eintrag.name.startsWith(".")) return [];
      return [...paketLesen(ordner), ...installiert(join(ordner, "node_modules"))];
    });
};

type Abhaengige = Readonly<Record<string, unknown>> & {
  dependencies?: Readonly<Record<string, string>>;
  devDependencies?: Readonly<Record<string, string>>;
  peerDependencies?: Readonly<Record<string, string>>;
  optionalPeers?: readonly string[];
};
type Sperre = {
  workspaces?: Readonly<Record<string, Abhaengige>>;
  packages?: Readonly<Record<string, readonly unknown[]>>;
};
type Eintrag = { name: string; version: string; info: Abhaengige };

/** Optionale Pakete fehlen hier, sie dürfen uninstalliert bleiben */
const pflichtnamen = (teil: Abhaengige): readonly string[] => [
  ...Object.keys(teil.dependencies ?? {}),
  ...Object.keys(teil.devDependencies ?? {}),
  ...Object.keys(teil.peerDependencies ?? {}).filter((name) => !teil.optionalPeers?.includes(name)),
];

const passt = (regel: unknown, hier: string): boolean => {
  if (regel === undefined) return true;
  const werte = [regel].flat().map(String);
  return werte.some((wert) => wert.startsWith("!"))
    ? !werte.includes(`!${hier}`)
    : werte.includes(hier);
};

/** Wie Node: erst der eigene Unterordner, dann Ebene für Ebene nach oben */
const aufloesen = (
  eintraege: ReadonlyMap<string, Eintrag>,
  von: string,
  name: string,
): string | undefined => {
  const teile = von.match(/(?:@[^/]+\/)?[^/]+/g) ?? [];
  return Array.from({ length: teile.length + 1 }, (_, weg) =>
    [...teile.slice(0, teile.length - weg), name].join("/"),
  ).find((pfad) => eintraege.has(pfad));
};

/** Pakete aus bun.lock, die auf diesem System installiert sein müssen */
const gesperrt = (projekt: Projekt): readonly Eintrag[] => {
  if (!projekt.dateien.includes("bun.lock")) return [];
  const sperre = Bun.JSONC.parse(projekt.lesen("bun.lock")) as Sperre;
  const eintraege = new Map(
    Object.entries(sperre.packages ?? {}).map(([pfad, eintrag]): [string, Eintrag] => {
      const kennung = String(eintrag[0]);
      const trenner = kennung.indexOf("@", 1);
      const info = eintrag.find((teil) => typeof teil === "object" && teil !== null);
      return [
        pfad,
        {
          name: kennung.slice(0, trenner),
          version: kennung.slice(trenner + 1),
          info: (info ?? {}) as Abhaengige,
        },
      ];
    }),
  );
  const ziele = (von: string, teil: Abhaengige): readonly string[] =>
    pflichtnamen(teil)
      .flatMap((name) => aufloesen(eintraege, von, name) ?? [])
      .filter((pfad) => {
        const info = eintraege.get(pfad)?.info;
        return passt(info?.os, process.platform) && passt(info?.cpu, process.arch);
      });
  const noetig = new Set(
    Object.entries(sperre.workspaces ?? {}).flatMap(([ordner, teil]) =>
      ziele(ordner ? String(teil.name ?? "") : "", teil),
    ),
  );
  // Ein Set liefert beim Durchlaufen auch, was währenddessen dazukommt
  for (const pfad of noetig) {
    for (const weiter of ziele(pfad, eintraege.get(pfad)?.info ?? {})) noetig.add(weiter);
  }
  return [...noetig]
    .flatMap((pfad) => eintraege.get(pfad) ?? [])
    .filter(({ version }) => !version.startsWith("workspace:"));
};

const fehlend = (projekt: Projekt, pakete: readonly Paket[]): readonly string[] => {
  const namen = new Set(pakete.map(({ name }) => name));
  const genau = new Set(pakete.map(({ name, version }) => `${name}@${version}`));
  return gesperrt(projekt)
    .filter(({ name, version }) =>
      // Pakete aus Git oder als Archiv nennen in bun.lock die Quelle statt der Version
      /^\d/.test(version) ? !genau.has(`${name}@${version}`) : !namen.has(name),
    )
    .map(({ name, version }) => `Lizenz nicht prüfbar, ${name}@${version} ist nicht installiert`);
};

/** Eigene Pakete im Repo; ohne Angabe oder UNLICENSED sind sie in Ordnung */
const eigene = (projekt: Projekt): readonly string[] =>
  projekt.dateien
    .filter((pfad) => /(^|\/)package\.json$/.test(pfad))
    .flatMap((pfad) => {
      const inhalt = JSON.parse(projekt.lesen(pfad)) as Record<string, unknown>;
      if (inhalt.license === undefined && inhalt.licenses === undefined) return [];
      const lizenz = lizenzAus(inhalt);
      return lizenz === "UNLICENSED" || lizenzFrei(lizenz)
        ? []
        : [`${pfad}: Lizenz „${lizenz}“ passt nicht zu einem geschlossenen Projekt`];
    });

export const lizenzenPruefen = (projekt: Projekt, pakete: readonly Paket[]): readonly string[] => {
  if (!projekt.dateien.includes(LISTE)) return [];
  const liste = listeLesen(projekt.lesen(LISTE));
  if (liste.lizenzweg !== "geschlossen") return [];
  const genannt = abhaengigkeiten(projekt);
  const bausteine = [...genannt].filter(
    ([name, quelle]) =>
      /^@(speicherstadt|firsttris)\//.test(name) ||
      /github(\.com\/|:)(speicherstadt|firsttris)\//i.test(quelle),
  );
  const ausnahmen = new Set(
    liste.zeilen
      .filter((zeile) => zeile.stand === "abweichend")
      .flatMap((zeile) => /^Lizenz `([^`]+)`$/.exec(zeile.vorgabe)?.[1] ?? []),
  );
  const unfrei = pakete.filter(
    ({ name, lizenz }) => !lizenzFrei(lizenz) && (/\bA?GPL/i.test(lizenz) || !ausnahmen.has(name)),
  );
  return [
    ...([...genannt.values()].some((quelle) => !quelle.startsWith("workspace:")) &&
    !projekt.dateien.includes("bun.lock")
      ? ["Lizenzen nicht prüfbar: bun.lock fehlt"]
      : []),
    ...fehlend(projekt, pakete),
    ...eigene(projekt),
    ...bausteine.map(([name]) => `${name} ist für ein geschlossenes Projekt nicht erlaubt (AGPL)`),
    ...unfrei.map(
      ({ name, version, lizenz }) =>
        `${name} ${version}: Lizenz „${lizenz}“ ist für ein geschlossenes Projekt nicht freigegeben`,
    ),
  ];
};
