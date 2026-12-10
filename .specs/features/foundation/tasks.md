# Foundation Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: none - stack fixed by the PRD "Stack e arquitetura" table and `.specs/STATE.md` AD-001, AD-004, AD-005
**Status**: Approved
**Approved**: 2026-12-09 - user: "aprovado, pode começar pela foundation"
**Build**: `test ! -f package.json || npm run build`; `test ! -f package.json || npm run lint`; `test ! -f package.json || npm run validate`
**Run unit**: `npx vitest run src scripts tests/unit --reporter=verbose`
**Run dist**: `npm run build && npx vitest run tests/dist --reporter=verbose`
**Run e2e**: `npx playwright test e2e/placeholder.spec.ts --reporter=list`

> **Greenfield note on `**Build**`.** The repo has no `package.json` before T2, so `validate_tasks.py --execute` would find `npm run build` red before any change. Each Build command is guarded by `test ! -f package.json ||`: it is skipped only while no project exists, and it runs in full as soon as T2 creates `package.json`. From T2 on, and at `check_proofs.py` time, the gate is the real `npm run build` (`tsc -b && vite build`), `npm run lint` and `npm run validate`, with no weakening.

---

## Test Coverage Matrix

> Generated from project guidelines and spec - confirm before Execute. Guidelines found: `CLAUDE.md` (Playwright check for UI work), `.specs/STATE.md` AD-005 (test stack). No existing tests - strong defaults applied.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Zod schemas (`src/schemas/`) | unit | One valid fixture per schema, one rejected fixture per rule FND-07..FND-13 | `src/schemas/*.test.ts` | `npx vitest run src/schemas --reporter=verbose` |
| Data files (`data/*.json`) and loader (`src/data/`) | unit | Exact content of topics and profile; loader counts every file | `src/data/*.test.ts`, `tests/unit/*.test.ts` | `npx vitest run src/data tests/unit --reporter=verbose` |
| Validator and coverage libs and CLIs (`scripts/`) | unit | Every rule FND-19..FND-31 and every edge case, one fixture bank each, message and exit code asserted | `scripts/**/*.test.ts`, fixtures in `scripts/fixtures/<case>/` | `npx vitest run scripts --reporter=verbose` |
| React components (`src/App.tsx`) | unit | Renders the pt-BR text and the shadcn Button | `src/**/*.test.tsx` | `npx vitest run src --reporter=verbose` |
| Built output (`dist/`) | integration | Files, `lang`, title, manifest name, nothing from `exams/` or `data/sources/` bundled, new data file picked up | `tests/dist/*.test.ts` | `npm run build && npx vitest run tests/dist --reporter=verbose` |
| Placeholder page in a browser | e2e | Text and count visible at 390×844, no console errors | `e2e/*.spec.ts` | `npx playwright test e2e/placeholder.spec.ts --reporter=list` |
| Tooling config (Vite, Tailwind, ESLint, Playwright, shadcn) | none | build gate only (`tests/unit/repo.test.ts` asserts the files exist) | - | build gate only |

## Gate Check Commands

