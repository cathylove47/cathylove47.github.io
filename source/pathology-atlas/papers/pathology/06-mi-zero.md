# 06｜MI-Zero：把视觉语言零样本分类扩展到整张 WSI

**论文**：Visual Language Pretrained Multiple Instance Zero-Shot Transfer for Histopathology Images，CVPR 2023  
**定位**：视觉语言预训练（VLP）、零样本 WSI 分类、MIL  
**建议投入**：先使用公开 checkpoint 和 TCGA-RCC 示例，不必从头训练视觉语言模型。

**精读核验**：CVPR 2023；论文使用超过55万份病理报告等域内文本预训练文本编码器，最佳模型再用超过3.3万对病理图文训练，在三个真实癌症亚型任务上的平均中位零样本准确率为70.2%（2026-09-01）。

## 原文摘要

> Contrastive visual language pretraining has emerged as a powerful method for either training new language-aware image encoders or augmenting existing pretrained models with zero-shot visual recognition capabilities. However, existing works typically train on large datasets of image-text pairs and have been designed to perform downstream tasks involving only small to medium sized-images, neither of which are applicable to the emerging field of computational pathology where there are limited publicly available paired image-text datasets and each image can span up to 100,000 x 100,000 pixels. In this paper we present MI-Zero, a simple and intuitive framework for unleashing the zero-shot transfer capabilities of contrastively aligned image and text models on gigapixel histopathology whole slide images, enabling multiple downstream diagnostic tasks to be carried out by pretrained encoders without requiring any additional labels. MI-Zero reformulates zero-shot transfer under the framework of multiple instance learning to overcome the computational challenge of inference on extremely large images. We used over 550k pathology reports and other available in-domain text corpora to pre-train our text encoder. By effectively leveraging strong pre-trained encoders, our best model pretrained on over 33k histopathology image-caption pairs achieves an average median zero-shot accuracy of 70.2% across three different real-world cancer subtyping tasks. Our code is available at: https://github.com/mahmoodlab/MI-Zero.

*来源：arXiv:2306.07831（https://arxiv.org/abs/2306.07831）。逐字原文，未改写、未压缩。*

## 中文摘要

