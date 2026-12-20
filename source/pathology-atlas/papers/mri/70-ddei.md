# 70｜DDEI：用「形变 + 时间」等变性，把动态 MRI 重建变成真正的无监督问题

**论文**：Andrew Wang, Mike Davies. *Fully Unsupervised Dynamic MRI Reconstruction via Diffeo-Temporal Equivariance.* 2025 IEEE 22nd International Symposium on Biomedical Imaging (ISBI)，2025-04-14，第 1–4 页。DOI 10.1109/ISBI60581.2025.10980940；arXiv:2410.08646v2（2025-02-13 修订，4 页会议论文）。许可 CC BY-NC-SA 4.0。作者单位：爱丁堡大学工程学院成像、数据与通信研究所（Institute for Imaging, Data and Communications, School of Engineering, University of Edinburgh）。

**定位**：把「动态 MRI 没有真 GT」这件事从一句抱怨变成可训练的约束——在等变成像（EI）的损失里同时加入时间群（平移/翻转）与微分同胚群（CPAB 小形变 + 平面旋转），只用欠采样 k-t 测量训练，在 8 倍加速心脏电影数据上把无监督 PSNR 从 30.1 dB 推到 33.3 dB，逼近 36.4 dB 的 oracle 监督上限。

**精读核验**：正文、式 (1)–(3)、图 1–3、表 1–2、两条脚注与 17 条参考文献取自 arXiv:2410.08646v2 的 4 页 PDF（2025-02-13 编译）；ISBI 2025 录用与 DOI 经 arXiv 页面「Related DOI」与 Crossref 记录双向核对（会议 2025-04-14，页码 1–4）。代码结论来自 2025-12 直接只读访问 `github.com/Andrewwango/ddei`（最后推送 2025-07-25）的 README、`train.py`、`utils/` 与目录清单，未克隆、未安装、未运行。

## 原文摘要

> Reconstructing dynamic MRI image sequences from undersampled accelerated measurements is crucial for faster and higher spatiotemporal resolution real-time imaging of cardiac motion, free breathing motion and many other applications. Classical paradigms, such as gated cine MRI, assume periodicity, disallowing imaging of true motion. Supervised deep learning methods are fundamentally flawed as, in dynamic imaging, ground truth fully-sampled videos are impossible to truly obtain. We propose an unsupervised framework to learn to reconstruct dynamic MRI sequences from undersampled measurements alone by leveraging natural geometric spatiotemporal equivariances of MRI. Dynamic Diffeomorphic Equivariant Imaging (DDEI) significantly outperforms state-of-the-art unsupervised methods such as SSDU on highly accelerated dynamic cardiac imaging. Our method is agnostic to the underlying neural network architecture and can be used to adapt the latest models and post-processing approaches. Our code and video demos are at https://github.com/Andrewwango/ddei.

*来源：arXiv:2410.08646v2 摘要页，逐字原文，未改写、未压缩。*

## 中文摘要

> 从欠采样加速测量中重建动态 MRI 图像序列，对于更快、更高时空分辨率地实时成像心脏运动、自由呼吸运动以及许多其他应用至关重要。门控电影 MRI 等经典范式假设周期性，因而无法对真实运动成像。监督深度学习方法存在根本缺陷：在动态成像中，真实的全采样视频不可能获得。我们提出一个无监督框架，仅凭欠采样测量、利用 MRI 天然具有的几何时空等变性来学习重建动态 MRI 序列。动态微分同胚等变成像（Dynamic Diffeomorphic Equivariant Imaging，DDEI）在高度加速的动态心脏成像上显著优于 SSDU 等最先进的无监督方法。我们的方法与底层神经网络架构无关，可用于适配最新的模型与后处理方法。代码与视频演示见 https://github.com/Andrewwango/ddei。

