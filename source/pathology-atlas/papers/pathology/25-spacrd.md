# SpaCRD：跨样本、跨平台的空间癌区检测

## 原文摘要

> Accurate detection of cancer tissue regions (CTR) enables deeper analysis of the tumor microenvironment and offers crucial insights into treatment response. Traditional CTR detection methods, which typically rely on the rich cellular morphology in histology images, are susceptible to a high rate of false positives due to morphological similarities across different tissue regions. The groundbreaking advances in spatial transcriptomics (ST) provide detailed cellular phenotypes and spatial localization information, offering new opportunities for more accurate cancer region detection. However, current methods are unable to effectively integrate histology images with ST data, especially in the context of cross-sample and cross-platform/batch settings for accomplishing the CTR detection. To address this challenge, we propose SpaCRD, a transfer learning-based method that deeply integrates histology images and ST data to enable reliable CTR detection across diverse samples, platforms, and batches. Once trained on source data, SpaCRD can be readily generalized to accurately detect cancerous regions across samples from different platforms and batches. The core of SpaCRD is a category-regularized variational reconstruction-guided bidirectional cross-attention fusion network, which enables the model to adaptively capture latent co-expression patterns between histological features and gene expression from multiple perspectives. Extensive benchmark analysis on 23 matched histology-ST datasets spanning various disease types, platforms, and batches demonstrates that SpaCRD consistently outperforms existing eight state-of-the-art methods in CTR detection.

*来源：arXiv:2603.06186（https://arxiv.org/abs/2603.06186）。逐字原文，未改写、未压缩。*

## 中文摘要

