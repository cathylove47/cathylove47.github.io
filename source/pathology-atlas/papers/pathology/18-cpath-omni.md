# 18｜CPath-Omni：一个模型同时处理 patch 与整张 WSI

**论文**：CPath-Omni: A Unified Multimodal Foundation Model for Patch and Whole Slide Image Analysis in Computational Pathology，CVPR 2025  
**定位**：15B 病理多模态基础模型、patch/WSI 统一、CPath-CLIP  
**老师推荐线**：通用病理视觉语言模型

**精读核验**：CVPR 2025 正式论文、补充材料、官方模型仓库已核验（2026-09-02）。

## 原文摘要

> The emergence of large multimodal models (LMMs) has brought significant advancements to pathology. Previous research has primarily focused on separately training patch-level and whole-slide image (WSI)-level models, limiting the integration of learned knowledge across patches and WSIs, and resulting in redundant models. In this work, we introduce CPath-Omni, the first 15-billion-parameter LMM designed to unify both patch and WSI level image analysis, consolidating a variety of tasks at both levels, including classification, visual question answering, captioning, and visual referring prompting. Extensive experiments demonstrate that CPath-Omni achieves state-of-the-art (SOTA) performance across seven diverse tasks on 39 out of 42 datasets, outperforming or matching task-specific models trained for individual tasks. Additionally, we develop a specialized pathology CLIP-based visual processor for CPath-Omni, CPath-CLIP, which, for the first time, integrates different vision models and incorporates a large language model as a text encoder to build a more powerful CLIP model, which achieves SOTA performance on nine zero-shot and four few-shot datasets. Our findings highlight CPath-Omni's ability to unify diverse pathology tasks, demonstrating its potential to streamline and advance the field of foundation model in pathology.

*来源：arXiv:2412.12077（https://arxiv.org/abs/2412.12077）。逐字原文，未改写、未压缩。*

## 中文摘要

