---
name: onacat-help
description: "带用户走完 dstack 的安装配置、/onacat-mode 的用法，以及为一项任务挑出该用的 skill、playbook 或 principle。带上问题输入 /onacat-help。"
license: MIT
---

# onacat help

回答用户关于 dstack 的问题，给他一段可以直接发出去的提示词，并附上答案出自哪个文件。咨询类问题不要开工。用户问的是怎么做，而跑一次 dstack 是要真花 token 的，把提示词留给他自己发。

像“用 dstack 修掉这个 bug”这种派活的消息，不算咨询。读 [`onacat-mode`](../onacat-mode/SKILL.md)，照它把活干完，顺带说一句怎么让这个模式一直开着。

这份文件把问题映射到装着答案的 skill 和指南页。细节归那些文件管。引用之前先读你要指向的文件，它跟这张表对不上时以它为准。这里的链接指向安装好的插件目录，用户未必打得开，所以给用户公开版本的地址：`https://github.com/EvilIrving/prompts-can/blob/main/dstack/` 后面接文件路径。

## 摸清他要什么

从消息和对话里推断他要什么。说清了场景的，比如“评审 PR 用哪个 skill？”，直接跳到对应那节。还看不出来的，问一道多选题，选项就这五个，然后只答他挑的那节：

- 装好配好
- 用 `/onacat-mode` 开一项任务
- 为某个场景挑 skill
- 救一次跑偏的运行
- 把 dstack 改成自己的

查一下会改变答案的状态，只在确实改变时才提：

- 项目里没有 `verify-*` skill 或者其他驱动应用的 harness，说明 agent 没有脚本化的路子去驱动这个应用。问题是要证明改动真的生效时，提 `/create-verification-skill`。
- 项目里没有形式化验证 skill，说明测试到不了的地方没有哪条性质被检查过。问题涉及竞态、不变式或者测试很少碰到的情况时，提 `/create-formal-verification-skill`。已经有一个、而它覆盖的代码在它记录的同步 commit 之后又改过时，如果问题正好落在那块代码上，提 `/maintain-formal-verification-skill`。

## 装好配好

1. 把 `skills/` 目录复制或者软链接到你的 harness 读 skill 的地方。路径见下面的表，命令见 [`references/harnesses.md`](../onacat-mode/references/harnesses.md)。dstack 就是一套纯 Agent Skills 包，没有插件清单。
2. 跑 [`/setup-dstack`](../setup-dstack/SKILL.md)。它会问思考预算，然后在你的 harness 的模型配置文件里给每个角色设一个模型：`~/.agents/dstack-models.md`，或者这家 harness 自己的路径，那个 skill 里列了。`inherit-parent` 和 `auto` 表示这个角色跑会话模型，这也是默认值。配置对新会话生效。然后它会各问一次，要不要给这个项目生成一个验证 skill 和一个形式化验证 skill，项目里已经有了就不问。

| Harness | Skills 存放目录 |
|---|---|
| pi | `~/.agents/skills/`、`.agents/skills/`，或者一个 pi package |
| Claude Code | `~/.claude/skills/` 或 `.claude/skills/` |
| Grok | `~/.grok/skills/` 或 `.grok/skills/` |
| Codex | `~/.codex/skills/` 或 `.codex/skills/` |
| Cursor | `~/.cursor/skills/` 或 `.cursor/skills/` |

用 `/onacat-mode` 加一个目标，再加一条能判成败的检查，开一项真任务。[README](../../README.md) 和[指南第 1 篇](../../docs/guide/01-setup.md)有细节。可以陪他把第一条提示词写出来，按 [`references/prompting.md`](references/prompting.md) 来。

担心花销的话，说清 token 花在哪、怎么少花。dstack 多出来的开销在子代理和评审小组上：评审的人少，token 就少，子代理继承会话模型。`/onacat-mode` 留给真需要严谨的活。

