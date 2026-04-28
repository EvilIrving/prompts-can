---
name: summarize-session
description: Summarize the current agent conversation into a narrative session summary for context continuity across sessions.
disable-model-invocation: true
allowed-tools: Read
---

# Session Summary

Generate a narrative summary of the current conversation that preserves enough context for a future session to pick up where this one left off.

## Principles

1. Write a **continuous narrative**, not a template with sections. Decisions, reasoning, tradeoffs, and concrete actions (file paths, commands, config changes) should be woven together in causal/chronological order.
2. **Start with one sentence** stating what was accomplished and the current state.
3. Keep only what matters for resuming work. Drop exploratory tangents, dead ends, and routine operations that led nowhere unless they informed a later decision.
4. Preserve specifics: exact file paths, function names, flag values, error messages, version numbers. Vague summaries are useless for context recovery.
5. Embed technical details (libraries, APIs, patterns) naturally in the narrative—no separate "Technical Context" section.
6. Be concise. Density over length. One tight paragraph beats five sparse sections.
7. Use the same language as the conversation.
8. Do not invent anything. Do not include filler. Do not speculate on next steps.

## Scope

Summarize only the current conversation context. Do not read unrelated files. Do not modify files. Return summary only.