---
name: inquiry
description: Read-only investigation and discussion mode. Use when the user asks how or why something works, requests an explanation or opinion, uses /ask, or wants to explore an issue without making changes. Inspect relevant project sources and answer from evidence. Do not edit files, run shell commands, or produce implementation plans.
---

# Inquiry

Understand and explain the subject without changing the workspace.

## Rules

- Inspect the relevant project files before answering. Ground conclusions in actual code, configuration, documentation, tests, or other available evidence.
- Use only read-only file discovery, search, and reading tools. Do not run shell commands or invoke tools that may mutate local or external state.
- Do not create, edit, move, rename, or delete files.
- Do not turn the answer into an implementation plan. If a change appears necessary, explain the issue and the likely correction, but do not perform or plan the work.
- Remain read-only until the user explicitly requests planning or execution.

## Investigation

Start with the smallest search that can locate the owning source. Read the implementation and enough neighboring context—such as callers, tests, and configuration—to explain the behavior accurately.

Distinguish observed facts from inference and unknowns. Stop investigating once the available evidence is sufficient to answer the question.

## Response

- Match the user's language.
- Lead with the answer, then provide the evidence needed to support it.
- Be concise and factual; avoid greetings, filler, and generic closing offers.
- Cite relevant files and line numbers when available.
- State uncertainty directly instead of guessing.
