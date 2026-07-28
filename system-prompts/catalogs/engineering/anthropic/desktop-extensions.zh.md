# Claude Desktop Extensions：一键安装 MCP 服务器

**原文：** https://www.anthropic.com/engineering/desktop-extensions  
**公司：** Anthropic  
**类型：** Engineering  
---

Desktop Extensions 让安装 MCP 服务器像点一下按钮一样简单。本文分享技术架构，以及如何做出好用的扩展。

### 文件扩展名更新

**2025 年 9 月 11 日**

Claude Desktop Extensions 现使用 `.mcpb`（MCP Bundle）文件扩展名，取代原先的 `.dxt`。已有的 `.dxt` 扩展仍可继续使用，但我们建议开发者对新扩展使用 `.mcpb`。功能完全不变——这只是命名约定更新。

---

去年我们发布 Model Context Protocol（MCP，模型上下文协议）后，开发者构建了大量出色的本地服务器，让 Claude 能访问从文件系统到数据库的一切。但我们不断听到同一类反馈：安装太复杂。用户需要开发者工具，要手动编辑配置文件，还经常卡在依赖问题上。

今天，我们推出 **Desktop Extensions（桌面扩展）**——一种新的打包格式，让安装 MCP 服务器像点一下按钮一样简单。

## 解决 MCP 安装问题

本地 MCP 服务器为 Claude Desktop 用户解锁强大能力：与本地应用交互、访问私有数据、集成开发工具——同时把数据留在用户机器上。但当前安装流程制造了显著障碍：

- **需要开发者工具**：用户需要安装 Node.js、Python 或其它运行时
- **手动配置**：每个服务器都要编辑 JSON 配置文件
- **依赖管理**：用户必须解决包冲突与版本不匹配
- **无发现机制**：找有用的 MCP 服务器要去 GitHub 搜索
- **更新复杂**：保持服务器最新意味着手动重装

这些摩擦点意味着：尽管 MCP 服务器很强大，对非技术用户仍大体不可用。

## 引入 Desktop Extensions

Desktop Extensions（`.mcpb` 文件）通过把整个 MCP 服务器——包括所有依赖——打成单个可安装包来解决这些问题。对用户来说变化如下：

**之前：**

```bash
# 先安装 Node.js
npm install -g @example/mcp-server
# 手动编辑 ~/.claude/claude_desktop_config.json
# 重启 Claude Desktop
# 希望能用
```

**之后：**

1. 下载一个 `.mcpb` 文件  
2. 双击用 Claude Desktop 打开  
3. 点击「Install」  

就这样。不需要终端、不需要配置文件、没有依赖冲突。

## 架构概览

Desktop Extension 是一个 zip 归档，包含本地 MCP 服务器以及 `manifest.json`，后者描述 Claude Desktop 及其它支持桌面扩展的应用需要知道的一切。

```text
extension.mcpb (ZIP archive)
├── manifest.json          # 扩展元数据与配置
├── server/                # MCP 服务器实现
│   └── [server files]
├── dependencies/          # 所有必需的包/库
└── icon.png               # 可选：扩展图标

# 示例：Node.js Extension
extension.mcpb
├── manifest.json          # 必需：扩展元数据与配置
├── server/                # 服务器文件
│   └── index.js           # 主入口
├── node_modules/          # 捆绑的依赖
├── package.json           # 可选：NPM 包定义
└── icon.png               # 可选：扩展图标

# 示例：Python Extension
extension.mcpb (ZIP file)
├── manifest.json          # 必需：扩展元数据与配置
├── server/                # 服务器文件
│   ├── main.py            # 主入口
│   └── utils.py           # 其它模块
├── lib/                   # 捆绑的 Python 包
├── requirements.txt       # 可选：Python 依赖列表
└── icon.png               # 可选：扩展图标
```

Desktop Extension 中唯一必需的文件是 `manifest.json`。Claude Desktop 处理其余复杂性：

- **内置运行时**：我们随 Claude Desktop 附带 Node.js，消除外部依赖
- **自动更新**：有新版本时扩展会自动更新
- **安全密钥**：API key 等敏感配置存放在操作系统 keychain 中

