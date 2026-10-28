# Install dstack

In this page you install dstack and run your first task. Installation is copying one directory. There is nothing to configure.

## Install

dstack is a plain Agent Skills pack. Every skill is a `SKILL.md` file, so the same directory loads in any harness that reads the [Agent Skills spec](https://agentskills.io/specification).

| Harness | Skills directory |
|---|---|
| pi | `~/.agents/skills/` or a pi package |
| Claude Code | `~/.claude/skills/` or `.claude/skills/` |
| Grok | `~/.grok/skills/` or `.grok/skills/` |
| Codex | `~/.codex/skills/` or `.codex/skills/` |
| Cursor | `~/.cursor/skills/` or `.cursor/skills/` |

Whole pack at once, keeping this guide reachable:

```bash
git clone https://github.com/<you>/dstack ~/code/dstack
ln -s ~/code/dstack ~/.agents/skills/dstack
```

Per skill, if your harness does not walk nested directories:

```bash
for d in skills/*/; do ln -s "$PWD/$d" ~/.agents/skills/"$(basename "$d")"; done
```

Agent definitions, where your harness takes them:

```bash
cp agents/*.md ~/.pi/agent/agents/
```

There is no setup skill and no model rule. dstack ships no per-role model configuration: a subagent inherits the session model. See [harnesses.md](../../skills/onacat-mode/references/harnesses.md) for the per-harness subagent call shape and [local-execution.md](../../skills/onacat-mode/references/local-execution.md) for what this machine can actually do.

## Accept the verification offers, or don't

`/onacat-help` checks whether your project has a way to prove app behavior, either a `verify-*` skill or an existing harness. If it finds neither, it mentions [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md).

Run it and it writes `.agents/skills/verify-<app>/`, a project-local skill that teaches agents to drive your app the way a user does. It proves the skill works once before handing it over. [Verify and ship](./06-verify-and-ship.md) covers it in depth.

If you're new to dstack, do this. An agent that can check its own work keeps going until the check passes. An agent that can't hands every result back to you to check by hand. Of everything in this guide, the verification skill pays off the most.

## Keep the cost in check

dstack spends extra tokens on subagents and review panels. That's the price of the rigor. To spend fewer:

- Shorten a panel list. Each entry runs one subagent.
- Run a child on a cheaper model where your harness lets you name one.
- Save `/onacat-mode` for work that needs rigor. A small, obvious edit doesn't.

## Run your first task

Pick something real but small, and describe it the way you'd describe it to a colleague:

```text
/onacat-mode add a --json flag to this command. text output stays byte-identical. verify both.
```

Watch the todo list. Its first items are the matched playbook's steps copied in, the Feature playbook for this prompt. If `/onacat-mode` skips a step, the step stays in the list with `skip: <reason>`, so you can see what it chose not to do.

From here you can type normal follow-ups. How the mode stays on depends on the harness. In pi, a skill loads on demand: the model pulls it in when the task matches, or you force it with `/skill:onacat-mode`. Another harness loads it from its own slash command. The move that works everywhere is to open a fresh task with `/onacat-mode`, or the harness equivalent, and state the goal.

Next: [Route work through `/onacat-mode`](./02-onacat-mode.md).
