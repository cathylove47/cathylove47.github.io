# 65｜HierAdaptMR：冻结主干 + 两级轻量适配器的跨中心心脏 MRI 重建

**论文**：Ruru Xu, Ilkay Oksuz. *HierAdaptMR: Cross-Center Cardiac MRI Reconstruction with Hierarchical Feature Adapters.* arXiv:2508.13026v1（2025-08-18，12 页，CC BY 4.0）；arXiv 备注为 MICCAI 2025 CMRxRecon2025 Challenge 论文。正式出版：STACOM 2025（Springer LNCS，pp. 299–310，DOI 10.1007/978-3-032-17734-6_28）；另有一份 JCMR 期刊版（DOI 10.1016/j.jocmr.2025.102490，CC BY-NC-ND），全文未取得。

**定位**：不改重建网络，只在 PromptMR-plus 主干输出的 RSS 幅度图上串两个万级参数的残差适配器——先按中心选、再按序列选，训练时以 15% 的概率强制走「通用」分支（式 4 的 $p$ 取 0.85）。把跨中心泛化问题变成「冻结主干 + 学一小块图像域后处理」。

**精读核验**：正文、公式、图注与 17 条参考文献取自 arXiv v1（`arxiv.org/pdf/2508.13026v1`，逐页核对 PDF 文本与 `e-print` 里的 `manuscript.tex`）；正式版的卷期页码来自 Crossref 元数据，未读取正文。代码结论来自 2026-12-09 直接读取 `github.com/Ruru-Xu/HierAdaptMR`（`pushed_at=2026-05-30`，仓库无 LICENSE 文件，GitHub API 的 `license` 字段为 `null`）。全文未在本地运行，未用 GPU，未下载权重（仓库本身不含权重与推理脚本）。

## 原文摘要

> Deep learning-based cardiac MRI reconstruction faces significant domain shift challenges when deployed across multiple clinical centers with heterogeneous scanner configurations and imaging protocols. We propose HierAdaptMR, a hierarchical feature adaptation framework that addresses multi-level domain variations through parameter-efficient adapters. Our method employs Protocol-Level Adapters for sequence-specific characteristics and Center-Level Adapters for scanner-dependent variations, built upon a variational unrolling backbone. A Universal Adapter enables generalization to entirely unseen centers through stochastic training that learns center-invariant adaptations. The framework utilizes multi-scale SSIM loss with frequency domain enhancement and contrast-adaptive weighting for robust optimization. Comprehensive evaluation on the CMRxRecon2025 dataset spanning 5+ centers, 10+ scanners, and 9 modalities demonstrates superior cross-center generalization while maintaining reconstruction quality.

*来源：arXiv:2508.13026v1 摘要，逐字原文，未改写、未压缩。*

## 中文摘要

