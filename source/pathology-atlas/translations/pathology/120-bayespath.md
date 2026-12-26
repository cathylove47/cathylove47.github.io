# BayesPath：面向全切片病理智能体的可靠性感知贝叶斯推理

> **非官方中文翻译**，仅供学习与研究参考。若与原文有出入，请以英文原文为准。
>
> - 原文：*BayesPath: Reliability-Aware Bayesian Reasoning for Whole-Slide Pathology Agents*
> - arXiv：arXiv:2611.33935v1 [cs.CV]，2026 年 11 月 25 日
> - 原文链接：<https://arxiv.org/abs/2611.33935>
> - 代码：<https://github.com/bryanwong17/BayesPath>
> - 本译文包含正文、参考文献以及全部补充材料（Supplementary Material，附录 A–G）。

**作者**：Bryan Wong$^{1,2,\dagger}$，Xun Xu$^{2,3,\ast}$，Jongwoo Kim$^{1}$，Huazhu Fu$^{2}$，Nancy F. Chen$^{2,3}$，Mun Yong Yi$^{1,\ast}$

**单位**：

1. 韩国科学技术院（KAIST）
2. 新加坡科技研究局（A\*STAR）先进智能与计算研究所（IAIC）
3. 新加坡科技研究局（A\*STAR）前沿人工智能研究中心（CFAR）

**邮箱**：bryan.wong@kaist.ac.kr, xu xun@a-star.edu.sg, munyi@kaist.ac.kr

$^\dagger$ 本工作完成于在 A\*STAR 的研究实习期间。  
$^\ast$ 通信作者。

---

## 摘要

诊断全切片图像（whole-slide image, WSI）需要假设驱动的推理：病理学家形成鉴别诊断，寻找有区分力的证据，权衡证据的可靠性，并在证据足够时停止。然而，现有免训练 WSI 智能体缺乏用于此类推理的显式框架。它们通常使用大语言模型（LLM）来聚合多模态 LLM（MLLM）的区域描述，既没有对候选答案的信念分布，也不考虑这些描述的可靠性。因此，重复出现的模型错误会被当作支持错误诊断的独立证据。我们提出 BayesPath，一种免训练的 WSI 智能体，将病理学家的“扫描–观察–权衡–决策”（Scan–Look–Weigh–Decide）过程表述为可靠性感知的贝叶斯推理。对候选答案的显式信念通过可靠性感知的似然在每次观测后更新，并指导下一步观察哪里以及何时停止。该似然能够校正模型的答案偏差、对相关观测进行折扣，并捕捉无需标签即可估计的诊断混淆。这些更新形成一条可解释的证据轨迹，展示每个观测如何塑造信念。在涵盖切片分类与切片视觉问答（VQA）的五个 MultiPathQA 任务上，BayesPath 在免训练智能体中取得最高平均准确率，为 58.6%，而次优方法为 34.1%，并在切片分类上取得大幅提升。在相同观测下，贝叶斯更新平均而言优于 LLM 聚合，即使后者使用更大的 LLM。BayesPath 的信念也比朴素贝叶斯校准得更好，因此不确定的病例可以交由病理学家处理。代码见 <https://github.com/bryanwong17/BayesPath>。

---

**图 1. BayesPath 的动机与概览。** MLLM 反复将卵巢癌误读为肺腺癌。(a) 现有智能体缺少用于选择视图、融合视图或决定何时停止的信念（i），并把重复错误当作新证据（ii），因此回答为肺；(b) BayesPath 的信念负责选择视图，通过贝叶斯法则融合这些视图，并决定何时停止（i）；在混淆加权下，“肺”的读数反而支持卵巢（ii）。

**图中文字（图 1）**：

- (a) 现有病理智能体：问题“这张组织病理学图像的原发诊断是什么？”；真实答案：卵巢浆液性癌。
  - 输出：“肺腺癌……腺体形成细胞” → MLLM 判断“证据充分” → LLM 输出“肺腺癌 ✗”。
  - “证据不充分：再看更多区域” → 更多区域 → “肺腺癌……腺样结构” → 仍输出“肺腺癌 ✗”。
  - 存在的问题：(i) 没有信念：下一步该看哪里？(ii) 重复错误被计为新证据。
- (b) BayesPath（本文方法）：输入 1 次扫描（Scan）→ 2 次观察（Look）→ 3 次权衡（Weigh）→ 4 次决策（Decide）。
  - 初始信念：卵巢 0.43、子宫 0.46（在“卵巢 vs. 子宫”间摇摆）。
  - 观察“肺腺癌……砂粒体（psammoma bodies）”→ 更新信念：卵巢 ▲ 41%，子宫 ▼ 14% → “支持卵巢”。
  - 权重（confusion-weighted）：最终信念卵巢 0.60、子宫 0.29 ▲▼ → 回答“卵巢浆液性癌 ✓”。
  - 完成：(i) 信念选择下一个视图；(ii) 信念融合多个视图；(i) 信念决定何时停止。

**图 2. BayesPath 概览。** (1) **Scan** 形成初始信念。(2) **Look** 在信念分散时进行普查（survey），否则检验排名靠前的候选。(3) **Weigh** 校正 Verifier 的答案偏差，并对相关视图（VQA）使用 (a) 有界证据（bounded evidence），对系统性混淆（分类）使用 (b) 混淆感知证据（confusion-aware evidence）。(4) **Decide** 在最高信念达到 $\tau$ 或预算用尽时作答，否则继续读取下一个视图。

**图中文字（图 2）**：

- 输入问题：“原发诊断是什么？”
- 1 Scan：字段分数 → 初始信念（卵巢 0.43、子宫 0.46、肺 0.00；30 个候选）。编码器（Encoder）。
- 2 Look：信念引导的视图选择。信念分散时普查（5×），信念收窄时检验（20×，卵巢 vs. 子宫），或观察新组织；由 Observer 对当前视图写出观察：“肺腺癌……恶性腺样结构”。当前视图观察 → 3 Weigh。
- 3 Weigh：Verifier 对观察打分（“肺腺癌……”→ 得分 85×）→ 偏差校正（÷ 肺 1.3×）→ 证据 $\lambda$。切片 VQA 使用 (a) 有界证据：5 个相似视图 ≠ 5 倍证据；“高分 ≠ 强证据”。切片分类使用 (b) 混淆感知证据：由其他切片无标签估计混淆矩阵 $B$（卵巢/肺/子宫等；例如肺投票：卵巢 41% ▲，子宫 14% ▼，“肺”投票支持卵巢）。
- 4 Decide：更新信念（更新前卵巢 0.43、子宫 0.46 → 更新后卵巢 0.60 ▲、子宫 0.29 ▼；肺 0.00）；判断信念 ≥ $\tau$ 或预算是否用尽；是 → 回答“卵巢 ✓”；否 → 下一个视图。另附证据轨迹（evidence trail）：每个视图是提升（▲）还是降低（▼）信念。

---

## 1. 引言

全切片图像（WSI）分析是计算病理学的核心，但一张切片可跨越 $100{,}000 \times 100{,}000$ 像素 [7, 10]，因此穷尽式高分辨率检查并不现实。诊断因而需要定位稀疏的诊断区域，并跨放大倍率整合证据 [25]。病理学家通过假设驱动的过程完成这一点：他们首先在低倍镜下扫描切片以形成鉴别诊断（一张简短的候选列表），然后寻找能够区分这些候选的发现，权衡其可靠性，并判断证据何时充分 [16, 22, 29]。每个发现都会更新鉴别诊断，而鉴别诊断又指导下一步检查什么以及何时停止。

近期 WSI 方法遵循两种主要范式。直接预测方法基于固定输入作答：切片级模型 [10, 15, 21, 24, 26, 36] 将 patch 特征聚合为切片表示；多模态大语言模型（MLLM），如 Quilt-LLaVA [34] 和 Patho-R1 [50]，则基于缩略图或选定 patch 作答。WSI 智能体则通过逐步探索切片来收集证据。有些方法从人工整理的导航指令或病理学家的阅片记录中学习这种探索 [8, 37, 47]，但这类数据收集成本高昂。免训练的 WSI 智能体，如 GIANT [4]、PathAgent [7] 和 PathNavigate [49]，通过构建在冻结模型之上来避免这一成本。它们通常选择一系列区域（即视图），使用病理学 MLLM 将每个视图描述为一条观察，再依赖大语言模型（LLM）将这些观察融合成一个答案——我们将这一步称为 **LLM 聚合**（LLM aggregation）。尽管这种探索类似于病理学家的搜索，其背后的推理仍有两个问题（图 1(a)）。

**(i) 没有对候选答案的显式信念。** 缺少对候选的分布，智能体就没有原则性的依据来融合观察、选择有区分力的视图以及判断证据何时充分。PathAgent 因此把充分性判断交给其 LLM，而后者往往过早停止：在 68% 的 TCGA 癌种问题上，它第一轮后就停止，但其中仅 25% 答对（第 4.3 节）。

**(ii) 没有可靠性感知的证据整合。** 现有智能体将每条观察都视为可靠、独立的证据。然而，同一张切片的视图显示的是同一块组织，且由同一个 MLLM 描述，因此系统性错误可能在多个视图间重复出现。在图 1(a) 中，MLLM 反复将卵巢癌误读为肺腺癌，而 LLM 把每次重复都计为支持错误诊断的新证据。在整个 TCGA 上，PathAgent 和 PathNavigate 分别对 50% 和 54% 的切片预测肺腺癌，而实际只有 5% 的切片带有该标签（第 4.2 节）。仅靠一个信念并不能解决这个问题：朴素贝叶斯同样把每次重复当作新证据，并自信地走向错误（第 4.4 节）。

为解决这两个局限，我们提出 BayesPath，一种免训练的 WSI 智能体，将病理学家的“扫描–观察–权衡–决策”过程表述为可靠性感知的贝叶斯推理（图 1(b)、图 2）。病理编码器首先对低倍视野打分，形成对候选的初始信念（**Scan**）。该信念选择每个下一个视图，由病理学 MLLM（即 **Observer**）进行描述（**Look**）。每条观察通过可靠性感知的似然，按贝叶斯法则更新信念（**Weigh**），再由信念决定何时作答（**Decide**）。该似然不需要标签；它只假设存在同一任务的未标注切片（医院档案中大量存在），用以在分类中学习答案偏差与混淆（第 4.1 节），而切片 VQA 仅使用来自该切片本身的有界证据。我们的贡献有三点：

- 我们提出 BayesPath，一种免训练的贝叶斯 WSI 智能体：它维护对候选的显式信念，用以融合证据并指导视图选择与停止，同时提供可解释的轨迹，展示每个视图如何改变信念。
- 我们开发了一种可靠性感知的似然：校正模型答案偏差，通过有界证据对相关观测打折，并通过无标签的混淆感知证据对系统性混淆建模。
- 在五个 MultiPathQA 任务上，BayesPath 在免训练智能体中取得最高平均准确率（58.6% 对 34.1%），并在切片分类上大幅领先。在相同观测下，贝叶斯更新平均优于 LLM 聚合，即使后者使用更大的 LLM。其信念也比朴素贝叶斯校准得更好，并且在更换更强编码器后仍保持领先。

## 2. 相关工作

### 2.1 多模态病理模型

视觉–语言编码器，如 PLIP [20] 和 CONCH [27]，将病理图像与文本对齐。病理学和生物医学 MLLM，包括 Quilt-LLaVA [34]、Patho-R1 [50] 和 LLaVA-Med [23]，能够自由描述图像并回答问题，但通常只能看到少量 patch 或低分辨率缩略图。为覆盖整张切片，SlideChat [10] 和 WSI-LLaVA [24] 将聚合后的 patch 特征输入 LLM，HistoSelect [19] 则先用训练过的选择器检索与问题相关的 patch。然而，这些模型均为单次前向作答，且不估计自身的可靠性。BayesPath 则将病理编码器和 MLLM 作为冻结的证据源，决定它们读取什么，并按可靠性对每个输出进行加权。

### 2.2 病理智能体

病理智能体通过迭代检查切片区域，超越单次分析。一些方法学习看哪里：AdaptivePath [8] 和 PathPilot [47] 从病理学家标注或阅片行为中学习视图选择，其他智能体则构建在任务训练模型之上 [18, 37, 43, 48]。在免训练智能体中，GIANT [4] 让通用 MLLM 在切片上导航；PathAgent [7] 检索与问题相关的区域，用病理学 MLLM 描述它们，并依赖 LLM 评估证据是否充分；PathNavigate [49] 先扫描异常区域，再搜索与问题相关的证据。它们都用 LLM 聚合观察，既没有对候选的信念，也没有对观察可靠性的建模。BayesPath 则用可靠性感知的似然更新贝叶斯信念，以指导视图选择与停止。

### 2.3 贝叶斯推理与来源可靠性

医学诊断长期被视为贝叶斯推理的一种形式。临床医生通过评估相互竞争的假设来完善鉴别诊断 [16]，贝叶斯法则通过概率更新将这一过程形式化 [22]，决策阈值决定证据何时足以采取行动 [29, 41]，正如选择性预测中的做法 [12, 17]。近期智能体同样维护显式信念，以指导后续提问或检查 [11, 46]，或在 LLM 作答前选择读取哪些区域 [45]；BayesPath 则根据每次观察更新后的信念来作答。LLM 在整合序列证据方面也表现不佳：它们会偏离贝叶斯后验，并过早进入平台期 [30]。

然而，贝叶斯推断的关键取决于其似然的可靠性。先前工作分别处理了三种不可靠来源。第一，语言模型存在与输入无关的答案偏好，无需标注数据即可校正 [32, 52, 53]。第二，将相关观测视为独立会导致证据被重复计算，而退火（tempered）贝叶斯更新通过降低每条观察的影响来缓解这一问题 [2]。第三，系统性诊断混淆可以在没有真实标签的情况下，利用多个来源之间的一致性来估计 [13]。WSI 智能体同时面临这三点：模型偏好某些答案，视图来自同一张切片，MLLM 会系统性地混淆诊断。BayesPath 将这些校正统一到一个可靠性感知的似然中。

## 3. 方法

BayesPath 通过维护候选答案上的概率分布，并在从切片收集证据时更新该分布，来回答关于全切片图像的诊断问题。受病理学家诊断推理的启发，它遵循四个阶段：**Scan**、**Look**、**Weigh** 和 **Decide**（图 2；伪代码见补充材料算法 S1，符号见补充材料 A.2 节）。

**问题设定。** 一个关于切片的问题 $x$ 带有 $K$ 个候选答案 $H=\{h_1,\dots,h_K\}$，其中一个是正确的。在切片分类中，一个任务的所有切片共享相同的候选，例如 TCGA 的 30 种癌症类型；在切片 VQA 中，每个问题有自己的候选。切片以缩略图 $v_0$、其组织网格的 $5\times$ 视野 $f\in F$，以及每个视野在 $20\times$ 下的 $4\times4$ 子视野提供（补充材料 A.3）。BayesPath 读取缩略图，然后最多再读取 $T$ 个视图 $v_t$，每个视图是由 Explorer（作用于信念的规则）选择的视野或子视野。它依赖三个冻结模型：一个病理视觉–语言编码器，对每个区域相对候选打分；一个病理 MLLM，即 Observer，为每个视图写出观察 $o_t$；以及一个文本重排器，即 Verifier，对每条观察支持每个候选的程度打分。

