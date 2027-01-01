import { ohneKommentare, sichtbar } from "./liste.ts";

export type PullRequest = {
  text: string;
  vonBot: boolean;
  geaendert: readonly string[];
  neuePakete: readonly string[];
};

const OBERFLAECHE = /^(apps\/web\/src|packages\/ui)\/.*\.(tsx|css)$/;

const abschnitt = (text: string, name: string): string => {
  const teil = ohneKommentare(text)
    .split(/^(?= {0,3}## )/m)
    .find((kandidat) => kandidat.split("\n")[0]?.trim() === `## ${name}`);
  const inhalt = (teil ?? "").split("\n").slice(1).join("\n");
  // Nur Leerzeilen entfernen: Die Einrückung der ersten Zeile entscheidet, ob sie Code ist
  return inhalt.replace(/^\s*\n/, "").trimEnd();
};

/** Der ganze Name: preact nennt nicht react, hono-openapi nennt nicht hono */
const nennt = (text: string, name: string): boolean =>
  text.split(/[\s,;:()|`*[\]]+/).includes(name);

const bilderVollstaendig = (roh: string): boolean => {
  const text = sichtbar(roh)
    .replace(/^(?: {4}|\t).*$/gm, "") // eingerückt zeigt GitHub Code statt Bilder
    .replace(/`[^`\n]*`/g, "");
  const ziele = [
    ...text.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)[^)]*\)|<img\s[^>]*?\bsrc=["']([^"']+)["']/g),
  ].map((fund) => (fund[1] ?? fund[2] ?? "").replace(/^<|>$/g, ""));
  return (
    /^Keine sichtbare Änderung: \S/m.test(text) ||
    (new Set(ziele).size >= 2 && /\b390(px)?\b/.test(text) && /\b1280(px)?\b/.test(text))
  );
};

export const pullRequestPruefen = (pr: PullRequest): readonly string[] => {
  if (pr.vonBot) return [];
  const neu = abschnitt(pr.text, "Neue Abhängigkeiten");
  const bilder = abschnitt(pr.text, "Screenshots");
  const oberflaeche = pr.geaendert.some(
    (pfad) => OBERFLAECHE.test(pfad) && !/\.(test|spec|gen)\./.test(pfad),
  );
  return [
    ...(abschnitt(pr.text, "Geprüft") ? [] : ["„## Geprüft“ fehlt oder ist leer"]),
    ...pr.neuePakete
      .filter((name) => !nennt(neu, name))
      .map((name) => `${name} ist neu und fehlt unter „## Neue Abhängigkeiten“`),
    ...(oberflaeche && !bilderVollstaendig(bilder)
      ? [
          "Oberfläche geändert: „## Screenshots“ braucht Bilder bei 390 und 1280 px oder „Keine sichtbare Änderung: Grund“",
        ]
      : []),
  ].map((fehler) => `Pull Request: ${fehler}`);
};
