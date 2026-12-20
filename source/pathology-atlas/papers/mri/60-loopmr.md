# 60｜LoopMR：一个 Restormer 块循环 12 次，就能超过 12 级独立权重展开

**论文** arXiv:2611.14947v1，*One Block Is Enough: LoopMR for Accelerated MRI Reconstruction*，Yimeng He 等 10 人（Cedars-Sinai Medical Center），2026-11-11 提交，IEEE TMI 双栏模板，10 页，未查到正式录用（未核实）；代码 <https://github.com/hym97/LoopMR>（CC BY-NC 4.0，2026-11-13 最后推送）。

**定位** 展开 MRI 重建中的「权重共享 vs 逐级独立权重」之争。核心主张：共享之所以在早先失败，是因为块太小，而不是共享本身不行。

**精读核验** 已读 arXiv v1 全文（LaTeX 源码 `main.tex` 611 行）、官方仓库 `loopmri/model.py`、`loopmri/block.py`、`configs/cc359_rs5_fd.yaml` 与 README；未下载权重、未训练、未做任何复现。

## 原文摘要

> Deep-learning unrolled networks are the leading approach to accelerated MRI reconstruction. State-of-the-art models such as PromptMR+ learn a distinct block for every cascade, so their size grows with the number of cascades. Sharing one block across iterations avoids adding parameters, but earlier shared-weight models typically used a tiny block and produced worse images than models with distinct weights. Therefore, it remained unclear whether weight sharing itself or the choice of block was the problem. Recent advances in looped transformers, which reuse the same block across layers, show that they can match or outperform their distinct-weight counterparts on several tasks. Motivated by this, we propose LoopMR, which reuses a single Restormer block at every iteration as its core. Besides the current image estimate, the block receives data-consistency inputs and latent images. On four datasets covering the brain (CC359), knee (fastMRI), heart (CMRxRecon2023) and carotid (in-house), LoopMR significantly outperforms E2E-VarNet, PromptMR and PromptMR+ in PSNR and SSIM at every acceleration factor ($p < 0.01$), with about 1/9 of PromptMR+'s parameters (10.3M versus 92.9M). It also keeps its lead at unseen acceleration factors and on an unseen dataset. With our transformer block, the shared model matches or outperforms its distinct-weight counterpart at 6, 12 and 24 iterations. At a fixed number of iterations, shared transformer blocks match or outperform their distinct-weight versions, while shared CNN blocks perform worse. These results suggest that looping one well-chosen block can outperform stacking distinct cascades in MRI reconstruction, with a fraction of the parameters.

*来源：arXiv:2611.14947v1 摘要页，逐字原文，未改写、未压缩。arXiv 目前只有 v1（2026-11-11 02:51:38 UTC），无 v2。*

## 中文摘要

> 深度学习展开网络（unrolled network）是目前加速 MRI 重建的主流路线。PromptMR+ 等最先进模型为每一级级联学习一个独立的块，因此模型规模随级联数增长。跨迭代共享同一个块可以避免增加参数，但早先的共享权重模型通常只用一个很小的块，重建图像反而差于权重独立的模型；所以一直以来并不清楚问题出在权重共享本身，还是出在块的选择上。近期循环 Transformer（looped transformer）的进展——在层与层之间复用同一个块——表明它们在若干任务上可以媲美甚至超过权重独立的对应模型。受此启发，我们提出 LoopMR：它在每次迭代都复用同一个 Restormer 块作为核心。除了当前的图像估计，该块还接收数据一致性输入与潜变量（latent）图像。在覆盖脑（CC359）、膝（fastMRI）、心脏（CMRxRecon2023）与颈动脉（院内数据）的四个数据集上，LoopMR 在所有加速倍数下的 PSNR 与 SSIM 都显著优于 E2E-VarNet、PromptMR 与 PromptMR+（$p<0.01$），而参数量约为 PromptMR+ 的 1/9（10.3M 对 92.9M）。在未见过的加速倍数上、以及在未见过的数据集上，它同样保持领先。对我们的 Transformer 块，共享模型在 6、12、24 次迭代时与权重独立的对应模型持平或更好。在固定迭代次数时，共享权重的 Transformer 块与权重独立版本持平或更好，而共享权重的 CNN 块表现更差。这些结果表明：在 MRI 重建中，把一个选得好的块循环使用，可以用很小的参数代价胜过堆叠权重独立的级联。

