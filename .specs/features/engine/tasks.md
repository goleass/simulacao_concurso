# Engine Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: none - pure functions; the stack is fixed by the PRD and `.specs/STATE.md` AD-001 (names), AD-002 (ownership), AD-005 (tests)
**Status**: Approved
**Approved**: 2026-12-09 - user: "aprovado, pode começar pela foundation"
**Build**: `npm run build; npm run lint`
**Run unit**: `npx vitest run src/engine --reporter=verbose`

Preconditions: `foundation` is executed - `src/schemas/question.ts` and `src/schemas/profile.ts` export the parsed `Question` and `Profile` types, and Vitest is configured. Every test name starts with its requirement ID so a check selects it by the line Vitest prints.

---

## Test Coverage Matrix

> Generated from the spec and AD-005 - confirm before Execute. Guidelines found: `CLAUDE.md`, `.specs/STATE.md` AD-005; no test files exist yet - strong defaults applied.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Engine domain logic (`src/engine/*.ts`) | unit | All branches; 1:1 to ENG ACs; every listed edge case has a test; RNG injected, no global mocks | `src/engine/*.test.ts` | `npx vitest run src/engine --reporter=verbose` |
| Engine types (`src/engine/types.ts`) | none | - (build gate only) | - | `npm run build` |

## Gate Check Commands

> Generated from AD-005 - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npx vitest run src/engine --reporter=verbose` |
| Full | No e2e in this feature; same as Quick | `npx vitest run src/engine --reporter=verbose` |
| Build | After each phase and type-only tasks | `npm run build && npm run lint && npx vitest run` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Primitives

Types, random source, eligibility and the stats rule - everything later tasks build on.

```
T1 → T2
T1 → T3
T1 → T4
```

### Phase 2: Full exam assembly

Family picking, ordering, assembly and replay of a stored attempt.

```
T2 → T5
T3 → T5
T4 → T5
T5 → T6 → T7 → T8
```

### Phase 3: Other modes

Mini, practice and mistakes reuse the full-exam pipeline.

```
T8 → T9 → T10
```

### Phase 4: Scoring and purity

```
T10 → T11 → T12 → T13
```

---

## Task Breakdown

### T1: Define engine types

**What**: Declare the engine's plain-data types: `Rng`, `Item` (`question_id`, `option_order`, `response: number | null`, `flagged`), `QuestionStats`, `StatsMap`, `EngineSettings` (`officialOnly`), `Shortage`, `AssembleResult` (`items`, `shortages`), `ComponentScore`, `FullScore` (`components`, `total`, `status`, `reasons`, `missing`), `PercentScore`, `Outcome`.
**Where**: `src/engine/types.ts`
**Depends on**: None
**Reuses**: `Question` and `Profile` types from `src/schemas/`
**Requirement**: ENG-04, ENG-18, ENG-32, ENG-37

**Done when**:

- [x] Types exported, field names per AD-001 (`question_id`, `option_order`, `in_mistakes`, `correct_streak`, `last_seen_at`)
- [x] `npm run build` passes

**Tests**: none
**Gate**: build
**Commit**: `Add engine types`

---

### T2: Implement random source and Fisher–Yates shuffle

**What**: `defaultRng()` drawing `Uint32 / 2^32` from `crypto.getRandomValues`, `randomInt(rng, n)`, and `shuffle(array, rng)` returning a new array by Fisher–Yates.
**Where**: `src/engine/shuffle.ts`
**Depends on**: T1
**Reuses**: -
**Requirement**: ENG-16

**Done when**:

- [x] `shuffle` with a seeded stub rng returns the permutation Fisher–Yates produces for that sequence; input is not mutated
- [x] `defaultRng` returns values in [0, 1) and calls `crypto.getRandomValues`
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 2 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add Fisher-Yates shuffle with injectable random source`

---

### T3: Implement eligibility filter

**What**: `isEligible(question, subject, settings)` and `eligibleQuestions(questions, subject, settings)`: `official` or `reviewed`, same subject; only `official` when `officialOnly`.
**Where**: `src/engine/eligibility.ts`
**Depends on**: T1
**Reuses**: -
**Requirement**: ENG-01, ENG-03