> Generated from the AD-005 stack - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npx vitest run --reporter=verbose` |
| Full | After tasks with dist or e2e tests | `npx vitest run --reporter=verbose && npm run build && npx playwright test --reporter=list` |
| Build | After phase completion or config-only tasks | `npm run build && npm run lint && npx vitest run && npx playwright test --reporter=list` (plus `npm run validate` from T19 on) |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Project and tooling

Repo, scaffold and every test runner later features rely on.

```
T1 → T2 → T3 → T4 → T5 → T6
```

### Phase 2: Data contracts

Schemas, taxonomy and profile.

```
T7 → T8 → T9 → T10 → T11
```

### Phase 3: Loading and the e2e bank

Loader, e2e build mode, fixture bank and the placeholder count.

```
T12 → T13 → T14 → T15
```

### Phase 4: Validator, coverage and samples

```
T16 → T17 → T18 → T19 → T20 → T21
```

---

## Task Breakdown

### T1: Initialise git and organise the raw PDFs

**What**: `git init`, write `.gitignore` (`node_modules/`, `dist/`, `dist-e2e/`, `exams/**/*.pdf`, `test-results/`, `playwright-report/`), move every file from `docs/_raw/` to `exams/_raw/` keeping names, remove `docs/_raw/`.
**Where**: `.gitignore`
**Depends on**: None
**Reuses**: -
**Requirement**: FND-01, FND-04

**Done when**:

- [x] `git rev-parse --is-inside-work-tree` prints `true`
- [x] `ls exams/_raw | wc -l` prints 16 and `docs/_raw` does not exist
- [x] The commit holds `.gitignore`, `CLAUDE.md`, `docs/`, `.specs/` and no PDF

**Tests**: none - config only; asserted by `tests/unit/repo.test.ts` in T3
**Gate**: build (the guarded Build line; no `package.json` yet)

**Commit**: `Initialise repository and move raw exam PDFs`

---

### T2: Scaffold Vite + React + TypeScript + Tailwind + ESLint

**What**: Create the Vite React-TS project in the repo root with Tailwind CSS, ESLint, `npm run build` = `tsc -b && vite build`, `npm run lint` = `eslint .`, `index.html` with `lang="pt-BR"` and `<title>Simulados Nutri</title>`, and a `src/App.tsx` that shows "Simulados Nutri".
**Where**: `package.json`
**Depends on**: T1
**Reuses**: `npm create vite@latest` react-ts template
**Requirement**: FND-02, FND-03

**Done when**:

- [x] `npm install && npm run build` exits 0
- [x] `npm run lint` exits 0
- [x] Every visible string is pt-BR

**Tests**: none - scaffold config; dist assertions land in T4
**Gate**: build

**Commit**: `Scaffold Vite React TypeScript app with Tailwind`

---

### T3: Configure Vitest with Testing Library, jsdom and fake-indexeddb

**What**: Add `vitest.config.ts` (jsdom environment, setup file loading `@testing-library/jest-dom` and `fake-indexeddb/auto`, include `src/**/*.test.{ts,tsx}`, `scripts/**/*.test.ts`, `tests/**/*.test.ts`), `npm test` = `vitest run`, and `tests/unit/repo.test.ts`.
**Where**: `vitest.config.ts`
**Depends on**: T2
**Reuses**: -
**Requirement**: FND-01, FND-04

**Done when**:

- [x] `tests/unit/repo.test.ts` has `describe("repo")` with tests `gitignore excludes node_modules, dist and exam PDFs` and `raw PDFs moved to exams/_raw` (16 files, `docs/_raw` absent)
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 2 tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Configure Vitest with jsdom and fake-indexeddb`

---

### T4: Add vite-plugin-pwa with the pt-BR manifest

**What**: Configure `vite-plugin-pwa` (`registerType: "prompt"`, manifest `name` and `short_name` "Simulados Nutri", `lang` "pt-BR", theme colours, 192 and 512 px icons, Workbox precache of the built assets) and write `tests/dist/build.test.ts`.
**Where**: `vite.config.ts`
**Depends on**: T3
**Reuses**: -
**Requirement**: FND-02, FND-03, FND-18

**Done when**:

- [x] `tests/dist/build.test.ts` has `describe("dist")` with `contains index.html, manifest and service worker`, `index.html is pt-BR and titled Simulados Nutri`, `manifest is named Simulados Nutri` and `bundles nothing from exams or data/sources`
- [x] Gate check passes: `npm run build && npx vitest run tests/dist --reporter=verbose`
- [x] Test count: 4 tests pass

**Tests**: integration
**Gate**: full

**Commit**: `Add PWA manifest and service worker`

---

### T5: Initialise shadcn/ui with the Button component

