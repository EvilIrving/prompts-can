# Podcast Summarizer Web 项目重构计划

## 一、技术栈选型

### 后端

- **框架**: FastAPI (现代、快速、自动生成 API 文档)
- **数据库**: SQLite (轻量)
- **ORM**: SQLAlchemy 2.0 (异步支持)
- **任务队列**: Celery + Redis (后台任务处理)

### 前端

- **框架**: React 18 + Vite
- **UI 框架**: Tailwind CSS
- **状态管理**: Zustand (轻量简洁)
- **HTTP 客户端**: Axios
- **路由**: TanStack Router（也可通过状态控制实现单视图）

### 部署

- **容器化**: Docker + Docker Compose
- **服务运行**: Uvicorn

---

## 二、项目结构设计

```
podcast-summarizer/
├── backend/                      # 后端代码
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI 应用入口
│   │   ├── config.py            # 配置管理
│   │   ├── database.py          # 数据库连接
│   │   ├── models/              # 数据模型
│   │   │   ├── __init__.py
│   │   │   ├── subscription.py  # RSS 订阅模型
│   │   │   ├── task.py          # 任务模型
│   │   │   └── config.py        # 配置模型
│   │   ├── schemas/             # Pydantic 模式（请求/响应）
│   │   │   ├── subscription.py
│   │   │   ├── task.py
│   │   │   └── response.py
│   │   ├── api/                 # API 路由
│   │   │   ├── __init__.py
│   │   │   ├── subscriptions.py # 订阅管理 API
│   │   │   ├── tasks.py         # 任务管理 API
│   │   │   ├── downloads.py     # 下载 API
│   │   │   └── settings.py      # 设置 API
│   │   ├── services/            # 业务逻辑层
│   │   │   ├── rss_service.py   # RSS 解析服务
│   │   │   ├── download_service.py
│   │   │   ├── transcription_service.py
│   │   │   └── summarization_service.py
│   │   ├── workers/             # Celery 任务
│   │   │   ├── __init__.py
│   │   │   └── processor.py     # 音频处理任务
│   │   └── utils/               # 工具函数
│   ├── tests/                   # 测试
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/                     # 前端代码
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── router/              # TanStack Router 路由配置
│   │   ├── store/               # Zustand 状态管理
│   │   ├── pages/               # 页面组件
│   │   │   ├── Dashboard.jsx    # 仪表盘
│   │   │   ├── Subscriptions.jsx# 订阅管理
│   │   │   ├── Tasks.jsx        # 任务列表
│   │   │   ├── NewTask.jsx      # 新建任务
│   │   │   └── Settings.jsx     # 设置
│   │   ├── components/          # 可复用组件
│   │   ├── api/                 # API 调用封装
│   │   └── index.css            # Tailwind CSS
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── Dockerfile
│
├── downloads/                    # 下载文件存储
├── data/                         # 数据库文件
├── logs/                         # 日志目录
├── docker-compose.yml            # Docker 编排
└── README.md
```

---

## 三、功能模块规划

### 1. Dashboard 仪表盘

- 统计信息（总订阅数、待处理任务、已完成任务）
- 最近任务列表

### 2. 订阅管理

- ✅ 添加 RSS 订阅（名称、URL、启用状态）
- ✅ 编辑/删除订阅
- ✅ 查看更新目录（最新 N 期列表，仅展示）
- ❌ 不需要：批量导入导出 OPML、订阅详情页面

### 3. 任务管理

- **新建任务**：
  - URL 下载（YouTube、播客直链等）
  - 本地文件上传
  - 从订阅选择特定期数
  - 所有下载/转写仅通过手动触发，避免不想看的节目被自动拉取
- **任务队列**：
  - 查看排队中/进行中/已完成/失败任务
  - 取消任务、重试失败任务
  - 批量操作
  - GPU 转写任务支持配置并发数，避免显存不足；Celery worker 节点可以通过配置复制数量
- **任务详情**：
  - 转写文本/AI 总结可在 Web 页面预览（只读，不能编辑）
  - 下载音频/文本
  - **关键**: 在 AI 分析前可以编辑 Prompt（基于 summarizer.py 的分析 prompt）
 - **错误治理**：明确捕捉 yt-dlp 下载失败、Whisper 转写失败（模型加载/内存）、Claude API 超时/用尽、RSS 解析失败等情况，并在任务中记录失败原因和建议动作

