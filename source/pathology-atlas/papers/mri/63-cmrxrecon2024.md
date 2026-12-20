# 63｜CMRxRecon2024：多模态、多掩模的心脏 MRI 重建挑战赛总结

**论文**：Fanwen Wang, Zi Wang, Yan Li, Jun Lyu, Chen Qin 等 63 位作者，*Towards Modality- and Sampling-Universal Learning Strategies for Accelerating Cardiovascular Imaging: Summary of the CMRxRecon2024 Challenge*，IEEE Transactions on Medical Imaging（DOI 10.1109/TMI.2025.3641610，2025 年在线发表，卷期标注 2026 年）；本笔记读的是 arXiv:2503.03971v3（2025-12-04，15 页），与 TMI 排版稿同一版本。

**定位**：CMRxRecon2024 挑战赛（MICCAI 2024 官方竞赛）的赛后总结：330 例、6 种模态、>20 万层 k 空间的心脏 MRI 原始数据，两个任务分别是「未见模态」与「随机采样模式」，外加 12 支决赛队伍的排名、参数量、推理时间和放射科评分。

**精读核验**：正文与 8 张表、9 张图全部对照 arXiv v3 PDF 与作者 LaTeX 源码逐段核读；排名表、参数表、推理时间表逐行转写（见 §4）。未运行任何代码、未下载数据；数据许可（CC BY-NC-ND）与代码许可（MIT）来自论文正文与 GitHub 仓库页面，未在本地拉取仓库。

## 原文摘要

> Cardiovascular health is vital to human well-being, and cardiac magnetic resonance (CMR) imaging is considered the clinical reference standard for diagnosing cardiovascular disease. However, its adoption is hindered by long scan times, complex contrasts, and inconsistent quality. While deep learning methods perform well on specific CMR imaging sequences, they often fail to generalize across modalities and sampling schemes. The lack of benchmarks for high-quality, fast CMR image reconstruction further limits technology comparison and adoption. The CMRxRecon2024 challenge, attracting over 200 teams from 18 countries, addressed these issues with two tasks: generalization to unseen modalities and robustness to diverse undersampling patterns. We introduced the largest public multi-modality CMR raw dataset, an open benchmarking platform, and shared code. Analysis of the best-performing solutions revealed that prompt-based adaptation and enhanced physics-driven consistency enabled strong cross-scenario performance. These findings establish principles for generalizable reconstruction models and advance clinically translatable AI in cardiovascular imaging.

*来源：arXiv:2503.03971v3 摘要，逐字原文，未改写、未压缩。*

## 中文摘要

