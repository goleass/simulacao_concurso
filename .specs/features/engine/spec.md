# Engine Specification

**Approved**: 2026-12-09 - user: "aprovado, deixe tudo para eu rodar em uma nova sessão zerada de contexto"

## Problem Statement

Every mode of the app (full exam, mini exam, practice, mistakes) needs the same rules to pick questions, order them, shuffle options and grade answers exactly like the FUNDATEC exam. If these rules live in screens they cannot be tested, and a wrong grade or a draft question in an exam would make the app useless for study. The engine is a set of pure functions over plain data, with automated tests, that every screen calls.

## Goals

- [ ] One full exam built from the Montenegro profile has exactly 40 questions in the profile's distribution, never two from the same family, and never a `draft` or `voided` question.
- [ ] Grade and status match a hand calculation in the three PRD cases: approved, eliminated by Conhecimentos Específicos, eliminated by total.
- [ ] Every engine rule runs in Vitest with an injected random source, so each test is deterministic.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Persisting attempts or stats (Dexie) | `take-exam` and `results` own storage (AD-002); the engine receives and returns plain data |
| Screens, timer display, swipe, font size | `take-exam` / `polish` |
| Writing stats after an attempt | `results` calls the engine's stats transition and stores it |
| Draft review decisions, backup | `study` / `polish` |
| Zod schemas and question loading | `foundation`; the engine consumes the already-parsed types |
| Spaced repetition in the mistakes notebook | PRD "Depois do MVP" |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Mini exam distribution "na proporção do peso" | Proportional to each component's max points (`questions × points`), largest remainder, ties broken by profile order | User chose "Pelos pontos" | y - user 2026-12-09 |
| Practice and mistakes session size | 10 questions, fewer when fewer are eligible | User chose "10 por sessão" | y - user 2026-12-09 |
| Identifier language | English keys and enums per AD-001 | User chose "Tudo em inglês" | y - user 2026-12-09 |
| Random source | Engine functions take an `rng: () => number` in [0,1); the default draws from `crypto.getRandomValues` (Uint32 / 2^32) | Deterministic tests without mocking globals | y - defaults approved with the spec 2026-12-09 |
| What a response stores | The original option index (position in the file's `options`), or `null` for blank | Grading stays independent of the shuffled order | y - defaults approved with the spec 2026-12-09 |
| Family's band | A family is "never seen" if no member has `seen > 0`; "in mistakes" if any member has `in_mistakes`; otherwise ranked by its latest `last_seen_at`, oldest first | Direct reading of PRD step 3 at family level | y - defaults approved with the spec 2026-12-09 |
| "Last seen" member to avoid | The member with the latest `last_seen_at`; avoided only when the family has another eligible member | PRD step 2; a one-member family must still be usable | y - defaults approved with the spec 2026-12-09 |
| Percentages in mini/practice/mistakes | `round(correct / total × 100)`, integer, per subject and overall | Display precision is not a product rule | y - defaults approved with the spec 2026-12-09 |
| Question voided after an attempt started | Scored as correct for everyone (FUNDATEC rule: anulada pontua para todos) | Matches the real exam; a stored attempt keeps its snapshot of ids | y - defaults approved with the spec 2026-12-09 |
| Question id in an attempt no longer in the bank | Scored as blank and excluded from nothing else; `score` returns its id in `missing` | Deleting questions is rare (draft rejection); not crashing matters more | y - defaults approved with the spec 2026-12-09 |
| Mini exam shortage | Same shortage warning as the full exam, per component | Same rule, smaller N | y - defaults approved with the spec 2026-12-09 |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Eligible questions only ⭐ MVP

**User Story**: As the candidate, I want exams to contain only questions with a trusted answer so that a wrong key never teaches me something false.

**Why P1**: PRD principle "Conteúdo confiável"; acceptance criterion "Nenhuma questão rascunho ou anulada aparece".

**Acceptance Criteria**:

1. The engine SHALL treat a question as eligible only when its `status` is `official` or `reviewed` and its `subject` equals the requested subject.  <!-- ENG-01 -->
2. The engine SHALL never return a question with `status` `draft` or `voided` from any selection function (full, mini, practice, mistakes).  <!-- ENG-02 -->
3. WHERE the `officialOnly` setting is true the engine SHALL treat only `status` `official` questions as eligible.  <!-- ENG-03 -->

**Independent Test**: Feed a bank with one question of each status to every selection function; only `official`/`reviewed` come back, only `official` with `officialOnly`.

---

### P1: Full exam assembly ⭐ MVP

**User Story**: As the candidate, I want a full exam that reproduces the real one so that my grade is meaningful.

**Why P1**: Core of the product (F2).

**Acceptance Criteria**:

1. WHEN `assembleFull(profile, questions, stats, settings, rng)` is called THEN the engine SHALL return, for each profile component, up to `component.questions` questions of that component's `subject`.  <!-- ENG-04 -->
2. The engine SHALL include at most one question per `family` in any assembled set.  <!-- ENG-05 -->
3. WHEN a family has two or more eligible members THEN the engine SHALL never pick the member with the latest `last_seen_at`.  <!-- ENG-06 -->
4. WHEN choosing families for a component THEN the engine SHALL take never-seen families first, then families with a member `in_mistakes`, then the remaining families ordered by their latest `last_seen_at` ascending, in random order within each band.  <!-- ENG-07 -->
5. IF a component has fewer eligible families than `component.questions` THEN the engine SHALL return every available one and a shortage entry `{ subject, name, missing }` for that component.  <!-- ENG-08 -->
6. WHEN `formatShortage({ name: "Legislação Municipal", missing: 3 })` is called THEN the engine SHALL return exactly `faltam 3 questões de Legislação Municipal`; with `missing: 1` it SHALL return `falta 1 questão de Legislação Municipal`.  <!-- ENG-09 -->

**Independent Test**: With the Montenegro profile and a bank of ≥ N families per subject, the result has 40 items split 5/5/10/5/5/10 and no repeated family; with 2 municipal families the result has 2 municipal items and the shortage message.

---

### P1: Order and shuffle ⭐ MVP

**User Story**: As the candidate, I want questions and options in a new order each attempt, and the same order when I resume, so that I cannot memorise positions and never lose my place.

**Why P1**: Acceptance criteria "ordens diferentes" and "retoma exatamente igual".

**Acceptance Criteria**:

1. The engine SHALL order assembled questions by the profile's component order, subject by subject.  <!-- ENG-10 -->
2. The engine SHALL randomise question order within each subject.  <!-- ENG-11 -->
3. The engine SHALL place all questions of a subject that share a non-null `passage_id` in consecutive positions.  <!-- ENG-12 -->
4. WHEN an item is created for a question with `lock_options` false THEN the engine SHALL store a random permutation of its option indices as `option_order`.  <!-- ENG-13 -->
5. WHEN an item is created for a question with `lock_options` true THEN the engine SHALL store the identity `option_order` `[0, 1, …, n-1]`.  <!-- ENG-14 -->
6. WHEN an item is displayed THEN the engine SHALL letter options A, B, C, D, E by their position in `option_order`, so the correct option's letter is `"ABCDE"[option_order.indexOf(answer)]`.  <!-- ENG-15 -->
7. The engine SHALL shuffle with Fisher–Yates driven by the injected `rng`, whose default draws from `crypto.getRandomValues`.  <!-- ENG-16 -->
8. WHEN `materialize(items, questions)` is called with stored items THEN the engine SHALL return questions and options in exactly the stored order without calling `rng`.  <!-- ENG-17 -->

**Independent Test**: Two assemblies with different seeds differ in question and option order except locked questions; `materialize` of a stored attempt equals the original display.

---

### P1: Official scoring ⭐ MVP

**User Story**: As the candidate, I want my grade in the official format so that I know if I would pass.

**Why P1**: F5 and acceptance criterion "nota e status batem com o cálculo à mão".

**Acceptance Criteria**:

1. WHEN `scoreFull(profile, items, questions)` is called THEN the engine SHALL return per component `correct`, `min_correct` and `points = correct × component.points`, and `total` = the sum of component points.  <!-- ENG-18 -->
2. The engine SHALL count a blank response (`null`) as wrong and subtract nothing for wrong answers.  <!-- ENG-19 -->
3. WHEN `total >= profile.min_total_points` and every component has `correct >= min_correct` THEN the engine SHALL return status `approved` with no reasons.  <!-- ENG-20 -->
4. IF any component has `correct < min_correct` THEN the engine SHALL return status `eliminated` with the reason `<component name>: <correct> acertos, mínimo <min_correct>` (e.g. `Conhecimentos Específicos: 4 acertos, mínimo 5`).  <!-- ENG-21 -->
5. IF `total < profile.min_total_points` THEN the engine SHALL return status `eliminated` with the reason `Total <total>, mínimo <min>` with both numbers in pt-BR format, two decimals for the total (e.g. `Total 38,25, mínimo 40`).  <!-- ENG-22 -->
6. WHEN several elimination conditions hold THEN the engine SHALL return every reason, component reasons in profile order first, then the total reason.  <!-- ENG-23 -->
7. IF an item's question has `status` `voided` at scoring time THEN the engine SHALL count it as correct.  <!-- ENG-24 -->
8. IF an item's `question_id` is not in the bank THEN the engine SHALL count it as blank and list the id in `missing`.  <!-- ENG-25 -->
9. WHEN `correct = 1` THEN the component reason SHALL read `1 acerto` (singular).  <!-- ENG-26 -->

**Independent Test**: Three fixtures computed by hand — approved, eliminated with 4 CE correct, eliminated with total 38,25 — return the expected totals, statuses and exact strings.

---

### P1: Mini exam ⭐ MVP

**User Story**: As the candidate, I want a short exam weighted like the real one so that I can train in 15 minutes.

**Why P1**: F3.

**Acceptance Criteria**:

1. WHEN `assembleMini(profile, size, …)` is called with `size` 10 or 20 THEN the engine SHALL allot questions per component proportional to `component.questions × component.points`, by largest remainder, breaking remainder ties by profile order.  <!-- ENG-27 -->
2. WHEN the Montenegro profile is used with size 10 THEN the allotment SHALL be specific_knowledge 5, specific_law 2, portuguese 1, municipal_law_montenegro 1, computing 1, logical_reasoning 0.  <!-- ENG-28 -->
3. WHEN the Montenegro profile is used with size 20 THEN the allotment SHALL be specific_knowledge 10, specific_law 4, portuguese 2, municipal_law_montenegro 2, computing 1, logical_reasoning 1.  <!-- ENG-29 -->
4. IF `size` is not 10 or 20 THEN the engine SHALL throw an error.  <!-- ENG-30 -->
5. The engine SHALL apply the same eligibility, family, priority, ordering and shuffle rules to the mini exam as to the full exam.  <!-- ENG-31 -->

**Independent Test**: Allotment function returns the two tables above; an assembled mini exam passes the full-exam invariants.

---

### P1: Percentage results ⭐ MVP

**User Story**: As the candidate, I want mini, practice and mistakes sessions to show my hit rate per subject so that I see progress without a pass/fail verdict.

**Why P1**: F3/F4 "só os percentuais".

**Acceptance Criteria**:

1. WHEN `scorePercent(items, questions)` is called THEN the engine SHALL return per subject and overall `correct`, `total` and `percent = round(correct / total × 100)`, with no status and no points.  <!-- ENG-32 -->
2. IF a subject has zero items THEN the engine SHALL omit it from the result.  <!-- ENG-33 -->

**Independent Test**: 7 of 10 correct across two subjects returns the per-subject and overall percentages.

---

### P1: Practice and mistakes selection ⭐ MVP

**User Story**: As the candidate, I want to drill one subject or topic, or redo my mistakes, in sessions of 10.

**Why P1**: F4, F6.

**Acceptance Criteria**:

1. WHEN `assemblePractice(subject, topic | null, …)` is called THEN the engine SHALL return up to 10 eligible questions of that subject, and of that topic when one is given, using the family and priority rules.  <!-- ENG-34 -->
2. WHEN `assembleMistakes(…)` is called THEN the engine SHALL return up to 10 eligible questions whose stats have `in_mistakes` true, at most one per family, in random order.  <!-- ENG-35 -->
3. IF no question is eligible for a practice or mistakes request THEN the engine SHALL return an empty list.  <!-- ENG-36 -->

**Independent Test**: A bank of 15 topic questions returns 10 of that topic; a stats map with 3 in-mistakes returns those 3.

---

### P1: Stats transition ⭐ MVP

**User Story**: As the candidate, I want a question to leave my mistakes notebook only after I get it right twice in a row.

**Why P1**: F6 rule.

**Acceptance Criteria**:

1. WHEN `nextStats(prev | undefined, outcome, now)` is called THEN the engine SHALL increment `seen` and set `last_seen_at` to `now`.  <!-- ENG-37 -->
2. WHEN the outcome is `wrong` or `blank` THEN the engine SHALL increment `wrong`, set `correct_streak` to 0 and set `in_mistakes` to true.  <!-- ENG-38 -->
3. WHEN the outcome is `correct` THEN the engine SHALL increment `correct` and `correct_streak`.  <!-- ENG-39 -->
4. WHEN a correct outcome brings `correct_streak` to 2 or more while `in_mistakes` is true THEN the engine SHALL set `in_mistakes` to false.  <!-- ENG-40 -->
5. The engine SHALL be free of imports from React, Dexie, the DOM or `window` other than `crypto.getRandomValues` in the default `rng`.  <!-- ENG-41 -->

**Independent Test**: wrong → correct → correct leaves the notebook; wrong → correct → wrong stays.

---

## Edge Cases

- IF the bank has zero eligible questions for a component THEN the engine SHALL return no items for it and a shortage entry with `missing = component.questions` (covered by ENG-08).
- WHEN a question has 4 options THEN the engine SHALL produce a 4-element `option_order` and letters A–D (covered by ENG-13/15).
- WHEN every eligible family of a component has been seen THEN the engine SHALL still fill the component from the oldest-seen band (ENG-07).
- WHEN a family has a single eligible member that was the last seen THEN the engine SHALL still pick it (ENG-06 applies only to families with two or more members).

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| ENG-01 | P1: Eligible questions only | Tasks | Pending |
| ENG-02 | P1: Eligible questions only | Tasks | Pending |
| ENG-03 | P1: Eligible questions only | Tasks | Pending |
| ENG-04 | P1: Full exam assembly | Tasks | Pending |
| ENG-05 | P1: Full exam assembly | Tasks | Pending |
| ENG-06 | P1: Full exam assembly | Tasks | Pending |
| ENG-07 | P1: Full exam assembly | Tasks | Pending |
| ENG-08 | P1: Full exam assembly | Tasks | Pending |
| ENG-09 | P1: Full exam assembly | Tasks | Pending |
| ENG-10 | P1: Order and shuffle | Tasks | Pending |
| ENG-11 | P1: Order and shuffle | Tasks | Pending |
| ENG-12 | P1: Order and shuffle | Tasks | Pending |
| ENG-13 | P1: Order and shuffle | Tasks | Pending |
| ENG-14 | P1: Order and shuffle | Tasks | Pending |
| ENG-15 | P1: Order and shuffle | Tasks | Pending |
| ENG-16 | P1: Order and shuffle | Tasks | Pending |
| ENG-17 | P1: Order and shuffle | Tasks | Pending |
| ENG-18 | P1: Official scoring | Tasks | Pending |
| ENG-19 | P1: Official scoring | Tasks | Pending |
| ENG-20 | P1: Official scoring | Tasks | Pending |
| ENG-21 | P1: Official scoring | Tasks | Pending |
| ENG-22 | P1: Official scoring | Tasks | Pending |
| ENG-23 | P1: Official scoring | Tasks | Pending |
| ENG-24 | P1: Official scoring | Tasks | Pending |
| ENG-25 | P1: Official scoring | Tasks | Pending |
| ENG-26 | P1: Official scoring | Tasks | Pending |
| ENG-27 | P1: Mini exam | Tasks | Pending |
| ENG-28 | P1: Mini exam | Tasks | Pending |
| ENG-29 | P1: Mini exam | Tasks | Pending |
| ENG-30 | P1: Mini exam | Tasks | Pending |
| ENG-31 | P1: Mini exam | Tasks | Pending |
| ENG-32 | P1: Percentage results | Tasks | Pending |
| ENG-33 | P1: Percentage results | Tasks | Pending |
| ENG-34 | P1: Practice and mistakes selection | Tasks | Pending |
| ENG-35 | P1: Practice and mistakes selection | Tasks | Pending |
| ENG-36 | P1: Practice and mistakes selection | Tasks | Pending |
| ENG-37 | P1: Stats transition | Tasks | Pending |
| ENG-38 | P1: Stats transition | Tasks | Pending |
| ENG-39 | P1: Stats transition | Tasks | Pending |
| ENG-40 | P1: Stats transition | Tasks | Pending |
| ENG-41 | P1: Stats transition | Tasks | Pending |

**Coverage:** 41 total, 0 mapped to tasks, 41 unmapped ⚠️ (tasks not written yet)

---

## Sources

- `docs/PRD — App de Simulados para Concurso de Nutricionista.md` - "Regras do simulado", F2–F6, "Critérios de aceite"
- `.specs/STATE.md` AD-001 (names), AD-002 (engine ownership)
- User answers 2026-12-09: mini by points, sessions of 10, English identifiers

---

## Success Criteria

- [ ] `npm test` runs every ENG criterion deterministically, green.
- [ ] A full exam over the real bank has 40 items, 5/5/10/5/5/10, no repeated family, no draft or voided.
- [ ] The three hand-calculated cases match to the cent and to the exact reason string.
