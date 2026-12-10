# Results Specification

**Approved**: 2026-12-09 - user: "aprovado, deixe tudo para eu rodar em uma nova sessão zerada de contexto"

## Problem Statement

After a full exam she needs to know, in the official format, whether she would pass and exactly why not; after any attempt she needs to see what she got wrong and why. Every wrong or blank answer must feed a mistakes notebook she can drill until each question is answered right twice in a row. Without this slice the app grades nothing and teaches nothing.

## Goals

- [ ] A finished full exam shows the official grade, status and every elimination reason, matching a hand calculation.
- [ ] Every finished attempt updates per-question stats exactly once.
- [ ] "Refazer erros" drills only notebook questions and removes a question after 2 consecutive correct answers.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Scoring and assembly logic (`score`, `assemble`) | Owned by `engine` (AD-002); this slice calls it |
| Finishing an attempt (confirm dialog, timeout auto-finish, `finished_at`) | Owned by `take-exam` (AD-002) |
| Home screen, "última nota", "matéria mais fraca" | Owned by `take-exam` (F1) |
| Practice mode (F4) and its stats writes | Owned by `study`; it reuses the stats rule defined here |
| Performance charts, weakest topics (F7) | Owned by `study` |
| History list of past attempts | Not in the PRD |
| Spaced repetition in the notebook | PRD "Depois do MVP" |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| "Refazer erros" session size | 10 questions, or fewer when the notebook has fewer | User chose "10 por sessão" for practice and mistakes | y - user 2026-12-09 |
| Starting "Refazer erros" while another attempt is in progress | Same rule as every mode: confirm, then discard the current attempt | User chose "Uma por vez, confirma" | y - user 2026-12-09 |
| Mini exam result content | Percent correct per subject and overall, no status | PRD F3 | y - user 2026-12-09 |
| Which modes write stats in this slice | `full`, `mini`, `mistakes` on finish; `practice` writes through the same rule in `study` | AD-002 ownership | y - defaults approved with the spec 2026-12-09 |
| Stats rule per item | `seen+1`, `last_seen_at=finished_at`; correct: `correct+1`, `correct_streak+1`, and `in_mistakes=false` when the streak reaches 2; wrong or blank: `wrong+1`, `correct_streak=0`, `in_mistakes=true` | PRD F6 ("2 acertos seguidos"), blank counts as error | y - defaults approved with the spec 2026-12-09 |
| Correct answers outside the notebook | Streak still counts; a question already out of the notebook stays out | Only wrong/blank puts a question in | y - defaults approved with the spec 2026-12-09 |
| Unanswered items in an ended "Refazer erros" session | Not counted: no stats change for them | She skipped them by ending early, not by answering blank under exam conditions | y - defaults approved with the spec 2026-12-09 |
| Time spent format | `Xh YYmin` (e.g. "1h 05min"); under 1 hour `YYmin`; a timed-out attempt shows the full duration | Readable on a phone | y - defaults approved with the spec 2026-12-09 |
| Grade format | Two decimals with decimal comma, e.g. "52,50 de 80,00" | pt-BR convention, matches the edital | y - defaults approved with the spec 2026-12-09 |
| Source line for non-official questions | "Variação de questão oficial" for `variation`, "Questão inédita (gerada por IA)" for `generated` | Honest provenance; no agency/year exists | y - defaults approved with the spec 2026-12-09 |
| Notebook question no longer in the bank or no longer eligible (`draft`, `voided`, or not `official` while "só oficiais" is on) | Skipped by "Refazer erros"; not counted in the notebook total | Engine eligibility rules apply to every mode | y - defaults approved with the spec 2026-12-09 |
| Where the result lives | Computed once at finish and stored in `attempts.result`; the screen reads the stored result | Reopening shows the same numbers even if the bank changes later | y - defaults approved with the spec 2026-12-09 |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Official result of a full exam ⭐ MVP

**User Story**: As the candidate, I want my full exam graded exactly like the official exam so that I know whether I would pass and why not.

**Why P1**: The result is half of the app's core (PRD: "O simulado completo e o resultado são o núcleo").

**Acceptance Criteria**:

