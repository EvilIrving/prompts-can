# 用 MCP 做代码执行：构建更高效的 AI Agent（Code execution with MCP）

**原文：** https://www.anthropic.com/engineering/code-execution-with-mcp
**公司：** Anthropic
**类型：** Engineering
---

直接工具调用会为每个定义与结果消耗上下文。Agent 通过写代码来调用工具，扩展性更好。本文说明如何与 MCP 配合使用。

**模型上下文协议（Model Context Protocol, MCP）** 是连接 AI agent 与外部系统的开放标准。传统上，把 agent 接到工具与数据需要为每一对组合做定制集成，造成碎片化与重复劳动，难以扩展真正互联的系统。MCP 提供通用协议——开发者在 agent 中实现一次 MCP，即可解锁整个集成生态。

自 2024 年 11 月发布 MCP 以来，采用迅速：社区已构建数千个 MCP server，所有主流编程语言都有 SDK，业界已把 MCP 当作连接 agent 与工具、数据的事实标准。

如今开发者常构建可访问数十个 MCP server 上成百上千工具的 agent。但随着连接工具增多，预先加载全部工具定义、并让中间结果穿过上下文窗口，会拖慢 agent 并抬高成本。

本文将探讨代码执行如何让 agent 更高效地与 MCP server 交互：处理更多工具，同时使用更少 token。

## 工具导致的过度 token 消耗使 agent 效率下降

随着 MCP 使用规模扩大，有两种常见模式会增加 agent 成本与延迟：

1. 工具定义挤爆上下文窗口；
2. 中间工具结果额外消耗 token。

### 1. 工具定义挤爆上下文窗口

多数 MCP 客户端会把全部工具定义预先直接加载进上下文，用直接工具调用语法暴露给模型。这些工具定义可能像：

```
gdrive.getDocument
Description: Retrieves a document from Google Drive
Parameters:
documentId (required, string): The ID of the document to retrieve
fields (optional, string): Specific fields to return
Returns: Document object with title, body content, metadata, permissions, etc.
```

```
salesforce.updateRecord
Description: Updates a record in Salesforce
Parameters:
objectType (required, string): Type of Salesforce object (Lead, Contact, Account, etc.)
recordId (required, string): The ID of the record to update
data (required, object): Fields to update with their new values
Returns: Updated record object with confirmation
```

工具描述占用更多上下文窗口空间，增加响应时间与成本。当 agent 连接到数千工具时，在阅读请求之前就可能需要处理数十万 token。

### 2. 中间工具结果额外消耗 token

多数 MCP 客户端允许模型直接调用 MCP 工具。例如，你可能对 agent 说：「从 Google Drive 下载我的会议纪要，并附加到 Salesforce 线索上。」

模型会像这样调用：

```
TOOL CALL: gdrive.getDocument(documentId: "abc123")
→ returns "Discussed Q4 goals...\n[full transcript text]"
(loaded into model context)

TOOL CALL: salesforce.updateRecord(
objectType: "SalesMeeting",
recordId: "00Q5f000001abcXYZ",
data: { "Notes": "Discussed Q4 goals...\n[full transcript text written out]" }
)
(model needs to write entire transcript into context again)
```

每个中间结果都必须穿过模型。在本例中，完整通话记录流过两次。一场 2 小时销售会议可能意味着额外处理 50,000 token。更大文档还可能超过上下文窗口限制，打断工作流。

面对大文档或复杂数据结构，模型在工具调用之间复制数据时也更容易出错。

MCP 客户端把工具定义加载进模型上下文窗口，并编排消息循环：每次工具调用与结果都在操作之间穿过模型。

## 用 MCP 做代码执行可提升上下文效率

随着 agent 的代码执行环境越来越常见，一种方案是把 MCP server 呈现为代码 API，而非直接工具调用。Agent 可写代码与 MCP server 交互。该做法同时应对两个挑战：agent 可只加载所需工具，并在执行环境中处理数据，再把结果回传给模型。

实现方式有多种。一种是从已连接的 MCP server 生成全部可用工具的文件树。下面是 TypeScript 实现示例：