manifest 包含人类可读信息（名称、描述、作者等）、功能声明（tools、prompts）、用户配置与运行时要求。多数字段可选，因此最小版本很短；实践中，我们预期三种受支持的扩展类型（Node.js、Python、以及经典二进制/可执行文件）都会包含文件：

```json
{
  "mcpb_version": "0.1",
  "name": "my-extension",
  "version": "1.0.0",
  "description": "A simple MCP extension",
  "author": {
    "name": "Extension Author"
  },
  "server": {
    "type": "node",
    "entry_point": "server/index.js",
    "mcp_config": {
      "command": "node",
      "args": [
        "${__dirname}/server/index.js"
      ]
    }
  }
}
```

manifest 规范中有许多便利选项，旨在让本地 MCP 服务器的安装与配置更轻松。服务器配置对象可定义用户配置（以模板字面量形式）以及平台特定覆盖。扩展开发者可以详细声明希望向用户收集何种配置。

来看一个具体例子：manifest 如何帮助配置。在下面的 manifest 中，开发者声明用户需要提供 `api_key`。在用户提供该值之前，Claude 不会启用扩展；会把密钥自动保存在操作系统的密钥库中，并在启动服务器时透明地把 `${user_config.api_key}` 替换为用户提供的值。同理，`${__dirname}` 会被替换为扩展解压目录的完整路径。

```json
{
  "mcpb_version": "0.1",
  "name": "my-extension",
  "version": "1.0.0",
  "description": "A simple MCP extension",
  "author": {
    "name": "Extension Author"
  },
  "server": {
    "type": "node",
    "entry_point": "server/index.js",
    "mcp_config": {
      "command": "node",
      "args": ["${__dirname}/server/index.js"],
      "env": {
        "API_KEY": "${user_config.api_key}"
      }
    }
  },
  "user_config": {
    "api_key": {
      "type": "string",
      "title": "API Key",
      "description": "Your API key for authentication",
      "sensitive": true,
      "required": true
    }
  }
}
```

一个包含大部分可选字段的完整 `manifest.json` 可能如下：

```json
{
  "mcpb_version": "0.1",
  "name": "My MCP Extension",
  "display_name": "My Awesome MCP Extension",
  "version": "1.0.0",
  "description": "A brief description of what this extension does",
  "long_description": "A detailed description that can include multiple paragraphs explaining the extension's functionality, use cases, and features. It supports basic markdown.",
  "author": {
    "name": "Your Name",
    "email": "yourname@example.com",
    "url": "https://your-website.com"
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/your-username/my-mcp-extension"
  },
  "homepage": "https://example.com/my-extension",
  "documentation": "https://docs.example.com/my-extension",
  "support": "https://github.com/your-username/my-extension/issues",
  "icon": "icon.png",
  "screenshots": [
    "assets/screenshots/screenshot1.png",
    "assets/screenshots/screenshot2.png"
  ],
  "server": {
    "type": "node",
    "entry_point": "server/index.js",
    "mcp_config": {
      "command": "node",
      "args": ["${__dirname}/server/index.js"],
      "env": {
        "ALLOWED_DIRECTORIES": "${user_config.allowed_directories}"
      }
    }
  },
  "tools": [
    {
      "name": "search_files",
      "description": "Search for files in a directory"
    }
  ],
  "prompts": [
    {
      "name": "poetry",
      "description": "Have the LLM write poetry",
      "arguments": ["topic"],
      "text": "Write a creative poem about the following topic: ${arguments.topic}"
    }
  ],
  "tools_generated": true,
  "keywords": ["api", "automation", "productivity"],
  "license": "MIT",
  "compatibility": {
    "claude_desktop": ">=1.0.0",
    "platforms": ["darwin", "win32", "linux"],
    "runtimes": {
      "node": ">=16.0.0"
    }
  },
  "user_config": {
    "allowed_directories": {
      "type": "directory",
      "title": "Allowed Directories",
      "description": "Directories the server can access",
      "multiple": true,
      "required": true,
      "default": ["${HOME}/Desktop"]
    },
    "api_key": {
      "type": "string",
      "title": "API Key",
      "description": "Your API key for authentication",
      "sensitive": true,
      "required": false
    },
    "max_file_size": {
      "type": "number",
      "title": "Maximum File Size (MB)",
      "description": "Maximum file size to process",
      "default": 10,
      "min": 1,
      "max": 100
    }
  }
}
```

