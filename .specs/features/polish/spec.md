# Polish Specification

**Approved**: 2026-12-09 - user: "aprovado, deixe tudo para eu rodar em uma nova sessão zerada de contexto"

## Problem Statement

The exam flows work, but the app cannot yet be installed on her phone, does not survive airplane mode, has no way to change profile, theme, font size or the official-only filter, and loses everything if iOS clears storage. This slice makes the app a dependable daily tool on one phone: settings, backup, dark theme, offline install and the update prompt, plus the static-hosting config for Vercel (AD-003).

## Goals

- [ ] Every setting in PRD F10 is changeable from one screen and persists across reloads.
- [ ] Export then import of a backup restores attempts, stats and reviews exactly (PRD acceptance criterion "Exportar e importar o backup restaura o histórico e o caderno de erros").
- [ ] After one online visit, the app opens and runs a full exam in airplane mode.
- [ ] `npm run build` produces a static site with a valid pt-BR manifest, a service worker that precaches question data, and a `vercel.json` that serves `index.html` for every client route.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Running the Vercel deploy, creating the remote repo, `git push` | AD-003: needs the user's explicit go-ahead at that moment; this spec stops at a passing build and config |
| Sync between devices, login | PRD "Fica de fora" |
| Merging an imported backup with local data | Import replaces; merge is not in the PRD |
| Notifications and study reminders | PRD "Fica de fora" |
| Editing questions in the app | PRD "Fica de fora" |
| Other profiles' content | Only the profiles present in `data/profiles/` are listed; creating new ones is a content task |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Hosting | Vercel, static site; deploy only on explicit go-ahead | AD-003 | y - user 2026-12-09 |
| Import semantics | Import replaces all local attempts, stats and reviews after a confirmation; settings are kept | PRD F9 says "exporta e importa"; replace is the only behaviour that makes the restore exact | y - defaults approved with the spec 2026-12-09 |
| Backup contents | `{ format_version: 1, exported_at, app_version, attempts, stats, reviews }`; settings are not included | PRD F9 lists history, mistakes notebook (lives in `stats.in_mistakes`) and review decisions; settings are device preferences | y - defaults approved with the spec 2026-12-09 |
| Backup file name | `simulado-backup-YYYY-MM-DD.json` | Sortable, recognisable in the phone's Downloads | y - defaults approved with the spec 2026-12-09 |
| Import of a newer `format_version` | Rejected with the invalid-file message | Unknown shapes cannot be validated | y - defaults approved with the spec 2026-12-09 |
| "Apagar histórico" scope | Clears `attempts`, `stats` and `reviews`; keeps `settings` | Directive for this slice; settings are not history | y - defaults approved with the spec 2026-12-09 |
| Font size steps | Reuses `take-exam`'s `settings.font_size`: 5 steps 14, 16, 18, 20, 22 px, default 16, applied to stem, passage and options | One setting shared with the A−/A+ control of the question screen (EXAM-24) | y - defaults approved with the spec 2026-12-09 |
| Where A−/A+ live | In Settings and on the Question screen (take-exam owns the Question screen; this slice provides the stored value and the control component) | PRD lists the control on both | y - defaults approved with the spec 2026-12-09 |
| Theme default | "Sistema" follows `prefers-color-scheme`; changes in the OS apply live | PRD F10 "segue o sistema por padrão" | y - defaults approved with the spec 2026-12-09 |
| Changing profile with an attempt in progress | Asks to confirm, then discards the in-progress attempt (same rule as starting a new attempt) | Single in-progress rule chosen by the user for take-exam; an attempt belongs to one profile | y - user 2026-12-09 |
| Update prompt timing | Shown when a new service worker is waiting; "Atualizar" activates it and reloads; dismissing keeps the old version until next launch | PRD "Nova versão disponível" with "Atualizar" | y - defaults approved with the spec 2026-12-09 |
| Update during an exam | Reloading keeps the attempt because every answer is already saved (take-exam rule) | Avoids blocking updates; data is safe | y - defaults approved with the spec 2026-12-09 |
| Offline data | All `data/questions/*.json`, `data/passages/*.json`, profiles and topics are bundled into JS by `import.meta.glob` and precached with the app shell; question images under `public/` are precached too | PRD "Funciona offline" | y - defaults approved with the spec 2026-12-09 |
| Manifest | `name` "Simulados Nutri", `short_name` "Simulados", `lang` "pt-BR", `display` "standalone", icons 192 and 512 px plus maskable | PWA install criteria; name is a placeholder the user can rename | y - defaults approved with the spec 2026-12-09 |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Settings ⭐ MVP

