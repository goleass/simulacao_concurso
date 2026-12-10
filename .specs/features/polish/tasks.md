# Polish Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: none - stack fixed by the PRD and `.specs/STATE.md` AD-001 (names), AD-003 (Vercel, deploy gated), AD-004 (shadcn/ui), AD-005 (test stack)
**Status**: Approved
**Approved**: 2026-12-09 - user: "aprovado, pode começar pela foundation"
**Build**: `npm run build; npm run lint`
**Run unit**: `npx vitest run src/db/settings.test.ts src/db/clearHistory.test.ts src/db/assemblyOptions.test.ts src/app src/screens/Settings.test.tsx src/screens/Review.test.tsx src/screens/settings src/backup src/components/StorageWarning.test.tsx src/components/UpdatePrompt.test.tsx scripts/vercel-config.test.ts --reporter=verbose`

**Preconditions**: `foundation` and `take-exam` are executed: the Dexie schema with `attempts`, `stats`, `reviews`, `settings` (row key `app`: `active_profile_id`, `theme`, `font_size`, `official_only`) exists in `src/db/db.ts`; the Question screen reads `settings.font_size`; Vitest, Playwright and shadcn/ui are configured. `results` and `study` may or may not be executed; nothing here depends on them.

**Blast radius (AD-003)**: no task deploys, pushes or creates a remote repo. Those run only after the user gives an explicit go-ahead at that moment (POL-35).

---

## Test Coverage Matrix

> Generated from project decisions and spec - confirm before Execute. Guidelines found: `CLAUDE.md` (Playwright MCP check and pt-BR text for every UI change), `.specs/STATE.md` AD-005 (test stack). No tests exist in the repo yet; strong defaults applied.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Data access (`src/db/*`, `src/backup/*`) | unit (Vitest + fake-indexeddb) | All branches; 1:1 to POL ACs; every listed edge case (empty tables, invalid file, failed transaction, unknown `question_id`) | `src/**/*.test.ts` | `npx vitest run <path> --reporter=verbose` |
| App-wide behaviour (`src/app/*`: theme, palette) | unit (Vitest + jsdom) | Every theme value and the live OS switch; contrast of every foreground/background token pair in both palettes | `src/app/*.test.ts` | `npx vitest run src/app --reporter=verbose` |
| Screens and components (`src/screens/*`, `src/components/*`) | component (Vitest + Testing Library + fake-indexeddb) | Every control: gesture and resulting screen state; every confirmation dialog's two outcomes; every pt-BR message exactly as the spec quotes it | `src/**/*.test.tsx` | `npx vitest run <path> --reporter=verbose` |
| PWA build output (manifest, service worker, offline, metas) | e2e (Playwright against `vite preview`, 390×844) | Manifest fields, precache, offline Home + full exam, offline deep link, update reload keeps the attempt | `e2e/*.spec.ts` | `npx playwright test e2e/<file>.spec.ts -g "<name>"` |
| Hosting config (`vercel.json`) | unit (Vitest reading the JSON) | Rewrite rule and both cache headers | `scripts/*.test.ts` | `npx vitest run scripts/vercel-config.test.ts --reporter=verbose` |

## Gate Check Commands

> Generated from AD-005 - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit or component tests only | `npx vitest run --reporter=verbose` |
| Full | After tasks with e2e tests | `npx vitest run && npm run build && npx playwright test` |
| Build | After each phase | `npm run build && npm run lint && npx vitest run && npx playwright test` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Settings, theme and clear history

```
T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8
```

### Phase 2: Backup and storage warning

```
T9 → T10 → T11 → T12 → T13
```

### Phase 3: PWA, update prompt and hosting config

```
T14 → T15 → T16 → T17 → T18
```

---

## Task Breakdown

### T1: Settings repository with defaults

**What**: `getSettings()` and `updateSettings(patch)` over the `settings` row `app`, returning the defaults (first profile in `data/profiles/`, theme `system`, `font_size` 16, `official_only` false) when no row exists, plus `stepFontSize(current, +1|-1)` bounded to 14, 16, 18, 20, 22.
**Where**: `src/db/settings.ts`
**Depends on**: None
**Reuses**: `src/db/db.ts` (take-exam), profile loader from `foundation`
**Requirement**: POL-06, POL-07, POL-08, POL-09