**信念。** BayesPath 不保留观察的文本记录，而是维护信念

$$b_t(k)=P(h_k\mid \text{scan},o_0,\dots,o_t),\tag{1}$$

即给定迄今所有证据时每个候选的概率，它扮演病理学家鉴别诊断的角色。Scan 形成信念（第 3.1 节），Look 用它选择下一个视图（第 3.2 节），Weigh 在每次观察后更新它（第 3.3 节），Decide 用它决定停止并作答（第 3.4 节）。

### 3.1 Scan：低倍下的初始信念

病理学家从低倍扫描切片开始。BayesPath 同样使用编码器，用其 logit 尺度 $\kappa$ [27] 对每个 $5\times$ 视野 $f$ 相对候选打分：

$$q^{\mathrm{enc}}(k\mid f)=\frac{\exp\bigl(\kappa\cos(e(f),e(h_k))\bigr)}{\sum_j \exp\bigl(\kappa\cos(e(f),e(h_j))\bigr)},\tag{2}$$

其中 $e(\cdot)$ 表示图像和文本嵌入。由于编码器无论图像如何都偏好某些答案，我们将每个分数除以 $\bar q^{\mathrm{enc}}_k$，即候选 $k$ 在任务另一半切片上的平均得分（交叉拟合，第 4.1 节），并在所有视野上取平均（补充材料 A.3）。初始信念为

$$b_{-1}(k)\propto \lambda^{\mathrm{scan}}_k=\frac{1}{|F|}\sum_{f\in F}\frac{q^{\mathrm{enc}}(k\mid f)}{\bar q^{\mathrm{enc}}_k}.\tag{3}$$

编码器与 Observer 在模型和输入上都不同，因此我们将其视为条件独立，并以上述 $b_{-1}$ 为先验（补充材料 A.2）。在切片 VQA 中，没有其他切片共享相同的候选，因此 $b_{-1}$ 为均匀分布。

### 3.2 Look：选择并描述下一个视图

病理学家先普查切片，然后在能够区分竞争诊断的区域上进行检验，必要时放大。Explorer 也有同样的两种模式——对新组织的普查和对某一候选相对其竞争者的检验——并在每个视图 $v_t$（$t\ge1$）之前，根据当前信念 $b=b_{t-1}$ 在两者之间选择。

**普查还是检验。** Explorer 以信念归一化熵为概率进行普查：

$$P(\text{survey})=\tilde H(b)=-\frac{1}{\log K}\sum_{k=1}^{K}b(k)\log b(k),\tag{4}$$

否则进行检验：当诊断尚开放（高熵）时主要普查，当信念收窄（低熵）时主要检验。普查读取一个随机的未读视野，因为开放的信念还不足以可靠地指导去看哪里，而且普查能够把覆盖范围扩展到 Scan 所偏好的组织之外。检验从信念中抽取一个候选 $h_k$，$k\sim b$，如 Thompson 采样 [40]：它不是总检验领先候选，而是按信念比例检验每个候选，因此早期错误的领先者仍可能被推翻。

**检验哪里。** 用于检验 $h_k$ 的好视野，是 $h_k$ 从其合理的竞争者中脱颖而出的视野，而不仅仅是与 $h_k$ 拟合的视野。集合 $D$ 包含 $h_k$ 及其竞争者，即信念总和至少为 $m$ 的最少顶部候选（至少两个）。Explorer 用编码器在 $D$ 内对 $h_k$ 的概率对每个视野打分，并选取最佳者：

$$\rho_k(v)=\frac{\exp\bigl(\kappa\cos(e(v),e(h_k))\bigr)}{\sum_{j\in D}\exp\bigl(\kappa\cos(e(v),e(h_j))\bigr)},\tag{5}$$

$$f^\star=\arg\max_{f\in O}\rho_k(f),$$

其中开放视野 $O$ 是仍有待读取视图的视野：若 $f^\star$ 尚未读取，Explorer 在 $5\times$ 下读取它；否则，它放大到 $f^\star$ 在 $20\times$ 下具有最高 $\rho_k$ 的未读子视野。

**描述。** Observer 接收视图、其坐标与放大倍率、问题以及候选，并写出观察 $o_t$。

### 3.3 Weigh：可靠性感知的似然

如果每条观察都被计为独立证据，那么模型的答案偏差、同一张切片的相关视图以及 Observer 的系统性错误，会使信念自信地落在错误答案上（第 4.4 节）。因此，BayesPath 先进行偏差校正，再使用两种证据形式之一：(a) 有界证据 $L^{\mathrm{bound}}$（式 (8)），它限制相关视图的证据（切片 VQA）；或 (b) 混淆感知证据 $L^{\mathrm{conf}}$（式 (10)），它同样有界，并建模 Observer 的系统性混淆——这些混淆可从具有相同候选的其他切片估计（切片分类）。

**偏差校正：从分数到证据。** 每个模型都有答案偏差：无论输入如何，它都偏好某些答案。如果一个模型在所有切片的一半上都说“肺腺癌”，不论其诊断是什么，那么在这个切片上再次说“肺腺癌”只是弱证据。我们将分数视为模型隐式先验 $\bar q$ 下的后验（补充材料 A.2）。根据贝叶斯法则，除以此先验得到似然比 [3]：

$$\lambda_k(o)=\frac{q(k\mid o)}{\bar q_k},\tag{6}$$

因此 $\lambda_k(o)>1$ 表示观察 $o$ 支持 $h_k$ 的程度超过典型观察。我们无需标签，以模型在具有相同候选的其他切片上的平均得分估计 $\bar q$（交叉拟合，第 4.1 节），这是标准的无标签偏差校正 [32, 52]。在切片 VQA 中，没有其他切片共享候选，因此 $\bar q$ 为均匀分布。

**对观察打分。** 观察是自由文本，可能命名一个候选、多个候选或不命名任何候选；它所描述的特征也可能支持它未命名的候选。因此，Verifier（一个文本重排器 [51]）对每条观察针对每个候选打分。对于每个候选 $h_k$，它读取问题、观察和 $h_k$，并返回回答“是”的概率 $p_{\mathrm{yes}}(o_t,h_k)$（补充材料 A.5）。我们在候选上归一化，并用式 (6) 去除 Verifier 的答案偏差：

$$q(k\mid o_t)=\frac{p_{\mathrm{yes}}(o_t,h_k)}{\sum_{j=1}^{K}p_{\mathrm{yes}}(o_t,h_j)},\qquad \lambda^t_k=\frac{q(k\mid o_t)}{\bar q_k}.\tag{7}$$

**(a) 相关视图的有界证据。** 同一张切片的视图显示同一块组织，并由同一个 Observer 描述，因此彼此相关 [36]。像朴素贝叶斯那样将它们的比率相乘（$L^{\mathrm{NB}}_{tk}=\prod_{s\le t}\lambda^s_k$），会把同一个发现重复计数多次，而一次重复错误会让信念自信地出错（第 4.4 节）。如同 WSI 的多实例学习（MIL）[21, 26, 44]，我们将切片视为一个视图袋：其 $T+1$ 个视图中的每一个都有 $1/(T+1)$ 的先验概率承载切片的证据，未读视图不携带证据（$\lambda=1$），这是我们的多实例假设（补充材料 A.2）。对视图取平均得到

$$L^{\mathrm{bound}}_{tk}=1+\frac{1}{T+1}\sum_{s=0}^{t}\bigl(\lambda^s_k-1\bigr),\tag{8}$$

（推导见补充材料 A.6）。它对排列不变，因为视图顺序无关；它也是有界的：任何视图集合对 $h_k$ 的支持都不会超过其最有支持力的单个视图，因此相似视图至多计数一次。

**(b) 系统性混淆的混淆感知证据。** 偏差校正会折减每张切片上被命名的答案，但 Observer 还会将特定诊断彼此混淆。为了计入这些混淆，BayesPath 将每个视图归约为一次投票，即它最支持的候选 $c_t=\arg\max_k\lambda^t_k$，并用混淆矩阵 $B$ 描述这些投票，其中 $B_{kj}=P(c=j\mid h_k)$ 是真实答案为 $h_k$ 的切片的一个视图投票给 $h_j$ 的概率。

**无标签估计混淆。** 众包领域根据标注者之间的一致程度来估计其错误率 [13]。我们以同样方式估计 $B$，对任务中共享候选的未标注切片 $i$ 运行期望–最大化（EM）算法 [14]（交叉拟合，第 4.1 节）。令 $F_{ij}$ 为切片 $i$ 的视图中投票给 $j$ 的比例，$W_{ik}$ 为切片 $i$ 的答案为 $h_k$ 的估计概率（从不被观测）。从初始信念 $W_{ik}=b^{(i)}_{-1}(k)$ 开始，EM 交替进行：

$$\text{E: } W_{ik}\propto b^{(i)}_{-1}(k)\exp\Bigl(\sum_j F_{ij}\log B_{kj}\Bigr),\qquad \text{M: } B_{kj}\propto \frac{1}{K}+\sum_i W_{ik}F_{ij}.\tag{9}$$

E 步根据投票和当前混淆估计每张切片的答案；M 步根据这些估计加权的投票重新估计 $B$ 的每一行，并在每行上加入均匀分布的一个伪计数（推导见补充材料 A.7）。

**利用混淆。** $B$ 给出了每个答案下每次投票的似然：$h_k$ 切片的一个视图以概率 $B_{kc}$ 投票给 $c$。因此，一次投票对其下可能出现的每个答案都是证据，而不仅是对它命名的答案。例如，卵巢切片的视图有 41% 的时间投票给“肺”，子宫切片有 14%（图 2(b)），因此一次“肺”投票反而支持卵巢。若一次投票在所有答案下等可能，它不携带证据。与 (a) 一样，同一张切片的投票彼此相关，合起来应当只算作一次观察，因此每次投票的似然以 $1/(T+1)$ 次幂进入：

$$L^{\mathrm{conf}}_{tk}=\prod_{s=0}^{t}B_{kc_s}^{1/(T+1)}.\tag{10}$$

与式 (8) 一样，该证据对排列不变且有界，未读视图不添加任何东西（补充材料 A.6）。它是退火贝叶斯更新 [2]，其指数由视图预算设定，因此无需调参。

**序列贝叶斯更新。** 贝叶斯法则将初始信念与迄今视图的证据 $L_{tk}$（式 (8) 或式 (10)）结合：$b_t(k)\propto b_{-1}(k)L_{tk}$。Look 和 Decide 在每次视图之后使用信念，因此我们从上一信念更新：$b_{t-1}(k)\propto b_{-1}(k)L_{t-1,k}$。两者之比消去了 $b_{-1}$：

$$b_t(k)\propto b_{t-1}(k)\frac{L_{tk}}{L_{t-1,k}},\qquad L_{-1,k}=1.\tag{11}$$

因此每个新视图按它增加的证据 $L_{tk}/L_{t-1,k}$ 对每个候选 $h_k$ 加权：比竞争者获得更多支持的候选信念上升，其余下降。在切片分类中，$B$ 从其他切片估计，$L_{tk}=L^{\mathrm{conf}}_{tk}$；在切片 VQA 中，$L_{tk}=L^{\mathrm{bound}}_{tk}$；式 (11) 在多实例假设下是精确的贝叶斯法则（推导见补充材料 A.6）。

### 3.4 Decide：何时作答

病理学家一旦诊断明确便下结论。类似地，BayesPath 在 Scan 之后以及每个视图之后检查信念。如同序列假设检验 [41]，它在最高候选的信念达到 $\tau$ 的第一个步骤 $t^\star$ 停止，或在读取 $T$ 个视图后停止，并回答概率最大的候选：

$$t^\star=\min\{t\ge -1:\max_k b_t(k)\ge\tau\ \text{或}\ t=T\},\qquad \hat y=\arg\max_k b_{t^\star}(k).\tag{12}$$

每个答案都附带一条证据轨迹：读取的每个视图、其放大倍率和观察，以及它如何改变信念；这展示了是哪些视图决定了答案。

## 4. 实验

### 4.1 实验设置

**数据集与指标。** 我们在五个公开的 MultiPathQA 任务 [4] 上评估 BayesPath（细节见补充材料 B.1）。其中三个涉及切片分类：TCGA [42]，对 30 种癌症类型分类；GTEx [6]，从正常组织中识别 20 种器官；以及 PANDA [5]，将前列腺癌分级为良性或 ISUP 1–5 级。其余两个是四选一切片 VQA 任务：ExpertVQA [4]，包含病理学家针对 TCGA 切片编写的问题；以及 SlideBench，来自 SlideBench-VQA（TCGA）[10]。我们报告分类的平衡准确率（BACC）和切片 VQA 的准确率（ACC），取三个随机种子的平均，并使用期望校准误差（ECE）和风险–覆盖率曲线下面积（AURC）[17] 评估校准与选择性预测；二者越低越好。

**基线。** 我们将 BayesPath 与四组方法比较：通用 MLLM 和医学 MLLM（二者都基于切片缩略图作答）、监督式 WSI 模型，以及免训练 WSI 智能体 GIANT [4]、PathAgent [7] 和 PathNavigate [49]（细节见补充材料 B.2）。

**实现。** 为确保公平比较，所有智能体使用冻结模型：BayesPath 使用 CONCH [27] 作为编码器，Patho-R1-7B [50] 作为 Observer，Qwen3-Reranker-4B [51] 作为 Verifier；PathAgent 和 PathNavigate 使用相同的编码器和 Observer，并使用 LLM Qwen3-4B（与 Verifier 大小和家族相同）来融合观察；GIANT 使用 Patho-R1-7B。第 4.5 节在三个使用编码器的智能体中，将 CONCH 替换为更强的 CONCH-Z [35]。我们对所有五个任务设置 $T=25$、$m=0.95$、$\tau=0.95$（$\tau$ 的分析见补充材料 B.3）。答案偏差 $\bar q$ 和混淆矩阵 $B$ 通过交叉拟合从未标注切片估计：任务切片的每一半都用另一半的统计量评估，因此没有切片参与自身的预测（补充材料 B.5）。

### 4.2 与现有方法的比较

**总体结果。** 如表 1 所示，BayesPath 取得最高平均准确率 58.6%，比最强的免训练竞争智能体 PathAgent 高 24.5 个百分点。平均而言最好的 MLLM 是 Qwen3.8-27B，仍落后 30.1 个百分点，因为缩略图丢失了区分候选所需的细胞细节。PathAgent 和 PathNavigate 使用与 BayesPath 相同的编码器和 Observer，因此增益来自 BayesPath 的推理方式：主要来自可靠性感知的贝叶斯聚合（第 4.3、4.4 节），而信念引导的视图在全部五个任务上都带来增益（表 2）。

**表 1. 五个 MultiPathQA 任务上的零样本比较（%）。** BACC：平衡准确率（各类别准确率的平均）；ACC：准确率。$K$：候选数。最优加粗，次优下划线；$^\ast$ 表示在域内（TCGA）数据上训练，仅供参考。三次运行的均值 ± 标准差。