**User Story**: As the candidate, I want one screen to choose the exam profile, theme, font size and the official-only filter so that the app fits the exam I am studying for and my phone.

**Why P1**: PRD F10; the official-only filter and profile change what every exam contains.

**Acceptance Criteria**:

1. WHEN she opens "Configurações" from Home THEN the system SHALL show the controls "Perfil de prova", "Tema", "Tamanho da fonte", "Usar só questões oficiais", "Backup" and "Apagar histórico". <!-- POL-01 -->
2. The system SHALL list under "Perfil de prova" one option per file in `data/profiles/`, labelled with the profile's `name`. <!-- POL-02 -->
3. WHEN she selects another profile and no attempt is in progress THEN the system SHALL store it in `settings` and Home SHALL show that profile's `name`. <!-- POL-03 -->
4. IF she selects another profile while an attempt is in progress THEN the system SHALL ask "Há um simulado em andamento. Trocar de perfil descarta esse simulado. Continuar?" and change the profile and discard the attempt only on "Trocar perfil". <!-- POL-04 -->
5. WHEN she turns on "Usar só questões oficiais" THEN the system SHALL pass `officialOnly: true` to every later assembly, so that only questions with `status: "official"` appear in full exam, mini exam, practice and "Refazer erros". <!-- POL-05 -->
6. WHEN she taps "A+" or "A−" THEN the system SHALL move `settings.font_size` one step within 14, 16, 18, 20 and 22 px and apply it to stem, passage and options. <!-- POL-06 -->
7. IF the font size is at 22 px THEN the system SHALL disable "A+", and IF it is at 14 px THEN the system SHALL disable "A−". <!-- POL-07 -->
8. WHEN she reloads the app THEN the system SHALL restore profile, theme, font size and the official-only flag from `settings`. <!-- POL-08 -->
9. WHERE no `settings` record exists THEN the system SHALL use the first profile in `data/profiles/`, theme "Sistema", font 16 px and official-only off. <!-- POL-09 -->

**Independent Test**: Change each setting, reload, see the same values; with official-only on, assemble an exam over a bank containing a `reviewed` question and see it absent.

---

### P1: Clear history ⭐ MVP

**User Story**: As the candidate, I want to wipe my history so that I can start over for a new exam.

**Why P1**: PRD F10, destructive action that must confirm.

**Acceptance Criteria**:

1. WHEN she taps "Apagar histórico" THEN the system SHALL ask "Apagar todo o histórico, estatísticas e decisões de revisão? Essa ação não pode ser desfeita." with "Apagar" and "Cancelar". <!-- POL-10 -->
2. WHEN she confirms with "Apagar" THEN the system SHALL delete every record in `attempts`, `stats` and `reviews` and keep `settings` unchanged. <!-- POL-11 -->
3. WHEN she taps "Cancelar" THEN the system SHALL leave every table unchanged. <!-- POL-12 -->

**Independent Test**: Finish an attempt, clear history, see Home with no last score and Performance empty; theme stays as set.

---

### P1: Backup export and import ⭐ MVP

**User Story**: As the candidate, I want to save my history to a file and restore it so that I do not lose it when iOS clears storage or I change phones.

**Why P1**: PRD F9 and acceptance criterion on backup.