1. WHEN a `full` attempt is finished THEN the system SHALL show the Result screen for that attempt <!-- RES-01 -->
2. WHEN the Result screen shows a `full` attempt whose result passes THEN the system SHALL show the status "Aprovada" as the most prominent element <!-- RES-02 -->
3. WHEN the Result screen shows a `full` attempt whose result fails THEN the system SHALL show the status "Eliminada" and every reason returned by the engine, one per line, in the engine's wording (e.g. "Conhecimentos Específicos: 4 acertos, mínimo 5", "Total 38,25, mínimo 40") <!-- RES-03 -->
4. The system SHALL show the total grade as "<grade> de <max>" with two decimals and a decimal comma (e.g. "52,50 de 80,00") <!-- RES-04 -->
5. The system SHALL show one row per profile component, in profile order, with the subject name, correct answers out of questions, points earned and the minimum correct required <!-- RES-05 -->
6. IF a subject's correct count is below its minimum THEN the system SHALL mark that row as below minimum <!-- RES-06 -->
7. The system SHALL show the time spent as `Xh YYmin`, or `YYmin` under one hour, computed from `started_at` to `finished_at` <!-- RES-07 -->
8. IF the attempt ended by timeout THEN the system SHALL show the time spent as the profile duration <!-- RES-08 -->
9. WHEN she reopens the Result screen of a finished attempt (reload or app restart) THEN the system SHALL show the same stored result without recomputing it <!-- RES-09 -->
10. IF the Result route names an attempt that does not exist or is not finished THEN the system SHALL redirect to Início <!-- RES-10 -->

**Independent Test**: Finish a seeded full attempt with known answers; the screen shows the hand-calculated grade, status and reasons.

---

### P1: Mini exam result ⭐ MVP

**User Story**: As the candidate, I want a quick percent-by-subject view after a mini exam so that I see where I stand without a pass/fail verdict.

**Why P1**: F3 is in the MVP and is useless without its result.

**Acceptance Criteria**:

1. WHEN a `mini` attempt is finished THEN the system SHALL show the percent correct per subject present in the attempt and the overall percent, rounded to whole numbers <!-- RES-11 -->
2. WHILE the Result screen shows a `mini` attempt the system SHALL show neither "Aprovada" nor "Eliminada" nor a weighted grade <!-- RES-12 -->

**Independent Test**: Finish a seeded mini attempt; percentages match, no status appears.

---

### P1: Question-by-question review ⭐ MVP

**User Story**: As the candidate, I want to review each question with my answer, the correct one and the explanation so that I learn from the attempt.

**Why P1**: PRD F5 "Depois, revisão questão a questão".

**Acceptance Criteria**:

1. WHEN she uses "Revisar questões" on the Result screen THEN the system SHALL show the first question of the attempt in review mode <!-- RES-13 -->
2. The review SHALL show the stem, the passage when the question has `passage_id`, the image when present, and the options in the same order and letters she saw in the attempt <!-- RES-14 -->
3. The review SHALL highlight the correct option as correct <!-- RES-15 -->
4. IF her response differs from the correct option THEN the review SHALL mark her chosen option as wrong <!-- RES-16 -->
5. IF she left the question blank THEN the review SHALL show "Em branco" as her answer <!-- RES-17 -->
6. The review SHALL show the explanation (markdown) and the references list <!-- RES-18 -->
7. WHERE the question source type is `official` the review SHALL show board, agency, year and question number (e.g. "FUNDATEC · Pref. Estrela Velha/RS · 2026 · questão 36") <!-- RES-19 -->
8. WHERE the question source type is `variation` or `generated` the review SHALL show "Variação de questão oficial" or "Questão inédita (gerada por IA)" respectively <!-- RES-20 -->
9. WHEN she uses "Próxima" or "Anterior" (or swipes) THEN the system SHALL show the next or previous question of the attempt, in attempt order <!-- RES-21 -->
10. WHEN she uses "Voltar ao resultado" THEN the system SHALL show the Result screen of the same attempt <!-- RES-22 -->

**Independent Test**: Open review of a seeded attempt with one correct, one wrong and one blank item; each renders as specified.

---

### P1: Per-question stats ⭐ MVP

**User Story**: As the candidate, I want every answer I give recorded per question so that assembly prioritises unseen and missed questions and the notebook stays current.

**Why P1**: Assembly priorities (PRD "Montagem" step 3) and F6 depend on it.

**Acceptance Criteria**:

1. WHEN an attempt of mode `full`, `mini` or `mistakes` is finished THEN the system SHALL apply the stats rule to every counted item of that attempt <!-- RES-23 -->
2. WHEN the stats rule applies to an item THEN the system SHALL increment `seen` and set `last_seen_at` to the attempt's `finished_at` <!-- RES-24 -->
3. WHEN the stats rule applies to a correct item THEN the system SHALL increment `correct` and `correct_streak` <!-- RES-25 -->
4. WHEN the stats rule applies to a wrong or blank item THEN the system SHALL increment `wrong`, set `correct_streak` to 0 and set `in_mistakes` to true <!-- RES-26 -->
5. WHEN a correct item brings `correct_streak` to 2 or more THEN the system SHALL set `in_mistakes` to false <!-- RES-27 -->
6. The system SHALL apply stats exactly once per finished attempt, even if the finish is triggered twice or the app reloads during finish <!-- RES-28 -->
7. IF an attempt is discarded THEN the system SHALL leave `stats` unchanged <!-- RES-29 -->
8. The system SHALL store the attempt's result and its stats changes in one IndexedDB transaction, so that neither is saved without the other <!-- RES-30 -->

**Independent Test**: Finish one attempt, finish it again; stats change once. Discard another; stats unchanged.

---

### P1: Mistakes notebook and "Refazer erros" ⭐ MVP

**User Story**: As the candidate, I want to drill the questions I missed until I get them right twice in a row so that my weak points close.

**Why P1**: PRD F6 and acceptance criterion "Exportar e importar o backup restaura ... o caderno de erros" assume it.

**Acceptance Criteria**:

1. The Caderno de erros screen SHALL show the number of eligible questions with `in_mistakes` true and their count per subject <!-- RES-31 -->
2. IF the notebook has no eligible questions THEN the system SHALL show "Nenhuma questão no caderno de erros." and disable "Refazer erros" <!-- RES-32 -->
3. WHEN she uses "Refazer erros" THEN the system SHALL start a `mistakes` attempt with up to 10 questions drawn only from eligible notebook questions <!-- RES-33 -->
4. WHEN she selects an option in a `mistakes` attempt THEN the system SHALL save the response and immediately show whether it is correct, the correct option and the explanation <!-- RES-34 -->
5. WHILE a `mistakes` item shows its correction the system SHALL not allow changing the response <!-- RES-35 -->
6. WHEN she answers the last question or uses "Encerrar" THEN the system SHALL finish the attempt and show "<n> de <m> acertos", where m is the number of answered items <!-- RES-36 -->
7. IF she ends a `mistakes` attempt with unanswered items THEN the system SHALL exclude those items from stats <!-- RES-37 -->
8. IF a notebook question is missing from the bank or not eligible THEN the system SHALL exclude it from the count and from "Refazer erros" <!-- RES-38 -->
9. IF another attempt is in progress when she uses "Refazer erros" THEN the system SHALL ask "Descartar o simulado em andamento?" and start the new attempt only after confirmation <!-- RES-39 -->

**Independent Test**: Seed stats with 3 notebook questions; run "Refazer erros", answer one right twice across two sessions; it leaves the notebook.

---

## Edge Cases

- IF the attempt has zero answered items THEN the Result screen SHALL show grade "0,00 de 80,00" and all subjects below minimum <!-- RES-40 -->
- IF the bank had too few questions so a subject has fewer items than the profile THEN the Result screen SHALL show that subject's real item count and the engine's verdict <!-- RES-41 -->
- WHEN a question appears in a `full` attempt while already in the notebook and is answered correctly THEN its streak SHALL count toward leaving the notebook <!-- RES-42 -->

## Added after verification

Requirements appended by the fixer for verification findings; the approved criteria above are unchanged.

