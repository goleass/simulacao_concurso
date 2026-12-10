# Take Exam Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: none - stack and names fixed by the PRD and `.specs/STATE.md` AD-001 to AD-005; this file carries the module layout below
**Status**: Approved
**Approved**: 2026-12-09 - user: "aprovado, pode começar pela foundation"
**Build**: `npm run build; npm run lint`
**Run unit**: `npx vitest run src/db src/lib src/services src/store src/components src/screens --reporter=verbose`

Preconditions: `foundation` and `engine` are executed (Vite + React + TS + Tailwind + shadcn/ui, Vitest + Testing Library + fake-indexeddb, Playwright with `webServer` on `vite preview` at 390×844, `assemble`, `shuffle`, `score` in `src/engine/`, the question bank loader).

**Module layout**

| Module | Responsibility |
| --- | --- |
| `src/db/db.ts` | Dexie database `simulado` v1, four tables, typed rows, default `settings` row |
| `src/db/attempts.ts` | Attempt repository: create, get, getInProgress, discardInProgress, saveResponse, toggleFlag, saveCurrentIndex |
| `src/lib/countdown.ts` | Pure `remainingSeconds(startedAt, durationMin, now)` and `formatCountdown(s)` → `H:MM:SS` |
| `src/services/startAttempt.ts` | Calls `assemble` for the active profile, builds the attempt, saves it; zero questions → no attempt |
| `src/services/finishAttempt.ts` | Idempotent finish: `score`, `result`, `finished_at`, `remaining_s` in one write; second call is a no-op |
| `src/services/homeSummary.ts` | Last full-exam grade and weakest subject, pure over attempts + profile |
| `src/store/attemptStore.ts` | Zustand store of the open attempt; serialises writes, keeps the error message |
| `src/App.tsx` | Routes: `/`, `/attempt/:id`, `/attempt/:id/grid`, `/result/:id`, `/em-breve/:section` |
| `src/screens/Home.tsx`, `Question.tsx`, `Grid.tsx` | Screens |
| `src/components/*` | shadcn-based pieces (AD-004): dialogs use shadcn `Dialog`/`AlertDialog`, buttons `Button`, cards `Card` |

---

## Test Coverage Matrix

> Generated from AD-005 and the spec - confirm before Execute. Guidelines found: `CLAUDE.md` (Playwright MCP check for any UI change, pt-BR text), `.specs/STATE.md` AD-005. No existing tests (greenfield) - strong defaults applied.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Data access (`src/db`) | unit (Vitest + fake-indexeddb) | Every table, field and default from EXAM-01..03; every repository write path | `src/db/*.test.ts` | `npx vitest run src/db --reporter=verbose` |
| Domain services and pure helpers (`src/services`, `src/lib`) | unit | All branches; 1:1 to spec ACs; every listed edge case (zero questions, shortage, double finish, expiry while closed, ties) | `src/services/*.test.ts`, `src/lib/*.test.ts` | `npx vitest run src/services src/lib --reporter=verbose` |
| State store (`src/store`) | unit | Write ordering, clear-on-retap, failed write path | `src/store/*.test.ts` | `npx vitest run src/store --reporter=verbose` |
| Components (`src/components`) | unit (Testing Library, jsdom) | Every pt-BR label, every control's effect, every optional branch (passage, image, 4 options, mini vs full) | `src/components/*.test.tsx` | `npx vitest run src/components --reporter=verbose` |
| Screens and flows (`src/screens`) | e2e (Playwright, 390×844) | Happy path + edge + failure per screen; reload/resume; clock control via `page.clock` | `e2e/*.spec.ts` | `npx playwright test e2e/<file>.spec.ts` |
| Routing table (`src/App.tsx`) | none | - (build gate only; routes are exercised by the screen e2e tests) | - | build gate only |

## Gate Check Commands

> Generated from AD-005 - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit or component tests only | `npx vitest run --reporter=verbose` |
| Full | After tasks with e2e tests | `npx vitest run --reporter=verbose && npx playwright test` |
| Build | After phase completion or config-only tasks | `npm run build && npm run lint && npx vitest run && npx playwright test` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Data and domain

Database, repository, pure helpers, services and the attempt store. No UI.

Run order T1 … T7. Dependency graph:

```
T1 → T2 → T4 → T5
T3 → T5
T1 → T6
T2 → T7
```

### Phase 2: Routing and components

Routes and every reusable piece of the exam UI, each tested in isolation.

Run order T8 … T15. Dependency graph:

```
T7 → T8 → T9
T8 → T10
T8 → T11
T8 → T12 → T14
T8 → T13 → T14
T3 → T15
T8 → T15
```

