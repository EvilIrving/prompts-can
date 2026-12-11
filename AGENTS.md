# md-prompts-can（技能罐 · Can）

个人 Agent 技能、跨 Harness 工程包（`dstack`）、提示词库、模型网关脚本与技术译文真源仓库。总览导读见 `README.md`。

## 1. 仓库结构与全量文档地图

本仓库保留的每一份 `.md` 文档均从本节或对应专题索引直接可达：

- **仓库总览**：`README.md`（独立技能分类速查、`dstack` 说明与 `Prompt 1–13` 导航）。
- **全局工程技能包（本机 `~/.agents/skills/` 软链真源）**：
  - `dstack/`（英文主源）：入口说明 `dstack/README.md`、包级技能 `dstack/SKILL.md`、模型预算配置模板 `dstack/dstack-models.md`、实操教程索引 `dstack/docs/guide/README.md`（覆盖 `01-setup.md` 至 `10-recipes-and-pitfalls.md`）、子代理定义 `dstack/agents/{onacat-agent,comment-sicko}.md`、上游合并与双语校验规则 `dstack/tools/sync-rules.md`，以及 `dstack/skills/` 下的 61 个工程技能（含 `onacat-mode/playbooks/` 22 份行动手册、`onacat-mode/worker.md`、`onacat-mode/references/`、`principle-*` 25 条准则及 `seamless-blend`、`seamless-clean` 等工具技能）。
  - `dstack-cn/`（中文镜像）：与 `dstack/` 文件树和章节结构严格一一对应，入口见 `dstack-cn/README.md`、`dstack-cn/SKILL.md`、`dstack-cn/dstack-models.md`、`dstack-cn/docs/guide/README.md`、`dstack-cn/tools/sync-rules.md`、`dstack-cn/agents/` 与 `dstack-cn/skills/`。
- **独立垂直技能（`skills/`，22 个按需软链或复制的独立单元）**：
  - 对话与记忆：`skills/inquiry/SKILL.md`、`skills/session-summary/SKILL.md`、`skills/task-handoff/SKILL.md`、`skills/project-memory/SKILL.md`、`skills/save-note/SKILL.md`。
  - 界面与视觉：`skills/ui-copy-review/SKILL.md`、`skills/figma-guide/SKILL.md`、`skills/mobile-ios-design/SKILL.md`（含 `references/hig-patterns.md`、`references/ios-navigation.md`、`references/swiftui-components.md`）、`skills/native-feel-cross-platform-desktop/SKILL.md`（含 `README.md`、`checklists/ui-review.md`、`references/platform-conventions.md`）、`skills/dmg-background/SKILL.md`。
  - 浏览器与自动化：`skills/browser-tools/SKILL.md`、`skills/boss-zhipin-assistant/SKILL.md`（含 `references/requirements.md`）、`skills/ai-digest/SKILL.md`、`skills/mole/SKILL.md`（含 `references/commands.md`）。
  - 发布校验：`skills/browser-extension-release/SKILL.md`、`skills/chrome-store-check/SKILL.md`、`skills/ios-release/SKILL.md`。
  - 内容、调研与产品思考：`skills/brand-writing/SKILL.md`、`skills/buying-research/SKILL.md`、`skills/growth/SKILL.md`（含 `reference/init.md`、`reference/launch.md`、`reference/copy.md`、`reference/visuals.md`、`reference/social.md`、`reference/position.md`、`reference/web.md`、`reference/community.md`）、`skills/book-metadata/SKILL.md`、`skills/office-hours/SKILL.md`。
- **提示词成品库（`prompts/`）**：
  - `prompts/agent-prompts.md`：13 条常用专项提示词与网关模型映射表。
  - `prompts/harness-operating-law.md`：生产级总调度底盘（Harness）与子代理上下文防火墙运作法则提示词。
  - `prompts/pi-simplify-提示词.md`：`pi-simplify` `/simplify` 代码精简提示词中文译本。
  - `prompts/translation-prompt.zh.md`：长文档双语配对自动翻译流水线提示词模板。
- **参考文档与速查备忘（`docs/`）**：
  - `docs/chatgpt-goal-directed-effort.md`：高思考预算（High / Extra High）目标导向工作法与防空转协议。
  - `docs/openai-whisper-notes.md`：独立 Conda 环境部署上游 `openai-whisper` 备忘（本机日常优先用 `sensevoice-asr`）。
  - `docs/python-notes.md`：Python 环境管理与常用场景速查表。
  - `docs/yt-dlp-notes.md`：`yt-dlp` 字幕、音轨与浏览器 Cookie 下载指南。
  - `docs/merge-video-guide.md`：`ffmpeg` 多段视频拼接与 H.264 压缩速查。
- **前沿工程精译与目录（`system-prompts/catalogs/`）**：
  - `system-prompts/catalogs/CATALOG.md`：Anthropic × OpenAI 研究、工程与经济文章全量分类目录。
  - `system-prompts/catalogs/engineering/README.md`：工程技术文章中文精译总索引（下辖 `engineering/anthropic/*.zh.md` 25 篇、`engineering/openai/*.zh.md` 14 篇及 `engineering/_source/` 英文抓取源文）。
- **工具链、脚本与子工程（`providers/`、`python/`、`shell/`、`userscripts/`）**：
  - `providers/`：Claude Code（`claudes/`）、Codex（`gpts/`）、Grok（`groks/`）、Pi（`pi/`）网关配置脚本，Pi 协议探测结论见 `providers/pi/README.md`。
  - `python/`：播客下载转写摘要工具与 Web 重构规格 `python/podcast/README.md`，以及 CDP 岗位采集脚本 `python/scraper-boss/`。
  - `shell/`：macOS 新机初始化脚本与配置指南 `shell/mac-init/macos-setup-guide.md`，以及 `skillmesh.sh`、`statusline.sh`、`sync-icloud-configs.sh` 等脚本。
  - `userscripts/`：油猴与浏览器脚本（字体过滤、Reddit 翻译、小宇宙下载）。

## 2. 维护与同步约束

- **`dstack` 真源与双语对齐**：本机 `~/.agents/skills/` 中的全局工程技能直接软链到 `dstack/skills/*`。修改 `dstack/` 内的技能会即时影响本机全局 Agent 行为；改动后须按 `dstack/tools/sync-rules.md` 同步更新 `dstack-cn/` 对应文件，并运行 `dstack/tools/sync-upstream.sh --check` 与 `dstack/tools/cn-verify.sh` 确保无断链、无专有残留且中英文结构严格对齐。
- **独立技能便携性**：`skills/<name>/SKILL.md` 遵循便携 frontmatter（`name`、`description`、可选 `license`），不硬编码特定客户端专有路径；新增或删除 `skills/` 下的独立技能时同步更新 `README.md` 与本文件目录。
- **凭据安全红线**：本仓库包含多平台网关配置与本机初始化模板，严禁写入明文 API Key、Token、Cookie、私人邮箱或真实服务器口令，环境变量统一保留 `$ENV_KEY` 或 `{{PLACEHOLDER}}` 占位。
- **文档无痕治理与 100% 可达**：全仓只保留当前生效的事实，每一份保留的 `.md` 文档都必须从本文件（或其指路的专题索引如 `dstack/README.md`、`system-prompts/catalogs/engineering/README.md`）明确可达，不留游离孤岛文档；向已有文档或技能增补内容走 `seamless-blend` 自然融入原文件语调，剔除过时结论、废弃方案或过渡说明走 `seamless-clean` 彻底抹除且不留痕迹，不再需要的文件直接删除。
