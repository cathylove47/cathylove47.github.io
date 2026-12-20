# 31｜VERITAS：把「假设 → 统计」做成可逐件审计的多智能体共同科学家

**论文**：Lucas Stoffl, Benedikt Wiestler, Johannes C. Paetzold. *VERITAS: A Multi-Agent Co-Scientist for Verifiable Image-Derived Hypothesis Testing.* ECCV 2026（海报，2026-09-10，ECVA 官方 virtual 站点收录）；arXiv:2604.12144v2（2026-07-01，43 页单栏，唯一带完整附录的版本；v1 2026-04-13）。  
**定位**：不让 LLM「看一眼图就下结论」，而是让它组织四个阶段（规划 → 分割 → 统计 → 解释）把自然语言假设跑成可执行分析，并把每个结论追到计划 JSON、掩膜、Python 代码与统计输出；评价指标不是总准确率，而是「裁定」与「统计量实际支持的证据标签」之间的落差  
**精读核验**：依据 arXiv v2 的 LaTeX 源码包通读摘要、§1–5、附录 A–K、图 1–5、表 1–20 与 85 条参考文献（2026-12-09），并与 ECCV 2026 相机版（ECVA PDF，19 页双栏）核对标题、作者单位与主结果数字（81.4% / 71.2% / 86.6%）；代码仓库 `LucZot/veritas` 只读克隆核对目录、`src/veritas/`、`experiments/`、`mcp_servers/`、`example_run/` 与 LICENSE（Apache-2.0，commit 05a2c1e），**未安装依赖、未下载 SAT 权重、未调用任何 LLM、未复现任何数字**，下文结果均为论文自报。

**[打开中英全文对照精读页](/pathology-atlas/learning/veritas-story.html)** — 摘要、正文、附录 A–K、5 张图、20 张表与 85 条参考文献逐段双语对照，附术语表与「功效 / 证据标签」口径卡。

## 原文摘要

> Scientific research based on multimodal clinical data (including medical imaging) requires coordinating clinical, radiological, programming, and biostatistical expertise, a fragmented process that bottlenecks discovery. We present VERITAS (Verifiable Epistemic Reasoning for Image-Derived Hypothesis Testing via Agentic Systems), a clinical co-scientist: a multi-agent system that autonomously tests natural-language hypotheses and produces a fully auditable evidence trail, tracing every conclusion through executable outputs from analysis plan to segmentation masks to statistical code to final verdict. Unlike prior AI-scientist systems, which mainly operate on tabular or text data, VERITAS grounds autonomous discovery directly in medical images. It decomposes the workflow into four phases handled by role-specialized agents, and introduces an epistemic evidence label framework that mechanically classifies outcomes as Supported, Refuted, Underpowered, or Invalid by jointly evaluating significance, effect direction, and study power. This distinction is critical in medical imaging, where non-significant results often reflect insufficient sample size rather than absent effects. We construct a tiered benchmark of 64 hypotheses spanning six complexity levels across cardiac and brain glioma MRI datasets. VERITAS reaches 81.4% verdict accuracy with frontier models and 71.2% with locally-hosted open-weight models (8–30B), outperforming all single-model baselines in both classes. It also produces the highest rate of independently verifiable statistical outputs (86.6%), so even its failures remain diagnosable through artifact inspection. Structured multi-agent decomposition thus substitutes for model scale while preserving the verifiability that scientific discovery demands. We release code, hypothesis bank, and evaluation pipeline.

*来源：arXiv:2604.12144v2 `main.tex` 的 `abstract` 环境，逐字原文，未改写、未压缩。*

## 中文摘要

