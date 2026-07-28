# 在 Claude 开发者平台上引入高级工具使用

**原文：** https://www.anthropic.com/engineering/advanced-tool-use
**公司：** Anthropic
**类型：** Engineering
---

我们新增了三项 beta 功能，让 Claude 能动态发现、学习并执行工具。以下是它们如何工作。

AI agent 的未来是：模型在数百或数千个工具间无缝工作。一个集成 git 操作、文件操作、包管理器、测试框架与部署流水线的 IDE 助手。一个同时连接 Slack、GitHub、Google Drive、Jira、公司数据库与数十个 MCP server 的运营协调者。

要构建有效 agent，它们需要能与无限工具库协作，而无需事先把每个定义塞进上下文。我们关于用 MCP 配合代码执行的博文讨论过：工具结果与定义有时在 agent 阅读请求前就消耗 50,000+ token。Agent 应按需发现并加载工具，只保留当前任务相关的部分。

Agent 也需要从代码中调用工具的能力。使用自然语言工具调用时，每次调用都需要完整推理 pass，中间结果无论是否有用都会堆进上下文。代码天然适合编排逻辑，如循环、条件与数据变换。Agent 需要根据任务在代码执行与推理之间灵活选择。

Agent 还需要从示例中学习正确的工具用法，而不仅是 schema 定义。JSON schema 定义结构上何为有效，但无法表达使用模式：何时包含可选参数、哪些组合有意义，或你的 API 期望什么约定。

今天我们发布三项使此成为可能的功能：

- **Tool Search Tool（工具搜索工具）**：让 Claude 用搜索工具访问数千个工具，而不消耗其上下文窗口
- **Programmatic Tool Calling（程序化工具调用）**：让 Claude 在代码执行环境中调用工具，降低对模型上下文窗口的影响
- **Tool Use Examples（工具使用示例）**：提供演示如何有效使用给定工具的通用标准

在内部测试中，我们发现这些功能帮助我们构建了用传统工具使用模式做不到的东西。例如，Claude for Excel 使用 Programmatic Tool Calling 读写数千行的电子表格，而不使模型上下文窗口过载。

基于我们的经验，我们相信这些功能为你用 Claude 能构建的东西打开了新可能。

## Tool Search Tool

### 挑战

MCP 工具定义提供重要上下文，但随着连接的 server 增多，这些 token 会累积。考虑五 server 配置：

- GitHub：35 个工具（约 26K token）
- Slack：11 个工具（约 21K token）
- Sentry：5 个工具（约 3K token）
- Grafana：5 个工具（约 3K token）
- Splunk：2 个工具（约 2K token）

这是 58 个工具，在对话开始前就消耗约 55K token。再加更多 server 如 Jira（单独就约 17K token），很快接近 100K+ token 开销。在 Anthropic，我们见过工具定义在优化前消耗 134K token。

但 token 成本不是唯一问题。最常见失败是错误的工具选择与不正确参数——尤其当工具名称相似时，如 `notification-send-user` vs `notification-send-channel`。

### 我们的方案

与其预先加载全部工具定义，Tool Search Tool 按需发现工具。Claude 只看到当前任务实际需要的工具。

Tool Search Tool 保留 191,300 token 上下文，对比 Claude 传统方法的 122,800。

**传统方法：**

- 预先加载全部工具定义（50+ MCP 工具约 72K token）
- 对话历史与 system prompt 争抢剩余空间
- 总上下文消耗：任何工作开始前约 77K token

**使用 Tool Search Tool：**

- 预先只加载 Tool Search Tool（约 500 token）
- 按需发现工具（3–5 个相关工具，约 3K token）
- 总上下文消耗：约 8.7K token，保留 95% 上下文窗口

这代表 token 使用减少 85%，同时仍可访问完整工具库。内部测试显示，在大型工具库上工作时，MCP 评测准确率显著提升。启用 Tool Search Tool 后，Opus 4 从 49% 提升到 74%，Opus 4.5 从 79.5% 提升到 88.1%。

### Tool Search Tool 如何工作

Tool Search Tool 让 Claude 动态发现工具，而不是预先加载全部定义。你把全部工具定义提供给 API，但用 `defer_loading: true` 标记工具以使其可按需发现。延迟加载的工具最初不会进入 Claude 的上下文。Claude 只看到 Tool Search Tool 本身，以及任何 `defer_loading: false` 的工具（你最关键、最常用的工具）。

