import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("repo", () => {
  it("gitignore excludes node_modules, dist and exam PDFs", () => {
    const lines = readFileSync(".gitignore", "utf8")
      .split("\n")
      .map((line) => line.trim());
    expect(lines).toContain("node_modules/");
    expect(lines).toContain("dist/");
    expect(lines).toContain("exams/**/*.pdf");
  });

  it("raw PDFs moved to exams/_raw", () => {
    expect(readdirSync("exams/_raw").sort()).toEqual(
      [
        "34627519_nutricionista.pdf",
        "gabarito (1).pdf",
        "gabarito (2).pdf",
        "gabarito (3).pdf",
        "gabarito (4).pdf",
        "gabarito (5).pdf",
        "gabarito_definitivo.pdf",
        "gabarito.pdf",
        "nutricionista (1).pdf",
        "nutricionista (2).pdf",
        "nutricionista (3).pdf",
        "nutricionista (4).pdf",
        "nutricionista.pdf",
        "nutricionista_processo_seletivo.pdf",
        "nutricionista_secretaria_de_saude.pdf",
        "pinheiro-preto-sc-2026-educacao_prova.pdf",
      ].sort(),
    );
    expect(existsSync("docs/_raw")).toBe(false);
  });

  it("shadcn is initialised", () => {
    expect(existsSync("components.json")).toBe(true);
    expect(existsSync("src/components/ui/button.tsx")).toBe(true);
    // the Button is the shadcn one: built on the Radix Slot and tagged with data-slot
    const button = readFileSync("src/components/ui/button.tsx", "utf8");
    expect(button).toMatch(
      /import \{[^}]*\bSlot\b[^}]*\} from ["']radix-ui["']/,
    );
    expect(button).toMatch(/Slot\.Root/);
    expect(button).toContain('data-slot="button"');
    expect(readFileSync("src/lib/utils.ts", "utf8")).toMatch(
      /export (\{ cn \}|function cn)/,
    );
  });
});