> 基于多模态临床数据（包括医学影像）的科学研究，需要把临床、影像、编程与生物统计四类专长协调起来；这种碎片化的流程成了发现工作的瓶颈。我们提出 VERITAS（可验证认识论推理 · 图像派生假设检验 · 智能体系统），它是一个临床共同科学家：一个多智能体系统，能自主检验自然语言假设，并产出一条完全可审计的证据链，把每个结论都追溯到可执行的产出——从分析计划到分割掩膜，到统计代码，再到最终裁定。与此前主要在表格或文本数据上运作的 AI 科学家系统不同，VERITAS 把自主发现直接扎根在医学影像上。它把工作流分解为四个阶段，由角色专门化的智能体分别处理，并提出一套「认识论证据标签」框架，联合评估显著性、效应方向与研究功效，从而机械地把结果归类为 Supported、Refuted、Underpowered 或 Invalid。这一区分在医学影像里至关重要——不显著的结果往往反映样本量不足，而不是效应不存在。我们构建了一个分层基准，含 64 条假设，横跨六个复杂度层级，覆盖心脏与脑胶质瘤 MRI 数据集。VERITAS 在前沿模型上达到 81.4% 的裁定准确率，在本地部署的开源权重模型（8–30B）上达到 71.2%，在两档模型中都优于全部单模型基线。它还产出了最高比例的可独立复核统计输出（86.6%），因此即便失败，也能通过工件检查定位原因。结构化的多智能体分解由此替代了模型规模，同时保住了科学发现所要求的可验证性。我们公开代码、假设库与评测流水线。

