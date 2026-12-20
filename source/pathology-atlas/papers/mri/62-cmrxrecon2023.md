# 62｜CMRxRecon 2023：心脏 MRI 重建第一个公开挑战赛的完整结果与有效策略

**论文**：Jun Lyu, Chen Qin, Shuo Wang, Fanwen Wang, Yan Li 等（共 50 人，前四位共同第一作者）；*The state-of-the-art in Cardiac MRI Reconstruction: Results of the CMRxRecon Challenge in MICCAI 2023*；arXiv:2404.01082v2（2024-04-16）；正式版 *Medical Image Analysis* 2025, Vol. 101, 103485（DOI 10.1016/j.media.2025.103485，订阅制，非开放获取）。
**定位**：挑战赛总结报告（不是新方法）。cine 重建是 Task 1、T1/T2 mapping 是 Task 2；本文给出 22 支提交队伍、10 张完整表与一套「有效策略」共识，是 2023 届心脏重建的官方基线。
**精读核验**：按 arXiv v2 的 LaTeX 源码逐段对译；10 张表全部转写（含 18 队 cine 榜、11 队 mapping 榜）；表内排序矛盾、公式印刷错误、国家数口径不一致均单独标出。代码仓库只读核实了公开状态与许可证，未运行任何方法。

## 原文摘要

> Cardiac magnetic resonance imaging (MRI) provides detailed and quantitative evaluation of the heart's structure, function, and tissue characteristics with high-resolution spatial-temporal imaging. However, its slow imaging speed and motion artifacts are notable limitations. Undersampling reconstruction, especially data-driven algorithms, has emerged as a promising solution to accelerate scans and enhance imaging performance using highly under-sampled data. Nevertheless, the scarcity of publicly available cardiac k-space datasets and evaluation platform hinder the development of data-driven reconstruction algorithms. To address this issue, we organized the Cardiac MRI Reconstruction Challenge (CMRxRecon) in 2023, in collaboration with the 26th International Conference on Medical Image Computing and Computer-Assisted Intervention (MICCAI). CMRxRecon presented an extensive k-space dataset comprising cine and mapping raw data, accompanied by detailed annotations of cardiac anatomical structures. With overwhelming participation, the challenge attracted more than 285 teams and over 600 participants. Among them, 22 teams successfully submitted Docker containers for the testing phase, with 7 teams submitted for both cine and mapping tasks. All teams use deep learning based approaches, indicating that deep learning has predominately become a promising solution for the problem. The first-place winner of both tasks utilizes the E2E-VarNet architecture as backbones. In contrast, U-Net is still the most popular backbone for both multi-coil and single-coil reconstructions. This paper provides a comprehensive overview of the challenge design, presents a summary of the submitted results, reviews the employed methods, and offers an in-depth discussion that aims to inspire future advancements in cardiac MRI reconstruction models. The summary emphasizes the effective strategies observed in Cardiac MRI reconstruction, including backbone architecture, loss function, pre-processing techniques, physical modeling, and model complexity, thereby providing valuable insights for further developments in this field.

*来源：arXiv:2404.01082v2 摘要逐字引用，未改写、未压缩。正式版（MedIA 2025）摘要措辞可能有个别差异，未逐句核对。*

## 中文摘要