**Done when**:

- [x] A bank with one question per status and two subjects returns only `official`/`reviewed` of the requested subject
- [x] With `officialOnly` true only `official` returns
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 2 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add question eligibility filter`

---

### T4: Implement stats transition

**What**: `nextStats(prev | undefined, outcome, now)` per ENG-37..40.
**Where**: `src/engine/stats.ts`
**Depends on**: T1
**Reuses**: -
**Requirement**: ENG-37, ENG-38, ENG-39, ENG-40

**Done when**:

- [x] `seen` and `last_seen_at` updated on every outcome, starting from `undefined`
- [x] wrong and blank: `wrong+1`, streak 0, `in_mistakes` true
- [x] correct: `correct+1`, streak+1
- [x] wrong → correct → correct leaves the notebook; wrong → correct → wrong stays
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add stats transition rule`

---

### T5: Implement family picking and priority bands

**What**: `pickFamilies(questions, stats, count, rng)`: group eligible questions by `family`, choose one member per family avoiding the latest-seen member when the family has 2+ members, rank families never-seen → in-mistakes → oldest `last_seen_at`, random within band, take `count`.
**Where**: `src/engine/families.ts`
**Depends on**: T2, T3, T4
**Reuses**: `shuffle`, `randomInt` from `src/engine/shuffle.ts`
**Requirement**: ENG-05, ENG-06, ENG-07

**Done when**:

- [x] No two returned questions share a family
- [x] A 2-member family never yields its latest-seen member; a 1-member family yields its only member even if last seen
- [x] Band order holds: never-seen before in-mistakes before seen; seen ordered by oldest `last_seen_at`; all-seen still fills
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add family picking with priority bands`

---

### T6: Implement ordering and item creation

**What**: `orderAndBuildItems(profile, picked, rng)`: subjects in profile order, random order within subject, questions sharing a non-null `passage_id` kept consecutive, each item with `option_order` shuffled (identity when `lock_options`), `response: null`, `flagged: false`.
**Where**: `src/engine/order.ts`
**Depends on**: T5
**Reuses**: `shuffle` from `src/engine/shuffle.ts`
**Requirement**: ENG-10, ENG-11, ENG-12, ENG-13, ENG-14

**Done when**:

- [x] Subject blocks follow profile order
- [x] Two different seeds yield different within-subject orders
- [x] Same-`passage_id` questions are adjacent
- [x] Unlocked questions get a permutation of `0..n-1` (4 and 5 options); locked get identity
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 5 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add question ordering and option shuffle`

---

### T7: Implement full exam assembly and shortage message

**What**: `assembleFull(profile, questions, stats, settings, rng)` returning `{ items, shortages }`, and `formatShortage(shortage)` with the exact pt-BR singular/plural strings.
**Where**: `src/engine/assemble.ts`
**Depends on**: T6
**Reuses**: `eligibleQuestions`, `pickFamilies`, `orderAndBuildItems`
**Requirement**: ENG-04, ENG-08, ENG-09

**Done when**:

- [x] Montenegro profile with enough families returns 40 items split 5/5/10/5/5/10
- [x] 2 municipal families → 2 municipal items and shortage `{ subject, name, missing: 3 }`; zero eligible → `missing = component.questions`
- [x] `formatShortage` returns `faltam 3 questões de Legislação Municipal` and `falta 1 questão de Legislação Municipal`
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 3 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add full exam assembly`

---

### T8: Implement materialize and option letters

**What**: `materialize(items, questions)` returning display questions with options in stored `option_order`, letters `A..E` by position, and `correctLetter(item, question)`; never calls an rng.
**Where**: `src/engine/materialize.ts`
**Depends on**: T7
**Reuses**: `Item` from `src/engine/types.ts`
**Requirement**: ENG-15, ENG-17

**Done when**:

- [x] Correct letter equals `"ABCDE"[option_order.indexOf(answer)]` for 4- and 5-option questions
- [x] Materializing a stored attempt twice yields identical output, and the function takes no rng
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 2 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add attempt materialization with option letters`

