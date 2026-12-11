### 发起 PR（Opening a PR）

每个其他 playbook 收尾时都会调用它。

基于主干切出的 git worktree（工作区）干活，别把无关的活混进来。rebase 成小巧、能落地的 commit。setup 里如果装了 `deslop` skill，就在 commit 之前对着 diff 跑一遍（dstack 不带这个 skill）。

标题写成 `type(scope): subject`，改动围绕某个真实符号展开时，把那个符号写进去。正文是一分钟就能看完的简报，控制在 40 行以内，用这几个 `##` 标题，按顺序来，空的就省掉：`## Why`、`## What changed`、`## Scope`、`## Tradeoffs`（只写评审人本来会追问的、被否决的备选方案）、`## Blast Radius`、`## Verification`。

后续的 PR 按基线分支堆叠。PR 一律发起为就绪状态：走本次运行提供的 PR 工具时传 `draft: false`；没有这个工具，就用 `gh pr create` 且不加 `--draft`，或者当 Origin 的 CLI 能解析到这个仓库时用 `origin pr create --status open`。发起 PR 不会顺带开启 babysit。
