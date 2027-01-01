import { LISTE, listeLesen, sichtbar } from "./liste.ts";
import type { Lizenzweg, Projekt, Punkt, Zeile } from "./typen.ts";

const AUFTRAG = /^docs\/pakete\/0*(\d+)[^/]*\.md$/;
/** Überschriften der Ebenen 1 und 2, auch eingerückt oder mit Strichen unterstrichen */
const UEBERSCHRIFT =
  /^(?= {0,3}#{1,2}[ \t]|(?! {0,3}[-*|>])[^\n]*\S[^\n]*\n {0,3}(?:=+|-+)[ \t]*$)/m;
const KRITERIUM = /^[-*] (?:\[[ xX]\] )?([A-Z]-\d{2,}): *\S/gm;

const datumGueltig = (text: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const datum = new Date(`${text}T00:00:00Z`);
  const heute = new Date().toLocaleDateString("sv", { timeZone: "Europe/Berlin" });
  return !Number.isNaN(datum.getTime()) && datum.toISOString().startsWith(text) && text <= heute;
};

/** IDs der Zeilen „- T-01: Kriterium“ unter „## Vorgaben“; an anderer Stelle genannte, etwa „Nicht in diesem Paket“, zählen nicht */
export const auftragsIds = (roh: string): readonly string[] => {
  const abschnitt = sichtbar(roh)
    .split(UEBERSCHRIFT)
    .filter((teil) => /^ {0,3}##[ \t]+Vorgaben[ \t]*$/.test(teil.split("\n")[0] ?? ""));
  return abschnitt.flatMap((teil) => [...teil.matchAll(KRITERIUM)].map((fund) => fund[1] ?? ""));
};

const nummern = (projekt: Projekt): readonly string[] =>
  projekt.dateien.flatMap((pfad) => AUFTRAG.exec(pfad)?.[1] ?? []);

const auftraege = (projekt: Projekt): ReadonlyMap<string, readonly string[]> =>
  projekt.dateien.reduce((karte, pfad) => {
    const nummer = AUFTRAG.exec(pfad)?.[1];
    if (!nummer) return karte;
    return karte.set(nummer, [...(karte.get(nummer) ?? []), ...auftragsIds(projekt.lesen(pfad))]);
  }, new Map<string, readonly string[]>());

export const abhaengigkeiten = (projekt: Projekt): ReadonlyMap<string, string> =>
  new Map(
    projekt.dateien
      .filter((pfad) => /(^|\/)package\.json$/.test(pfad))
      .flatMap((pfad) => {
        const inhalt = JSON.parse(projekt.lesen(pfad)) as Record<string, unknown>;
        return ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]
          .map((art) => inhalt[art])
          .flatMap((art) => Object.entries((art ?? {}) as Record<string, string>));
      }),
  );

const verlangt = (punkt: Punkt | undefined, weg: Lizenzweg | undefined): readonly string[] => {
  const pakete = punkt?.pakete ?? [];
  return "offen" in pakete ? pakete[weg ?? "offen"] : pakete;
};

const offen = (zeile: Zeile, pakete: ReadonlyMap<string, readonly string[]>): string[] => {
  const nummer = /^0*(\d+)$/.exec(zeile.paket)?.[1];
  if (!nummer) return ["ist offen, nennt aber kein Paket (nur die Nummer)"];
  const ids = pakete.get(nummer);
  if (!ids) return [`ist offen, aber docs/pakete/ hat keinen Auftrag für Paket ${nummer}`];
  return ids.includes(zeile.id)
    ? []
    : [
        `ist offen, steht aber im Auftrag zu Paket ${nummer} nicht als „- ${zeile.id}: Kriterium“ unter „## Vorgaben“`,
      ];
};

const uebernommen = (
  zeile: Zeile,
  projekt: Projekt,
  namen: ReadonlyMap<string, string>,
  punkt: Punkt | undefined,
  weg: Lizenzweg | undefined,
): string[] => {
  const belege = [...zeile.grund.matchAll(/`([^`]+)`/g)].map((fund) => fund[1] ?? "");
  const gibtEs = (beleg: string) => projekt.dateien.includes(beleg.replace(/^\.\//, ""));
  return [
    ...(belege.length === 0
      ? ["ist übernommen, nennt aber keine Datei als Beleg (Pfad in Backticks)"]
      : []),
    ...belege
      .filter((beleg) => !gibtEs(beleg))
      .map((beleg) => `nennt als Beleg ${beleg}, diese Datei gibt es nicht`),
    ...(punkt?.dateien ?? [])
      .filter((pfad) => !projekt.dateien.includes(pfad) || !projekt.lesen(pfad).trim())
      .map((pfad) => `ist übernommen, aber ${pfad} fehlt oder ist leer`),
    ...verlangt(punkt, weg)
      .filter((name) => !namen.has(name))
      .map((name) => `ist übernommen, aber ${name} steht in keiner package.json`),
  ];
};

const doppelt = (werte: readonly string[]): readonly string[] => [
  ...new Set(werte.filter((wert, index) => werte.indexOf(wert) !== index)),
];

const abweichend = (zeile: Zeile): string[] => [
  ...(/\p{L}{2,}/u.test(zeile.grund) ? [] : ["weicht ab, nennt aber keinen Grund"]),
  ...(zeile.herkunft === "Vorgabe" && !datumGueltig(zeile.okay)
    ? ["weicht von einer Vorgabe ab, es fehlt das Okay mit Datum (JJJJ-MM-TT)"]
    : []),
];

export const uebernahmePruefen = (projekt: Projekt): readonly string[] => {
  if (!projekt.dateien.includes(LISTE)) return [`${LISTE} fehlt`];
  const liste = listeLesen(projekt.lesen(LISTE));
  const pakete = auftraege(projekt);
  const namen = abhaengigkeiten(projekt);
  const ids = liste.zeilen.map((zeile) => zeile.id);
  const gilt = projekt.standard.filter(
    (punkt) => !liste.projektart || punkt.projektart.includes(liste.projektart),
  );

  const jeZeile = liste.zeilen.flatMap((zeile) => {
    const punkt = projekt.standard.find((kandidat) => kandidat.id === zeile.id);
    const stand =
      zeile.stand === "offen"
        ? offen(zeile, pakete)
        : zeile.stand === "übernommen"
          ? uebernommen(zeile, projekt, namen, punkt, liste.lizenzweg)
          : zeile.stand === "abweichend"
            ? abweichend(zeile)
            : [`hat den unbekannten Stand „${zeile.stand}“`];
    return [
      ...(/^[A-Z]-\d{2,}$/.test(zeile.id) ? [] : ["hat keine gültige ID wie V-01"]),
      ...(["Vorgabe", "Standard"].includes(zeile.herkunft)
        ? []
        : ["braucht als Herkunft Vorgabe oder Standard"]),
      ...(zeile.vorgabe ? [] : ["hat keinen Text"]),
      ...(punkt && !zeile.vorgabe.startsWith(punkt.punkt)
        ? [`muss mit dem Text des Standardpunkts beginnen: ${punkt.punkt}`]
        : []),
      ...stand,
    ].map((fehler) => `${LISTE}: ${zeile.id || "(ohne ID)"} ${fehler}`);
  });

  return [
    ...liste.fehler,
    ...doppelt(ids).map((id) => `${LISTE}: ${id} kommt mehrfach vor`),
    ...doppelt(nummern(projekt)).map((nummer) => `docs/pakete/: Paket ${nummer} gibt es mehrfach`),
    ...gilt
      .filter((punkt) => !ids.includes(punkt.id))
      .map((punkt) => `${LISTE}: Standardpunkt ${punkt.id} (${punkt.punkt}) fehlt`),
    ...jeZeile,
    ...[...pakete].flatMap(([nummer, genannt]) =>
      [...new Set(genannt)]
        .filter((id) => !ids.includes(id))
        .map((id) => `Auftrag zu Paket ${nummer}: ${id} steht nicht in ${LISTE}`),
    ),
  ];
};

/** Vergleicht mit dem Stand vor dem Pull Request: Vorgaben verschwinden nicht, sie weichen mit Okay ab */
export const vorgabenVergleichen = (vorher: Projekt, jetzt: Projekt): readonly string[] => {
  if (!vorher.dateien.includes(LISTE) || !jetzt.dateien.includes(LISTE)) return [];
  const neu = new Map(listeLesen(jetzt.lesen(LISTE)).zeilen.map((zeile) => [zeile.id, zeile]));
  return listeLesen(vorher.lesen(LISTE))
    .zeilen.filter((alt) => alt.herkunft === "Vorgabe")
    .flatMap((alt) => {
      const zeile = neu.get(alt.id);
      if (!zeile)
        return [`${alt.id} war eine Vorgabe und fehlt jetzt, stattdessen abweichend setzen`];
      if (zeile.herkunft !== "Vorgabe") return [`${alt.id} war eine Vorgabe und muss es bleiben`];
      return zeile.vorgabe !== alt.vorgabe && !datumGueltig(zeile.okay)
        ? [`${alt.id} hat einen neuen Text, es fehlt das Okay mit Datum (JJJJ-MM-TT)`]
        : [];
    })
    .map((fehler) => `${LISTE}: ${fehler}`);
};
