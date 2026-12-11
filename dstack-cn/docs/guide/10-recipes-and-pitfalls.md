# 实战方案与踩坑指南

精选的实用 Prompt 模板，以及每个人初次上手时几乎都会犯的典型错误。将示例中的路径和完成判定条件替换为你自己的即可。这些 Prompt 刻意采用了口语化的表述，这符合实际使用时的输入习惯，且各类 skill 都能准确领会意图。

![她在柜台前品尝一道刚做好的菜肴，身后的机器人们对照食谱箱烹饪，操作台上方贴着标有 /how 与 /tdd 的卡片。](./images/recipes.jpg)

## 理解陌生的子系统

```text
use /how first to understand how this initialization works. then use /why to figure out why it broke recently.
```

先查内部运行机制，再溯源演进历史。每个 skill 的报告都会明确说明其检索了哪些证据源，方便你确认答案的立论依据。

## 动代码前先复述杂乱的需求

```text
/onacat-mode read this thread. restate the underlying issue in your own words, in plain english. don't change any code yet.
```

理解偏差会在复述环节直接暴露，在此阶段纠偏仅需多发一条消息。在 Agent 明确表达自身理解之前，先保留你自己的主观推测。使用 `/in-your-own-words` 可仅要求复述问题，而不触发任何 playbook。

## 发送前提炼打磨 Prompt

```text
/sharpen write the onboarding doc for the new billing service.
```

Agent 会指出资深专家会做哪些你没提及的事、他们切入的原材料、所用的方法工具，以及能证明产物正确的第三方检验手段。它会将你的 Prompt 改写后交还给你，且不会盲目执行任务。通读满意后，再将改写后的指令发送执行。

## 拍板定夺前先看原型

```text
/onacat-mode prototype a few options for the settings layout. put them behind a switcher and send me screenshots of each.
```

基于能跑起来的实物做选择，而不是凭空看文字描述。Agent 在此过程中也会自行解答诸如布局排版和交互耗时等细节疑问。

## 方案敲定后再出规划

```text
/onacat-mode turn this design into a plan. small verifiable PRs, each with its own proof.
```

务必在方案设计彻底定型后再提出该要求。规划本身就是交付物，它会指明后续由哪套 playbook 负责具体执行。

## 获取设计的第二意见

```text
ask /arena for a second opinion on this thread and our approach
```

你当前的设计方案会成为众多候选者之一。综合评估报告会告诉你评审组是发现了更优的替代方案，还是进一步印证了现有方案的合理性。相比推翻重建的巨大成本，这道审查开销极低。

## 并行检查独立切片

```text
/swarm check every package under packages/ against its check.sh. one worker per package. one report.
```

每个 worker 负责一个专属 package。父进程等待所有切片执行完毕，输出一份包含 `PASS`、`ISSUES` 或 `BLOCKED` 的紧凑报告，而不是倾倒各个 worker 的原始日志碎片。

## 带着怀疑审视分支代码

```text
/interrogate the whole branch, but skeptically. don't change anything yet. no nitpicks unless it's an actual bug or regression in behavior.
```

限定修饰词起到了关键的约束作用：“暂不修改任何代码（don't change anything yet）”确保了只读属性；而过滤琐碎吹毛求疵（nitpick）的规则排除了无谓噪音，确保最终经验证成立的缺陷值得你花时间审查。

## 通过失败测试驱动缺陷修复

```text
/onacat-mode repro the duplicate write first. if there's a cheap test path, /tdd it. then fix and rerun.
```

“若存在低成本的测试路径（if there's a cheap test path）”非常关键。借助脆弱的 mock 强行凑测试，其证明力度远不如直接跑真实命令，playbook 允许明确指出这一点。

## 附带证据复现并修复问题

```text
/onacat-mode repro this with /verify-<app>. if it repros on main, fix it and show me a video as proof.
```

“若在 main 主干上能复现（if it repros on main）”允许在发现缺陷已被提前解决时提早终止。附带的实测视频能让你在通读 diff 之前快速直观验收修复效果。

## 证明测试难以触及的深层性质

```text
/create-formal-verification-skill the retry queue. a message must never be delivered twice.
```

你能获得在既定作用域内对某一性质的全覆盖验证；若代码已经破坏了该性质，会获得以你业务代码为载体的反例；并沉淀为一个项目专属 skill，供后续 Agent 在该代码发生任何变动时反复运行。

## 对外发布前先核实度量数据

```text
/benchmark-checklist vet this 40% speedup before it goes in the pr description
```

你会获得更快、更慢、无明显差异或结论不成立的明确裁定，并附带测试轮次、数据波动区间以及制约该数值的瓶颈归因。

## 彻底消除同一类错误

```text
/correct agents keep adding new config flags without registering them in the schema
```

修复手段会以架构重构、强类型约束、lint 检查或测试用例的形式沉淀到代码仓库中，让后续的 Agent 在物理上无法重蹈覆辙。

## 只问不干，随时请教

```text
/onacat-help how do i get onacat-mode to stay on every turn?
```

