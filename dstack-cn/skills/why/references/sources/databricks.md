# Databricks 分析与系统表

## 这一证据源包含什么

Databricks 承载产品分析、数据流水线与仓库遥测层。它与 Datadog 互为补充：Datadog 提供*基础设施/运行时*视角，Databricks 提供*产品/数据*视角（用户做了什么、跑了哪些实验、功能使用量如何演进、阈值常量从何而来）。

- **产品分析事件**：`your_warehouse.events.analytics_track_event`（原始表）以及 `<your_analytics_db>.<schema>.<table>` 中带类型、已去重的单事件 dbt 模型。记录用户行为：功能调用、点击、接受/拒绝、提交、客户端上报的错误。
- **使用量与计费事件**：`your_warehouse.events.usage_event` / `<your_analytics_db>.<schema>.stg_usage_events`，`your_warehouse.events.raw_model_event` / `<your_analytics_db>.<schema>.stg_raw_model_events`。用于成本或调用量驱动的决策。
- **实验 / 特性开关数据**：曝光与结果表。**表结构因公司而异**。在假设表名之前先用 `SHOW TABLES` 探测。
- **系统表**：`system.query.history`、`system.compute.warehouses`、`system.billing.*`、`system.access.audit`。回答"这个查询开销大吗？"、"某人执行该操作的频度如何？"、"数仓负载何时发生过突增？"。
- **dbt 血缘关系**：`<your_analytics_db>.<schema>` 中的模型揭示了哪些流水线依赖特定表或字段。上游变更往往会驱动下游业务代码变更。
- **Databricks Notebook**：工程师在修改代码前撰写的探索性分析记录。**无法通过 SQL MCP 查询**。若怀疑原因此处在 Notebook 中，请记录为信息缺口。

## 检索方法

使用 Databricks SQL MCP。主要工具为 `execute_sql_read_only`。若返回 `statement_id`，使用 `poll_sql_result` 轮询结果，避免重复执行。

**查询前先摸底**。各公司的表结构各不相同。信任表名之前先进行探测：

```sql
SHOW TABLES IN <your_analytics_db>.<schema> LIKE '*<keyword>*';
DESCRIBE TABLE <your_analytics_db>.<schema>.stg_<event>;
```

**限制每次查询的时间窗口**。这些表规模巨大，无约束扫描会导致超时。根据发布日期在 `_timestamp`（事件表）或 `start_time`（`system.query.history`）上加过滤窗口，通常取前后 30 天左右，除非有充分理由否则不要扩大。

**优先使用带类型的 dbt 模型，而非原始表**。`<your_analytics_db>.<schema>.<table>` 已经去重、带类型并经过 Liquid 聚集；而 `your_warehouse.events.analytics_track_event` 存在重复项且包含无类型的 `properties_json`。模型命名规范通常为：`stg_<source>_<event_name_with_underscores>`，其中 `<source>` 为 `app`、`backend`、`website` 或 `cli`。当命名规则无法唯一定位时，用 `SHOW TABLES` 确认准确表名。仅在尚无对应 dbt 模型、或需要查询尚未被 dbt 刷新覆盖的最近事件时，才降级查询原始表。

**类型化 dbt 模型的常见列规范**（掌握这些可省去 `DESCRIBE` 调用）：

- `_timestamp`, `_id`, `_auth_id`, `_request_id`, `event_name`：每个模型都有的标准列
- `properties_<name>`：带类型、下划线命名的事件属性（`properties_entrypoint`、`properties_size_bytes` 等）
- `context_team_id`, `context_client_version`, `context_country`, `context_client_os`：预先提取的客户端上下文

### 卓有成效的调查模式

选择与目标代码匹配的“表 + 列”组合：

1. **事件使用量轨迹**：在 PR 合并前后 ±30 天窗口内，统计对应 `stg_*` 模型的每日调用量。合并后一两天内调用量由零跳变为稳定量，是该 PR 发布新功能的强有力间接证据；若衰减至零则表明是弃用或删除。
2. **防护栏 / 防御性检查来源**：统计 PR 前 14 天内对应 `properties_<name>` 列的分布（中位数 / p99 / 最大值）。若 p99 恰好吻合代码里的阈值常量，表明该数值来自实际数据。
3. **实验 / 特性开关查询**：通过 `SHOW TABLES ... LIKE '*experiment*'` 找到曝光表，提取 PR 日期附近对应开关 key 各变体的曝光数量。
4. **用于迁移、回填或性能重写的查询历史证据**：过滤 `system.query.history`，使用 `statement_text ILIKE '%<table_or_symbol>%'` 并配合紧凑的 `start_time` 窗口，找出促成此次变更的高耗时查询（按 `total_duration_ms` 排序或聚合 `SUM(read_bytes)`, `COUNT(*)`）。
5. **dbt 血缘**：若目标代码读写 `<your_analytics_db>.<schema>` 中的模型，该模型自身的 git 历史（位于当前仓库内）往往包含原因背景。将该线索交还给 git 调查员，不要由自己独自深挖。

## 此处什么是优质证据

除上述模式外：

- 防御性代码 PR 产生后数天内，某一错误分类事件的计数骤降至接近零。表明该 PR 解决了该类错误。
- 曝光表中的记录包含目标代码的特性开关 key，且在 PR 发布日期前后标注了“shipped” / “concluded”决策。

## 常见陷阱

- **埋了点 ≠ 因而产生**。事件存在仅说明有人曾关注并记录，并不代表目标代码就是*因它而生*。下定因果结论前，须结合 git 调查员给出的 PR/commit 引用。
- **无声的埋点变动**。事件量的跃迁可能是因为开始记录新事件，而不是用户行为突变。在将增长视为功能发布信号之前，先检查同一窗口内是否存在埋点 PR。
- **表结构演进**。事件属性是动态变化的。当前类型化 dbt 模型中的列，在目标代码编写时不一定存在。早期数据可能仅存放在原始 `properties_json` 中。
- **dbt 刷新延迟**。`<your_analytics_db>.<schema>.*` 按计划周期重建（通常为每小时或每天）。如需查询最近数小时内的事件，应回退到 `your_warehouse.events.*` 并按 `_id` 去重。
- **公司专属表**。实验、特性开关、计费与使用量表各家不同。引用从未确认存在过的表是典型误区。务必先用 `SHOW TABLES` / `DESCRIBE TABLE` 确认。
- **数据保留截断**。若相关时间早于表的保留期或 dbt 模型的创建日期，应标记为**信息缺口**而非无结果。明确指出来，避免综合员把“无结果”误解为“当时无活动”。
- **无法查询 Notebook**。SQL MCP 无法读取 Databricks Notebook。若推测原因记录在 Notebook 中，请反馈为信息缺口。

## 返回格式

针对每条相关发现，整理并输出：
- 类型（产品事件 / 实验曝光 / 使用量或计费事件 / 系统表记录 / dbt 模型）
- 完整表名及所执行的精确查询语句
- 查询的时间范围
- 紧凑的数值摘要（计数、分位数、首次/末次出现时间）。**不要倾倒原始行数据。**
- 与目标代码发布时间的时间相关性（例如：“首条记录于 2024-08-15，PR #49074 合并于 2024-08-14”）
- 关联度与证明力：direct（直接）/ circumstantial（间接）/ weak（微弱）
