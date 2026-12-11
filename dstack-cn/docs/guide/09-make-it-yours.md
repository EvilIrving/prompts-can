# 定制专属扩展

onacat-mode 代表的是个人的工作风格。但其底层的 playbook、任务路由和模型角色分工，同样能完美适配你自己的风格习惯。本篇介绍如何生成你的专属工作模式、沉淀会话中的经验教训、改造代码仓库以杜绝 Agent 重复踩坑、编写高聚焦的专用 skill，以及在采纳前对修改后的 skill 进行盲测评估。

起步阶段宜小不宜大。第一天你不需要引入很多 skill，甚至不需要加载整个插件包。先用平实的大白话发 Prompt，观察 Agent 容易在哪里失误；当同类失误出现两次时，再适时补充一个 skill 或一项检查。

## 用 `/automate-me` 生成专属模式

```text
/automate-me
```

你无需亲自用文字描述自己的偏好，因为 [`/automate-me`](../../skills/automate-me/SKILL.md) 会直接从你的历史记录中挖掘。它会在当前工作区梳理近期的交互记录，提炼你在回复风格、任务委派、结果验证、代码结构、散文表达和工程流程等方面的习惯规律，随后询问你哪些模式确实代表你真实的偏好。它通过 [Authoring a skill playbook](../../skills/onacat-mode/playbooks/authoring-a-skill.md) 草拟 `.agents/skills/<你的名字>-mode/SKILL.md`，通过 [`/unslop`](../../skills/unslop/SKILL.md) 润色提炼，并在独立 worktree（工作树）中发起 PR，以便你像审查普通代码一样进行 review。

当你的工作习惯发生变化时，随时再次运行：

```text
/automate-me update my mode skill with everything since its last edit
```

更新模式仅挖掘该 skill 上次修改以来的新增历史。它会保留你未曾推翻的规则，根据新证据修正既有规则，并仅针对全新发现的模式增补章节。

## 用 `/reflect` 沉淀单次会话教训

在某项给你带来深刻启发的任务刚刚结束时，立即运行：

```text
/reflect that took way too long. capture what we learned so the next run doesn't repeat it.
```

[`/reflect`](../../skills/reflect/SKILL.md) 会读一遍交互记录，只留下能改变未来 Agent 做法的教训，再把各项改进建议归入 `Accepted（采纳）`、`Rejected（拒绝）` 和 `Backlog（待办）`。修改任何 skill 之前，它会等你批准。只有在某项提议能切实改变未来决策时才批准它。单次异常的糟糕会话只是偶发孤例，不足以直接上升为通用法则。

## 用 `/correct` 修复环境缺陷

当你发现自己在反复针对同一个错误纠正 Agent 时，根治的手段应沉淀在代码仓库中，而不是写在下一次的 Prompt 里。按防御强度对各解决手段进行排序：

1. 借助架构重构或更优的数据结构设计，使该错误根本无法发生。
2. 通过强类型约束、或是在报错信息中明确指明修复方式的 lint（代码静态检查）/ CI 检查来拦截。
3. 编写测试用例在运行时捕获。
4. 记录在文档或 Agent 指引规则中。Agent 忽略规则时不会有任何编译期报错，因此该手段排在最后。

人工代码评审不在此列。必须让评审人在每次 PR 中靠人肉反复盯防同一类低级错误，正是本方法要着力消除的问题。[`/correct`](../../skills/correct/SKILL.md) 负责落实这一套改造：

```text
/correct agents keep calling the database client directly instead of going through the repository layer
```

它会检索近期的 commit、revert 回滚记录、评审意见以及解释临时绕弯方案的代码注释，将各类错误归纳为具体类别。当一类错误出现两次及以上时即被建档。它会针对最频繁的错误类别逐一生成原子 commit 进行修复，尽可能选择最高防御层级，并证明新增的检查项切实能在历史犯错代码上红灯报错。它还在 Agent 指引文件中维护一张对照表，将每条规则与其背后的强制执行手段严格配对，让没有任何强制工具支撑的空头规则暴露无遗。最终回复会列出每个错误类别及其佐证、所选取的防御层级，并解释为何更高层级在此处不适用。

