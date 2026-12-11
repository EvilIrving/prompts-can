<div align="center">

# 技能罐 · Can

像一罐饮料易拉罐：里面装好各类 Agent **Skills**、**提示词**等小工具，拷走或软链，拉开即用。

</div>

## 说明

**Can** 只是比喻——仓库这一「罐」里分格存放习惯与片段。每个目录一个习惯：`SKILL.md` 里写步骤和禁区；宁可单份写透，也不要一张包罗万象的总表。根目录 `AGENTS.md`、`CLAUDE.md`、`.gitignore` 随你维护。没有统一安装入口，按需拷贝或软链。

## Skills

共 22 个。没有统一安装入口，按需拷走或软链。

### 对话与记忆

| Skill | 时机 | 作用 |
| :--- | :--- | :--- |
| [`inquiry`](skills/inquiry/SKILL.md) | 只想调查或聊清楚 | 只读检查项目、按证据回答，不改文件也不出实施计划。 |
| [`session-summary`](skills/session-summary/SKILL.md) | 要复盘当前会话 | 如实总结这次对话发生了什么，不写交接包。 |
| [`task-handoff`](skills/task-handoff/SKILL.md) | 要换窗口或换执行者 | 存下当前状态、已完成、待办、阻塞和第一个后续动作。 |
| [`project-memory`](skills/project-memory/SKILL.md) | 要长期记住项目知识 | 将持续有效的决策、约束和经验写入项目根 `PROJECT_MEMORY.md`。 |
| [`save-note`](skills/save-note/SKILL.md) | 要存进个人笔记库 | 把调研结论、操作流程、踩坑记录写进 `~/notes`，也负责从笔记里查。 |

### 界面与视觉

| Skill | 时机 | 作用 |
| :--- | :--- | :--- |
| [`ui-copy-review`](skills/ui-copy-review/SKILL.md) | 要审文案 | 彻查用户可见文案，只输出「A 改成 B」清单。 |
| [`figma-guide`](skills/figma-guide/SKILL.md) | 问 Figma / UI UX / 原型动画 | 以快捷键、批量操作和可扩展结构优先，带从概念到交付的 Figma 设计。 |
| [`mobile-ios-design`](skills/mobile-ios-design/SKILL.md) | 做 iOS 界面 | 按 HIG 与 SwiftUI 的实际模式出设计和实现建议。 |
| [`native-feel-cross-platform-desktop`](skills/native-feel-cross-platform-desktop/SKILL.md) | 桌面应用看着像网页 | 找出 web 味的交互与渲染，改成原生手感。 |
| [`dmg-background`](skills/dmg-background/SKILL.md) | 要 DMG 安装背景 | 设计并接入 macOS 安装器背景图。 |

### 浏览器与自动化

| Skill | 时机 | 作用 |
| :--- | :--- | :--- |
| [`browser-tools`](skills/browser-tools/SKILL.md) | 网页内容抓不全 | 用本机 Chrome + CDP 读真实渲染内容，处理登录、验证、展开、翻页。 |
| [`boss-zhipin-assistant`](skills/boss-zhipin-assistant/SKILL.md) | 要半自动找岗投递 | CDP 接真 Chrome 抓岗位、截图、排优先级、写打招呼语，投递前必须你确认。 |
| [`ai-digest`](skills/ai-digest/SKILL.md) | 要每日 AI 早报 | 从 RSS / GitHub / HN / arXiv / X 等抓素材，写成一篇连贯早报。 |
| [`mole`](skills/mole/SKILL.md) | 要清 Mac 磁盘、卸软件 | 用 Mole CLI 清理、深卸、分析磁盘占用，不自己写清理脚本。 |

### 发布

| Skill | 时机 | 作用 |
| :--- | :--- | :--- |
| [`browser-extension-release`](skills/browser-extension-release/SKILL.md) | 扩展要上多平台 | 打包矩阵、商店文案、隐私页、CI 与 GitHub Release 一条链。 |
| [`chrome-store-check`](skills/chrome-store-check/SKILL.md) | 扩展要上 Chrome 商店 | 上架前专项检查：阻塞项、声明矛盾、问卷答案、商店文案草稿。 |
| [`ios-release`](skills/ios-release/SKILL.md) | iOS 要发版 | 扫代码生成上架就绪清单。 |

### 内容与调研

| Skill | 时机 | 作用 |
| :--- | :--- | :--- |
| [`brand-writing`](skills/brand-writing/SKILL.md) | 写品牌商业分析 | 打磨成可发布的长文或短视频脚本，事实优先核查。 |
| [`buying-research`](skills/buying-research/SKILL.md) | 要买大件 | 拆到部件 / BOM 扒用料，核心参数翻译人话，抓出减配重灾区与硬货差价。 |
| [`growth`](skills/growth/SKILL.md) | 要推广开源或独立项目 | 发布、文案、截图、社交、定位、落地页、社区增长。 |
| [`book-metadata`](skills/book-metadata/SKILL.md) | 整理 txt 书 | 补 frontmatter、纠年份、改名。 |