> 心脏磁共振成像（MRI）借助高分辨率时空成像，能对心脏的结构、功能与组织特性给出细致且定量的评估。然而，成像速度慢与运动伪影是其显著局限。欠采样重建，尤其是数据驱动算法，已成为利用高度欠采样数据加速扫描并提升成像表现的有前景方案。但是，公开可得的心脏 k 空间数据集与评测平台的稀缺，阻碍了数据驱动重建算法的发展。为解决这一问题，我们与第 26 届国际医学图像计算与计算机辅助干预会议（MICCAI）合作，于 2023 年组织了心脏 MRI 重建挑战赛（CMRxRecon）。CMRxRecon 提供了大规模的 k 空间数据集，涵盖 cine 与 mapping 原始数据，并附心脏解剖结构的详细标注。挑战赛参与热烈，吸引了 285 支以上队伍、600 余名参与者；其中 22 支队伍成功提交了进入测试阶段的 Docker 容器，7 支队伍同时提交了两个任务。所有队伍都采用基于深度学习的方法，说明深度学习已成为该问题的主导性方案。两个任务的第一名都以 E2E-VarNet 架构为骨干；相比之下，U-Net 仍是多线圈与单线圈重建中最流行的骨干。本文全面概述挑战赛设计，汇总提交结果，评述所用方法，并给出旨在启发心脏 MRI 重建模型未来发展的深入讨论。总结着重指出心脏 MRI 重建中观察到的有效策略，包括骨干架构、损失函数、预处理技术、物理建模与模型复杂度，从而为该领域的进一步发展提供有价值的洞见。