### Phase 3: Screens

The three screens, each with its Playwright suite, in the order a user reaches them.

Run order T16, T17, T18. Dependency graph:

```
T4 → T16
T6 → T16
T9 → T16
T10 → T16
T11 → T16
T5 → T17
T7 → T17
T14 → T17
T15 → T17
T16 → T17 → T18
```

---

## Task Breakdown

### T1: Create the Dexie database

**What**: Dexie database `simulado` v1 with tables `attempts` (`id`), `stats` (`question_id`), `reviews` (`question_id`), `settings` (`key`), typed rows per AD-001 and EXAM-02, and the `app` settings row created on first open.
**Where**: `src/db/db.ts`
**Depends on**: None
**Reuses**: AD-001 field names; `src/schemas/profile.ts` types from `foundation`
**Requirement**: EXAM-01, EXAM-02, EXAM-03

**Done when**:

- [x] `src/db/db.test.ts` (fake-indexeddb) has the tests `db schema > opens simulado with four tables`, `db schema > stores attempt with every field`, `db schema > creates default settings row on first open`
- [x] Default row: `active_profile_id` "montenegro-2026-nutritionist", `theme` "system", `font_size` 16, `official_only` false
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 3 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add Dexie database with attempts, stats, reviews and settings`

---

### T2: Create the attempt repository

**What**: Functions `createAttempt`, `getAttempt`, `getInProgress`, `discardInProgress`, `saveResponse`, `toggleFlag`, `saveCurrentIndex`; `getInProgress` + `discardInProgress` are the single in-progress check every mode calls (EXAM-15).
**Where**: `src/db/attempts.ts`
**Depends on**: T1
**Reuses**: `src/db/db.ts`
**Requirement**: EXAM-07, EXAM-15, EXAM-34

**Done when**:

- [x] `src/db/attempts.test.ts` has `attempts repo > discard deletes in-progress attempt and leaves stats and finished attempts`, `attempts repo > getInProgress and discardInProgress guard every mode`, `attempts repo > toggleFlag saves flagged`, `attempts repo > saveCurrentIndex persists`
- [x] `discardInProgress` never touches `stats`, `reviews` or a finished attempt
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add attempt repository with single in-progress guard`

---

### T3: Create the countdown helpers

**What**: `remainingSeconds(startedAt, durationMin, now)` = `max(0, durationMin × 60 − floor((now − startedAt)/1000))` and `formatCountdown(s)` → `H:MM:SS`.
**Where**: `src/lib/countdown.ts`
**Depends on**: None
**Reuses**: -
**Requirement**: EXAM-20, EXAM-45

**Done when**:

- [x] `src/lib/countdown.test.ts` has `countdown > remaining equals duration minus elapsed since started_at`, `countdown > formats 12599 seconds as 3:29:59`, `countdown > recomputes after a gap while closed`, `countdown > never goes below zero`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add countdown helpers computed from start time`

---

### T4: Create the start-attempt service

**What**: `startAttempt(mode, size?)` reads the active profile, bank, stats and `official_only`, calls `assemble`, and saves a `full` or `mini` attempt (with `option_order`, `warnings[]`, `current_index` 0) before returning its id; returns `{ error: "Não há questões disponíveis para este perfil." }` and saves nothing when `assemble` gives zero questions.
**Where**: `src/services/startAttempt.ts`
**Depends on**: T2
**Reuses**: `src/engine/assemble.ts`, `src/db/attempts.ts`
**Requirement**: EXAM-16, EXAM-17, EXAM-18, EXAM-46

**Done when**:

- [x] `src/services/startAttempt.test.ts` has `startAttempt > creates and saves full attempt before returning`, `startAttempt > keeps assemble shortage warnings on the attempt`, `startAttempt > creates no attempt when assemble returns zero questions`, `startAttempt > creates mini attempt with chosen size`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add start attempt service for full and mini exams`

---

### T5: Create the finish-attempt service

**What**: `finishAttempt(id, now)` scores with `score`, writes `result`, `finished_at` and `remaining_s` in one Dexie transaction; on an already-finished attempt it returns the stored result unchanged; an expired `full` attempt finishes with `remaining_s` 0. Exposes a hook point the `results` feature extends with stats writes in the same transaction (RES-30).
**Where**: `src/services/finishAttempt.ts`
**Depends on**: T3, T4
**Reuses**: `src/engine/score.ts`, `src/lib/countdown.ts`
**Requirement**: EXAM-21, EXAM-23, EXAM-42, EXAM-48

**Done when**:

- [x] `src/services/finishAttempt.test.ts` has `finishAttempt > stores result finished_at and remaining_s`, `finishAttempt > finishing twice stores one result`, `finishAttempt > finishes expired attempt with remaining_s 0`, `finishAttempt > finishes mini attempt with result`
- [x] Two concurrent calls (`Promise.all`) leave one `finished_at` and one `result`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add idempotent finish attempt service`

---

### T6: Create the Home summary selectors

**What**: `lastGrade(attempts)` → `{ text: "52,25 de 80", status: "Aprovada" | "Eliminada" }` or null; `weakestSubject(attempts, profile, bank)` → subject name with the lowest correct percentage over all items of finished attempts (any mode), ties by profile order, or null.
**Where**: `src/services/homeSummary.ts`
**Depends on**: T1
**Reuses**: profile and bank types from `foundation`
**Requirement**: EXAM-09, EXAM-10, EXAM-11, EXAM-12

**Done when**:

- [x] `src/services/homeSummary.test.ts` has `homeSummary > no finished full attempt gives empty last grade`, `homeSummary > last grade formats 52.25 as 52,25 de 80 with status`, `homeSummary > no finished attempt gives no weakest subject`, `homeSummary > weakest subject is lowest percentage with ties by profile order`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add Home summary selectors for last grade and weakest subject`

---

### T7: Create the attempt store

**What**: Zustand store holding the open attempt; `answer(index, displayedOption)` writes through `saveResponse` and resolves only after the write (taps are queued); re-tapping the selected option saves null; a rejected write sets `error` to "Não foi possível salvar sua resposta. Tente de novo." and keeps the previous saved response.
**Where**: `src/store/attemptStore.ts`
**Depends on**: T2
**Reuses**: `src/db/attempts.ts`
**Requirement**: EXAM-29, EXAM-30, EXAM-31

**Done when**:

- [x] `src/store/attemptStore.test.ts` has `attemptStore > answer persists response before resolving`, `attemptStore > tapping selected option clears response`, `attemptStore > failed write shows error and keeps previous response`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 3 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add attempt store with serialised answer writes`

---

### T8: Create the route table

**What**: React Router routes `/` (Home), `/attempt/:id` (Question), `/attempt/:id/grid` (Grid), `/result/:id` and `/em-breve/:section` (both render "Em breve" until `results`/`study` replace them).
**Where**: `src/App.tsx`
**Depends on**: T7
**Reuses**: React Router from `foundation`
**Requirement**: EXAM-13

**Done when**:

- [x] Routes render; unknown routes redirect to `/`
- [x] Gate check passes: `npm run build && npm run lint && npx vitest run && npx playwright test`

**Tests**: none
**Gate**: build
**Commit**: `Add exam routes and Em breve placeholder`

---

### T9: Create the discard-attempt dialog

**What**: shadcn `AlertDialog` with "Você tem um simulado em andamento. Começar outro vai descartá-lo.", "Descartar e começar" (calls `onConfirm`) and "Cancelar" (closes, calls nothing).
**Where**: `src/components/DiscardAttemptDialog.tsx`
**Depends on**: T8
**Reuses**: `src/components/ui/alert-dialog.tsx`
**Requirement**: EXAM-06, EXAM-14

**Done when**:

- [x] `src/components/DiscardAttemptDialog.test.tsx` has `DiscardAttemptDialog > shows discard message and both buttons`, `DiscardAttemptDialog > Cancelar closes without discarding`, `DiscardAttemptDialog > Descartar e começar confirms`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 3 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add discard attempt confirmation dialog`

---

### T10: Create the mini size dialog

**What**: shadcn `Dialog` titled "Quantas questões?" with buttons "10 questões" and "20 questões" calling `onPick(10|20)`.
**Where**: `src/components/MiniSizeDialog.tsx`
**Depends on**: T8
**Reuses**: `src/components/ui/dialog.tsx`
**Requirement**: EXAM-26

**Done when**:

- [x] `src/components/MiniSizeDialog.test.tsx` has `MiniSizeDialog > asks Quantas questões with 10 and 20`, `MiniSizeDialog > picking 20 reports 20`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 2 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add mini exam size dialog`

---

### T11: Create the shortage notice

**What**: Card listing each warning string exactly as stored (e.g. "Faltam 3 questões de Legislação Municipal") and a "Começar" button calling `onStart`.
**Where**: `src/components/ShortageNotice.tsx`
**Depends on**: T8
**Reuses**: `src/components/ui/card.tsx`, `button.tsx`
**Requirement**: EXAM-17

**Done when**:

- [x] `src/components/ShortageNotice.test.tsx` has `ShortageNotice > lists each warning`, `ShortageNotice > Começar starts the exam`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 2 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add shortage notice shown before question 1`