> 对比式视觉语言预训练已成为一种强有力的方法，既可用于训练新的语言感知图像编码器，也可用于为现有预训练模型增强零样本视觉识别能力。然而，现有工作通常在大规模图文对数据集上训练，并且被设计为执行仅涉及中小尺寸图像的下游任务；这两点都不适用于计算病理学这一新兴领域，因为在该领域中公开可用的配对图文数据集有限，而且每张图像可跨越多达 100,000 × 100,000 像素。在本文中，我们提出 MI-Zero，一个简单而直观的框架，用于在千兆像素组织病理学全切片图像上释放对比对齐的图像模型与文本模型的零样本迁移能力，使多个下游诊断任务能够由预训练编码器完成，而无需任何额外标签。MI-Zero 在多实例学习的框架下重新表述零样本迁移，以克服在极大图像上进行推理的计算挑战。我们使用超过 55 万份病理报告及其他可获得的域内文本语料来预训练我们的文本编码器。通过有效利用强大的预训练编码器，我们基于超过 3.3 万对组织病理学图文对预训练的最佳模型，在三个不同的真实世界癌症亚型分类任务上取得了 70.2% 的平均中位零样本准确率。我们的代码可在以下地址获取：https://github.com/mahmoodlab/MI-Zero

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 计算病理依赖千兆像素 WSI 与昂贵切片级标注，公开病理图文对十分有限
现有做法 | 对比式视觉语言预训练在自然图像上靠大规模图文对训练，面向中小尺寸图像
关键缺口 | 病理 WSI 像素规模极大，直接把现有图文模型用于整张切片不可行
核心矛盾 | 缺目标任务标签却要做零样本识别，图像极大且只能用有限图文对预训练
本文切口 | MI-Zero 把整张 WSI 的零样本分类重新表述为多实例零样本迁移
```

**图意说明**：这条链从自然图像图文预训练的适用边界出发，落到病理 WSI 的超大尺寸与标注稀缺，说明 MI-Zero 为什么要把零样本迁移改写成多实例问题。

### 论文框架图

```pipeline
模型输入 | 千兆像素 WSI 切出的 patch 集合与候选类别或病理描述提示词
视觉编码 | 病理视觉编码器为每个 patch 生成视觉嵌入向量
文本编码 | 文本编码器把类别描述与提示词编码到同一视觉语言空间
相似度聚合 | 计算 patch 与文本嵌入的相似度，再用 topK 池化等置换不变算子汇总
最终输出 | 得到切片级各类别相似度与零样本分类预测，无需目标任务标签
```

**图意说明**：图像侧与文本侧先对齐到同一潜空间，再在实例集合上聚合相似度，最终把 patch 级匹配提升为整张切片的零样本判断。

**原图图注中译**：Figure 2：MI-Zero 示意图。一张千兆像素 WSI 被转换为 patch（实例）集合，每个 patch 被嵌入到一个对齐的视觉—语言潜空间。在基于集合的表示中，patch 嵌入与 prompt 嵌入之间的相似度分数通过置换不变算子（如 topK max-pooling）聚合，产生 WSI 级分类预测。或者，也可以采用基于图的表示，先在局部邻域内聚合预测以纳入空间上下文（第 3.5 节）。

## 论文 Pipeline 原图

![MI-Zero 论文框架图](/papers/pathology/06-mi-zero-pipeline.jpg)

> **原文图注**：Figure 2 : Schematic of MI-Zero. A gigapixel WSI is converted to a collection of patches (instances), each embedded into an aligned visual-language latent space. In the set-based representation, the similarity scores between patch embeddings and prompt embeddings are aggregated via a permutation invariant operator such as topK max-pooling to produce the WSI-level classification prediction. Alternatively, a graph-based representation may be used to incorporate spatial context by first aggregating predictions in local neighborhoods ( Section 3.5 ).

*图源：https://arxiv.org/html/2306.07831v1。原图直接取自论文，未重绘、未描摹。*

## 0. 零基础导读：先读这一节

> 这一节只讲直觉，不要求你懂公式。后面的章节用于深入和复现；第一次阅读时，看完本节和第 1 节就可以先停。

### 0.1 把它想成什么？

给模型一张图和几张写着疾病描述的卡片，让它判断图更像哪张文字卡片，而不是先为每种新疾病重新上课。

### 0.2 它为什么出现？

普通分类器需要目标任务标注。病理标注昂贵，而且 WSI 太大，不能直接照搬自然图像的 CLIP。

### 0.3 它到底怎么做？

1. 把 WSI 切成 patch，用病理图像编码器生成视觉向量。
2. 把类别名或病理描述交给文本编码器生成文字向量。
3. 计算每个 patch 与每段文字有多相似。
4. 把所有 patch 的相似度汇总成切片级零样本预测。

### 0.4 先认清这些词

- **视觉语言模型**：让图像和文字落到同一个可比较空间的模型。
- **零样本**：没有针对目标类别重新训练，直接用文字描述分类。
- **embedding**：模型把图像或文字压成的一串数字。
- **prompt**：提供给文本编码器的类别描述或提示句。

### 0.5 输入和输出

输入是 WSI patch 和候选类别文字；输出是每个类别的切片级相似度与预测。

### 0.6 最容易误解的地方

“零样本”不等于“没有训练过”：模型仍在其他病理图文数据上预训练过，提示词也会影响结果。

**现在只记住一句话：MI-Zero = 用文字描述当分类器，把 patch—文字匹配汇总到整张切片。**

## 1. 三分钟摘要与推荐理由

MI-Zero 将 CLIP 式图文对齐模型用于千兆像素 WSI。它先为 patch 提取视觉嵌入，把类别描述编码成文本嵌入，再将 patch—文本相似度通过 MIL 方式汇总成切片级零样本预测。这样可以在没有目标任务训练标签的情况下做癌症亚型分类。

它是从传统 MIL 进入病理视觉语言模型的最佳桥梁：模型并不复杂，但提示词、文本语料、patch 选择和聚合方式都会影响结果。

## 2. 问题及研究位置

自然图像 CLIP 面向中小图像和大规模公开图文对；病理 WSI 极大、公开配对数据有限。MI-Zero 的贡献是把零样本识别重新表述为 multiple-instance zero-shot transfer。

## 3. 核心方法和数据流

```text
WSI patches → 病理视觉编码器 → patch embeddings
类别/病理描述 → 文本编码器 → text embeddings
patch-text similarities → top-j / MIL aggregation → slide label
```

## 4. 实验、数据集与指标

论文使用多项真实癌症亚型任务；公开仓库提供 TCGA-RCC 零样本示例。论文还使用大量病理报告和公开图文对训练文本/图文编码器。复现时应单独报告提示词模板、top-j 和随机采样敏感性。

70.2% 是跨任务汇总后的平均中位数，不应写成任一具体队列的单次 accuracy。零样本比较还必须区分公开数据训练权重与包含院内数据的论文模型；二者可用数据范围不同。

## 5. 代码仓库审计

- 评级：**A-**。`env.yml`、修改版 `timm`、两组公开数据训练 checkpoint 说明、RCC 示例 CSV 和提示词文件齐全。
- 许可证为 **CC BY-NC-ND 4.0**，仅适合遵守条款的非商业学术使用；修改和再分发需格外谨慎。
- 部分论文模型使用院内数据，仓库只公开完全由公开数据训练的 encoder 权重。
- 关键文件：`src/extract_embeddings.py`、`src/slidelevel_zeroshot_multiprompt.py`、`src/prompts/*.json`。

## 6. 环境、显存与数据

零样本推理可单卡完成，成本主要是 WSI patch embedding。仓库要求安装 `assets/timm_ctp.tar`；权重需按 README 放入 `src/logs/` 对应目录。

## 7. 建议复现路径

1. **最小测试**：下载公开 checkpoint，运行 TCGA-RCC 示例的 embedding 与 slide-level 零样本脚本。
2. **标准实验**：固定 patch embedding，比较 BioclinicalBERT 与 PubMedBERT checkpoint、不同 prompt 组合和 top-j。
3. **扩展实验**：用自己的中文/英文病理术语本体构造 prompt，并做跨中心零样本校准。

## 8. 代码阅读顺序

`README.md` → `src/prompts/rcc_prompts.json` → `src/extract_embeddings.py` → `src/models/model.py` → `src/zeroshot_utils/zeroshot_path.py` → `src/slidelevel_zeroshot_multiprompt.py`。

## 9. 可借鉴思想

- 将类别名称升级为可组合的病理描述。
- 用 MIL 将 patch-level 图文相似度提升到 WSI-level 决策。
- 零样本并不等于“无设计”：prompt 与聚合规则就是任务先验。

## 10. 局限、风险与课题切入点

零样本结果可能依赖提示词和预训练数据重叠；相似度高不等于证据充分。可研究 prompt 不确定性、概念冲突、跨语言病理术语，以及带拒绝机制的零样本 WSI 分类。

**关键复现实验：**对每个类别构造多个同义 prompt，分别改变 top-j、patch 数和模板；同时报告 prompt 间方差、类别排序稳定性和“未知/拒绝”性能。否则一次 prompt 的高分不足以证明零样本能力稳定。

## 11. 前后关联

先理解 [CTransPath](07-ctranspath.md) 的视觉编码，再读 [WSI-FiVE](12-wsi-five.md) 和 [HistoSelect](15-histoselect.md)。

## 12. 链接

- [CVF 论文页](https://openaccess.thecvf.com/content/CVPR2023/html/Lu_Visual_Language_Pretrained_Multiple_Instance_Zero-Shot_Transfer_for_Histopathology_Images_CVPR_2023_paper.html)
- [官方代码](https://github.com/mahmoodlab/MI-Zero)
