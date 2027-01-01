export const PROJEKTARTEN = ["web", "andere"] as const;
export const LIZENZWEGE = ["offen", "geschlossen"] as const;

export type Projektart = (typeof PROJEKTARTEN)[number];
export type Lizenzweg = (typeof LIZENZWEGE)[number];

export type Punkt = {
  id: string;
  punkt: string;
  projektart: readonly string[];
  /** Müssen vorhanden sein, sobald der Punkt als übernommen gilt */
  dateien?: readonly string[];
  /** Muss in einer package.json stehen, sobald der Punkt als übernommen gilt */
  pakete?: readonly string[] | Readonly<Record<Lizenzweg, readonly string[]>>;
};

export type Zeile = {
  id: string;
  vorgabe: string;
  herkunft: string;
  stand: string;
  paket: string;
  grund: string;
  okay: string;
};

export type Liste = {
  projektart: Projektart | undefined;
  lizenzweg: Lizenzweg | undefined;
  zeilen: readonly Zeile[];
  fehler: readonly string[];
};

/** Zugriff auf das geprüfte Projekt; Pfade relativ zum Hauptordner mit `/` */
export type Projekt = {
  dateien: readonly string[];
  lesen: (pfad: string) => string;
  standard: readonly Punkt[];
};