当 Claude 需要特定能力时，它搜索相关工具。Tool Search Tool 返回匹配工具的引用，这些引用会在 Claude 的上下文中展开为完整定义。

例如，若 Claude 需要与 GitHub 交互，它搜索 “github”，只有 `github.createPullRequest` 与 `github.listIssues` 被加载——而不是你来自 Slack、Jira 与 Google Drive 的其他 50+ 工具。

这样，Claude 可访问完整工具库，却只为实际需要的工具支付 token 成本。

**Prompt caching 说明：** Tool Search Tool 不会破坏 prompt caching，因为延迟加载的工具完全排除在初始 prompt 之外。它们只在 Claude 搜索后才加入上下文，因此你的 system prompt 与核心工具定义保持可缓存。

**实现：**

```json
{
  "tools": [
    {"type": "tool_search_tool_regex_20251119", "name": "tool_search_tool_regex"},
    {
      "name": "github.createPullRequest",
      "description": "Create a pull request",
      "input_schema": {},
      "defer_loading": true
    }
  ]
}
```

对 MCP server，你可以延迟加载整个 server，同时保持特定高频工具加载：

```json
{
  "type": "mcp_toolset",
  "mcp_server_name": "google-drive",
  "default_config": {"defer_loading": true},
  "configs": {
    "search_files": {
      "defer_loading": false
    }
  }
}
```

Claude 开发者平台开箱提供基于 regex 与 BM25 的搜索工具，你也可以用嵌入或其他策略实现自定义搜索工具。

### 何时使用 Tool Search Tool

像任何架构决策一样，启用 Tool Search Tool 涉及权衡。该功能在工具调用前增加搜索步骤，因此当上下文节省与准确率提升超过额外延迟时，ROI 最好。

**适合使用时：**

- 工具定义消耗 >10K token
- 遇到工具选择准确率问题
- 构建带多个 server 的 MCP 驱动系统
- 有 10+ 可用工具

**收益较小时：**

- 小工具库（<10 工具）
- 所有工具在每个会话中频繁使用
- 工具定义紧凑

## Programmatic Tool Calling

### 挑战

随着工作流变复杂，传统工具调用产生两个根本问题：

**中间结果导致的上下文污染：** 当 Claude 分析 10MB 日志文件找错误模式时，整个文件进入其上下文窗口，尽管 Claude 只需要错误频率摘要。跨多表获取客户数据时，每条记录无论相关性都在上下文中累积。这些中间结果消耗大量 token 预算，并可能把重要信息完全挤出上下文窗口。

**推理开销与手工综合：** 每次工具调用需要完整模型推理 pass。收到结果后，Claude 必须「扫一眼」数据以提取相关信息，推理各部分如何拼合，并决定下一步——全部通过自然语言处理。五工具工作流意味着五次推理 pass，加上 Claude 解析每个结果、比较值并综合结论。这既慢又易错。

### 我们的方案

Programmatic Tool Calling 使 Claude 通过代码而非逐次 API 往返来编排工具。Claude 不再一次请求一个工具、每个结果都返回其上下文，而是编写调用多个工具、处理其输出并控制哪些信息实际进入上下文窗口的代码。

Claude 擅长写代码；让它用 Python 而非自然语言工具调用表达编排逻辑，你得到更可靠、精确的控制流。循环、条件、数据变换与错误处理在代码中全部显式，而非隐含在 Claude 的推理中。

### 示例：预算合规检查

考虑一个常见业务任务：「哪些团队成员超出了 Q3 差旅预算？」

你有三个可用工具：

- `get_team_members(department)` — 返回含 ID 与级别的团队成员列表
- `get_expenses(user_id, quarter)` — 返回用户的费用明细
- `get_budget_by_level(level)` — 返回某员工级别的预算限额

**传统方法：**

1. 获取团队成员 → 20 人
2. 对每人获取其 Q3 费用 → 20 次工具调用，每次返回 50–100 条明细（机票、酒店、餐饮、收据）
3. 按员工级别获取预算限额
4. 所有这些进入 Claude 的上下文：2,000+ 条费用明细（50 KB+）
5. Claude 手工汇总每人费用、查找预算、将费用与预算限额比较
6. 更多与模型的往返，显著上下文消耗

**使用 Programmatic Tool Calling：**

