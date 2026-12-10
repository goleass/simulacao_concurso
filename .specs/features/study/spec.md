# Study Specification

**Approved**: 2026-12-09 - user: "aprovado, deixe tudo para eu rodar em uma nova sessão zerada de contexto"

## Problem Statement

Full and mini exams tell her the grade, but not how to drill a weak subject or which topics to study next. The question bank also grows through AI-generated drafts that cannot enter any exam until she reviews them, and today there is no way to review them on the phone and send the decisions back to the repo. This feature closes the study loop: practice by subject or topic, see where she is weak, and review drafts.

## Goals

- [ ] She can start a practice session of up to 10 questions on one subject (optionally one topic) and see the correction and explanation right after each answer.
- [ ] She can see percent correct per subject and per topic, the 5 weakest topics, and the evolution of her full-exam grades.
- [ ] She can approve or flag every draft question on the phone, export the decisions as JSON, and an agent can apply them to `data/questions/` with one command that leaves `npm run validate` green.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Editing question text in the app | PRD: the bank is edited in the repo's JSON by agents |
| Timer or grade in practice | PRD F4: practice "não gera nota" |
| "Refazer erros" mode | Owned by `results` (AD-002) |
| How `stats` are updated (seen, streak, mistakes notebook) | Rule owned by `results`; this feature calls it |
| Question eligibility and selection order | Owned by `engine` (`assemble` practice mode) |
| Settings, backup of `reviews` | Owned by `polish` |
| Fixing a flagged question | Done by an agent in the repo; `apply-reviews.ts` only reports it |
| Undo of a review decision in the app | Not in the PRD; a later export with the same id overrides (see Assumptions) |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Practice session size | 10 questions, or all eligible if fewer | User chose "10 por sessão" | y - user 2026-12-09 |
| Only one attempt in progress | Starting practice while another attempt is in progress asks to discard it, as in `take-exam` | User chose "Uma por vez, confirma" | y - user 2026-12-09 |
| Practice is stored as an attempt | An `attempts` row with `mode: "practice"`, so a closed app resumes the session | Same persistence path as exams; the PRD demands nothing is lost on close | y - defaults approved with the spec 2026-12-09 |
| Questions left unanswered when she taps "Encerrar" | Not counted in stats and not added to the mistakes notebook; the summary shows answered and correct counts | A practice skip is not an exam blank; counting it would punish stopping early | y - defaults approved with the spec 2026-12-09 |
| When stats are written in practice | Immediately after each answer, through the `results` stats rule | Correction is immediate; nothing must be lost if the app closes | y - defaults approved with the spec 2026-12-09 |
| Percent correct formula | `correct / (correct + wrong)` summed over the `stats` rows of the subject's or topic's questions, rounded to an integer percent | Blanks are already counted as `wrong` by `results` | y - defaults approved with the spec 2026-12-09 |
| Weakest topics | The 5 topics with the lowest percent among topics with at least 3 answers; ties broken by more answers first, then topic name | One wrong answer at 0% is noise | y - defaults approved with the spec 2026-12-09 |
| Scope of Performance | Subjects and topics of the active profile; grades line uses finished `full` attempts of the active profile | The profile defines which subjects exist | y - defaults approved with the spec 2026-12-09 |
| Draft review order | Drafts in bank load order (file name, then position in file) | Deterministic and simple | y - defaults approved with the spec 2026-12-09 |
| Options in draft review | Shown in file order, never shuffled, with the correct one highlighted | She is checking the answer key as written | y - defaults approved with the spec 2026-12-09 |
| A draft reappears for review | When it has no review, or its `updated_at` is later than the date of its latest review | PRD: a flagged draft "volta para rascunho depois de corrigida" and must be reviewed again | y - defaults approved with the spec 2026-12-09 |
| Export content | All rows of `reviews`, latest decision per question | One file always carries the full state; re-applying is safe | y - defaults approved with the spec 2026-12-09 |
| Export file | Download named `reviews-YYYY-MM-DD.json` with `{ "exported_at", "reviews": [{ "question_id", "decision", "comment", "date" }] }` | Matches the `reviews` table (AD-001) | y - defaults approved with the spec 2026-12-09 |
| `apply-reviews.ts` invocation | `npm run apply-reviews -- <file>` | Same pattern as `npm run validate` | y - defaults approved with the spec 2026-12-09 |
| Approve on a question that is not `draft` | Skipped and reported as "already <status>" | Idempotent re-runs; never downgrade an official question | y - defaults approved with the spec 2026-12-09 |
| Unknown ids in the export | Reported, the rest applied, exit code 0 | One bad id should not block the others | y - defaults approved with the spec 2026-12-09 |
| Invalid export file (not JSON or wrong shape) | Exit code 1, nothing written | Never half-apply a corrupt file | y - defaults approved with the spec 2026-12-09 |
| Empty-state texts | Practice: "Nenhuma questão disponível para este filtro."; Performance: "Ainda não há dados. Faça um treino ou simulado."; Draft review: "Nenhum rascunho para revisar." | Plain pt-BR; user may reword | y - defaults approved with the spec 2026-12-09 |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Practice by subject or topic ⭐ MVP

