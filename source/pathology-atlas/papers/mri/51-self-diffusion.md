# 51｜Self-Diffusion：完全免预训练的自扩散逆问题与 2D/3D MRI 重建框架

**论文**：Self-diffusion for Solving Inverse Problems，Guanxiong Luo, Shoujin Huang, Yanlong Yang，NeurIPS 2025（DOI 10.52202/085713-2609）；arXiv:2510.21417（2025-10-24 首版）
**定位**：零预训练（Learning-Free）自扩散求解器、交替加噪与单样本自去噪（Self-Denoiser）、噪声日程调制神经网络谱偏置、2D/3D 欠采样 MRI 重建
**精读核验**：2026-12-02 依据 arXiv:2510.21417 逐字原文摘要（OpenAlex 核验）、NeurIPS 2025 公开论文与方法概述（含 2D $6\times$ 与 3D $5.7\times$ 欠采样 MRI 评测范围）及官方仓库 `GuanxiongLuo/Self-diffusion` README 入口脚本（`./run_mri.sh`、`./run_general.sh`、`denoise.py`）核查撰写；**只读未复现、未运行脚本，主表逐格 PSNR/SSIM 数值待对照 NeurIPS PDF 原表补录**。

## 原文摘要

> We propose self-diffusion, a novel framework for solving inverse problems without relying on pretrained generative models. Traditional diffusion-based approaches require training a model on a clean dataset to learn to reverse the forward noising process. This model is then used to sample clean solutions -- corresponding to posterior sampling from a Bayesian perspective -- that are consistent with the observed data under a specific task. In contrast, self-diffusion introduces a self-contained iterative process that alternates between noising and denoising steps to progressively refine its estimate of the solution. At each step of self-diffusion, noise is added to the current estimate, and a self-denoiser, which is a single untrained convolutional network randomly initialized from scratch, is continuously trained for certain iterations via a data fidelity loss to predict the solution from the noisy estimate. Essentially, self-diffusion exploits the spectral bias of neural networks and modulates it through a scheduled noise process. Without relying on pretrained score functions or external denoisers, this approach still remains adaptive to arbitrary forward operators and noisy observations, making it highly flexible and broadly applicable. We demonstrate the effectiveness of our approach on a variety of linear inverse problems, showing that self-diffusion achieves competitive or superior performance compared to other methods.

*来源：arXiv:2510.21417 逐字原文摘要（经 OpenAlex 核验，NeurIPS 2025）。*

## 中文摘要

> 我们提出自扩散（self-diffusion），一种无需依赖预训练生成模型的逆问题求解新框架。传统基于扩散的方法需要在干净数据集上训练模型以学习逆转前向加噪过程，随后在特定任务下采样与观测数据一致的干净解（从贝叶斯视角对应后验采样）。与之相反，自扩散引入一个自包含的迭代过程，在加噪步与去噪步之间交替进行，逐步精修解的估计。在自扩散的每一步中，向当前估计加入噪声，并利用一个从零随机初始化的未训练卷积网络作为自去噪器，在数据保真度损失下持续训练若干迭代，从而由含噪估计预测干净解。本质上，自扩散利用神经网络的谱偏置（spectral bias），并通过预设日程的加噪过程对其进行调制。由于不依赖任何预训练得分函数或外部去噪器，该方法依然能够自适应任意前向算子与含噪观测，具有高度灵活性与广泛适用性。我们在多种线性逆问题上验证了该方法的有效性，表明自扩散相比其他方法取得了具有竞争力或更优的性能。

