import type { Projekt } from "./typen.ts";

const COMMIT = /^[0-9a-f]{40}$/;
const WORKFLOW = /^\.github\/workflows\/[^/]+\.ya?ml$|(^|\/)action\.ya?ml$/;
const RENOVATE =
  /^(\.github\/|\.gitlab\/)?(\.renovaterc(\.json5?)?|renovate\.json5?)$|^renovate\/[^/]+\.json5?$/;
const VERSION = /#\s*(v?\d[\w.-]*|ohne Version)(\s|$)/;

type Schritte = { uses?: unknown; steps?: unknown };

const benutzt = (knoten: Schritte | null | undefined): string[] => {
  const schritte = Array.isArray(knoten?.steps) ? (knoten.steps as (Schritte | null)[]) : [];
  return [knoten, ...schritte].flatMap((teil) =>
    typeof teil?.uses === "string" ? [teil.uses] : [],
  );
};

/** Nur echte Aufrufe: jobs.*.uses, jobs.*.steps und runs.steps; ein Eingabefeld namens uses zählt nicht */
const aufrufe = (datei: unknown): string[] => {
  const { jobs, runs } = (datei ?? {}) as { jobs?: Record<string, Schritte>; runs?: Schritte };
  return [...Object.values(jobs ?? {}), runs].flatMap(benutzt);
};

const aufrufFehler = (aufruf: string, text: string): string[] => {
  if (aufruf.startsWith("./")) return [];
  if (aufruf.startsWith("docker://")) {
    return /@sha256:[0-9a-f]{64}$/.test(aufruf) ? [] : [`${aufruf} braucht einen Digest`];
  }
  if (!COMMIT.test(aufruf.split("@")[1] ?? "")) {
    return [`${aufruf} ist nicht auf einen vollen Commit festgelegt`];
  }
  const stellen = text.split("\n").filter((zeile) => zeile.includes(aufruf));
  return stellen.length > 0 && stellen.every((zeile) => VERSION.test(zeile.split(aufruf)[1] ?? ""))
    ? []
    : [`${aufruf} braucht dahinter die Version als Kommentar, etwa # v1.2.3`];
};

/** `github:besitzer/repo#…`, so holt Bun Pakete direkt aus einem Repo */
const gitPakete = (text: string): string[] =>
  [...text.matchAll(/(?:\bgithub:[\w.-]+\/[\w.-]+|\bgit\+[^\s"'#]+)(?:#([^\s"']*))?/g)]
    .filter((fund) => !COMMIT.test(fund[1] ?? ""))
    .map((fund) => `${fund[0]} ist nicht auf einen vollen Commit festgelegt`);

/** Alle Schreibweisen für Git in einer package.json; Archive mit fester Adresse gehören nicht dazu */
const GIT = [
  /^(git[+:@]|ssh:|github:|gitlab:|bitbucket:|gist:)/,
  /^[\w-][\w.-]*\/[\w.-]+(#|$)/,
  /^https?:[^#]*\.git(#|$)/,
  /^https?:\/\/(www\.)?(github|gitlab|codeberg)\.(com|org)\/[^/#]+\/[^/#]+\/?(#|$)/,
];

const texte = (knoten: unknown): string[] =>
  typeof knoten === "string"
    ? [knoten]
    : typeof knoten === "object" && knoten !== null
      ? Object.values(knoten).flatMap(texte)
      : [];

/** Kataloge stehen bei Bun oben in der Datei oder unter workspaces */
const quellen = (inhalt: Record<string, unknown>): string[] => {
  const { catalog, catalogs } = (inhalt.workspaces ?? {}) as Record<string, unknown>;
  const felder = [
    "dependencies",
    "devDependencies",
    "optionalDependencies",
    "peerDependencies",
    "overrides",
    "resolutions",
    "catalog",
    "catalogs",
  ].map((art) => inhalt[art]);
  return texte([...felder, catalog, catalogs])
    .filter((quelle) => GIT.some((form) => form.test(quelle)))
    .filter((quelle) => !COMMIT.test(quelle.split("#")[1] ?? ""))
    .map((quelle) => `${quelle} ist nicht auf einen vollen Commit festgelegt`);
};

const paketdatei = (text: string): string[] => {
  const inhalt = JSON.parse(text) as Record<string, unknown>;
  return [...quellen(inhalt), ...presets(inhalt.renovate)];
};

/** Bei Renovate genügt ein voller Versions-Tag, nur ihn kann Renovate selbst erneuern */
const presetFehler = (preset: string): string[] => {
  const ref = preset.split("#")[1] ?? "";
  // Ohne Herkunft sind es die eingebauten Presets von Renovate
  const fremd = /^(github|gitlab|gitea|forgejo|local|npm)>|^https?:|\//.test(preset);
  return !fremd || COMMIT.test(ref) || /^v\d+\.\d+\.\d+$/.test(ref)
    ? []
    : [`${preset} braucht dahinter # mit vollem Commit oder Version wie v1.2.3`];
};

const presets = (knoten: unknown): string[] => {
  if (Array.isArray(knoten)) return knoten.flatMap(presets);
  if (typeof knoten !== "object" || knoten === null) return [];
  return Object.entries(knoten).flatMap(([name, wert]) =>
    name === "extends"
      ? [wert].flat().flatMap((preset) => (typeof preset === "string" ? presetFehler(preset) : []))
      : presets(wert),
  );
};

const renovate = (text: string): string[] => {
  try {
    return presets(Bun.JSON5.parse(text));
  } catch {
    return ["ist kein lesbares JSON5"];
  }
};

const workflow = (text: string): string[] => {
  try {
    const gefunden = [...new Set(aufrufe(Bun.YAML.parse(text)))];
    return [...gefunden.flatMap((aufruf) => aufrufFehler(aufruf, text)), ...gitPakete(text)];
  } catch {
    return ["ist kein lesbares YAML"];
  }
};

export const versionenPruefen = (projekt: Projekt): readonly string[] =>
  projekt.dateien.flatMap((pfad) => {
    const fehler = WORKFLOW.test(pfad)
      ? workflow(projekt.lesen(pfad))
      : /(^|\/)package\.json$/.test(pfad)
        ? paketdatei(projekt.lesen(pfad))
        : RENOVATE.test(pfad)
          ? renovate(projekt.lesen(pfad))
          : [];
    return fehler.map((text) => `${pfad}: ${text}`);
  });
