# take-exam verification

**Verdict**: FAIL
**Proofs**: `proofs.md` at d89733e
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `src/db/db.test.ts `opens simulado with four tables`` | yes |
| C2 | `src/db/db.test.ts `stores attempt with every field`` | no - round-trips response 1 on option_order [2,0,1,3], so it cannot tell displayed from original index (see F4) |
| C3 | `src/db/db.test.ts `creates default settings row on first open`` | yes |
| C4 | `e2e/home.spec.ts `fresh home shows profile modes and empty states`` | yes |
| C5 | `e2e/home.spec.ts `continuar card shows mode and answered count`` | yes |
| C6 | `DiscardAttemptDialog.test.tsx `shows discard message and both buttons`` | no - renders the dialog alone; never taps Simulado completo/Mini-simulado on Home with an attempt open (e2e `cancel keeps...` does, but is not the selected proof) |
| C7 | `src/db/attempts.test.ts `discard deletes in-progress attempt and leaves stats and finished attempts`` | yes (repo layer); Home wiring of discard-before-start is what breaks in F3 |
| C8 | `e2e/home.spec.ts `continuar opens saved question`` | yes |
| C9 | `homeSummary.test.ts `no finished full attempt gives empty last grade`` | yes (service; text rendering is in Home.tsx, unasserted) |
| C10 | `homeSummary.test.ts `last grade formats 52.25 as 52,25 de 80 with status`` | yes |
| C11 | `homeSummary.test.ts `no finished attempt gives no weakest subject`` | yes |
| C12 | `homeSummary.test.ts `weakest subject is lowest percentage with ties by profile order`` | yes |
| C13 | `e2e/home.spec.ts `placeholders read Em breve`` | yes |
| C14 | `DiscardAttemptDialog.test.tsx `Cancelar closes without discarding`` | no - asserts onConfirm not called, not that the in-progress attempt is unchanged on Home |
| C15 | `src/db/attempts.test.ts `getInProgress and discardInProgress guard every mode`` | yes |
| C16 | `startAttempt.test.ts `creates and saves full attempt before returning`` | yes |
| C17 | `e2e/home.spec.ts `shortage notice lists warnings before question 1`` | yes for full; mini shortage (EXAM-46) unproven; notice not durable (F7) |
| C18 | `startAttempt.test.ts `creates no attempt when assemble returns zero questions`` | no - proves the service returns the error; the Home display is untested, and the Home flow discards first (F3) |
| C19 | `QuestionTopBar.test.tsx `full mode shows countdown position and subject`` | yes |
| C20 | `countdown.test.ts `remaining equals duration minus elapsed since started_at`` | yes (pure function) |
| C21 | `finishAttempt.test.ts `finishing twice stores one result`` | no - service only; timer-expiry path on the Grid does not exist (F2); `toContain` on two finished_at values is loose |
| C22 | `e2e/grid.spec.ts `finished attempt question route opens result`` | yes |
| C23 | `finishAttempt.test.ts `finishes expired attempt with remaining_s 0`` | no - service only; criterion says reopening the app opens the Result screen, which Home does not do (F1) |
| C24 | `QuestionTopBar.test.tsx `A+ and A− step font within 14 to 22`` | no - asserts the state number and settings, not that stem, passage and options render at that size (e2e `answer and clear survive reload` does for stem/option at 20, not selected) |
| C25 | `QuestionBody.test.tsx `labels options A to E in option_order`` | yes |
| C26 | `MiniSizeDialog.test.tsx `asks Quantas questões with 10 and 20`` | no - component alone; the Mini-simulado tap on Home is not performed (e2e `mini size dialog...` does, unselected) |
| C27 | `PassagePanel.test.tsx `toggles Mostrar texto and Ocultar texto`` | yes |
| C28 | `QuestionBody.test.tsx `image sits between stem and options`` | yes |
| C29 | `attemptStore.test.ts `answer persists response before resolving`` | yes (shuffled order maps displayed 1 to original 0; sequencing checked) |
| C30 | `attemptStore.test.ts `tapping selected option clears response`` | no - clears only with identity option_order; shuffled clear untested (code is right) |
| C31 | `attemptStore.test.ts `failed write shows error and keeps previous response`` | no - asserts store state, not that Question renders the message |
| C32 | `e2e/question.spec.ts `next and swipe left advance and save index`` | yes (my 59/60 px probe also holds) |
| C33 | `e2e/question.spec.ts `previous and swipe right go back and are disabled on first`` | yes |
| C34 | `e2e/question.spec.ts `marcar toggles desmarcar and persists`` | yes |
| C35 | `QuestionTopBar.test.tsx `Grade button opens grid`` | no - asserts a prop callback; the real navigation to /grid is not asserted |
| C36 | `e2e/question.spec.ts `touch targets are at least 48px`` | yes |
| C37 | `e2e/question.spec.ts `no horizontal scroll at 360 and 430`` | yes |
| C38 | `e2e/question.spec.ts `back button returns home keeping attempt`` | yes |
| C39 | `e2e/grid.spec.ts `grid groups squares by subject with three states`` | yes |
| C40 | `e2e/grid.spec.ts `tapping a square opens that question`` | yes |
| C41 | `e2e/grid.spec.ts `finalizar dialog counts blanks`` | no - covers 3 and 0 only; n=1 renders 'questão' (F5) |
| C42 | `finishAttempt.test.ts `stores result finished_at and remaining_s`` | no - does not assert the route /result/:id (e2e `finalizar opens the result route` does, unselected) |
| C43 | `e2e/grid.spec.ts `voltar keeps attempt in progress`` | yes |
| C44 | `e2e/grid.spec.ts `resume restores order answers and flags`` | yes |
| C45 | `countdown.test.ts `recomputes after a gap while closed`` | no - pure function; no test that a resumed screen shows the recomputed value (e2e only checks the label is visible) |
| C46 | `startAttempt.test.ts `creates mini attempt with chosen size`` | no - sizes only; EXAM-17/18 applied to mini not asserted |
| C47 | `QuestionTopBar.test.tsx `mini mode shows no countdown`` | yes |
| C48 | `finishAttempt.test.ts `finishes mini attempt with result`` | yes (service) |
| C49 | `e2e/question.spec.ts `shuffled options store the original index and score correct`` | yes - added by the fixer for EXAM-49, awaiting the verifier's re-judgement |
| C50 | `e2e/grid.spec.ts `finalizar dialog wording for 1, 3 and 0 blanks`` | yes - added by the fixer for EXAM-50, awaiting the verifier's re-judgement |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| F1 EXAM-23: reopening the app after expiry does not finish the attempt or open the Result screen; Home stays on `/` with a card reading "Tempo restante: 0:00:00" until she taps Continuar | Probe at HEAD: expired full attempt seeded, Home reloaded at +211 min: URL stays `/`, card shows 0:00:00, attempt unfinished. C23 only runs `finishAttempt` with a past `now`; the e2e `reopen after expiry opens result` goes straight to `/attempt/:id`, not selected by any check | On Home load, finish an expired in-progress full attempt and navigate to `/result/:id`; make C23 select an e2e that opens `/` | 3393db5; C23 `e2e/home.spec.ts` "opening the app after expiry finishes the attempt and opens result" |
| F2 EXAM-21: Grid has no timer and no expiry check, so the countdown reaching 0 while she is on the grid never finishes the attempt (Próxima on the last question lands on the Grid) | Probe: expired full attempt opened at `/attempt/:id/grid`, waited 1.5 s: still on the Grid, `finished_at` null. `Grid.tsx` has no `remainingSeconds` use | Run the same expiry check and interval in Grid; add an e2e on the Grid with the clock past 3h30 and select it for C21 | 3393db5; C21 `e2e/grid.spec.ts` "countdown reaching zero on the grid finishes once and opens result" and "expired attempt on the grid opens result" |
| F3 EXAM-18 / EXAM-07: Home discards the in-progress attempt before `startAttempt` runs, so when assemble returns zero questions the old attempt is already deleted and the user loses it for nothing; the Home error display is also untested | Throwaway Home test with `startAttempt` mocked to return the error: alert shows the message, `db.attempts.count()` is 0 afterwards. C18 proves only the service result | Start first, discard only after a successful assemble (or discard and create in one step); add a Home test for the error with an attempt left in place | 11fe2b2; C18 `Home` "zero questions shows the error and keeps the in-progress attempt" (the bundled e2e bank cannot yield zero questions, so the display test is a screen-level vitest) |
| F4 EXAM-02 says `response` is "a displayed index" but the code stores the original option index (`option_order[displayed]`) | `attemptStore.ts` (`picked = item.option_order[displayed]`), `QuestionBody.tsx` (`selected = item.response === original`); my shuffled probe (order [3,1,0,2], tap letter B) stored 1 and scored correct 1, so the code is consistent with `score`. C2 uses response 1 on order [2,0,1,3] and cannot tell the two apart | Append a new requirement ID stating `response` is the original option index; make C2's test assert it with a shuffled order | 558a082; new EXAM-49, C49 `e2e/question.spec.ts` "shuffled options store the original index and score correct" |
| F5 EXAM-41: with one blank the dialog reads "Você deixou 1 questão em branco." while the criterion text is "<n> questões" | Probe at HEAD printed "Finalizar o simulado? Você deixou 1 questão em branco."; C41's test covers 3 and 0 only | Spec owner decides: amend the spec text to allow the singular (new requirement ID) and add n=1 to the C41 test, or use "questões" | 558a082; new EXAM-50, C50 `e2e/grid.spec.ts` "finalizar dialog wording for 1, 3 and 0 blanks" |
| F6 Several checks pass without holding the criterion's gesture or screen: C6, C14, C26 (component rendered alone, Home tap not done), C24 (font state, not applied size), C31 (store, not the rendered message), C35 (prop callback, no navigation), C42 (no `/result/:id` route assertion), C45 and C20 (pure function, not the resumed screen), C46 (no mini warnings or zero-questions check), C21 (`toContain` on two finished_at values; no timer path) | See the `Holds` column | Re-point those proofs to the existing e2e tests (`cancel keeps...`, `mini size dialog...`, `finalizar opens the result route`, `answer and clear survive reload`) or add assertions on the screen | 407be35; C6/C14/C26/C24/C31/C35/C42/C45/C20/C46/C30/C21 re-pointed or strengthened (see tasks.md Proof lines) |
| F7 EXAM-17: the shortage notice lives in Home component state, so a reload or back from it loses it and Continuar goes straight to question 1; mini shortage (EXAM-46) has no test | `Home.tsx` `notice` state; `warnings` are stored on the attempt but not read by Question | Show stored `warnings` before question 1 on first open, or accept and document; add a mini-shortage test | 3ceb0b6, a54967b; C17 `e2e/home.spec.ts` "shortage notice survives reload and leaves once a question is answered" (full and mini) |

Probed with no finding: swipe at 59 px stays and 60 px advances; answer with shuffled `option_order` scores correctly; countdown boundary read from code (`floor` of elapsed, 0 only at exactly 12600 s elapsed); weakest-subject tie broken by profile order by cross-multiplication; all visible text read is pt-BR. Author notes: shortage notice on Home is allowed by EXAM-17 ("a notice before question 1"), so it is only F7; zero-question display and the expired Grid are F3 and F2.
