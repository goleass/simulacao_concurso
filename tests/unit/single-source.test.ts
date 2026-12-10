import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return e.name === "fixtures" ? [] : listFiles(path);
    return /\.(ts|tsx)$/.test(e.name) ? [path] : [];
  });
}

const ruleDefinition =
  /\bz\.(object|string|number|boolean|enum|union|literal|record|tuple|discriminatedUnion|custom|coerce|array|nullable|optional|date|int|preprocess|iso|bigint|any|unknown|null|undefined|never|intersection|lazy|pipe|transform|instanceof|set|map)\b|\.(refine|superRefine)\(/;

// the only non-schema files that may call z.array: the list loader wrapping an imported schema
const arrayAllowed = [join("src", "data", "bank.ts")];

describe("single source", () => {
  it("no zod schema defined outside src/schemas", () => {
    const files = ["src", "scripts", "e2e", "tests"]
      .flatMap(listFiles)
      .filter(
        (f) =>
          !f.startsWith(join("src", "schemas")) &&
          !f.endsWith("single-source.test.ts"),
      );
    expect(files.length).toBeGreaterThan(5);
    const offenders = files.filter((f) => {
      const text = readFileSync(f, "utf8");
      const stripped = arrayAllowed.includes(f)
        ? text.replace(/\bz\.array\(/g, "")
        : text;
      return ruleDefinition.test(stripped);
    });
    expect(offenders).toEqual([]);

    // validation code imports the schemas instead of redefining them
    const checks = readFileSync(join("scripts", "lib", "checks.ts"), "utf8");
    const bank = readFileSync(join("src", "data", "bank.ts"), "utf8");
    for (const name of [
      "questionSchema",
      "passageSchema",
      "profileSchema",
      "topicSchema",
    ]) {
      expect(checks, name).toMatch(
        new RegExp(
          `import \\{[^}]*\\b${name}\\b[^}]*\\} from '\\.\\./\\.\\./src/schemas/`,
        ),
      );
    }
    for (const name of ["questionSchema", "passageSchema", "profileSchema"]) {
      expect(bank, name).toMatch(
        new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from '@/schemas/`),
      );
    }
  });
});
