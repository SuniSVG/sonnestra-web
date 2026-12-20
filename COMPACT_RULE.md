# Compaction rule (use with AGENTS.md section 4)

Chat context dilutes as it grows. Apply this rule in every long session.

## When to compact
- Session has about 40 or more user/assistant exchanges, OR
- replies start repeating earlier content, or forget a decision in DECISIONS.md, OR
- the user asks to continue after a long break.

## How to compact (the agent does this)
1. Write SESSION_CHECKPOINT.md (under 60 lines) with the 7 sections:
   Goal, State, Decisions, Files, Verify, Next, Open questions.
2. Update PROJECT_STATE.md (under 40 lines) and log new choices in DECISIONS.md.
3. Save durable facts with: node DBUSVN/scripts/memory-management/memory.js add <file> <title> "<body>"
4. Reply with a five-line recap and the checkpoint path.
5. The user starts a new chat and pastes SESSION_CHECKPOINT.md, or attaches it as a file.

## Start of a new session
- Read AGENTS.md, PROJECT_STATE.md, SESSION_CHECKPOINT.md, then search DBUSVN memory before debugging.
- The code and git history win over any note.

## Limits
- The chat UI does not compact automatically. The user or the agent must start the new chat.
- The agent cannot read the old chat once it is closed; only the checkpoint carries over.
