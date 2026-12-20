# SESSION_CHECKPOINT · Sonnestra Artes 1.0 (2026-12-20)

## 1. Goal
Fix and optimize the Artes chat system. Temporarily use the HF Space huggingface-projects/gemma-3-12b-it with persona "Artes 1.0 của SONNESTRA". Keep everything else unchanged so the user can upgrade later. Adopt AGENTS.md and DBUSVN memory, and compact the chat when it grows long.

## 2. State
- DONE: web v114 (config, persona, gradio.ts, diagnose.ts, types-stage.ts, job.ts, tests/artes-chat-v3.test.ts, CHANGELOG-artes-chat-v114.md).
- DONE: VPS worker v0.11.0 (artes-worker/main.ts, config, lib/artes-chat copies, package.json 0.11.0, CHANGELOG-artes-worker-v0_11.md).
- DONE: AGENTS.md, DBUSVN memory installed, 2 records added.
- DONE: integrated into repos (web root has rules, DBUSVN, state; vps root has AGENTS.md). Zips rebuilt.
- BLOCKED: live verification (no access to huggingface.co, Netlify, Supabase, VPS).

## 3. Decisions
- Default Space is the HF Gemma URL; override with ARTES_GRADIO_URL.
- Persona name Artes 1.0; system prompt short for Gemma.
- Removed the *.gradio.live default warning.
- Worker runs up to ARTES_MAX_INFLIGHT=4 jobs in parallel; claim keeps it safe.
- HF token: shared provider_keys pool via withHfKey on VPS (D-006). ARTES_HF_TOKEN removed.
- Kept POST / endpoint for compatibility. Kept all other services unchanged.
- Full list: PROJECT_STATE.md and DECISIONS.md (D-001..D-005).

## 4. Files
- web/lib/artes-chat/persona.ts: Artes 1.0 persona.
- web/lib/artes-chat/gradio.ts: systemParam diagnosis; token passed per call (opts.token).
- web/lib/artes-chat/job.ts: artifact save isolated.
- web/config/artes-chat.ts: DEFAULT_GRADIO_URL=huggingface-projects/gemma-3-12b-it (Space ID, v115)
- vps/src/artes-worker/main.ts: MAX_INFLIGHT pool.
- vps/src/package.json: version 0.11.0.

## 5. Verify
- cd web-verify && npx tsc -p tsconfig.check.json      (exit 0 on Artes files)
- cd web-verify && npx tsx run-artes.ts                 ("ALL ARTES TESTS PASSED")
- cd vps-verify && npx tsc -p tsconfig.check.json       (exit 0)
- node DBUSVN/scripts/dbusvn-commands.js memory          (2 records)

## 6. Next
1. Deploy web v115 and VPS v0.11.1. On VPS: check ARTES_GRADIO_URL in worker.env, run npm run artes-check, send the output.
2. Open /api/artes-chat/health as admin. Confirm systemParam=true and the endpoint name.
3. Deploy VPS v0.11.0; watch log "tối đa 4 tin song song".

## 7. Open questions
- Does the Gemma Space expose a system parameter? (Answer from health check.)
- Keep ARTES_MAX_INFLIGHT=4 or lower if the Space rate-limits?
- Upgrade target model and date.

## Constraints
- Facts only. No secrets. Do not store HF tokens here.
- Verified: Artes tests and typecheck above. NOT VERIFIED: Space API, live deploy.
