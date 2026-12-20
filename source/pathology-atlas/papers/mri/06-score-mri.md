# Score-MRI

## 原文摘要

> Score-based diffusion models provide a powerful way to model images using the gradient of the data distribution. Leveraging the learned score function as a prior, here we introduce a way to sample data from a conditional distribution given the measurements, such that the model can be readily used for solving inverse problems in imaging, especially for accelerated MRI. In short, we train a continuous time-dependent score function with denoising score matching. Then, at the inference stage, we iterate between numerical SDE solver and data consistency projection step to achieve reconstruction. Our model requires magnitude images only for training, and yet is able to reconstruct complex-valued data, and even extends to parallel imaging. The proposed method is agnostic to sub-sampling patterns, and can be used with any sampling schemes. Also, due to its generative nature, our approach can quantify uncertainty, which is not possible with standard regression settings. On top of all the advantages, our method also has very strong performance, even beating the models trained with full supervision. With extensive experiments, we verify the superiority of our method in terms of quality and practicality.

*来源：arXiv:2110.05243（https://arxiv.org/abs/2110.05243）。逐字原文，未改写、未压缩。*

## 中文摘要

> 基于分数的扩散模型提供了一种利用数据分布梯度来对图像建模的强大方式。在这里，我们利用学习到的分数函数作为先验，引入一种从给定测量条件下的条件分布中采样数据的方式，使得该模型能够直接用于求解成像中的逆问题，尤其是加速 MRI。简而言之，我们使用去噪分数匹配训练一个连续的时间相关分数函数。随后，在推理阶段，我们在数值 SDE 求解器与数据一致性投影步骤之间迭代，以实现重建。我们的模型训练时仅需要幅度图像，却能够重建复数数据，甚至可以扩展到并行成像。所提方法对子采样模式不敏感，可与任意采样方案一起使用。此外，由于其生成式的本质，我们的方法能够量化不确定性，这是标准回归设定所无法做到的。除上述所有优点之外，我们的方法性能也非常强，甚至击败了以全监督方式训练的模型。通过大量实验，我们验证了该方法在质量与实用性方面的优越性。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 加速 MRI 需要从欠采样 k 空间重建图像，属于典型的病态逆问题
现有做法 | 监督重建模型依赖全采样训练数据，且常与特定采样模式绑定
关键缺口 | 换采样方案或解剖部位时模型泛化受限，也缺乏不确定性表达
核心矛盾 | 需要一种不依赖特定采样、只用幅度图训练的生成式先验
本文切口 | 用 score-based diffusion 学先验，推理时与数据一致性投影交替
```

**图意说明**：这条链把 Score-MRI 放在加速 MRI 逆问题的背景下，说明为何要用生成式先验取代绑定采样模式的监督模型。

### 论文框架图

```pipeline
输入数据 | 欠采样的 k 空间测量与采样掩码
先验训练 | 用去噪分数匹配训练连续时间相关的 score 函数，仅用幅度图像
反向 SDE | 从先验噪声出发，用数值 SDE 求解器做反向扩散更新
数据一致性 | 在步间做投影，使重建结果满足已观测的 k 空间测量
重建输出 | 迭代求解得到 MRI 重建图像，并可多次采样表达不确定性
```

**图意说明**：训练先学无条件 score 先验，推理时按「SDE 更新—测量投影」交替推进，因而能适配不同采样方案。

**原图图注中译**：图 1：所提方法概览。从先验分布采样的 $x_T$ 出发，通过 Score-POCS 采样求解反向 SDE 得到 $x_0$，在更新步与数据一致性步之间交替。

## 论文 Pipeline 原图

![Score-MRI 论文框架图](/papers/mri/06-score-mri-pipeline.png)

> **原文图注**：Fig. 1 : Overview of the proposed method. Starting from 𝒙 T {\bm{x}}_{T} , sampled from the prior distribution, 𝒙 0 {\bm{x}}_{0} is reached by solving the reverse SDE with Score-POCS sampling, alternating between the update step, and the data consistency step.

*图源：https://arxiv.org/html/2110.05243v1。原图直接取自论文，未重绘、未描摹。*

## 三分钟摘要与推荐理由

Score-MRI 用无条件 score-based diffusion model 学习 MRI 图像分布，在推理时把随机微分方程求解与 k-space 数据一致性交替。它代表“生成先验 + 测量约束”路线，并能产生样本来表达不确定性。

## 问题与研究位置

监督重建模型通常绑定训练采样模式。Score-MRI 希望只用幅度图训练先验，在推理时适配不同采样与多线圈测量。

## 核心方法和数据流

训练阶段用去噪 score matching 学习时间相关 score；推理从噪声出发，多次 predictor–corrector 更新，并在步间投影到满足观测的集合。

## 关键实验、数据集与指标

除了 PSNR/SSIM，应关注跨采样掩膜、跨解剖部位和不确定性展示。生成模型的单次结果可能波动，实验必须报告随机种子与重复采样统计。

## 官方代码仓库审计

`hyungjin-chung/score-MRI` 为官方 PyTorch 实现，Apache-2.0，提供安装脚本、模型权重、样例、单/多线圈和回顾性/前瞻性推理入口。核心采样在 `sampling.py`，但完整训练与 2000 步推理成本高。

## 资源与数据准备

先用仓库样例和预训练权重；默认 NCSN++ 较重，某些算子含 CUDA 扩展。完成一次重建即可验证流程，不宜一开始训练 score model。

## 建议复现路径

1. 用预训练权重跑单图回顾性重建。
2. 可视化采样时间上的数据一致性误差。
3. 改变 mask 与加速率测试泛化。
4. 多次采样计算像素/结构不确定性并检查校准。

## 建议代码阅读顺序

`inference_real.py` → `sampling.py` → `sde_lib.py` → `op` → `models` → `configs/ve`。

## 可迁移思想与博士切入点

关键机会是快速后验采样、可信不确定性、病灶保持与物理模型失配。也可研究把生成先验与展开网络结合，减少数百至数千步推理。

## 局限与复现风险

推理慢、随机性强；生成先验可能产生测量未充分约束的结构。幅度图训练到复数/多线圈推理的泛化需要谨慎验证。

## 与前后论文的关联

与 MoDL/VarNet 的确定性展开形成对照；建议读完 VarNet 再读本篇，以免把数据一致性当作普通后处理。

## 官方链接

- [论文](https://doi.org/10.1016/j.media.2022.102479)
- [代码与权重](https://github.com/hyungjin-chung/score-MRI)
