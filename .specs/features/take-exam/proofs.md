# take-exam proofs

**HEAD**: 4b5ff23
**Tree**: clean
**Shell**: /bin/sh
**Result**: 72 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run unit / ✓ db schema > opens simulado with four tables` | pass |
| C2 | `run unit / ✓ db schema > stores attempt with every field` | pass |
| C3 | `run unit / ✓ db schema > creates default settings row on first open` | pass |
| C4 | `npx playwright test e2e/home.spec.ts -g "fresh home shows profile modes and empty states"` | pass |
| C5 | `npx playwright test e2e/home.spec.ts -g "continuar card shows mode and answered count"` | pass |
| C6 | `run unit / ✓ DiscardAttemptDialog > shows discard message and both buttons` | pass |
| C6 | `npx playwright test e2e/home.spec.ts -g "both modes ask to discard with both buttons when an attempt is open"` | pass |
| C7 | `run unit / ✓ attempts repo > discard deletes in-progress attempt and leaves stats and finished attempts` | pass |
| C8 | `npx playwright test e2e/home.spec.ts -g "continuar opens saved question"` | pass |
| C9 | `run unit / ✓ homeSummary > no finished full attempt gives empty last grade` | pass |
| C10 | `run unit / ✓ homeSummary > last grade formats 52.25 as 52,25 de 80 with status` | pass |
| C11 | `run unit / ✓ homeSummary > no finished attempt gives no weakest subject` | pass |
| C12 | `run unit / ✓ homeSummary > weakest subject is lowest percentage with ties by profile order` | pass |
| C13 | `npx playwright test e2e/home.spec.ts -g "placeholders read Em breve"` | pass |
| C14 | `run unit / ✓ DiscardAttemptDialog > Cancelar closes without discarding` | pass |
| C14 | `npx playwright test e2e/home.spec.ts -g "cancel keeps the in-progress attempt"` | pass |
| C15 | `run unit / ✓ attempts repo > getInProgress and discardInProgress guard every mode` | pass |
| C16 | `run unit / ✓ startAttempt > creates and saves full attempt before returning` | pass |
| C17 | `npx playwright test e2e/home.spec.ts -g "shortage notice lists warnings before question 1"` | pass |
| C17 | `npx playwright test e2e/home.spec.ts -g "shortage notice survives reload and leaves once a question is answere` | pass |
| C18 | `run unit / ✓ startAttempt > creates no attempt when assemble returns zero questions` | pass |
| C18 | `run unit / ✓ Home > zero questions shows the error and keeps the in-progress attempt` | pass |
| C19 | `run unit / ✓ QuestionTopBar > full mode shows countdown position and subject` | pass |
| C20 | `run unit / ✓ countdown > remaining equals duration minus elapsed since started_at` | pass |
| C20 | `run unit / ✓ QuestionTopBar > full mode shows countdown position and subject` | pass |
| C21 | `run unit / ✓ finishAttempt > finishing twice stores one result` | pass |
| C21 | `npx playwright test e2e/grid.spec.ts -g "countdown reaching zero on the grid finishes once and opens result"` | pass |
| C21 | `npx playwright test e2e/question.spec.ts -g "timer reaching zero opens result"` | pass |
| C22 | `npx playwright test e2e/grid.spec.ts -g "finished attempt question route opens result"` | pass |
| C23 | `run unit / ✓ finishAttempt > finishes expired attempt with remaining_s 0` | pass |
| C23 | `npx playwright test e2e/home.spec.ts -g "opening the app after expiry finishes the attempt and opens result"` | pass |
| C23 | `npx playwright test e2e/grid.spec.ts -g "expired attempt on the grid opens result"` | pass |
| C24 | `run unit / ✓ QuestionTopBar > A+ and A− step font within 14 to 22` | pass |
| C24 | `npx playwright test e2e/question.spec.ts -g "resize stem passage and options within 14 to 22"` | pass |
| C25 | `run unit / ✓ QuestionBody > labels options A to E in option_order` | pass |
| C26 | `run unit / ✓ MiniSizeDialog > asks Quantas questões with 10 and 20` | pass |
| C26 | `npx playwright test e2e/home.spec.ts -g "mini size dialog starts a 10 question mini"` | pass |
| C27 | `run unit / ✓ PassagePanel > toggles Mostrar texto and Ocultar texto` | pass |
| C28 | `run unit / ✓ QuestionBody > image sits between stem and options` | pass |
| C29 | `run unit / ✓ attemptStore > answer persists response before resolving` | pass |
| C30 | `run unit / ✓ attemptStore > tapping selected option clears response` | pass |
| C30 | `run unit / ✓ attemptStore > tapping selected option clears response under a shuffled order` | pass |
| C31 | `run unit / ✓ attemptStore > failed write shows error and keeps previous response` | pass |
| C31 | `run unit / ✓ Question > failed write shows the error message and keeps the saved response selected` | pass |
| C32 | `npx playwright test e2e/question.spec.ts -g "next and swipe left advance and save index"` | pass |
| C33 | `npx playwright test e2e/question.spec.ts -g "previous and swipe right go back and are disabled on first"` | pass |
| C34 | `npx playwright test e2e/question.spec.ts -g "marcar toggles desmarcar and persists"` | pass |
| C35 | `run unit / ✓ QuestionTopBar > Grade button opens grid` | pass |
| C35 | `npx playwright test e2e/question.spec.ts -g "Grade button opens the grid"` | pass |
| C36 | `npx playwright test e2e/question.spec.ts -g "touch targets are at least 48px"` | pass |
| C37 | `npx playwright test e2e/question.spec.ts -g "no horizontal scroll at 360 and 430"` | pass |
| C38 | `npx playwright test e2e/question.spec.ts -g "back button returns home keeping attempt"` | pass |
| C39 | `npx playwright test e2e/grid.spec.ts -g "grid groups squares by subject with three states"` | pass |
| C40 | `npx playwright test e2e/grid.spec.ts -g "tapping a square opens that question"` | pass |
| C41 | `npx playwright test e2e/grid.spec.ts -g "finalizar dialog counts blanks"` | pass |
| C42 | `run unit / ✓ finishAttempt > stores result finished_at and remaining_s` | pass |
| C42 | `npx playwright test e2e/grid.spec.ts -g "finalizar opens the result route"` | pass |
| C43 | `npx playwright test e2e/grid.spec.ts -g "voltar keeps attempt in progress"` | pass |
| C44 | `npx playwright test e2e/grid.spec.ts -g "resume restores order answers and flags"` | pass |
| C45 | `run unit / ✓ countdown > recomputes after a gap while closed` | pass |
| C45 | `npx playwright test e2e/question.spec.ts -g "resumed countdown shows the time minus the gap"` | pass |
| C46 | `run unit / ✓ startAttempt > creates mini attempt with chosen size` | pass |
| C46 | `run unit / ✓ startAttempt > keeps shortage warnings on a mini attempt` | pass |
| C46 | `run unit / ✓ startAttempt > creates no mini attempt when assemble returns zero questions` | pass |
| C46 | `run unit / ✓ Home > zero questions on a mini start shows the error and keeps the in-progress attempt` | pass |
| C46 | `npx playwright test e2e/home.spec.ts -g "shortage notice survives reload and leaves once a question is answere` | pass |
| C47 | `run unit / ✓ QuestionTopBar > mini mode shows no countdown` | pass |
| C48 | `run unit / ✓ finishAttempt > finishes mini attempt with result` | pass |
| C49 | `npx playwright test e2e/question.spec.ts -g "shuffled options store the original index and score correct"` | pass |
| C50 | `npx playwright test e2e/grid.spec.ts -g "finalizar dialog wording for 1, 3 and 0 blanks"` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run unit` - exit 0

```
 ✓ src/services/homeSummary.test.ts > homeSummary > no finished attempt gives no weakest subject 1ms
 ✓ src/services/homeSummary.test.ts > homeSummary > weakest subject is lowest percentage with ties by profile order 1ms
 ✓ src/lib/countdown.test.ts > countdown > remaining equals duration minus elapsed since started_at 2ms
 ✓ src/lib/countdown.test.ts > countdown > formats 12599 seconds as 3:29:59 0ms
 ✓ src/lib/countdown.test.ts > countdown > recomputes after a gap while closed 0ms
 ✓ src/lib/countdown.test.ts > countdown > never goes below zero 0ms

 Test Files  16 passed (16)
      Tests  51 passed (51)
   Start at  00:49:41
   Duration  15.45s (environment 54%, import 18%, setup 13%, tests 13%, transform 1%)

