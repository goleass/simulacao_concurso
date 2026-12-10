# Results Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: none - stack and boundaries fixed by the PRD and `.specs/STATE.md` AD-001 to AD-005; this slice adds no architectural decision
**Status**: Approved
**Approved**: 2026-12-09 - user: "aprovado, pode começar pela foundation"
**Build**: `npm run build; npm run lint`
**Run unit**: `npx vitest run src/lib/format.test.ts src/lib/sourceLine.test.ts src/db/applyAttemptStats.test.ts src/db/finishAttempt.test.ts src/db/mistakes.test.ts src/screens/Result.test.tsx src/components/MiniResult.test.tsx src/screens/Review.test.tsx src/screens/Mistakes.test.tsx src/screens/MistakesSession.test.tsx src/screens/Home.test.tsx src/services/homeSummary.test.ts --reporter=verbose`

Prerequisites: `foundation`, `engine` and `take-exam` are executed. This slice calls the engine's `scoreFull`, `scorePercent`, `assembleMistakes`, `materialize` and `nextStats`, take-exam's Dexie `db` (`src/db/db.ts`), its finish step (EXAM-42) and its in-progress check-and-discard function (EXAM-15). All screens use shadcn/ui components (AD-004); all visible text is pt-BR.

---

## Test Coverage Matrix

