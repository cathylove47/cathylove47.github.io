# 43｜AdaptNet：给展开网络每一级尾部挂两层 3×3 线性卷积，只在测试时调这 0.03% 的参数

**论文**：Test-Time Model Adaptation for Image Reconstruction Using Self-supervised Adaptive Layers，Yutian Zhao, Tianjing Zhang, Hui Ji（新加坡国立大学数学系），ECCV 2024，LNCS vol. 15095，pp. 111–128，DOI 10.1007/978-3-031-72913-3_7；**未检索到 arXiv 版本**（本页判断：ECCV 双盲期间未公开挂预印本，之后是否补挂未确认）
**定位**：面向"测试时适应"设计的展开网络——不改预训练权重，只在每个迭代阶段尾部加一个线性 AdaptBlock，用 R2R 式自监督损失在单个测试样本上调它；理论动机是"线性去噪 CNN = 维纳滤波，小卷积可把全局维纳滤波校到样本级"
**精读核验**：2026-12-02 依据 ECCV 开放获取 PDF 全文（§1–5、Fig. 1–4、Table 1–8、参考文献）读过；补充材料（无噪声结果、不同测量矩阵、MRI→自然图像）**未获取**，正文提到的相应结论本页不引用；官方仓库 `yutianzhao-00/TTT-AdaptNet` 经 GitHub 网页/API 核对文件清单与 README，**只读未复现、未运行任何代码**。表格由 PDF 转文本得到，部分列在转换中错位，下面只引用能和表头逐列对上的数字。

## 原文摘要

> Image reconstruction from incomplete measurements is a basic task in medical imaging. While supervised deep learning proves to be a powerful tool for image reconstruction, it demands a substantial number of latent images for training. To extend the application of deep learning to medical imaging where collecting latent images poses challenges, this paper introduces an self-supervised test-time adaptation approach. The proposed approach leverages a pre-trained model on an external dataset and efficiently adapts it to each test sample for optimal generalization performance. Model adaption for an unrolling network is done with additional lightweight adaptive linear layers, enabling efficient alignment of testing samples with the distribution targeted in the pre-trained model. This approach is inspired by the connection between linear convolutional layer and Wiener filtering. Extensive experiments showed significant performance gain of the proposed method over other unsupervised methods and model adaptation techniques in two medical imaging tasks.

*来源：ECCV 2024 开放获取 PDF 首页摘要（原文拼写 "an self-supervised"、"adaption" 保留）。*

## 中文摘要

> 从不完整测量重建图像是医学成像的基本任务。监督深度学习很强，但需要大量潜图像（真值）训练。为把深度学习推广到真值难以获取的医学成像，本文提出一种自监督的测试时适应方法：利用外部数据集上预训练的模型，并把它高效地适配到每个测试样本，以获得最佳泛化性能。对展开网络的适配通过额外的轻量线性自适应层完成，使测试样本能与预训练模型所针对的分布高效对齐。这一思路受"线性卷积层与维纳滤波的联系"启发。大量实验显示，在两个医学成像任务上，所提方法相对其他无监督方法与模型适应技术有显著提升。

