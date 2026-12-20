# 50｜PixelDiT：双层 Transformer 直接在像素空间做扩散，去掉自动编码器

**论文**：PixelDiT: Pixel Diffusion Transformers for Image Generation，Yongsheng Yu、Wei Xiong、Weili Nie、Yichen Sheng、Shiqiu Liu、Jiebo Luo；CVPR 2026，pp. 14273–14282；arXiv `2511.20645`（2025-11-25，v2 于 2026-04-16）
**定位**：像素空间扩散 Transformer 的单阶段端到端方案：patch 级 DiT 抓全局语义，像素级 DiT 精修纹理，并引入像素级 AdaLN 与像素 token 压缩，以控制像素级建模的算力
**核验**：2026-12-02 核对 CVPR 2026 Open Access 页（作者、页码、摘要）与 arXiv 摘要页（「Accepted to CVPR 2026」、代码 `NVlabs/PixelDiT`）；代码仓库返回 200。像素级 AdaLN / token 压缩的名称取自 arXiv 版摘要页检索信息，未读全文实验表。有一个第三方仓库自称「CVPR 2026 Best Paper Finalist」，未在官方来源见到，本页不采信。

## 原文摘要

> Latent-space modeling has been the standard for Diffusion Transformers (DiTs). However, it relies on a two-stage pipeline where the pretrained autoencoder introduces lossy reconstruction, leading to error accumulation while hindering joint optimization. To address these issues, we propose PixelDiT, a single-stage, end-to-end model that eliminates the need for the autoencoder and learns the diffusion process directly in the pixel space. PixelDiT adopts a fully transformer-based architecture shaped by a dual-level design: a patch-level DiT that captures global semantics and a pixel-level DiT that refines texture details, enabling efficient training of a pixel-space diffusion model while preserving fine details. PixelDiT achieves 1.61 FID on ImageNet 256 and 1.81 FID on ImageNet 512, surpassing existing pixel generative models by a large margin. We further extend PixelDiT to text-to-image generation and pretrain it at the 1024² resolution in pixel space. It achieves 0.74 on GenEval and 83.5 on DPG-bench, approaching the best latent diffusion models.

*来源：CVPR 2026 Open Access 页（与 arXiv v2 摘要仅在个别措辞上有差异）。*

## 中文摘要

> 潜空间建模一直是扩散 Transformer（DiT）的标准做法。然而它依赖两阶段流程，预训练自动编码器带来有损重建，造成误差累积，并阻碍联合优化。为解决这些问题，我们提出 PixelDiT，一个单阶段、端到端、无需自动编码器、直接在像素空间学习扩散过程的模型。PixelDiT 采用全 Transformer 架构，由双层设计构成：patch 级 DiT 捕捉全局语义，像素级 DiT 精修纹理细节，使像素空间扩散模型可高效训练并保留细节。PixelDiT 在 ImageNet 256 上取得 1.61 FID，在 ImageNet 512 上取得 1.81 FID，大幅超越现有像素空间生成模型。我们还把 PixelDiT 扩展到文生图，并在 1024² 的像素空间预训练，GenEval 0.74、DPG-bench 83.5，接近最好的潜扩散模型。

*译文逐句对译，未增删。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 潜空间建模是扩散 Transformer 的标准做法，借助预训练自动编码器降低像素建模成本
现有做法 | 两阶段流程先用自动编码器压缩图像，再在潜空间训练扩散 Transformer
关键缺口 | 自动编码器带来有损重建和误差累积，并阻碍编码器与生成模型联合优化
核心矛盾 | 像素空间保留细节但建模昂贵，潜空间省算力却引入有损编码误差
本文切入点 | 提出单阶段端到端 PixelDiT，用 patch 级与像素级双层 Transformer 直接在像素空间扩散
```

**图意说明**：这条链把潜空间扩散的代价归因于两阶段流程和自动编码器，并指出像素空间建模的难点在算力。PixelDiT 的切口是用双层 Transformer 分工处理全局语义与像素细节，从而去掉编码器。

### 论文框架图

```pipeline
像素输入 | 图像像素与扩散时间步
Patch 级模块 | 在 patch 级建模全局语义与粗粒度结构
像素级 DiT | 在像素级精修纹理和细节，并使用像素级 AdaLN 调制
算力控制 | 通过像素 token 压缩降低像素级建模的计算量
扩散训练 | 单阶段端到端学习像素空间扩散过程，无需预训练自动编码器
生成输出 | 生成高保真图像，并扩展到高分辨率文生图
```

**图意说明**：patch 级模块先抓住图像的全局语义，像素级模块再在细粒度上补足纹理，像素 token 压缩则控制计算量。整条链从像素输入直接走到生成输出，体现的是单阶段端到端扩散。
## 为什么入选趋势线

1. **「去 VAE」趋势的架构派**：JiT（01）用「直接预测干净图像 x」让大 patch 的纯 Transformer 工作，pMF（14）把 MeanFlow 搬到像素空间，Drifting（46）在像素空间做一步生成；PixelDiT 给出的是「patch 级 + 像素级」双层结构来回答「像素级建模太贵」。四篇合起来说明：潜空间不再是默认选项。
2. **与表征潜空间路线（RAE 16、RAEv2 17）形成对立面**：RAE 说「换更好的编码器潜空间」，PixelDiT 说「不要编码器」。两条路线在 2026 年同时有 ICLR/CVPR 的论文支持，值得放在一起比较。
3. **文生图规模验证**：1024² 像素空间预训练，GenEval 0.74、DPG-bench 83.5（摘要数字）——说明像素空间不仅在 ImageNet 上可行。

**本页判断**：论文的比较对象是「现有像素空间生成模型」与「最好的潜扩散模型（接近但未超越）」；因此「去掉 VAE 一定更好」并未被证明，证明的是「代价可接受」。

## 可以想的 idea

1. **（本页判断）MRI 复值图像/多线圈的直接像素空间生成**：医学图像的自动编码器常常丢失与诊断相关的细节且难以处理复值与多通道。可以用双层结构（patch 级捕获解剖语义、像素级保住高频与相位），在 fastMRI 上训练无 VAE 的条件生成，并以测量域一致性误差而非 FID 评估。
2. **（本页判断）病理高分辨率 patch 合成的细节保真**：对比像素级 DiT 与潜扩散在核形态、染色纹理上的差异，用 HalluGen（11）/KLIP（21）类可信度指标检验像素空间是否真的减少「看起来对但细节错」的问题。

## 链接

- [CVPR 2026 Open Access 页](https://openaccess.thecvf.com/content/CVPR2026/html/Yu_PixelDiT_Pixel_Diffusion_Transformers_for_Image_Generation_CVPR_2026_paper.html)
- [arXiv 2511.20645](https://arxiv.org/abs/2511.20645)
- [官方代码 NVlabs/PixelDiT](https://github.com/NVlabs/PixelDiT)
