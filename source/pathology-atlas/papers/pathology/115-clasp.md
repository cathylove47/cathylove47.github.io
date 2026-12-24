# 115｜CLASP：先决定报告结构和结论，再让解码器写出来

**论文**：CLASP: Deciding Structure and Claims Before Decoding for Whole-Slide Pathology Report Generation  
**作者**：Ziaullah Khan、Rashadul Islam Sumon、Md Ariful Islam Mozumder、Duc-Son Pham、Moon-Il Joo、Hee-Cheol Kim  
**发表**：arXiv:2611.28576v1（2026-11-21 首发，录用未确认）  
**定位**：decide-then-decode 的 WSI 报告生成器。解码前先定句子计划与长度（ESP）、写哪些发现（CCD）、每个发现放进哪句（CSP），再让 Plan-Conditioned Decoder 按这些决定写报告。  
**核验**：2026-12-24 核对 arXiv 官方 API 与 HTML 全文（含补充材料）；论文自报代码与模型在匿名仓库，未运行代码；录用官网未写，记为「录用未确认」。

## 原文摘要

> Whole-slide pathology report generation has advanced through stronger slide encoders, retrieved knowledge, and, recently, slide-level multimodal LLMs. However, these generators leave every report-level choice to the decoder: how long the report is, how it is organised, and which findings it states and where. On the standard PathText-BRCA benchmark, we find that these choices dominate n-gram overlap, as reports from the query's hospital selected without learning approach the state of the art, while decoders under-generate and fall back to the most frequent findings. We present CLASP, a decide-then-decode generator that makes these choices explicitly, once per slide. Before decoding, an Exemplar Structure Prior (ESP) takes the sentence plan and length from reports of image-similar cases, a Calibrated Claim Decision (CCD) selects the findings from calibrated slide posteriors, and a Claim-to-Sentence Placement (CSP) assigns each finding to a planned sentence. A Plan-Conditioned Decoder (PCD), refined by structure-anchored sequence training, then writes the report under these decisions. With 35M parameters, CLASP outperforms retrained report generators and slide-level LLMs of up to 7B parameters, matches the strongest published results, and generalises to lung cancer from unseen hospitals. Its decisions change what the reports state, not only their length, transfer to an LLM decoder, and can withhold what H&E cannot show: withholding receptor status leaves 23% fewer contradictions with clinical records than the same network without decisions.

*来源：arXiv:2611.28576v1 官方摘要，逐字未删改。*

## 中文摘要