---

### T12: Create the option card

**What**: Large tappable card (min 48 px high) showing letter + option Markdown, selected state, `onSelect`.
**Where**: `src/components/OptionCard.tsx`
**Depends on**: T8
**Reuses**: `src/components/ui/card.tsx`, react-markdown + remark-gfm
**Requirement**: EXAM-25, EXAM-36

**Done when**:

- [x] `src/components/OptionCard.test.tsx` has `OptionCard > shows letter and markdown text`, `OptionCard > selected state is announced`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 2 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add option card component`

---

### T13: Create the passage panel

**What**: Collapsible passage (title + Markdown) closed by default behind "Mostrar texto", toggling to "Ocultar texto".
**Where**: `src/components/PassagePanel.tsx`
**Depends on**: T8
**Reuses**: shadcn `Collapsible`
**Requirement**: EXAM-27

**Done when**:

- [x] `src/components/PassagePanel.test.tsx` has `PassagePanel > toggles Mostrar texto and Ocultar texto`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 1 test passes (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add collapsible passage panel`

---

### T14: Create the question body

**What**: Renders passage (when `passage_id`), stem Markdown, image (when `image`) between stem and options, and `OptionCard`s lettered "A".. in the attempt's `option_order`, with font size from `settings.font_size`.
**Where**: `src/components/QuestionBody.tsx`
**Depends on**: T12, T13
**Reuses**: `OptionCard`, `PassagePanel`
**Requirement**: EXAM-25, EXAM-28

**Done when**:

- [x] `src/components/QuestionBody.test.tsx` has `QuestionBody > labels options A to E in option_order`, `QuestionBody > four options are labelled A to D`, `QuestionBody > image sits between stem and options`, `QuestionBody > no passage panel without passage_id`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add question body with stem, image and options`

---

### T15: Create the question top bar

**What**: Fixed bar with countdown `H:MM:SS` (only for `full`, ticking each second from `remainingSeconds`), "<n> de <total>", subject name, "Grade" button, and "A−"/"A+" stepping 14–22 px and saving `settings.font_size` (buttons disabled at the bounds).
**Where**: `src/components/QuestionTopBar.tsx`
**Depends on**: T3, T8
**Reuses**: `src/lib/countdown.ts`, `src/db/db.ts`
**Requirement**: EXAM-19, EXAM-24, EXAM-35, EXAM-47

**Done when**:

- [x] `src/components/QuestionTopBar.test.tsx` has `QuestionTopBar > full mode shows countdown position and subject`, `QuestionTopBar > mini mode shows no countdown`, `QuestionTopBar > A+ and A− step font within 14 to 22`, `QuestionTopBar > Grade button opens grid`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add question top bar with countdown and font controls`

---

### T16: Build the Home screen

**What**: Home with profile name, "Continuar simulado" card (mode, "<n> de <total> respondidas", remaining time for `full`), last grade or "Nenhum simulado completo ainda", weakest subject or "Sem dados ainda", buttons "Simulado completo", "Mini-simulado", "Treino", "Refazer erros", links "Desempenho", "Revisão de rascunhos"; start flow with the discard dialog, mini size dialog, zero-question error and the shortage notice; placeholders route to "Em breve".
**Where**: `src/screens/Home.tsx`
**Depends on**: T4, T6, T9, T10, T11
**Reuses**: `startAttempt`, `homeSummary`, `getInProgress`, `discardInProgress`, dialogs
**Requirement**: EXAM-04, EXAM-05, EXAM-06, EXAM-07, EXAM-08, EXAM-09, EXAM-11, EXAM-13, EXAM-14, EXAM-16, EXAM-17, EXAM-18, EXAM-26, EXAM-46

**Done when**:

- [x] `e2e/home.spec.ts` has `fresh home shows profile modes and empty states`, `continuar card shows mode and answered count`, `continuar opens saved question`, `placeholders read Em breve`, `shortage notice lists warnings before question 1`, `cancel keeps the in-progress attempt`, `discard and start replaces in-progress attempt`, `mini size dialog starts a 10 question mini`
- [x] Playwright MCP: open `/` at 390×844, start a mini exam, go back Home, see the "Continuar simulado" card; snapshot taken, console has no errors
- [x] Every visible text on Home is pt-BR
- [x] Gate check passes: `npx vitest run --reporter=verbose && npx playwright test`
- [x] Test count: 8 e2e tests pass (no silent deletions)