每个工具结果不再返回 Claude，Claude 编写编排整个工作流的 Python 脚本。脚本在 Code Execution 工具（沙箱环境）中运行，在需要你的工具结果时暂停。当你通过 API 返回工具结果时，它们由脚本处理而非被模型消费。脚本继续执行，Claude 只看到最终输出。

Programmatic Tool Calling 使 Claude 通过代码而非逐次 API 往返编排工具，并允许并行工具执行。预算合规任务上 Claude 的编排代码大致如下：

```python
team = await get_team_members("engineering")

# 为每个唯一级别获取预算
levels = list(set(m["level"] for m in team))
budget_results = await asyncio.gather(*[
    get_budget_by_level(level) for level in levels
])

# 创建查找字典
budgets = {level: budget for level, budget in zip(levels, budget_results)}

# 并行获取全部费用
expenses = await asyncio.gather(*[
    get_expenses(m["id"], "Q3") for m in team
])

# 找出超出差旅预算的员工
exceeded = []
for member, exp in zip(team, expenses):
    budget = budgets[member["level"]]
    total = sum(e["amount"] for e in exp)
    if total > budget["travel_limit"]:
        exceeded.append({
            "name": member["name"],
            "spent": total,
            "limit": budget["travel_limit"]
        })

print(json.dumps(exceeded))
```

Claude 的上下文只收到最终结果：超出预算的两到三人。2,000+ 条明细、中间汇总与预算查找不影响 Claude 的上下文，将消耗从 200KB 原始费用数据降到仅 1KB 结果。

效率收益可观：

- **Token 节省：** 通过把中间结果挡在 Claude 上下文外，PTC 大幅降低 token 消耗。复杂研究任务上平均使用从 43,588 降到 27,297 token，减少 37%。
- **降低延迟：** 每次 API 往返需要模型推理（数百毫秒到数秒）。当 Claude 在单个代码块中编排 20+ 工具调用时，你消除 19+ 次推理 pass。API 处理工具执行而无需每次返回模型。
- **提升准确率：** 通过写显式编排逻辑，Claude 比用自然语言在多个工具结果间周旋时犯更少错误。内部知识检索从 25.6% 提升到 28.5%；GIA 基准从 46.5% 到 51.2%。

生产工作流涉及杂乱数据、条件逻辑与需要扩展的操作。Programmatic Tool Calling 让 Claude 以程序方式处理该复杂度，同时把注意力保持在可行动结果而非原始数据处理上。

### Programmatic Tool Calling 如何工作

**1. 将工具标记为可从代码调用**

把 `code_execution` 加入 tools，并设置 `allowed_callers` 以 opt-in 工具进行程序化执行：

```json
{
  "tools": [
    {
      "type": "code_execution_20250825",
      "name": "code_execution"
    },
    {
      "name": "get_team_members",
      "description": "Get all members of a department...",
      "input_schema": {},
      "allowed_callers": ["code_execution_20250825"]
    },
    {
      "name": "get_expenses"
    },
    {
      "name": "get_budget_by_level"
    }
  ]
}
```

API 将这些工具定义转换为 Claude 可调用的 Python 函数。

**2. Claude 编写编排代码**

不再一次请求一个工具，Claude 生成 Python 代码：

```json
{
  "type": "server_tool_use",
  "id": "srvtoolu_abc",
  "name": "code_execution",
  "input": {
    "code": "team = get_team_members('engineering')\n..."
  }
}
```

**3. 工具执行而不进入 Claude 的上下文**

当代码调用 `get_expenses()` 时，你收到带 `caller` 字段的工具请求：

```json
{
  "type": "tool_use",
  "id": "toolu_xyz",
  "name": "get_expenses",
  "input": {"user_id": "emp_123", "quarter": "Q3"},
  "caller": {
    "type": "code_execution_20250825",
    "tool_id": "srvtoolu_abc"
  }
}
```

你提供结果，它在 Code Execution 环境中处理，而非 Claude 的上下文。该请求-响应循环对代码中的每次工具调用重复。

**4. 只有最终输出进入上下文**

代码跑完后，只有代码结果返回 Claude：

```json
{
  "type": "code_execution_tool_result",
  "tool_use_id": "srvtoolu_abc",
  "content": {
    "stdout": "[{\"name\": \"Alice\", \"spent\": 12500, \"limit\": 10000}...]"
  }
}
```

