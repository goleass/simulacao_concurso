# Study Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: none - stack and structure fixed by the PRD and `.specs/STATE.md` AD-001 (names), AD-002 (ownership), AD-004 (shadcn/ui), AD-005 (tests)
**Status**: Approved
**Approved**: 2026-12-09 - user: "aprovado, pode começar pela foundation"
**Build**: `npm run build; npm run lint; npm run validate`
**Run unit**: `npx vitest run src/study src/db/reviews.test.ts src/screens/PracticeSetup.test.tsx src/screens/PracticeSession.test.tsx src/screens/DraftReview.test.tsx src/screens/Performance.test.tsx scripts/apply-reviews.test.ts --reporter=verbose`

Preconditions: `foundation`, `engine`, `take-exam` and `results` are executed. This feature reuses `assemblePractice` and `nextStats` (engine), the Dexie `attempts`/`stats`/`reviews`/`settings` tables and the discard-confirmation flow (take-exam), the stats-writing helper and the immediate-correction question view of the `mistakes` mode (results). Every test name starts with its requirement ID so a proof line selects exactly one test.

---

## Test Coverage Matrix

> Generated from project guidelines and spec - confirm before Execute. Guidelines found: `CLAUDE.md` (Playwright MCP check for every UI change, pt-BR UI text), `.specs/STATE.md` AD-005 (test stack). No tests exist yet in the repo; strong defaults applied.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Domain logic (`src/study/*.ts`: practice service, pending drafts, performance) | unit | All branches; 1:1 to spec ACs; every listed edge case | `src/study/*.test.ts` | `npx vitest run src/study --reporter=verbose` |
| Data access (`src/db/reviews.ts`) | unit (fake-indexeddb) | Upsert, list, export payload, empty table | `src/db/reviews.test.ts` | `npx vitest run src/db/reviews.test.ts --reporter=verbose` |
| Screens (`src/screens/*.tsx`) | unit (Testing Library, jsdom) | Every control's gesture and result, every empty state, every pt-BR string the spec quotes | `src/screens/<Screen>.test.tsx` | `npx vitest run src/screens/<Screen>.test.tsx --reporter=verbose` |
| Routes and full flows (resume, download, reload) | e2e (Playwright, 390×844) | Happy path + resume/reload + error path per story | `e2e/<flow>.spec.ts` | `npx playwright test e2e/<flow>.spec.ts` |
| Repo script (`scripts/apply-reviews.ts`) | unit over a temp copy of a fixture bank | Every STD-23..STD-29 branch; no write on invalid input | `scripts/apply-reviews.test.ts` | `npx vitest run scripts/apply-reviews.test.ts --reporter=verbose` |
| Fixture data / npm script entries / route table | none | build gate only | - | build gate only |

## Gate Check Commands

> Generated from AD-005 - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts` |
| Full | After tasks with e2e tests | `npx vitest run && npx playwright test e2e/practice.spec.ts e2e/draft-review.spec.ts e2e/performance.spec.ts` |
| Build | After phase completion or config/data-only tasks | `npm run build && npm run lint && npm run validate && npx vitest run` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Practice

```
T1 → T2 → T3 → T4
```

### Phase 2: Draft review

```
T5 → T6 → T7 → T8 → T9
```

### Phase 3: Apply reviews script

```
T10 → T11
```

### Phase 4: Performance

```
T12 → T13 → T14
```

---

## Task Breakdown

### T1: Create the practice session service

**What**: `startPractice(subject, topic | null)`, `answerPractice(attemptId, index, option)` and `endPractice(attemptId)` over Dexie: start builds a `mode: "practice"` attempt with `assemblePractice` (respecting `settings.official_only`) and returns `{ empty: true }` without writing when nothing is eligible; answer saves the response and writes `stats` through the `results` stats helper in one transaction; end sets `finished_at` and returns `{ answered, correct }`, leaving unanswered items out of `stats`.
**Where**: `src/study/practice.ts`
**Depends on**: None
**Reuses**: `assemblePractice`, `nextStats` (engine); results' stats-writing helper; take-exam's attempt persistence
**Requirement**: STD-02, STD-03, STD-04, STD-05, STD-07, STD-08, STD-09, STD-10, STD-12

**Done when**:

- [x] Unit tests (fake-indexeddb) named `STD-02 …`, `STD-03 …`, `STD-04 …`, `STD-05 …`, `STD-07 …`, `STD-10 …`, `STD-12 …` pass, one per AC
- [x] Gate check passes: `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts`
- [x] Test count: ≥ 7 new tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add practice session service`

