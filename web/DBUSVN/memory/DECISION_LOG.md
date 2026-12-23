# Decision Log

Architectural and implementation decisions with rationale, date, and status.
Never silently overwrite a historical decision; mark it `superseded` and keep
the original entry.

## Header

- date: YYYY-MM-DD
- source: system-initialization
- confidence: high
- category: decision
- status: active

## Decisions

None recorded yet.

## Decision format

```
### D-###: <Title>
- date: YYYY-MM-DD
- source: <task or context>
- confidence: high|medium|low
- status: active|superseded|retired
- Decision: <what was decided>
- Why: <rationale>
- Revisit: <when to reconsider>
```

### Artes 1.0 temporary model
- date: 2026-12-20
- source: memory/DECISION_LOG.md
- confidence: memory/DECISION_LOG.md
- category: memory/DECISION_LOG.md
- status: active

Artes chat uses huggingface-projects/gemma-3-12b-it via Gradio. Default URL in config/artes-chat.ts; override with ARTES_GRADIO_URL. Persona name Artes 1.0 of SONNESTRA. Date 2026-12-20. Status active.

### Artes uses shared HF key pool
- date: 2026-12-20
- source: memory/DECISION_LOG.md
- confidence: memory/DECISION_LOG.md
- category: memory/DECISION_LOG.md
- status: active

Artes Gemma calls use withHfKey from VPS provider_keys pool (same as image/video). No ARTES_HF_TOKEN env var. Web runs anonymous. Date 2026-12-20. Status active. Supersedes the v114 ARTES_HF_TOKEN design.

### Artes 404 unresolved, check script added
- date: 2026-12-20
- source: memory/DECISION_LOG.md
- confidence: memory/DECISION_LOG.md
- category: memory/DECISION_LOG.md
- status: active

Space ID switch did not fix 404 app config. Likely stale ARTES_GRADIO_URL on VPS worker.env or old worker process. Not confirmed from build env. Added connectErrorCode (404 -> not_configured) and npm run artes-check on VPS. Date 2026-12-20. Status active.

### Artes voice input via faster-whisper tiny
- date: 2026-12-20
- source: memory/DECISION_LOG.md
- confidence: memory/DECISION_LOG.md
- category: memory/DECISION_LOG.md
- status: active

Mic button records via MediaRecorder, posts to /api/artes-chat/transcribe, forwarded to VPS POST /transcribe (ffmpeg to 16k mono WAV, faster-whisper tiny, reuses asr_worker.py). Text goes into composer, not auto-sent. Date 2026-12-20. Status active.
