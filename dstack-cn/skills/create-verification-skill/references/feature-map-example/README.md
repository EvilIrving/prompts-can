# Notes 功能验证清单（Notes verification map）

本目录是验证 Notes 应用面向用户行为的权威维护依据。在驱动应用前先阅读本索引，随后参照对应的功能文件执行操作。

## 基线前置条件（Baseline preconditions）

- 在 `http://127.0.0.1:4173` 启动 Notes，使用一次性临时数据目录。
- 设置 `NOTES_DATA_DIR=/tmp/notes-verify-$RUN_ID`，避免并发运行共享状态。
- 预置初始笔记：标题分别为 `Quarterly plan` 和 `Grocery list`。
- 将 `control-notes` 与 `notes` CLI 添加到 `PATH` 中。
- 执行 `control-notes doctor`，核验预期的 URL、数据目录以及构建版本号。
- 绝不驱动非本次验证运行拉起的应用实例。

## 驱动规范

- 除非特定操作前置条件另有说明，每条操作指南均从 baseline 状态起步。
- 优先使用 ARIA 角色与无障碍名称（accessible name），而非 CSS 选择器或 DOM 节点位置。
- 所有命令必须原样执行。保留带引号的名称和参数不变。
- 浏览器端操作通过 `control-notes browser` 执行。
- 终端操作通过 `control-notes cli -- <command>` 执行。
- 发生写操作后恢复预置数据。清理过程中切勿删除取证产物。

## 取证与跳过说明

- 记录用户触发的操作及产生的新状态，不能只截取最终静态画面。
- UI 取证包含 ARIA 快照以及带有应用标识的截图。
- CLI 取证包含完整命令、stdout、stderr 和退出码。
- 写变更取证需包含对存储值的只读二次核验视图。
- 每个产物均需记录对应的功能 ID 及所用入口。
- 若链路无法触达，如实上报尝试过的命令以及未满足的前置条件。
- 严禁将因故跳过的入口声称已通过其他路径验证。

## 功能文档结构规范

每个功能文件均以一级标题（H1）及一段面向用户的行为描述开头。随后严格按顺序包含以下四个二级标题（H2）：

1. `Sub-features`：列出简短的子功能 ID，每行说明一项行为。
2. `How to get to it (user POV)`：列出全部用户可见入口。
3. `Driving it with <harness>`：以 `Preconditions:` 开头，使用带标识的列表项将每个用户操作与精确命令及可观测结果配对。
4. `Gotchas`：列出可能浪费时间或导致验证失效的潜在踩坑点。

禁止在清单中掺杂内部实现细节。仅记录用户操作路径、稳定选择器、所需状态、执行命令以及可观测的验证证据。

## 功能列表

- [创建笔记（Create a note）](./create-note.md)：涵盖浏览器与 CLI 创建、取消操作、持久化存储以及清理复原。
- [搜索笔记（Search notes）](./search.md)：涵盖工具栏、键盘快捷键及 CLI 搜索，包含匹配结果、空结果和清空状态。