> 大型多模态模型（LMMs）的出现为病理学带来了显著进展。此前的研究主要集中于分别训练 patch 级与全切片图像（WSI）级模型，限制了所学知识在 patch 与 WSIs 之间的整合，并导致模型冗余。在这项工作中，我们提出 CPath-Omni，首个 150 亿参数的 LMM，旨在统一 patch 与 WSI 两个层面的图像分析，整合这两个层面上的多种任务，包括分类、视觉问答、描述生成与视觉指代提示。大量实验表明，CPath-Omni 在 42 个数据集中的 39 个上、跨 7 类不同任务取得了 state-of-the-art（SOTA）表现，优于或匹配为单个任务训练的任务专用模型。此外，我们为 CPath-Omni 开发了一个专门的基于 CLIP 的病理视觉处理器 CPath-CLIP，它首次整合了不同的视觉模型，并引入大型语言模型作为文本 encoder，从而构建出更强大的 CLIP 模型，该模型在 9 个零样本与 4 个 few-shot 数据集上取得了 SOTA 表现。我们的发现凸显了 CPath-Omni 统一多样病理任务的能力，展示了其在简化并推进病理学基础模型领域方面的潜力。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 病理多模态大模型快速发展，但此前工作多把图块级与全切片级模型分开训练
现有做法 | 分开训练限制了两级知识的整合，还造成模型与参数的重复建设
关键缺口 | 缺少一个同时覆盖图块与全切片、整合分类问答描述等多种任务的统一模型
本文入口 | 提出 15B 参数的 CPath-Omni，并配套统一的病理视觉处理器 CPath-CLIP
```

**图意说明**：这条链从「两级模型割裂」推出统一模型的必要性，再由 CPath-Omni 与 CPath-CLIP 同时解决模型冗余与视觉表示问题。

### 论文框架图

```pipeline
输入 | 图块或全切片图像，加上文字指令（分类、问答、描述、视觉指代等）
视觉处理器 | 组合多种视觉编码器与 LLM 文本编码器构建 CPath-CLIP，完成病理图文对齐
统一模型 | 图块或切片的视觉 token 经投影器送入 15B 多模态大模型
三阶段训练 | 图文对齐预训练，再做图块多任务指令微调与 WSI 指令微调
输出 | 类别、描述、回答或指代区域，覆盖图块级与切片级任务
```

**图意说明**：视觉处理器先统一视觉与文本表示，统一大模型再按由浅入深的三阶段训练承接多粒度任务，最终同一套参数输出各类病理结果。

**原图图注中译**：图 2：CPath-Omni 两个关键视觉组件的概览：图块级模型 CPath-CLIP，以及 WSI 模型 SlideParser。

## 论文 Pipeline 原图

![CPath-Omni 论文框架图](/papers/pathology/18-cpath-omni-pipeline.png)

> **原文图注**：Figure 2 : Overview of two key vision components of CPath-Omni: the patch-level model, CPath-CLIP, and the WSI model, SlideParser.

*图源：https://arxiv.org/html/2412.12077v1。原图直接取自论文，未重绘、未描摹。*

## 0. 零基础导读：先读这一节

> 这一节只讲直觉，不要求你懂公式。后面的章节用于深入和复现；第一次阅读时，看完本节和第 1 节就可以先停。

### 0.1 把它想成什么？

过去常请两个学生：一个只看局部 patch，一个只看整张 WSI。CPath-Omni 想训练一个学生，同时完成局部分类、整图问答和文字描述。

### 0.2 它为什么出现？

patch 模型与 WSI 模型割裂，能力和数据难共享；统一模型则要同时处理不同分辨率、任务和监督来源。

### 0.3 它到底怎么做？

1. 先训练病理图文视觉处理器 CPath-CLIP。
2. 用大量 patch 指令学习局部分类、描述和问答。
3. 再用 WSI 级指令把能力迁移到整张切片。
4. 通过同一个大模型完成多种 patch 与 WSI 任务。

### 0.4 先认清这些词

- **基础模型**：在大规模多任务数据上预训练、可迁移到多种任务的模型。
- **多模态**：联合处理图像和文字。
- **指令数据**：由任务要求、输入和答案组成的训练样例。
- **统一模型**：用同一套主要参数服务多种粒度和任务。

### 0.5 输入和输出

输入可以是 patch 或 WSI，加上文字指令；输出可以是类别、描述、回答或指代区域。

### 0.6 最容易误解的地方

任务多、数据多会增加能力，也会让训练数据重叠和评测污染更难审计。

**现在只记住一句话：CPath-Omni = 用一个病理多模态大模型同时处理局部和整张切片。**

## 1. 三分钟摘要与推荐理由

CPath-Omni 想消除“patch 模型一套、WSI 模型另一套”的割裂。它用同一 15B 大模型处理分类、VQA、caption 和视觉指代，同时提出 CPath-CLIP 作为视觉处理器。论文报告在 7 类任务、42 个数据集中的 39 个达到或匹配当时最佳。

真正值得读的是三阶段训练：先做大规模图文对齐，再用 351,871 条 patch 指令覆盖 21 个数据集，最后用规模较小但经病理医生修订的 WSI 指令把能力迁移到切片级。

## 2. 问题及研究位置

训练单位混合了 patch—文本和 WSI—文本。统一模型减少重复参数，但也带来数据源、任务权重和评测污染更难追踪的问题。

## 3. 核心方法和数据流

```text
多种视觉 encoder + LLM 文本 encoder → CPath-CLIP
patch / WSI 视觉 token → projector → 15B LMM
图文对齐 → patch 多任务指令微调 → WSI 指令微调
```

## 4. 实验、数据集与指标

视觉处理器在 9 个零样本与 4 个 few-shot 数据集上评价；统一模型覆盖 32 个 patch 子集及 10 个 WSI 数据集。论文比较专用模型、病理基础模型与 GPT-4o，但不同模型能访问的训练数据并不完全对等。

## 5. 官方代码仓库审计

- 评级：**B**。仓库已提供 CPath-CLIP 重建与多个零样本评测脚本，但 CPath-Omni 完整训练流水线不如论文描述完整。
- 可核验文件：`cpath_clip/reconstruct_cpath_clip.py`、`clip_acc_camelyon.py`、`clip_acc_BACH.py`、`src/open_clip/model.py`。
- 模型文件体积大；仓库内包含 Qwen 文本 encoder 配置与分片索引。

## 6. 环境、显存与数据

15B 模型的完整训练显然不是普通单卡任务。分析判断：优先复现 CPath-CLIP 的一个零样本数据集，再用公开 checkpoint 做推理；完整三阶段训练需多卡高显存和严格数据许可审查。

## 7. 建议复现路径

1. **最小测试**：重建 CPath-CLIP，在一个小型分类集输出类别相似度。
2. **标准实验**：复现 Camelyon 或 BACH 零样本准确率，并冻结 prompt 模板。
3. **扩展实验**：做 patch/WSI 联合训练的任务冲突分析，判断统一是否带来负迁移。

## 8. 建议代码阅读顺序

`README.md` → `cpath_clip/reconstruct_cpath_clip.py` → `cpath_clip/src/open_clip/factory.py` → `model.py` → 一个 `clip_acc_*.py` 评测脚本。

## 9. 可借鉴思想

共享 patch 与 WSI 知识；把语言模型用于文本 encoder；把多任务能力放在同一模型中进行系统评价。

## 10. 局限、风险与课题切入点

39/42 的胜出数量掩盖了任务难度差异；训练集来源多，需排查与测试集重叠；生成式答案缺少临床错误分级。可做数据谱系审计、负迁移分析和外部医院盲测。

## 11. 前后关联

与 [SlideChat](16-slidechat.md) 同属 WSI 助手；SlideChat 的结构更清楚，CPath-Omni 的重点是 patch—WSI 统一。

## 12. 链接

- [CVF 论文页](https://openaccess.thecvf.com/content/CVPR2025/html/Sun_CPath-Omni_A_Unified_Multimodal_Foundation_Model_for_Patch_and_Whole_CVPR_2025_paper.html)
- [官方代码与模型](https://github.com/PathFoundation/CPath-Omni)
