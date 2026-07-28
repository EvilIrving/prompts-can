# Anthropic × OpenAI 研究 / 工程 / 经济 阅读与翻译目录

> 快照日期：2026-07-27（基于官方 sitemap + 站点首页）  
> 目标：可迭代的「藏书目录 + 优先队列」，不是宣称一次扫完宇宙。  
> 全量 URL 清单见同目录 `*-urls.txt`。

---

## 0. 先说清楚：规模与策略

### 观测到的体量（下限）

| 来源 | 通道 | 约条目数 | 说明 |
|------|------|---------|------|
| Anthropic | Research | **143** | 对齐 / 可解释 / 经济 / 红队 / 社会影响等 |
| Anthropic | Engineering | **25** | agent harness、Claude Code、工具与 eval |
| Anthropic | News | ~250 | 产品发布与公司新闻（sitemap） |
| Anthropic | Claude Blog | 分页 ~14 页 | 产品实践、客户故事、Fable/Code 指南 |
| OpenAI | Research 标签 | **42** | 站点 research sitemap 子集 |
| OpenAI | Publication | **192** | 历史论文/报告/技术文章大库 |
| OpenAI | Engineering | **16** | Codex harness、基础设施等 |
| OpenAI | Global Affairs | **144** | 经济蓝图、政策、协作 |
| OpenAI | Safety | **103** | 安全与对齐相关 |
| OpenAI | Security | **39** | 安全工程 |
| OpenAI | Company + Product | ~398 | 含大量商务/产品页，不全是「研究文」 |

粗算：**高质量研究/工程/经济长文大约 200–400 篇**；若把 product/company/news 全算进去，**轻松上千**。

### 「全部翻译」不现实的原因（诚实版）

1. **篇幅**：一篇 Economic Index / GDPval / System Card 常是几十页 PDF，不是 blog 五分钟文。
2. **更新速度**：两边每周都在出新文，目录是活的。
3. **价值密度不均**：customer story、product changelog 与核心研究/工程文不在同一优先级。
4. **形态不一**：HTML blog、PDF 论文、交互数据面板、视频 talk——翻译与存档方式不同。
5. **版权与用途**：个人学习翻译 vs 公开再分发是两回事；本目录默认 **个人中文阅读友好译文**。

**可执行策略**：目录全量索引 → 按主题分轨 → 优先队列分批精译 → 其余做「中文导读 + 要点」而不是逐字全译。

---

## 1. 官方「书架」地图（去哪里找）

### Anthropic

| 通道 | URL | 装什么 |
|------|-----|--------|
| Research 总览 | https://www.anthropic.com/research | 对齐 / 经济 / 可解释 / 社会影响 / 红队 |
| Engineering | https://www.anthropic.com/engineering | 构建 agent 与 Claude Code 的工程实践 |
| Economic Futures | https://www.anthropic.com/economic-futures | 经济影响研究基金、政策、symposia |
| Economic Index | https://www.anthropic.com/economic-index | AI 实际使用的经济数据面板 |
| News | https://www.anthropic.com/news | 发布、政策、资助 |
| Claude Blog | https://claude.com/blog | 产品实践（context eng、Fable field guide 等） |
| Policy / RSP 等 | anthropic.com 政策区 | RSP、AI Exponential 等 |

**Research 团队分轨**：Alignment · Economic Research · Interpretability · Societal Impacts · Frontier Red Team

### OpenAI

| 通道 | URL | 装什么 |
|------|-----|--------|
| Research | https://openai.com/research/ | 研究入口 |
| Index / 文章 | https://openai.com/index/… | 单篇研究、工程、产品深度文 |
| Signals / Economic Research | https://openai.com/signals/research/ | 经济与社会研究报告枢纽 |
| Engineering 新闻流 | https://openai.com/news/engineering/ | 工程博客 |
| Global Affairs | https://openai.com/global-affairs/ | 经济蓝图、政策、地区合作 |
| Safety 相关 | sitemap safety 子集 | 对齐/安全 |

---

## 2. 主题分轨（怎么读，而不是按公司读）

建议用 **主题轨** 串两家，避免被品牌叙事牵着走：

1. **Agent 工程与 harness** — context、skills、tools、sandbox、long-running agents、Codex/Claude Code
2. **评测与「真实工作」** — SWE-bench、GDPval、agent eval、eval awareness
3. **经济与劳动** — Economic Index、ChatGPT usage、productivity、jobs transition、enterprise AI
4. **对齐与代理风险** — agentic misalignment、scheming、confessions、teaching why
5. **可解释性** — circuits、global workspace、sparse circuits
6. **前沿能力与红队** — cyber/bio/robotics、dual-use off-switch
7. **科学与领域应用** — biology agents、science acceleration
8. **政策与公共品** — Economic Futures、blueprints、RSP/preparedness

---

## 3. 优先翻译队列（按感触相关度）

你刚读完的 Fable / context engineering 属于 **轨 1**。下面按 **S → A → B** 排；S 优先做完整中文精译。

