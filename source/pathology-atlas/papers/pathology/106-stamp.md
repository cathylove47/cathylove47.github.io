# 106｜STAMP：用空间转录组当自监督信号，给病理图像编码器补上分子语义

**论文**：Fusing Pixels and Genes: Spatially-Aware Learning in Computational Pathology
**作者**：Minghao Han、Dingkang Yang、Linhao Qu、Zizhi Chen、Gang Li、Han Wang、Jiacong Wang、Lihua Zhang
**发表**：ICLR 2026（PDF 首页标注 Published as a conference paper at ICLR 2026；arXiv:2602.13944，2026-02-15）
**定位**：不再用语言做图文对齐，而是用空间转录组（Visium）做图像–基因对齐：先在大规模 ST 上训练「空间感知基因编码器」，再用多尺度对比对齐与跨尺度定位，把病理图像嵌入拉向分子空间。
**核验**：2026-12-02 读 arXiv 摘要页与官方 GitHub README；未读论文全文，未运行代码；数据规模取自 README。

## 原文摘要

> Recent years have witnessed remarkable progress in multimodal learning within computational pathology. Existing models primarily rely on vision and language modalities; however, language alone lacks molecular specificity and offers limited pathological supervision, leading to representational bottlenecks. In this paper, we propose STAMP, a Spatial Transcriptomics-Augmented Multimodal Pathology representation learning framework that integrates spatially-resolved gene expression profiles to enable molecule-guided joint embedding of pathology images and transcriptomic data. […] To support this, we constructed SpaVis-6M, the largest Visium-based spatial transcriptomics dataset to date, and trained a spatially-aware gene encoder on this resource. […] We validate STAMP across six datasets and four downstream tasks, where it consistently achieves strong performance.

*来源：arXiv:2602.13944 摘要，节选。*

## 中文摘要

> 近年来计算病理中的多模态学习进展显著。现有模型主要依赖视觉与语言两种模态；但仅有语言缺乏分子特异性、能提供的病理监督有限，造成表示瓶颈。本文提出 STAMP，一个空间转录组增强的多模态病理表示学习框架，融合空间分辨的基因表达谱，实现分子引导的病理图像与转录组联合嵌入。〔后续句：自监督的基因引导训练为病理图像表示提供稳健且与任务无关的信号；空间上下文与多尺度信息进一步提升性能〕为此构建了迄今最大的 Visium 空间转录组数据集 SpaVis-6M，并在其上训练空间感知基因编码器。在六个数据集、四类下游任务上持续取得良好表现。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 计算病理的多模态模型主要依赖图像与文本对齐，文本能描述形态却缺乏分子特异性
现有做法 | 语言监督难以覆盖基因表达等分子层面的病理信息，图像表示存在瓶颈
关键缺口 | 空间转录组同时提供组织形态与空间分辨的基因表达，但此前未用于图像编码器的表示学习
本文入口 | 以 Visium 空间转录组为监督，先训练空间感知基因编码器，再把病理图像嵌入对齐到分子空间
```

**图意说明**：这条链说明 STAMP 为什么把监督信号从语言换成分子：语言只能描述形态，空间转录组能提供与切片位置对齐的基因表达读数，从而补上分子层面的监督。

### 论文框架图

```pipeline
输入 | 病理图像图块与配对的 Visium 空间转录组（基因表达与空间位置）
基因侧预训练 | 在大规模 ST 数据上训练空间感知基因编码器，用邻域共定位目标保留空间结构
跨模态对齐 | 图像编码器与基因编码器做多尺度对比对齐，并进行跨尺度图块定位
输出 | 分子引导的病理图像—转录组联合嵌入，用于多个数据集与下游任务
```

**图意说明**：先用空间共定位目标让基因编码器学会分子表示，再把图像编码器对齐过去；最终得到可迁移到多类下游任务的联合嵌入。

## 为什么入选趋势线

- **监督信号从语言走向分子**：与 [PRISM2](103-prism2.md)（报告对话）、[CARE](46-care.md)（RNA 与蛋白对齐）并读，能看到切片级/图块级基础模型的三种「额外监督」：文本、分子、空间。
- **数据规模（README）**：SpaVis-6M 含 575 万条 ST 记录、35 个器官、1982 张切片、262 个数据集/论文；对齐预训练用约 69.7 万对「图像–基因表达」样本。
- **机制**：两阶段——先训空间感知基因编码器（邻域共定位目标），再做图像–基因对齐（多尺度对比 + 跨尺度图块定位）；视觉端可接 UNI 或 CONCH 的提示学习器。
- 权重与数据已开放：HuggingFace `minghaofdu/STAMP`、`minghaofdu/SpaVis-6M`。

## 可以想的 idea

1. **本页判断**：Visium spot 约 55 μm，混合多种细胞；若把基因编码器换成单细胞分辨率的 Xenium/Visium HD 数据，对齐目标从「spot 表达」变成「细胞表达」，下游细胞分型与 [PixNet](105-pixnet.md) 的稠密预测可以共用监督。
2. **本页判断**：语言监督和分子监督信息不同（报告无分子信息，ST 无诊断语义）。在同一个切片编码器上联合训练，检验在生物标志物与诊断任务上是否互补，比单独扩大任一方更划算。

## 链接

- 论文：<https://arxiv.org/abs/2602.13944>
- 代码：<https://github.com/Hanminghao/STAMP>（README 标 ICLR 2026）
- 权重：<https://huggingface.co/minghaofdu/STAMP>；数据：<https://huggingface.co/datasets/minghaofdu/SpaVis-6M>
