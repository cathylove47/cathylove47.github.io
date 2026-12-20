# 16｜MARCUS：三个 3B 心脏专家 + 一个只看文本的编排器

**论文**：MARCUS: An Agentic, Multimodal Vision-Language Model for Cardiac Diagnosis and Management，arXiv:2603.22179v2（v1 2026-03-23，v2 2026-09-12；截至 2026-12-09 未见期刊或会议录用信息）  
**定位**：把三种心脏无创检查（ECG、超声、CMR）各训一个 3B 视觉语言专家，再用一个只通过自然语言通信的 LLM 编排器统一调度；关键新增是推理期对每个子查询做「无图像」反事实探测，用来压「海市蜃楼推理」  
**精读核验**：依据 arXiv v2 的 LaTeX 源码包（`MARCUS.tex`、`Supplement_body.tex`、`references.bib`）与 arXiv HTML 全文，逐段核对正文 §1–3、补充材料 §1–16、39 条参考文献与 7 张补充表；官方仓库 `AshleyLab/MARCUS` 只核对了 LICENSE（CC BY-NC 4.0）与 README（宣称 MIT）以及 Hugging Face 权重链接的状态（2026-12-09 返回 401），**未下载权重、未运行代码、未复现任何数字**，下文结果均为论文自报。

**[打开中英全文对照精读页](/pathology-atlas/learning/marcus-story.html)** — 正文与补充材料逐段双语对照，含 15 张图（6 张正文 + 9 张补充）、7 张补充表与 39 条参考文献。

## 原文摘要

> Cardiovascular disease remains the leading cause of global mortality. Progress is hindered by a critical bottleneck: human interpretation of complex cardiac tests. Artificial intelligence (AI) has emerged as a potential solution, however current vision-language models are limited to single-modality inputs, and are non-interactive. Here, we present MARCUS (Multimodal Autonomous Reasoning and Chat for Ultrasound and Signals), an agentic vision-language system designed for end-to-end interpretation of raw electrocardiograms (ECGs), echocardiograms, and cardiac magnetic resonance imaging (CMR) both independently and as multimodal input. MARCUS employs a hierarchical agentic architecture comprising modality-specific vision-language expert models, each integrating domain-trained visual encoders with multi-stage language model optimization, and coordinated by a multimodal agentic orchestrator. Trained on 13.5 million images (0.25 million ECGs, 1.3 million echocardiogram images, and 12 million CMR images), and our novel, expert-curated Q&A and free-text dataset spanning 1.6 million questions, MARCUS achieves state-of-the-art performance surpassing frontier models (GPT-5 Thinking and Gemini 2.5 Pro Deep Think), and four single-modality cardiac AI models (ECG: EchoNext, Echocardiogram: EchoPrime and PanEcho, and CMR: ViTa). Across internal (Stanford) and external (UCSF) cohorts, MARCUS achieves accuracies of 87–91% for ECG, 67–86% for echocardiography, and 85–88% for CMR interpretation, significantly outperforming frontier models by 34–45 percentage points ( $P<0.001$ ). Further, across five public datasets spanning four countries, MARCUS also outperforms four single-modality cardiac AI models by 6.3–35.2 percentage points ( $P<0.001$ ). On complex multimodal cases, MARCUS achieves 70% accuracy, almost triple the performance of frontier models (22–28%) and produced interactive, free-text responses with 1.7–3.0 $\times$ higher quality scores. Additionally, our agentic architecture confers resistance to mirage reasoning—the phenomenon whereby vision-language models derive reasoning traces from unintended textual signals or hallucinated visual content. MARCUS demonstrates that combining domain-specific visual encoders with an agentic orchestrator enables multimodal cardiac interpretation, offering a foundational tool for cardiologists worldwide. We release our trained models, code, and benchmark question test set open-source.

*来源：arXiv:2603.22179v2 HTML 摘要段（`abstract1.1`），逐字原文，全文一段，未删节。*

## 中文摘要

