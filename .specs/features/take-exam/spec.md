# Take Exam Specification

**Approved**: 2026-12-09 - user: "aprovado, deixe tudo para eu rodar em uma nova sessão zerada de contexto"

## Problem Statement

She needs to sit a mock exam on her phone that behaves like the real FUNDATEC test: the profile's 40 questions in subject order, a countdown, free navigation, flags and a grid, and a final confirmation. Closing the app mid-exam must lose nothing. This feature also defines the on-device database every later feature writes to, and the Home screen that starts every mode.

## Goals

- [ ] A full exam can be started, answered, left, resumed and finished on a 360–430 px phone with no lost answer.
- [ ] A mini exam of 10 or 20 questions can be started and finished the same way, without a timer.
- [ ] The Dexie schema for `attempts`, `stats`, `reviews` and `settings` exists, so `results`, `study` and `polish` add logic only.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Result screen content, per-question review, `stats` updates, mistakes notebook | Owned by `results` (AD-002); this feature only routes to the Result screen |
| Practice, "Refazer erros", Performance, Draft review screens | Owned by `results` and `study`; Home routes to a placeholder until they exist |
| Settings screen, theme, backup, update prompt | Owned by `polish`; this feature only reads and writes `settings.font_size` |
| Question selection, shuffling and scoring rules | Owned by `engine`; this feature calls `assemble` and `score` |
| Pausing the countdown | The real exam has no pause; the PRD computes time from the start time |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Starting a new attempt while one is in progress | Only one attempt in progress at a time; starting another asks for confirmation and deletes the current attempt, leaving history and `stats` untouched | User chose "Uma por vez, confirma" | y - user 2026-12-09 |
| Mini exam size | She chooses 10 or 20 questions; subjects in proportion to points (engine rule) | PRD F3; user chose proportion by points | y - user 2026-12-09 |
| Exam duration | `profile.duration_min` (210 for Montenegro) | PRD; profile-driven | y - user 2026-12-09 |
| Tapping the already-selected option | Clears the response (question becomes blank) | The real answer sheet cannot be undone, but a phone mis-tap must be recoverable | y - defaults approved with the spec 2026-12-09 |
| Countdown display format | `H:MM:SS` (e.g. "3:29:59") | Matches a 3h30 exam | y - defaults approved with the spec 2026-12-09 |
| Font size steps | 5 steps: 14, 16, 18, 20, 22 px; default 16; stored in `settings.font_size` | Simple, bounded | y - defaults approved with the spec 2026-12-09 |
| Last grade on Home | Total points of the most recent finished `full` attempt, shown as "52,25 de 80" with its status | PRD F1 "última nota" | y - defaults approved with the spec 2026-12-09 |
| Weakest subject on Home | Subject with the lowest correct percentage across all items of finished attempts (any mode); ties broken by profile order; needs at least one finished attempt | PRD F1 "matéria mais fraca"; stats per question belong to `results` | y - defaults approved with the spec 2026-12-09 |
| Attempt with zero eligible questions | No attempt is created; Home shows an error | Nothing to answer | y - defaults approved with the spec 2026-12-09 |
| Swipe threshold | Horizontal swipe of at least 60 px, mostly horizontal | Avoids triggering on scroll | y - defaults approved with the spec 2026-12-09 |
| Dexie database name and version | `simulado`, version 1 | First schema | y - defaults approved with the spec 2026-12-09 |
| `settings` storage | One row with key `app`: `active_profile_id`, `theme` (`system`/`light`/`dark`), `font_size`, `official_only` | AD-001 names; `polish` adds the screen | y - defaults approved with the spec 2026-12-09 |
| Result stored at finish | Finishing calls `score` and stores `result`, `finished_at` and `remaining_s` on the attempt, then routes to `/result/:id` | `results` renders it and extends this same finish step so the result and the stats changes are written in one transaction (RES-30); this feature writes no stats | y - defaults approved with the spec 2026-12-09 |

