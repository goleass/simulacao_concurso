# study proofs

**HEAD**: 6d96cb6
**Tree**: clean
**Shell**: /bin/sh
**Result**: 45 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run unit / ✓ STD-01 lists profile subjects then all-topics plus subject topics` | pass |
| C2 | `run unit / ✓ STD-02 session size is min of 10 and eligible` | pass |
| C3 | `run unit / ✓ STD-03 practice excludes draft and voided` | pass |
| C4 | `run unit / ✓ STD-04 official-only setting keeps only official questions` | pass |
| C5 | `run unit / ✓ STD-05 empty filter shows message and creates no attempt` | pass |
| C6 | `npx playwright test e2e/practice.spec.ts -g "STD-06"` | pass |
| C7 | `run unit / ✓ STD-07 answer writes stats before next` | pass |
| C8 | `run unit / ✓ STD-08 encerrar shows answered and correct summary without grade` | pass |
| C9 | `run unit / ✓ STD-09 next on last question shows summary` | pass |
| C10 | `npx playwright test e2e/practice.spec.ts -g "STD-10"` | pass |
| C11 | `npx playwright test e2e/practice.spec.ts -g "STD-11"` | pass |
| C12 | `npx playwright test e2e/practice.spec.ts -g "STD-12"` | pass |
| C13 | `npx playwright test e2e/draft-review.spec.ts -g "STD-13"` | pass |
| C14 | `run unit / ✓ STD-14 pending when unreviewed or updated after review` | pass |
| C15 | `run unit / ✓ STD-15 approve saves approve decision with empty comment` | pass |
| C16 | `run unit / ✓ STD-16 problem confirm disabled for blank comment` | pass |
| C17 | `run unit / ✓ STD-17 problem saves decision with comment` | pass |
| C18 | `run unit / ✓ STD-18 second review replaces the first` | pass |
| C19 | `run unit / ✓ STD-19 shows pending and decided counts` | pass |
| C20 | `run unit / ✓ STD-20 empty state keeps export enabled with reviews` | pass |
| C21 | `npx playwright test e2e/draft-review.spec.ts -g "STD-21"` | pass |
| C22 | `run unit / ✓ STD-22 export disabled with no reviews` | pass |
| C23 | `run unit / ✓ STD-23 approve turns draft into reviewed dated today` | pass |
| C24 | `run unit / ✓ STD-24 problem leaves question unchanged and prints comment` | pass |
| C25 | `run unit / ✓ STD-25 approve on non-draft prints already status` | pass |
| C26 | `run unit / ✓ STD-26 unknown id reported and others applied` | pass |
| C27 | `run unit / ✓ STD-27 invalid export exits 1 without writing` | pass |
| C28 | `run unit / ✓ STD-28 applied bank passes validate` | pass |
| C29 | `run unit / ✓ STD-29 prints decision counts` | pass |
| C30 | `run unit / ✓ STD-30 subject percent is rounded correct over answers` | pass |
| C31 | `run unit / ✓ STD-31 topic percent with answer count` | pass |
| C32 | `run unit / ✓ STD-32 weakest five with tie rule` | pass |
| C33 | `npx playwright test e2e/performance.spec.ts -g "STD-33"` | pass |
| C34 | `run unit / ✓ STD-34 subject and topic without answers show sem dados and not 0%` | pass |
| C35 | `run unit / ✓ STD-35 empty performance message` | pass |
| C36 | `run unit / ✓ STD-36 weakest list hidden below three answers` | pass |
| C37 | `run unit / ✓ STD-37 grades line replaced without full attempts` | pass |
| C38 | `run unit / ✓ STD-38 stats of removed questions ignored` | pass |
| C39 | `run unit / ✓ STD-39 a problem review returns the draft on the same day, an approve does not` | pass |
| C40 | `run unit / ✓ STD-40 invalid question exits 1 without writing` | pass |
| C41 | `run unit / ✓ STD-41 stats of removed questions alone show the empty message` | pass |
| C42 | `npx playwright test e2e/draft-review.spec.ts -g "STD-42"` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |
| Build | `npm run validate` | pass |

## Output

`Run unit` - exit 0

```
       please check the style of container, or the props width(100%) and height(100%),
       or add a minWidth(0) or minHeight(undefined) or use aspect(undefined) to control the
       height and width.

stderr | src/screens/Performance.test.tsx > Performance > STD-35 a finished full attempt alone shows the screen instead of the empty message
The width(0) and height(0) of chart should be greater than 0,
       please check the style of container, or the props width(100%) and height(100%),
       or add a minWidth(0) or minHeight(undefined) or use aspect(undefined) to control the
       height and width.

stderr | src/screens/Performance.test.tsx > Performance > STD-33 lists full-exam grades in finished order
The width(0) and height(0) of chart should be greater than 0,
       please check the style of container, or the props width(100%) and height(100%),
       or add a minWidth(0) or minHeight(undefined) or use aspect(undefined) to control the
       height and width.
```

`npx playwright test e2e/practice.spec.ts -g "STD-06"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/practice.spec.ts:34:1 › STD-06 wrong answer locks options and shows the correction (624ms)

  1 passed (5.2s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/practice.spec.ts -g "STD-10"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/practice.spec.ts:57:1 › STD-10 ending early leaves unanswered questions out of stats and notebook (863ms)

  1 passed (5.4s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/practice.spec.ts -g "STD-11"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/practice.spec.ts:83:1 › STD-11 starting practice asks before discarding the attempt in progress (1.2s)

  1 passed (5.7s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/practice.spec.ts -g "STD-12"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/practice.spec.ts:109:1 › STD-12 reload resumes the same questions, option order and answers (862ms)

  1 passed (5.4s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/draft-review.spec.ts -g "STD-13"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/draft-review.spec.ts:21:1 › STD-13 shows a draft with options in file order and the passage of a later draft (714ms)

  1 passed (5.3s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/draft-review.spec.ts -g "STD-21"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/draft-review.spec.ts:70:1 › STD-21 export downloads the decisions as reviews-YYYY-MM-DD.json (953ms)

  1 passed (5.5s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/performance.spec.ts -g "STD-33"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/performance.spec.ts:41:1 › STD-33 the chart plots one point per full exam in finished order (463ms)

  1 passed (5.0s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/draft-review.spec.ts -g "STD-42"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/draft-review.spec.ts:101:1 › STD-42 a draft decided in this session is not shown again, even when STD-39 makes it pending (954ms)

  1 passed (5.5s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```
