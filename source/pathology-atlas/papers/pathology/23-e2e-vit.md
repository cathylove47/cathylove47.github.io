# 23｜E2E-ViT：把 patch 预训练 ViT 改造成端到端 WSI 模型

**论文**：Turning Pre-Trained Vision Transformers into End-to-End Histopathology Whole Slide Image Models for Survival Prediction，CVPR 2026  
**定位**：端到端 WSI、ViT 长序列外推、生存表征  
**老师推荐线**：下一代 WSI 表征学习

**精读核验**：CVPR 2026 正式论文与 Apache-2.0 官方仓库已核验（2026-09-02）。

## 原文摘要

> Conventional whole slide image (WSI) analysis pipelines follow a two-stage process. First, an image encoder, such as a vision transformer (ViT), is used to perform batched offline feature extraction on a series of tiles cropped from the WSI. Second, a multiple instance learning (MIL) model is trained with slide-level labels to obtain task-specific slide embeddings. However, several limitations exist: strong reliance on pre-trained weights of the tile encoder, the absence of receptive fields from the original image, and a lack of task-independent WSI representations. An ideal improvement would be to develop an end-to-end pre-trained WSI model, but training it from scratch will face challenges such as high training costs and computational complexity. In this work, we deconstruct the key steps of ViT-based pathology image representation and propose a conversion strategy called E2E-ViT, which transforms a vanilla ViT into an end-to-end pre-trained WSI model without introducing additional parameters. E2E-ViT directly inputs the entire tissue region in WSIs to efficiently feed image sequences into the transformer backbone, achieving information interaction from the original receptive fields and generating slide features. Through multiple survival prediction tasks, we demonstrate that transformed pre-trained ViTs outperform two-stage MIL models and slide foundation models (SFM). Our work presents a new end-to-end learning paradigm that provides a promising direction for the next generation of computational pathology models.

*来源：论文页摘要。逐字原文，未改写、未压缩。*

## 中文摘要

