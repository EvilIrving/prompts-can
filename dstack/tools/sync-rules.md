# dstack 与 pstack 上游同步规则

`dstack` 是 [pstack](https://github.com/cursor/plugins/tree/main/pstack) 的 fork。上游没有 CHANGELOG，同步靠 commit 钉版本，三方合并靠 `tools/sync-upstream.sh`。这份文件是每次合并时裁决冲突的标准，也是这层 fork 到底改了什么的唯一说明。

## 同步流程

```bash
# 1. 拉上游（一次即可，之后 fetch）
git clone --filter=blob:none --sparse https://github.com/cursor/plugins /tmp/pstack-probe
git -C /tmp/pstack-probe sparse-checkout set pstack

# 2. 出报告，确认基准与目标 commit
tools/sync-upstream.sh

# 3. 写入（冲突文件会留下 diff3 标记）
tools/sync-upstream.sh --apply

# 4. 裁决冲突，逐批提交

# 5. 校验：frontmatter、断链、残留专有写法、符号链接
tools/sync-upstream.sh --check
```

改 `BASE_SHA` / `HEAD_SHA`（脚本顶部）时，把新基准记在这里：

| 版本 | 上游 commit | 日期 | 说明 |
|---|---|---|---|
| 0.2.0 → 本次 | `ce649c0` → `b7b93c3`（0.15.48） | 2026-10-13 → 2026-11-26 | 吸收 statechart 编译器、reframe、ketchup-video、worker.md、短技能正文 |

## 裁决总则

**内容以上游为准，写法以 dstack 为准。**

上游改过的正文（新增步骤、修掉的方法问题、删掉的段落）一律吸收，包括上游把长技能压成短段落的决定，不保留旧版长文。dstack 这层的改写只做一件事：把 Cursor 专有的东西换成任意 harness 都能跑的说法。

不做的事：不重写没有冲突的段落，不自创内容，不调整结构，不顺手改文风。

## 必须消掉的写法

| 上游写法 | dstack 的写法 |
|---|---|
| `poteto-mode` / `poteto-help` / `poteto-agent` | `onacat-mode` / `onacat-help` / `onacat-agent`（脚本已自动换） |
| `pstack` 指这个包本身（命令、技能名、规则文件） | `dstack` |
| `pstack` 指上游项目（出处、fork 说明、安装上游） | 保留 `pstack` |
| `subagent_type: generalPurpose`、`readonly: true`、Task 工具、`Task` 子代理 | 中性说法「用你 harness 的子代理机制」，具体调用形状指向 `skills/onacat-mode/references/harnesses.md` |
| 按角色配模型：读 `pstack-models.mdc` 里某一行、`model slug`（如 `claude-opus-5-5-xhigh`、`grok-4.7-xhigh-fast`） | 保留角色与继承语义，换成 dstack 的说法：读模型配置里 `<角色>` 那一行（`~/.agents/dstack-models.md`，各家路径见 **setup-dstack**）；没有配置或是 `inherit-parent` / `auto` 时子代理继承会话模型，harness 需要模型参数时不传或传 `'inherit'`。硬编码 slug 删掉 |
| `~/.cursor/`、`agent-transcripts/`、`~/.cursor/rules/` | 中性的「会话记录目录」「工作区记录」，具体路径交给 harness 文档 |
| `/add-plugin`、`/plugin marketplace add`、`claude plugin update` | dstack 的安装方式：把 `skills/` 符号链接或 `pi install`，见 `README.md` |
| Claude Code 专属能力（bugbot、automations、Graphite、Slack bot） | 删掉该步骤，或压成一句可选说明 |

## frontmatter

只留三项：

```yaml
---
name: <目录名>
description: <一句话，写清什么时候用它>
license: MIT
---
```

- `description` 跟随上游的新文案（上游改过就用上游的），只替换 `poteto` → `onacat`。
- `disable-model-invocation: true` 上游有就保留。pi 不认这个字段也无害，其他 harness 认。
- 不引入 `paths`、`icon`、`color` 这类 Cursor 专有字段。

## 不同步的东西

上游有、dstack 有意不要：

| 路径 | 原因 |
|---|---|
| `skills/make-bot-ui` | Grok Bot webhook 与 Tailscale 暴露，属于 bot 自动化那一层 |
| `skills/setup-pstack` | 按角色配模型，写 Cursor 专属规则文件。dstack 用 `setup-dstack`，只配思考预算 |
| `automations/` | Slack 与 bot 自动化 |
| `docs/harness/` | 各家 harness 的适配文档，dstack 只用 `skills/onacat-mode/references/harnesses.md` |
| `plugin.json`、marketplace 条目 | Cursor / Claude Code 的打包格式，dstack 走 npm 或符号链接 |

上游删掉而 dstack 还在的文件（`why/references/`、`architect/references/`、`reflect/references/`、`orchestrate.md`、`check-plan.*`）跟着删：上游把它们的内容并进正文或换成别的方式了，留着就是没人引用的孤儿。

## dstack 自己加的东西

这些上游没有，合并时不能被覆盖：

| 路径 | 作用 |
|---|---|
| `skills/seamless-blend`、`skills/seamless-clean` | 往已有文档增补 / 剔除内容且不留痕迹 |
| `skills/principle-find-a-reference-implementation` | 两次同关卡失败后去抄现成实现 |
| `skills/setup-dstack` | 配 dstack 各角色的思考预算（不配模型） |
| `skills/onacat-mode/references/harnesses.md` | 各 harness 的子代理调用形状 |
| `skills/onacat-mode/references/local-execution.md` | 在本机直接跑而不是派子代理 |
| `dstack-models.md`、`skills/setup-dstack` | 按角色配模型的通用机制，写 `~/.agents/dstack-models.md`，不绑定任何一家 harness |
| `tools/sync-upstream.sh`、`tools/sync-rules.md` | 同步工具与这份规则 |

## 中文版

`dstack-cn/` 是同一套技能的中文版，结构一一对应：文件不多不少，标题层级、表格行、代码块、链接目标全部与英文版一致，只有正文语言不同。

**保留英文的词**：`skill`、`playbook`、`principle`、`harness`、`subagent` 的调用名、技能名（`onacat-mode`、`architect`）、命令、路径、代码块内部、PR / commit / diff。frontmatter 里 `name` 不译，`description` 译。

**译法规矩**：按 `说人话` 的写法——中文的语序和词，不留英文句式；中英文之间加空格；用全角标点。同一个英文概念在整棵树里用同一个中文词，不要这一篇叫「子代理」下一篇叫「子智能体」。

**增量更新，不是重译**：英文没改的段落，中文原样保留。英文改了一句，只重写那一句所在的段落，不要重排整篇。英文删掉的段落，中文连标题、锚点、对它的引用一起收走，不留「此处已删除」。

```bash
tools/cn-delta.sh            # 列出补译 / 重译 / 删除
tools/cn-verify.sh           # 结构对不齐：标题、表格、代码块、链接
```

`cn-verify.sh` 是验收门：它查结构性错误（漏段、丢链接、改代码块、标题层级错位、表格少一行），措辞由人评审。两个脚本都过才算完。

英文侧新增的技能目录，中文侧要建同名目录，否则在中文版里就缺这个技能。

## 每批的验收集合

一个批次算完成，需要同时满足：

1. `grep -rn '^<<<<<<<\|^=======$\|^>>>>>>>'` 在自己的文件里为 0
2. `grep -nE 'poteto|pstack-models|subagent_type|~/.cursor/|generalPurpose'` 为 0
3. 文件里的相对链接都指向存在的文件
4. frontmatter 是 `name` / `description` / `license` 三项
5. `tools/sync-upstream.sh --check` 通过
