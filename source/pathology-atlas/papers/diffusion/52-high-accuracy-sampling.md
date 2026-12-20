# 52｜High-Accuracy Sampling：扩散采样的步数可以只随 1/δ 的对数增长

**论文**：High-accuracy sampling for diffusion models and log-concave distributions，Fan Chen、Sinho Chewi、Constantinos Daskalakis、Alexander Rakhlin；ICML 2026 Outstanding Paper Award；arXiv `2602.01338`（2026-02-01，v2 于 2026-04-27）
**定位**：扩散采样的复杂度理论：给定 Õ(δ) 精度的 L² 分数估计，用 polylog(1/δ) 步达到 δ 误差，相比此前多项式依赖 1/δ 的结果是指数级改进；复杂度 Õ(d⋆·polylog(1/δ))，d⋆ 为数据内在维度；并首次给出只用梯度、polylog(1/δ) 复杂度的一般对数凹分布采样器
**核验**：2026-12-02 核对 ICML 2026 官方奖项公告（Outstanding Paper 之一，含委员会对 FORS 元算法的说明）与 arXiv 摘要页（作者、日期）。本页只读了摘要与奖项评语，未读证明；无公开代码（理论工作）。

## 原文摘要

> We present algorithms for diffusion model sampling which obtain δ-error in polylog(1/δ) steps, given access to Õ(δ)-accurate score estimates in L². This is an exponential improvement over all previous results. Specifically, under minimal data assumptions, the complexity is Õ(d⋆ polylog(1/δ)) where d⋆ is the intrinsic dimension of the data. Further, under a non-uniform L-Lipschitz condition, the complexity reduces to Õ(L polylog(1/δ)). Our approach also yields the first polylog(1/δ) complexity sampler for general log-concave distributions using only gradient evaluations.

## 中文摘要

> 我们提出的扩散模型采样算法，在能获得 L² 意义下 Õ(δ) 精度的分数估计时，只需 polylog(1/δ) 步即可达到 δ 误差，这相对此前所有结果是指数级的改进。具体而言，在极少的数据假设下，复杂度为 Õ(d⋆ polylog(1/δ))，其中 d⋆ 为数据的内在维度；进一步，在非一致 L-Lipschitz 条件下，复杂度降为 Õ(L polylog(1/δ))。我们的方法还给出了首个仅用梯度评估、复杂度为 polylog(1/δ) 的一般对数凹分布采样器。

*译文逐句对译，未增删。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 扩散模型采样需要多步迭代，步数如何随目标精度增长是关键理论问题
现有做法 | 此前高精度采样复杂度对 $1/\delta$ 呈多项式依赖，且常需密度评估
关键缺口 | 在仅有分数（梯度）估计的设定下，缺少 polylog 步数的采样算法
核心矛盾 | 要在最小数据假设下用很少步数达到 $\delta$ 误差
本文切口 | 提出基于一阶拒绝采样 FORS 的元算法，给出 polylog(1/δ) 复杂度采样器
```

**图意说明**：这条链把问题定位在采样复杂度理论上：此前结果随精度要求多项式增长，本文用一阶查询模拟拒绝采样，把依赖压到对数级。

### 论文框架图

```pipeline
输入 | 数据分布假设与 L² 意义下 Õ(δ) 精度的分数估计
阶段一：FORS | 用一阶查询模拟拒绝采样，绕开高精度方法所需的密度评估
阶段二：扩散采样器 | 在最小数据假设下构造扩散采样算法，误差随步数 polylog(1/δ) 收敛
阶段三：对数凹扩展 | 在非一致 L-Lipschitz 条件下推广到一般对数凹分布，仅用梯度评估
输出 | δ 误差样本与复杂度界 Õ(d⋆ polylog(1/δ))
```

**图意说明**：方法核心是 FORS 元算法，它把拒绝采样所需密度查询换成梯度可做的一阶判断，再分别套进扩散模型与一般对数凹分布两个采样场景。

## 为什么入选趋势线

1. **回答「少步采样的极限在哪」**：从 DDIM（03）、一致性模型（10）到 MeanFlow（12）、Drifting（46）都是工程上压步数；这篇是理论上界：只用分数（梯度）评估，步数对精度要求只是对数级。ICML 评委会特别指出其关键构造是 FORS（first-order rejection sampling），用一阶查询模拟拒绝采样，绕开以往高精度方法所需的密度评估。
2. **把「内在维度」写进复杂度**：d⋆ 而非环境维度，与医学影像的低维流形直觉吻合（图像远低于像素数的自由度）。
3. **与推理期扩展互补**：GLASS Flows（47）、NTS（43）讨论「花多少算力换质量」，此文给出「达到给定精度至少要多少步」的理论参照。

**本页判断**：这是存在性/复杂度结果，并未给出可直接替代 DDIM/DPM-Solver 的实用采样器；它假设分数估计足够准（Õ(δ) 的 L² 误差），实际训练好的网络是否满足此精度是未解问题。

## 可以想的 idea

1. **（本页判断）把 FORS 式拒绝采样做成逆问题的后验校正**：MRI 重建里已有数据一致性项（似然已知），可以研究是否能把一阶拒绝采样作为「最后几步」的精修，在固定 NFE 下检验误差随步数是否更接近对数而非多项式衰减。
2. **（本页判断）估计医学图像的内在维度 d⋆**：把 d⋆ 作为数据集难度指标（不同对比度/解剖部位的 d⋆ 与所需采样步数的关系），解释为什么某些 MRI 任务少步就够。

## 链接

- [ICML 2026 奖项公告](https://blog.icml.cc/2026/07/05/announcing-the-icml-2026-awards/)
- [ICML 2026 Oral 页面](https://icml.cc/virtual/2026/oral/71132)
- [arXiv 2602.01338](https://arxiv.org/abs/2602.01338)
