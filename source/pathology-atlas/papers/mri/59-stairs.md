# 59｜STAIRS：让展开网络「由低频到高频」分级重建，用预计算的频率支撑日程取代预测网络

**论文**：STAIRS: Staging the Inverse Problem via Admissible-Support Scheduling for Unrolled MRI Reconstruction，Xiangjian Hou, Chang Ni, Chao Qin, Zhiwei Tan, Xin Wang, Xinrui Ye, Rong-Rong Chen, Chun Yuan, Xiaodong Ma；arXiv:2611.10260（2026-11-06），尚未见到会议录用信息
**定位**：展开网络的频域分级、嵌套傅里叶支撑、dyadic 日程、对宿主骨干（HUMUSNet/NAFNet）即插即用
**核验**：2026-12-02 依据 arXiv 摘要与 HTML 全文（方法、主表与病理 ROI 段落、参数/时延、跨数据集、消融）撰写；未复现；未找到代码链接，代码字段留空。

## 原文摘要

> Accelerated magnetic resonance imaging (MRI) forms images from incomplete Fourier measurements, shifting acquisition burden to computational reconstruction. Deep unrolled networks interleave learned regularization and data consistency, yet typically estimate the full unmeasured spectrum at every cascade. We propose STAIRS (Staging the Inverse Problem via Admissible-Support Scheduling), which projects intermediate reconstructions onto nested Fourier supports that expand to the full spectrum and conditions each update on its support transition. Conditional increments of a regularized log-determinant score of training covariance define a normalized spectral coordinate, accounting for dependencies between newly and previously admitted frequencies. Dyadic targets allocate larger coordinate increments to earlier cascades and are mapped to fixed supports before training, enabling coarse-to-fine reconstruction with unchanged sampling masks and data consistency. On fastMRI and Stanford2D, STAIRS improves matched Transformer (HUMUSNet) and convolutional (NAFNet) backbones in single- and multi-coil reconstruction, including radiologist-annotated pathology regions. It also outperforms predictor-based progression with lower parameter overhead and inference latency. Stage-wise analysis shows repeated error correction by projection and lower intermediate reconstruction errors than the backbones alone throughout support expansion. Ablations favor dyadic allocation over uniform expansion for square and line-band supports and over manual front-loading for square windows. Support projection alone improves reconstruction, and transition conditioning strengthens the gain. Cross-dataset evaluation shows improvements for both backbones in both directions. Support allocation thus complements regularizer design in unrolled MRI reconstruction.

## 中文摘要

> 加速 MRI 由不完整的傅里叶测量成像，把采集负担转移给计算重建。深度展开网络交替使用学习到的正则与数据一致性，但通常在每一级都估计整个未测量谱。本文提出 STAIRS（通过可容许支撑日程分阶段求解反问题）：把中间重建投影到逐级扩张直至全谱的嵌套傅里叶支撑上，并让每次更新以其支撑转移为条件。以训练协方差的正则化对数行列式得分的条件增量定义归一化谱坐标，考虑新纳入频率与已纳入频率之间的依赖；dyadic 目标给前期级联分配更大的坐标增量，并在训练前映射为固定支撑，实现由粗到细的重建，同时不改变采样掩码和数据一致性。在 fastMRI 与 Stanford2D 上，STAIRS 在单线圈与多线圈重建中改进了对应的 Transformer（HUMUSNet）与卷积（NAFNet）骨干，包括放射科标注的病理区域；并以更低的参数开销和推理时延优于基于预测器的渐进方法。逐阶段分析显示投影反复纠错，支撑扩张全程中间重建误差低于单独骨干。消融支持 dyadic 分配优于均匀扩张，支撑投影本身即可提升重建，转移条件化则进一步增强增益；跨数据集评测中两种骨干双向均有提升。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 加速 MRI 从不完整 Fourier 测量重建图像，计算负担转移到算法
现有做法 | 深度展开网络交替学习正则与数据一致性，逐级估计未测谱
关键瓶颈 | 每一级都试图恢复整个未测量频谱，难度大且效率有限
另一问题 | 基于预测器的频率支撑日程引入额外网络参数与推理时延
本文切口 | 用预计算的嵌套 Fourier 支撑日程，由低频到高频分级重建
```

**图意说明**：这条链从展开网络逐级估计全谱的低效出发，指出预测器日程的额外开销，再引出预计算的频率支撑日程。

### 论文框架图

```pipeline
输入数据 | 欠采样 k-space 测量与初始重建
谱坐标构建 | 用训练协方差 log-det 的条件增量定义归一化频率坐标
固定支撑日程 | 按 dyadic 目标把坐标增量映射为逐级扩张的嵌套 Fourier 支撑
展开重建 | 将中间重建投影到当前支撑，并把更新条件化于支撑转移
输出结果 | 扩张至全谱的最终 MRI 重建，适配 Transformer 与卷积骨干
```

**图意说明**：流程用训练协方差预先排好频率顺序和固定支撑，展开网络只需在当前支撑内更新，再逐级放开到全谱。

## 为什么入选趋势线

- **趋势：高效展开网络的训练再设计。** 与 [FLAT](58-flat.md) 同属「不改骨干，改每一级做什么」。STAIRS 的出发点更贴近 MRI 物理：每一级不需要估计全部未测频率，先管低频、逐级放开。
- **关键新意**：用训练集协方差的 log-det 得分把频率排序成归一化谱坐标，dyadic 日程预先映射成固定支撑；推理时直接用预计算日程，取代前人 PDAC 里的支撑预测网络。
- **论文报告的数字**：相对 HUMUSNet 与 NAFNet 两个宿主，PSNR 提升 0.12–0.60 dB；多线圈 HUMUSNet 上 STAIRS 119.08M 参数，比 PDAC 的 141.60M 少 15.9%；仅模型前向 185.79 ms，对比 PDAC 194.64 ms、基线 177.94 ms（即比基线慢约 8 ms）；fastMRI↔Stanford2D 跨数据集迁移 PSNR 提升 0.15–1.06 dB，相对 PDAC 在两个方向分别高 1.36 与 1.52 dB；仅支撑投影就使 PSNR 从 37.36 升到 37.55 dB。
- **边界**：论文只验证了 HUMUSNet 与 NAFNet 两种宿主、fastMRI 与 Stanford2D 两类数据；推理速度与基线几乎持平而非更快。

## 可以想的 idea

- 本页判断：支撑日程由训练集协方差决定，在 [SDUM](39-sdum.md) 一类多协议模型上可改为由采样模式/加速倍率条件化的日程，检验协议通用性。
- 本页判断：dyadic 日程与 [FLAT](58-flat.md) 的时间轴对齐可叠加，做「频率 × 轨迹」二维日程，并比较两者哪个对高加速倍数更关键。

## 链接

- [arXiv:2611.10260](https://arxiv.org/abs/2611.10260)
- [arXiv HTML 全文](https://arxiv.org/html/2611.10260)