> 准确检测癌组织区域（CTR）使得对肿瘤微环境进行更深入的分析成为可能，并为治疗反应提供关键洞见。传统的 CTR 检测方法通常依赖组织学图像中丰富的细胞形态，由于不同组织区域之间存在形态相似性，它们容易产生较高的假阳性率。空间转录组学（ST）的突破性进展提供了详细的细胞表型与空间定位信息，为更准确的癌区检测提供了新机会。然而，现有方法无法有效地将组织学图像与 ST 数据整合起来，尤其是在面向 CTR 检测的跨样本与跨平台/批次设定下。为应对这一挑战，我们提出 SpaCRD，一种基于迁移学习的方法，它深度融合组织学图像与 ST 数据，从而在多样化的样本、平台与批次之间实现可靠的 CTR 检测。一旦在源数据上完成训练，SpaCRD 便能轻松泛化，以在不同平台与批次的样本间准确检测癌区。SpaCRD 的核心是一个类别正则化、变分重建引导的双向交叉注意力融合网络，它使模型能够从多个视角自适应地捕捉组织学特征与基因表达之间的潜在共表达模式。在横跨多种疾病类型、平台与批次的 23 个配对的组织学—ST 数据集上进行的大量基准分析表明，SpaCRD 在 CTR 检测上持续优于现有的八种最先进方法。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 癌组织区域检测能揭示肿瘤微环境并为治疗反应提供线索
现有做法 | 传统方法主要依赖组织学图像的细胞形态，难以压低假阳性
关键缺口 | 空间转录组提供细胞表型与定位信息，但现有方法未能有效融合图像与 ST
核心矛盾 | 形态信息与基因表达互补，却存在维度、噪声与平台批次差异
本文切口 | 用类别正则、变分重建引导的双向交叉注意力融合图像与 ST，并做跨样本迁移
```

**图意说明**：这条链说明 SpaCRD 为何同时使用组织学图像与空间转录组：单看形态容易误判，基因表达提供互补证据。紧接着点出跨样本、跨平台的分布差异是需要专门解决的核心矛盾。

### 论文框架图

```pipeline
输入 | 源数据的配对 H&E 组织学图像与空间转录组 spot 数据
阶段一：模态对齐 | 用 UNI 提取组织学特征，并将组织学与 ST 对齐到共享嵌入空间
VRBCA 融合 | 以类别正则和变分重建引导双向交叉注意力，融合对齐后的双模态特征
阶段三：癌区打分 | 基于学得的紧凑类别一致表示，为每个 spot 估计癌症似然
输出 | 跨样本、跨平台/批次的 spot 级癌症概率与癌区检测结果
```

**图意说明**：数据先经 UNI 和模态对齐进入共同嵌入空间，再由 VRBCA 做双向交叉注意力融合，最后在 compact 表示上为每个 spot 打分。整个流程分三阶段串起特征提取、跨模态融合与癌症概率估计。

**原图图注中译**：图 2：SpaCRD 框架。阶段 I：用 UNI 提取组织学特征，同时通过模态对齐表示学习将组织学与 ST 模态对齐到共享嵌入空间。阶段 II：VRBCA 将对齐后的组织学与 ST 特征整合为紧凑且类别一致的嵌入，捕捉具有生物学意义的跨模态交互。阶段 III：用学得的表示为每个 spot 估计癌症似然分数。

## 论文 Pipeline 原图

![SpaCRD 论文框架图](/papers/pathology/25-spacrd-pipeline.png)

> **原文图注**：Figure 2: The framework of SpaCRD. Stage I: UNI is used to extract histology features, while modality-alignment representation learning aligns histology and ST modalities into a shared embedding space. Stage II: VRBCA integrates aligned histology and ST features into a compact and class-consistent embedding that captures biologically relevant cross-modal interactions. Stage III: The learned representation is used to estimate cancer likelihood scores for each spot.

*图源：https://arxiv.org/html/2603.06186v1。原图直接取自论文，未重绘、未描摹。*

## 0. 零基础导读：先读这一节

> 这一节只讲直觉，不要求你懂公式。后面的章节用于深入和复现；第一次阅读时，看完本节和第 1 节就可以先停。

### 0.1 把它想成什么？

让“看图的同学”和“看基因表的同学”互相对答案，寻找两边都支持的癌区，并努力在换试卷、换平台后仍保持一致。

### 0.2 它为什么出现？

不同空间转录组平台和患者的数据分布差别大，模型容易记住平台身份而不是癌症共性。

### 0.3 它到底怎么做？

1. 为每个 spot 准备局部 H&E 和基因表达。
2. 分别编码图像与表达。
3. 通过双向对齐和重构约束融合两种模态。
4. 在跨样本、跨平台条件下输出 spot 癌症概率。

### 0.4 先认清这些词

- **跨平台**：训练和测试可能来自不同测序技术。
- **双向对齐**：图像找基因、基因也找图像，使两边相互约束。
- **重构约束**：要求表示还能恢复部分原信息，避免只记标签。
- **癌区检测**：给每个空间位置判断癌组织概率。

### 0.5 输入和输出

输入是 H&E、空间基因表达和 spot 位置；输出是每个 spot 的癌症概率。

### 0.6 最容易误解的地方

它需要空间转录组输入，不是仅凭普通 H&E 就能运行的通用癌症检测器。

**现在只记住一句话：SpaCRD = 图像和空间基因互相校对，跨样本寻找癌区。**

## 1. 一句话结论

SpaCRD 把 H&E 形态与空间转录组表达做双向对齐，用重构约束降低平台和批次差异，在多个组织切片之间迁移癌区识别；它适合回答“形态与表达能否共同定位肿瘤”，但不是只靠普通 H&E 就能运行的癌症检测器。

## 2. 研究问题

空间转录组的 spot 同时带有组织位置、局部图像和基因表达。已有方法常在单张切片内聚类，换样本、换测序平台后容易受批次效应影响。论文希望学习跨切片稳定的癌区表示，并给每个 spot 输出癌症概率。

## 3. 为什么难

- 图像与基因表达的维度、噪声和语义不同。
- 不同平台的 spot 分辨率、覆盖范围和表达分布并不一致。
- 癌区边界及正常—肿瘤过渡区存在病理标注歧义。
- 直接融合可能学到患者或平台身份，而不是癌症共性。

## 4. 核心方法

作者提出 VRBCA，即“类别正则化、变分重构引导的双向交叉注意力”。图像到基因、基因到图像两条路径互相查询，并通过重构目标保留模态内信息；类别约束则推动癌区与非癌区形成更稳定的判别空间。最终判别器为 spot 产生癌症似然。

## 5. 数据与实验设置

论文汇总 5 个数据集、23 张配对的 H&E—空间转录组组织切片，覆盖不同样本与平台，并与 8 个基线比较。报告 AUC、AP 与 F1 等分类指标。实现环境给出 Python 3.11.5、PyTorch 2.1.1 和单张 RTX 3090 24GB。

## 6. 主要结果

【论文事实】跨平台比较中，SpaCRD 相对基线平均提升约 12.1% AUC、11.8% AP 和 13.8% F1。作者还展示了若干高分但原标注为正常的区域，其中部分经形态复核具有可疑特征。

【AI 解读】这说明双向对齐对跨批次迁移有帮助，但“模型发现漏标癌区”仍需要独立病理复核，不能只凭模型热图反推标注错误。

## 7. 关键术语

- **空间转录组**：在保留组织位置的同时测量基因表达。
- **spot**：空间转录组上的一个测量位置，可能混合多个细胞。
- **批次效应**：由平台、实验批次或样本处理造成、与生物问题无关的系统差异。
- **双向交叉注意力**：让图像查询表达，同时也让表达查询图像。

## 8. 代码对应关系

官方仓库已公开训练主线：`Dataset.py` 负责样本读取，`UNI_histology_extractor.py` 提取组织图像特征，`model.py` 定义 VRBCA 与判别模块，`train.py` 和 `main.py` 组织训练及评估；补充材料也在仓库中。代码成熟度评为 **B+**：核心实现可查，但数据整理和跨平台复现实验仍需要按论文补齐具体路径与标签。

## 9. 可信度与风险

- 切分必须按患者或切片进行，不能让同一张切片的 spot 同时进入训练和测试。
- 模型推理依赖空间表达数据，临床成本与适用场景不同于纯 H&E 模型。
- 23 张切片的跨平台结果有价值，但仍不足以代表广泛医院和癌种分布。
- 高预测分数不是新的病理金标准，疑似漏标区域需要盲法复核。

## 10. 最小复现路径

先在单一公开配对数据集上完成图像特征提取与 spot 对齐，严格按切片划分训练和测试；再运行 `main.py`，复现 AUC/AP/F1，并加入“只用图像”“只用表达”“去掉双向交叉注意力”的消融。最后再做跨平台留一验证。

## 11. 延伸思考

值得继续追问：若只在训练期使用表达、推理期仅输入 H&E，性能能保留多少？把平台身份作为显式混杂因素建模，是否比仅靠重构约束更稳定？

## 12. 资料入口

- [论文 DOI](https://doi.org/10.1609/aaai.v40i14.38135)
- [官方代码](https://github.com/wenwenmin/SpaCRD)
