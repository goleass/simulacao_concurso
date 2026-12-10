# Foundation Specification

**Approved**: 2026-12-09 - user: "aprovado, deixe tudo para eu rodar em uma nova sessão zerada de contexto"

## Problem Statement

Every other feature (engine, screens, content pipeline) needs the same ground: a buildable PWA project, one set of Zod schemas shared by the app and the validator, the Montenegro exam profile, the topic taxonomy, and a validator that keeps the question bank honest. Without it, app and content work cannot run in parallel (PRD task T0).

## Goals

- [ ] `npm run validate` and `npm run build` both exit 0 on a fresh clone with the 6 sample questions.
- [ ] A new file dropped in `data/questions/` is loaded by the app and checked by the validator with no code change.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Assembly, shuffling and scoring | `engine` feature (AD-002) |
| Any real screen, IndexedDB, routing beyond a placeholder | `take-exam` and later features |
| `scripts/apply-reviews.ts` | `study` feature (AD-002) |
| Importing real exams, variations, gap filling (PRD C1–C6) | content operations run after this feature (AD-002) |
| Service-worker update prompt, offline verification, Vercel config | `polish` feature |
| Remote git repository, push, deploy | needs explicit go-ahead (AD-003) |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Identifier language | English keys, enums, paths and scripts per the AD-001 map; content and UI in pt-BR | CLAUDE.md rule; user chose "Tudo em inglês" | y - user 2026-12-09 |
| Feature split | This spec covers only the `foundation` row of AD-002 | User chose "Uma spec por fatia" | y - user 2026-12-09 |
| UI components | shadcn/ui (Radix primitives + Tailwind) for every screen; components copied into `src/components/ui/` | User: "para o front pode usar radix shadc para estilizar bacana" (AD-004) | y - user 2026-12-09 |
| Pace | Build the whole PRD fast with sub-agents | User: "pode fazer tudo e usar os subagents, vamos fazer um mvp bem rápido" | y - user 2026-12-09 |
| Repo root | The current folder `simulado_concurso/` is the repo root (PRD shows `simulado-nutri/`) | The project already lives here | y - defaults approved with the spec 2026-12-09 |
| Exam PDFs in git | `exams/**/*.pdf` is git-ignored; `exams/index.json` is tracked | PDFs are large binaries and not part of the build | y - defaults approved with the spec 2026-12-09 |
| Status vs source consistency | `status: official` requires `source.type: official` and `source.answer_key` of `final` or `preliminary`; `answer_key: inferred` forces `status` `draft`, `reviewed` or `voided` | PRD: "oficial (gabarito oficial)"; an inferred key is not an official one | y - defaults approved with the spec 2026-12-09 |
| Image field | `image` is `null` or a path relative to `public/`; the validator fails when the file does not exist | PRD gives no format; a broken image is a data error | y - defaults approved with the spec 2026-12-09 |
| Date format | `updated_at` is an ISO date `YYYY-MM-DD` | Matches the PRD example | y - defaults approved with the spec 2026-12-09 |
| Topic slugs | The English slugs listed under FND-05 | AD-001 requires English snake_case; acronyms kept | y - defaults approved with the spec 2026-12-09 |
| Coverage counting | "Eligible" = status `official` or `reviewed`, one count per question (families not collapsed) | PRD volume targets say "questões aptas para simulado" | y - defaults approved with the spec 2026-12-09 |
| Placeholder page | Title and PWA name "Simulados Nutri"; the page shows "Simulados Nutri" and the number of questions loaded | Proves data loading and pt-BR text before real screens exist | y - defaults approved with the spec 2026-12-09 |
| E2E fixture bank | A fixed bank under `e2e/fixtures/data/` used by every Playwright suite via `--mode e2e`; `validate` gains `--bank <dir>` (questions and passages from `<dir>`, topics, profiles and `public/` from the repo) | Test infrastructure for `take-exam`, `results` and `study` e2e suites; the real bank changes as content grows | y - test infra for later slices, 2026-12-09 |
| Validator runtime | TypeScript scripts run with `tsx` | Lets scripts import `src/schemas` unchanged | y - defaults approved with the spec 2026-12-09 |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Buildable project ⭐ MVP

**User Story**: As the maintainer, I want a versioned React + Vite + TypeScript + Tailwind + PWA project so that app and content agents can start work.

