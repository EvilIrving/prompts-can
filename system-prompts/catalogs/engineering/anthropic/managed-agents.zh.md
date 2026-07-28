# 扩展 Managed Agents：把大脑与双手解耦

**原文：** https://www.anthropic.com/engineering/managed-agents
**公司：** Anthropic
**类型：** Engineering
---

Harness（编排层）会编码关于模型「自己做不了什么」的假设，而模型一进步这些假设就会过时。Managed Agents——我们面向长时程智能体工作的托管服务——围绕在 harness 变更时仍保持稳定的接口来构建。

可按我们的文档开始使用 Claude Managed Agents。

Engineering Blog 上的一条贯穿主题是：如何构建有效的智能体，以及如何为长时运行的工作设计 harness。贯穿这些工作的共同点是：harness 会编码关于 Claude **无法独立完成**之事的假设。但这些假设需要经常被质疑，因为模型一进步它们就会过时。

仅举一例：此前我们发现 Claude Sonnet 4.5 在感知到上下文上限临近时会过早收尾任务——这种行为有时被称为「上下文焦虑」（context anxiety）。我们通过在 harness 中加入上下文重置来应对。但当同一 harness 用于 Claude Opus 4.5 时，该行为已消失。重置变成了死负载。

我们预期 harness 会持续演进。因此我们构建了 **Managed Agents**：Claude Platform 中的一项托管服务，通过一小套旨在比任何特定实现（包括我们今天运行的实现）更长寿的接口，代表你运行长时程智能体。

构建 Managed Agents 意味着解决计算中的一个老问题：如何为「尚未想到的程序」（programs as yet unthought of）设计系统。几十年前，操作系统通过把硬件虚拟化为足够通用的抽象——**进程**、**文件**——解决了这个问题，足以支撑当时还不存在的程序。抽象比硬件更长寿。`read()` 命令不关心访问的是 1970 年代的磁盘组还是现代 SSD。上层抽象保持稳定，底层实现可自由更换。

Managed Agents 遵循同一模式。我们把智能体的组件虚拟化：一个 **session**（发生过的一切的 append-only 日志）、一个 **harness**（调用 Claude 并将 Claude 的工具调用路由到相关基础设施的循环），以及一个 **sandbox**（Claude 可运行代码与编辑文件的执行环境）。这样每个组件的实现都可被替换而不影响其他组件。我们对这些接口的**形态**有主张，对背后跑什么则保持开放。

## 别养「宠物」

一开始我们把所有智能体组件放进单个容器：session、agent harness 与 sandbox 共享同一环境。这种做法有好处，包括文件编辑是直接的 syscall，也无需设计服务边界。

但把一切耦合进一个容器后，我们撞上了老基础设施问题：我们养了一只**宠物**（pet）。在 pets-vs-cattle 类比中，宠物是有名字、需要精心照料、丢不起的个体，而牛群是可互换的。我们这里，服务器成了那只宠物：容器一挂，session 就丢了。容器无响应时，我们只能把它「护理」回来。

护理容器意味着调试卡住的无响应 session。我们唯一的窗口是 WebSocket 事件流，但它无法告诉我们故障从何处产生——harness 里的 bug、事件流丢包，或容器下线，表现都一样。要弄清出了什么问题，工程师必须在容器内开 shell，但该容器往往还持有用户数据，这实际上意味着我们缺乏调试能力。

第二个问题是：harness 假设 Claude 处理的一切都与它住在同一容器里。当客户要求我们把 Claude 连到他们的虚拟私有云时，要么把他们的网络与我们的对等（peer），要么在他们自己的环境中运行我们的 harness。编码在 harness 中的假设，在我们想把它连到不同基础设施时成了问题。

## 把大脑与双手解耦

我们到达的解决方案是：把我们心目中的「**大脑**」（Claude 及其 harness）与「**双手**」（执行动作的 sandbox 与工具）以及「**session**」（session 事件日志）解耦。每一个都成为对其他组件假设很少的接口，且可独立失败或被替换。

**Harness 离开容器。** 把大脑与双手解耦，意味着 harness 不再住在容器里。它调用容器的方式，与调用任何其他工具一样：`execute(name, input) → string`。容器变成了「牛」。若容器死亡，harness 把失败当作工具调用错误捕获并传回 Claude。若 Claude 决定重试，可用标准配方重新初始化新容器：`provision({resources})`。我们再也不必把失败容器护理回健康状态。

**从 harness 失败中恢复。** Harness 也变成了「牛」。因为 session 日志位于 harness 之外，harness 中没有任何东西需要在崩溃后存活。当一个失败时，可重新启动新的，用 `wake(sessionId)`，再用 `getSession(id)` 取回事件日志，并从最后一条事件恢复。在智能体循环期间，harness 通过 `emitEvent(id, event)` 写入 session，以保持事件的持久记录。

**安全边界。** 在耦合设计中，Claude 生成的任何不受信代码都与凭据在同一容器中运行——因此提示注入只需说服 Claude 读取自己的环境。攻击者一旦拿到那些 token，就可生成新的、不受限的 session 并把工作委托给它们。收窄 scope 是明显的缓解手段，但这编码了关于「Claude 用有限 token 做不了什么」的假设——而 Claude 正变得越来越聪明。结构性修复是：确保 token **永远无法**从 Claude 生成代码运行的 sandbox 中触及。

我们用两种模式保证这一点。Auth 可与资源绑定，或保存在 sandbox 外的 vault 中。对 Git，我们在 sandbox 初始化期间用每个仓库的访问 token 克隆仓库，并把它接到本地 git remote。Git 的 `push` 与 `pull` 可在 sandbox 内工作，而智能体从不直接处理 token。对自定义工具，我们支持 MCP，并把 OAuth token 存入安全 vault。Claude 通过专用代理调用 MCP 工具；该代理接收与 session 关联的 token，再从 vault 取出对应凭据并对外部服务发起调用。Harness **永远不会**知晓任何凭据。

