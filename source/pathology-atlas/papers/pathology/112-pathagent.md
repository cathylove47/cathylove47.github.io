# 112｜PathAgent：零训练的大模型迭代缩放看片框架（AdaptivePath 同团队前作）

**论文**：PathAgent: Toward Interpretable Analysis of Whole-slide Pathology Images via Large Language Model-based Agentic Reasoning  
**作者**：Jingyun Chen、Linghan Cai、Zhikang Wang、Yi Huang、Songhan Jiang、Shenjin Huang、Hongpeng Wang、Yongbing Zhang  
**发表**：ECCV 2026（arXiv:2511.17052v1，2025-11-21 首发）  
**定位**：零训练（training-free）WSI Agent 框架。将看片拆成 Navigator（迭代定位微区域）、Perceptor（提取形态视觉线索）与 Executor（维护演化中的自然语言证据轨迹与自我修正），形成完全可追溯的显式 CoT。  
**核验**：2026-12-19 核对 arXiv 官方 API 元数据与 GitHub 仓库（`G14nTDo4/PathAgent`，58 stars，标明 ECCV 2026 录用，最近更新 2026-12-15）；基于摘要与仓库信息整理，未读全文、未运行代码。

## 原文摘要

> Analyzing whole-slide images (WSIs) requires an iterative, evidence-driven reasoning process that parallels how pathologists dynamically zoom, refocus, and self-correct while collecting the evidence. However, existing computational pipelines often lack this explicit reasoning trajectory, resulting in inherently opaque and unjustifiable predictions. To bridge this gap, we present PathAgent, a training-free, large language model (LLM)-based agent framework that emulates the reflective, stepwise analytical approach of human experts. PathAgent can autonomously explore WSI, iteratively and precisely locating significant micro-regions using the Navigator module, extracting morphology visual cues using the Perceptor, and integrating these findings into the continuously evolving natural language trajectories in the Executor. The entire sequence of observations and decisions forms an explicit chain-of-thought, yielding fully interpretable predictions. Evaluated across five challenging datasets, PathAgent exhibits strong zero-shot generalization, surpassing task-specific baselines in both open-ended and constrained visual question-answering tasks. Moreover, a collaborative evaluation with human pathologists confirms PathAgent's promise as a transparent and clinically grounded diagnostic assistant.

*来源：arXiv:2511.17052v1 官方摘要，逐字未删改。*

## 中文摘要

> 分析全视野数字病理切片（WSI）需要迭代式、证据驱动的推理过程，类似于病理医生在收集证据时动态缩放、重新聚焦并自我纠正。然而现有计算流水线往往缺少这种显式推理轨迹，导致预测过程不透明且难以核验。为此，本文提出零训练（training-free）的基于大语言模型的智能体框架 PathAgent，模拟人类专家反思式、分步骤的分析方式。PathAgent 能够自主探索 WSI：利用 Navigator 模块迭代并精准定位关键微区域，利用 Perceptor 提取形态学视觉线索，并在 Executor 中将这些发现整合进持续演化的自然语言轨迹中。整条观察与决策序列构成显式思维链，给出完全可解释的预测。在五个具挑战性的数据集上，PathAgent 展现出强劲的零样本泛化能力，在开放式与受限式 VQA 任务中超越任务专用基线，并在与病理医生的协同评估中验证了其作为透明临床辅助工具的潜力。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 全视野病理切片分析需要像病理医生一样反复缩放、聚焦并修正证据
现有做法 | 现有计算流水线多为一次性预测，缺少显式的中间推理轨迹
关键缺口 | 观察与决策过程不透明，预测结果难以核验和追溯
核心矛盾 | 大模型看片需要动态多步探索，但现有流程无法记录并利用这些中间证据
本文切口 | 提出零训练的 PathAgent，用 Navigator、Perceptor 与 Executor 闭环模拟反思式看片
```

**图意说明**：这条链从 WSI 分析对动态推理的需求出发，指出现有流水线不可解释的问题，引出 PathAgent 的零训练闭环设计。读图时注意每个模块都对应病理医生看片的一个动作。

### 论文框架图

```pipeline
输入 | 全视野数字病理切片 WSI 与待回答的临床/形态问题
Navigator | 自主探索切片并迭代精准定位关键微区域，实现动态缩放
Perceptor | 从定位到的微区域中提取形态学视觉线索
Executor | 把发现整合进持续演化的自然语言证据轨迹，并据此自我修正
输出 | 显式思维链与可完全解释的预测，用于开放式/受限式 VQA
```

**图意说明**：输入 WSI 后，Navigator 负责找区域、Perceptor 负责看细节、Executor 负责记录证据并修正判断，循环往复直到形成显式推理轨迹。输出因此不仅是一个答案，也是可逐条核验的证据链。

## 在 WSI Agent 演进线中的位置

把同一研究团队（Yongbing Zhang / Lequan Yu 组）的三篇连续工作连起来看，WSI Agent 的技术路线一目了然：

1. **本文 `PathAgent`（ECCV 2026）**：**零训练工作流**——用现成模型把 `Navigator → Perceptor → Executor` 闭环跑通，证明显式动态缩放与轨迹化 CoT 有效；
2. **后续 [AdaptivePath](104-adaptivepath.md)（arXiv 2026-08）**：发现启发式/零训练导航不够稳，于是把 **Navigator 抽出来用 PPO 强化学习专门训练**，下游继续零样本接现成 VLM/LLM 审议；
3. **最新 [WholeSight](114-wholesight.md)（arXiv 2026-12）**：进一步打通导航与推理的割裂，用**单一多模态 Agent 在交互 WSI 环境里通过 SFT + 在线 RL 联合学习看片与推理**。

## 实战价值

- **最快零训练基线**：无需训任何 Navigator 权重，可直接用你服务器上现成的 `Qwen3-VL-8B` / `HuatuoGPT-Vision-2-8B` 在公开 WSI 上先跑出“零训练动态缩放”基线，再对比加 PPO 导航或加工具后的增益。

## 链接

- 论文：<https://arxiv.org/abs/2511.17052>
- 代码：<https://github.com/G14nTDo4/PathAgent>