| 类别 | 方法 | 骨干模型 | 切片分类（BACC）TCGA $K=30$ | GTEx $K=20$ | PANDA $K=6$ | 切片 VQA（ACC）ExpertVQA $K=4$ | SlideBench $K=4$ | 平均 |
|---|---|---|---:|---:|---:|---:|---:|---:|
| 通用 MLLM（输入：缩略图） | Pixtral-12B [1] | Mistral-NeMo-12B | 5.1±1.2 | 11.0±3.7 | 15.0±2.3 | 35.2±2.1 | 45.5±1.9 | 22.4±2.0 |
| | Gemma-3-27B [39] | – | 7.6±0.4 | 16.8±1.8 | 17.5±0.8 | 37.2±2.5 | 30.5±3.2 | 21.9±0.0 |
| | Qwen3.8-27B [31] | – | 8.3±3.6 | 29.0±4.5 | 18.2±1.7 | 41.7±1.6 | 45.5±0.6 | 28.5±0.5 |
| 医学 MLLM（输入：缩略图） | LLaVA-Med-7B [23] | Mistral-7B | 2.9±0.4 | 6.9±1.9 | 10.2±1.3 | 29.7±1.4 | 31.8±0.3 | 16.3±0.6 |
| | Quilt-LLaVA-7B [34] | LLaVA-1.5-7B | 3.1±1.3 | 9.3±0.4 | 14.2±1.9 | 43.0±1.6 | 42.0±3.1 | 22.3±1.6 |
| | MedGemma-27B [33] | Gemma-3-27B | 5.1±1.5 | 7.9±0.6 | 15.5±3.5 | 35.2±3.6 | 45.9±0.3 | 21.9±1.5 |
| | Patho-R1-7B [50] | Qwen2.5-VL-7B | 4.0±0.2 | 36.2±2.4 | 15.1±6.4 | 39.8±5.5 | 41.3±1.3 | 27.3±2.4 |
| 监督式 WSI 模型（输入：切片） | WSI-VQA [9] | ResNet-50 | 3.9±0.0 | 5.0±0.0 | 21.4±0.0 | 25.0±0.0 | 18.8±0.0 | 14.8±0.0 |
| | SlideChat [10] | CONCH + Qwen2.5-7B | 1.9±0.4 | 5.1±0.2 | 17.1±2.2 | 35.4±4.0 | 66.3±2.1$^\ast$ | 25.2±1.0 |
| | WSI-LLaVA [24] | GigaPath + Vicuna-7B | 10.1±0.8 | 16.4±0.8 | 15.3±0.9 | 38.8±1.2 | 60.1±2.6$^\ast$ | 28.1±0.5 |
| 免训练 WSI 智能体（输入：切片） | GIANT [4] | Patho-R1-7B | 3.7±0.4 | 10.0±2.5 | 16.3±1.6 | 37.8±6.6 | 51.3±3.0 | 23.8±2.1 |
| | PathAgent [7] | CONCH + Patho-R1-7B + Qwen3-4B | 14.5±1.0 | 45.0±3.3 | 20.2±0.9 | 38.5±3.2 | 52.3±0.9 | 34.1±1.5 |
| | PathNavigate [49] | CONCH + Patho-R1-7B + Qwen3-4B | 6.2±1.1 | 33.3±2.8 | 17.2±1.1 | 46.9±0.8 | 57.5±0.6 | 32.2±0.4 |
| | **BayesPath（本文）** | CONCH + Patho-R1-7B + Qwen3-4B | **75.3±0.7** | **83.4±0.9** | **28.2±0.2** | **47.7±4.3** | **58.4±0.9** | **58.6±0.9** |

**表 2. BayesPath 消融（%）。** Combine：结合 Scan 与观察的规则。BC：偏差校正（仅 BC 时，贝叶斯法则即朴素贝叶斯）。BE：有界证据。CE：混淆感知证据。BV：信念引导视图（否则为问题相似度视图）。$^\dagger$ 与 BayesPath 相同，即切片 VQA 上使用 BE。

| Combine | BC | BE | CE | BV | TCGA | GTEx | PANDA | ExpertVQA | SlideBench | 平均 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Qwen3-4B | | | | | 24.8 | 55.1 | 21.5 | 43.8 | 55.7 | 40.2 |
| Qwen3.8-27B | | | | | 36.8 | 68.0 | 22.1 | 48.7 | 55.8 | 46.3 |
| Bayes 法则 | ✓ | | | | 36.0 | 65.9 | 21.9 | 44.3 | 54.7 | 44.6 |
| Bayes 法则 | ✓ | ✓ | | | 73.0 | 79.8 | 26.2 | 47.7$^\dagger$ | 58.4$^\dagger$ | 57.0 |
| Bayes 法则 | ✓ | ✓ | ✓ | | 74.2 | 83.1 | 27.3 | 43.5 | 57.9 | 57.2 |
| BayesPath | ✓ | ✓ | ✓ | ✓ | 75.3 | 83.4 | 28.2 | 47.7 | 58.4 | 58.6 |

**切片分类上的增益最大。** 在 TCGA 上，BayesPath 在 30 种癌症类型上达到 75.3% 平衡准确率，而最强的竞争智能体 PathAgent 为 14.5%。在 GTEx 上，它在 20 种器官上达到 83.4%，对手为 45.0%（与两个对手相比 McNemar $p<10^{-10}$；补充材料 C.1）。在切片分类中，所有切片共享相同问题，因此 Observer 的系统性错误会在视图和切片之间反复出现。现有智能体把每次重复计为新证据，因此一次误读便占据主导：PathAgent 和 PathNavigate 对 50% 和 54% 的 TCGA 切片预测肺腺癌，而该类别仅占 5%（补充材料 C.2）。BayesPath 则折减这些重复并建模混淆（第 4.4 节），因此在 30 种癌症类型中的 29 种和 20 种器官中的 18 种上达到或超过两个智能体（补充材料图 S2）。BayesPath 还在 PANDA 的六个等级上领先最强竞争智能体 8.0 个百分点，并在两个切片 VQA 任务上取得最高零样本准确率——在这些任务中仅适用有界证据。

**图 3. BayesPath 与 LLM 推理及朴素贝叶斯的比较。** (a) BayesPath 在每种候选数量下都领先。(b) PathAgent 停止过早：在同样多的问题上，它的第一轮答案（灰色）不如 BayesPath 最有信心的答案（蓝色）准确。(c) 按置信度排序，BayesPath 的最自信答案是所有方法中最准确的。(d) 朴素贝叶斯变得过度自信；BayesPath 保持校准。

**表 3. 在 BayesPath 的证据下信任信念；↓ 越低越好。** LLM 聚合不保留信念，因此没有 ECE。

| 指标 | 规则 | 切片分类 TCGA | GTEx | PANDA | 切片 VQA ExpertVQA | SlideBench |
|---|---|---|---:|---:|---:|---:|
| ECE ↓ | 朴素贝叶斯 | 0.527 | 0.331 | 0.671 | 0.545 | 0.436 |
| | BayesPath | **0.103** | **0.066** | **0.127** | **0.116** | **0.088** |
| AURC ↓ | LLM 聚合 | 0.488 | 0.179 | 0.756 | 0.399 | 0.268 |
| | 朴素贝叶斯 | 0.329 | 0.186 | 0.772 | 0.463 | 0.367 |
| | BayesPath | **0.110** | **0.084** | **0.728** | **0.376** | **0.267** |

### 4.3 信念的作用

**信念融合证据。** 现有智能体用 LLM 融合观察，BayesPath 用贝叶斯法则。为在相同证据上比较两种规则，让 LLM 基于 BayesPath 自己的 Scan 和观察作答（表 2）。使用与 Verifier 同样大的 Qwen3-4B 时，BayesPath 在全部五个任务上领先，平均 18.4 个百分点，从 SlideBench 的 2.7 到 TCGA 的 50.5——在 TCGA 上相同的误读在视图和切片间反复出现。在单张切片内，LLM 把重复误读当作相互印证；逐张切片阅读时，它看不到跨切片的答案偏差。BayesPath 对两者都做了校正（第 4.4 节）。一个约 7 倍大的 LLM 也不能缩小差距：Qwen3.8-27B 平均仍落后 12.3 个百分点；即使提示它维护信念并折减重复，仍落后 10.4（补充材料 D.2）。减少候选也不能消除差距：在四个候选时，BayesPath 在 TCGA 上仍领先 Qwen3-4B 27.3 个百分点，在 GTEx 上领先 17.3，且其领先随候选增多而扩大（图 3(a)；补充材料 D.3）。与 LLM 不同，贝叶斯法则对顺序不变：反转视图顺序会改变 Qwen3-4B 的 21–33% 答案、Qwen3.8-27B 的 7–26%，但不会改变 BayesPath 的任何答案（补充材料 D.4）。

**信念知道证据何时充分。** PathAgent 没有信念：每轮之后，其 LLM 判断是否停止，可能把重复错误当成一致证据，因此过早停止。在 TCGA 上，它在 68% 的问题上第一轮后停止，而这些答案仅 25.1% 正确，仅略高于其 23.1% 的总体准确率。在 BayesPath 最有信心的 68% 问题上，其答案 83.3% 正确，并且它在全部五个任务上都领先这一比较（图 3(b)）。它还展示了应信任哪些答案：在 TCGA 和 GTEx 上，BayesPath 最自信的答案最准确（图 3(c)）；在 TCGA 上，其前 40% 自信答案有 96.2% 正确，而朴素贝叶斯和 LLM 聚合分别为 71.6% 和 49.8%。

**信念选择看哪里。** 除融合证据外，信念还选择下一个读取的区域。用问题相似度视图替换这些信念引导的视图（如现有智能体那样），会降低全部五个任务的准确率，平均降低 1.4 个百分点，ExpertVQA 上降低 4.2（表 2）。在 $20\times$ 下，信念引导视图指向真实答案的频率高于问题相似度视图：TCGA 上 40.4% vs. 23.8%，GTEx 上 47.5% vs. 39.6%，ExpertVQA 上 35.1% vs. 32.2%，SlideBench 上 59.9% vs. 50.5%（补充材料 D.5）。

### 4.4 可靠性感知的似然

信念的可靠程度取决于其证据。即使是朴素贝叶斯这一最简单的信念，平均也超过 Qwen3-4B 聚合（表 2）。但信念会继承视图的错误，这些错误有三种形式。第一，Verifier 无视图像而偏好某些答案。第二，Observer 重复误读：每个任务 80–95% 的切片上，至少三个视图支持同一个错误答案；在 TCGA 上，44% 的视图支持肺腺癌，而该标签仅占切片的 5%（补充材料 E.1）。第三，某些误读是系统性的，例如将卵巢读成肺。朴素贝叶斯只修正第一种。

似然的每一部分修正一种错误。偏差校正去除 Verifier 的答案偏差，使其分数的原始乘积在 TCGA 上提高 15.1 个百分点、GTEx 上提高 11.3（补充材料 E.2）。有界证据（式 (8)）限制重复误读最多能增加多少，并在朴素贝叶斯之上带来最大增益：从 ExpertVQA 的 3.4 个百分点到 TCGA 的 37.0（表 2）。混淆矩阵将系统性误读转化为证据，在分类上增加 2.0–3.6 个百分点；当没有任何视图命名真实答案时，它把 TCGA、GTEx 和 PANDA 上的准确率分别从 23% 提高到 39%、17% 提高到 45%、14% 提高到 32%（补充材料 E.4）。该矩阵虽为无标签估计，却与留出切片的真实混淆相关（TCGA 上 Pearson $r=0.78$，GTEx 上 0.75）。

有界证据还让置信度可信。朴素贝叶斯将视图的似然比相乘，因此每次重复错误都会被再次计数：其平均置信度达到 89–99%，且在 TCGA 和 GTEx 上其 ECE 随视图增多而增长（图 3(d)）。将一个视图复制 16 份，会改变其分类答案的 31–59%、Qwen3-4B 的 9–27%，但只改变 BayesPath 的 6–9%（补充材料 E.5）。该界减少了这种过度自信，同时没有让 BayesPath 变得欠自信：同时惩罚两者的 ECE 从 0.33–0.67 降至 0.07–0.13（补充材料 E.6）。其置信度也更好地对答案排序：奖励优先排对正确答案的 AURC 相比朴素贝叶斯下降 0.044–0.219（表 3）。在 ExpertVQA 和 SlideBench 上，AURC 分别下降 0.087 和 0.100（bootstrap 显著；补充材料 C.1）。

### 4.5 与病理基础模型的结合

BayesPath 的增益来自其推理方式，因此在不训练的情况下更换模型也能保持。当 PathAgent、PathNavigate 和 BayesPath 使用更强的 CONCH-Z [35] 作为编码器时，BayesPath 平均仍领先，且在分类上优势更大（表 4）。另外两个 Observer（Quilt-LLaVA [34] 和 PathGen-LLaVA [38]）也是如此：BayesPath 在 TCGA 上至少达到 71.5%，而两个智能体至多 13.0%（补充材料 F.2）。

**表 4. 更强的编码器：三个智能体均使用 CONCH-Z。** 三次种子的均值（%）；标准差见补充材料表 S23。

| 方法 | TCGA | GTEx | PANDA | ExpertVQA | SlideBench |
|---|---:|---:|---:|---:|---:|
| PathAgent | 15.7 | 43.4 | 22.1 | 41.9 | 54.5 |
| PathNavigate | 6.3 | 30.8 | 18.8 | 47.1 | 58.0 |
| BayesPath | 78.7 | 86.4 | 25.7 | 48.2 | 58.9 |

### 4.6 定性评估

在图 4 的两个案例中，PathAgent 和 PathNavigate 都按 MLLM 的误读作答，而 BayesPath 按可靠性权衡每个视图（更多见补充材料 G）。(a) 有界证据：四个被误读为腺癌的视图几乎不降低鳞状细胞癌的信念，而 20 个鳞状细胞癌视图将其从 0.25 提高到 0.75。(b) 混淆感知证据：Scan 更支持子宫癌肉瘤而非真实的卵巢浆液性癌，且有三个视图被读成肺腺癌。由于 BayesPath 学到了“卵巢浆液性癌常被如此误读”，这些视图在第 2 个视图时将其提升到 Scan 选择之上，达到 0.60。

**图 4. BayesPath 的证据轨迹。** PathAgent 和 PathNavigate 信任每条 MLLM 读数，并按误读作答。上图，有界证据：被误读为腺癌的视图几乎不降低鳞状细胞癌，而 20 个鳞状细胞癌视图将其提高（0.25→0.75）。下图，混淆感知证据：无标签混淆使被误读为肺腺癌的视图反而提高卵巢浆液性癌（0.43→0.60）。

**图中文字（图 4）**：

- 上部（切片 VQA · ExpertVQA）：问题“识别主要的肿瘤细胞类型。”真实答案：鳞状细胞癌。初始信念：鳞状细胞癌、腺癌、神经内分泌癌、小细胞癌各 0.25。视野 5（5×）：“黏附性细胞巢……细胞间桥” → 信念上升（▲）；视野 14（5×）：“不规则、拥挤的腺体” → 信念下降（▼）；视野 19（5×）：“角化与细胞间桥” → 信念上升；视野 23（20×）：“腺样结构和黏蛋白” → 信念下降。最终信念：鳞状细胞癌 0.75，腺癌 0.16。BayesPath 回答“鳞状细胞癌 ✓”；PathAgent、PathNavigate 回答“腺癌 ✗”。
- 下部（切片分类 · TCGA）：问题“这张组织病理学图像的原发诊断是什么？”真实答案：卵巢浆液性癌。初始信念：卵巢浆液性 0.43、子宫癌肉瘤 0.46、宫颈癌 0.06、+27 种其他类型。读取视图 1（5×）、8（5×）、13（20×）、23（5×）。“肺腺癌……促纤维增生性间质” ▲；“肺腺癌……核异型” ▲；“GIST……梭形细胞形态” ▼；“肺腺癌……贴壁样生长” ▲。最终信念 0.60 → BayesPath 回答“卵巢浆液性癌 ✓”；PathAgent、PathNavigate 回答“肺腺癌 ✗”。