**What**: Run the shadcn CLI init (`components.json`, `@/` path alias, `src/lib/utils.ts` with `cn`, CSS variables in `src/index.css`), add the `button` component, render `<Button>Começar</Button>` on the placeholder page, and add `src/App.test.tsx`; extend `tests/unit/repo.test.ts`.
**Where**: `src/App.tsx`
**Depends on**: T4
**Reuses**: shadcn CLI (AD-004)
**Requirement**: FND-33

**Done when**:

- [x] `src/App.test.tsx` has `describe("App")` with `renders the Começar button`
- [x] `tests/unit/repo.test.ts` adds `shadcn is initialised` (`components.json`, `src/components/ui/button.tsx`, `cn` exported from `src/lib/utils.ts`)
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Initialise shadcn/ui with Button`

---

### T6: Configure Playwright with a preview web server

**What**: Add `@playwright/test`, `playwright.config.ts` (`webServer` runs `npm run build && npx vite preview --port 4173`, `baseURL` `http://localhost:4173`, one project at 390×844 Chromium) and `e2e/placeholder.spec.ts` with `shows the Começar button`, failing on any console error.
**Where**: `playwright.config.ts`
**Depends on**: T5
**Reuses**: -
**Requirement**: FND-33

**Done when**:

- [x] `npx playwright install chromium` done
- [x] Gate check passes: `npx vitest run --reporter=verbose && npm run build && npx playwright test --reporter=list`
- [x] Test count: 1 e2e test passes

**Tests**: e2e
**Gate**: build

**Commit**: `Configure Playwright end-to-end tests`

---

### T7: Write the question schema

**What**: `src/schemas/question.ts` exporting `questionSchema`, `Question`, `subjectIds`, `formats`, `statuses`, `sourceTypes`, `answerKeys` with every rule of FND-07..FND-12.
**Where**: `src/schemas/question.ts`
**Depends on**: None within the phase - Phase 1 complete
**Reuses**: AD-001 name map
**Requirement**: FND-07, FND-08, FND-09, FND-10, FND-11, FND-12

**Done when**:

- [x] `src/schemas/question.test.ts` has `describe("question schema")` with `accepts a valid question`, `rejects option counts outside 4 to 5`, `rejects an empty option`, `rejects an answer index out of range`, `rejects unknown format, status and source type`, `rejects a variation without source.of`, `rejects answer_key on a non-official source`, `rejects official status without an official answer key`, `rejects each missing required field`, `rejects a malformed updated_at`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 10 new tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Add question schema`

---

### T8: Write the passage schema

**What**: `src/schemas/passage.ts` exporting `passageSchema` and `Passage` (FND-13 first half).
**Where**: `src/schemas/passage.ts`
**Depends on**: T7
**Reuses**: -
**Requirement**: FND-13

**Done when**:

- [x] `src/schemas/passage.test.ts` has `describe("passage schema")` with `accepts a valid passage` and `rejects empty content and missing fields`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 2 new tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Add passage schema`

---

### T9: Write the profile schema

**What**: `src/schemas/profile.ts` exporting `profileSchema` and `Profile` (FND-13 second half, `min_correct` ≤ `questions`).
**Where**: `src/schemas/profile.ts`
**Depends on**: T8
**Reuses**: `subjectIds` from T7
**Requirement**: FND-13

**Done when**:

- [x] `src/schemas/profile.test.ts` has `describe("profile schema")` with `accepts a valid profile`, `rejects an empty components list` and `rejects min_correct above questions`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 3 new tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Add profile schema`

---

### T10: Write the topic schema and data/topics.json

**What**: `src/schemas/topic.ts` exporting `topicSchema` and `topicListSchema`; `data/topics.json` with exactly the FND-05 slugs and pt-BR names from the PRD topic table.
**Where**: `data/topics.json`
**Depends on**: T9
**Reuses**: `subjectIds` from T7
**Requirement**: FND-05

**Done when**:

- [x] `src/schemas/topic.test.ts` has `describe("topics")` with `lists exactly the approved slugs per subject` and `every name is non-empty`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 2 new tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Add topic taxonomy`

