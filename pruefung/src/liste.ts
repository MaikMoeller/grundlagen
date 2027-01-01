import { LIZENZWEGE, type Liste, PROJEKTARTEN, type Zeile } from "./typen.ts";

export const LISTE = "docs/uebernahme.md";

const SPALTEN = [
  "ID",
  "Vorgabe",
  "Herkunft",
  "Stand",
  "Paket",
  "Beleg oder Grund",
  "Okay Maik",
] as const;

export const ohneKommentare = (text: string): string =>
  text.replaceAll("\r\n", "\n").replace(/<!--[\s\S]*?(?:-->|$)/g, "");

/** Auskommentiertes und Codeblöcke zählen nicht */
export const sichtbar = (text: string): string =>
  ohneKommentare(text).replace(
    /^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\1[`~]*[ \t]*$|(?![\s\S]))/gm,
    "",
  );

const zellen = (zeile: string): string[] =>
  zeile
    .trim()
    .replace(/^\|/, "")
    .replace(/(?<!\\)\|$/, "")
    .split(/(?<!\\)\|/)
    .map((zelle) => zelle.trim().replaceAll("\\|", "|"));

const istKopf = (zeile: string): boolean =>
  zeile.trim().startsWith("|") && zellen(zeile).join("|") === SPALTEN.join("|");

const feld = <T extends string>(
  text: string,
  name: string,
  erlaubt: readonly T[],
): { wert: T | undefined; fehler: string[] } => {
  const funde = [...text.matchAll(new RegExp(`^\\*\\*${name}:\\*\\*[ \\t]*(.*)$`, "gm"))].map(
    (fund) => (fund[1] ?? "").trim(),
  );
  const wert = funde.length === 1 ? erlaubt.find((moeglich) => moeglich === funde[0]) : undefined;
  return wert
    ? { wert, fehler: [] }
    : {
        wert: undefined,
        fehler: [
          `${LISTE}: „**${name}:**“ muss genau einmal vorkommen, mit ${erlaubt.join(" oder ")}`,
        ],
      };
};

const TRENNER = /^\s*\|(\s*:?-+:?\s*\|)*\s*:?-+:?\s*\|?\s*$/;

/** Zeilennummern der Tabelle, die mit der Kopfzeile beginnt */
const tabelle = (zeilen: readonly string[], kopf: number): readonly number[] => {
  const ab = kopf + 2;
  const laenge = zeilen.slice(ab).findIndex((zeile) => !zeile.trim().startsWith("|"));
  const ende = laenge === -1 ? zeilen.length : ab + laenge;
  return Array.from({ length: ende - ab }, (_, index) => ab + index);
};

export const listeLesen = (roh: string): Liste => {
  const text = sichtbar(roh);
  const projektart = feld(text, "Projektart", PROJEKTARTEN);
  const lizenzweg = feld(text, "Lizenzweg", LIZENZWEGE);
  const zeilen = text.split("\n");
  const koepfe = zeilen.flatMap((zeile, index) =>
    istKopf(zeile) && TRENNER.test(zeilen[index + 1] ?? "") ? [index] : [],
  );
  const nummern = koepfe.flatMap((kopf) => tabelle(zeilen, kopf));
  const gelesen = nummern.map((nr) => ({
    text: zeilen[nr] ?? "",
    teile: zellen(zeilen[nr] ?? ""),
  }));
  const falsch = gelesen
    .filter(({ teile }) => teile.length !== SPALTEN.length)
    .map(({ text }) => `${LISTE}: hat nicht ${SPALTEN.length} Spalten: ${text.trim()}`);
  // Nach einer Leerzeile oder ohne führenden Strich ginge eine Vorgabe sonst still verloren
  const fremde = zeilen.flatMap((zeile, index) =>
    zeile.trim().startsWith("|") &&
    zellen(zeile)[0] !== "ID" &&
    !nummern.includes(index) &&
    TRENNER.test(zeilen[index + 1] ?? "")
      ? [index]
      : [],
  );
  const erfasst = new Set(
    [...koepfe, ...fremde].flatMap((kopf) => [kopf, kopf + 1, ...tabelle(zeilen, kopf)]),
  );
  // Auch direkt unter einer fremden Tabelle bleibt eine ganze Vorgabenzeile eine Vorgabe
  const istVorgabe = (zeile: string): boolean => {
    const teile = zellen(zeile);
    return teile.length === SPALTEN.length && /^[A-Z]-\d+$/.test(teile[0] ?? "");
  };
  const daneben = zeilen
    .filter((zeile, nr) =>
      erfasst.has(nr)
        ? !nummern.includes(nr) && istVorgabe(zeile)
        : /^\s*\||\b[A-Z]-\d+\s*\|/.test(zeile),
    )
    .map((zeile) => `${LISTE}: steht außerhalb der Tabelle: ${zeile.trim()}`);
  const leer =
    gelesen.length === 0 ? [`${LISTE}: keine Tabelle mit den Spalten ${SPALTEN.join(" | ")}`] : [];
  return {
    projektart: projektart.wert,
    lizenzweg: lizenzweg.wert,
    zeilen: gelesen
      .filter(({ teile }) => teile.length === SPALTEN.length)
      .map(
        ({ teile }): Zeile => ({
          id: teile[0] ?? "",
          vorgabe: teile[1] ?? "",
          herkunft: teile[2] ?? "",
          stand: teile[3] ?? "",
          paket: teile[4] ?? "",
          grund: teile[5] ?? "",
          okay: teile[6] ?? "",
        }),
      ),
    fehler: [...projektart.fehler, ...lizenzweg.fehler, ...leer, ...falsch, ...daneben],
  };
};