*译文：逐句对译上方原文摘要，未增删内容；术语 Supported / Refuted / Underpowered / Invalid 保留原文，便于与表 1 对照。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 基于多模态临床数据的研究需要协调临床、影像、编程和统计专长
现有做法 | AI 科学家多在表格或文本数据上运行，难以直接处理医学影像证据
关键缺口 | 流程碎片化导致结论难追溯，单模型看图下结论也缺乏可审计的证据链
核心矛盾 | 既要让智能体自主完成规划、分割与统计，又要能逐件检验每个结论的来源
本文切入点 | 用角色化多智能体执行四阶段流程，并机械地由统计量导出证据标签
```

**图意说明**：这条链说明医学影像研究中的协作与可审计难题，VERITAS 因此把自然语言假设拆成可执行的计划、分割、统计与解释四阶段，并保留完整证据链。

### 论文框架图

```pipeline
输入假设与数据 | 输入自然语言假设与影像数据集，进入多智能体协作流程
分析规划 | PI、影像专家与统计学家协同生成结构化分析计划
分割与统计 | 神经分割得到图像掩膜，沙盒中生成并执行代码产出统计量
解释与裁定 | 智能体基于计划与统计输出给出最终裁定
证据分类 | 证据分类算子从统计输出机械导出 Supported、Refuted 等标签
溯源输出 | 每个阶段保存版本化产物，形成从假设到结论的审计链
```

**图意说明**：输入假设先被规划成可执行步骤，随后分割与统计产出实际证据，智能体据此给出裁定，而证据分类算子独立地由统计量导出标签，整个流程留下可追溯的版本化产物。

**原图图注中译**：Figure 1：VERITAS 架构与证据流。给定自然语言假设和数据集，三个角色专门化的智能体（PI、影像专家、统计学家）与一位评审者通过四个阶段协作：(1) 协作分析规划，产出结构化计划；(2A) 神经分割，将所有证据锚定在由图像导出的掩膜上；(2B) 沙盒中的代码生成与执行，产出统计输出；(3) 在累积的工作流历史背景下解释阶段 2B 的统计输出，产出裁定。证据分类算子（ECO）从阶段 2B 的输出中机械地导出证据标签。每个阶段都产出版本化产物（右），形成从假设到结论的完整来源链。Figure 2：通过产物来源实现可审计性。每个阶段都产出版本化、可检查的产物。实线检查是工作流内的有效性门；虚线检查是评估者事后施加的计划—执行一致性测试。证据标签由证据分类算子（ECO）从阶段 2B 统计量机械导出，独立于智能体判断。

## 论文 Figure 1–2 原图

![VERITAS 的四阶段架构与证据流](/papers/medical-agent/31-veritas-architecture.webp)

> **原文图注**：Figure 1. VERITAS architecture and evidence flow. Given a natural language hypothesis and dataset, three role-specialized agents (PI, Imaging Specialist, Statistician) with a Critic collaborate through four phases: (1) collaborative analysis planning producing a structured plan; (2A) neural segmentation, grounding all evidence in image-derived masks; (2B) sandboxed code generation and execution yielding statistical outputs; and (3) interpretation of the Phase 2B statistical outputs in the context of the accumulated workflow history to produce a verdict. The Evidence Classification Operator (ECO) mechanically derives the evidence label from Phase 2B outputs. Every phase produces a versioned artifact (right), forming a complete provenance trail from hypothesis to conclusion.

*图源：图 1 取自 arXiv v2 源码包 `figures/Figure1.pdf`，按 200 dpi 转 WebP，未重绘、未描摹。图中标签的中文对照见全文精读页。*

![工件溯源图：六类工件、四道校验闸门与一个旁路算子](/papers/medical-agent/31-veritas-provenance.webp)

> **原文图注**：Figure 2. Auditability through artifact provenance. Every phase produces versioned, inspectable artifacts. Solid checks are in-workflow validity gates; the dashed check is a post-hoc plan–execution consistency test applied by the evaluator. The evidence label is derived mechanically from Phase 2B statistics via the Evidence Classification Operator (ECO), independent of agent judgment.

*图源：`figures/Figure2A.pdf`，同样按 200 dpi 转 WebP、未重绘。注意图中两条容易误读的细节：阶段 2A 有一条被跳过的旁路（metadata-only 假设），以及虚线连接的一致性检查是评测方事后做的，不是系统自检。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**它把「AI 帮医生做研究」拆成两件可核对的事——一条能被逐件打开的执行链，和一个不由 LLM 说了算的证据标签。** 前沿模型 81.4%、本地 8–30B 模型 71.2% 的裁定准确率只是入口；真正值得抄的是「ECO 对智能体扣留」这个设计：于是「智能体说 YES」和「统计量支持 SUPPORTED」成了两个独立观测量，落差本身成了指标。

- **问题**：把床旁观察变成统计上有效的结论，需要队列定义、分割、指标计算、检验选择、结果解释五件事跨学科协作。AI scientist / co-scientist 一脉（AI Scientist、AI co-scientist、Robin）主要处理表格或文本；医学 Agent 一脉（MedAgent-Pro、MDAgents、AgentMD）停在逐患者诊断或决策支持。两边都缺「从图像出测量、再到人群层面统计检验」这条链。
- **做法**：三个角色（PI、影像专家、统计学家）+ 一个只在执行阶段启用的评审者，走四个阶段；每阶段只产出结构化工件（`plan.json`、`segmentation_request.json`、掩膜、`analysis.py`、`statistical_results.json`、`verdict.json`），失败可在原阶段迭代（每轮最多 8 次代码执行）。
- **关键设计（ECO）**：证据分类算子读阶段 2B 的统计输出，按表 1 四行规则机械给出 Supported / Refuted / Underpowered / Invalid，**完全不经过智能体**，并在阶段 3 之前扣留。这样「裁定」与「证据标签」是两套可比较的观测量。
- **证据（论文自报）**：64 条假设（ACDC 32 + UCSF-PDGM 32），六个复杂度层级（L0 不可检验 → L5 多变量生存/回归），每条跑 10 次。前沿 81.4% / 本地 71.2% 多数投票裁定准确率；证据扎根率 86.6%（前沿）；审计意义上的「幻觉显著性」两档都 ≤ 2.7%。
- **最该注意的落差**：所有方法的裁定准确率都高于证据准确率（本地 VERITAS 71.4% vs 63.4%）。L5 上单模型基线裁定最高 92%、证据 0%——它们「猜对了」，但没有有效统计支撑。VERITAS 的裁定–证据落差只有 8–11 个百分点。

**推荐理由**：这篇与我们「用证据否决工具输出」的路线咬合最紧，但它否决的不是伪影，而是**结论本身**：一个假设能不能被判为 Supported，由 $(p,\delta,n,\delta_0)$ 决定，不由模型的口才决定。可以直接借走三件事：① 四阶段 + 版本化工件的溯源骨架；② 把「功效不足」单列成 Underpowered 的认识论自觉（我们评测量信度时同样需要区分「测不准」与「样本不够」）；③ 用「裁定–证据落差」而不是总准确率来暴露失败。它缺的正是我们要补的那一环：证据停在图像域与统计量，没有 k 空间留出残差，也没有对单个测量值给出可信度。

## 2. 问题及研究位置

| 路线 | 代表 | 解决什么 | 剩下的问题 |
|---|---|---|---|
| AI scientist / co-scientist | AI Scientist [1]、AI co-scientist [2]、Robin [3] | 自动跑完整研究循环 | 主要在表格/文本上；无医学影像，也无功效分析 |
| 序贯否证 | Popper [25] | 带形式化误差控制的假设验证 | 表格与文本；医学影像缺失 |
| 医学多智能体 | MDAgents [31]、MedAgents [30]、AgentMD [32] | 诊断推理与临床决策支持 | 逐患者，不做事群层面统计检验 |
| 影像工具 Agent | MedAgent-Pro [35]、VoxelPrompt [18] | 分割 + 编码算临床指标 | 感知/单例层面，不做队列推断 |
| 影像组学 Agent | MESHAgents [45] | 心血管影像的表型关联 | 只在**预抽取**的表格表型上推理，不从图像取测量；无证据强度分类 |
| **VERITAS** | — | 视觉测量 + 可执行统计 + 功效感知证据标签，端到端可审计 | 真值来自数据集内部；单分割后端；不建模分割不确定性 |

与用户工作的关系：这篇属于我们调研里「安全机制四类」的第①类（物理/规则校验器）与第②类（先测量、后检查）之外的第三类——**对结论本身做机械裁决**。Dx-Rx 用确定性工具否决「模型觉得修好了」，VERITAS 用确定性算子否决「模型觉得支持了」。两者共同的结构是：**把判断权从 LLM 手里拿走，交给一个可复算的算子**，LLM 只负责编排。差别是 Dx-Rx 的证据在图像域（σ、条纹 RMS），VERITAS 的证据在统计量域（$p$、$\delta$、$\pi$）；而我们要的是最贴身的第三层——**k 空间留出残差**。

> [!NOTE]
> 论文关键词写的是 *AI Co-Scientist · Multi-Agent Systems · Large Language Models · Scientific Discovery · Medical Image Analysis*。这是一篇「系统 + 基准」型论文：方法只占 3 页，附录 30 页几乎全在交代基准、真值计算、提示词与失败案例——读它更像读一份可复现的实验协议。

## 3. 核心方法和数据流

核心转换：把「这条自然语言假设成立吗」这个需要专家判断的问题，拆成**一条固定顺序的可执行流水线**，并在流水线末端接一个**确定性分类器**。整篇的巧思不在于让模型更聪明，而在于让「模型说了什么」不再污染「数据支持什么」。

```pipeline
解析与规划 | 给定假设 $\mathcal{H}$ 与数据集元数据，三智能体产出结构化计划：目标队列、结构、观测、指标与检验；校验器对照数据集检查 schema，判定 TESTABLE / UNTESTABLE
视觉测量 | 影像专家把计划翻成分割请求，SAT 后端产出逐患者二值掩膜；后续一切定量都以这些掩膜为根
写码与执行 | 统计学家写 Python：经受限 API 取掩膜与元数据、算指标、跑检验，输出 $p$、$\delta$、$CI_{95}$、逐组 $n$；沙箱执行，失败按执行轨迹迭代（每轮 $\le 8$ 次）
机械裁决 | ECO 用 $(p,\delta,n,\delta_0)$ 与表 1 规则给出证据标签 $\ell$；它不在智能体回路里，也不告诉阶段 3
解释与裁定 | 智能体只在规划输出与统计输出上讨论，给出 $v\in\{\text{YES},\text{NO},\text{INCONCLUSIVE}\}$；与 $\ell$ 的落差即诊断信号
```

> [!TIP]
> 把它想成一间**有独立质检科的手术室**：主刀团队（三个智能体）负责做手术、写记录；质检科（ECO）只按化验单判「合格/不合格/标本不足/作废」，而且**不把化验结论告诉主刀**。于是「主刀说成功了」和「化验说合格了」是两份独立记录，事后一对就能看出哪台手术是运气好。

四标签的判据（表 1）：

$$
\ell=\begin{cases}
\text{Supported} & p<\alpha \ \wedge\ \text{方向相符}\\[2pt]
\text{Refuted} & (p\ge\alpha \wedge \pi\ge0.80)\ \vee\ (p<\alpha \wedge \text{方向相反})\\[2pt]
\text{Underpowered} & p\ge\alpha \ \wedge\ \pi<0.80\\[2pt]
\text{Invalid} & \text{不可检验或执行失败}
\end{cases}
$$

其中 $\pi$ 是在最小关心效应量（SESOI）$\delta_0$ 处算出的统计功效，$\alpha=0.05$。这一步的实质是：**把「不显著」劈成两种**——功效够而不显著（Refuted，是真的没效应），功效不够而不显著（Underpowered，是没测出来）。医学影像的小亚组里，后者远多于前者。

> [!WARNING]
> 「证据标签」不等于「裁定正确」。ECO 只保证：给定智能体产出的统计量，标签是什么。一个把中介变量当前混杂因素调整、从而把强效应算成零的模型，会被 ECO **忠实地**判成 Refuted——标签正确反映统计量，但结论是错的。论文附录 D 的 glioma_02 就是这个例子。

## 4. 论文证据与实验范围

**主表：64 条假设 × 10 次运行（表 3，%）**

| 方法 | 运行级证据 | 运行级裁定 | 投票级证据 | 投票级裁定 | 完成率 |
|---|---:|---:|---:|---:|---:|
| **本地 / 开源权重（GPT-OSS-20B 档）** | | | | | |
| SMa 直接推理 | – | 56.1 | – | 55.9 | – |
| SMb 预计算特征上写码 | 58.1 | 63.8 | 61.0 | 62.7 | – |
| SMc 经 API 一次性写码 | 39.0 | 63.2 | 40.7 | 59.3 | – |
| SMd 迭代 agentic | 46.3 | 66.0 | 52.5 | 66.1 | – |
| SMe 单模型跑四阶段 | 55.1 | 58.0 | 57.6 | 61.0 | – |
| **VERITAS（本地）** | **63.4** | **71.4** | **67.8** | **71.2** | 78.1 |
| **前沿（GPT-5.2）** | | | | | |
| SMa 直接推理 | – | 55.9 | – | 55.9 | – |
| SMb 预计算特征上写码 | 63.7 | 70.7 | 69.5 | 69.5 | – |
| SMc 经 API 一次性写码 | 52.9 | 72.8 | 61.0 | 76.3 | – |
| SMd 迭代 agentic | 64.7 | 76.6 | 64.4 | 74.6 | – |
| SMe 单模型跑四阶段 | 60.8 | 65.5 | 59.3 | 61.0 | – |
| **VERITAS（前沿）** | **70.0** | **81.0** | **76.3** | **81.4** | 87.5 |

**分层证据准确率（表 4，%）**：ACDC 上 VERITAS 本地 91.0 / 前沿 90.0；UCSF-PDGM 上 36.7 / 50.7。按层级：L2 最强（71–90%），L5 只有 VERITAS 非零（本地 30.0、前沿 16.0），所有单模型基线 L5 证据准确率为 **0%**。

**诊断率（表 5，%）**

| 方法（前沿档） | 过度声称 | 错误否定 | 幻觉显著性 | 合成数据 | 写死 $p$ | 可验证性 |
|---|---:|---:|---:|---:|---:|---:|
| SMb | 34.7 | 15.3 | 11.7 | 2.2 | 4.1 | 82.8 |
| SMd | 14.8 | 11.7 | 0.0 | 0.6 | 3.3 | 70.5 |
| **VERITAS** | 20.0 | 12.6 | 0.4 | 3.6 | 15.0 | **86.6** |
| 本地 VERITAS | 7.2 | 24.2 | 2.7 | 10.9 | 2.4 | 77.3 |

> [!CAUTION]
> 三个分母别混：主指标「证据准确率」只在**产出了可执行统计输出的运行**上算；「裁定准确率」的分母可以更大（有裁定但统计不完整）；「完成率」（78.1 / 87.5）是另一条轴。表 14 又把「仅完成运行」与「端到端（失败计错）」分开：本地模型在 UCSF 上的裁定从 49.0% 跌到 33.7%（执行税 −15.3pp），前沿从 83.2% 跌到 74.0%（−9.2pp）。

> [!WARNING]
> 所有「图像测量」都由同一套 SAT 分割掩膜导出，真值也用同一份掩膜（附录 G）。因此证据准确率衡量的是**统计与代码层面**的正确性，不是「从原始 DICOM 到掩膜」这一段的对错。作者在局限里承认：分割只当点估计，不确定性未传播。把 86.6% 的可验证性读懂成「临床可用」是越界。

- **可复现性（附录 C.3）**：cardiac_01（L2）跑 100 次，95 次成功、裁定 100% 正确；glioma_25（L5）只成功 68 次、裁定 37.7%。这是全文最诚实的数字。
- **消融（表 6、表 9）**：ACDC 几乎不随配置变化（90–91%）；敏感性全在 UCSF。上下文 16k 最好，8k 与 32k 都更差；去掉评审者反而略升；全换 8B 让合计证据掉 44.4pp。
- **唯一失败的「最强效应」**（附录 D）：glioma_02 真值 $p=9.7\times10^{-29}$、$r=0.71$，但前沿配置 5 次全错——因为智能体把「肿瘤分级」当混杂因素调整，而分级是 IDH → 增强的**中介变量**。

## 5. 复现与审计重点（代码与可复现性）

**仓库事实（2026-12-09 只读克隆 `github.com/LucZot/veritas`，commit `05a2c1e`，Apache-2.0）**

| 项目 | 核对结果 |
|---|---|
| 目录 | `src/veritas/`（63 个 `.py`）、`experiments/`（`run_experiments.py`、`evaluation.py` 2990 行、`tiered_hypothesis_bank.json`）、`mcp_servers/`（`code_execution/`、`sat_segmentation/`）、`example_run/`、`scripts/`、`tests/` |
| 训练脚本 | **没有**。这不是训练型工作，只有推理与评测脚本 |
| 推理/评测入口 | 有，且与论文一致：`experiments/run_experiments.py --bank ... --n-runs 10 --config ...`；`evaluate_experiment_folder.py` 可离线重打分（不调 LLM） |
| 权重 | **不含**。SAT 分割后端需另建 conda 环境（Python 3.11）并下载约 6.5 GB checkpoint（`scripts/setup_sat.sh`）；LLM 权重走 Ollama 或 OpenRouter |
| LICENSE | Apache-2.0（另有 `NOTICE`、`CITATION.cff` v1.1.0） |
| 假设库 | `experiments/tiered_hypothesis_bank.json`：64 条，metadata 记录 `by_tier` 为 L0 5 / L1 9 / L2 23 / L3 6 / L4 16 / L5 5，与表 19 一致 |
| ECO 实现 | `experiments/evaluation.py` 的 `compute_evidence_label()` 与 `_resolve_sesoi_profile()`，按 SESOI 档重算功效——与论文「评测方独立计算、不透露给阶段 3」一致 |
| 冻结示例 | `example_run/or_gpt52/` 与 `example_run/ollama_local/` 各保存一条假设的完整运行目录（讨论、分割请求、代码、图、统计、裁定），可无密钥检视 |

> [!WARNING]
> **核对中发现的两处不一致**，引用时以论文为准并注明：① 仓库 `tiered_hypothesis_bank.json` 的 metadata 把对照类型记成 positive 36 / negative 13 / no-effect 2 / nonsense 2 / underpowered 6 / untestable 5（合计 64），而论文表 2 与表 13 写的是阳性 37、阴性 12、无效应 2、无意义 2——阳性与阴性各差 1 条，分组界线与仓库标注略有出入；② 论文正文说评审者「默认在执行阶段启用」，附录表 9 的消融显示「评审者参与全部阶段」会显著变差，与正文「去掉评审者几乎无影响」不矛盾，但两处措辞容易被读成同一结论。
> 另外，示例图 4 内标注 Cohen's $d=6.26$，正文表为 $-6.15$：符号约定（组 1 减组 2 的方向）不同，不是两个效应量。

> [!NOTE]
> 复现门槛的现实估计（本站判断，未实测）：不装 SAT 也能跑通「metadata-only（L1）」与「预计算特征（SMa/SMb）」路径；要复现表 3 的完整数字，需要 ACDC（需注册）与 UCSF-PDGM（TCIA 免费）两份数据 + SAT checkpoint + 一个前沿模型 API key，按附录 E.9 只需单块 L40/A40 做本地档。**真正贵的是 LLM 调用**：64 假设 × 10 次 × 两档模型，且每次可能触发多轮代码执行。

## 6. 建议阅读顺序

1. **先读表 1 与 3.3 节**（证据标签定义）——不理解四标签，后面所有百分比都会读错。
2. **再读图 1 + 图 2**（架构与工件溯源）——这是全文的骨架，17 秒能看懂「链」长什么样。
3. **读 4.5 节与表 4**（裁定 vs 证据的落差、L5 的 0%）——这是最值钱的分析，比总准确率更有信息。
4. **读附录 D**（失败案例）——中介变量调整那个案例，是当前 LLM 统计 Agent 的共同软肋。
5. **最后读附录 E.8 与 G**（功效公式与真值流水线）——想复现或改评测时必须看。
6. 附录 H、I（系统提示与议程模板）留到要自己搭一套时再看；它们是「可抄的工程细节」。

## 7. 前后关联

- **Dx-Rx（本库 23）**：同样把判断权交给确定性工具，但对象是伪影修复；VERITAS 把同一思想推进到「结论裁决」。两篇合读，能看清「仪器化 + 可复核」这条线怎么从图像域走到统计域。
- **Brain MRI Agents（本库 29）**：同样是「LLM 只编排、工具干活」，但那篇的核心发现是「工具调用全对、答案仍可能错」；VERITAS 的裁定–证据落差正是同一现象的另一种度量。
- **CineMR / CARA-VL / MARCUS（本库 27、17、16）**：它们都在「分割 → 测量 → 判断」这条链上，但停在下游指标或诊断；VERITAS 补上了「统计检验 + 功效」这一段。
- **Glass-box CMR（本库 21）** 与 **FactCheXcker（本库 28）**：前者逐值核对，后者重算测量值；VERITAS 的 ECO 是「逐值核对」在群体统计上的版本。
- 与我们的质检 Agent 的关系：我们想让 VLM 读工具证据、提示「哪些测量不可信」；VERITAS 给的是一条现成的评测骨架——**把「模型说了什么」与「证据支持什么」分开记，落差就是指标**。

## 8. 链接

- 论文（arXiv v2）：<https://arxiv.org/abs/2604.12144>
- ECCV 2026 官方海报页：<https://eccv.ecva.net/virtual/2026/poster/5484>
- ECCV 2026 相机版 PDF：<https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/10931.pdf>
- 作者项目页：<https://luczot.github.io/veritas/>
- 代码（Apache-2.0）：<https://github.com/LucZot/veritas>
- 全文中英对照精读页：[veritas-story.html](/pathology-atlas/learning/veritas-story.html)
- 数据集：ACDC <https://www.creatis.insa-lyon.fr/Challenge/acdc/> · UCSF-PDGM <https://www.cancerimagingarchive.net/collection/ucsf-pdgm/>