### 4. 系统设置

- API Key 配置（Anthropic、LongCat 等）
  - 所有 API Key 仅保存在本地，不同步到远程或日志
  - 支持 OpenAI/Anthropic 的标准格式配置，如果需要接入非标准接口，可手动填写 `baseUrl`、`apiKey`、`model` 三项即可
- 下载路径配置：
  - 默认在下载目录内创建 `summaries/` 子目录来保存最终输出文件
- 语言偏好设置：支持中文/英文，默认中文
- 清理策略（只保留最终的总结 `*.md`，其他中间文件完成后清理）

---

## 四、API 设计

### RESTful API 端点

```
# 订阅管理
GET    /api/subscriptions          # 获取所有订阅
POST   /api/subscriptions          # 添加订阅
GET    /api/subscriptions/{id}     # 获取订阅详情
PUT    /api/subscriptions/{id}     # 更新订阅
DELETE /api/subscriptions/{id}     # 删除订阅
POST   /api/subscriptions/{id}/refresh  # 刷新订阅
GET    /api/subscriptions/{id}/episodes # 获取期数列表

# 任务管理
GET    /api/tasks                  # 获取任务列表
POST   /api/tasks                  # 创建任务
GET    /api/tasks/{id}             # 获取任务详情
DELETE /api/tasks/{id}             # 删除任务
POST   /api/tasks/{id}/cancel      # 取消任务
POST   /api/tasks/{id}/retry       # 重试任务
GET    /api/tasks/{id}/transcript  # 获取转写文本
GET    /api/tasks/{id}/summary     # 获取总结

# 下载管理
POST   /api/downloads/url          # 从 URL 下载
POST   /api/downloads/upload       # 上传本地文件

# 系统设置
GET    /api/settings               # 获取设置
PUT    /api/settings               # 更新设置
GET    /api/stats                  # 获取统计信息
```

---

## 五、数据库设计

### 表结构

#### subscriptions (订阅表)

```sql
- id: Integer (PK)
- name: String
- rss_url: String
- enabled: Boolean
- last_checked: DateTime
- created_at: DateTime
- updated_at: DateTime
```

#### tasks (任务表)

```sql
- id: Integer (PK)
- title: String
- source_type: Enum ('url', 'file', 'rss')
- source_url: String (nullable)
- file_path: String (nullable)
- subscription_id: Integer (FK, nullable)
- episode_id: String (nullable)
- status: Enum ('pending', 'processing', 'completed', 'failed')
- progress: Integer (0-100)
- transcript_path: String (nullable)
- summary_path: String (nullable)
- error_message: Text (nullable)
- created_at: DateTime
- completed_at: DateTime (nullable)
```

#### settings (配置表)

```sql
- key: String (PK)
- value: Text
- description: String (nullable)
```

---

## 六、实施步骤

### 阶段一：后端基础

1. - 搭建 FastAPI 项目骨架，创建基础目录结构
2. - 配置 SQLite 数据库 + SQLAlchemy ORM，编写数据模型
3. - 实现订阅管理 CRUD API（增删改查）
4. - 集成现有下载/转写/总结逻辑到 Service 层
5. - 实现 Celery 任务队列，创建后台处理任务
6. - 编写单元测试（pytest），覆盖核心 API

### 阶段二：前端基础

1. - 搭建 React 18 + Vite + Tailwind CSS 项目
2. - 配置 TanStack Router + Zustand 状态管理
3. - Dashboard 仪表盘页面（统计卡片 + 任务列表）
4. - 订阅管理页面（列表 + 表单 + 操作）
5. - API 调用封装（axios + 自定义 hooks）
6. - 前端自测，修复 UI bug

### 阶段三：核心功能

1. - 任务管理页面（列表 + 状态展示 + 操作）
2. - 新建任务页面（URL 输入 + 文件上传 + 订阅选择）
3. - Prompt 编辑功能（在 AI 分析前介入，基于 summarizer.py）
4. - 配置转写并发与错误治理（GPU 显存限制、yt-dlp/Whisper/Claude/RSS 异常的检测与提示）
5. - 任务状态通过 Server-Sent Events（只采用 SSE）实时推送，避免轮询，事件中带上下载开始/完成、模型加载、语言检测、转写进度等阶段标记，前端据此更新进度条与提示
6. - 端到端测试，确保流程通畅

