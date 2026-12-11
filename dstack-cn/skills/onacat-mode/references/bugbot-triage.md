# Bugbot 意见分类排查（Bugbot triage）

Babysit playbook（`../playbooks/babysit.md`）处理 Bugbot 或自动化代码审查意见时，参考本文。目标不是默认忽略 Bugbot，而是不再把每条意见都当成必须改代码。

## 决策准则

动手之前先给每个 Bugbot 讨论串分类：

- `fix`（修）：意见指出的是真实可能发生的正确性、安全、隐私、数据丢失、鉴权、计费、迁移、幂等、竞态或者已上线行为的问题。在拥有该代码的最底层 PR 里修掉，然后带上 commit SHA 回复并解决讨论串。
- `dismiss`（驳回）：意见命中了已经记录过的低风险噪音模式，现有代码和上下文能证明这个顾虑不需要改代码。给一句简短理由回复并解决讨论串。
- `ask`（问）：意见是新的、高严重级的、牵扯安全、隐私、数据的，或者本身就含糊。去问用户，不要猜。

拿不准就问。放过一条噪音式的代码质量意见很便宜，放过一个真的数据或安全缺陷不是。

## 经验模式记录格式

后续加模式按这个形状写：

```markdown
### <short pattern name>

- Confidence: candidate | recurring | strong
- Skip when: <conditions that must be true>
- Do not skip when: <risk boundaries>
- Example signal: <phrases or code context that identify the pattern>
- Source: <PR/comment URL or short historical note>
```

只有一两个例子的，标 `candidate`。真驳回够多次的，标 `recurring`。只有在模式很窄、反复核实过、风险又低的时候才标 `strong`。

## 常见可驳回的候选模式

### 有意为之的 UI 或设计系统视觉改动

- Confidence: candidate
- Skip when: PR 描述、截图、设计评审或者周边代码已经把这个视觉改动讲明了，而 Bugbot 的意见只是在复述共享的视觉默认值变了。
- Do not skip when: 意见指向无障碍、焦点可见性、键盘导航、色彩对比度，或者 PR 本来没打算改的组件 API 契约。
- Example signal: 关于焦点外框、按钮尺寸、间距或者共享组件视觉默认值的意见，而负责人回复了 intentional、intended 这类话。

### 上层堆叠或堆叠内的用法，Bugbot 看不到

- Confidence: candidate
- Skip when: Bugbot 把某个导出、组件、辅助函数或者文件标成没被使用，而当前代码平台的 PR 列表与 diff、上层堆叠的 diff 或者 PR 上下文显示，堆叠里后面的 PR 正在用它。
- Do not skip when: 当前 PR 不属于任何堆叠，这个符号是公开 API，或者这套上层堆叠的用法根本核实不了。
- Example signal: “Exported component is never used”，人回复一句“上层堆叠在用”。

### 并行实现期间的临时重复

- Confidence: candidate
- Skip when: PR 有意重复了一小段代码，好让新路径跟一条正在删除、替换或者正在验证的旧路径并行跑一阵。
- Do not skip when: 重复的那段代码牵扯安全、计费、数据访问、API 行为，或者做一个长期共享的抽象明显能降低风险。
- Example signal: “Significant duplication”或者“duplicated validation logic”，而负责人解释了旧路径要删，或者这份重复就是故意留在本地的。

### 现有框架或组件的不变式已经覆盖了这条告警

- Confidence: candidate
- Skip when: 这个顾虑已经被当前 diff 或周边代码里能看到的共享组件、框架契约、类型不变式或者单一事实来源保证了。
- Do not skip when: 那个不变式只是假设、并没有强制，或者依赖时序，或者跨了异步和状态边界、值可能对不上。
- Example signal: 说内层浮层缺 max-height，而共享的外层浮层容器本身已经约束了视口边界；或者说某个值可能为空，而本地检查过的值和传出去的值来自同一份数据。

### 负责人已声明的后续跟进或延后清理

- Confidence: candidate
- Skip when: PR 负责人明说了这事属于已知的后续项，当前 PR 也没让行为变坏，而且意见不涉及高风险区域。
- Do not skip when: agent 在没拿到负责人说法的情况下自行判断，问题属于中高危的产品行为，或者延后意味着把一个新的回退合进去。
- Example signal: “I'll worry about that later”或者“we'll delete this eventually”。

### 自己撤回或者明确是误报的规则类意见

- Confidence: recurring
- Skip when: 意见正文或者 Bugbot 后来的回复明说这条已经撤回、本来就合规、是误报，而且 agent 能在本地核实相关规则。
- Do not skip when: 唯一的依据只是有人在高危问题上丢一句“false positive”，没有解释。
- Example signal: 一条文件命名规则的意见，正文里却写着这个文件本来就合规。

