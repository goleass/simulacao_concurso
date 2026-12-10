# STATE

## Decisions

### AD-001
- **Decision**: Every identifier in the repo is English: JSON keys, enum values, file and folder names, npm scripts, code. Question text, passages, explanations and all UI text stay in Portuguese (pt-BR). The PRD's Portuguese names map to English through the table below, which is canonical for every feature.
- **Reason**: CLAUDE.md requires English identifiers; the PRD was written in Portuguese before that rule. User chose "Tudo em inglês" on 2026-12-09.
- **Trade-off**: The PRD and the repo use different names; agents must translate through this table.
- **Scope**: all features, `data/`, `scripts/`, `src/`
- **Date**: 2026-12-09
- **Status**: active

**PRD → repo name map**

| PRD | Repo |
| --- | --- |
| `data/questoes/<origem>.json` | `data/questions/<origin>.json` |
| `data/textos/` | `data/passages/` |
| `data/perfis/montenegro-2026-nutricionista.json` | `data/profiles/montenegro-2026-nutritionist.json` |
| `data/fontes/` | `data/sources/` |
| `data/topicos.json` | `data/topics.json` |
| `provas/` (`_brutos/`, `indice.json`) | `exams/` (`_raw/`, `index.json`) |
| `scripts/validar.ts`, `npm run validar` | `scripts/validate.ts`, `npm run validate` |
| `scripts/cobertura.ts` | `scripts/coverage.ts` |
| `scripts/aplicar-revisoes.ts` | `scripts/apply-reviews.ts` |
| `src/engine/montar.ts, pontuar.ts, embaralhar.ts` | `src/engine/assemble.ts, score.ts, shuffle.ts` |
| `src/db/dexie.ts` | `src/db/db.ts` |
| `src/schemas/questao.ts, perfil.ts, texto.ts` | `src/schemas/question.ts, profile.ts, passage.ts` |

Question keys: `id`, `familia`→`family`, `materia`→`subject`, `topico`→`topic`, `formato`→`format` (`multipla`→`multiple_choice`, `vf`→`true_false`, `assertivas`→`statements`, `associacao`→`matching`), `texto_id`→`passage_id`, `enunciado`→`stem`, `imagem`→`image`, `alternativas`→`options`, `correta`→`answer`, `travar_alternativas`→`lock_options`, `explicacao`→`explanation`, `referencias`→`references`, `fonte`→`source` { `tipo`→`type` (`oficial`→`official`, `variacao`→`variation`, `gerada`→`generated`), `banca`→`board`, `orgao`→`agency`, `ano`→`year`, `cargo`→`role`, `numero`→`number`, `de`→`of`, `gabarito`→`answer_key` (`definitivo`→`final`, `preliminar`→`preliminary`, `inferido`→`inferred`) }, `status` (`oficial`→`official`, `revisada`→`reviewed`, `rascunho`→`draft`, `anulada`→`voided`), `atualizado_em`→`updated_at`.

Passage keys: `id`, `titulo`→`title`, `conteudo`→`content`, `fonte`→`source`.

Profile keys: `id`, `nome`→`name`, `banca`→`board`, `duracao_min`→`duration_min`, `min_pontos_total`→`min_total_points`, `componentes`→`components` [ `materia`→`subject`, `nome`→`name`, `questoes`→`questions`, `pontos`→`points`, `min_acertos`→`min_correct` ].

Subject ids: `lingua_portuguesa`→`portuguese`, `legislacao_municipal_montenegro`→`municipal_law_montenegro`, `legislacao_especifica`→`specific_law`, `informatica`→`computing`, `raciocinio_logico`→`logical_reasoning`, `conhecimentos_especificos`→`specific_knowledge`. Topic slugs are English snake_case (acronyms kept: `pnae`, `sisvan`).

IndexedDB tables: `tentativas`→`attempts` { `id`, `profile_id`, `modo`→`mode` (`full`, `mini`, `practice`, `mistakes`), `iniciada_em`→`started_at`, `finalizada_em`→`finished_at`, `tempo_restante_s`→`remaining_s`, `questoes[]`→`items[]` { `question_id`, `option_order`, `response`, `flagged` }, `resultado`→`result` }; `estatisticas`→`stats` { `question_id`, `seen`, `correct`, `wrong`, `last_seen_at`, `correct_streak`, `in_mistakes` }; `revisoes`→`reviews` { `question_id`, `decision` (`approve`, `problem`), `comment`, `date` }; `config`→`settings`.

### AD-002
- **Decision**: The PRD is built as six app features, each with its own spec under `.specs/features/`: `foundation` (PRD T0), `engine` (A1), `take-exam` (A2), `results` (A3), `study` (A4), `polish` (A5). The content pipeline (C1–C6) is not a spec: agents run it as data operations after `foundation`, gated by `npm run validate`. The scripts it needs belong to app features: `validate.ts` and `coverage.ts` to `foundation`, `apply-reviews.ts` to `study`.
- **Reason**: One spec per PRD slice keeps each spec reviewable and each batch small enough for one sub-agent; content generation has no testable code behaviour beyond the validator. User chose "Uma spec por fatia" on 2026-12-09.
- **Trade-off**: Six approvals instead of one; cross-slice rules (the stats table, the attempt record) must be owned by exactly one feature.
- **Scope**: all features
- **Date**: 2026-12-09
- **Status**: active

**Ownership**

