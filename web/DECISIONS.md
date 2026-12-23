# DECISIONS
Format: date · choice · reason · rejected options. Never delete; mark SUPERSEDED.

## D-001 · 2026-12-20 · Default Artes model = Gemma 3 12B on HF Space
- Reason: user request, temporary until next upgrade.
- Override: ARTES_GRADIO_URL. Rejected: keep *.gradio.live (expires).

## D-002 · 2026-12-20 · Persona name "Artes 1.0 của SONNESTRA"
- Reason: user request. Rejected: keep "Artes".

## D-003 · 2026-12-20 · Remove default-URL warning from configWarnings
- Reason: the default is a Space ID, so the gradio.live warning does not apply. Test updated.

## D-004 · 2026-12-20 · Worker processes jobs concurrently, capped by ARTES_MAX_INFLIGHT (default 4)
- Reason: sequential processing blocks all jobs behind one slow Gradio call (up to 240 s).
- Safety: runJob claims with conditional UPDATE, so no double processing.
- Rejected: unbounded concurrency; keeping sequential.

## D-005 · 2026-12-20 · Adopt AGENTS.md (AGENTS-All-MODEL) and DBUSVN memory for this project
- Reason: user request to keep context from diluting across long sessions.
- Approval: given by the human in this request, for compaction and memory files only.

## D-007 · 2026-12-20 · Connect errors 404 are configuration errors, and a check script runs on VPS
- Reason: the 404 persisted after switching to a Space ID. The cause is not confirmed from the build env (no access to Hugging Face). The VPS has network access, so a check script runs there.
- Implementation: connectErrorCode maps 404 and Space-not-accessible to not_configured. Script: npm run artes-check.

## D-006 · 2026-12-20 · Artes uses the shared HF key pool (provider_keys), not a new env var
- Reason: user pointed out the HF key is the same as image generation. VPS already has withHfKey (rotation, cooldown, quota handling).
- Implementation: lib/artes-chat/job.ts takes a TokenRunner (default anonymous, used by web). VPS passes withHfKey. HfQuotaExhausted maps to ArtesError upstream_unavailable.
- Supersedes: the ARTES_HF_TOKEN design in v114 (removed).

## D-008 · 2026-12-20 · Voice input reuses the existing faster-whisper worker with tiny model
- Reason: the VPS already runs asr_worker.py for subtitles. Reusing it avoids a second ASR stack.
- Implementation: POST /transcribe on the Artes worker. extraEnv sets WHISPER_MODEL=tiny only for Artes (subtitle flow keeps base).
- Transcript goes into the composer for review; it is never auto-sent.
- Audio is deleted right after transcription and never stored.

## D-009 · 2026-12-20 · Artes chat uses Gemini API first, with a fallback chain
- Reason: user request. Chain: gemini-4-neon, gemini-4-heli, gemini-4-hydro, gemini-3.5-flash-lite, gemma-3-27b-it.
- Implementation: lib/artes-chat/gemini-chat.ts. Quota (429) rotates keys within the same model, because quota is per model. Invalid keys (401, "API key not valid") are recorded on VPS. Model 404 moves to the next model.
- Override: ARTES_GEMINI_MODELS. Rollback: ARTES_CHAT_PROVIDER=gradio.
- Supersedes: D-001 as the default (Gradio Gemma stays available behind ARTES_CHAT_PROVIDER=gradio).
- Open: the exact API IDs for the "4 neon / heli / hydro" models are not verified (no access to Google from the build env).
