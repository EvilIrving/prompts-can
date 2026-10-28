# Bugbot 意见分类排查（Bugbot triage）

当 Babysit playbook（`../playbooks/babysit.md`）处理 Bugbot 或自动化代码审查意见时，参考本规范。核心目标并非默认盲目忽略 Bugbot，而是杜绝把每一条评论都当成必须修改代码的硬性指令。

## 决策准则

在采取行动前，对每个 Bugbot 讨论串进行分类：

- `fix`（修复）：意见指出了合理的正确性、安全性、隐私保护、数据丢失、鉴权认证、计费、数据迁移、幂等性、并发竞态或上线行为缺陷。在归属的最底层 PR 中修复它，随后附带 commit SHA 回复并解决该讨论串。
- `dismiss`（驳回）：意见契合已记录的低风险高噪声模式，且现有代码/上下文证明该顾虑无需修改代码。回复简要理由并解决该讨论串。
- `ask`（请示）：意见属于全新出现、高危严重级、涉及安全/隐私/数据，或存在明显歧义。向用户请示，严禁盲目猜想。

存疑时，一律请示用户。略过一条高噪声的代码质量意见代价极小；而漏掉真实的数据损坏或安全缺陷则代价惨重。

## 经验模式记录格式

后续沉淀新模式时遵循此结构：

```markdown
### <模式简短名称>

- Confidence: candidate | recurring | strong
- Skip when: <必须满足的前提条件>
- Do not skip when: <风险边界约束>
- Example signal: <用于识别该模式的特征短语或代码上下文>
- Source: <PR/评论链接或简要历史记录>
```

有一两个案例时标为 `candidate`。经过多次真实驳回验证后提升为 `recurring`。唯有当模式非常狭窄、反复核实确凿且毫无风险时，才定为 `strong`。

## 常见可略过的候选模式

### 预期内的 UI 或设计系统视觉变动

- Confidence: candidate
- Skip when: PR 描述、截图、设计评审或周边代码已明确指出该视觉调整，而 Bugbot 评论仅仅是在复述共享视觉默认值发生了变动。
- Do not skip when: 意见指向了 PR 本意并未打算修改的无障碍访问（accessibility）、焦点可见性、键盘导航、色彩对比度或组件 API 契约。
- Example signal: 针对焦点外边框、按钮尺寸、间距或共享组件视觉默认值的评论，且分支作者回复了“intentional（刻意为之）”或“intended”。

### 上层 PR 中 Bugbot 看不到的代码使用

- Confidence: candidate
- Skip when: Bugbot 将某个导出符号、组件、辅助函数或文件标记为未使用，但当前代码平台的 PR 列表与 diff、上层堆叠 diff 或 PR 说明清晰显示它正被堆叠链中的后续 PR 所消费。
- Do not skip when: 当前 PR 不属于堆叠链、该符号为公共外部 API，或无法核实上层 PR 的真实使用情况。
- Example signal: “Exported component is never used（导出的组件从未被使用）”，且人工回复类似“used udstack（在上层堆叠中使用）”。

### 并行实现期间的临时代码重复

- Confidence: candidate
- Skip when: PR 刻意保留了少量重复代码，以便让新路径与即将被删除、替换或正在验证的旧路径并行存在。
- Do not skip when: 重复的代码涉及安全性、计费、数据访问、API 外部行为，或维护长期共享抽象明显能够降低系统风险。
- Example signal: “Significant duplication（存在明显重复）”或“duplicated validation logic（重复的校验逻辑）”，且分支作者说明旧路径即将被彻底删除，或重复逻辑是有意就地保留。

### 现有框架或组件不变式已覆盖该告警

- Confidence: candidate
- Skip when: 当前 diff 或周边代码中可见的共享组件、框架契约、类型不变式或单一真实源，已经在机制上保证了该顾虑不会发生。
- Do not skip when: 该不变式只是假设而未在运行时做强制校验、依赖执行时序，或跨越了异步/状态边界导致数据可能不一致。
- Example signal: 针对内部浮层缺少 max-height 的告警，而共享的外层浮层容器本身已强制约束了视口边界；或针对可空值的告警，而本地检查过的值与传递的值源自同一份数据。

### 作者已明确声明的后续跟进或暂缓清理

- Confidence: candidate
- Skip when: PR 作者已明确指出该问题属于已知跟进项、当前 PR 并未使行为恶化，且评论不涉及高危核心区域。
- Do not skip when: agent 在缺乏作者明确指示下擅自行动、问题属于中高危产品行为缺陷，或暂缓推迟会导致将全新功能回退合入主干。
- Example signal: “I'll worry about that later（我稍后处理）”或“we'll delete this eventually（我们最终会删掉这个）”。

### 自身撤回或明确为误报的规范类评论

- Confidence: recurring
- Skip when: 评论正文或 Bugbot 后续回复中明确表示该发现已撤回、已符合规范或属于误报，且 agent 能在本地核实相关规则。
- Do not skip when: 唯一依据仅是某人在高危问题上毫无解释地口头声称“false positive（误报）”。
- Example signal: 文件命名规范类告警，但其正文已明确说明该文件已完全合规。

## 默认必须请示用户的类别

即便过往 PR 曾驳回过类似内容，下列类别坚决禁止自动跳过：