> Generated from the PRD, AD-005 and the spec - confirm before Execute. Guidelines found: `CLAUDE.md` (Playwright MCP check for every UI change, pt-BR UI text), `.specs/STATE.md` AD-005 (test stack). The repo has no tests yet; strong defaults applied.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Pure helpers (`src/lib/`) | unit | All branches; 1:1 to spec ACs; every listed edge case | `src/lib/*.test.ts` | `npx vitest run src/lib --reporter=verbose` |
| Stats logic over attempt items (`src/db/applyAttemptStats.ts`) | unit | All branches; 1:1 to RES-23..27, RES-37, RES-42 | `src/db/*.test.ts` | `npx vitest run src/db --reporter=verbose` |
| Data access (`src/db/finishAttempt.ts`, `src/db/mistakes.ts`) | integration (fake-indexeddb) | Transaction, idempotency, discard and query paths + error paths | `src/db/*.test.ts` | `npx vitest run src/db --reporter=verbose` |
| Screens and components | component (Vitest + Testing Library + jsdom + fake-indexeddb) | Every AC of the screen: happy path, empty state, edge cases | `src/screens/*.test.tsx`, `src/components/*.test.tsx` | `npx vitest run src/screens src/components --reporter=verbose` |
| Routes and flows across screens | e2e (Playwright, 390×844) | Each route: happy path + redirect/error path | `e2e/results.spec.ts`, `e2e/mistakes.spec.ts` | `npx playwright test e2e/<file>.spec.ts` |
| Router config | e2e only (covered by the route task's e2e) | - | - | build gate |

## Gate Check Commands

> Generated from AD-005 - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit, integration or component tests only | `npx vitest run --reporter=verbose` |
| Full | After tasks with e2e tests | `npx vitest run --reporter=verbose && npx playwright test` |
| Build | After each phase | `npm run build && npm run lint && npx vitest run && npx playwright test` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Result data and stats

Pure helpers, the stats application and the transactional finish.

```
T1 → T2 → T3 → T4 → T5
```

### Phase 2: Result and review screens

```
T6 → T7 → T8 → T9
```

### Phase 3: Mistakes notebook

```
T10 → T11 → T12
```

---

## Task Breakdown

### T1: Create grade and time-spent formatters

**What**: `formatGrade(points, max)` returning e.g. "52,50 de 80,00", and `formatTimeSpent(attempt, profile)` returning `Xh YYmin` / `YYmin` from `started_at` to `finished_at`, or the profile duration when the attempt ended by timeout.
**Where**: `src/lib/format.ts`
**Depends on**: None
**Reuses**: attempt and profile types from `src/schemas/`, `src/db/db.ts`
**Requirement**: RES-04, RES-07, RES-08, RES-40

**Done when**:

- [x] `src/lib/format.test.ts` covers: 52.5/80 → "52,50 de 80,00"; 0/80 → "0,00 de 80,00"; 65 min → "1h 05min"; 42 min → "42min"; timed-out attempt → profile duration ("3h 30min" for 210)
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 5 tests pass in `src/lib/format.test.ts` (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add grade and time-spent formatters`

---

### T2: Create the question source line helper

**What**: `sourceLine(question)` returning "FUNDATEC · Pref. Estrela Velha/RS · 2026 · questão 36" for `official`, "Variação de questão oficial" for `variation`, "Questão inédita (gerada por IA)" for `generated`.
**Where**: `src/lib/sourceLine.ts`
**Depends on**: T1
**Reuses**: question type from `src/schemas/question.ts`
**Requirement**: RES-19, RES-20

**Done when**:

- [x] `src/lib/sourceLine.test.ts` covers the three source types with the exact strings above
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 3 tests pass in `src/lib/sourceLine.test.ts`

**Tests**: unit
**Gate**: quick
**Commit**: `Add question source line helper`

---

### T3: Compute stats changes for a finished attempt

**What**: `computeAttemptStats(attempt, prevStats, finishedAt)` returning the new `stats` rows for every counted item by calling the engine's `nextStats`; for `mistakes` attempts unanswered items are not counted; for `full` and `mini`, blank counts as wrong.
**Where**: `src/db/applyAttemptStats.ts`
**Depends on**: T2
**Reuses**: `nextStats` from `src/engine/`
**Requirement**: RES-23, RES-24, RES-25, RES-26, RES-27, RES-37, RES-42

**Done when**:

- [x] `src/db/applyAttemptStats.test.ts` asserts: seen+1 and last_seen_at = finished_at; correct increments correct and streak; wrong and blank set wrong+1, streak 0, in_mistakes true; streak reaching 2 sets in_mistakes false; unanswered items of a mistakes attempt produce no row; a notebook question answered correctly in a full attempt advances its streak
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 7 tests pass in `src/db/applyAttemptStats.test.ts`

**Tests**: unit
**Gate**: quick
**Commit**: `Compute per-question stats for finished attempts`

---

### T4: Make finishing an attempt write result and stats in one transaction

**What**: Extend take-exam's finish step into `finishAttempt(id, now)` that, inside one Dexie `rw` transaction over `attempts` and `stats`, does nothing if the attempt is already finished, otherwise scores it, stores `result`/`finished_at`/`remaining_s` and writes the stats from T3; take-exam's callers keep calling it.
**Where**: `src/db/finishAttempt.ts` (modify)
**Depends on**: T3
**Reuses**: `db` from `src/db/db.ts`, `scoreFull`/`scorePercent` from `src/engine/`, `computeAttemptStats` (T3)
**Requirement**: RES-23, RES-28, RES-29, RES-30

**Done when**:

- [x] `src/db/finishAttempt.test.ts` (fake-indexeddb) asserts: finishing full, mini and mistakes attempts writes stats; finishing twice changes stats once; a forced failure inside the transaction leaves neither result nor stats saved; discarding an attempt leaves stats unchanged
- [x] take-exam's existing tests still pass
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 6 tests pass in `src/db/finishAttempt.test.ts`

**Tests**: integration
**Gate**: quick
**Commit**: `Write attempt result and stats in one transaction`

---

### T5: Query the mistakes notebook

**What**: `getNotebook(questions, settings)` returning eligible `in_mistakes` questions and their count per subject, skipping questions missing from the bank or not eligible (draft, voided, or not official while "só oficiais" is on).
**Where**: `src/db/mistakes.ts`
**Depends on**: T4
**Reuses**: `db`, engine eligibility function
**Requirement**: RES-31, RES-38

**Done when**:

- [x] `src/db/mistakes.test.ts` asserts: count and per-subject count of eligible notebook questions; a missing id, a draft and a non-official with officialOnly on are excluded
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass in `src/db/mistakes.test.ts`

**Tests**: integration
**Gate**: quick
**Commit**: `Add mistakes notebook query`

---

### T6: Build the full-exam Result screen

**What**: Result screen for a finished attempt: status "Aprovada"/"Eliminada" as the most prominent element, every elimination reason one per line, total via `formatGrade`, one row per component in profile order (subject, correct/questions, points, minimum) with below-minimum rows marked, time spent, "Revisar questões" button; reads the stored `result`, never recomputes; redirects to Início for a missing or unfinished attempt; delegates `mini` attempts to `MiniResult` (T7).
**Where**: `src/screens/Result.tsx`
**Depends on**: None
**Reuses**: shadcn `Card`, `Badge`, `Table`, `Button`; `formatGrade`, `formatTimeSpent` (T1)
**Requirement**: RES-01, RES-02, RES-03, RES-04, RES-05, RES-06, RES-07, RES-08, RES-09, RES-10, RES-40, RES-41

**Done when**:

- [x] `src/screens/Result.test.tsx` covers every requirement above with seeded attempts: aprovada; eliminada by Conhecimentos Específicos ("Conhecimentos Específicos: 4 acertos, mínimo 5"); eliminada by total ("Total 38,25, mínimo 40"); component rows in profile order; below-minimum row marked; time spent; timed-out duration; stored result shown even after the bank changes; missing/unfinished attempt redirects; zero answers shows "0,00 de 80,00"; a short subject shows its real item count
- [x] Playwright MCP: open a finished attempt's result at 390×844, check the snapshot, no console errors, all visible text in pt-BR
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 12 tests pass in `src/screens/Result.test.tsx`

**Tests**: component
**Gate**: quick
**Commit**: `Add full exam result screen`

---

### T7: Build the mini-exam result component

**What**: `MiniResult` showing percent correct per subject present in the attempt and overall, whole numbers, with no status and no weighted grade.
**Where**: `src/components/MiniResult.tsx`
**Depends on**: T6
**Reuses**: shadcn `Card`, `Progress`; stored `result` from `scorePercent`
**Requirement**: RES-11, RES-12

**Done when**:

- [x] `src/components/MiniResult.test.tsx` asserts the percentages of a seeded mini attempt and the absence of "Aprovada", "Eliminada" and "de 80,00"
- [x] Playwright MCP: open a finished mini attempt's result at 390×844, check the snapshot, no console errors, pt-BR text
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 2 tests pass in `src/components/MiniResult.test.tsx`

**Tests**: component
**Gate**: quick
**Commit**: `Add mini exam result view`

---

### T8: Build the question review screen

**What**: Review screen showing one attempt item at a time: stem, passage when `passage_id`, image when present, options in the attempt's stored order and letters, correct option highlighted, her wrong choice marked, "Em branco" for blank, explanation (markdown) and references, `sourceLine`, "Anterior"/"Próxima" and swipe in attempt order, "Voltar ao resultado".
**Where**: `src/screens/Review.tsx`
**Depends on**: T7
**Reuses**: `materialize` from `src/engine/`, take-exam's question rendering components and swipe handler, `sourceLine` (T2), shadcn `Card`, `Button`
**Requirement**: RES-13, RES-14, RES-15, RES-16, RES-17, RES-18, RES-19, RES-20, RES-21, RES-22

**Done when**:

- [x] `src/screens/Review.test.tsx` covers a seeded attempt with one correct, one wrong, one blank and one passage+image item: stored option order and letters, correct highlighted, wrong marked, "Em branco", explanation and references, official and generated source lines, next/previous order, "Voltar ao resultado" target
- [x] Playwright MCP: open review at 390×844, swipe between questions, check the snapshot, no console errors, pt-BR text
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 10 tests pass in `src/screens/Review.test.tsx`

**Tests**: component
**Gate**: quick
**Commit**: `Add question review screen`

---

### T9: Register the result and review routes

**What**: Replace take-exam's `/result/:id` placeholder with `Result` and add `/result/:id/review/:index` for `Review`.
**Where**: `src/App.tsx` (modify)
**Depends on**: T8
**Reuses**: React Router setup from take-exam
**Requirement**: RES-01, RES-09, RES-10, RES-13, RES-22

**Done when**:

- [x] `e2e/results.spec.ts` covers: finishing a full exam lands on its result; reload keeps the same result; an unknown attempt id redirects to Início; "Revisar questões" opens question 1; "Voltar ao resultado" returns
- [x] Playwright MCP walk of finish → result → review → back at 390×844, no console errors, pt-BR text
- [x] Gate check passes: `npx vitest run --reporter=verbose && npx playwright test`
- [x] Test count: 5 tests pass in `e2e/results.spec.ts`

**Tests**: e2e
**Gate**: full
**Commit**: `Route finished attempts to result and review`

---

### T10: Build the mistakes notebook screen

**What**: "Caderno de erros" screen with the eligible notebook count and count per subject, "Refazer erros" button that runs take-exam's in-progress check ("Descartar o simulado em andamento?") then starts a `mistakes` attempt via `assembleMistakes`; empty state "Nenhuma questão no caderno de erros." with the button disabled.
**Where**: `src/screens/Mistakes.tsx`
**Depends on**: None
**Reuses**: `getNotebook` (T5), `assembleMistakes`, take-exam's check-and-discard function (EXAM-15), shadcn `Card`, `Button`, `AlertDialog`
**Requirement**: RES-31, RES-32, RES-33, RES-38, RES-39

**Done when**:

- [x] `src/screens/Mistakes.test.tsx` asserts: count and per-subject counts; empty state text and disabled button; starting creates a mistakes attempt with up to 10 notebook questions only; ineligible notebook entries excluded; with an attempt in progress the dialog shows "Descartar o simulado em andamento?" and nothing starts until confirmed
- [x] Playwright MCP: open the notebook at 390×844 with and without entries, check snapshots, no console errors, pt-BR text
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 5 tests pass in `src/screens/Mistakes.test.tsx`

**Tests**: component
**Gate**: quick
**Commit**: `Add mistakes notebook screen`

---

### T11: Build the mistakes session screen

**What**: Session screen for a `mistakes` attempt: selecting an option saves the response and immediately shows correct/incorrect, the correct option and the explanation; the response is locked after correction; answering the last question or "Encerrar" finishes via `finishAttempt` and shows "<n> de <m> acertos" with m = answered items.
**Where**: `src/screens/MistakesSession.tsx`
**Depends on**: T10
**Reuses**: take-exam's question rendering, `finishAttempt` (T4), shadcn `Card`, `Button`, `Alert`
**Requirement**: RES-34, RES-35, RES-36, RES-37

**Done when**:

- [x] `src/screens/MistakesSession.test.tsx` asserts: immediate correction with correct option and explanation; tapping another option after correction changes nothing; finishing after the last answer shows "2 de 3 acertos" for a seeded case; "Encerrar" with 2 of 5 answered shows "<n> de 2 acertos" and writes stats only for the 2 answered
- [x] Playwright MCP: answer and end a session at 390×844, check the snapshot, no console errors, pt-BR text
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: 4 tests pass in `src/screens/MistakesSession.test.tsx`

**Tests**: component
**Gate**: quick
**Commit**: `Add mistakes drill session screen`

---

### T12: Register the mistakes routes and Home entry

**What**: Add `/mistakes` and `/mistakes/:id` routes and point Home's "Refazer erros" placeholder at `/mistakes`.
**Where**: `src/App.tsx` (modify)
**Depends on**: T11
**Reuses**: React Router setup
**Requirement**: RES-27, RES-33, RES-36

**Done when**:

- [x] `e2e/mistakes.spec.ts` covers: Home "Refazer erros" opens the notebook; a session drills only notebook questions and ends with the summary; a question answered right in two consecutive sessions leaves the notebook
- [x] Playwright MCP walk Home → notebook → session → summary at 390×844, no console errors, pt-BR text
- [x] Gate check passes: `npx vitest run --reporter=verbose && npx playwright test`
- [x] Test count: 3 tests pass in `e2e/mistakes.spec.ts`

**Tests**: e2e
**Gate**: full
**Commit**: `Route Home to the mistakes notebook`

---

## Checks

**C1** - Finishing a full exam opens the Result screen of that attempt (RES-01, AC 1)
Proof: `npx playwright test e2e/results.spec.ts -g "finishing a full exam opens its result"`

**C2** - A passing full attempt shows "Aprovada" as the most prominent status (RES-02, AC 2)
Proof: run unit | ✓ Result > shows Aprovada as the main status when passing

**C3** - A failing full attempt shows "Eliminada" and every engine reason, one per line, e.g. "Conhecimentos Específicos: 4 acertos, mínimo 5" and "Total 38,25, mínimo 40" (RES-03, AC 3)
Proof: run unit | ✓ Result > shows Eliminada with every reason one per line

**C4** - The total grade reads "52,50 de 80,00" for 52.5 points (RES-04, AC 4)
Proof: run unit | ✓ formatGrade > formats 52.5 of 80 with two decimals and decimal comma

**C5** - One row per profile component, in profile order, with subject, correct/questions, points and minimum (RES-05, AC 5)
Proof: run unit | ✓ Result > lists one row per component in profile order

**C6** - A subject below its minimum is marked below minimum (RES-06, AC 6)
Proof: run unit | ✓ Result > marks rows below the minimum

**C7** - Time spent of 65 min reads "1h 05min" and of 42 min reads "42min" (RES-07, AC 7)
Proof: run unit | ✓ formatTimeSpent > formats hours and minutes

**C8** - A timed-out attempt shows the profile duration, "3h 30min" for 210 min (RES-08, AC 8)
Proof: run unit | ✓ formatTimeSpent > uses the profile duration on timeout

**C9** - Reopening a finished attempt's result shows the stored result, unchanged after the bank changes (RES-09, AC 9)
Proof: run unit | ✓ Result > shows the stored result without recomputing

**C10** - A result route for a missing or unfinished attempt redirects to Início (RES-10, AC 10)
Proof: `npx playwright test e2e/results.spec.ts -g "unknown attempt redirects to Inicio"`

**C11** - A finished mini attempt shows whole-number percent correct per subject and overall (RES-11, AC 1)
Proof: run unit | ✓ MiniResult > shows percent per subject and overall

**C12** - A mini result shows neither "Aprovada", "Eliminada" nor a weighted grade (RES-12, AC 2)
Proof: run unit | ✓ MiniResult > shows no status and no weighted grade

**C13** - "Revisar questões" opens the first question of the attempt in review mode (RES-13, AC 1)
Proof: `npx playwright test e2e/results.spec.ts -g "review opens the first question"`

**C14** - The review shows stem, passage, image and the options in the stored order and letters (RES-14, AC 2)
Proof: run unit | ✓ Review > shows stem passage image and options in stored order

**C15** - The correct option is highlighted as correct (RES-15, AC 3)
Proof: run unit | ✓ Review > highlights the correct option

**C16** - A wrong response marks her chosen option as wrong (RES-16, AC 4)
Proof: run unit | ✓ Review > marks the chosen wrong option

**C17** - A blank item shows "Em branco" as her answer (RES-17, AC 5)
Proof: run unit | ✓ Review > shows Em branco for a blank item

**C18** - The review shows the explanation and the references list (RES-18, AC 6)
Proof: run unit | ✓ Review > shows explanation and references

**C19** - An official question shows "FUNDATEC · Pref. Estrela Velha/RS · 2026 · questão 36" (RES-19, AC 7)
Proof: run unit | ✓ sourceLine > formats an official source

**C20** - Variation and generated questions show "Variação de questão oficial" and "Questão inédita (gerada por IA)" (RES-20, AC 8)
Proof: run unit | ✓ sourceLine > labels variation and generated sources

**C21** - "Próxima"/"Anterior" move to the next/previous item in attempt order (RES-21, AC 9)
Proof: run unit | ✓ Review > navigates in attempt order

**C22** - "Voltar ao resultado" returns to the same attempt's Result screen (RES-22, AC 10)
Proof: `npx playwright test e2e/results.spec.ts -g "back to result returns to the same attempt"`

**C23** - Finishing full, mini and mistakes attempts applies the stats rule to their counted items (RES-23, AC 1)
Proof: run unit | ✓ finishAttempt > writes stats for full mini and mistakes attempts

**C24** - Every counted item gets seen+1 and last_seen_at = finished_at (RES-24, AC 2)
Proof: run unit | ✓ computeAttemptStats > increments seen and sets last_seen_at

**C25** - A correct item increments correct and correct_streak (RES-25, AC 3)
Proof: run unit | ✓ computeAttemptStats > counts a correct item

**C26** - A wrong or blank item sets wrong+1, correct_streak 0 and in_mistakes true (RES-26, AC 4)
Proof: run unit | ✓ computeAttemptStats > counts wrong and blank items as errors

**C27** - A streak reaching 2 sets in_mistakes false (RES-27, AC 5)
Proof: run unit | ✓ computeAttemptStats > leaves the notebook at streak 2

**C28** - Finishing the same attempt twice changes stats once (RES-28, AC 6)
Proof: run unit | ✓ finishAttempt > applies stats once when finished twice

**C29** - Discarding an attempt leaves stats unchanged (RES-29, AC 7)
Proof: run unit | ✓ finishAttempt > leaves stats unchanged on discard

**C30** - A failure inside the finish transaction saves neither result nor stats (RES-30, AC 8)
Proof: run unit | ✓ finishAttempt > rolls back result and stats together

**C31** - The notebook screen shows the eligible in_mistakes count and the count per subject (RES-31, AC 1)
Proof: run unit | ✓ Mistakes > shows notebook count per subject

**C32** - An empty notebook shows "Nenhuma questão no caderno de erros." and disables "Refazer erros" (RES-32, AC 2)
Proof: run unit | ✓ Mistakes > shows the empty state and disables the button

**C33** - "Refazer erros" starts a mistakes attempt with up to 10 questions only from the notebook (RES-33, AC 3)
Proof: run unit | ✓ Mistakes > starts a session with up to 10 notebook questions

**C34** - Selecting an option saves it and immediately shows correctness, the correct option and the explanation (RES-34, AC 4)
Proof: run unit | ✓ MistakesSession > shows the correction right after answering

**C35** - After correction the response cannot change (RES-35, AC 5)
Proof: run unit | ✓ MistakesSession > locks the response after correction

**C36** - Answering the last question and then "Ver resumo" finishes and shows "<n> de <m> acertos" with m = answered items (RES-36, AC 6)
Proof: run unit | ✓ MistakesSession > finishes with the answered summary after the last question

**C48** - "Encerrar" with unanswered items finishes and shows "<n> de <m> acertos" with m = answered items (RES-36, AC 6)
Proof: run unit | ✓ MistakesSession > finishes with the answered summary when ending early

**C37** - Unanswered items of an ended mistakes session change no stats (RES-37, AC 7)
Proof: run unit | ✓ computeAttemptStats > skips unanswered items of a mistakes attempt

**C38** - A notebook question missing from the bank or not eligible is excluded from the count and the session (RES-38, AC 8)
Proof: run unit | ✓ getNotebook > excludes missing and ineligible questions

**C39** - With an attempt in progress, "Refazer erros" asks "Descartar o simulado em andamento?" and starts only after confirmation (RES-39, AC 9)
Proof: run unit | ✓ Mistakes > asks to discard the attempt in progress

**C40** - An attempt with zero answers shows "0,00 de 80,00" and every subject below minimum (RES-40, edge case 1)
Proof: run unit | ✓ Result > shows zero grade for an attempt finished with no answers

**C41** - A subject with fewer items than the profile shows its real item count and the engine's verdict (RES-41, edge case 2)
Proof: run unit | ✓ Result > shows the real item count of a short subject

**C42** - A notebook question answered correctly inside a full attempt advances its streak toward leaving the notebook (RES-42, edge case 3)
Proof: run unit | ✓ computeAttemptStats > advances the streak of a notebook question in a full attempt

**C43** - Home with a mistakes attempt in progress titles the card "Refazer erros" and resumes at /mistakes/:id (RES-43)
Proof: run unit | ✓ Home > shows the mistakes label and resumes at the mistakes route

**C44** - The Result screen of an ended-early mistakes attempt (5 items, 2 answered, 1 right) shows "Geral: 50% (1 de 2)" under its own title (RES-44)
Proof: run unit | ✓ Result > shows only the answered items of an ended mistakes attempt

**C45** - Home weakest subject ignores the items skipped in an ended mistakes attempt (RES-45)
Proof: run unit | ✓ homeSummary > weakest subject ignores the items skipped in an ended mistakes attempt

**C46** - The mistakes summary reads "0 de 1 acerto" and "1 de 1 acerto" for one answered item and "2 de 2 acertos" for two (RES-46)
Proof: run unit | ✓ MistakesSession > words the summary in singular for one answered item and plural otherwise

**C47** - Answering the last mistakes question shows its correction and explanation first and the summary only after "Ver resumo" (RES-47)
Proof: run unit | ✓ MistakesSession > shows the last correction before the summary

**C49** - The review of a voided question shows "Anulada — conta como acerto" and no right or wrong mark, for a chosen option, a blank item and the stored answer (RES-48)
Proof: run unit | ✓ Review > marks a voided question as Anulada instead of right or wrong

**C50** - The mistakes session marks a voided question "Anulada — conta como acerto", not Correta/Incorreta, and counts it as a hit (RES-49)
Proof: run unit | ✓ MistakesSession > marks a voided question as Anulada and counts it as a hit

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** verification fixes decided by the user's delegation 2026-12-10 - F3: the singular "1 de 1 acerto" / "0 de 1 acerto" stays (RES-46, C46); F4: the last mistakes answer shows its correction first and the summary comes from an explicit "Ver resumo" button, "Encerrar" still ends early (RES-47, C47); F5: a voided question counts as correct and shows "Anulada — conta como acerto" in review and session (RES-48, RES-49, C49, C50); F1/F2 added RES-43 to RES-45 (C43 to C45); approved criteria untouched
**Dispatched:** batches 1–2 returned (HEAD 58ae5fa); Verifier dispatched 2026-12-10 (no capture cited, no screens sub-agent)
**Walked:** e2e-mode build (`npm run build -- --mode e2e`, `vite preview --outDir dist-e2e --port 4180`, unregister stale service worker), 390x844. Full exam: Home → "Simulado completo" → "Começar" on the shortage notice → answer 27 of 40 → grid → "Finalizar" (13 em branco) → `/result/<id>` shows "Eliminada", "12,00 de 80,00", 4 reasons, 6-row table → "Revisar questões" steps 40 questions → "Voltar ao resultado". Mini: Home → "Mini-simulado" → 10 questões → finish → "Resultado do mini-simulado" with percent per subject, no status. Notebook: Home → "Refazer erros" → `/mistakes` "35 questões no caderno de erros" → "Refazer erros" session of 10 → feedback shows at once → "Encerrar" → "0 de 2 acertos". No console errors; all pt-BR. Empty notebook state is covered by e2e only.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3

Phase 1:  T1 ------→ T2 ------→ T3 ------→ T4 ------→ T5
Phase 2:  T6 ------→ T7 ------→ T8 ------→ T9
Phase 3:  T10 -----→ T11 -----→ T12
```

Execution is strictly sequential - there is no intra-phase parallelism. The 12 tasks pack into two batches of whole phases: batch 1 = Phase 1 (5 tasks), batch 2 = Phases 2 and 3 (7 tasks).