> 基于深度学习的心脏 MRI 重建在跨多个临床中心部署时面临显著的域偏移问题，这些中心的扫描仪配置与成像协议各不相同。我们提出 HierAdaptMR，一个分层特征适配框架，通过参数高效的适配器处理多层次的域差异。该方法在变分展开主干之上，用协议级适配器处理序列相关的特性，用中心级适配器处理扫描仪相关的差异。一个通用适配器通过随机训练学出与中心无关的适配，从而泛化到完全未见的中心。该框架使用多尺度 SSIM 损失，配合频域增强与对比度自适应加权来做稳健优化。在覆盖 5 个以上中心、10 台以上扫描仪与 9 种成像模态的 CMRxRecon2025 数据集上，综合评估显示该方法在保持重建质量的同时具有更优的跨中心泛化能力。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 深度学习心脏 MRI 重建在多中心部署时面临扫描仪与协议差异
现有做法 | 直接微调或重训重建网络成本高，且难以覆盖未见中心
关键缺口 | 跨中心域差异同时体现在序列协议与扫描仪层面
核心矛盾 | 要适应多层级域偏移，又不能改动重建主干或引入大量参数
本文切口 | 冻结变分展开主干，在输出图上串协议级、中心级与通用三级轻量适配器
```

**图意说明**：这条链把跨中心心脏 MRI 重建的泛化问题拆成协议与扫描仪两个层级，并强调低成本适配的需求。HierAdaptMR 的切入点是冻结主干，只学一小块输出域后处理。

### 论文框架图

```pipeline
输入 | 多中心心脏 MRI 的欠采样 k-space 数据与中心/协议标识
冻结主干 | 用 HyperCMR/PromptMR-plus 变分展开网络重建并输出 RSS 幅度图
协议级适配器 | 针对不同成像序列的差异做轻量特征适配
中心级适配器 | 针对不同扫描仪的差异做轻量特征适配
通用适配器 | 通过随机训练学习中心无关适配，泛化到完全未见的中心
输出 | 跨中心稳健的心脏 MRI 重建图像，配合多尺度 SSIM 与频域损失训练
```

**图意说明**：重建主干保持冻结，适配器串在 RSS 幅度图之后，按协议、中心与通用分支分别处理不同层级的域差异。随机训练通用分支使模型在未见中心上也能回退到中心无关的适配。

**原图图注中译**：分层特征适配框架。该架构将 HyperCMR 的变分展开与双层适配相结合：协议级适配器处理序列相关的差异，中心级适配器处理扫描仪相关的差异；通用适配器使评估时能够泛化到完全未见的中心。

## 论文 Pipeline 原图

![HierAdaptMR 总览](/papers/mri/65-hieradaptmr-pipeline.webp)

> **原文图注**：Hierarchical Feature Adaptation Framework. The architecture integrates HyperCMR's variational unrolling with dual-level adaptation: Protocol-Level Adapters address sequence-dependent variations while Center-Level Adapters handle scanner-specific differences. A Universal Adapter enables generalization to entirely unseen centers during evaluation.

*图源：arXiv 源码 `img/method.pdf`（实为 PNG，2846×1072）转 WebP，未重绘、未改内容；图内英文未替换。*

## 1. 三分钟摘要与推荐理由

这篇的价值不在网络，而在一个**很便宜的假设**：既然跨中心差异主要体现在重建后的灰度分布与局部对比上，那就冻结主干、在输出图上加一个万元量级的残差块，按中心与序列各选一个。

三件值得记的事：

1. **适配器是图像域后处理，不是主干插件**。正文式 (3) 写成带通道压缩 $[C,C/4,C/16,1]$ 的「特征」结构，但同一节的 Adapter Functionality 段与仓库实现都说明它作用在单通道 RSS 幅度图 $\mathbf{I}_{\text{base}}$ 上〔论文 §2.1；代码 `multi_center_adapter.py`〕。
2. **通用适配器的训练机制是随机二选一**：以概率 $p$ 走中心专属、$1-p$ 走通用（式 4）；实际取「专属 85% / 通用 15%」，即式 4 的 $p=0.85$。注意附录 B 把这 15% 直接称作 $p$，与式 4 的符号定义相反——论文自身的笔误，引用时按比例写。
3. **结果是一张 10 行跨中心表 + 一张挑战赛对比表**：SSIM 0.769→0.868、PSNR 27.97→31.60 dB；挑战赛 Regular Task1/2 上 SSIM 0.868/0.863、PSNR 31.604/32.453 dB，且只用 26.5% 训练数据。

> [!IMPORTANT]
> 最值得带走的判断：**在挑战赛这种「中心数远大于可训数据」的场景里，主干冻结 + 图像域小适配器，相对全量重训的性价比确实高**（表 1 每一行都有提升，没有一行下降）。但它的收益上限被结构性锁定在幅度图上——相位错误、主干丢的高频，适配器一点也补不回来。所以它适合做「跨中心部署的最后一公里」，不适合当作重建质量本身的方法贡献。

证据强度需要分开看：**表 1 的算术自洽**（我按行重算 SSIM 均值 0.7693、PSNR 27.973，与表中 0.769 / 27.97 一致）；**表 2 的三行差值也与正文括号里的一致**；但**没有消融表**（两级适配、通用适配器各自的增益无法分离），**没有参数量实测**，**没有推理时间**，**代码不含推理与评测脚本**，因此无法复现任何表内数字。

## 2. 问题及研究位置

临床心脏 MRI 的异质性分三层：扫描仪（1.5T–5T、四家厂商、各种线圈）、协议（cine、LGE、T1/T2 mapping、灌注）、采集（均匀 8×–24×、k-t 高斯/径向）。CMRxRecon2025 的核心设定是**评估中心在训练中完全不可见**，这把「单中心刷指标」和「多中心部署」明确分开。

论文的位置很清楚：它属于 PromptMR 一脉（提示条件 + 多帧通道 + 可学习 DC），接的是**域适应**而不是**重建先验**这条支线：

- 全量重训每个站点 → 代价随中心数线性增长，不可行；
- 后处理协调（harmonization）→ 可能抹掉诊断信息，作者明确排除；
- 参数高效适配（CV 里的 LoRA / adapter 传统）→ 在医学重建上未被探索，这是论文自称的第一个空白。

与同期路线对比：SDUM 用一个模型 + 逐级 CSME + SWDC 覆盖全部协议（走容量与条件化），LoopMR 用可学习步长与潜变量（走数据一致性），CineVN 用周期 CG 块（走数值优化）。HierAdaptMR 的差异点是**主干完全不动，只学输出图的残差**，参数量比上述任何一个都小两到三个数量级。代价是它天然**无法改变主干的重建行为**——所有中心共享同一套欠采样伪影结构。

> [!NOTE]
> 论文自称「extends HyperCMR [16] with lightweight adapters」，但代码里 `MultiCenterAdaptivePromptMR` 封装的是 `promptmrplusV2.PromptMR`，配置为 12 级、特征宽度 $48\to[72,96,120]$、`n_history=11`、`adaptive_input=True`〔代码，`train_adapter.py` 的 `base_promptmr_config`〕。附录 B 也把「优化 PromptMR-plus」写成主贡献之一。所以真实的起点是 PromptMR-plus，不是论文所说的 HyperCMR 单独。

## 3. 核心方法和数据流

主干沿用展开式变分网络。一步 k 空间更新为：

$$\mathbf{k}^{(t+1)} = \mathbf{k}^{(t)} - \lambda_t \odot \mathcal{A}^H \left( \mathcal{M}\left(\mathcal{A}\mathbf{k}^{(t)} - \mathbf{y}\right) + \mathcal{R}_{\theta_t}\left(\mathcal{A}\mathbf{k}^{(t)}\right) \right)$$

括号里第一项只在采样位置上计算测量残差，第二项是提示 UNet 给出的正则；两项相加后经 $\mathcal{A}^H$ 回到 k 空间，乘逐位置步长 $\lambda_t$ 再从当前估计里减掉。

主干跑完 12 级后，经逆傅里叶与 RSS 得到单通道幅度图：

$$\mathbf{I}_{\text{base}} = \text{RSS}\left(\left|\mathcal{F}^{-1}(\mathbf{k}_{\text{recon}})\right|\right)$$

**适配器就作用在这个 $\mathbf{I}_{\text{base}}$ 上**，每个是一个残差块：

$$\mathcal{T}(\mathbf{x}) = \mathbf{x} + \alpha \cdot \tanh\left(\mathbf{W}_3 \ast \phi\left(\mathbf{W}_2 \ast \phi\left(\mathbf{W}_1 \ast \mathcal{N}(\mathbf{x})\right)\right)\right)$$

先实例归一化 $\mathcal{N}$，过三层卷积（层间是 BN+ReLU 的 $\phi$），末端 $\tanh$ 把更新量压到 $[-1,1]$，再乘可学习标量 $\alpha$ 加回输入。$\alpha$ 初始化很小，训练起点几乎等于不动主干。

```pipeline
主干重建 | 欠采样 k 空间经 12 级展开（式 1），每级含 DC 残差与提示 UNet 正则；敏感度图由主干内部的 Sens Expand/Reduce 逐级估计
转图像域 | 对 $\mathbf{k}_{\text{recon}}$ 做逆傅里叶取模、沿线圈做 RSS，得到单通道幅度图 $\mathbf{I}_{\text{base}}$；相位在这一步被丢掉
中心级适配 | 从文件名解析 `Center0xx`，按式 (4) 以概率 $p$ 用该中心专属适配器、以 $1-p$ 用通用适配器 $\mathcal{T}_u$；匹配不到就跳过
协议级适配 | 从文件名解析对比度关键词（9 类），用对应 $\mathcal{T}_p$ 串联在中心级之后（式 5）
输出 | $\mathbf{I}_{\text{final}} = \mathcal{T}_{\text{active}}(\mathbf{I}_{\text{base}})$，直接作为重建结果
```

几个实现细节决定了它能不能复现：

- **元数据来自文件名**：`Center001_UIH_30T_umr780_Cine_P001_cine_lax_3ch.h5` 这种命名，用正则抓 `Center\d+` 与 9 个关键词之一〔代码〕。改文件名就等于改适配路径。
- **适配器的构造**：`Conv2d(1,32,3)-BN-ReLU-Conv2d(32,32,3)-BN-ReLU-Conv2d(32,1,3)-Tanh`，再加 `clamp(alpha,-0.1,0.1)`。注意是**单通道**输入，与图 1 里画在 RSS 图之后一致，与式 (3) 的通道压缩写法不一致。
- **归一化口径**：`norm` 用整幅图的均值/方差（不是实例归一化），并先把边长 pad 到 8 的倍数再算，末尾 unpad〔代码〕。
- **适配器只改灰度**：因为输入是幅度图，$\alpha\cdot\tanh(\cdot)$ 的加性更新只能改像素强度，不能移动相位、不能恢复主干未采到的高频。

> [!TIP]
> **随机二选一的直觉**：如果每个中心始终用自己的适配器，通用适配器永远收不到梯度，部署到未见中心时它就是一个随机初始化的块。训练时让通用分支在已知中心上承担 $1-p$ 的样本，它才被迫学出「跨中心也成立」的那部分修正。这与 dropout 式的多任务共享是同一类思想。

> [!WARNING]
> **开源代码里没有通用适配器。** `MultiCenterAdaptivePromptMR.__init__` 只注册了 `Center001/002/003/005/006/007` 六个中心适配器与九个对比度适配器，没有任何 `universal` / `T_u` 模块；`forward` 匹配不到中心就只做对比度级适配〔代码〕。也就是说论文式 (4)、式 (5) 与附录 B 那套 15% 随机切换的机制，在这份公开实现里不存在。未见中心 C004 走的是「无中心适配」，C007 反而有专属适配器。复现时不能假设权重里存在跨中心共性模块。

$$ \mathcal{T}_{\text{center-active}} = \begin{cases} \mathcal{T}_c^{(\text{center})} & \text{with probability } p \\ \mathcal{T}_u & \text{with probability } 1-p \end{cases} $$

$$\mathcal{T}_{\text{active}} = \mathcal{T}_p^{(\text{seq})} \circ \mathcal{T}_{\text{center-active}}$$

端到端训练目标把期望同时取在数据与随机适配器上：

$$\min_{\theta_{\text{base}}, \Theta_{\text{adapt}}} \mathbb{E}_{(\mathbf{x},\mathbf{y}), \mathcal{T}_{\text{active}}} \left[ \ell\left(\mathcal{T}_{\text{active}}\left(\mathcal{F}(\mathbf{x};\theta_{\text{base}})\right), \mathbf{y}\right) + \beta \sum_{i} \left\lVert \Theta_{\text{adapt}}^{(i)} \right\rVert_F^2 \right]$$

实际训练脚本里没有 $\beta$ 那一项（只有 AdamW 的 weight decay），$\ell$ 也不是 L1+SSIM 的组合，而是单一的 `SSIMLoss`〔代码〕。

损失部分正文给了三项：

$$\mathcal{L}_{\text{MS-SSIM}} = \frac{1}{|\mathcal{S}|} \sum_{s \in \mathcal{S}} \frac{1}{s} \left(1 - \text{SSIM}\left(\mathcal{D}_s(\hat{\mathbf{I}}), \mathcal{D}_s(\mathbf{I})\right)\right)$$

$$\mathcal{L}_{\text{Freq-SSIM}} = 1 - \text{SSIM}\left(\mathcal{N}\left(|\mathcal{F}(\hat{\mathbf{I}})|\right), \mathcal{N}\left(|\mathcal{F}(\mathbf{I})|\right)\right)$$

$$\mathcal{L}_{\text{total}} = w_{\text{base}}^{c} \cdot \mathcal{L}_{\text{SSIM}} + w_{\text{ms}}^{c} \cdot \mathcal{L}_{\text{MS-SSIM}} + w_{\text{freq}}^{c} \cdot \mathcal{L}_{\text{Freq-SSIM}}$$

第一式在多尺度上算结构差异，权重 $1/s$ 让细尺度更吃重；第二式只比幅度谱（不含相位）；第三式按对比度 $c$ 给三套权重。

> [!CAUTION]
> 仓库里确实实现了这套（`mri_network/MultiScaleSSIMLoss.py`：自适应尺度权重、频域幅度 SSIM、相位一致性、按对比度与中心加权的组合），但 `train_adapter.py` 与 `finetun.py` 的训练循环都只调用单尺度 `SSIMLoss()`，多尺度那行被注释掉〔代码〕。所以表里的数字究竟来自哪套损失，无法从仓库确认。式 (9) 不能当作「已落地的训练目标」引用。

## 4. 论文证据与实验范围

**数据与划分**：CMRxRecon2025，5+ 中心、10+ 扫描仪、1.5T–5T、9 种模态；原始 k 空间从 MATLAB 转 HDF5，参考图像用 RSS；按中心整块划分，验证中心约占 15%，保证零患者重叠〔论文 §3.1〕。附录 B 进一步给出：已知中心 001–003、005–006，未见中心 004、007–008。

**训练配置**：A100 80GB，混合精度，梯度累积 8 步；主干 12 级、$48\to[72,96,120]$；主干 lr $2\times10^{-4}$、适配器 $4\times10^{-4}$、AdamW（wd $1\times10^{-4}$）、余弦退火 $\eta_{\min}=10^{-6}$、早停 patience=2；5 个相邻时间层 + circular padding；分层分层抽样 30% 子集〔论文 §3.1〕。

**表 1（跨中心，10 行）**：SSIM 0.769→0.868（+12.9%）、PSNR 27.97→31.60 dB（+13.0%）。逐行都没有下降；C001 涨得最多（SSIM +25.6%），C005（GE-1.5T，基线最好）涨得最少（+6.9%）。

**表 2（挑战赛 Regular Task1/Task2，26.5% 训练数据）**：

| 方法 | 训练数据 | SSIM T1 / T2 | PSNR T1 / T2 |
|---|---|---|---|
| HyperCMR | 26.5% | 0.814 / 0.810 | 29.069 / 29.772 |
| HyperCMR | 全量 | 0.826 / 0.828 | 29.492 / 30.474 |
| HyperCMR + 适配器 | 26.5% | 0.831 / 0.834 | 29.836 / 30.930 |
| PromptMR-plus + 适配器 | 26.5% | 0.845 / 0.857 | 30.747 / 32.223 |
| **Ours** | 26.5% | **0.868 / 0.863** | **31.604 / 32.453** |

数值取自论文表 2〔论文〕。Ours 相对「全量 HyperCMR」的差为 SSIM +0.042/+0.035、PSNR +2.112/+1.979 dB，与正文括号内数字逐位一致。

**表 2 的两个台阶没有解释**：从 `HyperCMR + 适配器`（0.831/29.836）到 `PromptMR-plus + 适配器`（0.845/30.747）是换主干；从后者到 `Ours`（0.868/31.604）论文只说「optimized」，没有说优化了什么。因此「适配器带来多少、优化带来多少」在这张表里无法分离，而这恰好是消融最该回答的问题。

**定性**：图 3 是 11 列、9 种对比度、3 种掩膜（均匀/径向/高斯）、含未见中心 C004 与 C008 的重建。图里没有基线对照、没有参考图、没有误差图。

> [!WARNING]
> 图 3 的说明与图注对不上：图注说「Each column represents a different center configuration」，但列标题共 7 个不同编号（001、002、003、004、005、006、008），其中 Center001 出现 3 次、Center006 出现 3 次。正文 §3.2 又说「11 center configurations」——实际是 11 **列**，不是 11 个中心。引用时应写成「11 种配置」。

> [!NOTE]
> 外部交叉印证：SDUM 论文（arXiv:2512.17137）汇编的 CMRxRecon2025 Regular Task 1 PSNR 里，HierAdaptMR 记为 31.70，与本页表 2 的 31.604 相近〔外部来源，非本页核验〕。这至少说明 31.6 dB 这个量级不是笔误，但无法确认是否同一评测口径。

## 5. 复现与审计重点

**代码仓库**：`github.com/Ruru-Xu/HierAdaptMR`（20 个文件，约 1.1 MB，`pushed_at=2026-05-30`）。

- **许可缺失**：GitHub API 的 `license` 字段为 `null`，仓库根目录没有 LICENSE / LICENSE.md。**默认视为保留所有权利**，不能当开源可商用。
- **只有训练，没有推理与评测**：`train_adapter.py`、`finetun.py` 两个入口，`mri_network/`（主干、适配器、多尺度损失）、`data_loading/`（数据集、掩膜、变换、分层采样）、`data_preprocessing/`（.mat→.h5、划分）。**没有权重、没有推理脚本、没有计算 SSIM/PSNR 的评测脚本**，所以表 1/表 2 无法从仓库复现。
- **依赖不明**：`mri_utils.losses.SSIMLoss` 是外部模块，仓库里没有；`requirements.txt` 也不存在。README 只给了 `pip install torch numpy h5py tqdm tensorboard fastmri pyyaml scipy`。
- **硬编码路径**：`build_args` 的默认值是作者本机路径（`/media/ruru/...`、`/home/ruru/...`），必须全部覆盖。

**论文与代码的差异清单**（这是本篇最需要带走的审计结果）：

| 项目 | 论文 | 代码 | 影响 |
|---|---|---|---|
| 通用适配器 | 式 (4)(5)，通用分支 15% | 不存在 | 未见中心的泛化机制无法复现 |
| 适配器输入 | 式 (3) 写通道 $[C,C/4,C/16,1]$ | 单通道 `Conv2d(1,32,3)` | 参数量与「特征级」描述都变 |
| 参数量 | 全部适配器 2.1M（每中心 32K、每协议 28K） | 单个约 9.99K，15 个合计约 0.15M | 差约 14 倍 |
| 学习率 | 适配器 $4\times10^{-4}$ > 主干 $2\times10^{-4}$ | 适配器 $0.1\times$ 主干 | 方向相反 |
| 学习率（附录 A） | $0.02$–$0.3\times lr_{\text{base}}$ | `finetun.py` 分档 0.01–0.1× | 与附录接近、与正文相反 |
| 调度器 | 余弦退火 $\eta_{\min}=10^{-6}$ | `StepLR(3, 0.9)` | 收敛轨迹不同 |
| 早停 | patience=2 | patience=6 | 训练长度不同 |
| 损失 | 式 (7)–(9) 三项加权 | 只用单尺度 `SSIMLoss` | 表内数字来源不明 |
| 目标函数 | 式 (6) 含 Frobenius 惩罚 | 无该项 | — |

> [!CAUTION]
> 别把这篇的「适配器」当成主干内的特征模块去实现。如果你要迁移这个思路，落地形态是：主干输出幅度图 → 一个 3 层、32 通道、$\tanh$ 收尾的残差块 → `x + clamp(a,-0.1,0.1)*residual`。真正的「特征级」版本（作用于多通道主干特征）论文没给细节，代码也没实现。

**需要自行申请的资源**：CMRxRecon2025 训练数据（Synapse 挑战页）；A100 80GB×4（README 的 sbatch 是 4 卡 `torchrun`）。

## 6. 建议阅读顺序

1. 先看图 1 与 §2.1 的 Adapter Functionality 段：把「适配器作用在 RSS 幅度图上」这件事钉死。
2. 读式 (3)–(5)，重点看式的写法与那一段文字描述之间的落差（通道压缩 vs 单通道）。
3. 跳过式 (7)–(9) 的推导，直接读附录 B：每中心 85%/15% 的划分（附录把 15% 记作 $p$，与式 4 相反）、以及「未见中心只靠通用适配器」这句话。
4. 对照表 1 与表 2，先确认两张表的统计口径不同，再看每一行是否都涨。
5. 最后读 §5 的差异表，再决定要不要花时间复现。

## 7. 前后关联

- **HyperCMR（文献 16）**：作者自己的前作，CMRxRecon2024 第 5 名，用 Eagle 损失。本文自称在其上扩展，但代码起点是 PromptMR-plus。
- **PromptMR / PromptMR-plus（文献 14、15）**：本文主干。PromptMR-plus 的 `n_history=11` 历史特征聚合被直接沿用，也解释了图 2 的设计。
- **本站 PromptMR-plus 精读（10 号）**：主干细节与 245 M 挑战赛版配置可对照阅读。
- **SDUM（39 号）**：反面对照。SDUM 用单个大模型 + 逐级 CSME + SWDC 覆盖全协议，参数量 42 M–759 M；HierAdaptMR 用冻结主干 + 0.15 M 适配器。两者的差别是「用容量换通用」还是「用后处理换通用」。
- **CineVN（61 号）**：同为心脏 cine，但走「小而浅的展开网络 + 数值优化」，与本文的「大主干 + 小后处理」正好是两条路。
- **CMRxRecon2024 挑战赛总结（63 号）**：本文的评测协议与多个基线的来源。

## 8. 链接

- [arXiv 摘要（v1）](https://arxiv.org/abs/2508.13026v1)
- [arXiv PDF（v1，CC BY 4.0）](https://arxiv.org/pdf/2508.13026v1)
- [Springer 章节（STACOM 2025）](https://doi.org/10.1007/978-3-032-17734-6_28)
- [JCMR 期刊版 DOI（全文未取得）](https://doi.org/10.1016/j.jocmr.2025.102490)
- [官方代码](https://github.com/Ruru-Xu/HierAdaptMR)
- [CMRxRecon2025 挑战赛](https://cmrxrecon.github.io/)
- [中英全文精读](/pathology-atlas/learning/hieradaptmr-story.html)
