import { existsSync, readFileSync } from "node:fs";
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

  it("exam PDFs are organised under exams/ with an index", () => {
    // PDFs are git-ignored; the tracked index lists each organised exam folder
    const index = JSON.parse(readFileSync("exams/index.json", "utf8")) as {
      exams: { folder: string }[];
    };
    expect(index.exams.length).toBeGreaterThan(0);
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