> 心血管健康对人类福祉至关重要，而心脏磁共振（CMR）成像被视为诊断心血管疾病的临床参考标准。然而，其推广受制于扫描时间长、对比度复杂以及图像质量不稳定。深度学习方法在特定的 CMR 成像序列上表现良好，却往往无法跨模态、跨采样方案泛化。高质量、快速 CMR 图像重建缺乏基准，进一步限制了技术比较与采用。CMRxRecon2024 挑战赛吸引了来自 18 个国家的 200 多支队伍，用两个任务回应上述问题：对未见模态的泛化，以及对多种欠采样模式的鲁棒性。我们公开了规模最大的多模态 CMR 原始数据集、一个开放的基准平台以及共享代码。对表现最佳方案的分析显示，基于提示的自适应与更强的物理驱动一致性带来了较强的跨场景性能。这些发现为可泛化的重建模型确立了原则，并推动了心血管成像中可临床转化的 AI。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 心脏 MRI 扫描时间长、对比度复杂且质量不稳定，深度学习重建多针对单一序列
现有做法 | 为每种成像序列单独训练重建模型，或只在一个模态与采样方案内评测
关键缺口 | 模型难以跨模态与跨采样方案泛化，缺少高质量快速重建的公开基准
核心矛盾 | 通用重建要求同时应对未见模态与任意欠采样，而现有基准只测单一场景
本文切口 | CMRxRecon2024 以两个泛化任务组织挑战赛并公开多模态原始数据
```

**图意说明**：这条链把临床 CMR 重建的泛化难题拆成未见模态与多样采样两类，说明挑战赛为何用两个任务分别考察它们。

### 论文框架图

```pipeline
模型输入 | 330 例心脏 MRI 原始 k-space、多模态数据与多种回顾性欠采样掩模
任务划分 | Task 1 考未见模态泛化，Task 2 考多种随机采样模式下的鲁棒性
统一评测 | 在统一硬件与隐藏测试集上计算成功率加权指标，并对前五名做放射科评分
方案比较 | 汇总 12 支决赛队伍的方法构成、参数量、推理时间与重建性能
最终输出 | 给出排名、算力对照表与可泛化重建原则，公开数据、基准平台与代码
```

**图意说明**：两个任务共享同一套数据与评分流程，因此不同队伍的泛化能力、算力开销与放射科观感可以在同一口径下直接比较。

## 1. 三分钟摘要与推荐理由

这篇不是方法论文，而是一份「赛后审计报告」：它把 2024 年那场比赛的赛制、数据、评分口径、12 支队伍的完整排名和算力开销一起摊开。对做心脏 cine 重建的人，它的价值集中在三处。

第一，**它给出了唯一一份可信的横向算力表**。所有 docker 提交都在同一台机器上跑（Intel Xeon E5-2698 v4 + 单卡 Tesla V100-DGXS-32GB），所以 `t_frame`、`t_vol`、能耗、吞吐是可比的——这在重建论文里极少见。表 VII/VIII 显示：推理时间主要由「是否做展开迭代」决定，而不是参数量；M5（SJTU-CMR，31 M 参数，E2E-VarNet）在 Task 1 只花 0.13 s/slice，是 245 M 的冠军 M1（0.38 s/slice）的三分之一。

第二，**它用两个任务把「通用」拆成了两种不同的泛化**：Task 1 考「训练时没见过的模态」（2D flow、black-blood 完全不出现），Task 2 考「训练时见过但组合没见过的采样」（uniform / Gaussian / pseudo-radial，4×–24×，单一模型全吃）。这两个设定对应两种完全不同的工程投入，论文自己也承认 Task 1 允许「每个加速倍数训一个模型」，所以 Task 1 的「通用」只是模态维的通用。

第三，**它暴露了 SSIM 与放射科评分的不一致**。在主动脉矢状位这一格，重建图的放射科分数（4.7）高于参考图（3.0–3.3），而 SSIM 反而下降——原因是参考本身是 2× GRAPPA 重建，带残余伪影。这条观察对任何「以 GRAPPA 参考为金标准」的训练与评测都是直接警告。

> [!IMPORTANT]
> 如果只带走一句话：在这场比赛里，**「薄而浅的展开网络 + 强数据一致性」在每毫秒精度上打得过深展开大模型**（M5：31 M / 0.13 s / SSIM 0.964；M1：245 M / 0.38 s / 0.980）。换算成我们关心的口径，M5 用约 1/3 的延迟换 0.016 SSIM。这正是轻量档路线的外部证据，但它也说明这 0.016 不是免费的。

## 2. 问题及研究位置

临床 CMR 一次检查要扫多个序列（cine、T1/T2 mapping、tagging、2D flow、black-blood），每个序列有自己的脉冲序列、对比度机制和时间动态。为每个序列单独训一个重建网络，工程上不可维护；而一个网络跨序列工作时，输入分布（对比度、解剖视图、k 空间结构）差异极大。论文把「通用重建」定义为两件事：跨模态（Task 1）与跨采样（Task 2）。

它在文献里的位置很明确：这是 CMRxRecon 系列的第二届。2023 届（300 例，cine + T1/T2 mapping，单一模态重建）已经有完整总结（Lyu 等，Medical Image Analysis 2025），冠军是 PromptMR；2024 届把范围扩到 6 种模态与 7 个 cine 视图，并把评测重心从「单序列刷分」移到「分布外泛化」。表 I 把同期公开数据集排在一起比较：CMRxRecon2023/2024 与 Harvard CMR Dataverse、OCMR 提供原始 k 空间，MS-CMR、MyoPS、EMIDEC、M&Ms、ACDC 只有重建后图像——只有前两者能做「从 k 空间出发」的重建训练。

> [!NOTE]
> 论文对「modality」的定义是「采集类型」（cine、mapping 这类，脉冲序列与对比机制不同），不是 MRI 物理意义上的成像模态。Task 1 的 10 个「modality and view」实际是 6 种采集类型 × 若干视图的组合。

## 3. 核心方法和数据流

这场比赛没有提出新网络，它的「方法」是**赛制与评分**。理解这套评分，才能理解后面所有排名数字的含义。

```pipeline
数据准备 | 3T Siemens MAGNETOM Vida，330 名健康志愿者（156 男 / 174 女，平均 36 岁），2× GRAPPA 参考，按 200/60/70 划分训练 / 验证 / 测试
生成欠采样 | 从全采样 k 空间**回顾性**施加掩模：Task 1 用 2D 笛卡尔 uniform（4×/8×/10×）；Task 2 用 3D k-t uniform、Gaussian 变密度、pseudo-radial（4×–24×）
训练与提交 | 选手用公开训练集（可加 fastMRI、CMRxRecon2023 预训练，禁止私有数据），9 月提交 docker，统一在 V100 机器上跑隐藏测试集
算分 | 逐体数据先查形状与有限值，得到成功率 $w=n/N$，再用 $w$ 加权 PSNR/SSIM、用 $2-w$ 加权 NMSE
排名 | SSIM 排名与三位放射科医生的评分排名取平均；top-5 之外不做放射科评分
```

成功率 $w$ 的定义是

$$
w = \frac{n}{N},
$$

其中 $n$ 是成功重建的例数，$N$ 是该模态的总例数。它只惩罚「形状不对或含 NaN/Inf」的输出，不惩罚「重建得难看」。

加权后的指标为

$$
\mathrm{PSNR}_{\mathrm{adj}} = w \times \mathrm{PSNR}_{\mathrm{mean}}, \qquad
\mathrm{SSIM}_{\mathrm{adj}} = w \times \mathrm{SSIM}_{\mathrm{mean}},
$$

对越低越好的 NMSE 则用

$$
\mathrm{NMSE}_{\mathrm{adj}} = (2-w)\times \mathrm{NMSE}_{\mathrm{mean}}.
$$

> [!TIP]
> 这套加权的设计意图是防止「只重建简单样本、把均值刷高」。$w=1$ 时三个式子都退化为原始均值；$w=0$ 时 PSNR/SSIM 归零、NMSE 翻倍。论文明确写道：**所有决赛提交都是 $w=1.0$，没有无效输出**，所以这张权重在最终排名里实际没有起作用。

放射科评分是 5 分制（5 优秀、4 好、3 一般、2 差、1 无法诊断），三位独立放射科医生各评 1000 张以上（Task 1：1230 张；Task 2：1105 张），只评前 5 名与参考图。为消除医生个人打分尺度差异，作者对每位医生的差值做 z-score：

$$
D_{mn} = R_{mn} - R_{m,\mathrm{Ref}},
$$

$$
Z_{mn} = \frac{D_{mn}-\mu_m}{\sigma_m},
$$

其中 $D_{mn}$ 是第 $m$ 位医生对第 $n$ 张重建图相对参考图的差值，$\mu_m$、$\sigma_m$ 是该医生全部差值的均值与标准差。最后把 $Z_{mn}$ 跨医生取平均（作者提到用中位数以抑制离群）。

> [!WARNING]
> 最终名次是「SSIM 名次」与「放射科名次」的平均，不是加权求和，也不是综合分数。这套规则意味着：SSIM 高但放射科评分掉一档，名次会掉两位。论文自己也承认，放射科只评前 5 名会引入选择偏差——但因为它赛前公布，最终排名必须按此执行。

## 4. 论文证据与实验范围

### 4.1 参赛与排名

200 支队伍、18 个国家注册；46 支通过验证阶段进入决赛；最终 **12 支队伍**（北美、欧洲、亚洲）在两个任务上都提交了有效结果，来自 11 个机构（电子科技大学出现两次：qiteam 与 MoemiCapy）。表 II 中 M# 为 Task 1，S# 为 Task 2，同一支队伍可同时参加两任务（CBIM、direct、imr、ITU PIMI Lab、qiteam）。

Task 1 完整排名（括号内为标准差；`*` p<0.05，`**` p<0.01，针对与第一名配对 Wilcoxon 检验）：

| 名次 | 队伍 | SSIM | PSNR (dB) | NMSE | 放射科评分 |
|---|---|---|---|---|---|
| 1 | M1. CBIM | 0.980 (0.009) | 44.80 (2.50) | 0.007 (0.004) | 4.82 (0.11) |
| 2 | M2. KNSynapse | 0.978 (0.010)** | 44.02 (2.83)** | 0.008 (0.005)** | 4.80 (0.13) |
| 3 | M3. direct | 0.977 (0.009)** | 43.94 (2.50)** | 0.008 (0.004)** | 4.80 (0.13) |
| 3 | M4. imr | 0.977 (0.011)** | 43.71 (3.09)** | 0.009 (0.005)* | 4.79 (0.11) |
| 5 | M5. SJTU_CMR_LAB | 0.964 (0.015)** | 41.30 (3.16)** | 0.015 (0.008)** | 4.74 (0.12) |
| 6 | M6. ITU PIMI Lab | 0.964 (0.017)** | 41.76 (3.19)** | 0.013 (0.008)** | 未评 |
| 7 | M7. qiteam | 0.963 (0.018)** | 41.19 (3.46)** | 0.016 (0.010)** | 未评 |
| — | Reference（GRAPPA） | 未评 | 未评 | 未评 | 4.53 (0.19) |

Task 2 完整排名：

| 名次 | 队伍 | SSIM | PSNR (dB) | NMSE | 放射科评分 |
|---|---|---|---|---|---|
| 1 | S1. CBIM | 0.977 (0.005) | 43.33 (1.22) | 0.009 (0.002) | 4.86 (0.13) |
| 2 | S2. direct | 0.974 (0.007)* | 42.58 (1.65)** | 0.011 (0.004)** | 4.83 (0.12) |
| 2 | S3. imr | 0.970 (0.007)** | 41.69 (1.44)** | 0.013 (0.004)** | 4.86 (0.12) |
| 4 | S4. CardiAxs | 0.954 (0.011)** | 39.47 (1.70)** | 0.019 (0.007)** | 4.74 (0.20) |
| 5 | S5. ITU PIMI Lab | 0.947 (0.016)** | 38.76 (2.21)** | 0.025 (0.010)** | 4.72 (0.20) |
| 6 | S6. LUMC | 0.921 (0.012)** | 33.57 (0.71)** | 0.065 (0.007)** | 未评 |
| 7 | S7. GUO_LAB | 0.903 (0.029)** | 34.23 (2.15)** | 0.059 (0.022)** | 未评 |
| 8 | S8. MoemilCapy | 0.773 (0.058)** | 29.19 (1.60)** | 0.135 (0.032)** | 未评 |
| 9 | S9. qi-team | 0.750 (0.058)** | 28.60 (1.71)** | 0.208 (0.056)** | 未评 |
| 10 | S10. SunnySD | 0.687 (0.013)** | 30.60 (0.64)** | 0.306 (0.028)** | 未评 |
| — | Reference（GRAPPA） | 未评 | 未评 | 未评 | 4.47 (0.26) |

> [!CAUTION]
> 表 III/IV 的「Reference」行没有客观指标：参考图本身就是被比较的对象。因此 PSNR 44.8 dB 是「与 2× GRAPPA 重建的差」，不是「与真实全采样 k 空间的差」。这个差别在 §4.3 的主动脉矢状位上变成了可见的矛盾。

Task 2 的差距比 Task 1 大得多（SSIM 0.977 → 0.687），说明「一个模型吃三种轨迹 × 4×–24×」确实比「一个模型吃六种模态」更难。S8 的 GNA-UNet 连物理模型（DC）都没有，掉到 0.773；S10 的 UNet + CG 也只有 0.687。

### 4.2 方法构成（表 V/VI）

12 支队伍的方法可以压成三类骨架：

- **Prompt-UNet**（M1/S1 CBIM、M2、M6/S5、S4 CardiAxs、M7/S9）：在 U-Net 的编码/解码层注入可学习 prompt 参数，按模态或采集条件调制特征。CBIM 的版本即 PromptMR+ 一脉（`Rethinking deep unrolled model`，ECCV 2024）。
- **E2E-VarNet**（M4/S3 imr、M5）：灵敏度图估计 + 图像域精修 + 软 DC 的端到端展开，是 fastMRI 基准骨架。
- **vSHARP**（M3/S2 direct）：ADMM 变量分裂 + 可学去噪器 + 可微共轭梯度（DCGD）。

其余是 U-Net / ResNet / GNA-UNet 等经典骨架。所有队伍都用 min-max 或 z-score 标准化；多数用翻转/旋转/平移增强；**几乎所有方法都带数据一致性模块**，以梯度下降（GD）或 ADMM 实现。损失函数上，Task 1 的 7 支队伍全部使用 SSIM，Task 2 的 10 支里有 9 支用 SSIM（唯一例外 S8 只用 MAE）；MAE 是第二常用项（对应 T1/T2 mapping 这类「数值即生物标志物」的任务）。

### 4.3 算力与推理时间（表 VII/VIII，完整转写）

所有提交在同一台机器上评测：Intel Xeon E5-2698 v4（40 核）、256 GB 内存、单卡 Tesla V100-DGXS-32GB。`t_vol` 是每体积秒数，`t_frame` 是每层秒数（含 I/O）。

Task 1：

| 队伍 | RAM (GB) | GPU RAM (GB) | 参数 (M) | Runtime (h) | t_vol (s/vol) | t_frame (s/slice) | 能耗 (MJ) | 吞吐 (slices/s) |
|---|---|---|---|---|---|---|---|---|
| M1. CBIM | 67.43 | 8.45 | 245 | 15.44 | 30.84 | 0.38 | 24.64 | 2.67 |
| M2. KNSynapse | 216.65 | 29.51 | 80 | 10.12 | 20.21 | 0.25 | 15.71 | 4.07 |
| M3. direct | 95.53 | 18.67 | 304 | 13.12 | 26.21 | 0.32 | 17.83 | 3.14 |
| M4. imr | 49.90 | 25.40 | 162 | 9.81 | 19.60 | 0.24 | 14.54 | 4.20 |
| M5. SJTU-CMR | 30.05 | 1.47 | 31 | 5.31 | 10.62 | 0.13 | 5.47 | 7.75 |
| M6. ITU-PIMI | 52.72 | 21.40 | 82 | 11.09 | 22.15 | 0.27 | 19.22 | 3.72 |
| M7. qiteam | 43.00 | 30.03 | 2 | 12.03 | 24.03 | 0.29 | 18.67 | 3.43 |

Task 2：

| 队伍 | RAM (GB) | GPU RAM (GB) | 参数 (M) | Runtime (h) | t_vol (s/vol) | t_frame (s/slice) | 能耗 (MJ) | 吞吐 (slices/s) |
|---|---|---|---|---|---|---|---|---|
| S1. CBIM | 98.91 | 21.20 | 245 | 17.61 | 46.18 | 0.48 | 29.07 | 2.07 |
| S2. direct | 148.04 | 31.26 | 304 | 8.77 | 22.99 | 0.24 | 13.56 | 4.17 |
| S3. imr | 34.17 | 31.35 | 162 | 10.90 | 28.57 | 0.30 | 17.16 | 3.35 |
| S4. CardiAxs | 32.33 | 24.07 | 267 | 11.31 | 29.66 | 0.31 | 19.24 | 3.23 |
| S5. ITU-PIMI | 45.46 | 32.00 | 82 | 9.51 | 24.92 | 0.26 | 16.48 | 3.84 |
| S6. LUMC | 37.59 | 24.63 | 14 | 27.44 | 71.96 | 0.75 | 31.01 | 1.33 |
| S7. GuoLab | 248.21 | 9.79 | 3 | 3.94 | 10.32 | 0.11 | 3.81 | 9.28 |
| S8. MoemilCapy | 134.32 | 25.89 | 124 | 2.60 | 6.82 | 0.07 | 3.03 | 14.04 |
| S9. qiteam | 73.68 | 27.97 | 2 | 16.21 | 42.50 | 0.44 | 26.75 | 2.25 |
| S10. SunnySD | 124.94 | 31.35 | 12 | 5.47 | 14.34 | 0.15 | 7.47 | 6.68 |

> [!IMPORTANT]
> 表格里最反直觉的一行是 M7：只有 **2 M** 参数，却要 0.29 s/slice、12.03 h，GPU 显存 30 GB。反过来 M5 用 31 M 参数做到 0.13 s、1.47 GB 显存。论文的解释是「展开级数决定耗时，与参数量无关」——M7 走 ADMM 展开（4 支 ADMM 队伍全部在 0.24–0.48 s），S8 不做展开但也不做 DC，反而最快（0.07 s）但精度最差。所以「快」有两种：少迭代，或少物理约束。

论文对这些数字的解读有三条，都值得记下：

1. **展开迭代推高延迟**：做展开优化的队伍 `t_frame` 普遍更长，与模型大小无关；
2. **k-t radial 在高加速下最稳**：uniform 在 24× 时 SSIM 下降、四分位距变宽；radial 全 AF 段 SSIM 最高且方差最小；Gaussian 居中（图 8）；
3. **参数量与精度弱相关**：M3（304 M）并不比 M1（245 M）好；M5（31 M）只低 0.016 SSIM 但要 1/3 时间。

### 4.4 排名稳定性与失败模式

取 SSIM 最差 5% 的样本重排（图 5a/d），名次基本不变；高加速档（Task 1 的 10×、Task 2 的 24×）下前两名仍然保持领先。失败模式被归成五类：过平滑（M1、S1、S3）、混叠伪影（M2、M5）、模糊（M3、S2、S5）、幻觉（S4）、对比度不符（M4）。

> [!WARNING]
> 「排名稳定」的证据只到图 5 的水平：最差 5% 的子集、极少量代表性病例，没有给重排后的完整名次表，也没有给置信区间。这属于定性观察，不宜当成「模型在极端病例上同样可靠」的定量结论。

### 4.5 超出参考图的现象

主动脉矢状位是唯一一个「重建图放射科评分高于参考图」的模态组合（图 6a/d：M1–M4 为 4.7、M5 为 4.3，参考 3.0；S1–S4 为 4.7、S5 为 4.0，参考 3.3）。作者的归因是：参考由 2× GRAPPA 重建，血流湍流区被平滑，且参考质量本身低于 cine；多模态联合训练让模型从高质量 cine 里学到了先验，于是「修好了」参考的缺陷。同一现象也导致 SSIM 与放射科分数反向：SSIM 衡量「像不像参考」，而这里「更像参考」等于「更差」。

三位医生的评分一致性只有中等偏低：Task 1 ICC(3,k)=0.353，Task 2 ICC(3,k)=0.379（reader-wise z 归一化后、双向混合模型）。论文把原因归为：数据集发布前已做严格质控（差图被剔除，剩下差异细微）+ 主观评价本身的多维性。

## 5. 复现与审计重点

- **数据可获得但有限制**：Synapse `syn54951257`，注册后可用，许可 CC BY-NC-ND（禁止商用、禁止演绎）。330 例、约 2 TB、>20 万层。训练/验证/测试按 200/60/70 人划分；测试集不公开。
- **代码**：`github.com/CmrxRecon/CMRxRecon2024`，MIT 许可，内容为工具箱、教程、数据处理与 model pool——**不是某支参赛队的完整方法实现**。每支队伍的方法细节要靠表 V/VI 和各自 workshop 论文（Springer LNCS《Statistical Atlases and Computational Models of the Heart. Workshop, CMRxRecon and MBAS Challenge Papers》，DOI 10.1007/978-3-031-87756-8）补齐；论文只给了 CBIM、KNSynapse、direct、ITU、LUMC、SunnySD 六处的引用。
- **评测口径**：指标在「与参考形状完全一致且无 NaN/Inf」的体数据上计算，再按模态求均值、按成功率加权。复现时必须先对齐：是否逐帧、是否含 ACS、归一化方式（论文未逐条给出脚本级定义，只给了 Synapse 排行榜入口）。
- **参考图本身的偏差**：全部指标以 2× GRAPPA 重建为金标准。这既是临床惯例，也是这批数字的上限——§4.5 的「超参考」就是它的直接后果。任何引用这里的 PSNR 做方法比较的工作都应说明这一点。
- **「通用」的边界**：Task 1 明确允许「每个加速倍数训一个模型」（4×/8×/10×各一个），只要求单模型覆盖全部模态；Task 2 才强制单模型覆盖全部轨迹与 AF。引用「一个模型通吃」时要看清是哪一维的通用。
- **算力口径**：所有队伍共用一台 V100，所以时间是可比的；但 `runtime (h)` 包含 I/O 与全部测试体积，队伍间测试体积数不同，`t_frame` 更适合横向比较。
- **未核实**：论文没有给 Task 1 每支队伍的「单模型 vs 三模型」具体配置；表 V 的 "Unrolled" 列中 M7、S9 为空，但正文说它们用 ADMM，表格与正文在这一点上不一致（可能是排版遗漏）。

## 6. 建议阅读顺序

1. 摘要 + 图 1：先看两个任务各考什么、seen/unseen 怎么分。
2. §II-B 数据与掩模 + 表 I：确认数据规模与「哪些是原始 k 空间」。
3. §II-D 评分 + 式 (1)–(3)：搞清 $w$ 加权到底影响什么（结论：决赛不影响）。
4. 表 III/IV + 图 2：排名与代表性图像。
5. 表 VII/VIII + 图 9：算力与「每毫秒精度」，这是本文对我们最有用的部分。
6. §III-E/§IV：SSIM 与放射科评分冲突、超参考现象。
7. §IV 讨论：作者对 prompt、CSM 学习、模型规模的判断。

## 7. 前后关联

- **09 PromptMR / 10 PromptMR+**：2023 届冠军与 2024 届冠军（CBIM，M1/S1）的骨架来源。本文表 V/VI 里 5 支队伍用 Prompt-UNet，是这条线在挑战赛里的直接延续。
- **04 E2E-VarNet**：imr（M4/S3）与 SJTU-CMR（M5）的骨架；本文的「31 M / 0.13 s」是这条线在心脏数据上的最快记录。
- **01 fastMRI**：E2E-VarNet 的原始基准与数据协议来源；本文的评测口径（SSIM/PSNR/NMSE + 隐藏测试集）与它同源。
- **39 SDUM**：2025 届的通用展开模型，在 CMRxRecon2024 上报告比 PromptMR+ 高 +0.55 dB；本文的 2024 榜单（M1 44.80 dB）可作为它的对照基线，但要注意两者的测试集与掩模不完全相同。
- **本站的 cine 轻量档**：本文表 VII 的 M5（31 M、0.13 s、SSIM 0.964）与我们「薄级联 + 强 DC」的方向一致；M1 的 245 M 说明挑战赛冠军路线是「深展开 + prompt」，不是「窄而浅」。

## 8. 链接

- [arXiv 摘要（v3，2025-12-04）](https://arxiv.org/abs/2503.03971)
- [arXiv 原文 PDF（v3）](https://arxiv.org/pdf/2503.03971v3)
- [IEEE TMI 正式版（DOI 10.1109/TMI.2025.3641610）](https://doi.org/10.1109/TMI.2025.3641610)
- [挑战赛官网](https://cmrxrecon.github.io/2024/Home.html)
- [官方代码与工具箱（MIT）](https://github.com/CmrxRecon/CMRxRecon2024)
- [数据（Synapse，注册后可用，CC BY-NC-ND）](https://www.synapse.org/Synapse:syn54951257/wiki/627141)
- [排行榜](https://www.synapse.org/Synapse:syn54951257/wiki/627936)
- [挑战赛论文集（Springer LNCS）](https://link.springer.com/book/10.1007/978-3-031-87756-8)
- [中英全文精读](/pathology-atlas/learning/cmrxrecon2024-story.html)