**Why P1**: Nothing else can be built or validated without it.

**Acceptance Criteria**:

1. FND-01: The repository SHALL be a git repository whose `.gitignore` excludes `node_modules/`, `dist/` and `exams/**/*.pdf`.
2. FND-02: WHEN `npm run build` runs on a clean checkout after `npm install` THEN the system SHALL exit 0 and write a `dist/` containing `index.html`, a web app manifest and a service worker.
3. FND-03: The built `index.html` SHALL declare `lang="pt-BR"` and the title "Simulados Nutri", and the manifest SHALL carry the name "Simulados Nutri".
4. FND-04: WHEN the raw PDFs are organised THEN every file from `docs/_raw/` SHALL be in `exams/_raw/` with its original name and `docs/_raw/` SHALL no longer exist.
5. FND-33: The project SHALL have shadcn/ui initialised (`components.json`, `src/components/ui/`, the `cn` helper) with at least the Button component built on Radix, and the placeholder page SHALL render a shadcn `Button` labelled "Começar".

**Independent Test**: `npm install && npm run build` exits 0; `ls exams/_raw` lists the 16 PDFs.

---

### P1: Shared schemas, profile and taxonomy ⭐ MVP

**User Story**: As a content agent, I want one Zod schema per data type, the Montenegro profile and the topic list so that every question I write is checked by the same rules the app uses.

**Why P1**: The PRD's "Conteúdo confiável" and "Orientado por dados" principles rest on these.

**Acceptance Criteria**:

1. FND-05: `data/topics.json` SHALL list `{ subject, topic, name }` entries, `name` in pt-BR, with exactly these slugs:
   - `specific_knowledge`: `pnae`, `food_guides`, `pnan_plansan_sisvan`, `health_programs`, `nutrients_dris`, `life_cycles`, `nutritional_assessment`, `diet_therapy`, `food_safety_regulation`, `microbiology_foodborne_disease`, `purchasing_storage`, `food_composition_technique`, `cfn_ethics`, `sustainability`
   - `specific_law`: `federal_constitution`, `rs_constitution`, `eca`, `elderly_statute`, `disability_statute`, `racial_equality_statutes`, `maria_da_penha`, `decree_rs_48598`, `crimes_against_administration`, `administrative_improbity`, `lai`, `law_13460`, `lgpd`, `ombudsman`, `public_ethics_service`
   - `municipal_law_montenegro`: `organic_law`, `lc_2635_1990`, `lc_6228_2015`, `lc_7533_2026`
   - `portuguese`: `reading_comprehension`, `text_genres`, `cohesion_coherence`, `semantics`, `spelling_accentuation`, `morphology`, `syntax`, `regency_crase`, `agreement`, `pronoun_placement`, `punctuation`
   - `computing`: `windows`, `word_processor`, `spreadsheet`, `presentation`, `email`, `browsers`, `digital_security`, `artificial_intelligence`
   - `logical_reasoning`: `propositions_connectives`, `truth_tables`, `equivalences_de_morgan`, `quantifiers`, `arguments`, `sequences`, `logic_diagrams`
2. FND-06: `data/profiles/montenegro-2026-nutritionist.json` SHALL contain id `montenegro-2026-nutritionist`, board `FUNDATEC`, `duration_min` 210, `min_total_points` 40 and the components, in this order: `portuguese` 5×1.5 min 1, `municipal_law_montenegro` 5×1.5 min 1, `specific_law` 10×1.75 min 1, `computing` 5×0.75 min 1, `logical_reasoning` 5×0.75 min 1, `specific_knowledge` 10×4 min 5 (questions × points, min_correct), with pt-BR display names from the PRD table.
3. FND-07: The question schema SHALL accept a question only when `options` has 4 or 5 non-empty strings and `answer` is an integer from 0 to `options.length - 1`.
4. FND-08: The question schema SHALL accept `format` only from `multiple_choice`, `true_false`, `statements`, `matching`; `status` only from `official`, `reviewed`, `draft`, `voided`; `source.type` only from `official`, `variation`, `generated`.
5. FND-09: IF a question has `source.type` `variation` and no `source.of` THEN the schema SHALL reject it.
6. FND-10: IF a question has `source.answer_key` and `source.type` is not `official` THEN the schema SHALL reject it.
7. FND-11: IF a question has `status` `official` and its `source.type` is not `official` or its `source.answer_key` is not `final` or `preliminary` THEN the schema SHALL reject it.
8. FND-12: The question schema SHALL require `id`, `family`, `subject`, `topic`, `format`, `passage_id` (string or null), `stem`, `image` (string or null), `options`, `answer`, `lock_options` (boolean), `explanation` (non-empty), `references` (array), `source`, `status` and `updated_at` (`YYYY-MM-DD`).
9. FND-13: The passage schema SHALL require `id`, `title`, `content` (non-empty) and `source`; the profile schema SHALL require `id`, `name`, `board`, `duration_min` (positive integer), `min_total_points` (number) and a non-empty `components` list of `{ subject, name, questions, points, min_correct }` with `min_correct` ≤ `questions`.
10. FND-14: The app and every script SHALL import the schemas from `src/schemas/` (no second copy of any rule).