**User Story**: As the candidate, I want to practise one subject or topic with immediate correction so that I learn from each mistake right away.

**Why P1**: Practice is the daily study mode; full exams take 3h30.

**Acceptance Criteria**:

1. WHEN she opens "Treino" THEN the system SHALL list the subjects of the active profile and, after a subject is chosen, offer "Todos os tópicos" plus every topic of that subject from `data/topics.json`. <!-- STD-01 -->
2. WHEN she starts a practice session THEN the system SHALL build it with the `engine` practice assembly for the chosen subject and topic, with min(10, eligible questions) questions. <!-- STD-02 -->
3. The system SHALL never include a question with status `draft` or `voided` in a practice session. <!-- STD-03 -->
4. WHERE the "só oficiais" setting is on the system SHALL include only questions with status `official` in practice. <!-- STD-04 -->
5. IF the chosen subject and topic have no eligible question THEN the system SHALL show "Nenhuma questão disponível para este filtro." and SHALL NOT start a session. <!-- STD-05 -->
6. WHEN she selects an option in practice THEN the system SHALL lock the options, mark her option as correct or wrong, highlight the correct option, and show the explanation and references. <!-- STD-06 -->
7. WHEN she answers a practice question THEN the system SHALL record the answer in `stats` through the `results` stats rule before she can move to the next question. <!-- STD-07 -->
8. WHEN she taps "Encerrar" at any point THEN the system SHALL finish the session and show a summary with the number of questions answered and the number correct, and no grade. <!-- STD-08 -->
9. WHEN she answers the last question of the session and taps "Próxima" THEN the system SHALL show the same summary. <!-- STD-09 -->
10. IF she taps "Encerrar" with unanswered questions THEN the system SHALL leave those questions out of `stats` and out of the mistakes notebook. <!-- STD-10 -->
11. IF another attempt is in progress WHEN she starts practice THEN the system SHALL ask for confirmation and, on confirm, discard the other attempt before starting. <!-- STD-11 -->
12. WHEN she reopens the app during a practice session THEN the system SHALL resume the same questions, option order and answers. <!-- STD-12 -->

**Independent Test**: With the 6 sample questions, start practice on Conhecimentos Específicos, answer wrong, see the correct option and explanation, tap "Encerrar", see "1 respondida, 0 acertos" and the question's `stats.wrong` = 1.

---

### P1: Draft review and export ⭐ MVP

**User Story**: As the candidate, I want to approve or flag AI-made draft questions on my phone so that only questions I trust enter my exams.

**Why P1**: Without review, every generated question and every question from an exam without an answer key stays out of the exams; the bank minimums depend on it.

**Acceptance Criteria**:

1. WHEN she opens "Revisão de rascunhos" THEN the system SHALL show one pending draft at a time with subject, topic, passage when `passage_id` is set, stem, image when set, options in file order with the correct option highlighted, explanation, references and source. <!-- STD-13 -->
2. The system SHALL treat a draft as pending when it has no review, or when its `updated_at` is later than the date of its latest review. <!-- STD-14 -->
3. WHEN she taps "Aprovar" THEN the system SHALL save `{ question_id, decision: "approve", comment: "", date }` in `reviews` and show the next pending draft. <!-- STD-15 -->
4. WHEN she taps "Tem problema" THEN the system SHALL ask for a comment and keep the confirm button disabled while the comment is empty or whitespace. <!-- STD-16 -->
5. WHEN she confirms "Tem problema" with a comment THEN the system SHALL save `{ question_id, decision: "problem", comment, date }` in `reviews` and show the next pending draft. <!-- STD-17 -->
6. WHEN a question already has a review and she reviews it again THEN the system SHALL keep only the latest decision for that question in `reviews`. <!-- STD-18 -->
7. The system SHALL show how many drafts are pending and how many decisions are saved. <!-- STD-19 -->
8. IF there is no pending draft THEN the system SHALL show "Nenhum rascunho para revisar." and keep "Exportar decisões" available when `reviews` has rows. <!-- STD-20 -->
9. WHEN she taps "Exportar decisões" THEN the system SHALL download `reviews-YYYY-MM-DD.json` containing `exported_at` and every row of `reviews`. <!-- STD-21 -->
10. IF `reviews` is empty THEN the system SHALL disable "Exportar decisões". <!-- STD-22 -->
11. The system SHALL treat a draft whose latest review is `problem` as pending when its `updated_at` is on or after the date of that review (the same day counts); an `approve` review keeps the "later than" rule of criterion 2. <!-- STD-39 -->
12. WHILE a review session is open the system SHALL NOT show again a draft already decided in that session, even if STD-39 makes it pending again; it SHALL show the next pending draft not decided in the session, and the counters keep following the pending selector. <!-- STD-42 -->

