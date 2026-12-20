# 67｜SSFL-Recon：只用欠采样数据的两阶段自监督特征学习重建

**论文**：Siying Xu, Marcel Früh, Kerstin Hammernik, Andreas Lingg, Jens Kübler, Patrick Krumm, Daniel Rueckert, Sergios Gatidis, Thomas Küstner. *Self-supervised feature learning for cardiac Cine MR image reconstruction.* IEEE Transactions on Medical Imaging 2025;44(9):3858–3869. DOI 10.1109/TMI.2025.3570226；arXiv:2505.23408v1（2025-05-29，唯一版本，arXiv 非独占许可）。

**定位**：把「没有全采样参考怎么训心脏电影重建」拆成两步——先在欠采样数据上学一个对采样不敏感的特征提取器，再用「图像一致性 + 交叉 k 空间」双损失训练同结构的展开网络；$16\times$ 回顾性欠采样下追平监督学习，并靠特征迁移到 OCMR 前瞻性数据。

**精读核验**：摘要、正文、公式、图注、两张表与 53 条参考文献均取自 arXiv v1 的 LaTeX 源码（`tmi_final_version.tex`）并对照同版本 PDF（7 页）；代码结论来自 2026-12-09 直接读取 `github.com/midas-tum/SSFL-Recon` 的仓库树与源文件。**全文未在本地运行，未下载权重、未用 GPU**，下文所有实验数字均为论文自报。

**[打开中英全文对照精读页](/pathology-atlas/learning/ssfl-recon-story.html)** — 摘要、正文、17 个编号公式、8 张图、2 张表与 53 条参考文献逐段双语对照，附术语表与代码审计提醒。

## 原文摘要

> We propose a self-supervised feature learning assisted reconstruction (SSFL-Recon) framework for MRI reconstruction to address the limitation of existing supervised learning methods. Although recent deep learning-based methods have shown promising performance in MRI reconstruction, most require fully-sampled images for supervised learning, which is challenging in practice considering long acquisition times under respiratory or organ motion. Moreover, nearly all fully-sampled datasets are obtained from conventional reconstruction of mildly accelerated datasets, thus potentially biasing the achievable performance. The numerous undersampled datasets with different accelerations in clinical practice, hence, remain underutilized. To address these issues, we first train a self-supervised feature extractor on undersampled images to learn sampling-insensitive features. The pre-learned features are subsequently embedded in the self-supervised reconstruction network to assist in removing artifacts. Experiments were conducted retrospectively on an in-house 2D cardiac Cine dataset, including 91 cardiovascular patients and 38 healthy subjects. The results demonstrate that the proposed SSFL-Recon framework outperforms existing self-supervised MRI reconstruction methods and even exhibits comparable or better performance to supervised learning up to $16\times$ retrospective undersampling. The feature learning strategy can effectively extract global representations, which have proven beneficial in removing artifacts and increasing generalization ability during reconstruction.

*来源：arXiv:2505.23408v1 源码 `abstract` 环境，逐字原文，未改写、未压缩。*

## 中文摘要

> 我们提出一种自监督特征学习辅助重建（SSFL-Recon）框架，用于 MRI 重建，以解决现有监督学习方法的局限。尽管近年来基于深度学习的方法在 MRI 重建中展现出良好性能，但大多数方法都需要全采样图像来做监督学习；考虑到呼吸或器官运动下的采集时间很长，这在实践中颇具挑战。此外，几乎所有全采样数据集都是通过对轻度加速数据集做常规重建得到的，因而可能让可达到的性能产生偏差。临床实践中大量不同加速倍数的欠采样数据集因此一直未被充分利用。为解决这些问题，我们首先在欠采样图像上训练一个自监督特征提取器，以学习对采样不敏感的特征；随后把预学到的特征嵌入自监督重建网络，协助去除伪影。实验在自建的二维心脏电影数据集上回顾性开展，包含 91 名心血管疾病患者与 38 名健康受试者。结果表明，所提出的 SSFL-Recon 框架优于现有的自监督 MRI 重建方法，在最高 $16\times$ 回顾性欠采样下甚至表现出与监督学习相当或更好的性能。该特征学习策略能有效提取全局表征，已被证明有助于在重建中去除伪影并提升泛化能力。