**Tests**: e2e
**Gate**: full
**Commit**: `Add Home screen with mode start and resume card`

---

### T17: Build the Question screen

**What**: Screen for `/attempt/:id`: loads the attempt into the store, renders `QuestionTopBar` + `QuestionBody`, footer "Anterior" (disabled on 1) / "Marcar"↔"Desmarcar" / "Próxima" (opens the grid on the last question), swipe ≥ 60 px mostly horizontal, saves `current_index`, shows the store error, shows `ShortageNotice` before question 1 when the attempt has warnings and nothing answered yet, redirects a finished attempt to `/result/:id`, finishes an expired `full` attempt on load and at 0, browser back returns to `/`.
**Where**: `src/screens/Question.tsx`
**Depends on**: T5, T7, T14, T15, T16
**Reuses**: `attemptStore`, `finishAttempt`, components above
**Requirement**: EXAM-19, EXAM-21, EXAM-23, EXAM-29, EXAM-30, EXAM-32, EXAM-33, EXAM-34, EXAM-36, EXAM-37, EXAM-38

**Done when**:

- [x] `e2e/question.spec.ts` has `next and swipe left advance and save index`, `previous and swipe right go back and are disabled on first`, `marcar toggles desmarcar and persists`, `answer and clear survive reload`, `touch targets are at least 48px`, `no horizontal scroll at 360 and 430`, `back button returns home keeping attempt`, `timer reaching zero opens result`, `reopen after expiry opens result`
- [x] Timer tests use `page.clock` to move time; no real waiting
- [x] Playwright MCP: at 360×800 answer, flag and swipe through a mini exam, reload and see the same state; screenshot taken, console has no errors
- [x] Every visible text on the screen is pt-BR
- [x] Gate check passes: `npx vitest run --reporter=verbose && npx playwright test`
- [x] Test count: 9 e2e tests pass (no silent deletions)

**Tests**: e2e
**Gate**: full
**Commit**: `Add Question screen with navigation, flags and countdown`

---

### T18: Build the Grid screen

**What**: Screen for `/attempt/:id/grid`: squares numbered by position, grouped under subject names in profile order, three distinct states (answered, blank, flagged over either); tapping a square opens that question; "Finalizar" opens a shadcn `AlertDialog` "Finalizar o simulado? Você deixou <n> questões em branco." (or "… Todas as questões foram respondidas.") with "Finalizar" (calls `finishAttempt`, navigates to `/result/:id`) and "Voltar".
**Where**: `src/screens/Grid.tsx`
**Depends on**: T17
**Reuses**: `finishAttempt`, `src/components/ui/alert-dialog.tsx`
**Requirement**: EXAM-22, EXAM-39, EXAM-40, EXAM-41, EXAM-42, EXAM-43, EXAM-44, EXAM-48

**Done when**:

- [x] `e2e/grid.spec.ts` has `grid groups squares by subject with three states`, `tapping a square opens that question`, `finalizar dialog counts blanks`, `voltar keeps attempt in progress`, `finalizar opens the result route`, `finished attempt question route opens result`, `resume restores order answers and flags`, `home shows last grade after finishing a full exam`, `mini exam finishes without a countdown`
- [x] Playwright MCP: leave 3 blanks, open the grid, tap "Finalizar", read "3" in the dialog, confirm and land on `/result/:id`; screenshot taken, console has no errors
- [x] Every visible text on the screen is pt-BR
- [x] Gate check passes: `npm run build && npm run lint && npx vitest run && npx playwright test`
- [x] Test count: 9 e2e tests pass (no silent deletions)

**Tests**: e2e
**Gate**: build
**Commit**: `Add Grid screen with guarded finish`

---

## Checks

**C1** - The database `simulado` opens with tables `attempts`, `stats`, `reviews`, `settings` keyed by `id`, `question_id`, `question_id`, `key` (EXAM-01, AC 1)
Proof: run unit | ✓ db schema > opens simulado with four tables

**C2** - An attempt row round-trips every EXAM-02 field, with `finished_at` and `result` null while in progress (EXAM-02, AC 2)
Proof: run unit | ✓ db schema > stores attempt with every field

**C3** - First open creates settings `app` = profile "montenegro-2026-nutritionist", theme "system", font 16, official_only false (EXAM-03, AC 3)
Proof: run unit | ✓ db schema > creates default settings row on first open

**C4** - Home shows the profile name and "Simulado completo", "Mini-simulado", "Treino", "Refazer erros", "Desempenho", "Revisão de rascunhos" (EXAM-04, Home AC 1)
Proof: `npx playwright test e2e/home.spec.ts -g "fresh home shows profile modes and empty states"`