> 传统的全切片图像（WSI）分析流程遵循两阶段过程。首先，使用一个图像编码器，例如视觉 transformer（ViT），对从 WSI 裁切出的一系列 tile 执行批量离线特征提取。其次，用切片级标签训练一个多实例学习（MIL）模型，以获得任务特定的切片嵌入。然而，这存在若干局限：对 tile 编码器预训练权重的强依赖、缺少来自原始图像的感受野，以及缺乏任务无关的 WSI 表征。一个理想的改进是开发一个端到端预训练 WSI 模型，但从零训练它将面临高训练成本与计算复杂度等挑战。在这项工作中，我们解构基于 ViT 的病理图像表征的关键步骤，并提出一种称为 E2E-ViT 的转换策略，它把一个朴素 ViT 转换为端到端预训练 WSI 模型，且不引入额外参数。E2E-ViT 直接输入 WSI 中的整个组织区域，以高效地将图像序列送入 transformer 主干，从原始感受野实现信息交互并生成切片特征。通过多个生存预测任务，我们证明转换后的预训练 ViT 优于两阶段 MIL 模型与切片基础模型（SFM）。我们的工作提出了一种新的端到端学习范式，为下一代计算病理学模型提供了一个有前景的方向。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | WSI 分析普遍采用先离线提特征、再训 MIL 聚合器的两阶段流程
现有做法 | 用预训练 ViT 对每个 tile 批量提特征，再以切片级标签训练 MIL 模型
关键缺口 | 冻结的 tile 编码器缺少原图感受野，也得不到任务无关的 WSI 表征
核心矛盾 | 端到端模型理想但需要从零训练，训练成本与计算复杂度都很高
本文切口 | E2E-ViT 不增加参数，把已有 patch 预训练 ViT 转换为端到端 WSI 模型
```

**图意说明**：这条链从两阶段流程的冻结编码器缺陷出发，点出端到端训练的成本难题，引出复用 patch 预训练权重再改造结构的思路。

### 论文框架图

```pipeline
模型输入 | 从 WSI 组织区域裁出的 patch 序列
输入重组 | 把 patch 图像 token 重新组织并批量送入 ViT，压缩超长序列
编码改造 | 用预训练 ViT 主干配合相对位置编码，生成带切片上下文的特征
联合训练 | 以切片级标签驱动生存预测，误差从生存头反传到图像编码器
最终输出 | 得到端到端预训练的 WSI 表征与患者生存风险预测
```

**图意说明**：patch 像素先经序列重组与压缩进入 Transformer 主干，再通过生存任务联合训练，使视觉编码器也能随任务更新。

## 论文 Pipeline 原图

![E2E-ViT 论文框架图](/papers/pathology/23-e2e-vit-pipeline.png)

> **原文图注**：Figure 2 原图（论文框架图，从 CVPR 2026 官方 PDF 渲染提取）。

*图源：CVF 官方 PDF（CVPR 2026）。原图直接取自论文，未重绘、未描摹。*

## 0. 零基础导读：先读这一节

> 这一节只讲直觉，不要求你懂公式。后面的章节用于深入和复现；第一次阅读时，看完本节和第 1 节就可以先停。

### 0.1 把它想成什么？

传统流程先让翻译员把所有图片翻译成固定笔记，再让老师判题；E2E-ViT 让翻译员和判题老师一起学习，错误可以一路反馈到最初看图阶段。

### 0.2 它为什么出现？

两阶段 MIL 会冻结 patch encoder，使它无法根据具体生存任务调整；直接端到端处理全部像素又超出显存。

### 0.3 它到底怎么做？

1. 从 WSI 中准备组织 patch。
2. 重新组织 patch 的图像 token，并压缩超长序列。
3. 把预训练 ViT 改造成能处理整张切片上下文的模型。
4. 从像素到生存头联合反向传播。

### 0.4 先认清这些词

- **端到端**：最终任务误差可以一直更新到最前面的图像 encoder。
- **预提取特征**：提前算好且训练下游时通常不再变化的向量。
- **token 压缩**：减少送入长序列模型的信息单元数量。
- **相对位置编码**：告诉模型两个 patch 彼此相隔多远。

### 0.5 输入和输出

输入仍是裁好的 WSI patch 像素；输出是患者生存风险。

### 0.6 最容易误解的地方

这里的“端到端”不是直接读取原始 SVS 文件；仍依赖组织检测、切块和采样。

**现在只记住一句话：E2E-ViT = 让 patch 看图器也参与任务学习，而不是永远冻结。**

## 1. 三分钟摘要与推荐理由

传统 WSI 流程先离线提取每个 tile 的特征，再训练 MIL 聚合器，视觉 encoder 无法随任务更新。E2E-ViT 重新组织图像输入、压缩 token 序列并加入相对位置编码，把已有 patch-level ViT 权重直接转换为能处理整张组织区域的模型，不增加额外参数。

论文在 5 个生存队列上把 ViT-Small、CONCH、H0-mini 转换后，与两阶段 MIL 和 slide foundation model 比较，结果支持这种转换具有竞争力。

## 2. 问题及研究位置

输入仍由预裁剪 patch 组成，而不是直接解码原始 SVS；“端到端”指 patch 像素到 WSI 任务输出可联合反向传播。监督单位是患者级生存结局。

## 3. 核心方法和数据流

```text
WSI tissue patches → 重新拼接/批量输入 ViT patch embedding
→ 序列压缩 → Transformer backbone + 相对位置编码
→ slide feature → 生存头 → 风险
```

核心假设是预训练 ViT 对更长序列具有可外推性；不同癌种所需保留的 token 比例可能不同。

## 4. 实验、数据集与指标

五个队列来自 CPTAC 与 MBC：CCRCC 218、HNSC 243，并包括 LUAD、PDAC 与转移性乳腺癌。用 C-index 比较 7 个 MIL 方法与多种 SFM；实验在单张 A100 80GB 上完成。

## 5. 官方代码仓库审计

- 评级：**B+**。Apache-2.0；结构小而清楚，包含模型、训练、数据 JSON 和 CONCH 权重提取。
- 关键文件：`e2e_vit.py`、`train.py`、`extract_conch_visual.py`、`run.sh`、`data_jsons/*.json`。
- README 明确要求预先裁好 224×224 patch，并用文件名保存坐标。

## 6. 环境、显存与数据

依赖 PyTorch、torchvision、timm、scikit-survival、Pillow、TensorBoard。单 A100 80GB 是论文设定；更小显存可降低序列长度，但会改变有效感受野与结果。

## 7. 建议复现路径

1. **最小测试**：用 `example_dataset.json` 和少量 patch 完成前向、损失与 checkpoint 保存。
2. **标准实验**：选 CPTAC-CCRCC，固定患者级 split 和 token 比例，复现一项 C-index。
3. **扩展实验**：按组织面积自适应压缩率，并与冻结 encoder 的计算/精度前沿比较。

## 8. 建议代码阅读顺序

`README.md` → `data_jsons/example_dataset.json` → `e2e_vit.py` → `train.py` → `run.sh` → `extract_conch_visual.py`。

## 9. 可借鉴思想

复用 patch 预训练权重而非从头训练 WSI 模型；用结构转换打通 end-to-end；同时报告不同模型规模。

## 10. 局限、风险与课题切入点

仍依赖预裁 patch；A100 80GB 限制可及性；仅生存任务与有限队列，尚不能证明任务无关的通用 slide 表征。可研究多尺度、低显存后训练和视觉语言版本。

## 11. 前后关联

与 [HIPT](04-hipt.md) 的层级结构和 [MambaMIL](14-mambamil.md) 的长序列方案形成三种不同路线。

## 12. 链接

- [CVF 论文页](https://openaccess.thecvf.com/content/CVPR2026/html/Li_Turning_Pre-Trained_Vision_Transformers_into_End-to-End_Histopathology_Whole_Slide_Image_CVPR_2026_paper.html)
- [官方代码](https://github.com/WonderLandxD/E2E-ViT)
