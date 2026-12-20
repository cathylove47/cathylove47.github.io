# 72｜PASS：用 VLM 异常热图同时条件化 k 空间采样与展开重建

**论文**：Fangmao Ju, Yuzhu He, Zhiwen Xue, Chunfeng Lian, Jianhua Ma. *Vision-Language Model-Guided Deep Unrolling Enables Personalized, Fast MRI.* arXiv:2604.06849v1（2026-04-08，21 页，cs.CV）；arXiv 非独占许可；录用与正式发表**未核实**。作者单位为西安交通大学数学与统计学院 / 智能医疗设备与器械研究中心（IMED）/ 生物医学信息工程教育部重点实验室，前两人共同一作。

**定位**：不改重建主干，只把一张 CLIP 微调出来的异常注意力图接到两个地方——一个是概率化的 $k$ 空间采样掩膜，一个是展开重建里夹在去噪与 ADMM 之间的病灶正则。卖点不是新算子，而是「诊断意图怎么进到采集里」。

**精读核验**：正文、公式、图注与 41 条参考文献取自 arXiv v1 的 HTML 全文，并与同版本 PDF（21 页）逐节对照；8 个编号公式按 HTML 的 LaTeX 源重排。代码结论来自 2026-12-09 直接读取 `github.com/ladderlab-xjtu/PASS`（`pushed_at=2025-12-01`，size ≈ 82 MB，GitHub API 的 `license` 字段为 `null`，仓库无根目录 LICENSE）。**全文未在本地运行，未用 GPU，未下载权重**，下文所有结果均为论文自报。

## 原文摘要

> Magnetic Resonance Imaging (MRI) is a cornerstone in medicine and healthcare but suffers from long acquisition times. Traditional accelerated MRI methods optimize for generic image quality, lacking adaptability for specific clinical tasks. To address this, we introduce PASS (Personalized, Anomaly-aware Sampling and reconStruction), an intelligent MRI framework that leverages a Vision-Language Model (VLM) to guide a deep unrolling network for task-oriented, fast imaging. PASS dynamically personalizes the imaging pipeline through three core contributions: (1) a deep unrolled reconstruction network derived from a physics-based MRI model; (2) a sampling module that generates patient-specific $k$-space trajectories; and (3) an anomaly-aware prior, extracted from a pretrained VLM, which steers both sampling and reconstruction toward clinically relevant regions. By integrating the high-level clinical reasoning of a VLM with an interpretable, physics-aware network, PASS achieves superior image quality across diverse anatomies, contrasts, anomalies, and acceleration factors. This enhancement directly translates to improvements in downstream diagnostic tasks, including fine-grained anomaly detection, localization, and diagnosis.

*来源：arXiv:2604.06849v1 摘要，逐字原文（$k$ 为原文行内公式），未改写、未压缩。*

## 中文摘要

> 磁共振成像（MRI）是医学与医疗保健的基石，但采集时间很长。传统加速 MRI 方法优化的是通用图像质量，缺乏针对具体临床任务的可适应性。为此，我们提出 PASS（个性化、异常感知的采样与重建），一个智能 MRI 框架，用视觉语言模型（VLM）引导深度展开网络，实现面向任务的快速成像。PASS 通过三项核心贡献动态地个性化整个成像流程：（1）由基于物理的 MRI 模型导出的深度展开重建网络；（2）生成患者特异 $k$ 空间轨迹的采样模块；（3）从预训练 VLM 中提取的异常感知先验，把采样与重建同时引向临床相关区域。通过把 VLM 的高层临床推理与可解释的、物理感知的网络结合，PASS 在不同解剖部位、对比度、异常类型与加速倍数上都取得了更优的图像质量。这一提升直接转化为下游诊断任务的改善，包括细粒度异常检测、定位与诊断。

