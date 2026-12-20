# 111｜Patho-R1：用三阶段领域预训练与 GRPO/DCSPO 打造的病理多模态推理模型

**论文**：Patho-R1: A Multimodal Reinforcement Learning-Based Pathology Expert Reasoner  
**作者**：Wenchuan Zhang、Penghao Zhang、Jingru Guo、Tao Cheng、Jie Chen、Shuwan Zhang、Zhang Zhang、Yuhao Yi、Hong Bu  
**发表**：AAAI 2026（arXiv:2505.11404v3，2025-05-16 首发）  
**定位**：开源病理多模态 RL 推理底座。通过“350 万图文续训 → 50 万高质量思维链 SFT → GRPO / DCSPO 强化学习”三阶段流程，把病理教科书与专家诊断范式注入 VLM，并同步推出 Patho-CLIP。  
**核验**：2026-12-19 核对 arXiv 官方 API 元数据与 GitHub 仓库（`Wenchuan-Zhang/Patho-R1`，112 stars，标明 AAAI-2026 录用）；基于摘要与仓库信息整理，未读全文、未跑训练。

## 原文摘要

> Recent advances in vision language models (VLMs) have enabled broad progress in the general medical field. However, pathology still remains a more challenging subdomain, with current pathology specific VLMs exhibiting limitations in both diagnostic accuracy and reasoning plausibility. Such shortcomings are largely attributable to the nature of current pathology datasets, which are primarily composed of image description pairs that lack the depth and structured diagnostic paradigms employed by real world pathologists. In this study, we leverage pathology textbooks and real world pathology experts to construct high-quality, reasoning-oriented datasets. Building on this, we introduce Patho-R1, a multimodal RL-based pathology Reasoner, trained through a three-stage pipeline: (1) continued pretraining on 3.5 million image-text pairs for knowledge infusion; (2) supervised fine-tuning on 500k high-quality Chain-of-Thought samples for reasoning incentivizing; (3) reinforcement learning using Group Relative Policy Optimization and Decoupled Clip and Dynamic sAmpling Policy Optimization strategies for multimodal reasoning quality refinement. To further assess the alignment quality of our dataset, we propose Patho-CLIP, trained on the same figure-caption corpus used for continued pretraining. Comprehensive experimental results demonstrate that both Patho-CLIP and Patho-R1 achieve robust performance across a wide range of pathology-related tasks, including zero-shot classification, cross-modal retrieval, Visual Question Answering, and Multiple Choice Question. Our project is available at the Patho-R1 repository: https://github.com/Wenchuan-Zhang/Patho-R1.

*来源：arXiv:2505.11404v3 官方摘要，逐字未删改。*

## 中文摘要

> 视觉语言模型（VLM）的近期进展推动了通用医学领域的广泛进步，但病理学仍是一个更具挑战性的子领域，现有病理专用 VLM 在诊断准确率与推理合理性上均存在局限。这些不足很大程度上源于现有病理数据集主要停留在图像—描述配对层面，缺乏真实病理医生使用的深度与结构化诊断范式。本研究依托病理教科书与真实病理专家构建高质量、面向推理的数据集，并提出基于多模态强化学习的病理专家推理模型 Patho-R1，采用三阶段训练流程：（1）在 350 万对图文上进行持续预训练以注入知识；（2）在 50 万条高质量思维链（CoT）样本上进行监督微调以激发推理；（3）使用 GRPO 与解耦裁剪及动态采样策略优化（DCSPO）强化学习进一步打磨多模态推理质量。为评估数据对齐质量，作者还在同一批图文语料上训练了 Patho-CLIP。实验表明 Patho-CLIP 与 Patho-R1 在零样本分类、跨模态检索、视觉问答与多项选择等任务上均表现出稳健性能。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 通用医学视觉语言模型进步明显，但病理诊断准确率与推理合理性仍不足
现有做法 | 现有病理数据集多为图像—描述配对，缺少结构化诊断范式
关键缺口 | 训练数据停留在描述层面，模型难以学到病理医生的深度思维链
核心矛盾 | 提升推理需要高质量结构化数据，而这类数据极为稀缺
本文切口 | 依托病理教科书与专家构建推理数据集，并提出三阶段训练的 Patho-R1
```

**图意说明**：这条链指出病理 VLM 的瓶颈不在模型结构而在数据形态，因此 Patho-R1 从数据构建入手，再用持续预训练、思维链微调与强化学习逐层注入知识并打磨推理。

### 论文框架图

```pipeline
输入 | 病理图像—文本语料，以及教科书与专家整理的高质量思维链数据
阶段一：持续预训练 | 在 350 万对图文上继续预训练，向视觉语言模型注入病理知识
阶段二：思维链微调 | 用 50 万条高质量 CoT 样本做监督微调，激发结构化推理
阶段三：强化学习 | 使用 GRPO 与 DCSPO 进一步优化多模态推理质量
输出 | Patho-R1 病理推理模型，以及用于数据对齐评估的 Patho-CLIP
```

**图意说明**：数据流按「先灌知识、再教推理、最后强化质量」串起三阶段；Patho-CLIP 使用同一批图文语料训练，用来检验数据对齐质量。

## 为什么值得放进 WSI Agent 路线

1. **填补“推理底座”这一格**：很多 WSI Agent（如 `AdaptivePath`、`PathAgent`）的局部看图 Interpreter 或审议器直接插通用 VLM（Qwen2.5-VL / Qwen3-VL）。`Patho-R1` 是少数**完整开源且经 AAAI 2026 录用、专门用 GRPO/DCSPO 做过病理思维链 RL 强化**的病理 VLM，可以直接作为 WSI Agent 的局部形态推理大脑来替换通用 VLM 做对照。
2. **数据构建范式清晰**：把“描述式图文”升级为“教科书 + 专家结构化思维链”，再用 GRPO / DCSPO 提升推理合理性，是当前医学多模态 RL 的标准三段式配方。

## 实战与论文切入点

- **即插即用对照**：在 `AdaptivePath` 或 `PathAgent` 的 `Interpreter` 位置，把通用 `Qwen2.5-VL` 替换成 `Patho-R1`，直接评测是否能降低形态学描述幻觉、提升最终 WSI VQA 准确率。
- **配合 `CleanSlide` 检验**：验证经过 500K CoT + GRPO 训练的 `Patho-R1` 在“去图 / 替换随机 ROI”的反事实测试下，是否真的比通用 VLM 更依赖图像证据。

## 链接

- 论文：<https://arxiv.org/abs/2505.11404>
- 代码：<https://github.com/Wenchuan-Zhang/Patho-R1>
