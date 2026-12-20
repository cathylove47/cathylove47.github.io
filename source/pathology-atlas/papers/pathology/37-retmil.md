# RetMIL：用 retention 处理超长 WSI 序列

## 原文摘要

> Histopathological whole slide image (WSI) analysis with deep learning has become a research focus in computational pathology. The current paradigm is mainly based on multiple instance learning (MIL), in which approaches with Transformer as the backbone are well discussed. These methods convert WSI tasks into sequence tasks by representing patches as tokens in the WSI sequence. However, the feature complexity brought by high heterogeneity and the ultra-long sequences brought by gigapixel size makes Transformer-based MIL suffer from the challenges of high memory consumption, slow inference speed, and lack of performance. To this end, we propose a retentive MIL method called RetMIL, which processes WSI sequences through hierarchical feature propagation structure. At the local level, the WSI sequence is divided into multiple subsequences. Tokens of each subsequence are updated through a parallel linear retention mechanism and aggregated utilizing an attention layer. At the global level, subsequences are fused into a global sequence, then updated through a serial retention mechanism, and finally the slide-level representation is obtained through a global attention pooling. We conduct experiments on two public CAMELYON and BRACS datasets and an public-internal LUNG dataset, confirming that RetMIL not only achieves state-of-the-art performance but also significantly reduces computational overhead. Our code will be accessed shortly.

*来源：arXiv:2403.10858（https://arxiv.org/abs/2403.10858）。逐字原文，未改写、未压缩。*

## 中文摘要

> 基于深度学习的组织病理学全切片图像（WSI）分析，已成为计算病理学中的一个研究焦点。当前的范式主要基于多实例学习（MIL），其中以 Transformer 为骨干的方法已被充分讨论。这些方法将 patch 表示为 WSI 序列中的 token，从而把 WSI 任务转换为序列任务。然而，高异质性带来的特征复杂性，以及千兆像素规模带来的超长序列，使基于 Transformer 的 MIL 面临高内存消耗、推理速度慢和性能不足的挑战。为此，我们提出一种名为 RetMIL 的 retentive MIL 方法，它通过分层特征传播结构来处理 WSI 序列。在局部层面，WSI 序列被划分为多个子序列。每个子序列的 token 通过并行的 linear retention 机制进行更新，并利用一个 attention 层进行聚合。在全局层面，子序列被融合为一个全局序列，随后通过串行的 retention 机制进行更新，最后通过一个 global attention pooling 得到切片级表示。我们在两个公开的 CAMELYON 和 BRACS 数据集，以及一个公开—内部的 LUNG 数据集上进行实验，证实 RetMIL 不仅取得了 state-of-the-art 性能，还显著降低了计算开销。我们的代码将很快开放访问。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 深度学习 WSI 分析以多实例学习为主，Transformer 骨干被广泛讨论
现有做法 | 把 patch 表示为序列 token，用 Transformer 做长程聚合
关键缺口 | 组织高异质性带来特征复杂，千兆像素又造成超长序列
核心矛盾 | 全局自注意力二次复杂度导致显存高、推理慢，直接删 token 又会损失实例
本文切口 | 用局部并行 retention 与全局串行 retention 的分层结构替代全局 attention
```

**图意说明**：这条链点出 WSI 序列长度与 Transformer 复杂度之间的矛盾，再引出用分层 retention 兼顾效率与实例保留的切入点。

### 论文框架图

```pipeline
输入 | 20× WSI 经前景分割得到 224×224 patch，再用冻结 DINO ViT-S/16 提取特征序列
局部阶段 | 把序列切成固定长度子序列，在每个子序列内做并行 linear retention
局部聚合 | 每个子序列经 local attention pooling 得到一个局部 token
全局阶段 | 局部 token 序列按顺序送入串行 retention 更新
输出 | 经 global attention pooling 得到切片级表示并送入分类器
```

**图意说明**：特征先在子序列内并行压缩为局部 token，再在较短序列上串行更新，最后汇聚成切片级预测，体现局部并行、全局串行的分层数据流。

**原图图注中译**：Figure 1：RetMIL 整体框架。

## 论文 Pipeline 原图

![RetMIL 论文框架图](/papers/pathology/37-retmil-pipeline.png)

> **原文图注**：Figure 1: Overall framework of RetMIL

*图源：https://arxiv.org/html/2403.10858v1。原图直接取自论文，未重绘、未描摹。*

## 0. 零基础导读：先读这一节

> 这一节只讲直觉，不要求你懂公式。后面的章节用于深入和复现；第一次阅读时，看完本节和第 1 节就可以先停。

### 0.1 把它想成什么？

把一本极长的书分成若干章节：先在章节内提炼摘要，再让章节摘要按顺序传递记忆，最后形成整本书的判断。

### 0.2 它为什么出现？

Transformer 对数万 patch 做全局 self-attention 需要二次复杂度，容易带来显存、吞吐和时延问题。

### 0.3 它到底怎么做？

1. 将 patch features 排成序列，并切成长度 512 的子序列。
2. 在每个子序列内使用并行 linear retention 更新 token。
3. 用 local attention pooling 得到一个局部 token。
4. 对局部 token 序列使用串行 retention，再做全局 pooling 和分类。

### 0.4 先认清这些词

- **retention**：结合衰减、位置和内容相关交互的序列算子。
- **local/global hierarchy**：先建模局部子序列，再融合为全局表示。
- **serial retention**：按顺序更新记忆，适合全局压缩后的较短序列。
- **B-Acc**：各类别召回率的平均，适合类别不平衡。

### 0.5 输入和输出

输入是冻结 DINO ViT-S/16 提取的 patch feature sequence；输出是 slide-level 类别与可回投的局部/全局 attention 热图。

### 0.6 最容易误解的地方

RetMIL 降低的是聚合器成本，不包括 WSI 切块和 encoder；论文中的 token 顺序也不等于真实二维组织拓扑。

**现在只记住一句话：RetMIL = 局部并行 retention 加全局串行 retention，用分层结构替代全局二次 attention。**

## 1. 三分钟摘要与推荐理由

RetMIL 是理解“长序列算子如何进入 WSI MIL”的清晰样本。相比直接删 token，它尽量保留实例，只在局部和全局之间做结构化压缩。阅读时应同时看性能、长 bag 分桶、显存和吞吐，而不是只看总体 F1。

## 2. 论文解决的问题及其研究位置

DTFD-MIL/ReMix 通过压缩 bag 降低计算，MambaMIL通过状态空间模型处理序列，RetMIL 则采用 Retentive Network 风格的 retention。三者的关键差别是丢弃多少实例、如何定义顺序，以及是否显式保留二维位置。

## 3. 核心方法和数据流

```text
20× WSI → Otsu foreground → 224×224 patches
        → frozen DINO ViT-S/16 features
        → split into length-512 subsequences
        → parallel local retention
        → local attention pooling
        → serial global retention
        → global attention pooling → classifier