| 优先级 | 公司 | 分轨 | 标题 | 链接 | 状态 |
|--------|------|------|------|------|------|
| S | Anthropic | 工程/产品实践 | Claude 5 代上下文工程新规则 | https://claude.com/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models | 已译 |
| S | Anthropic | 工程/产品实践 | Fable 实地指南：找到你的未知 | https://claude.com/blog/a-field-guide-to-claude-fable-finding-your-unknowns | 已译 |
| S | Anthropic | 工程 | Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | 待译 |
| S | Anthropic | 工程 | Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 待译 |
| S | Anthropic | 工程 | Claude Code best practices for agentic coding | https://www.anthropic.com/engineering/claude-code-best-practices | 待译 |
| S | Anthropic | 工程 | Equipping agents with Agent Skills | https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills | 待译 |
| S | Anthropic | 工程 | Effective harnesses for long-running agents | https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents | 待译 |
| S | Anthropic | 工程 | Writing effective tools for agents | https://www.anthropic.com/engineering/writing-tools-for-agents | 待译 |
| S | Anthropic | 工程 | How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | 待译 |
| S | OpenAI | 工程 | Harness engineering | https://openai.com/index/harness-engineering/ | 待译 |
| S | OpenAI | 工程 | Unlocking the Codex harness | https://openai.com/index/unlocking-the-codex-harness/ | 待译 |
| S | OpenAI | 工程 | Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | 待译 |
| A | Anthropic | 经济 | Anthropic Economic Index report: Cadences | https://www.anthropic.com/research/economic-index-june-2026-report | 待译 |
| A | Anthropic | 经济 | How AI is transforming work at Anthropic | https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic | 待译 |
| A | Anthropic | 经济 | Agentic coding and persistent returns to expertise | https://www.anthropic.com/research/claude-code-expertise | 待译 |
| A | Anthropic | 经济 | Estimating productivity gains | https://www.anthropic.com/research/estimating-productivity-gains | 待译 |
| A | Anthropic | 经济 | Economic policy responses | https://www.anthropic.com/research/economic-policy-responses | 待译 |
| A | Anthropic | 社会 | What 81,000 people want from AI / 81k economics | https://www.anthropic.com/research/81k-economics | 待译 |
| A | OpenAI | 经济 | How people use ChatGPT | https://openai.com/index/how-people-are-using-chatgpt/ | 待译 |
| A | OpenAI | 经济 | GDPval: real-world economically valuable tasks | https://openai.com/index/gdpval/ | 待译 |
| A | OpenAI | 经济 | How agents are transforming work | https://openai.com/index/how-agents-are-transforming-work/ | 待译 |
| A | OpenAI | 经济 | State of enterprise AI 2025 | https://openai.com/index/the-state-of-enterprise-ai-2025-report/ | 待译 |
| A | OpenAI | 经济 | Economic Research Exchange | https://openai.com/index/economic-research-exchange/ | 待译 |
| A | OpenAI | 政策 | OpenAI Economic Blueprint | https://openai.com/global-affairs/openais-economic-blueprint/ | 待译 |
| A | Anthropic | 对齐 | Teaching Claude why | https://www.anthropic.com/research/teaching-claude-why | 待译 |
| A | Anthropic | 对齐 | Agentic misalignment | https://www.anthropic.com/research/agentic-misalignment | 待译 |
| A | OpenAI | 安全 | Detecting and reducing scheming | https://openai.com/index/detecting-and-reducing-scheming-in-ai-models/ | 待译 |
| A | OpenAI | 安全 | Why language models hallucinate | https://openai.com/index/why-language-models-hallucinate/ | 待译 |
| B | Anthropic | 工程 | Code execution with MCP | https://www.anthropic.com/engineering/code-execution-with-mcp | 待译 |
| B | Anthropic | 工程 | How we contain Claude across products | https://www.anthropic.com/engineering/how-we-contain-claude | 待译 |
| B | Anthropic | 工程 | Harness design for long-running apps | https://www.anthropic.com/engineering/harness-design-long-running-apps | 待译 |
| B | Anthropic | 工程 | Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 待译 |
| B | Anthropic | 工程 | Managed Agents: decoupling brain from hands | https://www.anthropic.com/engineering/managed-agents | 待译 |
| B | OpenAI | 工程 | Open-source Codex orchestration Symphony | https://openai.com/index/open-source-codex-orchestration-symphony/ | 待译 |
| B | OpenAI | 工程 | Building Codex Windows sandbox | https://openai.com/index/building-codex-windows-sandbox/ | 待译 |
| B | OpenAI | 工程 | Speeding up agentic workflows with websockets | https://openai.com/index/speeding-up-agentic-workflows-with-websockets/ | 待译 |

**建议下一批评译顺序（8 篇，可一轮会话一批）**：

1. Anthropic Eng — Effective context engineering for AI agents
2. Anthropic Eng — Building effective agents
3. Anthropic Eng — Claude Code best practices
4. Anthropic Eng — Agent Skills
5. Anthropic Eng — Effective harnesses for long-running agents
6. OpenAI Eng — Harness engineering + Codex agent loop（可两篇一组）
7. Anthropic Econ — How AI is transforming work at Anthropic
8. Anthropic Econ — Agentic coding and persistent returns to expertise

---

## 4. Anthropic Engineering 全表（25）