*译文：逐句对译上方英文摘要，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
心脏电影重建现状 | 深度学习 MRI 重建大多依赖全采样图像做监督
数据现实 | 心脏电影全采样采集耗时长、易受呼吸与运动影响
关键缺口 | 临床大量存在的是不同加速倍数的欠采样数据，未被充分利用
核心矛盾 | 没有全采样真值，是否还能训练出接近监督学习的重建网络
本文切口 | 先在欠采样数据上学特征，再用双损失训练自监督重建
```

**图意说明**：这条链从全采样参考难以获得的现实出发，指出欠采样数据未被利用的缺口，进而引出先学采样不敏感特征、再做自监督重建的两步方案。

### 论文框架图

```pipeline
输入 | 欠采样心脏电影数据，无需全采样参考
阶段一：特征学习 | 对同一欠采样图像用不同掩膜构造视图，预训练 FE-Net
阶段二：自监督重建 | 将 FE-Net 特征嵌入展开网络，对再欠采样支路做重建
训练损失 | 图像一致性损失与交叉 k 空间损失联合约束两条支路
输出 | 推理时仅需单次欠采样数据即可重建，可迁移到前瞻性数据
```

**图意说明**：按两阶段流程读，特征学习只要求欠采样数据，重建阶段用交叉 k 空间损失让两条支路互相解释测量，推理时则只需单次欠采样输入。

## 论文 Pipeline 原图

![SSFL-Recon 第一步：自监督特征学习](/papers/mri/67-ssfl-recon-feature.webp)

> **原文图注**：图 1：SSFL-Recon 框架的第一步——自监督特征学习。$\mathbf{x}_{1,u}$ 与 $\mathbf{x}_{2,u}$ 由同一受试者的 $2\times$ 并行成像欠采样图像 $\mathbf{x}_{1}$ 用两个不同掩膜生成；对比学习还额外需要来自另一名受试者的 $\mathbf{x}_{3,u}$ 构造负样本对。FE-Net 是含 $n$ 次迭代的展开网络，每次迭代的编码器输出特征 $\mathbf{r}_{j,i}$，MLP 将其投影到嵌入空间 $\mathbf{e}_{j,i}$ 后计算 VICReg 或对比损失。

*图源：arXiv 源码 `xu1.eps` 转 WebP，未重绘、未描摹。*

![SSFL-Recon 第二步：自监督重建](/papers/mri/67-ssfl-recon-pipeline.webp)

> **原文图注**：图 2：第二步——自监督重建。训练时对加速 k 空间 $\mathbf{y}$ 再切两刀得到 $\mathbf{y}_{1}$、$\mathbf{y}_{2}$，两条支路重建后分别计算图像一致性损失与交叉 k 空间损失；推理时只输入单次欠采样数据，且仍先过冻结的 FE-Net 取特征。

*图源：arXiv 源码 `xu2.eps` 转 WebP，未重绘、未描摹。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 这篇最值得带走的判断是：**「没有全采样真值」不等于「没有监督信号」。** 作者把监督信号拆成两处：特征学习阶段的「同一图像、不同采样视图应得到同一嵌入」，以及重建阶段的「两条支路应互相解释对方见过的 k 空间测量」。前者只要求欠采样数据，后者只要求已采集的 k 空间点，全流程不需要任何全采样参考。

- **问题**：现有 DL 重建大多靠全采样图像做监督；心脏电影的全采样采集时间长、易受呼吸与运动影响，而临床真正大量存在的是不同加速倍数的欠采样数据。另一方面，同一网络换加速倍数或换受试者就会掉性能。
- **做法（两步）**：第一步用对比学习或 VICReg，在「同一 $2\times$ 欠采样图像 + 两个不同再欠采样掩膜」构成的视图对上预训练 FE-Net；第二步把 FE-Net 每级编码器输出的特征拼进同结构的展开重建网络，用图像一致性损失与交叉 k 空间损失训练。
- **损失的关键设计**：交叉 k 空间损失让支路 1 的重建结果在支路 2 的掩膜下与真实测量对齐，支路 2 反之。只用图像一致性损失时网络会退化成两条相同的平滑输出，作者报告「完全无法重建」〔论文 §5.2〕。
- **结果（论文自报）**：自建数据 129 人（38 健康 + 91 患者），115 人训练、其余测试；$R=8$ 时 SSFL-Recon(c) PSNR 36.33 dB、SSIM 0.954，监督学习 35.33 dB / 0.947；$R=16$ 时 31.34 dB / 0.884，监督学习 30.96 dB / 0.881。前瞻性 OCMR（$R=10$、不微调）只有目视对比，无定量指标。

**推荐理由**：如果目标是「用现有欠采样数据把展开网络训起来」，这篇提供了一个不需要全采样参考、又比 SSDU/PARCEL 更接近监督学习的完整配方；特征学习部分可以直接迁移到任何「每级一个 UNet + DC」的展开骨干上。它的短板也清楚：数据不公开、特征只覆盖全局结构、前瞻性验证只有一个受试者一个层面。

## 2. 问题及研究位置

心脏电影重建的主流是「k 空间展开 + 可学习数据一致性 + CNN 正则」。这条路线的监督信号默认来自全采样参考，而论文指出两个现实问题：全采样数据难获得；模型对加速倍数与受试者敏感。已有的自监督路线大致分四类：

| 路线 | 代表 | 监督信号 | 留下的问题 |
|---|---|---|---|
| k 空间切分 | SSDU、multi-mask SSDU | 一部分 k 空间做 DC，另一部分做损失 | 主要针对静态图像；高维动态数据上表现受限 |
| 图像/测量一致性 | DDSS、Noise2Recon | 图像外观一致或加噪一致 | 只用图像域一致性易退化；对采样模式敏感 |
| 生成式先验 | score-based / energy-based | 噪声建模 | 依赖噪声模型，换采样模式不稳 |
| 对比学习当正则 | PARCEL 等 | 对比损失辅助训练 | 特征只当正则，不进入重建过程 |
| **SSFL-Recon** | 本文 | 视图级特征学习 + 交叉 k 空间 | 全局特征、只验证笛卡尔 VISTA、数据不公开 |

论文的位置可以一句话概括：**把「特征学习」从辅助正则提升为独立的第一步，并让第二步的重建网络显式消费这些特征。** 与 PARCEL 的差别正在这里——PARCEL 把对比损失加在重建训练里，本文先把特征学好、冻结，再拼进重建网络的瓶颈。

## 3. 核心方法和数据流

核心转换：把「没有全采样参考怎么学重建」拆成两个都能只用欠采样数据回答的问题——(i) 同一图像的两个欠采样视图是否映射到相近的嵌入？(ii) 两条支路的重建是否互相解释对方见过的测量？

第一步的视图构造是：

$$\mathbf{y}_{1}=\mathbf{A}_{1}\mathbf{x}_{1},\qquad \mathbf{y}_{2}=\mathbf{A}_{2}\mathbf{x}_{1},\qquad \mathbf{A}_{k}=\mathbf{M}_{k}\mathbf{FS}$$

$\mathbf{x}_{1}$ 是同一幅 $2\times$ 并行成像欠采样图像，$\mathbf{M}_{1}$、$\mathbf{M}_{2}$ 是两个不同种子的掩膜；伴随变换后得到两幅带不同混叠的欠采样图，作为正样本对。对比学习再取另一名受试者的 $\mathbf{x}_{3,u}$ 作负样本，且强制加速倍数差大于五。

两个特征学习损失分别是 InfoNCE 型对比损失与 VICReg：

$$\mathcal{L}_{c,i}=-\frac{1}{N}\sum_{n=1}^{N}\log\frac{\exp(\mathrm{sim}(\mathbf{e}_{1},\mathbf{e}_{2})/\tau)}{\sum_{j=1}^{2}\sum_{m=j+1}^{3}\mathrm{sim}(\mathbf{e}_{j},\mathbf{e}_{m})/\tau}$$

$$\mathcal{L}_{v,i}=\lambda s(\mathbf{e}_{1},\mathbf{e}_{2})+\mu\left[v(\mathbf{e}_{1})+v(\mathbf{e}_{2})\right]+\nu\left[c(\mathbf{e}_{1})+c(\mathbf{e}_{2})\right]$$

前者靠负样本防止坍缩，后者靠「方差下限 + 协方差去相关」防止坍缩。作者最后推荐 VICReg，因为动态 MRI 维度高，负样本对显存与计算都不友好〔论文 §5.1〕。

第二步把「再切两刀」的掩膜定义为交集：

$$\mathbf{M}_{y_{1}}=\mathbf{M}_{1}\mathbf{M}_{y},\qquad \mathbf{M}_{y_{2}}=\mathbf{M}_{2}\mathbf{M}_{y}$$

重建损失是两项之和：

$$\mathcal{L}_{recon}=\mathcal{L}_{img}+\mathcal{L}_{ksp},\qquad \mathcal{L}_{img}=(\mathbf{x}_{1}^{\prime}-\mathbf{x}_{2}^{\prime})^{\mathrm{H}}(\mathbf{x}_{1}^{\prime}-\mathbf{x}_{2}^{\prime})$$

$$\mathcal{L}_{ksp}=\sqrt{(\mathbf{y}_{1}^{\prime\prime}-\mathbf{y}_{2})^{\mathrm{H}}(\mathbf{y}_{1}^{\prime\prime}-\mathbf{y}_{2})+\zeta}+\sqrt{(\mathbf{y}_{2}^{\prime\prime}-\mathbf{y}_{1})^{\mathrm{H}}(\mathbf{y}_{2}^{\prime\prime}-\mathbf{y}_{1})+\zeta}$$

```pipeline
造视图 | 训练：对加速 k 空间 $\mathbf{y}$ 用 $\mathbf{M}_1,\mathbf{M}_2$ 再欠采样，得到 $\mathbf{y}_1,\mathbf{y}_2$ 及有效掩膜 $\mathbf{M}_{y_1},\mathbf{M}_{y_2}$
取特征 | 两幅零填充图像分别过冻结的 FE-Net，得到每级编码器特征 $\mathbf{r}_{1,i},\mathbf{r}_{2,i}$
重建 | 第 $i$ 级把 $\mathbf{r}_{j,i}$ 沿通道拼到重建 UNet 瓶颈，残差更新后过 DC 层 $\mathbf{x}_{dc,i}=\mathbf{x}_i-\lambda\mathbf{A}^{\mathrm{H}}(\mathbf{A}\mathbf{x}_i-\mathbf{y})$
图像一致 | $\mathcal{L}_{img}$ 拉近两条支路的输出 $\mathbf{x}_1^{\prime},\mathbf{x}_2^{\prime}$，防止分叉
交叉测量 | 支路 1 的结果乘 $\mathbf{M}_{y_2}$ 后与 $\mathbf{y}_2$ 比，支路 2 的结果乘 $\mathbf{M}_{y_1}$ 后与 $\mathbf{y}_1$ 比，逼每条支路解释对方的测量
推理 | 只输入单次欠采样数据，走一条支路；FE-Net 仍参与取特征，不参与损失
```

> [!TIP]
> 把交叉 k 空间损失想成「互相批改作业」：两个人做同一份卷子（同一 k 空间），各自只拿到一部分题目（各自的掩膜）。图像一致性只要求两人答案一样，完全可以一起错；交叉项要求「你做我的题、我做你的题，且都对标准答案」，才真正逼出正确答案。

> [!WARNING]
> 论文式 (4) 的分母少了标准 InfoNCE 的 $\exp(\cdot)$，式 (5) 的第三项权重写作 $\nu$，正文却写成 $v$，而 $v(\cdot)$ 又是方差项。**按位置读项，不要按字母读**；代码里的实现与论文公式也不是逐项对应（见 §5）。

## 4. 论文证据与实验范围

**数据与协议**：自建 2D 心脏电影，1.5T MAGNETOM Aera，bSSFP，TE/TR = 1.06/2.12 ms，翻转角 52°，1.9 mm × 1.9 mm，层厚 8 mm，25 个心动相位；129 人（38 健康、91 患者），115 人训练（34 健康、81 患者），其余 14 人测试（按 129−115 推算，论文未直接写测试人数）[推断]。VISTA 欠采样；特征学习加速倍数在 $2\times$–$16\times$ 随机取，重建训练时初始欠采样固定 $2\times$、再欠采样 $2\times$–$16\times$ 随机，因此有效 $R$ 达 $2\times$–$28\times$，推理只用单次欠采样〔论文 §3.1〕。

**消融与监督学习对比（表 2，mean ± std）**：

| R | 方法 | NRMSE | PSNR (dB) | SSIM |
|---|---|---|---|---|
| $8\times$ | SSL-Recon | 0.029 ± 0.009 | 30.992 ± 2.670 | 0.892 ± 0.039 |
| $8\times$ | SSFL-Recon(c) | **0.016 ± 0.005** | **36.325 ± 2.836** | **0.954 ± 0.022** |
| $8\times$ | SSFL-Recon(v) | 0.017 ± 0.005 | 35.892 ± 2.838 | 0.951 ± 0.019 |
| $8\times$ | Supervised | 0.018 ± 0.006 | 35.326 ± 2.855 | 0.947 ± 0.025 |
| $16\times$ | SSL-Recon | 0.056 ± 0.013 | 25.371 ± 2.333 | 0.769 ± 0.053 |
| $16\times$ | SSFL-Recon(c) | 0.029 ± 0.010 | **31.344 ± 2.785** | 0.884 ± 0.041 |
| $16\times$ | SSFL-Recon(v) | **0.029 ± 0.009** | 31.229 ± 2.660 | **0.886 ± 0.031** |
| $16\times$ | Supervised | 0.030 ± 0.010 | 30.955 ± 2.677 | 0.881 ± 0.040 |

数据取自论文表 2〔论文〕。读法：**特征学习的增益随加速倍数增大而扩大**。$R=8$ 时从 30.99 到 36.33 dB（+5.3），$R=16$ 时从 25.37 到 31.34 dB（+6.0）。两种特征学习方法差距在 0.1–0.5 dB，作者据此认为二者相当，但推荐 VICReg〔论文 §5.1〕。

**与 PARCEL / SSDU 的对比**：$R=8$ 时两种 SSFL-Recon 的三项指标都优于 PARCEL 与 SSDU；SSIM 平均超过 0.95，高于 PARCEL 的 91.7% 与 SSDU 的 93.5%〔论文 §4.2.1〕。$R=16$ 时优势扩大，且与监督学习基本持平。

**前瞻性（跨数据集）**：OCMR，1.5T Avanto，SSFP，自由呼吸实时采集，时间分辨率 43.4 ms，空间分辨率 2.21 mm × 2.46 mm，层厚 8 mm，$R=10$。**不做任何训练或微调**，直接把自建数据上训练的模型用于重建；PARCEL 与 SSDU 在收缩/舒张末期仍有明显混叠，SSFL-Recon 与监督学习较干净〔论文 §4.2.2〕。但只有一名受试者、一个层面，且没有全采样参考。

**代价（表 1）**：kt-SLR 重建一个电影序列 646.8 s、无需训练；PARCEL 31.0 M 参数、训练 55 h、重建 6.56 s；SSDU 0.42 M、36 h、5.27 s；监督学习 0.42 M、25 h、4.82 s；SSL-Recon 0.42 M、68 h、5.89 s；SSFL-Recon(c) 320 k + 417 k 参数、7 h + 96 h、6.44 s；SSFL-Recon(v) 9 h + 96 h、6.44 s〔论文〕。

> [!NOTE]
> 表 1 的训练时间是「单个完整 2D 电影序列」的口径，不是全套数据；论文未给出具体 GPU 型号。因此不能把这个数字直接换算成「训练一个可用模型需要多久」。

## 5. 复现与审计重点

### 代码与可复现性（只读核对，2026-12-09）

- **仓库**：`github.com/midas-tum/SSFL-Recon`，41 个文件、约 3.8 MB，2025-03-26 创建、2025-10-17 最后推送；README 明确写「IEEE TMI 论文的官方 TensorFlow 实现」。**没有 LICENSE 文件**（GitHub API 的 license 字段为空），商用/再分发前必须联系作者。
- **目录与脚本**：`feature_learning/{models,losses,train}` 含对比学习与 VICReg 两条特征学习链路及 dummy 训练脚本；`reconstruction/` 含 `recon_model.py`（`mode='train'` 与 `mode='pred'` 两条路径）、`train_SSFL_recon.py` 与 dummy 版本；`data_loader/` 有真实与 dummy 两套数据读取；`evaluation/metrics.py` 只有 NRMSE/PSNR/SSIM 三个函数，**没有独立的推理/评估入口脚本**。
- **权重**：只有 `reconstruction/dummy_weights/weights001.tf.*`（约 2.1 MB），README 与目录名都写明是 **dummy**，不是论文结果对应的预训练权重；仓库内**没有**可复现论文数值的真实 checkpoint。
- **数据**：自建数据集「因机构数据共享限制不能公开」；README 建议改用 OCMR 或 CMRxRecon。真实数据读取器要求 `dataset/CINE2D_h5_train.csv` 等清单与形如 `(nSlices, 25, x, y, coils)` 的 `norm_img_*.txt.npy`，**仓库不含从原始 k 空间生成这些文件的预处理脚本**。
- **环境**：Python 3.7 / TensorFlow 2.6.0 / Keras 2.6.0，依赖 `merlintf`（复数卷积、ModReLU、CG 等），而 `merlintf` 不在 PyPI，需按作者另一个仓库自行编译。这是复现的第一道门槛。
- **能跑到什么程度**：两个 dummy 脚本（`train_contrastive_dummy.py`、`train_SSFL_recon_dummy.py`）可以在随机张量上走通前向与训练循环，只能验证形状与损失能算，不能验证任何论文数值。

### 论文与代码不一致之处（均已核对源文件）

| 项目 | 论文 | 代码 |
|---|---|---|
| 特征学习 epoch | 30〔§3.2〕 | `train_vicreg.py` / `train_contrastive.py` 均 `epochs=200` |
| 重建 epoch | 200〔§3.2〕 | `train_SSFL_recon.py` / dummy 均 `epochs=400` |
| 迭代级数 $n$ | 3〔§3.2〕 | 重建入口默认 `num_iter=2`；FE 模型默认 3 |
| 对比损失 | 式 (4)，对 $N$ 个样本、3 个嵌入 | `contrastive_loss.py` 构造 $3N\times 3N$ 相似度矩阵 + 块标签交叉熵，形式不同 |
| VICReg 方差 | 式 (7)(8)，按批内每维统计 | `vicreg_loss.py` 在 `axis=1`（特征维）上算方差，与「批内每维」的口径不同 |
| 共享权重 | 未明确 | 每级 UNet/DC/tau 都是独立实例（列表），不共享 |

> [!CAUTION]
> 不要直接用脚本默认值去对齐论文表格。复现时应显式传入 `num_iter=3`，并决定用 200/400 还是 30/200 的 epoch 预算；两种选择都会改变训练时间与最终指标。代码里的 `tau` 初始化为 0.1，论文未给该值。

### 复现时最容易踩的坑

1. **FE-Net 必须是冻结的**：`recon_model.py` 在加载预训练权重后把所有层设为 `trainable = False`。若忘记冻结，第二步会把第一步学到的特征一起改掉，双阶段的意义消失。
2. **有效掩膜是交集**：再欠采样只能删点，$\mathbf{M}_{y_1}$、$\mathbf{M}_{y_2}$ 都必须落在 $\mathbf{M}_y$ 内；代码用 `MulticoilForwardOp(center=True)` 保留中心行。
3. **推理只走一条支路**：`mode='pred'` 不需要第二个掩膜，也不需要计算损失；但 FE-Net 仍要跑，因此推理比 SSDU 慢约 1–1.6 s。
4. **数据格式**：`norm_img_*.txt.npy` 是「已归一化、已做线圈合并/复数处理」的图像，不是原始 k 空间；自己准备数据时要先决定归一化与线圈合并口径，否则与论文不可比。
5. **指标实现**：`evaluation/metrics.py` 逐帧计算再对时间平均，PSNR 的 `data_range` 默认取该帧幅度最大值；与其它论文的全局 data_range 口径不同，跨论文比较要小心。

> [!WARNING]
> 论文的「state-of-the-art」比较里，监督学习基线用的是与所提方法**完全相同**的网络结构和采样策略，这是公平的；但 PARCEL 参数量 31.0 M、SSDU 0.42 M，三者并不等容量。把这张表读成「同等容量下自监督更好」是不准确的。

## 6. 建议阅读顺序

1. 先读 §2.1 与图 1：把「正样本对 = 同一图像两个掩膜」「负样本对 = 另一受试者」分清。
2. 读 §2.1.1–2.1.2 的两个损失，只问一句：各自靠什么防止信息坍缩？
3. 跳到 §2.2 与图 2：交叉 k 空间损失为什么必须「用对方的掩膜」。
4. 读表 2 与图 4：先看 SSL-Recon 与 SSFL-Recon 的差距，再看与监督学习的差距。
5. 读 §5.1 关于「推荐 VICReg 而非对比学习」的理由——这是工程上最实用的一段。
6. 最后读 §5.3 的局限，再对照代码审计表决定是否值得复现。

## 7. 前后关联

- **SSDU（文献 [22]，站内未单列）**：同样只用欠采样 k 空间，但把 k 空间切成「DC 集 / 损失集」；本文的交叉项是「两条并行支路互相当损失集」，思想同源、结构不同。
- **PARCEL（文献 [33]）**：把对比损失直接加在重建训练里；本文把特征学习拆成独立第一步并冻结，这是两者最关键的差异。
- **CineVN（站内 61）**：同为心脏电影展开网络，CineVN 走「多级浅网络 + 周期 CG + 相位循环」，靠数值优化补数据一致性；本文走「特征先验 + 双损失」，不引入 CG 块。两者可以叠加：把 FE-Net 特征接到 CineVN 的每级 U-Net 入口是直接的组合实验。
- **LoopMR（站内 60）**：单块权重共享的展开网络，卖点是参数效率；本文卖点是「无全采样监督」，两者的改进轴正交，可同时使用。
- **HierAdaptMR（站内 65）**：跨中心适配器，解决的是「训练/测试中心不同」；本文用 OCMR 前瞻性数据做了一个弱版本的跨数据集验证，但没有适配器。
- **SDUM（站内 39）**：逐级线圈敏感度估计与 SWDC；本文固定 ESPIRiT 线圈图，二者在线圈图处理上相反。
- **与质检 Agent 的关系**：本文的「交叉 k 空间残差」恰好可以作为质检 Agent 的确定性证据——它本来就是「留出测量」的思想，只是这里用来训练而不是用来判定可信度。

## 8. 链接

- [DOI（IEEE 正式版）](https://doi.org/10.1109/TMI.2025.3570226)
- [IEEE Xplore 页面](https://ieeexplore.ieee.org/abstract/document/11014619)
- [arXiv 摘要页（2505.23408v1）](https://arxiv.org/abs/2505.23408)
- [arXiv PDF](https://arxiv.org/pdf/2505.23408v1)
- [官方代码（GitHub，无 LICENSE）](https://github.com/midas-tum/SSFL-Recon)
- [OCMR 数据集](https://www.ocmr.info/)
- [中英全文精读](/pathology-atlas/learning/ssfl-recon-story.html)

**证据说明**：期刊卷期页码取自作者仓库 README 的 BibTeX 与 arXiv 的 DOI 关联；正式版排版细节未逐页核对。arXiv 页面许可为「arXiv.org perpetual non-exclusive license」，期刊版权归 IEEE。本文是研究阅读材料，不是临床使用说明。