*译文：逐句对译，未增删。"latent image"译为"潜图像（真值）"。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 医学成像从不完整测量重建图像，监督深度学习依赖大量真值
现有做法 | 外部预训练展开网络配合自监督损失，或逐样本内部学习
关键瓶颈 | 训练与测试分布失配时泛化下降，逐样本重训又代价高
核心矛盾 | 如何在每个测试样本上高效适配，同时不破坏预训练模型
本文切口 | 只在每个展开级尾部加轻量线性自适应层，测试时用自监督损失微调
```

**图意说明**：这条链先对比外部预训练与逐样本内部学习的局限，再把焦点放到测试时适配的参数位置与数量上。

### 论文框架图

```pipeline
输入数据 | 外部数据预训练的展开网络与单个测试样本的欠采样测量
插入自适应层 | 在每一阶段去噪子网后加 AdaptBlock，零初始化以保持原模型
自监督适应 | 用 L_range 与 L_null 构造损失，仅更新自适应层参数
多步更新 | 对单个测试样本做有限次梯度更新，得到样本级适配参数
输出结果 | 对多次加噪输入的重建取平均，得到适配后的重建图像
```

**图意说明**：流程冻结预训练主干，只在各级尾部挂接零初始化的线性自适应层，并用无真值损失在单个测试样本上快速微调。

## 1. 三分钟摘要与推荐理由

做法一句话：预训练一个 12 阶段的 PGDA 展开网络并锁住；每个阶段的去噪子网后面接一个 **AdaptBlock**（一步梯度下降 + 两层单通道 3×3 无激活卷积，卷积初始化为 0、梯度步长初始化 0.5）；测试时只对这些新参数做 T 次（MRI 200 次、CT 100 次，§4）梯度更新，损失为 **L_range + λ·L_null**（式 7–9），不需要任何真值。

三个值得记的点：

1. **改网络结构，而不是改损失**。作者明确说此前 DDSSL、MetaCS 的贡献在自监督损失，本文损失基本沿用 R2R，增量在"哪些参数可被调"。
2. **有一个能讲通的线性理论**：去掉非线性与偏置后，堆叠的小卷积等价于一个大滤波器，其最优解是维纳滤波器 ĥ = E|x̂|² / (E|x̂|² + E|n̂|²)（频域逐点，式 6）。若测试样本的功率谱与训练平均谱相近，则一个小滤波器就能把"全局维纳滤波"校到该样本的 oracle 维纳滤波（Fig. 1：ADNI 上 5×5 滤波使两个测试样本的对数谱对齐到平均谱）。这是启发式动机，不是对带 ReLU 的真实网络的定理（本页判断）。
3. **参数极少**：AdaptNet 0.234k 参数，占 790k 主干的 0.03%（Table 4）。

推荐理由：它是本组 5 篇里唯一把"**适应参数放在哪里、放多少**"当作主问题的，并给出了与全量微调、bias-tuning、gain-tuning 的同模型同损失对照。局限：主干是小型展开网络，单线圈仿真实验为主，且损失里的 L_null 用到预训练输出 x\* 当伪标签（见 §3）。

## 2. 问题及研究位置

问题：监督重建需要大量真值，训练集小/有偏，遇到新病变泛化差；纯内部学习（DIP 类）每个样本从零训，慢。作者的设定（§1.2）：给定在外部数据上预训练的 F(·,θ\*)，对新样本 ỹ 高效适配，**允许以牺牲其他样本表现为代价**（即纯样本级适配，不要求保持通用性）。

文内定位（§1.1、§2）：

- **监督 / 即插即用 / 扩散先验**：依赖训练-测试分布对齐，失配时失效。
- **无监督外部学习与内部学习**（REI、BNN、ASGLD 等）：外部学习仍有泛化问题；内部学习逐样本从头训，代价高。
- **无监督元学习与 TTA**：MetaCS（SURE 损失，CVPR 2023）、DDSSL（双域自监督损失，ECCV 2022）；Darestani et al. 的 TTT（ICML 2022）被作为通用 TTA 引用。作者指出这些工作的自监督损失"仍落后于监督方法"，因此另辟"网络设计"一路。
- **参数高效微调**：Gain-tuning、Bias-tuning（Mohan et al., NeurIPS 2021）作为直接对手。

## 3. 核心方法和数据流

```text
预训练（离线，真值监督）
  骨架：PGDA 展开 12 阶段（沿用 DDSSL 结构）
        每阶段：梯度步 z = x − ρΦᵀ(Φx − y)  →  去噪子网 F（9 层卷积，中间 6 层带 ReLU）
  训练：Adam，lr 5e-4 常数；MRI 200 epoch，CT 500 epoch
  数据：ADNI（300 训练 / 21 测试，Gaussian 与 Radial 掩膜，r=1/3,1/4,1/5）
        fastMRI 单线圈子集（180 训练 / 20 测试，4×/8×，2D Gaussian / Poisson / 1D Uniform）
        CT：50 视角稀疏视图，I0 = 1e5, 5e4, 1e4, 5e3，Poisson + 高斯噪声

测试时适应（每个测试样本 ỹ 独立）
  锁住 θ*；每阶段在 F 之后加 AdaptBlock(φ)：
      一步梯度下降（步长初值 0.5）+ 两层 3×3 单通道线性卷积（初值 0，即初始等价于原模型）
  损失：
      L_range = E‖Φ F(ỹ+ε′; θ*,φ) − (ỹ+ε′)‖²           ε′~N(0,σ1²I)，R2R 式加噪
      L_null  = E‖(I − Φᴴ(ΦΦᴴ)⁻¹Φ)[F(Φ(x*+ε″)) − (x*−ε″)]‖²   x*=F(ỹ,θ*)，ε″~Poisson(x*)
      总损失 = L_range + λ·L_null；φ ← φ − ∇φ(...)，T 次
  输出：对 T 次加噪输入的 F(ỹ_i+ε′_i; θ*,φ*) 取平均
