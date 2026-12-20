# 46｜Drifting：不再在推理时迭代，而是让「分布在训练中漂移」，原生一步生成

**论文**：Generative Modeling via Drifting，Mingyang Deng、He Li、Tianhong Li、Yilun Du、Kaiming He（MIT、Harvard）；arXiv `2602.04770`（2026-02-04 提交，v3 于 2026-11-24 修订）；NeurIPS 2026 Oral
**定位**：一个不属于扩散/流匹配的新生成范式：把「推到数据分布」这件事放在训练期完成——定义一个当生成分布 q 与数据分布 p 相等时为零的漂移场 V，用 stop-gradient 不动点损失让网络自己「追」自己被漂移后的输出，推理只需 1 次前向（1-NFE）
**核验**：2026-12-02 核对 arXiv 摘要页（API 与 v3 PDF 首页）：作者、提交/修订日期、arXiv 评论栏「NeurIPS 2026 (Oral)」、PDF 页脚「40th Conference on Neural Information Processing Systems (NeurIPS 2026)」均一致；官方代码仓库 `lambertae/drifting` 与项目页返回 200。本页只读了摘要、引言、§3 方法与算法 1，实验表未逐项核对，FID 数字取自论文摘要。

## 原文摘要

> Generative modeling can be formulated as learning a mapping f such that its pushforward distribution matches the data distribution. The pushforward behavior can be carried out iteratively at inference time, e.g., in diffusion/flow-based models. In this paper, we propose Drifting Models, a new generative modeling paradigm that evolves the pushforward distribution during training and naturally admits one-step inference. We introduce a drifting field that governs the sample movement and achieves equilibrium when the distributions match. This leads to a training objective that allows the neural network optimizer to evolve the distribution. In experiments, our one-step generator achieves state-of-the-art one-step results on ImageNet 256x256, with FID 1.54 in latent space and 1.61 in pixel space. We hope that our work opens up new opportunities for high-quality one-step generation.

## 中文摘要

> 生成建模可以表述为学习一个映射 f，使其推前分布与数据分布一致。这种推前行为可以在推理时迭代完成，例如扩散/流模型。本文提出 Drifting Models，一种在训练期演化推前分布、并天然支持一步推理的新生成范式。我们引入一个「漂移场」来支配样本的移动，当两个分布匹配时它达到平衡。由此得到的训练目标让神经网络的优化器去演化该分布。实验中，我们的一步生成器在 ImageNet 256×256 上取得一步方法的最优结果：潜空间 FID 1.54，像素空间 FID 1.61。希望这项工作为高质量一步生成打开新的机会。

*译文逐句对译，未增删。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 生成建模可表述为学习映射，使其推前分布匹配数据分布
现有做法 | 扩散与流模型在推理时迭代演化推前分布；对抗训练又往往不稳定
关键缺口 | 如何把分布匹配放到训练期完成，从而天然获得一步推理
本文入口 | 定义漂移场支配样本移动，用不动点损失让优化器在训练中演化生成分布
```

**图意说明**：这条链说明 Drifting 与扩散、流匹配的差别不在推理如何加速，而在于把推前分布的演化整体前移到训练阶段。

### 论文框架图

```pipeline
输入 | 数据分布 $p$ 的样本作为正样本，当前生成器输出作为负样本
漂移场构造 | 用软最大核计算正样本吸引与负样本排斥，得到当两分布匹配时为零的漂移场
训练目标 | 用停止梯度的不动点 MSE 损失更新生成器，使生成分布在训练中向数据分布漂移
可选扩展 | 在预训练编码器的多尺度特征上做漂移，并把 CFG 作为训练期行为
输出 | 推理只需一次前向的一步生成器，可产出潜空间或像素空间样本
```

**图意说明**：正负样本的吸引与排斥构成漂移场，训练时优化器不断把生成分布推向数据分布，收敛后的生成器单次前向即可采样。

## 为什么入选趋势线

1. **一步生成的第三条路**。MeanFlow（12）、iMF（13）、pMF（14）都在「ODE 轨迹的平均速度」框架内压缩步数；Drifting 干脆不要 ODE/SDE，也不要对抗训练：漂移场 V = 数据样本的吸引（正样本）− 当前生成样本的排斥（负样本），核函数是 softmax(−‖x−y‖/τ) 的 InfoNCE 形式，损失只是 MSE（论文式 (6)、算法 1）。
2. **像素空间同样成立**。同一套损失在 SD-VAE 潜空间 L/2 得 FID 1.54，在像素空间 L/16 得 1.61，与 JiT（01）、pMF（14）、PixelDiT（50）一起构成「去掉 VAE」这条线。
3. **特征空间漂移**：在预训练自监督编码器的多尺度特征上做漂移（§3.4），训练期用、推理期不用；CFG 也变成训练期行为（负样本混入无条件数据），推理仍是 1-NFE。
4. 论文把 GAN、DMD 类、MMD 类方法都解释成特定漂移场，给了一个统一视角；可复现性好（JAX 代码 + Hugging Face 权重）。

**本页判断**：这是目前「从头训练、真一步、无蒸馏」里证据最强的一个，但实验只覆盖 ImageNet 256 与一个机器人任务；是否适用于医学图像（数据少、条件复杂、需要数据一致性约束）完全未知。

## 可以想的 idea

1. **（本页判断）MRI 重建的一步生成器**：漂移场天然是「样本对样本」的核加权，不依赖噪声调度。可以把欠采样测量 y 作为条件，正样本取同一测量下的全采样重建，在特征空间（病理/MRI 预训练编码器）做漂移，看能否在不蒸馏的情况下得到 1-NFE 的条件重建器，并比较与 InstantViR（36）这类蒸馏式一步方法的 PSNR/速度。
2. **（本页判断）漂移场的负样本项可能自带多样性**：排斥项显式惩罚生成样本互相靠近，可测它在病理合成里是否缓解模式塌缩；用 Neon（48）的 self-training 视角对照，看「排斥」与「负外推」是否在做同一件事。

## 链接

- [arXiv 2602.04770](https://arxiv.org/abs/2602.04770)
- [项目页](https://lambertae.github.io/projects/drifting/)
- [官方代码 lambertae/drifting（JAX）](https://github.com/lambertae/drifting)
- [权重 Goodeat/drifting（Hugging Face）](https://huggingface.co/Goodeat/drifting)