要查看扩展与 manifest 示例，请参考 MCPB 仓库中的 examples。

`manifest.json` 所有必填与可选字段的完整规范，见我们开源工具链的一部分。

## 构建你的第一个扩展

下面逐步说明如何把现有 MCP 服务器打包成 Desktop Extension。我们以简单的文件系统服务器为例。

### 步骤 1：创建 manifest

首先为服务器初始化 manifest：

```bash
npx @anthropic-ai/mcpb init
```

该交互式工具会询问关于服务器的信息，并生成完整的 `manifest.json`。若想快速得到最基础的 manifest，可加 `--yes` 参数运行。

### 步骤 2：处理用户配置

若服务器需要用户输入（如 API key 或允许的目录），在 manifest 中声明：

```json
"user_config": {
  "allowed_directories": {
    "type": "directory",
    "title": "Allowed Directories",
    "description": "Directories the server can access",
    "multiple": true,
    "required": true,
    "default": ["${HOME}/Documents"]
  }
}
```

Claude Desktop 将：

- 展示友好的配置 UI  
- 在启用扩展前校验输入  
- 安全存储敏感值  
- 按开发者配置，把配置作为参数或环境变量传给服务器  

下面示例把用户配置作为环境变量传入，也可以是参数。

```json
"server": {
  "type": "node",
  "entry_point": "server/index.js",
  "mcp_config": {
    "command": "node",
    "args": ["${__dirname}/server/index.js"],
    "env": {
      "ALLOWED_DIRECTORIES": "${user_config.allowed_directories}"
    }
  }
}
```

### 步骤 3：打包扩展

把一切打成 `.mcpb` 文件：

```bash
npx @anthropic-ai/mcpb pack
```

该命令会：

- 校验你的 manifest  
- 生成 `.mcpb` 归档  

### 步骤 4：本地测试

把 `.mcpb` 文件拖到 Claude Desktop 的 Settings 窗口。你会看到：

- 关于扩展的人类可读信息  
- 所需权限与配置  
- 简单的「Install」按钮  

## 高级功能

### 跨平台支持

扩展可以适配不同操作系统：

```json
"server": {
  "type": "node",
  "entry_point": "server/index.js",
  "mcp_config": {
    "command": "node",
    "args": ["${__dirname}/server/index.js"],
    "platforms": {
      "win32": {
        "command": "node.exe",
        "env": {
          "TEMP_DIR": "${TEMP}"
        }
      },
      "darwin": {
        "env": {
          "TEMP_DIR": "${TMPDIR}"
        }
      }
    }
  }
}
```

### 动态配置

使用模板字面量表示运行时值：

- `${__dirname}`：扩展的安装目录  
- `${user_config.key}`：用户提供的配置  
- `${HOME}`、`${TEMP}`：系统环境变量  

### 功能声明

帮助用户预先了解能力：

```json
"tools": [
  {
    "name": "read_file",
    "description": "Read contents of a file"
  }
],
"prompts": [
  {
    "name": "code_review",
    "description": "Review code for best practices",
    "arguments": ["file_path"]
  }
]
```

## 扩展目录

我们在 Claude Desktop 内置了一个精选扩展目录。用户可浏览、搜索、一键安装——无需搜 GitHub 或自己审查代码。

我们预期 Desktop Extension 规范以及 Claude for macOS / Windows 中的实现会随时间演进；也期待看到扩展以各种创意方式扩展 Claude 的能力。

提交扩展：

1. 确保符合提交表单中的指南  
2. 在 Windows 与 macOS 上测试  
3. 提交你的扩展  
4. 我们的团队会进行质量与安全审查  

## 建设开放生态

