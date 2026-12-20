# 56｜PDMR：从单次 k 空间测量前瞻重建动态 3D MRI，只在线优化一个运动隐变量

**论文**：Prospective Dynamic 3D MRI Reconstruction via Latent-Space Motion Tracking from Single Measurement，Lixuan Chen, Zhongnan Liu, Jesse Hamilton, James M. Balter, Jeong Joon Park, Liyue Shen，CVPR 2026（CVF 论文集 pp. 5627–5636）；arXiv:2606.04249（2026-06-02）
**定位**：前瞻（prospective）动态 3D 重建、MRI 引导放疗、运动隐流形 + tri-plane、在线仅优化隐变量
**核验**：2026-12-02 依据 arXiv 摘要、CVF 论文页（确认作者与页码）及 arXiv HTML 全文（引言、方法、实验设置、结果段落）撰写；未复现；未找到代码链接，代码字段留空。

## 原文摘要

> Prospective reconstruction is crucial in many clinical applications such as MRI-guided radiotherapy, which demands accurate image reconstruction and fast motion estimation from currently acquired measurements. However, prospective reconstruction remains challenging due to ultra-sparse sampling and stringent latency requirements. In this work, we propose PDMR, a Prospective Dynamic 3D MRI Reconstruction framework with latent-space motion tracking. Our core idea is to learn an efficient and generalizable latent manifold of motion fields offline, enabling rapid online adaptation for prospective reconstruction. Specifically, we parameterize the deformation vector fields (DVFs) on a low-dimensional manifold, effectively reducing the search space for fast online adaptation, and employ a tri-plane representation to achieve geometry-aware and memory-efficient encoding of 3D motion. Experiments on both XCAT digital phantoms and in-house abdominal MRI datasets demonstrate that PDMR achieves high-fidelity and temporally consistent reconstruction across multiple prospective scenarios (Immediate and After-2min), outperforming state-of-the-art retrospective and online methods. Our results suggest a promising pathway toward ultra-fast, motion-aware prospective MRI reconstruction in clinical practice.

## 中文摘要

> 前瞻重建在 MRI 引导放疗等临床应用中至关重要，它要求从当前正在采集的测量中得到准确的图像重建与快速的运动估计。但超稀疏采样与严格的时延要求使前瞻重建很困难。本文提出 PDMR，一个带隐空间运动跟踪的前瞻动态 3D MRI 重建框架。核心思想是离线学习一个高效且可泛化的运动场隐流形，使在线前瞻重建能够快速适配。具体地，把形变向量场（DVF）参数化到低维流形上，缩小在线适配的搜索空间，并用 tri-plane 表示对 3D 运动做几何感知且省显存的编码。在 XCAT 数字模体与院内腹部 MRI 数据上，PDMR 在多种前瞻场景（即时与 2 分钟后）下取得高保真、时间一致的重建，优于最先进的回顾式与在线方法。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | MRI 引导放疗等场景需要前瞻重建与快速运动估计
现有做法 | 主流动态 MRI 先采完整段数据，再做回顾式重建
关键缺口 | 超稀疏采样与严格时延要求下，从头重建 3D 图像来不及
核心矛盾 | 在线需要快速适配当前运动状态，但运动场搜索空间过大
本文切口 | PDMR 离线学习运动场隐流形，在线只优化低维隐变量
```

**图意说明**：这条链把临床对「此刻图像」的需求与回顾式重建、全空间运动估计的高延迟对照，引出隐空间运动跟踪的切入点。

### 论文框架图

```pipeline
输入数据 | 单次欠采样 k 空间测量与当前扫描上下文
离线先验 | 用 tri-plane 生成器把低维隐变量映射为形变向量场
在线适配 | 冻结映射网络，仅优化当前测量的低维运动隐变量
运动跟踪 | 借助隐空间运动状态更新当前 3D 解剖表示
最终输出 | 高保真、时间一致的前瞻动态 3D MRI 重建
```

**图意说明**：离线阶段把运动场压缩到低维流形，在线阶段只估计隐变量即可跟踪运动；这样把重建问题转为快速的状态估计。

## 为什么入选趋势线

- **趋势：动态重建与前瞻/低时延。** 以往动态 MRI 的主流是回顾式：采完整段数据再重建。放疗引导要的是「此刻」的图。PDMR 把问题改写为：离线学一个运动隐流形，在线只需根据单次 k 空间测量估计当前运动状态，而不是从头重建一幅 3D 图像。
- **关键新意**：（1）DVF 由隐变量 $z$ 经 tri-plane 生成器与解码器映射得到，采用 auto-decoder 形式同时优化隐码与映射网络；（2）在线阶段冻结映射网络，只优化低维隐变量——是「测试时适应」的极简形态，与 [D2SA](44-d2sa.md) 的低维调制同源。
- **论文报告的数字**：数据为 XCAT 模体（呼吸周期 3.97 s、时间分辨率 170 ms/帧）与院内 10 分钟黄金角堆叠星形径向 DCE-MRI（3500 条 spoke，每条 170 ms）；两种前瞻场景 Immediate 与 After-2min 下，论文称在 XCAT 与院内数据上均优于所有基线，院内数据比 MR-MOTUS 高约 2 dB；离线训练范围之外 3 mm 位移偏移时仍达 38.80 dB PSNR。
- **边界**：训练数据是患者专属的时间连续稀疏测量，不是跨患者通用模型；腹部呼吸运动之外（心脏、不规则运动）未验证。

## 可以想的 idea

- 本页判断：把运动隐流形做成跨患者的共享先验 + 患者专属的低秩修正，对应 [SDUM](39-sdum.md) 一类大模型在动态协议上的泛化问题。
- 本页判断：在线优化隐变量的结果天然带不确定度（多起点的离散度），可用于放疗中「运动估计是否可信」的在线判据。

## 链接

- [arXiv:2606.04249](https://arxiv.org/abs/2606.04249)
- [CVF 论文页](https://openaccess.thecvf.com/content/CVPR2026/html/Chen_Prospective_Dynamic_3D_MRI_Reconstruction_via_Latent-Space_Motion_Tracking_from_CVPR_2026_paper.html)
