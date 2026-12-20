# DuDoRNet

## 原文摘要

> MRI with multiple protocols is commonly used for diagnosis, but it suffers from a long acquisition time, which yields the image quality vulnerable to say motion artifacts. To accelerate, various methods have been proposed to reconstruct full images from under-sampled k-space data. However, these algorithms are inadequate for two main reasons. Firstly, aliasing artifacts generated in the image domain are structural and non-local, so that sole image domain restoration is insufficient. Secondly, though MRI comprises multiple protocols during one exam, almost all previous studies only employ the reconstruction of an individual protocol using a highly distorted undersampled image as input, leaving the use of fully-sampled short protocol (say T1) as complementary information highly underexplored. In this work, we address the above two limitations by proposing a Dual Domain Recurrent Network (DuDoRNet) with deep T1 prior embedded to simultaneously recover k-space and images for accelerating the acquisition of MRI with a long imaging protocol. Specifically, a Dilated Residual Dense Network (DRDNet) is customized for dual domain restorations from undersampled MRI data. Extensive experiments on different sampling patterns and acceleration rates demonstrate that our method consistently outperforms state-of-the-art methods, and can reconstruct high-quality MRI.

*来源：arXiv:2001.03799（https://arxiv.org/abs/2001.03799）。逐字原文，未改写、未压缩。*

## 中文摘要

> 包含多种协议的 MRI 常用于诊断，但它存在采集时间长的缺点，这使得图像质量容易受到诸如运动伪影的影响。为了加速，人们提出了各种方法，从欠采样的 k-space 数据中重建出完整图像。然而，这些算法在两个主要方面存在不足。首先，在图像域中产生的混叠伪影是结构性的且非局部的，因此仅靠图像域复原是不够的。其次，尽管 MRI 在一次检查中会包含多种协议，但几乎所有先前研究都只采用单个协议的重建，把高度失真的欠采样图像作为输入，而将全采样的短协议（例如 T1）用作互补信息这一点则极少被探索。在这项工作中，我们通过提出一种嵌入了深度 T1 先验的双域循环网络（Dual Domain Recurrent Network，DuDoRNet），来同时恢复 k-space 与图像，以加速长成像协议 MRI 的采集，从而解决上述两个局限。具体而言，我们定制了一个空洞残差稠密网络（Dilated Residual Dense Network，DRDNet），用于从欠采样 MRI 数据进行双域复原。在不同采样模式和加速率上的大量实验表明，我们的方法持续优于最先进的方法，并且能够重建出高质量的 MRI。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 多协议 MRI 采集时间长，常需从欠采样 k 空间加速重建完整图像
现有做法 | 多数方法只在图像域恢复单协议，或把欠采样图直接输入网络，忽略同次检查的短协议
关键缺口 | 图像域混叠伪影结构性强且非局部，单域复原不足；全采样 T1 的互补信息未被利用
核心矛盾 | 既要恢复 k 空间缺失频率，又要借助已有先验保证空间解剖一致，且不能增加采集时间
本文切口 | DuDoRNet 用深度 T1 先验驱动双域循环网络，交替恢复 k 空间与图像
```

**图意说明**：这条链先说明单协议、单域重建为何不够，再引出“双域循环 + 全采样短协议先验”的切入点。

### 论文框架图

```pipeline
输入数据 | 长协议欠采样 k 空间数据与同次检查的全采样短协议 T1 图像
阶段一：T1 先验 | 从全采样 T1 中提取解剖先验，作为目标协议重建的引导信息
阶段二：双域恢复 | 用 Dilated Residual Dense Network 分别在 k 空间与图像域恢复，经 FFT/IFFT 衔接
阶段三：循环与一致性 | 迭代交换双域结果并施加 k 空间数据一致性，逐步修正混叠
输出结果 | 长协议 MRI 的完整图像及对应 k 空间重建结果
```

**图意说明**：T1 先验贯穿两条恢复路径，网络在 k 空间与图像域之间循环并通过数据一致性约束结果；读图时抓住“域间交替”即可。

**原图图注中译**：图 2：带 SDRDB 构建模块的空洞残差稠密网络（DRD-Net）架构，模块细节见图 3。输入可以是图像域的 $x_u$ 或 k 空间的 $k_u$。卷积操作后接 ReLU。

## 论文 Pipeline 原图

![DuDoRNet 论文框架图](/papers/mri/05-dudornet-pipeline.svg)

> **原文图注**：Figure 2 : The architecture of our D ilated R esidual D ense Network ( DRD-Net ) with building modules of SDRDB shown in Figure 3 . The input can be either x u x_{u} in image domain or k u k_{u} in k-space domain. Convolution operation is followed by ReLU.

*图源：https://arxiv.org/html/2001.03799v1。原图直接取自论文，未重绘、未描摹。*

## 三分钟摘要与推荐理由

DuDoRNet 同时在 k-space 与图像域循环恢复，并利用较易获得的全采样 T1 作为深先验来重建其他协议。它展示了 MRI 多对比信息如何进入网络，而不只是把不同序列堆成通道。

## 问题与研究位置

单图像域网络难处理非局部混叠；临床同次检查又常包含多种对比。论文同时利用双域互补性和 T1 解剖先验。

## 核心方法和数据流

欠采样目标对比与 T1 先验进入循环结构；Dilated Residual Dense Network 分别执行频域和图像域恢复，域间通过 FFT/IFFT 与数据一致性连接。

## 关键实验、数据集与指标

论文比较不同采样模式、加速率和是否使用 T1 先验。精读重点是：提升来自双域、循环次数还是先验信息，三者应通过消融拆开看。

## 官方代码仓库审计

`bbbbbbzhou/DuDoRNet` 提供训练、测试、模型、网络和数据目录说明，许可证存在。环境为 Python 3.7、PyTorch 0.4.1、CUDA 10，未发现一键下载完整训练数据或官方权重说明，复现评级因此为 B。

## 资源与数据准备

数据需整理为规定的 `.mat` k-space 结构，并保证对比间配准。环境较旧，建议先做现代化兼容补丁和小数据 smoke test。

## 建议复现路径

1. 构造单个配准的 T1/T2 样本跑通前向。
2. 验证每次数据一致性后已采样点误差。
3. 对比 image-only、dual-domain、dual-domain+T1。
4. 测试先验错配或缺失时的鲁棒性。

## 建议代码阅读顺序

`train.py` / `test.py` → `models` 的训练封装 → `networks` 的 DRDNet 与循环单元 → `datasets` → `utils`。

## 可迁移思想与博士切入点

可研究未配准多对比、先验缺失、自适应先验可信度和结构“幻觉”。临床上，错误先验传播比平均 PSNR 更值得关注。

## 局限与复现风险

需要成对且对齐的多对比数据；旧环境和数据可用性是主要障碍。先验序列若含病变差异或运动，可能引入错误结构。

## 与前后论文的关联

它把 VarNet 的单任务展开扩展到双域/多对比；MC-VarNet 和 PromptMR 会更系统地处理多对比表示。

## 官方链接

- [论文](https://openaccess.thecvf.com/content_CVPR_2020/html/Zhou_DuDoRNet_Learning_a_Dual-Domain_Recurrent_Network_for_Fast_MRI_Reconstruction_CVPR_2020_paper.html)
- [代码](https://github.com/bbbbbbzhou/DuDoRNet)