---

### T11: Write the Montenegro profile

**What**: `data/profiles/montenegro-2026-nutritionist.json` per FND-06.
**Where**: `data/profiles/montenegro-2026-nutritionist.json`
**Depends on**: T10
**Reuses**: `profileSchema` from T9
**Requirement**: FND-06

**Done when**:

- [x] `src/data/montenegro-profile.test.ts` has `describe("montenegro profile")` with `matches the PRD table in order` (ids, counts, points, minimums, names, duration 210, min total 40, max points sum 80)
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 1 new test passes

**Tests**: unit
**Gate**: quick

**Commit**: `Add Montenegro 2026 nutritionist profile`

---

### T12: Write the bank loader

**What**: `src/data/bank.ts` loading `@bank/questions/*.json`, `@bank/passages/*.json` and `data/profiles/*.json` with `import.meta.glob(..., { eager: true })` (`@bank` is a Vite/Vitest alias that points at `data/` by default), parsing with the schemas and exporting `questions`, `passages`, `profiles` Add an empty `data/questions/.gitkeep` and `data/passages/.gitkeep` so the globs resolve before T21.
**Where**: `src/data/bank.ts`
**Depends on**: None within the phase - Phase 2 complete
**Reuses**: schemas from T7–T9
**Requirement**: FND-15

**Done when**:

- [x] `src/data/bank.test.ts` has `describe("bank")` with `loads every question, passage and profile file` (counts equal the files on disk read with `fs`)
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 1 new test passes

**Tests**: unit
**Gate**: quick

**Commit**: `Load question bank with import.meta.glob`

---

### T13: Switch the bank to the e2e fixtures in `--mode e2e`

**What**: In `vite.config.ts` point the `@bank` alias at `e2e/fixtures/data/` when `mode === "e2e"` (and `build.outDir` to `dist-e2e/`), keep `data/` otherwise; change the Playwright `webServer` command to `npx vite build --mode e2e && npx vite preview --outDir dist-e2e --port 4173`; add `dist-e2e/` to `.gitignore`; add `tests/dist/e2e-mode.test.ts`.
**Where**: `vite.config.ts`, `playwright.config.ts`
**Depends on**: T12
**Reuses**: `@bank` alias from T12
**Requirement**: FND-34

**Done when**:

- [x] `tests/dist/e2e-mode.test.ts` has `describe("dist")` with `e2e mode bundles the fixture bank instead of data` (builds `--mode e2e` into a temp outDir with a temporary fixture question; its id is in the bundle and no `samples.json` id is) and `production build bundles nothing from e2e/fixtures`
- [x] Gate check passes: `npm run build && npx vitest run tests/dist --reporter=verbose`
- [x] Test count: 2 new dist tests pass

**Tests**: integration
**Gate**: full

**Commit**: `Load e2e fixture bank in e2e build mode`

---

### T14: Write the e2e fixture bank

**What**: `e2e/fixtures/data/questions/bank.json` with one full Montenegro exam of eligible questions: 5/5/10/5/5/10 families per component (portuguese, municipal_law_montenegro, specific_law, computing, logical_reasoning, specific_knowledge), one extra eligible variation in a `specific_knowledge` family (41 eligible), two `portuguese` questions sharing `passage_id` `e2e-passage-1`, one `lock_options: true` question, plus 2 `draft` and 1 `voided` (44 total); `e2e/fixtures/data/passages/bank.json` with `e2e-passage-1`. Ids prefixed `e2e-`, pt-BR text, known answers documented in each `explanation`.
**Where**: `e2e/fixtures/data/questions/bank.json`
**Depends on**: T13
**Reuses**: schemas from T7–T8, `data/topics.json`
**Requirement**: FND-35

**Done when**:

- [x] `tests/unit/e2e-fixture.test.ts` has `describe("e2e fixture")` with `has one full Montenegro exam of eligible families per component`, `has a passage group, a locked question and a two-member family` and `has 2 drafts and 1 voided question`, each item parsed by the schemas
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 3 new tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Add deterministic e2e fixture bank`

---

### T15: Show the loaded question count on the placeholder page

**What**: `src/App.tsx` shows "Simulados Nutri" and "<n> questões carregadas" from `bank.questions.length`; extend `e2e/placeholder.spec.ts`; add `tests/dist/new-file.test.ts`.
**Where**: `src/App.tsx`
**Depends on**: T14
**Reuses**: `bank` from T12, `Button` from T5
**Requirement**: FND-16, FND-17

**Done when**:

- [x] `e2e/placeholder.spec.ts` adds `shows app name and question count` ("44 questões carregadas" from the e2e fixture bank)
- [x] `tests/dist/new-file.test.ts` has `describe("dist")` with `new question file is bundled without code change` (writes a temporary valid file in `data/questions/`, runs `vite build` into a temp outDir, finds its id in the bundle, removes the file in `finally`)
- [x] Gate check passes: `npx vitest run --reporter=verbose && npm run build && npx playwright test --reporter=list`
- [x] Test count: 1 new e2e test, 1 new dist test pass

**Tests**: e2e
**Gate**: build

**Commit**: `Show loaded question count on placeholder page`

---

### T16: Write the bank reader for scripts

**What**: `scripts/lib/read-bank.ts` reading a root dir's `data/` with `fs`, returning items with their file names plus parse errors (invalid JSON, a file that is not a list); add `tests/unit/single-source.test.ts`.
**Where**: `scripts/lib/read-bank.ts`
**Depends on**: None within the phase - Phase 3 complete
**Reuses**: schemas from `src/schemas/` (FND-14)
**Requirement**: FND-14, FND-20

**Done when**:

- [x] `scripts/lib/read-bank.test.ts` has `describe("read bank")` with `reports invalid JSON with the file name` and `reports a file that is not a list`
- [x] `tests/unit/single-source.test.ts` has `describe("single source")` with `no zod schema defined outside src/schemas`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 3 new tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Add bank reader for scripts`

---

### T17: Write the validator rules

**What**: `scripts/lib/checks.ts` exporting `checkBank(bank)` returning `{ errors: string[] }` for FND-20..FND-28, each message naming file, id and field or pair; one fixture bank per rule under `scripts/fixtures/<rule>/`.
**Where**: `scripts/lib/checks.ts`
**Depends on**: T16
**Reuses**: `readBank` from T16
**Requirement**: FND-20, FND-21, FND-22, FND-23, FND-24, FND-25, FND-26, FND-27, FND-28

**Done when**:

- [x] `scripts/lib/checks.test.ts` has `describe("checks")` with `reports schema failure with file, id and field`, `reports duplicated id with both files`, `reports unknown subject-topic pair`, `reports missing passage`, `reports original whose family differs from id`, `reports variation with missing or foreign source.of`, `reports family with mixed subjects`, `reports missing image file`, `reports profile subject without topics`, `accepts empty passages when none is referenced`, `accepts a clean bank`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 11 new tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Add question bank validation rules`

---

### T18: Write the coverage report

**What**: `scripts/lib/coverage.ts` exporting `subjectCoverage(bank)` (eligible vs the FND-29 minimum/goal table) and `topicCoverage(bank)` (eligible and draft per topic, zeros included), plus a text formatter.
**Where**: `scripts/lib/coverage.ts`
**Depends on**: T17
**Reuses**: `readBank` from T16
**Requirement**: FND-29, FND-31

**Done when**:

- [x] `scripts/lib/coverage.test.ts` has `describe("coverage")` with `prints six subject rows with eligible, minimum and goal`, `counts only official and reviewed as eligible` and `lists every topic with eligible and draft counts, zeros included`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 3 new tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Add coverage report`

---

### T19: Write the validate CLI