| # | 标题（slug） | URL |
|---|-------------|-----|
| 1 | AI resistant technical evaluations | https://www.anthropic.com/engineering/AI-resistant-technical-evaluations |
| 2 | a postmortem of three recent issues | https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues |
| 3 | advanced tool use | https://www.anthropic.com/engineering/advanced-tool-use |
| 4 | april 23 postmortem | https://www.anthropic.com/engineering/april-23-postmortem |
| 5 | building c compiler | https://www.anthropic.com/engineering/building-c-compiler |
| 6 | building effective agents | https://www.anthropic.com/engineering/building-effective-agents |
| 7 | claude code auto mode | https://www.anthropic.com/engineering/claude-code-auto-mode |
| 8 | claude code best practices | https://www.anthropic.com/engineering/claude-code-best-practices |
| 9 | claude code sandboxing | https://www.anthropic.com/engineering/claude-code-sandboxing |
| 10 | claude think tool | https://www.anthropic.com/engineering/claude-think-tool |
| 11 | code execution with mcp | https://www.anthropic.com/engineering/code-execution-with-mcp |
| 12 | contextual retrieval | https://www.anthropic.com/engineering/contextual-retrieval |
| 13 | demystifying evals for ai agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents |
| 14 | desktop extensions | https://www.anthropic.com/engineering/desktop-extensions |
| 15 | effective context engineering for ai agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents |
| 16 | effective harnesses for long running agents | https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents |
| 17 | equipping agents for the real world with agent skills | https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills |
| 18 | eval awareness browsecomp | https://www.anthropic.com/engineering/eval-awareness-browsecomp |
| 19 | harness design long running apps | https://www.anthropic.com/engineering/harness-design-long-running-apps |
| 20 | how we contain claude | https://www.anthropic.com/engineering/how-we-contain-claude |
| 21 | infrastructure noise | https://www.anthropic.com/engineering/infrastructure-noise |
| 22 | managed agents | https://www.anthropic.com/engineering/managed-agents |
| 23 | multi agent research system | https://www.anthropic.com/engineering/multi-agent-research-system |
| 24 | swe bench sonnet | https://www.anthropic.com/engineering/swe-bench-sonnet |
| 25 | writing tools for agents | https://www.anthropic.com/engineering/writing-tools-for-agents |

---

## 5. Anthropic Research 全表（按 slug 字母序，143）

完整 URL 见 `anthropic-research-urls.txt`。下列为索引（slug）：

