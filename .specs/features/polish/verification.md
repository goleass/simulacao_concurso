# polish verification

**Verdict**: FAIL
**Proofs**: `proofs.md` at 0589685
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `Settings.test.tsx` `shows every settings control` | yes |
| C2 | `Settings.test.tsx` `lists one option per profile` | yes |
| C3 | `Settings.test.tsx` `stores selected profile when no attempt is in progress` | yes |
| C4 | `Settings.test.tsx` `confirms profile change and discards attempt` | yes |
| C5 | `assemblyOptions.test.ts` `official only excludes reviewed questions` | no - covers full and mini only; practice and Refazer erros are in another test the proof does not select |
| C6 | `settings.test.ts` `steps font size within bounds` | no - tests `stepFontSize`, not the A+/A- tap; nothing checks the size reaches stem, passage, options |
| C7 | `Settings.test.tsx` `disables font buttons at the bounds` | yes |
| C8 | `settings.test.ts` `persists every field across reopen` | yes |
| C9 | `settings.test.ts` `returns defaults when no row exists` | yes |
| C10 | `ClearHistorySection.test.tsx` `asks for confirmation with exact text` | yes |
| C11 | `clearHistory.test.ts` `empties history tables and keeps settings` | no - calls `clearHistory()` directly; the "Apagar" tap is in an unselected test |
| C12 | `ClearHistorySection.test.tsx` `cancel keeps every table` | yes |
| C13 | `export.test.ts` `includes every record and metadata` | no - file name `simulado-backup-YYYY-MM-DD.json` and the download are not in the selected test |
| C14 | `BackupSection.test.tsx` `asks before replacing history` | yes |
| C15 | `import.test.ts` `replaces history tables` | no - "Backup importado" is not asserted here (it is in an unselected screen test) |
| C16 | `import.test.ts` `round trip restores deep-equal records` | yes |
| C17 | `import.test.ts` `rejects invalid files without touching tables` | no - the pt-BR message is not asserted here (unselected screen test) |
| C18 | `import.test.ts` `rolls back on transaction failure` | no - the error message is not asserted here (unselected screen test) |
| C19 | `theme.test.ts` `dark adds the dark class` | yes |
| C20 | `theme.test.ts` `light ignores dark OS preference` | yes |
| C21 | `theme.test.ts` `system follows live OS changes` | yes |
| C22 | `palette.test.ts` `every token pair reaches 4.5 contrast in both themes` | no - 8 token pairs only; misses text-destructive on background, muted-foreground on muted/secondary (4.34:1 light) and the hard-coded `bg-green-100`/`bg-red-100` of OptionCard review (1.05:1 / 1.17:1 in dark) |
| C23 | `pwa.spec.ts` `manifest has pt-BR install fields` | yes |
| C24 | `pwa.spec.ts` `service worker precaches shell data and images` | no - passage and topic data are never asserted in the precached chunks (only question ids and the profile id) |
| C25 | `offline.spec.ts` `full exam offline` | yes |
| C26 | `offline.spec.ts` `deep link offline` | yes |
| C27 | `pwa.spec.ts` `install metas present` | yes |
| C28 | `UpdatePrompt.test.tsx` `shows prompt when an update is waiting` | no - `useRegisterSW` is mocked; no e2e shows a real waiting worker raising the prompt |
| C29 | `UpdatePrompt.test.tsx` `update activates and reloads` | no - only `updateServiceWorker(true)` on a mock; activation and reload never observed |
| C30 | `UpdatePrompt.test.tsx` `dismiss hides prompt without updating` | yes |
| C31 | `update.spec.ts` `reload keeps attempt` | yes |
| C32 | `vercel-config.test.ts` `rewrites client routes to index` | yes |
| C33 | `vercel-config.test.ts` `disables cache for service worker and manifest` | yes |
| C34 | `npm run build && test -f dist/...` | yes |
| C35 | walk (`git log`, `git remote -v`) | yes - `git remote -v` is empty at 0589685, no deploy commit |
| C36 | `Settings.test.tsx` `single profile is shown selected` | yes |
| C37 | `StorageWarning.test.tsx` `shows warning when IndexedDB fails` | no - component only, not on Home; "keeps the app usable" is false (see F2) |
| C38 | `export.test.ts` `empty tables give empty arrays` | yes |
| C39 | `import.test.ts` `keeps records for unknown questions` | no - covers the import half only; "screens skip them" is untested and `/result/:id/review/:n` on an absent question renders an empty page |
| C40 | `StorageWarning.test.tsx` `Settings shows the defaults and the warning when storage fails` | yes - added by the fixer |
| C41 | `StorageWarning.test.tsx` `Home shows an error and keeps the buttons usable when starting fails` | yes - added by the fixer |
| C42 | `update.spec.ts` `waiting worker raises the prompt above the question navigation` | yes - added by the fixer |
| C43 | `import.test.ts` `accepts a file with a byte order mark and a UTC offset in exported_at` | yes - added by the fixer |
| C44 | `Review.test.tsx` `POL-39 shows a message and a way back when every question is absent from the bank` | yes - added by the fixer |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| F1 Review screen is unreadable in the dark theme and the palette test cannot see it (POL-19, POL-22) | `src/components/OptionCard.tsx:21-22` hard-codes `bg-green-100` / `bg-red-100` with the inherited dark foreground `oklch(0.985)`: contrast 1.05:1 and 1.17:1. `src/app/palette.test.ts` `PAIRS` has 8 entries, none for these classes; `text-destructive` on `background` and `muted-foreground` on `muted` (4.34:1 light) are absent too | give OptionCard review colours `dark:` variants or tokens, and extend the contrast test to every pair the screens use, including text-destructive | 0fd1afa - C22 (`palette.test.ts` pairs incl. destructive, muted-foreground, success, correct/wrong; token-only guard) |
| F2 With IndexedDB unavailable the app is not usable beyond Home's warning (POL-37) | `Home.tsx` `start()` sets `busy` true and has no catch: a rejected `startAttempt` is an unhandled rejection, buttons stay disabled, no message (confirmed: `Unhandled Rejection` with `db.transaction` rejecting). `Settings.tsx` `getSettings().then(...)` has no catch and `if (!settings) return null` leaves a blank screen (confirmed: unhandled rejection) | catch in `start()` and `Settings`, show a pt-BR message or fall back to defaults; test it on Home | 851b170 - C37, C40, C41 (`StorageWarning.test.tsx`) |
| F3 Proofs for control/message criteria select data-layer tests (C6, C11, C13, C15, C17, C18, C37) | the gesture/message tests exist (`Settings.test.tsx` `A+ and A− move the stored font size one step`, `ClearHistorySection.test.tsx` `Apagar empties...`, `BackupSection.test.tsx` export, confirm, invalid file, failed import, `Home stays usable...`) but the proofs name `settings.test.ts`, `clearHistory.test.ts`, `export.test.ts`, `import.test.ts`, `StorageWarning > shows warning` | re-point those proofs to the screen tests | 2a453b7 - C6, C11, C13, C15, C17, C18, C37 re-pointed at the gesture tests |
| F4 Update prompt is proven only against a mocked hook (C28, C29) | `UpdatePrompt.test.tsx` mocks `virtual:pwa-register/react`; `e2e/update.spec.ts` only reloads, no waiting service worker, no "Atualizar" tap | add an e2e that installs a changed worker, sees the prompt, taps Atualizar and sees the reload with the attempt intact | 8c26b30 - C28, C29, C30 (`update.spec.ts`, real waiting service worker) |
| F5 C5 and C24 assert less than the criterion | C5 test covers full and mini of the four modes named in POL-05; C24 never checks passages or topics are in the precached chunks | select the practice/mistakes test too (or one test for all four); assert a passage id and a topic id in the precached code | 1721349 - C24 (`pwa.spec.ts` passages and topics); 2a453b7 - C5 second proof |
| F6 Review of an absent question renders an empty page (POL-39) | throwaway: imported attempt with `question_id: 'ghost'`, `/result/x/review/0` gives empty `textContent`; Result, Performance, Mistakes, Home render fine | redirect or show a pt-BR message, and add the screens half of POL-39 to C39 | aa9dd18 - C39, C44 (`Review.test.tsx`) |
| F7 Minor, not blocking: UpdatePrompt `fixed bottom-4 z-50` covers the Question bottom nav while visible; profile-change dialog says "simulado" for practice (spec text is literal, the discard dialog says "treino"); a backup saved with a BOM or an `exported_at` with an offset is rejected (`z.iso.datetime()` strict) | `UpdatePrompt.tsx`; `Settings.tsx` dialog; throwaway `parseBackup('﻿'+json)` is invalid | decide and record, or move the prompt above the nav | 8c26b30 - C42 (prompt above nav); e6bb982 - C43 (BOM, UTC offset); profile dialog kept literal per spec (Handoff Settled mid-build) |

Probed at HEAD (throwaway tests, deleted): export of real full/mini/practice/mistakes attempts then clear then import is deep-equal through the strict schema; a backup with one bad stat record leaves attempts, stats, reviews and settings untouched; a failure in `stats.bulkAdd` rolls everything back; duplicate ids, two open attempts, unknown keys, `format_version: "1"`, empty file all rejected; 20000 stats parse in 70 ms; the local open attempt is replaced by the backup's (matches POL-15). Visible text is pt-BR; `git remote -v` is empty. Not blocking, matches the spec: toaster does not follow theme, schema re-exported from `src/backup/schema.ts`, export name uses the local day.
