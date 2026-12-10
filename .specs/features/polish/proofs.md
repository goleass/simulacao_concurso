# polish proofs

**HEAD**: f1071ea
**Tree**: clean
**Shell**: /bin/sh
**Result**: 40 pass, 1 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run unit / ✓ Settings > shows every settings control` | pass |
| C2 | `run unit / ✓ Settings > lists one option per profile` | pass |
| C3 | `run unit / ✓ Settings > stores selected profile when no attempt is in progress` | pass |
| C4 | `run unit / ✓ Settings > confirms profile change and discards attempt` | pass |
| C5 | `run unit / ✓ getAssemblyOptions > official only excludes reviewed questions` | **no test ran** |
| C6 | `run unit / ✓ settings > steps font size within bounds` | pass |
| C7 | `run unit / ✓ Settings > disables font buttons at the bounds` | pass |
| C8 | `run unit / ✓ settings > persists every field across reopen` | pass |
| C9 | `run unit / ✓ settings > returns defaults when no row exists` | pass |
| C10 | `run unit / ✓ ClearHistorySection > asks for confirmation with exact text` | pass |
| C11 | `run unit / ✓ clearHistory > empties history tables and keeps settings` | pass |
| C12 | `run unit / ✓ ClearHistorySection > cancel keeps every table` | pass |
| C13 | `run unit / ✓ exportBackup > includes every record and metadata` | pass |
| C14 | `run unit / ✓ BackupSection > asks before replacing history` | pass |
| C15 | `run unit / ✓ importBackup > replaces history tables` | pass |
| C16 | `run unit / ✓ importBackup > round trip restores deep-equal records` | pass |
| C17 | `run unit / ✓ parseBackup > rejects invalid files without touching tables` | pass |
| C18 | `run unit / ✓ importBackup > rolls back on transaction failure` | pass |
| C19 | `run unit / ✓ applyTheme > dark adds the dark class` | pass |
| C20 | `run unit / ✓ applyTheme > light ignores dark OS preference` | pass |
| C21 | `run unit / ✓ applyTheme > system follows live OS changes` | pass |
| C22 | `run unit / ✓ palette > every token pair reaches 4.5 contrast in both themes` | pass |
| C23 | `npx playwright test e2e/pwa.spec.ts -g "manifest has pt-BR install fields"` | pass |
| C24 | `npx playwright test e2e/pwa.spec.ts -g "service worker precaches shell data and images"` | pass |
| C25 | `npx playwright test e2e/offline.spec.ts -g "full exam offline"` | pass |
| C26 | `npx playwright test e2e/offline.spec.ts -g "deep link offline"` | pass |
| C27 | `npx playwright test e2e/pwa.spec.ts -g "install metas present"` | pass |
| C28 | `run unit / ✓ UpdatePrompt > shows prompt when an update is waiting` | pass |
| C29 | `run unit / ✓ UpdatePrompt > update activates and reloads` | pass |
| C30 | `run unit / ✓ UpdatePrompt > dismiss hides prompt without updating` | pass |
| C31 | `npx playwright test e2e/update.spec.ts -g "reload keeps attempt"` | pass |
| C32 | `run unit / ✓ vercel config > rewrites client routes to index` | pass |
| C33 | `run unit / ✓ vercel config > disables cache for service worker and manifest` | pass |
| C34 | `npm run build && test -f dist/index.html && test -f dist/manifest.webmanifest && test -f dist/sw.js` | pass |
| C35 | `walk - git log shows no deploy commit, git remote -v shows no remote added by an agent, and the Handoff's **Se` | pass (Walked) |
| C36 | `run unit / ✓ Settings > single profile is shown selected` | pass |
| C37 | `run unit / ✓ StorageWarning > shows warning when IndexedDB fails` | pass |
| C38 | `run unit / ✓ exportBackup > empty tables give empty arrays` | pass |
| C39 | `run unit / ✓ importBackup > keeps records for unknown questions` | pass |
| Build | `npm run build` | pass |
| Build | `npm run lint` | pass |

## Output

`Run unit` - exit 0

```
 ✓ src/backup/schema.test.ts > backupSchema > rejects invalid stats and review records 2ms
 ✓ src/backup/schema.test.ts > backupSchema > rejects duplicate keys and more than one attempt in progress 1ms
 ✓ src/app/palette.test.ts > palette > contrast helper matches known WCAG values 3ms
 ✓ src/app/palette.test.ts > palette > every token pair reaches 4.5 contrast in both themes 2ms
 ✓ scripts/vercel-config.test.ts > vercel config > rewrites client routes to index 3ms
 ✓ scripts/vercel-config.test.ts > vercel config > disables cache for service worker and manifest 1ms

 Test Files  14 passed (14)
      Tests  66 passed (66)
   Start at  09:21:02
   Duration  15.83s (environment 48%, import 21%, tests 17%, setup 12%, transform 2%)

Environment  jsdom was created 14 times · 6.82s total, 48% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments
```

`npx playwright test e2e/pwa.spec.ts -g "manifest has pt-BR install fields"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/pwa.spec.ts:14:1 › manifest has pt-BR install fields (56ms)

  1 passed (5.5s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/pwa.spec.ts -g "service worker precaches shell data and images"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/pwa.spec.ts:36:1 › service worker precaches shell data and images (125ms)

  1 passed (5.6s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/offline.spec.ts -g "full exam offline"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/offline.spec.ts:37:1 › full exam offline (5.0s)

  1 passed (10.6s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/offline.spec.ts -g "deep link offline"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/offline.spec.ts:58:1 › deep link offline (2.3s)

  1 passed (7.8s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/pwa.spec.ts -g "install metas present"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/pwa.spec.ts:64:1 › install metas present (359ms)

  1 passed (4.9s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npx playwright test e2e/update.spec.ts -g "reload keeps attempt"` - exit 0

```
Running 1 test using 1 worker

  ✓  1 [mobile] › e2e/update.spec.ts:10:1 › reload keeps attempt (916ms)

  1 passed (5.5s)
[WebServer] [plugin builtin:vite-reporter] 
[WebServer] (!) Some chunks are larger than 500 kB after minification. Consider:
[WebServer] - Using dynamic import() to code-split the application
[WebServer] - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
[WebServer] - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

`npm run build && test -f dist/index.html && test -f dist/manifest.webmanifest && test -f dist/sw.js` - exit 0

```
dist/assets/index-B2742e6A.js                              1,218.96 kB │ gzip: 372.47 kB

✓ built in 891ms

PWA v2.0.0
mode      generateSW
precache  18 entries (1346.72 KiB)
files generated
  dist/sw.js
  dist/workbox-2fbc6a65.js
[plugin builtin:vite-reporter] 
(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```