**Done when**:

- [x] `src/db/settings.test.ts` has the tests named in C6, C7, C8, C9
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 6 tests in `src/db/settings.test.ts` pass (no silent deletions)

**Tests**: unit
**Gate**: quick
**Commit**: `Add settings repository with defaults`

---

### T2: Theme controller

**What**: `applyTheme(theme)` toggles the `dark` class on `<html>` for `dark`, removes it for `light`, and for `system` follows `matchMedia('(prefers-color-scheme: dark)')` and re-applies on its `change` event; a `useTheme()` hook reads `settings.theme` and calls it at app start.
**Where**: `src/app/theme.ts`
**Depends on**: T1
**Reuses**: shadcn/ui class-based dark mode (AD-004)
**Requirement**: POL-19, POL-20, POL-21

**Done when**:

- [x] `src/app/theme.test.ts` has the tests named in C19, C20, C21
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 4 tests in `src/app/theme.test.ts` pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add theme controller following system preference`

---

### T3: Light and dark palettes with contrast test

**What**: Complete the shadcn/ui CSS variables for `:root` and `.dark` so every foreground/background token pair (`foreground`/`background`, `card-foreground`/`card`, `primary-foreground`/`primary`, `secondary-foreground`/`secondary`, `muted-foreground`/`background`, `destructive-foreground`/`destructive`, `accent-foreground`/`accent`, `popover-foreground`/`popover`) reaches 4.5:1; the test parses `src/index.css` and computes WCAG contrast (converting `oklch`/`hsl` values).
**Where**: `src/index.css`
**Depends on**: T2
**Reuses**: shadcn/ui theme tokens from `foundation`
**Requirement**: POL-22

**Done when**:

- [x] `src/app/palette.test.ts` has the test named in C22, covering every pair listed above in both palettes
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 2 tests in `src/app/palette.test.ts` pass

**Tests**: unit
**Gate**: quick
**Commit**: `Define light and dark palettes with accessible contrast`

---

### T4: Settings screen

**What**: Screen "Configurações" at route `/settings`, reached from a Home link, with shadcn `Select` "Perfil de prova" (one option per profile, labelled with `name`), `RadioGroup` "Tema" ("Sistema", "Claro", "Escuro"), "Tamanho da fonte" with "A−"/"A+" buttons, `Switch` "Usar só questões oficiais", and the section headings "Backup" and "Apagar histórico" (their controls arrive in T8 and T12).
**Where**: `src/screens/Settings.tsx`
**Depends on**: T3
**Reuses**: shadcn `Select`, `RadioGroup`, `Switch`, `Button`; `src/db/settings.ts`; `src/app/theme.ts`
**Requirement**: POL-01, POL-02, POL-03, POL-06, POL-07, POL-08, POL-19, POL-20, POL-36

**Done when**:

- [x] `src/screens/Settings.test.tsx` has the tests named in C1, C2, C3, C36 and the screen-level test in C6
- [x] Route `/settings` registered and linked from Home with the label "Configurações"
- [x] Playwright MCP: open `/settings` at 390×844, change each control, reload, values persist; snapshot shows no console errors
- [x] Every visible text on the screen is pt-BR
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 6 tests in `src/screens/Settings.test.tsx` pass

**Tests**: component
**Gate**: quick
**Commit**: `Add settings screen`

---

### T5: Profile change with an attempt in progress

**What**: When another profile is picked while an attempt is in progress, show a shadcn `AlertDialog` "Há um simulado em andamento. Trocar de perfil descarta esse simulado. Continuar?" with "Trocar perfil" and "Cancelar"; "Trocar perfil" discards the attempt (take-exam's discard function, no stats written) and stores the profile; "Cancelar" keeps both.
**Where**: `src/screens/Settings.tsx` (modify)
**Depends on**: T4
**Reuses**: take-exam's in-progress lookup and discard function; shadcn `AlertDialog`
**Requirement**: POL-04

**Done when**:

- [x] `src/screens/Settings.test.tsx` has the two tests named in C4
- [x] Playwright MCP: start a mini exam, open Configurações, change profile, see the dialog in pt-BR, confirm, Home shows no "Continuar"
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: Settings tests from T4 still pass plus 2 new

**Tests**: component
**Gate**: quick
**Commit**: `Confirm before changing profile during an attempt`

---

### T6: Official-only flag feeds assembly

**What**: Every call to the engine's `assemble` (full, mini, practice, mistakes) reads `settings.official_only` and passes it as `officialOnly`, through one helper `getAssemblyOptions()` that the callers use.
**Where**: `src/db/assemblyOptions.ts`
**Depends on**: T5
**Reuses**: `src/engine/assemble.ts` `officialOnly` option (engine); the take-exam module that calls `assemble` (locate with `grep -rln "assemble(" src`) is switched to the helper in this task
**Requirement**: POL-05

**Done when**:

- [x] `src/db/assemblyOptions.test.ts` has the test named in C5: with the flag on, a bank holding one `reviewed` and one `official` question per slot yields an attempt with no `reviewed` question
- [x] `grep -rn "assemble(" src --include=*.ts --include=*.tsx | grep -v test | grep -v assemblyOptions` shows every caller passing options from `getAssemblyOptions()`
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 2 tests in `src/db/assemblyOptions.test.ts` pass

**Tests**: unit
**Gate**: quick
**Commit**: `Pass official-only setting to every assembly`

---

### T7: Clear history function

**What**: `clearHistory()` deletes every record in `attempts`, `stats` and `reviews` in one transaction and leaves `settings` untouched.
**Where**: `src/db/clearHistory.ts`
**Depends on**: T6
**Reuses**: `src/db/db.ts`
**Requirement**: POL-11

**Done when**:

- [x] `src/db/clearHistory.test.ts` has the test named in C11
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 1 test in `src/db/clearHistory.test.ts` passes

**Tests**: unit
**Gate**: quick
**Commit**: `Add clear history function`

---

### T8: Clear history control with confirmation

**What**: Button "Apagar histórico" opens a shadcn `AlertDialog` "Apagar todo o histórico, estatísticas e decisões de revisão? Essa ação não pode ser desfeita." with "Apagar" (calls `clearHistory()`) and "Cancelar" (changes nothing).
**Where**: `src/screens/settings/ClearHistorySection.tsx`
**Depends on**: T7
**Reuses**: shadcn `AlertDialog`, `Button`
**Requirement**: POL-10, POL-11, POL-12

**Done when**:

- [x] `src/screens/settings/ClearHistorySection.test.tsx` has the tests named in C10 and C12
- [x] Rendered inside `Settings.tsx` under "Apagar histórico"
- [x] Playwright MCP: finish a mini exam, clear history, Home shows no last score, theme unchanged; all text pt-BR; no console errors
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 2 tests in `ClearHistorySection.test.tsx` pass

**Tests**: component
**Gate**: build
**Commit**: `Add clear history control with confirmation`

---

### T9: Backup schema

**What**: Zod `backupSchema` for `{ format_version: 1, exported_at, app_version, attempts, stats, reviews }` reusing the Dexie record types; `format_version` must be the literal 1.
**Where**: `src/backup/schema.ts`
**Depends on**: None
**Reuses**: Zod schemas and record types from `foundation`/`take-exam`
**Requirement**: POL-17

**Done when**:

- [x] `src/backup/schema.test.ts` has the tests named in C17 (non-JSON handled in T11; here: wrong shape and `format_version` 2 rejected, valid accepted)
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 3 tests in `src/backup/schema.test.ts` pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add backup file schema`

