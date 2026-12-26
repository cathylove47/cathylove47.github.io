# 120｜BayesPath：用可靠性感知贝叶斯更新取代 LLM 聚合的免训练 WSI Agent

**论文**：BayesPath: Reliability-Aware Bayesian Reasoning for Whole-Slide Pathology Agents  
**作者**：Bryan Wong、Xun Xu、Jongwoo Kim、Huazhu Fu、Nancy F. Chen、Mun Yong Yi（KAIST；A*STAR IAIC / CFAR）  
**发表**：arXiv:2611.33935v1（2026-11-25；录用状态未确认）  
**定位**：免训练 WSI Agent。保留对候选答案的显式信念 $b_t(k)$，用可靠性感知似然更新信念，并让信念统一负责“下一眼看哪里”和“什么时候停”；分类与 VQA 分别走混淆感知更新和有界证据更新两条分支。  
**精读核验**：2026-12-26 阅读 arXiv v1 PDF 全文与补充材料；表 1–4、图 1–4、算法 S1 与附录数字均按论文报告抄录；未运行官方代码、未复现实验，代码链接为论文首页给出的地址。

## 原文摘要

> Diagnosing whole-slide images (WSIs) requires hypothesis-driven reasoning: pathologists form a differential diagnosis, seek discriminative evidence, weigh its reliability, and stop once it suffices. However, existing training-free WSI agents lack an explicit framework for such reasoning. They typically use a large language model (LLM) to aggregate the region descriptions of a multimodal LLM (MLLM), without a belief over the candidates or regard for the descriptions’ reliability. Consequently, a repeated model error counts as independent evidence for an incorrect diagnosis. We introduce BayesPath, a training-free WSI agent that casts the pathologist’s Scan–Look–Weigh–Decide process as reliability-aware Bayesian reasoning. An explicit belief over the candidates is updated with each observation through a reliability-aware likelihood and guides where to look next and when to stop. This likelihood corrects for the models’ answer bias, discounts correlated observations, and captures diagnostic confusions estimated without labels. The updates form an interpretable evidence trail of how each observation shapes the belief. On five MultiPathQA tasks spanning slide classification and slide VQA, BayesPath achieves the highest average accuracy among training-free agents, 58.6% against 34.1% for the next best, with large gains on slide classification. On identical observations, Bayesian updating outperforms LLM aggregation on average, even with a larger LLM. BayesPath’s belief is also better calibrated than naive Bayes, so uncertain cases can be deferred to pathologists. Code is available at https://github.com/bryanwong17/BayesPath.

*来源：arXiv:2611.33935v1 官方摘要，逐字未删改。*

## 中文摘要

