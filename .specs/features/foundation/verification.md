# Foundation verification

**Verdict**: FAIL
**Proofs**: `proofs.md` at cee77fb
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `tests/unit/repo.test.ts` `gitignore excludes node_modules, dist and exam PDFs` | yes |
| C2 | `tests/dist/build.test.ts` `contains index.html, manifest and service worker` | yes |
| C3 | `tests/dist/build.test.ts` `index.html is pt-BR and titled Simulados Nutri` | yes |
| C4 | `tests/dist/build.test.ts` `manifest is named Simulados Nutri` | yes |
| C5 | `tests/unit/repo.test.ts` `raw PDFs moved to exams/_raw` | no - counts 16 entries, never names them, so a renamed or substituted file passes |
| C6 | `src/schemas/topic.test.ts` `lists exactly the approved slugs per subject` | yes |
| C7 | `src/data/montenegro-profile.test.ts` `matches the PRD table in order` | yes |
| C8 | `src/schemas/question.test.ts` `rejects option counts outside 4 to 5` | yes |
| C9 | `src/schemas/question.test.ts` `rejects an answer index out of range` | yes |
| C10 | `src/schemas/question.test.ts` `rejects unknown format, status and source type` | yes |
| C11 | `src/schemas/question.test.ts` `rejects a variation without source.of` | yes |
| C12 | `src/schemas/question.test.ts` `rejects answer_key on a non-official source` | yes |
| C13 | `src/schemas/question.test.ts` `rejects official status without an official answer key` | yes |
| C14 | `src/schemas/question.test.ts` `rejects each missing required field` | yes - but the `YYYY-MM-DD` part is proved only by a test no check selects, and that one accepts `2026-13-45` (see F2) |
| C15 | `src/schemas/passage.test.ts` `rejects empty content and missing fields` | yes |
| C16 | `src/schemas/profile.test.ts` `rejects min_correct above questions` | yes |
| C17 | `tests/unit/single-source.test.ts` `no zod schema defined outside src/schemas` | no - regex omits `z.array`, `z.nullable`, `z.date`, `z.int`...; it checks no import of src/schemas either |
| C18 | `src/data/bank.test.ts` `loads every question, passage and profile file` | yes |
| C19 | `tests/dist/new-file.test.ts` `new question file is bundled without code change` | yes |
| C20 | `e2e/placeholder.spec.ts` `shows app name and question count` | yes - `getByText('44 questões carregadas')` is a substring match (would also match 144) |
| C21 | `tests/dist/build.test.ts` `bundles nothing from exams or data/sources` | yes |
| C22 | `scripts/validate.test.ts` `exits 0 on a clean fixture bank` | yes |
| C23 | `npm run validate` (lone proof) | yes |
| C24 | `scripts/lib/checks.test.ts` `reports schema failure with file, id and field` | no - only a question failure; the criterion names question, passage, profile and topic entries (topic failure prints `topic #1`, no real id) |
| C25 | `scripts/validate.test.ts` `exits 1 and names the item on a broken fixture bank` | yes |
| C26 | `scripts/lib/checks.test.ts` `reports duplicated id with both files` | yes |
| C27 | `scripts/lib/checks.test.ts` `reports unknown subject-topic pair` | yes |
| C28 | `scripts/lib/checks.test.ts` `reports missing passage` | yes |
| C29 | `scripts/lib/checks.test.ts` `reports original whose family differs from id` | yes |
| C30 | `scripts/lib/checks.test.ts` `reports variation with missing or foreign source.of` | yes |
| C31 | `scripts/lib/checks.test.ts` `reports family with mixed subjects` | yes |
| C32 | `scripts/lib/checks.test.ts` `reports missing image file` | yes - only the missing-file case; `image: ''` and a directory pass the rule (see F1) |
| C33 | `scripts/lib/checks.test.ts` `reports profile subject without topics` | yes |
| C34 | `scripts/lib/coverage.test.ts` `prints six subject rows with eligible, minimum and goal` | yes - but its fixture has no family with two eligible members, so 'families not collapsed' is held by no test (F4) |
| C35 | `scripts/validate.test.ts` `exits 0 when every subject is below its minimum` | yes |
| C36 | `scripts/lib/coverage.test.ts` `lists every topic with eligible and draft counts, zeros included` | yes |
| C37 | `scripts/coverage.test.ts` `prints a row for every topic and every subject` | no - subject rows matched by shape only, values (eligible, min, goal) never asserted; topic rows by `\d+` |
| C38 | `tests/unit/samples.test.ts` `six reviewed generated questions, one per subject` | yes |
| C39 | `tests/unit/repo.test.ts` `shadcn is initialised` | no - file existence only; nothing shows button.tsx is built on Radix |
| C40 | `e2e/placeholder.spec.ts` `shows the Começar button` | no - role+name is satisfied by a plain `<button>`; does not hold that it is the shadcn Button |
| C41 | `scripts/lib/read-bank.test.ts` `reports invalid JSON with the file name` | yes |
| C42 | `scripts/lib/read-bank.test.ts` `reports a file that is not a list` | yes |
| C43 | `scripts/lib/checks.test.ts` `accepts empty passages when none is referenced` | yes |
| C44 | `tests/dist/e2e-mode.test.ts` `e2e mode bundles the fixture bank instead of data` | no - only questions are probed; passages from fixtures and profiles/topics from data/ are not asserted (F3) |
| C45 | `tests/dist/e2e-mode.test.ts` `production build bundles nothing from e2e/fixtures` | yes - questions only, but the single `@bank` alias carries passages too |
| C46 | `tests/unit/e2e-fixture.test.ts` `has one full Montenegro exam of eligible families per component` | yes |
| C47 | `tests/unit/e2e-fixture.test.ts` `has a passage group, a locked question and a two-member family` | yes |
| C48 | `tests/unit/e2e-fixture.test.ts` `has 2 drafts and 1 voided question` | yes |
| C49 | `scripts/validate.test.ts` `passes on the e2e fixture bank` | yes |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| F1: FND-27 accepts `image: ""` and an image that is a directory | own example at HEAD: `image: ""` and `image: "img"` (a directory under `public/`) give no error from `checkBank` because `existsSync(public/<image>)` is true for `public/` and directories; `scripts/lib/checks.ts` image rule | require a non-empty `image` in the schema and test with a file check (`statSync(...).isFile()`); add a case for each to C32's test | 8c7d6b5; C32 `reports missing image file` |
| F2: `updated_at` accepts impossible dates | own example: `2026-13-45` passes `questionSchema` (regex only); FND-12 says ISO date | validate as a real calendar date and reject it in the test C14 selects (the only date test is not selected by any check) | 43d0346, 7a4148b; C14 `rejects each missing required field` |
| F3: C44 does not hold the e2e-mode bank separation beyond questions | `tests/dist/e2e-mode.test.ts` plants markers only in `questions/`; passages from `@bank` and profiles from `/data/profiles` are never asserted, and topics/profiles-from-data is half of FND-34 | plant a marker passage and a marker profile in both banks and assert passage from fixtures, profile from data | e6003a1; C44 `e2e mode bundles the fixture bank instead of data` (topics are not loaded by the app, so the probe covers questions, passages, profiles) |
| F4: coverage 'one count per question, families not collapsed' is unproved | `scripts/fixtures/coverage` has no family with two eligible members (own example gives 2 for a two-member family, so the code is right, but a collapsing mutant would pass C34/C36) | add an eligible variation to the coverage fixture and assert the count | ba6f300; C34 `prints six subject rows with eligible, minimum and goal` and C36 (counts 3, family counted per member) |
| F5: C24 covers only question schema failures | `checks.test.ts` `schema-failure` fixture is a question; passage, profile and topic failures untested; a topic failure prints `topic #1` (topics have no id) | add fixtures for passage, profile and topic failures asserting file and field | 27f07ae; C24 `reports schema failure with file, id and field` |
| F6: C37 asserts shape, not values | `scripts/coverage.test.ts` regex `\d+` for every row | assert the six subject rows' min and goal and that zero topics print `0 eligible, 0 draft` | 43bab2d; C37 `prints a row for every topic and every subject` |
| F7: C17 regex is incomplete and checks no import | `ruleDefinition` in `tests/unit/single-source.test.ts` lacks `z.array`, `z.nullable`, `z.date`, `z.int`, `z.preprocess`; nothing asserts that scripts import from `src/schemas` | extend the regex and assert the imports in `scripts/lib/checks.ts` and `src/data/bank.ts` | 1eaca3f; C17 `no zod schema defined outside src/schemas` |
| F8: C39/C40 do not hold 'shadcn Button on Radix' | C39 only `existsSync`; C40 role+name matches any `<button>` | assert `@radix-ui/react-slot` import in `button.tsx` and a shadcn marker (`data-slot="button"`) on the rendered button | 10cea3e; C39 `shadcn is initialised` and C40 `shows the Começar button` |
| F9: C5 does not name the 16 files; C20 uses a substring match | `repo.test.ts` `toHaveLength(16)`; `placeholder.spec.ts` `getByText('44 questões carregadas')` | assert the 16 names; use `{ exact: true }` | 10cea3e; C5 `raw PDFs moved to exams/_raw` and C20 `shows app name and question count` |
