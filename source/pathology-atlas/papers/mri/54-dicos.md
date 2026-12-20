# 54｜DiCoS：用离散结构先验「先选候选再精修」，3 秒级 MRI 生成式重建

**论文**：Breaking the Continuum: Discrete Distribution Learning for Structural MRI Reconstruction，Tianle Lyu, Mengjingcheng Mo, Ting Wen, Zhen Song, Zinan Xiong, Yanjie Zhu，CVPR 2026（CVF 论文集 pp. 37568–37577，2026 年 6 月）
**定位**：离散结构先验 + 候选打分 + 短扩散精修，fastMRI 膝/脑多线圈 4×/8×/12× 加速
**核验**：2026-12-02 依据 CVF 论文集页面摘要与 PDF 全文（方法、实验设置、推理时间表 Table 3）撰写；未复现；项目页目前仍是模板页，未见代码，代码字段留空。

## 原文摘要

> Anatomical structures in MRI exhibit strong spatial priors, including well-defined boundaries, low inter-subject variability, and consistent topology. These properties naturally induce clustered patterns in the latent space, which are difficult to capture using conventional continuous generative priors that assume smooth manifold distributions. To address this limitation, we propose DiCoS (Discrete-Continuous Synthesis), a generative reconstruction framework that integrates discrete structural reasoning with continuous refinement. DiCoS models an anatomy-aware discrete distribution and generates diverse reconstructions in one coarse-to-fine pass through a Discrete Prior Network (DPN). A Dual-domain Balanced Scoring (DBS) mechanism adaptively evaluates candidates using both image-domain fidelity and k-space consistency. To further enhance realism, Micro Diffusion Cycles (MDC) perform efficient score-guided refinement to enhance texture realism without disturbing global topology. Experiments on the fastMRI knee and brain datasets demonstrate that DiCoS achieves state-of-the-art reconstruction quality with sharper boundaries and improved anatomical consistency. Beyond pixel metrics, segmentation-based evaluations further confirm superior structural overlap and semantic alignment, highlighting DiCoS's advantages in anatomy-aware reconstruction. The project page is available at https://kincin.github.io/DiCoS/.

## 中文摘要

> MRI 中的解剖结构具有很强的空间先验：边界清晰、受试者间差异小、拓扑一致。这些性质会在潜空间里形成聚类，而假设流形平滑的传统连续生成先验难以刻画。为此本文提出 DiCoS（离散–连续合成），一个把离散结构推理与连续精修结合的生成式重建框架。DiCoS 通过离散先验网络（DPN）在一次由粗到细的前向中建模「解剖感知的离散分布」并生成多样候选；双域平衡打分（DBS）同时用图像域保真和 k 空间一致性自适应地评估候选；微扩散循环（MDC）做高效的得分引导精修，在不扰动全局拓扑的前提下增强纹理真实感。在 fastMRI 膝与脑数据上，DiCoS 取得最先进的重建质量，边界更锐利、解剖更一致；分割评测进一步证实其结构重叠与语义对齐更优。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | MRI 解剖结构边界清晰、拓扑一致，重建可利用强空间先验
现有做法 | 连续生成先验假设潜空间流形平滑，通常需要多步扩散迭代采样
关键缺口 | 连续先验难以刻画潜空间中的聚类结构，采样速度也受步数限制
核心矛盾 | 既要保证 k 空间测量一致性，又要快速得到结构合理且纹理真实的图像
本文切口 | 用离散结构先验生成候选，再打分并做少量扩散步骤精修
```

**图意说明**：这条链把 DiCoS 放在连续生成先验的局限上，说明为何要改成「离散候选生成 + 测量一致性打分 + 少量精修」。

### 论文框架图

```pipeline
输入数据 | 欠采样多线圈 k 空间测量
离散先验生成 | 离散先验网络 DPN 建模解剖感知离散分布，一次生成多个候选
双域打分 | DBS 结合图像域保真与 k 空间一致性为候选自适应打分
微扩散精修 | MDC 做少量得分引导扩散步骤，增强纹理真实感而不破坏拓扑
重建输出 | 选出最优候选作为最终 MRI 重建结果
```

**图意说明**：流程用一次由粗到细的生成得到多样候选，再以双域打分择优并仅做几步微扩散精修，兼顾拓扑与纹理。

## 为什么入选趋势线

- **趋势：少步 / 离散生成先验。** 扩散重建的瓶颈一直是速度与幻觉。DiCoS 的回答是：不在连续流形上走上百步，而是在离散结构空间里一次生成 $K$ 个候选，用测量一致性挑出最好的，再只做几步扩散精修。与 [MPFlow](18-mpflow.md)（少步 flow）、[SSDM-MRI](27-ssdm-mri.md)（蒸馏单步）是同一目标的不同解法；与 [AR 重建](55-nasp-mri.md) 同属「离散化」分支。
- **关键新意**：（1）用「候选 + 打分」把 k 空间一致性变成选择准则而非每步梯度；（2）精修循环只保留 $T=1\text{–}3$ 步。
- **论文报告的数字**：设置 $K=32$ 个候选、$L=64$ 步粗到细；单次推理时间 2.88 s（$T=1$）、3.06 s（$T=2$）、3.23 s（$T=3$），对比表中 MC-DDPM 11.97 s、VE-SDE 13.27 s、HFS-SDE 10.74 s、DDNM 10.36 s、AdaDiff 37.83 s、SelfRDB 7.83 s；DDN 为 2.07 s 但高加速下质量略低；评测含 4×/8×/12× 一维均匀采样（有效加速 3.23/6.25/6.83）及 MedSAM 分割一致性。
- **边界**：论文只在 fastMRI 膝/脑单一基准上验证，跨协议与分布外泛化未涉及。

## 可以想的 idea

- 本页判断：DBS 打分里的 k 空间一致性项可换成「物理可验证」的置信度，用多候选的离散度作不确定性输出，直接对接幻觉检测（参见 [MPFlow](18-mpflow.md) 的幻觉评测）。
- 本页判断：把离散码本与 [SSDM-MRI](27-ssdm-mri.md) 的单步蒸馏结合：用多候选选择做教师，蒸成无候选的单步学生。

## 链接

- [CVF 论文页](https://openaccess.thecvf.com/content/CVPR2026/html/Lyu_Breaking_the_Continuum_Discrete_Distribution_Learning_for_Structural_MRI_Reconstruction_CVPR_2026_paper.html)
- [CVF PDF](https://openaccess.thecvf.com/content/CVPR2026/papers/Lyu_Breaking_the_Continuum_Discrete_Distribution_Learning_for_Structural_MRI_Reconstruction_CVPR_2026_paper.pdf)
- [项目页（当前为模板页）](https://kincin.github.io/DiCoS/)