全视野数字病理切片（WSI）诊断需要假设驱动的推理：病理医生先低倍浏览形成候选鉴别，再寻找能区分候选的形态学证据，衡量证据的可靠性，并在证据足够时停止。现有免训练 WSI Agent 通常让多模态大模型（MLLM）逐视野写观察，再由大语言模型（LLM）聚合观察，既没有对候选答案的显式信念，也不考虑观察之间的相关性；结果同一系统性误读在多视野重复出现时，会被 LLM 当成多条独立证据，最终“自信地答错”。本文提出免训练的 BayesPath，把看片过程写成 Scan–Look–Weigh–Decide 四阶段可靠性感知贝叶斯推理：显式信念由可靠性感知似然逐步更新，并反过来决定下一视野和停止时机。该似然校正模型答案偏差、用有界证据压低同片相关视野的重复计数，并在分类任务中从无标签切片估计混淆矩阵，把“把卵巢癌读成肺腺癌”这类系统性混淆转化为可用证据。五个 MultiPathQA 任务上，BayesPath 在免训练 Agent 中平均准确率最高（58.6%，次优 34.1%）；在相同观察上，贝叶斯更新平均优于 LLM 聚合，即使把 LLM 换大；信念也比朴素贝叶斯校准得更好，便于把不确定病例留给病理医生。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | WSI 诊断是假设驱动的：先低倍扫描形成候选鉴别，再找判别证据、评估证据可靠性、证据够了就停
现有做法 | 免训练 WSI Agent 让 MLLM 逐视野描述，再由 LLM 汇总观察并自行决定是否续看
关键缺口 | 没有对候选答案的显式信念；每个观察都被当作独立、可靠的新证据
核心矛盾 | 同一切片、同一个 MLLM 会重复同一误读，LLM 却把重复错误累加成“更多证据”，并且容易过早停手
本文切口 | 用显式贝叶斯信念同时驱动“看哪里、如何加权证据、何时停止”，把 LLM 聚合换成可解释的信念更新
```

**图意说明**：这条链说明现有免训练 WSI Agent 的问题不只是“模型看得不够”，而是“推理层没有信念、也不区分证据可靠性”。BayesPath 的切入点是在不训练模型的前提下重写聚合、选视野和停止规则。

### 论文框架图

```pipeline
输入 | 问题 $x$、候选集 $H=\{h_1,\dots,h_K\}$、缩略图 $v_0$、5× 视野网格 $\mathcal F$ 及每个视野的 4×4 个 20× 子视野
Scan | 病理编码器给每个 5× 视野打分，除以候选平均分后在视野上取平均，得到初始信念 $b_{-1}$
Look | 按归一化熵 $\widetilde H(b)$ 在“survey 新组织”与“test 候选对对手”间切换；test 时用 Thompson 采样抽候选并选最判别视野
Weigh | Observer 写观察 $o_t$，Verifier 给候选打分；先做答案偏差校正，分类走混淆感知证据 $L^{\text{conf}}$，VQA 走有界证据 $L^{\text{bound}}$
Decide | 每步后检查 $\max_k b_t(k)$ 是否达到阈值 $\tau$ 或预算 $T$；达到则输出答案与证据轨迹，否则回到 Look
```

**图意说明**：数据流从“扫描建立初始信念”开始，之后每一轮由 Look 选视野、Weigh 更新信念、Decide 判断是否停止，形成闭环。分类与 VQA 的唯一结构分叉在 Weigh：前者可利用其他切片的无标签统计，后者只能使用本切片内部证据。

**原图图注中译**：Figure 2 给出 BayesPath 总览——(1) Scan 形成初始信念；(2) Look 在信念分散时 survey，在信念收窄时 test 头部候选；(3) Weigh 校正 Verifier 的答案偏差，并对相关视野使用有界证据 (a)、对系统性混淆使用混淆感知证据 (b)；(4) Decide 在最高信念达到 $\tau$ 或预算耗尽时回答，否则读取下一个视野。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> BayesPath 的核心不是“再训一个更强的病理模型”，而是把免训练 WSI Agent 的推理层从“LLM 自由聚合文本观察”改成“显式候选信念 + 可靠性感知贝叶斯更新”。它最硬的证据是 Table 2 的受控消融：同样的观察交给 LLM 聚合平均只有 40.2%–46.3%，交给贝叶斯更新并加可靠性修正可到 58.6%。

**一句话结论**：在冻结病理编码器、病理 MLLM 和文本重排器三件套的前提下，BayesPath 用四阶段信念更新显著抬高了免训练 WSI Agent 的分类准确率，并让置信度更可信。

**它解决了什么**：

1. **没有显式信念**：PathAgent 这类方法靠 LLM 判断“证据是否足够”，结果在 TCGA 上 68% 的问题第一轮就停，停下来的答案只有 25.1% 正确（Sec. 4.3）。BayesPath 用 $\max_k b_t(k)\ge\tau$ 给出可校准的停止条件。
2. **没有可靠性感知**：已有 Agent 把每个视野的观察当作独立证据。TCGA 上有 44% 的视野都投给肺腺癌，而肺腺癌只占 5% 的切片标签（Supp. E.1）；PathAgent 和 PathNavigate 分别对 50% 与 54% 的 TCGA 切片预测肺腺癌（Sec. 4.2）。BayesPath 用偏差校正和混淆矩阵压低这种系统性误读。
3. **重复误读被当成新证据**：朴素贝叶斯同样会把同一误读重复相乘，导致过度自信（Table 3 的 ECE 高达 0.527）。BayesPath 用有界证据与混淆感知证据修正这一点。

**结果速览**：Table 1 中 BayesPath 在五个任务上的平均成绩为 58.6%，比最强免训练 Agent PathAgent 高 24.5 个百分点，比最强 MLLM Qwen3.8-27B 高 30.1 个百分点；增益主要来自分类任务（TCGA 75.3%，GTEx 83.4%），在 ExpertVQA 与 SlideBench 上的提升相对温和。Table 2 进一步显示，在相同观察上，即使把 LLM 换成约 7 倍大的 Qwen3.8-27B，LLM 聚合仍平均落后 12.3 个百分点。

**推荐理由**：这篇论文把“WSI Agent 应该如何维护信念、如何处理相关证据、何时停”讲得非常完整，公式、假设、消融和校准指标都齐；对于正在做 PathAgent / WholeSight / QCAgent 这条线的人来说，它提供的是可以直接替换的**推理层**，而不是又一个 backbone。建议把它当作 WSI Agent 方法论文的必读，重点看 Table 2 和 Sec. 3.3。

## 2. 问题及研究位置

### 2.1 问题形式化

给定问题 $x$、候选答案集合 $H=\{h_1,\dots,h_K\}$、切片缩略图 $v_0$、低倍 5× 视野集合 $\mathcal F$、以及每个 5× 视野下 4×4 个 20× 子视野；其中恰有一个候选 $h_k$ 是正确答案。免训练 Agent 需要在不更新模型权重的前提下选择视野、读取观察、组合证据并输出：

- 预测答案 $\hat y$；
- 最终信念 $b_{t^\star}(k)$（候选上的概率分布）；
- 一条可复查的证据轨迹 $\{(v_s, o_s, b_s)\}_{s=0}^{t^\star}$。

这与“直接让 MLLM 看缩略图”或“训练一个切片级分类器”不同：它的监督信号不是标签，而是每步观察对候选信念的更新。

### 2.2 现有路线与缺口

论文把 WSI 方法分成两条主线（Sec. 1、Sec. 2.1–2.2）：

| 路线 | 代表 | 输入与做法 | 缺口 |
|---|---|---|---|
| 直接预测 | 切片级 MIL 模型、Quilt-LLaVA、Patho-R1 等 MLLM | 从缩略图、固定 patch 或聚合特征一次性作答 | 不主动探索高倍区域；没有可靠性估计与多步更新 |
| 学习式导航 Agent | AdaptivePath、PathPilot 等 | 从人工导航指令或病理医生看片记录中学习看哪里 | 导航监督昂贵，需要收集路径数据 |
| 免训练 WSI Agent | GIANT、PathAgent、PathNavigate | 冻结模型逐区域取观察，再由 LLM 聚合观察 | 无显式候选信念；把同片视野当独立证据；PathAgent 靠 LLM 判断停止，PathNavigate 固定 15 视野预算 |

**为什么现有 LLM 聚合会失败**：同一切片的不同视野看到的是同一组织，由同一个 MLLM 描述，因此一次系统性误读会在多个视野重复；LLM 缺乏跨案例的偏差统计，也没有显式的概率模型，只能把“多次都这么说”当一致证据。论文给出的两个诊断数字非常直观：

- PathAgent 在 TCGA 的 68% 问题上第一轮就停止，而这些答案只有 25.1% 正确（Sec. 4.3）。
- PathAgent 与 PathNavigate 在 TCGA 上分别预测 50% 与 54% 的切片为肺腺癌，而真实标签中只有 5%（Sec. 4.2）。

### 2.3 本文定位

BayesPath 位于“免训练 WSI Agent”这条线的推理层（Sec. 3、Fig. 1–2）：

- **不改模型权重**：CONCH 作编码器、Patho-R1-7B 作 Observer、Qwen3-Reranker-4B 作 Verifier，三者全部冻结。
- **改的是状态与更新规则**：用显式信念替代自然语言证据记录；用可靠性感知似然替代 LLM 直接聚合；用信念替代 LLM 判断“看哪里、何时停”。
- **与 Agent 路线的关系**：它不训练导航器，但把“信念”变成了导航信号；因此可以和 PathAgent 的 Navigator 思路、WholeSight 的在线 RL 路线以及 QCAgent 的清单质控路线组合。

> [!NOTE]
> 论文把 Table 1 中的设置称为“zero-shot comparison”，这里的“zero-shot”指**不使用标签训练任何模型**。但在切片分类任务中，BayesPath 的初始信念与混淆矩阵需要同一任务的其他**无标签切片**来估计（经两折交叉拟合）；这与“每张切片独立零样本推理”不是一回事。切片 VQA 没有同候选集的其他切片可用，才完全不使用跨切片统计。

## 3. 核心方法和数据流

BayesPath 的核心转换是：把“读一堆观察，让 LLM 写答案”改写成“在候选答案上维护一个概率分布，让每一条观察按可靠性似然更新它，再由分布决定下一步看哪里以及何时停”。

```pipeline
Scan | 用冻结编码器给所有 5× 视野打分，经候选偏差校正后平均，得到初始信念 $b_{-1}(k)$
Look | 根据当前信念的归一化熵决定 survey 或 test；test 时按信念抽样候选，选最能区分该候选与对手的 5×/20× 视野
Weigh | Observer 将视野写成自由文本观察；Verifier 给每个候选打分；先除答案偏差，再按任务分支计算 $L^{\text{conf}}_{tk}$ 或 $L^{\text{bound}}_{tk}$
Decide | 用 $b_t(k)\propto b_{t-1}(k)L_{tk}/L_{t-1,k}$ 递推更新；若 $\max_k b_t(k)\ge\tau$ 或读完 $T$ 个视野则输出答案，否则回到 Look
Evidence trail | 记录每个视野的坐标、倍率、观察，以及它让哪些候选信念上升或下降
```

### 3.1 Scan：低倍视野形成初始信念

编码器给每个 5× 视野 $f$ 一个候选概率：

$$q^{\text{enc}}(k\mid f)=\frac{\exp\!\left(\kappa\cos(e(f),e(h_k))\right)}{\sum_{j=1}^{K}\exp\!\left(\kappa\cos(e(f),e(h_j))\right)}.$$

其中 $e(\cdot)$ 为图像或文本嵌入，$\kappa$ 为编码器的 logit 尺度，$\cos$ 为余弦相似度；它衡量“视野 $f$ 有多像候选 $h_k$ 的文本描述”（Sec. 3.1, Eq. (2)）。

由于编码器本身会偏好某些答案，直接用 $q^{\text{enc}}$ 会把“模型偏好”误当“图像证据”。因此对每个候选 $k$，除以它在**其他切片**上的平均得分 $\bar q^{\text{enc}}_k$，再对所有 5× 视野取平均：

$$b_{-1}(k)\propto\lambda^{\text{scan}}_k=\frac{1}{|\mathcal F|}\sum_{f\in\mathcal F}\frac{q^{\text{enc}}(k\mid f)}{\bar q^{\text{enc}}_k}.$$

这里 $\lambda^{\text{scan}}_k$ 是低倍扫描对候选 $k$ 的似然比，归一化后得到初始信念 $b_{-1}(k)$（Sec. 3.1, Eq. (3)）。$\bar q^{\text{enc}}_k$ 在分类任务中由同任务另一半切片的无标签统计估计；在切片 VQA 中因为没有其他切片共享同一候选集，初始信念取均匀分布，$\bar q^{\text{enc}}_k$ 也按均匀处理。

### 3.2 Look：survey 新组织，或 test 某候选对对手

Look 在每次读取新视野前，先用当前信念 $b=b_{t-1}$ 决定“是广泛调查还是定向检验某候选”（Sec. 3.2）：

$$\widetilde H(b)=-\frac{1}{\log K}\sum_{k=1}^{K}b(k)\log b(k),\qquad P(\text{survey})=\widetilde H(b).$$

$\widetilde H(b)$ 是归一化熵：信念越分散，越倾向 survey；信念越集中，越倾向 test（Eq. (4)）。survey 随机读一个尚未读过的 5× 视野，以免过早被初始偏见锁死，并扩展 Scan 未覆盖的组织。

test 则按当前信念抽样一个候选 $h_k$，类似 Thompson sampling：令 $k\sim b$，让每个候选按信念比例获得被检验的机会，而不是永远只检验当前第一名。候选 $h_k$ 的“对手集合” $\mathcal D$ 是信念质量累计至少达到 $m=0.95$ 的少数头部候选（至少两个）。在每个可读视野 $v$ 上计算“$h_k$ 在对手集合 $\mathcal D$ 内”的条件概率：

$$\rho_k(v)=\frac{\exp\!\left(\kappa\cos(e(v),e(h_k))\right)}{\sum_{j\in\mathcal D}\exp\!\left(\kappa\cos(e(v),e(h_j))\right)},\qquad f^\star=\arg\max_{f\in\mathcal O}\rho_k(f).$$

$\mathcal O$ 是仍有可读视野的 5× 视野集合。若 $f^\star$ 还没读过，就直接读它的 5× 视野；否则在该 5× 视野下选未读的 20× 子视野中 $\rho_k$ 最高的那个（Eq. (5)）。这一步让“信念”不仅汇总证据，也实际引导放大位置。

选出视野 $v_t$ 后，Observer 接收视野图像、坐标、倍率、问题与候选列表，写出一段自由文本观察 $o_t$。

### 3.3 Weigh：可靠性感知似然（分类与 VQA 的分叉）

这是全文的核心。Weigh 先把 Verifier 的原始分数转为“去除答案偏差后的似然比”，再按任务分支选择证据聚合方式（Sec. 3.3, Eq. (6)–(11)）。

#### （1）所有模型先做答案偏差校正

把模型的归一化分数 $q(k\mid o)$ 视为模型在其隐含先验 $\bar q$ 下的后验，除以先验得到似然比：

$$\lambda_k(o)=\frac{q(k\mid o)}{\bar q_k}.$$

$\lambda_k(o)>1$ 表示该观察比该模型的一条典型观察更支持 $h_k$；$\lambda_k(o)=1$ 表示没有增量证据（Eq. (6)）。$\bar q_k$ 同样由其他同候选集切片的无标签平均分数估计；VQA 中取均匀。

对观察 $o_t$，Verifier 对每个候选 $h_k$ 读入问题、观察与候选，输出“yes”概率 $p_{\text{yes}}(o_t,h_k)$（Supp. A.5）。先按候选归一化，再除以 Verifier 的答案偏差：

$$q(k\mid o_t)=\frac{p_{\text{yes}}(o_t,h_k)}{\sum_{j=1}^{K}p_{\text{yes}}(o_t,h_j)},\qquad \lambda_{tk}=\frac{q(k\mid o_t)}{\bar q_k}.$$

这一步解决的是“Verifier 固定偏好某几个答案”的问题（Eq. (7)）。

#### （2）分支 A：切片 VQA 的有界证据

同一切片的 $T+1$ 个视野（含缩略图）看到同一组织，且由同一个 Observer 描述，彼此高度相关。若像朴素贝叶斯那样把似然比直接连乘，重复的同一误读会被算成多份独立证据。

论文借用 WSI 多示例学习（MIL）的“bag 假设”：假设 $T+1$ 个视野中恰有一个随机位置承载切片的关键证据，其余视野来自不依赖答案的背景分布。于是把已读视野的似然比与未读视野的默认值 $1$ 一起平均：

$$L^{\text{bound}}_{tk}=1+\frac{1}{T+1}\sum_{s=0}^{t}\left(\lambda_{sk}-1\right).$$

$T+1$ 是视野总预算，未读视野贡献 $\lambda=1$；该式对视野顺序不变，并且低于任何单个视野支持 $h_k$ 的最大似然比——重复的相似视野最多只算一次（Eq. (8)，推导见 Supp. A.6）。它本质上是一种温度固定的退火贝叶斯更新，指数 $1/(T+1)$ 由预算决定，而不是调出来的超参数。

#### （3）分支 B：切片分类的混淆感知证据

分类任务中，同一任务的所有切片共享同一个候选集（例如 TCGA 的 30 种癌），因此可以从**无标签的其他切片**估计 Observer 的系统性混淆矩阵。先把每个视野压成“投票”：

$$c_t=\arg\max_k\lambda_{tk},\qquad B_{kj}=\Pr(c=j\mid h_k).$$

$B_{kj}$ 表示真实类别为 $h_k$ 的切片上，一个视野投票给 $h_j$ 的概率（Sec. 3.3(b)）。$B$ 用 EM 从无标签切片估计：令 $F_{ij}$ 为切片 $i$ 的视野中投给 $j$ 的比例，$W_{ik}$ 为切片 $i$ 属于候选 $k$ 的潜变量概率，从初始信念 $W_{ik}=b_{-1}^{(i)}(k)$ 出发交替执行：

$$W_{ik}\propto b^{\,(i)}_{-1}(k)\exp\!\left(\sum_{j=1}^{K}F_{ij}\log B_{kj}\right),$$

$$B_{kj}\propto\frac{1}{K}+\sum_{i}W_{ik}F_{ij}.$$

E 步利用当前混淆矩阵反推每张切片的类别分布，M 步再用这些分布加权重估混淆矩阵的每一行，并加上 $1/K$ 的伪计数防止零概率（Eq. (9)，Supp. A.7）。估计采用两折交叉拟合：每半切片只使用另一半的无标签统计来预测，避免切片本身进入自己的统计量（Supp. B.5）。

得到 $B$ 后，一个投票不再只支持它字面指向的候选，而是按“在各候选下出现该投票的概率”支持所有候选。比如在 Fig. 2(b) 的例子中，卵巢切片有 41% 的视野投票给“肺”，子宫切片只有 14% 的视野这样做，因此一个“肺”投票反而支持卵巢。拼接多个相关视野时，同样用 $1/(T+1)$ 幂次做退火：

$$L^{\text{conf}}_{tk}=\prod_{s=0}^{t}B_{k c_s}^{\,1/(T+1)}.$$

与有界证据一样，它顺序不变、有界，未读视野不贡献证据（Eq. (10)，Supp. A.6）。在分类任务中最终使用 $L^{\text{conf}}_{tk}$；在 VQA 中使用 $L^{\text{bound}}_{tk}$。

#### （4）分支对照

| 维度 | 切片分类（TCGA / GTEx / PANDA） | 切片 VQA（ExpertVQA / SlideBench） |
|---|---|---|
| 候选集 $H$ | 同一任务的每张切片共享同一组候选（$K=30/20/6$） | 每个问题有自己的候选集（$K=4$） |
| 初始信念 | 由编码器 5× 视野得分与候选偏差 $\bar q^{\text{enc}}_k$ 计算 | 没有跨切片统计，初始信念均匀 |
| 可估计的统计 | 编码器偏差、Verifier 偏差、混淆矩阵 $B$ 均可从同任务无标签切片估计 | 没有其他切片共享候选集，$\bar q$ 取均匀，不能估计 $B$ |
| 使用的似然 | 混淆感知证据 $L^{\text{conf}}_{tk}$ | 有界证据 $L^{\text{bound}}_{tk}$ |
| 对应 Table 2 记号 | CE（Confusion-aware evidence，分类） | BE（Bounded evidence，VQA） |

> [!WARNING]
> “免标签”不等于“免任务统计”。分类分支的 $B$ 与两个 $\bar q$ 需要**同候选集的未标注切片**；若换到新医院、新候选列表或类别定义变化，必须重新收集无标签切片并重估。VQA 分支不依赖 $B$，但它的初始信念也是均匀的，失去了低倍扫描的跨案例校准优势。

#### （5）序列更新

把初始信念与当前累计证据结合，并对已读证据与上一时刻证据作比，可得：

$$b_t(k)\propto b_{t-1}(k)\frac{L_{tk}}{L_{t-1,k}},\qquad L_{-1,k}=1.$$

这里 $L_{tk}/L_{t-1,k}$ 是第 $t$ 个视野带来的**增量证据**：被它相对支持的候选信念上升，其余候选下降（Eq. (11)）。初始信念 $b_{-1}$ 在比值中消去，因此每一步只需要维护当前信念与累计似然。

> [!TIP]
> 可以把 $L^{\text{bound}}$ 理解为“对重复证据做自动降权”：无论同一误读出现多少次，累计似然不会超过单个最强证据；而 $L^{\text{conf}}$ 进一步把“模型会把 A 错看成 B”这件事编码进去，让某些错误投票反而成为正确候选的间接证据。

### 3.4 Decide：信念达到阈值或预算耗尽就回答

在 Scan 之后以及每读一个视野之后，检查最高候选信念是否达到阈值 $\tau$；若达到，或已达到视野预算 $T$，就停止并输出：

$$t^\star=\min\left\{t\ge -1:\ \max_k b_t(k)\ge\tau\ \text{or}\ t=T\right\},\qquad \hat y=\arg\max_k b_{t^\star}(k).$$

论文对所有五个任务统一取 $T=25$、$\tau=0.95$、$m=0.95$（Sec. 3.4, Eq. (12)；Supp. B.3）。停止时同时输出每个已读视野及其对信念的改变，构成可审计的证据轨迹。

> [!NOTE]
> 论文在 Supp. A.8 说明：Look 的选择规则和 Decide 的停止规则都只依赖已经观察到的数据 $D_t$，因此在这个信念模型下不需要为“自适应停手”额外做校正；阈值在 $0.7$ 到 $0.99$ 之间变化时，五个任务上每道题的最终答案都不变（Supp. B.3）。

## 4. 论文证据与实验范围

### 4.1 数据集与指标

五个任务全部来自公开 MultiPathQA（Supp. B.1, Table S3）：

| 任务 | 问题类型 | 候选数 $K$ | 题数 | 切片数 | 指标 |
|---|---|---:|---:|---:|---|
| TCGA | 癌症类型 | 30 | 221 | 221 | BACC |
| GTEx | 正常组织器官 | 20 | 190 | 190 | BACC |
| PANDA | 前列腺癌 ISUP 分级 | 6 | 196 | 196 | BACC |
| ExpertVQA | 病理医生撰写的问题 | 4 | 128 | 76 | ACC |
| SlideBench | SlideBench-VQA（TCGA） | 4 | 197 | 183 | ACC |

- **BACC**：平衡准确率，即各类别准确率的平均；在类别不均衡的 TCGA、GTEx 上比普通 ACC 更严格。
- **ACC**：常规准确率，用于四个选项的 VQA 任务。
- **ECE（Expected Calibration Error）**：按最终答案置信度 $\max_k b_{t^\star}(k)$ 分 10 个等宽箱计算，越低越好（Supp. B.1）。
- **AURC（Area Under Risk–Coverage Curve）**：选择性预测指标，越低越好；LLM 聚合没有概率置信度，论文按“支持该答案的观察比例”排序（Supp. B.1）。

### 4.2 Table 1：与现有方法的整体对比

Table 1 汇总五个任务的零样本（无标签训练）结果，分类报告 BACC、VQA 报告 ACC，均为三次运行均值与标准差（Sec. 4.1–4.2, Table 1）：

| 类别 | 方法 | 骨干/输入 | TCGA (BACC) | GTEx (BACC) | PANDA (BACC) | ExpertVQA (ACC) | SlideBench (ACC) | 平均 |
|---|---|---|---:|---:|---:|---:|---:|---:|
| 通用 MLLM | Pixtral-12B | Mistral-NeMo-12B，缩略图 | 5.1±1.2 | 11.0±3.7 | 15.0±2.3 | 35.2±2.1 | 45.5±1.9 | 22.4±2.0 |
| 通用 MLLM | Gemma-3-27B | 缩略图 | 7.6±0.4 | 16.8±1.8 | 17.5±0.8 | 37.2±2.5 | 30.5±3.2 | 21.9±0.0 |
| 通用 MLLM | Qwen3.8-27B | 缩略图 | 8.3±3.6 | 29.0±4.5 | 18.2±1.7 | 41.7±1.6 | 45.5±0.6 | 28.5±0.5 |
| 医学 MLLM | LLaVA-Med-7B | Mistral-7B，缩略图 | 2.9±0.4 | 6.9±1.9 | 10.2±1.3 | 29.7±1.4 | 31.8±0.3 | 16.3±0.6 |
| 医学 MLLM | Quilt-LLaVA-7B | LLaVA-1.5-7B，缩略图 | 3.1±1.3 | 9.3±0.4 | 14.2±1.9 | 43.0±1.6 | 42.0±3.1 | 22.3±1.6 |
| 医学 MLLM | MedGemma-27B | Gemma-3-27B，缩略图 | 5.1±1.5 | 7.9±0.6 | 15.5±3.5 | 35.2±3.6 | 45.9±0.3 | 21.9±1.5 |
| 医学 MLLM | Patho-R1-7B | Qwen2.5-VL-7B，缩略图 | 4.0±0.2 | 36.2±2.4 | 15.1±6.4 | 39.8±5.5 | 41.3±1.3 | 27.3±2.4 |
| 监督 WSI 模型 | WSI-VQA | ResNet-50，整片 | 3.9±0.0 | 5.0±0.0 | 21.4±0.0 | 25.0±0.0 | 18.8±0.0 | 14.8±0.0 |
| 监督 WSI 模型 | SlideChat | CONCH+Qwen2.5-7B，整片 | 1.9±0.4 | 5.1±0.2 | 17.1±2.2 | 35.4±4.0 | 66.3±2.1∗ | 25.2±1.0 |
| 监督 WSI 模型 | WSI-LLaVA | GigaPath+Vicuna-7B，整片 | 10.1±0.8 | 16.4±0.8 | 15.3±0.9 | 38.8±1.2 | 60.1±2.6∗ | 28.1±0.5 |
| 免训练 Agent | GIANT | Patho-R1-7B，整片 | 3.7±0.4 | 10.0±2.5 | 16.3±1.6 | 37.8±6.6 | 51.3±3.0 | 23.8±2.1 |
| 免训练 Agent | PathAgent | CONCH+Patho-R1-7B+Qwen3-4B | 14.5±1.0 | 45.0±3.3 | 20.2±0.9 | 38.5±3.2 | 52.3±0.9 | 34.1±1.5 |
| 免训练 Agent | PathNavigate | CONCH+Patho-R1-7B+Qwen3-4B | 6.2±1.1 | 33.3±2.8 | 17.2±1.1 | 46.9±0.8 | 57.5±0.6 | 32.2±0.4 |
| 免训练 Agent | **BayesPath（本文）** | CONCH+Patho-R1-7B+Qwen3-4B | **75.3±0.7** | **83.4±0.9** | **28.2±0.2** | **47.7±4.3** | **58.4±0.9** | **58.6±0.9** |

∗：SlideChat 与 WSI-LLaVA 在 SlideBench 上的成绩标了星号，表示其训练数据包含同域 TCGA 数据，仅作参考，不是同条件的零样本成绩。Table 1 把 BayesPath 的骨干简写为 CONCH+Patho-R1-7B+Qwen3-4B；其中实际 Verifier 是 Qwen3-Reranker-4B（与 Qwen3-4B 同规模、同家族），见 Sec. 4.1。

**怎么读 Table 1**：

- **分类任务的差距是数量级的**：TCGA 从最强 Agent 的 14.5% 提到 75.3%，GTEx 从 45.0% 提到 83.4%，PANDA 从 20.2% 提到 28.2%。原因是分类任务中所有切片共享候选集，Observer 的系统性误读会跨视野、跨切片重复，BayesPath 的偏差校正与混淆矩阵正好对症（Sec. 4.2）。
- **VQA 任务的提升要克制看待**：BayesPath 的 47.7 / 58.4 虽然高于 PathAgent 的 38.5 / 52.3，但相对 PathNavigate 的 46.9 / 57.5 只有 0.8 / 0.9 个百分点；ExpertVQA 的标准差还达到 ±4.3。论文的“both slide VQA tasks 最高”在表上成立，但不能把它读成 VQA 上大幅领先。
- **与其他组对比要公平**：PathAgent、PathNavigate、BayesPath 使用相同的编码器与 Observer；与它们比，BayesPath 的增益来自更新规则、选视野和停止规则，而不是更强的视觉编码器。监督 WSI 模型与 MLLM 是不同输入设定（整片特征 vs 缩略图）。

### 4.3 Table 2：消融出“信念 + 可靠性 + 视野选择”各值多少

Table 2 在相同观察上比较“谁来聚合”和“各可靠性组件是否打开”，配置含义如下（Table 2、Supp. B.4、Table S6）：

- **Combine**：用 LLM 还是贝叶斯规则聚合观察；
- **BC（Bias Correction）**：候选答案偏差校正，只用 BC 时贝叶斯规则退化为朴素贝叶斯；
- **BE（Bounded Evidence）**：有界证据（Eq. (8)）；
- **CE（Confusion-aware Evidence）**：混淆感知证据（Eq. (10)）；
- **BV（Belief-guided Views）**：用信念选视野（Eq. (5)）；未勾选表示按问题相似度选视野。

| 配置 | 聚合 | BC | BE | CE | BV | TCGA | GTEx | PANDA | ExpertVQA | SlideBench | 平均 |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Qwen3-4B | LLM | — | — | — | ✓ | 24.8 | 55.1 | 21.5 | 43.8 | 55.7 | 40.2 |
| Qwen3.8-27B | LLM | — | — | — | ✓ | 36.8 | 68.0 | 22.1 | 48.7 | 55.8 | 46.3 |
| Bayes' rule | 贝叶斯 | ✓ | — | — | ✓ | 36.0 | 65.9 | 21.9 | 44.3 | 54.7 | 44.6 |
| Bayes' rule | 贝叶斯 | ✓ | ✓ | — | ✓ | 73.0 | 79.8 | 26.2 | 47.7† | 58.4† | 57.0 |
| Bayes' rule | 贝叶斯 | ✓ | ✓ | ✓ | — | 74.2 | 83.1 | 27.3 | 43.5 | 57.9 | 57.2 |
| **BayesPath** | 贝叶斯 | ✓ | ✓ | ✓ | ✓ | **75.3** | **83.4** | **28.2** | **47.7** | **58.4** | **58.6** |

†：VQA 任务在 BayesPath 中本来就用有界证据，因此这一行在 VQA 上与最终模型相同；分类任务中该行是不带混淆矩阵的 BayesPath 版本。最终行在分类任务使用 CE、在 VQA 任务使用 BE。

**逐行拆解**：

1. **LLM 聚合 vs 朴素贝叶斯**：Qwen3-4B 平均 40.2%，加 BC 的朴素贝叶斯 44.6%；说明光换成一个显式信念还不够，但已经有收益。换成 7 倍大的 Qwen3.8-27B 也只到 46.3%，仍然低于最终 BayesPath。
2. **有界证据是最大单项增益**：从 44.6% 到 57.0%，平均 +12.4 个百分点；其中 TCGA +37.0、GTEx +13.9。它解决的是“同片相关视野被重复计数”这一最大误差源（Sec. 4.4）。
3. **混淆感知证据在同一视野策略下再加分**：比较 BC+BE 行（73.0 / 79.8 / 26.2）与最终行，分类任务 TCGA/GTEx/PANDA 分别 +2.3、+3.6、+2.0，与正文“2.0–3.6 points on classification”一致（Sec. 4.4）。而在 BC+BE+CE 但改用“问题相似度选视野”的那一行，VQA 明显下降（47.7→43.5，58.4→57.9），说明 VQA 更依赖信念选视野。
4. **信念选视野值多少**：比较“BC+BE+CE 且相似度选视野”行与最终行，平均 +1.4，ExpertVQA +4.2；20× 子视野上，信念选出的视野指向真答案的比例也高于问题相似度视野：TCGA 40.4% vs 23.8%、GTEx 47.5% vs 39.6%、ExpertVQA 35.1% vs 32.2%、SlideBench 59.9% vs 50.5%（Supp. D.5）。

### 4.4 Table 3：信念的校准与选择性预测

Table 3 只评估“信念是否可信”，ECE 与 AURC 均越低越好（Sec. 4.4, Table 3）：

| 指标 | 规则 | TCGA | GTEx | PANDA | ExpertVQA | SlideBench |
|---|---|---:|---:|---:|---:|---:|
| ECE ↓ | 朴素贝叶斯 | 0.527 | 0.331 | 0.671 | 0.545 | 0.436 |
| ECE ↓ | **BayesPath** | **0.103** | **0.066** | **0.127** | **0.116** | **0.088** |
| AURC ↓ | LLM 聚合 | 0.488 | 0.179 | 0.756 | 0.399 | 0.268 |
| AURC ↓ | 朴素贝叶斯 | 0.329 | 0.186 | 0.772 | 0.463 | 0.367 |
| AURC ↓ | **BayesPath** | **0.110** | **0.084** | **0.728** | **0.376** | **0.267** |

*注：Table 3 中的“Naive Bayes”即 Table 2 中只开 BC 的贝叶斯规则；LLM 聚合不维护信念，因此没有 ECE 行。*

- **校准**：朴素贝叶斯在五个任务上的 ECE 为 0.331–0.671，BayesPath 降到 0.066–0.127；说明有界证据显著压住了“重复误读带来的过度自信”。
- **选择性预测**：在 TCGA 上，按信念排序的前 40% 答案准确率为 96.2%，高于朴素贝叶斯的 71.6% 与 LLM 聚合的 49.8%（Sec. 4.3）；Fig. 3(c) 显示按置信度从高到低排序时，BayesPath 的准确率曲线整体位于另外两者之上。AURC 在 ExpertVQA 与 SlideBench 上相对朴素贝叶斯分别降低 0.087 与 0.100（Supp. C.1 的配对 bootstrap 置信区间均不含 0）。
- **图 3 其余面板**：Fig. 3(a) 显示在候选数 $K$ 从 4 到 30 的各档设置下 BayesPath 均领先；Fig. 3(b) 把 PathAgent 第一轮就停的答案（占 TCGA 68% 问题、正确率 25.1%）与 BayesPath 最有信心的 68% 答案（正确率 83.3%）并列比较；Fig. 3(d) 显示朴素贝叶斯的置信度曲线越走越偏离对角线，而 BayesPath 保持校准（Sec. 4.3、Supp. D.3）。

### 4.5 其他证据：换编码器、换 Observer、混淆矩阵质量

- **更强编码器**：把三个 Agent 的编码器全部从 CONCH 换成 CONCH-Z，BayesPath 仍在分类上大幅领先（Table 4：TCGA 78.7 vs PathAgent 15.7、PathNavigate 6.3；GTEx 86.4 vs 43.4、30.8），VQA 上 48.2 / 58.9，仍高于两个基线。
- **其他 Observer**：换成 Quilt-LLaVA 与 PathGen-LLaVA 时，BayesPath 在 TCGA 上至少 71.5%，两个基线均不超过 13.0%（Supp. F.2）。
- **无标签混淆矩阵确实学到了混淆**：学到的 $B$ 与留出切片上的“真实混淆”在非对角元素上 Pearson 相关为 TCGA $r=0.78$、GTEx $r=0.75$（Supp. E.4, Table S19）。
- **当没有任何视野投给真答案时**：TCGA/GTEx/PANDA 分别有 17.0%/11.1%/7.5% 的切片出现这种情况。单靠有界证据在这些切片上正确率为 23.0%/17.3%/14.0%，加上混淆矩阵后升到 38.9%/44.7%/32.0%（Supp. E.4）。
- **$\tau$ 的稳健性**：在已记录的每个视野信念上回放不同阈值，$\tau\in[0.7,0.99]$ 对五个任务的每道题给出相同答案（Supp. B.3）。
- **混淆统计的来源**：默认用同一任务另一半无标签切片估计；改用 253 张来自 VQA 任务的 TCGA 切片（与分类集不重叠）时，TCGA 为 74.2%，只比 75.3% 低 1.1（Supp. E.3, Table S18）。
- **两条定性证据轨迹（Fig. 4）**：VQA 例中真答案是鳞状细胞癌，前 4 个视野被 Observer 读成腺癌只让鳞状信念略微下降，随后 20 个支持鳞状的视野才把它从 0.25 抬到 0.75；PathAgent 与 PathNavigate 直接采信 MLLM 的误读而答成腺癌。分类例中初始 Scan 偏好子宫癌肉瘤（0.46）略高于卵巢浆液性癌（0.43），随后 3 个视野都被读成肺腺癌，但混淆矩阵让卵巢浆液性癌的信念在第 2 个视野后反超到 0.60；两个基线仍答成肺腺癌（论文 Sec. 4.6, Fig. 4）。这两例分别对应“有界证据不让少数误读主导”和“混淆感知证据把误读变成反向支持”。

### 4.6 Claim–Evidence Map

| 主张 | 直接证据 | 证据强度与边界 |
|---|---|---|
| BayesPath 在免训练 Agent 中平均最高（58.6% vs 34.1%） | Table 1 | [显式] 但分类使用了同任务无标签切片的统计 |
| 在相同观察上，贝叶斯更新优于 LLM 聚合 | Table 2 的 Qwen3-4B / Qwen3.8-27B 聚合行与最终行；Sec. 4.3 | [显式] Qwen3-4B 平均 +18.4，Qwen3.8-27B 平均 +12.3 |
| 可靠性似然让信念更校准、可延迟决策 | Table 3；Fig. 3(d) | [显式] ECE/AURC 均改善；未做真实病理医生的延迟阅读实验 |
| 混淆矩阵把系统性误读变成证据 | Table 2 的 BC+BE 行 vs 最终行；Supp. E.4 | [显式] 仅分类分支；VQA 无 $B$ |
| 换强编码器或其他 Observer 仍领先 | Table 4；Supp. F.2 | [显式] 冻结模型替换，无需重训 |
| 增益主要来自分类，VQA 提升有限 | Table 1 | [隐含] 对 PathNavigate 仅 +0.8 / +0.9；ExpertVQA 标准差 ±4.3 |
| 证据轨迹可解释每个视野如何改变信念 | Fig. 4；Sec. 4.6 | [显式] 仅两个定性案例，未给出人工评分 |

## 5. 复现与审计重点

### 5.1 模型与关键超参

论文的固定配置（Sec. 4.1、Supp. B.2–B.5、Table S5）：

| 组件/参数 | 设置 |
|---|---|
| 编码器 | CONCH（冻结）；对比实验用 CONCH-Z |
| Observer | Patho-R1-7B（冻结），沿用 PathAgent 的 prompt（Supp. A.5） |
| Verifier | Qwen3-Reranker-4B（冻结） |
| 基线 LLM | Qwen3-4B（与 Verifier 同规模/同家族）；消融中用 Qwen3.8-27B |
| 视野预算 | $T=25$（缩略图之后最多再读 25 个视野） |
| 停止阈值 | $\tau=0.95$ |
| 对手质量 | $m=0.95$ |
| 图像分辨率 | 5× 视野 4096 像素；送给 Observer 的图像 1024 像素 |
| 子视野 | 每个 5× 视野切 4×4 个 20× 子视野；组织占比低于 50% 的子视野跳过 |
| Observer 采样 | 温度 0.7，top-$p$ 0.95 |
| 运行次数 | 3 个随机种子；报告均值与标准差 |
| EM | 50 次迭代 |
| 交叉拟合 | 2 折，按切片 ID 的哈希划分 |

### 5.2 复现路径（若你要在本机或远程 GPU 上做）

1. **最小验证：固定观察，复现 Table 2 的聚合差异。**  
   先用 PathAgent 或 BayesPath 的日志缓存一批观察 $o_{0:T}$，把同一批观察分别喂给 Qwen3-4B LLM 聚合和 BayesPath 的贝叶斯更新（含 BC、BE、CE、BV），检查平均分是否呈 Table 2 的排序。这一层不需要重新跑视觉模型，能最快核对公式实现。
2. **分类分支：两折交叉拟合。**  
   在 TCGA / GTEx / PANDA 上按切片 ID 哈希分两折；对每折只用另一折无标签切片的特征与投票估计 $\bar q^{\text{enc}}$、$\bar q$ 与 $B$（EM 50 次），严格落实“本折切片不参与本折统计”。核对 Table 2 的 BC+BE 行与最终行的差距是否在 2–3 个点、Table 3 的 ECE 是否显著低于朴素贝叶斯。
3. **VQA 分支：均匀先验 + 有界证据。**  
   对 ExpertVQA / SlideBench 令初始信念均匀、$\bar q$ 均匀，只启用 $L^{\text{bound}}$ 与信念选视野；核对 Table 1 的 47.7 / 58.4 以及 Table 2 的 BC+BE 行 VQA 值是否与最终行一致（论文用 † 标出这点）。
4. **换编码器检查泛化。**  
   把 CONCH 换成 CONCH-Z，仅替换编码器特征与扫描得分，不重训任何模型，核对 Table 4 的 78.7 / 86.4 是否可复现。

### 5.3 审计清单

- [ ] **交叉拟合是否真的隔离**：按切片 ID 哈希分 2 折；确认评估切片的 $\bar q^{\text{enc}}$、$\bar q$、$B$ 只来自另一折。若把全部切片一起统计，就是泄漏，TCGA 的 75.3% 会失去意义。
- [ ] **VQA 不能误用 $B$**：VQA 的候选集随问题变化，必须走均匀先验 + $L^{\text{bound}}$；把分类的 $B$ 拿来用会直接错。
- [ ] **Verifier 的归一化与偏差校正顺序**：先对 $p_{\text{yes}}(o_t,h_k)$ 在候选上归一化得到 $q(k\mid o_t)$，再除以 $\bar q_k$；不要先把 $p_{\text{yes}}$ 直接除偏差。
- [ ] **EM 的行归一化与伪计数**：M 步 $B_{kj}\propto 1/K+\sum_i W_{ik}F_{ij}$ 必须对每个真实类别 $k$ 的行（遍历 $j$）归一化；确认伪计数是 $1/K$ 而不是 1。
- [ ] **有界证据的视野数**：$T+1$ 包含缩略图 $o_0$；未读视野按 $\lambda=1$ 计入分母；使用 $1+\frac{1}{T+1}\sum(\lambda_{sk}-1)$，不要把未读视野漏掉。
- [ ] **Look 的 survey/test 概率**：$P(\text{survey})=\widetilde H(b)$ 使用当前信念，随机数 $u\sim U(0,1)$；test 时 $k\sim b$ 是随机抽样而非取 argmax；对手集合 $\mathcal D$ 至少含 2 个候选。
- [ ] **5×/20× 切换规则**：$f^\star$ 未读则读 5×；读过则在该 5× 的未读 20× 子视野中选 $\rho_k$ 最高者；组织占比不足 50% 的子视野应跳过。
- [ ] **Observer 与 Verifier 的 prompt**：Observer 使用 PathAgent 的 prompt（要求先回答再看特征）；Verifier 读入问题、观察和候选输出 yes 概率。prompt 微小变化可能影响 $\bar q$ 与 $B$。
- [ ] **停止与预算**：每一步（含 Scan 之后）检查 $\max_k b_t(k)\ge\tau$；若预算 $T$ 用完则强制回答。复现时记录实际读取视野数，和 PathNavigate 的固定 15 视野、PathAgent 的 LLM 停止规则作对照。
- [ ] **评测指标**：分类用 BACC（按类平均），VQA 用 ACC；ECE 用十等宽分箱；AURC 中 LLM 聚合按“支持答案的观察比例”排序，否则会错算。
- [ ] **随机性**：三次种子要包含 Observer 温度采样（0.7）、survey/test 随机、Thompson 采样与 EM 初始化；报告标准差，而不只是单次结果。

### 5.4 局限与风险（笔记作者的审计）

论文没有单列 Limitations 小节；以下边界由实验设置与补充材料整理，标注了推断性质：

1. **“zero-shot”依赖同任务无标签切片**（[显式] Sec. 4.1、Supp. B.5）。分类分支的 $\bar q$ 与 $B$ 来自同任务其他切片；若部署时只有一个新病例、或新任务没有足够的无标签同候选切片，分类分支的优势会缩水（Supp. E.3 用 253 张 VQA 任务 TCGA 切片替代时 TCGA 从 75.3 降到 74.2，说明统计源可以换，但仍需“有一批同候选切片”）。
2. **混淆矩阵假设其他切片是“典型”的**（[显式] Assumption 4, Supp. A.2）。跨医院染色、扫描仪、患者人群变化都可能改变 Observer 的混淆结构与 $\bar q$；此时学到的 $B$ 会把偏差当成“混淆”固化。论文只在五个公开 MultiPathQA 任务内验证，没有多中心外部验证。
3. **VQA 增益远小于分类，平均分混合了两种指标**（[隐含] Table 1）。相对 PathNavigate，ExpertVQA 仅 +0.8、SlideBench +0.9；ExpertVQA 标准差 ±4.3。Table 1 的“平均”栏把 3 个 BACC 与 2 个 ACC 直接平均，分类占 3/5，因此 58.6% 的大幅领先主要由 TCGA/GTEx 分类贡献，不能外推为 VQA 全面领先；即便在领先的分类任务上，PANDA 六分级的绝对 BACC 也只有 28.2%，离临床可用仍有距离。
4. **硬投票丢失置信度，且 VQA 分支没有混淆建模**（[显式] Sec. 3.3(b)）。$c_t=\arg\max_k\lambda_{tk}$ 把连续似然压成一个离散投票；当两个候选得分接近时，投票会不稳定。VQA 没有跨切片 $B$，因此无法利用“Observer 系统性把 A 看成 B”的模式。
5. **有界证据依赖固定预算 $T$ 与“单一证据视野”的均匀 MIL 假设**（[显式] Assumption 2, Eq. (8)）。指数 $1/(T+1)$ 随预算变化；论文没有给出不同 $T$ 下的敏感性分析（只给了 $\tau$ 的稳健性，Supp. B.3）。如果切片的关键证据分布在多个视野而不是一个视野，该假设会压低有效证据。
6. **任务规模与临床验证有限**（[显式] Table S3）。五个任务题数为 128–221，切片数为 76–221；没有病理医生读者研究、没有真实延迟阅读流程、没有报告生成或临床结局指标。Table 3 只证明信念在校准指标上更好，不能直接证明“医生会更愿意采纳”。
7. **代码与工程细节未审计**（[本笔记] 本次只读论文）。论文给出 GitHub 链接，但本笔记未克隆仓库、未核对实现与论文公式是否完全一致，也未验证 50 次 EM、4096/1024 像素、两折哈希等细节在代码中的落点；复现时应以仓库实际实现为准并在论文/代码不一致处记录。

> [!CAUTION]
> 不要把 Table 1 的“zero-shot”当作“拿到一张新切片、无需任何同任务数据就能直接套用”的临床部署承诺。BayesPath 的分类分支是一个**需要同任务无标签切片估计统计量**的转导式/任务内适应框架；跨中心、跨癌种或候选集变化时必须重新审计 $\bar q$ 与 $B$。

## 6. 建议阅读顺序

1. **Fig. 1 与 Fig. 2**：先看动机图（卵巢癌被 MLLM 反复读成肺腺癌）与四阶段总览，建立“信念如何驱动看片与停止”的直觉。
2. **Sec. 3.1–3.2（Eq. 1–5）**：看 Scan 如何用 5× 视野和候选偏差形成 $b_{-1}$，Look 如何用归一化熵在 survey/test 间切换，以及 test 的对手集合 $\mathcal D$ 如何定义。
3. **Sec. 3.3（Eq. 6–11）**：全文核心。先看偏差校正 Eq. (6)–(7)，再看有界证据 Eq. (8) 与混淆感知证据 Eq. (9)–(10)，最后看序列更新 Eq. (11)。重点理解为什么“分类用 $B$、VQA 用 $L^{\text{bound}}$”。
4. **Sec. 3.4（Eq. 12）与 Supp. Algorithm S1**：把四阶段串成伪代码；确认缩略图 $o_0$、$T=25$、$\tau=0.95$、$m=0.95$ 的位置。
5. **Sec. 4.1 + Table 1**：先读数据规模（Table S3）与指标定义，再读整体对比，特别注意分类与 VQA 的差距结构。
6. **Sec. 4.3–4.4 + Table 2、Table 3**：Table 2 是本文最关键的证据，逐行拆出 BC、BE、CE、BV 的贡献；Table 3 看校准与选择性预测。
7. **Sec. 4.5 + Table 4、Supp. F**：看强编码器与其他 Observer 下的稳健性。
8. **Supp. A.6–A.7、B.3、B.5、C–E**：想复现时再读有界证据推导、EM 推导、交叉拟合和配对统计；最后再对照官方代码。

## 7. 前后关联

把 WSI Agent 这条线上的几篇放在一起看，BayesPath 的定位很清楚：

| 笔记 | 核心问题 | 关键机制 | 与 BayesPath 的关系 |
|---|---|---|---|
| [111 Patho-R1](111-patho-r1.md) | 病理多模态推理底座 | 继续预训练、监督微调、GRPO / DAPO | Patho-R1-7B 负责描述视野；混淆矩阵描述的是经过验证器打分后的投票偏差，不能把错误都归给看图模型 |
| [119 JevNavAgent](119-jevnavagent.md) | 学习何时停止 | 用轨迹级奖励训练停止决策 | 对比「最后停在病灶上」与「候选答案的可信度过阈值」：前者考查落点，后者考查决策信心 |
| [112 PathAgent](112-pathagent.md) | 免训练动态看片 | Navigator→Perceptor→Executor；LLM 聚合与 LLM 判断停止 | 直接前作/最强基线。BayesPath 用同一套 CONCH+Patho-R1-7B，但把 LLM 聚合与 LLM 停止换成信念更新与阈值停止；论文指出 PathAgent 在 TCGA 68% 问题第一轮就停，只有 25.1% 正确 |
| [114 WholeSight](114-wholesight.md) | 交互式 WSI 训练环境 | 双层空间接口；SFT + 在线 RL 联合学看片与推理 | 路线互补：WholeSight 学策略，BayesPath 不训练策略而用手工贝叶斯规则；BayesPath 的信念/校准可作为 WholeSight 的停止信号或可靠性层 |
| [116 QCAgent](116-qcagent.md) | 清单驱动的报告质控 | 审核缺项→CONCH 检索→Patho-R1 重看→修订，最多 3 轮 | 同样零训练且用 Patho-R1 写 patch 描述；BayesPath 提供“如何把重复/冲突观察加权”与“何时停止检索”的概率化方案，可嵌入 QCAgent 的循环 |
| **120 BayesPath（本文）** | 免训练 WSI Agent 的推理可靠性 | 显式信念 + 偏差校正 + 有界/混淆证据 + 信念选视野 | 把 PathAgent 的“自由文本聚合”升级为“概率信念更新”，把导航、停止和解释统一到同一个分布上 |

**沿革叙述**：PathAgent 证明了免训练多轮看片可行，但它的聚合与停止都交给 LLM，因而会重复计数系统性错误并过早停手；BayesPath 保留同样的冻结模型，却把推理层换成显式贝叶斯信念，给出可校准的停止与可审计的证据轨迹。再往后，WholeSight 把策略学习引入看片闭环，而 BayesPath 走的则是“不训练、用概率模型修正证据”的路线；两者不是简单替代，而是分别回答“策略怎么学”和“证据怎么加权、何时可信”两个问题。

另外，[104 AdaptivePath](104-adaptivepath.md) 用 RL 学 Navigator，可视为“学看哪里”的代表；BayesPath 的 BV 消融表明，即使不训练，信念驱动的视野选择也能在 20× 子视野上更常指向真答案（TCGA 40.4% vs 23.8%），这为后续把信念信号接入学习式 Navigator 提供了直接切口。

## 8. 链接

- 论文：<https://arxiv.org/abs/2611.33935>
- arXiv PDF：<https://arxiv.org/pdf/2611.33935>
- 代码：<https://github.com/bryanwong17/BayesPath>
