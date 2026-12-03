# 105｜PixNet：不再「一个 spot 一个表达向量」，而是先出稠密基因表达图再按需聚合

**论文**：From Spots to Pixels: Dense Spatial Gene Expression Prediction from Histology Images
**作者**：Ruikun Zhang、Yan Yang、Liyuan Pan（北京理工大学；澳大利亚国立大学）
**发表**：CVPR 2026，pp. 19791–19800（CVPR 官方页标注 Highlight）
**定位**：把 H&E→空间转录组预测从「裁 spot、回归表达」改写成稠密预测：整张图出连续的基因表达图，再在任意位置、任意半径的圆内求和得到 spot 表达，因而能在训练没见过的 spot 尺度上预测。
**核验**：2026-12-02 读 CVPR 官方页与论文 PDF 前 4 页（摘要、引言、相关工作、方法 3.1–3.2）；未读实验章节，未运行代码，不复述具体数值。

## 原文摘要

> Spatial transcriptomics (ST) measures gene expression at fine-grained spatial resolution, offering insights into tissue molecular landscapes. Previous methods for spatial gene expression prediction typically crop spots of interest from histopathology slide images, and train models to map each spot to a corresponding gene expression profile. However, these methods inherently lose the spatial resolution in gene expression: 1) each spot often contains multiple cells with distinct gene expression profiles; 2) spots are typically defined at fixed spatial resolutions, limiting the ability to predict gene expression at varying scales. To address these limitations, this paper presents PixNet, a dense prediction network capable of predicting spatially resolved gene expression across spots of varying sizes and scales directly from histopathology slide images. […] Our PixNet outperforms state-of-the-art methods on four common ST datasets in multiple spatial scales.

*来源：CVPR 2026 Open Access 页面摘要，节选。*

## 中文摘要

> 空间转录组（ST）以精细的空间分辨率测量基因表达。已有的空间基因表达预测方法通常从病理切片图像上裁出感兴趣的 spot，训练模型把每个 spot 映射到对应的表达谱。但这类方法本质上丢失了表达的空间分辨率：1）一个 spot 往往含有表达谱不同的多个细胞；2）spot 通常按固定空间分辨率定义，限制了在不同尺度上预测的能力。为此本文提出 PixNet，一个稠密预测网络，直接从病理切片图像预测不同大小、不同尺度 spot 上的空间分辨基因表达。〔后续句：生成空间稠密的连续表达图并在目标 spot 内聚合；在四个常用 ST 数据集的多个空间尺度上优于现有方法〕

## 为什么入选趋势线

- **问题设定在变**：过去这条线比的是同一分辨率下 spot 预测的相关系数；这篇把「分辨率」本身变成变量。论文动机之一是 Visium HD（2 μm spot，约单细胞，对应图像上约 20 像素），固定 100 μm 裁块的模型无法迁移。
- **方法要点（论文 §3）**：UNI2-h 编码器取中间层得到金字塔特征；U-Net 式解码器，深层用 depth-to-space 上采样，浅层用双线性插值，每级用可分离注意力融合块（SAFB）；训练时只在有测量值的 spot 上算稀疏损失；推理时 spot 位置和半径可任意改。
- 与库内 [Path2Space](19-path2space.md)（Cell，把预测的空间表达用于乳腺癌生物标志物）互补：一个关心预测能否临床用，一个关心预测的空间粒度。

## 可以想的 idea

1. **本页判断**：稀疏损失只约束被 spot 覆盖的位置，spot 之间的「稠密图」其实没有直接监督。可以拿 Visium HD 的 2 μm 真值（若有配对）验证稠密图在 spot 间隙与单细胞尺度是否可信，而不是只看聚合后的 spot 相关性。
2. **本页判断**：稠密表达图可以反过来当病理基础模型的像素级分子监督信号，与 [STAMP](106-stamp.md) 的 spot 级对比对齐比较粒度收益。

## 链接

- 论文：<https://openaccess.thecvf.com/content/CVPR2026/html/Zhang_From_Spots_to_Pixels_Dense_Spatial_Gene_Expression_Prediction_from_CVPR_2026_paper.html>
- 代码：论文标注 <https://github.com/wangzrk/From-Spots-to-Pixels>，2026-12-02 访问返回 404，未确认可用，故条目中不填代码链接
