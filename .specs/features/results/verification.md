# Results verification

**Verdict**: FAIL
**Proofs**: `proofs.md` at 3e58979
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `e2e/results.spec.ts` `finishing a full exam opens its result` | yes - URL, status, grade, time and the four reasons |
| C2 | `Result.test.tsx` `shows Aprovada as the main status when passing` | yes - h1 is Aprovada, no Eliminada |
| C3 | `Result.test.tsx` `shows Eliminada with every reason one per line` | yes - exact list of both reasons |
| C4 | `format.test.ts` `formats 52.5 of 80 with two decimals and decimal comma` | yes |
| C5 | `Result.test.tsx` `lists one row per component in profile order` | yes - all six rows, all cells |
| C6 | `Result.test.tsx` `marks rows below the minimum` | yes - only the failing row is marked |
| C7 | `format.test.ts` `formats hours and minutes` | yes - 65 and 42 min |
| C8 | `format.test.ts` `uses the profile duration on timeout` | yes - 210 and 500 min, plus 209 sibling |
| C9 | `Result.test.tsx` `shows the stored result without recomputing` | yes - items blank, stored result approved |
| C10 | `e2e/results.spec.ts` `unknown attempt redirects to Inicio` | yes - missing id only; the unfinished case is covered by a unit test the proof does not select |
| C11 | `MiniResult.test.tsx` `shows percent per subject and overall` | yes for display; rounding is the engine's, shown from stored values |
| C12 | `MiniResult.test.tsx` `shows no status and no weighted grade` | yes |
| C13 | `e2e/results.spec.ts` `review opens the first question` | yes - URL, 1 de 40, stem |
| C14 | `Review.test.tsx` `shows stem passage image and options in stored order` | yes |
| C15 | `Review.test.tsx` `highlights the correct option` | yes - data-status per option |
| C16 | `Review.test.tsx` `marks the chosen wrong option` | yes |
| C17 | `Review.test.tsx` `shows Em branco for a blank item` | yes |
| C18 | `Review.test.tsx` `shows explanation and references` | yes - markdown rendered, both references |
| C19 | `sourceLine.test.ts` `formats an official source` | yes - exact string |
| C20 | `sourceLine.test.ts` `labels variation and generated sources` | yes |
| C21 | `Review.test.tsx` `navigates in attempt order` | yes - next, previous, both disabled ends; swipe has its own test |
| C22 | `e2e/results.spec.ts` `back to result returns to the same attempt` | yes |
| C23 | `finishAttempt.test.ts` `writes stats for full mini and mistakes attempts` | yes - exact row for p0, other fields per mode |
| C24 | `applyAttemptStats.test.ts` `increments seen and sets last_seen_at` | yes |
| C25 | `applyAttemptStats.test.ts` `counts a correct item` | yes |
| C26 | `applyAttemptStats.test.ts` `counts wrong and blank items as errors` | yes |
| C27 | `applyAttemptStats.test.ts` `leaves the notebook at streak 2` | yes for 1->2 and 0->1; streak above 2 is not tested (probe at streak 7 holds) |
| C28 | `finishAttempt.test.ts` `applies stats once when finished twice` | yes |
| C29 | `finishAttempt.test.ts` `leaves stats unchanged on discard` | yes |
| C30 | `finishAttempt.test.ts` `rolls back result and stats together` | yes |
| C31 | `Mistakes.test.tsx` `shows notebook count per subject` | yes - total and per-subject lines, with ineligible and missing ids |
| C32 | `Mistakes.test.tsx` `shows the empty state and disables the button` | yes |
| C33 | `Mistakes.test.tsx` `starts a session with up to 10 notebook questions` | yes |
| C34 | `MistakesSession.test.tsx` `shows the correction right after answering` | yes for a wrong answer; the correct-answer alert is not asserted |
| C35 | `MistakesSession.test.tsx` `locks the response after correction` | yes |
| C36 | `MistakesSession.test.tsx` `finishes with the answered summary` | no - proof selects only the last-question path ("2 de 3 acertos"); the Encerrar path is a sibling test the proof does not select; singular text deviates from the spec literal with no test (F3) |
| C37 | `applyAttemptStats.test.ts` `skips unanswered items of a mistakes attempt` | yes |
| C38 | `mistakes.test.ts` `excludes missing and ineligible questions` | yes - both settings |
| C39 | `Mistakes.test.tsx` `asks to discard the attempt in progress` | yes - cancel keeps it, confirm replaces it |
| C40 | `Result.test.tsx` `shows zero grade with every subject below minimum` | no - the score is hand-written in the test, so it proves the screen shows a stored zero, not that a zero-answer attempt yields it (engine owns the scoring); acceptable at this layer, noted only |
| C41 | `Result.test.tsx` `shows the real item count of a short subject` | yes |
| C42 | `applyAttemptStats.test.ts` `advances the streak of a notebook question in a full attempt` | yes |
| C43 | `Home.test.tsx` `shows the mistakes label and resumes at the mistakes route` | yes - added by the fixer |
| C44 | `Result.test.tsx` `shows only the answered items of an ended mistakes attempt` | yes - added by the fixer |
| C45 | `homeSummary.test.ts` `weakest subject ignores the items skipped in an ended mistakes attempt` | yes - added by the fixer |
| C46 | `MistakesSession.test.tsx` `words the summary in singular for one answered item and plural otherwise` | yes - added by the fixer |
| C47 | `MistakesSession.test.tsx` `shows the last correction before the summary` | yes - added by the fixer |
| C48 | `MistakesSession.test.tsx` `finishes with the answered summary when ending early` | yes - added by the fixer |
| C49 | `Review.test.tsx` `marks a voided question as Anulada instead of right or wrong` | yes - added by the fixer |
| C50 | `MistakesSession.test.tsx` `marks a voided question as Anulada and counts it as a hit` | yes - added by the fixer |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| F1 (Major): an in-progress `mistakes` attempt breaks Home and the single in-progress rule. The card has an empty title and "Continuar simulado" links to `/attempt/:id` (the exam screen), not `/mistakes/:id`. | Probe at HEAD: Home with a `mistakes` attempt in progress renders card text "0 de 3 respondidas" with no title, link `/attempt/m`. `Home.tsx` `MODE_LABEL` has only full/mini and the link is fixed. No criterion or test. | Add a criterion and check: Home shows a mistakes label and resumes at `/mistakes/:id`; add the label and route by mode | 61f433d - C43 (RES-43) |
| F2 (Major): the Result screen of an ended-early `mistakes` attempt contradicts the session summary. Review's "Voltar ao resultado" lands there. | Probe: 5 items, 2 answered, 1 right. Summary says "1 de 2 acertos"; `/result/m` says "Resultado do mini-simulado ... Geral: 20% (1 de 5)", counting skipped items as wrong (stored result is `scorePercent` over all items). The Home "matéria mais fraca" also counts them. Spec RES-37 says skipped items do not count. | Decide the mistakes result (answered items only, own title) and add a criterion and check; or send "Voltar ao resultado" to the session summary for `mistakes` | 84cdd56 - C44 and C45 (RES-44, RES-45); the stored result and Home weakest count only answered items via `countedItems` |
| F3 (Minor): the mistakes summary uses singular "1 de 1 acerto" / "0 de 1 acerto"; RES-36 literal is "<n> de <m> acertos". No check covers the singular. | `MistakesSession.tsx` `answered.length === 1 ? 'acerto'`; probe printed "0 de 1 acerto" | Either keep the plural per spec, or amend the spec by a new requirement and add a check asserting the singular; add a test for m = 1 | 1ac5f0d - C46 (RES-46); singular kept by decision |
| F4 (Minor): RES-34 (correction right after answering) and RES-36 (answering the last question finishes) conflict for the last item. The last answer never shows its correction or explanation in the session; C34 and C36 do not assert the last item. | `MistakesSession.tsx` `answer` calls `finish()` when `index === total - 1`; summary shows only counts | Decide: show the last correction before finishing, or record the exception in the spec; add a check on the last item | 8d7a485 - C47 (RES-47) and C36 on the last-question path; existing last-answer tests (C36 unit, e2e `a session drills only notebook questions and ends with the summary`, e2e two-sessions test) now press "Ver resumo" as the decision requires, assertions kept |
| F5 (Minor): a voided question is inconsistent between score and screens, and no criterion or test names it. Stats and score count it correct (for a blank too), but Review and the session mark a chosen option other than `answer` as "Errada (sua resposta)". In the session the alert says "Correta" while an option is marked wrong. | `QuestionBody.tsx` `reviewOf` uses `answer` only; `MistakesSession.tsx` `isCorrect` treats voided as correct; `computeAttemptStats` probe: voided blank gives correct+1, streak 1 | Add a criterion for voided questions in review and stats (for example label "Anulada", no wrong mark) with a check | 499462c - C49 and C50 (RES-48, RES-49); voided counts as correct by decision |
| F6 (Minor): C36's proof selects one of two tests that exercise RES-36 ("answers the last question" or "Encerrar"). | `proofs.md` C36 names `finishes with the answered summary`; `finishes with the answered summary when ending early` is not selected | Split into two checks, or give C36 the Encerrar test | 8d7a485 and 2d9b96e - C36 and C48 each have their own proof; C27 adds streak 7; C40 now proves scoring through `finishAttempt` |
| F7 (Minor, no spec impact): swipe logic is duplicated in `Review.tsx` and `Question.tsx`. The review swipe has a test but it is not tied to a check. | `Review.tsx` `onPointerDown/Up`, `SWIPE_MIN_PX` copied from `Question.tsx` | Extract a shared hook | a983ebf - `useSwipe` shared by Review and Question; swipe tests in Review.test.tsx and e2e/question.spec.ts stay green |

Also probed and holding at HEAD: `formatTimeSpent` for a 300 min mini ("5h 00min"), a full attempt at 209 min 59 s ("3h 29min") and 59 s ("0min"); a streak of 7 with `in_mistakes` true and a correct answer leaves the notebook; a practice attempt writes no stats; a mistakes finish writes stats once and leaves no attempt in progress; all visible text read is pt-BR. Item counts per subject in Result come from the bank (`Result.tsx` `itemCount`): a question later removed from the bank would shrink "x de n" while the stored component values stay; no criterion forbids it.