- 涉及安全性、隐私、鉴权认证、计费、数据留存、模型训练数据以及权限边界的问题发现。
- 高危严重级别的问题。
- 涉及数据迁移、存储结构变更、幂等性、并发竞态以及跨系统行为的问题。
- 建议的修复方案小巧且能在不改变产品意图的前提下显著降低风险的评论。

历史数据表明人类有时会主观驳回安全/数据流类告警。将此类操作视为分支作者的主观特例，绝不当作团队通用跳过规则。

## 近期跟进托管沉淀的候选经验

在跟进托管过程中或结束后，当发现对团队有价值但尚未完全成熟的模式时，追加记录在此处。在多个 PR 印证该规律后，再将其提升至上文的成熟章节。

### 手工重新实现原生浏览器行为

- Confidence: candidate
- Skip when: 几乎绝不跳过。当 diff 用纯手工实现替代原生浏览器行为时（原生 sticky 吸顶 → JS 计算绝对定位克隆、原生滚动定位 → 转发 wheel/touch 事件、渲染层叠遮挡 → masks/clip-path），Bugbot 针对此类代码报出的逻辑缺陷向来高度确凿。
- Do not skip when: 问题涉及事件转发盲区（wheel deltaMode、touch 平移手势、边界滚动链传播、点击容差）、mask/clip 点击测试偏差，或 observer 回调与 React 状态更新时序竞态。默认执行修复。
- Example signal: “masks do not affect hit-testing（mask 不影响点击命中测试）”、“overlay blocks wheel scroll（浮层遮挡了滚轮滚动）”、“ignores deltaMode（忽略了 deltaMode）”、“runs in the IntersectionObserver callback before React applies state（在 React 应用状态前触发了 IntersectionObserver 回调）”。
- Source: 某个 sticky 遮挡相关 PR：经历六轮 Bugbot，提出约十八项问题，每一项均证实为真实缺陷并全部修复，无一驳回。

### 契约测试滞后类告警验证成本极低——先跑测试

- Confidence: candidate
- Skip when: 绝不要跳过验证本身；只需执行一条命令。当 PR 包含固化协议规范或文档字句的契约测试（针对 SKILL.md 的正则匹配、文档措辞快照），且 Bugbot 声称“测试与文档不再匹配”（或反之）时，在分类前先在 PR tip 分支上跑一下该测试。红脸报错在实证上直接证实了该意见；绿脸通过则构成了驳回回复的确凿反证。
- Do not skip when: n/a——这是一项验证捷径，而非驳回模式。注意此处若套用“多轮后倾向驳回”的经验往往会误判：正因为前几轮修复修改了文档措辞，固化文案的测试恰恰最容易在此刻发生滞后。
- Example signal: 针对某个早期修复 commit 润色了固定段落的 PR，报出“Contract test omits the pre-fix wait（契约测试漏掉了修复前等待）”；在 tip 上实跑测试恰恰挂在指出的那行断言上。
- Source: 某篇包含八轮 Bugbot 的文档固化 PR；尽管前几轮均已修复并解决，第 7 轮指出的问题依然确凿属实。

### 同一 PR 后续 commit 已修复的陈旧安全审查意见

- Confidence: candidate
- Skip when: 自动化安全审查（或类似机制）声称缺少某项鉴权/校验调用，而当前 PR tip 分支已清晰包含了该防护 gate（附带测试），通常是在安全审查运行之后由后续的加固 commit 补齐的。
- Do not skip when: 所述辅助函数针对讨论中的主体是空操作（no-op）、检查代码执行在其实际防护的副作用之后，或缺乏针对该主体的覆盖用例。
- Example signal: 报出 HIGH 级“missing authorization check（缺少鉴权检查）”，而当前 tip 上在触发副作用前早已调用了确切的防护函数。
- Source: 某个 webhook 端点 PR，其加固 commit 晚于安全审查的运行时间。

### 强行放宽刻意收窄的错误判断条件会掩盖真实错误

- Confidence: candidate
- Skip when: 意见要求将狭窄的错误判定条件（特定的 `errno`、错误码或状态类别）扩大为全包容的兜底匹配，而原本的狭窄定义本身表达了真实的业务区分。典型场景是基于 `ENOENT` 的依赖降级逻辑：“二进制可执行文件未安装”与“命令执行后发生报错退出”完全是两码事。若在任何非零退出码上盲目重试，会导致把合法的业务失败（找不到资源、认证过期、网络断开）误转入降级路径并报告降级错误，彻底掩盖了真正的问题。
- Do not skip when: 狭窄条件遗漏了同属相同类别的其他情形（另一个代表“二进制不可用”的 errno 如 `EACCES`、另一项传输层故障）、未处理分支会导致数据丢失或遗留残缺状态，或重试本身完全幂等且原始错误依然能正常暴露抛出。
- Example signal: “only retries when X fails with ENOENT … never tries the fallback even when a working Y exists（仅在 X 报 ENOENT 时重试……即便存在可用的 Y 也从不尝试降级）”，指向的代码中降级逻辑的存在本就是为了应对依赖缺失而非应对操作执行失败。
- Source: 某个 CLI 重命名 PR，其降级逻辑本就是为了应对缺失可执行文件，而非应对命令执行报错。