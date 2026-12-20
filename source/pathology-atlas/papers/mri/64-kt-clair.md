# 64｜k-t CLAIR：x-t / x-f / k-t 三域先验轮流去伪影，再用 ACS 把 k 空间拽回自一致

**论文**：k-t CLAIR: Self-Consistency Guided Multi-Prior Learning for Dynamic Parallel MR Image Reconstruction，Liping Zhang、Weitian Chen（CUHK Lab of AI in Radiology (CLAIR)，Department of Imaging and Interventional Radiology，The Chinese University of Hong Kong）；STACOM 2023（MICCAI 2023 workshop，Springer LNCS，pp. 314–325，[DOI 10.1007/978-3-031-52448-6_30](https://doi.org/10.1007/978-3-031-52448-6_30)）；arXiv:2310.11050（v1 2023-10-17，v2 2024-01-31）
**定位**：CMRxRecon 2023 挑战赛 cine 与 T1/T2 mapping 两个赛道均获第 3 名（作者仓库 README 自述，未见官方榜单原文逐条核对）；方法上是一条「每级迭代内依次跑 x-t 近端 → k-t 补高频 → x-f 近端 → 按掩膜融合」的展开网络，k-t 分支与 ACS 分支共享参数，把校准数据显式做成一个先验
**精读核验**：2026-12-09 依 arXiv:2310.11050v2 全文读过摘要、§1–4 与 5 张图、2 张表、7 个公式、29 条参考文献，PDF 与 LaTeX 源码逐字核对；STACOM 2023 录用与页码以 Springer DOI 记录为准（[10.1007/978-3-031-52448-6_30](https://doi.org/10.1007/978-3-031-52448-6_30)，Crossref 元数据 2024）。代码侧只做只读走查：`github.com/lpzhang/ktCLAIR`（MIT，最后推送 2025-01-30）的 `ktclair/models/ktclair.py`、`ktclair_examples/ktclair_cmr.py`、`ktclair_examples/script/server_cine.sh`、`server_mapping.sh`。**未训练、未下载权重、未复现任何指标。**

## 原文摘要

> Cardiac magnetic resonance imaging (CMR) has been widely used in clinical practice for the medical diagnosis of cardiac diseases. However, the long acquisition time hinders its development in real-time applications. Here, we propose a novel self-consistency guided multi-prior learning framework named k-t CLAIR to exploit spatiotemporal correlations from highly undersampled data for accelerated dynamic parallel MRI reconstruction. The k-t CLAIR progressively reconstructs faithful images by leveraging multiple complementary priors learned in the x-t, x-f, and k-t domains in an iterative fashion, as dynamic MRI exhibits high spatiotemporal redundancy. Additionally, k-t CLAIR incorporates calibration information for prior learning, resulting in a more consistent reconstruction. Experimental results on cardiac cine and T1W/T2W images demonstrate that k-t CLAIR achieves high-quality dynamic MR reconstruction in terms of both quantitative and qualitative performance.

*来源：arXiv:2310.11050v2 PDF 摘要，逐字照录，未改写、未压缩。*

## 中文摘要

> 心脏磁共振成像（CMR）已广泛用于心脏疾病的临床诊断。然而，其漫长的采集时间阻碍了它在实时应用中的发展。本文提出一种新的自一致引导多先验学习框架，命名为 k-t CLAIR，用于从高度欠采样数据中挖掘时空相关性，以加速动态并行 MRI 重建。由于动态 MRI 具有高度时空冗余，k-t CLAIR 以迭代方式利用在 x-t、x-f 与 k-t 三个域中学到的多个互补先验，逐步重建出忠实图像。此外，k-t CLAIR 把校准信息纳入先验学习，从而得到更一致的重建。在心脏 cine 与 T1W/T2W 图像上的实验表明，k-t CLAIR 在定量与定性两个方面都实现了高质量动态 MR 重建。

*译文：对应上方摘要逐句对译，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 心脏 MRI 广泛用于诊断，但采集时间长限制了它的实时应用
现有做法 | 动态并行 MRI 从欠采样数据重建，通常只依赖单一域的先验
关键缺口 | 单一域难以同时刻画动态序列的时空与频率结构，校准信息也未被充分利用
核心矛盾 | 要从高度欠采样数据中稳定恢复高质量动态图像
本文切口 | 提出 k-t CLAIR，用自一致引导的多域先验迭代重建并纳入 ACS 校准
```

**图意说明**：这条链说明为什么要把多个域的先验串起来：动态 MRI 的时空冗余分布在 x-t、k-t、x-f 等不同域，同时 ACS 校准数据还能作为额外先验约束一致性。

### 论文框架图

```pipeline
输入 | 高度欠采样的动态并行 MRI 测量数据与 ACS 校准数据
阶段一：x-t 先验 | 在图像—时间域做近端更新，利用时空冗余恢复结构
阶段二：k-t 补全 | 在 k-t 域补全缺失高频，并与 ACS 分支共享参数
阶段三：x-f 先验 | 在图像—频率域做近端更新，再按采样掩膜融合各域结果
阶段四：迭代输出 | 重复多级迭代后做线圈合并，得到重建动态图像
输出 | 高质量动态 MR 重建图像
```

**图意说明**：每一级迭代内依次跑 x-t、k-t、x-f 三个方向的更新并按掩膜融合，末级再做线圈合并；训练损失同时约束图像重建与各级 ACS 一致。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT] 一句话直觉
> 动态心脏 MRI 的 k 空间在每个心动时相都缺大量相位编码行，但它在三个域里同时「有结构」：$x$-$t$ 有空间解剖、$x$-$f$ 有周期运动的稀疏谱、$k$-$t$ 有线圈间与帧间的信号相关。k-t CLAIR 不挑一个域，而是把三个域各配一个 CNN 近端，串在同一级迭代里轮流用一次，最后靠 ACS 分支的共享参数把预测钉回「扫描仪实测的那几条线」。

三件值得读的事：

1. **把「多先验」写成一次可展开的交替优化**：目标函数（式 2）是「数据保真 + 三个域的 $L_2$ 型学习先验」的加权和；每一次级联（cascade）按 x-t → k-t → x-f 顺序各做一次「CNN 近端 + 梯度下降数据保真」。读起来像 VarNet 的多域版，但每个域的输入表示不同（图像域、时间频率域、k 空间域）。
2. **校准信息被当成一个可训练分支，而不是一次性填零**：`kt-CNN` 与 `calib-CNN` **共享参数**，前者补缺失高频，后者只吃 ACS 并输出「应该是多少」；两者的 $L_1$ 差直接进总损失（式 7 第三项）。这是本文与「ACS 只用于估灵敏度」类做法最实质的差别〔论文 §2.2〕。代码里 ACS 分支与主分支确实是同一个 `KSpaceModule3D` 的两次前向〔代码走查〕。
3. **它是「挑战赛工程答案」而非「新机制」**：CMRxRecon 2023 的 cine 与 T1/T2 mapping 双赛道第 3 名，证据是单中心 120 例训练、20% hold-out 与官方验证集榜单，没有跨中心、没有前瞻。适合当作**动态并行 MRI 的强展开基线**与**多域融合的工程参照**，不适合当作方法学创新点来源。

> [!WARNING] 本页判断
> 这篇的价值在于「三域先验 + ACS 自一致」这套组合拳跑通了高加速动态心脏重建，并在同一套框架下同时覆盖 cine 与 T1/T2 mapping。它的短板同样明显：没有消融表（去掉某个域会掉多少完全没报）、没有参数量/推理时间、验证集指标直接抄榜单、表格口径（裁中间 1/6）不常规。要引用它的数字，先读 §4 的口径说明；要复现它的方法，先读 §5 的「论文与发布配置不一致」。

## 2. 问题及研究位置

设置：动态并行 MRI，图像序列 $\mathbf{m}\in\mathbb{C}^{N}$（$x$-$y$-$t$）由 $N_c$ 个接收线圈同时编码，测得 $\tilde{\mathbf{v}}\in\mathbb{C}^{N_cN}$（$k_x$-$k_y$-$t$）。前向模型是「灵敏度投影 → 空间傅里叶 → 欠采样掩膜」三步复合（式 1）。加速倍数 4/8/10，ACS 24 行。

已有位置（论文 §1 的原话顺序）：

- **PI（SENSE/GRAPPA）**：靠线圈冗余，加速率受硬件与几何限制。
- **CS + PI（k-t FOCUSS、k-t SLR、L+S）**：要求图像在某个已知变换域稀疏、且欠采样伪影不相干；对心脏这种周期性运动，$x$-$f$ 稀疏是常用假设，但正则权重靠手调。
- **图像域或 k 空间域的单域深度学习**：端到端快，但普遍「过度平滑」，细节被抹。
- **跨域模型（KIKI-Net、MD-Recon-Net、DIMENSION、HUMUS-Net、CAMP-Net）**：多源先验拼起来保细节，但**多数只做静态 MRI**；做动态的少数（CRNN、k-t NEXT、CineNet、互补时频网络）又多是单线圈，或多线圈但只在一个域里做。
- **本文**：三域都做 + 校准自一致 + 多线圈，落点在「动态并行」这个空档。

> [!TIP] 为什么必须是三个域，而不是两个？
> $x$-$t$ 擅长去卷褶伪影、恢复整体解剖，但它对「快速运动造成的时间模糊」无能为力；$x$-$f$ 正好把周期运动压成少数几个频率峰，适合恢复运动细节，但频率域局部性差、容易出振铃；$k$-$t$ 直接操作测量所在的域，高频插值最准，但它只对「有相邻采样支撑」的位置可信，裸补会漂。三者错位互补，串行使用比并联平均更省参数〔本站解释，非论文原话〕。

## 3. 核心方法和数据流

一句话概括转换：把「三个域各训一个网络、再想办法合并」的难题，转成「同一级迭代里三个近端轮流作用在同一条 k 空间轨迹上」的简单问题——每个网络只负责自己那一步的残差，域间通过正/反傅里叶变换对接。

```pipeline
估计灵敏度与初值 | 用 sen-CNN 从中心 k 空间估线圈灵敏度 $\mathcal{S}$，把当前 k 空间经 $\mathcal{S}^H$ 合并成线圈合并图像 $\mathbf{m}^n$，进入第 $n$ 级
x-t 图像先验 | U-Net 去伪影得到近端项，再叠加梯度下降的数据保真：$\mathbf{m}^{n+1}=\mathbf{m}^n-\eta^n\big(xt\text{-CNN}^n(\mathbf{m}^n)+\lambda^n\mathcal{S}^H\mathcal{F}_\text{s}^H(\mathcal{M}\mathcal{F}_\text{s}\mathcal{S}\mathbf{m}^n-\tilde{\mathbf{v}})\big)$
k-t 高频补全 | 4 层复值卷积在 k 空间上预测缺失高频 $\mathbf{v}^{n+1}=kt\text{-CNN}^n(\mathbf{v}^n)$；同一网络对 ACS 再前向一次得 $\mathbf{v}^{n+1}_\text{acs}=calib\text{-CNN}^n(\mathbf{v}_\text{acs})$，参数共享
x-f 时间先验 | 沿时间做 $\mathcal{F}_\text{t}$ 进入 $x$-$f$ 域，U-Net 处理后再变回来，并用同样的 GD 数据保真：$\boldsymbol{\rho}^{n+1}=\boldsymbol{\rho}^n-\zeta^n\big(xf\text{-CNN}^n(\boldsymbol{\rho}^n)+\lambda^n\mathcal{F}_\text{t}\mathcal{S}^H\mathcal{F}_\text{s}^H(\mathcal{M}\mathcal{F}_\text{s}\mathcal{S}\mathcal{F}_\text{t}^H\boldsymbol{\rho}^n-\tilde{\mathbf{v}})\big)$
按掩膜融合 | 测量到的行保留图像域结果、缺失的行采用 k-t 预测：$\mathbf{v}^{n+1}=\alpha\mathcal{M}\mathcal{F}_\text{s}\mathcal{S}\mathbf{m}^n+\beta\mathcal{M}\mathcal{F}_\text{s}\mathcal{S}\mathcal{F}_\text{t}^H\boldsymbol{\rho}^n+\gamma(1-\mathcal{M})\mathbf{v}^n$
末级出图 | 重复 12 级后做 RSS 线圈合并得 $\mathbf{m}^\ast$；训练损失为 L1 + SSIM + 各级 ACS 的 L1（式 7）
```

### 3.1 前向模型与多先验目标

$$\tilde{\mathbf{v}}=\mathcal{M}\mathcal{F}_\text{s}\mathcal{S}\mathbf{m}$$

$\mathcal{S}$ 是线圈灵敏度投影、$\mathcal{F}_\text{s}$ 是空间二维傅里叶、$\mathcal{M}$ 是采样掩膜；三者复合记为 $\mathcal{A}=\mathcal{M}\mathcal{F}_\text{s}\mathcal{S}$。这条式子本身没有新东西，它的作用是把「哪些行是实测的」固化成算子，后面所有数据保真项都基于它。

$$\min_{\mathbf{m}}\ \|\mathcal{A}\mathbf{m}-\tilde{\mathbf{v}}\|_2^2+\lambda_\text{xt}\mathcal{R}_\text{xt}(\mathbf{m};\theta_\text{xt})+\lambda_\text{xf}\mathcal{R}_\text{xf}(\mathcal{F}_\text{t}\mathbf{m};\theta_\text{xf})+\lambda_\text{kt}\mathcal{R}_\text{kt}(\mathcal{F}_\text{s}\mathbf{m};\theta_\text{kt})$$

三个正则项分别作用在 $x$-$t$、$x$-$f$、$k$-$t$ 表示上，$\mathcal{F}_\text{t}$ 是沿时间的一维傅里叶。注意：式 2 里三个 $\mathcal{R}$ 的输入分别是 $\mathbf{m}$、$\mathcal{F}_\text{t}\mathbf{m}$、$\mathcal{F}_\text{s}\mathbf{m}$，也就是「同一个物体在三种坐标系下各看一次」。$L_2$ 形式不是重点，重点是三个域都被显式建模。

> [!NOTE] 式 2 没有给出闭式解，也没有用 ADMM
> 论文直接把它拆成「交替近端 + GD」的展开网络，没有推导收敛性，也没有给出 $\lambda$ 的更新规则。$\lambda^n$ 在式 3/4 里作为每级的数据保真权重出现，但论文集没有说明它是固定的还是可学的；代码里对应的是每级一个可学标量 `dc_weight`（初值 1）〔代码走查〕。

### 3.2 四个更新式的分工

| 步骤 | 作用域 | 网络 | 更新式 | 这一级在修什么 |
|---|---|---|---|---|
| 图像增强先验 | $x$-$t$ | U-Net（3D） | 式 3，步长 $\eta^n$ | 卷褶伪影、整体解剖 |
| k 空间恢复先验 | $k$-$t$ | 4 层复值卷积 | 式 5 后半 | 缺失的高频行 |
| 自一致先验 | $k$-$t$（仅 ACS） | 与上同一网络 | 式 5 前半 | 让预测与扫描仪实测对齐 |
| 动态时间先验 | $x$-$f$ | U-Net（3D） | 式 4，步长 $\zeta^n$ | 周期运动造成的时间模糊 |

$$\mathbf{m}^{n+1}=\mathbf{m}^n-\eta^n\Big(xt\text{-CNN}^n(\mathbf{m}^n)+\lambda^n\mathcal{S}^H\mathcal{F}_\text{s}^H(\mathcal{M}\mathcal{F}_\text{s}\mathcal{S}\mathbf{m}^n-\tilde{\mathbf{v}})\Big)$$

读法：括号里第一项是学习到的「往哪走」，第二项是解析的「测量说哪里错了」。$\eta^n$ 整体系数控制步长，$\lambda^n$ 单独控制数据项的权重。这正是 E2E-VarNet 的梯度下降形式，只是近端换成了 U-Net。

$$\mathbf{v}^{n+1}_\text{acs}=calib\text{-CNN}^{n}(\mathbf{v}_\text{acs}),\qquad \mathbf{v}^{n+1}=kt\text{-CNN}^{n}(\mathbf{v}^{n})$$

$\mathbf{v}_\text{acs}$ 是 ACS 原始数据，它**不随迭代更新**（每级都从同一份实测 ACS 出发），只有网络参数在级间变化。这一步是论文最值得抄的设计：ACS 不是拿来估完灵敏度就丢掉，而是当成「真实答案的样本」反复监督 k 空间分支。

$$\mathbf{v}^{n+1}=\alpha\mathcal{M}\mathcal{F}_\text{s}\mathcal{S}\mathbf{m}^{n}+\beta\mathcal{M}\mathcal{F}_\text{s}\mathcal{S}\mathcal{F}_\text{t}^H\boldsymbol{\rho}^{n}+\gamma(1-\mathcal{M})\mathbf{v}^{n}$$

三个系数把「测量行」与「缺失行」分开处理：$\mathcal{M}$ 选出测量行，$(1-\mathcal{M})$ 选出缺失行。论文设 $\alpha=0.5$、$\beta=0.5$、$\gamma=1$，并说「以后可以把它们做成可学习参数」——**这句话在发布代码里没有兑现**（见 §5）。

> [!TIP] 为什么融合式要写成 $\alpha$ 和 $\beta$ 各 0.5？
> 当 $\alpha=\beta=0.5$ 时，测量行取的是「x-t 图像域结果」与「x-f 结果」的平均，等于在两个图像域先验之间做一次集成；缺失行则完全交给 $\gamma=1$ 的 k-t 预测。这是「用平均换稳定」的工程选择，没有理论依据。发布配置里只启用了 x-t/x-f 合并块，这个 0.5 平均在代码里体现为两个分支输出直接相加除以 2〔代码走查，对应 `XTBlockModule` 的 `(xt + xf) / 2.`〕。

### 3.3 损失函数

$$\mathcal{L}=\lambda_1\mathcal{L}_{L_1}(m^\ast,m^G)+\lambda_2\mathcal{L}_{SSIM}(m^\ast,m^G)+\lambda_3\sum_{n=1}^{T}\mathcal{L}_{1}(v^{n}_\text{acs},v_\text{acs})$$

$m^\ast$ 是 RSS 合并重建、$m^G$ 是参考图。三项分别是像素 L1、结构相似度、以及**每一级** ACS 预测与实测 ACS 的 L1 之和；$\lambda_1=\lambda_2=\lambda_3=1$〔论文 §2.3〕。第三项是「自一致」在损失层面的落点：它保证 k 空间分支在每一级都不偏离实测校准数据。

### 3.4 训练设置（论文原文）

Adam（$\beta_1=0.9$，$\beta_2=0.999$），初学习率 $3\times10^{-4}$，batch size 1；所有展开模型 $T=12$；xt-CNN 与 xf-CNN 结构相同，mapping 任务初始特征 64、cine 任务 32，每个池化阶段后翻倍；kt-CNN/calib-CNN 的特征维取该任务的线圈数。cine 训 30 epoch、mapping 训 50 epoch，分别在第 20/40 epoch 学习率降 10 倍。mapping 用 2 张 RTX A6000，cine 用 4 张 Tesla A100〔论文 §3.2〕。

## 4. 论文证据与实验范围

**数据**：CMRxRecon 2023，单中心 300 名健康志愿者，训练 120 / 验证 60 / 测试 120；训练集为全采样原始 k 空间，验证与测试为欠采样数据（加速 4/8/10，ACS 24 行）。验证集真值不公开、测试集选手不可见，所以本文的「验证集」数字只能来自官方榜单，无法在本地重算〔论文 §3.1〕。作者把 120 例训练数据按 80/20 划分，**论文所有主表都在这 20% hold-out 上算**，验证集单列一张表。

**基线**：Zero-filled、fastMRI U-Net、E2E-VarNet，以及作者自己加的 3D 版本（U-Net3D、E2EVarNet3D）。注意「3D」是本文自己实现的扩展，不是原论文方法。

**主结果（Table 1，20% hold-out，裁掉图像中间 1/6 后计算）**：

| 方法 | Cine 平均 PSNR | T1W/T2W 平均 PSNR | Cine 平均 SSIM | T1W/T2W 平均 SSIM | Cine 平均 NMSE |
|---|---|---|---|---|---|
| Zero-filled | 26.26 | 25.29 | 0.7188 | 0.7501 | 0.0721 |
| U-Net | 31.39 | 32.79 | 0.8566 | 0.9025 | 0.0226 |
| U-Net3D | 31.82 | 32.63 | 0.8665 | 0.8992 | 0.0202 |
| E2E-VarNet | 35.95 | 36.48 | 0.9291 | 0.9501 | 0.0090 |
| E2E-VarNet3D | 36.86 | 37.39 | 0.9394 | 0.9561 | 0.0074 |
| **k-t CLAIR** | **37.54** | **38.43** | **0.9454** | **0.9621** | **0.0063** |

表中「平均」是该行 4×/8×/10× 三个加速率的均值；原文在 Table 1 的 Avg. 行把 LAX 与 SAX 合并成「Cine」、T1W 与 T2W 合并成「T1W/T2W」，因此这里只能给出两两合并后的均值，逐视图数值见同名精读页的完整表。$4\times$ 单点最高：k-t CLAIR 在 T1W 上 43.57 dB / 0.9806，比 E2E-VarNet3D 的 42.34 / 0.9771 高 1.23 dB / 0.0035〔论文 Table 1，差值本站计算〕。

**相对最强基线的增益**：对 E2E-VarNet3D，cine 平均 +0.68 dB、T1W/T2W 平均 +1.04 dB；对原始 E2E-VarNet，分别 +1.59 / +1.95 dB〔本站按 Table 1 计算〕。加速率越高，绝对差距略有收窄（10× 时 cine 33.47 vs E2E-VarNet3D 的 32.77，仍 +0.70 dB）。

**验证集（Table 2，来自 Challenge Leaderboard）**：4× 时 LAX/SAX/T1W/T2W PSNR 为 38.838 / 41.656 / 43.801 / 38.849；8× 为 33.508 / 36.853 / 38.961 / 35.621；10× 为 32.49 / 35.602 / 37.225 / 34.721；平均 SSIM 0.939（LAX+SAX）/ 0.961（T1W+T2W），平均 PSNR 36.491 / 38.196。这组数字比 hold-out 组略低，符合「hold-out 与训练同分布、验证集有分布差」的预期〔本站解释〕。

**图**：Fig. 2/4 是 10× 加速的 T1W/T2W 与 cine 重建对比 + 掩膜误差图，误差图集中在心腔与心肌；Fig. 3/5 是同一批数据上各方法的 violin/box 分布，作者用来说明「不是靠个别切片拉高均值」。这些图没有给统计检验。

**范围与口径限制（本页判断）**：

- 只有单中心健康志愿者，无病人、无病理、无不同场强/厂商；「泛化」只在同分布 hold-out 上被检验。
- Table 1 的「裁掉中间 1/6」不是通用口径，与其他论文的 PSNR 不能直接横比。
- Table 2 抄自榜单，没有给出逐例分数或置信区间；无法判断名次差距是否显著。
- **没有消融实验**：三个域各自贡献多少、ACS 分支贡献多少、$T=12$ 是否必要，论文一个字都没报。这是本文最大的证据缺口。
- **没有参数量、FLOPs、推理时间**：作为「工程答案」却缺少部署侧数字。

## 5. 复现与审计重点

**代码仓事实**（`github.com/lpzhang/ktCLAIR`，MIT，2025-01-30 最后推送，11 stars）：提供 `ktclair/models/ktclair.py`、`ktclair/pl_modules/`（PyTorch Lightning 模块）、`inference.py`、`ktclair_examples/ktclair_cmr.py` 与两份 SLURM 训练脚本；README 指向 GitHub Releases 提供预训练模型与可视化结果。依赖 fastMRI 的数据加载与 FFT 工具（`fastmri/` 子目录是 fork），因此需要按 fastMRI 的方式准备数据。

> [!WARNING] 论文与发布配置对不上，复现以代码为准
> 1. **x-f 分支在发布配置里是关掉的**：两份 `server_*.sh` 都设 `xf_model=none`、`kf_model=none`，只保留 `xt_model=NormUnet3DXF`。这个块把 $x$-$t$ 与 $x$-$f$ 两套通道拼在一起送进同一个 3D U-Net，输出再分半平均。也就是说，论文式 4 描述的「独立 xf-CNN + 独立 GD 数据项」在发布的训练路径里**不存在**，实际是「一个共享 U-Net 同时看两个域」。
> 2. **式 6 的 $\alpha,\beta,\gamma$ 软化融合没有实现为可学习参数**：代码里是 `torch.where(mask, kspace_pred, kt_pred)` 的硬替换——测量行保留图像域结果，缺失行换成 k-t 预测。论文说的「以后可做成可学习」在仓库里查不到对应代码。
> 3. **多了一个论文没写的 k-f 分支**：`KTCLAIR` 同时构造了 `kt_cascades` 与 `kf_cascades`，后者对时间做傅里叶后在同一 k 空间模块上跑。发布脚本里 `kf_model=none`，所以不影响论文结果，但说明代码是更通用的多域框架，论文只是它的一个配置。
> 4. **掩膜被拆成三套**：`forward()` 接收 `center_mask`、`shrinked_center_mask`、`shrinked_region_mask`，配合 `spatial_shrink_size=4`、`tfcontext_shrink_size=1` 使用。论文完全没提这些收缩区域，而复现时它们会直接改变 k-t 分支看到的上下文。

- **可学 DC 权重**：`XTBlockModule` 与 `XFBlockModule` 都有 `self.dc_weight = nn.Parameter(torch.ones(1))`，即式 3/4 的 $\lambda^n$ 在实现里是每级一个可学标量，不是论文暗示的固定超参。
- **灵敏度是联合学习的**：`Sensitivity3DModule` 从中心 k 空间估图（aSENSE 风格，`sens_chans=8`、`sens_pools=4`、`mask_center=True`），论文只在 §2.2 末尾一句带过「联合学习灵敏度」。这一句其实对应一整个可训练子网络。
- **训练损失与论文式 7 不完全一致**：脚本里 `loss_names=(ssim l1 xt acs)`、权重全 1，多了 `xt` 项（图像域中间监督），论文式 7 只写了 L1 + SSIM + ACS。`loss_num_cascades=1` 说明只对最后一级算图像损失。
- **数据准备门槛**：需要 CMRxRecon 2023 的 `ChallengeData` 目录结构、`raw_data_stats.pkl` 统计文件与两份 `.lst` 划分文件（仓库自带 `train.lst.seed42.s80s20` / `val.lst.seed42.s80s20`，与论文 80/20 一致）。数据需在 Synapse 申请，仓库不含数据。
- **复现优先级建议**：先跑 `run_pretrained_ktclair_inference.py` 确认输出与论文图能对上；再在 hold-out 上用仓库自带划分复算 Table 1（注意「裁中间 1/6」的口径）；最后才谈补消融。补消融的价值排序：ACS 分支（最容易删、最能说明「自一致」是否真有用）> k-t 分支 > x-f 通道拼接 > $T$ 从 12 降到 6。

## 6. 建议阅读顺序

摘要 → §2.1 式 1/2（先把三个域在目标函数里认全）→ Fig. 1（看清 x-t / k-t / x-f 三条支路与 ACS 反馈的位置）→ §2.2 四个更新式（式 3/5/4/6 顺序读，注意每式的输入表示）→ §2.3 式 7（ACS 损失怎么进总损失）→ §3.2 训练细节 → Table 1（对 E2E-VarNet3D 的增益）→ Table 2（榜单口径）→ Fig. 2/4 的误差图 → 仓库 `ktclair/models/ktclair.py` 的 `KTCLAIR.forward`（对照 §5 的四条差异）→ `server_cine.sh`（确认发布配置）。

## 7. 前后关联

- 与 [09 PromptMR](../mri/09-promptmr.md) / [10 PromptMR+](../mri/10-promptmr-plus.md) 同属「动态/多对比心脏展开重建」，但 PromptMR 用「提示」把不同加速率/对比度塞进同一网络，k-t CLAIR 用「三域交替 + ACS 自一致」；前者解决任务异构，后者解决域内信息利用，两者正交。
- 与 [04 E2E-VarNet](../mri/04-varnet.md) 是直接父子关系：式 3/4 的梯度下降数据保真与灵敏度估计都来自它，本文的增量是「多一个域、多一条 ACS 分支」。
- 与 [39 SDUM](39-sdum.md) 对照读：SDUM 是「一个展开主干 + 协议条件化」的规模化路线，k-t CLAIR 是「多个小先验串行」的组合路线；前者 2026 年在 CMRxRecon2025 上做 18 级 759M，后者 2023 年在 CMRxRecon2023 上做 12 级小网络。两条路线的对比很适合作为「容量从哪来」的讨论素材。
- 与 [50 dDiMo](50-ddimo.md) 是同一作者（Liping Zhang）的后续：dDiMo 把「域条件 + 时间引导」接到扩散模型上，可以看作「多域先验」思想从展开网络迁移到生成式重建；读 k-t CLAIR 能看清这套域划分的来路。
- 与 [23 FM-cardiac](23-fm-cardiac-mri.md) / [30 natural-domain FM](../mri/30-natural-domain-fm.md) 构成「心脏重建是否需要专用先验」的对照组：那两篇问「通用基础模型够不够」，本文是「手工设计的域先验能做到哪」。

## 8. 链接

- [arXiv:2310.11050（abs）](https://arxiv.org/abs/2310.11050)
- [arXiv PDF v2](https://arxiv.org/pdf/2310.11050v2)
- [STACOM 2023 论文列表（含本篇）](https://stacom.github.io/stacom2023/papers/)
- [Springer DOI（LNCS，pp. 314–325）](https://doi.org/10.1007/978-3-031-52448-6_30)
- [官方代码 lpzhang/ktCLAIR（MIT）](https://github.com/lpzhang/ktCLAIR)
- [CMRxRecon 2023 挑战赛](https://www.synapse.org/#!Synapse:syn51471091/wiki/622548)
- [中英全文精读](/pathology-atlas/learning/kt-clair-story.html)
