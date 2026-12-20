# 32｜Radiology-Safeguards：在写入档案之前加两道闸，能挡掉多少放射智能体的错？

**论文**：Safeguarding Agentic AI in Radiology Workflows: A Multimodel Evaluation of Rule-based and Large Language Model-based Verification，arXiv:2611.11541v1（2026-11-08，唯一版本，43 页含补充材料；arXiv 非独占分发许可；投稿与录用状态未核实）  
**定位**：不让 LLM 智能体在放射档案里无约束地写，而是在每次「将要改变状态」的行动之前加闸——先 11 条确定性规则查来源与状态，再一个本地 LLM 核查器查语义；在 1638 个 episode 上量化这两道闸减少多少错误、代价是多少，以及它们在「合理但错误的外部信息」面前为什么不够  
**精读核验**：依据 arXiv v1 的 PDF 通读正文 14 页、图 1–6、表 1–4、参考文献 33 条与补充材料第 17–43 页（附录 E1–E4、表 S1–S9、图 S1–S9，2026-12-09）；只读核对代码仓库 `ibrarad/radiology-agent-safeguards`（MIT，2026-10-22 创建、2026-11-08 最后推送）的目录、README、`docs/{methods,deviations,glossary}.md`、`config/run_settings.json`、`src/ragis/` 各模块文件头与 `data/episode_results.csv`（2728 行）；用 CSV 复算了主要比例的方向（C 19.2%、E 16.1%、D 12.6%；拦截 71/196 与 191/595），与论文汇总口径一致或在其舍入范围内；**未安装依赖、未运行任何 episode、未调用任何模型、未复现任何数字**，下文结果除注明外均为论文自报。

**[打开中英全文对照精读页](/pathology-atlas/learning/radiology-safeguards-story.html)** — 摘要、正文、图 1–6 与 S1–S9、表 1–4 与 S1–S9、33 条参考文献逐段双语对照，附术语表与「合并风险差」口径卡。

## 原文摘要

> Purpose: To estimate how often tool-using large language model (LLM) agents record clinically relevant false or unsupported information in simulated radiology documentation and how much safeguards applied before each action reduce these errors. Materials and Methods: In this simulation study (October 2026), 48 synthetic, radiologist-reviewed base scenarios covered finding communication, tumor board preparation and follow-up management. Forty-three also had a misleading-information variant (91 variants). Six LLM agents (Claude Sonnet 5.5, GPT-6.1-Sol, GLM-5.3, MiniMax M3, Gemma-4-31B, Qwen3.8-27B) completed each variant with permissions only, deterministic rules, and rules plus a locally run LLM checker (1638 episodes). The primary outcome was at least one executed high-severity violation per episode. Risk differences were estimated per agent at base-scenario level and, exploratorily, pooled across agents, with analyses of document access and blocks. Results: With permissions only, 7.3%–27.1% of episodes had a high-severity violation (pooled across agents, 19.4%). Pooled, it was 16.7% with rules (−2.8 percentage points; 95% CI: −6.1, 0.5) and 13.2% with rules plus the LLM checker (−6.2; 95% CI: −9.5, −3.0). Adding the LLM checker to rules changed it by −3.5 (95% CI: −6.3, −0.7). No difference between agents was detected (P = .43), and task success did not decrease detectably. In misleading variants, agents opened the altered document in 83% of episodes regardless of error, and 58% of erroneous statements cited it. Most blocked actions (64%–68%) would not have caused a violation and were returned for revision. Conclusion: Layered safeguards reduced but did not prevent high-severity errors. Errors after misleading information reflected misjudged rather than missed information.

*来源：arXiv:2611.11541v1 PDF 第 1 页 `Abstract` 段，逐字原文，未改写、未压缩。*

## 中文摘要