这是 Claude 看到的全部，而不是途中处理的 2000+ 条费用明细。

### 何时使用 Programmatic Tool Calling

Programmatic Tool Calling 向工作流增加代码执行步骤。当 token 节省、延迟改进与准确率收益可观时，这份额外开销才划算。

**最有收益时：**

- 处理大数据集，你只需要聚合或摘要
- 运行带三个或更多依赖工具调用的多步工作流
- 在 Claude 看到结果前过滤、排序或变换工具结果
- 处理中间数据不应影响 Claude 推理的任务
- 跨许多项运行并行操作（例如检查 50 个端点）

**收益较小时：**

- 做简单的单工具调用
- 任务中 Claude 应看到并推理所有中间结果
- 运行小响应的快速查找

## Tool Use Examples

### 挑战

JSON Schema 擅长定义结构——类型、必填字段、允许的枚举——但无法表达使用模式：何时包含可选参数、哪些组合有意义，或你的 API 期望什么约定。

考虑支持工单 API：

```json
{
  "name": "create_ticket",
  "input_schema": {
    "properties": {
      "title": {"type": "string"},
      "priority": {"enum": ["low", "medium", "high", "critical"]},
      "labels": {"type": "array", "items": {"type": "string"}},
      "reporter": {
        "type": "object",
        "properties": {
          "id": {"type": "string"},
          "name": {"type": "string"},
          "contact": {
            "type": "object",
            "properties": {
              "email": {"type": "string"},
              "phone": {"type": "string"}
            }
          }
        }
      },
      "due_date": {"type": "string"},
      "escalation": {
        "type": "object",
        "properties": {
          "level": {"type": "integer"},
          "notify_manager": {"type": "boolean"},
          "sla_hours": {"type": "integer"}
        }
      }
    },
    "required": ["title"]
  }
}
```

schema 定义何为有效，但留下关键问题未答：

- **格式歧义：** `due_date` 应使用 “2024-11-06”、“Nov 6, 2024” 还是 “2024-11-06T00:00:00Z”？
- **ID 约定：** `reporter.id` 是 UUID、“USR-12345” 还是只是 “12345”？
- **嵌套结构用法：** 何时 Claude 应填充 `reporter.contact`？
- **参数关联：** `escalation.level` 与 `escalation.sla_hours` 如何与 priority 相关？

这些歧义可导致格式错误的工具调用与不一致的参数使用。

### 我们的方案

Tool Use Examples 让你直接在工具定义中提供示例工具调用。不再仅依赖 schema，你向 Claude 展示具体使用模式：

```json
{
  "name": "create_ticket",
  "input_schema": {},
  "input_examples": [
    {
      "title": "Login page returns 500 error",
      "priority": "critical",
      "labels": ["bug", "authentication", "production"],
      "reporter": {
        "id": "USR-12345",
        "name": "Jane Smith",
        "contact": {
          "email": "jane@acme.com",
          "phone": "+1-555-0123"
        }
      },
      "due_date": "2024-11-06",
      "escalation": {
        "level": 2,
        "notify_manager": true,
        "sla_hours": 4
      }
    },
    {
      "title": "Add dark mode support",
      "labels": ["feature-request", "ui"],
      "reporter": {
        "id": "USR-67890",
        "name": "Alex Chen"
      }
    },
    {
      "title": "Update API documentation"
    }
  ]
}
```

从这三个示例，Claude 学到：

- **格式约定：** 日期用 YYYY-MM-DD，用户 ID 遵循 USR-XXXXX，标签用 kebab-case
- **嵌套结构模式：** 如何构造带嵌套 contact 对象的 reporter 对象
- **可选参数关联：** 关键 bug 有完整联系信息 + 紧 SLA 的升级；功能请求有 reporter 但无 contact/升级；内部任务只有 title

在我们自己的内部测试中，工具使用示例把复杂参数处理上的准确率从 72% 提升到 90%。

### 何时使用 Tool Use Examples

Tool Use Examples 向工具定义增加 token，因此当准确率提升超过额外成本时最有价值。

**最有收益时：**

- 复杂嵌套结构，有效 JSON 并不意味着正确用法
- 有许多可选参数且包含模式很重要的工具
- 有 schema 未捕获的领域特定约定的 API
- 相似工具，示例澄清该用哪一个（例如 `create_ticket` vs `create_incident`）

**收益较小时：**