### 产品思考

| Skill | 时机 | 作用 |
| :--- | :--- | :--- |
| [`office-hours`](skills/office-hours/SKILL.md) | 想法还没写代码 | 两种模式逼问：创业方向用 6 个问题验需求，副业 / 练手做设计脑暴，产出设计文档。 |

## dstack 与 dstack-cn

[`dstack/`](dstack/README.md) 是独立的一整套跨 harness 严格工程 skill 包（61 个 skill、22 个 playbook、25 个 principle，同时作为本机 `~/.agents/skills/` 全局工程技能的软链真源），[`dstack-cn/`](dstack-cn/README.md) 是与之结构一一对应的中文版，上游同步与双语校验规则见 [`dstack/tools/sync-rules.md`](dstack/tools/sync-rules.md)。

整体是一个包，不按上面「一个目录一个习惯」拆开：里面的 skill 互相用相对路径引用（`../onacat-mode/playbooks/`），摊平会全断。安装和使用看 [`dstack/README.md`](dstack/README.md) 与 [`dstack/docs/guide/README.md`](dstack/docs/guide/README.md)。

## Prompts

- [`prompts/agent-prompts.md`](prompts/agent-prompts.md)：常用专项 prompt 合集，一条一个 `## Prompt N`，用的时候整段复制。
- [`prompts/harness-operating-law.md`](prompts/harness-operating-law.md)：通用生产级总调度底盘（Harness）与子代理上下文防火墙运作法则提示词。
- [`prompts/pi-simplify-提示词.md`](prompts/pi-simplify-提示词.md)：`pi-simplify` `/simplify` 代码精简提示词中文对照版。
- [`prompts/translation-prompt.zh.md`](prompts/translation-prompt.zh.md)：长文档双语配对自动翻译流水线提示词模板。

| # | 作用 |
| :--- | :--- |
| [1](#prompt-1) | 品质标准：按获奖作品的标准自检，反复提升到达标 |
| [2](#prompt-2) | 让 agent 用自己的话复述目标与要解决的问题 |
| [3](#prompt-3) | 不估工时，拆成可验证单元并给检查命令与依赖顺序 |
| [4](#prompt-4) | 代码全由 agent 维护，不因工作量大而缩范围 |
| [5](#prompt-5) | 用 subagent 对抗评审方案，含模型清单与核对规则 |
| [6](#prompt-6) | 提交工作区改动：拆提交、写 message、push 前先 fetch |
| [7](#prompt-7) | 用户可见文案彻查，只输出「A 改成 B」清单 |
| [8](#prompt-8) | 全中文、10 句以内、不用列表寒暄的回复风格 |
| [9](#prompt-9) | 参考图转极简手绘线稿 |
| [10](#prompt-10) | 抠图，产出 1:1 透明背景 PNG |
| [11](#prompt-11) | 模型与网关参考：协议、模型表、价格、已知不一致 |
| [12](#prompt-12) | 按源机栈复刻 Mac 终端环境与开发工具链 |
| [13](#prompt-13) | 选购分析：拆产品线与价位档，扒硬件用料，翻成日常影响，点出减配重灾区和话术 |

## 参考文档与配套工具目录

- [`docs/`](docs/)：专题备忘与工作法指南（[`chatgpt-goal-directed-effort.md`](docs/chatgpt-goal-directed-effort.md)、[`openai-whisper-notes.md`](docs/openai-whisper-notes.md)、[`python-notes.md`](docs/python-notes.md)、[`yt-dlp-notes.md`](docs/yt-dlp-notes.md)、[`merge-video-guide.md`](docs/merge-video-guide.md)）。
- [`system-prompts/catalogs/`](system-prompts/catalogs/)：Anthropic × OpenAI 研究与工程文章阅读总表 [`CATALOG.md`](system-prompts/catalogs/CATALOG.md) 及 39 篇工程技术精译索引 [`engineering/README.md`](system-prompts/catalogs/engineering/README.md)。
- [`providers/`](providers/)：跨客户端（Claude Code / Codex / Grok / Pi）模型与中转网关配置脚本及 [`providers/pi/README.md`](providers/pi/README.md)。
- [`python/`](python/)：播客摘要重构规格 [`python/podcast/README.md`](python/podcast/README.md) 与招聘抓取脚本 `python/scraper-boss/`。
- [`shell/`](shell/)：macOS 新机初始化脚本与完整装机指南 [`shell/mac-init/macos-setup-guide.md`](shell/mac-init/macos-setup-guide.md) 及 `skillmesh.sh` 等运维脚本。
- [`userscripts/`](userscripts/)：浏览器用户脚本合集。

## 怎么用

克隆或复制后，把需要的 skill 丢进例如 `~/.claude/skills/<name>/`（以客户端文档为准）；prompt 用 `@` 引用或贴进规则文件。