**What**: `scripts/validate.ts` (`--root <dir>`, default repo root; `--bank <dir>` reads questions and passages from `<dir>/questions` and `<dir>/passages` while topics, profiles and `public/` stay under the root) runs `readBank` + `checkBank`, prints errors, then the subject coverage, exits 1 on any error and 0 otherwise; `npm run validate` = `tsx scripts/validate.ts`.
**Where**: `scripts/validate.ts`
**Depends on**: T18
**Reuses**: T16–T18
**Requirement**: FND-19, FND-20, FND-30, FND-35

**Done when**:

- [x] `scripts/validate.test.ts` has `describe("validate cli")` with `exits 0 on a clean fixture bank`, `exits 1 and names the item on a broken fixture bank`, `exits 0 when every subject is below its minimum` and `passes on the e2e fixture bank`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 new tests pass

**Tests**: unit
**Gate**: quick

**Commit**: `Add npm run validate`

---

### T20: Write the coverage CLI

**What**: `scripts/coverage.ts` (`--root <dir>`) prints topic and subject coverage; `npm run coverage` = `tsx scripts/coverage.ts`.
**Where**: `scripts/coverage.ts`
**Depends on**: T19
**Reuses**: `scripts/lib/coverage.ts`
**Requirement**: FND-31

**Done when**:

- [x] `scripts/coverage.test.ts` has `describe("coverage cli")` with `prints a row for every topic and every subject`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 1 new test passes

**Tests**: unit
**Gate**: quick

**Commit**: `Add npm run coverage`

---

### T21: Write the six sample questions

**What**: `data/questions/samples.json` with 6 questions, one per subject, in FUNDATEC style, `status` `reviewed`, `source.type` `generated`, at least one `references` entry each, pt-BR text; remove `data/questions/.gitkeep`.
**Where**: `data/questions/samples.json`
**Depends on**: T20
**Reuses**: PRD question example, `topics.json`
**Requirement**: FND-32, FND-19

**Done when**:

- [x] `tests/unit/samples.test.ts` has `describe("samples")` with `six reviewed generated questions, one per subject`
- [x] `npm run validate` exits 0 and prints six subject rows
- [x] Gate check passes: `npm run build && npm run lint && npm run validate && npx vitest run && npx playwright test --reporter=list`
- [x] Test count: 1 new test passes

**Tests**: unit
**Gate**: build

**Commit**: `Add six sample questions`

---

## Checks

**C1** - The repo is a git repository whose `.gitignore` excludes `node_modules/`, `dist/` and `exams/**/*.pdf` (FND-01, AC 1)
Proof: run unit | ✓ repo > gitignore excludes node_modules, dist and exam PDFs

**C2** - After `npm install`, `npm run build` exits 0 and `dist/` has `index.html`, a manifest and a service worker (FND-02, AC 2)
Proof: run dist | ✓ dist > contains index.html, manifest and service worker

**C3** - Built `index.html` has `lang="pt-BR"` and title "Simulados Nutri" (FND-03, AC 3)
Proof: run dist | ✓ dist > index.html is pt-BR and titled Simulados Nutri

**C4** - The manifest is named "Simulados Nutri" (FND-03, AC 3)
Proof: run dist | ✓ dist > manifest is named Simulados Nutri

**C5** - All 16 PDFs are in `exams/_raw/` with their names and `docs/_raw/` is gone (FND-04, AC 4)
Proof: run unit | ✓ repo > raw PDFs moved to exams/_raw

**C6** - `data/topics.json` lists exactly the FND-05 slugs per subject (FND-05, AC 1)
Proof: run unit | ✓ topics > lists exactly the approved slugs per subject

**C7** - The Montenegro profile matches the PRD table, in order, duration 210, minimum 40 (FND-06, AC 2)
Proof: run unit | ✓ montenegro profile > matches the PRD table in order

**C8** - The question schema rejects option counts outside 4–5 (FND-07, AC 3)
Proof: run unit | ✓ question schema > rejects option counts outside 4 to 5