**Implicit-requirement sweep**

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | Font size bounded to 14–22 px (EXAM-24); mini size only 10 or 20 (EXAM-26) |
| Failure / partial-failure states | A failed write shows an error and keeps the screen usable (EXAM-31) |
| Idempotency / retry / duplicate handling | Finishing twice (button and expiry together) stores one result (EXAM-21) |
| Auth boundaries & rate limits | N/A because the app has one local user and no server |
| Concurrency / ordering | Single in-progress attempt (EXAM-06, EXAM-07); two tabs of the same PWA are N/A because the target is one phone app window |
| Data lifecycle / expiry | Discarded attempt is deleted (EXAM-07); deleting history belongs to `polish` |
| Observability | N/A because there is no backend; errors surface in the UI |
| External-dependency failure | N/A because the app runs offline with bundled data |
| State-transition integrity | An attempt goes in progress → finished only; a finished attempt never reopens for answering (EXAM-22) |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: On-device database ⭐ MVP

**User Story**: As the app, I want one Dexie schema with every table so that answers, results, statistics, review decisions and settings live on her phone.

**Why P1**: Every screen and later feature reads or writes it.

**Acceptance Criteria**:

1. The system SHALL open an IndexedDB database named `simulado` with tables `attempts` (key `id`), `stats` (key `question_id`), `reviews` (key `question_id`) and `settings` (key `key`), with the fields named in AD-001. (EXAM-01)
2. The system SHALL store each attempt with `id`, `profile_id`, `mode` (`full` or `mini` here), `started_at`, `finished_at` (null while in progress), `remaining_s`, `items[]` (`question_id`, `option_order`, `response` as a displayed index or null, `flagged`), `current_index`, `warnings[]` and `result` (null while in progress). (EXAM-02)
3. WHEN the database is opened for the first time THEN the system SHALL create the `settings` row `app` with `active_profile_id` "montenegro-2026-nutritionist", `theme` "system", `font_size` 16 and `official_only` false. (EXAM-03)
4. The system SHALL store an item's `response` as the original option index (the index into the question's `options`), not the displayed position: with `option_order` [2, 0, 3, 1], tapping the option shown fourth stores `options` index 1, and `score` counts it against `answer` 1. (EXAM-49)

**Independent Test**: Open the app in a fresh browser profile and inspect IndexedDB: four tables and the default settings row exist.

---

### P1: Home ⭐ MVP

**User Story**: As the candidate, I want a home screen showing where I stand and how to start studying so that I start a session in one tap.

**Why P1**: Entry point for every mode.

**Acceptance Criteria**:

1. WHEN she opens the app THEN the system SHALL show the active profile name (e.g. "Montenegro/RS 2026 — Nutricionista") and the buttons "Simulado completo", "Mini-simulado", "Treino" and "Refazer erros", plus links "Desempenho" and "Revisão de rascunhos". (EXAM-04)
2. WHILE an attempt is in progress the system SHALL show a "Continuar simulado" card above the mode buttons with the attempt's mode, answered count ("12 de 40 respondidas") and, for `full`, the remaining time. (EXAM-05)
3. WHEN she taps "Continuar simulado" THEN the system SHALL open the in-progress attempt at its saved `current_index`. (EXAM-08)
4. WHILE no `full` attempt has been finished the system SHALL show "Nenhum simulado completo ainda" in place of the last grade. (EXAM-09)
5. WHEN at least one `full` attempt is finished THEN the system SHALL show the latest one's total as "<pontos> de 80" with comma decimals and its status "Aprovada" or "Eliminada". (EXAM-10)
6. WHILE no attempt has been finished the system SHALL show "Sem dados ainda" in place of the weakest subject. (EXAM-11)
7. WHEN at least one attempt is finished THEN the system SHALL show as weakest subject the profile subject with the lowest correct percentage over all items of finished attempts, ties broken by profile order. (EXAM-12)
8. WHEN she taps "Treino", "Refazer erros", "Desempenho" or "Revisão de rascunhos" before the owning feature exists THEN the system SHALL open a screen reading "Em breve". (EXAM-13)

**Independent Test**: Fresh install shows both empty states; after finishing one full exam, Home shows its grade and a weakest subject.

---

### P1: Single in-progress attempt ⭐ MVP

**User Story**: As the candidate, I want the app to stop me from silently losing an exam in progress so that starting something new is always deliberate.

**Why P1**: User decision; protects her work.

**Acceptance Criteria**:

1. WHILE an attempt is in progress, WHEN she taps "Simulado completo" or "Mini-simulado" THEN the system SHALL show the dialog "Você tem um simulado em andamento. Começar outro vai descartá-lo." with buttons "Descartar e começar" and "Cancelar". (EXAM-06)
2. WHEN she taps "Descartar e começar" THEN the system SHALL delete the in-progress attempt, leave `stats` and finished attempts unchanged, and start the chosen mode. (EXAM-07)
3. WHEN she taps "Cancelar" THEN the system SHALL close the dialog and keep the in-progress attempt unchanged. (EXAM-14)
4. The system SHALL expose the in-progress check and discard as one function that later modes (practice, mistakes) call before starting. (EXAM-15)

**Independent Test**: Start a mini exam, answer one question, go Home, tap "Simulado completo", cancel (mini still resumable), repeat and confirm (mini gone, full exam starts).

---

### P1: Full exam ⭐ MVP

**User Story**: As the candidate, I want to sit the full 40-question exam with a countdown so that I practise under real conditions.

**Why P1**: Core of the product (PRD F2).

**Acceptance Criteria**:

1. WHEN she starts "Simulado completo" THEN the system SHALL create a `full` attempt from `assemble` for the active profile, save it before showing the first question, and open question 1. (EXAM-16)
2. IF `assemble` returns shortage warnings THEN the system SHALL show each one (e.g. "Faltam 3 questões de Legislação Municipal") on a notice before question 1, with a button "Começar" that opens question 1. (EXAM-17)
3. IF `assemble` returns zero questions THEN the system SHALL create no attempt and show "Não há questões disponíveis para este perfil." on Home. (EXAM-18)
4. WHILE a `full` attempt is in progress the question screen SHALL show a fixed top bar with the countdown `H:MM:SS`, the position "<n> de <total>" and the current subject name. (EXAM-19)
5. The system SHALL compute the countdown as `duration_min × 60 − (now − started_at)` seconds, so time keeps running while the app is closed. (EXAM-20)
6. WHEN the countdown reaches 0 THEN the system SHALL finish the attempt exactly once, store its result, and open the Result screen. (EXAM-21)
7. IF she reopens the app after the countdown of the in-progress `full` attempt has passed 0 THEN the system SHALL finish that attempt with `remaining_s` 0 and open the Result screen. (EXAM-23)
8. IF a route to a finished attempt's question screen is opened THEN the system SHALL open its Result screen instead of allowing answers. (EXAM-22)

**Independent Test**: Start a full exam with the device clock moved forward past 3h30 after start; reopening lands on the Result screen.

---

### P1: Question screen ⭐ MVP

**User Story**: As the candidate, I want to read, answer, flag and move between questions comfortably with one hand so that the phone feels like the paper exam.

**Why P1**: Every exam mode uses it.

**Acceptance Criteria**:

1. The system SHALL show the stem rendered as Markdown and the options as cards labelled "A" to "E" in the attempt's `option_order`. (EXAM-25)
2. WHERE the question has a `passage_id` the system SHALL show the passage above the stem, collapsed behind a "Mostrar texto" control that toggles to "Ocultar texto". (EXAM-27)
3. WHERE the question has an `image` the system SHALL show the image between stem and options. (EXAM-28)
4. WHEN she taps an option THEN the system SHALL mark it selected and write the `response` to the attempt in IndexedDB before the next tap is accepted. (EXAM-29)
5. WHEN she taps the already-selected option THEN the system SHALL clear the `response` and save it as null. (EXAM-30)
6. IF writing to IndexedDB fails THEN the system SHALL show "Não foi possível salvar sua resposta. Tente de novo." and leave the previous saved response displayed. (EXAM-31)
7. WHEN she taps "Próxima" or swipes left THEN the system SHALL show the next question and save `current_index`; on the last question "Próxima" SHALL open the grid. (EXAM-32)
8. WHEN she taps "Anterior" or swipes right THEN the system SHALL show the previous question and save `current_index`; on question 1 "Anterior" SHALL be disabled. (EXAM-33)
9. WHEN she taps "Marcar" THEN the system SHALL set `flagged` true, save it, and relabel the button "Desmarcar"; tapping "Desmarcar" SHALL set it false. (EXAM-34)
10. WHEN she taps "Grade" in the top bar THEN the system SHALL open the grid. (EXAM-35)
11. WHEN she taps "A+" or "A−" THEN the system SHALL raise or lower the stem, passage and option font one step within 14–22 px and save `settings.font_size`. (EXAM-24)
12. The system SHALL give every tappable control a touch area of at least 48 × 48 px. (EXAM-36)
13. The system SHALL lay out the question screen without horizontal scrolling at viewport widths 360 px and 430 px. (EXAM-37)
14. WHEN the phone's back button is used on a question screen THEN the system SHALL return to Home and keep the attempt in progress. (EXAM-38)