> 心血管疾病仍是全球死亡的首位原因。进展受制于一个关键瓶颈：复杂心脏检查仍需人工判读。人工智能（AI）被视为可能的解法，但现有视觉语言模型只支持单模态输入，且不能交互。本文提出 MARCUS（Multimodal Autonomous Reasoning and Chat for Ultrasound and Signals），一个 agentic 视觉语言系统，用于对原始心电图（ECG）、超声心动图和心脏磁共振（CMR）做端到端判读，既可单独输入，也可作为多模态输入。MARCUS 采用分层 agent 架构：各模态的视觉语言专家模型把领域训练的视觉编码器与多阶段语言模型优化结合起来，再由一个多模态 agent 编排器统一协调。模型在 1,350 万张图像（25 万份 ECG、130 万张超声心动图、1,200 万张 CMR）以及本文构建的、由专家整理的 160 万道问答与自由文本数据集上训练。MARCUS 的性能超过前沿模型（GPT-5 Thinking 与 Gemini 2.5 Pro Deep Think），也超过四个单模态心脏 AI 模型（ECG：EchoNext；超声：EchoPrime 与 PanEcho；CMR：ViTa）。在内部（Stanford）与外部（UCSF）队列上，MARCUS 的判读准确率为 ECG 87–91%、超声心动图 67–86%、CMR 85–88%，比前沿模型高 34–45 个百分点（$P<0.001$）。在跨越四国的五个公开数据集上，MARCUS 也比四个单模态心脏 AI 模型高 6.3–35.2 个百分点（$P<0.001$）。在复杂多模态病例上，MARCUS 达到 70% 准确率，接近前沿模型（22–28%）的三倍，并生成可交互的自由文本回答，质量分高 1.7–3.0 倍。此外，agent 架构使模型对「海市蜃楼推理」（mirage reasoning）具有抵抗力——即视觉语言模型从非预期文字线索或幻觉出的视觉内容中推导推理链的现象。MARCUS 表明，把领域专用视觉编码器与 agent 编排器结合，可以实现多模态心脏判读，为全球心内科医生提供基础工具。我们开源了训练好的模型、代码与基准测试题集。