---

### T9: Implement mini exam allotment and assembly

**What**: `allotMini(profile, size)` by `questions × points`, largest remainder, ties by profile order; throws for sizes other than 10 and 20; `assembleMini(profile, size, questions, stats, settings, rng)` reusing the full pipeline with the allotment as counts.
**Where**: `src/engine/assemble.ts` (modify)
**Depends on**: T8
**Reuses**: `assembleFull` internals
**Requirement**: ENG-27, ENG-28, ENG-29, ENG-30, ENG-31

**Done when**:

- [x] Montenegro size 10 → 5/2/1/1/1/0 (CE/LE/LP/LM/Inf/RL); size 20 → 10/4/2/2/1/1
- [x] Sizes 0, 15, 40 throw
- [x] An assembled mini exam has no repeated family, no draft/voided, subjects in profile order
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 5 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add mini exam allotment and assembly`

---

### T10: Implement practice and mistakes selection

**What**: `assemblePractice(subject, topic | null, questions, stats, settings, rng)` (≤ 10, family and priority rules) and `assembleMistakes(questions, stats, settings, rng)` (≤ 10 in-mistakes, one per family, random order); both return `[]` when nothing is eligible.
**Where**: `src/engine/assemble.ts` (modify)
**Depends on**: T9
**Reuses**: `pickFamilies`, `orderAndBuildItems`
**Requirement**: ENG-02, ENG-34, ENG-35, ENG-36

**Done when**:

- [x] 15 topic questions → 10 of that topic; without topic → 10 of the subject
- [x] 3 in-mistakes stats → those 3; two in-mistakes in one family → one
- [x] Empty bank → `[]` for both
- [x] A bank with `draft` and `voided` members never yields them from full, mini, practice or mistakes
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 4 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add practice and mistakes selection`

---

### T11: Implement official scoring

**What**: `scoreFull(profile, items, questions)` per ENG-18..26, with `formatPoints` producing pt-BR numbers (`38,25`, `40`).
**Where**: `src/engine/score.ts`
**Depends on**: T10
**Reuses**: `Item`, `FullScore` from `src/engine/types.ts`
**Requirement**: ENG-18, ENG-19, ENG-20, ENG-21, ENG-22, ENG-23, ENG-24, ENG-25, ENG-26

**Done when**:

- [x] Three hand-calculated fixtures: approved; eliminated `Conhecimentos Específicos: 4 acertos, mínimo 5`; eliminated `Total 38,25, mínimo 40`
- [x] Blank counts as wrong with no deduction; multiple reasons in profile order, total last
- [x] Voided at scoring time counts correct; unknown id counts blank and appears in `missing`; `1 acerto` singular
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 9 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add official weighted scoring`

---

### T12: Implement percentage scoring

**What**: `scorePercent(items, questions)` per subject and overall, `round(correct / total × 100)`, subjects with zero items omitted.
**Where**: `src/engine/score.ts` (modify)
**Depends on**: T11
**Reuses**: answer check from `scoreFull`
**Requirement**: ENG-32, ENG-33

**Done when**:

- [x] 7 of 10 across two subjects returns the per-subject and overall percents, no status, no points
- [x] A subject without items is absent
- [x] Gate check passes: `npx vitest run src/engine --reporter=verbose`
- [x] Test count: 2 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add percentage scoring`

---

### T13: Add engine entry point and purity test

**What**: `src/engine/index.ts` re-exporting the public API, and a test that reads every non-test `src/engine/*.ts` source and fails on imports of `react`, `dexie`, `react-dom`, or references to `window`/`document`.
**Where**: `src/engine/index.ts`
**Depends on**: T12
**Reuses**: all engine modules
**Requirement**: ENG-41

**Done when**:

- [x] Purity test passes and fails when a forbidden import is added (checked once by hand, then removed)
- [x] Gate check passes: `npm run build && npm run lint && npx vitest run`
- [x] Test count: 1 test passes (no silent deletions)

**Tests**: unit
**Gate**: build
**Commit**: `Add engine entry point and purity check`

---

## Checks