**Independent Test**: Answer, clear, flag and swipe through a mini exam at 360 px; reload after each action and see the same state.

---

### P1: Grid and finishing ⭐ MVP

**User Story**: As the candidate, I want an overview of all questions and a guarded finish so that I see what is blank and never finish by accident.

**Why P1**: PRD F2 grid and confirmation.

**Acceptance Criteria**:

1. The grid SHALL show one square per item, grouped under each subject name in profile order, numbered by position, each in one of three distinct states: answered, blank, flagged (flagged shown over answered or blank). (EXAM-39)
2. WHEN she taps a square THEN the system SHALL open that question. (EXAM-40)
3. WHEN she taps "Finalizar" THEN the system SHALL show "Finalizar o simulado? Você deixou <n> questões em branco." (or "Finalizar o simulado? Todas as questões foram respondidas." when n is 0) with buttons "Finalizar" and "Voltar". (EXAM-41)
4. WHEN she confirms "Finalizar" THEN the system SHALL score the attempt with `score`, store `result`, `finished_at` and `remaining_s`, and open the Result screen at `/result/:id`. (EXAM-42)
5. WHEN she taps "Voltar" in the dialog THEN the system SHALL close it and keep the attempt in progress. (EXAM-43)
6. WHEN exactly one question is blank THEN the dialog SHALL read "Finalizar o simulado? Você deixou 1 questão em branco." (singular), and for any other n above 0 it SHALL read "<n> questões" as in EXAM-41. (EXAM-50)

**Independent Test**: Leave 3 questions blank, open the grid, tap "Finalizar": the dialog says 3; confirm lands on the Result route.

---

### P1: Resume ⭐ MVP

**User Story**: As the candidate, I want to close the app mid-exam and come back to exactly where I was so that interruptions cost nothing.

**Why P1**: PRD acceptance criterion.

**Acceptance Criteria**:

1. WHEN she reopens the app and resumes THEN the system SHALL show the same question order, the same option order per question, the same responses and flags, and the question at `current_index`. (EXAM-44)
2. WHEN she resumes a `full` attempt THEN the system SHALL show the countdown recomputed from `started_at`. (EXAM-45)

**Independent Test**: Answer 5 questions, close the tab, reopen, tap "Continuar simulado": same question, answers, option letters, and time minus the gap.

---

### P1: Mini exam ⭐ MVP

**User Story**: As the candidate, I want a 10- or 20-question exam without a timer so that I can practise in short gaps.

**Why P1**: PRD F3.

**Acceptance Criteria**:

1. WHEN she taps "Mini-simulado" THEN the system SHALL ask "Quantas questões?" with the options "10 questões" and "20 questões". (EXAM-26)
2. WHEN she picks a size THEN the system SHALL create a `mini` attempt from `assemble` with that size and open question 1, applying EXAM-17 and EXAM-18 to its warnings. (EXAM-46)
3. WHILE a `mini` attempt is in progress the top bar SHALL show "<n> de <total>" and the subject and no countdown. (EXAM-47)
4. WHEN she confirms "Finalizar" on a mini exam THEN the system SHALL store its result and open the Result screen, as in EXAM-42. (EXAM-48)

**Independent Test**: Start a 10-question mini exam, answer all, finish; no countdown appears at any point.

---

## Edge Cases