### 阶段四：部署策略

1. - 本地环境运行（Uvicorn + Celery worker + 简易 logging），保证第一阶段可不借助容器独立调试
2. - 容器化与 Compose（Dockerfile + docker-compose.yml），将后端、前端、Redis、worker 一起部署
3. - 完善测试用例（后端 + 前端）
4. - 编写部署/上线说明
5. - 整体联调，修复最后 bug

---

## 七、简化特性（去繁就简）

### ✅ 必要功能

- **异步任务队列**: Celery + Redis，支持并发任务和可调节的转写并发数，保护 GPU 显存
- **Prompt 编辑**: AI 分析前可干预，定制化输出
- **实时状态推送**: WebSocket/SSE 持续通知任务进度，避免抢占性轮询
  - **进度分段反馈**: SSE 事件承载包括下载准备、模型加载、语言探测、转写段落完成在内的进度信息，确保前端可以及时感知每一步状态
- **清理策略**: 仅保留最终总结 `*.md`，中间生成的音频/文本/临时文件完成即清理

### ❌ 不需要

- ~~进程管理 Gunicorn~~: Uvicorn 单进程足够
- ~~系统状态监控~~: 不显示磁盘/API 配额
- ~~自动定时下载~~: 只在手动发起任务后才下载内容
- ~~简单轮询~~: 通过实时推送替代
- ~~复杂通知系统~~: 不需要邮件/浏览器通知
- ~~断点续传~~: 失败重试即可

---

## 八、下一步行动

1. **立即开始**: 创建后端 FastAPI 骨架（requirements.txt, app/main.py）
2. **第 2 步**: 数据库模型设计（models/task.py, models/subscription.py）
3. **第 3 步**: 核心 API 实现（/api/subscriptions, /api/tasks）
4. **第 4 步**: React 前端搭建（pnpm create vite@latest frontend -- --template react）
5. **第 5 步**: 前后端联调，跑通 MVP 流程

---

## 十、测试策略

### 后端测试（pytest）

```bash
# 运行所有测试
pytest backend/tests/

# 带覆盖率报告
pytest --cov=app backend/tests/
```

**测试覆盖**:

- API 端点测试（使用 TestClient）
- Service 层业务逻辑测试
- Celery 任务测试（mock 外部依赖）
- 数据库操作测试（SQLite 内存模式）

### 前端测试（Vitest + React Testing Library）

```bash
# 运行测试
pnpm test

# 端到端测试（可选）
pnpm test:e2e
```

**测试覆盖**:

- 组件渲染测试
- 用户交互测试（点击、表单提交）
- API 调用 mock 测试
- 路由跳转测试

### 自测清单

- [ ] 添加订阅成功，列表实时更新
- [ ] 删除订阅后，相关任务不受影响
- [ ] URL 下载任务从创建到完成状态流转正确
- [ ] Prompt 编辑后，AI 总结使用新 prompt
- [ ] 任务状态通过 WebSocket/SSE 实时更新
- [ ] Docker 部署后，所有功能正常

---

## 十一、当前代码保留与重构

现有的 Python 脚本代码将作为后端服务的核心处理逻辑：

### 直接集成

- `downloader.py` → `backend/app/services/download_service.py`
- `transcriber.py` → `backend/app/services/transcription_service.py`
- `summarizer.py` → `backend/app/services/summarization_service.py`
- `rss_parser.py` → `backend/app/services/rss_service.py`

### 重构为数据库模型

- `subscriptions.py` → `backend/app/models/subscription.py` + CRUD operations

### 保持不变

- `smart_podcast.py` → 可作为 CLI 工具独立使用
- `env_check.py` → 保留用于环境检测

### 数据迁移策略

当前仍使用 `subscriptions.json` 存储数据，迁移到 SQLite 的动作会在 Web 阶段由后端 API 写入新模型时一步完成，不打乱现有脚本使用。

所有现有功能都将被保留并增强，以支持 Web 界面和 API 访问。