**Independent Test**: Add one draft to a sample file, approve it in the app, export, and open the file: one review with `decision: "approve"` and the draft's id.

---

### P1: Apply review decisions to the bank ⭐ MVP

**User Story**: As the agent maintaining the bank, I want one command that applies the exported decisions so that approved drafts become usable in exams.

**Why P1**: Closes Etapa 4 of the content pipeline.

**Acceptance Criteria**:

1. WHEN `npm run apply-reviews -- <file>` runs with an `approve` decision for a question whose status is `draft` THEN the script SHALL set its `status` to `reviewed` and `updated_at` to today's date (YYYY-MM-DD) in its `data/questions/*.json` file. <!-- STD-23 -->
2. WHEN the file has a `problem` decision THEN the script SHALL leave the question unchanged and print its id, file and comment. <!-- STD-24 -->
3. IF an `approve` decision targets a question whose status is not `draft` THEN the script SHALL leave it unchanged and print "already <status>" for that id. <!-- STD-25 -->
4. IF a decision names an id that is not in the bank THEN the script SHALL print the id as unknown, apply the other decisions, and exit 0. <!-- STD-26 -->
5. IF the file is not valid JSON or does not match the export shape THEN the script SHALL exit 1 and SHALL NOT write any file. <!-- STD-27 -->
6. The script SHALL preserve every other field, the order of questions in each file, and 2-space JSON formatting, so that `npm run validate` passes after it runs on a valid bank. <!-- STD-28 -->
7. WHEN the script finishes THEN it SHALL print counts of approved, flagged, skipped and unknown decisions. <!-- STD-29 -->
8. IF any question in any `data/questions/*.json` file is invalid against the question schema (including a `null` item or an `answer` outside the options) THEN the script SHALL exit 1, print the file and question, and SHALL NOT write any file; it SHALL never drop or reformat an untouched item. <!-- STD-40 -->

**Independent Test**: Run the script on a fixture bank with one draft and an export approving it plus one unknown id; the draft becomes `reviewed`, the unknown id is printed, `npm run validate` passes.

---

### P2: Performance

**User Story**: As the candidate, I want to see where I get the most wrong so that I know what to study next.

**Why P2**: Valuable direction, but the exam result already shows per-subject scores.

**Acceptance Criteria**:

1. WHEN she opens "Desempenho" THEN the system SHALL show, for each subject of the active profile, the percent correct as `round(100 × correct / (correct + wrong))` over the `stats` of that subject's questions. <!-- STD-30 -->
2. WHEN she opens "Desempenho" THEN the system SHALL show the percent correct per topic with the same formula and the number of answers behind it. <!-- STD-31 -->
3. The system SHALL show as weakest topics the 5 topics with the lowest percent among topics with at least 3 answers, ties broken by more answers, then by topic name. <!-- STD-32 -->
4. WHEN there are finished `full` attempts of the active profile THEN the system SHALL plot their total points in order of `finished_at`. <!-- STD-33 -->
5. IF a subject or topic has no answers THEN the system SHALL show it as "sem dados" instead of 0%. <!-- STD-34 -->
6. IF `stats` is empty and there is no finished full attempt THEN the system SHALL show "Ainda não há dados. Faça um treino ou simulado.". <!-- STD-35 -->
7. IF no topic has at least 3 answers THEN the system SHALL hide the weakest-topics list and show "Responda mais questões para ver os tópicos mais fracos.". <!-- STD-36 -->
8. IF there is no finished full attempt THEN the system SHALL replace the grades line with "Nenhum simulado completo finalizado.". <!-- STD-37 -->

**Independent Test**: Seed `stats` with known counts for two topics and two finished full attempts; the screen shows the computed percents, the right weakest order and two points on the line.