## Session 不是 Claude 的上下文窗口

长时程任务常常超过 Claude 上下文窗口的长度，而应对这一问题的标准方式都涉及关于「保留什么」的**不可逆**决策。我们在此前关于上下文工程的工作中探索过这些技术。例如，**压缩**（compaction）让 Claude 保存其上下文窗口的摘要，**记忆工具**（memory tool）让 Claude 把上下文写入文件，从而跨 session 学习。这可与**上下文修剪**（context trimming）配对，选择性地移除旧工具结果或 thinking 块等 token。

但对上下文做选择性地保留或丢弃的不可逆决策，可能导致失败。很难知道未来轮次需要哪些 token。若消息经压缩步骤变换，harness 会从 Claude 的上下文窗口移除已压缩消息，只有在它们被存储时才能恢复。先前工作探索过把上下文存为**活在上下文窗口之外的对象**。例如，上下文可以是 REPL 中的对象，LLM 通过写代码来过滤或切片以程序化访问。

在 Managed Agents 中，session 提供同样的好处，充当活在 Claude 上下文窗口之外的上下文对象。但上下文不是存在 sandbox 或 REPL 内，而是持久地存在 session 日志中。接口 `getEvents()` 允许大脑通过选择事件流的位置切片来**审问**上下文。该接口可灵活使用，允许大脑从上次读到的位置继续、在某一时刻前倒回几条事件以看前因，或在某一具体动作前重读上下文。

任何取回的事件也可在传入 Claude 上下文窗口之前，在 harness 中被变换。这些变换可以是 harness 编码的任何东西，包括为获得高 prompt cache 命中率而做的上下文组织，以及上下文工程。我们把 session 中的**可恢复上下文存储**与 harness 中的**任意上下文管理**分离开，因为我们无法预测未来模型需要何种具体的上下文工程。接口把上下文管理推入 harness，只保证 session 持久且可被审问。

## 多大脑，多双手

**多大脑。** 把大脑与双手解耦解决了我们最早的客户抱怨之一。当团队希望 Claude 在其自己的 VPC 中的资源上工作时，唯一路径是把他们的网络与我们对等，因为持有 harness 的容器假设每个资源都坐在它旁边。一旦 harness 不再在容器中，该假设就消失了。同一变更还有性能收益。当初把大脑放在容器里时，意味着多大脑就需要同样多的容器。对每个大脑，在该容器完成 provision 之前都无法做推理；每个 session 都要预先支付完整的容器启动成本。即便从不触碰 sandbox 的 session，也必须克隆仓库、启动进程、从我们的服务器拉取待处理事件。

这段死时间体现在**首 token 时间**（time-to-first-token, TTFT）上——衡量 session 从接受工作到产出第一个回复 token 要等多久。TTFT 是用户最敏锐感知的延迟。

把大脑与双手解耦意味着：容器仅在需要时由大脑通过工具调用（`execute(name, input) → string`）来 provision。因此不需要立刻用容器的 session 不必等待。推理可在编排层从 session 日志拉取待处理事件后立即开始。使用该架构，我们的 p50 TTFT 大约下降 **60%**，p95 下降超过 **90%**。扩展到多大脑只需启动许多无状态 harness，并仅在需要时把它们连到双手。

**多双手。** 我们还希望每个大脑能连到多双手。实践中，这意味着 Claude 必须对多个执行环境推理，并决定把工作发往何处——比在单个 shell 中操作更难的认知任务。我们一开始把大脑放在单容器中，是因为更早的模型做不到这一点。随着智能规模上升，单容器反而成了限制：容器一失败，我们就会丢失大脑伸向的每一只手的状态。

把大脑与双手解耦后，每只手都是一个工具 `execute(name, input) → string`：名称与输入进去，返回字符串。该接口支持任何自定义工具、任何 MCP 服务器，以及我们自己的工具。Harness 不知道 sandbox 是容器、手机，还是宝可梦模拟器。又因没有任何手与任何大脑耦合，大脑可以把手彼此传递。

## 结论

我们面对的挑战是一个老问题：如何为「尚未想到的程序」设计系统。操作系统通过把硬件虚拟化为足够通用、足以支撑当时不存在的程序的抽象，已经运行了数十年。对 Managed Agents，我们旨在设计一个能容纳未来 harness、sandbox 或 Claude 周围其他组件的系统。

Managed Agents 是同一精神下的**元 harness**（meta-harness）：对 Claude 未来需要的具体 harness 不预设立场。相反，它是一套带有通用接口、允许多种不同 harness 的系统。例如，Claude Code 是我们在各类任务中广泛使用的优秀 harness。我们也展示过，任务专用的智能体 harness 在狭窄领域表现出色。Managed Agents 可容纳其中任何一种，并随时间匹配 Claude 的智能。

元 harness 设计意味着对 Claude **周围的接口**有主张：我们预期 Claude 需要操纵状态（session）与执行计算（sandbox）的能力。我们也预期 Claude 需要扩展到多大脑与多双手的能力。我们设计接口，使这些能力能在长时程上可靠、安全地运行。但我们对 Claude 需要多少或位于何处的大脑与双手，不做假设。

## 致谢

撰写：Lance Martin、Gabe Cemaj 与 Michael Cohen。感谢 Nodir Turakulov 与 Jeremy Fox 就这些话题的有益讨论。特别感谢 Agents API 团队与 Jake Eaton 的贡献。