*译文：对应上方摘要逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 心脏 MRI 能定量评估结构、功能与组织特性，但扫描慢且易受运动伪影影响
现有做法 | 压缩感知与数据驱动欠采样重建可加速，但算法性能依赖训练数据的规模与质量
关键缺口 | 2023 年前心脏领域缺少公开且与挑战赛绑定的 k-space 数据集与统一评测平台
核心矛盾 | 数据驱动重建需要大规模多中心基准，而心脏原始 k-space 的获取与共享困难
本文切入点 | 组织 CMRxRecon 挑战赛，公开 cine 与 mapping 数据集、任务协议和完整排名
```

**图意说明**：这条链先说明心脏 MRI 重建为何需要数据基准，再指出该领域缺少公开评测平台。CMRxRecon 的贡献因此是把数据、任务、提交和排名组织成统一的挑战赛协议。

### 论文框架图

```pipeline
数据输入 | 300 名志愿者的心脏 cine 与 T1/T2 mapping 原始 k-space
参考重建 | 用 GRAPPA 重建全采样参考，再按均匀掩膜回顾性欠采样生成输入
任务定义 | 任务一重建 cine 各帧，任务二重建多对比度 mapping 并检查定量精度
提交评测 | 参赛队在 Synapse 验证，测试阶段提交 Docker 在统一工作站运行
结果排名 | 以多线圈与单通道中较高的 SSIM 对加速倍数平均后排名
策略总结 | 汇总榜单与有效策略，形成心脏 MRI 重建的官方基线与平台
```

**图意说明**：这张图按挑战赛的组织顺序展开：先构造配对数据，再定义任务与提交规则，最后统一评测并总结策略。这样读可以把榜单数字还原到具体的数据来源和评测口径上。

**原图图注中译**：前 10 名队伍在推理时间与评测指标上的比较。标记越大表示模型参数量越多。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 这篇的价值不是某个方法，而是**官方口径的基线**：cine 冠军 SSIM 0.990 / PSNR 46.87 dB，mapping 冠军 SSIM 0.987 / PSNR 45.48 dB / 心肌 T1-T2 RMSE 24.10，全部在 300 名健康志愿者、单中心单厂商、均匀回顾性欠采样 R=4/8/10 上测得〔论文 表 3、表 4〕。超出这个格子（多中心、非笛卡尔、未见加速倍数）的数字，本文一概没有。

三件值得带走的判断：

1. **展开网络（E2E-VarNet / vSHARP / CAMP-Net）统治榜单**。两个任务的冠军都是 E2E-VarNet 系；cine 第 4 的 tjubiit 也是 E2E-VarNet 骨架；纯图像域 CNN（insightdcu、Fzu312lab）与无数据一致性的方案集中在榜尾〔论文 §5.3.2、表 7〕。
2. **效率与精度的最优点不在冠军**。DIRECT 的 vSHARP 以 0.988 SSIM（仅低 0.002）取得 2h45min 的整批推理时间，而冠军 hellopipu 用了 15h49min〔论文 表 9〕。对上「速度第一」的研究方向，DIRECT 是比冠军更该读的实现。
3. **榜单只按 SSIM 排**，且取多线圈/单通道中较高者、R4/R8/R10 平均。这导致表 3 里名次与 PSNR 不一致（如第 6 名 Jabber 的 PSNR 35.78 低于第 7 名 SkoICIG 的 41.13），也导致 mapping 的 RMSE 排序与 SSIM 排序不一致〔论文 §5.2〕。

不推荐把它当「心脏重建方法综述」读：相关工作只有两段，方法描述是各队自述的汇编，没有横向复现或统一重训。

## 2. 问题及研究位置

心脏 MRI 慢，靠压缩感知加速的倍数有限、迭代重建耗时且正则项会伤保真度〔论文 §1.1〕。数据驱动方法能补上这一块，但其性能取决于训练集的规模与质量；而在 2023 年之前，心脏领域没有公开的、与挑战赛绑定的 k 空间数据集与评测平台——fastMRI 只有脑/膝/前列腺，Calgary-Campinas 只有脑，OCMR 与 Harvard CMR Dataverse 在视图、对比度与规模上都不足〔论文 §1.3〕。

CMRxRecon 的位置因此很明确：它是**上游重建**（而非分割/运动分析）的第一个公开基准。此前的心脏挑战赛几乎都是分割（ACDC、M&Ms、MS-CMRSeg、LAScarQS、MM-WHS）或运动分析（CMRxMotion）〔论文 §2.1〕。它要回答的问题不是「哪个网络最好」，而是「在同一份数据、同一套指标下，这个领域现在到哪一步」。

> [!NOTE]
> 挑战赛是「一次性、固定截止」的赛事，2023 年 10 月 12 日在温哥华与 MICCAI 同期举办；数据为 CC-BY 但限非商业使用〔论文 §1.4、§3.1.1〕。

## 3. 核心方法和数据流

本文没有提出新算法，它的「方法」是**挑战赛协议本身**：数据构造 → 任务定义 → 提交与评测 → 结果统计。理解这套协议，才能正确读后面的所有数字。

```pipeline
数据采集 | 32 通道心脏线圈 + 3T（MAGNETOM Vida）；cine 用 TrueFISP，SAX 5~11 层、其他视图单层，TR 3.6 ms、TE 1.6 ms，时间分辨率约 50 ms、每周期 12~25 帧；T1 用 MOLLI 4-(1)-3-(1)-2 采 9 帧，T2 用 T2prep-FLASH 采 3 帧（0/35/55 ms）
参考重建 | 全部图像先由 GRAPPA 重建为「全采样参考」，再以 R=4/8/10 的均匀掩模回顾性欠采样，得到输入-参考配对
任务定义 | Task 1 = 从欠采样 k 空间重建 cine 各帧；Task 2 = 重建 T1/T2 mapping 的多对比度帧，并额外用心肌 T1/T2 值的 RMSE 检查定量精度
提交与评测 | 验证阶段在 Synapse 在线评测；测试阶段只接受打包 Docker（每队 3 次，取最后一次），由组织者在统一工作站上运行
排名 | 取多线圈与单通道结果中较高的 SSIM，再对 R4/R8/R10 取平均；PSNR、NMSE 与 mapping RMSE 只作参考
```

三个评价指标（原文式 (1)–(3)）：

$$\operatorname{SSIM}(\hat{m}, m)=\frac{\left(2 \mu_{\hat{m}} \mu_{m}+c_1\right)\left(2 \sigma_{\hat{m} m}+c_2\right)}{\left(\mu_{\hat{m}}^2+\mu_m^2+c_1\right)\left(\sigma_{\hat{m}}^2+\sigma_m^2+c_2\right)}$$

它是亮度项（$2\mu_{\hat m}\mu_m+c_1$）、结构项（$2\sigma_{\hat m m}+c_2$）与各自的归一化分母之比；$c_1=(k_1L)^2$、$c_2=(k_2L)^2$ 只为防除零。因为对亮度/对比度的线性变化不敏感、对结构错位敏感，它被选为唯一排名指标。

$$\operatorname{PSNR}(\hat{v}, v)=10 \log_{10} \frac{\max (v)^2}{\operatorname{MSE}(\hat{v}, v)}$$

目标体数据最大强度的平方除以均方误差再取对数；$\operatorname{MSE}(\hat v,v)=\frac{1}{n}\lVert\hat v-v\rVert_2^2$，$n$ 是体数据元素总数。

$$\operatorname{NMSE}(\hat{v}, v)=\frac{\|\hat{v}-v\|_2^2}{\|v\|_2^2}$$

误差能量除以目标能量，与 PSNR 一样按**整幅体数据**而不是逐帧计算。

> [!WARNING]
> 原文式 (1) 的分子印成 $(2\mu_m\mu_m+c_1)(2\sigma_{mm}+c_2)$、分母末尾多一个撇号；上面是标准 SSIM 形式。若要与榜单数字精确对齐，必须用官方 `Evaluation` 脚本（GitHub `CmrxRecon/CMRxRecon/tree/main/Evaluation`），自己重写 SSIM 会对不上〔论文 §3.4 与代码目录核对〕。

> [!TIP]
> 「回顾性欠采样 + GRAPPA 参考」意味着两件事：参考图本身带有 GRAPPA 的重建误差，所以 PSNR 的上限不完全是物理上限；另外 R 的定义（加速倍数）不直接等于「保留行数」，ACS 行数原文未写，各队自报的 24 行未必与官方一致。复现对齐指标时这两点会直接造成 0.1–0.3 dB 的系统偏差 [推断]。

### 3.1 数据集与标注

300 名健康志愿者，120 训练 / 60 验证 / 120 测试；cine 覆盖 LAX 与 SAX 的 2CH/3CH/4CH，mapping 只在 SAX。心肌与心腔由一位 5 年以上经验的放射科医师用 ITK-SNAP 3.8.0 手工分割：LAX 四个标签（LA、RA、LV、RV），SAX 三个标签（LV 血池、LV 心肌、RV 血池），T1/T2 mapping 沿用 SAX 标注〔论文 §3.1.2〕。

### 3.2 参赛与提交

285 份注册、22 支队伍（91 人、来自 10 个国家）成功提交测试 Docker，7 支队伍两个任务都提交。评测在 Synapse 平台在线跑；测试阶段每队可交 3 个容器，取最后一次。参赛队伍里 10 支来自中国机构〔论文 §3.2、表 1〕。

> [!NOTE]
> 正文 §3.2 说 91 名参与者来自「10 个不同国家」，§5.1 又说「19 个国家与地区」；两处口径不一致，引用时需注明出处。

## 4. 论文证据与实验范围

### 4.1 完整排名（cine，18 队）

> [!WARNING]
> 原文表 3 的名次严格按 SSIM 排，因此会出现「名次高但 PSNR 低」的行（第 6 名 Jabber 的 PSNR 35.78 低于第 7 名 SkoICIG 的 41.13）。引用单一指标时不要混用列。

| 名次 | 队伍 | 方法要点 | SSIM | PSNR (dB) | NMSE |
|---|---|---|---|---|---|
| 1 | hellopipu | PromptMR（E2E-VarNet 骨架 + PromptUnet 提示去噪 + 12 级联） + 第二阶段 ShiftNet 与翻转/旋转 TTA | 0.990±0.002 | 46.873±1.424 | 0.003±0.001 |
| 2 | Direct | vSHARP（3D ADMM 展开，8 次梯度下降 DC） | 0.988±0.003 | 46.161±1.381 | 0.004±0.001 |
| 3 | clair | k-t CLAIR（x-t / x-f / k-t 三域先验 + 校准自一致） | 0.986±0.003 | 45.221±1.536 | 0.005±0.002 |
| 4 | tjubiit | 多尺度帧间信息融合 + 软 DC（E2E-VarNet 骨架） | 0.984±0.003 | 43.791±1.401 | 0.007±0.002 |
| 5 | imr | U-Net + DC | 0.983±0.003 | 43.635±1.456 | 0.007±0.002 |
| 6 | Jabber | U-Net + DC | 0.981±0.008 | 35.777±1.308 | 0.048±0.017 |
| 7 | SkoICIG | Autofocusing+ 元学习式 CS（U-Net 参数化目标函数） | 0.969±0.006 | 41.133±1.556 | 0.030±0.006 |
| 8 | Mataffine | U-Net，无 DC | 0.967±0.006 | 39.905±1.371 | 0.014±0.004 |
| 9 | OREO | Transformer + DC | 0.958±0.007 | 37.730±1.371 | 0.024±0.009 |
| 10 | feiwang | MoDL + FISTA | 0.957±0.024 | 39.196±1.439 | 0.019±0.007 |
| 11 | Fast2501 | $C^3$-Net（复值双域级联） | 0.951±0.015 | 36.443±1.905 | 0.077±0.036 |
| 12 | Edipo | CRNN + BCRNN + 轻量精修（单线圈） | 0.946±0.009 | 35.582±1.313 | 0.037±0.012 |
| 13 | hkforest | DDPM + DC | 0.945±0.008 | 35.777±1.309 | 0.048±0.017 |
| 14 | tsinghuacbir | CRNN（单线圈） | 0.923±0.012 | 36.660±1.361 | 0.030±0.010 |
| 15 | insightdcu | GNA-UNet（图像域，无 DC） | 0.921±0.015 | 34.449±1.455 | 0.056±0.022 |
| 16 | Lyu lab | NAFNet + DC | 0.913±0.019 | 32.812±1.847 | 0.093±0.051 |
| 17 | IADI-IMI | CineJENSE（双 MLP 隐式表示，逐例优化） | 0.911±0.015 | 39.048±1.822 | 0.025±0.016 |
| 18 | Fzu312lab | U-Net，无 DC | 0.793±0.098 | 25.387±2.458 | 0.588±0.344 |

〔论文 表 3；方法要点来自 §4 各小节与表 7〕

### 4.2 完整排名（mapping，11 队）

| 名次 | 队伍 | SSIM | PSNR (dB) | NMSE | 心肌 RMSE |
|---|---|---|---|---|---|
| 1 | hellopipu | 0.987±0.007 | 45.481±2.705 | 0.004±0.002 | 24.10±1.554 |
| 2 | Direct | 0.984±0.008 | 44.346±2.600 | 0.004±0.002 | 26.03±1.312 |
| 3（并列） | clair | 0.983±0.008 | 43.937±2.527 | 0.005±0.003 | 24.61±1.554 |
| 3（并列） | dbmapping | 0.983±0.008 | 44.004±2.680 | 0.005±0.003 | 27.35±1.671 |
| 4 | Jabber | 0.977±0.009 | 41.590±2.333 | 0.008±0.003 | 37.00±2.694 |
| 5 | whitealbum2 | 0.958±0.012 | 38.176±2.401 | 0.033±0.008 | 56.32±7.762 |
| 6 | SkoICIG | 0.963±0.012 | 39.403±2.436 | 0.030±0.010 | 55.48±8.514 |
| 7 | Fast2501 | 0.934±0.021 | 33.087±2.255 | 0.069±0.032 | 69.10±10.81 |
| 8 | imperial_cmr | 0.899±0.025 | 35.628±2.329 | 0.065±0.031 | 66.66±3.293 |
| 9 | IADI-IMI | 0.812±0.067 | 36.796±2.512 | 0.026±0.013 | 47.39±4.758 |
| 10 | sunnybrook | 0.771±0.085 | 33.690±2.399 | 0.047±0.025 | 60.16±8.104 |

〔论文 表 4〕

> [!CAUTION]
> 原文表 4 的排名顺序与 SSIM 数值自相矛盾：第 5 名 whitealbum2 的 SSIM 是 0.958，低于第 6 名 SkoICIG 的 0.963。这里照录原文，不作静默修正。引用名次时建议同时注明 SSIM 数值。

### 4.3 有效策略的五个维度

| 维度 | 榜单上观察到的规律 | 证据强弱 |
|---|---|---|
| 骨干 | 两个任务冠军都是 E2E-VarNet 系；U-Net 是出现最多的骨干（cine 7 队）；Transformer、DDPM、INN 各 1 队 | 强（表 3、4 与表 7、8 一致） |
| 损失 | 两个任务前 3 名都含 SSIM；cine 侧 MSE 最多，mapping 侧 MAE 与 SSIM+MAE 各占一半 | 中（样本小，且与指标对齐可能是对指标优化） |
| 预处理 | 多数「除以最大值」，少数 z-score；k 空间原始强度偏低，归一化是必要前置 | 弱（无对照实验） |
| 物理模型 | 18 队里 15 队有 DC；三支无 DC 的队伍（Mataffine、insightdcu、Fzu312lab）恰是榜尾三支 | 强（表 7 与表 3 可直接对上） |
| 复杂度 | 参数多≠慢：DIRECT 225M 参数 2h45min，clair 145GB CPU 内存但 GPU 只用 2.88GB | 中（整批计时，非单例） |

### 4.4 复杂度与显著性

- **算力口径**：统一单张 V100-32GB、40 核 Xeon E5-2698 v4、256GB 内存；表 9/10 的推理时间是**整批测试集累计**〔论文 §5.4〕。
- **Mann-Whitney U 检验**：hellopipu 与其余每个模型的 SSIM 分布差异均显著，P 值远低于 0.0001〔论文 表 5、表 6〕。显著不等于差距大，P 值主要反映样本量与方差。
- **相关性**：cine 前 5 名 SSIM 0.990→0.983 很密集，第 6 名起断层到 0.981，第 18 名 0.793。

![相同指标下，前 10 名的推理时间与参数量对比](/papers/mri/62-cmrxrecon2023-param.webp)

> **原文图注**：Comparison of top 10 teams on the inference times and evaluation metrics. The larger markers indicate more model parameters.
> **中文**：前 10 名队伍在推理时间与评价指标上的比较；标记越大表示模型参数越多。

*图源：arXiv:2404.01082v2 源码包 `CMRxRecon_SummaryPaper_Parameter.png`，转 WebP，未重绘、未改数值。*

## 5. 复现与审计重点

1. **官方代码与评测脚本**：`github.com/CmrxRecon/CMRxRecon`（MIT，2026-01 仍在更新），`Evaluation/` 下是指标实现；数据需通过 Synapse 申请。**指标对齐第一步**是先跑官方脚本复算一个已知分数，再谈复现方法。
2. **队伍代码**（GitHub API 只读核实，2026-12）：hellopipu/PromptMR（MIT）、NKI-AI/direct（Apache-2.0）、lpzhang/ktCLAIR（MIT）、vios-s/CMRxRECON_Challenge_EDIPO（MIT）、Airplaneless/cmrx（MIT）、MDL-UzL/CineJENSE（MIT）；pandafriedlich/relax_qmri_recon 与 juliadietlmeier/CMRxRecon_insightdcu **未声明许可证**；Fast2501 源码需向作者索取。Direct 的 JOSS 论文 DOI 10.21105/joss.04278 可独立引用。
3. **ACS 行数**：原文未规定，各队自报 24 行（DIRECT、Fast2501、Skolcig）。用 ESPIRiT/GRAPPA 估线圈图时这一数字直接决定敏感度图质量。
4. **参考本身是 GRAPPA 结果**：若复现时用自己的全采样数据当参考，PSNR 会系统性偏高或偏低 [推断]。
5. **mapping 的 RMSE 口径未写清**：是逐像素 T1/T2 误差还是 ROI 均值误差，原文没有说明（表 4 只给了数值与标准差）。这直接影响与榜单的对齐。
6. **参赛队名不一致**：`Direct` / `DIRECT`、`SkoICIG` / `Skolcig`、`Mataffine` / `mataffine`、`feiwang` / `flyer`、`Lyu lab` / `lyulab`，表 1、表 3、表 7 三处写法不同；做自动抓取时要建别名表。

> [!CAUTION]
> 「回顾性欠采样」意味着所有方法都在**同一分布的模拟退化**上比较。真实前瞻加速会带来不同的噪声与运动模式，本文的数字不能直接当作临床前瞻加速的性能预期。

## 6. 建议阅读顺序

1. 先读 §3 挑战赛设置（数据、任务、指标），建立口径——不看这节，后面所有数字都无法解释。
2. 再读 §5.2 的两张排名表与 §5.3 的有效策略，抓住「展开网络 + DC + SSIM 损失」这条主线。
3. 然后按需读 §4 的单队小节：做速度看 DIRECT（§4.2）、做提示/多任务看 hellopipu（§4.1）、做定量看 dbmapping（§4.4）、做无训练集看 IADI-IMI（§4.10）。
4. 最后读 §5.4 与 §6：复杂度分析与「未来方向」是 2024/2025 届的改动清单。
5. 相关工作（§2）只需扫读，它是为「此前没有重建基准」这个论点服务的。

## 7. 前后关联

- **与 2024 届（63 号 CMRxRecon2024）**：2023 只考均匀采样、单中心、健康人；2024 加入未见模态（Task 1）与 k-t Uniform/Gaussian/Radial 三掩模 R=4–24（Task 2）。2023 的榜单数字是 2024 的「同分布参照」。
- **与 PromptMR（hellopipu，2023 冠军）**：本文 §4.1 是该方法的官方描述；PromptMR+ 的后续改进（Strategy C 时间联合线圈图、梯度下降 DC、历史特征）在我们 2024 届的笔记里。
- **与 CineVN（61 号）**：CineVN 是 2022 年 MRM 的确定性展开方法（(2+1)D 卷积 + 周期 CG-DC + k-t 加权更新），未参加本届挑战赛；它的「浅层多级」路线与本文「展开级数决定推理时间」的结论方向一致。
- **与 SDUM（39 号）**：SDUM 在 2024/2025 届用单模型覆盖全协议，本文的「多对比度分区训练」正是它要取代的范式。
- **与 LoopMR（60 号）**：LoopMR 的 10.3M 参数、203–624 ms/切片延迟，可与本文表 9 的整批计时做粗略对照（不同硬件，不能直接比）。

## 8. 链接

- [arXiv 摘要](https://arxiv.org/abs/2404.01082)
- [arXiv v2 全文](https://arxiv.org/html/2404.01082v2)
- [正式版（MedIA 2025，DOI）](https://doi.org/10.1016/j.media.2025.103485)
- [PubMed 记录](https://pubmed.ncbi.nlm.nih.gov/39946779)
- [挑战赛官网](https://cmrxrecon.github.io/)
- [官方代码与评测脚本](https://github.com/CmrxRecon/CMRxRecon)
- [Synapse 数据与排行榜](https://www.synapse.org/#!Synapse:syn51471091/wiki)
- [中英全文精读](/pathology-atlas/learning/cmrxrecon2023-story.html)
- [arXiv PDF](https://arxiv.org/pdf/2404.01082v2)