---

## Edge Cases

- IF a question in `stats` no longer exists in the bank THEN the system SHALL leave it out of every Performance figure. <!-- STD-38 -->
- IF no `stats` row belongs to a question that exists in the bank and there is no finished full attempt THEN the system SHALL show the empty message of STD-35 instead of rows of "sem dados". <!-- STD-41 -->
- IF a draft has a `passage_id` THEN the system SHALL show that passage in draft review. (Covered by STD-13.)
- WHEN the eligible bank for a practice filter has fewer than 10 questions THEN the session SHALL have exactly that many. (Covered by STD-02.)

---

## Implicit-Requirement Dimensions

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | STD-16 (non-empty comment), STD-27 (export shape), STD-02 (session ≤ 10) |
| Failure / partial-failure states | STD-07 and STD-12 (practice survives app close), STD-27 (no partial write) |
| Idempotency / retry / duplicate handling | STD-18 (latest decision per question), STD-25 (re-applying an export is safe) |
| Auth boundaries & rate limits | N/A because single user, no backend (PRD) |
| Concurrency / ordering | STD-11 (one attempt in progress) |
| Data lifecycle / expiry | STD-14 (corrected drafts return to review); clearing history is owned by `polish` |
| Observability | STD-24, STD-26, STD-29 (script output); N/A in the app because there is no backend |
| External-dependency failure | N/A because the app makes no network calls (PRD: offline, no AI APIs) |
| State-transition integrity | STD-23, STD-25 (only `draft` → `reviewed`); STD-03 (drafts never in practice) |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| STD-01 | P1: Practice | - | Pending |
| STD-02 | P1: Practice | - | Pending |
| STD-03 | P1: Practice | - | Pending |
| STD-04 | P1: Practice | - | Pending |
| STD-05 | P1: Practice | - | Pending |
| STD-06 | P1: Practice | - | Pending |
| STD-07 | P1: Practice | - | Pending |
| STD-08 | P1: Practice | - | Pending |
| STD-09 | P1: Practice | - | Pending |
| STD-10 | P1: Practice | - | Pending |
| STD-11 | P1: Practice | - | Pending |
| STD-12 | P1: Practice | - | Pending |
| STD-13 | P1: Draft review | - | Pending |
| STD-14 | P1: Draft review | - | Pending |
| STD-15 | P1: Draft review | - | Pending |
| STD-16 | P1: Draft review | - | Pending |
| STD-17 | P1: Draft review | - | Pending |
| STD-18 | P1: Draft review | - | Pending |
| STD-19 | P1: Draft review | - | Pending |
| STD-20 | P1: Draft review | - | Pending |
| STD-21 | P1: Draft review | - | Pending |
| STD-22 | P1: Draft review | - | Pending |
| STD-23 | P1: Apply reviews | - | Pending |
| STD-24 | P1: Apply reviews | - | Pending |
| STD-25 | P1: Apply reviews | - | Pending |
| STD-26 | P1: Apply reviews | - | Pending |
| STD-27 | P1: Apply reviews | - | Pending |
| STD-28 | P1: Apply reviews | - | Pending |
| STD-29 | P1: Apply reviews | - | Pending |
| STD-30 | P2: Performance | - | Pending |
| STD-31 | P2: Performance | - | Pending |
| STD-32 | P2: Performance | - | Pending |
| STD-33 | P2: Performance | - | Pending |
| STD-34 | P2: Performance | - | Pending |
| STD-35 | P2: Performance | - | Pending |
| STD-36 | P2: Performance | - | Pending |
| STD-37 | P2: Performance | - | Pending |
| STD-38 | Edge cases | - | Pending |
| STD-39 | P1: Draft review | - | Pending |
| STD-40 | P1: Apply reviews | - | Pending |
| STD-41 | Edge cases | - | Pending |
| STD-42 | P1: Draft review | - | Pending |

**Coverage:** 38 total, 0 mapped to tasks, 38 unmapped (tasks not written yet)

---

## Sources

- `docs/PRD — App de Simulados para Concurso de Nutricionista.md` - F4, F7, F8, Etapa 4, screens "Treino", "Desempenho", "Revisão de rascunhos"
- `.specs/STATE.md` AD-001 (names), AD-002 (ownership)

---

## Success Criteria

- [ ] A practice session from start to summary takes no step beyond choosing subject/topic and answering.
- [ ] Every draft approved in the app becomes `reviewed` in the repo after one `npm run apply-reviews` run, with `npm run validate` green.
- [ ] The 5 weakest topics match a hand count over the same `stats`.