*译文：对应上方英文摘要逐句对译，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 动态 MRI 需要从欠采样 k-t 测量重建高时空分辨率序列
现有做法 | 门控电影假设周期性，监督方法则以门控重建充当伪真值
关键缺口 | 真实全采样动态序列无法获得，伪真值不含真实运动
核心矛盾 | 测量算子零空间使重建不唯一，却有可用的时空等变性先验
本文切口 | 在无监督等变成像损失中加入时间群与微分同胚群
```

**图意说明**：这条链说明 DDEI 的问题根源是监督信号不成立，因而转向利用 MRI 天然的时间与形变等变性提供无监督约束。

### 论文框架图

```pipeline
输入数据 | 欠采样动态 MRI 的 k-t 测量
网络重建 | 任意重建网络从欠采样测量预测图像序列
测量一致性 | 约束重建结果经前向算子后与观测测量一致
等变约束 | 对重建施加随机时间与微分同胚变换，重投影后再重建并保持一致
训练目标 | 以测量一致性损失加等变成像损失联合训练，无需真值
推理输出 | 推理时直接由网络输出动态 MRI 序列
```

**图意说明**：框架把测量一致性约束与时空等变约束叠加成无真值损失，训练后推理仍只是一次普通网络前向。

**原图图注中译**：我们的 DDEI 无真值损失函数。$\mathbf{A}$ 是欠采样傅里叶算子，$f_\theta$ 是任意神经网络骨干，$\mathbb{T}_g$ 是随机微分同胚-时间变换（图 2）。推理时只需计算 $\hat{\mathbf{x}} = f_\theta(\mathbf{y})$。

## 论文 Pipeline 原图

![DDEI 无 GT 损失](/papers/mri/70-ddei-loss.webp)

> **原文图注**：Our DDEI ground truth-free loss function. $\mathbf{A}$ is an undersampled Fourier operator, $f_\theta$ is any neural net backbone, and $\mathbb{T}_g$ is a random diffeo-temporal transform (Fig. 2). At inference, we simply compute $\hat{\mathbf{x}} = f_\theta(\mathbf{y})$.

*图源：arXiv v2 PDF 第 2 页图 1 的 400 dpi 渲染裁剪转 WebP，未重绘、未描摹；图中文字为英文原文。*

## 1. 三分钟摘要与推荐理由

DDEI 解决的不是「网络不够强」，而是**监督信号本身不成立**：动态 MRI 无法在同一帧率下采到全采样视频，所以所有监督方法都拿门控重建当伪 GT，学到的是「门控后的平均心脏」而不是真实运动。作者的做法是把无监督逆问题里的**零空间**问题，转成**群等变性**问题：如果图像集合对某个变换群不变，那么把重建结果做一次变换、重新施加同一个欠采样算子、再重建，应当回到变换后的结果。这个约束不需要 GT，却能看到原算子零空间里的方向。

具体贡献有三点：

1. **时间群**：把时间平移与时间翻转（$T$ 阶二面体群 $\mathrm{Dih}_T$）作为不变性。心脏电影是周期性的，时间平移/翻转在语义上成立；对自由呼吸等非周期运动，时间平移仍是数据增广式的弱假设。
2. **微分同胚群**：软组织的形变近似微分同胚，用 CPAB（连续分段仿射速度场）采样小形变，再与平面旋转 $\mathrm{SO}(2)$ 组合，得到 $\mathcal{D}=\mathcal{D}'\otimes\mathcal{R}$。
3. **模型无关的损失**：$\mathcal{L}_{\text{DDEI}}=\mathcal{L}_{\text{MC}}+\alpha\,\mathcal{L}_{\text{EI}}$，任何重建网络（论文只用了 1154 参数的 2 级展开 CRNN）都能套；噪声场景把 $\mathcal{L}_{\text{MC}}$ 换成 SURE。

> [!IMPORTANT]
> 最值得带走的判断：**这篇论文的主要收益来自「时间不变性」，而不是标题里的「微分同胚」**。表 1 的消融行 `EI-R-T`（旋转 + 时间、去掉形变）已经是 33.0 dB，完整 DDEI 只多 0.3 dB（SSIM 0.860 → 0.864）。真正的大跳是 EI-Rotate 的 30.1 → 33.0，即加入时间群〔论文 表 1〕。作者没有在正文讨论这一点。

证据强度：**机制清晰、实验面窄**。只有一个数据集（CMRxRecon 2023 训练集）、单线圈、2D+t、固定 8 倍加速、12 帧；没有多线圈、3D+t、不同加速倍数或跨中心实验，也没有推理时间与参数量对比。绝对指标离监督上限还差 3.1 dB PSNR / 0.023 SSIM。它是一篇「把想法验证成立」的会议论文，不是一篇可直接进临床流程的系统论文。

## 2. 问题及研究位置

动态 MRI 的前向模型是逐帧的欠采样傅里叶测量：

$$\mathbf{y}_t^{(i)}=\mathbf{A}_t^{(i)}\mathbf{x}_t^{(i)}+\boldsymbol{\epsilon},\qquad \mathbf{A}_t^{(i)}=\mathbf{M}_t^{(i)}\mathbf{F}$$

其中 $\mathbf{M}_t$ 是逐帧的 k-t 采样掩模（笛卡尔线、径向辐条等），$\mathbf{F}$ 是二维傅里叶算子。测量数 $m=H_kW_kT$ 远小于未知数 $n=HWT$，所以逆问题病态。

论文把现有路线分成三类，并逐一指出问题：

| 路线 | 做法 | 论文指出的问题 |
|---|---|---|
| 门控电影（gated cine） | 假设心动周期重复，跨多个心动周期采集再分箱 | 忽略非周期性动力学，无法对真实运动成像 |
| 压缩感知（CS） | 手工先验 + 推理期迭代优化 | 先验需手工设计，推理慢且贵，加速倍率受限 |
| 监督深度学习 | 用门控重建当伪 GT 训练 transformer / 扩散模型 | 伪 GT 不含真实运动，属于「数据犯罪」〔文献 4〕 |
| 测量分裂（SSDU 等） | 把测量的 k 空间分成输入/损失两组 | 8 倍加速下分裂后输入极度欠采样，表 1 中 t-SSDU 只有 17.1 dB，低于零填充 |

DDEI 的位置在**等变成像**这一脉：Chen 等 2021 年的 EI 用旋转等变性做静态 MRI 无监督重建，2022 年的 Robust EI 加入 SURE 处理噪声。DDEI 把群从「平面旋转」扩到「时间二面体群 × 微分同胚」，这是它相对 EI 的唯一结构性增量。

> [!NOTE]
> 论文明确排除了测试时优化（Deep Image Prior / 隐式神经表示）与预训练扩散模型，理由是前者推理慢、后者不是「仅从测量学习」。因此表 1 的比较对象都是「训练一次、推理一次」的无监督框架。

## 3. 核心方法和数据流

核心转换只有一句话：**既然 $\mathbf{A}$ 的零空间让测量一致性无法唯一确定图像，那就用「图像集合在群 $G$ 下不变」这一先验，制造出多个不同的算子 $\mathbf{A}_g$，让它们的零空间互相补足。**

推导的关键三步是：

$$\mathbf{y}=\mathbf{A}\mathbf{x}=\mathbf{A}\cdot\mathbb{T}_{g^{-1}}\cdot\mathbb{T}_{g}(\mathbf{x})=\mathbf{A}_{g}(\mathbf{x}'),\qquad \mathbf{A}_{g}=\mathbf{A}\cdot\mathbb{T}_{g^{-1}},\quad \mathbf{x}'=\mathbb{T}_{g}(\mathbf{x})\in\mathcal{X}$$

第一，把恒等写成「先做逆变换、再做正变换」；第二，把 $\mathbb{T}_{g^{-1}}$ 吸收进算子，得到非线性算子 $\mathbf{A}_g$；第三，因为 $\mathbf{x}'\in\mathcal{X}$ 仍是合法图像，所以同一个测量 $\mathbf{y}$ 也可以看成「用 $\mathbf{A}_g$ 对另一张合法图像 $\mathbf{x}'$ 的测量」。对不同的 $g$，$\mathbf{A}_g$ 的零空间不同，联合起来就能约束原本不可见的方向。

由此得到无 GT 损失：

$$\mathcal{L}_{\text{DDEI}}(\theta;\mathbf{y})=\mathcal{L}_{\text{MC}}+\alpha\,\mathcal{L}\left(\mathbb{T}_{g}\cdot f_{\theta}(\mathbf{y}),\;f_{\theta}\left(\mathbf{A}\cdot\mathbb{T}_{g}\cdot f_{\theta}(\mathbf{y})\right)\right)$$

第一项 $\mathcal{L}_{\text{MC}}=\mathcal{L}(\mathbf{A}f_\theta(\mathbf{y}),\mathbf{y})$ 保证重建与测量一致；第二项是 EI 项：先把重建结果变换到 $\mathbb{T}_g f_\theta(\mathbf{y})$，再用同一个 $\mathbf{A}$ 重新测量，再让网络重建，最后要求它等于变换后的重建。$\alpha$ 在论文中固定为 1。

```pipeline
输入 | 欠采样 k-t 测量 $\mathbf{y}$ 与掩模 $\mathbf{M}$；单线圈、2D+t
重建 | 任意网络 $f_\theta$ 输出 $\hat{\mathbf{x}}=f_\theta(\mathbf{y})$，论文用 2 级展开 CRNN
数据一致性 | $\mathcal{L}_{\text{MC}}=\mathcal{L}(\mathbf{A}f_\theta(\mathbf{y}),\mathbf{y})$，只在已采样位置约束
采样群元素 | 从 $G=\mathcal{T}\otimes\mathcal{D}$ 抽 $g$：时间平移/翻转，加 CPAB 小形变与平面旋转
变换后重测 | 计算 $\mathbf{A}\cdot\mathbb{T}_g\cdot f_\theta(\mathbf{y})$，即把变换后的重建重新欠采样
等变损失 | 要求 $f_\theta(\mathbf{A}\mathbb{T}_g f_\theta(\mathbf{y}))=\mathbb{T}_g f_\theta(\mathbf{y})$，与 MC 相加反传
推理 | 只算 $\hat{\mathbf{x}}=f_\theta(\mathbf{y})$，不做测试时优化、不做多掩模平均
```

几个实现细节决定它能否复现：

- **时间群**：$\mathcal{T}=\mathrm{Dih}_T$，即 $T$ 个时间平移与翻转的组合，作用在 12 帧序列上；不是连续时间弯曲。
- **形变群**：$\mathcal{D}=\mathcal{D}'\otimes\mathcal{R}$，$\mathcal{D}'$ 是 CPAB 定义的连续分段仿射变换，只取「小形变」，保证近似等变而不是精确等变；$\mathcal{R}=\mathrm{SO}(2)$ 是平面旋转。
- **骨干网络**：卷积循环网络 CRNN，2 次展开迭代，1154 个参数。论文强调框架与网络无关，但所有数字都来自这个极小骨干。
- **噪声适配**：高斯噪声 $\sigma$ 下把 $\mathcal{L}_{\text{MC}}$ 换成 SURE 损失（Robust EI 的做法），它是监督 MSE 的无偏估计。
- **梯度路径**：EI 项里 $f_\theta$ 被调用两次，梯度同时穿过两次前向；显存开销约为普通监督的两倍。

> [!TIP]
> 为什么 EI 项能「看进零空间」：假设真实图像是 $\mathbf{x}$，网络重建错了零空间分量，得到 $\mathbf{x}+\mathbf{n}$，其中 $\mathbf{A}\mathbf{n}=0$。MC 项对此完全无感。但把 $\mathbf{x}+\mathbf{n}$ 做一次形变 $\mathbb{T}_g$ 后，$\mathbf{A}\mathbb{T}_g\mathbf{n}$ 一般不再为零——形变把零空间分量「搅拌」到了可测方向。于是第二次重建必须把它解释掉，网络就被迫学会零空间分量应当是什么样。

> [!WARNING]
> 论文把「近似等变」写得很轻，但这是核心近似：CPAB 只采样小形变，时间群只含离散平移/翻转。若真实运动幅度大（如自由呼吸的膈肌位移）或帧率低，$\mathbb{T}_g$ 后的图像可能不在训练分布内，EI 项的「目标」本身就不准。论文只在门控心脏 cine 上验证，没有压力测试这一点。

## 4. 论文证据与实验范围

**数据**：CMRxRecon 2023 挑战赛训练集，120 名患者按 80%/20% 划分（即 96/24 人），每人 1 个短轴切片 + 最多 3 个长轴视图（2、3、4 腔），合计 417 条 2D+t 序列；每条裁剪为 $512\times256\times12$ 帧，单线圈，8 倍加速，随机笛卡尔高斯时间独立同分布掩模（固定中心 ACS 线）。伪 GT 由全采样 k-t 做逆 FFT 与 fastMRI 标准化得到〔论文 §4〕。

**主结果（表 1，8 倍加速，测试集）**：

| 方法 | PSNR ↑ | SSIM ↑ | NMSE ↓ |
|---|---|---|---|
| ZF（零填充） | 27.1±1.6 | .686±.047 | .366±.064 |
| MC（仅测量一致性） | 27.1±1.6 | .686±.047 | .366±.064 |
| t-SSDU | 17.1±2.3 | .520±.053 | 3.89±1.26 |
| t-SSDU* | 29.4±2.5 | .710±.059 | .235±.100 |
| Phase2Phase | 27.4±2.1 | .768±.045 | .368±.150 |
| EI-Rotate | 30.1±1.5 | .798±.039 | .193±.063 |
| **DDEI（本文）** | **33.3±1.7** | **.864±.034** | **.096±.043** |
| Oracle 监督 | 36.4±1.4 | .887±.029 | .045±.015 |
| EI-R-T（消融） | 33.0±1.7 | .860±.034 | .102±.046 |

单位：PSNR 为 dB；SSIM 与 NMSE 为小数。数据取自论文表 1〔论文〕。

**噪声结果（表 2，$\sigma=3$）**：ZF 22.9/0.141/0.957；t-SSDU* 24.0/0.205/0.767；DDEI 26.8/0.274/0.392；DDEI-SURE 30.7/0.817/0.168；oracle 监督 33.6/0.845/0.086〔论文 表 2〕。加入 SURE 后 PSNR 提升 3.9 dB、SSIM 从 0.274 跳到 0.817，说明无噪声假设下训练的 DDEI 在含噪输入上几乎失效，噪声适配不是可选配件。

**消融与证据边界**：

- 表 1 只给了一个消融行 `EI-R-T`。按命名与正文的群定义，它应是「旋转 + 时间、去掉 CPAB 形变」〔推断，论文未解释这一行的确切配置〕。它已经达到 33.0 dB，说明**形变项的边际贡献约 0.3 dB / 0.004 SSIM**，而时间项相对纯旋转贡献约 2.9 dB。
- `MC` 与 `ZF` 两行在表 1 中完全相同（27.1/0.686/0.366）。这不是排版重复，而是有数学原因的：对笛卡尔掩模，零填充 $\hat{\mathbf{x}}=\mathbf{A}^{H}\mathbf{y}$ 满足 $\mathbf{A}\hat{\mathbf{x}}=\mathbf{y}$，MC 损失恰为零，因此它是 MC 目标的全局最优解之一〔本站解释〕。论文没有解释这一点，读者容易误以为 MC 基线「训练失败」。
- `t-SSDU` 在 8 倍加速下只有 17.1 dB，低于零填充 10 dB；`t-SSDU*` 用 5 个掩模的测试时平均才回到 29.4 dB。这说明分裂类方法在 8 倍加速下输入太稀疏。
- 指标之间并不完全同向：Phase2Phase 的 SSIM（.768）高于 t-SSDU*（.710），但 PSNR 更低（27.4 vs 29.4）、NMSE 更差（.368 vs .235）。单看一个指标会得到不同排名。
- 论文写「significantly outperforms」，但没有做显著性检验、没有置信区间，$\pm$ 的含义（跨切片还是跨患者）也未说明。

> [!CAUTION]
> 这里的「无监督」只指**训练不需要 GT**，评估仍然用门控全采样数据做伪 GT。论文自己在结论里承认：伪 GT 模拟的测量不是真实原始 k-t 空间，未来应改用原始 k-t 数据并用放射科医生评分。因此 33.3 dB 不能直接外推到「非门控真实运动」场景。

## 5. 复现与审计重点

### 代码与可复现性

只读核对 `github.com/Andrewwango/ddei`（2025-07-25 最后推送，仓库约 59.6 MB）：

- **目录结构**：根目录有 `README.md`、`train.py`（5.2 KB，训练 + `trainer.test` 评估）、`demo.ipynb`（784 KB）、`_quarto.yml`（网站配置）、`data/`、`models/`、`utils/`、`img/`、`docs/`。
- **训练/推理脚本**：`train.py` 是唯一入口，参数包括 `--data_dir`、`--mask`、`--loss`、`--model`、`--noise`、`--epochs`、`--batch_size`、`--seed`；默认 `mask=TimeVaryingGaussianMask08`、`loss=ddei`、`model=ArtifactRemovalCRNN`、`epochs=2`、`batch_size=1`、`seed=1`。损失分支有 `sup`、`ei-r`、`ddei`、`t-ssdu`、`t-ssdu*`、`phase2phase`；**没有 `EI-R-T` 消融分支**，表 1 那一行无法用脚本默认配置直接复现〔代码事实〕。
- **网络与损失**：代码用 `dinv.loss.EILoss((diffeo | rotate) | tempad)` 组装 DDEI 损失，`diffeo=dinv.transform.CPABDiffeomorphism`、`rotate=dinv.transform.Rotate`、`tempad=dinv.transform.ShiftTime`；骨干是 `ArtifactRemovalCRNN(CRNN(num_cascades=2))`，与论文的 2 级展开、1154 参数一致〔代码事实〕。
- **权重**：`models/ddei_pretrained_50.pth.tar`，4.5 MB，仓库直接附带；文件名含 `50`，暗示 50 个 epoch，但 README 与 `train.py` 默认只跑 2 个 epoch，论文未报告训练轮数〔代码事实 + 推断〕。
- **数据**：`data/CMRxRecon/SingleCoil/Cine/TrainingSet/` 下只有 `FullSample`（空目录占位）与 `TimeVaryingGaussianMask04/08/16` 三个掩模文件夹；数据需从 CMRxRecon 2023 的 Synapse 页面自行下载，`data/prepare_masks.ipynb` 生成掩模〔代码事实〕。
- **许可**：仓库**没有 LICENSE 文件**，GitHub API 的 `license` 字段为 `null`。按默认版权规则，代码不可默认复制、修改或再分发；论文的 CC BY-NC-SA 4.0 只覆盖文章，不覆盖代码〔代码事实〕。
- **环境**：依赖 DeepInverse、PyTorch、wandb、munch，但根目录没有 `requirements.txt` / `pyproject.toml`，版本未固定，复现需自行对齐 DeepInverse 版本〔代码事实〕。

### 审计重点

1. **表 1 的消融不完整**：只有一行 `EI-R-T`，没有「只加形变、不加时间」或「时间群分别用平移 vs 翻转」的拆分；因此「形变—时间」各自的贡献只能从两行差值推断。
2. **单线圈、2D+t、固定 8 倍**：没有多线圈（SENSE/ESPIRiT）实验，没有 3D+t，没有 4 倍/16 倍扫描，也没有跨中心测试。对心脏 cine 的实际部署，这四个缺口都要补。
3. **训练轮数与随机性**：`epochs` 默认 2，权重名暗示 50；论文没有给学习率、batch size、训练时长、GPU 型号。表 1 的 $\pm$ 是单次训练的测试集标准差，不是多次训练的方差。
4. **推理成本未报告**：1154 参数骨干的推理时间大概率很小，但论文没有给数字，无法与 SSDU/EI 的推理成本对比。
5. **伪 GT 口径**：训练用模拟欠采样测量，评估用门控全采样逆 FFT；这与真实扫描仪的噪声、线圈、运动都不一致。论文的「无监督」优势在真实原始 k-t 上是否保持，未验证。
6. **群的实现细节**：时间群作用在 12 帧上，$\mathrm{Dih}_{12}$ 只有 24 个元素；形变只取小 distortion。若把这些超参数（形变幅度、旋转范围、时间平移步长）改大，损失可能不稳定，论文没有给灵敏度分析。

> [!WARNING]
> 代码里的 `EILoss` 来自 DeepInverse，其内部实现对变换的组合顺序、$\alpha$ 的默认值、以及是否对第二次 $f_\theta$ 反传都有具体约定。论文只写「$\alpha$ 设为 1」，没有写这些；复现时应以 DeepInverse 对应版本的源码为准，不要按论文公式自行实现后再对照数字。

## 6. 建议阅读顺序

1. 先读 §2.2 与图 1，把「变换 → 重测 → 再重建 → 与变换后重建比较」这条路径走通；这是全文唯一的新机制。
2. 读 §2.1 的式 (1) 与 §4 的数据设置，确认它只处理单线圈 2D+t、8 倍加速、12 帧。
3. 看表 1：先比较 EI-Rotate 与 DDEI，再看 `EI-R-T` 消融行，自己算一下形变项到底贡献多少。
4. 看表 2：理解为什么没有 SURE 时噪声场景会崩。
5. 最后读 §5 的局限与代码的 `train.py`，判断这套损失能否迁到自己的骨干与多线圈前向模型。

## 7. 前后关联

- **Equivariant Imaging（Chen et al., ICCV 2021）**：DDEI 的直接祖先。EI 用平面旋转群做静态 MRI 无监督重建；DDEI 把群换成「时间二面体 × 微分同胚」，损失形式不变。
- **Robust EI（Chen et al., CVPR 2022）**：SURE 损失的来源。DDEI 的噪声版本就是「EI + SURE」，表 2 的 DDEI-SURE 是它的动态版。
- **SSDU / Artifact2Artifact（文献 8、5）**：测量分裂路线。DDEI 的核心论战对象，表 1 显示 8 倍加速下分裂方法失效。
- **本站 CineVN（61 号）**：同样做心脏 cine 重建，但 CineVN 是监督 + 展开网络 + CG 数据一致性，追求临床可用；DDEI 是无监督 + 极小骨干，追求「不需要 GT」这一命题。两者的实验口径（OCMR vs CMRxRecon、单/多线圈、加速倍数）不可直接比。
- **本站 CMRxRecon 2023 综述（62 号）**：DDEI 用的正是该挑战赛训练集；想了解数据划分、指标定义与挑战赛排名，先读 62 号。
- **本站 LoopMR（69 号）**：LoopMR 证明「共享块 + 迭代」能在监督设置下省参数；DDEI 证明「模型无关的损失」能在无监督设置下补零空间。两者可以组合：用 LoopMR 式共享骨干 + DDEI 损失，是自然的后续实验〔未验证设想〕。
- **物理可验证 QC Agent 方向**：DDEI 的出发点——「动态 MRI 的真 GT 不可能获得」——正是质检 Agent 不应盲信伪 GT 的 epistemology 依据。但 DDEI 仍用伪 GT 评估；若要给重建结果打可信度，应结合 k 空间留出残差（held-out residual）这类物理可验证证据，而不是只看 PSNR/SSIM。

## 8. 链接

- [arXiv 摘要（2410.08646v2）](https://arxiv.org/abs/2410.08646v2)
- [arXiv PDF](https://arxiv.org/pdf/2410.08646v2)
- [DOI（IEEE ISBI 2025 正式版）](https://doi.org/10.1109/ISBI60581.2025.10980940)
- [官方代码](https://github.com/Andrewwango/ddei)
- [作者项目页（视频演示）](https://andrewwango.github.io/ddei)
- [CMRxRecon 2023 数据（Synapse）](https://www.synapse.org/Synapse:syn51471091/wiki/622170)
- [CC BY-NC-SA 4.0 许可](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- [中英全文精读](/pathology-atlas/learning/ddei-story.html)
