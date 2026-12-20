# Fix Playbook

Fast lookup for problems already solved in this project. Search this file by
the error text before debugging anything from scratch:

```powershell
Select-String -Path DBUSVN/memory/FIX_PLAYBOOK.md -Pattern "<error text or keyword>" -Context 0,8
```

Two prefixes:

- `FIX-###` — a bug or error, with the shortest known fix.
- `HOW-###` — a repeated operation that is not a bug (where to edit, which command).

Rules for writing entries:

- `symptom`: the literal error text or the user-visible problem, so grep matches.
- `cause`: one line, root cause only.
- `fix`: ordered, copy-pasteable steps. Shortest path that worked.
- `verify`: the command that proves the fix.
- Keep an entry under 15 lines. An entry seen twice becomes a rule in
  `LEARNED_RULES.md`; one that stops being true becomes `status: archived`.

## Entry template

### FIX-###: <symptom in one line>
- date: YYYY-MM-DD
- category: technical
- symptom: <error text / what the user saw>
- cause: <one line>
- fix: <ordered steps>
- files: <paths touched>
- verify: <command or log line that proves it>
- confidence: high

## Entries

None recorded yet.

### Artes artifact save failure hid training event
- date: 2026-12-20
- source: memory/FIX_PLAYBOOK.md
- confidence: memory/FIX_PLAYBOOK.md
- category: memory/FIX_PLAYBOOK.md
- status: active

job.ts wrapped saveArtifacts in try/catch so a failed artifact insert keeps the message complete and still pushes the train event. Verify: npx tsx run-artes.ts in web test harness.

### Artes Gradio 404 app config
- date: 2026-12-20
- source: memory/FIX_PLAYBOOK.md
- confidence: memory/FIX_PLAYBOOK.md
- category: memory/FIX_PLAYBOOK.md
- status: active

Symptom: Không kết nối được Gradio: Could not resolve app config (404). Cause: guessed hf.space host. Fix: use Space ID owner/space in ARTES_GRADIO_URL; @gradio/client resolves the host. Verify: health step params lists message and system_prompt.

### Artes composer keeps text after send
- date: 2026-12-20
- source: memory/FIX_PLAYBOOK.md
- confidence: memory/FIX_PLAYBOOK.md
- category: memory/FIX_PLAYBOOK.md
- status: active

Symptom: message appears in list but text stays in input. Cause: input cleared only after server returns. Fix (v116): clear immediately, restore and save draft on failure, draft per conversation in localStorage (lib/artes-chat/draft.ts). Verify: send, input empties at once; reload keeps draft.

### Artes check script top-level await
- date: 2026-12-20
- source: memory/FIX_PLAYBOOK.md
- confidence: memory/FIX_PLAYBOOK.md
- category: memory/FIX_PLAYBOOK.md
- status: active

Symptom: npm run artes-check fails in CJS project with top-level await error. Cause: await at module top level in scripts/artes-gradio-check.ts. Fix: wrap in async main(). Verify: tsc -p tsconfig.json shows no error in that file.