| Feature | Owns | Depends on |
| --- | --- | --- |
| `foundation` | git repo, Vite + React + TS + Tailwind + vite-plugin-pwa scaffold, Zod schemas, profile, `topics.json`, question/passage loading (`import.meta.glob`), `validate.ts`, `coverage.ts`, 6 sample questions, raw PDFs moved to `exams/_raw/` | - |
| `engine` | pure `assemble` (full, mini, practice, mistakes), `shuffle`, `score` + Vitest | `foundation` |
| `take-exam` | Dexie schema and `attempts`, Home (F1), Question, Grid, full exam (F2), mini exam (F3), resume, timer, single in-progress rule | `engine` |
| `results` | Result (F5), question review, `stats` updates on finish, mistakes notebook and "Refazer erros" (F6) | `take-exam` |
| `study` | Practice (F4), Performance (F7), Draft review + export (F8), `apply-reviews.ts` | `results` |
| `polish` | Settings (F10), backup (F9), dark theme, font size, update prompt, installability/offline, Vercel config | `take-exam` |

### AD-003
- **Decision**: Host on Vercel as a static site. Deploying, pushing and creating remote repos need the user's explicit go-ahead at that moment; spec/task approval does not cover them.
- **Reason**: User chose Vercel on 2026-12-09.
- **Trade-off**: Netlify not considered further.
- **Scope**: `polish`
- **Date**: 2026-12-09
- **Status**: active

### AD-004
- **Decision**: Every screen is built with shadcn/ui components (Radix primitives styled with Tailwind), copied into `src/components/ui/` by the shadcn CLI. Dialogs (confirmations), toggles, selects, tabs and toasts use the matching shadcn component instead of hand-rolled ones.
- **Reason**: User asked on 2026-12-09: "para o front pode usar radix shadc para estilizar bacana". Radix also gives accessible dialogs and focus handling for free.
- **Trade-off**: Components are vendored code in the repo; theming goes through shadcn's CSS variables, which `polish` reuses for dark mode.
- **Scope**: `foundation` (init), `take-exam`, `results`, `study`, `polish`
- **Date**: 2026-12-09
- **Status**: active

### AD-005
- **Decision**: Test stack for every feature. Unit and component tests: Vitest + @testing-library/react + jsdom + fake-indexeddb, files `src/**/*.test.ts(x)` and `scripts/**/*.test.ts`, run by `npx vitest run <path> --reporter=verbose` (`npm test` = `vitest run`). End-to-end: @playwright/test, files `e2e/*.spec.ts`, against `vite preview` started by `playwright.config.ts` `webServer`, mobile viewport 390×844, run by `npx playwright test e2e/<file>.spec.ts -g "<name>"`. Build gate: `npm run build` (`tsc -b && vite build`) and `npm run lint` (ESLint), plus `npm run validate` once data exists. `foundation` installs and configures all of it.
- **Reason**: The PRD names Vitest; a PWA with IndexedDB, swipe, timers and offline needs a real-browser e2e layer, and CLAUDE.md already requires Playwright checks for UI work.
- **Trade-off**: Two runners to maintain; e2e is slower and needs the Chromium download.
- **Scope**: all features
- **Date**: 2026-12-09
- **Status**: active

## Handoff

- **Feature**: foundation, engine, take-exam, results and study DONE (validate_verification exit 0). Next: polish (last feature). study notes: routes /practice, /practice/:id, /review, /performance; `scripts/apply-reviews.ts` (npm run apply-reviews) validates every bank question before writing; export schema in src/schemas/review-export.ts; `src/data/bank.ts` exports `topics`; practice attempts write stats per answer, countedItems counts only answered items for practice and mistakes; e2e fixture has 4 drafts+2 in bank.json (Home count 46); recharts via shadcn chart. results notes: `finishAttempt` now lives in src/db and writes result+stats in one transaction; `countedItems` makes mistakes sessions count only answered items; voided questions count as correct and show 'Anulada'; shared swipe hook src/lib/useSwipe.ts; `/mistakes` and `/mistakes/:id` routes; `startAttempt` supports mode `mistakes`; e2e helpers putStats/readStats/notebookStats. take-exam notes: stored `response` is the ORIGINAL option index (EXAM-49); shortage notice is stored on the attempt (`warnings`) and shown on the Question screen; `/result/:id` renders 'Em breve' until `results`; `startAttempt` takes `replaceInProgress`; `finishIfExpired` helper in src/services; e2e helpers in e2e/helpers.ts; a stale service worker in the Playwright MCP browser can serve old builds (clear it). Engine notes: `nextStats` returns counters without `question_id`; `last_seen_at` is epoch ms; `materialize` skips ids missing from the bank; `allotMini` returns number[] aligned with profile.components.
- **Order**: engine → take-exam → results → study → polish, one feature at a time, batches of whole phases (~7 tasks) run sequentially by sub-agents; all six tasks.md approved 2026-12-09. User authorised running all remaining features without asking (watch usage limit, resets 03:00).
- **Per feature**: batch workers → `check_proofs.py` → Verifier (+ screens sub-agent if a capture is cited) → one fixer pass → `check_proofs.py` → `validate_verification.py`. Commits: title only, English imperative, no trailer (CLAUDE.md beats check_commit.py).
- **Content pipeline (C1–C6)**: not started; only when the user says so.
- **Notes**: untracked `.claude/`, `.mcp.json`, `.playwright-mcp/`, `skills-lock.json` are excluded locally via `.git/info/exclude`. The 6 sample questions were written from memory and need the maintainer's spot check. Deploy/push/remote need explicit go-ahead (AD-003).
- **Blockers**: none.
