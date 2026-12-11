# dstack 的模型配置。每个角色一行，删掉某一行即回落到默认值。
#
# 支持的 harness：
# - Antigravity：读 ~/.agents/dstack-models.md。可填 'inherit'（或 'inherit-parent'、'auto'）、'flash_lite'、'flash'、'pro'。
# - Claude Code：读 ~/.claude/rules/dstack-models.md 或 ~/.agents/dstack-models.md。
# - Pi / OpenCode / Codex / 其他通用 harness：读 ~/.agents/dstack-models.md。
# - Cursor：读 ~/.cursor/rules/dstack-models.mdc 或 ~/.agents/dstack-models.md。
#
# 值填 `inherit-parent` 或 `auto`：该角色跑在父对话所用的模型上（不给子代理传 `model`）。
# 列表里的别名条目照样算进该列表的扇出数。
# budget: auto (inherit)
feature, refactoring: auto
bug-fix: auto
perf-issue: auto
hillclimb: auto
judgment and prose: inherit-parent
hardest tasks: inherit-parent
how explorer: auto
how explainer: inherit-parent
why investigators: auto
why synthesizer: inherit-parent
reflect tooling: auto
reflect judgment, divergent, synthesizer: inherit-parent
arena runners: inherit-parent, auto
arena cross-judge pool: inherit-parent, auto
swarm workers: auto
architect runners: inherit-parent, auto
interrogate reviewers: inherit-parent, auto
