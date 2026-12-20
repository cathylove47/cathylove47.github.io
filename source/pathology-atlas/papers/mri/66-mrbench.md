# 66｜MRBench：把三个 MRI 重建基础模型放进同一套受控实验

**论文**：Siying Xu, Sergios Gatidis, Thomas Küstner. *MRBench: Evaluating Robustness and Generalization of MRI Reconstruction Foundation Models in Cardiovascular MR.* arXiv:2611.37405v1（2026-11-27 提交，21 页含 4 页补充材料，eess.IV）。Elsevier 期刊投稿格式，录用与正式出版信息未核实。

**定位**：不提新网络，提评测协议——用统一的模型适配器把 RAM、SDUM、CardioMM 接入同一套受控扰动（加速、掩码形状、ACS 大小、噪声、两类运动、全局缩放、幅度导出 k 空间、跨解剖），主战场是 65 例自建心脏电影 MRI，然后回答「这些基础模型到底在什么条件下能用」。

**精读核验**：正文、5 个编号公式与 31 条参考文献取自 arXiv 源码包 `arXiv.tex`（2026-11-30 打包），图取自源码包 `figs/*.pdf` 以 220 dpi 渲染后转 WebP。代码结论来自 2026-12-09 只读克隆 `github.com/lab-midas/MRBench`（commit `2753672`，2026-12-01）。主要数值用仓库 `website/data/*.csv|json` 逐患者复算核对，明细见各节「本站讲解」段。全文未在本机运行，未下载权重，未用 GPU。

## 原文摘要

> Foundation models are emerging for MRI reconstruction, aiming to support diverse acquisition settings within a single model. However, differences in training data, preprocessing, and evaluation protocols make it difficult to assess and compare their generalization and operating limits directly. To solve this problem, we developed MRBench, a standardized, reproducible, and extensible framework for evaluating MRI reconstruction models under controlled test conditions. The primary evaluation was conducted on an in-house cardiac cine MRI dataset including 65 patients, with additional experiments using public CMRxRecon cardiac and fastMRI brain and knee data. The evaluated foundation models showed distinct performance and robustness profiles across test conditions. Some changes led to gradual degradation in reconstruction quality, whereas other variations exposed model-specific inference failures when key acquisition or preprocessing requirements were not satisfied. Models with higher reconstruction accuracy under a given condition were not necessarily more stable as the test conditions changed. In addition, current foundation models still showed limited generalization. Reconstruction performance decreased substantially when models were applied outside their development domains, particularly to different anatomies.

*来源：arXiv 摘要页（`arxiv.org/abs/2611.37405`），逐字原文，未改写、未压缩。arXiv 版摘要比 PDF 里的结构化摘要少了「运动伪影难以去除」一句，本页采用 arXiv 版。*

## 中文摘要

> 用于 MRI 重建的基础模型正在出现，目标是用单一模型支持多样的采集设置。然而，训练数据、预处理与评测协议上的差异，使直接评估和比较它们的泛化性与工作边界变得困难。为解决这个问题，我们开发了 MRBench——一个标准化、可复现且可扩展的框架，用于在受控测试条件下评测 MRI 重建模型。主评测在一份包含 65 名患者的自建心脏电影 MRI 数据上进行，另用公开的 CMRxRecon 心脏数据与 fastMRI 脑、膝数据做补充实验。被评测的基础模型在不同测试条件下呈现出彼此不同的性能与鲁棒性轮廓。有些变化只带来重建质量的逐渐下降，另一些变化则在关键的采集或预处理要求未被满足时，暴露出模型特有的推理失败。在某一给定条件下重建精度更高的模型，未必在测试条件改变时更稳定。此外，当前基础模型的泛化能力仍然有限：当模型被用于其开发域之外、尤其是不同解剖部位时，重建性能显著下降。