你会获得精准解答、可直接发送的 Prompt，以及原始出处的链接。在你主动发送该 Prompt 之前，不会执行任何后台任务。

## 离线时保持执行客观严谨

```text
im going to bed, keep going autonomously until every fixture passes. do not stop. keep a decision log i can audit in the morning.
```

完整契约详见[夜间运行指南](./07-overnight.md)。当具体任务和完成判定条件已在当前会话中交代清楚后，这种简短指令即可生效。

## 纠正跑偏的执行方向

纠偏指令通常只需一句话：

```text
i said the goal is to repro. i did not ask for a fix yet.
```

```text
apply prove it works. show me the real output, not the build log.
```

```text
/unslop that, no emdashes
```

通常不需要更多废话。只需指出正确的法则名称，[法则总览页](./08-principles.md) 就是你所需的标准词汇库。

## 用大白话获取解答

```text
/bro
```

整条 Prompt 就这么短。[`/bro`](../../skills/bro/SKILL.md) 会像真人面对面闲聊一样，去掉晦涩术语，用更简短的话重述上一条消息。当回复虽然技术细节详尽、但你依然一头雾水时使用。

## 快速跟进正在跑的后台会话

```text
/ketchup
```

[`/ketchup`](../../skills/ketchup/SKILL.md) 用通俗语言陈述自你上次发言以来发生的变化，并清晰列出正在等待你拍板的事项，附带其建议选择、支撑依据与潜在风险。在汇报过程中它不会擅自改动任何代码。

想边看边跟进，可以运行 [`/ketchup-video`](../../skills/ketchup-video/SKILL.md)。它用一段带字幕的幻灯片短视频把发生过的事演一遍，视频下面用文字列出等你拍板的事项。

## 常见避坑指南

- **在 Prompt 中机械罗列 skill**：“先用 /architect 再用 /arena 然后 /interrogate”会打乱 playbook 内部已经编排好的合理步骤。陈述目标和硬性约束即可；只有在需要覆盖默认配置时才指定特定 skill。
- **完成判定标准含糊不清**：“优化一下”无法给循环提供任何检验抓手。提供一个具备非真即假（pass or fail）判定能力的明确命令或检验实体。
- **过早抛出自己对根因的主观推测**：Agent 会顺着你指定的方向狭隘地搜索。先让它复述问题，随后再分享你的直觉预判。
- **直接采纳第一版设计**：单次尝试往往会锁死在模型最初想到的局部方案中。要求提供原型或走 `/architect`，基于客观证据做出抉择。
- **对着空中楼阁式的抽象规划反复推敲**：对没有任何实际代码支撑的纸面方案开展对抗性审查，只会凭空捏造根本不会发生的风险。先用原型解答开放性疑问，再对构建出来的实体进行审查。
- **并行 Agent 挤在同一个 worktree 中**：它们会互相覆盖修改，且事后根本无法分辨哪个 Agent 动了哪行代码。明确要求“每次尝试分配独立 worktree”。
- **在尚未建立信任时盲目开启自主循环**：一个无法自我验证工作成果的循环，只会以更快的速度批量制造未经核验的半成品。先打磨好可用的自动化验证 skill。
- **轻信未经严密核验的度量数值**：预热的缓存或跳过的分支可能制造出虚假的加速假象。在将数字写进报告前，务必运行 `/benchmark-checklist`。
- **在聊天框里徒手反复纠正同一错误**：在对话中纠错只能保住当前这一次会话。使用 `/correct` 从仓库底层改造环境，确保后续所有会话永不再犯。
- **把 `/arena` 当作覆盖率工具使用**：`/arena` 是针对同一个设计或代码需求进行重复探索，随后挑选基线并融合亮点；`/swarm` 则是将相互独立的切片任务或预设竞速路线进行拆解，并汇聚成统一报告。
- **盲目采纳评审中的每一条意见**：无论是 Bot 还是人类，评审意见里往往真知灼见与无关噪音混杂。`/interrogate` 只保留通过重新运行切实证明破坏了意图的缺陷，并详列放弃的意见及理由，你也可以人工推翻其裁定。
- **把 `auto` 当作具体模型代号**：`auto` 与 `inherit-parent` 表示“省略模型字段，使 subagent 默认继承父级会话所使用的模型”。[安装设置](./01-setup.md) 介绍了角色分配。
- **看到编译构建成功就当作胜利**：构建成功仅仅代表语法正确。要求在真实命令、业务流程、存储回读或性能画像中进行检验，并在回复中出具确凿证据。
- **徒手盲写 `SKILL.md`**：走 [Authoring or modifying a skill playbook](../../skills/onacat-mode/playbooks/authoring-a-skill.md) 流程，确保规范校验与独立审查完整落实。

以上就是本指南的全部内容。如果你是跳着读到这里的，建议回到[安装设置](./01-setup.md)并在真实任务中演练一次。好习惯只有在实战运用中才能真正扎根，单凭阅读是无法掌握的。

返回 [指南目录](./README.md)。
