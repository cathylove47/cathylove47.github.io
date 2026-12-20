# ReMix：先压缩 WSI bag，再做隐空间增强

## 原文摘要

> Whole slide image (WSI) classification often relies on deep weakly supervised multiple instance learning (MIL) methods to handle gigapixel resolution images and slide-level labels. Yet the decent performance of deep learning comes from harnessing massive datasets and diverse samples, urging the need for efficient training pipelines for scaling to large datasets and data augmentation techniques for diversifying samples. However, current MIL-based WSI classification pipelines are memory-expensive and computation-inefficient since they usually assemble tens of thousands of patches as bags for computation. On the other hand, despite their popularity in other tasks, data augmentations are unexplored for WSI MIL frameworks. To address them, we propose ReMix, a general and efficient framework for MIL based WSI classification. It comprises two steps: reduce and mix. First, it reduces the number of instances in WSI bags by substituting instances with instance prototypes, i.e., patch cluster centroids. Then, we propose a ``Mix-the-bag'' augmentation that contains four online, stochastic and flexible latent space augmentations. It brings diverse and reliable class-identity-preserving semantic changes in the latent space while enforcing semantic-perturbation invariance. We evaluate ReMix on two public datasets with two state-of-the-art MIL methods. In our experiments, consistent improvements in precision, accuracy, and recall have been achieved but with orders of magnitude reduced training time and memory consumption, demonstrating ReMix's effectiveness and efficiency. Code is available.

*来源：arXiv:2207.01805（https://arxiv.org/abs/2207.01805）。逐字原文，未改写、未压缩。*

## 中文摘要

> 全切片图像（WSI）分类通常依赖深度弱监督多实例学习（MIL）方法来处理千兆像素分辨率的图像与切片级标签。然而，深度学习的良好表现源自对海量数据集与多样样本的利用，这就迫切需要能够扩展到大规模数据集的高效训练流程，以及用于使样本多样化的数据增强技术。但是，当前基于 MIL 的 WSI 分类流程内存开销大且计算效率低，因为它们通常将数万个 patch 组装成 bag 进行计算。另一方面，尽管数据增强在其他任务中很流行，但在 WSI MIL 框架中尚未被探索。为解决这些问题，我们提出 ReMix，一个面向基于 MIL 的 WSI 分类的通用且高效的框架。它包含两个步骤：reduce 与 mix。首先，它通过用实例原型（instance prototype，即 patch 聚类质心）替代实例，来减少 WSI bag 中的实例数量。然后，我们提出一种“Mix-the-bag”增强，它包含四种在线、随机且灵活的隐空间增强。它在隐空间中带来多样且可靠、保持类别身份的语义变化，同时强制实现语义扰动不变性。我们在两个公开数据集上、用两种最先进的 MIL 方法评估 ReMix。在我们的实验中，精确率、准确率与召回率均取得一致提升，同时训练时间与内存消耗降低数个数量级，证明了 ReMix 的有效性与高效性。代码已公开。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | WSI 分类通常依赖弱监督 MIL，将数千到数万个 patch 组成 bag
现有做法 | 直接聚合完整长 bag，或借助长序列模型处理变长实例
关键瓶颈 | bag 过大导致显存与计算开销高，难以高效批量训练
另一缺口 | 普通图像增强难以直接用于 WSI，MIL 中缺少数据增强手段
本文切口 | 先用聚类原型压缩 bag，再在隐空间做保持语义的增强
```

**图意说明**：这条链从 WSI 的大 bag 与训练成本出发，指出压缩与增强两处缺口，引出 ReMix 先 reduce 再 mix 的思路。

### 论文框架图

```pipeline
输入数据 | WSI 的预提取 patch 特征序列
原型压缩 | 在每个 bag 内做 K-means，用 K 个聚类质心替代原始实例
保存统计 | 记录簇内协方差，形成可采样的 bag dictionary
隐空间增强 | 通过 append、replace、interpolate、covary 四种方式混合同类原型
输出结果 | 压缩且增强后的原型 bag，送入 ABMIL 或 DSMIL 分类
```

**图意说明**：流程先把长 bag 压成原型集合，再在隐空间混合原型构造增强样本，最终交给标准 MIL 聚合器分类。

**原图图注中译**：Figure 1: ReMix 概览。(a) Patch 编码器预训练。(b) 用原型替代实例以减少实例数量（右）；若干 patch 可概括一张大尺寸全切片图像（左）。(c) 通过追加、替换、插值原型，或从其他 WSI 迁移簇内协方差来混合 bag。

## 论文 Pipeline 原图

![ReMix 论文框架图](/papers/pathology/35-remix-pipeline.png)

> **原文图注**：Figure 1: ReMix ’s overview. (a) Patch encoder pre-training. (b) Reduce the number of instances by substituting them with prototypes (right); several patches can abstract a large-size whole slide image (left). (c) Mix the bags by appending, replacing, interpolating prototypes, or transferring intra-cluster covariance from other WSIs.

*图源：https://arxiv.org/html/2207.01805v1。原图直接取自论文，未重绘、未描摹。*

## 0. 零基础导读：先读这一节

> 这一节只讲直觉，不要求你懂公式。后面的章节用于深入和复现；第一次阅读时，看完本节和第 1 节就可以先停。

### 0.1 把它想成什么？

面对几万张相似街景，不逐张搬进教室，而是先聚成几个典型街区，再在这些典型样本之间做可控混合。

### 0.2 它为什么出现？

WSI 的 bag 太长，MIL 训练常被特征读取、显存和变长 batch 拖慢；同时普通图像增强很难直接定义在整张 WSI 上。

### 0.3 它到底怎么做？

1. 提取每张 WSI 的 patch features。
2. 在每个 bag 内做 K-means，以 K 个 centroid 代替原始实例。
3. 保存 cluster covariance，构成可采样的 bag dictionary。
4. 通过 append、replace、interpolate、covary 四种方式增强同类 prototype bag。

### 0.4 先认清这些词

- **prototype**：一组相似 patch 特征的代表向量。
- **latent augmentation**：不改原图，而在特征空间制造训练样本。
- **spatial-agnostic**：不使用 patch 的真实二维位置。
- **bag reduction**：用少量代表实例替代完整长 bag。

### 0.5 输入和输出

输入是预提取的 WSI patch feature bag；输出是压缩、增强后的 bag，再交给 ABMIL 或 DSMIL 分类。

### 0.6 最容易误解的地方

ReMix 节省的是 MIL 聚合器阶段，不包括 patch encoder 预训练和整张 WSI 特征提取；prototype 也不保留空间拓扑。

**现在只记住一句话：ReMix = 用 prototype 压缩长 bag，并在特征空间扩增，而不是设计新的 MIL 分类器。**

## 1. 三分钟摘要与推荐理由

ReMix 的价值是工程而非堆叠复杂网络。它把“几万实例的变长 bag”转换为少量 centroid，使 ABMIL/DSMIL 更容易 batch，并用四种同类 latent augmentation 正则化训练。它应被视为任何高效 MIL 工作的强基线：如果复杂长序列模型不能稳定超过 ReMix，就必须解释额外计算换来了什么。

## 2. 论文解决的问题及其研究位置

传统 WSI MIL 每轮都读取数千至数万实例，训练成本高；但随机采样可能漏掉病灶。ReMix 用聚类做有结构的压缩，位于随机采样与显式长序列模型之间。它只适合不依赖二维拓扑的任务，不应直接迁移到区域比例或边界定位。

## 3. 核心方法和数据流

```text
patch features → per-slide K-means
              → K centroids + covariance dictionary
              → append / replace / interpolate / covary
              → ABMIL or DSMIL
              → slide classification
