# engine proofs

**HEAD**: c7788b2
**Tree**: clean
**Shell**: /bin/sh
**Result**: 43 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run unit / ✓ ENG-01 only official or reviewed questions of the subject are eligible` | pass |
| C2 | `run unit / ✓ ENG-02 no selection function returns draft or voided questions` | pass |
| C3 | `run unit / ✓ ENG-03 officialOnly keeps only official questions` | pass |
| C4 | `run unit / ✓ ENG-04 full exam follows the profile distribution` | pass |
| C5 | `run unit / ✓ ENG-05 at most one question per family` | pass |
| C6 | `run unit / ✓ ENG-06 avoids the last seen member of a family` | pass |
| C7 | `run unit / ✓ ENG-07 priority bands never seen then mistakes then oldest` | pass |
| C8 | `run unit / ✓ ENG-08 shortage returns available items and missing count` | pass |
| C9 | `run unit / ✓ ENG-09 shortage message in pt-BR singular and plural` | pass |
| C10 | `run unit / ✓ ENG-10 subjects follow profile order` | pass |
| C11 | `run unit / ✓ ENG-11 question order is random within a subject` | pass |
| C12 | `run unit / ✓ ENG-12 questions sharing a passage stay together` | pass |
| C13 | `run unit / ✓ ENG-13 unlocked options get a random permutation` | pass |
| C14 | `run unit / ✓ ENG-14 locked options keep the file order` | pass |
| C15 | `run unit / ✓ ENG-15 options are relettered by stored position` | pass |
| C16 | `run unit / ✓ ENG-16 Fisher-Yates driven by the injected rng` | pass |
| C17 | `run unit / ✓ ENG-17 materialize replays the stored order` | pass |
| C18 | `run unit / ✓ ENG-18 weighted points per component and total` | pass |
| C19 | `run unit / ✓ ENG-19 blank counts as wrong without penalty` | pass |
| C20 | `run unit / ✓ ENG-20 approved when total and every minimum are met` | pass |
| C21 | `run unit / ✓ ENG-21 eliminated by a component minimum` | pass |
| C22 | `run unit / ✓ ENG-22 eliminated by total with pt-BR numbers` | pass |
| C23 | `run unit / ✓ ENG-23 every elimination reason in order` | pass |
| C24 | `run unit / ✓ ENG-24 voided question counts as correct` | pass |
| C25 | `run unit / ✓ ENG-25 missing question counts as blank` | pass |
| C26 | `run unit / ✓ ENG-26 singular acerto` | pass |
| C27 | `run unit / ✓ ENG-27 mini allotment by points with largest remainder` | pass |
| C28 | `run unit / ✓ ENG-28 mini of 10 for Montenegro` | pass |
| C29 | `run unit / ✓ ENG-29 mini of 20 for Montenegro` | pass |
| C30 | `run unit / ✓ ENG-30 invalid mini size throws` | pass |
| C31 | `run unit / ✓ ENG-31 mini exam keeps full exam invariants` | pass |
| C32 | `run unit / ✓ ENG-32 percent per subject and overall` | pass |
| C33 | `run unit / ✓ ENG-33 subjects without items are omitted` | pass |
| C34 | `run unit / ✓ ENG-34 practice returns up to 10 of the subject and topic` | pass |
| C35 | `run unit / ✓ ENG-35 mistakes returns in-mistakes questions one per family` | pass |
| C36 | `run unit / ✓ ENG-36 empty list when nothing is eligible` | pass |
| C37 | `run unit / ✓ ENG-37 every outcome updates seen and last_seen_at` | pass |
| C38 | `run unit / ✓ ENG-38 wrong or blank enters the notebook` | pass |
| C39 | `run unit / ✓ ENG-39 correct increments the streak` | pass |
| C40 | `run unit / ✓ ENG-40 two consecutive correct leave the notebook` | pass |
| C41 | `run unit / ✓ ENG-41 engine has no UI or storage imports` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run unit` - exit 0

```
 ✓ src/engine/stats.test.ts > stats > ENG-38 wrong or blank enters the notebook 1ms
 ✓ src/engine/stats.test.ts > stats > ENG-39 correct increments the streak 0ms
 ✓ src/engine/stats.test.ts > stats > ENG-40 two consecutive correct leave the notebook 0ms
 ✓ src/engine/shuffle.test.ts > shuffle > ENG-16 Fisher-Yates driven by the injected rng 3ms
 ✓ src/engine/shuffle.test.ts > shuffle > ENG-16 defaultRng draws from crypto.getRandomValues in [0, 1) 1ms
 ✓ src/engine/purity.test.ts > purity > ENG-41 engine has no UI or storage imports 3ms

 Test Files  9 passed (9)
      Tests  43 passed (43)
   Start at  23:54:51
   Duration  6.63s (environment 75%, setup 14%, import 7%, tests 2%, transform 1%, worker 1%)

Environment  jsdom was created 9 times · 4.21s total, 75% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments
```
