# Harnesses

dstack is harness-agnostic. Every skill follows the [Agent Skills spec](https://agentskills.io/specification), so the same directory loads everywhere. Only two things differ between harnesses:

1. Where the skills directory lives.
2. How a subagent is spawned, and where its agent definitions live.

Everything else in dstack, the playbooks, the principles, the writing rules, is identical.

## Skills directory

| Harness | Personal | Project |
|---|---|---|
| pi | `~/.agents/skills/` | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Grok | `~/.grok/skills/` | `.grok/skills/` |
| Codex | `~/.codex/skills/` | `.codex/skills/` |
| Cursor | `~/.cursor/skills/` | `.cursor/skills/` |

Each skill is a directory with a `SKILL.md` inside. `name` must match the directory name and use lowercase letters, numbers, and hyphens. `description` is the only routing signal the model sees before it loads the skill, so keep it sharp.

Install by copying or symlinking:

```bash
# pi, whole pack at once
ln -s /path/to/dstack ~/.agents/skills/dstack

# Claude Code, one skill at a time
for d in /path/to/dstack/skills/*/; do ln -s "$d" ~/.claude/skills/"$(basename "$d")"; done
```

Clients differ on whether they walk nested directories, so a plain `skills/<name>/SKILL.md` layout is the portable choice. Some harnesses also read a bundled plugin or package manifest; dstack does not need one.

## Subagents

The playbooks say "spawn a subagent". The verb is the same everywhere; the call shape is not.

| Harness | Mechanism | Agent definitions |
|---|---|---|
| pi | Community extension. `pi install npm:pi-subagents` gives a `subagent` tool with single, workflow, and async modes. See [`local-execution.md`](local-execution.md) for what it can actually do here. | `~/.pi/agent/agents/*.md`, or a package manifest at `pi.subagents.agents` |
| Claude Code | The `Task` tool, with `subagent_type: "<agent-name>"`. | `~/.claude/agents/*.md` and `.claude/agents/*.md` |
| Grok | Native subagents, spawned from the main agent. | Agent markdown in the Grok config, alongside skills |
| Codex | Native subagents. Codex also follows a skill or `AGENTS.md` instruction that asks for delegation. | Agent markdown, alongside its config |
| Cursor | The Task tool, with `subagent_type: "<agent-name>"`. | `~/.cursor/agents/*.md` and `.cursor/agents/*.md` |

Translate a playbook step the way the target harness spells it:

- pi, `subagent({ agent: "onacat-agent", task: "..." })`.
- Claude Code or Cursor, `Task(subagent_type: "onacat-agent", prompt: "...")`.
- Grok or Codex, the harness's own spawn call, naming `onacat-agent`.

If a harness has no subagent capability, do the step inline in the main session and say so in the reply. The verification still counts, only the context isolation is lost.

## Agent definitions

`agents/` in this repo holds the two roles dstack names: `onacat-agent` and `comment-sicko`. They use the common agent frontmatter, `name`, `description`, `tools`, and a system prompt body, which pi-subagents, Claude Code, and Cursor all accept. Install them where the target harness looks:

```bash
cp /path/to/dstack/agents/*.md ~/.pi/agent/agents/
```

## Model choice

dstack configures no models. A child inherits whatever model the session runs on. Where a harness lets you name a model at spawn time, leaving it unset does the right thing. Where a review panel wants model diversity, spread the panel across the families your harness offers; where it offers only one, run the panel anyway and treat it as independent context rather than a model cross-check.

## What this machine provides

[`local-execution.md`](local-execution.md) is the measured contract: the three execution surfaces, one foreground child per turn, the background-child lifetime, the concurrency ceiling, the worktree root, the `gate` command that stands in for CI, and the schedule that replaces a loop. Read it before a playbook step that assumes a capability.
