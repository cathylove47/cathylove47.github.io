# 34｜Möbius（CounterVHD）：把「这句话是不是幻觉」换成「两个互斥实体的框谁更站得住」

**论文**：Xiao Song, Haonan Qin, Zhaoxu Zhang, Jiong Zhang, Yuqi Fang, Caifeng Shan. *Detecting Clinical Hallucinations in LVLMs via Counterfactual Visual Grounding Uncertainty.* MICCAI 2026（Springer LNCS，DOI 10.1007/978-3-032-38079-1_19；MICCAI 2026 开放获取页 `0266-Paper4284`）。arXiv:2606.28520v1（2026-06-26，唯一版本，cs.CV，10 页）。前两人共同一作。

**定位**：不改被测模型、不读它的隐藏状态，只拿一个 2B 的医学定位校验器对同一张图跑两次：一次定位回答里说的实体，一次定位一个语义相近但空间互斥的实体；用两框 IoU 给反事实置信度打折，再与事实置信度相减，得到实体级幻觉分数。

**精读核验**：依据 MICCAI 2026 开放获取的 camera-ready（`4284_paper.pdf`，10 页，2026-08-26 生成）与 arXiv v1 的 LaTeX 源码包（`Paper-4284.tex`、`figs/{fig0,fig1,ablation,vis}.pdf`）通读摘要、§1–4、式 (1)–(7)、图 1–4、表 1 与 18 条参考文献（2026-12-09）。arXiv 版与 camera-ready 正文文本逐行一致，唯一差别是 arXiv 版多一行页眉。**未运行任何代码、未下载权重、未用 GPU**；下文结果均为论文自报。代码只读核对了 `github.com/TrustClinAI/CounterVHD`（原 `Agentic-CliniAI/CounterVHD` 与 `NJU-MedAI-Lab/Counterfactual-Hallucination-Detect` 两个入口，MIT，本地 clone 于 2026-12-09，head `4e71b5b`，2026-09-18 最后提交）与论文自报的数据文件。

> [!NOTE]
> 仓库名有一处容易踩的坑：论文正文写的代码链接是 `github.com/Agentic-CliniAI/CounterVHD`，该地址 301 跳到 `TrustClinAI/CounterVHD`；`NJU-MedAI-Lab/Counterfactual-Hallucination-Detect` 是同内容的另一份镜像（两份 clone 后 `diff -rq` 无差异）。而 `NJU-MedAI-Lab/Mobius` 是同一个实验室**另一篇**工作（LVLM 与 SAM 双向监督），与本篇无关——本页按任务约定沿用 slug `34-mobius`，但不要把两者混为一谈。

**[打开中英全文对照精读页](/pathology-atlas/learning/mobius-story.html)** — 摘要、正文 4 节、7 个编号公式、4 张图、1 张主结果表与 18 条参考文献逐段双语对照，附术语表与「HDR/精确率/AUC 三套口径」公式卡。

## 原文摘要

> Large vision-language models (LVLMs) are increasingly used for clinical image understanding, yet they remain vulnerable to hallucinations–producing textual findings or attributes not supported by the image. We present a vision-traceable hallucination detection framework that audits arbitrary LVLM responses via visual evidence grounding, requiring neither modification nor internal access to the hidden states of LVLMs. Given an LVLM response, we extract visually verifiable entities and use a medical-domain-adapted Qwen-VL grounding verifier to localize each entity on the input image. To enhance the robustness of our detection method, we introduce a counterfactual entity perturbation method and estimate visual evidence uncertainty by contrasting factual and counterfactual grounding results. Specifically, we compute an entity-level uncertainty score from the positive confidence, counterfactual confidence, and their grounding overlap for binary hallucination decision-making. Experiments on multiple medical imaging modalities and LVLM backbones demonstrate that our method consistently improves hallucination detection performance over recent baselines, while providing interpretable localization evidence and strong cross-model transferability. Code and dataset are available at https://github.com/Agentic-CliniAI/CounterVHD.