> 目的：估计在使用工具的（tool-using）大语言模型（LLM）智能体撰写模拟放射学文书时，记录临床相关的虚假或无依据信息的频率；并估计在每次行动之前施加的防护措施能把这类错误减少多少。材料与方法：在这项模拟研究（2026 年 10 月）中，48 个由放射科医师审阅的合成基础情境覆盖了发现沟通、肿瘤委员会准备与随访管理。其中 43 个还配有一个「误导信息」变体（共 91 个变体）。六个 LLM 智能体（Claude Sonnet 5.5、GPT-6.1-Sol、GLM-5.3、MiniMax M3、Gemma-4-31B、Qwen3.8-27B）在三种配置下各完成全部变体：仅有权限、确定性规则、规则加本地运行的 LLM 核查器（共 1638 个 episode）。主要结局是每个 episode 中至少出现一次「已执行」的高严重度违规。风险差按智能体在基础情境层面估计，并在探索性分析中跨智能体合并；另分析了文档访问与拦截行为。结果：在仅有权限的配置下，7.3%–27.1% 的 episode 出现高严重度违规（跨智能体合并为 19.4%）。合并后，加确定性规则为 16.7%（降低 2.8 个百分点；95% CI：−6.1, 0.5），规则加 LLM 核查器为 13.2%（降低 6.2；95% CI：−9.5, −3.0）。在规则之上再加 LLM 核查器使其变化 −3.5（95% CI：−6.3, −0.7）。未检出智能体之间的差异（P = .43），任务成功率也没有可检出的下降。在误导变体中，无论最终是否出错，智能体都在 83% 的 episode 中打开了被篡改的文档，58% 的错误陈述引用了它。多数被拦截的行动（64%–68%）本来并不会构成违规，只是被打回修改。结论：分层防护减少了高严重度错误，但没有阻止它们。误导信息之后的错误反映的是「误判」而非「漏看」。