---

### T2: Create the practice setup screen

**What**: "Treino" screen listing the active profile's subjects; after a subject, "Todos os tópicos" plus that subject's topics from `data/topics.json`; "Começar" calls `startPractice`; shows "Nenhuma questão disponível para este filtro." on an empty result; when another attempt is in progress, a shadcn `AlertDialog` asks to discard it first.
**Where**: `src/screens/PracticeSetup.tsx`
**Depends on**: T1
**Reuses**: shadcn `Button`, `RadioGroup`/`Select`, `AlertDialog`; take-exam's discard-confirmation copy
**Requirement**: STD-01, STD-05, STD-11

**Done when**:

- [x] Component tests `STD-01 …`, `STD-05 …`, `STD-11 …` pass
- [x] Playwright MCP: screen opened at 390×844, subject and topic chosen, empty-filter message seen, no console errors
- [x] All visible text is pt-BR
- [x] Gate check passes: `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts`
- [x] Test count: ≥ 3 new tests pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add practice setup screen`

---

### T3: Create the practice session screen

**What**: Session view using the immediate-correction question view: selecting an option locks the options, marks hers correct or wrong, highlights the correct one and shows explanation and references; "Próxima" advances; "Encerrar" (and "Próxima" on the last question) shows the summary "<n> respondidas, <c> acertos" with no grade.
**Where**: `src/screens/PracticeSession.tsx`
**Depends on**: T2
**Reuses**: results' immediate-correction question view for `mistakes`; shadcn `Card`, `Button`
**Requirement**: STD-06, STD-08, STD-09

**Done when**:

- [x] Component tests `STD-06 …`, `STD-08 …`, `STD-09 …` pass
- [x] Playwright MCP: one question answered wrong, correction and explanation visible, "Encerrar" shows the summary, no console errors
- [x] All visible text is pt-BR
- [x] Gate check passes: `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts`
- [x] Test count: ≥ 3 new tests pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add practice session screen`

---

### T4: Wire practice routes and cover the flow end to end

**What**: Routes `/practice` and `/practice/:id`, Home's "Treino" button pointing to them instead of the placeholder, and an e2e spec covering answer → correction, "Encerrar" with unanswered items, reload-resume and discard confirmation.
**Where**: `e2e/practice.spec.ts`
**Depends on**: T3
**Reuses**: take-exam's router file (route entries added there)
**Requirement**: STD-06, STD-10, STD-11, STD-12

**Done when**:

- [x] E2E tests `STD-06 …`, `STD-10 …`, `STD-11 …`, `STD-12 …` pass
- [x] Playwright MCP: Home → Treino → session → reload resumes the same question, no console errors
- [x] Gate check passes: `npx vitest run && npx playwright test e2e/practice.spec.ts e2e/draft-review.spec.ts e2e/performance.spec.ts` (draft-review and performance specs may not exist yet; run what exists)
- [x] Test count: ≥ 4 new e2e tests pass

**Tests**: e2e
**Gate**: full
**Commit**: `Wire practice routes`

---

### T5: Create the pending-drafts selector

**What**: Pure `pendingDrafts(questions, reviews)` returning drafts in bank load order (file name, then position) that have no review or whose `updated_at` is later than their latest review's `date`, plus `reviewCounts` → `{ pending, decided }`.
**Where**: `src/study/drafts.ts`
**Depends on**: None
**Reuses**: question loader from foundation
**Requirement**: STD-14, STD-19

