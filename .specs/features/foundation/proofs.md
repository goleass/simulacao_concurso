# foundation proofs

**HEAD**: 10cea3e
**Tree**: clean
**Shell**: /bin/sh
**Result**: 52 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run unit / ✓ repo > gitignore excludes node_modules, dist and exam PDFs` | pass |
| C2 | `run dist / ✓ dist > contains index.html, manifest and service worker` | pass |
| C3 | `run dist / ✓ dist > index.html is pt-BR and titled Simulados Nutri` | pass |
| C4 | `run dist / ✓ dist > manifest is named Simulados Nutri` | pass |
| C5 | `run unit / ✓ repo > raw PDFs moved to exams/_raw` | pass |
| C6 | `run unit / ✓ topics > lists exactly the approved slugs per subject` | pass |
| C7 | `run unit / ✓ montenegro profile > matches the PRD table in order` | pass |
| C8 | `run unit / ✓ question schema > rejects option counts outside 4 to 5` | pass |
| C9 | `run unit / ✓ question schema > rejects an answer index out of range` | pass |
| C10 | `run unit / ✓ question schema > rejects unknown format, status and source type` | pass |
| C11 | `run unit / ✓ question schema > rejects a variation without source.of` | pass |
| C12 | `run unit / ✓ question schema > rejects answer_key on a non-official source` | pass |
| C13 | `run unit / ✓ question schema > rejects official status without an official answer key` | pass |
| C14 | `run unit / ✓ question schema > rejects each missing required field` | pass |
| C15 | `run unit / ✓ passage schema > rejects empty content and missing fields` | pass |
| C16 | `run unit / ✓ profile schema > rejects min_correct above questions` | pass |
| C17 | `run unit / ✓ single source > no zod schema defined outside src/schemas` | pass |
| C18 | `run unit / ✓ bank > loads every question, passage and profile file` | pass |
| C19 | `run dist / ✓ dist > new question file is bundled without code change` | pass |
| C20 | `run e2e / ✓ placeholder.spec.ts › shows app name and question count` | pass |
| C21 | `run dist / ✓ dist > bundles nothing from exams or data/sources` | pass |
| C22 | `run unit / ✓ validate cli > exits 0 on a clean fixture bank` | pass |
| C23 | `npm run validate` | pass |
| C24 | `run unit / ✓ checks > reports schema failure with file, id and field` | pass |
| C25 | `run unit / ✓ validate cli > exits 1 and names the item on a broken fixture bank` | pass |
| C26 | `run unit / ✓ checks > reports duplicated id with both files` | pass |
| C27 | `run unit / ✓ checks > reports unknown subject-topic pair` | pass |
| C28 | `run unit / ✓ checks > reports missing passage` | pass |
| C29 | `run unit / ✓ checks > reports original whose family differs from id` | pass |
| C30 | `run unit / ✓ checks > reports variation with missing or foreign source.of` | pass |
| C31 | `run unit / ✓ checks > reports family with mixed subjects` | pass |
| C32 | `run unit / ✓ checks > reports missing image file` | pass |
| C33 | `run unit / ✓ checks > reports profile subject without topics` | pass |
| C34 | `run unit / ✓ coverage > prints six subject rows with eligible, minimum and goal` | pass |
| C35 | `run unit / ✓ validate cli > exits 0 when every subject is below its minimum` | pass |
| C36 | `run unit / ✓ coverage > lists every topic with eligible and draft counts, zeros included` | pass |
| C37 | `run unit / ✓ coverage cli > prints a row for every topic and every subject` | pass |
| C38 | `run unit / ✓ samples > six reviewed generated questions, one per subject` | pass |
| C39 | `run unit / ✓ repo > shadcn is initialised` | pass |
| C40 | `run e2e / ✓ placeholder.spec.ts › shows the Começar button` | pass |
| C41 | `run unit / ✓ read bank > reports invalid JSON with the file name` | pass |
| C42 | `run unit / ✓ read bank > reports a file that is not a list` | pass |
| C43 | `run unit / ✓ checks > accepts empty passages when none is referenced` | pass |
| C44 | `run dist / ✓ dist > e2e mode bundles the fixture bank instead of data` | pass |
| C45 | `run dist / ✓ dist > production build bundles nothing from e2e/fixtures` | pass |
| C46 | `run unit / ✓ e2e fixture > has one full Montenegro exam of eligible families per component` | pass |
| C47 | `run unit / ✓ e2e fixture > has a passage group, a locked question and a two-member family` | pass |
| C48 | `run unit / ✓ e2e fixture > has 2 drafts and 1 voided question` | pass |
| C49 | `run unit / ✓ validate cli > passes on the e2e fixture bank` | pass |
| Build | `test ! -f package.json // npm run build` | pass |
| Build | `test ! -f package.json // npm run lint` | pass |
| Build | `test ! -f package.json // npm run validate` | pass |