**C5** - With an attempt in progress, Home shows "Continuar simulado" with mode and "<n> de <total> respondidas" (EXAM-05, Home AC 2)
Proof: `npx playwright test e2e/home.spec.ts -g "continuar card shows mode and answered count"`

**C6** - Starting a mode while one is in progress shows "Você tem um simulado em andamento. Começar outro vai descartá-lo." with "Descartar e começar" and "Cancelar" (EXAM-06, Single attempt AC 1)
Proof: run unit | ✓ DiscardAttemptDialog > shows discard message and both buttons
Proof: `npx playwright test e2e/home.spec.ts -g "both modes ask to discard with both buttons when an attempt is open"`

**C7** - Discarding deletes only the in-progress attempt; `stats` and finished attempts are unchanged (EXAM-07, Single attempt AC 2)
Proof: run unit | ✓ attempts repo > discard deletes in-progress attempt and leaves stats and finished attempts

**C8** - "Continuar simulado" opens the attempt at its saved `current_index` (EXAM-08, Home AC 3)
Proof: `npx playwright test e2e/home.spec.ts -g "continuar opens saved question"`

**C9** - With no finished full attempt, the last grade reads "Nenhum simulado completo ainda" (EXAM-09, Home AC 4)
Proof: run unit | ✓ homeSummary > no finished full attempt gives empty last grade

**C10** - The latest finished full attempt shows as "52,25 de 80" with "Aprovada" or "Eliminada" (EXAM-10, Home AC 5)
Proof: run unit | ✓ homeSummary > last grade formats 52.25 as 52,25 de 80 with status

**C11** - With no finished attempt, the weakest subject reads "Sem dados ainda" (EXAM-11, Home AC 6)
Proof: run unit | ✓ homeSummary > no finished attempt gives no weakest subject

**C12** - The weakest subject is the lowest correct percentage over finished items, ties by profile order (EXAM-12, Home AC 7)
Proof: run unit | ✓ homeSummary > weakest subject is lowest percentage with ties by profile order

**C13** - "Treino", "Refazer erros", "Desempenho" and "Revisão de rascunhos" open a screen reading "Em breve" (EXAM-13, Home AC 8)
Proof: `npx playwright test e2e/home.spec.ts -g "placeholders read Em breve"`

**C14** - "Cancelar" closes the dialog and the in-progress attempt stays unchanged (EXAM-14, Single attempt AC 3)
Proof: run unit | ✓ DiscardAttemptDialog > Cancelar closes without discarding
Proof: `npx playwright test e2e/home.spec.ts -g "cancel keeps the in-progress attempt"`

**C15** - `getInProgress` and `discardInProgress` are the one guard later modes call (EXAM-15, Single attempt AC 4)
Proof: run unit | ✓ attempts repo > getInProgress and discardInProgress guard every mode

**C16** - Starting a full exam saves a `full` attempt from `assemble` before returning its id (EXAM-16, Full exam AC 1)
Proof: run unit | ✓ startAttempt > creates and saves full attempt before returning

**C17** - Shortage warnings like "Faltam 3 questões de Legislação Municipal" appear before question 1 with "Começar" (EXAM-17, Full exam AC 2)
Proof: `npx playwright test e2e/home.spec.ts -g "shortage notice lists warnings before question 1"`
Proof: `npx playwright test e2e/home.spec.ts -g "shortage notice survives reload and leaves once a question is answered"`

**C18** - Zero eligible questions creates no attempt and returns "Não há questões disponíveis para este perfil." (EXAM-18, Full exam AC 3)
Proof: run unit | ✓ startAttempt > creates no attempt when assemble returns zero questions
Proof: run unit | ✓ Home > zero questions shows the error and keeps the in-progress attempt

**C19** - In a full attempt the top bar shows `H:MM:SS`, "<n> de <total>" and the subject (EXAM-19, Full exam AC 4)
Proof: run unit | ✓ QuestionTopBar > full mode shows countdown position and subject

**C20** - Remaining time = `duration_min × 60 − (now − started_at)` seconds (EXAM-20, Full exam AC 5)
Proof: run unit | ✓ countdown > remaining equals duration minus elapsed since started_at
Proof: run unit | ✓ QuestionTopBar > full mode shows countdown position and subject

**C21** - Finishing twice (timer and button together) stores one result and one `finished_at` (EXAM-21, Full exam AC 6)
Proof: run unit | ✓ finishAttempt > finishing twice stores one result
Proof: `npx playwright test e2e/grid.spec.ts -g "countdown reaching zero on the grid finishes once and opens result"`
Proof: `npx playwright test e2e/question.spec.ts -g "timer reaching zero opens result"`