## 5. 结论

我们提出了 BayesPath，一种免训练的 WSI 智能体，将病理学家的“扫描–观察–权衡–决策”过程表述为可靠性感知的贝叶斯推理。其显式信念由从无标签切片学习到的似然更新，负责融合证据并指导视图选择与停止。在五个任务上，BayesPath 在免训练智能体中平均准确率最高，平均优于 LLM 聚合，且校准更好。这些发现表明，显式信念和可靠性感知似然对于准确、校准良好且可解释的诊断具有价值。

**致谢。** 本研究/项目得到新加坡国家研究基金会“国家大语言模型资助计划”（National Large Language Models Funding Initiative，AISG Award No: AISG-NMLP-2024-004）支持。本文中表达的任何观点、发现、结论或建议均属于作者，不代表新加坡国家研究基金会的观点。

**LLM 使用声明。** LLM 和 MLLM 是本文所研究方法和基线的组成部分，详见第 3、4 节。此外，使用了一个基于 LLM 的编程助手（Anthropic 的 Claude Code）协助文献检索、分析、数学推导、制作图表以及起草和编辑稿件（包括语法）。作者设计了研究、验证了所有结果，并对论文内容承担全部责任。

## 参考文献

[1] Pravesh Agrawal, Szymon Antoniak, Emma Bou Hanna, Baptiste Bout, Devendra Chaplot, Jessica Chudnovsky, Diogo Costa, Baudouin De Monicault, Saurabh Garg, Theophile Gervet, et al. **Pixtral 12b（Pixtral 12b）**. arXiv preprint arXiv:2410.07073, 2024. 6

[2] Pier Giovanni Bissiri, Chris C Holmes, and Stephen G Walker. **A general framework for updating belief distributions（更新信念分布的一般框架）**. Journal of the Royal Statistical Society Series B: Statistical Methodology, 78(5):1103–1130, 2016. 3, 5, 15

[3] Herve A Bourlard and Nelson Morgan. **Connectionist speech recognition: a hybrid approach（连接主义语音识别：一种混合方法）**. Springer Science & Business Media, 2012. 4

[4] Thomas A Buckley, Kian R Weihrauch, Katherine Latham, Andrew Z Zhou, Padmini A Manrai, and Arjun K Manrai. **Navigating gigapixel pathology images with large multimodal models（用大型多模态模型导航十亿像素病理图像）**. arXiv preprint arXiv:2511.19652, 2025. 2, 5, 6, 16, 17

[5] Wouter Bulten, Kimmo Kartasalo, Po-Hsuan Cameron Chen, Peter Ström, Hans Pinckaers, Kunal Nagpal, Yuannan Cai, David F Steiner, Hester Van Boven, Robert Vink, et al. **Artificial intelligence for diagnosis and gleason grading of prostate cancer: the panda challenge（人工智能用于前列腺癌诊断与 Gleason 分级：PANDA 挑战赛）**. Nature medicine, 28(1):154–163, 2022. 6, 16

[6] Latarsha J Carithers, Kristin Ardlie, Mary Barcus, Philip A Branton, Angela Britton, Stephen A Buia, Carolyn C Compton, David S DeLuca, Joanne Peter-Demchok, Ellen T Gelfand, et al. **A novel approach to high-quality postmortem tissue procurement: the gtex project（一种高质量死后组织采集的新方法：GTEx 项目）**. Biopreservation and biobanking, 13(5):311–319, 2015. 6, 16

[7] Jingyun Chen, Linghan Cai, Zhikang Wang, Yi Huang, Songhan Jiang, Shenjin Huang, Hongpeng Wang, and Yongbing Zhang. **Toward interpretable analysis of whole-slide pathology images via large language model-based agentic reasoning（通过基于大语言模型的智能体推理走向可解释的全切片病理图像分析）**. In European Conference on Computer Vision, pages 482–499. Springer, 2026. 2, 6, 12, 14, 17

[8] Jingyun Chen, Fengchun Liu, Linghan Cai, Songhan Jiang, Shenjin Huang, Hongpeng Wang, Lequan Yu, and Yongbing Zhang. **Agentic visual reasoning in whole-slide pathology images via active perception（通过主动感知的智能体视觉推理在全切片病理图像中）**. arXiv preprint arXiv:2608.08648, 2026. 2

[9] Pingyi Chen, Chenglu Zhu, Sunyi Zheng, Honglin Li, and Lin Yang. **Wsi-vqa: Interpreting whole slide images by generative visual question answering（WSI-VQA：通过生成式视觉问答解读全切片图像）**. In European Conference on Computer Vision, pages 401–417. Springer, 2024. 6, 16

[10] Ying Chen, Guoan Wang, Yuanfeng Ji, Yanjun Li, Jin Ye, Tianbin Li, Ming Hu, Rongshan Yu, Yu Qiao, and Junjun He. **Slidechat: A large vision-language assistant for whole-slide pathology image understanding（SlideChat：面向全切片病理图像理解的大型视觉–语言助手）**. In Proceedings of the Computer Vision and Pattern Recognition Conference, pages 5134–5143, 2025. 2, 6, 16

[11] Deepro Choudhury, Sinead Williamson, Adam Golinski, Ning Miao, Freddie Bickford Smith, Michael Kirchhof, Yizhe Zhang, and Tom Rainforth. **Bed-llm: Intelligent information gathering with llms and bayesian experimental design（BED-LLM：用 LLM 与贝叶斯实验设计进行智能信息收集）**. In International Conference on Learning Representations, pages 84375–84405, 2026. 3

[12] Chao Chow. **On optimum recognition error and reject tradeoff（论最优识别错误与拒识之间的权衡）**. IEEE Transactions on information theory, 16(1):41–46, 1970. 3

[13] Alexander Philip Dawid and Allan M Skene. **Maximum likelihood estimation of observer error-rates using the em algorithm（使用 EM 算法对观察者错误率进行最大似然估计）**. Journal of the Royal Statistical Society: Series C (Applied Statistics), 28(1):20–28, 1979. 3, 5, 15

[14] Arthur P Dempster, Nan M Laird, and Donald B Rubin. **Maximum likelihood from incomplete data via the em algorithm（通过 EM 算法从不完整数据中进行最大似然估计）**. Journal of the royal statistical society: series B (methodological), 39(1):1–22, 1977. 5, 15

[15] Tong Ding, Sophia J Wagner, Andrew H Song, Richard J Chen, Ming Y Lu, Andrew Zhang, Anurag J Vaidya, Guillaume Jaume, Muhammad Shaban, Ahrong Kim, et al. **A multimodal whole-slide foundation model for pathology（一种用于病理学的多模态全切片基础模型）**. Nature medicine, 31(11):3749–3761, 2025. 2

[16] Arthur S Elstein, Lee S Shulman, and Sarah A Sprafka. **Medical problem solving: An analysis of clinical reasoning（医学问题解决：临床推理分析）**. Harvard University Press, 1978. 2, 3

[17] Yonatan Geifman and Ran El-Yaniv. **Selective classification for deep neural networks（深度神经网络的选择性分类）**. Advances in neural information processing systems, 30, 2017. 3, 6

[18] Fatemeh Ghezloo, Mehmet Saygin Seyfioglu, Rustin Soraki, Wisdom O Ikezogwo, Beibin Li, Tejoram Vivekanandan, Joann G Elmore, Ranjay Krishna, and Linda Shapiro. **Pathfinder: A multi-modal multi-agent system for medical diagnostic decision-making applied to histopathology（Pathfinder：应用于组织病理学的医学诊断决策多模态多智能体系统）**. In Proceedings of the IEEE/CVF International Conference on Computer Vision, pages 23431–23441, 2025. 2

[19] Wentao Huang, Weimin Lyu, Peiliang Lou, Qingqiao Hu, Xiaoling Hu, Shahira Abousamra, Wenchao Han, Ruifeng Guo, Jiawei Zhou, Chao Chen, et al. **Act like a pathologist: Tissue-aware whole slide image reasoning（像病理学家一样行动：组织感知的全切片图像推理）**. arXiv preprint arXiv:2603.00667, 2026. 2

[20] Zhi Huang, Federico Bianchi, Mert Yuksekgonul, Thomas J Montine, and James Zou. **A visual–language foundation model for pathology image analysis using medical twitter（利用医学 Twitter 的病理图像分析视觉–语言基础模型）**. Nature medicine, 29(9):2307–2316, 2023. 2

[21] Maximilian Ilse, Jakub Tomczak, and Max Welling. **Attention-based deep multiple instance learning（基于注意力的深度多实例学习）**. In International conference on machine learning, pages 2127–2136. Pmlr, 2018. 2, 5, 12

[22] Robert S Ledley and Lee B Lusted. **Reasoning foundations of medical diagnosis: symbolic logic, probability, and value theory aid our understanding of how physicians reason（医学诊断的推理基础：符号逻辑、概率与价值理论有助于理解医生如何推理）**. Science, 130(3366):9–21, 1959. 2, 3, 12

[23] Chunyuan Li, Cliff Wong, Sheng Zhang, Naoto Usuyama, Haotian Liu, Jianwei Yang, Tristan Naumann, Hoifung Poon, and Jianfeng Gao. **Llava-med: Training a large language-and-vision assistant for biomedicine in one day（LLaVA-Med：一天内训练面向生物医学的大型语言–视觉助手）**. Advances in neural information processing systems, 36:28541–28564, 2023. 2, 6

[24] Yuci Liang, Xinheng Lyu, Wenting Chen, Meidan Ding, Jipeng Zhang, Xiangjian He, Song Wu, Xiaohan Xing, Sen Yang, Xiyue Wang, et al. **Wsi-llava: A multimodal large language model for whole slide image（WSI-LLaVA：面向全切片图像的多模态大语言模型）**. In Proceedings of the IEEE/CVF International Conference on Computer Vision, pages 22718–22727, 2025. 2, 6, 16

[25] Dankai Liao, Tianyi Zhang, Yufeng Wu, Xinyue Zhang, Qiaochu Xue, Zeyu Liu, Dachun Zhao, Linghan Cai, and Yueming Jin. **Evipathbench: Benchmarking evidence acquisition and reasoning in vision-language models for whole-slide pathology（EviPathBench：全切片病理视觉–语言模型中证据获取与推理的基准）**. arXiv preprint arXiv:2607.19261, 2026. 2

[26] Ming Y Lu, Drew FK Williamson, Tiffany Y Chen, Richard J Chen, Matteo Barbieri, and Faisal Mahmood. **Data-efficient and weakly supervised computational pathology on whole-slide images（全切片图像上数据高效且弱监督的计算病理学）**. Nature biomedical engineering, 5(6):555–570, 2021. 2, 5, 12

[27] Ming Y Lu, Bowen Chen, Drew FK Williamson, Richard J Chen, Ivy Liang, Tong Ding, Guillaume Jaume, Igor Odintsov, Long Phi Le, Georg Gerber, et al. **A visual-language foundation model for computational pathology（计算病理学的视觉–语言基础模型）**. Nature medicine, 30(3):863–874, 2024. 2, 4, 6

[28] Ezgi Mercan, Linda G Shapiro, Tad T Brunyé, Donald L Weaver, and Joann G Elmore. **Characterizing diagnostic search patterns in digital breast pathology: scanners and drillers（数字乳腺病理诊断搜索模式刻画：扫描者与钻取者）**. Journal of digital imaging, 31(1):32–41, 2018. 12

[29] Stephen G Pauker and Jerome P Kassirer. **The threshold approach to clinical decision making（临床决策的阈值方法）**. New England Journal of Medicine, 302(20):1109–1117, 1980. 2, 3

[30] Linlu Qiu, Fei Sha, Kelsey Allen, Yoon Kim, Tal Linzen, and Sjoerd van Steenkiste. **Bayesian teaching enables probabilistic reasoning in large language models（贝叶斯教学使大语言模型具备概率推理能力）**. Nature Communications, 17(1):1238, 2026. 3

[31] Qwen Team. **Qwen3.8-Max: A new bar for coding and cowork（Qwen3.8-Max：编程与协作的新标杆）**, 2026. 6

[32] Marco Saerens, Patrice Latinne, and Christine Decaestecker. **Adjusting the outputs of a classifier to new a priori probabilities: a simple procedure（将分类器输出调整到新的先验概率：一种简单流程）**. Neural computation, 14(1):21–41, 2002. 3, 4

[33] Andrew Sellergren, Sahar Kazemzadeh, Fereshteh Mahvar, Atilla Kiraly, Madeleine Traverse, Timo Kohlberger, Chufan Gao, Ronnachai Jaroensri, Shawn Xu, Fayaz Jamil, et al. **An open vision-language model for diverse medical applications（面向多样医学应用的开放式视觉–语言模型）**. Nature Medicine, 32(10):3695–3704, 2026. 6

[34] Mehmet Saygin Seyfioglu, Wisdom O Ikezogwo, Fatemeh Ghezloo, Ranjay Krishna, and Linda Shapiro. **Quilt-llava: Visual instruction tuning by extracting localized narratives from open-source histopathology videos（Quilt-LLaVA：通过从开源组织病理学视频中提取局部化叙述进行视觉指令微调）**. In Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition, pages 13183–13192, 2024. 2, 6, 8, 21

[35] Daniel Shao, Dongmin Bang, Luca L Weishaupt, Sophia J Wagner, Nic G Reitsam, Ming Y Lu, Long P Le, Richard J Chen, and Faisal Mahmood. **Beyond sparse captions: Aligning slide-level text and patch-level vision in pathology（超越稀疏描述：在病理学中对齐切片级文本与 patch 级视觉）**. arXiv preprint arXiv:2610.17233, 2026. 6, 8

[36] Zhuchen Shao, Hao Bian, Yang Chen, Yifeng Wang, Jian Zhang, Xiangyang Ji, et al. **Transmil: Transformer based correlated multiple instance learning for whole slide image classification（TransMIL：基于 Transformer 的相关多实例学习用于全切片图像分类）**. Advances in neural information processing systems, 34:2136–2147, 2021. 2, 5

[37] Yuxuan Sun, Yixuan Si, Chenglu Zhu, Kai Zhang, Zhongyi Shui, Bowen Ding, Tao Lin, and Lin Yang. **Cpathagent: An agent-based foundation model for interpretable high-resolution pathology image analysis mimicking pathologists’ diagnostic logic（CPathAgent：一种模仿病理学家诊断逻辑、用于可解释高分辨率病理图像分析的基于智能体的基础模型）**. Advances in Neural Information Processing Systems, 38:101673–101731, 2025. 2

[38] Yuxuan Sun, Yunlong Zhang, Yixuan Si, Chenglu Zhu, Kai Zhang, Zhongyi Shui, Jingxiong Li, Xuan Gong, Xinheng Lyu, Tao Lin, et al. **Pathgen-1.6 m: 1.6 million pathology image-text pairs generation through multi-agent collaboration（PathGen-1.6M：通过多智能体协作生成 160 万对病理图像–文本对）**. In International Conference on Learning Representations, pages 94611–94653, 2025. 8, 21

