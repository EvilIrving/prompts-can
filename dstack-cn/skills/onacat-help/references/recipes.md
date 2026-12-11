# 值得借鉴的提示词范例（Prompts worth copying）

请自行替换为真实的文件路径、skill 名称以及完成判定检查。口语化的表达同样有效。

## 摸清现状（Understand）

- `/onacat-mode read <thread>. restate the underlying issue in your own words, in plain english.`（阅读 <thread>。用你自己的语言、大白话重述底层核心问题。）
- `/in-your-own-words <long or messy ask>`（针对漫长或杂乱的需求，用自己的话重新阐明理解。）
- `/sharpen <the prompt you're about to send>`（打磨深化你正准备发送的提示词。）
- `/onacat-mode investigate why <symptom>. give me what we know, what data you used, and your best hypotheses. don't change any code yet.`（调查为何出现 <symptom>。告诉我现有已知事实、使用了什么数据，以及你最具可能性的假设。先不要改动任何代码。）
- `use /how to understand <subsystem>. then use /why to find out why it broke recently.`（使用 /how 搞懂 <subsystem> 的运转机制，再使用 /why 探查最近损坏的根由。）
- `/recall my work on <topic> from last week, then read <issue>.`（检索上周关于 <topic> 的工作历史，然后阅读 <issue>。）
- `/teach me why you implemented it this way and not <other way>. what did you trade off?`（讲解为何采用这种方式实现而非 <other way>。做了哪些权衡取舍？）
- `/onacat-mode take over this branch. read the decision log, find what's done, and continue. don't redo finished work.`（接手该分支。阅读决策日志，梳理已完成事项并继续推进。切勿重复做已完成的工作。）

## 编写构建（Build）

- 普通 Bug：`/onacat-mode <symptom>. repro first, then fix and verify.`（出现 <symptom>。必须先复现，再修复并验证。）
- 应用程序 Bug：`/onacat-mode repro this with /verify-<app>. if it repros on main, fix it and show me a video as proof.`（使用 /verify-<app> 复现此问题。若在 main 分支稳定复现，修复它并提供录屏证明。）
- 具备低成本测试的 Bug：`/onacat-mode repro <bug> first. if there's a cheap test path, /tdd it. then fix and rerun.`（先复现 <bug>。若存在低成本测试路径，采用 /tdd 方式编写测试，随后修复并重跑。）
- 业务需求：`/onacat-mode add <behavior>. <current output> stays byte-identical. verify both.`（新增 <behavior>。<current output> 必须保持逐字节完全一致。对两者均进行验证。）
- 代码重构：`/onacat-mode move <code> into one module, zero behavior change. record the current output first and prove it's unchanged after.`（将 <code> 整合进单一模块，对外行为零变动。先记录现有输出，并证明重构后输出毫无改变。）
- 性能优化：`/onacat-mode <operation> takes <time> on <fixture>. trace it, fix the measured cause, show me before and after.`（在 <fixture> 上 <operation> 耗时 <time>。追踪性能瓶颈，修复实测的根本原因，展示优化前后的实测数据对比。）

## 方案设计与排期（Design and plan）

- `/onacat-mode prototype a few options for <feature>. take screenshots or videos for me to compare.`（针对 <feature> 制作几套备选方案的原型。提供截图或录屏供我比对。）
- `/onacat-mode we need <feature>. /architect it first, and answer open questions with prototypes. let me review before proceeding.`（我们需要 <feature>。先用 /architect 设计架构，通过原型回答未决疑问。在继续推进前先由我审查。）
- `/onacat-mode write a tutorial for how i would use <new package> first. then /teach me why it beats the current one.`（先编写一份我将如何使用 <new package> 的教程。随后 /teach 讲解为何该方案胜过当前方案。）
- `ask /arena for a second opinion on this thread and our approach.`（调用 /arena 针对该讨论串及我们的实现方案提供独立第二意见。）
- `/onacat-mode turn this design into a plan. small verifiable PRs, each with its own verification steps.`（将该设计拆解为执行规划。拆解为小而可验证的 PR，每个 PR 附带各自的验证步骤。）
- `/onacat-mode plan the migration of <library> to <target>. small verifiable PRs. the result must match the original exactly, bugs included.`（规划将 <library> 迁移至 <target>。拆解为小而可验证的 PR。最终产出必须与原版严格一致，包括原本存在的 bug。）

## 审查与发布（Review and ship）

- `/interrogate the whole branch, but skeptically. don't change anything yet. no nitpicks unless it's a real bug or regression.`（以挑刺视角全面审查整条分支代码，但先不要改动任何内容。除非是真实 bug 或功能回退，否则不要吹毛求疵。）同步查阅 Dropped 舍弃列表。
- `/create-formal-verification-skill prove <property> holds in <module>, even when <steps> interleave or retry.`（证明 <property> 在 <module> 中成立，即使 <steps> 交错执行或重试。）该处代码经过合并或重构后：`/maintain-formal-verification-skill`。
- `/swarm check every package under <dir> against its check script. one worker per package. one report.`（对照校验脚本检查 <dir> 下的每个包。每个包分配一个 worker，最终汇总为一份报告。）
- `/onacat-mode open the pr. small ordered commits, evidence in the description.`（发起 PR。按顺序组织小 commit，在描述中附带验证证据。）
- `/onacat-mode babysit this pr. get it green.`（跟进该 PR，使其跑绿通过。）仅查看状态：`/onacat-mode check on pr <number>. anything outstanding?`（检查 PR <number>，是否有未决遗留项？）
- `/onacat-mode land the stack.`（将堆叠的 PR 依次合并上线。）

## 离开与回顾（Away and back）

- `/onacat-mode im going to bed. <goal> in a fresh worktree off <base>. done means <checks>. keep a decision log. don't ask me before committing. keep going until done. if you're truly stuck after a few hours, stop and write up why.`（我要去睡觉了。基于 <base> 在全新 worktree 中完成 <goal>。“完成”以通过 <checks> 为准。持续记录决策日志。commit 前无需向我询问。持续推进直到完成。若尝试数小时后真正卡住，停下来写明卡点原因。）
- `/show-me-your-work catch me up on what you did last night.`（向我同步昨晚完成了什么。）优先阅读其 Attention 重点关注章节。
- `/ketchup`（同步当前会话自你上次发言以来的进展，并列出所有等待你裁决的事项。）
- `/onacat-mode full autopilot on this queue. each item is independent.`（对当前队列开启全自动推进模式，每个条目彼此独立。）
- `/onacat-mode autopilot these changes, but don't merge. i'll land them.`（全自动推进这些改动，但不要执行合并，由我亲自合入。）
- `/reflect capture what we learned so the next run doesn't repeat it.`（复盘本次任务沉淀经验教训，避免下次运行重蹈覆辙。）仅审批能够实质改变未来决策的规则修改。
- `/bro`（用通俗大白话重述上一条回复。）