*来源：MICCAI 2026 camera-ready PDF 摘要，逐字原文，未改写、未压缩。*

## 中文摘要

> 大型视觉语言模型（LVLM）正越来越多地用于临床图像理解，但它们仍然容易产生幻觉——写出图像并不支持的文本发现或属性。我们提出一个视觉可追溯的幻觉检测框架：它通过视觉证据定位来审计任意 LVLM 的回答，既不需要修改模型，也不需要访问 LVLM 内部的隐藏状态。给定一条 LVLM 回答，我们抽取其中可视觉核验的实体，并用一个针对医学领域适配的 Qwen-VL 定位校验器把每个实体在输入图像上定位出来。为增强检测的鲁棒性，我们引入反事实实体扰动方法，通过对比事实与反事实的定位结果来估计视觉证据不确定性。具体地，我们由正向置信度、反事实置信度及其定位重叠度计算实体级不确定性分数，用于二值的幻觉判定。在多种医学影像模态与多个 LVLM 主干上的实验表明，我们的方法相对近期基线持续提升幻觉检测性能，同时提供可解释的定位证据与很强的跨模型迁移性。代码与数据集已公开于 https://github.com/Agentic-CliniAI/CounterVHD。

*译文：逐句对译上方原文摘要，未增删内容；链接按原文照录。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | LVLM 广泛用于临床图像理解，但仍会写出图像不支持的发现或属性
现有做法 | 检测分隐藏状态法与外部校验器法：前者受闭源 API 限制，后者多只给是或否
关键缺口 | 现有方法难以指出幻觉对应的视觉位置，也缺少可追溯的证据
核心矛盾 | 回答是否可信需要图像证据判断，而被测模型往往不可访问内部状态
本文切口 | 把幻觉检测改写为同图双提示的定位对照，比较事实与反事实实体谁框得更稳
```

**图意说明**：这条链把「不访问被测模型内部状态」与「需要视觉可追溯证据」两个约束并置，引出用同图反事实定位对照做判定的思路。

### 论文框架图

```pipeline
任务输入 | 任意 LVLM 的回答与对应临床图像
阶段一：实体抽取 | 从回答中抽取可视觉核验的实体，并用放射学知识构造反事实实体
阶段二：双查询定位 | 用训练好的定位校验器对事实与反事实查询分别预测框和置信度
阶段三：不确定性估计 | 结合置信度与框间 IoU 计算实体不确定性，并与阈值比较
判定输出 | 幻觉判定与可追溯的视觉证据
```

**图意说明**：同一张图分别用事实与反事实提示各定位一次，再比较两次定位的置信度与框重合度；判定来自相对对照而非绝对置信度，并附带视觉位置证据。

**原图图注中译**：Figure 2：所提出反事实驱动的视觉定位不确定性估计方法流水线。① 给定任意 LVLM 的回答 $R$，抽取实体 $\mathcal{E}$ 并利用放射学知识构造反事实实体 $\tilde{\mathcal{E}}$；② 构造事实与反事实查询；③ 训练的定位校验器预测边界框（$b_e^{+},b_e^{-}$）与置信度（$s_e^{+},s_e^{-}$）；④ 通过将聚合得分与阈值比较完成不确定性估计与最终判定。

## 论文 Figure 2 原图

![反事实视觉定位不确定性估计流水线](/papers/medical-agent/34-mobius-pipeline.webp)

> **原文图注**：Figure 2. Pipeline of the proposed Counterfactual-driven Visual Grounding Uncertainty Estimation method. ① Given a response $R$ from an arbitrary LVLM, we extract entities $\mathcal{E}$ and construct counterfactual entities $\tilde{\mathcal{E}}$ using radiological knowledge. ② Constructing the factual and counterfactual queries. ③ A trained grounding verifier predicts bounding boxes ($b_e^{+},b_e^{-}$) and confidence scores ($s_e^{+},s_e^{-}$). ④ Uncertainty estimation and the final decision is made by comparing the aggregated score against threshold.

*图源：arXiv 源码包 `figs/fig1.pdf`，按 300 dpi 渲染后转 WebP，未重绘、未描摹。图中文字（Entity Extraction、Counterfactual Entity Construction、Radiological Knowledge $\mathcal{K}$ 等）均为原文内容。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**幻觉检测被改写成一次「同图双提示」的定位对照——事实实体与反事实实体谁被框得更稳，就信谁。** 检测阶段没有任何训练，只有校验器的两次前向加一次算术；被测 LVLM 完全当作黑箱。MRI 部分 HDR/精确率同时到 90 % 以上〔论文 表 1〕，但同一套方法在 CT 上只有 60 % 上下，且 HDR 在四列中有三列低于最简单的 GPT-5.1 提示基线（只在 Grok-4 列略高）。

- **问题**：临床 LVLM 会写出图上没有的器官、侧别或病灶。现有检测分两路：读被测模型隐藏状态（闭源 API 拿不到），或另训一个外部校验器（通常只给是/否，不指位置、无法追溯）。
- **做法（四步）**：① 用 GPT-4.1-mini 把回答切成实体列表 $\mathcal{E}(R)$；② 对每个实体，让微调的 Qwen3-VL-2B 校验器 $\mathcal{G}$ 输出框 $b_e^{+}$ 与置信度 $s_e^{+}$；③ 用放射学知识 $\mathcal{K}$ 生成一个语义相近、空间互斥的反事实实体 $\tilde{e}$，同图同校验器再定位一次得 $(b_e^{-}, s_e^{-})$；④ 算 $U_e = 1-(s_e^{+}-\mathrm{IoU}_e\cdot s_e^{-})$，超过阈值 $\tau=0.6$ 判为幻觉。
- **置信度的两种算法**：MCS（温度 0.7 采样 $\mathrm{N}=5$ 次，取两两 IoU 均值，代码里叫 `sample_uncertainty`）与 ILP（框 token 的 softmax 概率均值，代码里叫 `logits_uncertainty`）。实测 AUC 0.8811 对 0.8763，几乎等价。
- **结果（论文自报）**：1,904 对图像-报告（958 支持 / 946 幻觉），来自 MedGemma-27B、GPT-5.1、Gemini-3-Flash、Grok-4-Fast 四个模型，覆盖 1,129 例 CT 与 775 例 MRI。MRI 上 HDR 91.93–96.81、Prec. 90.10–93.88；CT 上 HDR 60.00–63.12、Prec. 59.57–68.00。

**推荐理由**：这是「用图像域证据审判语言输出」这条线里最干净的一个设计——**它把判据从绝对置信度换成相对置信度**，而相对置信度的两个人造条件（同图、同模型、只换文本）在工程上极易实现。可直接借走的有三样：① 反事实作为「对照臂」的思路；② 用 IoU 惩罚「校验器没在看提示」这种失败模式；③ 整个检测器与被告模型完全解耦，天然适配闭源 API。它缺的正是我们关心的那一环：证据停在**图像域的名词是否存在**，不涉及 k 空间，也不涉及任何数值（体积、EF、壁厚）。

## 2. 问题及研究位置

| 路线 | 代表 | 证据从哪来 | 剩下的问题 |
|---|---|---|---|
| 隐藏状态法 | ReXTrust、Reference-free detection、不确定性短语定位 | 被测 LVLM 的内部激活 | 闭源 API 拿不到激活；换模型要重做 |
| 外部校验器法 | UniHD、Faithscore、AMBER | 另一个 LLM 或专门训练的专家模型 | 通常只出是/否；不指位置；专家自身也会错 |
| 语义熵法 | Vision-amplified semantic entropy、UniVRSE | 多次采样回答的语义一致性 | 采样成本高；对「实体是否存在」不敏感 |
| 反事实数据增广 | Causal-inspired counterfactual augmentation（同组前作） | 训练期造反事实样本 | 只改训练数据，不做测试时判定 |
| **Möbius / CounterVHD** | — | 同图双提示的定位对照 | 只判「名词是否存在」；空间互斥先验在多器官切片上难构造；CT 上并不领先 |

![三类幻觉检测范式的差别](/papers/medical-agent/34-mobius-paradigms.webp)

> **原文图注**：Figure 1. Comparison of hallucination detection paradigms. (a) Hidden state-based methods: access LVLM's internal hidden states. (b) External verifier-based methods: rely on external expert models. (c) Ours: identifies hallucinations by aligning responses to visual regions, improving interpretability via visual evidence.

*图源：arXiv 源码包 `figs/fig0.pdf`，300 dpi 渲染后转 WebP，未重绘、未翻译图内文字。*

与用户工作的关系：这篇在**方法论形态**上与我们「物理可验证的重建质检 Agent」最接近的一步是「**对照臂**」——不是问「这个结论有多可信」，而是问「如果换成它的互斥版本，证据会怎样变」。差别在于它的对照臂建在**图像域的名词**上，我们的对照臂必须建在**k 空间留出残差与下游测量**上：前者只能告诉你「右肾这个词不该出现」，后者才能告诉你「这个 EF 不可信」。调研文件 `cluster-C-vlm-agent.md` 的 Q4 结论（没有工作把重建校验与下游测量可信度连起来）在这篇之后依然成立。

> [!NOTE]
> 论文把自己的位置写得很克制：它承认外部校验器法「仍处于起步阶段，可比的竞争方法很有限」，因此只与一个 GPT-5.1 提示法、UniHD 与 Faithscore 三家比较。这个自我限定是诚实的，但也意味着表 1 的「持续优于近期基线」实际上只覆盖了三个对手。

## 3. 核心方法和数据流

核心转换：**把「这句话有没有幻觉」这个需要判断的问题，换成一个可以直接测量的问题——同一个校验器在两张互斥的名词提示下，框的位置是否分得开。** 分不开，说明校验器其实没在看提示；事实分支又不够自信，就判幻觉。

```pipeline
实体抽取 | 用 GPT-4.1-mini 把回答 $R$ 切成可定位的名词短语 $\mathcal{E}(R)=\{e_1,\dots,e_M\}$，不做任何判断
事实定位 | 校验器 $\mathcal{G}$ 在图像 $I$ 上定位 $e$，得框 $b_e^{+}$ 与置信度 $s_e^{+}$（MCS 采样 5 次取两两 IoU 均值，或 ILP 取框 token 概率均值）
反事实构造 | 放射学知识 $\mathcal{K}$ 给出互斥实体 $\tilde{e}=\mathcal{C}(e,\mathcal{K})$：对侧、异类器官或被否定的属性；构造期就排除可能与事实框重叠的候选
反事实定位 | 同一张图、同一校验器，只换文本，得 $(b_e^{-},s_e^{-})$；两路唯一的差别就是被定位的名词
重叠与打分 | $\mathrm{IoU}_e=\mathrm{IoU}(b_e^{+},b_e^{-})$，$U_e=1-(s_e^{+}-\mathrm{IoU}_e\cdot s_e^{-})$
判定 | $U_e>\tau$ 判该实体为幻觉，$\tau=0.6$ 是正文与仓库脚本的共同默认值
```

两路定位的关键性质是**除文本外一切相同**：图像、处理器、权重、解码配置都不变。这让 $s_e^{+}$ 与 $s_e^{-}$ 的差可以归因于「这个名词在不在图上」，而不是模型状态或预处理差异——这是全文最值得抄的一个实验设计细节。

> [!TIP]
> 把 $U_e$ 想成一次「交叉验证」：正样本已经被模型很自信地框出来了，但还不够；还要看它的反面能不能被同一套流程拒掉。反面被拒（低置信度或框到别处），分数就低；反面也被自信地框出来、而且框在同一处，说明校验器根本没在分辨，分数就高。这和临床上的「鉴别诊断」是同构的：不是确认一个发现就够了，要能排除它的模仿者。

> [!WARNING]
> 式 (7) 不是概率，也不是经过校准的不确定性。它是两个 $[0,1]$ 置信度与一个 $[0,1]$ IoU 的算术组合，值域被 $1-(s_e^{+}-\mathrm{IoU}_e s_e^{-})$ 约束在 $[0,2]$ 附近（实践中落在 $[0,1]$ 是因为 $s^{+}\le 1$ 且减项非负）。$\tau=0.6$ 是在测试集上选的，换校验器或换数据分布就必须重选，论文没有给校准曲线。

## 4. 论文证据与实验范围

**主结果（表 1）**：2B 校验器在四个被测模型 × 两种模态上报告 HDR（=召回）与精确率：

| 模态 | 指标 | MedGemma-27B | GPT-5.1 | Gemini-3 | Grok-4 |
|---|---|---|---|---|---|
| CT（1,129 例） | HDR / Prec. | 63.12 / 64.03 | 61.15 / 68.00 | 62.68 / 60.14 | 60.00 / 59.57 |
| MRI（775 例） | HDR / Prec. | 95.79 / 91.92 | 91.93 / 92.00 | 96.81 / 90.10 | 95.83 / 93.88 |

对照：CT 上 UniHD 在 MedGemma 列的 HDR 最高（94.33），但它的精确率在所有方法里最低（52.56–58.95），是典型的「多报」；Faithscore（13B）HDR 只有 48.92–58.16。MRI 上本文四项全面领先。

**消融（图 3，均为 AUC）**：

| 变体 | MCS | ILP |
|---|---|---|
| 完整（事实 + 反事实 + IoU 重加权） | 0.8811 | 0.8763 |
| 去反事实（w/o CF） | 0.3572（符号翻转后 0.6428） | 0.8404 |
| 去 IoU 重加权（w/CF & w/o IoU） | 0.8595 | 0.8539 |

![消融：打分机制、CUA 组件与阈值敏感性](/papers/medical-agent/34-mobius-ablation.webp)

> **原文图注**：Figure 3. Ablation studies on hallucination detection. (a) Performance comparison of two confidence scoring mechanisms: Monte-Carlo Sampling (MCS) and Internal Logit Probability (ILP). (b) Ablation analysis of the components in Counterfactual-driven Uncertainty Estimation Algorithm (CUA), highlighting the impact of the counterfactual branch (w/CF vs. w/o CF) and IoU-based reweighting (w/CF vs. w/CF & w/o IoU). (c) Sensitivity analysis of the threshold τ with respect to HDR and Prec.

*图源：arXiv 源码包 `figs/ablation.pdf`，300 dpi 渲染后转 WebP，未重绘。*

> [!WARNING]
> 表 1 与图 3 是两套不同的评测口径：表 1 是固定 $\tau=0.6$ 的 HDR/Prec 点估计，图 3 是阈值无关的 AUC。论文没有说明图 3 的消融是否跑在与表 1 相同的 1,904 例上，也没有给按被测模型分组的方差或混淆矩阵。**「95.79」与「0.8811」不能互相换算，也不能与其它论文的 AUROC 直接比。**

![两个定性案例：非幻觉与幻觉](/papers/medical-agent/34-mobius-cases.webp)

> **原文图注**：Figure 4. Visualization of hallucination detection. (a) Non-hallucination case where factual branch detects grounded visual evidence and makes correct decision. (b) Hallucination case missed by factual branch but successfully detected by our algorithm.

*图源：arXiv 源码包 `figs/vis.pdf`，300 dpi 渲染后转 WebP，未重绘。每格右侧的 Metrics 面板把 IoU、$U_e$、$\tau$ 与判定结果并排列出。*

**定性（图 4）**：两例。(a) 「脑内有一处肿瘤」：事实置信度 0.839，反事实「一个正常的大脑」无检出，IoU 0，$U_e=0.161<0.6$，判非幻觉。(b) 「一个正常的右肾」：事实置信度仅 0.536，反事实「胸腔」0.954，IoU 0.368，$U_e=0.815>0.6$，判幻觉。(b) 是全篇方法价值的唯一直接证据——只看法定分支会漏检。

> [!CAUTION]
> 测试集统计口径要当心：论文说 1,904 对里 958 支持、946 幻觉，正负几乎各半。这个先验来自「用互斥反事实标签诱导幻觉」的构造方式，真实临床报告中幻觉比例远低于 50 %，因此 90 % 级的精确率不能直接外推到临床部署。另外只读核对数据文件可见 1,904 条只对应 1,885 张不同图像——少数图像配了多个类别的样本。

## 5. 复现与审计重点（代码与可复现性）

只读核对 `github.com/TrustClinAI/CounterVHD`（clone 于 2026-12-09，head `4e71b5b`，2026-09-18 最后提交，约 61 MB；`Agentic-CliniAI/CounterVHD` 与 `NJU-MedAI-Lab/Counterfactual-Hallucination-Detect` 是同一份内容的重定向/镜像）：

| 核对项 | 实际情况 |
|---|---|
| 目录结构 | `src/train/`（`train_qwen.py`、`trainer.py`、`argument.py`）、`src/eval/`（`test.py`、`eval_batch.py`、`cal_hallu_metric_from_results.py`、`entity_extract.py`）、`src/data/`（`data_processor.py`、`test_data_processor.py`、`sys_message.py`）、`src/cf_generate/`（`gen_query.py`、`knowledge.py`）、`src/utils/`（`util.py`、`api_config.py`）；`scripts/lora_qwen3_2b.sh` 与 `src/eval/scripts/*.sh`；`datasets/` 下 5 个标注 JSON |
| 训练脚本 | 有：`scripts/lora_qwen3_2b.sh` 用 `torchrun` 起 `src/train/train_qwen.py`，LoRA 秩 16、alpha 32、dropout 0.1，目标模块 `q_proj/k_proj/v_proj/o_proj`，5 epoch、批 16、梯度累积 8、lr 1e-4、cosine + 3 % warmup |
| 推理脚本 | 有：`src/eval/test.py` 端到端跑「实体抽取 → 事实/反事实定位 → 打分」，`src/eval/eval_batch.py` 做批量定位，`cal_hallu_metric_from_results.py` 算 HDR/Prec/AUC |
| 权重 | **发布**：`huggingface.co/Agentic-CliniAI/Counterfactual-Hallucination-Detect`（apache-2.0，`model.safetensors` 约 4.3 GB，config 架构名 `Qwen3VLForConditionalGeneration_with_discriminator`） |
| 数据 | 标注随仓库发布：`VFM_train.json` 29,613 条、`VFM_train_unvisible.json` 3,590、`VFM_train_wronglesion.json` 1,000、`VFM_eval.json` 194、`HalluEsti_test.json` 1,904。**图像不发布**，需自行从 IMed-361M（Hugging Face）下载并按 `IMAGE_ROOT_DIR` 对齐 |
| LICENSE | MIT（`Copyright (c) 2026 Haonan Qin`） |
| 外部依赖 | 实体抽取与反事实生成都要 OpenAI 兼容 API（`LLM_BASE_URL` / `LLM_API_KEY`，默认模型名 `gpt-4.1-mini`）；不配 key 只能用数据里已有的短语（`--do_entity_extract False --do_counterfactual_test False`） |

**只读核对发现的五处不一致**（都以论文/仓库为准，不替它修正）：

1. **训练集规模对不上**。正文写 33,266 对训练数据；仓库三个训练 JSON 相加是 29,613 + 3,590 + 1,000 = 34,203 条（`VFM_eval.json` 另有 194 条验证）。差 937 条，最可能是论文口径只算了某个子集，但正文没有说明。
2. **训练脚本的 dataset key 不存在**。`scripts/lora_qwen3_2b.sh` 写 `datasets=hallu_esti_training,hallu_esti_training_unvisible_medgemma,hallu_esti_wrong_lesion`，而 `src/data/__init__.py` 的注册表只有 `hallu_esti_training` / `hallu_esti_training_unvisible` / `hallu_esti_wrong_lesion` / `hallu_esti_eval` / `hallu_esti_test`——中间那个 `hallu_esti_training_unvisible_medgemma` 不在表里，`data_list()` 会直接抛 `ValueError: do not find ...`。同理 `src/eval/scripts/test.sh` 的 `datasets=imis_train_grounding` 与 `eval_datasets=hallu_esti_test_half` 也都不在表里（前者在测试路径里其实用不到，后者直接决定能否加载测试集）。**直接跑这两个脚本会立刻失败**，必须手改数据集名。
3. **反事实损失在发布版里不存在**。脚本传了 `disrupt_weight=0.05` 与 `adv_weight=3.0`，但 `src/train/argument.py` 没有这两个参数，`train_qwen.py` 也只构造标准的 `Trainer`，没有自定义 `compute_loss`。数据侧仍然准备了反事实分支（`input_ids_cont`、`labels_cont_bbox_only`、`labels_cont_no_bbox`）并送进 collator，但训练器不使用它们。这意味着**发表版的校验器只是普通的监督定位模型**，反事实只在测试时作为对照臂使用——这与论文叙事并不矛盾，但「反事实训练」这条线在代码里是断的。
4. **反事实训练标注与式 (4) 的「不重叠」要求相冲突**。`VFM_train.json` 与 `VFM_eval.json` 里 29,613 / 194 条样本的事实与反事实回答**指向同一个 bbox**（逐条比对坐标完全相同）；`VFM_train_unvisible.json` 与 `VFM_train_wronglesion.json` 则是「事实 = `There is none.`、反事实 = 一个真实框」。正文 §2.4 说构造阶段用严格空间排除规则丢弃可能重叠的候选，但训练标注里的反事实框恰恰与事实框重合。合理解释是：训练时学的是「名词是否存在于该区域」，而式 (4) 的不重叠约束只作用于**推理时**的反事实短语选择（`knowledge.py` 里的成对器官表）。论文没有把这两层区分写出来。
5. **缺省分支没有写进论文**。`src/utils/util.py` 的 `cal_uncertainty_score()` 有三个正文未提的分支：只有事实框 → 返回 1.0；只有反事实框 → 返回 0.0；两路都没解析出框 → 也返回 0.0。由于 `cal_hallu_metric_from_results.py` 用 `min(1 - uncertainty, 1.0) > tau` 判正，最后这一支意味着「校验器什么都没框出来」会被判成**幻觉**，而不是「无法判断」。这会显著影响端到端数字，尤其是解析失败率高的批次。

> [!TIP]
> 若要把它接到我们的线路上，最小改动不是改提示词，而是**换掉对照臂的定义**：把「语义互斥的名词」换成「同一测量的两种互斥取值」——例如「EF = 52 %」与「EF = 38 %」，让校验器在两个数值假设下各自去找支撑证据（心室边界、时相配准）。框架的算术（式 6–7）不需要动，动的是 $\mathcal{C}$ 与 $\mathcal{K}$ 的内容。

- **环境**：Python 3.10.18、PyTorch 2.6.0+cu124、transformers ≥ 4.57.0；`requirements.txt` 里 `flash-attn==2.7.4.post1` 对 CUDA 版本敏感，README 自己也提示要装匹配的 wheel。
- **未验证的部分**：本站未装依赖、未下载 4.3 GB 权重、未调用任何 API、未跑任何评测。上面的数字全部来自论文；五处不一致全部来自只读的文本与 JSON 比对，没有运行验证。
- **审计顺序建议**：① 先只读 `HalluEsti_test.json`，确认「幻觉」被定义为「报告描述了一个实际不存在的器官/侧别」；② 用已有短语（关掉 API）跑一遍 `cal_hallu_metric_from_results.py`，确认 $\tau$ 的方向与缺省分支；③ 再对照表 1 复算一个格（如 MRI × Gemini-3），看是否落在 96.81/90.10 附近；④ 最后才谈端到端重训。

## 6. 建议阅读顺序

1. 图 2 + §2.1：先看清两次前向只换文本这个设计，这是全篇的地基。
2. 式 (3) 与 §2.3 两小段：弄清 MCS 与 ILP 分别度量什么（自洽性 vs. token 概率）。
3. 式 (6)–(7) + §2.5：读懂 IoU 为什么能惩罚「校验器没看提示」。
4. 表 1：先读 MRI 两行，再读 CT 两行，逐列数一下本文在 CT 上究竟赢了几列（HDR 三列输、精确率三列赢）。
5. 图 3(b)：0.3572 这个数比 0.8811 更重要，它说明只用置信度时分数方向是反的。
6. 图 4(b)：唯一的「事实分支会漏、反事实分支救回来」的实证。

## 7. 前后关联

- **FactCheXcker（28）**：同样「把数值交给工具」，但它改的是报告里的测量值，不判可信度；本篇判的是名词是否存在，完全不碰数值。两者拼起来才接近「测得准 + 说得对」。
- **Dx-Rx（23）**：Dx-Rx 的对照臂是「修复前 vs 修复后」的同一工具复测；本篇的对照臂是「事实 vs 反事实」的同一校验器两次定位。**两者都把「对照」做进了数据结构**，这是可借的共同点。
- **MedQ-Bench（26）**：都关心「模型说的和图上的是否一致」，但 MedQ-Bench 评的是模型对图像质量的描述能力，本篇评的是模型输出的可核验性；前者是基准，后者是检测器。
- **CardioLens（17）/ CineMR（15）**：都说明心脏场景里 VLM 直接看图很弱。本篇的框架若要迁到 cine，必须解决「空间互斥」失效的问题——左右心室相邻、时相连续，静态器官表构造不出可靠的反事实。
- **Brain-MRI-Agents（29）/ UniField++（24）**：这些工作让 VLM 输出「哪里可疑」；本篇提供了一个不依赖 VLM 内部状态的**外部审计**方式。审计与生成解耦，是质检 Agent 应该坚持的架构。
- **与质检 Agent 的关系**：可直接借「对照臂 + 相对置信度 + IoU 惩罚」三件；必须越过的两条界是——证据停在名词存在性、以及完全不涉及物理测量。我们的 k 空间留出残差正好可以充当「物理层的对照臂」。

## 8. 链接

- [MICCAI 2026 开放获取页（camera-ready）](https://papers.miccai.org/miccai-2026/0266-Paper4284.html)
- [camera-ready PDF](https://papers.miccai.org/miccai-2026/paper/4284_paper.pdf)
- [Springer（DOI）](https://doi.org/10.1007/978-3-032-38079-1_19)
- [arXiv 摘要页（2606.28520v1）](https://arxiv.org/abs/2606.28520)
- [arXiv HTML 全文](https://arxiv.org/html/2606.28520v1)
- [arXiv 源码包（LaTeX + 原始图）](https://arxiv.org/e-print/2606.28520)
- [代码仓库（MIT，原 Agentic-CliniAI/CounterVHD）](https://github.com/TrustClinAI/CounterVHD)
- [代码镜像（NJU-MedAI-Lab/Counterfactual-Hallucination-Detect）](https://github.com/NJU-MedAI-Lab/Counterfactual-Hallucination-Detect)
- [校验器权重（Hugging Face，apache-2.0）](https://huggingface.co/Agentic-CliniAI/Counterfactual-Hallucination-Detect)
- [IMed-361M 图像数据](https://huggingface.co/datasets/General-Medical-AI/IMed-361M)
- [中英全文精读](/pathology-atlas/learning/mobius-story.html)

**证据说明**：录用状态已核实——MICCAI 2026 开放获取页与 Springer DOI `10.1007/978-3-032-38079-1_19` 均指向本文，camera-ready 与 arXiv v1 正文文本逐行一致。arXiv 页面标注非独占许可；代码仓库 MIT；权重仓库 apache-2.0。作者中文名为音译，未核实。本文是研究阅读材料，不是临床使用说明。
