### 工作区与模拟器清理（Worktree and simulator cleanup）

1. 记录快照并全面审计。先记录 `df -h /`，随后执行 `scripts/worktree-audit.sh [-b <pr-base-ref>] [repo-path]`（遵循 principle-build-the-lever）。若不带 `-b`，它默认比对 `origin/HEAD` 来判定 `MERGED` 状态，因此当 PR 目标基线为其他分支时需传入 `-b origin/<branch>`。它严格从 `git worktree list` 中读取路径，绝不手工输入，因为手工输入类似 `myrepo-worktrees/x` 容易漏掉存放在 `.cursor/worktrees/myrepo/x` 下的工作区（遵循 principle-encode-lessons-in-structure）。它综合文件大小、存放时长、合并状态、未提交修改、PR 状态以及最近触碰它的对话记录对每个 worktree 进行分类，并给出建议归类分类桶。对话记录扫描耗时较长，放入后台执行。
2. 建议归类只是参考意见，不代表删除许可。已置顶及活跃的对话才是真实事实依据（遵循 principle-prove-it-works）。从用户或侧边栏获取该集合，逐一交叉核验每个候选清理项。自动化工具曾将用户置顶对话关联的工作区误标为 `safe`，因此置顶会话享有最高优先级。
3. 删除前必须核实占用情况。针对每个标有 `verify-recent-chat` 的条目或任何存疑的项，并发分派 subagent 阅读对话记录，汇报该对话是否已被置顶或仍在进行中、以及它触碰了哪些 worktree（遵循 principle-guard-the-context-window，对话记录属于大体量数据）。置顶的对话会通过后台 subagent 将 arena 和复现环境切出到同级 worktree 中，即便这些路径从未在侧边栏显式列出，它们依然处于活跃使用状态。参照 Subagents 章节，为具体工作选择匹配的 subagent 推理深度以及快速或标准速率。
4. 涉及不可逆数据丢失时必须暂停请示。`wip:N` 代表包含 N 处受版本控制的未提交修改。必须先向用户展示 diff 并等待裁决，因为删除干净的 worktree 尚能从分支中恢复，但未提交的修改一旦删除就彻底灰飞烟灭。`scratch:N` 代表未受版本控制的一次性临时文件，可安全剔除，但必须列出具体文件名。依照 Autonomy 规范：干净、已合并且未被占用的工作区可直接清理；属于 `wip` 以及正被占用的工作区必须暂停确认。
5. 彻底清理已确认的集合。按路径逐一执行 `git worktree remove --force <path>`。若因被 git 忽略的构建产物残留导致目录依然存在，直接 `rm -rf` 强制删除，随后执行 `git worktree prune`。分支 ref 依然完好留存，因此没有任何 commit 会丢失。执行 `df -h /` 确认释放容量并重新列出工作区。
6. 清理模拟器及其他缓存空间。模拟器通常是收益仅次于工作区的清理项：执行 `xcrun simctl --set testing delete all`（清理 XCTestDevices 克隆副本）、`xcrun simctl delete unavailable`，并通过 `xcrun simctl runtime list` 配合 `runtime delete <id>` 删除过旧的运行时。按需清理更多区域：Xcode 的 `DerivedData` 与 `iOS DeviceSupport`、`~/Library/Application Support/<editor>` 历史备份、包管理器缓存（pnpm、uv、brew、yarn）。仅清理用户未明确要求保留的缓存。

这是唯一一个在缺乏后续代码评审把关机制下直接删除用户本地状态的 playbook，因此上述各道 gate 本身就是最关键的评审防线。

**回复格式**：清理前后的 `df -h /` 对比及实际回收的磁盘空间、已清理的 worktree 清单，以及每处暂缓删除项的单行保留原因（被哪个具体对话占用，或包含未提交修改）。