Environment  jsdom was created 16 times · 7.43s total, 54% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments
```

`npx playwright test e2e/home.spec.ts -g "fresh home shows profile modes and empty states"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:13:1 › fresh home shows profile modes and empty states (391ms)

  1 passed (4.9s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/home.spec.ts -g "continuar card shows mode and answered count"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:30:1 › continuar card shows mode and answered count (400ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/home.spec.ts -g "both modes ask to discard with both buttons when an attempt is open"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:207:1 › both modes ask to discard with both buttons when an attempt is open (1.2s)

  1 passed (5.7s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/home.spec.ts -g "continuar opens saved question"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:49:1 › continuar opens saved question (448ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/home.spec.ts -g "placeholders read Em breve"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:59:1 › placeholders read Em breve (554ms)

  1 passed (5.1s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/home.spec.ts -g "cancel keeps the in-progress attempt"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:134:1 › cancel keeps the in-progress attempt (778ms)

  1 passed (5.3s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/home.spec.ts -g "shortage notice lists warnings before question 1"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:76:1 › shortage notice lists warnings before question 1 (453ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/home.spec.ts -g "shortage notice survives reload and leaves once a question is answere` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:104:1 › shortage notice survives reload and leaves once a question is answered (958ms)

  1 passed (5.5s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "countdown reaching zero on the grid finishes once and opens result"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:245:1 › countdown reaching zero on the grid finishes once and opens result (540ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "timer reaching zero opens result"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:185:1 › timer reaching zero opens result (496ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "finished attempt question route opens result"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:132:1 › finished attempt question route opens result (433ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/home.spec.ts -g "opening the app after expiry finishes the attempt and opens result"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:189:1 › opening the app after expiry finishes the attempt and opens result (462ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "expired attempt on the grid opens result"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:231:1 › expired attempt on the grid opens result (476ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "resize stem passage and options within 14 to 22"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:238:1 › A+ and A− resize stem passage and options within 14 to 22 (1.3s)

  1 passed (5.9s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/home.spec.ts -g "mini size dialog starts a 10 question mini"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/home.spec.ts:171:1 › mini size dialog starts a 10 question mini (555ms)

  1 passed (5.1s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "next and swipe left advance and save index"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:37:1 › next and swipe left advance and save index (1.3s)

  1 passed (5.8s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "previous and swipe right go back and are disabled on first"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:63:1 › previous and swipe right go back and are disabled on first (1.2s)

  1 passed (5.7s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "marcar toggles desmarcar and persists"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:82:1 › marcar toggles desmarcar and persists (763ms)

  1 passed (5.3s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "Grade button opens the grid"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:263:1 › Grade button opens the grid (509ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "touch targets are at least 48px"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:125:1 › touch targets are at least 48px (562ms)

  1 passed (5.1s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "no horizontal scroll at 360 and 430"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:146:1 › no horizontal scroll at 360 and 430 (525ms)

  1 passed (5.1s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "back button returns home keeping attempt"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:164:1 › back button returns home keeping attempt (581ms)

  1 passed (5.1s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "grid groups squares by subject with three states"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:29:1 › grid groups squares by subject with three states (538ms)

  1 passed (5.1s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "tapping a square opens that question"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:64:1 › tapping a square opens that question (559ms)

  1 passed (5.1s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "finalizar dialog counts blanks"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:75:1 › finalizar dialog counts blanks (786ms)

  1 passed (5.3s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "finalizar opens the result route"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:120:1 › finalizar opens the result route (648ms)

  1 passed (5.2s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "voltar keeps attempt in progress"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:107:1 › voltar keeps attempt in progress (853ms)

  1 passed (5.4s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "resume restores order answers and flags"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:147:1 › resume restores order answers and flags (849ms)

  1 passed (5.4s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "resumed countdown shows the time minus the gap"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:272:1 › resumed countdown shows the time minus the gap (560ms)

  1 passed (5.1s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/question.spec.ts -g "shuffled options store the original index and score correct"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/question.spec.ts:213:1 › shuffled options store the original index and score correct (798ms)

  1 passed (5.3s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/grid.spec.ts -g "finalizar dialog wording for 1, 3 and 0 blanks"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/grid.spec.ts:94:1 › finalizar dialog wording for 1, 3 and 0 blanks (1.1s)

  1 passed (5.6s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```
