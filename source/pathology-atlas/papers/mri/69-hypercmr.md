# 69｜HyperCMR：给 PromptMR 加鹰损失，多对比度心脏重建的高频补丁

**论文**：Ruru Xu, Caner Özer, Ilkay Oksuz. *HyperCMR: Enhanced Multi-Contrast CMR Reconstruction with Eagle Loss.* STACOM 2024（MICCAI 2024 卫星 workshop，Marrakesh），收录于 Lecture Notes in Computer Science，2025 年出版，pp. 152–163，DOI 10.1007/978-3-031-87756-8_15。单位：伊斯坦布尔理工大学计算机工程系（Özer 另属 ITU 人工智能与数据工程系、特文特大学应用数学系）。本页读的是 arXiv v1（2410.03624，2024-10-04，12 页含补充材料），与正式版在文字上可能有编辑差异。

**定位**：不是新网络，而是在 PromptMR（CMRxRecon2023 冠军方案一脉）上做**损失函数改造**：把 Eagle 损失的高斯高通换成巴特沃斯高通、加 padding，并把五项损失加权拼起来，用于 CMRxRecon2024 的未见对比度（Flow2d、BlackBlood）与随机采样两个任务；在 8× 下把整体 SSIM 从 0.8412 抬到 0.8791。

**精读核验**：正文、公式、图注、两张表、算法 1 与 11 条参考文献取自 arXiv v1 PDF（已下载到 `papers/mri/69-hypercmr.pdf`，用 `pdftotext` 逐段核对）；正式版卷期页码来自 Crossref（DOI 10.1007/978-3-031-87756-8_15）。代码结论来自 2026-12-09 直接读取 `github.com/Ruru-Xu/HyperCMR`（只读，不运行）。未下载权重、未训练、未用 GPU。

## 原文摘要

> Accelerating image acquisition for cardiac magnetic resonance imaging (CMRI) is a critical task. CMRxRecon2024 challenge aims to set the state of the art for multi-contrast CMR reconstruction. This paper presents HyperCMR, a novel framework designed to accelerate the reconstruction of multi-contrast cardiac magnetic resonance (CMR) images. HyperCMR enhances the existing PromptMR model by incorporating advanced loss functions, notably the innovative Eagle Loss, which is specifically designed to recover missing high-frequency information in undersampled k-space. Extensive experiments conducted on the CMRxRecon2024 challenge dataset demonstrate that HyperCMR consistently outperforms the baseline across multiple evaluation metrics, achieving superior SSIM and PSNR scores.

*来源：arXiv v1 PDF 第 1 页摘要，逐字原文。注：arXiv 元数据页上的摘要文本在「and…」处被截断，PDF 正文是完整句，本页以 PDF 为准。*

## 中文摘要

> 加速心脏磁共振成像（CMRI）的图像采集是一项关键任务。CMRxRecon2024 挑战赛旨在确立多对比度 CMR 重建的最先进水平。本文提出 HyperCMR，一个专为加速多对比度心脏磁共振（CMR）图像重建而设计的新框架。HyperCMR 在现有 PromptMR 模型基础上引入更先进的损失函数，尤其是专门用于恢复欠采样 k 空间中所缺失高频信息的创新性 Eagle Loss。在 CMRxRecon2024 挑战赛数据集上进行的大量实验表明，HyperCMR 在多项评价指标上稳定优于基线，取得更高的 SSIM 与 PSNR。

