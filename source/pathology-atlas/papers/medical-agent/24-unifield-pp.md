# 24｜UniField++：VLM 只说「哪里会幻觉」，流匹配网络按风险多跑几遍

**论文**：UniField++: A Unified Agentic Framework with Loop Reasoning for MRI Field-Strength Enhancement
**定位**：工具调用与执行；把「解剖风险推理」与「像素级生成」拆给两个智能体的 MRI 场强增强
**精读核验**：arXiv:2610.22982v3 全文（TeX 源码 + PDF）逐段核对；代码仓库 `CUHK-AIM-Group/UniField_plusplus` 2026-12-09 只读检查可得（Apache-2.0，README 明确「训练数据由用户提供」、发布初始化权重而非论文检查点）；未下载权重、未训练、未运行。

**[打开中英全文对照精读页](/pathology-atlas/learning/unifield-pp-story.html)** — 摘要、正文、结论与资助信息逐段双语对照，含 12 个编号公式、6 张图（图内英文未译）、8 张表与 48 条参考文献。

![UniField++ 总览](/papers/medical-agent/24-unifield-pp-overview.png)

> **原文图注**：Overview of UniField++. Our framework unifies enhancement tasks across various field strengths. UniField++ primarily comprises a vision-language model (VLM)-based planner that simulates radiologists' planning process for enhancement and a flow-matching-based enhancer that executes the enhancement according to the plan.

*图源：arXiv 源码包 `images/Overview.pdf`，200 dpi 栅格化后放入站点，未重绘、图内英文未改。*

## 原文摘要

> Magnetic resonance imaging (MRI) field-strength enhancement seeks to combine the accessibility of low-field scanners with the image quality of high-field scanners. Yet, existing methods remain prone to anatomical hallucinations: scarce paired data limit knowledge of field-strength-dependent tissue contrast and anatomical visibility, while uniform processing leaves difficult brain regions with insufficient reasoning and refinement. To address these challenges by better coupling field-aware learning with region-adaptive reasoning and refinement, we propose UniField++, a two-agent framework for unified multi-field enhancement, including 64mT-to-3T and 3T-to-7T. Unified learning exposes both the vision-language model (VLM)-based planner and the flow-matching-based enhancer to field-dependent image characteristics across tasks. Trained with radiologists' annotations of field-dependent hallucination-prone brain regions and corresponding tissue- and anatomy-specific correction plans, the planner predicts regional risk and formulates targeted restoration strategies. Guided by these plans, the enhancer performs loop reasoning along the flow-matching trajectory, repeatedly processing high-risk brain regions for additional reasoning and refinement. Together, multi-field unification and risk-guided reasoning support anatomically faithful enhancement across field strengths. Across the evaluated tasks, UniField++ improves PSNR by an average of 2.74 dB and SSIM by 14.05 percentage points over comparison methods, with corresponding gains of 3.97 dB and 13.92 percentage points over the ablation baseline. It also maintains enhancement quality on an external cohort with an unseen field strength and improves downstream whole-brain segmentation Macro Dice by 0.1457 on average over original low-field inputs. Code: https://github.com/CUHK-AIM-Group/UniField_plusplus.

*来源：arXiv:2610.22982v3 摘要，逐字引用，未改写、未压缩。*

## 中文摘要

> 磁共振成像（MRI）的场强增强，目标是同时拿到低场扫描仪的易得性与高场扫描仪的图像质量。然而现有方法仍然容易产生解剖幻觉：配对数据稀缺，导致模型对「场强如何影响组织对比度与解剖结构可见性」缺乏知识；而统一的处理方式又让困难脑区得不到足够的推理与细化。为了通过把场感知学习与区域自适应推理、细化更好地耦合起来来应对这些挑战，我们提出 UniField++，一个用于统一多场强增强的双智能体框架，覆盖 64mT→3T 与 3T→7T。统一学习让基于视觉语言模型（VLM）的规划器与基于流匹配的增强器都能接触到跨任务的、依赖场强的图像特征。规划器用放射科医生对「依赖场强的易幻觉脑区」及其「组织与解剖特异的校正方案」的标注来训练，因而能预测区域风险并制定有针对性的修复策略。增强器在这些方案的引导下，沿流匹配轨迹做循环推理，对高风险脑区反复处理以进行额外的推理与细化。多场强统一与风险引导的推理共同支撑起跨场强的解剖忠实增强。在评估过的任务上，UniField++ 相对对比方法平均提升 PSNR 2.74 dB、SSIM 14.05 个百分点；相对消融基线分别提升 3.97 dB 与 13.92 个百分点。它还在一个未见场强的外部队列上保持了增强质量，并使下游全脑分割的 Macro Dice 相对原始低场输入平均提升 0.1457。代码：https://github.com/CUHK-AIM-Group/UniField_plusplus。

