# 故障与复盘背景

- **Linear**：排查带有 `incident`、`sev-*`、`postmortem-action-item`、`reliability` 标签的工单。
- **Slack**：在目标代码添加的日期前后，排查 `#sev-*` 和 `#incident-*` 频道。
- **Git**：commit 说明若包含“fix for incident”、“add defensive check”或先“revert”再“re-apply with...”等字样，均为强信号。