*译文：逐句对译，未增删。专有名词、数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 深度展开网络是加速 MRI 重建的主流，最先进模型为每级级联学习独立权重
现有做法 | 跨迭代共享同一块可避免参数量增长，但早期共享模型使用很小的块，重建效果反而更差
关键缺口 | 此前无法判断性能下降源于权重共享本身，还是源于所选块过小
核心矛盾 | 要在控制参数量的同时保持甚至提升各级迭代的重建能力
本文切口 | 用同一个 Restormer 块循环多次并显式输入数据一致性与潜变量信息，检验共享权重能否胜出
```

**图意说明**：这条链把 LoopMR 的研究问题限定为一个因果分辨：早期共享权重效果差，究竟是共享本身的问题，还是块太小的问题；作者用足够强的 Transformer 块做了控制实验。

### 论文框架图

```pipeline
输入 | 欠采样多线圈 k-space、当前图像估计与潜变量图像
阶段一：重采样与残差 | 由当前图像计算重新欠采样图、零填充图与数据一致性残差
阶段二：共享块迭代 | 把当前图像、一致性输入和潜变量送入同一个 Restormer 块，输出图像更新量与新潜变量
阶段三：数据一致性 | 将更新量经敏感度展开回 k-space，与软数据一致性共同更新 k-space 状态
输出 | 迭代若干次后的 MRI 重建图像，以及仅含一个共享块与少量辅助参数的模型
```

**图意说明**：每一轮都用同一个块处理当前图像、数据一致性输入与潜变量，再把更新量送回 k-space 做一致性约束；读图时要把握「循环复用同一块」与「每轮仍更新 k-space 状态」这两个要点。

## 论文 Pipeline 原图

![LoopMR 总览](/papers/mri/60-loopmr-pipeline.png)

> **原文图注**：（a）此前的展开网络在每级级联学习一个新块；LoopMR 在每次迭代复用同一个块，去噪器参数只有前者的 $1/T$。（b）CC359 脑数据上 SSIM（$R=5,10$ 的均值）随总参数量的变化。

*图源：论文 LaTeX 源码 `p_fig1.pdf`，转 PNG 后放入站点，未重绘、未描摹。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 这篇的价值不在「又刷了几个点」，而在它把一个长期被当作经验常识的设计选择（「展开网络的每一级必须有自己的权重」）做成了可证伪的实验：同一架构、同一训练配方，只改「权重是否共享」，在 11 对控制实验中给出「Transformer 块共享更好、CNN 块独立更好」的结论。

LoopMR 的构造极简：拿 SDUM 的两级 Restormer，宽度砍一半（通道 $[128,256]$，8.40M 参数），全模型只留一个，12 次迭代反复用。块的输入是五组：当前图像 $x_t$、重新欠采样图 $g_t=A^HAx_t$、零填充图 $e=A^Hy$、残差 $g_t-e$，以及 $K=4$ 张潜变量图。输出拆成「图像更新量」与「新潜变量」；更新量经敏感度展开回 k 空间，与一次软数据一致性一起作用在 k 空间状态上。整个模型只有三样可学的东西：一个块、一个敏感度估计器（1.87M），以及两个标量 $\alpha$、$\eta$（代码里还有一个 `dc_weight`，见 §5）。

结果分两层看。**主表**（表 1、2）说：LoopMR 在脑、膝、心脏、颈动脉四个数据集、每个加速倍数下都胜，参数量 10.3M 对 92.9M，138 个测试案例里 137 个 SSIM 更高。但增益并不大：训练加速倍数下相对 PromptMR+ 只有 0.10–0.84 dB。**受控实验**（表 4、图 6）才是全篇的骨架：共享 vs 独立在三档深度上持平，在两种 Transformer 块上共享更好，在两种 CNN 块上独立更好，而且块越大差距越向各自有利的方向扩大。

推荐理由：如果你在做展开重建、或在考虑「薄级联 / 宽块」的容量分配，这篇给出了一条此前没有的实证轴——**深度可以来自迭代，而不只是来自新增级联**。但要注意代价：省的是参数和显存，不是时间，单层推理 203–624 ms，比 PromptMR+ 慢 2–5 倍。

## 2. 问题及研究位置

问题被写成一句可以直接检验的话：早先共享权重模型（MoDL 0.1M、DnCNN 0.56M、ReconFormer 1.1M）打不过独立权重模型，究竟是「共享」的锅，还是「块太小」的锅？

研究位置在三条线的交叉处：

- **展开重建主线**：VarNet → E2E-VarNet → PromptMR → PromptMR+ → SDUM，参数随级联线性膨胀（92.9M → 759M）。
- **共享权重支线**：MoDL、DEQ（DnCNN）、ReconFormer，历史上都因块太小而被压制。
- **LLM 的循环 Transformer**：Universal Transformer、looped transformer 的「$k$ 层循环 $L$ 次 ≈ $kL$ 层」证据，被作者当作机制旁证。

与 SDUM 的关系最直接：块就是 SDUM 的半宽版本，作者也明确说「受 SDUM 启发」。差别在于 SDUM 用 18 个独立权重的级联堆到 759M，LoopMR 用同一个块的 12 次循环停在 10.3M。

> [!TIP]
> 为什么「循环」在 MRI 里说得通：经典迭代重建（梯度下降、ADMM）每一步施加的都是同一个正则器，变化的只有当前估计，而数据一致性每步把测量带回来。共享块保留的正是这个结构——迭代之间变化的信息改由输入携带。这不是新发现，而是把已有的算法结构搬到网络权重上。

## 3. 核心方法和数据流

一句话：把式 (2) 的梯度下降截断到 12 步，把「先验梯度」换成一个共享的 Restormer 块，再把「这一步缺了什么信息」显式算出来喂给它。

重建目标与前向算子：

$$\min_{\boldsymbol{x}} \ \tfrac{1}{2} \| \boldsymbol{A} \boldsymbol{x} - \boldsymbol{y} \|_2^2 + \mathcal{R}(\boldsymbol{x}), \qquad \boldsymbol{A} = \boldsymbol{M}\boldsymbol{F}\boldsymbol{S}$$

$\boldsymbol{S}$ 把图像映射到各线圈图像，$\boldsymbol{F}$ 是傅里叶变换，$\boldsymbol{M}$ 是欠采样掩模。$\boldsymbol{A}^H\boldsymbol{y}$ 是零填充图像 $e$，$\boldsymbol{A}^H\boldsymbol{A}\boldsymbol{x}$ 是按同一掩模重新欠采样的图像 $g$。

对应的梯度下降一步：

$$\boldsymbol{x}_{t+1} = \boldsymbol{x}_t - \eta_t\, \boldsymbol{g}_t, \qquad \boldsymbol{g}_t = \boldsymbol{A}^H(\boldsymbol{A}\boldsymbol{x}_t - \boldsymbol{y}) + \nabla\mathcal{R}(\boldsymbol{x}_t)$$

展开网络就是把 $\nabla\mathcal{R}$ 换成一个学到的网络、把 $T$ 步截断。级联模型每步换一个新网络，共享模型每步用同一个。

```pipeline
初始化 | 用 $S=\mathrm{SME}(y)$ 估计敏感度图一次，零填充图 $e=A^Hy$，k 空间状态 $k_0=y$，潜变量 $L_0$ 取 $e$ 的 $K$ 份拷贝
线圈合并 | 每步先用敏感度把 $k_t$ 合成图像 $x_t=S^HF^{-1}k_t$，再算重新欠采样 $g_t=A^HAx_t$
共享块 | 把 $x_t,g_t,L_t,e,g_t-e$ 拼成 $2(4A+K)$ 通道送入同一个 $D_\theta$，得到 $A$ 张更新量 $\Delta x_t$ 与 $K$ 张新潜变量
k 空间更新 | $k_{t+1}=k_t-\eta M(k_t-y)-\alpha FS\Delta x_t$：软 DC 把 k 空间拉向测量，更新量经敏感度展开回投
输出 | 12 步后对 $k_T$ 做 RSS 线圈合并，得到实数幅值图
```

关键设计就三处，逐条对应论文的论证：

| 设计 | 做法 | 论文给的证据 |
|---|---|---|
| 单个大块 | SDUM 两级 Restormer，半宽，8.40M，12 次复用 | 表 4：共享 vs 独立在三档深度上都持平或更好 |
| DC 输入 | 加 $g_t$、$e$、$g_t-e$ 三路（PromptMR+ 风格） | 表 5：+0.88 dB（×10），去掉后循环会振荡 |
| 潜变量 | $K=4$ 张，不参与 DC、不计入损失 | 表 5：+0.06 dB（×10），换来迭代史记忆 |
| 相邻层 | 5 层（空间或时间相邻）作额外输入 | 表 5：+1.09 dB（×10），四项中最大 |

> [!WARNING]
> 四个输入的增益不能简单相加当成「机制贡献」：相邻层（+1.09 dB）本质是输入通道的扩充，而不是公式层面的改动；真正属于方法骨架的是 DC 输入与潜变量。论文自己也把相邻层放在最后一项、并称其贡献「最大」。

## 4. 论文证据与实验范围

**数据集**（全部为回顾性欠采样）：

- fastMRI 膝：官方验证集 199 个体，159 训练 / 40 测试，裁到 $384\times384$，随机一维掩模 ×4、×8。
- CC359 脑：67 个 12 通道体，47 / 10 / 10 划分，沿用 PromptMR+ 的 2-D 泊松盘掩模 ×5、×10。
- CMRxRecon2023 心脏：官方训练集按受试者切分，P001–P100 训练（386 例）、P101–P120 测试（76 例），均匀一维掩模中心 24 线，×4、×8、×10。
- 院内颈动脉：45 个 3-D MPRAGE 体，GRAPPA×2 重建作参考，32 / 4 / 9 划分，×6、×12。

**主结果**（PSNR dB / SSIM 百分数，与 PromptMR+ 对比）：

| 数据集 | 加速 | LoopMR | PromptMR+ | 差值 |
|---|---|---|---|---|
| CC359 脑 | ×5 | 37.45 / 95.28 | 37.28 / 95.13 | +0.17 |
| CC359 脑 | ×10 | 35.12 / 93.77 | 34.83 / 93.46 | +0.29 |
| fastMRI 膝 | ×8 | 37.54 / 91.61 | 37.39 / 91.38 | +0.15 |
| CMRxRecon2023 | ×10 | 36.00 / 94.85 | 35.55 / 94.40 | +0.45 |
| 颈动脉 | ×12 | 38.04 / 90.91 | 37.28 / 90.42 | +0.76 |
| CC359 ×16（未训练） | ×16 | 33.02 / 91.75 | 32.10 / 90.45 | +0.92 |
| fastMRI 脑（分布外） | ×5 | 38.15 / 93.09 | 37.30 / 92.48 | +0.85 |

〔论文表 1、表 2、表 6〕逐体数据双侧 Wilcoxon 符号秩检验，所有列 $p<0.01$。

**受控实验**（表 4、图 6，单层模型、CC359）：共享 vs 独立在三档深度（$T=6,12,24$）上 PSNR 差 ≤0.15 dB、SSIM 差 ≤0.002（$T=6$ 的 ×10 处差 0.15 dB，其余更小），而总参数 10.2M 对 52–202M；四种块各两档尺寸，CNN 族独立更好（×10 下最多 +0.0069 SSIM），Transformer 族共享更好，块越大差距越扩大。

> [!NOTE]
> 证据的强弱要分开看。**主表**证明「LoopMR 好」但混杂了架构、训练、输入三方面的差异；**表 4**才是干净的控制实验，也是「共享可行」这一主张唯一的直接证据。两者不能互相替代。

## 5. 复现与审计重点

官方仓库 `hym97/LoopMR`（GitHub API 实测：2026-11-10 创建，2026-11-13 最后推送，1503 KB，未归档）：

- **许可**：代码 CC BY-NC 4.0（`LICENSE` 全文为 CC BY-NC 4.0）；vendored 的 PromptMR+ 代码另受 Rutgers 非商用研究许可，vendored SDUM 部分为 Apache-2.0；权重同为 CC BY-NC 4.0。**不能用於商用**。
- **结构**：`loopmri/model.py`（循环与 DC）、`loopmri/block.py`（`SDUMRestormer` + `NormWrapper`）、`loopmri/sens.py`（PromptMR+ 的 SME）、`loopmri/train.py`、`loopmri/evaluate.py`；`configs/` 里 CC359 / knee / cmr23 三份配置加 `promptmr_plus/` 三份对照配置。
- **权重**：不在仓库里，首次使用时从 `huggingface.co/hym97/loopmri` 下载；`results/` 里含发布权重的逐体数据 JSON 与基线逐体数据 JSON，跑 `scripts/paired_test.py` 可以在无数据、无 GPU 的情况下复算配对检验。
- **论文与代码的差异**（真实存在，不是笔误）：
  1. 论文写两个可学习标量 $\alpha$ 与 $\eta$；代码里 `soft_dc` 用的是独立的可学习 `dc_weight`（默认 1.0），实际是**三个**标量。
  2. 代码默认 `amp=true`：块内 bf16 autocast，而 FFT、敏感度与数据一致性保持 fp32；论文未提精度策略。
  3. 代码的 `untied` 参数实现了独立权重的对照模型（`loopmri/model.py` 的 `LoopedRecon.untied`），但发布配置都没用它；论文表 4 的对照模型应由此机制训练。
  4. 论文说 CMRxRecon2023 ×8 为 37.25 dB；README 的同一格写 37.24（并说明论文数在 H100、README 数在 A100 上算，bf16 有 0.01–0.02 dB 量级抖动）。

**能耗口径**（论文原文）：全部实验 >3,000 GPU·小时，H100 / H200 / L40S 混合。训练配方：AdamW，学习率 $3\times10^{-4}$（敏感度估计器 $1\times10^{-4}$，用 $3\times10^{-4}$ 时敏感度图会塌成零，README 明说），权重衰减 0.01，梯度裁剪 0.01，批大小 1，SSIM 损失只监督最终输出的中心层。

**复现建议顺序**：

1. 先不训练，跑 `notebooks/demo.ipynb`（提交时已带输出，可离线读），核对 ×5 / ×10 的单层 SSIM（零填充 0.7426 → 12 次迭代 0.9448）。
2. 复算表 1、表 2：`python scripts/paired_test.py --ours results/loopmr_cc359.json` 等三条命令，确认配对检验的 $p$ 值。这一步不需要数据与 GPU。
3. 用 `configs/cc359_rs5_fd.yaml` 单卡复现 CC359（146,640 步，README 给的是 PromptMR+ 的 20 epoch 调度），重点看「共享块的 12 次迭代是否真的收敛到 0.9265」。
4. 表 4 的受控实验需要另写 `untied` 配置，公开配置里没有，得自己按 `model.untied` 的语义补。

## 6. 建议阅读顺序

`main.tex` §2.1–2.2（式 (1)(2) 与算法 1）→ 图 2 → §3.3.1（表 4 与图 6 的受控实验）→ §3.2（表 1、2）→ §4（讨论，尤其是「块家族」那一节）→ 仓库 `loopmri/model.py` 的 `LoopedRecon.step`（真正的实现）→ README 的结果表与许可证。

先读算法 1 再读表 4，能避免把「架构差异」误读成「共享收益」。

## 7. 前后关联

- **SDUM（本站 39 号笔记）**：LoopMR 的块直接取自 SDUM 的两级 Restormer（半宽）。SDUM 走「18 个独立权重级联 + 通用条件 + 规模化」，LoopMR 走「1 个块 + 12 次循环」；前者 759M，后者 10.3M。两条路线的对照本身就是很好的研究切口。
- **PromptMR+（ECCV 2024）**：提供三个 DC 输入、潜变量机制（1 张，LoopMR 用 4 张）、SME，也是本篇最强基线。LoopMR 的 k 空间软 DC 形式与 E2E-VarNet 一致。
- **ReconFormer（TMI 2024）**：早先的「复用一个 Transformer」尝试，但只有 1.1M；本篇的控制实验正好解释它为何不敌独立权重模型——块太小。
- **MoDL / DEQ（DnCNN）**：共享权重支线的历史，本篇把它们归为「小 CNN 块」这一类。
- **Universal Transformer / looped transformer（LLM）**：机制旁证，不是 MRI 领域的工作。

## 8. 链接

- [arXiv 摘要（v1）](https://arxiv.org/abs/2611.14947)
- [arXiv PDF（v1）](https://arxiv.org/pdf/2611.14947v1)
- [官方代码](https://github.com/hym97/LoopMR)
- [发布权重（Hugging Face）](https://huggingface.co/hym97/loopmri)
- [中英全文精读](/pathology-atlas/learning/loopmr-story.html)