*译文：逐句对译上方原文摘要，未增删；公式与数字照原文保留。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 复杂心脏检查判读负担重，而现有 AI 多为单模态模型
现有做法 | 单模态心脏模型给出固定标签，通用视觉语言模型可自由问答
关键缺口 | 单模态模型不能跨 ECG、超声与 CMR 综合，通用模型原始信号理解弱
核心矛盾 | 多模态证据需统一编排，且视觉语言模型易产生海市蜃楼推理
本文切口 | 用多个 3B 模态专家加只看文本的编排器，并在推理期做反事实核验
```

**图意说明**：这条链从临床判读负担与单模态模型的局限出发，指出多模态编排和幻觉两道难题，再引出专家加文本编排器的方案。

### 论文框架图

```pipeline
输入数据 | 原始 ECG、超声心动图与心脏磁共振，以及临床问题
模态专家 | 三个 3B 视觉语言专家分别编码与判读三种检查
编排分解 | 文本编排器把问题拆成模态子查询并调度对应专家
反事实核验 | 每个子查询生成三个改写与一个无图查询，比较一致性并识别海市蜃楼
加权聚合 | 按置信度综合各模态回答，冲突时以高置信度模态为准
输出结果 | 统一的交互式心脏诊断与自由文本报告
```

**图意说明**：流程用三个专家分别处理原始检查，由文本编排器分解任务并调度，再以无图反事实查询为每条回答核验视觉依据。

**原图图注中译**：MARCUS 的研究设计与评估框架。**a.** MARCUS 架构与训练流程概览。模型整合三种心脏诊断模态：心电图（ECG）、超声心动图（Echo）与心脏磁共振（CMR）。ECG 数据（25 万份）经 SigLIP 视觉编码器和两层 MLP 投影送入 30 亿参数语言模型。Echo（127 万张图像）与 CMR（1219 万张图像）数据采用带时间聚合与跨视图融合的多视图视觉编码器，再送入经组相对策略优化（GRPO）优化的语言模型。多模态编排智能体将这些输入综合为统一文本输出。训练采用多阶段优化策略，包括在 74.1 万对视觉问答上的监督微调，以及在 87.9 万道诊断多选题上的 GRPO 强化学习。**b.** 评估与验证流程。模型性能在内部测试集（Stanford）和外部验证队列（UCSF）上基准测试。评估包含两条独立轨道：(1) 覆盖三种心脏模态的视觉多选题，用于评估准确性；(2) 开放式临床推理文本题，用于评估模型进行专家级自由文本综合与交互的能力。

## 论文 Pipeline 原图

![MARCUS 的架构、训练流程与两条评估轨道（论文图 1）](/papers/medical-agent/16-marcus-pipeline.png)

> **原文图注**：Study design and evaluation framework for MARCUS. **a.** Overview of the MARCUS architecture and training pipeline. The model integrates three cardiac diagnostic modalities: electrocardiography (ECG), echocardiography (Echo), and cardiac magnetic resonance (CMR). ECG data (0.25M ECGs) are processed via a SigLIP vision encoder and a 2-layer MLP projection into a 3B parameter language model. Echo (1.27M images) and CMR (12.19M images) data utilize multi-view visual encoders with temporal aggregation and cross-view fusion modules, feeding into a language model optimized via Group Relative Policy Optimization (GRPO). A Multimodal Orchestrating Agent synthesizes these inputs into a unified text output. The training process employs a multi-stage optimization strategy, including supervised fine-tuning on 741,000 visual Q&A pairs and GRPO reinforcement learning on 879,000 diagnostic multiple-choice questions. **b.** Evaluation and validation workflow. The model's performance was benchmarked using an internal test set (Stanford) and an external validation cohort (UCSF). The evaluation encompasses two distinct tracks: (1) Visual Multi-choice Questions across all three cardiac modalities to assess precision, and (2) Open-ended Clinical Reasoning Text Questions to evaluate the model's capacity for expert-level free-text synthesis and interaction.

*图源：arXiv v2 源码包 `Fig1SD.jpeg`，按原图等比缩放转 PNG 后放入站点，未重绘、未描摹；图内英文未改，图注已译。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**不做「一个大模型吃掉三种模态」，而是三个 3B 专家各管一路，中间用自然语言传话；编排器对每个子查询额外发一次「不给图」的对照查询，两次回答太像就判专家在编。**

- **问题**：ECG 3–5 分钟、超声 20 分钟、CMR 超过 30 分钟，诊断量十年翻倍而心内科医生短缺（美国近半数县无执业心内科医生）〔论文 §1〕。已有单模态模型（EchoNext、EchoPrime、ViTa）各自很强，但「看完 ECG 再看超声再看 CMR」这一步仍由人做。
- **做法**：三个模态各训一个 Qwen2.5-VL-3B 专家，流程统一为「视觉塔预训练（冻结 LLM）→ 全模型 SFT → GRPO（二值正确性奖励，组大小 4，15 epoch）」；编排器是另一个 LLM，把问题拆成模态子查询，逐路调用专家，把文本结果汇总。
- **抗幻觉机制**：每个子查询发 3 个句法不同的改写 + 1 个无图查询；用改写间一致性与无图差异度合成置信度，无图相似度超过 0.85 判为海市蜃楼并降权。
- **结果（论文自报）**：院内多选 ECG 87%、超声 67.4%、CMR 88.0%，前沿模型 35–58%；多模态 70.0% 对 22.5%/27.5%；外部五集对专科模型高 6.3–35.2 个百分点；海市蜃楼率从专家单独的 33.0%/38.5%/36.4% 降到 0%。

**推荐理由**：这是目前「把多模态证据编排成一份心脏报告」做得最完整的一篇，且它把「模型到底看没看图」变成一个可以在推理时检验的量——这条思路可以直接搬到「重建质量 → 是否可信」的链路里，而不必训练一个新模型。

## 2. 问题及研究位置

| 路线 | 代表 | 输出 | MARCUS 指出的缺口 |
|---|---|---|---|
| 单模态判别模型 | EchoNext（ECG）、EchoPrime / PanEcho（超声）、ViTa（CMR） | 固定标签或结构化参数 | 架构锁死单一模态，不能跨模态综合 |
| CLIP 式检索 | EchoPrime 的检索式报告生成 | 从历史报告里检索文本 | 输出是「复用」而非生成，不能回答新问题 |
| 通用前沿模型 | GPT-5 Thinking、Gemini 2.5 Pro Deep Think | 自由文本 | 原始信号感知弱（多模态 22–28%），且普遍存在海市蜃楼推理 |
| 纯文本临床 LLM | AMIE 等 | 文本建议 | 与原始生理/影像数据脱节，需要人工先转成文字 |
| **MARCUS** | — | 模态专家 + 文本编排器 | 三模态可单独也可联合；推理期可核验视觉依据 |

> [!NOTE]
> 论文的「姊妹工作」Mirage（参考文献 [1]）在原文里就是占位编号 `arXiv:xxxx.xxxxx`，截至 2026-12-09 未检索到公开版本。因此「海市蜃楼推理普遍存在于前沿模型」这一前提目前只能引用本文的自述，无法独立核对。

## 3. 核心方法和数据流

核心转换：把「怎样让一个模型同时理解 ECG 波形、超声视频和 CMR 多序列」这个需要联合训练的问题，变成「三个各自已经训好的专家，怎样在一次推理里被组织起来并互相对账」这个调度问题。

```pipeline
三路专家 | ECG 走 SigLIP + 两层 MLP + Qwen2；超声与 CMR 走多视图编码器 + 时间聚合 + 跨视图融合 + Qwen2.5-VL-3B，统一切成 $16\times16$ patch 的顺序帧
三阶段训练 | 冻结 LLM 只训视觉塔（lr $2\times10^{-4}$）→ 全模型 SFT（lr $1\times10^{-5}$）→ GRPO（lr $1\times10^{-6}$，组大小 4，二值奖励，KL 系数 0.01）
编排：分解 | 编排器 LLM 把临床问题拆成模态子查询，例如「ECG：有无低电压？」→「超声：估壁厚」→「CMR：有无 LGE」
改编写与反事实 | 每个子查询生成 3 个语义等价改写 + 1 个无图版本，共 4 次专家调用；$a_1,a_2,a_3$ 有图，$a_0$ 无图
置信度与聚合 | $c=\tfrac12(\text{改写间一致性}+\text{无图差异度})$，无图相似度 $>0.85$ 判为海市蜃楼；按 $c$ 加权各模态贡献，冲突时以高置信度模态为准
产出 | 一份统一文本报告；被标记的模态向用户说明残留不确定性
```

### 3.1 三阶段训练与数据

| 阶段 | 可训练部分 | 数据 | 学习率 / epoch | 硬件 |
|---|---|---|---|---|
| 1 预训练 | 视觉编码器 + MLP | 报告级图文对 | $2\times10^{-4}$ / 3 | ECG 4×H100 约 12 h；Echo 8×H100 约 48 h；CMR 8×H100 约 72 h |
| 2 SFT | 全模型 | 741,000 条视觉问答（ECG 460K / Echo 155K / CMR 126K） | $1\times10^{-5}$ / 5 | 8×H100 每模态约 24 h |
| 3 GRPO | 全模型（策略） | 879,000 道多选诊断题（ECG 425K / Echo 236K / CMR 218K） | $1\times10^{-6}$ / 15 | 8×H100 每模态约 36 h |

问答题怎么来的：心内科医生先写 100 种问题类型模板，再让 LLM 读医生报告生成模态专属问题，真值直接从报告里抽；多选题的干扰项由医生逐题手写〔论文 §3.3〕。

> [!TIP]
> 这套「规则/报告 → 模板 → LLM 批量出题 → 专家写干扰项」的流程，和 CineMR、CARA-VL 用的是同一套逻辑。它的隐含假设是「报告里的每一句都能变成一个无歧义的题」——而报告里的模糊表述（「轻度增大」）恰恰是最难评分的部分，这也是后面 Likert 分整体偏低的原因之一。

### 3.2 编排器与反事实核验

编排器本身不接收图像，只接收专家返回的文本。这个设计选择有三个理由（原文 §3.7）：① LLM 每三个月换一代，文本接口让换语言模型不必重训视觉塔；② 嵌入空间对齐的投影层对每个新 LLM 都要重训；③ 文本编排器减少海市蜃楼。

核验协议是三步：三个改写 + 一个无图查询；两个分数（改写间一致性、无图差异度）；综合置信度加权聚合。判据是「无图相似度 > 0.85 即判为海市蜃楼」，即差异度 < 0.15。

> [!WARNING]
> 这套协议的代价是每个子查询 4 次专家推理（3 改写 + 1 无图），再加上编排器自己的调用。论文没有报告推理延迟、token 成本或显存占用；对一个宣称「近乎即时」的系统，这是复现时必须单独测的一项。另外 0.85 这个阈值没有任何敏感性分析，换阈值后的漏检/误杀率未知。

## 4. 论文证据与实验范围

**测试集**：Stanford 院内（VQA 400 题 / MCQ 190 题，单模态每类 50 题）、UCSF 外部（VQA 19,565 / MCQ 19,262 题，评估时每模态抽样 1,000 题）、五个公开集（ACDC 520 MCQ、UK Biobank 337 MCQ、MIMIC-IV-ECHO 4,795 MCQ、MIMIC-IV-ECG 3,000 MCQ、PTB-XL 1,676 MCQ）。

| 对比 | 指标 | MARCUS | 对照 | 差距 |
|---|---|---|---|---|
| vs GPT-5 / Gemini（院内 MCQ） | 准确率 | ECG 87%、Echo 67.4%、CMR 88.0% | 35–58% | 34–45 pp |
| 多模态 MCQ | 准确率 | 70.0% | GPT-5 22.5%、Gemini 27.5% | >40 pp |
| 院内自由文本 | 平均 Likert | ECG 3.65、Echo 2.41、CMR 2.91 | 1.47–2.60 | 1.7–3.0× |
| vs EchoNext（ECG） | MCQ | 90.8%（院内）/41.1%（MIMIC）/36.3%（PTB-XL） | 35.9 / 5.9 / 6.1 | 30–55 pp |
| vs EchoPrime / PanEcho（超声） | MCQ | 58.8%（院内）/32.7%（MIMIC） | 54.8 / 26.4；55.2 / 20.8 | 3.5–11.9 pp |
| vs ViTa（CMR） | MCQ | 87.2%（院内）/42.5%（ACDC）/63.8%（UKB） | 50.0 / 26.0 / 30.3 | 16.5–37.2 pp |

> [!WARNING]
> **正文与补充表的数字对不上。** 补充表 6 的 Stanford MCQ 是 ECG 88.0%、超声 64.0%、CMR 88.0%、多模态 73.7%；正文 §1.1–1.2 写的是 87%、67.4%、88.0%、70.0%。最可能的原因是 B-Clean 过滤（剔除任何模型无图也能答对的题，保留 60%）与题集子集不同，但论文没有逐处解释。引用时必须注明口径。

> [!WARNING]
> **ACDC 上的 42.5% 只有随机线的 1.7 倍。** 同一个模型在院内 CMR 是 87.2%，到法国第戎的 100 项检查上掉了一半。这是全文最诚实的跨中心证据，也是「心脏 VLM 仍不能离开训练分布」的直接读数。

**失败分析（补充 §16）**：MCQ 失败 40/188（21.3%），其中幻觉/捏造占 50.0%；VQA 失败 169/400（42.3%，定义为 Likert ≤ 2），超声最差（59/100 = 59.0%）。错误类型由关键词启发式自动分类，未做人工一致性统计。

## 5. 复现与审计重点

1. **权重与代码许可矛盾**：仓库 `AshleyLab/MARCUS` 的 LICENSE 是 CC BY-NC 4.0（署名—非商业），README 徽章与正文 §代码可得性都写 MIT。截至 2026-12-09，Hugging Face 的 `stanford-cardiac-ai/MARCUS` 返回 401（需授权或不存在）。复现前必须先确认许可，非商业条款会限制任何商用下游。
2. **数据不可得**：Stanford 与 UCSF 的原始影像受机构协议保护；完整的 MARCUS-Benchmark 与权重「录用后发布」（截至核对时论文尚无录用信息）。当前可用的只有测试题集，训练复现无从谈起。
3. **ECG 的输入是重画过的图**：10 秒 12 导联被压成 4×3 网格，时间轴与幅度都做了非线性缩放，只保留相对定标。自己重画而不做同样的等比缩放，输入分布就变了。
4. **反事实探测的成本未报告**：4× 专家调用 + 编排器调用，延迟与费用是部署评估的关键缺口。
5. **超声视图选择靠注意力而非元数据**：论文说超声文件「缺少标准化元数据」，因此用注意力在复合网格上选视图；这一模块的具体结构与训练方式在正文与附录都没有展开，是复现的黑箱之一。

## 6. 建议阅读顺序

1. 图 1 + §1.1：先建立「三专家 + 一编排器 + 两条评价轴」的整体图。
2. §1.6 + 图 6：看它对专科模型的比较，注意 a/b（范围内）与 c/d（全量）两套口径。
3. §1.7 + 补充图 4 + §4.4：抗海市蜃楼机制的全部细节都在这三处。
4. §3.7：编排器为什么用自然语言而不是共享嵌入空间。
5. 补充 §5.1：部署公平性规则的定义与争议。
6. 补充 §16 + 补充图 9：失败模式，尤其是超声与「读数」类子任务。

## 7. 前后关联

- **同域对照**：CineMR（12）让 VLM 调用分割/体积工具，但默认测量可信；MARCUS 的核验对象是「模型有没有看图」，不是「测量值对不对」——两者恰好互补。
- **同域对照**：CARA-VL（13）用自动测量生成训练标签，MARCUS 用医生报告生成；两条路线都说明「标签能从文本或工具自动生成」是这类模型可行的前提。
- **方法渊源**：B-Clean 过滤（同作者 Mirage）、GRPO（DeepSeekMath 一脉）、LLaVA 式视觉塔 + MLP 投影。
- **与重建线的接口**：MARCUS 的置信度是「文本相似度」，不是「物理残差」。把无图对照换成 k 空间留出残差，正是「质检 Agent」可以接上的位置。

**和用户工作的关系**（依据调研文档 `cluster-C-vlm-agent.md` 的 [C10] 条目）：

- 它是**心脏 Agent 目前最强的公开基线**：三模态齐备、有院内 + 外部 + 五个公开集的完整评测，任何「心脏 VLM/Agent」的新工作都绕不开与它对照。用户若要投稿，审稿人会问「与 MARCUS 比如何」。
- 但它的目标与用户的工作**正交**：MARCUS 面向诊断问答与报告生成，**不处理重建，也不评测量值的可信度**。它的「可信度」是文本层面的（回答是否依赖图像），不是物理层面的（测量是否与实测 k 空间一致）。
- 最有借鉴价值的是**「无图像对照查询」这一形式**：把一个「模型有没有用证据」的抽象问题，变成一个可以在推理时直接测量、不需要额外训练的判据。用户的方向可以把对照从「有图 / 无图」换成「有留出 k 空间 / 无留出 k 空间」，或直接用留出残差当判据——这条迁移路径不需要训练新模型。
- 需要警惕的数字：ACDC 上只有 42.5%（院内 87.2%），说明**跨中心迁移仍是这类心脏 VLM 的硬伤**。用户的质检 Agent 若声称「跨中心可用」，必须给出同等级别的外部证据，否则会落入同一个坑。
- 也要看清它的评测口径问题：正文与补充表相差 1–4 个百分点、B-Clean 过滤改变分母、EchoNext 的范围内/全量两套口径。这提醒用户在设计「重建质量 → 是否可信」的评测时，**分母与过滤规则必须先写死**，否则数字无法复现。

## 8. 链接

- 论文：https://arxiv.org/abs/2603.22179 （v2：https://arxiv.org/abs/2603.22179v2）
- 代码：https://github.com/AshleyLab/MARCUS （LICENSE 为 CC BY-NC 4.0，README 写 MIT，二者矛盾）
- 中英全文对照精读：/learning/marcus-story.html
