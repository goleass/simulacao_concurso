# Engine verification

**Verdict**: FAIL
**Proofs**: `proofs.md` at 66a1d13
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `eligibility.test.ts` `ENG-01 only official or reviewed questions of the subject are eligible` | yes |
| C2 | `assemble.test.ts` `ENG-02 no selection function returns draft or voided questions` | yes - four functions, status the only excluder; runs only with officialOnly false |
| C3 | `eligibility.test.ts` `ENG-03 officialOnly keeps only official questions` | no - only eligibleQuestions/isEligible; no selection function is run with officialOnly true (F2) |
| C4 | `assemble.test.ts` `ENG-04 full exam follows the profile distribution` | yes |
| C5 | `families.test.ts` `ENG-05 at most one question per family` | yes |
| C6 | `families.test.ts` `ENG-06 avoids the last seen member of a family` | yes |
| C7 | `families.test.ts` `ENG-07 priority bands never seen then mistakes then oldest` | no - every family has one member; family-level bands (mixed seen/unseen members, mistake on a non-latest member) unproven (F3) |
| C8 | `assemble.test.ts` `ENG-08 shortage returns available items and missing count` | yes |
| C9 | `assemble.test.ts` `ENG-09 shortage message in pt-BR singular and plural` | yes |
| C10 | `order.test.ts` `ENG-10 subjects follow profile order` | yes |
| C11 | `order.test.ts` `ENG-11 question order is random within a subject` | yes - only `not.toEqual` between two seeds, as the criterion says |
| C12 | `order.test.ts` `ENG-12 questions sharing a passage stay together` | yes |
| C13 | `order.test.ts` `ENG-13 unlocked options get a random permutation` | yes |
| C14 | `order.test.ts` `ENG-14 locked options keep the file order` | yes |
| C15 | `materialize.test.ts` `ENG-15 options are relettered by stored position` | yes |
| C16 | `shuffle.test.ts` `ENG-16 Fisher-Yates driven by the injected rng (and defaultRng test)` | yes |
| C17 | `materialize.test.ts` `ENG-17 materialize replays the stored order` | no - 'without calling rng' asserted only by `materialize.length === 2` (F5) |
| C18 | `score.test.ts` `ENG-18 weighted points per component and total` | yes |
| C19 | `score.test.ts` `ENG-19 blank counts as wrong without penalty` | yes |
| C20 | `score.test.ts` `ENG-20 approved when total and every minimum are met` | yes - exact-min boundary covered; float sums not (F4) |
| C21 | `score.test.ts` `ENG-21 eliminated by a component minimum` | yes |
| C22 | `score.test.ts` `ENG-22 eliminated by total with pt-BR numbers` | yes |
| C23 | `score.test.ts` `ENG-23 every elimination reason in order` | yes |
| C24 | `score.test.ts` `ENG-24 voided question counts as correct` | yes |
| C25 | `score.test.ts` `ENG-25 missing question counts as blank` | yes |
| C26 | `score.test.ts` `ENG-26 singular acerto` | yes |
| C27 | `assemble.test.ts` `ENG-27 mini allotment by points with largest remainder` | no - tie cases use tiny integer weights where float noise never shows; passes while ties break wrongly (F1) |
| C28 | `assemble.test.ts` `ENG-28 mini of 10 for Montenegro` | yes |
| C29 | `assemble.test.ts` `ENG-29 mini of 20 for Montenegro` | yes |
| C30 | `assemble.test.ts` `ENG-30 invalid mini size throws` | yes |
| C31 | `assemble.test.ts` `ENG-31 mini exam keeps full exam invariants` | no - always called with empty stats, so priority and last-seen rules are not proven for mini (F3) |
| C32 | `score.test.ts` `ENG-32 percent per subject and overall` | yes |
| C33 | `score.test.ts` `ENG-33 subjects without items are omitted` | yes |
| C34 | `assemble.test.ts` `ENG-34 practice returns up to 10 of the subject and topic` | no - one question per family and empty stats; 'family and priority rules' unproven for practice (F3) |
| C35 | `assemble.test.ts` `ENG-35 mistakes returns in-mistakes questions one per family` | yes |
| C36 | `assemble.test.ts` `ENG-36 empty list when nothing is eligible` | yes |
| C37 | `stats.test.ts` `ENG-37 every outcome updates seen and last_seen_at` | yes |
| C38 | `stats.test.ts` `ENG-38 wrong or blank enters the notebook` | yes |
| C39 | `stats.test.ts` `ENG-39 correct increments the streak` | yes |
| C40 | `stats.test.ts` `ENG-40 two consecutive correct leave the notebook` | yes |
| C41 | `purity.test.ts` `ENG-41 engine has no UI or storage imports` | yes - regex over non-test sources |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| F1: mini allotment breaks remainder ties by float noise, not profile order (ENG-27) | Own example at HEAD: components [questions, points] = [2,1.5],[3,0.5],[7,2.25],[7,2.75],[6,0.5], size 20. Exact remainders tie at 70/170 for components 1, 3 and 5; profile order gives `[2,1,7,9,1]`, `allotMini` returns `[1,1,8,9,1]`. A 20000-profile sweep against integer arithmetic (quarter-point profiles) found 105 mismatches. Cause: `quota - counts[k]` in `allotMini` (`assemble.ts`) compared as floats | compute quotas and remainders in integers (`w*size`, `% totalWeight`, floor division; scale points to integers) and add a test with a non-trivial tie such as the example | 2aa54e6 - C27 (tie example `[2,1,7,9,1]`) |
| F2: ENG-03 `officialOnly` is proven only on `eligibleQuestions`/`isEligible` (C3; C2 runs with `officialOnly: false`) | `eligibility.test.ts` ENG-03; no test passes `officialOnly: true` to `assembleFull`, `assembleMini`, `assemblePractice` or `assembleMistakes`. The spec's Independent Test says every selection function. My probe (reviewed+official per subject, all in mistakes) held at HEAD, so no bug, but nothing would catch one | add a test running the four selection functions with `officialOnly: true` over reviewed and official questions and assert no `reviewed` id | 5beac28 - C3 (officialOnly through all four selection functions) |
| F3: priority/last-seen rules unproven outside `pickFamilies` and at family level (C7, C31, C34) | C7: every family has one member, so a family with a seen and an unseen member, or a mistake on a non-latest member, is never exercised. C31 and C34 call `assembleMini` and `assemblePractice` with `{}` stats, so ENG-31 'priority' and ENG-34 'family and priority rules' are unproven there. My probe (F: seen+mistake member and unseen member; N never seen; O seen) returned `n,b,o`, correct | add a multi-member family case to C7; give C31 and C34 stats with never-seen, mistake and old bands and assert order or selection | 1aba785 - C7 (multi-member family bands), C31 (mini stats), C34 (practice stats) |
| F4: `total >= min_total_points` compares float sums (ENG-20/22), latent | Own example: components with points 0.3 and 0.6, one correct each, `min_total_points` 0.9 gives total `0.8999999999999999` and status `eliminated` for a mathematically exact 0.9. Montenegro uses quarter points (exact in binary), so no live failure; tests only use exact quarter values | compare in integer cents (or round the total to 2 decimals before comparing) and add a test with non-dyadic points | 2d5fc9f - C20 (0.3 + 0.6 vs min 0.9 approved) |
| F5: weak assertions (C17) | `materialize.test.ts` ENG-17: 'without calling rng' is asserted with `materialize.length` toBe 2 only; the criterion fixes that no rng is consumed | call `materialize` with a throwing/counting rng-bearing path, or assert `materialize` output is deterministic and takes no rng by type plus a spy on `Math.random`/`crypto.getRandomValues` | 51392ab - C17 (Math.random and crypto.getRandomValues spies) |