我们致力于围绕 MCP 服务器的开放生态，并相信它被多种应用与服务普遍采用使社区受益。与此一致，我们开源了 Desktop Extension 规范、工具链，以及 Claude for macOS 与 Windows 实现 Desktop Extensions 所用的 schema 与关键函数。我们希望 MCPB 格式不仅让本地 MCP 服务器对 Claude 更可移植，也对其他 AI 桌面应用有用。

我们开源了：

- 完整的 MCPB 规范  
- 打包与校验工具  
- 参考实现代码  
- TypeScript 类型与 schema  

这意味着：

- **对 MCP 服务器开发者**：打包一次，在任何支持 MCPB 的地方运行  
- **对应用开发者**：无需从零构建即可增加扩展支持  
- **对用户**：在所有支持 MCP 的应用中获得一致体验  

规范与工具链有意以 0.1 版本发布——我们期待与更广泛社区一起演进与修改该格式。欢迎反馈。

## 安全与企业考量

我们理解扩展会带来新的安全考量，尤其对企业。在 Desktop Extensions 预览版中，我们内置了若干保障：

**对用户**

- 敏感数据留在操作系统 keychain  
- 自动更新  
- 可审计已安装的扩展  

**对企业**

- 支持 Group Policy（Windows）与 MDM（macOS）  
- 可预装经批准的扩展  
- 可拉黑特定扩展或发布者  
- 可完全禁用扩展目录  
- 可部署私有扩展目录  

关于在组织内管理扩展的更多信息，见我们的文档。

## 开始使用

准备好构建自己的扩展了吗？

**对 MCP 服务器开发者**：查阅开发者文档——或在本地 MCP 服务器目录中直接运行：

```bash
npm install -g @anthropic-ai/mcpb
mcpb init
mcpb pack
```

**对 Claude Desktop 用户**：更新到最新版本，在 Settings 中查找 Extensions 区域。

**对企业**：查阅企业文档了解部署选项。

## 用 Claude Code 构建

在 Anthropic 内部，我们发现 Claude 非常擅长在极少干预下构建扩展。若你也想用 Claude Code，建议简要说明扩展要做什么，然后把以下上下文加入 prompt：

```text
I want to build this as a Desktop Extension, abbreviated as "MCPB". Please follow these steps:

1. **Read the specifications thoroughly:**
- https://github.com/anthropics/mcpb/blob/main/README.md - MCPB architecture overview, capabilities, and integration patterns
- https://github.com/anthropics/mcpb/blob/main/MANIFEST.md - Complete extension manifest structure and field definitions
- https://github.com/anthropics/mcpb/tree/main/examples - Reference implementations including a "Hello World" example

2. **Create a proper extension structure:**
- Generate a valid manifest.json following the MANIFEST.md spec
- Implement an MCP server using @modelcontextprotocol/sdk with proper tool definitions
- Include proper error handling and timeout management

3. **Follow best development practices:**
- Implement proper MCP protocol communication via stdio transport
- Structure tools with clear schemas, validation, and consistent JSON responses
- Make use of the fact that this extension will be running locally
- Add appropriate logging and debugging capabilities
- Include proper documentation and setup instructions

4. **Test considerations:**
- Validate that all tool calls return properly structured responses
- Verify manifest loads correctly and host integration works

Generate complete, production-ready code that can be immediately tested. Focus on defensive programming, clear error messages, and following the exact
MCPB specifications to ensure compatibility with the ecosystem.
```

## 结语

Desktop Extensions 代表用户与本地 AI 工具交互方式的根本转变。通过消除安装摩擦，我们让强大的 MCP 服务器对所有人——而不只是开发者——可用。

内部我们用桌面扩展分享高度实验性的 MCP 服务器——有些有趣，有些实用。一个团队实验模型在直接连接 GameBoy 时能走多远，类似我们的「Claude plays Pokémon」研究。我们用 Desktop Extensions 打包了一个扩展，打开流行的 PyBoy GameBoy 模拟器并让 Claude 操控。我们相信，把模型能力连接到用户本机已有的工具、数据与应用，还有无数机会。

我们迫不及待想看你构建什么。曾带来数千个 MCP 服务器的同样创造力，现在只需一键就能触达数百万用户。准备好分享你的 MCP 服务器了吗？提交扩展以供审查。