**Done when**:

- [x] Unit tests `STD-14 …` (no review, older review, newer review, non-draft excluded) and `STD-19 …` pass
- [x] Gate check passes: `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts`
- [x] Test count: ≥ 5 new tests pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add pending drafts selector`

---

### T6: Create the reviews repository

**What**: `saveReview(question_id, decision, comment)` that keeps only the latest decision per question (`put` keyed by `question_id`), `listReviews()`, and `buildExport(now)` returning `{ filename: "reviews-YYYY-MM-DD.json", body: { exported_at, reviews: [...] } }`.
**Where**: `src/db/reviews.ts`
**Depends on**: T5
**Reuses**: Dexie `reviews` table from take-exam
**Requirement**: STD-15, STD-17, STD-18, STD-21

**Done when**:

- [x] Unit tests (fake-indexeddb) `STD-15 …`, `STD-17 …`, `STD-18 …`, `STD-21 …` pass
- [x] Gate check passes: `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts`
- [x] Test count: ≥ 4 new tests pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add reviews repository`

---

### T7: Create the draft review screen

**What**: "Revisão de rascunhos" showing one pending draft (subject, topic, passage, stem, image, options in file order with the correct one highlighted, explanation, references, source), pending/decided counts, "Aprovar", "Tem problema" with a shadcn `Dialog` whose confirm stays disabled while the comment is blank, the empty state "Nenhum rascunho para revisar.", and "Exportar decisões" (disabled when `reviews` is empty) that downloads the export as a Blob.
**Where**: `src/screens/DraftReview.tsx`
**Depends on**: T6
**Reuses**: shared markdown renderer and passage block from take-exam; shadcn `Card`, `Dialog`, `Textarea`, `Button`, `Badge`
**Requirement**: STD-13, STD-15, STD-16, STD-17, STD-19, STD-20, STD-21, STD-22

**Done when**:

- [x] Component tests `STD-13 …`, `STD-16 …`, `STD-19 …`, `STD-20 …`, `STD-22 …` pass
- [x] Playwright MCP: one draft approved, one flagged with a comment, empty state seen, no console errors
- [x] All visible text is pt-BR
- [x] Gate check passes: `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts`
- [x] Test count: ≥ 5 new tests pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add draft review screen`

---

### T8: Add an e2e fixture bank with drafts

**What**: `e2e/fixtures/data/questions/drafts.json` with 2 valid draft questions (one with a `passage_id` that exists in `e2e/fixtures/data/passages/`), picked up by foundation's e2e fixture bank (FND-34: `--mode e2e` reads `e2e/fixtures/data/`). Add only the file.
**Where**: `e2e/fixtures/data/questions/drafts.json`
**Depends on**: T7
**Reuses**: foundation's question loader and `playwright.config.ts`
**Requirement**: STD-13

**Done when**:

- [x] The production build contains no fixture question (`grep -L` on `dist/` finds none of the fixture ids)
- [x] Gate check passes: `npm run build && npm run lint && npm run validate && npx vitest run`

**Tests**: none
**Gate**: build
**Commit**: `Add e2e draft fixtures`

---

### T9: Wire the draft review route and cover it end to end

**What**: Route `/review`, Home's "Revisão de rascunhos" shortcut pointing to it, and an e2e spec: approve the first fixture draft, flag the second with a comment, export, and read the downloaded file.
**Where**: `e2e/draft-review.spec.ts`
**Depends on**: T8
**Reuses**: take-exam's router file
**Requirement**: STD-13, STD-15, STD-17, STD-21

**Done when**:

- [x] E2E tests `STD-13 …`, `STD-21 …` pass; the downloaded file is named `reviews-YYYY-MM-DD.json` and holds 2 reviews
- [x] Playwright MCP: Home → Revisão de rascunhos → approve → flag → export, no console errors
- [x] Gate check passes: `npx vitest run && npx playwright test e2e/practice.spec.ts e2e/draft-review.spec.ts`
- [x] Test count: ≥ 2 new e2e tests pass

**Tests**: e2e
**Gate**: full
**Commit**: `Wire draft review route`

---

### T10: Create the apply-reviews script

**What**: `scripts/apply-reviews.ts <file> [--root <dir>]`: validates the export with Zod (exit 1, no write, on bad JSON or shape); `approve` on a `draft` → `status: "reviewed"`, `updated_at` today; `approve` on non-draft → "already <status>"; `problem` → unchanged, prints id, file and comment; unknown id → printed, others applied, exit 0; writes each touched file with 2-space JSON preserving order and fields; prints approved/flagged/skipped/unknown counts.
**Where**: `scripts/apply-reviews.ts`
**Depends on**: None
**Reuses**: `src/schemas/question.ts`; file reading helpers from `scripts/validate.ts`
**Requirement**: STD-23, STD-24, STD-25, STD-26, STD-27, STD-28, STD-29

**Done when**:

- [x] Unit tests over a temp copy of a fixture bank (`scripts/__fixtures__/bank/`) named `STD-23 …` through `STD-29 …` pass
- [x] Gate check passes: `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts`
- [x] Test count: ≥ 7 new tests pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add apply-reviews script`

