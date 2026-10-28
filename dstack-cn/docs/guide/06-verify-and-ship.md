# 验证结果并提交 PR

“能够编译通过”算不上有效证据。[Prove It Works（证明确实有效）原则](../../skills/principle-prove-it-works/SKILL.md) 要求 Agent 在汇报成功之前，必须先在真实产物上进行检验；而你的职责是确保“真实产物”处于可检验状态。本篇介绍如何清晰声明完成条件、核验度量数值、为你的应用生成专属验证 skill、开展测试用例难以覆盖的严谨验证、发起 PR 并一路推进直至合入主干。

在大多数 Agent 协作流程中，验证往往是耗时最长的一环，因为这一步通常要等待人工确认。只要让 Agent 具备自我验证的能力，你就无需再成为流程瓶颈。反之，若跳过自动化验证，拉起再多的 Agent 也只会堆积出更多未经核验的半成品等待你逐一人工审查。

![原型机在真实的测试航道上飞行，工程师手持秒表记录时间，机器人拍摄测试过程并逐项打勾确认；终端屏幕显示 verify: pass, evidence: captured。](./images/verification.jpg)

## 任务伊始就声明完成判定条件

在首轮 Prompt 中说明达成何种标准才算完工，措辞清晰即可：

```text
/onacat-mode add json output to this command. text output stays byte-identical, the json parses, both run against the sample project. show me the evidence.
```

这样 Agent 就拥有了三项明确的可执行检查，而不是去迎合某种模糊的主观感觉。汇报结果时，必须附带准确的执行命令与输出内容。若某项检查无法运行，合乎规范的回答应当明确声明“无法得出结论（inconclusive）”。缺乏确凿证据却表现得言之凿凿的回答属于高危信号。

检查手段须与改动性质精准对齐：

- CLI 命令行改动：直接执行真实命令。
- UI 界面改动：在运行中的应用里走完受影响的交互流程。若要求像素级对齐，[Visual parity playbook](../../skills/onacat-mode/playbooks/visual-parity.md) 会对比截图与冻结基线（baseline）之间的差量，严禁靠人眼主观目测。
- 解析器或数据迁移：重放已保存的测试输入数据。
- 性能优化改动：对比优化前后的真实性能 profile 记录。
- 数据存储改动：反向读出已写入的数据进行校验。

要求以可供人工独立核验的产物形式提供证据：先失败后成功的测试用例、前后对比视频、性能调用链路、截图等。若改动已经合并，要求在 main 主分支上重新复验一遍。可独立核查的实体产物远胜于头头是道的解释，因为你无需完整重演整套流程就能对结论发起质疑。

对于自己心里没有十足把握的小规模 diff，可用 [`/blast-radius`](../../skills/blast-radius/SKILL.md) 评估改动在别处可能造成的波及破坏。它会找出证明修改安全的那个核心事实，并通过运行代码来证实该事实，而不是靠文字辩解。

## 用 `/benchmark-checklist` 核验性能数据

前后对比数值是极易在无意中失真的证据。预热过的缓存、某一方开启了 debug 编译模式、或是相关逻辑根本没落在计时区间内，都可能制造出虚假的加速假象。在对外汇报或基于该数据做决策前，输入：

```text
/benchmark-checklist vet the export speedup before it goes in the pr
```

[`/benchmark-checklist`](../../skills/benchmark-checklist/SKILL.md) 会抛出七项严苛追问，且每项都需要提供实际运行证据：

1. 性能提升的瓶颈受什么限制，为什么提升没有达到翻倍？
2. 对比双方是否都按照生产环境的标准进行了充分调优？
3. 评测结果是否突破了物理极限（如磁盘带宽上限或 CPU 核心数）？
4. 运行过程中是否报错或输出了错误结果？
5. 交叉交替多轮运行后能否稳定复现，中位数和波动范围是多少？
6. 该提升在用户端等待的端到端主通路上是否有实际意义？
7. 实际工作负荷是否确实发生并在计时区间内完整执行？

最终给出的裁定为：更快（faster）、更慢（slower）、无明显差异（no measurable difference）或结论不成立（inconclusive），并附带运行轮次、波动范围与瓶颈归因。若无法明确瓶颈归因或某一方未经调优，会明确判定为结论不成立。`/onacat-mode` 已经在 Perf issue 和 Hillclimb playbook 中内置了该检查清单；若在体系外自测了性能，或发现别人提交的数据过于完美时，可手动调用。它是 [Explain the Number（解释数字来源）原则](../../skills/principle-explain-the-number/SKILL.md) 的落地实践。

## 为项目构建专属自动化验证 skill

上述关于 UI 验证的要求背后隐含着一项硬性前提：Agent 必须拥有一套可通过脚本驱动你应用的手段。如果你的项目已有对应工具，直接复用即可；若尚未具备，运行：

```text
/create-verification-skill
```