*译文：逐句对译上方原文摘要，未增删压缩。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
扩散重建现状 | 扩散先验已能显著提升欠采样逆问题的重建质量
现有做法 | 需在干净数据集上预训练模型，再在测试时做后验采样
关键缺口 | 遇到全新序列、场强或前向算子时，预训练先验易发生分布偏移
核心矛盾 | 零样本场景没有干净训练集，又需要有效的结构与频率先验
本文切口 | 用随机初始化网络做自去噪器，交替加噪与去噪且不依赖预训练
```

**图意说明**：这条链说明传统扩散重建对预训练数据的依赖及其在分布偏移下的短板，从而引出完全不依赖外部先验的自扩散求解思路。

### 论文框架图

```pipeline
输入 | 欠采样测量与前向算子
初始化 | 从零随机初始化一个未训练卷积网络作为自去噪器
交替迭代 | 对当前估计加噪，再用数据保真损失训练网络去噪
谱偏置调制 | 用预设噪声日程调制网络谱偏置，抑制高频过拟合
输出 | 与观测一致的干净解，适用于 2D 与 3D MRI 重建
```

**图意说明**：按测试时迭代的顺序读，加噪与去噪不断交替，噪声日程充当频率滤波器调制网络谱偏置，最后得到满足数据保真度的重建解。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话核心直觉：**没有任何外部训练数据、也不用预训练扩散大模型，只靠一个随机初始化的轻量卷积网络（类似 DIP），在每轮测试时优化中“按噪声日程给当前估计加噪 → 用物理测量损失让网络自己学着把噪去干净”，就能用噪声日程驯服卷积网络的谱偏置，把 DIP 升级成一个免预训练的“自扩散”逆问题求解器。**

这篇 NeurIPS 2025 工作直接回答了“**域外偏移严重或完全没有干净训练集时，扩散思想还能怎么用**”：

1. **零外部先验、天然免疫先验失配（Prior Mismatch）**：既不需要像 [Score-MRI](06-score-mri.md) 那样用干净 MRI 训先验，也不需要像 [A-DPS](38-adps.md) 那样收集大量欠采样数据集；面对任何新部位、新场强、新前向算子 $\mathcal{A}$，零样本直接开跑。
2. **用噪声日程调制谱偏置（Spectral Bias）**：经典 Deep Image Prior（DIP）最大痛点是“先拟合低频解剖、再过拟合高频噪声”，极度依赖玄学早停；Self-Diffusion 在每步交替向当前估计注噪再拟合测量，借助递减噪声日程充当结构化的多尺度频率滤波器，大幅压制混叠与噪声过拟合。
3. **2D 与 3D MRI 均直接可用**：官方仓库直接内置 MRI 重建脚本 `./run_mri.sh`，并在 2D $6\times$ 与 3D $5.7\times$ 欠采样任务上展示锐利边界与有效抑伪影表现。

推荐理由：对于关注**零样本测试时重建、完全无真值 / 强 OOD 场景**的研究者，它与 [ZS-SSL](41-zs-ssl.md)、[DDIP](32-ddip.md) 构成极佳的三角对照——从“纯物理划分（ZS-SSL）”到“预训练扩散 + DIP（DDIP）”，再到“零预训练自扩散（Self-Diffusion）”。

## 2. 问题及研究位置

当临床出现全新序列、罕见病灶或非标准采集几何时，任何预训练生成先验都可能因为分布偏移而引入训练域幻觉。零外部数据集的“单样本测试时求解”主要有以下几条脉络：

| 单扫描免预训练路线 | 先验来源 | 优势 | 典型短板 |
| :--- | :--- | :--- | :--- |
| 传统压缩感知（TV / 小波 / L+S） | 手工稀疏正则 | 理论清晰、无幻觉 | 高倍率欠采样下阶梯效应与细节丢失明显 |
| Deep Image Prior（DIP / ConvDecoder） | 未训练网络结构偏置 | 无需训练数据、边界更自然 | 极易在后期迭代过拟合测量噪声，早停敏感 |
| [ZS-SSL](41-zs-ssl.md) | $k$-space 三分自监督展开 | 自验证早停严谨 | 依赖展开网络设计与多次掩膜重划分 |
| **Self-Diffusion（本文）** | **随机初始化 CNN + 噪声日程调制谱偏置** | **零预训练、适配任意线性算子 $\mathcal{A}$、抗过拟合强于普通 DIP** | 属逐例在线优化，单次重建耗时显著高于前馈/少步预训练模型 |

## 3. 核心方法和数据流

核心转换：**把“依赖海量干净数据集离线学习得分函数 $s_\theta(x_t, t)$”转化为“在单次测试测量 $y = \mathcal{A}x + n$ 上，交替进行日程化加噪与随机初始化卷积网络 $f_\theta$ 的持续在线去噪微调”**。

```pipeline
初始化自去噪器 | 从零随机初始化单个未训练卷积网络 $f_\theta$（自去噪器），并初始化当前图像估计 $\hat{x}^{(0)}$ 与递减噪声日程 $\{\sigma_k\}$
日程化加噪扰动 | 在第 $k$ 步向当前估计注入对应尺度的随机噪声，构造含噪输入 $\tilde{x}^{(k)} = \hat{x}^{(k-1)} + \sigma_k \epsilon$
测量保真在线训练 | 以物理测量保真损失 $\|\mathcal{A} f_\theta(\tilde{x}^{(k)}) - y\|_2^2$ 对 $f_\theta$ 持续更新若干步，利用卷积网络谱偏置优先恢复结构成分
更新估计并退火 | 取 $\hat{x}^{(k)} = f_\theta(\tilde{x}^{(k)})$ 作为下一轮底稿，随噪声水平 $\sigma_k$ 逐步退火至终值，输出最终干净重建
```

单步自去噪器的在线优化目标简洁明了：

$$
\theta^{(k)} \leftarrow \arg\min_{\theta}\;\left\|\mathcal{A}\,f_\theta\!\big(\hat{x}^{(k-1)} + \sigma_k \epsilon\big) - y\right\|_2^2, \qquad \epsilon \sim \mathcal{N}(0, I)
$$

白话解释：每轮先故意给当前解撒上一层幅度为 $\sigma_k$ 的随机噪声，再逼着未训练的卷积网络把“撒噪后的图”映射回满足真实测量 $\mathcal{A}x \approx y$ 的干净图像；由于每次噪声都是新抽的、且网络天生更容易拟合平滑解剖而非随机噪声，噪声日程自动把训练引导向“先稳大结构、再修细边缘”的渐进恢复轨迹。

> [!TIP]
> 从测试时优化（TTT/TTO）视角看，Self-Diffusion 本质上是用**扩散式退火噪声日程**把 DIP 改造成了一个不会轻易过拟合单次含噪测量的自正则化测试时优化器。

## 4. 论文证据与实验范围

- **MRI 评测任务（已核验 NeurIPS 2025 公开介绍）**：
  - **2D 加速 MRI 重建**：如 fastMRI（含 T1/T2/FLAIR 对比度）上的 $6\times$ 欠采样重建；
  - **3D 体积加速 MRI 重建**：如 $5.7\times$ 欠采样 3D MRI 体积重建；
  - 另含多种通用线性逆问题对比。
- **核心结论**：在完全不使用外部预训练生成先验的前提下，Self-Diffusion 在 PSNR、SSIM 与 NRMSE 上相比传统未训练优化方法（如 DIP 变体）表现出显著优势，重建边缘更锐利、混叠伪影抑制更彻底（各表具体数字待核对 NeurIPS 2025 PDF 正文后补充）。
- **范围与代价限制**：
  - 每例扫描都必须现场跑多轮“加噪 + CNN 迭代优化”，推理时间属于测试时优化量级，难以直接媲美单步展开网络或 4 步一致性模型（[CM-RED](14-cm-red.md)）；
  - 当欠采样率极端严苛（如 $12\times\sim 16\times$）且完全缺失外部解剖先验时，仅靠网络谱偏置的恢复上限仍低于强领域预训练模型。

## 5. 复现与审计重点

- **官方仓库已核验**：[`GuanxiongLuo/Self-diffusion`](https://github.com/GuanxiongLuo/Self-diffusion)（NeurIPS 2025 官方代码）。
- **已核验入口脚本（源自仓库 README）**：
  - `./run_mri.sh`：一键运行 MRI 欠采样重建实验；
  - `./run_general.sh`：通用线性逆问题实验入口；
  - `denoise.py`：核心自去噪器与交替加噪-优化循环实现。
- **审计关注点**：
  1. 重点核对 `denoise.py` 中的噪声日程 $\{\sigma_k\}$、每步内循环迭代数以及自去噪器网络结构（通道数、跳连与归一化层），这些直接决定谱偏置的截止频率与收敛速度；
  2. 对比在高噪声真实低场 MRI（如 M4Raw）上，Self-Diffusion 在无额外验证集早停时的稳健性，以及与 [ZS-SSL](41-zs-ssl.md) 自验证早停结合的潜力；
  3. 实测单张 2D 切片与 3D 体积在单卡 GPU 上的实际耗时，评估其作为“强 OOD 兜底/安全回退重建器”的工程可行性。

## 6. 建议阅读顺序

原文摘要 → §1 为何免预训练自扩散能规避先验失配 → §2/§3 交替加噪-去噪迭代与谱偏置调制分析 → 2D $6\times$ / 3D $5.7\times$ MRI 实验图与 DIP 对照 → 噪声日程与网络架构消融 → 打开 `GuanxiongLuo/Self-diffusion` 直接精读 `run_mri.sh` 与 `denoise.py`。

## 7. 前后关联

- 与 [ZS-SSL](41-zs-ssl.md) 对照：两者都不需要外部训练数据；ZS-SSL 把单次 $k$-space 分成三份训练展开网络，Self-Diffusion 则用全量测量 $y$ 配合退火噪声日程训练单个未训练自去噪器。
- 与 [DDIP](32-ddip.md) 对照：DDIP 用预训练 2D 扩散初始化再做 3D 测试时微调，Self-Diffusion 彻底去掉预训练扩散模型，把“扩散退火”本身内化进单样本测试时优化。
- 与 [TTT 弥合偏移](40-ttt-shift.md)、[D2SA](44-d2sa.md) 关联：对于“源模型在极端分布偏移下可能完全失效、需要零先验安全回退”的课题构思，Self-Diffusion 是一条极具启发性的零外部先验参考线。

## 8. 链接

- [arXiv:2510.21417](https://arxiv.org/abs/2510.21417)
- [DOI（NeurIPS 2025）](https://doi.org/10.52202/085713-2609)
- [官方代码 GuanxiongLuo/Self-diffusion](https://github.com/GuanxiongLuo/Self-diffusion)
