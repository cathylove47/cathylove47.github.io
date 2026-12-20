# 58｜FLAT：把展开网络看成条件概率流的离散化，用流匹配轨迹稳定各级输出

**论文**：FLAT: FLow-Aligned Training of Unrolled Networks for MRI Reconstruction，Kehan Qi, Saumya Gupta, Xiaoling Hu, Qingqiao Hu, Weimin Lyu, Yicun Wang, Chao Chen；arXiv:2512.03020（2025-12-02 首版，2026-08 更新），尚未见到会议录用信息
**定位**：展开网络的训练范式、流匹配视角、级联稳定性、中间重建监督
**核验**：2026-12-02 依据 arXiv 摘要与 HTML 全文（理论联系、实验设置、Table I 主表、级联轨迹分析）撰写；未复现；未找到代码链接，代码字段留空。

## 原文摘要

> Unrolled networks are widely used in Magnetic Resonance Imaging (MRI) reconstruction for their efficiency. Structured as a series of neural network stages (or cascades), an unrolled network takes a low-quality input and passes it sequentially through each stage to iteratively refine the reconstruction. However, unrolled networks typically exhibit unstable output quality across cascades, resulting in sub-optimal final reconstruction results. In this work, we address this inherent limitation of unrolled networks, drawing inspiration from recent Flow Matching paradigm. We first theoretically show that unrolled networks can be viewed as discretizations of approximate conditional probability flows. This connection shows that unrolled networks and Flow Matching are analogous in MRI reconstruction. Building upon this insight, we propose FLow-Aligned Training (FLAT), which (1) derives important cascade parameters from the Flow Matching discretization; and (2) aligns intermediate reconstructions with the ideal Flow Matching trajectory to improve cascade iteration stability and convergence. Experiments on three MRI datasets show that FLAT results in a stable trajectory across sub-networks, improving the quality of the final reconstruction.

## 中文摘要

> 展开网络因高效而在 MRI 重建中被广泛使用。它由一系列网络阶段（级联）构成，把低质量输入依次送过各阶段迭代精修。然而展开网络的各级输出质量通常不稳定，导致最终重建次优。本文受近期流匹配范式启发，处理这一固有缺陷：先从理论上证明展开网络可看作近似条件概率流的离散化，说明展开网络与流匹配在 MRI 重建中是类似的；据此提出流对齐训练（FLAT）：（1）从流匹配离散化推导出重要的级联参数；（2）把中间重建对齐到理想的流匹配轨迹，提升级联迭代的稳定性与收敛。在三个 MRI 数据集上，FLAT 使各子网络的轨迹稳定，改善了最终重建质量。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 展开网络在 MRI 重建中推理高效，用一系列级联阶段迭代精修低质量输入
现有做法 | 各阶段通常按经验堆叠或设计，缺少对级联整体应遵循何种轨迹的系统约束
关键缺口 | 各级输出质量随级联波动，最终重建因此次优
本文入口 | 将展开网络视为近似条件概率流的离散化，用流匹配的理想轨迹对齐各级输出
```

**图意说明**：这条链指出展开网络「级联质量不稳定」的问题，并说明 FLAT 借流匹配给出各级应有目标轨迹的思路。

### 论文框架图

```pipeline
输入 | 欠采样 k 空间数据对应的低质量初始重建
理论联系 | 证明展开网络是条件概率流的离散化，并从流匹配推导级联参数
多级展开 | 依次经过多个展开阶段迭代精修，每级输出中间重建
轨迹对齐训练 | 用速度损失与中间重建监督，把各级输出拉向理想流匹配轨迹
输出 | 各级质量稳定、最终重建更优的 MRI 图像
```

**图意说明**：理论联系先确定级联与概率流的对应关系，训练再用轨迹监督约束每一级输出，最终使重建质量随级联稳定提升。

## 为什么入选趋势线

- **趋势：高效展开网络的训练再设计。** 展开网络推理快（对应用户最看重的速度），近一年的改进不再堆结构，而是改「各级该做什么」。FLAT 用流匹配给出各级的目标轨迹；[STAIRS](59-stairs.md) 用频率支撑给出各级的目标范围——两者可视为同一问题的两个坐标：时间/噪声轴与频域轴。
- **关键新意**：（1）理论上把展开级联等同于概率流的离散化，并从中推出级联参数；（2）以速度损失 + 中间重建监督把各级输出拉到理想轨迹，让 PSNR 随级联单调上升，而不是「锯齿状」波动（论文 12 级 E2E-VarNet 的曲线对比）。
- **论文报告的数字**：8× 等间隔采样、中心 8%；E2E-VarNet 加 FLAT 相对原 E2E-VarNet：Brainweb PSNR 32.77→33.62、SSIM 0.9320→0.9412；MRBrainS13 32.59→33.44、0.9226→0.9256；fastMRI 膝（单线圈）31.18→31.54，但 SSIM 0.7036→0.6868 反而下降；论文用 unpaired t 检验标注显著性，并给出多层、随机采样、多线圈、ADMM-CSNet 等消融。
- **边界**：主表数据集有 Brainweb 与 MRBrainS13（模拟/小规模），以单线圈 fastMRI 膝为主；多线圈在消融中报告；与 SDUM 一类大规模协议通用模型不在同一设定。

## 可以想的 idea

- 本页判断：流对齐的「理想轨迹」默认为线性噪声路径。MRI 的欠采样退化是频域掩蔽而非加噪，可改用 [FDB](24-fdb.md) 式的频域桥路径作对齐目标，并与 STAIRS 的频率支撑联合使用。
- 本页判断：FLAT 的中间监督让各级输出可读，可作为「提前退出」的基础：检验按病例难度自适应停在第几级，换取端到端速度。

## 链接

- [arXiv:2512.03020](https://arxiv.org/abs/2512.03020)
- [arXiv HTML 全文](https://arxiv.org/html/2512.03020)