[`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md) 会主动排查代码仓库而非向你盘问。它会自行理清：真实用户的操作路径、本地如何启动应用、通过什么手段驱动（优先复用既有 harness，否则采用浏览器 CDP、伪终端 PTY 或纯 HTTP 接口）、何种证据能证明功能正常，以及两个实例能否并行跑在同一台机器上。只有代码中无法得出答案的细节才会向你请教。

它会在项目中生成 `.agents/skills/verify-<app>/`，包含专门面向 Agent 的指导文档，包含启动（Launch）、健康自检（Doctor）、驱动控制（Drive）、证据留存（Evidence）、环境清理（Cleanup）及配套脚本助手（Helpers）等明确章节；并在 `features/` 目录下生成功能地图，建立应用功能索引以及各项功能正常运作的证明标准。该 skill 还附带了[功能地图参考示例](../../skills/create-verification-skill/references/feature-map-example/)，包含 README 索引以及按四个标准二级标题编写的功能清单文件。在正式移交之前，生成器会端到端完整演练一次：启动服务、健康检查、驱动一项具体功能、捕获证据、清理现场，并确认清理后证据依然完好留存。若该自检流程未通过，严禁投入使用。

在此之后，“在应用中实际验证”就成了该代码仓库内任何 Agent 都能直接执行的标准动作，无需再次反复沟通配置。当需要特定形式的证明时，在 Prompt 中明确指明：

```text
/onacat-mode build the bulk-archive action. use /verify-<app> to verify your changes and show me a video and screenshots as proof.
```

```text
/onacat-mode repro this with /verify-<app>. if it repros on main, fix it and show me a video as proof.
```

一旦验证 skill 运转顺畅，[`/swarm`](../../skills/swarm/SKILL.md) 就能按功能地图条目分发任务并发起全量验证并汇总结果。一组验证集群还能在大样本量下交叉确认性能提升，或在 PR 发版前对应用发起模糊回归测试。

将验证 skill 视作长效基础设施而非临时工具并 commit 提交到仓库中，确保团队中的每个人与每个 Agent 都以完全相同的方式驱动应用。随后践行 [Build the Lever（打造自动化杠杆）原则](../../skills/principle-build-the-lever/SKILL.md)：如果发现 Agent 频繁临时写脚本去点击界面，不如封装一个供 skill 调用的轻量控制 CLI。这样不仅节省 Agent 的 token 消耗，还能确保每次执行完全可复现。一个适合 Agent 调用的优质 CLI 通常具备以下特征：

- 少量可灵活组合、单条职责明确的命令，而非一大堆零碎的微型接口。
- 对任何带有破坏性的操作均提供 `--dry-run` 试运行参数。
- 支持子命令层级，按需渐进式暴露功能，而非一次性全量倾倒。
- 报错信息指明应当如何纠正，提供替代做法建议。
- 详尽丰富的 `--help` 帮助文档。
- 输出机器可解析的格式（如 JSON）。

顺便将本地开发环境也做到完全可重复构建：预置测试种子数据、预设测试账号，并提供一条命令即可每次以完全一致的状态拉起整套环境。

## 定期维护验证 skill 的保真度

业务代码在演进，功能地图同样会过时失效。至少每天运行一次以下命令，最好通过定时任务自动触发，免去人工记忆：

```text
/maintain-verification-skill
```

[`/maintain-verification-skill`](../../skills/maintain-verification-skill/SKILL.md) 会对生成的 skill 进行审计：针对每项功能并行拉起只读源码分析，随后在真实运行环境里完整驱动功能地图中的每个特性。最终必然收敛到三种明确状态之一：`clean` 表示功能全覆盖且无需改动；`changed` 表示生成一个包含经验证正确的修复 PR，且修改范围严格限制在验证 skill 自身目录下；`blocked` 则明确指明阻断原因。它绝不擅自篡改业务代码。若实时运行捕获到了业务回归缺陷，它会如实上报产品缺陷，绝不通过修改文档测试用例来掩盖问题。

## 发起 PR

```text
/onacat-mode open the pr. small ordered commits, evidence in the description.
```

[Opening a PR playbook](../../skills/onacat-mode/playbooks/opening-a-pr.md) 会在 worktree 中工作，将改动 rebase 整理成精炼有序的原子 commit，精简 diff，润色 PR 描述，并返回 PR 链接。拆分成 5 个小而聚焦的 PR 远比堆砌成一个庞大 PR 容易评审，基于分支堆栈逐级推进远胜于维护一个不断膨胀的分支。

## 用 Babysit 护航 PR 直至就绪

PR 一旦开启，各种阻断因素便接踵而至：检查项报错、评审人提出意见、主干代码演进合并。把这些繁复琐事交给 [Babysit playbook](../../skills/onacat-mode/playbooks/babysit.md)：

```text
/onacat-mode babysit this pr. get it green.
```

Babysit 会借助内置的 GitHub 监听器盯住 PR，并严格按序化解阻碍：先解决代码冲突，再处理评审讨论，最后修复 CI 构建问题。所有已知改动会合并为一次集中 push，避免每修一个细节就重启一次昂贵的完整校验流水线。对待评审评论保持审慎怀疑，因为人工建议和机器人 Bot 经常将真正的问题与无关噪音混为一谈。确属问题的建议予以修复并闭环；对于不合理的质疑，则在讨论区中提供反证并予以驳回。若只想了解当前状态，精简提问即可，Babysit 会直接解答而不会盲目启动长时间监听循环：

```text
/onacat-mode check on pr 123. anything outstanding?
```

Babysit 的工作止步于“达到可合并状态（merge-ready）”。即使全部检查项变绿，它也绝不擅自执行 merge 合并，因为合入主干属于需要独立决策的范畴。

## 用 Shipping 推进分支堆栈发布

全部变绿并不等同于绝对安全。当你确认准备发布合入时，下达明确指令：

```text
/onacat-mode land the stack.
```

[Shipping playbook](../../skills/onacat-mode/playbooks/shipping.md) 在真正合入前会针对每个 PR 独立进行充分验证。每个 PR 均由一个全新的独立 Agent 在运行环境中实测行为，负责裁定变更的 Agent 绝不能是当初编写代码的同一个。随后 Shipping 严格从堆栈底部向上，仅将连续验证通过的 PR 逐个通过 GitHub 合入主干，并在出现首个阻断链条的 PR 时立刻上报。位于未验证 PR 之上的后续 PR 即使自检通过也必须原地等待，防止合并时将底层的缺陷漏洞一并带入。

下一篇：[夜间离线运行](./07-overnight.md)。