**C9** - The question schema rejects an `answer` outside `0..options.length-1` (FND-07, AC 3)
Proof: run unit | ✓ question schema > rejects an answer index out of range

**C10** - The question schema rejects unknown `format`, `status` and `source.type` values (FND-08, AC 4)
Proof: run unit | ✓ question schema > rejects unknown format, status and source type

**C11** - A variation without `source.of` is rejected (FND-09, AC 5)
Proof: run unit | ✓ question schema > rejects a variation without source.of

**C12** - `source.answer_key` on a non-official source is rejected (FND-10, AC 6)
Proof: run unit | ✓ question schema > rejects answer_key on a non-official source

**C13** - `status: official` without an official `final`/`preliminary` key is rejected (FND-11, AC 7)
Proof: run unit | ✓ question schema > rejects official status without an official answer key

**C14** - Each required question field, when missing, is rejected (FND-12, AC 8)
Proof: run unit | ✓ question schema > rejects each missing required field

**C15** - The passage schema rejects empty `content` and missing fields (FND-13, AC 9)
Proof: run unit | ✓ passage schema > rejects empty content and missing fields

**C16** - The profile schema rejects `min_correct` above `questions` (FND-13, AC 9)
Proof: run unit | ✓ profile schema > rejects min_correct above questions

**C17** - No Zod schema is defined outside `src/schemas/` (FND-14, AC 10)
Proof: run unit | ✓ single source > no zod schema defined outside src/schemas

**C18** - The loader exposes every question, passage and profile file (FND-15, AC 1)
Proof: run unit | ✓ bank > loads every question, passage and profile file

**C19** - A new file in `data/questions/` is bundled with no change to `src/` (FND-16, AC 2)
Proof: run dist | ✓ dist > new question file is bundled without code change

**C20** - The placeholder page shows "Simulados Nutri" and "<n> questões carregadas" (44 with the e2e bank) (FND-17, AC 3)
Proof: run e2e | ✓ placeholder.spec.ts › shows app name and question count

**C21** - Nothing under `exams/` or `data/sources/` is bundled into `dist/` (FND-18, AC 4)
Proof: run dist | ✓ dist > bundles nothing from exams or data/sources

**C22** - `npm run validate` exits 0 on a clean bank (FND-19, AC 1)
Proof: run unit | ✓ validate cli > exits 0 on a clean fixture bank

**C23** - `npm run validate` exits 0 on the repo's own data (FND-19, AC 1)
Proof: `npm run validate`

**C24** - A schema failure is printed with file, id and field (FND-20, AC 2)
Proof: run unit | ✓ checks > reports schema failure with file, id and field

**C25** - A broken bank makes `npm run validate` exit 1 naming the item (FND-20, AC 2)
Proof: run unit | ✓ validate cli > exits 1 and names the item on a broken fixture bank

**C26** - A duplicated id is reported with both files (FND-21, AC 3)
Proof: run unit | ✓ checks > reports duplicated id with both files

**C27** - An unknown `(subject, topic)` pair is reported (FND-22, AC 4)
Proof: run unit | ✓ checks > reports unknown subject-topic pair

**C28** - A `passage_id` naming no passage is reported (FND-23, AC 5)
Proof: run unit | ✓ checks > reports missing passage

**C29** - A non-variation whose `family` differs from its `id` is reported (FND-24, AC 6)
Proof: run unit | ✓ checks > reports original whose family differs from id

**C30** - A variation whose `source.of` is missing or in another family is reported (FND-25, AC 7)
Proof: run unit | ✓ checks > reports variation with missing or foreign source.of

**C31** - A family with mixed subjects is reported (FND-26, AC 8)
Proof: run unit | ✓ checks > reports family with mixed subjects

**C32** - An `image` with no file under `public/` is reported (FND-27, AC 9)
Proof: run unit | ✓ checks > reports missing image file

