---
name: dstack
description: "Rigorous engineering skill pack for coding agents. Provides onacat-mode, 22 playbooks, 25 principles, and 61 engineering skills for architecture, TDD, code review, formal verification, and statecharts."
---

# dstack

Rigorous engineering skills for coding agents. If you want to go fast, go deep first: dstack helps you write less, but higher-quality code.

## Main Entrypoint

The primary entry point is [`onacat-mode`](./skills/onacat-mode/SKILL.md). It reads your request, matches a playbook, copies the playbook's steps into a task list, and pulls in the other skills as each step needs them.

For guidance on which skill or playbook fits your task, use [`onacat-help`](./skills/onacat-help/SKILL.md).

## Core Skills & Principles

- **Playbooks** (`skills/onacat-mode/playbooks/`): investigation, bug fix, perf issue, feature, refactoring, prototype, visual parity, eval, babysit, shipping, overnight runs.
- **Principles** (`skills/principle-*/`): laziness protocol, model the domain, type system discipline, prove it works, test behavior not implementation.
- **Key Skills** (`skills/*/`): `how`, `why`, `architect`, `arena`, `swarm`, `interrogate`, `tdd`, `no-comments`, `unslop`, `reflect`, `correct`, `technical-writing`, `statechart`, `reframe`, `ketchup`, `ketchup-video`, `create-formal-verification-skill`, `maintain-formal-verification-skill`, `setup-dstack`, `seamless-blend`, `seamless-clean`.
