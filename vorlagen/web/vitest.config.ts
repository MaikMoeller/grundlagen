import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["{apps,packages}/**/*.test.{ts,tsx}"],
    // Entfernen, sobald es den ersten Test gibt
    passWithNoTests: true,
  },
});
