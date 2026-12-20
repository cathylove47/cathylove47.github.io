# 113｜PathFound：面向模糊诊断的主动取证三阶段病理 Agent

**论文**：PathFound: An Agentic Multimodal Model Activating Evidence-seeking Pathological Diagnosis  
**作者**：Shengyi Hua、Jianfeng Wu、Tianle Shen、Kangzhe Hu、Zhongzhen Huang、Shujuan Ni、Zhihong Zhang、Yuan Li、Zhe Wang、Xiaofan Zhang  
**发表**：arXiv:2512.23545（2025-12-29，录用状态未确认）  
**定位**：针对现有病理基础模型“单次静态前向、遇模糊病例不会复核”的缺陷，融合病理视觉基础模型、VLM 与 RL 推理模型，构建“初诊（initial diagnosis）→ 主动取证（evidence-seeking）→ 终判（final decision）”三阶段诊断闭环。  
**核验**：2026-12-19 核对 arXiv 官方 API 元数据与全文摘要；未读全文、未核实官方开源仓库。

## 原文摘要

> Recent pathological foundation models have substantially advanced visual representation learning and multimodal interaction. However, most models still rely on a static inference paradigm in which whole-slide images are processed once to produce predictions, without reassessment or targeted evidence acquisition under ambiguous diagnoses. This contrasts with clinical diagnostic workflows that refine hypotheses through repeated slide observations and further examination requests. We propose PathFound, an agentic multimodal model designed to support evidence-seeking inference in pathological diagnosis. PathFound integrates the power of pathological visual foundation models, vision-language models, and reasoning models trained with reinforcement learning to perform proactive information acquisition and diagnosis refinement by progressing through the initial diagnosis, evidence-seeking, and final decision stages. Across several large multimodal models, adopting this strategy consistently improves diagnostic accuracy, indicating the effectiveness of evidence-seeking workflows in computational pathology. Among these models, PathFound achieves state-of-the-art diagnostic performance across diverse clinical scenarios and demonstrates strong potential to discover subtle details, such as nuclear features and local invasions.

*来源：arXiv:2512.23545v1 官方摘要，逐字未删改。*

## 中文摘要

> 近期病理基础模型在视觉表征学习与多模态交互方面取得了显著进展。然而，大多数模型仍然依赖静态推理范式——对全视野切片只处理一次便直接给出预测，在面对模糊诊断时缺乏重新评估与定向证据获取。这与临床医生通过反复看片和申请进一步检查来修正假设的诊断流程截然不同。本文提出代理式多模态模型 PathFound，用于支持病理诊断中的证据搜寻推理。PathFound 融合病理视觉基础模型、视觉语言模型与强化学习训练的推理模型，沿“初诊 → 证据搜寻 → 最终决策”三个阶段主动获取信息并修正诊断。在多个大型多模态模型上采用该策略均持续提升了诊断准确率，证明了证据搜寻工作流在计算病理中的有效性。PathFound 在多种临床场景中取得领先性能，并展现出发现核特征与局部浸润等细微细节的潜力。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 病理基础模型已推动视觉表征学习和多模态交互
现有做法 | 多数模型对全视野切片只做一次静态前向并直接输出预测
关键缺口 | 面对模糊诊断时不会重新看片或定向补证，与临床复核流程脱节
核心矛盾 | 临床需要反复观察与进一步检查来修正假设，静态推理无法迭代更新
本文切口 | 用初诊、证据搜寻、终判三阶段 Agent 闭环实现主动取证诊断
```

**图意说明**：从静态一次前向与临床反复取证的差距出发，说明 PathFound 把诊断改写成会主动补证的多阶段闭环。

### 论文框架图

```pipeline
输入数据 | 全视野病理图像与临床诊断问题
初诊阶段 | 病理视觉基础模型与视觉语言模型给出初步判断和不确定线索
证据搜寻 | 推理模型针对模糊点选择观察区域、请求进一步检查并补充证据
终判阶段 | 整合初诊假设与新增证据，修正并输出最终诊断
训练方式 | 结合病理视觉基础模型、VLM 与强化学习训练推理模型
输出结果 | 可复核的诊断结论与主动取证轨迹
```

**图意说明**：数据从输入影像进入初诊，只有出现模糊时才触发证据搜寻，再由新增证据支持终判；训练侧用强化学习优化多阶段决策。

## 为什么值得读

1. **直击“静态一次前向”的临床硬伤**：和 [AdaptivePath](104-adaptivepath.md) 的离线导航不同，PathFound 强调的是**在“初诊模糊/不确定”时才触发针对性取证**，在临床叙事上与“简单片子快过、疑难片子深查、实在模糊退回复核”的逻辑高度一致。
2. **三件套融合思路**：明确把 **病理视觉 FM + VLM + RL 推理模型** 三种能力分工协同，与你刚精读的 `BAAI Cardiac Agent`（专家感知 + 编排核验）异曲同工。

## 可以延伸的切入点

- **把“进一步检查请求”具象成工具调用**：除了继续放大 H&E 看核特征和局部浸润，还可以把 `CellViT` 核定量统计、清晰度 QC 检查作为证据搜寻阶段的显式工具，并在证据不足或区域模糊时输出拒答/建议重扫。

## 链接

- 论文：<https://arxiv.org/abs/2512.23545>