**Acceptance Criteria**:

1. WHEN she taps "Exportar backup" THEN the system SHALL download a file `simulado-backup-YYYY-MM-DD.json` containing `format_version: 1`, `exported_at`, `app_version`, and every record of `attempts`, `stats` and `reviews`. <!-- POL-13 -->
2. WHEN she picks a file with "Importar backup" and it passes validation THEN the system SHALL ask "Importar substitui todo o histórico atual pelo do arquivo. Continuar?" with "Importar" and "Cancelar". <!-- POL-14 -->
3. WHEN she confirms the import THEN the system SHALL replace `attempts`, `stats` and `reviews` with the file's records in one transaction and show "Backup importado". <!-- POL-15 -->
4. WHEN a backup exported from the app is imported THEN the system SHALL hold records deep-equal to the exported ones in `attempts`, `stats` and `reviews`. <!-- POL-16 -->
5. IF the file is not JSON, fails the backup schema, or has a `format_version` other than 1 THEN the system SHALL show "Arquivo de backup inválido. Nada foi alterado." and leave every table unchanged. <!-- POL-17 -->
6. IF the import transaction fails THEN the system SHALL roll back so that every table holds its previous records, and show "Não foi possível importar o backup. Nada foi alterado." <!-- POL-18 -->

**Independent Test**: Export, clear history, import the file, see the same last score, mistakes notebook and review decisions.

---

### P1: Dark theme ⭐ MVP

**User Story**: As the candidate, I want a dark theme so that I can study at night.

**Why P1**: PRD scope "tema claro e escuro".

**Acceptance Criteria**:

1. WHEN she chooses "Escuro" THEN the system SHALL render every screen with the dark palette. <!-- POL-19 -->
2. WHEN she chooses "Claro" THEN the system SHALL render every screen with the light palette regardless of the OS setting. <!-- POL-20 -->
3. WHILE the theme is "Sistema" the system SHALL follow `prefers-color-scheme` and switch live when the OS setting changes. <!-- POL-21 -->
4. The system SHALL keep text and controls at a contrast ratio of at least 4.5:1 in both palettes. <!-- POL-22 -->

**Independent Test**: Toggle each theme and check Home, Question, Grid and Result in both.

---

### P1: Install and offline ⭐ MVP

**User Story**: As the candidate, I want to install the app on my home screen and use it without internet so that I can study anywhere.

**Why P1**: PRD principle "Funciona offline" and acceptance criterion on install and airplane mode.

**Acceptance Criteria**:

1. The system SHALL serve a web manifest with `lang: "pt-BR"`, `name: "Simulados Nutri"`, `short_name: "Simulados"`, `display: "standalone"`, `start_url: "/"`, and icons of 192 and 512 px including one with `purpose: "maskable"`. <!-- POL-23 -->
2. The system SHALL register a service worker that precaches the app shell, all bundled question, passage, profile and topic data, and every question image. <!-- POL-24 -->
3. WHEN the app is opened with no network after one online load THEN the system SHALL render Home and complete a full exam with no failed request. <!-- POL-25 -->
4. WHEN she opens any client route directly (for example `/result/abc`) while offline THEN the system SHALL serve the app shell and render that route. <!-- POL-26 -->
5. The page SHALL carry `<html lang="pt-BR">`, a pt-BR `<title>`, a `theme-color` meta, and the Apple touch icon and `apple-mobile-web-app-capable` metas for Safari install. <!-- POL-27 -->

**Independent Test**: Load once, set the browser offline, reload, run a mini exam to its result.

---

### P1: New version prompt ⭐ MVP

**User Story**: As the candidate, I want to know when a new version of the app or the question bank exists so that I get new questions.

**Why P1**: PRD behaviour "Nova versão disponível".

**Acceptance Criteria**:

1. WHEN a new service worker is installed and waiting THEN the system SHALL show "Nova versão disponível" with the buttons "Atualizar" and "Agora não". <!-- POL-28 -->
2. WHEN she taps "Atualizar" THEN the system SHALL activate the waiting service worker and reload the page. <!-- POL-29 -->
3. WHEN she taps "Agora não" THEN the system SHALL hide the prompt and keep the current version running. <!-- POL-30 -->
4. WHILE an attempt is in progress, WHEN she taps "Atualizar" the system SHALL reload into the same attempt with the same answers and remaining time. <!-- POL-31 -->

**Independent Test**: Build, load, rebuild with a changed question file, reload the tab, see the prompt; tap "Atualizar" and see the new question text.

---

### P2: Static hosting config

**User Story**: As the maintainer, I want the build ready for Vercel so that a deploy is one command once approved.

**Why P2**: AD-003; the deploy itself waits for the user's go-ahead.

**Acceptance Criteria**:

1. The repository SHALL contain `vercel.json` that rewrites every path not matching a built file to `/index.html`. <!-- POL-32 -->
2. The repository SHALL serve `sw.js` and `manifest.webmanifest` with `Cache-Control: no-cache` through `vercel.json` headers. <!-- POL-33 -->
3. WHEN `npm run build` runs THEN the system SHALL exit 0 and emit `dist/index.html`, `dist/manifest.webmanifest` and `dist/sw.js`. <!-- POL-34 -->
4. IF a deploy, push or remote-repo creation is about to run THEN the agent SHALL stop and ask the user for an explicit go-ahead first. <!-- POL-35 -->

**Independent Test**: `npm run build && npx vite preview`, open a nested route directly, see it render.

---

## Edge Cases

- IF `data/profiles/` holds a single profile THEN the system SHALL still show "Perfil de prova" with that one option selected. <!-- POL-36 -->
- IF IndexedDB is unavailable (private mode) THEN the system SHALL show "Não foi possível salvar dados neste navegador. O histórico não será guardado." on Home and keep the app usable. <!-- POL-37 -->
- WHEN the export runs with empty tables THEN the system SHALL still produce a valid backup with empty arrays. <!-- POL-38 -->
- IF the imported backup references `question_id`s absent from the current bank THEN the system SHALL import them unchanged and the screens SHALL skip them where a question is needed. <!-- POL-39 -->

---

## Added after verification

Appended by the fixer for the Verifier's findings; the criteria above are unchanged.

- IF IndexedDB is unavailable THEN Configurações SHALL show the defaults and the POL-37 warning instead of a blank screen, and a failed start on Home SHALL show "Não foi possível iniciar o simulado. Tente novamente." and keep the start buttons enabled. <!-- POL-40 -->
- The new version prompt SHALL NOT cover the Question screen's bottom navigation. <!-- POL-41 -->
- The system SHALL import a backup file that starts with a byte order mark or whose `exported_at` carries a UTC offset. <!-- POL-42 -->
- IF every question of an attempt is absent from the bank THEN the review screen SHALL show "As questões deste simulado não estão mais no banco de questões." and a "Voltar ao resultado" button. <!-- POL-43 -->

---

## Implicit-requirement sweep

