---
name: chrome-store-check
description: Audit a Chrome extension before Chrome Web Store submission. Use when the user asks whether an extension is ready to publish, what is missing, wants a pre-submission check, permission or privacy review, CWS questionnaire answers, or a store listing draft. Inspect the actual package and code, report blockers and inconsistencies first, then prepare submission material. For multi-store packaging and release infrastructure, use browser-extension-release instead.
---

# Chrome Store Check

对 Chrome 扩展执行上架前专项检查：先找出阻塞项、缺失项和声明矛盾，再根据已验证的项目事实生成 Chrome Web Store 提交草稿。

本 Skill 不负责上传、发布或多平台打包。需要搭建 Chrome、Edge、Firefox、Safari 和 GitHub Releases 的统一发布体系时，使用 `browser-extension-release`。

## 工作原则

- 代码和最终包体是产品行为的事实来源，README 和旧商店文案只能作为线索。
- 先报告问题，再生成提交材料；不能用完整文案掩盖尚未解决的缺失项。
- 不凭记忆断言当前商店政策、分类、字段限制或素材尺寸。涉及这些内容时，核对 Chrome Web Store 官方文档或当前提交后台，并记录核对来源和日期。
- 无法访问官方文档或提交后台时，将相关结论标记为“未核实”，不要猜测。
- 不自动勾选数据使用认证或替用户作法律、隐私及合规声明。
- 不修改产品行为、权限或发布配置，除非用户明确要求修复。

## 1. 确定检查对象

先找到真正用于提交的扩展包，而不只是源码目录：

1. 读取 `manifest.json` 及其生成源、overlay 或平台变体。
2. 读取 `package.json` 和现有 build/package 脚本。
3. 确认最终构建目录或 ZIP；若尚未生成，运行项目已有的安全构建命令，或明确记录“最终包体未检查”。
4. 从最终 manifest 提取：
   - `name`、`description`、`version`、`manifest_version`
   - `permissions`、`optional_permissions`
   - `host_permissions`、`optional_host_permissions`
   - `content_scripts.matches`
   - service worker、popup、options、side panel、devtools 等入口
   - `web_accessible_resources`
   - 默认语言及 `_locales/`
5. 查找现有商店文案、隐私政策、支持页面、主页、图标和截图素材。

若仓库存在多个 Chrome 包或免费/付费变体，明确本次检查的是哪一个文件，不要混用不同变体的事实。

## 2. 核对代码与声明

针对最终包体及其源码检查以下行为：

- 网络请求及目标域名
- cookie、认证信息和网页内容读取
- `chrome.storage`、IndexedDB、localStorage 等持久化
- analytics、telemetry、错误上报、广告或第三方 SDK
- 远程脚本、动态模块、`eval`、远程 Wasm 等远程代码风险
- 登录、订阅、付费内容、DRM 或 paywall 相关行为
- 剪贴板、下载、标签页、历史记录、身份、位置等敏感能力

不要仅凭搜索到 `fetch()` 就判断“收集数据”，也不要因为没搜到某个函数就断言“完全不联网”。追踪请求目的地、载荷、凭据、存储位置和生命周期。

逐项比对：

- 实际行为与 manifest 权限是否一致
- 权限范围是否超过实现所需
- 隐私政策与实际读取、存储、传输行为是否一致
- 商店文案是否夸大、遗漏限制或作出无法证明的绝对承诺
- 第三方网站扩展是否需要非官方、无关联或不绕过访问控制的说明

## 3. 检查提交完整性

至少覆盖以下方面：

### 包体

- 最终 ZIP 能正常解压，根目录直接包含 manifest
- manifest 引用的脚本、页面、样式、图标和资源全部存在
- 没有源码、测试数据、调试页面、密钥、凭据或无关大文件意外进入包体
- 版本号与本次发布目标一致
- 能在 Chrome 中加载并完成核心流程 smoke test

### 商店信息

- 标题、短描述、详细描述
- 单一用途说明
- 每项权限及 host 权限的理由
- 远程代码声明
- 数据读取、存储、传输和用途说明
- 隐私政策 URL
- 主页和支持 URL
- 分类、语言和分发范围
- 图标、截图及当前后台要求的其他宣传素材
- 若适用：测试账号、审核说明和特殊操作步骤

字段限制、分类选项、素材规格和必填状态必须以当前官方页面为准，不在 Skill 中固化容易过期的数字。

## 4. 先输出检查结果

按以下顺序报告，每项包含证据、影响和最小修复方向：

```markdown
## Verdict
READY / BLOCKED / NEEDS VERIFICATION

## Blockers
无法提交、极可能被拒，或声明与实现直接冲突的问题。

## Missing
尚未提供的必需包体、页面、素材或字段。

## Mismatches
代码、manifest、隐私政策和商店文案之间的不一致。

## Advisory
不阻塞提交，但建议在上架前处理的风险。

## Verified
已实际检查并通过的项目。

## Not Verified
需要登录后台、人工浏览器测试或外部账号才能确认的项目。
```

没有发现问题时也要明确写出，并列出未验证范围。不得把“代码搜索未发现”写成“已证明不存在”。

## 5. 生成提交草稿

完成检查后，根据已验证事实生成：

- 标题
- 短描述
- 详细描述
- 单一用途说明
- 权限理由
- host 权限理由
- 远程代码回答
- 数据处理与隐私说明
- 主页、支持和隐私政策 URL
- 分类建议和关键词
- 审核备注（如适用）

缺少事实时写入检查结果，不要在提交草稿中保留 `[TODO]`、猜测答案或虚构 URL。需要多语言时，以同一组事实分别撰写，不要改变不同语言版本中的产品承诺。

默认将完整结果写入：

```text
store/chrome-web-store-v<version>.md
```

如果项目已有稳定的商店文档路径，沿用现有结构，避免创建重复文件。

## 6. 完成报告

最终说明：

- 检查的是哪个构建目录或 ZIP
- 当前结论是 READY、BLOCKED 还是 NEEDS VERIFICATION
- 阻塞项和缺失项数量
- 生成或更新的商店文档路径
- 实际运行的构建、包体检查和浏览器测试
- 未登录 Chrome Web Store 后台而无法确认的内容

除非用户明确要求且已授权，不上传包体、不提交审核、不发布版本。