**C33** - A profile subject without topics is reported (FND-28, AC 10)
Proof: run unit | ✓ checks > reports profile subject without topics

**C34** - Validate prints six subject rows with eligible, minimum and goal from the FND-29 table (FND-29, AC 11)
Proof: run unit | ✓ coverage > prints six subject rows with eligible, minimum and goal

**C35** - Being below a minimum does not change the exit code (FND-30, AC 12)
Proof: run unit | ✓ validate cli > exits 0 when every subject is below its minimum

**C36** - `npm run coverage` prints every topic, zeros included, with eligible and draft counts (FND-31, AC 13)
Proof: run unit | ✓ coverage > lists every topic with eligible and draft counts, zeros included

**C37** - `npm run coverage` prints a row for every topic and every subject (FND-31, AC 13)
Proof: run unit | ✓ coverage cli > prints a row for every topic and every subject

**C38** - `samples.json` holds 6 reviewed, generated questions, one per subject, each with a reference (FND-32, AC 14)
Proof: run unit | ✓ samples > six reviewed generated questions, one per subject

**C39** - shadcn/ui is initialised: `components.json`, `src/components/ui/button.tsx`, `cn` (FND-33, AC 5)
Proof: run unit | ✓ repo > shadcn is initialised

**C40** - The placeholder page renders a shadcn Button labelled "Começar" (FND-33, AC 5)
Proof: run e2e | ✓ placeholder.spec.ts › shows the Começar button

**C41** - A question file that is not valid JSON is reported by name with the parse error (Edge case 1)
Proof: run unit | ✓ read bank > reports invalid JSON with the file name

**C42** - A question file that is an object, not a list, is reported (Edge case 2)
Proof: run unit | ✓ read bank > reports a file that is not a list

**C43** - Empty `data/passages/` passes when no question references a passage (Edge case 3)
Proof: run unit | ✓ checks > accepts empty passages when none is referenced

**C44** - A `--mode e2e` build loads questions and passages from `e2e/fixtures/data/` instead of `data/` (FND-34, AC 5)
Proof: run dist | ✓ dist > e2e mode bundles the fixture bank instead of data

**C45** - A production build bundles nothing from `e2e/fixtures/` (FND-34, AC 5)
Proof: run dist | ✓ dist > production build bundles nothing from e2e/fixtures

**C46** - The fixture bank has 5/5/10/5/5/10 eligible families in profile order (FND-35, AC 6)
Proof: run unit | ✓ e2e fixture > has one full Montenegro exam of eligible families per component

**C47** - The fixture bank has a 2-question passage group, a locked question and a two-member family (FND-35, AC 6)
Proof: run unit | ✓ e2e fixture > has a passage group, a locked question and a two-member family

**C48** - The fixture bank has 2 drafts and 1 voided question (FND-35, AC 6)
Proof: run unit | ✓ e2e fixture > has 2 drafts and 1 voided question

**C49** - `npm run validate -- --bank e2e/fixtures/data` exits 0 (FND-35, AC 6)
Proof: run unit | ✓ validate cli > passes on the e2e fixture bank

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** none
**Dispatched:** batches 1–3 returned (HEAD 8b41c79); Verifier dispatched 2026-12-09 at HEAD (no capture cited, so no screens sub-agent)
**Walked:** placeholder page at 390x844 on the e2e build (`npm run build -- --mode e2e` then preview): heading "Simulados Nutri", "44 questões carregadas", button "Começar", all pt-BR, no console errors. No capture binds this feature.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4

Phase 1:  T1 → T2 → T3 → T4 → T5 → T6
Phase 2:  T7 → T8 → T9 → T10 → T11
Phase 3:  T12 → T13 → T14 → T15
Phase 4:  T16 → T17 → T18 → T19 → T20 → T21
```

Execution is strictly sequential. 21 tasks pack into 3 batches of whole phases (Phase 1 = 6; Phases 2+3 = 9; Phase 4 = 6).