- IF the bank has fewer eligible questions than the profile asks THEN the system SHALL build the exam with what exists and show the warnings (EXAM-17).
- IF the timer and "Finalizar" fire at the same moment THEN the system SHALL store one result (EXAM-21).
- WHEN the question has 4 options THEN the system SHALL label them "A" to "D" (EXAM-25).
- IF the profile has zero eligible questions THEN no attempt is created (EXAM-18).
- WHEN a finished attempt's question route is opened THEN the Result screen opens (EXAM-22).

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| EXAM-01 | P1: On-device database | Tasks | Verified |
| EXAM-02 | P1: On-device database | Tasks | Verified |
| EXAM-03 | P1: On-device database | Tasks | Verified |
| EXAM-04 | P1: Home | Tasks | Verified |
| EXAM-05 | P1: Home | Tasks | Verified |
| EXAM-06 | P1: Single in-progress attempt | Tasks | Verified |
| EXAM-07 | P1: Single in-progress attempt | Tasks | Verified |
| EXAM-08 | P1: Home | Tasks | Verified |
| EXAM-09 | P1: Home | Tasks | Verified |
| EXAM-10 | P1: Home | Tasks | Verified |
| EXAM-11 | P1: Home | Tasks | Verified |
| EXAM-12 | P1: Home | Tasks | Verified |
| EXAM-13 | P1: Home | Tasks | Verified |
| EXAM-14 | P1: Single in-progress attempt | Tasks | Verified |
| EXAM-15 | P1: Single in-progress attempt | Tasks | Verified |
| EXAM-16 | P1: Full exam | Tasks | Verified |
| EXAM-17 | P1: Full exam | Tasks | Verified |
| EXAM-18 | P1: Full exam | Tasks | Verified |
| EXAM-19 | P1: Full exam | Tasks | Verified |
| EXAM-20 | P1: Full exam | Tasks | Verified |
| EXAM-21 | P1: Full exam | Tasks | Verified |
| EXAM-22 | P1: Full exam | Tasks | Verified |
| EXAM-23 | P1: Full exam | Tasks | Verified |
| EXAM-24 | P1: Question screen | Tasks | Verified |
| EXAM-25 | P1: Question screen | Tasks | Verified |
| EXAM-26 | P1: Mini exam | Tasks | Verified |
| EXAM-27 | P1: Question screen | Tasks | Verified |
| EXAM-28 | P1: Question screen | Tasks | Verified |
| EXAM-29 | P1: Question screen | Tasks | Verified |
| EXAM-30 | P1: Question screen | Tasks | Verified |
| EXAM-31 | P1: Question screen | Tasks | Verified |
| EXAM-32 | P1: Question screen | Tasks | Verified |
| EXAM-33 | P1: Question screen | Tasks | Verified |
| EXAM-34 | P1: Question screen | Tasks | Verified |
| EXAM-35 | P1: Question screen | Tasks | Verified |
| EXAM-36 | P1: Question screen | Tasks | Verified |
| EXAM-37 | P1: Question screen | Tasks | Verified |
| EXAM-38 | P1: Question screen | Tasks | Verified |
| EXAM-39 | P1: Grid and finishing | Tasks | Verified |
| EXAM-40 | P1: Grid and finishing | Tasks | Verified |
| EXAM-41 | P1: Grid and finishing | Tasks | Verified |
| EXAM-42 | P1: Grid and finishing | Tasks | Verified |
| EXAM-43 | P1: Grid and finishing | Tasks | Verified |
| EXAM-44 | P1: Resume | Tasks | Verified |
| EXAM-45 | P1: Resume | Tasks | Verified |
| EXAM-46 | P1: Mini exam | Tasks | Verified |
| EXAM-47 | P1: Mini exam | Tasks | Verified |
| EXAM-48 | P1: Mini exam | Tasks | Verified |
| EXAM-49 | P1: On-device database | Tasks | Verified |
| EXAM-50 | P1: Grid and finishing | Tasks | Verified |

**Coverage:** 48 total, 0 mapped to tasks, 48 unmapped ⚠️ (tasks not written yet)

---

## Sources

- `docs/PRD — App de Simulados para Concurso de Nutricionista.md` - F1, F2, F3, "Experiência no celular", "Comportamentos", acceptance criteria on resume
- `.specs/STATE.md` AD-001 (names), AD-002 (ownership)
- No design captures: screens are specified by outcomes; layout is the builder's call within 360–430 px.

---

## Success Criteria

- [ ] A 40-question full exam can be finished on a 360 px phone with every answer persisted across a reload.
- [ ] Closing and reopening mid-exam restores question, answers, option order and correct remaining time.
- [ ] Zero lost answers when the app is killed between taps.
