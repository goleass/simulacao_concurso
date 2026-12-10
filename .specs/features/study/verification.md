# Study verification

**Verdict**: FAIL
**Proofs**: `proofs.md` at 11ecb8f
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `PracticeSetup.test.tsx` `STD-01 lists profile subjects then all-topics plus subject topics` | yes |
| C2 | `practice.test.ts` `STD-02 session size is min of 10 and eligible` | yes |
| C3 | `practice.test.ts` `STD-03 practice excludes draft and voided` | yes |
| C4 | `practice.test.ts` `STD-04 official-only setting keeps only official questions` | yes |
| C5 | `PracticeSetup.test.tsx` `STD-05 empty filter shows message and creates no attempt` | yes |
| C6 | `e2e/practice.spec.ts` `STD-06 wrong answer locks options and shows the correction` | yes - uses displayed positions; the shuffled letter is not asserted, the criterion does not name it |
| C7 | `practice.test.ts` `STD-07 answer writes stats before next` | yes - the domain test holds the stats row; the "Próxima disabled until saved" gesture is in an unselected variant in `PracticeSession.test.tsx` |
| C8 | `PracticeSession.test.tsx` `STD-08 encerrar shows answered and correct summary without grade` | yes |
| C9 | `PracticeSession.test.tsx` `STD-09 next on last question shows summary` | yes |
| C10 | `e2e/practice.spec.ts` `STD-10 ending early leaves unanswered questions out of stats and notebook` | yes |
| C11 | `e2e/practice.spec.ts` `STD-11 starting practice asks before discarding the attempt in progress` | yes |
| C12 | `e2e/practice.spec.ts` `STD-12 reload resumes the same questions, option order and answers` | yes |
| C13 | `e2e/draft-review.spec.ts` `STD-13 shows a draft with options in file order and the passage of a later draft` | yes - fixer: `e2e-draft-4` carries an image and the test asserts the `img` "Imagem da questão" |
| C14 | `drafts.test.ts` `STD-14 pending when unreviewed or updated after review` | yes - none, older, same day, newer |
| C15 | `reviews.test.ts` `STD-15 approve saves approve decision with empty comment` | yes |
| C16 | `DraftReview.test.tsx` `STD-16 problem confirm disabled for blank comment` | yes |
| C17 | `reviews.test.ts` `STD-17 problem saves decision with comment` | yes |
| C18 | `reviews.test.ts` `STD-18 second review replaces the first` | yes |
| C19 | `DraftReview.test.tsx` `STD-19 shows pending and decided counts` | yes |
| C20 | `DraftReview.test.tsx` `STD-20 empty state keeps export enabled with reviews` | yes |
| C21 | `e2e/draft-review.spec.ts` `STD-21 export downloads the decisions as reviews-YYYY-MM-DD.json` | yes - `exported_at` only checked as a round-trip ISO string, the criterion fixes no value |
| C22 | `DraftReview.test.tsx` `STD-22 export disabled with no reviews` | yes |
| C23 | `apply-reviews.test.ts` `STD-23 approve turns draft into reviewed dated today` | yes |
| C24 | `apply-reviews.test.ts` `STD-24 problem leaves question unchanged and prints comment` | yes |
| C25 | `apply-reviews.test.ts` `STD-25 approve on non-draft prints already status` | yes |
| C26 | `apply-reviews.test.ts` `STD-26 unknown id reported and others applied` | yes |
| C27 | `apply-reviews.test.ts` `STD-27 invalid export exits 1 without writing` | yes - six bad inputs, each with a valid entry first, byte-compared |
| C28 | `apply-reviews.test.ts` `STD-28 applied bank passes validate` | yes - the byte-exact variant `STD-28 applied file differs only in status and updated_at` is not selected but holds the other fields |
| C29 | `apply-reviews.test.ts` `STD-29 prints decision counts` | yes - fixer: counts are now 3, 2, 1, 4 |
| C30 | `performance.test.ts` `STD-30 subject percent is rounded correct over answers` | yes - 67 and 13 (1 of 8) |
| C31 | `performance.test.ts` `STD-31 topic percent with answer count` | yes |
| C32 | `performance.test.ts` `STD-32 weakest five with tie rule` | yes - 3-answer bound, ties by answers then name, cut at 5 |
| C33 | `e2e/performance.spec.ts` `STD-33 the chart plots one point per full exam in finished order` | yes - fixer: e2e asserts the list, two dots and the curve, left to right in `finished_at` order with the higher score higher |
| C34 | `Performance.test.tsx` `STD-34 subject and topic without answers show sem dados and not 0%` | yes - fixer: text asserted for a subject and topics, and no "0%" |
| C35 | `Performance.test.tsx` `STD-35 empty performance message` | yes |
| C36 | `Performance.test.tsx` `STD-36 weakest list hidden below three answers` | yes |
| C37 | `Performance.test.tsx` `STD-37 grades line replaced without full attempts` | yes |
| C38 | `performance.test.ts` `STD-38 stats of removed questions ignored` | yes - subject and topic variants share the name |
| C39 | `drafts.test.ts` `STD-39 a problem review returns the draft on the same day, an approve does not` | yes - added by the fixer |
| C40 | `apply-reviews.test.ts` `STD-40 invalid question exits 1 without writing` | yes - added by the fixer (schema error in another file, null item) |
| C41 | `Performance.test.tsx` `STD-41 stats of removed questions alone show the empty message` | yes - added by the fixer |
| C42 | `e2e/draft-review.spec.ts` `STD-42 a draft decided in this session is not shown again, even when STD-39 makes it pending` | yes - added by the fixer |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| C29 test cannot tell the four counts apart | `scripts/apply-reviews.test.ts` `STD-29 prints decision counts`: expects `approved: 2, flagged: 1, skipped: 1, unknown: 1`; flagged, skipped and unknown are all 1 | use distinct counts (for example 3 approved, 2 flagged, 1 skipped, 4 unknown) | ac0c52d - C29 (`STD-29 prints decision counts`, counts 3/2/1/4) |
| C34 selected test does not hold the "sem dados" text | `performance.test.ts` `STD-34 no answers yields sem dados` asserts `percent: null`; the text is only in `Performance.test.tsx` `STD-30 shows each subject...` and `STD-31 shows each topic...`; the topic variant is `STD-34 topic with no answers...` | point C34 at a screen test named `STD-34 ...` that asserts "sem dados" and not "0%" for a subject and a topic | fa88545 - C34 (`STD-34 subject and topic without answers show sem dados and not 0%`) |
| C33 plotted line has no test | `Performance.test.tsx` stderr "width(0) and height(0) of chart"; `STD-33 lists full-exam grades` asserts only the `<ul>` under the chart; `e2e/performance.spec.ts` has only STD-30 | e2e with two seeded full attempts asserting two points on the line (or the chart's accessible data) | fa88545 - C33 (`e2e/performance.spec.ts` `STD-33 the chart plots one point per full exam in finished order`) |
| C13 does not show "image when set" | `DraftReview.tsx` relies on `QuestionBody`; `e2e/draft-review.spec.ts` and `e2e/fixtures/data/questions/drafts.json` have no draft with `image` | add a draft with an image to the fixture and assert the `img` "Imagem da questão" | e9fa0dc - C13 (`STD-13` now asserts the `img` "Imagem da questão" of `e2e-draft-4`, image added to `drafts.json`; fixture counts unchanged) |
| Same-day correction never returns a flagged draft | own example: draft `updated_at` 2026-12-10, review dated 2026-12-10 gives 0 pending (2026-12-11 gives 1); review date is a day, STD-14 says "later" | spec gap, needs a new criterion (for example compare with a timestamp, or treat a same-day `updated_at` after a `problem` as pending) | b418d9a - C39 (new STD-39) |
| `apply-reviews` drops non-object entries and rewrites a bank with schema-invalid questions | own example: a `null` item in `a.json` vanished after approving `d1`; a question with `answer: 9` in `b.json` did not block writing `a.json` | skip rewriting (fail with exit 1) when a touched file holds a non-object item; optionally run the question schema over the bank before the first write | e19ab63 - C40 (new STD-40) |
| Performance empty state counts `stats` of removed questions | `Performance.tsx` `empty = data.stats.length === 0 && grades.length === 0`; stats only for ids not in the bank show every row as "sem dados" instead of the empty message (STD-38 says such rows count for no figure) | compute `empty` from stats whose question is in the bank | 657d368 - C41 (new STD-41) |

Fixer notes: the discard dialog now says "treino" when the attempt in progress is a practice (7543c69, tests in `DiscardAttemptDialog.test.tsx` and `PracticeSetup.test.tsx`); the unused `ComingSoon` route was removed (ef17698). Caveat of STD-39: a draft whose `updated_at` is today and that is flagged today is pending again at once, so `DraftReview` shows it again first.

Notes without finding: percent half-up integer formula equals `round` for every value tried (1/3 33, 2/3 67, 1/200 1, 1/6 17, 0 answers null); weakest ties use the rounded percent (167 of 500 and 1 of 3 both 33, so the 500-answer topic ranks first), consistent with the Assumption; `countedItems` for `practice` is consistent with STD-10 and `computeAttemptStats` still writes nothing for `practice`; practice stats per answer, Home resume card ("Treino", "1 de 3 respondidas", "Continuar treino") and empty filter after confirming discard (message shown, old attempt kept, dialog closed) behave as specified; all new visible text is pt-BR, except the discard dialog still says "simulado" when the attempt in progress is a practice (cosmetic); the unused `ComingSoon` route in `App.tsx` is dead code, not a spec issue; the apply-reviews fixture path differs from the plan and is harmless.