**C1** - Only `official` or `reviewed` questions of the requested subject are eligible (ENG-01, AC 1)
Proof: run unit | ✓ ENG-01 only official or reviewed questions of the subject are eligible

**C2** - No selection function (full, mini, practice, mistakes) returns a `draft` or `voided` question (ENG-02, AC 2)
Proof: run unit | ✓ ENG-02 no selection function returns draft or voided questions

**C3** - With `officialOnly` only `official` questions are eligible (ENG-03, AC 3)
Proof: run unit | ✓ ENG-03 officialOnly keeps only official questions

**C4** - The Montenegro full exam has 40 items split 5/5/10/5/5/10 by component subject (ENG-04, AC 1)
Proof: run unit | ✓ ENG-04 full exam follows the profile distribution

**C5** - No two items of an assembled set share a family (ENG-05, AC 2)
Proof: run unit | ✓ ENG-05 at most one question per family

**C6** - A family with 2+ eligible members never yields its latest-seen member (ENG-06, AC 3)
Proof: run unit | ✓ ENG-06 avoids the last seen member of a family

**C7** - Families are taken never-seen, then in-mistakes, then oldest-seen first (ENG-07, AC 4)
Proof: run unit | ✓ ENG-07 priority bands never seen then mistakes then oldest

**C8** - A component with 2 eligible families out of 5 returns 2 items and shortage `missing: 3` (ENG-08, AC 5)
Proof: run unit | ✓ ENG-08 shortage returns available items and missing count

**C9** - `formatShortage` returns `faltam 3 questões de Legislação Municipal` and `falta 1 questão de Legislação Municipal` (ENG-09, AC 6)
Proof: run unit | ✓ ENG-09 shortage message in pt-BR singular and plural

**C10** - Items follow the profile's component order subject by subject (ENG-10, Order AC 1)
Proof: run unit | ✓ ENG-10 subjects follow profile order

**C11** - Question order within a subject differs between two seeds (ENG-11, Order AC 2)
Proof: run unit | ✓ ENG-11 question order is random within a subject

**C12** - Questions sharing a `passage_id` are consecutive (ENG-12, Order AC 3)
Proof: run unit | ✓ ENG-12 questions sharing a passage stay together

**C13** - An unlocked question gets a permutation of its option indices (ENG-13, Order AC 4)
Proof: run unit | ✓ ENG-13 unlocked options get a random permutation

**C14** - A locked question keeps `option_order` `[0..n-1]` (ENG-14, Order AC 5)
Proof: run unit | ✓ ENG-14 locked options keep the file order

**C15** - The correct letter is `"ABCDE"[option_order.indexOf(answer)]` (ENG-15, Order AC 6)
Proof: run unit | ✓ ENG-15 options are relettered by stored position

**C16** - `shuffle` is Fisher–Yates over the injected rng and `defaultRng` uses `crypto.getRandomValues` (ENG-16, Order AC 7)
Proof: run unit | ✓ ENG-16 Fisher-Yates driven by the injected rng

**C17** - `materialize` reproduces the stored order without an rng (ENG-17, Order AC 8)
Proof: run unit | ✓ ENG-17 materialize replays the stored order

**C18** - `scoreFull` returns per-component correct, min and points, and their sum as total (ENG-18, Scoring AC 1)
Proof: run unit | ✓ ENG-18 weighted points per component and total

**C19** - A blank counts as wrong and wrong answers subtract nothing (ENG-19, Scoring AC 2)
Proof: run unit | ✓ ENG-19 blank counts as wrong without penalty

**C20** - The approved fixture returns `approved` with no reasons (ENG-20, Scoring AC 3)
Proof: run unit | ✓ ENG-20 approved when total and every minimum are met

**C21** - 4 CE correct returns `eliminated` with `Conhecimentos Específicos: 4 acertos, mínimo 5` (ENG-21, Scoring AC 4)
Proof: run unit | ✓ ENG-21 eliminated by a component minimum

**C22** - Total 38.25 returns `eliminated` with `Total 38,25, mínimo 40` (ENG-22, Scoring AC 5)
Proof: run unit | ✓ ENG-22 eliminated by total with pt-BR numbers