[39] Gemma Team, Aishwarya Kamath, Johan Ferret, Shreya Pathak, Nino Vieillard, Ramona Merhej, Sarah Perrin, Tatiana Matejovicova, Alexandre Ramé, Morgane Rivière, et al. **Gemma 3 technical report（Gemma 3 技术报告）**. arXiv preprint arXiv:2503.19786, 2025. 6

[40] William R Thompson. **On the likelihood that one unknown probability exceeds another in view of the evidence of two samples（基于两个样本的证据判断一个未知概率超过另一个的似然）**. Biometrika, 25(3-4):285–294, 1933. 4

[41] Abraham Wald. **Sequential tests of statistical hypotheses（统计假设的序贯检验）**. In Breakthroughs in statistics: Foundations and basic theory, pages 256–298. Springer, 1992. 3, 5

[42] John N Weinstein, Eric A Collisson, Gordon B Mills, Kenna R Shaw, Brad A Ozenberger, Kyle Ellrott, Ilya Shmulevich, Chris Sander, and Joshua M Stuart. **The cancer genome atlas pan-cancer analysis project（癌症基因组图谱泛癌分析项目）**. Nature genetics, 45(10):1113–1120, 2013. 6, 16

[43] Luca L Weishaupt, Chengkuan Chen, Drew FK Williamson, Richard J Chen, Guillaume Jaume, Tong Ding, Bowen Chen, Anurag Vaidya, Long Phi Le, Ming Y Lu, et al. **Evidence-based diagnostic reasoning with multi-agent copilot for human pathology（面向人类病理学的多智能体副驾驶循证诊断推理）**. arXiv preprint arXiv:2506.20964, 2025. 2

[44] Bryan Wong, Jongwoo Kim, Huazhu Fu, and Mun Yi. **Few-shot learning from gigapixel images via hierarchical vision-language alignment and modeling（通过层次化视觉–语言对齐与建模从十亿像素图像中进行少样本学习）**. Advances in Neural Information Processing Systems, 38:71313–71354, 2025. 5, 12

[45] Bryan Wong, Xun Xu, Huazhu Fu, Nancy F Chen, and Mun Yong Yi. **Beyond relevance: Bayesian evidence acquisition for agentic whole-slide image reasoning（超越相关性：面向智能体全切片图像推理的贝叶斯证据获取）**. arXiv preprint arXiv:2608.05757, 2026. 3, 14

[46] Hui Min Wong, Philip Heesen, Pascal Janetzky, Martin Bendszus, and Stefan Feuerriegel. **Medclarify: An information-seeking ai agent for medical diagnosis with case-specific follow-up questions（MedClarify：一种通过病例特定追问进行医学诊断的信息寻求型 AI 智能体）**. arXiv preprint arXiv:2602.17308, 2026. 3

[47] Zhengyang Xu, Han Li, Jingsong Liu, Ayako Ura, Shihui Zu, Shaohua Kevin Zhou, Nassir Navab, and Peter Schüffler. **Pathpilot: An adaptive question-conditioned multi-magnification navigation agent for whole-slide image analysis（PathPilot：一种用于全切片图像分析的自适应问题条件多倍率导航智能体）**. arXiv preprint arXiv:2610.16734, 2026. 2

[48] Zhengyang Xu, Han Li, Jingsong Liu, Linrui Xie, Xun Ma, Xin You, Shihui Zu, Ayako Ito, Xinyu Hao, Hongming Xu, et al. **Mmnavagent: Multi-magnification wsi navigation agent for clinically consistent whole-slide analysis（MMNavAgent：用于临床一致全切片分析的多倍率 WSI 导航智能体）**. arXiv preprint arXiv:2603.02079, 2026. 2

[49] Chunze Yang, Qidong Liu, Wenjie Zhao, Yue Tang, Jiusong Ge, Di Zhang, Jiashuai Liu, Lei Wu, Junbo Lu, Ni Zhang, et al. **Pathnavigate: A training-free pathology agent with surprise-guided scan and shared slide memory for whole-slide image vqa（PathNavigate：一种用于全切片图像 VQA 的免训练病理智能体，具有惊奇引导扫描与共享切片记忆）**. arXiv preprint arXiv:2605.23559, 2026. 2, 3, 6, 17

[50] Wenchuan Zhang, Penghao Zhang, Jingru Guo, Tao Cheng, Jie Chen, Shuwan Zhang, Zhang Zhang, Yuhao Yi, and Hong Bu. **Patho-r1: A multimodal reinforcement learning-based pathology expert reasoner（Patho-R1：一种基于多模态强化学习的病理专家推理器）**. In Proceedings of the AAAI Conference on Artificial Intelligence, pages 28418–28426, 2026. 2, 6

[51] Yanzhao Zhang, Mingxin Li, Dingkun Long, Xin Zhang, Huan Lin, Baosong Yang, Pengjun Xie, An Yang, Dayiheng Liu, Junyang Lin, et al. **Qwen3 embedding: Advancing text embedding and reranking through foundation models（Qwen3 Embedding：通过基础模型推进文本嵌入与重排）**. arXiv preprint arXiv:2506.05176, 2025. 4, 6, 14

[52] Zihao Zhao, Eric Wallace, Shi Feng, Dan Klein, and Sameer Singh. **Calibrate before use: Improving few-shot performance of language models（使用前先校准：提升语言模型的少样本性能）**. In International conference on machine learning, pages 12697–12706. Pmlr, 2021. 3, 4

[53] Chujie Zheng, Hao Zhou, Fandong Meng, Jie Zhou, and Minlie Huang. **Large language models are not robust multiple choice selectors（大语言模型并非稳健的多项选择选择器）**. In International Conference on Learning Representations, pages 19426–19454, 2024. 3, 14

---

# 补充材料（Supplementary Material）

**BayesPath: Reliability-Aware Bayesian Reasoning for Whole-Slide Pathology Agents（BayesPath：面向全切片病理智能体的可靠性感知贝叶斯推理）**

## A. 方法细节

**算法 S1 BayesPath。**

- **输入**：切片 $(v_0,F)$，问题 $x$，候选 $H$
- **参数**：$T,\tau,m$；无标签统计量 $\bar q^{\mathrm{enc}},\bar q,B$
- **输出**：答案 $\hat y$，信念 $b_{t^\star}$，证据轨迹

```text
 1: b_{-1} ← normalise(λ^scan)                         ▷ Scan，式 (3)
 2: L_{-1} ← 1; t ← -1
 3: while max_k b_t(k) < τ and t < T do
 4:     t ← t + 1
 5:     if t = 0 then                                   ▷ Look
 6:         v_t ← v_0                                   ▷ 缩略图
 7:     else if u < H̃(b_{t-1}), with u ∼ U(0,1) then
 8:         v_t ∼ U(unread fields)                      ▷ 普查，式 (4)
 9:     else
10:         k ∼ b_{t-1}; D ← RIVALS(k, b_{t-1}, m)       ▷ 检验
11:         f* ← arg max_{f ∈ O} ρ_k(f)                  ▷ h_k 对 D，式 (5)
12:         if f* is unread then
13:             v_t ← f*                               ▷ 5×
14:         else
15:             v_t ← best unread sub-field of f* by ρ_k ▷ 20×
16:         end if
17:     end if
18:     o_t ← OBSERVER(v_t, x, H)                       ▷ Weigh
19:     λ_t ← VERIFIER(o_t, x, H) ⊘ q̄                ▷ 式 (7)
20:     L_t ← L^{conf}_t，VQA 中为 L^{bound}_t           ▷ 式 (10) / (8)
21:     b_t ← normalise(b_{t-1} ⊙ L_t ⊘ L_{t-1})       ▷ 式 (11)
22: end while
23: t* ← t; ŷ ← arg max_k b_{t*}(k)                     ▷ Decide，式 (12)
24: return ŷ, b_{t*}, {(v_s, o_s, b_s)}_{s=0}^{t*}
```

### A.1 病理学家的过程

表 S1 将病理学家过程的每一步与 BayesPath 对应起来，算法 S1 给出其伪代码。

**表 S1. 病理学家的过程与 BayesPath 逐步对照（附正文公式编号）。**

| 病理学家 | BayesPath |
|---|---|
| **所有步骤** | 持有鉴别诊断 → 候选上的信念 $b_t$（式 (1)） |
| **Scan**：低倍扫视切片 | 编码器对每个视野打分（式 (3)） |
| **Look**：不确定时普查 [28] | 以概率 $\tilde H(b)$ 普查（式 (4)） |
| 检验相互竞争的诊断 | 选择最能区分 $h_k$ 与 $D$ 的视图（式 (5)） |
| 高倍确认 | 已读视野的 $20\times$ 子视野（式 (5)） |
| 描述所见 | Observer 写出观察 $o_t$ |
| **Weigh**：权衡每个发现 | Verifier 对每个候选给 $o_t$ 打分（式 (7)） |
| 折减常见发现 | 偏差校正后的比值 $\lambda^t_k$（式 (6)） |
| 认识相似外观的诊断 | 混淆 $B$，无标签学习（式 (9)） |
| 发现后修正 [22] | 对 $b_t$ 的贝叶斯更新（式 (11)） |
| **Decide**：明确后下结论 | 当 $\max_k b_t(k)\ge\tau$ 时作答（式 (12)） |

### A.2 问题设定、符号与假设

表 S2 总结了符号。推导基于四个假设。

- **假设 1（隐式先验）**：冻结模型的归一化分数 $q(k\mid o)$ 是在该模型自身隐式先验 $\pi$ 下 $h_k$ 的贝叶斯后验；于是典型观察服从 $p_\pi(o)=\sum_j \pi_j p(o\mid h_j)$。
- **假设 2（多实例）**：如同多实例学习 [21]，切片的 $T+1$ 个视图构成一个袋：均匀抽取的一个视图 $d$ 承载切片的证据，$o_d\sim p(o\mid h_k)$，其余视图独立地从 $p_\pi(o)$ 抽取，而后者不依赖答案。
- **假设 3（两个来源）**：给定答案，Scan 与 Observer 的视图相互独立；它们来自不同模型和不同输入。
- **假设 4（参考切片）**：具有相同候选的其他切片的观察是典型的，即分布为 $p_\pi$。

### A.3 Scan：低倍下的初始信念

**视图。** BayesPath 读取三类视图，每类都以每边至多 1024 像素的图像发送给 Observer。缩略图显示整个切片，并缩放至最长边 1024 像素。一个 $5\times$ 视野是 CLAM 组织网格 [26] 中一个 $4096\times4096$ 像素的瓦片（全分辨率），按 [7] 下采样到 $1024\times1024$ 像素。一个 $20\times$ 子视野是视野上 $4\times4$ 网格的一个单元：以全分辨率读取的 $1024\times1024$ 像素瓦片，如 [44]。它以四倍放大倍率覆盖视野的十六分之一。组织少于 50% 的子视野会被跳过。

**表 S2. 按步骤列出的符号及其在正文中的定义公式。**

| 符号 | 定义 |
|---|---|
| **输入与信念** | |
| $x,H=\{h_1,\dots,h_K\}$ | 问题及其 $K$ 个候选答案 |
| $v_0,F,f$ | 缩略图、组织网格的 $5\times$ 视野、一个视野 |
| $v_t,o_t$ | 视图 $t\in\{0,\dots,T\}$ 及其观察 |
| $T$ | 缩略图之后的视图预算（共 $T+1$ 个视图） |
| $b_t(k)$ | 视图 $t$ 之后对 $h_k$ 的信念（式 (1)） |
| **Scan** | |
| $e(\cdot),\kappa$ | 编码器嵌入、logit 尺度（式 (2)） |
| $q^{\mathrm{enc}}(k\mid f)$ | 编码器在视野 $f$ 上对 $h_k$ 的分数（式 (2)） |
| $\bar q^{\mathrm{enc}}_k$ | 编码器的答案偏差（式 (3)） |
| $\lambda^{\mathrm{scan}}_k,b_{-1}(k)$ | Scan 比值；初始信念，VQA 中均匀（式 (3)） |
| **Look** | |
| $b,\tilde H(b)$ | 当前信念 $b_{t-1}$；其归一化熵，即普查概率（式 (4)） |
| $D,m$ | $h_k$ 及其竞争者：信念总和 $\ge m$ 的最少顶部候选（$\ge2$）（式 (5)） |
| $\rho_k(v)$ | 编码器在视图 $v$ 上对 $D$ 内 $h_k$ 的概率（式 (5)） |
| $O,f^\star$ | 尚有未读视图的视野；检验的最佳视野（式 (5)） |
| **Weigh** | |
| $p_{\mathrm{yes}}(o_t,h_k)$ | Verifier 给出“是”的概率（式 (7)） |
| $q(k\mid o_t)$ | 归一化后的 Verifier 分数（式 (7)） |
| $\bar q_k$ | Verifier 的答案偏差，VQA 中均匀（式 (6)） |
| $\lambda^t_k$ | 偏差校正后的似然比（式 (6)、(7)） |
| $L^{\mathrm{NB}}_{tk}$ | 朴素贝叶斯证据 $\prod_{s\le t}\lambda^s_k$ |
| $L^{\mathrm{bound}}_{tk}$ | 有界证据（式 (8)） |
| $c_t$ | 视图 $t$ 的投票 $\arg\max_k\lambda^t_k$ |
| $B_{kj}$ | Observer 的混淆 $P(c=j\mid h_k)$（式 (9)） |
| $F_{ij},W_{ik}$ | 切片 $i$ 对 $h_j$ 的投票比例；切片 $i$ 答案为 $h_k$ 的概率（式 (9)） |
| $b^{(i)}_{-1}$ | 切片 $i$ 的初始信念，EM 的起点（式 (9)） |
| $L^{\mathrm{conf}}_{tk}$ | 混淆感知证据（式 (10)） |
| $L_{tk}$ | 所用证据：分类用 $L^{\mathrm{conf}}$，VQA 用 $L^{\mathrm{bound}}$（式 (11)） |
| **Decide** | |
| $\tau,t^\star$ | 决策阈值、停止步骤（式 (12)） |
| $\hat y$ | 预测答案（式 (12)） |
| **本补充材料中的推导** | |
| $p(o\mid h_k)$ | 观察在 $h_k$ 下的似然 |
| $\pi,p_\pi(o)$ | 模型的隐式先验；典型观察的分布 |
| $d$ | 承载切片证据的视图 |

**答案偏差。** 在假设 1 下，贝叶斯法则给出模型分数

$$q(k\mid o)=\frac{\pi_k p(o\mid h_k)}{p_\pi(o)}.$$

对典型观察 $o\sim p_\pi$ 取平均可恢复隐式先验：

$$E_{o\sim p_\pi}q(k\mid o)=\int\pi_k\frac{p(o\mid h_k)}{p_\pi(o)}p_\pi(o)\,do=\int\pi_k p(o\mid h_k)\,do=\pi_k,$$

而将贝叶斯法则除以 $\pi_k$ 可消去先验：

$$\lambda_k(o)=\frac{q(k\mid o)}{\pi_k}=\frac{p(o\mid h_k)}{p_\pi(o)},$$