```

retention 使用旋转位置编码后的 Q/K、V 与距离衰减矩阵。最后不足 512 的序列通过重复/截断补齐，这一细节可能改变少量尾部实例的权重。

## 4. 关键实验、数据集与指标

- CAMELYON：F1 87.24±2.26，B-Acc 87.53±1.70；TransMIL 为 84.06、84.10。
- BRACS：F1 68.51±1.85，B-Acc 67.01±1.58；CLAM-MB 为 66.99、66.15。
- LUNG 外院测试：F1 91.51、B-Acc 91.56；TransMIL F1 91.75，说明并非所有指标全面领先。
- 按 patch 数分桶后，论文报告 RetMIL 在 0–5k 到 >15k 四段均取得最高 F1/B-Acc。
- 超长 bag 上吞吐约为 Transformer 系方法的 1.5×，显存趋势接近常数；图示数字应在复现时重新测量。

## 5. 官方代码仓库审计

复现评级 **C**。公开仓库目前主要包含 `retmil_model.py` 与极简 README，足以查看核心模型，不足以独立重建数据处理、训练协议、划分和论文表格。论文可读性高于代码可复现性；复现实验必须自行补齐 pipeline 并明确哪些实现来自推断。

## 6. 环境、显存、存储和数据准备要求

论文使用单张 RTX 4090、batch size 1、100 epochs、early stopping 15。需要自行实现 Otsu、20× 切块、DINO ViT-S/16 特征提取和三个数据集协议。最稳妥做法是接入已有 CLAM/MambaMIL 数据层，只替换 aggregator。

## 7. 建议复现路径

1. **最小测试**：对不同序列长度跑 `retmil_model.py` 前向，记录输出、峰值显存和吞吐。
2. **标准实验**：固定 MambaMIL 或 TransMIL 使用的同一 features/split，只替换聚合器。
3. **边界测试**：专门比较 511、512、513 patch，检查尾部重复补齐的影响。
4. **空间测试**：比较随机顺序、扫描顺序和二维空间曲线排序，判断 retention 学到的是组织还是任意序列先验。

## 8. 建议代码阅读顺序

论文方法第 2 节 → `retmil_model.py` → local retention → local pooling → global serial retention → global pooling。由于仓库缺少完整训练层，数据和 loss 需参考论文逐项重建。

## 9. 值得借鉴的思想与可迁移组件

- 长序列效率评估必须按 token 数分桶，而不只报告均值。
- 局部并行、全局串行是适用于超长实例集合的通用结构。
- 任何序列化 WSI 方法都必须回答 patch 顺序的来源和不确定性。

## 10. 局限、复现风险和博士课题切入点

公开代码不完整；与 Mamba、LongNet 等高效算子比较不足；顺序不等于二维拓扑；尾部补齐可能污染 attention。可研究二维 retention、无序集合兼容的 retention、空间曲线扫描集成，以及统一硬件上的真实吞吐基准。

## 11. 与前后论文的关联

与 MambaMIL 都追求线性长序列建模：MambaMIL 强调 sequence reordering，RetMIL 强调 local/global retention。与 ReMix 对照时，RetMIL保留更多 token，ReMix 以 prototype 换取更极端的效率。

## 12. 官方链接

- [MICCAI 官方 PDF](https://papers.miccai.org/miccai-2024/paper/1723_paper.pdf)
- [Springer DOI](https://doi.org/10.1007/978-3-031-72083-3_41)
- [官方代码](https://github.com/Hongbo-Chu/RetMIL)