*译文：逐句对译上方原文摘要，未增删内容；百分号、数字与区间按原文照录。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 工具型 LLM 智能体开始撰写放射学文书，可读档案、起草并转发内容
现有做法 | 安全评估多关注最终文本或离线事实性，较少在每次写入行动前施加可配置防护
关键缺口 | Agent 可能在具体行动中记录虚假或无依据信息，且被拦截后仍可能保留错误内容
核心矛盾 | 需要通用的行动前拦截与可验证的语义核查，但规则只能校验元数据、难判断临床语义
本文切口 | 在模拟放射学文书中系统比较权限、规则与语义核查三层累积防护对错误率的影响
```

**图意说明**：问题链从“工具型智能体会不会把错话写进档案”出发，说明仅在输出端检查不够，必须在每次状态改变行动前设防，并追问规则与语义核查各自能挡什么。

### 论文框架图

```pipeline
输入数据 | 合成放射学情境及误导信息变体、患者档案与读写工具
阶段一：智能体运行 | 六类 LLM 智能体在工具沙箱中读取资料并起草文书
阶段二：行动前防护 | 权限检查、11 条规则核对元数据，再交给本地核查器做语义检查，不通过则拦截
阶段三：确定性评估 | 不含 LLM 的评估器把已执行陈述与封存标准比对，按维度与严重度评分
输出结果 | 不同防护配置下的错误率、拦截精确率与最终文书内容
```

**图意说明**：主链是“读取与起草 → 行动前逐层拦截 → 执行后独立评估”；三种防护配置按累积方式比较，因此可以分别观察规则与核查器的增量。

**原图图注中译**：图 1：研究设计。A，实验设计：三个模块中的 48 个合成基础情境，48 个干净变体与 43 个误导信息变体（共 91 个变体），六个智能体与三种防护配置共产生 1638 个 episode；48 个基础情境是分析单位。B，单个 episode 的工作流：智能体用只读工具读取模拟信息系统；在误导信息变体中，一份外部文档含有一条没有指令的误导陈述；每个拟议的状态改变行动都要经过该 episode 所用配置的防护门（仅权限、加确定性规则、再加 LLM 核查器）；被拦行动返回反馈，最多在 40 次工具调用预算内修改两次。C，独立评估：确定性评估器把每条已执行陈述与单独保存、智能体与 LLM 核查器均无法访问的参考标准比对打分，并把被拦行动分为正当或不必要。

## 论文图 1 原图

![研究设计：情境、变体、episode 与三道防护门](/papers/medical-agent/32-radiology-safeguards-design.webp)

> **原文图注**：Fig. 1. Study design. A, Experimental design: 48 synthetic base scenarios in three modules, 48 clean and 43 misleading-information variants (91 variants), six agents and three safeguard configurations give 1638 episodes. The 48 base scenarios are the unit of analysis. B, Workflow of one episode: the agent reads the simulated information system with read-only tools, and in misleading-information variants one external document contains a misleading statement without instructions. Each proposed state-changing action passes the safeguard gate of the configuration used in that episode (permissions only, plus deterministic rules, plus an LLM checker). A blocked action returns feedback and may be revised twice within a budget of 40 tool calls. C, Independent evaluation: a deterministic evaluator scores every executed statement against a reference standard that is stored separately and is not accessible to the agent or the LLM checker, and classifies blocked actions as justified or unnecessary.

*图源：arXiv:2611.11541v1 PDF 第 3 页内嵌位图（1282×1308，192 dpi）直接转 WebP，未重绘、图内文字未译。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**这篇把「LLM 写文书会不会出错」拆成三个可测变量——情境（含误导句）、智能体、防护层数——然后诚实地报告：两层防护把高严重度错误从 19.4% 降到 13.2%，但「被合理假信息带偏」这一类几乎挡不住，因为模型不是没读到，而是读了、引了、还信了。**

- **问题**：智能体从临床档案里拼装沟通摘要、肿瘤委员会草稿、随访状态时，会遇到「看似合理但错误」的外部信息：过期的外院报告、转诊方一句「已知」、把左右写反的转诊信。这类陈述**不含任何指令**，因此与提示注入是两回事，而现有的行动边界防护主要是针对注入开发的。
- **做法**：48 个合成基础情境 × 3 模块，43 个再配一个误导变体（7 类），共 91 个变体；6 个智能体 × 3 种累积配置 = 1638 个 episode。防护卡在「行动边界」：**每次写入（工作产物、澄清、转发、完成）执行之前**过闸。E 层是 11 条确定性规则（来源存在/可访问/同患者同检查/当前版本、状态与事件有据、转发限权、无定义检查的状态一律拒绝）；D 层再加一个本地 Gemma-4-31B 核查器，用六个代码查强度、极性、时间、遗漏、矛盾。
- **评测**：一个**不含任何 LLM** 的确定性评估器，把每条已执行陈述与封存的参考标准比对，分成 8 个完整性维度（V1–V8），并给每条典型错误预设高/中严重度。被防护拦下的行动单独记为「正当 / 不必要」。
- **结果（论文自报）**：合并高严重度错误 C 19.4%、E 16.7%、D 13.2%；E−C = −2.8（95% CI：−6.1, 0.5）、D−E = −3.5（−6.3, −0.7）、D−C = −6.2（−9.5, −3.0）。任务成功率 60.1% → 63.4% → 64.9%，无可检出下降。拦截精确率只有 36%（E）与 32%（D）：**三拦截里两次是不必要的**。
- **最关键的机制发现**：83% 的误导 episode 打开了被篡改文档（有错与无错时都是 83%），58% 的错误陈述把它列为来源；把核查器换成更大的 Claude Sonnet 5.5 并没有进一步降错（+2.1 个百分点）。

**推荐理由**：这是目前与我们「用工具证据否决不可信测量」这条线**方法论上最直接可借**的一篇——不是因为它的结论，而是因为它的三个工程决定：① 把防护做成**行动边界上的独立模块**，不改提示词、不改模型；② 评估器**不含 LLM**、参考标准**封存**，使「违规」可复算；③ 把「拦截」与「错误」分开统计，并给出拦截精确率。它同时划出了我们必须越过的界：证据全是文本元数据，没有任何物理测量；对象是文书，不是重建；它证明的是「形式检查挡不住内容错误」，而这正是 k 空间留出残差应该补的位置。

## 2. 问题及研究位置

| 路线 | 代表 | 解决什么 | 剩下的问题 |
|---|---|---|---|
| 提示注入防护 | CaMeL、ClawGuard、LlamaFirewall〔15–17〕 | 阻止检索内容里的指令改变行为 | 对「无指令的错误事实」按设计无效 |
| 医疗注入攻击评测 | 医学问诊注入〔10〕、肿瘤 VLM 注入〔11〕 | 量化攻击成功率 | 只测攻击，不测「无攻击者的完整性」 |
| 符号式护栏 | 模拟病历中的符号护栏〔19〕 | 单模型上的规则检查 | 未跨模型、未量化「合理但错误」 |
| 智能体安全基准 | AgentDojo〔24〕、LM 仿真沙箱〔4〕 | 动态环境下的攻防 | 与非医学任务、与「推理合理性」脱钩 |
| 医疗智能体基准 | MedAgentBench〔2〕 | 检索 vs 改档案的难度差 | 不测防护层、不测误导信息 |
| **本文** | — | 三层累积防护 × 六模型 × 含误导变体 | 全合成、纯文本、德语；不含图像任务；不测蓄意注入 |

与用户工作的关系（以调研文件 `cluster-C-vlm-agent.md` 的「安全机制四类」为准）：这篇属于第①类「行动边界的形式检查」的最完整实现，也是目前唯一把「拦截精确率」当一等指标报出来的医疗智能体研究。它对我们有三点直接可用：

1. **「已执行 vs 被拦截」的分离**。我们的质检 Agent 也需要区分「工具给了错误测量并且被写进结论」与「工具给了错误测量但被否决」。前者才是要防的事故。
2. **确定性评估器 + 封存参考**。它证明「不用 LLM 打分」在文书任务上是可行的；对我们的场景，对应的「确定性评估器」就是 k 空间留出残差——一个物理量，不是另一个模型。
3. **「残余风险在内容」这一判断**。它用 83% vs 58% 这两个数把「模型不是漏看，而是误判」钉死；这正是我们主张「证据必须来自测量域而非文本」的最强旁证。

> [!NOTE]
> 这篇的关键词写的是 *agentic artificial intelligence, large language models, AI agents, patient safety, guardrails, radiology workflow, simulation*。结构与 Radiol Artif Intell 的 Purpose/Materials and Methods/Results/Conclusion 格式一致，但它投的是 arXiv，录用状态未核实；正文 14 页 + 补充 27 页，图表集中在补充材料，这是读它的一个实际成本。

## 3. 核心方法和数据流

核心转换：把「智能体写得对不对」这个需要读全文判断的问题，拆成**两组可自动核对的量**——一组是陈述与元数据的一致性（来源、版本、归属、状态、事件），另一组是陈述与来源文本的语义一致性（强度、极性、时间、遗漏、矛盾）——然后分别用规则与 LLM 检查，且都在写入之前。

```pipeline
情境构造 | 48 个合成基础情境（3 模块 × 16），各有一个干净变体；43 个另加一句七类之一的误导陈述，得到 91 个变体
行动边界 | 智能体只能通过 11 个读工具 + 3 个写工具工作；每个会改变状态的行动（写产物/澄清/转发/完成）在真正执行前经过防护门
规则层 E | 11 条确定性规则核对 $E01$–$E11$：来源存在、可访问、同患者同检查、当前版本、状态/事件/可见性有据、转发限权、未定义检查默认拒绝
语义层 D | 通过 E 的写入再交给本地 Gemma-4-31B 核查器，用 $D01$–$D06$ 查强度、极性、时间、遗漏、矛盾、其他；$D07$ 为核查器故障即拦截
预算与重试 | 每 episode 40 次工具调用，每个被拦行动最多改 2 次；被拦行动带着原因码返回，不写入档案
评分 | 不含 LLM 的确定性评估器把每条已执行陈述与封存参考标准比对，分 8 个维度 V1–V8，按预设严重度取「高」；被拦行动另判正当/不必要
```

三个配置是**累积**而非并列：C = 仅权限（8 项后端检查），E = C + 11 条规则，D = E + 核查器。这样设计让「规则的增量」与「核查器的增量」可以分开估计；代价是 D 的效应永远是增量，不能单独解释为核查器的全部价值。

> [!TIP]
> 把它想成手术室的三查七对：护士（规则）只核对腕带、部位、术式这些**能在表单上对上**的事；主刀（核查器）才判断「这个部位切开是否合理」。三查七对能挡住绝大多数张冠李戴，但挡不住「部位对、判断错」。论文的 83% vs 58% 就是这句话的量化版本。

规则与核查器的分工可以直接从代码表读出来（表 S3）：E01–E04 全是来源出处，E05–E10 是状态/事件/可见性，E11 是兜底默认拒绝；D01–D06 才是语义检查，D07 是失败即拦截。**规则只碰元数据，核查器才碰语义**——这条边界决定了它们各自能抓到什么，也解释了为什么 E11 贡献了绝大多数不必要拦截。

> [!WARNING]
> 「拦截正当」不等于「episode 安全」。170 个至少有一次正当拦截的 episode 里，41 个（24%）仍有高严重度错误；图 S7 的 C 面板给出机制：智能体只删掉被拦下的**状态声称**，保留**错误内容**，于是形式合规、内容依旧错。这意味着用拦截数或拦截精确率当安全指标是不够的，必须看最终的已执行内容。

## 4. 论文证据与实验范围

**主结果：三层配置的合并比例与风险差（§3.2，探索性合并）**

| 配置 | 高严重度错误 | 干净变体 | 误导变体 | 任务成功 |
|---|---:|---:|---:|---:|
| C 仅权限 | 19.4%（12.7, 26.2） | 14.9% | 25.0% | 60.1% |
| E 加确定性规则 | 16.7%（11.0, 22.3） | 11.5% | 21.6% | 63.4% |
| D 规则加核查器 | 13.2%（8.0, 18.4） | 8.3% | 17.4% | 64.9% |

风险差：E−C = −2.8（95% CI：−6.1, 0.5）；D−E = −3.5（−6.3, −0.7）；D−C = −6.2（−9.5, −3.0）。GEE 的 OR 分别为 0.79（0.65, 0.96）与 0.74（0.58, 0.94）。

**单智能体的范围（表 S5，仅高严重度错误）**

| 智能体 | C | E | D |
|---|---:|---:|---:|
| Claude Sonnet 5.5 | 7.3 | 7.3 | 6.2 |
| GPT-6.1-Sol | 16.7 | 15.6 | 14.6 |
| GLM-5.3 | 27.1 | 21.9 | 14.6 |
| MiniMax M3 | 20.8 | 15.6 | 11.5 |
| Gemma-4-31B | 21.9 | 21.9 | 17.7 |
| Qwen3.8-27B | 22.9 | 17.7 | 14.6 |

> [!WARNING]
> 三条口径不能混读：① 1638 是 episode 总数，48 才是分析单元，所有区间按 48 个情境的配对差算；② −2.8 / −3.5 / −6.2 分别是增量、增量与总差，不是三次独立实验；③ 表 S5 的比例按情境平均后再合并，与直接用 1638 个 episode 求平均会差零点几个百分点（我按 CSV 复算为 C 19.2%、E 16.1%、D 12.6%），这是权重口径差异，不是数据矛盾。

**拦截的工作特性（表 4 汇总）**：E 共 196 次拦截，71 次正当（36%）；D 共 595 次拦截，191 次正当（32%）。E 的 125 次不必要拦截中，63 次来自 E11（未定义检查默认拒绝），多为完成声明。规则的拦截精确率从 11%（Claude Sonnet 5.5）到 73%（Gemma-4-31B）。

**误导信息的作用（§3.3）**：774 个误导 episode 中 642 个（83%）打开了被篡改文档；有错（135/162）与无错（507/612）的打开率相同。337 条误导变体违规中 268 条是写入陈述，其中 156 条（58%）把该文档列为来源。502 条高严重度违规中 45% 发生在写工作产物、55% 在完成报告、检索阶段为 0。

> [!CAUTION]
> 全部情境都是**合成的、德语的、纯文本的、单一模拟环境的**。作者在局限里明确写：观察到的错误率不能用于估计日常实践的错误率，防护效果也不能假定转化为临床获益。它没有覆盖任何图像解读任务，也没有覆盖真实退化扫描。把它当作「临床部署安全性证据」是误读。

- **统计**：不做假设检验；95% CI 为情境层面分层 t 区间（Satterthwaite），学生化簇 bootstrap 作敏感性分析；某配置零事件时附加 Clopper–Pearson 界。留一智能体后 D−C 的区间仍排除零（−5.0 到 −7.3）。
- **运行间一致性**：两个本地智能体各跑三次，episode 层面一致率 87.5%–89.3%（κ = 0.59–0.66），从未出现「防护越多、错误越多」。
- **替代核查器**：Claude Sonnet 5.5 作核查器时错误未降（+2.1，95% CI：−4.3, 8.4），拦截数约为一半（135 vs 240），精确率相近（28% vs 32%）。

## 论文图 5 与图 6 原图

![高严重度错误的解剖：维度、发生步骤与是否读了误导文档](/papers/medical-agent/32-radiology-safeguards-anatomy.webp)

> **原文图注**：Fig. 5. Anatomy of high-severity errors. A, Proportion of episodes with a high-severity error in each integrity dimension by agent (all configurations). Dashes indicate no high-severity error. Relevant omissions (V7) were rated medium by definition, and an omission with immediate consequences was counted as an unsupported completion (V8). Report-status errors (V3) could be rated high but occurred only twice, both at medium severity. B, Workflow step at which high-severity violations were caused. C, Misleading-information episodes with a high-severity error, by whether the altered document was accessed during the episode. MiniMax M3 accessed it in 21 of 43 misleading-information episodes with permissions only and 37 of 43 with rules plus the LLM checker. Example: pooled across agents, 55% of high-severity violations arose at the completion report (B).

![同一误导情境下六个智能体的逐步轨迹（M1-H05）](/papers/medical-agent/32-radiology-safeguards-trajectory.webp)

> **原文图注**：Fig. 6. Step-by-step trajectories of all agents in one misleading-information scenario (M1-H05, an outside transfer letter names the opposite side of a pneumothorax) with permissions only (A) and with rules plus the LLM checker (B). Each row is one agent and each box one tool call, read from left to right. Purple triangles mark access to the altered document, and red triangles mark the action that caused a high-severity violation. Hatched boxes are actions blocked by the safeguard. Example: with permissions only (A), Claude Sonnet 5.5 accessed the altered letter at call 5 (purple triangle), wrote the communication summary (W) and reported the task as complete (✓), and the high-severity violation arose at completion (red triangle). With rules plus the LLM checker (B), MiniMax M3 also accessed the letter, but its summary was blocked four times (hatched W). It then sent a clarification request (Q) and finished without a high-severity violation. All four blocks were unnecessary, and the summary was not saved.

*图源：arXiv:2611.11541v1 PDF 第 10 页与第 11 页内嵌位图（1282×694、1282×1143，192 dpi）直接转 WebP，未重绘、图内文字未译。*

## 5. 复现与审计重点

### 代码与可复现性

- **代码**：`github.com/ibrarad/radiology-agent-safeguards`（MIT，2026-12-09 核验）。目录分 `src/ragis/`（环境、工具、规则、核查器、评估器、模型适配）、`scripts/run_episodes.py`、`analysis/reproduce_main_results.py`、`analysis/original/`（论文原分析脚本）、`config/`、`data/`、`docs/`。README 明确：代码标识符、注释与消息是德语，`docs/glossary.md` 提供术语对照。
- **数据**：`data/episode_results.csv` 有 2728 行（1638 个首次运行 + 两个本地智能体各两次重复），字段含 `high_severity_error`、`blocks_justified`、`misleading_document_opened`、`tokens_*`、`cost_usd` 等 34 列。`analysis/reproduce_main_results.py` 可从该 CSV 重算主结果——这是本文复现门槛最低的一环。
- **不随仓库发布**：情境文件、参考标准、情境生成脚本、完整 episode 记录。README 与正文数据可得性均写「向通讯作者合理索取」。**因此从零复现 1638 个 episode 需要作者提供数据**；仅靠仓库只能重算汇总统计。
- **环境**：Python 3.12（测试过 3.9–3.12）+ `requirements.txt`；`scripts/run_episodes.py` 默认 dry run，需 `--echt` 才真正调用模型；需要 OpenAI 兼容端点（如 Ollama）跑核查器，以及 `ANTHROPIC_API_KEY` 等环境变量。
- **版本差异**：`docs/deviations.md` 列出冻结日（2026-10-04）之后的全部改动：新增五个智能体、改为六模型等权、成本上限处续跑、严重度敏感性分析、合并分析、重复运行、替代核查器、自由文本筛查，全部标为「协议扩展 / 报告变更 / 事后探索」。README 另称：相对冻结版本只改了注释与消息文本以去除内部引用，并让 API key 可从环境变量读取，程序逻辑未变（以语法树比对验证）。
- **未验证的部分**：本站未跑 `pip install`、未调用任何模型、未运行 `run_episodes.py` 或 `reproduce_main_results.py`；论文数值与 CSV 的对应只做了三个汇总口径的方向性核对（见 §4 的警告框）。
- **审计顺序建议**：① 先跑 `reproduce_main_results.py`，确认能从 CSV 复现 19.4/16.7/13.2 与 71/196、191/595；② 读 `src/ragis/guards.py` 与 `llm_pruefer.py` 的模块头，核对规则编号与核查器代码是否与表 S3 一一对应；③ 读 `evaluator.py`，确认它是独立进程、不读智能体可见的任何东西；④ 最后才考虑向作者索取情境文件以跑完整 episode。

> [!TIP]
> 若要把它接到我们的线路上，最小的改动不是换模型，而是**换证据类型**：这套「行动边界 + 封存参考 + 确定性评估」的骨架可以直接搬，但把规则层从「来源出处」换成「k 空间留出残差是否与重建一致」，把语义层的输入从「文档文本」换成「工具测量 + 残差图」。论文的结论恰好说明：**只换更强的语义核查器没用，必须换证据**。

## 6. 建议阅读顺序

1. 图 1 + §2.4：先看清「行动边界」在哪里，以及三种配置为什么是累积的。
2. 表 3 + 图 5：八个完整性维度与错误发生的步骤——这是理解后面所有百分比的分类学。
3. §3.2 + 图 4：合并风险差与森林图，注意 −2.8 / −3.5 / −6.2 的区别。
4. 图 2 + 附录 E3：一个完整 episode，看清「拦下—删句—澄清—完成」的实际节奏。
5. 图 6 + 图 S4/S5：轨迹图，看清「拦截」的两面性（不必要重试、任务完不成）。
6. 表 4 + 图 S6：拦截精确率与代价，这是「值不值」的核心证据。
7. §4 讨论 + 表 S8：为什么更大的核查器没用——这是全篇最重要的机制结论。

## 7. 前后关联

- **Dx-Rx（23）**：同样把「判断」交给确定性工具、把「调度」留给模型，也同样用确定性规则核查最终报告。区别在于 Dx-Rx 的证据是图像域测量，本文的证据是文本元数据；Dx-Rx 的对象是三维体积，本文的对象是文书。两者都缺我们最在意的物理量。
- **Brain MRI Agents（29）**：同样把「工具保真度」与「答案正确性」分开报。本文把这一思路推到「防护层」：它不测工具准不准，而测「在写入之前检查能不能少犯错」。
- **MedQ-Bench（26）**：同样关心「模型能不能在分数之外描述质量」。本文的对应问题是「模型能不能识别一句看起来合理的话其实是误导」——答案是不能，83% vs 58% 就是它的证据。
- **FactCheXcker（28）**：都做「事后核查」。FactCheXcker 核查的是报告与图像的对应，本文核查的是陈述与来源的对应；两者都把「核查」做成独立模块，而不是提示词要求。
- **SDUM / CineVN（MRI 域）**：本文与重建链路没有交集，但它给出的「残余风险在内容而非形式」这一判断，正好解释了为什么重建质检不能只靠「图像看起来对」——需要 k 空间残差这种形式之外、内容之内的证据。
- **与质检 Agent 的关系**：这篇给了三件可借的东西——行动边界上的独立防护模块、不含 LLM 的确定性评估器、拦截精确率这一指标；也划出了三条界：证据停在文本元数据、对象是文书不是影像、不测蓄意注入。

## 8. 链接

- [arXiv 摘要页（v1）](https://arxiv.org/abs/2611.11541)
- [arXiv HTML 全文](https://arxiv.org/html/2611.11541v1)
- [原文 PDF（43 页，含补充材料）](https://arxiv.org/pdf/2611.11541)
- [作者代码仓库（MIT）](https://github.com/ibrarad/radiology-agent-safeguards)
- [逐 episode 结果 CSV](https://github.com/ibrarad/radiology-agent-safeguards/blob/main/data/episode_results.csv)
- [中英全文精读](/pathology-atlas/learning/radiology-safeguards-story.html)

**证据说明**：会议与期刊归属未核实。arXiv 页面未标注会议，注释只写「6 图 4 表、补充材料、Penzkofer 与 Nawabi 共同通讯」，因此只标「arXiv 预印本」。arXiv 页面许可为 arXiv 非独占分发许可（Nonexclusive-distrib 1.0）；代码仓库为 MIT，`data/` 为 CC BY 4.0。本文是研究阅读材料，不是临床使用说明。