---

### T11: Register the apply-reviews npm script

**What**: `"apply-reviews": "tsx scripts/apply-reviews.ts"` in `package.json`, and a test that runs `npm run apply-reviews -- <export>` on a temp copy and then the validator on that copy, expecting exit 0 from both.
**Where**: `package.json`
**Depends on**: T10
**Reuses**: `npm run validate` (foundation), pointed at the temp copy through its root option or cwd
**Requirement**: STD-28

**Done when**:

- [x] Test `STD-28 applied bank passes validate` in `scripts/apply-reviews.test.ts` passes
- [x] Gate check passes: `npm run build && npm run lint && npm run validate && npx vitest run`

**Tests**: unit
**Gate**: build
**Commit**: `Register apply-reviews npm script`

---

### T12: Create the performance calculations

**What**: Pure `subjectPerformance`, `topicPerformance`, `weakestTopics` and `gradeSeries` over `stats`, the bank and finished attempts of the active profile: percent = `round(100 × correct / (correct + wrong))`, `null` ("sem dados") with no answers, weakest = 5 lowest among topics with ≥ 3 answers (ties: more answers, then name), stats of questions not in the bank ignored, grades of finished `full` attempts ordered by `finished_at`.
**Where**: `src/study/performance.ts`
**Depends on**: None
**Reuses**: profile and topics loaders from foundation
**Requirement**: STD-30, STD-31, STD-32, STD-33, STD-34, STD-38

**Done when**:

- [x] Unit tests `STD-30 …`, `STD-31 …`, `STD-32 …` (including the tie rule), `STD-33 …`, `STD-34 …`, `STD-38 …` pass
- [x] Gate check passes: `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts`
- [x] Test count: ≥ 7 new tests pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add performance calculations`

---

### T13: Create the performance screen

**What**: "Desempenho" with per-subject bars (shadcn `Progress`), per-topic list with percent and answer count, the weakest-topics list, the line of full-exam grades (shadcn `Chart`), "sem dados" rows, and the empty states "Ainda não há dados. Faça um treino ou simulado.", "Responda mais questões para ver os tópicos mais fracos." and "Nenhum simulado completo finalizado.".
**Where**: `src/screens/Performance.tsx`
**Depends on**: T12
**Reuses**: shadcn `Card`, `Progress`, `Chart`
**Requirement**: STD-33, STD-34, STD-35, STD-36, STD-37

**Done when**:

- [x] Component tests `STD-35 …`, `STD-36 …`, `STD-37 …` pass
- [x] Playwright MCP: screen opened empty and with seeded data at 390×844, no console errors
- [x] All visible text is pt-BR
- [x] Gate check passes: `npx vitest run src/study src/db/reviews.test.ts src/screens scripts/apply-reviews.test.ts`
- [x] Test count: ≥ 3 new tests pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add performance screen`