因此 $\lambda_k$ 是均值为 1 的似然比：$E_{o\sim p_\pi}[\lambda_k(o)]=\int p(o\mid h_k)\,do=1$。于是典型观察平均不增加证据，只有比通常更好地拟合 $h_k$ 的观察（$\lambda_k>1$）才提升其信念。模型不给出隐式先验，因此式 (6) 用估计量——答案偏差 $\bar q_k$——代替 $\pi_k$。由上述恒等式，我们把 $\bar q_k$ 取为模型在具有相同候选的其他切片观察上的平均分数；根据假设 4 这些是典型观察，所以 $\bar q_k$ 是 $\pi_k$ 的一致估计，且无需标签即可获得。它采用交叉拟合（第 B.5 节）。编码器（Scan）和 Verifier（Weigh）各有自己的答案偏差，以相同方式计算。在切片 VQA 中，每个问题有自己的候选，因此答案偏差为均匀分布。另外，Observer 在每个视图中以新的顺序看到候选，从而消除其对列表位置的偏好 [53]。

### A.4 Look：选择下一个视图

**Scan。** Scan 观察每个视野。根据假设 2，每个视野等可能承载切片的证据，因此 Scan 的似然是各视野比值的平均，即式 (3) 中的 $\lambda^{\mathrm{scan}}$。

Explorer 以两种方式之一选择每个视图（式 (4)、(5)）。普查读取一个未读视野；当所有视野都已读过后，它读取一个未读的 $20\times$ 子视野。检验首先根据当前信念更新竞争者 $D$，然后在 $5\times$ 下读取最佳开放视野 $f^\star$；若 $f^\star$ 已读过，则读取其最佳未读 $20\times$ 子视野。

### A.5 Look 与 Weigh：描述一个视图

Observer 使用 [7] 的提示词，要求其回答问题并列出支持答案的可见特征。Verifier 的查询陈述问题以及“$h_k$ 是正确答案”的假设，并询问若该假设为真，是否预期观察到该观察。对于否定性问题（例如“哪个特征未被观察到？”），假设陈述为 $h_k$ 所指的特征不存在或不如其他特征明显；复合候选会被展开为其所指的候选，如 [45]。遵循 [51]，式 (7) 中的 $p_{\mathrm{yes}}=\sigma(\ell_{\mathrm{yes}}-\ell_{\mathrm{no}})$ 由第一个答案位置上词元“yes”和“no”的 logits $\ell$ 读出，$\sigma$ 为 sigmoid。

### A.6 Weigh：推导似然

**有界证据（式 (8)）。** 令 $o_{0:t}=(o_0,\dots,o_t)$ 为迄今已读取的 $t+1$ 个视图的观察，索引 $s\in\{0,\dots,t\}$，其中 $o_0$ 为缩略图；预算中其余 $T-t$ 个视图尚未读取。根据假设 2，承载切片证据的视图 $d\in\{0,\dots,T\}$ 均匀抽取，其观察服从 $p(o\mid h_k)$，其余每个视图的观察服从 $p_\pi(o)$，它不依赖 $k$。我们用四步推导似然 $P(o_{0:t}\mid h_k)$。

**步骤 1：对承载证据的视图求和。** 位置 $d$ 均匀且与答案独立，因此由全概率公式

$$P(o_{0:t}\mid h_k)=\frac{1}{T+1}\sum_{d=0}^{T}P(o_{0:t}\mid h_k,d).\tag{S1}$$

**步骤 2：承载证据的视图已被读取（$d\le t$）。** 视图 $d$ 服从 $p(o\mid h_k)$，其他已读视图服从 $p_\pi(o)$，未读视图积分消去。乘以并除以 $p_\pi(o_d)$ 得

$$P(o_{0:t}\mid h_k,d)=p(o_d\mid h_k)\prod_{s\le t,\,s\ne d}p_\pi(o_s)=\lambda^d_k\prod_{s\le t}p_\pi(o_s),\tag{S2}$$

其中 $\lambda^d_k=p(o_d\mid h_k)/p_\pi(o_d)$ 是式 (6) 的似然比（第 A.3 节）。

**步骤 3：承载证据的视图尚未被读取（$d>t$）。** 所有已读视图都是典型的，未读视图（包括承载证据的视图）积分消去，因此

$$P(o_{0:t}\mid h_k,d)=\prod_{s\le t}p_\pi(o_s).\tag{S3}$$

**步骤 4：取平均。** 将式 (S1) 中的和拆为已读位置 $d=0,\dots,t$（由式 (S2) 给出）和未读位置 $d=t+1,\dots,T$（由式 (S3) 给出）。提取所有项共有的因子 $\prod_{s\le t}p_\pi(o_s)$，得

$$
\begin{aligned}
P(o_{0:t}\mid h_k)
&=\frac{1}{T+1}\left[\sum_{d=0}^{t}\lambda^d_k\prod_{s\le t}p_\pi(o_s)+\sum_{d=t+1}^{T}\prod_{s\le t}p_\pi(o_s)\right]\\
&=\frac{1}{T+1}\left[\sum_{d=0}^{t}\lambda^d_k+\sum_{d=t+1}^{T}1\right]\prod_{s\le t}p_\pi(o_s).
\end{aligned}
$$

第二个和计数未读位置，$\sum_{d=t+1}^{T}1=T-t$。除以 $\prod_{s\le t}p_\pi(o_s)$ 并将已读位置 $d$ 重命名为 $s$：

$$
\begin{aligned}
\frac{P(o_{0:t}\mid h_k)}{\prod_{s\le t}p_\pi(o_s)}
&=\frac{1}{T+1}\left[\sum_{s\le t}\lambda^s_k+(T-t)\right]\\
&=\frac{1}{T+1}\left[\sum_{s\le t}(\lambda^s_k-1)+(T+1)\right]
=1+\frac{1}{T+1}\sum_{s\le t}(\lambda^s_k-1),
\end{aligned}\tag{S4}
$$

其中第二行写出 $T-t=(T+1)-(t+1)$，并将 $-(t+1)$ 移入和式中，作为每个比值的一个 $-1$。这正是式 (8) 的 $L^{\mathrm{bound}}_{tk}$；由于 $\prod_{s\le t}p_\pi(o_s)$ 不依赖 $k$，$L^{\mathrm{bound}}_{tk}$ 在相差一个常数的意义下是 $h_k$ 的似然。

**性质。** 两种证据形式都只通过已读视图上的和依赖视图，因此对排列不变，未读视图不添加任何东西。它们也是有界的。由式 (S4) 第一行，$L^{\mathrm{bound}}_{tk}$ 是 $T+1$ 个正数的平均——每个已读视图为 $\lambda^s_k$，每个尚未读取的视图为 1——所以

$$0<L^{\mathrm{bound}}_{tk}\le\max\bigl\{1,\max_{s\le t}\lambda^s_k\bigr\}:$$

无论多少个视图一致，它们对 $h_k$ 的支持都不会超过其最有支持力的单个视图；而朴素贝叶斯 $\prod_{s\le t}\lambda^s_k$ 则无界增长。对于 $L^{\mathrm{conf}}$，式 (10) 的对数为

$$\log L^{\mathrm{conf}}_{tk}=\frac{1}{T+1}\sum_{s\le t}\log B_{k c_s}.\tag{S5}$$

