# 本地执行环境契约（Local execution）

当前机器实际为 playbook 提供的能力支撑。此处的每项陈述均在 macOS 上对照 pi 1.1.0 及 pi-subagents 0.77.0 进行了实测，或直接标明摘自该扩展包的官方文档。当某个 playbook 步骤假定了此处未列出的外部能力时，说明该能力在物理上并不存在。

## 根本不存在云端

没有云端 agent、没有云端虚拟机、没有集群机房。Playbook 中提到的每个“后台 agent”，实质上均是下列三种运行在当前本机上的执行形态之一。当本机休眠时所有工作立即停摆，按照云端弹性算力规划的庞大任务在本地必然会资源匮乏而饿死。

## 执行形态（Execution surfaces）

| 诉求 | 调用方式 | 实际行为 |
|---|---|---|
| 单个子单元，同步等待完成 | `subagent({ agent, task, cwd, async: false })` | 在进程内同步运行，阻塞当前轮次，输出直接内联返回 |
| 单个子单元，后台异步继续推进 | `subagent({ agent, task, cwd, async: true })` | 在脱离的独立 runner 中后台运行；通过 `bg_wait` 或 `subagent({ action: "status" })` 收集结果 |
| 隔离的代码副本环境 | 附加 `worktree: true` | 为本次运行分配受管的 git worktree（工作区），运行结束后自动清理移除 |
| 多个并发子单元 | 采用包含 `runs.all` / `runs.lanes` 的工作流脚本 | 在单次运行中统一调度并发与串行执行流 |

**每轮交互仅允许启动一个前台子单元**。在同一轮对话中发起第二次调用会被直接拒绝，报错提示：`a subagent call is already in progress`。多路并发散播必须经由工作流脚本统一调度，严禁在单条消息中拼接多个工具调用。

**后台子单元生命周期超越父进程**。在运行中途通过 `SIGKILL` 强杀父进程并不会杀死子单元；其实际产生的副作用在父进程死后依然正常落盘生效。但后台子单元在归属关系上仍绑定拉起它的会话：全新会话无法直接重新 attach 连接该子单元。恢复连接必须严格参照 session-pickup playbook，通过分支名称、PR 编号和存储日志行重新关联。

**并发吞吐容量**。`maxTasks` 默认上限为 `8`，`concurrency` 默认上限为 `4`（以单次调用显式传入的 `concurrency` 为准）。工作流并发链路（lanes）上限为 32 条链路，每条链路至多 16 个阶段，全局至多 64 个阶段。滚动窗口规模必须匹配单一处理单元的处理能力。动辄几十个并发代码编写单元是云端才有的数字；在本地单机上必须控制在个位数。

## 工作区（Worktrees）

默认原生分配路径为 `{dirname(repoRoot)}/worktrees/{projectName}/pi-worktree-{runId}-{index}`，因此 workspace 根目录下的代码仓库会在同级目录下生成一个 `worktrees/` 目录。可在 `~/.pi/agent/extensions/subagent/config.json` 中调整默认基准路径：

```json
{ "worktreeBaseDir": "/Users/<you>/.pi/worktrees" }
```

环境变量 `PI_SUBAGENTS_WORKTREE_DIR` 具有相同效果。当前机器配置使用 `~/.pi/worktrees`，通过运行 worktree 子单元并读取其 `pwd` 进行了实测验证。在 Pi 的 `settings.json` 中配置 `subagents.worktreeBaseDir` 会被直接忽略，因为那不是 settings 层级的有效键。生成的分支名统一带有 `pi-subagents/` 前缀。

`subagent({ action: "worktree.cleanup", options: { repo, mode: "plan" } })` 会分析并上报预计删除的工作区及其原因。“规划（plan）”与“执行（apply）”严格分离；执行阶段必须传入已保存的 `planId`。它严格仅删除携带本扩展专属交接元数据的工作区——其余所有工作区一律列为需要人工审查并保持原样不动。清理规划文件写入 `<repo>/.pi/subagents/cleanup-plans/` 目录。

## 验证手段（Verification）

在没有 CI 流水线的代码仓库中，`gate` 是替代 CI 的本地防线。它是由宿主机执行的一条校验命令，其成功或失败直接决定本次运行的成败：

```
subagent({ agent: "worker", task: "…", cwd, async: false, gate: "npm test" })
```

一旦 gate 执行失败，整轮运行直接报错中断：`Acceptance verification 'gate' failed`。`acceptance` 是其完整格式。若有多项检查，将其封装为单一复合命令，因为 gate 严格仅接收单一命令字符串。

当前环境并未配备团队专用套件，因此 `control-ui` 与 `control-cli` 并不存在。当执行链路需要驱动真实界面时，使用代码仓库自带的验证 skill，或调用当前会话可用的浏览器或设备控制工具。若没有任何手段能够驱动该界面，执行最接近的命令行级别检查，并在报告中明确说明该链路仅为命令行级验证而非真实界面实测。严禁将此类测试结果声称属于实机运行证明。

## 代码托管平台（Forge）

仅支持 GitHub，通过 `gh` 命令行交互（已安装 2.93.0，已完成鉴权，拥有 `repo` 与 `workflow` 作用域）。不存在 Origin 或 Graphite 支持；果断放弃对此类分支的假定，不要假装它们能够正常解析。

`scripts/watch-pr/watch-pr` 是 GitHub 判定结论的权威来源。没有任何自动化 checks 的 PR 会报告 `✅ no checks`，这属于干净合法的 CI 状态，绝非故障：当分支缺乏检查项时，`gh pr checks` 会直接以退出码 1 报错 `no checks reported on the '<branch>' branch`。因此在没有配置 CI 的仓库中能够直接得出裁决结论，无需陷入盲目重试。

## 延迟唤醒机制（Waking up later）

`schedule.create` 构成了任务循环的基础。它在项目级别全局持久化留存，在父进程退出后依然能够存活，传入 `{ at: "+1m" }` 测试时触发正常。但其并不具备毫秒级精度：该 1 分钟的定时器实际延迟了大约 90 秒才触发。将每个执行周期视作近似时间点，切勿制定精准到分钟级的严苛死线。

若定时任务指向当前运行时从未打开过的项目，严禁向其传递 `cwd` 参数；否则会直接抛错：`cannot use project … until that project has been opened in this runtime`。改在对应的项目根目录下执行调度即可。

对实时运行的任务使用 `bg_wait` 以及 `subagent({ action: "status" })` 进行探查，查看全局大盘则传入 `options: { view: "fleet" }`。本地并没有任何云端仪表盘可供查阅。

## 持久化状态（Durable state）

每个工作流都会在 `~/.pi/agent/missions/projects/<project-hash>/` 下自动创建任务记录，包含运行 ID、状态、产物文件路径及凭据。工作流支持通过 `state.get` 与 `state.set` 持久化存储数据（每个任务状态文件上限为 256 KiB）。子单元的输出产物与交接数据保存在当前会话的 `subagent-artifacts/` 目录下。

`bun scripts/orch/orch.ts` 可在当前环境正常运行（bun 1.3.14），继续作为 orchestrate 宏大工程的全局状态存储中枢。

## 开销与存活判定（Cost and liveness）

每个子单元的拉起都对应一次真实的模型 API 调用。默认推荐维持 4 个并发的滚动窗口；声称调度庞大舰队集群是当前单机环境无法兑现的空头支票。当某条执行链路超出预期运行时长却未产生任何实际副作用时，即判定为卡死——与以往唯一的区别在于，在本地单机上，“停掉卡死链路并派发继任者”消耗的是真金白银的 token 费用，而非无限的云端测试额度。