---

### T14: Wire the performance route and cover it end to end

**What**: Route `/performance`, Home's "Desempenho" shortcut pointing to it, and an e2e spec that answers practice questions and then sees the subject percent on "Desempenho".
**Where**: `e2e/performance.spec.ts`
**Depends on**: T13
**Reuses**: take-exam's router file; practice flow from T4
**Requirement**: STD-30

**Done when**:

- [x] E2E test `STD-30 …` passes
- [x] Playwright MCP: Home → Treino (2 answers) → Desempenho shows the subject percent, no console errors
- [x] Gate check passes: `npx vitest run && npx playwright test e2e/practice.spec.ts e2e/draft-review.spec.ts e2e/performance.spec.ts`
- [x] Test count: ≥ 1 new e2e test passes

**Tests**: e2e
**Gate**: full
**Commit**: `Wire performance route`

---

## Checks

**C1** - "Treino" lists the profile's 6 subjects and, after one is chosen, "Todos os tópicos" plus that subject's topics (STD-01, AC 1)
Proof: run unit | ✓ STD-01 lists profile subjects then all-topics plus subject topics

**C2** - A practice session holds min(10, eligible) questions: 10 from a bank of 12, 4 from a bank of 4 (STD-02, AC 2)
Proof: run unit | ✓ STD-02 session size is min of 10 and eligible

**C3** - No `draft` or `voided` question is ever in a practice session (STD-03, AC 3)
Proof: run unit | ✓ STD-03 practice excludes draft and voided

**C4** - With "só oficiais" on, a practice session holds only `official` questions (STD-04, AC 4)
Proof: run unit | ✓ STD-04 official-only setting keeps only official questions

**C5** - An empty filter shows "Nenhuma questão disponível para este filtro." and creates no attempt (STD-05, AC 5)
Proof: run unit | ✓ STD-05 empty filter shows message and creates no attempt

**C6** - Selecting an option locks the options, marks hers wrong, highlights the correct one and shows the explanation (STD-06, AC 6)
Proof: `npx playwright test e2e/practice.spec.ts -g "STD-06"`

**C7** - Answering writes the question's `stats` (`wrong` 1 after a wrong answer) before "Próxima" is enabled (STD-07, AC 7)
Proof: run unit | ✓ STD-07 answer writes stats before next

**C8** - "Encerrar" shows "<n> respondidas, <c> acertos" and no grade (STD-08, AC 8)
Proof: run unit | ✓ STD-08 encerrar shows answered and correct summary without grade

**C9** - "Próxima" on the last question shows the same summary (STD-09, AC 9)
Proof: run unit | ✓ STD-09 next on last question shows summary

**C10** - Unanswered items after "Encerrar" have no `stats` row and are not in the mistakes notebook (STD-10, AC 10)
Proof: `npx playwright test e2e/practice.spec.ts -g "STD-10"`

**C11** - Starting practice with an attempt in progress asks to discard it; confirming deletes the old attempt (STD-11, AC 11)
Proof: `npx playwright test e2e/practice.spec.ts -g "STD-11"`

**C12** - Reloading during practice resumes the same questions, option order and answers (STD-12, AC 12)
Proof: `npx playwright test e2e/practice.spec.ts -g "STD-12"`

**C13** - Draft review shows one draft with its passage, options in file order and the correct one highlighted (STD-13, AC 1)
Proof: `npx playwright test e2e/draft-review.spec.ts -g "STD-13"`

**C14** - A draft is pending with no review, or with `updated_at` later than its latest review; otherwise not (STD-14, AC 2)
Proof: run unit | ✓ STD-14 pending when unreviewed or updated after review

**C15** - "Aprovar" saves `{ decision: "approve", comment: "" }` for that question (STD-15, AC 3)
Proof: run unit | ✓ STD-15 approve saves approve decision with empty comment