对两个候选 $h_k$ 和 $h_{k'}$，令 $\delta_s=\log(B_{k c_s}/B_{k' c_s})$ 为单独投票 $s$ 在满权重下会增加的对数几率。迄今已读的 $t+1\le T+1$ 次投票对 $h_k$ 相对 $h_{k'}$ 的对数几率的改变为

$$\log L^{\mathrm{conf}}_{tk}-\log L^{\mathrm{conf}}_{tk'}=\frac{1}{T+1}\sum_{s\le t}\delta_s\le\frac{t+1}{T+1}\max_{s\le t}|\delta_s|\le\max_{s\le t}|\delta_s|,$$

因此与 $L^{\mathrm{bound}}$ 一样，投票对对数几率的改变不会超过其信息量最大的单个投票。两种形式中，权重 $1/(T+1)$ 均由视图预算设定，而非调参得到。

**信念更新与贝叶斯法则。** 正文由 $b_t(k)\propto b_{-1}(k)L_{tk}$ 得到式 (11)，其中根据假设 3，Scan 先验与视图证据相乘。当 $L^{\mathrm{bound}}$ 为似然（至多差一个常数）时，这就是贝叶斯法则；式 (11) 的每一步也是如此：由式 (S4) 和链式法则，

$$\frac{L^{\mathrm{bound}}_{tk}}{L^{\mathrm{bound}}_{t-1,k}}=\frac{P(o_{0:t}\mid h_k)}{P(o_{0:t-1}\mid h_k)}\cdot\frac{\prod_{s\le t-1}p_\pi(o_s)}{\prod_{s\le t}p_\pi(o_s)}=\frac{P(o_t\mid o_{0:t-1},h_k)}{p_\pi(o_t)}.\tag{S6}$$

由于 $p_\pi(o_t)$ 不依赖 $k$，每个视图的因子在相差一个常数的意义下是“给定先前观察时新观察的似然”：在假设 1–3 下，取 $\bar q_k=\pi_k$，式 (11) 就是精确的贝叶斯法则。对于 $L^{\mathrm{conf}}$，式 (S5) 中 $t$ 与 $t-1$ 的和只差一个新投票，因此因子为 $B_{k c_t}^{1/(T+1)}$，即投票似然的 $1/(T+1)$ 次幂：这就是 [2] 的退火贝叶斯更新，其中一张切片的相关投票合起来只算作一次观察，如式 (10)。

### A.7 Weigh：估计混淆

**EM 更新（式 (9)）的推导。** 式 (9) 改编自 Dawid–Skene 模型 [13]，后者仅从标注者的标签估计其混淆矩阵，不需要真实标签，并允许一个标注者对同一项目多次标注。这里标注者是 Observer，它为每个视图对每张切片标注一次：切片 $i$ 有 $n_i$ 次投票，其中 $n_{ij}$ 次投给 $h_j$，所以 $F_{ij}=n_{ij}/n_i$；其答案 $z_i$ 从不被观测。我们用四步推导式 (9)。

**步骤 1：模型。** 我们对 Dawid–Skene 做三处修改。(i) $z_i$ 的先验是切片 $i$ 的 Scan 信念，$\beta_{ik}=b^{(i)}_{-1}(k)$，而非所有切片共享的类别先验。(ii) 给定 $z_i=k$，每次投票以概率 $B_{kj}$ 为 $j$，并且如式 (10) 那样，一张切片的投票只算作一次观察：在全部视图读完后，每次投票以 $1/n_i$ 次幂进入，这与 $1/(T+1)$ 对应。对 $j$ 的 $n_{ij}$ 次投票给出 $B_{kij}^{n_{ij}/n_i}=B_{kj}^{F_{ij}}$，因此切片 $i$ 在 $z_i=k$ 下的退火似然为

$$\tilde p_{ik}(B)=\prod_j B_{kj}^{F_{ij}}.\tag{S7}$$

(iii) $B$ 的每一行有先验 $\mathrm{Dir}(1+\tfrac1K,\dots,1+\tfrac1K)$，其对数密度在相差常数意义下为 $\frac1K\sum_j\log B_{kj}$。

**步骤 2：目标。** 对未知答案求和并加上先验，EM 在约束 $\sum_j B_{kj}=1$（对每个 $k$）下最大化退火对数后验：

$$J(B)=\sum_i\log\sum_k\beta_{ik}\tilde p_{ik}(B)+\frac1K\sum_{k,j}\log B_{kj}.\tag{S8}$$

**步骤 3：E 步。** EM 最大化式 (S8) 的一个下界。对切片 $i$ 答案上的任意分布 $W_{i\cdot}$，将每一项乘以并除以 $W_{ik}$，并利用对数函数的凹性应用 Jensen 不等式：

$$
\begin{aligned}
\log\sum_k\beta_{ik}\tilde p_{ik}(B)
&=\log\sum_k W_{ik}\frac{\beta_{ik}\tilde p_{ik}(B)}{W_{ik}}\\
&\ge\sum_k W_{ik}\log\frac{\beta_{ik}\tilde p_{ik}(B)}{W_{ik}}.
\end{aligned}\tag{S9}
$$

当比值 $\beta_{ik}\tilde p_{ik}(B)/W_{ik}$ 对所有 $k$ 相同时 E 步使该界取等号，因此在 $k$ 上归一化：

$$W_{ik}=\frac{\beta_{ik}\tilde p_{ik}(B)}{\sum_{k'}\beta_{ik'}\tilde p_{ik'}(B)},\tag{S10}$$

这是当前 $B$ 下 $z_i$ 的退火后验。由于 $\beta_{ik}=b^{(i)}_{-1}(k)$ 且 $\tilde p_{ik}(B)=\exp\bigl(\sum_j F_{ij}\log B_{kj}\bigr)$，这正是 $W_{ik}\propto b^{(i)}_{-1}(k)\exp\bigl(\sum_j F_{ij}\log B_{kj}\bigr)$，即式 (9) 的 E 步。

**步骤 4：M 步。** 固定由式 (S10) 给出的 $W$，对切片求和式 (S9) 并加上式 (S8) 的先验项。由于 $\log\tilde p_{ik}(B)=\sum_j F_{ij}\log B_{kj}$，依赖 $B$ 的项为

$$Q(B)=\sum_{k,j}\gamma_{kj}\log B_{kj},\qquad \gamma_{kj}=\frac{1}{K}+\sum_i W_{ik}F_{ij}.$$

对每个约束 $\sum_j B_{kj}=1$ 引入一个拉格朗日乘子 $\nu_k$，令导数为零得 $\gamma_{kj}/B_{kj}=\nu_k$，因此 $B_{kj}\propto\gamma_{kj}=\frac1K+\sum_i W_{ik}F_{ij}$，即式 (9) 的 M 步；由于 $Q$ 是凹函数，这是极大值。先验给每一行增加一个均匀投票的伪切片（每类 $\frac1K$），因此少见的答案仍保留近似均匀的行，且每个 $B_{kj}>0$。

**收敛性。** E 步使下界等于 $J(B)$，M 步提升它，因此 $J$ 从不下降 [14]。没有标签时，仅凭投票只能把 $B$ 的各行确定到答案的一个置换；以 Scan 信念作为先验和起点 $W_{ik}=b^{(i)}_{-1}(k)$，将每一行锚定到其答案上。

**估计出的混淆。** 图 S1 将 GTEx 的 $B$ 与相同投票的真实混淆比较：EM 恢复了 Observer 的主要误读，例如心脏被读成肌肉，脾、结肠或小肠被读成食管。

**图 S1. Observer 在 GTEx 上的混淆。** (a) 由 EM 无标签学习（式 (9)）。(b) 相同投票的真实混淆（仅用于评估）。行：真实器官；列：投票给出的器官。EM 恢复了主要误读，例如心脏被读成肌肉。

**图中标签（图 S1）**：器官包括 Adipose（脂肪）、Adrenal Gland（肾上腺）、Artery（动脉）、Brain（脑）、Breast（乳腺）、Colon（结肠）、Esophagus（食管）、Heart（心）、Kidney（肾）、Liver（肝）、Lung（肺）、Muscle（肌肉）、Nerve（神经）、Pancreas（胰腺）、Prostate（前列腺）、Skin（皮肤）、Small Intestine（小肠）、Spleen（脾）、Stomach（胃）、Thyroid（甲状腺）。横轴：Observer 投票给出的器官；纵轴：真实器官；色标：投票占比（0.0–0.8）。

### A.8 Decide：何时作答

Decide 在信念达到 $\tau$ 时作答，Look 根据当前信念选择每个视图，因此视图是自适应选择的。二者都不需要对信念进行修正。令 $D_{t-1}$ 为视图 $t$ 之前观察到的数据：Scan 以及视图和观察 $v_{0:t-1},o_{0:t-1}$。Explorer 从仅依赖 $D_{t-1}$ 的策略 $\mu(v_t\mid D_{t-1})$ 中抽取 $v_t$；其自身随机性（普查与 $k\sim b_{t-1}$ 的抽取）与答案独立。因此在 $h_k$ 下视图与观察的概率分解为

$$\prod_t \mu(v_t\mid D_{t-1})\,P(o_t\mid v_t,D_{t-1},h_k).$$

策略因子不依赖 $k$，在信念归一化时消去，因此式 (11) 不需要为视图的自适应选择做修正。出于同样原因，当 $\max_k b_t(k)\ge\tau$ 时停止也不需要修正，因为停止规则同样只依赖 $D_t$。

## B. 实验设置

### B.1 数据集与指标

表 S3 列出了 MultiPathQA [4] 的五个任务。所有切片均来自公开、去标识化的发布数据，并在其使用条款下使用。期望校准误差（ECE，表 3）使用答案置信度 $\max_k b_{t^\star}(k)$ 的十个等宽分箱。AURC 将保留答案的错误率作为风险；LLM 聚合不给出置信度，因此按其答案得到一致观察的比例排序。

**表 S3. 任务：问题、切片、候选数 $K$ 与指标。**

| 任务 | 问题 | $K$ | 问题数 | 切片数 | 指标 |
|---|---|---:|---:|---:|---|
| TCGA [42] | 癌症类型 | 30 | 221 | 221 | BACC |
| GTEx [6] | 正常组织的器官 | 20 | 190 | 190 | BACC |
| PANDA [5] | ISUP 分级 | 6 | 196 | 196 | BACC |
| ExpertVQA [4] | 病理学家撰写的问题 | 4 | 128 | 76 | ACC |
| SlideBench [10] | SlideBench-VQA（TCGA） | 4 | 197 | 183 | ACC |

### B.2 基线

**MLLM。** 通用和医学 MLLM 看到切片缩略图（最长边 1024 像素）、问题以及带字母的候选，并回答一个字母。一个解析器将每个回复映射到一个候选；没有命名任何候选的回复计为错误。回复以温度 0.7 采样（与 Observer 相同），每个模型运行三个种子。

**监督式 WSI 模型。** WSI-VQA [9]、SlideChat [10] 和 WSI-LLaVA [24] 使用各自发布的检查点和官方推理代码运行，输入为各自训练时使用的切片特征（ResNet-50、CONCH 和 ProvGigaPath）。SlideChat 和 WSI-LLaVA 接收与 MLLM 相同的提示词。WSI-VQA 按其官方评估仅接收问题，其答案通过其官方闭式匹配映射到最接近的候选。

**免训练 WSI 智能体。** 表 S4 列出了每个智能体用于选择视图、描述视图、融合观察的模型，以及其停止规则。

**表 S4. 表 1 中的免训练 WSI 智能体：冻结模型与停止规则。** Belief：BayesPath 对候选的信念。

| 智能体 | 选择视图 | 描述视图 | 融合观察 | 停止 |
|---|---|---|---|---|
| GIANT [4] | Patho-R1-7B | Patho-R1-7B | Patho-R1-7B | MLLM 决定 |
| PathAgent [7] | CONCH | Patho-R1-7B | Qwen3-4B | LLM 判断充分性 |
| PathNavigate [49] | CONCH | Patho-R1-7B | Qwen3-4B | 固定 15 个视图的预算 |
| BayesPath | CONCH + belief | Patho-R1-7B | Qwen3-Reranker-4B + belief | belief ≥ τ |

### B.3 参数

表 S5 列出了 BayesPath 的参数。

**置信度阈值。** 当 BayesPath 对某个答案的信念达到 $\tau$ 时停止读取；我们使用 $\tau=0.95$。为检验这一选择是否重要，我们取每次运行在每个视图之后记录的信念，并对每个 $\tau$ 读取首次满足 $\max_k b_t(k)\ge\tau$ 的视图处的答案。从 0.7 到 0.99 的每个 $\tau$ 在全部五个任务的每个问题上都给出相同答案。信念一旦确信，后续视图就不会改变答案，因此表 1 在此范围内不依赖 $\tau$。

**表 S5. BayesPath 的参数（五个任务共享）。**

| 参数 | 取值 |
|---|---:|
| 视图预算 $T$（缩略图之后） | 25 |
| Deciding 阈值 $\tau$ | 0.95 |
| 竞争者 $D$ 的最小信念质量 $m$ | 0.95 |
| 发送给 Observer 的视野（level 0）/ 图像 | 4096 / 1024 像素 |
| 每个视野的子视野 | $4\times4$ |
| 子视野中的最小组织比例 | 50% |
| Observer 采样：温度 / top-p | 0.7 / 0.95 |
| 运行数（种子） | 3 |
| EM 迭代次数 | 50 |
| 交叉拟合折数 | 2 |

**计算。** 所有模型均通过 vLLM 在 NVIDIA RTX A5000/A6000 GPU 上服务。

### B.4 消融的变体

表 S6 将表 2 的每个消融变体写成方程。Bayes 法则计算 $b_T(k)\propto b_{-1}(k)\cdot\text{Evidence}$，其中 $L^{\mathrm{bound}}$ 和 $L^{\mathrm{conf}}$ 来自式 (8) 和 (10)；LLM 聚合直接根据观察作答。BC：偏差校正。BE：有界证据。CE：混淆感知证据。Views：由信念引导（式 (5)），或按与问题的相似度 $\cos(e(v),e(x))$ 选择。

**表 S6. 消融的方程形式（各行与表 2 对应）。**

| Combine | BC | BE | CE | 证据（Evidence） | Views |
|---|---:|---:|---:|---|---|
| Qwen3-4B | | | | $\hat y=\mathrm{LLM}(x,H,b_{-1},o_{0:T})$ | ✓ |
| Qwen3.8-27B | | | | $\hat y=\mathrm{LLM}(x,H,b_{-1},o_{0:T})$ | ✓ |
| Bayes 法则 | ✓ | | | $\prod_t\lambda^t_k$（朴素贝叶斯） | belief |
| Bayes 法则 | ✓ | ✓ | | $L^{\mathrm{bound}}_{Tk}$ | belief |
| Bayes 法则 | ✓ | ✓ | ✓ | $L^{\mathrm{conf}}_{Tk}$（切片 VQA 中用 $L^{\mathrm{bound}}_{Tk}$） | similarity |
| BayesPath | ✓ | ✓ | ✓ | $L^{\mathrm{conf}}_{Tk}$（切片 VQA 中用 $L^{\mathrm{bound}}_{Tk}$） | belief |

### B.5 实现

**交叉拟合。** 每个任务的切片通过切片标识符的哈希分成两折。Verifier 和编码器的答案偏差以及 $B$，对每一折仅由另一折的未标注切片计算，因此没有切片参与用于自身预测的统计量。

## C. 与现有方法的比较

### C.1 统计检验

表 S7 在相同切片上比较 BayesPath 与 PathAgent、PathNavigate、LLM 聚合和朴素贝叶斯。每个 95% 置信区间都在零以上，因此表中的每个增益在 5% 水平上显著。在 TCGA 和 GTEx 上，McNemar 检验给出对两个智能体 $p<10^{-10}$。

**表 S7. 相同切片上的配对比较。** $\Delta$：BayesPath 在 BACC（分类）或 AURC 上的降低量（切片 VQA，最后两行；越低越好，表 3），在舍入前计算，因此可能与舍入后条目之差相差 0.1。CI：患者级 bootstrap 95% 区间（2000 次重采样）。$p$：三个种子中最大的精确 McNemar $p$（仅分类）。

| 比较 | $\Delta$ | 95% CI | McNemar $p$ |
|---|---:|---|---:|
| TCGA：BayesPath − LLM 聚合 | +50.5 | [46.7, 54.4] | 1.3e-15 |
| TCGA：BayesPath − 朴素贝叶斯 | +39.3 | [35.2, 43.7] | 1.1e-10 |
| GTEx：BayesPath − LLM 聚合 | +28.3 | [24.1, 32.7] | 2.2e-10 |
| GTEx：BayesPath − 朴素贝叶斯 | +17.5 | [13.6, 21.9] | 2.2e-07 |
| TCGA：BayesPath − PathAgent | +60.8 | [56.7, 65.0] | 5.7e-23 |
| TCGA：BayesPath − PathNavigate | +69.1 | [64.9, 73.2] | 8.6e-35 |
| GTEx：BayesPath − PathAgent | +38.5 | [33.2, 44.1] | 1.5e-12 |
| GTEx：BayesPath − PathNavigate | +50.2 | [45.6, 54.5] | 4.3e-21 |
| ExpertVQA：AURC，朴素贝叶斯 − BayesPath | +0.087 | [0.020, 0.154] | – |
| SlideBench：AURC，朴素贝叶斯 − BayesPath | +0.100 | [0.041, 0.158] | – |

### C.2 答案的去向

在候选数为 20 和 30 时，将观察作为文本读取的智能体把大部分答案集中在少数默认诊断上（表 S8）：PathAgent 和 PathNavigate 分别对 49.6% 和 54.1% 的 TCGA 切片回答肺腺癌，而该标签仅占 5.4%。BayesPath 使用每个候选，并在 97% 的 TCGA 类别和全部 GTEx 类别上至少答对一次。图 S2 展示了每个类别上的准确率。

**表 S8. 答案的去向（三个种子合并）。** Used：曾被预测的候选。Top-3：落在最频繁的三个候选上的答案比例。Hit：至少被答对一次的类别比例。

| 方法 | TCGA（$K=30$）Used | Top-3 | Hit | GTEx（$K=20$）Used | Top-3 | Hit |
|---|---:|---:|---:|---:|---:|---:|
| PathAgent | 22 | 69% | 50% | 19 | 45% | 80% |
| PathNavigate | 17 | 89% | 30% | 18 | 45% | 80% |
| BayesPath | **30** | **21%** | **97%** | **20** | **29%** | **100%** |

**图 S2. 每个类别上的准确率（三个种子合并），按 BayesPath 的准确率排序。** BayesPath 在 TCGA 的 30 个类别中的 29 个、GTEx 的 20 个类别中的 18 个上达到或超过两个智能体。TCGA 类别用项目代码标注。

**图中标签（图 S2）**：(a) TCGA，30 种癌症类型；(b) GTEx，20 种器官。图例：BayesPath（蓝）、PathAgent（灰圆）、PathNavigate（绿方）。纵轴：准确率（%）。TCGA 类别代码包括 KIRC、READ、LUAD、BRCA、KIRP、LIHC、THCA、UCEC、PRAD、BLCA、HNSC、CESC、LGG、STAD、LUSC、SARC、ACC、PAAD、GBM、SKCM、ESCA、PCPG、THYM、CHOL、OV、UVM、COAD、TGCT、DLBC、MESO 等；GTEx 类别包括 Muscle、Skin、Pancreas、Liver、Adipose、Kidney、Lung、Nerve、Brain、Prostate、Artery、Heart、Spleen、Adrenal Gland、Thyroid、Stomach、Esophagus、Breast、Colon、Small Intestine。

## D. 信念的作用

### D.1 信念融合证据

表 S9 和表 S10 在表 2 基础上增加了校准指标。原始乘积是在未校正分数上的贝叶斯法则，$b_T(k)\propto b_{-1}(k)\prod_t q(k\mid o_t)$。BayesPath 在两个任务上都是最准确、校准最好的规则，并且答对时比答错时更有信心。

**表 S9. TCGA 上的相同证据聚合，扩展表 2。** 三个种子的平均。Conf.：正确（✓）与错误（✗）答案上的平均置信度。

| 聚合 | Acc ↑ | BACC ↑ | ECE ↓ | Brier ↓ | NLL ↓ | Conf. ✓ | Conf. ✗ ↓ |
|---|---:|---:|---:|---:|---:|---:|---:|
| LLM 聚合 | 33.9 | 24.8 | – | – | – | – | – |
| 原始乘积 | 30.9 | 20.9 | 0.687 | 1.38 | 9.30 | 99.6 | 99.6 |
| 朴素贝叶斯 | 41.6 | 36.0 | 0.527 | 1.09 | 7.09 | 98.0 | 91.7 |
| BayesPath | **69.8** | **75.3** | **0.103** | **0.44** | **1.16** | 68.5 | 41.9 |

**表 S10. GTEx 上的相同证据聚合，扩展表 2。** 三个种子的平均。Conf.：正确（✓）与错误（✗）答案上的平均置信度。

| 聚合 | Acc ↑ | BACC ↑ | ECE ↓ | Brier ↓ | NLL ↓ | Conf. ✓ | Conf. ✗ ↓ |
|---|---:|---:|---:|---:|---:|---:|---:|
| LLM 聚合 | 56.3 | 55.1 | – | – | – | – | – |
| 原始乘积 | 56.0 | 54.6 | 0.429 | 0.86 | 5.82 | 99.3 | 97.7 |
| 朴素贝叶斯 | 65.8 | 65.9 | 0.331 | 0.67 | 4.23 | 99.4 | 97.5 |
| BayesPath | **81.2** | **83.4** | **0.066** | **0.28** | **0.85** | 90.3 | 60.6 |

### D.2 让 LLM 在内部保留信念

LLM 能否自己维护信念？在表 2 的证据上，信念提示词要求 LLM 在每个视图之后保留并更新候选上的概率；可靠性提示词还警告报告会重复错误（图 S3）。即使使用约 7 倍大的 Qwen3.8-27B，这两种提示平均而言都未能缩小与 BayesPath 的差距（表 S11）。

**表 S11. 在 LLM 内部保留信念（表 2 的证据）。** 三个种子的平均（%）。EVQA：ExpertVQA；SB：SlideBench。

| 规则 | TCGA | GTEx | PANDA | EVQA | SB | 平均 |
|---|---:|---:|---:|---:|---:|---:|
| Qwen3-4B 聚合 | 24.8 | 55.1 | 21.5 | 43.8 | 55.7 | 40.2 |
| 信念提示词 | 21.9 | 51.2 | 20.2 | 45.6 | 53.1 | 38.4 |
| 可靠性提示词 | 22.6 | 53.3 | 24.0 | 44.8 | 54.1 | 39.8 |
| Qwen3.8-27B 聚合 | 36.8 | 68.0 | 22.1 | 48.7 | 55.8 | 46.3 |
| 信念提示词 | 44.6 | 66.8 | 20.3 | 48.4 | 54.8 | 47.0 |
| 可靠性提示词 | 47.7 | 68.7 | 21.7 | 47.7 | 55.3 | 48.2 |
| BayesPath | **75.3** | **83.4** | **28.2** | **47.7** | **58.4** | **58.6** |

**图 S3. 用于 LLM 聚合的信念提示词与可靠性提示词（表 S11）。** $o_0$：缩略图的观察；$T$：视图预算。$^\dagger$ 仅切片分类；它列出五个最可能的选项。

**图中文字（图 S3）**：

- **系统提示词**（两种提示共用）：

  > You are an expert pathologist. You are given the reports written while examining one H&E whole-slide image, view by view, and a multiple-choice question about the slide. Keep an explicit probability over the options. Start from the low-power scan if one is given, otherwise from equal probabilities. Go through the views in order and, after each view, update the probabilities of the options it bears on, in one short line. Finish with exactly one line: FINAL: <option letter> <probability of that option, between 0 and 1>
  >
  > （中文大意：你是一位病理学专家。你将逐视图获得检查一张 H&E 全切片图像时写下的报告，以及一道关于该切片的多项选择题。请对选项维护显式概率。若给出了低倍扫描，则从它开始；否则从等概率开始。按顺序浏览各视图，并在每个视图之后用一行更新它所涉及选项的概率。最后仅用一行结束：FINAL: <选项字母> <该选项的概率，0 到 1 之间>）

- **附加到系统提示词**（仅可靠性提示词）：

  > The reports come from one imperfect model looking at one specimen. It tends to repeat the same mistake in view after view and to overuse some diagnoses, so the views are not independent: repeated mentions of a diagnosis must not be counted as separate evidence.
  >
  > （中文大意：这些报告来自同一个不完美模型对同一标本的观察。它倾向于在一个又一个视图中重复同一个错误，并过度使用某些诊断，因此各视图并不独立：对同一诊断的重复提及不得计为独立证据。）

- **用户消息**（两种提示共用）：

  ```text
  [Low-power scan]† 一个病理编码器（CONCH，零样本）对切片的所有组织视野打过分。最可能选项的概率：
  - {option}: {probability}

  [View 1] {observation o_0}
  [View 2] {observation o_1}
  ...
  [View T+1] {observation o_T}

  Question: {question}
  Options:
  A. {option 1}
  B. {option 2}
  ...
  Answer:
  ```

### D.3 更少的候选答案

BayesPath 的领先是否只来自 TCGA 和 GTEx 的众多候选？为检验这一点，我们保留这些任务的切片和观察，但每个问题只给 $K$ 个候选：真实答案和 $K-1$ 个随机干扰项，并按问题固定。BayesPath 在每个 $K$ 下都最准确（表 S12）。

**表 S12. 在表 2 证据上减少候选数：真实答案与 $K-1$ 个随机干扰项；每个任务的最后一列为全部候选。** 三个种子平均（BACC，%）。

| 规则 | TCGA $K=4$ | 10 | 20 | 30 | GTEx $K=4$ | 10 | 20 |
|---|---:|---:|---:|---:|---:|---:|---:|
| LLM 聚合 | 65.3 | 47.6 | 33.2 | 24.8 | 77.1 | 62.9 | 55.1 |
| 朴素贝叶斯 | 68.5 | 50.0 | 41.6 | 36.0 | 88.0 | 73.6 | 65.9 |
| BayesPath | **92.6** | **83.5** | **77.8** | **75.3** | **94.4** | **85.8** | **83.4** |
| 相对 LLM 的差距 | +27.3 | +35.9 | +44.7 | +50.5 | +17.3 | +22.9 | +28.3 |

### D.4 反转视图顺序

答案应取决于视图显示的内容，而不是读取它们的偶然顺序。贝叶斯法则对顺序不变：以相反顺序读取相同观察不会改变 BayesPath 的任何答案，这与 LLM 聚合不同（表 S13）。

**表 S13. 反转视图顺序。** 以相反顺序读取观察时发生改变的答案比例；↓ 越低越好。三个种子的平均（%）。EVQA：ExpertVQA；SB：SlideBench。

| 规则 | TCGA ↓ | GTEx ↓ | PANDA ↓ | EVQA ↓ | SB ↓ |
|---|---:|---:|---:|---:|---:|
| LLM 聚合（Qwen3-4B） | 31.7 | 31.1 | 32.7 | 26.1 | 20.8 |
| LLM 聚合（Qwen3.8-27B） | 7.2 | 9.7 | 26.1 | 13.0 | 13.1 |
| 朴素贝叶斯 | **0.0** | **0.0** | **0.0** | **0.0** | **0.0** |
| BayesPath | **0.0** | **0.0** | **0.0** | **0.0** | **0.0** |

### D.5 信念选择看哪里

在 $20\times$ 下，由信念选择的视图比问题相似度视图更常指向真实答案（表 S14），且远高于随机水平。

**表 S14. $20\times$ 下的信念引导视图（三个种子合并，%）：观察指向真实答案的视图比例。** 相似度视图按与问题的相似度对 $20\times$ 视图排序（表 2）。标签仅用于本分析。

| $20\times$ 视图 | TCGA | GTEx | ExpertVQA | SlideBench |
|---|---:|---:|---:|---:|
| 随机（$1/K$） | 3.3 | 5.0 | 25.0 | 25.0 |
| 相似度视图 | 23.8 | 39.6 | 32.2 | 50.5 |
| BayesPath（信念） | **40.4** | **47.5** | **35.1** | **59.9** |

### D.6 信念知道应信任哪些答案

在每个任务上，BayesPath 最自信的答案都比朴素贝叶斯更准确（表 S15）；在 TCGA 上，其最自信的 20% 答案全部正确。

**表 S15. 最自信答案的准确率（按 $\max_k b(k)$ 排序）。** 三个种子的平均（%）。EVQA：ExpertVQA；SB：SlideBench；NB：朴素贝叶斯；BP：BayesPath。

| 最自信比例 | TCGA NB | TCGA BP | GTEx NB | GTEx BP | PANDA NB | PANDA BP | EVQA NB | EVQA BP | SB NB | SB BP |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10% | 93.3 | **100.0** | 87.1 | **89.5** | 23.3 | **30.0** | 59.3 | **82.1** | 68.1 | **91.7** |
| 20% | 89.4 | **100.0** | 87.5 | **94.7** | 21.4 | **30.8** | 59.0 | **70.5** | 68.1 | **84.6** |
| 30% | 80.8 | **96.5** | 87.5 | **94.7** | 23.2 | **28.8** | 59.2 | **67.5** | 68.1 | **81.4** |

## E. 可靠性感知似然

### E.1 Observer 重复其错误

偏差校正前，投票集中在少数答案上：在 TCGA 上，44.4% 投票给肺腺癌，而该标签仅占切片的 5.4%；在 GTEx 上，20.5% 投票给肌肉，而该标签占 4.7%。同一个错误答案也会在一张切片内重复出现（表 S16）。从这些相同的观察出发，BayesPath 在 TCGA 上达到 75.3%，在 GTEx 上达到 83.4%。

**表 S16. Observer 重复其错误。** 每个视图投票给 Verifier 得分最高的答案。Slides：至少三个视图投票给同一错误答案的切片比例（%）。Views：每张切片中投票给最常见错误答案的平均视图数。三个种子的平均。

| 指标 | TCGA | GTEx | PANDA | ExpertVQA | SlideBench |
|---|---:|---:|---:|---:|---:|
| Slides（%） | 90.0 | 80.5 | 95.1 | 93.2 | 87.3 |
| Views | 11.7 | 7.6 | 9.6 | 10.4 | 9.1 |

### E.2 似然的各个部分

表 S17 依次加入似然的各个部分。每一部分都改善每个任务。

**表 S17. 切片分类上的似然各部分（BACC，%）。** BC：偏差校正。BE：有界证据 (a)。CM：混淆矩阵，即混淆感知证据 (b)。三个种子的平均。

| 似然 | BC | BE | CM | TCGA | GTEx | PANDA |
|---|---:|---:|---:|---:|---:|---:|
| 原始乘积 | | | | 20.9 | 54.6 | 21.8 |
| 朴素贝叶斯 | ✓ | | | 36.0 | 65.9 | 21.9 |
| 有界证据 (a) | ✓ | ✓ | | 73.0 | 79.8 | 26.2 |
| BayesPath (b) | ✓ | ✓ | ✓ | **75.3** | **83.4** | **28.2** |

### E.3 无标签统计量

答案偏差和 $B$ 只需要具有相同候选的未标注切片。我们测试了两个来源（表 S18）：测试切片的另一半（默认；TCGA 上 75.3 BACC），以及切片 VQA 任务中 253 张与分类集不重叠的 TCGA 切片（74.2）。

**表 S18. 来自其他切片的无标签统计量（BACC，%）。** 答案偏差和 $B$ 从测试切片的另一半（默认）或仅从切片 VQA 任务的 TCGA 切片估计，后者与分类集不重叠。GTEx 没有此类切片。三个种子的平均。

| 估计来源 | TCGA | GTEx |
|---|---:|---:|
| 测试切片的另一半（BayesPath） | **75.3** | **83.4** |
| 切片 VQA 任务的 253 张切片 | 74.2 | – |

### E.4 无标签混淆的质量

**当没有观察命名答案时。** 在 TCGA、GTEx 和 PANDA 切片中，分别有 17.0%、11.1% 和 7.5% 的情况下没有任何视图投票给真实答案，因此有界证据 (a) 没有可支持的对象。混淆矩阵把这些投票解读为真实组织的典型误读（图 S1）：在这些切片上，BayesPath 在 TCGA、GTEx 和 PANDA 上分别正确 38.9%、44.7% 和 32.0%，而仅用 (a) 时为 23.0%、17.3% 和 14.0%。

**与真实混淆的一致性。** $B$ 在无标签下估计，却与留出切片上投票的真实混淆相符：其非对角元素在 TCGA 上相关 $r=0.78$，在 GTEx 上 $r=0.75$（表 S19）。

**表 S19. 无标签混淆对比真实混淆。** $B$ 在一半切片上无标签估计，与另一半切片上投票的真实混淆比较（标签仅用于此项检查）。$r$：非对角元素的 Pearson 相关；cos：各行的余弦相似度；KL：各行的 KL 散度。

| 任务 | $r$ ↑ | cos ↑ | KL ↓ |
|---|---:|---:|---:|
| TCGA | 0.78 | 0.83 | 0.27 |
| GTEx | 0.75 | 0.91 | 0.18 |

### E.5 重复视图

相似组织的重复视图不应改变答案。我们将一条观察复制 16 次；这些副本不增加信息，因此理想情况下不应有任何答案改变。BayesPath 改变的答案远少于朴素贝叶斯和 LLM 聚合（表 S20）。

**表 S20. 重复视图。** 将一条观察复制 16 次时发生改变的答案比例（切片分类，%）；↓ 越低越好。三个种子的平均。

| 规则 | TCGA ↓ | GTEx ↓ | PANDA ↓ |
|---|---:|---:|---:|
| LLM 聚合 | 15.5 | 8.6 | 27.0 |
| 朴素贝叶斯 | 59.4 | 30.7 | 48.6 |
| BayesPath | **8.9** | **5.8** | **6.1** |

### E.6 校准

在相同证据上，朴素贝叶斯几乎总是很确定，却远不那么经常正确；而 BayesPath 在每个任务上都校准良好（表 S21）。

**表 S21. 相同证据上最终信念的校准；↓ 越低越好。** ECE：答案置信度的十个分箱；Brier：完整信念的平方误差。三个种子的平均。EVQA：ExpertVQA；SB：SlideBench。

| 指标 | 方法 | TCGA | GTEx | PANDA | EVQA | SB |
|---|---|---:|---:|---:|---:|---:|
| ECE ↓ | 朴素贝叶斯 | 0.527 | 0.331 | 0.671 | 0.545 | 0.436 |
| | BayesPath | **0.103** | **0.066** | **0.127** | **0.116** | **0.088** |
| Brier ↓ | 朴素贝叶斯 | 1.09 | 0.67 | 1.40 | 1.09 | 0.87 |
| | BayesPath | **0.44** | **0.28** | **0.85** | **0.66** | **0.55** |

## F. 与病理基础模型的结合

### F.1 更强的编码器

表 S23 给出了表 4 以及三次种子的标准差。

**表 S22. 切片分类上的其他 Observer（BACC，%）：在不训练的情况下替换三个智能体的 Observer。** 三个种子的平均。

| Observer | PathAgent TCGA | PathAgent GTEx | PathNavigate TCGA | PathNavigate GTEx | BayesPath TCGA | BayesPath GTEx |
|---|---:|---:|---:|---:|---:|---:|
| Patho-R1-7B（默认） | 14.5 | 45.0 | 6.2 | 33.3 | **75.3** | **83.4** |
| Quilt-LLaVA [34] | 6.8 | 33.4 | 4.4 | 11.9 | **71.5** | **84.0** |
| PathGen-LLaVA [38] | 13.0 | 53.3 | 6.8 | 41.5 | **72.1** | **84.9** |

**表 S23. 更强的编码器：表 4 加三次种子的均值 ± 标准差（%）。** EVQA：ExpertVQA；SB：SlideBench。

| 方法 | TCGA | GTEx | PANDA | EVQA | SB |
|---|---:|---:|---:|---:|---:|
| PathAgent | 15.7±2.5 | 43.4±5.5 | 22.1±1.5 | 41.9±2.1 | 54.5±1.5 |
| PathNavigate | 6.3±1.5 | 30.8±3.0 | 18.8±0.9 | 47.1±0.5 | 58.0±0.6 |
| BayesPath | **78.7±1.0** | **86.4±0.3** | **25.7±0.6** | **48.2±5.0** | **58.9±2.0** |

### F.2 其他 Observer

对每个 Observer，BayesPath 的准确率都远高于两个智能体（表 S22）。

## G. 定性评估

在另外两张切片上，BayesPath 按可靠性权衡每个视图并正确作答（图 S4）。

**图 S4. BayesPath 的更多证据轨迹。** 上图，有界证据：被读成星状瘢痕（stellate scar）、支持局灶性结节性增生的视图几乎不降低肝细胞癌的信念，而恶性特征的视图（小梁超过三个细胞厚、核异型）和一个无纤维间隔的 $20\times$ 视图将其提高（0.25→0.72）。下图，混淆感知证据：大多数视图被读成肺腺癌。无标签混淆表明，前列腺腺癌切片的视图投票给肺腺癌的频率（60%）高于肺腺癌切片（54%）或葡萄膜黑色素瘤切片（25%），因此这些投票提高前列腺腺癌（0.38→0.49）。

**图中文字（图 S4）**：

- 上部（切片 VQA · SlideBench）：问题“根据肝第 8 段（S8）病变的组织学特征，诊断是什么？”真实答案：肝细胞癌。初始信念：肝细胞癌、局灶性结节性增生、转移性腺癌、胆管癌各 0.25。视野 4（5×）：“中央星状瘢痕” → 信念下降（▼）；视野 8（5×）：“星状瘢痕、放射状间隔” → 信念下降（▼）；视野 10（5×）：“小梁厚度超过 3 个细胞、核异型” → 信念上升（▲）；视野 21（20×）：“规则小梁模式、无纤维间隔” → 信念上升（▲）。领先的诊断发生逆转。最终信念：肝细胞癌 0.72，局灶性结节性增生 0.23。BayesPath 回答“肝细胞癌 ✓”。
- 下部（切片分类 · TCGA）：问题“这张组织病理学图像的原发诊断是什么？”真实答案：前列腺腺癌。初始信念：前列腺腺癌 0.38、葡萄膜黑色素瘤 0.24、胆管癌 0.11，另有 27 种类型。视野 4、6、10、13（均为 5×）均被读成“肺腺癌……”（分别为浸润性恶性腺体、腺样结构、浸润性恶性腺体、腺体增生），每次均使前列腺腺癌信念上升（▲）。最终信念：前列腺腺癌 0.49，葡萄膜黑色素瘤 0.20。BayesPath 回答“前列腺腺癌 ✓”。