```

设计要点与我的读法：

- **零初始化**使适配起点就是预训练模型，不会一开始破坏性能（本页判断，作者只说明了初始化值）。
- **L_range 管值域、L_null 管零空间**：值域上有测量可用，R2R 加噪即可；零空间上测量无信息，作者把预训练输出 x\* 当带噪观测，用与图像相关的 Poisson 噪声构造一致性项。Table 6 显示去掉 L_null 后各设定 PSNR 一致下降（如 Radial 1/3：33.59 → 34.13）。注意这等于把预训练输出作伪标签，若预训练模型在零空间有系统偏差，该项会固化它（本页判断，论文未讨论）。
- **只有线性层 + 线性理论**：理论推导只覆盖无偏置、无激活的卷积；论文也承认带非线性的 CNN 的贝叶斯性质"仍是开放问题"（§3.1）。

## 4. 论文证据与实验范围

对照方法分四类：经典（SparseMRI / FBP）、无监督（REI、BNN、ASGLD、Score-MRI）、监督（GAN、ADMMNet、Restormer、FISTANet）、模型适应（DDSSL、MetaCS）；另有"Pre-trained"为同骨架未适应的模型。MRI 结果沿用 MetaCS 论文数字，**CT 为作者在调参后复现的数字**（§4 原文），MetaCS 的模型被放大以与本文大小对齐（§4.1）。

- **MRI 主表（噪声设定）**：ADNI Table 1，Radial r=1/5：Pre-trained 29.86、DDSSL 30.89、MetaCS 30.98、AdaptNet 33.01 dB（SSIM .90）；r=1/3：30.39 → 31.62 / 31.80 → 34.82。fastMRI Table 2，Poisson ×4：Pre-trained 33.74、DDSSL 34.65、MetaCS 34.88、AdaptNet 36.51 dB。
- **CT 主表**：Table 3，I0=1e5：Pre-trained 33.71、DDSSL 36.61 dB 为同表最后两列；因列错位无法确认其上 AdaptNet 的单元，具体数字请回看原表。作者文字称在低强度（噪声大）下优势更明显（§4.2）。
- **与其他适应方式对照（Table 4，同一预训练模型、同一损失）**：全量微调 790k 参数（100%）、14.29 s；bias-tuning 0.768k（0.1%）、9.98 s；gain-tuning 3.1k（3.39%）、8.67 s；AdaptNet 0.234k（0.03%）、11.69 s。Radial 1/5 的 PSNR：30.14 / 29.94 / 29.77 / **31.68**。耗时栏对应的具体平台未在转换文本中保留（本页判断：以 RTX 3090 为主，仓库 README 声明）。Fig. 4：AdaptNet 约 20 次迭代即超过其他方法的最终水平。
- **块大小（Table 5）**：1 层 / 2 层 / 3 层 AdaptBlock = 118 / 234 / 352 参数；2 层最好（Radial 1/5：31.22 / 31.68 / 31.30）；作者解释 3 层对单样本过拟合、1 层容量不足。
- **预训练集大小（Table 7）**：fastMRI Poisson×4 训练 200/400/800 张：AdaptNet 36.51 / 36.58 / 36.72，全量微调 35.58 / 35.60 / 35.64；ADNI 训练 100 vs 300 张同样有稳定增益。
- **自然图像 → MRI（Table 8）**：用 BSD 500 张切成 1500 个 192×160 patch 预训练，AdaptNet\*（自然图像起点）适配后 Radial 1/5 为 30.86，表中平均增益：AdaptNet\* +3.61 dB、AdaptNet（MRI 预训练）+3.36 dB，即自然图像起点的增益更大（Table 8 增益列）。

范围限制：全部为 2D 单线圈仿真（MRI 为单线圈 k 空间 + 加性高斯噪声，ADNI/fastMRI 仅 20 张量级测试图）；测试集很小，无置信区间或显著性；只报 PSNR/SSIM，无下游诊断；无多线圈、无真实欠采样采集；所有 TTA 设定均是**单样本全量测量上适配**，不涉及病人级（跨切片/跨体积）共享适配；论文未讨论适配失败时的回退。

## 5. 复现与审计重点

仓库 `yutianzhao-00/TTT-AdaptNet`（约 20 星，README 标 ECCV 2024）核对结果：

- **有的**：`models/unrolling.py`、`unrolling_scale_new.py`（展开网络与带缩放的变体）、`physics/mri.py`、`dataset/mridb.py`、`masks/`（两个掩膜：`mask1s0.25.mat`、`mask2r0.25.mat`）、`train_mri_noisy.py`（预训练）、`demo_mri_ttt_partial_noisy.py`（测试时适应）、`demo_test_mri_noisy.py`、`utils.py`，以及一个预训练权重 `pth/2r_0.25_mri_noisy.pkl`。
- **没有的**：**CT 代码与权重不在仓库**（只有 `physics/mri.py`），Table 3 的 CT 结果不能从仓库复现；仅一个掩膜/加速比的权重（0.25，对应 Radial 与 Gaussian 之一），完整 Table 1–2 需自行训练；训练数据放在 README 提供的 Google Drive 链接中，需自行获取，许可证未见说明；README 环境为 RTX3090、Python 3.8、PyTorch 1.8.0。
- 审计要点（本页判断）：(1) MRI 对照数字取自 MetaCS 论文，CT 数字为作者调参复现，两类数字的"同条件程度"不同；(2) 3×3×2 的 AdaptBlock 对"线性滤波近似维纳滤波"的理论与真实非线性网络之间没有定量检验，建议做"拆掉 ReLU 的线性版"对照；(3) λ、σ1 等超参的选取方式（是否使用真值调参）正文未交代，若在测试样本真值上调，则不是严格的无真值协议；(4) 一次只适配一个样本，若要换成病人级需重新设计损失与参数共享。

## 6. 建议阅读顺序

摘要 → §1.2 问题设定（注意"允许牺牲其他样本"） → §3.1 维纳滤波推导 + Fig. 1 → §3.2 AdaptBlock 结构与式 (7)(8)(9) → Table 4 + Fig. 4（与全量/bias/gain 对照，最核心） → Table 5、Table 6 消融 → Table 1–3 → §4.4 + Table 8（自然图像预训练） → 仓库 `demo_mri_ttt_partial_noisy.py` 看 AdaptBlock 如何挂载。

## 7. 前后关联

本组"MRI 测试时适应"5 篇的脉络：

1. **Darestani 等，ICML 2022（TTT）**：最早把测试时训练系统用于 CS 重建，对整个网络做自监督微调，证明可缩小自然分布偏移差距。
2. **ZS-SSL，ICLR 2022**：单样本零样本自监督，把测量划分成训练/损失两部分，对单个 k 空间从头/微调。
3. **MetaCS，CVPR 2023**：把"可快速适应"放进预训练阶段（元学习 + SURE 损失），本文的直接前驱与对比对象。
4. **AdaptNet，ECCV 2024（本篇）**：固定损失思路，转而问"该调哪些参数"，答案是展开网络里的少量线性层。
5. **D2SA，NeurIPS 2025**：沿"适应什么"这条线的后续（具体细节见该篇笔记）。

对"为测试时适应设计的展开网络 / 少参数、病人级适应、安全回退"这一研究构思的启发（本页判断）：

- **少参数**：本文给了最干净的证据——0.03% 参数（Table 4）即可超过全量微调，且收敛更快（Fig. 4）、对样本量不同的预训练集都有增益（Table 7）；过大的 AdaptBlock 反而过拟合（Table 5）。可把"参数规模—单样本过拟合"曲线当作设计变量。
- **适应模块要与预训练体系解耦**：零初始化 + 锁死主干，使 TTA 起点等于原模型，天然提供"φ = 0 即回退"的位置；论文自己没有做回退/置信度判断，这是可补的缺口。
- **病人级适应**：本文是单样本；若改为同一病人多切片共享一组 AdaptBlock（φ 在病人内共享、跨病人重置），样本量增大后或可容纳更大模块并稳定 L_null 的伪标签，此为假设，需实验验证。
- **为 TTA 设计的展开网络**：本文只是在现成 PGDA 展开上"外挂"，并不是原生设计；若让每一级预留线性适配接口并在预训练时用元学习（MetaCS 式）准备好，二者可叠加。站内参照：[39 号 SDUM](39-sdum.md) 的展开网络结构可作为外挂 AdaptBlock 的候选骨架；[37 号通用先验](37-general-prior.md)讲"先验容量与来源"，与本文 Table 8（自然图像起点也能适应到 MRI）互为印证。
- **风险**：L_null 以预训练输出做伪标签；自然图像预训练结果只在 ADNI 仿真上展示，不外推到真实多线圈数据。

## 8. 链接

- [ECCV 2024 开放获取 PDF](https://www.ecva.net/papers/eccv_2024/papers_ECCV/papers/05391.pdf)
- [Springer 章节（DOI 10.1007/978-3-031-72913-3_7）](https://doi.org/10.1007/978-3-031-72913-3_7)
- [ECCV 2024 海报页](https://eccv.ecva.net/virtual/2024/poster/1800)
- [官方代码 yutianzhao-00/TTT-AdaptNet](https://github.com/yutianzhao-00/TTT-AdaptNet)
- 相关前驱：Quan et al. DDSSL（ECCV 2022）、Qin et al. MetaCS（CVPR 2023）、Pang et al. R2R（CVPR 2021）、Mohan et al. Gain-tuning（NeurIPS 2021）