**C16** - "Tem problema" keeps confirm disabled while the comment is empty or whitespace (STD-16, AC 4)
Proof: run unit | ✓ STD-16 problem confirm disabled for blank comment

**C17** - Confirming "Tem problema" saves `{ decision: "problem", comment }` (STD-17, AC 5)
Proof: run unit | ✓ STD-17 problem saves decision with comment

**C18** - Reviewing a question twice leaves one row in `reviews`, holding the latest decision (STD-18, AC 6)
Proof: run unit | ✓ STD-18 second review replaces the first

**C19** - The screen shows the pending count and the saved-decisions count (STD-19, AC 7)
Proof: run unit | ✓ STD-19 shows pending and decided counts

**C20** - With no pending draft it shows "Nenhum rascunho para revisar." and "Exportar decisões" stays enabled when reviews exist (STD-20, AC 8)
Proof: run unit | ✓ STD-20 empty state keeps export enabled with reviews

**C21** - "Exportar decisões" downloads `reviews-YYYY-MM-DD.json` with `exported_at` and every review (STD-21, AC 9)
Proof: `npx playwright test e2e/draft-review.spec.ts -g "STD-21"`

**C22** - "Exportar decisões" is disabled when `reviews` is empty (STD-22, AC 10)
Proof: run unit | ✓ STD-22 export disabled with no reviews

**C23** - An `approve` on a `draft` sets `status` `reviewed` and `updated_at` to today (STD-23, AC 1)
Proof: run unit | ✓ STD-23 approve turns draft into reviewed dated today

**C24** - A `problem` decision leaves the question byte-identical and prints id, file and comment (STD-24, AC 2)
Proof: run unit | ✓ STD-24 problem leaves question unchanged and prints comment

**C25** - An `approve` on a non-draft leaves it unchanged and prints "already official" (STD-25, AC 3)
Proof: run unit | ✓ STD-25 approve on non-draft prints already status

**C26** - An unknown id is printed, the other decisions apply and the exit code is 0 (STD-26, AC 4)
Proof: run unit | ✓ STD-26 unknown id reported and others applied

**C27** - A file that is not JSON, or of the wrong shape, exits 1 and writes no file (STD-27, AC 5)
Proof: run unit | ✓ STD-27 invalid export exits 1 without writing

**C28** - After the script, every other field and the question order are unchanged and the validator exits 0 on the bank (STD-28, AC 6)
Proof: run unit | ✓ STD-28 applied bank passes validate

**C29** - The script prints approved, flagged, skipped and unknown counts (STD-29, AC 7)
Proof: run unit | ✓ STD-29 prints decision counts

**C30** - "Desempenho" shows each subject's percent as round(100 × correct / (correct + wrong)): 2 of 3 → 67% (STD-30, AC 1)
Proof: run unit | ✓ STD-30 subject percent is rounded correct over answers

**C31** - Each topic shows its percent and its answer count (STD-31, AC 2)
Proof: run unit | ✓ STD-31 topic percent with answer count

**C32** - The weakest list holds the 5 lowest topics with ≥ 3 answers, ties by more answers then name (STD-32, AC 3)
Proof: run unit | ✓ STD-32 weakest five with tie rule

**C33** - Full-exam grades of the active profile are plotted in `finished_at` order (STD-33, AC 4)
Proof: `npx playwright test e2e/performance.spec.ts -g "STD-33"`

**C34** - A subject or topic with no answers shows "sem dados", not 0% (STD-34, AC 5)
Proof: run unit | ✓ STD-34 subject and topic without answers show sem dados and not 0%

**C35** - With empty `stats` and no finished full attempt the screen shows "Ainda não há dados. Faça um treino ou simulado." (STD-35, AC 6)
Proof: run unit | ✓ STD-35 empty performance message

**C36** - With no topic at ≥ 3 answers the list is replaced by "Responda mais questões para ver os tópicos mais fracos." (STD-36, AC 7)
Proof: run unit | ✓ STD-36 weakest list hidden below three answers