**C22** - Opening a finished attempt's question route lands on `/result/:id` (EXAM-22, Full exam AC 8)
Proof: `npx playwright test e2e/grid.spec.ts -g "finished attempt question route opens result"`

**C23** - An expired in-progress full attempt finishes with `remaining_s` 0 (EXAM-23, Full exam AC 7)
Proof: run unit | ✓ finishAttempt > finishes expired attempt with remaining_s 0
Proof: `npx playwright test e2e/home.spec.ts -g "opening the app after expiry finishes the attempt and opens result"`
Proof: `npx playwright test e2e/grid.spec.ts -g "expired attempt on the grid opens result"`

**C24** - "A+"/"A−" move the font one step within 14–22 px and save `settings.font_size` (EXAM-24, Question AC 11)
Proof: run unit | ✓ QuestionTopBar > A+ and A− step font within 14 to 22
Proof: `npx playwright test e2e/question.spec.ts -g "resize stem passage and options within 14 to 22"`

**C25** - Options are lettered "A" to "E" in the attempt's `option_order` (EXAM-25, Question AC 1)
Proof: run unit | ✓ QuestionBody > labels options A to E in option_order

**C26** - "Mini-simulado" asks "Quantas questões?" with "10 questões" and "20 questões" (EXAM-26, Mini AC 1)
Proof: run unit | ✓ MiniSizeDialog > asks Quantas questões with 10 and 20
Proof: `npx playwright test e2e/home.spec.ts -g "mini size dialog starts a 10 question mini"`

**C27** - The passage is collapsed behind "Mostrar texto" and toggles to "Ocultar texto" (EXAM-27, Question AC 2)
Proof: run unit | ✓ PassagePanel > toggles Mostrar texto and Ocultar texto

**C28** - A question's image sits between stem and options (EXAM-28, Question AC 3)
Proof: run unit | ✓ QuestionBody > image sits between stem and options

**C29** - A tap's `response` is in IndexedDB before the next tap is processed (EXAM-29, Question AC 4)
Proof: run unit | ✓ attemptStore > answer persists response before resolving

**C30** - Tapping the selected option saves `response` null (EXAM-30, Question AC 5)
Proof: run unit | ✓ attemptStore > tapping selected option clears response
Proof: run unit | ✓ attemptStore > tapping selected option clears response under a shuffled order

**C31** - A failed write shows "Não foi possível salvar sua resposta. Tente de novo." and keeps the previous response (EXAM-31, Question AC 6)
Proof: run unit | ✓ attemptStore > failed write shows error and keeps previous response
Proof: run unit | ✓ Question > failed write shows the error message and keeps the saved response selected

**C32** - "Próxima" and a left swipe advance and save `current_index`; on the last question "Próxima" opens the grid (EXAM-32, Question AC 7)
Proof: `npx playwright test e2e/question.spec.ts -g "next and swipe left advance and save index"`

**C33** - "Anterior" and a right swipe go back; "Anterior" is disabled on question 1 (EXAM-33, Question AC 8)
Proof: `npx playwright test e2e/question.spec.ts -g "previous and swipe right go back and are disabled on first"`

**C34** - "Marcar" sets `flagged` and becomes "Desmarcar"; it persists across reload (EXAM-34, Question AC 9)
Proof: `npx playwright test e2e/question.spec.ts -g "marcar toggles desmarcar and persists"`

**C35** - "Grade" in the top bar opens the grid (EXAM-35, Question AC 10)
Proof: run unit | ✓ QuestionTopBar > Grade button opens grid
Proof: `npx playwright test e2e/question.spec.ts -g "Grade button opens the grid"`

**C36** - Every tappable control on the question screen is at least 48 × 48 px (EXAM-36, Question AC 12)
Proof: `npx playwright test e2e/question.spec.ts -g "touch targets are at least 48px"`

**C37** - The question screen has no horizontal scroll at 360 px and 430 px (EXAM-37, Question AC 13)
Proof: `npx playwright test e2e/question.spec.ts -g "no horizontal scroll at 360 and 430"`

**C38** - Back from a question returns to Home and the attempt stays in progress (EXAM-38, Question AC 14)
Proof: `npx playwright test e2e/question.spec.ts -g "back button returns home keeping attempt"`

**C39** - The grid groups numbered squares by subject in profile order with answered, blank and flagged states (EXAM-39, Grid AC 1)
Proof: `npx playwright test e2e/grid.spec.ts -g "grid groups squares by subject with three states"`

