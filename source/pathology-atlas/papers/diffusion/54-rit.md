# 54｜RiT：是什么杀死了 v-prediction——patch-wise PCA 视角下的像素空间流匹配

**论文**：What kills v-prediction? A Patch-wise PCA Perspective on Pixel-Space Flow Matching，Tianze Luo、Haofeng Huang、Yuan Yao（清华大学、上海期智研究院）；NeurIPS 2026 Spotlight；arXiv `2611.12852`（2026-11-09）
**定位**：JiT（01）的直接后续。JiT 认为像素空间 v-prediction 失败是因为加噪目标偏离数据流形，因此改用 x-prediction；本文用 patch-wise PCA 给出另一种解释——带宽瓶颈，并提出 RiT 让 v-prediction 重新可用
**核验**：2026-12-06 核对 arXiv API 摘要与评论栏（「Accepted as a Spotlight paper at NeurIPS 2026」）、arXiv HTML 机构信息与实验数字；官方代码 `THUMAI-Lab/RiT` 返回 200。本页只读了摘要和结果段落，未读推导与附录。

## 原文摘要

> Latent Diffusion Models dominate generative modeling but face two-stage training complexity and the inherent reconstruction limits of pre-trained autoencoders. Pixel-space Flow Matching offers a simplified end-to-end alternative yet often encounters training difficulties when using the standard v-prediction objective. Recent research attributes this difficulty to the off-manifold nature of noised targets, motivating a shift toward x-prediction. In this paper, we investigate this explanation through patch-wise Principal Component Analysis (PCA) and identify a bandwidth bottleneck. The velocity in minor components is largely determined by the raw noisy input, requiring deep backbones to preserve information that competes with principal-component modeling. Through controlled experiments and representation analysis, we further examine why x-prediction remains effective: its parameterization provides a raw-input bypass, while its learned input representation can spontaneously concentrate on principal directions. Under low-rank observations, our analysis of the induced flow characterizes x-prediction as an implicit conditional-mean decoder, reconstructing discarded components from the retained information. These observations motivate the Raw-injected Transformer (RiT), which combines a lightweight raw-conditioned decoder with an output-side shortcut to separate semantic modeling from raw-state propagation. Our method restores effective v-prediction and achieves competitive performance on ImageNet 256×256, providing a perspective on the interaction between prediction objectives and architectural bandwidth.

## 中文摘要

> 潜空间扩散模型主导了生成建模，但面临两阶段训练的复杂性以及预训练自编码器固有的重建上限。像素空间流匹配提供了一种简化的端到端替代方案，但使用标准 v-prediction 目标时常常遇到训练困难。近期研究把这种困难归因于加噪目标偏离流形的性质，从而推动转向 x-prediction。本文通过 patch 级主成分分析（PCA）考察这一解释，并识别出一个带宽瓶颈：次要成分上的速度主要由原始含噪输入决定，这要求深层主干去保留这些信息，而这与主成分建模相互竞争。通过受控实验与表征分析，我们进一步考察了 x-prediction 为何依然有效：其参数化提供了一条原始输入旁路，同时其学到的输入表征会自发集中在主方向上。在低秩观测下，我们对诱导流的分析把 x-prediction 刻画为一个隐式的条件均值解码器，它从保留的信息中重建被丢弃的成分。这些观察促成了 Raw-injected Transformer（RiT），它结合轻量的原始输入条件解码器与输出端捷径，把语义建模与原始状态传递分离开。我们的方法恢复了有效的 v-prediction，并在 ImageNet 256×256 上取得有竞争力的结果，为预测目标与架构带宽之间的相互作用提供了一个视角。

*译文逐句对译，未增删。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 潜空间扩散主导生成建模，像素空间流匹配提供简化的端到端替代
现有做法 | 像素空间流匹配使用标准 v-prediction 时训练困难，近期归因于加噪目标偏离流形
关键缺口 | 该解释未说明深层主干内部为何难以同时处理不同成分
核心矛盾 | 次要成分速度几乎由原始含噪输入决定，与主成分语义建模争夺主干带宽
本文切口 | 用 patch-wise PCA 诊断带宽瓶颈，并提出带原始输入旁路的 RiT
```

**图意说明**：这条链说明 RiT 对 v-prediction 失败的新解释：问题不只是目标离流形，而是次要成分的搬运占用了主干带宽。

### 论文框架图

```pipeline
输入数据 | 图像 patch 与流匹配中的含噪状态
带宽诊断 | 对 patch 做 PCA，观察 v 目标在次要成分上的输入搬运负担
主干建模 | JiT 主干专注主成分语义建模，减少带宽竞争
旁路解码 | 轻量原始输入条件解码器与输出端捷径传递原始状态
训练目标 | 让 v-prediction 在像素空间流匹配中稳定训练
输出结果 | 像素空间生成的图像
```

**图意说明**：诊断指出带宽占用后，RiT 把原始输入改由旁路传递，主干只做语义建模，于是 v-prediction 可以重新使用。

## 核心机制

1. **诊断**：把图像按 patch 做 PCA。v 目标在次要成分上的分量几乎就是输入噪声本身，网络必须把原始输入一路「搬运」到输出；深层 Transformer 的带宽被这项搬运占用，挤压了主成分（语义）建模。
2. **重新解释 JiT**：x-prediction 有效不只是因为目标在流形上，而是其参数化（v 由 x̂ 与输入 z_t 组合得到）自带原始输入旁路；低秩观测下它相当于条件均值解码器。
3. **RiT**：在 JiT 主干上加轻量的原始输入条件解码器与输出端捷径，主干只做语义，原始状态由旁路传递，于是 v-prediction 也能训好。

## 结果（论文报告）

| 模型（ImageNet 256） | 训练轮数 | FID | JiT 对照（论文报告） |
|---|---|---|---|
| RiT-B/16 | 600 | 3.01 | JiT-B/16 3.66 |
| RiT-L/16 | 600 | 2.06 | JiT-L/16 2.36 |
| RiT-H/16 | 480 | 1.79 | JiT-H/16 1.86（600 轮） |

## 可以想的 idea

1. **（本页判断）MRI 重建网络的「带宽」诊断**：展开式重建里数据一致性步骤相当于原始测量旁路；可以用同样的 patch-wise PCA 看去噪器在次要成分上是否只是在搬运输入，从而决定该预测残差还是干净图像。
2. **（本页判断）医学像素扩散先验**：Rad-DiT（26）把 JiT 迁移到医学影像；RiT 的旁路设计让 v-prediction 可用，便于和现有流匹配 MRI 先验（同用 v 目标）直接对接。

## 链接

- [arXiv 2611.12852](https://arxiv.org/abs/2611.12852)
- [官方代码 THUMAI-Lab/RiT](https://github.com/THUMAI-Lab/RiT)
- 前作：[JiT（01）](https://arxiv.org/abs/2511.13720)
