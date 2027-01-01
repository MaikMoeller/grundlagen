import { afterAll, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const basis = mkdtempSync(join(tmpdir(), "grundlagen-"));
afterAll(() => rmSync(basis, { recursive: true, force: true }));

const bun = (skript: string, ...args: string[]) =>
  Bun.spawnSync([process.execPath, join(import.meta.dir, skript), ...args], {
    env: { ...process.env, GITHUB_EVENT_NAME: "", GITHUB_ACTIONS: "" },
  });
const anlegen = (ziel: string, art: string, weg: string) =>
  bun(
    "anlegen.ts",
    ...["--ziel", ziel, "--name", "Probe Süd", "--zweck", "Ein Test."],
    ...["--projektart", art, "--lizenzweg", weg, "--commit", "a".repeat(40)],
  );

test.each([
  ["web", "offen"],
  ["andere", "offen"],
  ["andere", "geschlossen"],
])("%s und %s besteht die Prüfung", (art, weg) => {
  const ziel = join(basis, `${art}-${weg}`);
  expect(anlegen(ziel, art, weg).exitCode).toBe(0);
  Bun.spawnSync(["git", "init", "-q", ziel]);
  const pruefung = bun("../../pruefung/pruefen.ts", ziel);
  expect(pruefung.stderr.toString()).toBe("");
  expect(pruefung.exitCode).toBe(0);
  expect(existsSync(join(ziel, "package.json"))).toBe(art === "web");
  expect(readFileSync(join(ziel, "AGENTS.md"), "utf8")).not.toContain("{{");
  expect(readFileSync(join(ziel, ".gitignore"), "utf8")).toContain(".env");
});

test("überschreibt nichts und lehnt falsche Angaben ab", () => {
  const ziel = mkdtempSync(join(basis, "voll-"));
  writeFileSync(join(ziel, "wichtig.txt"), "x");
  expect(anlegen(ziel, "web", "offen").exitCode).toBe(2);
  expect(anlegen(join(basis, "neu"), "web", "egal").exitCode).toBe(2);
  expect(existsSync(join(basis, "neu"))).toBe(false);
});