```
servers
├── google-drive
│ ├── getDocument.ts
│ ├── ... (other tools)
│ └── index.ts
├── salesforce
│ ├── updateRecord.ts
│ ├── ... (other tools)
│ └── index.ts
└── ... (other servers)
```

然后每个工具对应一个文件，例如：

```typescript
// ./servers/google-drive/getDocument.ts
import { callMCPTool } from "../../../client.js";

interface GetDocumentInput {
  documentId: string;
}

interface GetDocumentResponse {
  content: string;
}

/* Read a document from Google Drive */
export async function getDocument(input: GetDocumentInput): Promise<GetDocumentResponse> {
  return callMCPTool<GetDocumentResponse>('google_drive__get_document', input);
}
```

上面的 Google Drive 到 Salesforce 示例变成如下代码：

```typescript
// Read transcript from Google Docs and add to Salesforce prospect
import * as gdrive from './servers/google-drive';
import * as salesforce from './servers/salesforce';

const transcript = (await gdrive.getDocument({ documentId: 'abc123' })).content;
await salesforce.updateRecord({
  objectType: 'SalesMeeting',
  recordId: '00Q5f000001abcXYZ',
  data: { Notes: transcript }
});
```

Agent 通过探索文件系统发现工具：列出 `./servers/` 目录找到可用 server（如 `google-drive` 与 `salesforce`），再读取所需的具体工具文件（如 `getDocument.ts` 与 `updateRecord.ts`）以理解各工具接口。这样 agent 只需为当前任务加载所需定义。这把 token 用量从 150,000 降到 2,000——时间与成本节省约 **98.7%**。

Cloudflare 发表了类似发现，把用 MCP 做代码执行称为 「Code Mode」。核心洞见相同：LLM 擅长写代码，开发者应利用这一优势，构建更高效地与 MCP server 交互的 agent。

## 用 MCP 做代码执行的收益

用 MCP 做代码执行让 agent 能按需加载工具、在数据到达模型前过滤、并在单步中执行复杂逻辑，从而更高效地使用上下文。该做法还有安全与状态管理方面的收益。

### 渐进式披露（Progressive disclosure）

模型很擅长导航文件系统。把工具呈现为文件系统上的代码，让模型可按需读取工具定义，而不是一次性全部读入。

或者，可在 server 上增加 `search_tools` 工具以查找相关定义。例如，使用上文假设的 Salesforce server 时，agent 搜索 「salesforce」并只加载当前任务所需工具。在 `search_tools` 中加入 detail level 参数，让 agent 选择所需细节级别（仅名称、名称与描述、或带 schema 的完整定义），也有助于节约上下文并高效找工具。

### 上下文高效的工具结果

处理大数据集时，agent 可在代码中过滤与变换结果再返回。考虑获取一张 10,000 行的表格：

```typescript
// Without code execution - all rows flow through context
TOOL CALL: gdrive.getSheet(sheetId: 'abc123')
→ returns 10,000 rows in context to filter manually

// With code execution - filter in the execution environment
const allRows = await gdrive.getSheet({ sheetId: 'abc123' });
const pendingOrders = allRows.filter(row =>
  row["Status"] === 'pending'
);
console.log(`Found ${pendingOrders.length} pending orders`);
console.log(pendingOrders.slice(0, 5)); // Only log first 5 for review
```

Agent 看到 5 行而不是 10,000 行。类似模式适用于聚合、跨多数据源 join，或提取特定字段——都不会撑爆上下文窗口。

### 更强且更省上下文的控制流

循环、条件与错误处理可用熟悉的代码模式完成，而无需把单次工具调用串成链。例如，若你需要 Slack 中的部署通知，agent 可写：

```typescript
let found = false;
while (!found) {
  const messages = await slack.getChannelHistory({ channel: 'C123456' });
  found = messages.some(m => m.text.includes('deployment complete'));
  if (!found) await new Promise(r => setTimeout(r, 5000));
}
console.log('Deployment notification received');
```

这比在 agent 循环中在 MCP 工具调用与 sleep 命令之间来回切换更高效。

此外，写出可被执行的条件树还能节省「首 token 时间」延迟：无需等模型评估 if 语句，agent 可让代码执行环境去做。

### 保护隐私的操作