*译文：对应上方英文摘要逐句对译，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | MRI 重建基础模型涌现，希望单一模型覆盖多种采集设置
现有做法 | 各模型训练数据、预处理与评测协议不同，报告数字难以直接比较
关键缺口 | 缺少统一受控实验来测量泛化性与工作边界
核心矛盾 | 平均指标掩盖了输入契约与采集条件变化下的突然失效
本文切口 | 用统一模型适配器与可配置扰动构建标准化评测框架
```

**图意说明**：这条链说明 MRBench 评测的是同一模型在不同条件下的边界，而不是在固定赛道上比拼排名。

### 论文框架图

```pipeline
规范输入 | 统一复数 k 空间与物理掩膜格式，参考图采用全采样重建
扰动构建 | 按配置改变加速与掩膜、注入噪声与运动、缩放信号
模型适配 | 各模型适配器转换掩膜、线圈图、采样信息与文本提示
统一推理 | 保留各模型原始流程，采样预检不通过则拒绝推理
量化评估 | 用 NRMSE、PSNR、SSIM 逐帧计算并按患者汇总
输出结果 | 跨条件性能曲线、失败案例与公开看板
```

**图意说明**：数据先被规范化和受控扰动，再经各自适配器进入统一推理与评估；模型不重训，比较的是条件变化下的表现。

**原图图注中译**：MRBench 框架总览。(a) 支持多种 MRI 数据集，本文主要关注心脏 cine MRI。(b) 受控实验设计，用于评估采集条件、信号保真度与域泛化。(c) 标准化基准，通过模型专用适配器、标准化数据接口与统一推理流水线评测三个预训练 MRI 重建模型（RAM、SDUM 和 CardioMM）。(d) 定性与定量评估（NRMSE、PSNR 和 SSIM），并提供交互式看板以可视化各实验条件下的重建性能与推理失败。

## 论文 Pipeline 原图

![MRBench 框架](/papers/mri/66-mrbench-pipeline.webp)

> **原文图注**：Overview of the MRBench framework. (a) Support for diverse MRI datasets, with a primary focus in this work on cardiac cine MRI. (b) Controlled experimental designs for assessing acquisition conditions, signal fidelity, and domain generalization. (c) Standardized benchmark that investigates three pretrained MRI reconstruction models (RAM, SDUM, and CardioMM) through model-specific adapters, standardized data interfaces, and a unified inference pipeline. (d) Qualitative and quantitative evaluation (NRMSE, PSNR, and SSIM), with an interactive dashboard for visualizing reconstruction performance and inference failures across experimental conditions.

*图源：arXiv 源码包 `figs/Framework.png` 转 WebP，未重绘、未描摹。*

## 1. 三分钟摘要与推荐理由

这篇的价值不在任何一个模型，而在于它把「评测条件」做成了一个可以配置、复现、扩展的对象。四段结构：

1. **统一数据接口 + 模型适配器**。所有模型吃同一种规范格式（复数 k 空间 `[S,T,Kx,Ky,C]`、物理掩膜 `[S,T,Kx,Ky]`），由各模型自己的适配器转成它要的输入——掩膜、线圈图、采样信息、文本提示、归一化全在这一层。三个模型保留各自的推理流程，不微调、不重训。
2. **三层受控扰动**。采集条件（$R=8/16/24$、kt-uniform/kt-Gaussian/kt-radial、ACS 从 20 行缩到 1 行与 VISTA、25/30/35 dB 噪声、两类合成运动）、信号保真度（全局缩放 $\alpha\in[0.01,100]$、由幅度导出的合成 k 空间）、域泛化（自建 cine、CMRxRecon 短轴与长轴、fastMRI 膝与脑）。
3. **三个可复算的结论**：最准的模型不最稳（SDUM 在 $R=8$ 最好、跌幅也最大）；内部估线圈图的模型缺全采样中心区会**直接推理失败**（不是变差，是没有输出）；运动伪影不会被数据一致性顺带去掉。
4. **一个公开看板 + 公开 CSV**。这点对复现很关键：`website/data/main_metrics.csv` 有 1755 行逐患者结果，本文的主要均值可以在本机重算出来。

> [!IMPORTANT]
> 最值得带走的一条是**评测的重心从「网络」移到了「输入契约」**：同一份数据，换一个常数缩放因子或换一种掩膜，就足以让一个「通用」基础模型从可用变成不可用。这类失效在任何只报平均指标的表格里都看不见。

证据强度分档：**受控扰动下的定量结论强**（65 例患者级统计、公开 CSV 可复算），**定性例证中等**（每个实验只展示一名患者），**临床相关性弱**（全部回顾性欠采样、只有图像质量指标，无心室容积/功能这类下游测量，作者在局限里也承认）。

## 2. 问题及研究位置

心脏 MRI 采集慢，靠欠采样加速；深度学习重建在单中心、单协议上很成熟，但换解剖、换厂商、换采样就会掉。近两年出现了一批「重建基础模型」：在多样数据上预训练，希望一个模型覆盖多种序列、采样与加速。问题是它们各自用不同数据、不同预处理、不同评测协议训练，**报告出来的数字不可比**，于是「谁更泛化」根本无从判断。

MRBench 的位置是评测基础设施，不是方法。它不追求 SOTA，而是回答三个工程问题：

- 当采集条件变化时，模型是「平滑退化」还是「突然崩掉」？
- 当输入表示（尺度、相位、掩膜）变化时，哪些模型的隐式假设会被撞破？
- 当数据域变化时，跨中心/跨切面还能接受，跨解剖还剩多少？

与已有工作的关系：医学影像里的 benchmark（如 CMRxRecon 挑战赛）比的是同一任务上的排名；MRBench 比的是**同一模型在不同条件下的工作边界**，因此它把「条件」本身当作自变量。作者也点明当前只有三个模型、且都是基础模型，缺少任务特定模型作对照——这是它自己列的局限之一。

## 3. 核心方法和数据流

它没有要优化的目标函数，核心是把「数据 → 扰动 → 推理 → 指标」串成一条可配置的流水线，并用五个公式把三类扰动写成可复现的数学形式。

```pipeline
规范输入 | 复数 k 空间 $\mathbf{y}\in\mathbb{C}^{S\times T\times K_x\times K_y\times C}$ 与物理掩膜 $\mathbf{M}\in\{0,1\}^{S\times T\times K_x\times K_y}$；参考图为全采样重建，缺省不替换为 RSS
采集扰动 | 加速 $R$ 与掩膜形状（kt-uniform / kt-Gaussian / 伪 kt-radial）；ACS 尺寸 $n_{\mathrm{calib}}$ 独立可调，可降到 0（VISTA）
噪声注入 | 由目标 SNR $s$ 反推 $\sigma_c$（式 1），只在已采位置加圆对称复高斯噪声 $n_i$（式 2）
运动注入 | 触发错误：随机把比例 $f$ 的 $k_y$ 行换成另一心动相位；呼吸运动：位移 $\Delta_x(i)=A\sin(2\pi q i/N_y)$（式 3）经 k 空间相位调制实现（式 4）
信号扰动 | 全局缩放 $\widetilde{y}=\alpha y$（式 5）；或由参考幅度在零相位假设下重建合成 k 空间
适配与推理 | 每个模型一个适配器：补掩膜、补线圈图（RAM 外部 ESPIRiT，SDUM/CardioMM 内部估计）、拼采样信息与文本提示；采样预检不通过则拒绝推理
评估 | 幅度图、各自按 99.5 百分位归一化、7×7 无高斯权重 SSIM；逐帧算、按患者平均，患者级为统计单位
```

五个编号公式分成三组，都只为「把扰动写清楚」服务：

**噪声（式 1–2）**。给定欠采样测量 $y_0$ 与目标信噪比 $s$（dB），噪声标准差按已采样样本的均方根幅度定标：

$$\sigma_c=\sqrt{\frac{1}{N}\sum_{i\in\Omega}|y_{0,i}|^2}\;10^{-s/20},\qquad n_i=\frac{\sigma_c}{\sqrt{2}}(u_i+\mathrm{j}v_i),\quad u_i,v_i\overset{\mathrm{iid}}{\sim}\mathcal{N}(0,1)$$

第一式把目标 SNR 换成与信号同尺度的噪声幅度；第二式用 $\sigma_c/\sqrt{2}$ 保证复噪声的总方差恰为 $\sigma_c^2$（实虚部各占一半），得到圆对称复高斯噪声。

> [!TIP]
> 式 1 的基准是**已采样样本**，不是全 k 空间、也不是图像域。同一目标 SNR 在不同掩膜下对应不同的绝对噪声量——采得越少，平均值越低，注入的噪声也越小。比较不同加速倍数下的噪声鲁棒性时，这一点必须记住。

**呼吸运动（式 3–4）**。位移沿相位编码方向呈正弦变化，并在 k 空间以线性相位实现：

$$\Delta_x(i)=A\sin\left(2\pi q\frac{i}{N_y}\right),\qquad \tilde{K}_{z,t}(\nu_x,i,c)=K_{z,t}(\nu_x,i,c)\,e^{-2\pi\mathrm{j}\nu_x\Delta_x(i)}$$

$A$ 是以像素为单位的最大位移，$q=4$ 是沿 $k_y$ 的正弦周期数；第二式是傅里叶平移定理——图像域平移 $\Delta_x$ 个像素等价于给每条读出线乘一个线性相位。所以「运动」是以**测量被污染**的形式进入所有模型，而不是以一张失真图像的形式。

**信号保真度（式 5）**。$\widetilde{y}=\alpha y$，最朴素的一种扰动：不改掩膜、不加噪声，只按比例缩放整份测量。它检验模型内部是否存在依赖绝对数值范围的固定阈值。

实现上有几个决定成败的细节：

- **ACS 是硬依赖**。SDUM 与 CardioMM 在推理前做采样预检（`cmrbench/sampling/preflight.py`），检查是否存在可用的全采样中心支撑；不满足就拒绝推理。所以图 4 里的「failed inference」是设计上的显式拒绝，而非静默输出坏图。
- **线圈图的来源不同**。RAM 需要外部提供的 ESPIRiT 敏感度图（自建数据用 24 条中心行估、压缩到 15 通道；公开数据用 20 条），SDUM 与 CardioMM 内部估计。
- **RAM 走的是 DeepInverse 而不是原仓库**。正文明确所有 RAM 结果来自 DeepInverse 0.3.5；这一点直接关系到 3.6 节的阈值失效（见 §5）。

| 模型 | 训练解剖 | 采样暴露 | 加速暴露 | 必需输入 | 敏感度图 | 需要 ACS |
|---|---|---|---|---|---|---|
| RAM | 脑（fastMRI，单线圈） | 笛卡尔（模式未报告） | 4×、8× | k 空间、掩膜、线圈图 | 外部 | 否 |
| SDUM | 心脏（CMRxRecon 2024/2025） | 均匀、高斯、伪径向 | 8×、16×、24× | k 空间、掩膜、采样信息 | 内部 | 是 |
| CardioMM | 心脏（MMCMR-427K） | 均匀、随机、伪径向 | 4×–24× | k 空间、掩膜、采样信息、元数据 | 内部 | 是 |

> [!WARNING]
> 标称 $R$ 与净 $R_{\mathrm{net}}$ 必须分清。表格里的所有 $R$ 都是标称值；因为额外采了全采样 ACS 行，实际 $R_{\mathrm{net}}$ 总是更低。从公开 CSV 复算：标称 $R=16$ 的 kt-uniform 掩膜，$R_{\mathrm{net}}$ 均值约 5.57（范围 5.22–6.29）；同标称 $R$ 的 kt-radial 则是 8.85（范围 8.34–10.21）。所以「同一标称 R 下比模型」实际比的是不同的欠采样强度〔代码事实，本站复算〕。

## 4. 论文证据与实验范围

**数据**：自建 2D 心脏电影，65 名患者（男 41、女 24，年龄 45.9 ± 17.6，17–83 岁），1.5T MAGNETOM Aera，bSSFP，短轴覆盖左心室，TE/TR = 1.06/2.12 ms，翻转角 52°，带宽 915 Hz/px，分辨率 1.9 × 1.9 mm²，层厚 8 mm，时间分辨率 40 ms，25 个心动相位。补充数据为 CMRxRecon 2024（3T Vida，短轴 + 长轴 2/3/4 腔）与 fastMRI 膝（3T Prisma fit，冠状 PD 加权 TSE 抑脂）、脑（3T Skyra，轴位 FLAIR TSE）。

**加速鲁棒性**（图 2，kt-uniform，标称 $R=8/16/24$，同一掩膜喂三个模型）：

| 标称 R | SDUM SSIM / NRMSE / PSNR | CardioMM | RAM |
|---|---|---|---|
| 8 | 0.932 / 0.092 / 33.8 dB | 0.874 / 0.117 / 31.5 dB | 0.822 / 0.164 / 28.5 dB |
| 16 | 0.866 / 0.148 / 29.6 dB | 0.833 / 0.143 / 29.7 dB | 0.786 / 0.200 / 26.8 dB |
| 24 | 0.848 / 0.163 / 28.8 dB | 0.818 / 0.155 / 29.0 dB | 0.776 / 0.212 / 26.3 dB |

〔论文 图 2 + 本站用 `main_metrics.csv` 复算，65 人患者级均值，与正文数字一致〕

**采样模式**（图 3，标称 $R=16$）：三个模型都在 kt-radial 下最好，尽管它的 $R_{\mathrm{net}}$ 最高。SDUM 对采样最敏感：SSIM 0.866（uniform）→ 0.924（Gaussian）→ 0.963（radial）〔论文〕。

**ACS 依赖**（图 4）：$n_{\mathrm{calib}}$ 从 20 缩到 1 行，SDUM 与 CardioMM 明显退化；$n_{\mathrm{calib}}=1$ 时 CardioMM 丢失整体解剖、SDUM 推理失败。VISTA 掩膜（$R=8$，无全采样中心区）下两者都推理失败，RAM 能跑但重度混叠；在同一 VISTA 掩膜补 20 行 ACS 后两者恢复可用。RAM 在所有 ACS 尺寸下都能跑但始终模糊。

**噪声**（补充图 S1，$R=8$）：SDUM 最敏感，SSIM 0.855 → 0.894 → 0.917（25/30/35 dB）；CardioMM 0.832 → 0.855 → 0.867；RAM 稳定在 0.822〔本站复算，正文四舍五入为 0.85→0.92、0.83→0.87、0.82〕。

**运动**（图 5、补充图 S2，$R=8$）：

| 条件 | SDUM | CardioMM | RAM |
|---|---|---|---|
| 呼吸 $A=2/5/10$ px | 0.742 / 0.533 / 0.361 | 0.688 / 0.500 / 0.346 | 0.721 / 0.560 / 0.400 |
| 触发错误 $f=0.1/0.2/0.3$ | 0.915 / 0.904 / 0.891 | 0.858 / 0.848 / 0.836 | 0.816 / 0.811 / 0.805 |

〔本站用 `respiratory_metrics.csv`、`mistriggering_metrics.csv` 复算；正文写 $A=10$ 时平均 SSIM 跌破 0.4，与复算一致〕

**信号保真度**（补充图 S3、图 6）：自建 cine 上全局缩放几乎无影响；但 fastMRI 脑上 RAM 在 $\alpha=1$ 时重建失败、$\alpha=200$ 时恢复可用。幅度导出 k 空间让三个模型都变好，RAM 增益最大：SSIM 0.822→0.904（$R=8$）、0.786→0.859（$R=16$）、0.776→0.833（$R=24$）；SDUM 0.932→0.963、0.866→0.930、0.848→0.908〔本站用 `magnitude_metrics.json` 复算〕。

**跨数据集泛化**（图 7）：SDUM 与 CardioMM 在自建与 CMRxRecon（含长轴）都保住整体解剖；跨到膝与脑后仍能出结构，但出现参考里不存在的伪结构（放大的混叠）。RAM 在所有数据集上都模糊，包括本在其训练解剖中的脑。

> [!CAUTION]
> 所有数字都是**幅度图**上的、都经过各自 99.5 百分位独立归一化、都用 7×7 无高斯权重 SSIM。这套口径下的 PSNR 绝对值不能与别的论文直接比，跨模型的 SSIM 差异也只有在这套统一口径下才有意义。

**算力**：公开 CSV 里每次重建的 `runtime_sec` 可以汇总——585 次 main 实验合计约 135 GPU·h，单次中位数 SDUM 573 s、CardioMM 147 s、RAM 117 s（2D 逐层逐相位，模型不同不可直接比效率）〔代码事实，本站复算〕。

## 5. 复现与审计重点

### 代码与可复现性

只读核对 `github.com/lab-midas/MRBench`（clone 于 2026-12-09，commit `27536720f19c421113b940541c44286ef29cc570`，2026-12-01 最后推送；仓库约 197 MB，其中 `website/assets` 占 96 MB，`cmrbench/` 包本体仅约 0.7 MB）：

| 核对项 | 实际情况 |
|---|---|
| 目录结构 | `cmrbench/`（数据 `data/`、采样 `sampling/`、扰动 `experiment/`、适配器 `models/adapters/`、指标 `evaluation/`、入口 `run_experiment.py`、`reconstruct.py`、`evaluate.py`）；`configs/`（模型与环境）；`examples/`（模板与合成样本）；`docs/`（10 篇协议文档）；`scripts/setup_models.py`；`tests/`（18 个测试）；`website/`（看板与其数据） |
| 训练脚本 | **没有**。仓库只做推理与评测，与「不微调」的定位一致 |
| 推理脚本 | 有：`python -m cmrbench.run_experiment --config <yaml>`，经 `CMRBENCH_*_PYTHON` 环境变量分发到各模型独立环境 |
| 权重 | **不随仓库分发**。`setup_models.py` 按固定 commit / SHA-256 从 Hugging Face（RAM `mterris/ram`、CLIP）与上游仓库拉取；SDUM Base 约 3 GB；CardioMM 需自备「已授权的本地 checkpoint」 |
| LICENSE | 只有 `licenses/Apache-2.0.txt`（覆盖 NVIDIA 采样代码）与 `THIRD_PARTY_NOTICES.md`；`pyproject.toml` 注明「首方许可待定」。VISTA 移植为 OSU 教育/研究/非营利条款，CardioMM 采样为外部依赖 |
| 论文数字能否重造 | 不能。自建 65 例不公开，README 明确「Recreating the paper's in-house results requires the original cohort and model assets」；公开 CSV 只能核对已有数字，不能重跑 |

**代码仓库整体状况**：见下表与后文复现坑。

> [!WARNING]
> **许可要小心**。仓库自带 `licenses/Apache-2.0.txt`，但 `pyproject.toml` 与 `THIRD_PARTY_NOTICES.md` 都写明「MRBench 首方许可待定（pending / undecided）」——Apache-2.0 文件只覆盖从 NVIDIA `NV-Raw2insights-MRI` 借来的采样代码。VISTA 的 Python 移植沿用俄亥俄州立大学的「教育、研究与非营利用途」条款；CardioMM 的采样算法是外部依赖且上游未明确授权再分发。**不能默认整个仓库可商用**。

- **有推理与评测脚本，没有训练脚本**。`cmrbench/` 里是数据读取、采样、扰动、适配器、评估；`scripts/setup_models.py` 负责装环境与拉权重。没有任何训练入口——这与「只评测预训练模型」的定位一致。
- **权重不随仓库分发**。`setup_models.py` 从 Hugging Face 与上游仓库按固定 commit 拉取并校验 SHA-256（RAM：`mterris/ram` 的 `ram.pth.tar`；SDUM Base 约 3 GB）。CardioMM 的 checkpoint 需要用户自备「已授权的本地权重」，公开部分只有代码与 CLIP。
- **数据**：自建 65 例不公开（隐私与伦理）；CMRxRecon 与 fastMRI 公开，但仓库只带合成样本（`examples/samples/`），复现论文级数字需要原始队列与权重。
- **环境**：Linux x86-64 + Git + 网络；三个模型各自独立环境（RAM PyTorch 2.6/CUDA 12.6、SDUM 2.6/CUDA 12.4 + BF16、CardioMM 2.0.1/CUDA 11.7），用 `uv` 固定 Python 版本（3.10.20 / 3.12.14 / 3.8.20）。
- **可复现范围**：仓库 README 明确「bundled synthetic samples exercise the code and formats. Recreating the paper's in-house results requires the original cohort and model assets.」——**代码能跑通格式，但论文数字不能从公开资产重造**。
- **有 18 个测试文件**（`tests/`），覆盖采样、指标 v1/v2、适配器边界、输入预白化溯源等；指标协议有专门的 `website/docs/protocol-verification.md` 记录实现细节与依赖默认值。

**复现时最容易踩的坑**：

1. **RAM 的后端版本**。正文用 DeepInverse 0.3.5；仓库同时保留 `ram_deepinv.yaml`（0.3.5）与 `ram.yaml`（原仓库 commit `0de1617` + DeepInv 0.3.0）。3.6 节的阈值 0.025 是 DeepInverse 实现的行为，换后端可能换掉结论。
2. **适配器不是纯格式转换**。它决定了掩膜、线圈图、采样信息、文本提示与归一化的全部约定；改一行适配器就可能改变「谁失败」。
3. **$R$ 与 $R_{\mathrm{net}}$ 的口径**。论文与 CSV 里 `requested_R` 与 `actual_R` 是两列，任何跨条件比较都要先确认用哪一个。
4. **ACS 支撑的判定**。预检在 `sampling/preflight.py`，不同掩膜生成器（`kt-uniform`、`vista`、`cardiomm`）对「中心支撑」的定义不完全相同。
5. **指标口径**。SSIM 是 `win_size=7`、`gaussian_weights=False`、`data_range=1`，K1/K2 取 `skimage` 默认 0.01/0.03，并用样本协方差；换成高斯权重会改变数值。

> [!NOTE]
> 论文自己列的局限：只有三个模型且都是基础模型（无任务特定基线）；以心脏 cine 为主；全部回顾性欠采样、只评图像质量，没有前瞻性数据与心室容积/功能这类临床指标。这三条正好是读者最该自己补的实验。

## 6. 建议阅读顺序

1. 先看表 2，把三个模型的训练解剖、采样/加速暴露、是否内部估线圈图、是否需要 ACS 记住——后面所有结果都能从这张表预测。
2. 读 2.1–2.3，重点是「适配器」与「三组扰动」的分工，以及式 1–5 各自在测什么。
3. 跳到 3.1 与图 2，看「最准不最稳」的证据；再看 3.3 与图 4，看「失败」和「变差」的区别。
4. 读 3.5–3.6，理解「数据一致性会保留运动伪影」与「绝对阈值式归一化会撞破输入契约」这两条工程教训。
5. 最后读 4 与 5，作者对「域相似性不只是解剖」的讨论与三条局限，是后续工作的入口。

## 7. 前后关联

- **RAM（52 号）**：本文三个被评测模型之一。那边讲「非迭代轻量通用模型 + 物理条件化」，本文则给出它在心脏 cine 上的工作边界：全数据集偏模糊，且对输入尺度有隐藏阈值。
- **CineVN（61 号）**：同为心脏 cine 重建，但走「小而浅的展开网络 + 周期 CG」路线，用下游功能指标证明临床价值。MRBench 明确说自己的指标只到图像质量，缺的正是 CineVN 那类下游测量。
- **CMRxRecon 2023 / 2024（62、63 号）**：挑战赛式评测比「同任务排名」，MRBench 比「同模型跨条件边界」；两者互补——前者告诉你谁在固定赛道上最好，后者告诉你它在赛道之外会怎样。
- **HierAdaptMR（65 号）**：跨中心域适应方法；MRBench 的域泛化一组正好是这类方法的评测台，本文也指出「同域不同中心」比「跨解剖」容易得多。
- **k-t CLAIR（64 号）**：把 ACS 当作自一致监督的动态重建方法，恰好说明本文强调的 ACS 依赖是有物理根源的。

## 8. 链接

- [arXiv 摘要（2611.37405）](https://arxiv.org/abs/2611.37405)
- [原文 PDF（v1）](https://arxiv.org/pdf/2611.37405v1)
- [HTML 全文（v1）](https://arxiv.org/html/2611.37405v1)
- [官方代码 lab-midas/MRBench](https://github.com/lab-midas/MRBench)
- [交互式基准看板](https://lab-midas.github.io/MRBench/)
- [中英全文精读](/pathology-atlas/learning/mrbench-story.html)