*译文：对应上方英文摘要逐句对译，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | MRI 采集时间长，加速重建方法通常只优化通用图像质量
现有做法 | 传统加速方法使用固定或全局学习的 $k$ 空间采样与重建模块
关键缺口 | 缺少针对具体临床任务和病灶区域的个性化采集与重建
核心矛盾 | 采样掩膜与重建目标相互耦合，诊断意图难以直接进入采集决策
本文切口 | PASS 用 VLM 异常注意力图同时加权采样掩膜与重建病灶正则
```

**图意说明**：这条链说明通用加速方法只看图像质量、看不到病灶，因而需要把诊断意图变成可微权重送入采样与重建。

### 论文框架图

```pipeline
输入数据 | 欠采样测量与中间重建图像
异常热图 | 微调 CLIP 的 $Net_{AD}$ 输出与图像同尺寸的异常注意力图
个性化采样 | 用异常图加权可微采样损失，更新患者专属 $k$ 空间掩膜
展开重建 | 展开网络交替执行 CNN 去噪、ADMM 病灶正则与数据一致性
最终输出 | 重建图像与个性化采样掩膜，供下游分类使用
```

**图意说明**：异常热图同时驱动采样掩膜与重建正则，两条分支在展开网络中交替优化，最后一起输出重建结果和采集方案。

**原图图注中译**：PASS 是一个面向个性化 MRI 的闭环系统，提出由微调视觉语言模型（$Net_{AD}$）从采集到重建全程引导影像流水线的新范式。

## 论文 Figure 1 原图

![PASS 闭环总览](/papers/mri/72-pass-pipeline.webp)

> **原文图注**：PASS is a closed-loop system for personalized MRI. It introduces a paradigm where a fine-tuned VLM ($Net_{AD}$) guides the entire imaging pipeline from acquisition to reconstruction.

*图源：arXiv v1 PDF 第 3 页内嵌图元，按 260 dpi 渲染后转 WebP，未重绘、未描摹；图内英文未替换。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**它把「这次扫描该多看哪里」变成一个可微的空间权重，同时乘进采样掩膜和重建损失。** 机制上只用一张 $320\times320$ 的注意力图，主干仍是 MoDL 式展开 + 共轭梯度数据一致性；真正的新东西是「采样掩膜由患者自己的异常热图生成」这条路径。

三件值得记的事：

1. **VLM 干的活很窄**：$Net_{AD}$ 由 CLIP 微调而来（冻结双编码器，只训两个适配器），输入是中间重建图，输出是一张与图像同尺寸的异常概率图。它不产出文字，不参与前向模型，只当权重用〔论文 §4.1.1〕。
2. **重建主干是老结构**：每级做「CNN 去噪 → 闭式数据一致性子问题（CG 求解）」，再套一层 ADMM 解病灶正则。式 (1)–(7) 的骨架与 MoDL/ADMM-Net 同源，新意只在式 (1) 的第三项和式 (8) 的采样损失〔论文 §4.1.2〕。
3. **采样是逐行概率图**：一维采样只学相位编码方向上的密度分布，中心 8% 行恒为全采样；「患者特异」体现为每层的高频采样密度随异常热图变化〔论文 §4.1.3 + 代码 `mask_pre.py`〕。

**推荐理由**：对本站的两条线它都有用。对「心脏 cine 展开重建」这条线，它给出了一个「把下游任务信号塞进采集」的完整样例，且代码里有可跑的训练/推理脚本与两个 checkpoint；对「物理可验证 QC Agent」这条线，它是一个**反面参照**——它的证据链停在图像域（PSNR、LF-PSNR、AUC），没有 k 空间留出残差，也不判断重建结果是否可信。

**证据强度**：覆盖面宽（3 种对比度 × 2 个加速倍数 × 6 类下游指标），但（a）全部是 fastMRI 回顾性实验，$k$ 空间是在裁剪后的图像上**重新模拟**的；（b）采样掩膜从未在扫描仪上真正执行；（c）VLM 的「医学知识」实际只来自 12 个标注病例。所以它是「机制演示」级别的证据，不是「可部署」级别。

## 2. 问题及研究位置

论文要解决的问题可以用一句话概括：**加速 MRI 的所有环节都在为「平均图像质量」优化，而没有为「这个病人的这个病灶」优化。**

它把现有路线分成三段来批评〔论文 §1〕：

| 路线 | 代表 | 做法 | 论文指出的缺口 |
|---|---|---|---|
| 基于模型 | CS、低秩、GRAPPA | 物理前向模型 + 手工先验 | 高加速下表达能力不够 |
| 纯数据驱动 | SwinMR、扩散类 | 端到端黑箱映射 | 可解释性差、依赖大量数据 |
| 模型展开 | ISTA-Net、MoDL | 把迭代算法展开成网络 | 仍以全局 PSNR 为目标 |
| 任务感知重建 | 分割引导、MOST 等 | 把分割/下游任务当额外监督 | 结构经验化、采样仍是静态的 |
| 学习采样 | LOUPE、J-MoDL、BJORK | 联合优化掩膜与重建 | 掩膜是人群平均的，不随患者变 |

PASS 的位置就在最后两行的交叉点：**采样的条件变量从「一个可学的自由参数」换成「这张图的异常热图」**。与 J-MoDL/LS-MoDL 的差别是条件化，与分割引导重建的差别是把信号同时用到了采集端。

> [!NOTE]
> 论文自称「据我们所知，这是首个完全个性化的采集与重建联合框架」。这句话的边界要看清：它的「个性化」发生在**训练好的掩膜生成器**上，推理时按输入图像输出不同掩膜，但重建网络的权重对所有患者相同。这不是「逐例优化」，也不改变扫描序列的物理约束。

## 3. 核心方法和数据流

核心转换：把「这次扫描应该多采哪一块 $k$ 空间」这个原本靠经验设定的问题，变成一个**由异常热图加权的可微损失**——采样器只要能降低病灶区域的高频 $k$ 空间误差，就自动学会往那里多放采样点。

前向模型与总目标〔论文 式 1〕：

$$X^{*}=\arg\min_{X,\Phi}\left\|A_{\Phi}X-Y\right\|_{2}^{2}+\mu_{1}\|X-D_{w}(X)\|_{2}^{2}+\mu_{2}H(Net_{AD}(X),X)$$

三项分别是：采样位置上的数据保真；把解拉向 CNN 去噪器输出的全局先验；以及由 $Net_{AD}$ 注意力图加权的病灶正则。注意 $\Phi$ 在最小化变量里——采样掩膜和图像是一起被优化的（训练时分工，见下）。

```pipeline
VLM 先验 | $Net_{AD}$ 吃中间重建图，输出异常注意力图 $map\in[0,1]^{320\times320}$；CLIP 双编码器冻结，只训像素级/图像级两个适配器
全局去噪 | $R^{(k)}=D_{w}(X^{(k-1)})$：一个 7 层 CNN 残差块，只在图像域压噪声与伪影
数据一致性 1 | 解 $\min_{\mathbf{X}}\|A_{\Phi}\mathbf{X}-\mathbf{Y}\|_2^2+\mu_1\|\mathbf{X}-R^{(k)}\|_2^2$，闭式解用共轭梯度迭代 5 步
病灶正则 | 对 $\mu_2H(Net_{AD}(X),X)$ 套 ADMM：$X$ 步仍用 CG，$Z$ 步用网络 $G_{\varphi}$ 做学习的近端映射，对偶变量 $y$ 累积残差
采样 | 阶段一用 LOUPE 学人群掩膜；阶段二冻结重建器，用 $1\times320$ 的 logit 网络按 ACS 低分辨率先验图逐行出概率，中心 8% 行硬设为 1
输出 | 第 $K=3$ 级（每级内层 ADMM 5 次）后的 $X^{(K)}$ 即重建结果；掩膜与重建图一起进下游分类器
```

三个模块的公式细节：

- **去噪与 DC1**（式 2–4）：$R^{(k)}=D_{w}(X^{(k-1)})$ 之后解一个二次子问题，闭式解是 $X^{(k)}_{\text{global}}=(A_{\Phi}^{T}A_{\Phi}+\mu_{1}I)^{-1}(A_{\Phi}^{T}Y+\mu_{1}R^{(k)})$。写成求逆只是为了说明结构，代码里并不构造矩阵，而是用 CG 迭代〔代码 `myCG`〕。
- **ADMM 的 $Z$ 步**（式 5–6）：$U^{(n+1)}=G_{\varphi}(Net_{AD}(X^{(k)}_{\text{global}}),X^{(k,n+1)})$，再取 $Z^{(n+1)}=(\rho+\mu_{2})^{-1}(\mu_{2}U^{(n+1)}+\rho X^{(k,n+1)}+y^{(n)})$。第二行是对二次项的解析配方，$\mu_2/\rho$ 决定这一步更信网络还是更信数据项。
- **两个损失**（式 7–8）：重建损失的前两项管全局（分别约束中间结果与最终输出），第三项按 $map$ 加权只在病灶区域加罚；采样损失的第二项在**被采样的高频位置**比较重建与真值的 $k$ 空间，并用 $map$ 限制在病灶区域。

> [!TIP]
> 把 ADMM 想成「两个法官轮流判」：全局先验说「图像要平滑自然」，病灶正则说「这块必须锐利」。直接对 $X$ 求梯度会让两项互相牵制，ADMM 把它们拆成两个变量 $X$ 与 $Z$，再用对偶变量 $y$ 记「两人差多少」，$\rho$ 是协调强度。

> [!WARNING]
> 式 (8) 里的 $map$ 与式 (7) 里的 $map$ 是同一张图，但**取的是不同层级的中间结果**：重建损失用第 $K$ 级的 $X^{(K)}_{\text{global}}$，采样损失也用第 $K$ 级。论文没有说明两者是否共用同一次前向，代码里 `AD_map` 在每个外层级重算一次（`model.py` 的 `forward` 循环内）〔代码事实〕。若按论文文字理解成「只算一次」，会低估训练成本。

## 4. 论文证据与实验范围

**数据集与协议**〔论文 §4.4〕：fastMRI 的多线圈脑（T1w、FLAIR）与膝（PD）数据，标注来自 fastMRI+。脑部原始 $k$ 空间先变到图像域、统一裁到 $320\times320$，再从裁剪图**重新模拟** $k$ 空间与 ESPIRiT 线圈图；膝部本就是 $320\times320$，不再处理。加速倍数只有 $4\times$ 与 $8\times$ 两档。

**图像质量（图 2、图 3）**：论文报告脑 T1w 在 $4\times$ 下的 PSNR 增益区间为 $+[6.79,19.53]$ dB，$8\times$ 下为 $+[3.84,14.46]$ dB〔论文 §2.2〕。图 3 给出了逐方法的具体数值，以 $4\times$ 的 T1w 行为例：

| 方法 | PSNR / SSIM（$4\times$，T1w） | PSNR / SSIM（$8\times$，T1w） |
|---|---|---|
| GRAPPA | 28.342 / 23.316 | 24.122 / 22.624 |
| SwinMR | 35.842 / 25.351 | 31.652 / 22.948 |
| ISTA-Net | 34.247 / 23.635 | 29.644 / 24.582 |
| Reflow | 38.169 / 26.013 | 31.345 / 25.303 |
| Nail | 35.705 / 26.062 | 27.797 / 28.757 |
| MoDL | 39.949 / 27.704 | 30.615 / 24.876 |
| PDAC | 44.144 / 31.874 | 37.403 / 31.568 |
| **PASS** | **47.228 / 32.968** | **40.912 / 33.770** |

表头标的是 PSNR / SSIM，数据取自论文图 3 面板内标注〔论文〕；但斜杠后一项的数值区间是 12–44，既不在 $[0,1]$ 的 SSIM 量纲上，也不能由放大 100 倍解释（GRAPPA 会变成 0.23），其定义论文未交代，引用时按原样照录、不要当成 SSIM。注意这些数值整体偏高（同类 fastMRI 工作通常在 33–38 dB），原因是 $k$ 空间由裁剪图重新模拟，去掉了真实采集噪声与部分伪影。

**病灶区域（图 4）**：用 fastMRI+ 边界框只在病灶内部计算 LF-PSNR / LF-SSIM。$4\times$ 的 T1w 上 PASS 的 LF-PSNR 为 $37.48\pm6.85$，最强基线 PDAC 为 $31.55\pm5.19$；正文给出的病灶区内 PSNR 增益为 $+[5.93,16.92]$ dB（$4\times$）与 $+[3.91,12.99]$ dB（$8\times$）〔论文 §2.3〕。

**采样消融（图 5）**：四种策略——固定掩膜（No-Learn）、LS-MoDL、人群级 LOUPE（Global-Learn）、完整 PASS。结论有三条：可学习采样带来 $>7$ dB 的整体 PSNR 增益；两者都优于 LS-MoDL；PASS 一致优于 Global-Learn〔论文 §2.4〕。

![四种采样策略对照](/papers/mri/72-pass-sampling.webp)

> **原文图注（节选）**：Four strategies are evaluated: “No-learn”, a fixed non-learnable mask, “LS-MoDL”, a model-based baseline that jointly optimizes a reconstruction network and a learnable sampling mask, “Global Learn”, a simplified variant employing LOUPE-based global sampling shared across all subjects, and “Ours”, the full PASS model.

图 5 下半部分（c–d）的掩膜对比里，No-Learn 是固定条纹，PASS 在病灶相关的高频段有明显更密的白行；中心低频块在所有策略里都是实心的，因为 $M^{1}$ 固定全采样，差异只能来自 $M^{2}$。$4\times$ 三行数值为：

| 策略 | 行 1 PSNR/SSIM | 行 2 | 行 3 |
|---|---|---|---|
| No-Learn | 30.430 / 18.510 | 38.739 / 34.050 | 41.311 / 35.024 |
| LS-MoDL | 36.068 / 25.163 | 44.908 / 38.093 | 46.808 / 42.287 |
| PASS | 36.478 / 25.667 | 47.995 / 42.388 | 49.044 / 43.972 |

**下游任务（图 6）**：用同一个微调 VLM 当检测器算异常检测 AUC。$4\times$ 下 PASS 为 0.7440，全采样真值为 0.7390；$8\times$ 下 PASS 为 0.7395，真值 0.7390。多类分类上，$4\times$ 的「肿块（Mass）」类别 PASS 达 0.833，真值为 0.761〔论文 §2.5〕。

![下游异常检测与分类](/papers/mri/72-pass-downstream.webp)

> **原文图注（节选）**：a, Anomaly detection AUC of a VLM-based detection model on reconstructed images under $4\times$ and $8\times$, evaluated across all lesions collectively. b, Localization of pathological regions on PASS-reconstructed images. c–d, Multi-label classification accuracy for individual lesion types at $4\times$ and $8\times$.

> [!CAUTION]
> 「重建图上的分类准确率超过全采样真值」这件事本身是可疑信号，不是纯粹的胜利：分类器是在真值上训练的，在重建图上反而更准，通常意味着重建引入了与标签相关的捷径（例如对病灶的局部对比度增强，正好命中分类器学到的特征）。论文把它解释为「VLM 先验稳定了细粒度特征」，但没有做「同一分类器在真值上是否已饱和」或「打乱标签后准确率是否仍高」的对照。引用 0.833 > 0.761 时应当带上这层保留。

> [!WARNING]
> 图 3 与正文有一处对不上：§2.5 说「$4\times$ 下 Reflow 的 PSNR 低于 SwinMR（35.94 dB 对 36.90 dB）」，但图 3 同一行（$4\times$ 的 T1w）的面板标注是 Reflow 38.169、SwinMR 35.842——排序正好相反，且这两个数与正文引用的 35.94／36.90 都对不上。正文的 AUC 数字（74.14% 对 71.81%）与图 6 的柱高（Reflow 0.7414、SwinMR 0.7181）倒是一致的。引用这组反例时请只引 AUC，不要引 PSNR。

> [!NOTE]
> 图 3 中 FLAIR 的 $8\times$ 行与 $4\times$ 行的数值完全相同（18.143/12.437 … 36.491/30.351）。这大概率是排版时复用了同一行图像与标注，论文未作说明。它不影响结论方向，但说明图 3 不是两组独立实验的完整记录。

## 5. 复现与审计重点

### 代码与可复现性（只读核对，2026-12-09）

仓库 `github.com/ladderlab-xjtu/PASS`（fork 自 `yuzhuhe/PASS`），`pushed_at=2025-12-01`，size ≈ 82 MB。

- **目录结构**：根目录有 `train.py`（2D 训练）、`train_line.py`（1D 采样训练）、`train_pre.py` / `train_pre_line_.py`（阶段一 LOUPE 预训练）、`test_line_new_T1.py`（推理/评估）、`model.py`（2D 与 1D 两个主干）、`model_pre.py`、`mask.py` / `mask_pre.py`（概率掩膜）、`loader.py`、`fftc.py`、`misc.py`；子目录 `CLIP_guided/`（CLIP 与适配器，含 `LICENSE`）、`checkpoint/`、`memory_bank/`、`assets/`、`test_ex/`。
- **训练/推理脚本齐全**：四个训练脚本对应「阶段一预训练 / 阶段二采样训练」× 「1D / 2D」；推理脚本写死了 1D、$4\times$ 的配置（`acc_factor: 0.17`、`scale: 0.08`）。
- **权重**：`checkpoint/acc_line_4.pth`（3.9 MB）与 `checkpoint/acc_line_4_pre.pth`（3.1 MB），只有 $4\times$ 一维采样这一套，没有 $8\times$ 的 checkpoint〔代码事实〕。
- **VLM 权重不在仓库**：`AD_pth` 指向的异常检测权重由外部加载，CLIP 主干走 `create_model(model_name='ViT-L-14-336', pretrained='openai')`，从 OpenAI 端点下载。`memory_bank/` 里是 12 个 `*T1.npz`（每个 10–17 MB）；把它们的文件名与 `T1-12.txt` 对照后发现，这 12 个与 `n-0`（正常组）列表逐一对上、与 `a-0`（异常组）零交集——所以仓库里发布的是**正常样本的 few-shot 记忆库**，论文所说「12 个带框标注病例」是 `a-0` 那一组，其影像与标注并未随仓库发布。
- **数据**：训练目录写死为 `/home/ssddata/jufangmao/T1/train/Legion`，需自备 fastMRI 预处理后的 `.npz`（含 `org`、`csm`、`label` 字段）。数据可得性里给的 Zenodo 地址（`zenodo.org/records/PASS`）实测返回 **404**，说明该归档尚未建立。
- **许可**：仓库根目录**没有 LICENSE**，GitHub API 的 `license` 为 `null`；唯一能找到的是 `CLIP_guided/LICENSE`（MIT，版权方写作 MediaBrain-SJTU，来自 CLIP 适配器的上游项目）。按默认版权规则，代码不可默认复制、修改或再分发〔代码事实〕。
- **环境**：没有 `requirements.txt` 或 `pyproject.toml`；代码基于 PyTorch + `torchvision` + `tensorboard` + `pytorch_ssim`，CUDA 版本未固定。

### 审计重点

1. **论文与代码的超参对不上**：论文写学习率 `1e-3`、批大小 8；`train_line.py` 里是 `lr = 0.0001`、`batchSz = 1`（每个 batch 用 `random.sample` 抽一个病例），`epochs = 300`。复现应按代码，不要按论文设。
2. **「参数跨级共享」属实**：代码只实例化一套 `Net_D` / `Net_G`，在 $K=3$ 级循环里反复调用，与论文一致。但 ADMM 内层是 5 次、容差 $10^{-6}$、$\rho=1$，这些论文没写，只在 `model_params` 里〔代码事实〕。
3. **模拟 $k$ 空间**：所有比较用的都是同一套模拟数据，方法间公平，但绝对数值不能与真实采集实验对比；尤其「$R=8$ 下 PASS 仍有 40.9 dB」在真实噪声下很难成立。
4. **VLM 先验的信息量**：所有「VLM 懂病理」的能力实际来自 12 个带框病例的微调（`T1-12.txt` 的 `a-0` 组）。仓库 `memory_bank/` 放的却是另外 12 个正常病例（`n-0` 组），是 `Net_AD` 里 few-shot 分支的参考特征；异常组的数据与标注没有发布。
5. **「闭环」只在训练期**：推理时是「先出掩膜、再重建」，两步串行，没有重建结果回灌掩膜。论文的「闭环」指训练时的损失反传。
6. **没有 2D 采样的定量结果**：正文提到「初步研究确认可扩展到 2D 采样（$8\times$/$12\times$/$16\times$）」，但对应的扩展表 2 不在 arXiv 正文里，PDF 也没有附表。这部分无法核验。

> [!CAUTION]
> 不要把这个仓库当成「包含全部结果的可复现包」。它只带 $4\times$ 一维采样的一套权重与一个推理脚本，$8\times$ 与 2D 采样的结果都需要自己重训；数据需要自己按 README 的流程从 fastMRI 预处理；Zenodo 归档不存在，所谓「一键复现」在这里不成立。

## 6. 建议阅读顺序

1. 先看图 1 与 §4.1.2，把「一级 = 去噪 + DC1」和「AE 模块内部还有一层 ADMM」分清。
2. 读式 (1) 与式 (7)–(8)，确认三件事：$map$ 出现在哪三处、$H$ 只是加权、$\Phi$ 只在采样掩膜里。
3. 跳到图 5：这是全篇唯一能拆出「可学习 / 架构 / 个体化」三步贡献的地方，自己算一下三步各占多少。
4. 读图 6 与 §2.5：理解作者为什么要用 AUC 而不是 PSNR 来立论。
5. 最后读 §3 的局限，四条里「ACS 只有低频」与「全部回顾性」是最硬的两条。

## 7. 前后关联

- **MoDL（站内 03 号）**：PASS 的直接骨架。区别是 MoDL 只有「去噪 + DC」一个交替，PASS 在中间插了一层 ADMM 解病灶正则。
- **ADMM-Net（文献 14）**：把 ADMM 展开成网络。PASS 借了这个形式，但只展开内层 5 次，且 $Z$ 步的部分用学习网络替代了解析近端。
- **LOUPE / J-MoDL（文献 23、33）**：采样掩膜参数化的来源。LS-MoDL 是本文最强的采样对照，图 5 显示它输给「按图像条件生成掩膜」。
- **SwinMR / PDAC / Reflow（文献 29、32、30）**：本文的图像域强基线，站内没有这三篇的单独精读；Reflow 的整流流思路见扩散目录的 Rectified Flow（09 号）。PDAC 在多数格子上是第二好的方法，$8\times$ FLAIR 上与 PASS 的整体 SSIM 几乎打平（0.969 对 0.968），差距只在病灶区域。
- **Dx-Rx（站内 23 号，medical-agent）**：同为「把 VLM 用在 MRI 流水线上」，但方向相反——Dx-Rx 让 VLM 做修复决策并用确定性工具核查，证据在图像域；PASS 让 VLM 当权重图，证据是 PSNR/LF-PSNR/AUC。两者的共同缺口都是没有 k 空间留出证据。
- **本站的物理可验证 QC Agent 方向**：PASS 提供了一个反例来校准自己的定位——「把诊断意图塞进重建」不等于「能判断重建结果是否可信」。前者优化的是特定区域的误差，后者需要独立的、不依赖真值的物理证据（如留出 k 空间线的残差）。

## 8. 链接

- [arXiv 摘要（2604.06849v1）](https://arxiv.org/abs/2604.06849)
- [arXiv PDF](https://arxiv.org/pdf/2604.06849v1)
- [官方代码（GitHub）](https://github.com/ladderlab-xjtu/PASS)
- [fastMRI 数据集](https://fastmri.org/)
- [fastMRI+ 标注仓库](https://github.com/microsoft/fastmri-plus)
- [中英全文精读](/pathology-atlas/learning/pass-mri-story.html)
