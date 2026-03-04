# Podcast Summarizer Web 项目重构计划

## 一、技术栈选型

### 后端
- **框架**: FastAPI (现代、快速、自动生成 API 文档)
- **数据库**: SQLite (轻量)
- **ORM**: SQLAlchemy 2.0 (异步支持)
- **任务队列**: Celery + Redis (后台任务处理)
- **调度器**: APScheduler (定时任务管理)

### 前端
- **框架**: Vue 3 + Vite (轻量、快速)
- **UI 组件库**: Element Plus / Ant Design Vue
- **状态管理**: Pinia
- **HTTP 客户端**: Axios

### 部署
- **容器化**: Docker + Docker Compose
- **进程管理**: Gunicorn + Uvicorn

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
│   │   │   ├── summarization_service.py
│   │   │   └── scheduler.py     # 定时任务调度
│   │   ├── workers/             # Celery 任务
│   │   │   ├── __init__.py
│   │   │   └── processor.py     # 音频处理任务
│   │   └── utils/               # 工具函数
│   ├── tests/                   # 测试
│   ├── alembic/                 # 数据库迁移
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/                     # 前端代码
│   ├── src/
│   │   ├── main.js
│   │   ├── App.vue
│   │   ├── router/              # 路由
│   │   ├── stores/              # Pinia 状态
│   │   ├── views/               # 页面
│   │   │   ├── Dashboard.vue    # 仪表盘
│   │   │   ├── Subscriptions.vue# 订阅管理
│   │   │   ├── Tasks.vue        # 任务列表
│   │   │   ├── NewTask.vue      # 新建任务
│   │   │   └── Settings.vue     # 设置
│   │   ├── components/          # 组件
│   │   └── api/                 # API 调用封装
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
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
- 系统状态（磁盘空间、API 配额）

### 2. 订阅管理
- ✅ 添加 RSS 订阅（名称、URL、启用状态）
- ✅ 编辑/删除订阅
- ✅ 查看订阅详情（最新 N 期）
- ✅ 批量导入/导出 OPML
- ✅ 手动刷新订阅

### 3. 任务管理
- **新建任务**：
  - URL 下载（YouTube、播客直链等）
  - 本地文件上传
  - 从订阅选择特定期数
- **任务队列**：
  - 查看排队中/进行中/已完成/失败任务
  - 取消任务、重试失败任务
  - 批量操作
- **任务详情**：
  - 转写文本查看/编辑
  - AI 总结结果
  - 下载音频/文本

### 4. 定时任务配置
- 为每个订阅设置自动下载频率
  - 每天/每周/每月
  - 自定义 Cron 表达式
- 启用/禁用定时任务
- 立即执行一次

### 5. 系统设置
- API Key 配置（Anthropic、OpenAI 等）
- 下载路径配置
- 语言偏好设置
- 清理策略（自动删除旧文件）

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

# 定时任务
GET    /api/schedules              # 获取所有定时任务
POST   /api/schedules              # 创建定时任务
PUT    /api/schedules/{id}         # 更新定时任务
DELETE /api/schedules/{id}         # 删除定时任务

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

#### schedules (定时任务表)
```sql
- id: Integer (PK)
- subscription_id: Integer (FK)
- cron_expression: String
- enabled: Boolean
- last_run: DateTime (nullable)
- next_run: DateTime (nullable)
```

#### settings (配置表)
```sql
- key: String (PK)
- value: Text
- description: String (nullable)
```

---

## 六、实施步骤

### 阶段一：后端基础 (预计 2-3 天)
1. ✅ 搭建 FastAPI 项目骨架
2. ✅ 配置数据库和 ORM
3. ✅ 实现订阅管理 CRUD API
4. ✅ 集成现有下载/转写/总结逻辑
5. ✅ 实现任务队列（Celery）

### 阶段二：前端基础 (预计 2-3 天)
1. ✅ 搭建 Vue 3 项目
2. ✅ 实现路由和布局
3. ✅ 订阅管理页面
4. ✅ 任务列表和详情页
5. ✅ API 调用封装

### 阶段三：高级功能 (预计 2-3 天)
1. ✅ 定时任务调度器
2. ✅ 文件上传功能
3. ✅ 实时任务进度（WebSocket）
4. ✅ 日志查看器
5. ✅ 批量操作

### 阶段四：优化与部署 (预计 1-2 天)
1. ✅ Docker 容器化
2. ✅ 性能优化
3. ✅ 错误处理和日志
4. ✅ 测试用例
5. ✅ 部署文档

---

## 七、关键特性

### 🔥 实时任务进度
- WebSocket 推送任务状态
- 前端实时更新进度条

### 🔥 断点续传
- 失败任务可从中断点恢复
- 避免重复处理

### 🔥 并发控制
- 限制同时处理的任务数
- 避免资源耗尽

### 🔥 通知系统
- 任务完成时邮件/浏览器通知
- 可配置通知规则

---

## 八、时间估算

**总计：7-11 个工作日**

- MVP 版本（核心功能）：5 天
- 完整功能版：8-10 天
- 优化和测试：2-3 天

---

## 九、下一步行动

1. 创建后端骨架 - FastAPI 项目结构
2. 数据库设计 - 模型和迁移
3. 核心 API - 订阅管理和任务处理
4. 前端界面 - 基础布局和页面

---

## 十、当前代码保留

现有的 Python 脚本代码将作为后端服务的核心处理逻辑：
- `downloader.py` → 集成到 DownloadService
- `transcriber.py` → 集成到 TranscriptionService
- `summarizer.py` → 集成到 SummarizationService
- `subscriptions.py` → 重构为数据库模型
- `rss_parser.py` → 集成到 RssService

所有现有功能都将被保留并增强，以支持 Web 界面和 API 访问。