*译文：对应上方英文摘要逐句对译，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 多对比度心脏 MRI 采集慢，CMRxRecon 等任务要求单一模型重建多种对比度
现有做法 | PromptMR 等展开网络擅长恢复低频结构，训练目标多以 L1/SSIM 等常规重建损失为主
关键缺口 | 高频边缘与细节恢复不足，且测试会面对训练未见的新对比度，统一损失容易抹平细节
核心矛盾 | 不改复杂架构也要让多对比度病灶边缘都被保留，同时不放大噪声
本文切口 | HyperCMR 沿用 PromptMR 主干，重设五项加权损失并用改进 Eagle 损失增强高频
```

**图意说明**：这条链说明论文为什么把创新放在训练损失而非网络结构：瓶颈是高频细节，而多对比度又要求统一模型，因此用损失约束补齐。

### 论文框架图

```pipeline
输入数据 | 多线圈、多帧、多对比度欠采样 k 空间数据
阶段一：敏感度估计 | SensNet 从中心自校准行估计线圈敏感度图，供后续数据一致性使用
阶段二：图像域精修 | iFFT 与 RSS 合并得到初始图像，PromptUnet 在图像域预测修复量并回写 k 空间
阶段三：多目标训练 | 加权 k 空间保真、SSIM、Eagle 高频、VGG 感知与稀疏正则损失
输出结果 | 多对比度心脏 MRI 重建图像，以 SSIM 与 PSNR 等指标评价
```

**图意说明**：主干沿用 PromptMR 的敏感度估计与展开精修流程，HyperCMR 的增量是最后的多目标训练；读图时可把损失阶段单独抽出来看。

**原图图注中译**：HyperCMR 框架概览。我们的流程包括敏感度图生成，以及用 PromptUnet 生成修复后的 k 空间。

## 论文 Pipeline 原图

![HyperCMR 结构](/papers/mri/69-hypercmr-pipeline.webp)

> **原文图注**：Overview of the HyperCMR framework. Our pipeline includes generation of sensitivity maps and repaired k-space generation with promptUnet.

*图源：arXiv v1 源码 `img/method-pipline.png` 转 WebP，未重绘、未描摹。*

## 1. 三分钟摘要与推荐理由

这篇论文的贡献可以压缩成一句话：**网络不动，只把损失换得更「在意边缘」**。主干是 PromptMR——逐级估计线圈敏感度、在 k 空间做数据一致性、用 PromptUnet 在图像域精修的展开网络；HyperCMR 的改动全在训练目标上：

1. 五项损失加权：k 空间保真、SSIM、Eagle、VGG 感知、k 空间稀疏正则，权重 $1.0, 1.0, 0.05, 0.1, 0.01$〔论文 §3.2〕。
2. Eagle 损失被改造：原版（CT 重建，文献 [7]）用高斯高通滤 FFT 幅值，这里换 **2 阶巴特沃斯高通**，并对 FFT 前补零到 2 的幂〔论文 §3.3、代码〕。
3. 超参固定为 patch 5、截止频率 0.35，理由是「兼顾中频结构与高频细节、且不明显放大噪声」〔论文 §3.3 图 2〕。

> [!IMPORTANT]
> 最值得带走的是**数字分解**，不是「我们提了 Eagle 损失」这个说法。8× 下整体 SSIM 从 0.8412 到 0.8791，其中多损失重训贡献 +0.0359，Eagle 本身只贡献 **+0.0020**（PSNR 同理：+1.19 dB 对 **+0.15 dB**）〔论文 表 2〕。也就是说，这篇的实际增益主要来自「换一套损失重新训练」，Eagle 是边际改进。

证据强度要打折看三点：**只有测试集风格的汇总指标、没有方差与显著性**；**消融基线与本方法不是同一训练协议**（见第 4 节）；**没有推理与提交脚本**，表 1 无法从仓库直接复现（见第 5 节）。

## 2. 问题及研究位置

CMRxRecon2024 的核心难点不是「重建一张图」，而是**一个模型同时覆盖多种对比度，并在验证/测试里遇到训练时没见过的对比度**（Flow2d、BlackBlood）〔论文 §2.1〕。不同对比度对「什么细节重要」的要求不一样：Cine 看运动，Aorta 看血管壁，Mapping 看心肌组织特性〔论文 §1〕。用单一 L1/SSIM 训出来的模型，容易把不同模态的细节平均掉。

论文的自我定位是：PromptMR 擅长补**低频**（结构完整性），对**高频**（边缘、纹理）恢复不足；而高频恰好是多对比度读片时最敏感的部分〔论文 §3.1〕。所以它不去改架构，而是用一个「在梯度方差图的频谱上比较高频能量」的损失去直接惩罚高频差异。

同期/相邻工作的坐标：

- **PromptMR（文献 [9]）**：本文的骨架与基线，多对比度 + 多帧的 k 空间提示重建。
- **EAGLE 损失（文献 [7]）**：本文损失的直接来源，原用于 CT 图像重建。
- **CMRxRecon2023 总结（62 号）与 CMRxRecon2024 总结（63 号）**：给出这两届挑战赛的排名与主流方案谱系，HyperCMR 属于「PromptMR 家族 + 损失工程」这一支。
- **HierAdaptMR（65 号）**：同一作者组在 CMRxRecon2025 上的后续，冻结 PromptMR+ 主干做跨中心适配——说明这条线的重心后来从「损失」转向「域适应」。

## 3. 核心方法和数据流

前向模型与重建目标沿用标准的并行成像写法：

$$\mathbf{k} = \mathbf{M}\mathcal{F}\mathbf{S}\mathbf{x} + \boldsymbol{\epsilon},\qquad \hat{\mathbf{x}} = \mathcal{R}_{\theta}\left(\mathbf{M}\mathcal{F}\mathbf{S}\mathbf{x}\right)$$

第一式是「图像乘敏感度、傅里叶变换、按掩膜欠采样、加噪声」；第二式表示用一个可学习映射 $\mathcal{R}_{\theta}$ 直接从欠采样测量复原图像——本文的 $\mathcal{R}_{\theta}$ 就是 PromptMR，只有训练它的目标函数变了。

五项损失与总目标：

$$L_{\text{total}} = \alpha_1 L_{\text{fidelity}} + \alpha_2 L_{\text{recons\_ssim}} + \alpha_3 L_{\text{eagle}} + \alpha_4 L_{\text{vgg}} + \alpha_5 L_{\text{reg}}$$

其中 $L_{\text{fidelity}}=\lVert k_{\text{pred}}-k_{\text{fully}}\rVert_2^2$ 在 k 空间比较修复结果与全采样真值，$L_{\text{recons\_ssim}}=1-\mathrm{SSIM}$ 管结构，$L_{\text{eagle}}$ 管高频，$L_{\text{vgg}}$ 管感知，$L_{\text{reg}}=\lVert k_{\text{recons}}\rVert_1+\beta\lVert k_{\text{recons}}\rVert_2$ 管稀疏与平滑〔论文 §3.2〕。

Eagle 损失本身是**在梯度方差图上做频谱比较**。设 $G_x=\mathrm{Scharr}_x * I$、$G_y=\mathrm{Scharr}_y * I$ 为图像的水平/垂直梯度图，把每张梯度图切成不重叠的 $p\times p$ 小块并取方差，得到方差图 $V\in\mathbb{R}^{H/p\times W/p}$；对其做 2D FFT 并取幅值，与高通权重 $B$ 相乘后比较 L1：

$$L_{\text{eagle}} = \sum_{d\in\{x,y\}} \left\lVert B\odot\left|\mathcal{F}\big(V_d^{\text{pred}}\big)\right| - B\odot\left|\mathcal{F}\big(V_d^{\text{gt}}\big)\right| \right\rVert_1$$

$B$ 是 2 阶巴特沃斯高通：

$$B(f) = 1 - \frac{1}{1+\left(f_c/\lVert f\rVert\right)^{4}}$$

$\lVert f\rVert$ 是归一化频率半径，$f_c=0.35$ 是截止频率，$p=5$ 是 patch 边长。频率越高 $B$ 越接近 1，于是这项损失只在「细节被抹掉」时才强烈惩罚，而对整体亮度/对比度不敏感。

```pipeline
输入与固定 ACS | 每条 k 空间固定 16 条中心行作为自校准信号；$R\in\{4,8,10\}$ 的低频等距掩膜在训练时随机取
敏感度估计 | SensNet 从这 16 行估计线圈敏感度图，逐级参与数据一致性
初始重建 | iFFT 后与敏感度图做 RSS 合并，得到单通道初始图像，作为 PromptUnet 的输入
k 空间精修 | PromptUnet 在图像域预测残差/修复量，变回 k 空间后替换已采集位置以外的分量（PromptMR 的展开结构，12 级）
损失回传 | 五项损失加权求和：$L_{\text{fidelity}}$ 与 $L_{\text{reg}}$ 在 k 空间，SSIM / Eagle / VGG 在归一化后的图像域
```

几个来自代码、论文没写的实现细节：

- **输入排布**：10 个线圈 × 5 个相邻时间帧 = 50 通道，输出单通道，与论文「connecting slices from two adjacent time frames … 50 channels」一致〔论文 §3.1、代码 `num_adj_slices=5`〕。
- **规模**：`num_cascades=12`、`n_feat0=48`、`feature_dim=[72,96,120]`，敏感度分支 `sens_n_feat0=24`〔代码 `train_acc10.py`〕。论文正文没有给这些数字。
- **Eagle 用了两次**：一次在提交区域裁剪图上（权重 0.6），一次在全图上（权重 0.4），合计乘 $\alpha_3=0.05$〔代码〕。论文只写了一个 $L_{\text{eagle}}$。
- **所有图像域损失都在逐切片 min-max 归一化之后计算**，SSIM 的 `data_range=1.0` 也来自这一步〔代码〕。

> [!TIP]
> **为什么是「方差图的频谱」而不是「梯度图的频谱」？** 直接对梯度做 FFT，比较的是「这条边有多强」；先切块取方差，比较的是「这个小区域内边缘能量有多不均匀」。后者对噪声和局部对比度变化更不敏感，惩罚的是「纹理结构被抹平」而不是「亮度整体偏移」。这也是 Eagle 原论文在 CT 上的设计动机。

> [!WARNING]
> 论文说 $\alpha_4=0.1$（VGG 感知损失），代码写的是 `0.01 * loss_vgg`；论文说 $L_{\text{fidelity}}$ 是 $\lVert k_{\text{pred}}-k_{\text{fully}}\rVert_2^2$，代码实际比较的是**归一化后的 k 空间幅度**（`normalize_kspace` 取模长再除最大值），丢掉相位。两处都以代码为准更安全，但复现论文数值时会对不上〔代码事实，2026-12-09〕。

## 4. 论文证据与实验范围

**数据**：CMRxRecon2024 多对比度 k 空间；训练集 Cine 196、Aorta 154、Mapping 193、Tagging 143 例；验证/测试各模态 60 例，且引入训练时未见过的 Flow2d 与 BlackBlood〔论文 §2.1〕。论文没有给训练/验证的具体划分比例，也没有说明测试集是否公开。

**主结果（表 1，全部是本文方法）**：论文只报了自家模型在不同加速倍数与模态上的指标，没有同表列出任何对比方法。

| 模态 | 4× SSIM / PSNR | 8× SSIM / PSNR | 10× SSIM / PSNR |
|---|---|---|---|
| Tagging | 0.9621 / 38.57 | 0.9162 / 33.98 | 0.9112 / 33.20 |
| Mapping | 0.9508 / 37.33 | 0.8880 / 31.87 | 0.8791 / 30.91 |
| Cine | 0.9391 / 36.54 | 0.8512 / 30.83 | 0.8121 / 29.13 |
| Aorta | 0.9393 / 36.70 | 0.8475 / 31.12 | 0.8078 / 29.61 |
| BlackBlood | 0.9426 / 36.14 | 0.8404 / 30.22 | 0.7842 / 28.30 |
| Flow2d | 0.9770 / 40.98 | 0.9212 / 33.38 | 0.9121 / 32.38 |
| Overall | 0.9518 / 37.71 | 0.8774 / 31.90 | 0.8511 / 30.59 |

单位：SSIM 无量纲、PSNR 为 dB；NMSE 在原文表中另有列，此处省略以节省版面。数据取自论文 表 1〔论文〕。

**消融（表 2，8×）**：这是全文唯一有对比的实验，三行分别是「预训练 PromptMR（仅 SSIM 损失）」「本文多损失但不含 Eagle」「本文多损失含 Eagle」。

| 模态 | PromptMR+SSIM：SSIM / PSNR | 无 Eagle：SSIM / PSNR | 含 Eagle：SSIM / PSNR |
|---|---|---|---|
| Tagging | 0.7423 / 28.60 | 0.9155 / 33.92 | 0.9166 / 34.03 |
| Mapping | 0.8878 / 31.86 | 0.8890 / 31.93 | 0.8941 / 32.18 |
| Cine | 0.8387 / 30.29 | 0.8497 / 30.69 | 0.8512 / 30.83 |
| Aorta | 0.8311 / 30.57 | 0.8457 / 31.05 | 0.8487 / 31.12 |
| BlackBlood | 0.8394 / 30.19 | 0.8422 / 30.27 | 0.8426 / 30.40 |
| Flow2d | 0.9078 / 32.37 | 0.9205 / 33.20 | 0.9212 / 33.38 |
| Overall | 0.8412 / 30.65 | 0.8771 / 31.84 | 0.8791 / 31.99 |

**这张表最该被质疑的地方**：基线的 Tagging SSIM 只有 0.7423，比本文低 0.17，而同表其它模态只低 0.001–0.01。这么大的单模态落差很难用「损失函数更好」解释，更可能是**预训练 PromptMR 与 CMRxRecon2024 的 Tagging 数据分布不匹配**（该 checkpoint 大概率来自 2023 年数据/另一套预处理）。所以表 2 证明的是「换损失 + 重训比直接用旧 checkpoint 好」，而不是「Eagle 损失带来这么多收益」；Eagle 的真实边际收益应按第 2、3 行之差读，即整体 +0.002 SSIM / +0.15 dB〔本站推断，数值为论文表中两行相减〕。

> [!NOTE]
> 论文没有报告标准差、置信区间或任何配对检验；「consistently outperforms」在 6 个模态 × 3 个指标上确实每格都更高，但没有重复实验支撑这个「consistently」的统计含义。

**随机采样任务（Task 2，补充材料 A）**：4 张 A100 80G 分布式训练，每个 epoch 随机取一半数据，11 组 batch 分别设 6/6/4/6/4/4/2/6/6/10/4，一个 epoch 23.65 小时；正文没有给出任何 Task 2 数值，只有图 5 的示例重建〔论文 A.1、A.2〕。仓库 README 声称 Task 1 第 6 名、Task 2 第 5 名，这个排名**只能作为作者自述**，未在论文中给出官方榜单链接。

## 5. 代码与可复现性

**仓库**：`github.com/Ruru-Xu/HyperCMR`，MIT 许可（`LICENSE`，Copyright 2024 Ruru Xu）。结构极简：

```
data_processing/  prepare_h5py_dataset_for_training.py, utils.py
training_task1/   eagle_loss.py, mri_data_task1.py, promptmr_task1.py, train_acc10.py
training_task2/   eagle_loss.py, mri_data_task2.py, promptmr_task2.py,
                  train_with_distribution.py, train_with_distribution.sbatch