- 用法明显的简单单参数工具
- Claude 已理解的标准格式如 URL 或邮箱
- 由 JSON Schema 约束更好处理的校验关注点

## 最佳实践

构建采取真实世界动作的 agent，意味着同时处理规模、复杂度与精度。这三项功能协同解决工具使用工作流中的不同瓶颈。以下是如何有效组合它们。

### 策略性分层功能

并非每个 agent 对给定任务都需要三项功能。从最大瓶颈开始：

- 工具定义导致的上下文膨胀 → Tool Search Tool
- 大型中间结果污染上下文 → Programmatic Tool Calling
- 参数错误与格式错误调用 → Tool Use Examples

这种聚焦方法让你解决限制 agent 性能的特定约束，而不是预先增加复杂度。

然后按需分层额外功能。它们互补：Tool Search Tool 确保找到正确工具，Programmatic Tool Calling 确保高效执行，Tool Use Examples 确保正确调用。

### 为更好发现设置 Tool Search Tool

工具搜索匹配名称与描述，因此清晰、描述性定义提升发现准确率。

```javascript
// 好
{
  "name": "search_customer_orders",
  "description": "Search for customer orders by date range, status, or total amount. Returns order details including items, shipping, and payment info."
}

// 差
{
  "name": "query_db_orders",
  "description": "Execute order query"
}
```

加入 system prompt 指导，使 Claude 知道有什么可用：

```
You have access to tools for Slack messaging, Google Drive file management,
Jira ticket tracking, and GitHub repository operations. Use the tool search
to find specific capabilities.
```

保持三到五个最常用工具始终加载，其余延迟。这在常见操作的即时访问与其他一切的按需发现之间取得平衡。

### 为正确执行设置 Programmatic Tool Calling

由于 Claude 写代码解析工具输出，请清晰文档化返回格式。这帮助 Claude 写正确解析逻辑：

```json
{
  "name": "get_orders",
  "description": "Retrieve orders for a customer.\nReturns:\nList of order objects, each containing:\n- id (str): Order identifier\n- total (float): Order total in USD\n- status (str): One of 'pending', 'shipped', 'delivered'\n- items (list): Array of {sku, quantity, price}\n- created_at (str): ISO 8601 timestamp"
}
```

对受益于程序化编排的工具 opt-in：

- 可并行运行的工具（独立操作）
- 可安全重试的操作（幂等）

### 为参数准确率设置 Tool Use Examples

为行为清晰性精心制作示例：

- 使用真实数据（真实城市名、合理价格，而非 “string” 或 “value”）
- 用最小、部分与完整规格模式展示多样性
- 保持简洁：每个工具 1–5 个示例
- 聚焦歧义（仅在正确用法从 schema 不明显时添加示例）

## 开始使用

这些功能以 beta 提供。要启用它们，添加 beta header 并包含你需要的工具：

```python
client.beta.messages.create(
    betas=["advanced-tool-use-2025-11-20"],
    model="claude-sonnet-4-5-20250929",
    max_tokens=4096,
    tools=[
        {"type": "tool_search_tool_regex_20251119", "name": "tool_search_tool_regex"},
        {"type": "code_execution_20250825", "name": "code_execution"},
        # 你的工具带 defer_loading、allowed_callers 与 input_examples
    ]
)
```

详细 API 文档与 SDK 示例，参见我们的：

- Tool Search Tool 的文档与 cookbook
- Programmatic Tool Calling 的文档与 cookbook
- Tool Use Examples 的文档

这些功能把工具使用从简单函数调用推向智能编排。随着 agent 处理跨数十工具与大数据集的更复杂工作流，动态发现、高效执行与可靠调用成为基础。

我们很期待看到你构建的东西。

## 致谢

作者：Bin Wu，贡献者包括 Adam Jones、Artur Renault、Henry Tay、Jake Noble、Noah Picard、Sam Jiang 与 Claude Developer Platform 团队。这项工作建立在 Chris Gorgolewski、Daniel Jiang、Jeremy Fox 与 Mike Lambert 的基础研究之上。我们也从整个 AI 生态汲取灵感，包括 Joel Pobar 的 LLMVM、Cloudflare 的 Code Mode 与 Code Execution as MCP。特别感谢 Andy Schumeister、Hamish Kerr、Keir Bradwell、Matt Bleifer 与 Molly Vorwerck 的支持。
