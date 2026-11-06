# dstack model configuration. One line per role. Delete a line to fall back to the default.
#
# Supported Harnesses:
# - Antigravity: reads ~/.agents/dstack-models.md. Values can be 'inherit' (or 'inherit-parent', 'auto'), 'flash_lite', 'flash', 'pro'.
# - Claude Code: reads ~/.claude/rules/dstack-models.md or ~/.agents/dstack-models.md.
# - Pi / OpenCode / Codex / Generic: reads ~/.agents/dstack-models.md.
# - Cursor: reads ~/.cursor/rules/dstack-models.mdc or ~/.agents/dstack-models.md.
#
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omits subagent `model`).
# Alias entries in a panel list still count toward its fan-out.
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