```

只读核对结论：

- **只有训练脚本，没有推理/提交脚本**。CMRxRecon2024 要求按规定的 h5 命名与目录提交，仓库里没有对应的 `inference.py` 或 submission 组装代码；想复现表 1 必须自己写评估与导出流程〔代码事实〕。
- **没有预训练权重**，也没有 `requirements.txt` 或环境文件。`fastmri`、`pytorch_msssim`、`torchvision`、`h5py` 等依赖需要自行对齐版本〔代码事实〕。README 只写了两条命令（`prepare_h5py_dataset_for_training.py`、`train_acc10.py`）。
- **数据路径写死为作者机器**：`--data_path` 默认 `/media/ruru/.../ChallengeData/MultiCoil`，输出目录默认 `/home/ruru/...`；`sbatch` 里写死 `/ari/users/rxu/...` 与 conda 环境 `~/ruruCMR`。不改参数跑不起来〔代码事实〕。
- **模型与损失可读性尚可**：`promptmr_task1.py` 是 PromptMR 的完整复刻（含 `SensitivityModel`、`PromptMRBlock`），`eagle_loss.py` 是 127 行独立模块，可以直接搬到别的重建项目里用。注意 `training_task2/eagle_loss.py` 里混进了 matplotlib 调试代码（`plot_weights`、`enhance_contrast`），Task 1 版本是干净的〔代码事实〕。
- **架构超参不在论文里**：12 级展开、5 个相邻帧、48 通道首层、feature_dim 72/96/120，只能从 `train_acc10.py` 第 235 行附近读到。

**论文与代码不一致处（复现前必须知道）**：

1. VGG 权重：论文 0.1，代码 0.01。
2. 保真损失：论文写复数 k 空间 L2，代码是归一化幅度图的 MSE。
3. Eagle 权重结构：论文单一 $L_{\text{eagle}}$，代码是 $0.6\times$ 裁剪区 + $0.4\times$ 全图。
4. 正则项第二项系数：论文写 $\beta$ 未给值，代码是 0.05。
5. 训练超参：论文 lr 9e-5、StepLR step 2 / gamma 0.95；代码 argparse 默认 1e-4、step 3 / gamma 0.9（`train_acc10.py` 用默认值还是命令行覆盖，取决于作者实际命令，仓库里没有记录）。
6. batch size：论文 10× 的 11 组依次是 aorta_sag 2、aorta_tra 2、cine_lax204 2、cine_lax168 2、cine_sax246 2、cine_sax162 1、cine_sax204 1、cine_lvot 2、T1map 2、T2map 4、tagging 2；代码默认值是 sax246 1、sax162 2、sax204 1（与论文的 2/1/1 正好错位），其余一致。

> [!CAUTION]
> 不要用表 1 的 PSNR 横向比较别的 cine 重建论文。这里是 CMRxRecon2024 按模态汇总的测试集指标，统计口径（按切片还是按病例、是否只算 RSS 幅度图、是否含背景）论文未交代；与 OCMR、fastMRI 上的数字不同源。同样，表 2 的「PromptMR+SSIM」是**旧 checkpoint**，不是在同一数据上重训的 PromptMR，把它当「PromptMR 的公平基线」会高估本文增益。

**可复现范围**：数据侧只依赖公开的 CMRxRecon2024 数据集（挑战赛结束后应可从官网申请）；代码侧可复现「训练」这一步，但评估口径、提交格式、权重都得自己补。以「读懂 Eagle 损失怎么实现」为目的，这个仓库够用；以「复现表 1」为目的，工作量不小。

## 6. 建议阅读顺序

1. 先看 §3.3 与图 3：把「Scharr 梯度 → 分块方差 → FFT → 巴特沃斯高通 → L1」这五步走顺，再回头看公式。
2. 读 §3.2 的五项损失与权重，问一句每项在哪个域、惩罚什么。
3. 跳到表 2，先自己算第 2、3 行之差，再看作者怎么描述 Eagle 的作用。
4. 读 §4.1 的算力清单：单卡 16–26 小时/epoch、11 组串行，理解为什么这类工作难做大规模消融。
5. 最后读代码里的 `eagle_loss.py`，对照公式确认截止频率与 2 阶巴特沃斯的写法。

## 7. 前后关联

- **PromptMR（文献 [9]）**：HyperCMR 的全部结构基础；本文只改训练目标，可与 60 号 LoopMR 对照——后者用单块共享参数把参数量压到 1/9，代表「改架构」的另一条路。
- **EAGLE 损失（文献 [7]）**：把 CT 重建里的边缘感知损失迁到 MRI；本文的改动是高斯→巴特沃斯、加 padding、固定 patch 与截止频率。
- **CMRxRecon2024 总结（63 号）**：提供这届挑战赛的官方排名、参赛队方案与推理时间，可用来核对作者自述的「第 6 名」。
- **CMRxRecon2023 总结（62 号）**：多对比度/多视图挑战赛的第一届总结，PromptMR 家族的方法谱系在这里能看清。
- **HierAdaptMR（65 号）**：同组后续，冻结 PromptMR+ 主干做层级适配器；如果关心「未见对比度泛化」，这篇比 HyperCMR 更直接。
- **CineVN（61 号）**：同样是 CMR 重建，但走「多级浅展开 + 周期 CG」的数值优化路线，与本文的「损失工程」形成对照。

## 8. 链接

- 论文（arXiv v1）：<https://arxiv.org/abs/2410.03624>
- 正式版（Springer LNCS，DOI）：<https://doi.org/10.1007/978-3-031-87756-8_15>
- 代码：<https://github.com/Ruru-Xu/HyperCMR>
- 挑战赛官网：<https://cmrxrecon.github.io/2024/Home.html>
- 全文中英对照精读：[/pathology-atlas/learning/hypercmr-story.html](/pathology-atlas/learning/hypercmr-story.html)