*译文：对应上方「原文摘要」逐句对译，未增删、未压缩；数字与专有名词以英文原文为准。完整对照见 [UniField++ 全文精读页](/pathology-atlas/learning/unifield-pp-story.html)。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | MRI 场强增强希望兼得低场易得性与高场图像质量，覆盖 64mT→3T 与 3T→7T
现有做法 | 端到端增强网络把所有脑区按统一深度处理，把场强增强当作普通图像转换
关键缺口 | 配对数据稀缺使模型不懂场强如何改变组织对比度；统一处理让困难脑区缺少额外推理，易产生解剖幻觉
核心矛盾 | 需要按区域风险分配推理与细化，但模型本身缺乏对「哪里会幻觉」的显式判断
本文切入点 | 采用双智能体框架：VLM 规划器预测风险区域与修复方案，流匹配增强器按风险多跑几遍
```

**图意说明**：这条链把低场到高场的解剖幻觉拆成知识不足与推理不足两类，说明统一深度的增强网络为何不够。UniField++ 的切口是让 VLM 显式规划风险区域，再让增强器按风险分配算力。

### 论文框架图

```pipeline
低场输入 | 低场脑 MRI 与场强增强任务提示
VLM 规划器 | VLM 规划器输出风险脑区、问题类型与修复方案三元组
区域映射 | 将预测脑区经图谱配准与标签传播转换为像素掩模
条件增强 | 低场图、方案文本与风险掩模共同条件化流匹配增强器
风险路由 | 低风险块过一次 Loop，高风险块递归多次并共享权重
生成输出 | 经流匹配反向采样输出虚拟高场 MRI，按风险加权训练
```

**图意说明**：规划器只负责输出文本化的风险判断，随后被映射为掩模并进入增强器；增强器再用风险路由决定哪些块需要更多次循环。这样串起来读，可以看清“规划—定位—条件生成”的接口以及风险掩模如何同时影响路由与训练。

**原图图注中译**：UniField++ 概览。我们的框架统一了不同场强下的增强任务。UniField++ 主要由一个基于视觉语言模型（VLM）的规划器和一个基于流匹配的增强器组成，前者模拟放射科医生规划增强过程，后者按计划执行增强。

## 1. 三分钟摘要与推荐理由

这篇论文处理的是一个很具体的问题：**低场 MRI 提到高场外观时，模型会「造结构」**。作者把失败拆成两条——一是模型不懂「场强如何改变组织对比度与结构可见性」（配对数据太少：KCL 23 例、UNC 10 例、BNU 20 例），二是对所有脑区用同一个固定处理深度，含混区域得不到额外推理〔论文 §I〕。

它的解法是**两个智能体，一条接口**：

```pipeline
幻觉标注 | 放射科医生对照「低场 / 虚拟高场 / 真值」三联图，按三个封闭词表写出三元组 $(\mathbf{r}_i,\mathbf{e}_i,\mathbf{p}_i)$：哪个脑区、什么错、怎么修
幻觉学习 | 冻结 Qwen3.5-9B 主干，用 LoRA（$r=4$、$\alpha=16$）做下一 token 交叉熵，让规划器只看低场图就会说出三元组
区域定位 | 把「颞叶」这类词变成像素：MNI152 模板配准到低场图 → Harvard–Oxford 标签传播 → 按预测区域合并标签得到掩模 $\mathbf{M}_i$
条件注入 | 方案文本过冻结 UMT5-XXL 得 $\mathbf{e}_{\mathrm{plan}}$；掩模过 3D 卷积分支得 $\mathbf{e}_{\mathrm{mask}}$；低场图过冻结 LQ 编码器得 $\mathbf{e}_{\mathrm{LF}}$
风险路由 | 30 块主干切成 Begin / Loop / End：低风险块过一次 Loop 层，高风险块递归过 $N$ 次（共享权重、循环索引 $n$ 作条件）
流匹配生成 | 线性路径 + 显式 Euler 反向（式 12），风险加权 $\ell_1$ 训练主干，再冻结主干、只微调解码器
```

最有意思的设计判定是：**同一张掩模同时决定三件事**——哪些块多走几遍 Loop、损失里哪些体素权重为 $\lambda_{\mathrm{risk}}$、以及掩模编码器的输入〔论文 式 (5)(6)(9)〕。这让系统很简洁，但也意味着掩模一错就同时污染路由、监督与条件。

数字必须分层读，这是本篇最该带走的东西：

| 口径 | PSNR | SSIM | 出处 |
|---|---|---|---|
| 对六个基线、五个任务的平均 | **+2.74 dB** | **+14.05 点** | 摘要、表 II/III |
| 相对最强基线 UniField（T1/T2/FLAIR） | +0.78 / +0.62 / +0.45 dB | +4.8 / +3.8 / +2.5 点 | 表 II |
| 累积消融（完整模型 vs 全关，五步采样） | +4.03 dB | +12.6 点 | 表 VI |
| 累积消融（3T→7T，同样五步） | +3.88 dB | +15.9 点 | 表 VII |
| 外部 50mT→3T（训练未见过 50mT） | 结构性指标（PSNR/SSIM）多数第一或第二，LPIPS 普遍落后 | — | 表 IV |

> [!IMPORTANT]
> 推荐理由：如果你的问题是「VLM 能不能只负责『判断风险』而不碰像素」，这篇给了一个干净的工程答案——**规划器没有像素损失，也不看自己的输出**；风险通过一张二值掩模与一段文本进入生成器。如果你的问题是「风险掩模到底值多少」，它的消融给出的答案并不支持「掩模是核心」：单独打开方案就把 T1 的 PSNR 从 17.77 抬到 19.38（+1.61 dB），再加图谱掩模到 19.47（+0.09 dB），加 Loop 到 19.80（+0.33 dB），最后微调解码器才到 20.53（+0.73 dB）〔论文 表 VI〕。

## 2. 问题及研究位置

**问题**：把 64mT（或 50mT、3T）的脑 MRI 提升成 3T（或 7T）的外观。这不是超分辨率，因为要改的是组织对比度、SNR 与结构可见性；低场图上「看不清」的脑沟，在高场图上其实有明确形状，模型必须在不看高场图的前提下猜出来。

**失败的两种形态**〔论文 §I〕：
- **知识不足**：把增强当低层超分，学不到「7T 的灰白质对比应该是什么样」，于是产出的图像看起来像高场、但组织外观与目标场强不符。
- **推理不足**：一份固定的处理深度，对含混区域不够用。作者的例子很具体——模型可能把一个分辨不良的脑沟重建成连接相邻脑回的「组织桥」，因为它更熟悉这种结构模式。

**位置**：作者自己把它放在两条线的交叉点上。一条是场强增强（LoHiResGAN、LowGAN、MO-U-NET、Qu/Cui/Duan 的 3T→7T 方法，以及同组的 UniField，MICCAI 2026）；另一条是「规划器—渲染器」分离的生成式智能体（HuggingGPT、OmniHuman-1.5、Bernini）。作者的论点是：单个模型同时做高层规划与逐体素合成会产生相互竞争的需求，所以应该拆分〔论文 §II-B〕。

> [!NOTE]
> 与 MICCAI 2026 的 UniField 相比，本文的四个扩展是：单网络→双智能体、加入 VLM 规划器、增强器按风险分配推理预算、以及全部五个任务—模态组合上平均 +0.96 dB / +5.62 点〔论文 §I 末尾〕。这不是一篇新方法论文，而是同一路线的系统性升级——读的时候要分清哪些结论是 UniField 已经有的。

## 3. 核心方法和数据流

一句话概括核心转换：**把「让生成网络自己判断哪里该多想一会儿」这件事，换成一个显式的、由放射科医生词汇表定义的区域分类问题，再用一张二值掩模把答案传给生成器**。

**（1）规划器：只学说话，不学生成。** 三个封闭词表把输出空间压得很小——7 个解剖区域（额/顶/颞/枕/岛叶 + 脑室 + 白质）、11 类问题、12 种方案〔论文 §III-B1〕。规划器输出 $J=3$ 个三元组：

$$\boldsymbol{\mathcal{A}}(\mathbf{x}_{\mathrm{LF}}^{g})=\left\{(\mathbf{r}_i,\mathbf{e}_i,\mathbf{p}_i)\right\}_{i=1}^{J},\quad \mathbf{r}_i\in\boldsymbol{\mathcal{R}},\ \mathbf{e}_i\in\boldsymbol{\mathcal{E}},\ \mathbf{p}_i\in\boldsymbol{\mathcal{V}}_{\mathrm{P}}$$

这条式子的作用是：把「解剖风险」这种模糊判断，压缩成从三个有限集合里选元素。代价是粒度——所谓「区域风险」实际是**脑叶级**风险，不是病灶级或体素级。

训练只有标准的下一个 token 交叉熵：

$$\mathcal{L}_{\mathrm{plan}}=\operatorname{CE}\left(\hat{\mathbf{y}},\mathbf{y}\mid\mathbf{x}_{\mathrm{LF}}^{g},\mathbf{q}_{\mathrm{inst}}\right)$$

其中 $\mathbf{x}_{\mathrm{LF}}^{g}$ 是沿 $z$ 轴均匀取的 10 张低场层面，$\mathbf{q}_{\mathrm{inst}}$ 是固定提示「预测哪些区域可能包含幻觉」，$\mathbf{y}$ 是序列化后的标注。这里没有任何像素级重建损失，也没有「生成质量」的反馈。

**（2）从词到掩模：一段没人评估的配准链。** 规划器说的是「颞叶」，增强器要的是像素坐标。中间靠三段：MNI152NLin6Asym T1 模板以刚性→仿射→SyN 配准到低场图（Mattes 互信息），再把 Harvard–Oxford 标签以保标签插值传播过去，最后按预测区域合并标签得到 $\mathbf{M}_i$〔论文 §III-C〕。

> [!WARNING]
> 这一环是全文最容易被忽略的隐藏依赖：**低场图本身的配准质量**决定了掩模位置。论文既没有报告配准精度，也没有做「用真值掩模」的对照，更没有报告掩模与医生标注的重合度（表 V 的 Region F1 0.85 衡量的是「规划器说对了哪个脑叶」，不是「掩模落在正确位置」）。复现时这一环出错不会报错，只会静默地让掩模偏移。

**（3）增强器：三路条件 + 风险路由。** 主干是 FlashVSR 的 30 块结构（1.3B 级视频生成架构，用 Wan 2.1 VAE 的潜空间），切成 Begin / Loop / End。Begin 层接收四样东西：

$$\mathbf{H}^{0}=\operatorname{Beg}\left(\mathbf{z}_{\tau},\mathbf{e}_{\mathrm{LF}},\mathbf{e}_{\mathrm{plan}},\mathbf{e}_{\mathrm{mask}},\tau\right)$$

风险路由的全部数学内容如下：

$$\mathbf{H}_{\mathrm{low}}=\operatorname{Loop}\left(\mathbf{H}^{0}_{\mathrm{low}},1\right),\qquad \mathbf{H}^{(n)}_{\mathrm{high}}=\operatorname{Loop}\left(\mathbf{H}^{(n-1)}_{\mathrm{high}},n\right),\ n=1,\ldots,N$$

$$\mathbf{v}_{\theta}=\operatorname{End}\left(\mathbf{H}_{\mathrm{low}}\oplus\mathbf{H}^{(N)}_{\mathrm{high}}\right)$$

> [!TIP]
> 读这一组式子只要抓住一点：**参数量与 $N$ 无关，算力与 $N$ 成正比**。Loop 层是同一组权重被调用 $N$ 次，循环索引 $n$ 作为条件一起输入（所以不是同一个函数的 $N$ 次幂）。这是「测试期算力可调」的一种实现：代码仓库默认 `--loop_iterations 2`，消融里 1–2 次最优，5 次开始退化〔论文 表 VI/VII、仓库 README〕。

**（4）流匹配：线性路径，因此 1 步可出图。** 前向取 $\mathbf{z}_{\tau}=(1-t_{\tau})\mathbf{z}_{0}+t_{\tau}\mathbf{z}_{T}$，目标速度恒为 $\mathbf{v}=\mathbf{z}_{T}-\mathbf{z}_{0}$，与 $\tau$ 无关。于是推理就是显式 Euler：

$$\hat{\mathbf{z}}_{\tau_{s+1}}=\hat{\mathbf{z}}_{\tau_s}-\left(t_{\tau_s}-t_{\tau_{s+1}}\right)\mathbf{F}_{\theta}\!\left(\hat{\mathbf{z}}_{\tau_s},t_{\tau_s}\mid\mathbf{e}_{\mathrm{LF}},\mathbf{e}_{\mathrm{plan}},\mathbf{e}_{\mathrm{mask}}\right)$$

风险加权的训练目标是：

$$\mathcal{L}_{\mathrm{FM}}=\mathbb{E}\!\left[\frac{\left\|\mathbf{W}\odot(\mathbf{v}_{\theta}-\mathbf{v})\right\|_{1}}{\|\mathbf{W}\|_{1}}\right],\qquad \mathbf{W}=\mathbf{1}+(\lambda_{\mathrm{risk}}-1)\mathbf{M}$$

分母 $\|\mathbf{W}\|_{1}$ 做归一化，避免加权整体放大损失尺度；$\lambda_{\mathrm{risk}}=5$ 时掩模内权重是外部的 5 倍，与仓库默认的「区域:非区域 = 5:1」一致。

> [!CAUTION]
> 别把「1 步最好」读成「越少步越好」。表 VI 里 1 步的 PSNR 最高（T1 20.95）但 LPIPS 最差（0.200），50 步反过来（19.87 / 0.158）。这是「少步偏锐、多步偏平滑」的取舍，不是单调的质量排序。论文正文用的是 5 步（表 II/III 的数字），附表和外部表才扫步数——引用数字时务必注明步数。

## 4. 论文证据与实验范围

**数据**：五个公开数据集（ULF-EnC 50 例、Leiden 10 例、KCL 23 例用于 64mT→3T；UNC 10 例、BNU 20 例用于 3T→7T），按 4:1 划分；外加北京天坛医院（BTH）30 例配对 50mT 与 3T 数据，**全部留作外部测试**。预处理：0.5–99.5 百分位强度归一化、$z$ 轴重采样到 1 mm、缩放至 $256\times256\times160$〔论文 表 I、§IV-A〕。

**主结果（内部数据集）**：

| 任务 | 次优方法 PSNR | UniField++ PSNR | 差值 | 次优 SSIM | UniField++ SSIM |
|---|---:|---:|---:|---:|---:|
| 64mT→3T, T1 | 19.75（UniField） | **20.53** | +0.78 | 72.8 | **77.6** |
| 64mT→3T, T2 | 21.57（UniField） | **22.19** | +0.62 | 74.9 | **78.7** |
| 64mT→3T, FLAIR | 20.50（UniField） | **20.95** | +0.45 | 71.5 | **74.0** |
| 3T→7T, T1 | 20.12（UniField） | **21.79** | +1.67 | 66.8（Cui） | **77.1** |
| 3T→7T, T2 | 22.55（UniField） | **23.85** | +1.30 | 72.1 | **78.1** |

〔论文 表 II、III，本站按列对照；加粗为原文最好标记〕

**外部 50mT→3T**：逐格核对后，UniField++ 的领先只体现在 PSNR 与 SSIM：T2 的 SSIM 80.0/80.1 高于 UniField 78.5，FLAIR 的 SSIM 76.1/76.2 高于 75.4；但 T1 的 PSNR（20.80）低于 FlashVSR（20.88），T1 的 SSIM（77.2）低于 UniField（77.3），LPIPS 则依赖步数：1 步时三个模态都明显落后（T1 0.195、FLAIR 0.239，最好分别为 0.174 与 0.179），10 步时 T1 能并列最好（0.174）但 FLAIR 仍只有 0.220、排第四〔论文 表 IV〕。所以正文那句「best or second best on most metrics」只在把 LPIPS 排除在「metrics」之外时才成立；摘要里的 +2.74 dB 则全部来自内部数据集。

**消融（表 V–VII）**：
- 幻觉学习的贡献是在**规划器层面**：Region F1 0.655→0.851，Issue F1 0.399→0.638（+23.97 点，最大），Plan F1 0.683→0.831，Semantic 0.355→0.521〔论文 表 V〕。
- 累积消融（64mT→3T，五步采样，跨模态平均）：完整模型相对「四个组件全关」+4.03 dB / +12.6 点〔论文 表 VI〕；3T→7T 为 +3.88 dB / +15.9 点〔论文 表 VII〕。
- **逐行相减得到的组件贡献（本站计算，T1，最终取五步采样）**：Plan 单独 +1.61 dB（17.77→19.38）；Atlas 掩模（$\lambda_{\mathrm{risk}}=5$）+0.09 dB（→19.47）；Loop +0.33 dB（→19.80）；解码器微调在五步采样下到 20.53（+0.73，但这一步同时改变了采样步数，两项无法完全分离［推断］）。四项合计 2.76 dB，与 T1 的总差值一致。也就是说，**方案与解码器微调是主要来源，图谱掩模的边际增益不到 0.1 dB**。论文没有讨论这个不对称；掩模的价值可能主要在路由与条件上，而非损失加权，但缺 oracle 掩模对照无法分离。

**下游分割**：SynthSeg v1 独立作用于原始低场图、虚拟高场图与真实高场图，以真实高场结果为参考，31 个前景标签。64mT→3T 上 Macro Dice：T1 0.537→0.780、T2 0.722→0.835、FLAIR 0.440→0.779；3T→7T 上只有 0.829→0.841（T1）与 0.775→0.795（T2），每模态仅 6 例〔论文 表 VIII〕。

> [!WARNING]
> 证据边界有三处必须自己标出来：
> ① **PSNR 绝对值只有 17–24 dB**。这在图像翻译里偏低，原因是强度按百分位归一化、模态差异大、配对数据本身有配准残差——所以「2.74 dB」的相对提升不能直接换算成「接近高场」。
> ② **3T→7T 只有 24 例训练**。表 III 的基线普遍只有 16–22 dB，LowGAN 甚至掉到 16.26，说明任务本身在这批数据上很吃力；UniField++ 的 +1.67 dB 在这个样本量下没有置信区间。
> ③ **下游分割用的是 SynthSeg**，一个用合成对比度训练、对输入对比度不敏感的模型。它适合做「跨对比度也能分」的基线，但用它来证明「图像更像高场」，会高估低场图的可分性、也低估真实临床分割模型的差距。

## 5. 复现与审计重点

**代码事实（2026-12-09 只读核对 GitHub API 与 README）**：
- `CUHK-AIM-Group/UniField_plusplus`，Apache-2.0，默认分支 `main`，最后推送 2026-11-09，仓库体积 492 KB。目录：`unifield/`、`diffsynth/`、`configs/`、`scripts/`、`tests/`、`examples/`、`weights/`、`docs/`。
- README 说明的是**训练流程**，不是论文检查点：`scripts/download_weights.py` 拉 FlashVSR DiT/VAE/LQ 投影/TCDecoder（Hugging Face `JunhaoZhuang/FlashVSR`）、UMT5（`Wan-AI/Wan2.1-T2V-1.3B`）与 Qwen3.5-9B 底座；`weights/manifest.json` 用 SHA-256 固定每个依赖。README 明写「Optimizer states, training data, and completed experimental checkpoints are not included」。
- 数据格式：`data/train.csv` 每行一对路径 `低场.nii.gz,高场.nii.gz`，配对必须**已经空间对应**；数据集需用户自备。
- 图谱流程单列一个 CPU 环境：`scripts/prepare_atlas.py`，固定图是原生低场 MRI，2 mm 工作网格，N4 校正后再配准，`genericLabel` 插值，构造 7 个区域掩模；README 强调「No high-field image is used to estimate the atlas transformation」。
- 训练入口：`examples/WanVSR/ablation_experiments/train_plan_atlas_loop_ddp.py`（主训练）与 `train_plan_atlas_loop_tcdecoder_lora_mri_ddp.py`（解码器 LoRA）。默认 `--loop_iterations 2 --loop_block_start 10 --loop_block_end 19`，与论文消融里「循环块 10–19、循环 2 次」最优点一致。
- 环境要求：Linux、Python 3.11、CUDA 12.8；vLLM 0.19.0 与 Transformers 5.6.0 存在元数据冲突（README 明写要用记录版本一起用）；可选 Block-Sparse-Attention 内核（固定 commit `49d6c39`）。
- 自检：`python -m unittest discover -s tests -v`；`scripts/smoke_train.py` 有 `main` / `decoder` 两个阶段，README 明确写「Smoke checks validate execution and data flow, not convergence or a paper's quantitative results」。

**与论文对不上或没写的点**：
- **参数量、GPU 小时都没给**。论文只写「一块 A6000 训规划器」「四块 A6000，三块训增强器、一块做规划器推理」〔论文 §IV-B〕，没有总时长。仓库 README 说「one GPU per training worker plus a separate GPU for the Qwen planner」，与论文的四卡配置一致。
- **规划器训练量没有披露**。论文说「从每一对虚拟/真实高场体数据中随机抽十组、每组十层」标注，但没有说总共标注了多少组、多少医生、一致性如何（没有 κ）。表 V 的 F1 也缺少随机/多数类基线。
- **掩模与配准没有单独评估**。见 §3 的 WARNING：没有配准精度、没有 oracle 掩模对照、没有掩模与医生标注的空间重合度。
- **「+2.74 dB」的口径**：正文说「Compared with the six baselines across five tasks」。本站用表 II/III 复算：每个任务先算「本文 − 六个基线均值」，五个任务再取平均，得 +2.745 dB；SSIM 同法得 +14.05 点，与摘要一致。所以它是**对六个基线的平均增益**，不是相对最强基线的增益（后者只有 +0.45～+1.67 dB）。

**复现路径建议（按成本从低到高）**：
1. 只跑推理：下载 FlashVSR/UMT5/Qwen3.5 三份权重（约 45 GB 依赖另计），用 `smoke_train.py --smoke-stage main` 在 2–4 对真实配对上验证数据流与显存，再确认 `--loop_iterations` 与 `--loop_block_start/end` 的实际语义（零基、闭区间）。
2. 复现图谱链路：只用 CPU 环境跑 `prepare_atlas.py`，检查 7 个掩模的标签集合是否与论文的 7 个解剖区域一一对应；这一步不需要训练，但决定后面所有空间条件的正确性。
3. 复现规划器：用公开数据集（ULF-EnC / Leiden / KCL）上的 10 层采样做 LoRA 微调，先验证 Region/Issue/Plan 三个 F1 的量级能否达到 0.85/0.64/0.83。
4. 复现增强器：单卡 batch=1、`--num_frames 40` 起，先跑 64mT→3T T1 一个模态，比较「Plan 开 / 关」的 PSNR——这是最便宜、信息量最大的消融点。
5. 不建议先复现 3T→7T：24 例训练集太小，单次运行的结果方差可能大于论文报告的 1.3–1.7 dB 增益。

## 6. 建议阅读顺序

1. 图 2（三段结构）→ 图 1（总览）：先看两个智能体之间的两条接口（方案文本、区域掩模），再看它们在推理链上的位置。
2. §III-B 的三个词表：这是全文最「可抄」的部分——把模糊的临床判断压成有限集合，是让 VLM 输出可解析的关键。
3. 式 (4)–(7)：理解「路由」的全部数学内容；只有 4 行，但要看清 $n$ 是作为条件输入的。
4. 式 (9) 与 §III-C2：风险加权 $\ell_1$ 与线性路径流匹配；这两处决定了「1 步能出图」与「掩模一错三处同错」。
5. 表 VI 前几行：Plan 单独 +1.61 dB、Atlas 只再 +0.09 dB——这是全篇最反直觉、也最值得自己复核的一处。
6. 表 IV（外部队列）：看它的优势如何收窄，再回头读摘要的措辞。
7. 仓库 README 与 `docs/atlas_registration.md`：论文没写的配准细节都在这里。

## 7. 前后关联

- [CineMR](https://arxiv.org/abs/2610.01166)（未入库：官方仓库 404）：同样是「VLM 只负责读证据、不负责算」的路线。差别在证据类型——CineMR 读的是工具返回的数值（EF、容积），UniField++ 读的是放射科医生的区域判断；前者可核验，后者只能靠 F1 与下游指标间接验证。
- [Dx-Rx](?domain=medical-agent&paper=23-dx-rx)：也是「先测量后修复、修复后可回退」。Dx-Rx 的每步都有工具量化与回退，UniField++ 的「检查」只发生在训练期（医生的离线标注），推理期没有任何质检环节。
- [CineMR](https://arxiv.org/abs/2610.01166) 与 [ORION-CMR](https://arxiv.org/abs/2609.23950)（均未入库：无公开代码）：测量→语言的两条样板；UniField++ 是「语言→生成」的样板——方向相反，但接口设计（结构化字段过冻结文本编码器）是同一套。
- [SDUM](?domain=mri&paper=39-sdum)：重建主线的对照。SDUM 关心 k 空间一致性（确定性），UniField++ 关心生成先验（随机性）；两者都在做「一个模型覆盖多个协议/多个场强」，但 SDUM 有物理证据，UniField++ 只有医生的判断。
- **与用户工作的关系**（据 `cluster-C-vlm-agent.md` [C19]）：这是「VLM 输出区域风险」的先例，但风险是规划器学出来的先验，**没有任何物理校验**——既不用实测 k 空间否决工具输出，也不评下游测量值的可信度。它正好处在我们要补的那段空白的前一格：证明了「区域级风险 + 显式接口」这条路可行，但没有回答「风险判断本身可不可信」。
- **可迁移的两点**：(1) 用三张封闭词表约束 VLM 输出，再映射成机器可用的结构（掩模、嵌入）——这套「词表→结构」的接口可以直接搬到「哪个测量不可信」的提示生成上；(2) 循环索引作为条件注入共享层，是在不增加参数的前提下做「按需加算力」的干净实现。

## 8. 链接

- [arXiv 摘要页（2610.22982v3）](https://arxiv.org/abs/2610.22982v3)
- [arXiv 原文 PDF（v3）](https://arxiv.org/pdf/2610.22982v3)
- [arXiv 源码包（TeX 与矢量图）](https://arxiv.org/e-print/2610.22982v3)
- [官方代码 CUHK-AIM-Group/UniField_plusplus（Apache-2.0）](https://github.com/CUHK-AIM-Group/UniField_plusplus)
- [全文中英对照精读页](/pathology-atlas/learning/unifield-pp-story.html)

**证据说明**：摘要逐字引用自 arXiv v3；实验数字来自表 I–VIII；核查结论（仓库许可、README 对权重与数据的说明、最后推送时间）来自 2026-12-09 的 GitHub API 与 README 只读检查。本文是研究阅读材料，不是临床使用说明。
