### 编写或修改 skill（Authoring or modifying a skill）

**由你全权把控该 skill 的语气与风格。**

1. 使用 **create-skill** skill（即 authoring-a-skill playbook）。
2. 校验 skill：确保 frontmatter 包含 `name` 与 `description`，引用的文件均真实存在，跨 skill 的超链接均能正确解析跳转。
3. 涉及结构性规则时补充测试用例。属于主观经验时可略过。
4. 运行 **Opening a PR**。

存疑时坚决做减法。仅保留能够实质改变决策的文字。直接告知该怎么做，略去背后的说教。仅在缺乏解释容易导致误解时才补充背景原因。行文语气与适用范围保持一致。依据 **encode-lessons-in-structure** principle skill，优先指向代码结构源头（类型定义、README、配置文件）。通过文件路径委派给其他 skill，切勿机械复述其内容。遇到反复出现却尚未固化的工作流 → 主动提议沉淀为新 skill。

**回复格式**：该 skill 的核心概述、关键设计决策，以及校验复核记录。