**Independent Test**: Vitest feeds each schema one valid fixture and one fixture per broken rule; each broken fixture is rejected.

---

### P1: Data loading ⭐ MVP

**User Story**: As a content agent, I want any JSON file in `data/questions/` or `data/passages/` to reach the app without code changes.

**Why P1**: The PRD makes the bank a set of files; adding a file must be enough.

**Acceptance Criteria**:

1. FND-15: The app SHALL load every `data/questions/*.json`, `data/passages/*.json` and `data/profiles/*.json` through `import.meta.glob` with `eager: true` and expose them as typed arrays of questions, passages and profiles.
2. FND-16: WHEN a new valid file is added to `data/questions/` THEN the loaded question array SHALL include its questions with no change to `src/`.
3. FND-17: WHEN the app opens THEN the placeholder page SHALL show "Simulados Nutri" and the text "<n> questões carregadas", where n is the number of loaded questions.
4. FND-18: Files under `exams/` and `data/sources/` SHALL NOT be bundled into `dist/`.
5. FND-34: WHEN the app is built with `vite build --mode e2e` THEN the loader SHALL read questions and passages from `e2e/fixtures/data/` instead of `data/` (profiles and topics still from `data/`), and a production build SHALL bundle nothing from `e2e/fixtures/`.
6. FND-35: `e2e/fixtures/data/questions/bank.json` SHALL hold one full Montenegro exam of eligible questions (status `official` or `reviewed`) with exactly 5/5/10/5/5/10 families for the six components, at least one group of 2 questions sharing a `passage_id` defined in `e2e/fixtures/data/passages/bank.json`, one `lock_options: true` question, one family with two eligible members, 2 `draft` and 1 `voided` question, and `npm run validate -- --bank e2e/fixtures/data` SHALL exit 0 on it.

**Independent Test**: Vitest on the loader counts the sample questions; a build after adding a temp question file shows the higher count.

---

### P1: Validator and coverage scripts ⭐ MVP

**User Story**: As a content agent, I want `npm run validate` to refuse any broken question and show how far each subject is from its target, so that only coherent data gets published.

**Why P1**: PRD step 5 makes the validator the single gate for content.

**Acceptance Criteria**:

1. FND-19: WHEN `npm run validate` runs on the repo data with no errors THEN the system SHALL exit 0.
2. FND-20: IF any question, passage, profile or topic entry fails its schema THEN `npm run validate` SHALL print the file, the item id and the failing field, and exit 1.
3. FND-21: IF two questions share an `id` (across all files) THEN `npm run validate` SHALL print the duplicated id and both files, and exit 1.
4. FND-22: IF a question's `(subject, topic)` pair is not in `data/topics.json` THEN `npm run validate` SHALL print the id and the pair, and exit 1.
5. FND-23: IF a question's `passage_id` is not null and names no passage THEN `npm run validate` SHALL print the id and the missing `passage_id`, and exit 1.
6. FND-24: IF a question with `source.type` other than `variation` has `family` different from its own `id` THEN `npm run validate` SHALL report it and exit 1.
7. FND-25: IF a variation's `source.of` names no existing question, or names a question whose `family` differs from the variation's `family`, THEN `npm run validate` SHALL report it and exit 1.
8. FND-26: IF two questions of the same `family` have different `subject` values THEN `npm run validate` SHALL report the family and exit 1.
9. FND-27: IF a question's `image` is not null and no file exists at `public/<image>` THEN `npm run validate` SHALL report the id and path, and exit 1.
10. FND-28: IF a profile component's `subject` has no entry in `data/topics.json` THEN `npm run validate` SHALL report the profile and subject, and exit 1.
11. FND-29: WHEN `npm run validate` finishes THEN the system SHALL print, per subject, the eligible count (status `official` or `reviewed`), the minimum and the goal from this table: `specific_knowledge` 60/150, `specific_law` 40/80, `portuguese` 20/40, `logical_reasoning` 15/30, `computing` 15/30, `municipal_law_montenegro` 15/30.
12. FND-30: The coverage report SHALL NOT change the exit code (being below a minimum is not an error).
13. FND-31: WHEN `npm run coverage` runs THEN the system SHALL print eligible and draft counts per topic of `data/topics.json` (topics with zero questions included) and per subject against the FND-29 minimum and goal.
14. FND-32: `data/questions/samples.json` SHALL hold 6 questions, one per subject, each with `status` `reviewed`, `source.type` `generated` and at least one entry in `references`, and SHALL pass `npm run validate`.

**Independent Test**: Vitest runs the validator's check function over fixture banks, one per rule, and asserts the reported error and exit code; `npm run validate` on the repo exits 0 and prints six subject rows.

---

## Edge Cases

- IF `data/questions/` holds a file that is not valid JSON THEN `npm run validate` SHALL print the file name and the parse error, and exit 1.
- IF a question file is a JSON object instead of a list THEN `npm run validate` SHALL report the file and exit 1.
- WHEN `data/passages/` is empty THEN `npm run validate` SHALL still exit 0 if no question references a passage.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| FND-01 | P1: Buildable project | Tasks | Pending |
| FND-02 | P1: Buildable project | Tasks | Pending |
| FND-03 | P1: Buildable project | Tasks | Pending |
| FND-04 | P1: Buildable project | Tasks | Pending |
| FND-05 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-06 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-07 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-08 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-09 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-10 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-11 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-12 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-13 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-14 | P1: Schemas, profile, taxonomy | Tasks | Pending |
| FND-15 | P1: Data loading | Tasks | Pending |
| FND-16 | P1: Data loading | Tasks | Pending |
| FND-17 | P1: Data loading | Tasks | Pending |
| FND-18 | P1: Data loading | Tasks | Pending |
| FND-19 | P1: Validator and coverage | Tasks | Pending |
| FND-20 | P1: Validator and coverage | Tasks | Pending |
| FND-21 | P1: Validator and coverage | Tasks | Pending |
| FND-22 | P1: Validator and coverage | Tasks | Pending |
| FND-23 | P1: Validator and coverage | Tasks | Pending |
| FND-24 | P1: Validator and coverage | Tasks | Pending |
| FND-25 | P1: Validator and coverage | Tasks | Pending |
| FND-26 | P1: Validator and coverage | Tasks | Pending |
| FND-27 | P1: Validator and coverage | Tasks | Pending |
| FND-28 | P1: Validator and coverage | Tasks | Pending |
| FND-29 | P1: Validator and coverage | Tasks | Pending |
| FND-30 | P1: Validator and coverage | Tasks | Pending |
| FND-31 | P1: Validator and coverage | Tasks | Pending |
| FND-32 | P1: Validator and coverage | Tasks | Pending |
| FND-33 | P1: Buildable project | Tasks | Pending |
| FND-34 | P1: Data loading | Tasks | Pending |
| FND-35 | P1: Data loading | Tasks | Pending |

**Coverage:** 35 total, 0 mapped to tasks, 32 unmapped ⚠️ (tasks not written yet)

---

## Sources

- `docs/PRD — App de Simulados para Concurso de Nutricionista.md` - sections "Contexto", "Modelo de dados", "Pipeline de conteúdo" (Etapa 5, metas de volume), "Stack e arquitetura", task T0
- `.specs/STATE.md` - AD-001 (name map), AD-002 (ownership), AD-003 (no remote without go-ahead)

---

## Success Criteria

- [ ] `npm install && npm run validate && npm run build` exits 0 on a fresh clone.
- [ ] Each validator rule has a fixture that makes it exit 1 with a message naming the offending item.
