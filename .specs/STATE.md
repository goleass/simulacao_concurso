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

### AD-006
- **Decision**: Two extra subject ids exist for imported questions that do not belong to any Montenegro component: `general_knowledge` (local and current-affairs items from "Conhecimentos Gerais" blocks) and `other_municipal_law` (municipal legislation of towns other than Montenegro). The Montenegro profile has no component for them, so `assemble` never draws them in a full or mini exam. `municipal_law_montenegro` stays Montenegro-only (Lei Orgânica, LC 2.635/1990, LC 6.228/2015, LC 7.533/2026).
- **Reason**: C2 imports showed ~10 questions per exam that fit no profile subject; keeping them in `specific_law` would put them into Montenegro simulados. User chose "siga com a recomendação" on 2026-12-10.
- **Trade-off**: Extends the AD-001 subject id table; `coverage` reports minimums only for the six profile subjects; practice by subject lists only subjects of the active profile.
- **Scope**: `src/schemas/question.ts`, `data/topics.json`, `scripts/`, `data/questions/`
- **Date**: 2026-12-10
- **Status**: active

### AD-007
- **Decision**: The dark theme is disabled until its contrast bugs are reviewed. The app always renders the light theme: the Settings theme control is hidden, `useTheme` ignores any stored or system preference (including a `dark`/`system` value restored from a backup), and the `dark` class is never applied. The dark palette, the theme controller and the `theme` setting stay in the code behind one flag so re-enabling is a one-line change.
- **Reason**: User reported unreadable text in dark mode on 2026-12-10 ("oculte a opção de tema dark ... deixe padrão claro ... depois a gente revisa").
- **Trade-off**: POL-01..POL-04 style theme criteria are suspended, not removed; their tests are gated by the flag.
- **Scope**: `polish` (theme), `src/app/theme*`, `src/screens/Settings.tsx`, `src/index.css`
- **Date**: 2026-12-10
- **Status**: active (temporary)

## Handoff

- **App**: all six features DONE and verified (foundation, engine, take-exam, results, study, polish). Extra decisions: AD-006 (subjects `general_knowledge`, `other_municipal_law` outside the Montenegro profile), AD-007 (dark theme disabled behind `DARK_THEME_ENABLED=false` in `src/app/themeFlag.ts`; POL theme criteria suspended; re-enable after fixing contrast).
- **Content pipeline**: C1 done (`exams/index.json`, 8 exams, PDFs git-ignored and only on this machine). C2 done (7 exams with key → `official`, 290 questions). C3 done (Pinheiro Preto Saúde, 30 `draft`, `answer_key: inferred`, two with low confidence: q12, q15). C5 partial: 20 generated computing drafts (`data/questions/generated-computing.json`). C4 (variations) NOT run. C6: `npm run validate` exit 0, 415 unit and 64 e2e tests green.
- **Bank**: 346 questions (289 official, 6 reviewed samples, 50 draft, 1 voided). Eligible vs PRD minimum: specific_knowledge 83/60, specific_law 46/40, portuguese 71/20, logical_reasoning 41/15, computing 6/15 (needs the maintainer to approve >= 9 of the 20 drafts in `/review`), municipal_law_montenegro 1/15 (blocked: needs the texts of Lei Orgânica, LC 2.635/1990, LC 6.228/2015, LC 7.533/2026).
- **PRD discrepancy**: only 8 of the 14 PRD exams exist in `exams/_raw` (Tapera, Redentora, Flores da Cunha, Gravataí, Venâncio Aires, GHC missing); Pinheiro Preto Saúde has no key.
- **Pending for the maintainer**: (1) approve drafts in the app and export decisions, then `npm run apply-reviews`; (2) spot-check explanations flagged "segundo o gabarito" or from memory (see the commit history of each import) and the 6 samples; (3) review SUS-norm questions mapped to `specific_law/federal_constitution` (Araquari) — consider a `sus_legislation` topic; (4) provide the Montenegro law texts; (5) decide whether to track `.claude/`, `.mcp.json`, `skills-lock.json`, `.playwright-mcp/` (locally excluded); (6) deploy/push/remote only with explicit go-ahead (AD-003, `vercel.json` exists).
- **Known gaps**: partial storage-unavailable fallback (POL-37); `exams/index.json` keys are camelCase (`questionCount`, `hasAnswerKey`) vs snake_case elsewhere.
- **Conventions in force**: commits title-only, English imperative, no trailer (CLAUDE.md beats check_commit.py); e2e on the `--mode e2e` fixture bank; unregister stale service workers in the Playwright MCP browser before checking.
- **Blockers**: none.