## 默认要问的类别

下面这几类不要自动驳回，哪怕之前的 PR 驳回过类似的东西：

- 安全、隐私、鉴权、计费、数据留存、训练数据以及权限边界方面的发现。
- 高严重级的发现。
- 迁移、schema、幂等、并发以及跨系统行为方面的发现。
- 建议的修法很小、明显能降低风险又不改产品意图的意见。

历史数据显示，人有时候会把安全、数据流向类的意见驳掉。把这当成负责人的判断，不要当成团队的通用驳回规则。

## 近期跟进托管攒下的候选经验

跟进托管过程中或者结束后，看到对团队有用但还不成熟的，就追加到这里。等好几个 PR 都印证了，再提到上面那节去。

### 手工重写了浏览器原生行为

- Confidence: candidate
- Skip when: 几乎永远不要驳回。当 diff 把浏览器的原生行为换成了手写等价物（原生 sticky 换成 JS 算位置的克隆、原生滚动定位换成转发 wheel / touch 事件、绘制顺序遮挡换成 mask / clip-path），Bugbot 针对这类代码报的逻辑缺陷一直是真的。
- Do not skip when: 发现涉及事件转发的缺口（wheel deltaMode、touch 平移、边界处的滚动链、点击容差）、mask / clip 命中测试的偏差，或者这类代码里 observer 与 React 状态更新的时序竞态。默认去修。
- Example signal: “masks do not affect hit-testing”、“overlay blocks wheel scroll”、“ignores deltaMode”、“runs in the IntersectionObserver callback before React applies state”。
- Source: 一个 sticky 遮挡相关的 PR：六轮 Bugbot，大概十八条发现，每一条都修了，一条没驳。

### 契约测试滞后的说法验证起来很便宜，先跑测试

- Confidence: candidate
- Skip when: 验证本身永远不要跳过，它只花一条命令。当 PR 带了一个把协议或者文档字句钉死的契约测试（对 SKILL.md 做正则、给文档措辞拍快照），而 Bugbot 说“测试跟文档已经对不上了”（或者反过来），先在 PR tip 上把这个测试跑一遍再分类。跑红就是实证确认，跑绿就是驳回回复里现成的反证。
- Do not skip when: 不适用，这是一条验证捷径，不是驳回模式。注意这里套用“跑了好几轮就倾向驳回”的经验会打偏：钉住文档措辞的测试会滞后，恰恰是因为前面几轮修复改了那些措辞。
- Example signal: 一个 PR 前面几轮修复的 commit 改写过被钉住的那段话，Bugbot 报“Contract test omits the pre-fix wait”，在 tip 上跑测试，正好挂在它指出的那行断言上。
- Source: 一个把文档措辞钉死的 PR，跑了八轮 Bugbot；前面每一轮都修了并解决了，第七轮报的那条依然是真的。

### 安全审查的陈旧发现，同一个 PR 后面已经修好了

- Confidence: candidate
- Skip when: 自动化安全审查（或者类似机制）说少了某个鉴权或校验调用，而当前 PR tip 明明就有这道关卡（还带测试），通常是审查跑完之后在后续加固 commit 里补上的。
- Do not skip when: 被点名的辅助函数对讨论中的主体其实是空操作，检查跑在它守护的副作用之后，或者缺了这个主体的覆盖。
- Example signal: 一条 HIGH 级的“missing authorization check”，而 tip 上在副作用之前已经调了那道防线。
- Source: 一个 webhook 端点 PR，它的加固 commit 晚于安全审查那一跑。

### 放宽一条刻意收窄的错误条件会盖住真正的错误

- Confidence: candidate
- Skip when: 意见要求把一条窄的错误条件（某个具体的 `errno`、错误码或者状态类别）放宽成一把抓，而这条窄条件本身就编码了真实的区分。典型形状是一条靠着 `ENOENT` 触发的依赖降级：“二进制没装”跟“命令跑了但失败”是两回事。任何非零退出码都重试，会把一次正常的失败（没找到、凭证过期、网络不通）丢进降级路径，然后报降级那边的错，真正的错就被盖住了。
- Do not skip when: 窄条件漏掉了同一类别里的另一种情况（另一个“二进制不能用”的 errno，比如 `EACCES`；另一种传输层的失败），没处理到的路径会丢数据或者留下半截状态，或者重试本来就是幂等的、原始错误也照样抛出来。
- Example signal: “only retries when X fails with ENOENT … never tries the fallback even when a working Y exists”，而它指的代码里，降级本来是为依赖缺失准备的，不是为操作失败准备的。
- Source: 一个 CLI 重命名的 PR，它的降级本来是为缺失的二进制准备的，不是为命令执行失败准备的。
