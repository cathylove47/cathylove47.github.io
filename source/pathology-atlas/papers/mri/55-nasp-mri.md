# 55｜NASP-MRI：把 MRI 重建写成「下一个加速倍率」的离散自回归预测，并用特权信息做 on-policy 蒸馏

**论文**：Next-Acceleration-Scale Prediction for Autoregressive MRI Reconstruction，Yilmaz Korkmaz, Vishal M. Patel；arXiv:2605.19354（2026-05-19 首版，05-21 v2），尚未见到会议录用信息
**定位**：视觉自回归（VAR）范式迁移到 MRI、离散码本、极端欠采样（32×）、LLM 式后训练迁移
**核验**：2026-12-02 依据 arXiv 摘要与 HTML 全文（引言、方法架构、实验设置、推理时间、消融与局限）撰写；项目页和 GitHub 仓库存在，仓库内容完整度未核验；未复现。

## 原文摘要

> MRI reconstruction is an inherently ill-posed inverse problem, since incomplete measurements admit many plausible solutions. This ambiguity becomes more severe under high acceleration, where pixel-domain continuous predictors tend to average over feasible reconstructions and suppress high-frequency anatomy. We address this limitation by moving reconstruction to discrete multi-scale latent space and posing it as autoregressive next-acceleration-scale prediction. Leveraging discrete priors proven effective in visual autoregressive modeling, our method restricts the solution to compact sequences of codebook tokens, enabling sharp reconstructions even from extremely sparse measurements. This discrete autoregressive formulation also aligns naturally with modern large language model post-training techniques. Building on this observation, we introduce on-policy privileged information distillation for visual autoregressive modeling, where a teacher is provided training only privileged context that is unavailable at inference, in our case fully sampled acquisitions, and supervises a student trained on its own rollouts, leading to consistent reconstruction gains. Through extensive experiments on the fastMRI benchmark, we show that our approach delivers improved reconstruction performance across diverse sampling patterns under extreme undersampling.

## 中文摘要

> MRI 重建本质上是病态反问题：不完整的测量允许多种合理解。高加速下这种歧义更严重，像素域连续预测器倾向于对可行解取平均，抑制高频解剖。本文把重建搬到离散多尺度潜空间，并表述为自回归的「下一个加速倍率」预测。借助在视觉自回归建模中已被证明有效的离散先验，方法把解限制在紧凑的码本 token 序列中，即使测量极度稀疏也能得到锐利重建。这种离散自回归形式也与现代大语言模型的后训练技术天然契合。据此作者提出面向视觉自回归模型的 on-policy 特权信息蒸馏：教师在训练时额外获得推理时拿不到的特权上下文（这里是全采样数据），监督在自身 rollout 上训练的学生，带来稳定的重建增益。在 fastMRI 基准上，该方法在极端欠采样与多种采样模式下提升了重建表现。

## 为什么入选趋势线

- **趋势：少步 / 离散生成先验。** 与 [DiCoS](54-dicos.md) 同样走离散结构，但生成机制是自回归。它把 VAR 的「由小到大分辨率」换成「由高到低加速倍率」（$\{32,16,8,4,2\}$），每一步多补一点 k 空间信息。
- **关键新意**：（1）加性多输入 VQ-VAE（AQ-VAE）+ 跨注意力自回归 Transformer；（2）on-policy 特权信息蒸馏——教师看全采样数据，学生用自己采样出的前缀训练，缓解自回归的暴露偏差。
- **论文报告的数字**：码本 4096、隐维 32；Transformer 深度 16、嵌入维 1024；fastMRI 多线圈脑，$R=32$；RTX A5000 上 0.2441 s/幅，对比 MDPG（20 步 DDIM）0.8667 s、DiffuseRecon（1000 步）52.27 s；Cartesian 掩码下 T1 与 FLAIR 的 PSNR 最优，各掩码下 AlexNet-LPIPS、VGG-LPIPS 与 DISTS 平均最优；径向与 Gaussian-VD 掩码下一些物理驱动连续基线的 PSNR/SSIM 更高但更模糊（论文自述）。
- **边界**：论文自述最终重建无法超过分词器的表征精度，低加速下受限。

## 可以想的 idea

- 本页判断：自回归逐级加速倍率天然提供「渐进式停止」：在某个倍率已满足 k 空间一致性即可早停，可研究按病例自适应推理步数。
- 本页判断：特权信息蒸馏的教师不一定要全采样图像，也可是 [SDUM](39-sdum.md) 式的大模型输出，检验「大模型 → 离散小模型」的蒸馏。

## 链接

- [arXiv:2605.19354](https://arxiv.org/abs/2605.19354)
- [项目页](https://yilmazkorkmaz1.github.io/discrete-mri-reconstruction-opd/)
- [GitHub 仓库](https://github.com/yilmazkorkmaz1/discrete-mri-reconstruction-opd)
