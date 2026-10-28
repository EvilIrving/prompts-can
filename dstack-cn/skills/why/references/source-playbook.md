# 证据源 playbook

why skill 会为每个可用的证据分类各派生一个调查员，每位调查员分别阅读下方对应证据源的专用 playbook。这些 playbook 针对常见 MCP 提供了具体示例，若同一分类下使用的是其他 MCP，可参照改写。

| 分类 | Playbook | 记录的示例 MCP |
|---|---|---|
| 版本控制历史 | [`code-archaeology.md`](./sources/code-archaeology.md) | git, `gh` |
| 需求 / 工单追踪 | [`linear.md`](./sources/linear.md) | Linear（可改写用于 Jira、GitHub Issues、Plane、Shortcut） |
| 长篇文档 | [`notion.md`](./sources/notion.md) | Notion（可改写用于 Confluence、Google Docs、Coda） |
| 实时团队聊天 | [`slack.md`](./sources/slack.md) | Slack（可改写用于 Discord、Microsoft Teams、Mattermost） |
| 基础设施可观测性 | [`datadog.md`](./sources/datadog.md) | Datadog（可改写用于 New Relic、Honeycomb、Grafana、Splunk） |
| 错误 / 异常追踪 | [`sentry.md`](./sources/sentry.md) | Sentry（可改写用于 Rollbar、Bugsnag、Airbrake） |
| 产品分析数据仓库 | [`databricks.md`](./sources/databricks.md) | Databricks SQL（可改写用于 Snowflake、BigQuery、ClickHouse、dbt） |

通用补充：

- [`incident-postmortem.md`](./sources/incident-postmortem.md)：目标代码若带有明显的防御性特征（判空、重试、超时、限流、特性开关、出站防护、OOM 保护），附上本篇。