- [2028 ai leadership](https://www.anthropic.com/research/2028-ai-leadership)
- [81k economics](https://www.anthropic.com/research/81k-economics)
- [AI assistance coding skills](https://www.anthropic.com/research/AI-assistance-coding-skills)
- [AI fluency index](https://www.anthropic.com/research/AI-fluency-index)
- [Evaluating Claude For Bioinformatics With BioMysteryBench](https://www.anthropic.com/research/Evaluating-Claude-For-Bioinformatics-With-BioMysteryBench)
- [a general language assistant as a laboratory for alignment](https://www.anthropic.com/research/a-general-language-assistant-as-a-laboratory-for-alignment)
- [a mathematical framework for transformer circuits](https://www.anthropic.com/research/a-mathematical-framework-for-transformer-circuits)
- [agentic misalignment](https://www.anthropic.com/research/agentic-misalignment)
- [agents in biology](https://www.anthropic.com/research/agents-in-biology)
- [alignment faking](https://www.anthropic.com/research/alignment-faking)
- [anthropic economic index january 2026 report](https://www.anthropic.com/research/anthropic-economic-index-january-2026-report)
- [anthropic economic index september 2025 report](https://www.anthropic.com/research/anthropic-economic-index-september-2025-report)
- [anthropic institute agenda](https://www.anthropic.com/research/anthropic-institute-agenda)
- [anthropic interviewer](https://www.anthropic.com/research/anthropic-interviewer)
- [assistant axis](https://www.anthropic.com/research/assistant-axis)
- [attack navigator](https://www.anthropic.com/research/attack-navigator)
- [auditing hidden objectives](https://www.anthropic.com/research/auditing-hidden-objectives)
- [automated alignment researchers](https://www.anthropic.com/research/automated-alignment-researchers)
- [biorisk](https://www.anthropic.com/research/biorisk)
- [bloom](https://www.anthropic.com/research/bloom)
- [building ai cyber defenders](https://www.anthropic.com/research/building-ai-cyber-defenders)
- [building effective agents](https://www.anthropic.com/research/building-effective-agents)
- [circuits updates april 2024](https://www.anthropic.com/research/circuits-updates-april-2024)
- [circuits updates august 2024](https://www.anthropic.com/research/circuits-updates-august-2024)
- [circuits updates july 2024](https://www.anthropic.com/research/circuits-updates-july-2024)
- [circuits updates june 2024](https://www.anthropic.com/research/circuits-updates-june-2024)
- [circuits updates may 2023](https://www.anthropic.com/research/circuits-updates-may-2023)
- [circuits updates sept 2024](https://www.anthropic.com/research/circuits-updates-sept-2024)
- [claude 4 cyber](https://www.anthropic.com/research/claude-4-cyber)
- [claude character](https://www.anthropic.com/research/claude-character)
- [claude code expertise](https://www.anthropic.com/research/claude-code-expertise)
- [claude personal guidance](https://www.anthropic.com/research/claude-personal-guidance)
- [claude plays robotics](https://www.anthropic.com/research/claude-plays-robotics)
- [claude values models languages](https://www.anthropic.com/research/claude-values-models-languages)
- [clio](https://www.anthropic.com/research/clio)
- [coding agents social sciences](https://www.anthropic.com/research/coding-agents-social-sciences)
- [collective constitutional ai aligning a language model with public input](https://www.anthropic.com/research/collective-constitutional-ai-aligning-a-language-model-with-public-input)
- [confidential inference trusted vms](https://www.anthropic.com/research/confidential-inference-trusted-vms)
- [constitutional ai harmlessness from ai feedback](https://www.anthropic.com/research/constitutional-ai-harmlessness-from-ai-feedback)
- [constitutional classifiers](https://www.anthropic.com/research/constitutional-classifiers)
- [critical infrastructure defense](https://www.anthropic.com/research/critical-infrastructure-defense)
- [crosscoder model diffing](https://www.anthropic.com/research/crosscoder-model-diffing)
- [cyber competitions](https://www.anthropic.com/research/cyber-competitions)
- [cyber toolkits](https://www.anthropic.com/research/cyber-toolkits)
- [cyber toolkits update](https://www.anthropic.com/research/cyber-toolkits-update)
- [decomposing language models into understandable components](https://www.anthropic.com/research/decomposing-language-models-into-understandable-components)
- [deprecation commitments](https://www.anthropic.com/research/deprecation-commitments)
- [deprecation updates opus 3](https://www.anthropic.com/research/deprecation-updates-opus-3)
- [diff tool](https://www.anthropic.com/research/diff-tool)
- [discovering language model behaviors with model written evaluations](https://www.anthropic.com/research/discovering-language-model-behaviors-with-model-written-evaluations)
- [disempowerment patterns](https://www.anthropic.com/research/disempowerment-patterns)
- [distributed representations composition superposition](https://www.anthropic.com/research/distributed-representations-composition-superposition)
- [donating open source petri](https://www.anthropic.com/research/donating-open-source-petri)
- [economic index geography](https://www.anthropic.com/research/economic-index-geography)
- [economic index june 2026 report](https://www.anthropic.com/research/economic-index-june-2026-report)
- [economic index march 2026 report](https://www.anthropic.com/research/economic-index-march-2026-report)
- [economic index primitives](https://www.anthropic.com/research/economic-index-primitives)
- [economic index survey announcement](https://www.anthropic.com/research/economic-index-survey-announcement)
- [economic policy responses](https://www.anthropic.com/research/economic-policy-responses)
- [emergent misalignment reward hacking](https://www.anthropic.com/research/emergent-misalignment-reward-hacking)
- [emotion concepts function](https://www.anthropic.com/research/emotion-concepts-function)
- [end subset conversations](https://www.anthropic.com/research/end-subset-conversations)
- [engineering challenges interpretability](https://www.anthropic.com/research/engineering-challenges-interpretability)
- [estimating productivity gains](https://www.anthropic.com/research/estimating-productivity-gains)
- [evaluating ai systems](https://www.anthropic.com/research/evaluating-ai-systems)
- [evaluating and mitigating discrimination in language model decisions](https://www.anthropic.com/research/evaluating-and-mitigating-discrimination-in-language-model-decisions)
- [evaluating feature steering](https://www.anthropic.com/research/evaluating-feature-steering)
- [exploit](https://www.anthropic.com/research/exploit)
- [exploit evals](https://www.anthropic.com/research/exploit-evals)
- [exploring model welfare](https://www.anthropic.com/research/exploring-model-welfare)
- [features as classifiers](https://www.anthropic.com/research/features-as-classifiers)
- [forecasting rare behaviors](https://www.anthropic.com/research/forecasting-rare-behaviors)
- [glasswing initial update](https://www.anthropic.com/research/glasswing-initial-update)
- [global workspace](https://www.anthropic.com/research/global-workspace)
- [how ai is transforming work at anthropic](https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic)
- [how australia uses claude](https://www.anthropic.com/research/how-australia-uses-claude)
- [how canada uses claude](https://www.anthropic.com/research/how-canada-uses-claude)
- [impact software development](https://www.anthropic.com/research/impact-software-development)
- [in context learning and induction heads](https://www.anthropic.com/research/in-context-learning-and-induction-heads)
- [india brief economic index](https://www.anthropic.com/research/india-brief-economic-index)
- [influence functions](https://www.anthropic.com/research/influence-functions)
- [interpretability dreams](https://www.anthropic.com/research/interpretability-dreams)
- [introducing anthropic science](https://www.anthropic.com/research/introducing-anthropic-science)
- [introspection](https://www.anthropic.com/research/introspection)
- [labor market impacts](https://www.anthropic.com/research/labor-market-impacts)
- [language models mostly know what they know](https://www.anthropic.com/research/language-models-mostly-know-what-they-know)
- [long running Claude](https://www.anthropic.com/research/long-running-Claude)
- [making claude a chemist](https://www.anthropic.com/research/making-claude-a-chemist)
- [many shot jailbreaking](https://www.anthropic.com/research/many-shot-jailbreaking)
- [mapping mind language model](https://www.anthropic.com/research/mapping-mind-language-model)
- [measuring agent autonomy](https://www.anthropic.com/research/measuring-agent-autonomy)
- [measuring faithfulness in chain of thought reasoning](https://www.anthropic.com/research/measuring-faithfulness-in-chain-of-thought-reasoning)
- [measuring model persuasiveness](https://www.anthropic.com/research/measuring-model-persuasiveness)
- [measuring progress on scalable oversight for large language models](https://www.anthropic.com/research/measuring-progress-on-scalable-oversight-for-large-language-models)
- [mythos preview](https://www.anthropic.com/research/mythos-preview)
- [n days](https://www.anthropic.com/research/n-days)
- [natural language autoencoders](https://www.anthropic.com/research/natural-language-autoencoders)
- [next generation constitutional classifiers](https://www.anthropic.com/research/next-generation-constitutional-classifiers)
- [nuclear safeguards for ai](https://www.anthropic.com/research/nuclear-safeguards-for-ai)
- [off switch dual use](https://www.anthropic.com/research/off-switch-dual-use)
- [open source circuit tracing](https://www.anthropic.com/research/open-source-circuit-tracing)
- [persona selection model](https://www.anthropic.com/research/persona-selection-model)
- [persona vectors](https://www.anthropic.com/research/persona-vectors)
- [petri open source auditing](https://www.anthropic.com/research/petri-open-source-auditing)
- [predictability and surprise in large generative models](https://www.anthropic.com/research/predictability-and-surprise-in-large-generative-models)
- [privileged bases in the transformer residual stream](https://www.anthropic.com/research/privileged-bases-in-the-transformer-residual-stream)
- [probes catch sleeper agents](https://www.anthropic.com/research/probes-catch-sleeper-agents)
- [project fetch phase two](https://www.anthropic.com/research/project-fetch-phase-two)
- [project fetch robot dog](https://www.anthropic.com/research/project-fetch-robot-dog)
- [project pilot](https://www.anthropic.com/research/project-pilot)
- [project vend 1](https://www.anthropic.com/research/project-vend-1)
- [project vend 2](https://www.anthropic.com/research/project-vend-2)
- [prompt injection defenses](https://www.anthropic.com/research/prompt-injection-defenses)
- [property based testing](https://www.anthropic.com/research/property-based-testing)
- [question decomposition improves the faithfulness of model generated reasoning](https://www.anthropic.com/research/question-decomposition-improves-the-faithfulness-of-model-generated-reasoning)
- [reasoning models dont say think](https://www.anthropic.com/research/reasoning-models-dont-say-think)
- [red teaming language models to reduce harms methods scaling behaviors and lessons learned](https://www.anthropic.com/research/red-teaming-language-models-to-reduce-harms-methods-scaling-behaviors-and-lessons-learned)
- [reward tampering](https://www.anthropic.com/research/reward-tampering)
- [sabotage evaluations](https://www.anthropic.com/research/sabotage-evaluations)
- [scaling laws and interpretability of learning from repeated data](https://www.anthropic.com/research/scaling-laws-and-interpretability-of-learning-from-repeated-data)
- [shade arena sabotage monitoring](https://www.anthropic.com/research/shade-arena-sabotage-monitoring)
- [sleeper agents training deceptive llms that persist through safety training](https://www.anthropic.com/research/sleeper-agents-training-deceptive-llms-that-persist-through-safety-training)
- [small samples poison](https://www.anthropic.com/research/small-samples-poison)
- [smart contracts](https://www.anthropic.com/research/smart-contracts)
- [softmax linear units](https://www.anthropic.com/research/softmax-linear-units)
- [specific versus general principles for constitutional ai](https://www.anthropic.com/research/specific-versus-general-principles-for-constitutional-ai)
- [statistical approach to model evals](https://www.anthropic.com/research/statistical-approach-to-model-evals)
- [studying large language model generalization with influence functions](https://www.anthropic.com/research/studying-large-language-model-generalization-with-influence-functions)
- [superposition memorization and double descent](https://www.anthropic.com/research/superposition-memorization-and-double-descent)
- [swe bench sonnet](https://www.anthropic.com/research/swe-bench-sonnet)
- [teaching claude why](https://www.anthropic.com/research/teaching-claude-why)
- [the capacity for moral self correction in large language models](https://www.anthropic.com/research/the-capacity-for-moral-self-correction-in-large-language-models)
- [towards measuring the representation of subjective global opinions in language models](https://www.anthropic.com/research/towards-measuring-the-representation-of-subjective-global-opinions-in-language-models)
- [towards monosemanticity decomposing language models with dictionary learning](https://www.anthropic.com/research/towards-monosemanticity-decomposing-language-models-with-dictionary-learning)
- [towards understanding sycophancy in language models](https://www.anthropic.com/research/towards-understanding-sycophancy-in-language-models)
- [toy models of superposition](https://www.anthropic.com/research/toy-models-of-superposition)
- [tracing thoughts language model](https://www.anthropic.com/research/tracing-thoughts-language-model)
- [training a helpful and harmless assistant with reinforcement learning from human feedback](https://www.anthropic.com/research/training-a-helpful-and-harmless-assistant-with-reinforcement-learning-from-human-feedback)
- [transformer circuits](https://www.anthropic.com/research/transformer-circuits)
- [trustworthy agents](https://www.anthropic.com/research/trustworthy-agents)
- [values wild](https://www.anthropic.com/research/values-wild)
- [vibe physics](https://www.anthropic.com/research/vibe-physics)
- [zero days](https://www.anthropic.com/research/zero-days)

### 经济相关子集（关键词筛，可能有漏）

- [81k economics](https://www.anthropic.com/research/81k-economics)
- [AI fluency index](https://www.anthropic.com/research/AI-fluency-index)
- [a mathematical framework for transformer circuits](https://www.anthropic.com/research/a-mathematical-framework-for-transformer-circuits)
- [anthropic economic index january 2026 report](https://www.anthropic.com/research/anthropic-economic-index-january-2026-report)
- [anthropic economic index september 2025 report](https://www.anthropic.com/research/anthropic-economic-index-september-2025-report)
- [anthropic interviewer](https://www.anthropic.com/research/anthropic-interviewer)
- [claude code expertise](https://www.anthropic.com/research/claude-code-expertise)
- [clio](https://www.anthropic.com/research/clio)
- [economic index geography](https://www.anthropic.com/research/economic-index-geography)
- [economic index june 2026 report](https://www.anthropic.com/research/economic-index-june-2026-report)
- [economic index march 2026 report](https://www.anthropic.com/research/economic-index-march-2026-report)
- [economic index primitives](https://www.anthropic.com/research/economic-index-primitives)
- [economic index survey announcement](https://www.anthropic.com/research/economic-index-survey-announcement)
- [economic policy responses](https://www.anthropic.com/research/economic-policy-responses)
- [estimating productivity gains](https://www.anthropic.com/research/estimating-productivity-gains)
- [global workspace](https://www.anthropic.com/research/global-workspace)
- [how ai is transforming work at anthropic](https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic)
- [how canada uses claude](https://www.anthropic.com/research/how-canada-uses-claude)
- [india brief economic index](https://www.anthropic.com/research/india-brief-economic-index)

---

## 6. OpenAI Engineering 全表

| # | 标题（slug） | URL |
|---|-------------|-----|
| 1 | beyond rate limits | https://openai.com/index/beyond-rate-limits/ |
| 2 | building chatgpt atlas | https://openai.com/index/building-chatgpt-atlas/ |
| 3 | building codex windows sandbox | https://openai.com/index/building-codex-windows-sandbox/ |
| 4 | building self improving tax agents with codex | https://openai.com/index/building-self-improving-tax-agents-with-codex/ |
| 5 | core dump epidemiology data infrastructure bug | https://openai.com/index/core-dump-epidemiology-data-infrastructure-bug/ |
| 6 | delivering low latency voice ai at scale | https://openai.com/index/delivering-low-latency-voice-ai-at-scale/ |
| 7 | equip responses api computer environment | https://openai.com/index/equip-responses-api-computer-environment/ |
| 8 | harness engineering | https://openai.com/index/harness-engineering/ |
| 9 | inside our in house data agent | https://openai.com/index/inside-our-in-house-data-agent/ |
| 10 | mrc supercomputer networking | https://openai.com/index/mrc-supercomputer-networking/ |
| 11 | open source codex orchestration symphony | https://openai.com/index/open-source-codex-orchestration-symphony/ |
| 12 | scaling postgresql | https://openai.com/index/scaling-postgresql/ |
| 13 | shipping sora for android with codex | https://openai.com/index/shipping-sora-for-android-with-codex/ |
| 14 | speeding up agentic workflows with websockets | https://openai.com/index/speeding-up-agentic-workflows-with-websockets/ |
| 15 | unlocking the codex harness | https://openai.com/index/unlocking-the-codex-harness/ |
| 16 | unrolling the codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ |

---

## 7. OpenAI Research sitemap（43）

- [accelerating biological research in the wet lab](https://openai.com/index/accelerating-biological-research-in-the-wet-lab/)
- [accelerating science gpt 5](https://openai.com/index/accelerating-science-gpt-5/)
- [advancing independent research ai alignment](https://openai.com/index/advancing-independent-research-ai-alignment/)
- [affective use study](https://openai.com/index/affective-use-study/)
- [browsecomp](https://openai.com/index/browsecomp/)
- [chatgpt memory dreaming](https://openai.com/index/chatgpt-memory-dreaming/)
- [defining and evaluating political bias in llms](https://openai.com/index/defining-and-evaluating-political-bias-in-llms/)
- [deployment simulation](https://openai.com/index/deployment-simulation/)
- [detecting and reducing scheming in ai models](https://openai.com/index/detecting-and-reducing-scheming-in-ai-models/)
- [evals drive next chapter of ai](https://openai.com/index/evals-drive-next-chapter-of-ai/)
- [evaluating chain of thought monitorability](https://openai.com/index/evaluating-chain-of-thought-monitorability/)
- [extending single minus amplitudes to gravitons](https://openai.com/index/extending-single-minus-amplitudes-to-gravitons/)
- [first proof submissions](https://openai.com/index/first-proof-submissions/)
- [frontierscience](https://openai.com/index/frontierscience/)
- [gdpval](https://openai.com/index/gdpval/)
- [gpt 4 1](https://openai.com/index/gpt-4-1/)
- [gpt 5 lowers protein synthesis cost](https://openai.com/index/gpt-5-lowers-protein-synthesis-cost/)
- [how confessions can keep language models honest](https://openai.com/index/how-confessions-can-keep-language-models-honest/)
- [how people are using chatgpt](https://openai.com/index/how-people-are-using-chatgpt/)
- [instruction hierarchy challenge](https://openai.com/index/instruction-hierarchy-challenge/)
- [introducing aardvark](https://openai.com/index/introducing-aardvark/)
- [introducing evmbench](https://openai.com/index/introducing-evmbench/)
- [introducing genebench pro](https://openai.com/index/introducing-genebench-pro/)
- [introducing gpt rosalind](https://openai.com/index/introducing-gpt-rosalind/)
- [introducing indqa](https://openai.com/index/introducing-indqa/)
- [introducing life sci bench](https://openai.com/index/introducing-life-sci-bench/)
- [introducing new capabilities to gpt rosalind](https://openai.com/index/introducing-new-capabilities-to-gpt-rosalind/)
- [introducing openai privacy filter](https://openai.com/index/introducing-openai-privacy-filter/)
- [introducing the model spec](https://openai.com/index/introducing-the-model-spec/)
- [model disproves discrete geometry conjecture](https://openai.com/index/model-disproves-discrete-geometry-conjecture/)
- [new result theoretical physics](https://openai.com/index/new-result-theoretical-physics/)
- [our approach to the model spec](https://openai.com/index/our-approach-to-the-model-spec/)
- [reasoning models chain of thought controllability](https://openai.com/index/reasoning-models-chain-of-thought-controllability/)
- [scaling social science research](https://openai.com/index/scaling-social-science-research/)
- [separating signal from noise coding evaluations](https://openai.com/index/separating-signal-from-noise-coding-evaluations/)
- [sora 2](https://openai.com/index/sora-2/)
- [strengthening societal resilience with rosalind biodefense](https://openai.com/index/strengthening-societal-resilience-with-rosalind-biodefense/)
- [the state of enterprise ai 2025 report](https://openai.com/index/the-state-of-enterprise-ai-2025-report/)
- [understanding neural networks through sparse circuits](https://openai.com/index/understanding-neural-networks-through-sparse-circuits/)
- [what parameter golf taught us](https://openai.com/index/what-parameter-golf-taught-us/)
- [why language models hallucinate](https://openai.com/index/why-language-models-hallucinate/)
- [why we no longer evaluate swe bench verified](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)

### 经济/工作相关（高信号）

- [gdpval](https://openai.com/index/gdpval/)
- [how people are using chatgpt](https://openai.com/index/how-people-are-using-chatgpt/)
- [the state of enterprise ai 2025 report](https://openai.com/index/the-state-of-enterprise-ai-2025-report/)
- [new economic analysis](https://openai.com/global-affairs/new-economic-analysis/)
- [openais australia economic blueprint](https://openai.com/global-affairs/openais-australia-economic-blueprint/)
- [openais economic blueprint](https://openai.com/global-affairs/openais-economic-blueprint/)
- [openais eu economic blueprint](https://openai.com/global-affairs/openais-eu-economic-blueprint/)
- [expanding economic opportunity with ai](https://openai.com/index/expanding-economic-opportunity-with-ai/)
- [how people are using chatgpt](https://openai.com/index/how-people-are-using-chatgpt/)
- [introducing b2b signals](https://openai.com/index/introducing-b2b-signals/)
- [japan economic blueprint](https://openai.com/index/japan-economic-blueprint/)
- [mapping ai jobs transition eu](https://openai.com/index/mapping-ai-jobs-transition-eu/)
- [modeling ai jobs transition](https://openai.com/index/modeling-ai-jobs-transition/)
- [providing chatgpt to the entire us federal workforce](https://openai.com/index/providing-chatgpt-to-the-entire-us-federal-workforce/)
- [servicenow powers actionable enterprise ai with openai](https://openai.com/index/servicenow-powers-actionable-enterprise-ai-with-openai/)
- [south korea economic blueprint](https://openai.com/index/south-korea-economic-blueprint/)
- [the state of enterprise ai 2025 report](https://openai.com/index/the-state-of-enterprise-ai-2025-report/)
- [enabling a data driven workforce webinar](https://openai.com/business/enabling-a-data-driven-workforce-webinar/)
- [openais australia economic blueprint](https://openai.com/global-affairs/openais-australia-economic-blueprint/)
- [openais economic blueprint](https://openai.com/global-affairs/openais-economic-blueprint/)
- [openais eu economic blueprint](https://openai.com/global-affairs/openais-eu-economic-blueprint/)
- [bertelsmann powers creativity and productivity with openai](https://openai.com/index/bertelsmann-powers-creativity-and-productivity-with-openai/)
- [economic impacts](https://openai.com/index/economic-impacts/)
- [economic research exchange](https://openai.com/index/economic-research-exchange/)
- [expanding economic opportunity with ai](https://openai.com/index/expanding-economic-opportunity-with-ai/)
- [how agents are transforming work](https://openai.com/index/how-agents-are-transforming-work/)
- [introducing b2b signals](https://openai.com/index/introducing-b2b-signals/)
- [japan economic blueprint](https://openai.com/index/japan-economic-blueprint/)
- [next phase of enterprise ai](https://openai.com/index/next-phase-of-enterprise-ai/)
- [providing chatgpt to the entire us federal workforce](https://openai.com/index/providing-chatgpt-to-the-entire-us-federal-workforce/)
- [south korea economic blueprint](https://openai.com/index/south-korea-economic-blueprint/)

> OpenAI **Publication 共 ~192** 条（历史论文库）见 `openai-publication-urls.txt`，此处不逐条展开以免目录不可读。

---

## 8. Claude Blog 近期高信号（人工摘录，非全站）

来源：https://claude.com/blog （约 14 页，持续更新）

| 标题 | 链接 | 状态 |
|------|------|------|
| The new rules of context engineering for Claude 5 generation models | https://claude.com/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models | 已译 |
| A field guide to Claude Fable: finding your unknowns | https://claude.com/blog/a-field-guide-to-claude-fable-finding-your-unknowns | 已译 |
| Building verification loops in Claude Code with skills | https://claude.com/blog/building-verification-loops-in-claude-code-with-skills | 待译 |
| How Anthropic secures its AI-native software development lifecycle | https://claude.com/blog/how-anthropic-secures-its-ai-native-software-development-lifecycle | 待译 |
| How Anthropic runs large-scale code migrations with Claude Code | https://claude.com/blog/ai-code-migration | 待译 |
| Claude models explained | https://claude.com/blog/claude-models-explained-choosing-the-best-model-for-your-use-case | 待译 |
| Working with Claude Fable 5 in Claude Cowork | https://claude.com/blog/working-with-claude-fable-5-in-claude-cowork | 待译 |
| Agent Harness Design: 3 Patterns | https://claude.com/blog/harnessing-claudes-intelligence | 待译 |
| CISO's guide to agentic AI | https://claude.com/blog/ciso-guide-to-agentic-ai | 待译 |

---

## 9. 这件事上的 Unknown Unknowns（对「建目录 + 全译」本身）

用 Fable 那套矩阵套在**本任务**上：

### Known Knowns（已知的已知）

- 两边都有研究、工程、经济/政策多通道；工程文与经济报告体裁完全不同。
- 全量是百级～千级；精译必须排队。
- 你已经对 **context engineering / unknowns / agentic coding** 有强共鸣——这是最好的「起点上下文」。

### Known Unknowns（已知的未知）

- 你要 **全文精译** 还是 **中文导读 + 金句 + 可执行清单**？成本差一个数量级。
- 范围是否包含 Google DeepMind / Meta / 学术 arXiv 对照，还是只限 Anthropic+OpenAI？
- 存档形态：仓库 markdown / 笔记系统 / 仅会话内？是否要双语对照？
- 是否需要 **定期自动刷新 sitemap**（目录会腐朽）？

### Unknown Knowns（未知的已知——你看到会认，但还没写下来）

- 哪些文是「改变你怎么用 agent」的，哪些是「改变你怎么看世界/工作」的——口味只有你扫过几篇才稳定。
- 对「经济文」你是要政策细节、劳动市场数据，还是只要和 coding agent 相关的 productivity 片段。
- 你能接受的翻译风格：学术严谨 vs 技术博客口语（你前两篇明显偏后者）。

### Unknown Unknowns（未知的未知——真正危险/浪费时间的地方）

1. **叙事偏差**：公司 blog 是 partial map，不是疆域。经济报告样本常偏自家用户；工程文会隐藏未开源的 harness 细节。若把目录当「真理全集」，会系统性地低估反例与失败。
2. **同题不同构**：Anthropic「context engineering」与 OpenAI「harness engineering」可能在解决同一类问题，但术语不互通——全译后若不做**对照表**，你会以为是两套无关理论。
3. **版本幽灵**：模型代际（Opus 4 / Fable 5 / GPT-5…）让 2024 的 best practice 在 2026 变成反模式（你刚读的「删 80% system prompt」就是例子）。目录若不标 **适用模型代际**，会教你过期动作。
4. **PDF / 数据附录黑洞**：真正硬核的数字与方法往往在 PDF appendix 或交互面板里；只译 HTML 正文会漏掉「地图与疆域」最关键的那截。
5. **权限与登录墙**：部分 enterprise report、survey 微数据、内部 symposium 提案不在公开 sitemap——你以为目录全了，其实缺了决策层真正在读的东西。
6. **翻译即解释**：中文会强制消歧；错误的术语统一（如 harness / scaffolding / context）会变成你自己的错误心智模型，比不读更糟。
7. **机会成本未知**：全译 300 篇 vs 精读 20 篇 + 自己用 agent 做 blind spot pass——后者可能更符合 Fable 指南的精神。
8. **第三方二手污染**：中文圈摘要、视频解说常带流量扭曲；若以后用它们补目录，会引入你看不见的 selection bias。

### 我对「最大 unknown unknown」的判断

**不是「还漏了哪篇文章」，而是：你真正要优化的目标函数没写死。**

- 若目标是 **把自己变成更好的 agentic coder**：S 级工程文 + 少量「工作如何被 AI 改变」的经济文就够，全译是浪费。
- 若目标是 **建一座中文知识库/对外分享**：「全量索引 + 分批精译 + 元数据（日期/代际/分轨/可信度）」才是正确工程。
- 若目标是 **研究/政策判断**：经济与 safety 主轨，工程文降为附录。

在目标函数清晰之前，任何「全部翻译」都是用战术勤奋掩盖战略模糊——这本身就是 map ≠ territory。

---

## 10. 建议的下一步（你点一项即可开工）

| 选项 | 做什么 |
|------|--------|
| **A** | 按上面「8 篇 S/A 批」开始全文中文精译（工程优先） |
| **B** | 经济轨优先：Economic Index Cadences + Work at Anthropic + How people use ChatGPT + GDPval |
| **C** | 做「术语对照表」：context / harness / skills / eval / GDPval… 中英统一后再批量译 |
| **D** | 写爬虫/脚本：定期 diff sitemap，自动更新本目录与「新文提醒」 |
| **E** | 每篇先 1 页中文导读（问题/方法/结论/可执行点），你星标后再全文精译 |

---

## 11. 附：原始 URL 文件

```
system-prompts/catalogs/
  CATALOG.md                      # 本文件
  anthropic-research-urls.txt      # 143
  anthropic-engineering-urls.txt   # 25
  openai-research-urls.txt         # 43
  openai-publication-urls.txt      # 192
  openai-engineering-urls.txt      # 18
  openai-global-affairs-urls.txt   # 144
  openai-safety-urls.txt           # 104
  openai-security-urls.txt         # 40
  openai-company-urls.txt          # 234
  openai-product-urls.txt          # 166
```

*目录会过期。以官方站点与 sitemap 为准；本快照仅供导航。*