- WHILE a `mistakes` attempt is in progress the Home card SHALL be titled "Refazer erros" and "Continuar simulado" SHALL open `/mistakes/:id` <!-- RES-43 -->
- WHEN a `mistakes` attempt is finished THEN its Result screen SHALL be titled "Resultado de Refazer erros" and SHALL count only the answered items ("<n> de <m>" with m = answered items); skipped items are not wrong <!-- RES-44 -->
- The Home "matéria mais fraca" SHALL ignore the items a `mistakes` attempt left unanswered <!-- RES-45 -->
- The `mistakes` summary SHALL write "<n> de <m> acerto" when m is 1 and "<n> de <m> acertos" otherwise (singular is correct pt-BR); this refines the wording of RES-36 without changing it <!-- RES-46 -->
- WHEN she answers the last question of a `mistakes` attempt THEN the system SHALL keep the attempt open and show that item's correction and explanation (RES-34), and SHALL finish and show the summary only on "Ver resumo"; "Encerrar" still ends early <!-- RES-47 -->
- IF a question in the review is `voided` THEN the review SHALL show "Anulada — conta como acerto" and SHALL mark no option as right or wrong, whatever she chose or left blank (a voided question counts as correct, as the score does) <!-- RES-48 -->
- IF a `mistakes` item is a `voided` question THEN the session SHALL show "Anulada — conta como acerto" with no right or wrong mark, count it as a hit in the summary, and not show "Correta" or "Incorreta" <!-- RES-49 -->
<!-- ADDED-END -->

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| RES-01 | P1: Official result of a full exam | Tasks | Pending |
| RES-02 | P1: Official result of a full exam | Tasks | Pending |
| RES-03 | P1: Official result of a full exam | Tasks | Pending |
| RES-04 | P1: Official result of a full exam | Tasks | Pending |
| RES-05 | P1: Official result of a full exam | Tasks | Pending |
| RES-06 | P1: Official result of a full exam | Tasks | Pending |
| RES-07 | P1: Official result of a full exam | Tasks | Pending |
| RES-08 | P1: Official result of a full exam | Tasks | Pending |
| RES-09 | P1: Official result of a full exam | Tasks | Pending |
| RES-10 | P1: Official result of a full exam | Tasks | Pending |
| RES-11 | P1: Mini exam result | Tasks | Pending |
| RES-12 | P1: Mini exam result | Tasks | Pending |
| RES-13 | P1: Question-by-question review | Tasks | Pending |
| RES-14 | P1: Question-by-question review | Tasks | Pending |
| RES-15 | P1: Question-by-question review | Tasks | Pending |
| RES-16 | P1: Question-by-question review | Tasks | Pending |
| RES-17 | P1: Question-by-question review | Tasks | Pending |
| RES-18 | P1: Question-by-question review | Tasks | Pending |
| RES-19 | P1: Question-by-question review | Tasks | Pending |
| RES-20 | P1: Question-by-question review | Tasks | Pending |
| RES-21 | P1: Question-by-question review | Tasks | Pending |
| RES-22 | P1: Question-by-question review | Tasks | Pending |
| RES-23 | P1: Per-question stats | Tasks | Pending |
| RES-24 | P1: Per-question stats | Tasks | Pending |
| RES-25 | P1: Per-question stats | Tasks | Pending |
| RES-26 | P1: Per-question stats | Tasks | Pending |
| RES-27 | P1: Per-question stats | Tasks | Pending |
| RES-28 | P1: Per-question stats | Tasks | Pending |
| RES-29 | P1: Per-question stats | Tasks | Pending |
| RES-30 | P1: Per-question stats | Tasks | Pending |
| RES-31 | P1: Mistakes notebook and "Refazer erros" | Tasks | Pending |
| RES-32 | P1: Mistakes notebook and "Refazer erros" | Tasks | Pending |
| RES-33 | P1: Mistakes notebook and "Refazer erros" | Tasks | Pending |
| RES-34 | P1: Mistakes notebook and "Refazer erros" | Tasks | Pending |
| RES-35 | P1: Mistakes notebook and "Refazer erros" | Tasks | Pending |
| RES-36 | P1: Mistakes notebook and "Refazer erros" | Tasks | Pending |
| RES-37 | P1: Mistakes notebook and "Refazer erros" | Tasks | Pending |
| RES-38 | P1: Mistakes notebook and "Refazer erros" | Tasks | Pending |
| RES-39 | P1: Mistakes notebook and "Refazer erros" | Tasks | Pending |
| RES-40 | Edge cases | Tasks | Pending |
| RES-41 | Edge cases | Tasks | Pending |
| RES-42 | Edge cases | Tasks | Pending |
| RES-43 | Added after verification | Tasks | Verified |
| RES-44 | Added after verification | Tasks | Verified |
| RES-45 | Added after verification | Tasks | Verified |
| RES-46 | Added after verification | Tasks | Verified |
| RES-47 | Added after verification | Tasks | Verified |
| RES-48 | Added after verification | Tasks | Verified |
| RES-49 | Added after verification | Tasks | Verified |

**Coverage:** 42 total, 0 mapped to tasks, 42 unmapped ⚠️ (tasks not written yet)

---

## Sources

- `docs/PRD — App de Simulados para Concurso de Nutricionista.md` - F5, F6, "Pontuação", "Experiência no celular" (Resultado, Revisão de questão)
- `.specs/STATE.md` AD-001 (names), AD-002 (ownership)
- User answers 2026-12-09: sessions of 10; one in-progress attempt, confirm to discard

---

## Success Criteria

- [ ] Three hand-calculated cases (aprovada, eliminada por Conhecimentos Específicos, eliminada pelo total) show the exact grade, status and reasons.
- [ ] Finishing the same attempt twice changes stats once.
- [ ] A question answered correctly twice in a row leaves the notebook.
