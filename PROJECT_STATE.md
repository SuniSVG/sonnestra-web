# PROJECT_STATE: Sonnestra Artes 1.0
Updated: 2026-12-20. Read this first, then SESSION_CHECKPOINT.md.

## Status
- Artes chat: default provider is Gemini API with chain gemini-4-neon > gemini-4-heli > gemini-4-hydro > gemini-3.5-flash-lite > gemma-3-27b-it (v116). Set ARTES_CHAT_PROVIDER=gradio to return to Gemma 3 12B on HF Space. Persona "Artes 1.0 của SONNESTRA".
- Code changes are in web v114 and VPS worker v0.11.0 (see the two zips in outputs).

## Completed (evidence in SESSION_CHECKPOINT.md)
- Default Space, persona, gradio.live warning removed, systemParam diagnosis, job.ts artifact isolation, parallel worker (ARTES_MAX_INFLIGHT=4), token from shared HF key pool (D-006), no new env var.
- web: typecheck clean on Artes files; Artes tests PASSED (artes-chat, v2, v3).
- VPS: typecheck clean on artes-worker and lib/artes-chat.

## Open items
- NOT VERIFIED: Gemma Space endpoint and whether it has a system parameter (no access to huggingface.co from build env).
- NOT RUN: next build, Netlify, Supabase, live VPS, latency measurement.
- Chat presentation of the two zips was missing in the earlier turn; now presented.

## Next step
- Deploy web v114 and VPS v0.11.0. Open /api/artes-chat/health as admin, check systemParam.

## Blockers
- None in code. Need the user's deployment access to verify live behavior.