| Dimension | Resolution |
| --- | --- |
| Input validation & bounds | Backup validated by a Zod schema and `format_version` (POL-17); font size bounded (POL-07) |
| Failure / partial-failure | Import in one transaction with rollback (POL-18); IndexedDB unavailable (POL-37) |
| Idempotency / retry | Importing the same file twice yields the same tables because import replaces (POL-15) |
| Auth boundaries & rate limits | N/A because there is no login, server or API |
| Concurrency / ordering | Single tab assumed; N/A because the app is single-user on one phone and Dexie serialises transactions |
| Data lifecycle / expiry | "Apagar histórico" (POL-11); iOS storage eviction covered by backup (POL-13–16) |
| Observability | N/A because there is no backend; errors surface as pt-BR messages |
| External-dependency failure | Offline-first service worker (POL-24–26); no runtime network dependency |
| State-transition integrity | Profile change and update keep the single in-progress rule (POL-04, POL-31) |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| POL-01 | P1: Settings | Tasks | Pending |
| POL-02 | P1: Settings | Tasks | Pending |
| POL-03 | P1: Settings | Tasks | Pending |
| POL-04 | P1: Settings | Tasks | Pending |
| POL-05 | P1: Settings | Tasks | Pending |
| POL-06 | P1: Settings | Tasks | Pending |
| POL-07 | P1: Settings | Tasks | Pending |
| POL-08 | P1: Settings | Tasks | Pending |
| POL-09 | P1: Settings | Tasks | Pending |
| POL-10 | P1: Clear history | Tasks | Pending |
| POL-11 | P1: Clear history | Tasks | Pending |
| POL-12 | P1: Clear history | Tasks | Pending |
| POL-13 | P1: Backup | Tasks | Pending |
| POL-14 | P1: Backup | Tasks | Pending |
| POL-15 | P1: Backup | Tasks | Pending |
| POL-16 | P1: Backup | Tasks | Pending |
| POL-17 | P1: Backup | Tasks | Pending |
| POL-18 | P1: Backup | Tasks | Pending |
| POL-19 | P1: Dark theme | Tasks | Pending |
| POL-20 | P1: Dark theme | Tasks | Pending |
| POL-21 | P1: Dark theme | Tasks | Pending |
| POL-22 | P1: Dark theme | Tasks | Pending |
| POL-23 | P1: Install and offline | Tasks | Pending |
| POL-24 | P1: Install and offline | Tasks | Pending |
| POL-25 | P1: Install and offline | Tasks | Pending |
| POL-26 | P1: Install and offline | Tasks | Pending |
| POL-27 | P1: Install and offline | Tasks | Pending |
| POL-28 | P1: New version prompt | Tasks | Pending |
| POL-29 | P1: New version prompt | Tasks | Pending |
| POL-30 | P1: New version prompt | Tasks | Pending |
| POL-31 | P1: New version prompt | Tasks | Pending |
| POL-32 | P2: Static hosting config | Tasks | Pending |
| POL-33 | P2: Static hosting config | Tasks | Pending |
| POL-34 | P2: Static hosting config | Tasks | Pending |
| POL-35 | P2: Static hosting config | Tasks | Pending |
| POL-36 | Edge cases | Tasks | Pending |
| POL-37 | Edge cases | Tasks | Pending |
| POL-38 | Edge cases | Tasks | Pending |
| POL-39 | Edge cases | Tasks | Pending |
| POL-40 | Added after verification | Verify | Pending |
| POL-41 | Added after verification | Verify | Pending |
| POL-42 | Added after verification | Verify | Pending |
| POL-43 | Added after verification | Verify | Pending |

**Coverage:** 39 total, 0 mapped to tasks, 39 unmapped (tasks not written yet)

---

## Sources

- `docs/PRD — App de Simulados para Concurso de Nutricionista.md` - F9, F10, "Experiência no celular", PWA row of the stack, acceptance criteria on install/offline and backup
- `.specs/STATE.md` AD-001 (names), AD-002 (ownership), AD-003 (Vercel, deploy gated)

---

## Success Criteria

- [ ] On her phone, the app installs to the home screen and completes a mini exam in airplane mode.
- [ ] Export → "Apagar histórico" → import restores the last score, the mistakes notebook and review decisions.
- [ ] `npm run build` exits 0 and `vercel.json` serves nested routes.

**Settled mid-build:** AD-007 (2026-12-10): POL theme criteria (the "Tema" control in POL-01, theme restore in POL-08, theme default in POL-09 and the dark theme criteria POL-19..POL-22) are suspended while `DARK_THEME_ENABLED` in `src/app/themeFlag.ts` is false; their tests run with the flag mocked to true; re-enable by setting it to true.