**C37** - With no finished full attempt the line is replaced by "Nenhum simulado completo finalizado." (STD-37, AC 8)
Proof: run unit | ✓ STD-37 grades line replaced without full attempts

**C38** - `stats` rows of questions missing from the bank change no Performance figure (STD-38, Edge 1)
Proof: run unit | ✓ STD-38 stats of removed questions ignored

**C39** - A draft whose latest review is `problem` is pending again when `updated_at` is on or after the review date; an `approve` needs a later `updated_at` (STD-39, AC 11)
Proof: run unit | ✓ STD-39 a problem review returns the draft on the same day, an approve does not

**C40** - A schema-invalid question in any bank file (even an untouched one, or a `null` item) makes the script exit 1 and write no file (STD-40, AC 8)
Proof: run unit | ✓ STD-40 invalid question exits 1 without writing

**C41** - `stats` rows only for questions missing from the bank, with no finished full attempt, show "Ainda não há dados. Faça um treino ou simulado." and no "sem dados" rows (STD-41, Edge 1)
Proof: run unit | ✓ STD-41 stats of removed questions alone show the empty message

**C42** - A draft decided in the review session is not shown again in it even when STD-39 makes it pending (flagged on its `updated_at` day); the next pending draft is shown, and after a reload the flagged draft is pending again (STD-42, AC 12)
Proof: `npx playwright test e2e/draft-review.spec.ts -g "STD-42"`

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** (user delegated, fixer pass) a draft decided in the review session is not shown again in it, the screen advances to the next pending draft not decided in the session while the counters follow the selector (STD-42, C42, e2e with a fixed clock, no new fixture so fixture counts are unchanged); a `problem`-flagged draft is pending again when `updated_at` is on or after the review date, an `approve` keeps "later than" (STD-39); `apply-reviews` validates every question of every bank file with the question schema before writing, any invalid item (null, answer out of range) exits 1 with nothing written, untouched items never dropped or reformatted (STD-40); the Performance empty message depends on stats of questions that exist in the bank (STD-41); the discard dialog says "treino" for a practice in progress; unused `ComingSoon` route removed; C33 proof moved to `e2e/performance.spec.ts` and C34 to a `Performance.test.tsx` test
**Dispatched:** batches 1–2 returned (HEAD 04e4278); Verifier dispatched 2026-12-10 (no capture cited, no screens sub-agent)
**Walked:** e2e-mode build (`npm run build -- --mode e2e`, `vite preview --outDir dist-e2e --port 4180`, stale service worker unregistered), 390x844. Treino: Home → "Treino" → radio "Informática" → "Começar" → `/practice/<id>` "1 de 5" → answer shows "Errada (sua resposta)"/"Correta", "Incorreta", explanation, "Referências" → "Próxima" → "Encerrar" → summary → "Início". Revisão: Home → "Revisão de rascunhos" `/review` "4 rascunhos pendentes | 0 decisões salvas", "Exportar decisões" disabled → "Aprovar" → "Tem problema" dialog (Confirmar disabled while empty) → counters "2 rascunhos pendentes | 2 decisões salvas" → export downloads `reviews-<date>.json`. Desempenho: Home → "Desempenho" `/performance`; empty DB shows "Ainda não há dados. Faça um treino ou simulado."; with seeded stats and two finished full attempts (seed via IndexedDB) shows subject percents, weakest list, per-topic rows and a 2-point chart (42,50 and 55,25 de 80). No console errors; all pt-BR.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4

Phase 1:  T1 ------→ T2 ------→ T3 ------→ T4
Phase 2:  T5 ------→ T6 ------→ T7 ------→ T8 ------→ T9
Phase 3:  T10 -----→ T11
Phase 4:  T12 -----→ T13 -----→ T14
```

Execution is strictly sequential - there is no intra-phase parallelism. Batches (~7 tasks, whole phases): batch 1 = Phases 1–2 (9 tasks), batch 2 = Phases 3–4 (5 tasks).