在不带任何参数运行时，它会自动从历史记录中发掘错误类别。`/reflect` 与 `/correct` 各司其职：`/reflect` 专注于从单次会话中提炼改进 skill；`/correct` 则改造代码仓库本身以杜绝特定类别的错误再次发生。当需要确立新的系统边界时，将其与 `/architect` 配合使用。[并行推进多个项目](./07-overnight.md#run-many-projects-in-parallel) 提供了一条可在整个仓库范围内同时运用两者的完整 Prompt。

## 编写聚焦的专用 skill

当你心中已经有了想要沉淀下来的固定工作流：

```text
/onacat-mode write a skill for verifying database migrations in this repo
```

编写新 skill 会自动匹配 [Authoring or modifying a skill playbook](../../skills/onacat-mode/playbooks/authoring-a-skill.md)。这是 dstack 自带的标准编撰流程，它会校验 frontmatter 元数据和超链接，并通过 Opening a PR playbook 发起交付。面向 Agent 消费的指导文档有着比面向人类文档更高的严苛标准，因为一句表达含糊的话很可能会被未来的某个 Agent 当作错误圣旨执行。让 playbook 来把关这一标准，切勿徒手直接盲写 `SKILL.md`。

有两种特例各自有专用的生成器。如果一个 skill 必须驱动你的应用并实测业务行为，那它属于自动化验证 skill，应换用 [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md) 与 [`/maintain-verification-skill`](../../skills/maintain-verification-skill/SKILL.md)。如果一个 skill 用模型检查器、证明或其他验证器检查你代码里的一条性质，那它属于形式化验证 skill，应换用 [`/create-formal-verification-skill`](../../skills/create-formal-verification-skill/SKILL.md) 与 [`/maintain-formal-verification-skill`](../../skills/maintain-formal-verification-skill/SKILL.md)。两类都见 [验证与交付](./06-verify-and-ship.md#prove-a-property-with-a-formal-verification-skill)。

## 用 `/technical-writing` 按工业标准打磨文档

skill 并非你唯一需要交付的文字内容。针对文档、RFC、README、PR 描述和 commit 说明：

```text
/technical-writing review the readme changes
```

[`/technical-writing`](../../skills/technical-writing/SKILL.md) 采用分层标准进行把关。其终极目标是让一位疲惫不堪的工程师初读一遍就能彻底理解。它会先确定文档的体裁模式（教程、操作指南、参考手册或原理剖析），随后逐句推敲：明确主谓宾关系、一句话只讲一个观点、彻底杜绝模棱两可的双重歧义。可用它来评审你或 Agent 刚写好的文本，也可以在要求起草文档时一开始就声明调用。

## 对 skill 变更进行盲测评估

修改 skill 会深远影响未来的每一次会话，因此必须像严谨的科学实验一样进行评估。引入他人编写的 skill 时同样如此。在长期采纳前，务必实测它是否确实能在你的日常工作中让 Agent 表现更优。

```text
/onacat-mode run the eval playbook on this skill change. same task for both variants, candidates stay blind.
```

当某个 skill 频繁跑偏且你明确知道它该如何应对时，在单次任务中完成修改与验证：

```text
/onacat-mode update the review skill so it flags missing migrations, and eval the change.
```

一开始就要求进行 eval 评估能确保修改客观公允。仅针对一次糟糕会话编写的修复方案极易发生过拟合，历经多次修改后整个 skill 就会逐渐失真走偏。评测评估能在缺陷发布前精准捕获这种漂移。

[Eval playbook](../../skills/onacat-mode/playbooks/eval.md) 专门针对“观察者效应（observer effect）”这一典型陷阱而设计。一个意识到自己正处于受试状态的 Agent 往往会表现异常。因此，候选 Agent 会在经过净化的目录中接收看似纯天然的日常任务，指令中绝不会出现 "eval" 或 "candidate" 等评测字眼，且各方对彼此的存在一无所知。独立的裁判员在中立标签下对所有产物进行盲打评分；对执行调用链的评分完全基于候选者实际读取了哪些文件，绝不轻信其口头声称。

在采纳裁定之前，务必亲自通读每份候选产物。如果你不同意裁判员的结论，优先怀疑评分标准设置是否合理，而不是怀疑你自己的工程直觉。

**避坑指南**：切勿在正常任务执行中途直接修改某个正在闹别扭的 skill。应在独立的 PR 中单独修复它，不要打断当前主任务的推进。将 skill 的调整与具体业务功能开发混在一起提交，不仅在评审时难以察觉，在逻辑上也根本无法进行客观的对比评估。

下一篇：[实战方案与踩坑指南](./10-recipes-and-pitfalls.md)。