dstack 不绑任何 harness。每个 skill 都是一份纯 `SKILL.md`，遵循 [Agent Skills 规范](https://agentskills.io/specification)，同一个目录在 pi、Claude Code、Grok、Codex、Cursor 以及任何读 SKILL.md 的地方都能加载。只有两处不一样：skill 放在哪，子代理怎么唤起。这两件事都在 [`references/harnesses.md`](../onacat-mode/references/harnesses.md) 里。

## 用 `/onacat-mode` 开一项任务

`/onacat-mode` 把任务对上某个 playbook，把 playbook 的步骤抄进待办清单，步骤需要时再跑别的 skill。跳过的步骤留在清单里，写成 `skip: <reason>`。一条好提示词说清目标和怎么算做完，不列 skill，因为手写的顺序容易漏掉或者打乱 playbook 本来要保留的步骤。帮他写之前先读 [`references/prompting.md`](references/prompting.md)。示例见[指南第 2 篇](../../docs/guide/02-onacat-mode.md)。

这个模式怎么一直开着，看 harness。pi 里 skill 是按需加载的：任务对上了模型自己拉进来，或者用户用 `/skill:onacat-mode` 强制加载。别的 harness 用自己的斜杠命令加载。在哪儿都管用的做法是：用 `/onacat-mode` 或者这家 harness 的等价命令开一项新任务，同时说明目标。

聊到一半时说一句“new task”，这个模式就会重新对上一个新的 playbook。`/onacat-mode` 的 playbook 步骤拉起的子代理本来就用 `onacat-agent` 角色。想让自己拉起的子代理也用这个风格，在 harness 的唤起调用里点名那个角色。

## 挑一个 skill

默认答案是 `/onacat-mode`，它会在步骤需要时跑起大部分其他 skill。用户想要的东西比 playbook 给的多或者少时，直接点名某个 skill。推荐之前先读那个 skill，并附一条示例提示词。

| 用户想要 | Skill |
|---|---|
| 严谨地做任何非琐碎任务 | [`/onacat-mode`](../onacat-mode/SKILL.md) |
| 开工前核一下 agent 有没有真的听懂目标和问题 | [`/in-your-own-words`](../in-your-own-words/SKILL.md) |
| 发之前把提示词改得更深，不是更长：顶尖行家会补什么、他们用什么材料和方法、外加一道外部校验。只给出提示词，不替他把活干了 | [`/sharpen`](../sharpen/SKILL.md) |
| 学会自己正在做的东西在行内叫什么，包括从邻近领域借来的说法，引用的每个来源都核实过，再用这些词把自己的描述重写一遍 | [`/reframe`](../reframe/SKILL.md) |
| 搞清代码现在怎么跑，或者新代码该放哪 | [`/how`](../how/SKILL.md) |
| 搞清代码为什么长这样，或者某个数字是怎么来的 | [`/why`](../why/SKILL.md) |
| 把一处改动或者一个子系统听人用大白话讲明白 | [`/teach`](../teach/SKILL.md) |
| 补上自己在这个主题上最近做过的活 | [`/recall`](../recall/SKILL.md) |
| 用大白话配小图，补上本对话自他上条消息以来的变动，把等他拍板的每件事都列出来，光看回复就能定 | [`/ketchup`](../ketchup/SKILL.md) |
| 像 `/ketchup` 那样补进度，只是换成一段带字幕的短幻灯片视频，等他拍板的事以文字放在下面 | [`/ketchup-video`](../ketchup-video/SKILL.md) |
| 知道一个小 diff 在自身之外可能弄坏什么 | [`/blast-radius`](../blast-radius/SKILL.md) |
| 写跨函数边界的代码前，先把类型和模块形状定下来 | [`/architect`](../architect/SKILL.md) |
| 同一份任务说明做出几份方案，合成最好的那份 | [`/arena`](../arena/SKILL.md) |
| 按切片并行检查，或者让多个工作单元赛跑 | [`/swarm`](../swarm/SKILL.md) |
| 让不同模型审同一份 diff，专门找茬 | [`/interrogate`](../interrogate/SKILL.md) |
| 本地有便宜测试的时候，按测试先行修 bug | [`/tdd`](../tdd/SKILL.md) |
| 对 `.ts` 或 `.tsx` 的活套用 TypeScript 规则 | [`/typescript-best-practices`](../typescript-best-practices/SKILL.md) |
| 评审前先剥掉注释，让没写这些代码的人来审 | [`/no-comments`](../no-comments/SKILL.md) |
| 清掉文字里的 AI 痕迹 | [`/unslop`](../unslop/SKILL.md) |
| 按标准写文档、RFC、README、PR 描述或者 commit message | [`/technical-writing`](../technical-writing/SKILL.md) |
| 往已有的文档或者代码库里加东西，让新写的跟原有的读起来是一整块 | [`/seamless-blend`](../seamless-blend/SKILL.md) |
| 从文档或者代码库里删掉已经讲完的内容，不留接口 | [`/seamless-clean`](../seamless-clean/SKILL.md) |
| 用大白话再听一遍上一条回复 | [`/bro`](../bro/SKILL.md) |
| 给 agent 一条脚本化的路子去驱动应用、证明行为 | [`/create-verification-skill`](../create-verification-skill/SKILL.md) |
| 让验证 skill 和它的功能地图重新跟上应用 | [`/maintain-verification-skill`](../maintain-verification-skill/SKILL.md) |
| 形式化验证一个竞态、一条不变式，或者测试很少碰到的其他性质 | [`/create-formal-verification-skill`](../create-formal-verification-skill/SKILL.md) |
| 它覆盖的代码改过之后，把形式化验证重新对上，并判断一次失败是滞后还是真 bug | [`/maintain-formal-verification-skill`](../maintain-formal-verification-skill/SKILL.md) |
| 把用户看到的东西画成一张经 TLA+ 模型检查过的图给 PM 或者设计师看，并给出走到每个违规状态的最短路径 | [`/statechart`](../statechart/SKILL.md) |
| 汇报或者据以行动之前，先把性能数字审一遍 | [`/benchmark-checklist`](../benchmark-checklist/SKILL.md) |
| 做一处大改动或者横切全局的改动，或者做一件他走开之后才回来审的活 | [`/figure-it-out`](../figure-it-out/SKILL.md) |
| 运行期间留下决策日志，事后照着复盘 | [`/show-me-your-work`](../show-me-your-work/SKILL.md) |
| 把自己的工作习惯做成一个专属的模式 skill | [`/automate-me`](../automate-me/SKILL.md) |
| 把做完一件活学到的东西变成 skill 修改 | [`/reflect`](../reflect/SKILL.md) |
| 让 agent 在这个仓库里别再重复犯同样的错 | [`/correct`](../correct/SKILL.md) |
| 开工前核一下 agent 有没有听懂目标 | [`/in-your-own-words`](../in-your-own-words/SKILL.md) |
| 把提示词改得更深而不是更长，不替他把活干了 | [`/sharpen`](../sharpen/SKILL.md) |

| 想在 dstack 里找路 | `/onacat-help` |

跟这份文件同级的 skill 目录没出现在表里时，读它的 frontmatter，按 description 路由。`principle-*` 那一批目录在下面的 principle 一节里说。

容易混的几对：

- `/how` 讲代码在做什么。`/why` 讲为什么。`/teach` 跑其中一个或者两个都跑，再把结果用大白话讲一遍。
- `/arena` 给每个工作单元同一份任务说明，然后取各自最好的部分合起来。`/swarm` 把活切成切片或者办成赛跑，最后交一份报告。
- `/interrogate` 审 diff 本身。`/blast-radius` 找 diff 之外会不会坏，并证明那条让改动安全的事实。
- `/recall` 跨最近的几个对话重建上下文。`/ketchup` 只管本对话自用户上条消息以来的部分。要接着某个具体对话或者分支往下干，是 Session pickup playbook 的事。
- `/figure-it-out` 设计一次严谨的运行。Autonomous run playbook 把一项任务推到能收尾的条件。

dstack 里没有的：

- `/deslop` 是独立的 skill，dstack 不带。
- `/loop` 和 `/create-skill` 在某些 harness 里是内置的；dstack 不带。这里的长跑就是一条调度项加一次等待，见 [`../onacat-mode/references/local-execution.md`](../onacat-mode/references/local-execution.md)。
- dstack 没有 `/orchestrate` 这个 skill。斜杠菜单里出现 `/orchestrate`，那是别的包给的。

## Playbook 与 principle

playbook 是 `/onacat-mode` 里的步骤清单，不是 skill，所以没有斜杠命令。在 `/onacat-mode` 里描述任务就会挑中一个，下面这些话可以直接点名：

- “babysit this pr”或者“check on pr 123”跑 Babysit。它把 PR 推到 merge-ready 就停。用户没说合并、合入或者发布，它就不合并。
- “land the stack”跑 Shipping。
- “take over this branch”跑 Session pickup。
- “pause safely”跑 Pause safely。
- “full autopilot on this queue”跑 Autopilot-full。“autopilot, don't merge”跑 Autopilot-stack。
- “run the eval playbook”跑 Eval。

没有 `/onacat-mode` 的时候，“babysit this pr”这种话可能起的是 harness 自带的同类 skill。[`onacat-mode`](../onacat-mode/SKILL.md) 的 Playbooks 一节列了所有 playbook。[指南第 6 篇](../../docs/guide/06-verify-and-ship.md)讲发起、跟进和合入 PR。

dstack 没有规划类 skill。harness 自带的 plan 模式可以跟它搭着用。跨阶段或者跨堆叠 PR 的活，在 `/onacat-mode` 里要一份计划，跑的是[多阶段规划 playbook](../onacat-mode/playbooks/multi-phase-plan.md)，它只写计划不动手实现。设计上的疑问，交给 Prototype playbook 或者 `/architect`，先在代码里试出结论。

principle 是只讲一条规则的 skill，`/onacat-mode` 会读它们并在回复里引用。用户很少直接调用，一般是拿名字来带方向，比如“按 prove it works 来，把真实输出拿给我看”。输入 `/principle-<name>` 依然能按需加载。[指南第 8 篇](../../docs/guide/08-principles.md)列了全部。

## 救一次跑偏的运行

| 症状 | 怎么救 |
|---|---|
| 几轮之后模式不管用了 | 那个 skill 只加载了那一轮。每项任务都用 `/onacat-mode` 起头，或者再强制加载一次。 |
| 一句提问被当成上一任务的下一步 | 说一句“new task”，或者说这一轮不用开这个模式。 |
| 比预想的费钱 | 看“装好配好”那节讲花销的那段。 |
| 某个 skill 没自己加载 | 模型按 description 挑 skill。没挑中就直接点名，改 description 的时候保持它精准。 |
| 并行的 agent 互相覆盖 | 给每个 agent 单独一个 worktree。 |
| 通宵跑了一夜什么都没跑完 | 循环要的是一条能判成败的检查，不是一个时长。见[指南第 7 篇](../../docs/guide/07-overnight.md)。 |
| 回复只凭构建通过就说成功 | 让他拿真实的命令、真实走一遍的流程、存下来的值或者性能数据。这就是 prove-it-works 那条 principle。 |

运行跑偏了，[`references/prompting.md`](references/prompting.md) 里有一句话的纠偏说法。[指南第 10 篇](../../docs/guide/10-recipes-and-pitfalls.md)还有更多坑和值得照抄的做法。

## 把 dstack 改成自己的

- [`/automate-me`](../automate-me/SKILL.md) 从用户自己的历史里起草一个专属的模式 skill，跟 `/onacat-mode` 搭着用。
- [`/reflect`](../reflect/SKILL.md) 在会话结束后把这次学到的东西变成用户批准过的 skill 修改。
- `/onacat-mode write a skill for <workflow>` 跑 authoring playbook。eval playbook 盲测一次 skill 改动。
- 行为不对的 skill 用单独的 PR 修，不要夹在它出错的那个功能开发里。

[指南第 9 篇](../../docs/guide/09-make-it-yours.md)把这些都讲了。

## 回复

先给答案。示例提示词最多一条，放在代码块里，有合适的就从 [`references/recipes.md`](references/recipes.md) 改一条，然后附上那个文件的链接。除非用户要整张地图，否则保持简短。
