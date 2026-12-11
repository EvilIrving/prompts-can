# 构建变更与精简 diff

所有构建相关的 playbook 都遵循一条铁律：只描述你观察到的客观事实，让 playbook 自行索取对应证据。本篇将展示各类常见构建任务的 Prompt 编写方式，以及保持 diff 具备高可读性的代码清理习惯。

## 用已知事实触发对应的构建 playbook

缺陷修复类 Prompt 应指明异常现象，并要求先进行复现：

```text
/onacat-mode this command emits two records after a retry. repro first, then fix and verify.
```

新功能开发类 Prompt 应指明预期行为，以及绝对不可改变的既有逻辑：

```text
/onacat-mode add a --json flag. text output stays byte-identical. verify both forms.
```

重构类 Prompt 应在调整结构前先锁死既有行为：

```text
/onacat-mode move parsing into one module, zero behavior change. record the current output first and prove it's unchanged after.
```

性能优化类 Prompt 应基于客观度量数据，而非主观感觉：

```text
/onacat-mode startup takes 1.8s on this fixture. trace it, fix the measured cause, show me before and after.
```

上述指令会分别路由至对应的 playbook（[Bug fix](../../skills/onacat-mode/playbooks/bug-fix.md)、[Feature](../../skills/onacat-mode/playbooks/feature.md)、[Refactoring](../../skills/onacat-mode/playbooks/refactoring.md)、[Perf issue](../../skills/onacat-mode/playbooks/perf-issue.md)）。playbook 会自动补全你未在 Prompt 中输入的严谨步骤：修复前先复现、实现前先确定数据结构、重构前先固定行为、优化前先进行性能画像分析。

针对特定指标的持续爬升优化，提供了专门的 [Hillclimb playbook](../../skills/onacat-mode/playbooks/hillclimb.md)。只需给出指标项、预期目标以及最少尝试轮次，它会在固定的度量 harness（脚手架）下逐一尝试假设方案。它会保留有提升的尝试，回滚其余所有无效改动。

两套性能优化 playbook 都会对其度量数值运行 [`/benchmark-checklist`](../../skills/benchmark-checklist/SKILL.md)。Perf issue 会严格核对基线（baseline）及后续产生的每个数字；Hillclimb 则在冻结度量 harness 之前对其进行核实。[验证与交付](./06-verify-and-ship.md#vet-a-measured-number-with-benchmark-checklist) 介绍了何时可手动调用该工具。

有时你希望在动手修复前先查明根因。对于线上实时现象（如内存泄漏、CPU 空转或界面闪烁），[Runtime forensics playbook](../../skills/onacat-mode/playbooks/runtime-forensics.md) 会对运行中进程打桩注入观测；对于已捕获的性能 profile，[Trace forensics playbook](../../skills/onacat-mode/playbooks/trace-forensics.md) 会解析产物并将热点调用栈帧映射到源码。二者均只输出诊断结论，不直接修改代码：

```text
/onacat-mode here's a cpuprofile from the slow startup. tell me where the time goes and which source lines own it. no fix yet.
```

## 用 `/tdd` 优先编写红灯测试

当缺陷具备低成本的本地测试路径时，整条 Prompt 可以精简到两个词：

```text
/tdd implement
```

在已有上下文下，这已经足够。[`/tdd`](../../skills/tdd/SKILL.md) 会先编写能因预期原因失败的最小测试，随后编写修复代码，最后重新运行测试验证。若编写测试需要庞大的 harness 配置或脆弱的 mock 打桩，skill 会主动说明并换用最接近的可执行检查手段。切勿在真实命令足以提供更强验证证据的地方强行凑测试。

## 显式引入 TypeScript 规范

[`typescript-best-practices`](../../skills/typescript-best-practices/SKILL.md) 将类型系统设计原则细化为落地规则：可辨识联合类型（discriminated unions）、系统边界使用 `unknown`、穷尽性变体检查、基于 schema 推导类型。它不会自动静默加载，因此在任务触及 `.ts` 或 `.tsx` 文件时，请主动输入 `/typescript-best-practices`。

## Commit 提交前务必精简代码

[Opening a PR playbook](../../skills/onacat-mode/playbooks/opening-a-pr.md) 会在每次 commit 前对 diff 运行 `/deslop`，并由 onacat-mode 对 PR 描述及 commit 说明应用 [`/unslop`](../../skills/unslop/SKILL.md)。`/deslop` 是独立 skill，未内置在 dstack 中。若你的环境中没有该工具，可用通俗语言提出等价要求：移除叙述性冗余注释、未经证实的防御性检查、废弃的兼容分支以及无关的微调。

对于文字描述，`/unslop` 接受目标对象及任何补充规则：

```text
/unslop the readme changes, no emdashes
```

随着使用深入，你会形成自己的简写习惯。该 skill 能很好地领会简短指令的意图，如 `unslop that, tighten it`。

## 用 `/no-comments` 剔除多余注释

代码注释需要进行专门的审查轮次，且绝不能由编写代码的原 Agent 自审。作者往往会本能地维护自己写的注释。因此在进入代码评审前，交由第三方视角把关：

```text
/no-comments the diff
```

[`/no-comments`](../../skills/no-comments/SKILL.md) 会拉起 [Comment Sicko](../../agents/comment-sicko.md)——一个持严苛标准的只读审查员。它只保留极少数合理注释：许可证声明头、公共 API 的文档注释、解释代码无法自说明背景的链接、受外部不可控依赖强加的行为说明。其余一律删除。自己代码中写出的出人意料的逻辑得不到这种豁免，相关注释会被作为“需要重构”的信号打回，由 `/no-comments` 从根因层面解决被采纳的问题。若注释声称存在某种硬性约束（如“请勿删除”），该 skill 会建议将该约束具象化为类型约束、测试用例或 lint（代码静态检查）规则。无论如何，注释本身都必须移除。

明确各项工具的分工：`/deslop` 负责清理代码中的冗余水货，`/unslop` 负责提炼精简正文散文，`/no-comments` 则把注释交给未参与编码的第三方审查员把关。

**避坑指南**：代码精简不是可有可无的表面修饰。充斥着叙述性注释和防御性废代码的 diff 在评审人眼里属于未完成的半成品，多余的代码往往是下一次故障的藏身之所。若感觉 diff 臃肿拖沓，在 commit 提交前直接执行 `deslop it`，不要等评审人指出来才处理。

下一篇：[验证与交付](./06-verify-and-ship.md)。
