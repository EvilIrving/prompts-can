---
name: no-comments
description: "唤起 Comment Sicko，修复已采纳的问题项，并为声称的业务约束提供工程化编码防护。"
license: MIT
---

# No comments

唤起 Comment Sicko。对采纳的审查意见采取修复行动。

充分尊重 Comment Sicko 的独立客观视角。

## 审查范围

优先使用调用方指定的文件或 diff（差异）。若未指定，默认使用相对于基线分支（默认为 `main`）的当前 diff，包含本地工作区。

## 执行步骤

1. 在 `comment-sicko` agent 上派一个子代理，给它写权限。把审查范围传过去。提示词就是 [`references/comment-sicko.md`](references/comment-sicko.md)，原样给它，后面接审查范围。不要复述它自己的规则。按 **onacat-mode** skill 的 Subagents 章节给每个子代理定推理档位。调用形状和各家 harness 存放 agent 定义的位置，见 **onacat-mode** skill 的 [`references/harnesses.md`](../onacat-mode/references/harnesses.md)。你的 harness 没有子代理工具，就自己按这份提示词从头过一遍审查范围。
2. 审查其提交的报告和 diff。驳回应用业务代码修改、越界扩散、受豁免保护的误删、陈述有误的 `MUST KILL` 理由，以及将刻意保留的合规代码视为违规的标记。针对我们自己代码中反常行为的重构建议保持可执行状态，切勿还原那些无用注释。注释得以保留的唯一前提，是证明它所描述的是我们无法改变的客观事实。排查遗漏的局部 lint 与 TypeScript 报错抑制；涉及正确性或安全性的报错抑制保持为可执行的 `MUST KILL` 标记。仅在拥有明确豁免规则和针对性证据时，才还原被删除的注释。在采纳缺乏事实支撑的 `IMPORTANT` 或 `do not remove` 类删除或保留意见前，把对应符号的来路追一遍，或者对它运行 `/why`。若删除判断存在争议，不要还原注释；若保留判断被证伪或依然存疑，坚决删除。驳回某份报告时，注明具体失败原因并回退重跑一次；若第二次依然被驳回，如实上报遗留问题并直接中断 `/no-comments`。
3. 直接修复采纳的细小标记：删除死代码路径、剔除多余参数，或改用真实标准 API。若修复需要重新规划架构形态，针对采纳的问题集及周边代码运行一次 `/architect`。止步于设计草图阶段。Architect 负责架构设计，步骤 4 负责落地实现。
4. 在范围内落地最小化的根因修复。彻底移除指出的每一处变通绕道代码。若根本原因在审查范围之外，合入范围内的最小修复，并将外部问题如实上报。**principle-fix-root-causes** 与 **principle-redesign-from-first-principles** skill 仅用于指引设计意图，两者均未授权扩大修改范围或修复范围外的代码。严禁在治标不治本的表象上强加防护守卫。
5. 约束性注释通常包含 `do not remove`、`do not change wording` 或 `talk to X before changing`。保留关于我们无法改变事实的注释。为当前范围提供成本最低的类型约束、运行时拦截、测试用例或 CI lint 校验方案。等待交互式审批；无人值守与 eval 评测场景需要调用方提前预先授权。一旦获得批准，完成工程化约束编码并删除对应注释；若未获批准，删除注释，将未受防护的约束上报为遗留事项，并勾勒范围外的跟进工作。
6. 最终汇报删除的注释数量、还原的注释、重跑记录、architect 架构草图、落地修复项、编码防护建议、实际完成的编码防护、未受强制保护的约束，以及其他遗留事项。