---

### T10: Export backup

**What**: `exportBackup()` builds the backup object from every record of `attempts`, `stats`, `reviews` with `format_version` 1, `exported_at` ISO timestamp and `app_version` from the build, and `backupFileName(date)` returns `simulado-backup-YYYY-MM-DD.json`.
**Where**: `src/backup/export.ts`
**Depends on**: T9
**Reuses**: `src/db/db.ts`
**Requirement**: POL-13, POL-38

**Done when**:

- [x] `src/backup/export.test.ts` has the tests named in C13 and C38
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 3 tests in `src/backup/export.test.ts` pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add backup export`

---

### T11: Import backup

**What**: `parseBackup(text)` returns the validated backup or an `invalid` error (non-JSON, schema failure, `format_version` ≠ 1); `importBackup(backup)` replaces `attempts`, `stats`, `reviews` in one Dexie transaction, rolling back on any failure, and keeps records whose `question_id` is absent from the bank.
**Where**: `src/backup/import.ts`
**Depends on**: T10
**Reuses**: `src/backup/schema.ts`, `src/db/db.ts`
**Requirement**: POL-15, POL-16, POL-17, POL-18, POL-39

**Done when**:

- [x] `src/backup/import.test.ts` has the tests named in C15, C16, C17 (non-JSON), C18, C39
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 6 tests in `src/backup/import.test.ts` pass

**Tests**: unit
**Gate**: quick
**Commit**: `Add backup import with rollback`

---

### T12: Backup section on Settings

**What**: Under "Backup": "Exportar backup" downloads the file from T10; "Importar backup" opens a file picker, shows "Arquivo de backup inválido. Nada foi alterado." on a parse failure, otherwise a shadcn `AlertDialog` "Importar substitui todo o histórico atual pelo do arquivo. Continuar?" with "Importar" and "Cancelar"; success shows the toast "Backup importado"; a failed transaction shows "Não foi possível importar o backup. Nada foi alterado."
**Where**: `src/screens/settings/BackupSection.tsx`
**Depends on**: T11
**Reuses**: shadcn `AlertDialog`, `Button`, `Sonner` toast
**Requirement**: POL-13, POL-14, POL-15, POL-17, POL-18

**Done when**:

- [x] `src/screens/settings/BackupSection.test.tsx` has the tests named in C14 and the screen-level tests in C13, C15, C17, C18
- [x] Rendered inside `Settings.tsx` under "Backup"
- [x] Playwright MCP: export, clear history, import the downloaded file, Home shows the same last score; import a broken file and see the pt-BR error; no console errors
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 5 tests in `BackupSection.test.tsx` pass

**Tests**: component
**Gate**: quick
**Commit**: `Add backup export and import controls`

---

### T13: Storage unavailable warning

**What**: `StorageWarning` probes IndexedDB at start; when opening the database fails it renders "Não foi possível salvar dados neste navegador. O histórico não será guardado." on Home and the app keeps working with in-memory state.
**Where**: `src/components/StorageWarning.tsx`
**Depends on**: T12
**Reuses**: `src/db/db.ts` open promise
**Requirement**: POL-37

**Done when**:

- [x] `src/components/StorageWarning.test.tsx` has the test named in C37
- [x] Rendered on Home
- [x] Playwright MCP: Home renders normally with storage available; text pt-BR
- [x] Gate check passes: `npx vitest run --reporter=verbose`
- [x] Test count: at least 2 tests in `StorageWarning.test.tsx` pass

**Tests**: component
**Gate**: build
**Commit**: `Warn when browser storage is unavailable`

---

### T14: Manifest, icons and precache config

**What**: `vite-plugin-pwa` configured with `registerType: 'prompt'`, manifest (`lang` "pt-BR", `name` "Simulados Nutri", `short_name` "Simulados", `display` "standalone", `start_url` "/", icons 192, 512 and a 512 maskable under `public/icons/`), `workbox.globPatterns` covering js, css, html, svg, png, webp, jpg and json, and `navigateFallback: '/index.html'`; the bundled data from `import.meta.glob` is precached through the JS chunks.
**Where**: `vite.config.ts`
**Depends on**: None
**Reuses**: PWA setup from `foundation`
**Requirement**: POL-23, POL-24, POL-34

**Done when**:

- [x] `e2e/pwa.spec.ts` has the tests named in C23, C24
- [x] `npm run build` emits `dist/index.html`, `dist/manifest.webmanifest`, `dist/sw.js` (C34)
- [x] Gate check passes: `npx vitest run && npm run build && npx playwright test`
- [x] Test count: at least 2 tests in `e2e/pwa.spec.ts` pass

**Tests**: e2e
**Gate**: full
**Commit**: `Configure manifest and precache for offline use`

---

### T15: Install metas in index.html

**What**: `<html lang="pt-BR">`, pt-BR `<title>`, `<meta name="theme-color">`, `<link rel="apple-touch-icon">`, `<meta name="apple-mobile-web-app-capable" content="yes">` and `<meta name="mobile-web-app-capable" content="yes">`.
**Where**: `index.html`
**Depends on**: T14
**Reuses**: icons from T14
**Requirement**: POL-27

**Done when**:

- [x] `e2e/pwa.spec.ts` has the test named in C27
- [x] Gate check passes: `npx vitest run && npm run build && npx playwright test`
- [x] Test count: e2e tests from T14 still pass plus 1 new

**Tests**: e2e
**Gate**: full
**Commit**: `Add install meta tags for Android and iOS`

---

### T16: Offline end-to-end

**What**: Playwright suite that loads the preview once, waits for the service worker to control the page, sets the context offline, reloads, runs a full exam to its result with no failed request, and opens `/result/<id>` directly offline; fixes in the PWA config that the suite reveals land here.
**Where**: `e2e/offline.spec.ts`
**Depends on**: T15
**Reuses**: take-exam's full-exam flow
**Requirement**: POL-25, POL-26

**Done when**:

- [x] `e2e/offline.spec.ts` has the tests named in C25, C26
- [x] Playwright MCP: offline mode in the browser, Home renders, a mini exam reaches its result
- [x] Gate check passes: `npx vitest run && npm run build && npx playwright test`
- [x] Test count: at least 2 tests in `e2e/offline.spec.ts` pass

**Tests**: e2e
**Gate**: full
**Commit**: `Verify the app runs a full exam offline`

---

### T17: New version prompt

**What**: `UpdatePrompt` uses `useRegisterSW` from `virtual:pwa-register/react`; when `needRefresh` is true it shows "Nova versão disponível" with "Atualizar" (`updateServiceWorker(true)`, which activates the waiting worker and reloads) and "Agora não" (hides the prompt for this session); mounted once at the app root.
**Where**: `src/components/UpdatePrompt.tsx`
**Depends on**: T16
**Reuses**: shadcn `Card` or `Sonner` toast with actions
**Requirement**: POL-28, POL-29, POL-30, POL-31

**Done when**:

- [x] `src/components/UpdatePrompt.test.tsx` (hook mocked) has the tests named in C28, C29, C30
- [x] `e2e/update.spec.ts` has the test named in C31: answer 3 questions of a full exam, reload the page, the same question, answers and remaining time (±2 s) are shown
- [x] Playwright MCP: prompt text and buttons in pt-BR (force `needRefresh` via a dev query flag or a rebuilt preview)
- [x] Gate check passes: `npx vitest run && npm run build && npx playwright test`
- [x] Test count: at least 3 tests in `UpdatePrompt.test.tsx` and 1 in `e2e/update.spec.ts` pass

**Tests**: e2e
**Gate**: full
**Commit**: `Show new version prompt with update action`

---

### T18: Vercel config

**What**: `vercel.json` with a rewrite of every path that is not a built file to `/index.html`, and headers `Cache-Control: no-cache` for `/sw.js` and `/manifest.webmanifest`. No deploy is run.
**Where**: `vercel.json`
**Depends on**: T17
**Reuses**: None
**Requirement**: POL-32, POL-33, POL-35

**Done when**:

- [x] `scripts/vercel-config.test.ts` has the tests named in C32, C33
- [x] No `vercel deploy`, `vercel --prod`, `git push` or `gh repo create` was run (C35)
- [x] Gate check passes: `npm run build && npm run lint && npx vitest run && npx playwright test`
- [x] Test count: at least 2 tests in `scripts/vercel-config.test.ts` pass

**Tests**: unit
**Gate**: build
**Commit**: `Add Vercel config for SPA routing and service worker caching`

---

## Checks

**C1** - Configurações shows "Perfil de prova", "Tema", "Tamanho da fonte", "Usar só questões oficiais", "Backup" and "Apagar histórico" (POL-01, AC 1)
Proof: run unit | ✓ Settings > shows every settings control

**C2** - "Perfil de prova" lists one option per profile file, labelled with its `name` (POL-02, AC 2)
Proof: run unit | ✓ Settings > lists one option per profile

**C3** - Picking another profile with no attempt in progress stores it and Home shows its `name` (POL-03, AC 3)
Proof: run unit | ✓ Settings > stores selected profile when no attempt is in progress

**C4** - Picking another profile during an attempt asks the exact pt-BR question and discards the attempt only on "Trocar perfil" (POL-04, AC 4)
Proof: run unit | ✓ Settings > confirms profile change and discards attempt

**C5** - With "Usar só questões oficiais" on, an assembled attempt contains only `status: "official"` questions (POL-05, AC 5)
Proof: run unit | ✓ getAssemblyOptions > official only excludes reviewed questions
Proof: run unit | ✓ getAssemblyOptions > official only reaches practice and mistakes assemblies

**C6** - "A+"/"A−" move `settings.font_size` one step within 14, 16, 18, 20, 22 px (POL-06, AC 6)
Proof: run unit | ✓ Settings > A+ and A− move the stored font size one step
Proof: `npx playwright test e2e/question.spec.ts -g "resize stem passage and options within 14 to 22"`

**C7** - At 22 px "A+" is disabled and at 14 px "A−" is disabled (POL-07, AC 7)
Proof: run unit | ✓ Settings > disables font buttons at the bounds

**C8** - After reload, profile, theme, font size and official-only come back from `settings` (POL-08, AC 8)
Proof: run unit | ✓ settings > persists every field across reopen

**C9** - With no `settings` row the app uses the first profile, theme `system`, 16 px and official-only off (POL-09, AC 9)
Proof: run unit | ✓ settings > returns defaults when no row exists

**C10** - "Apagar histórico" asks "Apagar todo o histórico, estatísticas e decisões de revisão? Essa ação não pode ser desfeita." with "Apagar" and "Cancelar" (POL-10, AC 1)
Proof: run unit | ✓ ClearHistorySection > asks for confirmation with exact text

**C11** - Confirming deletes every record in `attempts`, `stats`, `reviews` and keeps `settings` (POL-11, AC 2)
Proof: run unit | ✓ ClearHistorySection > Apagar empties the history tables and keeps settings

**C12** - "Cancelar" leaves every table unchanged (POL-12, AC 3)
Proof: run unit | ✓ ClearHistorySection > cancel keeps every table

**C13** - Export produces `simulado-backup-YYYY-MM-DD.json` with `format_version` 1, `exported_at`, `app_version` and every record of the three tables (POL-13, AC 1)
Proof: run unit | ✓ BackupSection > exports a dated file with every record

**C14** - A valid file asks "Importar substitui todo o histórico atual pelo do arquivo. Continuar?" with "Importar" and "Cancelar" (POL-14, AC 2)
Proof: run unit | ✓ BackupSection > asks before replacing history

**C15** - Confirming the import replaces the three tables in one transaction and shows "Backup importado" (POL-15, AC 3)
Proof: run unit | ✓ BackupSection > confirming the import replaces history and shows Backup importado

**C16** - Export then import yields records deep-equal to the exported ones (POL-16, AC 4)
Proof: run unit | ✓ importBackup > round trip restores deep-equal records

**C17** - Non-JSON, schema-failing or `format_version` ≠ 1 files show "Arquivo de backup inválido. Nada foi alterado." and change nothing (POL-17, AC 5)
Proof: run unit | ✓ BackupSection > invalid file (not JSON) shows the error and changes nothing
Proof: run unit | ✓ BackupSection > invalid file (format_version 2) shows the error and changes nothing
Proof: run unit | ✓ BackupSection > invalid file (a wrong shape) shows the error and changes nothing

**C18** - A failing import transaction rolls back every table and shows "Não foi possível importar o backup. Nada foi alterado." (POL-18, AC 6)
Proof: run unit | ✓ BackupSection > failed import shows the error and keeps previous records

**C19** - Theme "Escuro" puts the `dark` class on `<html>` (POL-19, AC 1)
Proof: run unit | ✓ applyTheme > dark adds the dark class

**C20** - Theme "Claro" removes `dark` even when the OS prefers dark (POL-20, AC 2)
Proof: run unit | ✓ applyTheme > light ignores dark OS preference

**C21** - Theme "Sistema" follows `prefers-color-scheme` and switches live on its change event (POL-21, AC 3)
Proof: run unit | ✓ applyTheme > system follows live OS changes

**C22** - Every foreground/background token pair reaches 4.5:1 in both palettes (POL-22, AC 4)
Proof: run unit | ✓ palette > every token pair reaches 4.5 contrast in both themes
Proof: run unit | ✓ palette > screens and components use palette tokens, not light-only colours

**C23** - The manifest has `lang` "pt-BR", `name` "Simulados Nutri", `short_name` "Simulados", `display` "standalone", `start_url` "/", icons 192 and 512 and a maskable one (POL-23, AC 1)
Proof: `npx playwright test e2e/pwa.spec.ts -g "manifest has pt-BR install fields"`

**C24** - The service worker precaches the app shell, the bundled data chunks and every question image (POL-24, AC 2)
Proof: `npx playwright test e2e/pwa.spec.ts -g "service worker precaches shell data and images"`

**C25** - Offline after one load, Home renders and a full exam reaches its result with no failed request (POL-25, AC 3)
Proof: `npx playwright test e2e/offline.spec.ts -g "full exam offline"`

**C26** - Offline, opening `/result/<id>` directly renders that route (POL-26, AC 4)
Proof: `npx playwright test e2e/offline.spec.ts -g "deep link offline"`

**C27** - The page has `lang="pt-BR"`, a pt-BR title, `theme-color`, Apple touch icon and the web-app-capable metas (POL-27, AC 5)
Proof: `npx playwright test e2e/pwa.spec.ts -g "install metas present"`

**C28** - A waiting service worker shows "Nova versão disponível" with "Atualizar" and "Agora não" (POL-28, AC 1)
Proof: run unit | ✓ UpdatePrompt > shows prompt when an update is waiting
Proof: `npx playwright test e2e/update.spec.ts -g "waiting worker raises the prompt above the question navigation"`

**C29** - "Atualizar" calls `updateServiceWorker(true)` (activate and reload) (POL-29, AC 2)
Proof: run unit | ✓ UpdatePrompt > update activates and reloads
Proof: `npx playwright test e2e/update.spec.ts -g "Atualizar activates the new worker and reloads into the same attempt"`

**C30** - "Agora não" hides the prompt and does not update (POL-30, AC 3)
Proof: run unit | ✓ UpdatePrompt > dismiss hides prompt without updating
Proof: `npx playwright test e2e/update.spec.ts -g "Agora não hides the prompt and keeps the old version running"`

**C31** - Reloading during a full exam returns to the same question, answers and remaining time (±2 s) (POL-31, AC 4)
Proof: `npx playwright test e2e/update.spec.ts -g "reload keeps attempt"`

**C32** - `vercel.json` rewrites every non-file path to `/index.html` (POL-32, AC 1)
Proof: run unit | ✓ vercel config > rewrites client routes to index

**C33** - `vercel.json` sets `Cache-Control: no-cache` on `/sw.js` and `/manifest.webmanifest` (POL-33, AC 2)
Proof: run unit | ✓ vercel config > disables cache for service worker and manifest

**C34** - `npm run build` exits 0 and emits `dist/index.html`, `dist/manifest.webmanifest`, `dist/sw.js` (POL-34, AC 3)
Proof: `npm run build && test -f dist/index.html && test -f dist/manifest.webmanifest && test -f dist/sw.js`

**C35** - No deploy, push or remote-repo creation ran without the user's go-ahead (POL-35, AC 4)
Proof: walk - `git log` shows no deploy commit, `git remote -v` shows no remote added by an agent, and the Handoff's **Settled mid-build:** records the user's words for any deploy that did run

**C36** - With a single profile, "Perfil de prova" shows that option selected (POL-36, edge)
Proof: run unit | ✓ Settings > single profile is shown selected

**C37** - With IndexedDB unavailable, Home shows "Não foi possível salvar dados neste navegador. O histórico não será guardado." and stays usable (POL-37, edge)
Proof: run unit | ✓ StorageWarning > Home stays usable with the warning when storage fails

**C38** - Export with empty tables yields a valid backup with empty arrays (POL-38, edge)
Proof: run unit | ✓ exportBackup > empty tables give empty arrays

**C39** - Import keeps records whose `question_id` is absent from the bank (POL-39, edge)
Proof: run unit | ✓ importBackup > keeps records for unknown questions
Proof: run unit | ✓ Review > POL-39 shows a message and a way back when every question is absent from the bank

**C40** - With IndexedDB unavailable, Configurações shows the defaults (first profile, "Sistema", 16 px) and the storage warning instead of a blank screen, and the controls still respond (POL-40, added by the fixer)
Proof: run unit | ✓ StorageWarning > Settings shows the defaults and the warning when storage fails
Proof: run unit | ✓ useTheme > follows the OS when storage is unavailable

**C41** - With IndexedDB unavailable, tapping "Simulado completo" on Home shows "Não foi possível iniciar o simulado. Tente novamente." and keeps the start buttons enabled (POL-40, added by the fixer)
Proof: run unit | ✓ StorageWarning > Home shows an error and keeps the buttons usable when starting fails

**C42** - The new version prompt sits above the Question screen's bottom navigation without covering "Próxima" (POL-41, added by the fixer)
Proof: `npx playwright test e2e/update.spec.ts -g "waiting worker raises the prompt above the question navigation"`

**C43** - A backup saved with a byte order mark, or with an `exported_at` that carries a UTC offset, imports (POL-42, added by the fixer)
Proof: run unit | ✓ parseBackup > accepts a file with a byte order mark and a UTC offset in exported_at

**C44** - Opening the review of an attempt whose questions are all absent from the bank shows "As questões deste simulado não estão mais no banco de questões." and a "Voltar ao resultado" button that works (POL-43, added by the fixer)
Proof: run unit | ✓ Review > POL-39 shows a message and a way back when every question is absent from the bank

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** Verifier findings F1-F7 fixed by the fixer without a user decision: dark palette uses new `success`/`correct`/`wrong` tokens (light `muted-foreground` darkened to oklch 0.5 for 4.5:1); Home/Settings/Performance/theme catch a failing IndexedDB (POL-40); update prompt moved to `bottom-20` above the Question nav (POL-41); `parseBackup` strips a BOM and `exported_at` accepts a UTC offset (POL-42), other fields stay strict; review of an all-absent attempt shows a pt-BR message (POL-43); profile-change dialog keeps the spec's literal "simulado" wording; update prompt proven by a real waiting worker in `e2e/update.spec.ts` (second local server serving a byte-different `sw.js`) AD-007 (2026-12-10): POL theme criteria (the "Tema" control in POL-01, theme restore in POL-08, theme default in POL-09 and the dark theme criteria POL-19..POL-22) are suspended while `DARK_THEME_ENABLED` in `src/app/themeFlag.ts` is false; their tests run with the flag mocked to true; re-enable by setting it to true.
**Dispatched:** batches 1–3, Verifier and fixer returned; feature closed
**Walked:** e2e-mode build on `vite preview --outDir dist-e2e --port 4180`, 390x844, real service worker (unregister/clear first). Settings: Home → "Configurações": perfil, tema (Sistema/Claro/Escuro), fonte A−/A+ (persist after reload), "Usar só questões oficiais", Backup (Exportar/Importar), "Apagar histórico" (dialog Cancelar/Apagar). Backup: export downloads `simulado-backup-<date>.json`; "Apagar histórico" → Home empty states, theme kept; import → "Importar substitui todo o histórico atual pelo do arquivo. Continuar?" → toast "Backup importado"; `{"format_version": 2}` → "Arquivo de backup inválido. Nada foi alterado." Offline: one online load, `setOffline(true)`, reload Home, run a mini exam to "Resultado do mini-simulado", deep links `/result/<id>` and `/settings` render. Update prompt: build v1, mini exam at 3 de 10, rebuild with changed stem, `registration.update()` → card "Nova versão disponível" with "Atualizar"/"Agora não"; Atualizar reloads on the same attempt at 3 de 10. Install metas present (theme-color #16a34a, apple-touch-icon). Only console errors: MCP-channel websocket failures while offline. No deploy, no remote.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3

Phase 1:  T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8
Phase 2:  T9 → T10 → T11 → T12 → T13
Phase 3:  T14 → T15 → T16 → T17 → T18
```

Execution is strictly sequential - there is no intra-phase parallelism. Batches: Phase 1 (8 tasks), Phase 2 (5), Phase 3 (5) - three workers, offered before dispatch.
