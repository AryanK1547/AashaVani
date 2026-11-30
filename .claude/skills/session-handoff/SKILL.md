---
name: session-handoff
description: Write or read the AshaVaani session log in docs/HANDOFF.md (done, pending, decisions, file paths). Use when the user says handoff, wrap up or end session, or asks where we left off.
---

# Session handoff

The log is `docs/HANDOFF.md`, newest entry on top.

**Resuming:** read the top entry, check its claims against the files, and say where things stand.

**Ending a session:** add an entry under the title, leaving older entries unchanged.

```markdown
## YYYY-MM-DD - one-line summary

**Done:** what changed, and how it was verified (say "not verified" where true)
**Pending:** next steps, most important first
**Decisions:** what was chosen and why
**Files:** paths touched
```

Record only what happened in the session. Leave out API keys and real beneficiary data.