**C40** - Tapping a square opens that question (EXAM-40, Grid AC 2)
Proof: `npx playwright test e2e/grid.spec.ts -g "tapping a square opens that question"`

**C41** - "Finalizar" asks "Finalizar o simulado? Você deixou 3 questões em branco." with 3 blanks (EXAM-41, Grid AC 3)
Proof: `npx playwright test e2e/grid.spec.ts -g "finalizar dialog counts blanks"`

**C42** - Confirming stores `result`, `finished_at` and `remaining_s` (EXAM-42, Grid AC 4)
Proof: run unit | ✓ finishAttempt > stores result finished_at and remaining_s
Proof: `npx playwright test e2e/grid.spec.ts -g "finalizar opens the result route"`

**C43** - "Voltar" closes the dialog and the attempt stays in progress (EXAM-43, Grid AC 5)
Proof: `npx playwright test e2e/grid.spec.ts -g "voltar keeps attempt in progress"`

**C44** - After closing and reopening, the same question order, option letters, responses, flags and current question return (EXAM-44, Resume AC 1)
Proof: `npx playwright test e2e/grid.spec.ts -g "resume restores order answers and flags"`

**C45** - A resumed full attempt's countdown is recomputed from `started_at` after a gap (EXAM-45, Resume AC 2)
Proof: run unit | ✓ countdown > recomputes after a gap while closed
Proof: `npx playwright test e2e/question.spec.ts -g "resumed countdown shows the time minus the gap"`

**C46** - Picking a size creates a `mini` attempt of that size (EXAM-46, Mini AC 2)
Proof: run unit | ✓ startAttempt > creates mini attempt with chosen size
Proof: run unit | ✓ startAttempt > keeps shortage warnings on a mini attempt
Proof: run unit | ✓ startAttempt > creates no mini attempt when assemble returns zero questions
Proof: run unit | ✓ Home > zero questions on a mini start shows the error and keeps the in-progress attempt
Proof: `npx playwright test e2e/home.spec.ts -g "shortage notice survives reload and leaves once a question is answered"`

**C47** - A mini attempt's top bar shows position and subject and no countdown (EXAM-47, Mini AC 3)
Proof: run unit | ✓ QuestionTopBar > mini mode shows no countdown

**C48** - Finishing a mini exam stores its result (EXAM-48, Mini AC 4)
Proof: run unit | ✓ finishAttempt > finishes mini attempt with result

**C49** - With a shuffled `option_order`, a tap stores the original option index (not the displayed position) and the attempt scores it as correct (EXAM-49, Database AC 4)
Proof: `npx playwright test e2e/question.spec.ts -g "shuffled options store the original index and score correct"`

**C50** - The finish dialog reads "1 questão em branco" for one blank, "3 questões em branco" for three and "Todas as questões foram respondidas." for none (EXAM-50, Grid AC 6)
Proof: `npx playwright test e2e/grid.spec.ts -g "finalizar dialog wording for 1, 3 and 0 blanks"`

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** EXAM-02's "displayed index" is superseded by EXAM-49: the stored `response` is the original option index (engine convention; `option_order[displayed]`), approved text of EXAM-02 untouched. EXAM-50: one blank reads "1 questão em branco" (singular is correct pt-BR), other n read "<n> questões".
**Dispatched:** batches 1–3 returned (HEAD 2952e95); Verifier dispatched 2026-12-10 (no capture cited, no screens sub-agent)
**Walked:** e2e-mode build (`npm run build -- --mode e2e`, `vite preview --outDir dist-e2e --port 4180`; clear any stale service worker). Home 390x844 fresh state: profile name, 6 buttons, "Nenhum simulado completo ainda", "Sem dados ainda". Mini-simulado → "10 questões" → back → "Continuar simulado" card "Mini-simulado, 0 de 10 respondidas". Question 360x800: Marcar, answer, A+, Próxima, swipe left to "3 de 10", reload keeps state. Grid: 3 states, Finalizar dialog "Você deixou 3 questões em branco.", confirm → `/result/<id>` ("Em breve", the results feature owns it). Full exam: "1 de 40", 3:30:00 countdown, finish → Home "1,50 de 80 (Eliminada)". No console errors; all text pt-BR.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3

Phase 1:  T1, T2, T3, T4, T5, T6, T7      (in this order)
Phase 2:  T8, T9, T10, T11, T12, T13, T14, T15
Phase 3:  T16, T17, T18
```

Execution is strictly sequential - there is no intra-phase parallelism. 18 tasks pack into 3 batches of whole phases (7 / 8 / 3).