当 agent 用 MCP 做代码执行时，中间结果默认留在执行环境中。这样 agent 只看到你显式 log 或返回的内容，意味着你不想与模型共享的数据可在工作流中流动，却永不进入模型上下文。

对更敏感的负载，agent harness 可自动对敏感数据做 tokenize。例如，若你需要把客户联系方式从表格导入 Salesforce，agent 写：

```typescript
const sheet = await gdrive.getSheet({ sheetId: 'abc123' });
for (const row of sheet.rows) {
  await salesforce.updateRecord({
    objectType: 'Lead',
    recordId: row.salesforceId,
    data: {
      Email: row.email,
      Phone: row.phone,
      Name: row.name
    }
  });
}
console.log(`Updated ${sheet.rows.length} leads`);
```

MCP 客户端在数据到达模型前拦截并 tokenize PII：

```typescript
// What the agent would see, if it logged the sheet.rows:
[
  { salesforceId: '00Q...', email: '[EMAIL_1]', phone: '[PHONE_1]', name: '[NAME_1]' },
  { salesforceId: '00Q...', email: '[EMAIL_2]', phone: '[PHONE_2]', name: '[NAME_2]' },
  ...
]
```

然后，当数据在另一次 MCP 工具调用中共享时，通过 MCP 客户端中的查找做 untokenize。真实邮箱、电话与姓名从 Google Sheets 流到 Salesforce，但永不穿过模型。这防止 agent 意外 log 或处理敏感数据。你也可用它定义确定性安全规则，选择数据可从何处流向何处。

### 状态持久化与 Skills

具备文件系统访问的代码执行让 agent 能跨操作保持状态。Agent 可把中间结果写入文件，以便恢复工作并跟踪进度：

```typescript
const leads = await salesforce.query({
  query: 'SELECT Id, Email FROM Lead LIMIT 1000'
});
const csvData = leads.map(l => `${l.Id},${l.Email}`).join('\n');
await fs.writeFile('./workspace/leads.csv', csvData);

// Later execution picks up where it left off
const saved = await fs.readFile('./workspace/leads.csv', 'utf-8');
```

Agent 也可把自有代码持久化为可复用函数。一旦 agent 为某任务开发出可工作代码，可保存该实现供将来使用：

```typescript
// In ./skills/save-sheet-as-csv.ts
import * as gdrive from './servers/google-drive';
export async function saveSheetAsCsv(sheetId: string) {
  const data = await gdrive.getSheet({ sheetId });
  const csv = data.map(row => row.join(',')).join('\n');
  await fs.writeFile(`./workspace/sheet-${sheetId}.csv`, csv);
  return `./workspace/sheet-${sheetId}.csv`;
}

// Later, in any agent execution:
import { saveSheetAsCsv } from './skills/save-sheet-as-csv';
const csvPath = await saveSheetAsCsv('abc123');
```

这与 **Skills** 概念紧密相关：可复用的指令、脚本与资源文件夹，帮助模型在专门任务上提升表现。为这些保存的函数加上 `SKILL.md` 文件，即可形成模型可引用与使用的结构化 skill。随着时间推移，这让你的 agent 构建更高层能力的工具箱，演进其最有效工作所需的脚手架。

需注意，代码执行本身引入复杂度。运行 agent 生成的代码需要带适当沙箱、资源限制与监控的安全执行环境。这些基础设施要求增加运营开销与安全考量，而这是直接工具调用所避免的。应权衡代码执行的收益——更低 token 成本、更低延迟、更好的工具组合——与这些实现成本。

## 总结

MCP 为 agent 连接众多工具与系统提供基础协议。但一旦连接过多 server，工具定义与结果会消耗过多 token，降低 agent 效率。

尽管这里的许多问题感觉新颖——上下文管理、工具组合、状态持久化——它们在软件工程中已有已知解法。代码执行把这些成熟模式应用到 agent，让它们用熟悉的编程构造更高效地与 MCP server 交互。若你实现该做法，我们鼓励你与 MCP 社区分享发现。

## 致谢

本文由 Adam Jones 与 Conor Kelly 撰写。感谢 Jeremy Fox、Jerome Swannack、Stuart Ritchie、Molly Vorwerck、Matt Samuels 与 Maggie Vo 对草稿的反馈。
