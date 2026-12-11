### 性能专项（Perf issue）

**由你全权主导性能测量全流程。规划测试、审查数据、验证指标。** 将每处修复与实测数据严格挂钩，严禁以主观阅读源码代替实测。

1. 借助匹配的控制 skill 捕获 baseline（基线）trace 追踪数据。严格对照 **benchmark-checklist** skill 审查 baseline 及后续产出的每一个指标。
2. 把代码追一遍，给假设打底。未经实际运行测量，绝不空谈性能上限。
   按成本由低到高，依次尝试以下性能优化准则：
   1. 根本不做。对于产出结果从未被任何下游消费的操作，直接彻底消除，而不是花精力降低其开销。
   2. 必须要做，但不要重复做。
   3. 尽量少做。
   4. 推迟去做。
   5. 趁别人不注意时做（后台异步执行）。
   6. 并发去做。
   7. 降低单次执行开销去做。

   只要靠前的准则达成了性能目标，立即停步。
3. 照着追踪结果规划修复。要跨函数边界，就先 `architect`。把实现委派给子代理，模型读 **setup-dstack** 里 `perf-issue` 那一行（`~/.agents/dstack-models.md`，行里是 `inherit-parent` 或 `auto` 就继承会话模型）。按 Subagents 章节给每个子代理选匹配的推理档位。审 diff，再抓一次修复后的 trace。
   遵循 **sequence-verifiable-units** principle skill，每次尝试后先完成验证再进行下一项。
4. 解析并比对产物数据（JSON 导入 sqlite、数据 diff）。“结论不确定”或换了非对应界面验证绝不等于通过，必须如实警示。
5. 在 PR 中准确引用实测数据。
6. 运行 **Opening a PR**。

若针对特定目标指标展开长期持续改进而非一次性修复，改用 Hillclimb playbook（`playbooks/hillclimb.md`）。

**回复格式**：baseline 指标数值、修复后指标数值、变化差值、证据产物路径。