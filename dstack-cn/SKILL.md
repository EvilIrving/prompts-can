---
name: dstack
description: "给编码 agent 用的严谨工程 skill 包。含 onacat-mode、22 个 playbook、25 条 principle，以及 61 个覆盖架构、TDD、代码评审、形式化验证与 statechart 的工程 skill。"
---

# dstack

给编码 agent 的严谨工程 skill。想跑得快，先钻得深：dstack 让你少写代码，写得更扎实。

## 主入口

入口是 [`onacat-mode`](./skills/onacat-mode/SKILL.md)。它读你的请求，匹配对应的 playbook，把 playbook 的步骤抄成任务清单，再在每一步按需拉进别的 skill。

想知道哪份 skill 或 playbook 适合手上的活，用 [`onacat-help`](./skills/onacat-help/SKILL.md)。

## 核心 skill 与 principle

- **Playbook**（`skills/onacat-mode/playbooks/`）：排查、bug 修复、性能问题、新功能、重构、原型、视觉对齐、eval、看护（babysit）、发布交付、过夜长跑。
- **Principle**（`skills/principle-*/`）：偷懒协议、领域建模、类型系统纪律、拿实证说话、测行为不测实现。
- **重点 skill**（`skills/*/`）：`how`、`why`、`architect`、`arena`、`swarm`、`interrogate`、`tdd`、`no-comments`、`unslop`、`reflect`、`correct`、`technical-writing`、`statechart`、`reframe`、`ketchup`、`ketchup-video`、`create-formal-verification-skill`、`maintain-formal-verification-skill`、`setup-dstack`、`seamless-blend`、`seamless-clean`。