## Output

`Run unit` - exit 0

```
 ✓ scripts/lib/read-bank.test.ts > read bank > reports invalid JSON with the file name 4ms
 ✓ scripts/lib/read-bank.test.ts > read bank > reports a file that is not a list 1ms
 ✓ tests/unit/single-source.test.ts > single source > no zod schema defined outside src/schemas 5ms
 ✓ src/schemas/passage.test.ts > passage schema > accepts a valid passage 4ms
 ✓ src/schemas/passage.test.ts > passage schema > rejects empty content and missing fields 1ms
 ✓ src/data/bank.test.ts > bank > loads every question, passage and profile file 4ms

 Test Files  16 passed (16)
      Tests  51 passed (51)
   Start at  23:27:03
   Duration  14.19s (environment 65%, tests 15%, setup 11%, import 8%, transform 1%, worker 1%)

Environment  jsdom was created 16 times · 8.01s total, 65% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments
```

`Run dist` - exit 0

```
 ✓ tests/dist/e2e-mode.test.ts > dist > e2e mode bundles the fixture bank instead of data 2254ms
 ✓ tests/dist/e2e-mode.test.ts > dist > production build bundles nothing from e2e/fixtures 2224ms
 ✓ tests/dist/new-file.test.ts > dist > new question file is bundled without code change 2207ms
 ✓ tests/dist/build.test.ts > dist > contains index.html, manifest and service worker 2ms
 ✓ tests/dist/build.test.ts > dist > index.html is pt-BR and titled Simulados Nutri 1ms
 ✓ tests/dist/build.test.ts > dist > manifest is named Simulados Nutri 0ms
 ✓ tests/dist/build.test.ts > dist > bundles nothing from exams or data/sources 1ms

 Test Files  3 passed (3)
      Tests  7 passed (7)
   Start at  23:27:23
   Duration  8.95s (tests 78%, environment 18%, setup 3%)

    Isolate  3 workers spawned · ~640ms startup each (spawn + environment, per file)
             at least ~1.28s faster with isolate: false — reuses workers across files instead of one per file
```

`Run e2e` - exit 0

```
Running 2 tests using 1 worker

  ✓  1 [mobile] › e2e/placeholder.spec.ts:3:1 › shows the Começar button (243ms)
  ✓  2 [mobile] › e2e/placeholder.spec.ts:20:1 › shows app name and question count (174ms)

  2 passed (5.0s)
```

`npm run validate` - exit 0

```
> simulado-concurso@0.0.0 validate
> tsx scripts/validate.ts

specific_knowledge: 1 eligible (min 60, goal 150)
specific_law: 1 eligible (min 40, goal 80)
portuguese: 1 eligible (min 20, goal 40)
logical_reasoning: 1 eligible (min 15, goal 30)
computing: 1 eligible (min 15, goal 30)
municipal_law_montenegro: 1 eligible (min 15, goal 30)
```
