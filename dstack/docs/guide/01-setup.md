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

Every harness's skills directory, Cursor's included, and its project-scoped path are in [harnesses.md](../../skills/onacat-mode/references/harnesses.md).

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

## Pick your models

Run [`/setup-dstack`](../../skills/setup-dstack/SKILL.md). It detects the models you can pass to a subagent in this session, asks for a reasoning budget, shows you each role, and writes the settings file: `~/.agents/dstack-models.md`, or the path your harness reads instead.

The budget sets the reasoning effort each role runs at. `unlimited` lifts every role to its highest tier, up to `max`, as far as the model you have allows. `large` runs at `xhigh`, `medium` at `high`, and `small` at `medium`, and each one below `large` spends fewer tokens. The `auto` default pins nothing and lets every role inherit the session model.

You only override what you care about. A role with no line in the settings file keeps the skill's default. To restore a default, delete that role's line. A rerun of `/setup-dstack` keeps any role whose model differs from the default. When a default changes, a line written before the change still pins the old default until you run `/setup-dstack` again. That run replaces the old defaults it recognizes, tells you which, and keeps your other choices. To drop a pin it does not recognize, delete that role's line or the file first.

Set a role to `inherit-parent` or `auto` and no model is passed for it, so the subagent inherits the parent chat model. Both values mean the same thing, and neither is a model slug. For a panel role the value is a list, and one subagent runs per entry, so the list length sets the panel size. Setup also writes the default for every `/swarm` worker, unless a race names a model for each arm.

Your harness's path for the settings file, and the call shape for its subagents, are in [harnesses.md](../../skills/onacat-mode/references/harnesses.md). [local-execution.md](../../skills/onacat-mode/references/local-execution.md) covers what this machine can actually do.

## Accept the verification offers, or don't

`/onacat-help` checks whether your project has a way to prove app behavior, either a `verify-*` skill or an existing harness. If it finds neither, it mentions [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md).

Run it and it writes `.agents/skills/verify-<app>/`, a project-local skill that teaches agents to drive your app the way a user does. It proves the skill works once before handing it over. [Verify and ship](./06-verify-and-ship.md) covers it in depth.

If you're new to dstack, do this. An agent that can check its own work keeps going until the check passes. An agent that can't hands every result back to you to check by hand. Of everything in this guide, the verification skill pays off the most.

Then dstack offers once to generate a formal verification skill with [`/create-formal-verification-skill`](../../skills/create-formal-verification-skill/SKILL.md), unless the project already has one. Tests check the cases someone thought to write. A formal verification skill checks one key property of your code, such as "a job never runs twice at once", in every case within a stated scope. Say yes when your code has concurrency, retries, a state machine, or a parser, where a bug is costly and tests rarely reach the case that breaks. Otherwise say no, and run it later if that changes. [Verify and ship](./06-verify-and-ship.md#prove-a-property-with-a-formal-verification-skill) covers it.

After setup, start a new chat. The settings file applies to new sessions.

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

Watch the todo list. Its first items are the matched playbook's steps copied in, the Feature playbook for this prompt.

From here you can type normal follow-ups. How the mode stays on depends on the harness. In pi, a skill loads on demand: the model pulls it in when the task matches, or you force it with `/skill:onacat-mode`. Another harness loads it from its own slash command. The move that works everywhere is to open a fresh task with `/onacat-mode`, or the harness equivalent, and state the goal.

Next: [Route work through `/onacat-mode`](./02-onacat-mode.md).