**C23** - Several failures return every reason, components in profile order, total last (ENG-23, Scoring AC 6)
Proof: run unit | ✓ ENG-23 every elimination reason in order

**C24** - A question voided at scoring time counts as correct (ENG-24, Scoring AC 7)
Proof: run unit | ✓ ENG-24 voided question counts as correct

**C25** - An unknown question id counts as blank and is listed in `missing` (ENG-25, Scoring AC 8)
Proof: run unit | ✓ ENG-25 missing question counts as blank

**C26** - One correct reads `1 acerto` (ENG-26, Scoring AC 9)
Proof: run unit | ✓ ENG-26 singular acerto

**C27** - Mini allotment is proportional to `questions × points` by largest remainder, ties by profile order (ENG-27, Mini AC 1)
Proof: run unit | ✓ ENG-27 mini allotment by points with largest remainder

**C28** - Montenegro mini of 10 allots 5/2/1/1/1/0 (ENG-28, Mini AC 2)
Proof: run unit | ✓ ENG-28 mini of 10 for Montenegro

**C29** - Montenegro mini of 20 allots 10/4/2/2/1/1 (ENG-29, Mini AC 3)
Proof: run unit | ✓ ENG-29 mini of 20 for Montenegro

**C30** - A mini size other than 10 or 20 throws (ENG-30, Mini AC 4)
Proof: run unit | ✓ ENG-30 invalid mini size throws

**C31** - The mini exam keeps eligibility, family, order and shuffle invariants (ENG-31, Mini AC 5)
Proof: run unit | ✓ ENG-31 mini exam keeps full exam invariants

**C32** - `scorePercent` returns per-subject and overall rounded percents with no status (ENG-32, Percent AC 1)
Proof: run unit | ✓ ENG-32 percent per subject and overall

**C33** - A subject with zero items is omitted (ENG-33, Percent AC 2)
Proof: run unit | ✓ ENG-33 subjects without items are omitted

**C34** - Practice returns up to 10 eligible questions of the subject and topic (ENG-34, Practice AC 1)
Proof: run unit | ✓ ENG-34 practice returns up to 10 of the subject and topic

**C35** - Mistakes returns up to 10 in-mistakes questions, one per family (ENG-35, Practice AC 2)
Proof: run unit | ✓ ENG-35 mistakes returns in-mistakes questions one per family

**C36** - Nothing eligible returns an empty list (ENG-36, Practice AC 3)
Proof: run unit | ✓ ENG-36 empty list when nothing is eligible

**C37** - Every outcome increments `seen` and sets `last_seen_at` (ENG-37, Stats AC 1)
Proof: run unit | ✓ ENG-37 every outcome updates seen and last_seen_at

**C38** - Wrong or blank increments `wrong`, zeroes the streak, enters the notebook (ENG-38, Stats AC 2)
Proof: run unit | ✓ ENG-38 wrong or blank enters the notebook

**C39** - Correct increments `correct` and `correct_streak` (ENG-39, Stats AC 3)
Proof: run unit | ✓ ENG-39 correct increments the streak

**C40** - Two consecutive correct leave the notebook; wrong in between keeps it (ENG-40, Stats AC 4)
Proof: run unit | ✓ ENG-40 two consecutive correct leave the notebook

**C41** - Engine sources import nothing from React, Dexie or the DOM (ENG-41, Stats AC 5)
Proof: run unit | ✓ ENG-41 engine has no UI or storage imports

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** none
**Dispatched:** batches 1–2 returned (HEAD 97340dd); Verifier dispatched 2026-12-09 (no capture cited, no screens sub-agent)
**Walked:** n/a - no screen in this feature

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4

Phase 1:  T1 ------→ T2, T3, T4
Phase 2:  T5 ------→ T6 ------→ T7 ------→ T8
Phase 3:  T9 ------→ T10
Phase 4:  T11 -----→ T12 -----→ T13
```

Execution is strictly sequential - a single agent works one task at a time, in order. Packing: batch 1 = Phases 1–2 (8 tasks), batch 2 = Phases 3–4 (5 tasks).
