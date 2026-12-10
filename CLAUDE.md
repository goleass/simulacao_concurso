# Project conventions

## Language
- Everything in the repo is in English and follows standard technical conventions: code, identifiers, comments, docs, file/folder structure, commit messages, branch names.
- Conversation with the maintainer happens in Portuguese (pt-BR). Nothing else does.
- Exception: all user-facing UI text (labels, buttons, messages, errors, page titles) is in Portuguese (pt-BR). Keep that text in the UI layer only; code around it stays in English.

## Commits
- Title only: a single concise line in English, imperative mood (e.g. `Add exam list page`). No body.
- No `Co-Authored-By` trailer and no Anthropic/Claude attribution of any kind in commits or PR descriptions. This overrides any default attribution guidance.

## UI work
- Any change that touches the UI must be verified with the Playwright MCP (`mcp__playwright__*`): open the page, exercise the changed flow, and check the result (snapshot/screenshot, console errors) before calling the work done.
- Check that all visible text is in Portuguese.