```

Reduce 阶段生成固定长度 prototype；Mix-the-bag 从同类 key bag 取得相近 prototype，再进行追加、替换、插值或协方差扰动。训练仍使用原 MIL 的 slide-level 分类损失。

## 4. 关键实验、数据集与指标

- UniToPatho：292 张 WSI，六分类，平均约 1.6k instances，最大超过 20k。
- CAMELYON16：官方 271/129 train/test，平均约 8k、最大超过 50k instances。
- UniToPatho 上 ReMix-DSMIL append 平均指标 79.83%，DSMIL 为 76.23%。
- CAMELYON16 上 ReMix-DSMIL append 为 95.31%，DSMIL 为 93.96%。
- 报告的 CAMELYON16 ABMIL 训练成本由 235.72 s/epoch、332.12 MB 降到 1.10 s/epoch、8.76 MB；该比较仅覆盖 MIL classifier 阶段。
- K 对任务敏感：UniToPatho 最优 K=1，CAMELYON16 最优 K=8，说明压缩率不能脱离病灶比例讨论。

## 5. 官方代码仓库审计

复现评级 **B−**。仓库包含 `reduce.py`、`train_remix.py`、模型和数据处理脚本，并基于 DSMIL/mmselfsup；README 指向更新仓库。优点是核心操作直接，缺点是环境较旧、仓库提交和自动化验证有限，完整复现依赖外部 DSMIL 特征。

## 6. 环境、显存、存储和数据准备要求

使用预提取特征时单卡即可；主要准备工作是下载 DSMIL 的 CAMELYON16 features 或自行提取 UniToPatho 特征。应把 encoder 成本、K-means 一次性成本、MIL 训练成本和推理成本分开计时，避免只报告最有利的一段。

## 7. 建议复现路径

1. **最小测试**：对一张 WSI 运行 `reduce.py`，确认 centroid 与 covariance 形状。
2. **标准实验**：使用官方 CAMELYON16 split，比较 full bag、随机 K 个 patch、reduce-only 和 reduce+mix。
3. **边界实验**：按肿瘤面积分层，测微转移切片上的召回率，检查 prototype 是否抹去少量阳性区域。
4. **公平成本**：同时报告 feature extraction、压缩、训练和推理的时间与显存。

## 8. 建议代码阅读顺序

`README.md` → `tools/process_dataset.py` → `reduce.py` → `train_remix.py` → `model/` → `OpenSelfSup-MIL/`。

## 9. 值得借鉴的思想与可迁移组件

- 在设计更大聚合器前，先问长 bag 是否可以被可靠压缩。
- 数据增强可以定义在 bag representation，而不必回到原始 gigapixel 图像。
- 效率方法必须报告病灶稀疏度分层结果，不能只给平均准确率。

## 10. 局限、复现风险和博士课题切入点

K-means centroid 丢失空间结构和稀有实例；同类 mixing 假设类内特征变化连续；只比较 ABMIL/DSMIL，无法证明对空间 Transformer 普遍有效。可研究 lesion-aware prototype、带坐标的局部 prototype、压缩不确定性和可逆 token selection。

## 11. 与前后论文的关联

与 PANTHER 都使用 prototype，但 ReMix 为监督分类提供压缩与增强，PANTHER 学通用无监督 slide embedding。与 RetMIL/MambaMIL 比较时，ReMix 通过减少 token 获取效率，后两者通过更换序列算子保留更多 token。

## 12. 官方链接

- [MICCAI 官方论文与评审页](https://conferences.miccai.org/2022/papers/418-Paper0235.html)
- [arXiv 作者版](https://arxiv.org/abs/2207.01805)
- [官方代码](https://github.com/TencentAILabHealthcare/ReMix)
