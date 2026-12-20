# 51｜Flexibility Trap：扩散语言模型的「任意顺序」反而缩小推理空间，JustGRPO 用固定左到右顺序做 RL

**论文**：The Flexibility Trap: Rethinking the Value of Arbitrary Order in Diffusion Language Models，Zanlin Ni、Shenzhi Wang、Yang Yue、Tianyu Yu、Weilin Zhao、Yeguo Hua、Tianyi Chen、Jun Song、Cheng Yu、Bo Zheng、Gao Huang；ICML 2026 Outstanding Paper Award；arXiv `2601.15165`（2026-01-21，v4 于 2026-06-08）
**定位**：离散/语言扩散的后训练研究。发现 dLLM 在数学、代码等通用推理上会利用任意顺序「绕开」高不确定性的分叉 token，导致解空间覆盖过早塌缩；提出 JustGRPO：RL rollout 里放弃任意顺序、直接用标准 GRPO，推理时仍保留并行解码
**核验**：2026-12-02 核对 ICML 2026 官方奖项公告（Outstanding Paper 之一，含评审委员会评语）、arXiv 摘要页（作者、日期、代码链接）；读了论文引言与图 1–2 的说明。代码 `LeapLabTHU/JustGRPO` 返回 200。表格数字未逐项核对，GSM8K 89.1% 取自摘要。

## 原文摘要

> Diffusion Large Language Models (dLLMs) break the rigid left-to-right constraint of traditional LLMs, enabling token generation in arbitrary orders. Intuitively, this flexibility implies a solution space that strictly supersets the fixed autoregressive trajectory, theoretically unlocking superior reasoning potential. However, in this paper, we find that for general reasoning tasks (e.g., mathematics and coding), arbitrary order generation may in fact limit the reasoning potential of dLLMs. We observe that dLLMs tend to exploit this order flexibility to bypass high-uncertainty tokens that are crucial for exploration, which can lead to a premature collapse of solution coverage. This observation motivates a rethink of RL approaches for dLLMs, where considerable complexities, such as handling combinatorial trajectories and intractable likelihoods, are often devoted to preserving this flexibility. We show that effective reasoning can be elicited by simply forgoing arbitrary order and applying standard Group Relative Policy Optimization (GRPO) instead. Our approach, JustGRPO, is minimalist yet surprisingly effective (e.g., 89.1% accuracy on GSM8K) while fully retaining the parallel decoding ability of dLLMs.

## 中文摘要

> 扩散大语言模型（dLLM）打破了传统 LLM 严格的从左到右约束，可以按任意顺序生成 token。直觉上，这种灵活性意味着解空间严格包含固定的自回归轨迹，理论上能释放更强的推理潜力。然而本文发现，在通用推理任务（如数学和代码）上，任意顺序生成反而可能限制 dLLM 的推理潜力。我们观察到，dLLM 倾向于利用顺序灵活性绕开对探索至关重要的高不确定性 token，导致解的覆盖过早塌缩。这一观察促使我们重新思考 dLLM 的 RL 方法：现有方法常常投入大量复杂设计（如处理组合式轨迹与不可解的似然）来保留这种灵活性。我们表明，只要放弃任意顺序、直接使用标准的组相对策略优化（GRPO），就能有效激发推理能力。我们的方法 JustGRPO 极简却出奇有效（例如 GSM8K 达 89.1%），同时完全保留 dLLM 的并行解码能力。

*译文逐句对译，未增删。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 扩散大语言模型打破从左到右约束，可按任意顺序生成 token
现有做法 | 直觉认为任意顺序扩大了解空间，RL 方法也投入复杂设计保留这种灵活性
关键缺口 | 在数学与代码等推理任务上，任意顺序反而容易绕开高不确定性分叉 token
核心矛盾 | 顺序越自由，模型越倾向逃避关键决策，导致解的覆盖过早塌缩
本文切口 | JustGRPO 在 RL rollout 中固定从左到右顺序，并直接使用标准 GRPO
```

**图意说明**：这条链挑战「任意顺序必然更好」的直觉，指出灵活性会被用于绕开高熵决策，因此后训练可以直接放弃任意顺序。

### 论文框架图

```pipeline
模型输入 | 扩散大语言模型、推理任务 prompt 与奖励信号
采样 rollout | 在强化学习采样阶段放弃任意顺序，固定从左到右生成
组内比较 | 对同一问题采样多条回答并计算组内相对优势
策略优化 | 直接使用标准 GRPO 更新模型，不对组合式轨迹做复杂处理
推理阶段 | 策略更新后仍保留扩散模型的并行解码能力
最终输出 | 推理能力提升的扩散语言模型，例如 GSM8K 达到 89.1%
```

**图意说明**：只有训练时的 rollout 被固定为左到右顺序，模型仍保留并行解码；标准 GRPO 直接在这个顺序上做组内比较与优化。

## 为什么入选趋势线

1. **ICML 2026 Outstanding Paper**，评委会指出它挑战了该领域的主流假设：任意顺序常被当作 dLLM 更快的主要卖点，论文证明在推理任务上它让模型避开「Therefore / Since」这类决定分支的高熵 token（论文称为熵退化 entropy degradation），用 Pass@k 衡量，限制为 AR 顺序反而解空间更大。
2. **后训练为什么要换采样顺序**：与 Flow-GRPO（18）、DiffusionNFT（19）一脉：连续扩散的 RL 难点是「似然不可算」，离散扩散多了「轨迹组合爆炸」；JustGRPO 说明很多复杂度来自对灵活性的执念。
3. **与 LLaDA（20）衔接**：LLaDA 把掩码扩散推到 8B 规模，这篇工作回答「能不能用 RL 把它训到推理」，并给出反直觉答案。

**本页判断**：结论限于 LLaDA-Instruct 等 dLLM 与数学/代码任务；对数独、斑马谜题这类受益于非顺序生成的任务，论文引言承认已有工作证明非顺序更好，所以它不是「任意顺序一般无用」，而是「通用推理上不应以它为 RL 的默认」。

## 可以想的 idea

1. **（本页判断）医学报告/病理报告生成的 dLLM**：报告有强结构（部位、所见、诊断），任意顺序可能让模型先填容易的部分、绕开诊断结论这一高熵决策。可测在病理报告上哪种顺序的 Pass@k 覆盖更高，并加入临床事实一致性作为奖励。
2. **（本页判断）连续扩散里的对应物**：图像扩散采样步序是固定的，但「先去噪哪些区域」在掩码式/分块式生成里是可选的；可以检验在 MRI 区域条件生成中，让模型避开困难区域（如病灶边缘）是否会造成同类的覆盖塌缩。

## 链接

- [ICML 2026 奖项公告](https://blog.icml.cc/2026/07/05/announcing-the-icml-2026-awards/)
- [ICML 2026 Oral 页面](https://icml.cc/virtual/2026/oral/71086)
- [arXiv 2601.15165](https://arxiv.org/abs/2601.15165)
- [项目页](https://nzl-thu.github.io/the-flexibility-trap)
- [官方代码 LeapLabTHU/JustGRPO](https://github.com/LeapLabTHU/JustGRPO)