全切片报告生成现在有更强的切片编码器、检索知识和切片级多模态大模型，但报告写多长、怎么组织、写哪些发现、每句写什么，全都留给解码器逐词决定。作者在 PathText-BRCA 上发现这些“报告级选择”主导了 n-gram 重叠分：不作训练、只挑同院报告就能接近当前最好成绩，而解码器倾向写短报告、反复写最常见的发现。CLASP 把这些选择提前显式定下来：ESP 从图像相似病例借句子计划和长度，CCD 用校准后的切片后验选发现，CSP 把发现放到最常写它的句子，PCD 再按决定生成。模型 35M 参数，超过重新训练的生成器和最高 7B 的切片级 LLM，能跨到未见医院的肺癌数据；它的决定还能以文本形式交给 LLM 解码器，并可在 H&E 看不清受体状态时显式不写，使与临床记录矛盾的报告减少 23%。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 全切片报告生成靠更强编码器、检索知识和切片级多模态大模型不断刷新指标
现有做法 | 长度、句子结构、写哪些发现、放在哪一句，全部交给解码器逐词决定
关键缺口 | 解码器倾向短报告和最常见的发现；同院报告的格式本身就能拿到接近最好的 n-gram 分
核心矛盾 | 报告级选择主导了 BLEU 等指标，但模型没有把这些选择显式做出来
本文切口 | 先决定结构、长度、发现和句子位置，再让解码器按决定写报告（decide-then-decode）
```

**图意说明**：这条链说明 CLASP 要解决的不是“证据不够强”，而是“报告级选择没被显式决定”。读的时候注意，作者用“同院报告不作训练就接近最好”来证明格式和长度本身就能拿分。

### 论文框架图

```pipeline
输入 | 切片的 UNI2-h 图块特征（每片最多 $10^4$ 个图块）和训练集报告
切片知识编码 | Ske 把图块变成带发现信息的证据，并对接相似病例报告和发现关系图
结构先验 | ESP 从最相似的训练病例取句子计划 $\pi$ 和长度 $L$
发现决策 | CCD 用校准后的切片后验决定每个发现写不写
句子分配 | CSP 把每个发现放到最常写该类发现的句子类型
解码与训练 | PCD 按结构、发现和剩余长度解码；SAST 用 BLEU-4 + METEOR + ROUGE-L 的序列奖励微调
```

**图意说明**：这张图按“先决定、后解码”排列：ESP/CCD/CSP 都在写第一个词之前完成，PCD 只负责把决定写成文字。训练第三阶段的奖励设计直接对应后面“矛盾率上升”的观察。

## 方法怎么做

- **用了哪些现成模型**：UNI2-h 提图块特征；BERT 编码检索到的训练报告；Llama-3.1-8B-Instruct 只在临床忠实度评估里读报告，不参与生成。生成网络（Ske、PCD、多标签头）要训练，论文说总参数 35M，决策模块另加 5.6M 参数、3% 计算量（Sec. 4.2）。
- **第一步，结构先验（ESP）**：训练报告的句子先按 TF-IDF 做 k-means，聚成 24 种句子类型。测试时找图像最相似的 10 个训练病例，取它们的句子计划里与其他计划编辑距离最小的那个，长度取最相似 5 个病例的平均（Sec. 3.4）。
- **第二步，发现决策（CCD）**：在切片级分类器上做加权二分类交叉熵，训练后用类别权重解析地把 logit 校准回来，再用验证集选定的全局阈值 $\tau$ 决定哪些发现写、哪些不写（Sec. 3.5）。
- **第三步，句子分配（CSP）**：统计训练集中每个发现最常出现在哪类句子，把每个被选中的发现放到计划里对应类型的句子；并列时放最早的一句（Sec. 3.6）。
- **三阶段训练**：
  1. 先训练 Ske 的图块投影和关系图，配合 CCD 的多标签头，之后冻结；
  2. 再用目标报告自己的结构和发现，按交叉熵训练 Ske 和 PCD；
  3. 最后做 SAST：用测试时的结构、发现和句子分配采样 5 份报告，以 $r=\text{BLEU-4}+\text{METEOR}+\text{ROUGE-L}$ 为序列级奖励，用留一法基线估计梯度，不新增参数（Sec. 3.7）。
- **显式不写（Explicit Abstention）**：不训练，按临床定义把 H&E 看不出的变量（受体状态）从计划里删掉、撤回对应 claim，并在解码后删除被判为这些类型的句子（Sec. 3.8）。

## 主要结果

| 数据集 | 样本数 | 方法 / 对照 | BLEU-4 | ROUGE-L | 临床 macro-F1 | 与临床记录矛盾率↓ |
|---|---|---|---|---|---|---|
| PathText-BRCA 测试 | 92 例 | RANGER（已发表单次结果） | 0.1435 | 0.3038 | — | — |
| PathText-BRCA 测试 | 92 例 | 同院 30 份随机报告共识（不训练） | 0.135 | 0.302 | 0.337 | 0.267 |
| PathText-BRCA 测试 | 92 例 | MI-Gen（本文协议重训） | 0.1265 | 0.295 | 0.259 | 0.108 |
| PathText-BRCA 测试 | 92 例 | HistoGPT-1B（本文协议重训） | 0.0823 | 0.267 | 0.265 | 0.191 |
| PathText-BRCA 测试 | 92 例 | SlideChat 架构 7B（本文协议重训） | 0.0791 | 0.248 | 0.209 | 0.197 |
| PathText-BRCA 测试 | 92 例 | TITAN + LLM 7B（本文协议重训） | 0.0780 | 0.251 | 0.175 | 0.152 |
| PathText-BRCA 测试 | 92 例 | CLASP-Base（无决策、无 SAST） | 0.1106 | 0.287 | 0.293 | 0.169 |
| PathText-BRCA 测试 | 92 例 | CLASP-Base + 长度控制 | 0.1378 | 0.288 | 0.330 | 0.189 |
| PathText-BRCA 测试 | 92 例 | CLASP CE（加到 CSP） | 0.1383 | 0.289 | 0.313 | 0.185 |
| PathText-BRCA 测试 | 92 例 | CLASP（本文） | 0.1425 | 0.301 | 0.328 | 0.232 |
| PathText-BRCA 测试 | 92 例 | CLASP-EMA | 0.1445 | 0.303 | 0.279 | 0.209 |
| PathText-BRCA 测试 | 92 例 | CLASP，隐去受体状态 | 0.1265 | 0.298 | 0.222 | 0.130 |
| PathText-LUAD 测试 | 44 例 | CLASP-Base → CLASP | 0.097 → 0.128 | — | — | — |

数字来自 Table 1、Table S8 和 Sec. 4.3。PathText-BRCA 有 UNI2-h 特征的是 969/977 例，按 792/85/92 划分训练/验证/测试（Sec. 4.1）。PathText-LUAD 共 466 例、44 例测试，来自 33 家与乳腺癌不重叠的医院（Sec. 4.3、App. I）。

## 在报告生成演进线中的位置

- **[WsiCaption](38-wsicaption.md)（MICCAI 2024）**：给出 PathText 基准和 MI-Gen，把 WSI 当作多实例输入直接生成报告；CLASP 在同一基准上指出“报告级选择”比更强解码器更影响分数。
- **CLASP（本文，arXiv 2026-11）**：不再只改进“什么证据进入解码器”，而是把长度、结构、发现和句子位置在解码前显式决定，并用显式 abstention 控制“不能从 H&E 看出的内容”。
- 往上接：报告生成线的下一步可以把这些离散决定当接口，交给更强的切片级或多模态 LLM 解码；CLASP 自己就展示了把决定以文本交给 7B LLM 后，临床一致率从 0.175 升到 0.324（Sec. 4.5）。

## 读的时候要留个心眼

- **测试集小**：PathText-BRCA 测试只有 92 例，三个随机种子的结果方差和 0.005 级别的差距要谨慎看；已发表的 RANGER/BI-Gen 是单次结果、且测试患者 93 例（Table 1 注）。
- **BLEU 提升主要来自长度**：CLASP-Base 写 109 tokens、BLEU-4 0.1106；仅加长度控制就到 0.1378，CLASP 为 0.1425，两者差异不显著（Sec. 4.3）。Table S2 也显示长度控制补出来的是位置 100 之后、精度只有 0.010–0.031 的 4-gram。别把 BLEU 提升当成临床内容变好。
- **SAST 用重叠指标当奖励，会把矛盾率抬高**：矛盾率从 CLASP CE 的 0.185 升到 0.232（+0.047，95% CI 0.021–0.072），模型更常写“报告通常会有”的淋巴结状态（95% 报告，参考 80%）和受体状态（67%，参考 35–39%），而淋巴结状态从 H&E 预测的 AUC 只有 0.69（Sec. 4.4）。
- **显式不写确实降低矛盾，但代价要看清**：隐去受体后矛盾率从 0.232 降到 0.130，比 CLASP-Base 的 0.169 少 23%；代价是受体相关的 macro-F1 只有 0.222，BLEU-4 降到 0.1265（Sec. 4.4、Table S8）。
- **句级删除不是语句级**：隐去淋巴结的两个句子类型后，淋巴结仍出现在 69% 的报告里，矛盾率只从 0.46 降到 0.39；作者自己说变量级 abstention 需要语句级实现（App. D）。
- **数据泄漏要当心**：公开的 SlideChat / WSI-LLaVA 训练或评测文件包含 75/92 和 92/92 的 PathText-BRCA 测试报告，作者因此只重训它们的架构（App. K）。引用这些模型的原始分数对比时要先核对划分。

## 实战价值

- **报告生成评测先加两个对照**：同院报告共识（不训练）和长度控制。前者测“格式分”，后者测“长度分”；CLASP 的发现说明很多 BLEU 提升其实来自这两项。
- **把离散决定当可编辑接口**：结构与 claim 是离散的，可以人工检查、覆盖，也可以作为文本喂给任意 LLM 解码器，适合做“可审计报告生成”的工程起点。

## 链接

- 论文：<https://arxiv.org/abs/2611.28576>
- 代码与模型（论文给出的匿名仓库）：<https://anonymous.4open.science/r/CVPR-2027-FFB8>
