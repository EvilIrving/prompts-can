# dstack 指南

当你不再微观干预 Agent 时，dstack 才能发挥最大威力。你只需描述你想要什么以及如何验证完成，`/onacat-mode` 会自动挑选对应的 playbook，在执行步骤需要时调用相应 skill，并向你展示证据。本指南通过真实的 Prompt 引导你养成这一习惯。

本指南涵盖以下内容：

1. [安装 dstack](./01-setup.md)：将目录复制到 harness（Agent 运行脚手架）的识别路径下，即可运行首个任务。
2. [通过 `/onacat-mode` 分发工作](./02-onacat-mode.md)：给出目标，观察其自动匹配 playbook。
3. [理解代码](./03-understand.md)：在修改任何代码前，先进行只读调查，配合 `/how`、`/why`、`/teach` 与 `/recall`。
4. [设计变更方案](./04-design.md)：在代码形态固定之前，使用 `/architect`、`/arena`、`/swarm`、`/interrogate`、原型验证与方案规划。
5. [构建与代码精简](./05-build-and-clean.md)：构建相关的 playbook，配合 `/tdd`、`/unslop` 与 `/no-comments`。
6. [验证与交付](./06-verify-and-ship.md)：在真实应用上验证行为，对测试难以触及的角落进行形式化验证，用 `/benchmark-checklist` 核实性能数据，进而提交聚焦的 PR 并推进合并。
7. [夜间离线运行](./07-overnight.md)：先建立信任再引入循环机制、设定过夜交付契约、建立便于审计的决策日志，以及借助调度器实现跨 Agent 会话的状态管理。
8. [借助 principle 指引方向](./08-principles.md)：在任务执行中途纠正 Agent 行为的 25 条法则名称。
9. [定制专属扩展](./09-make-it-yours.md)：定义自己的模式、使用 `/correct` 纠正常见错误，以及如何测试 skill 的修改。
10. [实战方案与踩坑指南](./10-recipes-and-pitfalls.md)：开箱即用的 Prompt 模板与需要避开的常见误区。

初次阅读建议按顺序浏览，之后各章节均可作为独立参考。

遇到困难或不确定该用哪个 skill 时，在提问前加上 [`/onacat-help`](../../skills/onacat-help/SKILL.md)：

```text
/onacat-help which skill should i use to review this branch?
```

它会给出解答、提供可直接发送的 Prompt，并附上出处对应的 skill 或指南页面。它不会自动启动任务，因为 dstack 运行会消耗真实 token，你可以准备好后再发送 Prompt。只有你主动输入命令时它才会运行。

## 如果只记住一件事

用你自己的话，向 Agent 提供目标和检验标准：

```text
/onacat-mode the export writes duplicate rows when a retry lands mid-run. repro first, then fix and verify.
```

无需指明具体 playbook 或罗列 skill。“先复现（repro first）”和一个可验证的结果，就是 `/onacat-mode` 所需的全部路由信号。它会自动匹配缺陷修复（Bug fix）playbook，将步骤提取为待办清单，并在执行到每一步时调用正确的 skill。

下一篇：[安装 dstack](./01-setup.md)。
