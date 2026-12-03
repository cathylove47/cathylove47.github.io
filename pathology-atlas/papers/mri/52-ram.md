# 52｜RAM：一个 36M 参数的非迭代「通用成像反问题」模型，MRI 只是它的任务之一

**论文**：Reconstruct Anything Model: a lightweight general model for computational imaging，Matthieu Terris, Samuel Hurault, Maxime Song, Julián Tachella，ICLR 2026；arXiv:2503.08915（2025-03 首版）
**定位**：通用反问题基础模型、物理（算子 + 噪声）条件化、无展开、少量测量自监督微调；MRI 为训练任务之一（fastMRI 脑多线圈）
**核验**：2026-12-02 依据 arXiv 摘要、ICLR 2026 论文集页面（确认收录）、arXiv HTML 全文的方法与数据集小节及代码仓库入口撰写；未复现，未逐表核对全部数值。

## 原文摘要

> Most existing learning-based methods for solving imaging inverse problems can be roughly divided into two classes: iterative algorithms, such as plug-and-play and diffusion methods leveraging pretrained denoisers, and unrolled architectures that are trained end-to-end for specific imaging problems. Iterative methods in the first class are computationally costly and often yield suboptimal reconstruction performance, whereas unrolled architectures are generally problem-specific and require expensive training. In this work, we propose a novel non-iterative, lightweight architecture that incorporates knowledge about the forward operator (acquisition physics and noise parameters) without relying on unrolling. Our model is trained to solve a wide range of inverse problems, such as deblurring, magnetic resonance imaging, computed tomography, inpainting, and super-resolution, and handles arbitrary image sizes and channels, such as grayscale, complex, and color data. The proposed model can be easily adapted to unseen inverse problems or datasets with a few fine-tuning steps (up to a few images) in a self-supervised way, without ground-truth references. Throughout a series of experiments, we demonstrate state-of-the-art performance from medical imaging to low-photon imaging and microscopy. Our code is available at https://github.com/matthieutrs/ram.

## 中文摘要

> 现有的成像反问题学习方法大致分两类：利用预训练去噪器的即插即用与扩散等迭代算法，以及针对具体问题端到端训练的展开网络。前者计算昂贵且重建往往次优，后者通常只服务于单一问题且训练代价高。本文提出一种新的非迭代轻量架构，不依赖展开，也能融入前向算子（采集物理与噪声参数）的信息。模型被训练去解决去模糊、磁共振成像、CT、图像修补和超分辨等多种反问题，可处理任意图像尺寸和通道（灰度、复数、彩色）。面对未见过的反问题或数据集，只需少量微调步骤（最多几张图像），以无需真值的自监督方式即可适配。一系列实验显示，从医学成像到低光子成像与显微成像都达到了最先进的性能。代码见上述仓库。

## 为什么入选趋势线

- **趋势：通用重建与规模化。** 近一年 MRI 重建从「每个协议训一个网络」转向「一个模型管所有采集」。RAM 走的是最轻的一条路：在 DRUNet 骨干上加入由算子 $A$ 与噪声参数决定的条件化（论文称基于多重网格 Krylov 迭代的模块），不展开、不迭代，一次前向出结果。
- **关键新意**：（1）一个网络同时处理灰度、复数（MRI）和彩色数据，只有首尾卷积与编解码块随通道数变化；（2）测量一致性信息放进网络输入而不是展开循环；（3）无真值自监督微调——这是后面「测试时适应」趋势的接口。
- **论文报告的数字**：模型约 36M 参数；论文称在训练分布内或附近的问题上零样本达到 SOTA，用不到 10 个测量微调即可明显超过 PnP 与扩散基线（ICLR 论文集 PDF 中的表述）。MRI 训练数据用 fastMRI brain-multicoil。
- **边界**：它是跨任务通用，不是跨 MRI 协议通用；MRI 协议级别的通用性看 [SDUM](39-sdum.md) 与 [SIM](53-sim-mri.md)。

## 可以想的 idea

- 本页判断：把 RAM 当作冻结骨干，用 k 空间三分划分（见 [ZS-SSL](41-zs-ssl.md)）做逐例自监督微调，与 [AdaptNet](43-adaptnet.md)、[D2SA](44-d2sa.md) 比较「只调少量参数」与「整网微调」在 MRI 分布外的差距。
- 本页判断：RAM 的物理条件化只吃单一 $A$；对多线圈 + 不同采样模式，可检验条件化是否会随加速倍数的外推而失效，对应 [SDUM](39-sdum.md) 的协议元数据条件化。

## 链接

- [arXiv:2503.08915](https://arxiv.org/abs/2503.08915)
- [ICLR 2026 论文集页面](https://proceedings.iclr.cc/paper_files/paper/2026/hash/babb3447efd22f411ec90db3bbd38d01-Abstract-Conference.html)
- [官方代码 matthieutrs/ram](https://github.com/matthieutrs/ram)
