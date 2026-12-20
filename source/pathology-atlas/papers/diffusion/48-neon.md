# 48｜Neon：把「自训练塌缩」反过来用，对自己的合成数据做负外推

**论文**：Neon: Negative Extrapolation From Self-Training Improves Image Generation，Sina Alemohammad、Zhangyang Wang、Richard G. Baraniuk；ICLR 2026 Oral；arXiv `2510.03597`（2025-10-04）
**定位**：生成模型用自己的合成数据微调会出现 MAD（模型自噬/塌缩）；Neon 先让模型在自生成样本上微调，再把权重更新方向取反、外推离开退化点，θ′ = (1+w)θ − w·θ̃，无需新的真实数据
**核验**：2026-12-02 核对 arXiv 摘要页（作者、日期、代码链接）与 ICLR 2026 oral 总列表（标题在列）；官方仓库 `VITA-Group/Neon` 返回 200，README 标 ICLR 2026 Oral。本页只读了摘要，未核对理论证明与表格，FID 数字取自摘要。

## 原文摘要

> Scaling generative AI models is bottlenecked by the scarcity of high-quality training data. The ease of synthesizing from a generative model suggests using (unverified) synthetic data to augment a limited corpus of real data for the purpose of fine-tuning in the hope of improving performance. Unfortunately, however, the resulting positive feedback loop leads to model autophagy disorder (MAD, aka model collapse) that results in a rapid degradation in sample quality and/or diversity. In this paper, we introduce Neon (for Negative Extrapolation frOm self-traiNing), a new learning method that turns the degradation from self-training into a powerful signal for self-improvement. Given a base model, Neon first fine-tunes it on its own self-synthesized data but then, counterintuitively, reverses its gradient updates to extrapolate away from the degraded weights. We prove that Neon works because typical inference samplers that favor high-probability regions create a predictable anti-alignment between the synthetic and real data population gradients, which negative extrapolation corrects to better align the model with the true data distribution. Neon is remarkably easy to implement via a simple post-hoc merge that requires no new real data, works effectively with as few as 1k synthetic samples, and typically uses less than 1% additional training compute. We demonstrate Neon's universality across a range of architectures (diffusion, flow matching, autoregressive, and inductive moment matching models) and datasets (ImageNet, CIFAR-10, and FFHQ). In particular, on ImageNet 256x256, Neon elevates the xAR-L model to a new state-of-the-art FID of 1.02 with only 0.36% additional training compute. Code is available at https://github.com/VITA-Group/Neon

## 中文摘要

> 生成式 AI 的扩展受限于高质量训练数据的稀缺。从生成模型合成数据很容易，于是人们想用（未经验证的）合成数据补充有限的真实数据来微调，期望提升性能。然而由此形成的正反馈回路会导致模型自噬障碍（MAD，即模型塌缩），使样本质量和/或多样性迅速下降。本文提出 Neon（来自自训练的负外推），把自训练带来的退化转化为自我改进的有力信号：给定基础模型，Neon 先在其自身合成的数据上微调，然后反直觉地把梯度更新取反，从退化后的权重向外外推。我们证明 Neon 有效，是因为倾向高概率区域的常用推理采样器会让合成数据与真实数据的总体梯度产生可预测的反向对齐，而负外推正好修正这一点，使模型更贴近真实数据分布。Neon 实现极其简单，只需一次事后合并，不需要新的真实数据，仅 1k 合成样本即可有效，通常额外训练计算不到 1%。我们在多种架构（扩散、流匹配、自回归、归纳矩匹配）与数据集（ImageNet、CIFAR-10、FFHQ）上展示了普适性。特别地，在 ImageNet 256×256 上，Neon 把 xAR-L 模型提升到新的最优 FID 1.02，仅多用 0.36% 的训练计算。代码见 https://github.com/VITA-Group/Neon

*译文逐句对译，未增删。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 生成模型扩展受限于高质量真实数据稀缺，研究者尝试用模型合成数据扩充训练集
现有做法 | 直接在自生成数据上微调会形成正反馈，导致模型自噬障碍与样本质量、多样性下降
关键缺口 | 合成数据通常被当作需要过滤的坏数据，模型退化本身尚未转化为可用的改进信号
核心矛盾 | 用自身数据继续训练会塌缩，但完全丢弃自训练又失去低成本自我提升的机会
本文切口 | 先让模型在自生成数据上微调，再把权重更新方向取反并外推，利用退化方向反向修正模型
```

**图意说明**：这条链把 Neon 的出发点点明：自训练退化通常被视为灾难，作者却把退化方向当作信号，反向操作即可让模型离开退化点。

### 论文框架图

```pipeline
输入 | 基础生成模型与少量自合成样本
阶段一：自训练 | 在模型自己生成的样本上微调，得到向退化方向偏移的权重
阶段二：负向外推 | 将微调后的权重相对基础权重取反并外推，得到远离退化点的更新后权重
阶段三：一次合并 | 只需一次事后权重合并，不需要新的真实数据或额外奖励模型
输出 | 经过负外推的生成模型，用于提升样本质量与多样性
```

**图意说明**：先用自合成数据制造一次可控退化，再以基础权重为参照做负向外推，从而回到更接近真实数据分布的权重；读图时注意这是一次性后处理，不引入新的真实数据。

## 为什么入选趋势线

1. **后训练不再只靠奖励/偏好**：Flow-GRPO（18）、DiffusionNFT（19）需要奖励模型；Neon 完全不需要外部信号，只用模型自己的采样。论文的核心论断是：倾向高概率区域的推理采样器，会使合成数据与真实数据的总体梯度反向对齐，负外推正好修正这一点。
2. **（本页判断）可能与一步生成路线互补**：论文在 diffusion、flow matching、自回归与 IMM 上都验证有效；是否能叠加在 Drifting（46）、MeanFlow 系（12–14）这类一步模型之后做一次性校正，论文未涉及，需要实测。
3. **后处理式合并**：只有额外 < 1% 训练算力、1k 样本即可，对医学小数据微调很友好。

**本页判断**：论文的保证依赖「自生成样本具有 mode-seeking 性质」，对于不同采样器是否成立要实测；负外推系数 w 的选择也需要验证集信号，医学图像上没有现成的 FID 替代指标。

## 可以想的 idea

1. **（本页判断）病理/MRI 合成数据增强的塌缩检验**：用 Neon 的做法检验「用扩散模型合成的 WSI patch 再训练下游分类器」是否同样出现反向对齐；若能量化梯度反向对齐，可以得到一个不需要真实标注的合成数据可用性诊断。
2. **（本页判断）与 KLIP / 测量域 KL（21、22）结合**：用测量域一致性当 w 的选择准则，在 MRI 重建里对生成先验做负外推，看是否能减少幻觉（过平滑与过锐利之间的折中）。

## 链接

- [arXiv 2510.03597](https://arxiv.org/abs/2510.03597)
- [ICLR 2026 Oral 列表](https://iclr.cc/virtual/2026/events/oral)
- [官方代码 VITA-Group/Neon](https://github.com/VITA-Group/Neon)
