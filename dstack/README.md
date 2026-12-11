# dstack

Rigorous engineering skills for coding agents. If you want to go fast, go deep first: dstack helps you write less, but higher-quality code.

dstack is a harness-agnostic fork of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan. It keeps the substance, the playbooks, the principles, the review standards, and drops the harness-specific packaging. Model configuration stays, in one portable file instead of a rule per harness. Every skill follows the [Agent Skills spec](https://agentskills.io/specification), so the same directory loads in pi, Claude Code, Grok, Codex, and Cursor.

## What it is

Sixty-one skills, twenty-two playbooks, and twenty-five principles, all as plain `SKILL.md` files.

- **Playbooks** are step lists inside `onacat-mode`: investigation, bug fix, perf issue, feature, refactoring, prototype, visual parity, eval, babysit, shipping, overnight runs, and more. They carry the method.
- **Principles** are one-rule skills, laziness protocol, model the domain, type system discipline, prove it works, test behavior not implementation. `onacat-mode` cites them by name, and so can you.
- **Skills** are the standing verbs: `how`, `why`, `architect`, `arena`, `swarm`, `interrogate`, `tdd`, `no-comments`, `unslop`, `reflect`, `correct`, and the rest.

The entry point is `onacat-mode`. It reads the request, matches a playbook, copies the playbook's steps into a todo list, and pulls in the other skills as each step needs them. `onacat-help` answers "which skill fits this?".

## What changed from pstack

- Renamed the package: `pstack` to `dstack`. The persona names, `onacat-mode`, `onacat-help`, and `onacat-agent`, carry over unchanged.
- Removed the Grok Bot and Cursor packaging: the plugin manifests, the marketplace entries, `make-bot-ui`, and the Slack automation pack.
- Rewrote the model setup. dstack keeps one settings file, [`dstack-models.md`](dstack-models.md), written by [`setup-dstack`](skills/setup-dstack/SKILL.md), with one line per role and a reasoning budget on top. No model slug is hardcoded: a role the file leaves out, or sets to `inherit-parent` or `auto`, runs on the session model.
- Rewrote every harness-specific reference. Delegation now says "use your harness's subagent mechanism", with the call shape per harness in [`skills/onacat-mode/references/harnesses.md`](skills/onacat-mode/references/harnesses.md).
- Frontmatter is cut to the portable fields: `name`, `description`, and `license`.
- Dropped the Cursor-only routing fields (`paths`, `icon`, `color`), the Claude Code adapter doc, and the generated harness trees. Every harness difference lives in one file instead of one adapter per harness.

## Install

Copy or symlink the `skills/` directory where your harness looks.

| Harness | Skills directory |
|---|---|
| pi | `~/.agents/skills/` |
| Claude Code | `~/.claude/skills/` |
| Grok | `~/.grok/skills/` |
| Codex | `~/.codex/skills/` |
| Cursor | `~/.cursor/skills/` or `.cursor/skills/` |

Every harness's skills directory, Cursor's included, and its project-scoped path are in [harnesses.md](skills/onacat-mode/references/harnesses.md).

Whole pack at once, keeping the guide and agent definitions reachable:

```bash
ln -s "$PWD" ~/.agents/skills/dstack
```

Per skill, if your harness does not walk nested directories:

```bash
for d in skills/*/; do ln -s "$PWD/$d" ~/.agents/skills/"$(basename "$d")"; done
```

Agent definitions for the subagent extension (pi):

```bash
cp agents/*.md ~/.pi/agent/agents/
```

`package.json` also carries a pi manifest, so `pi install ./path/to/dstack` works too. See [harnesses.md](skills/onacat-mode/references/harnesses.md) for the per-harness subagent call shape.

## Use it

Start every non-trivial task with the mode:

```text
/onacat-mode this pr has a subtle bug where the scroll drifts every 750ms even when idle. repro first, then fix and verify.
```

`onacat-mode` matches a playbook and runs the work. For anything else, name the skill directly, `how`, `why`, `architect`, `tdd`, `no-comments`, `reflect`. When you are unsure, ask:

```text
/onacat-help which skill should I use to review this branch?
```

## Guide

`docs/guide/` walks through a first task, from install and prompting to verification and overnight runs. Start at [`docs/guide/README.md`](docs/guide/README.md).

## Layout

```text
skills/onacat-mode/       the router: playbooks/, references/, scripts/
skills/onacat-help/       the question router
skills/<name>/SKILL.md    the standing verbs
skills/principle-*/       the twenty-five principles
agents/                   onacat-agent, comment-sicko, for the subagent extension
docs/guide/               the guide
```

## Credits and license

Forked from pstack by Lauren Tan. MIT, see [LICENSE](LICENSE).
