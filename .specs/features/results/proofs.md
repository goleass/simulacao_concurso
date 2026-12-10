# results proofs

**HEAD**: a64479a
**Tree**: clean
**Shell**: /bin/sh
**Result**: 52 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `npx playwright test e2e/results.spec.ts -g "finishing a full exam opens its result"` | pass |
| C2 | `run unit / ✓ Result > shows Aprovada as the main status when passing` | pass |
| C3 | `run unit / ✓ Result > shows Eliminada with every reason one per line` | pass |
| C4 | `run unit / ✓ formatGrade > formats 52.5 of 80 with two decimals and decimal comma` | pass |
| C5 | `run unit / ✓ Result > lists one row per component in profile order` | pass |
| C6 | `run unit / ✓ Result > marks rows below the minimum` | pass |
| C7 | `run unit / ✓ formatTimeSpent > formats hours and minutes` | pass |
| C8 | `run unit / ✓ formatTimeSpent > uses the profile duration on timeout` | pass |
| C9 | `run unit / ✓ Result > shows the stored result without recomputing` | pass |
| C10 | `npx playwright test e2e/results.spec.ts -g "unknown attempt redirects to Inicio"` | pass |
| C11 | `run unit / ✓ MiniResult > shows percent per subject and overall` | pass |
| C12 | `run unit / ✓ MiniResult > shows no status and no weighted grade` | pass |
| C13 | `npx playwright test e2e/results.spec.ts -g "review opens the first question"` | pass |
| C14 | `run unit / ✓ Review > shows stem passage image and options in stored order` | pass |
| C15 | `run unit / ✓ Review > highlights the correct option` | pass |
| C16 | `run unit / ✓ Review > marks the chosen wrong option` | pass |
| C17 | `run unit / ✓ Review > shows Em branco for a blank item` | pass |
| C18 | `run unit / ✓ Review > shows explanation and references` | pass |
| C19 | `run unit / ✓ sourceLine > formats an official source` | pass |
| C20 | `run unit / ✓ sourceLine > labels variation and generated sources` | pass |
| C21 | `run unit / ✓ Review > navigates in attempt order` | pass |
| C22 | `npx playwright test e2e/results.spec.ts -g "back to result returns to the same attempt"` | pass |
| C23 | `run unit / ✓ finishAttempt > writes stats for full mini and mistakes attempts` | pass |
| C24 | `run unit / ✓ computeAttemptStats > increments seen and sets last_seen_at` | pass |
| C25 | `run unit / ✓ computeAttemptStats > counts a correct item` | pass |
| C26 | `run unit / ✓ computeAttemptStats > counts wrong and blank items as errors` | pass |
| C27 | `run unit / ✓ computeAttemptStats > leaves the notebook at streak 2` | pass |
| C28 | `run unit / ✓ finishAttempt > applies stats once when finished twice` | pass |
| C29 | `run unit / ✓ finishAttempt > leaves stats unchanged on discard` | pass |
| C30 | `run unit / ✓ finishAttempt > rolls back result and stats together` | pass |
| C31 | `run unit / ✓ Mistakes > shows notebook count per subject` | pass |
| C32 | `run unit / ✓ Mistakes > shows the empty state and disables the button` | pass |
| C33 | `run unit / ✓ Mistakes > starts a session with up to 10 notebook questions` | pass |
| C34 | `run unit / ✓ MistakesSession > shows the correction right after answering` | pass |
| C35 | `run unit / ✓ MistakesSession > locks the response after correction` | pass |
| C36 | `run unit / ✓ MistakesSession > finishes with the answered summary after the last question` | pass |
| C48 | `run unit / ✓ MistakesSession > finishes with the answered summary when ending early` | pass |
| C37 | `run unit / ✓ computeAttemptStats > skips unanswered items of a mistakes attempt` | pass |
| C38 | `run unit / ✓ getNotebook > excludes missing and ineligible questions` | pass |
| C39 | `run unit / ✓ Mistakes > asks to discard the attempt in progress` | pass |
| C40 | `run unit / ✓ Result > shows zero grade for an attempt finished with no answers` | pass |
| C41 | `run unit / ✓ Result > shows the real item count of a short subject` | pass |
| C42 | `run unit / ✓ computeAttemptStats > advances the streak of a notebook question in a full attempt` | pass |
| C43 | `run unit / ✓ Home > shows the mistakes label and resumes at the mistakes route` | pass |
| C44 | `run unit / ✓ Result > shows only the answered items of an ended mistakes attempt` | pass |
| C45 | `run unit / ✓ homeSummary > weakest subject ignores the items skipped in an ended mistakes attempt` | pass |
| C46 | `run unit / ✓ MistakesSession > words the summary in singular for one answered item and plural otherwise` | pass |
| C47 | `run unit / ✓ MistakesSession > shows the last correction before the summary` | pass |
| C49 | `run unit / ✓ Review > marks a voided question as Anulada instead of right or wrong` | pass |
| C50 | `run unit / ✓ MistakesSession > marks a voided question as Anulada and counts it as a hit` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run unit` - exit 0

```
 ✓ src/lib/format.test.ts > formatTimeSpent > formats hours and minutes 0ms
 ✓ src/lib/format.test.ts > formatTimeSpent > uses the profile duration on timeout 0ms
 ✓ src/lib/format.test.ts > formatTimeSpent > shows the real time one minute before the limit 0ms
 ✓ src/lib/sourceLine.test.ts > sourceLine > formats an official source 2ms
 ✓ src/lib/sourceLine.test.ts > sourceLine > labels variation and generated sources 0ms
 ✓ src/lib/sourceLine.test.ts > sourceLine > skips the parts an official source does not have 0ms

 Test Files  12 passed (12)
      Tests  78 passed (78)
   Start at  07:16:56
   Duration  13.26s (environment 47%, tests 20%, import 19%, setup 12%, transform 2%)

Environment  jsdom was created 12 times · 5.62s total, 47% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments
```

`npx playwright test e2e/results.spec.ts -g "finishing a full exam opens its result"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/results.spec.ts:46:1 › finishing a full exam opens its result (764ms)

  1 passed (5.3s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/results.spec.ts -g "unknown attempt redirects to Inicio"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/results.spec.ts:79:1 › unknown attempt redirects to Inicio (279ms)

  1 passed (4.8s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/results.spec.ts -g "review opens the first question"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/results.spec.ts:86:1 › review opens the first question (834ms)

  1 passed (5.4s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/results.spec.ts -g "back to result returns to the same attempt"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/results.spec.ts:97:1 › back to result returns to the same attempt (966ms)

  1 passed (5.5s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```
