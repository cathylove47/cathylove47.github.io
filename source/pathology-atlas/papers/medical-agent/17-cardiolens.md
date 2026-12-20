# 17｜CardioLens：24 个 MLLM 在多序列心脏 MRI 上的「临床现实差距」

**论文**：CardioLens: Revealing the Clinical Reality Gap of MLLMs via Multi-Sequence Cardiac MRI Evaluations，arXiv:2606.00123v2（v1 2026-05-28，v2 2026-12-03，共 60 页）
**定位**：评测与基准。用 585 例私立医院多序列 CMR、473,896 张切片、13,494 道报告派生问答，把 CMR 解读拆成图像理解 → 报告生成 → 疾病诊断三层，在统一零样本协议下评测 24 个 MLLM，并给出三个可复现的失败模式
**精读核验**：依据 arXiv v2 的 LaTeX 源码全文（正文 §1–5、附录 A–M、式 1–20、表 1–27、图 1–6、算法 1–2）与官方仓库 `kiwi12138/CardioLens`（只核对目录、README 与文件清单，未读实现、未运行）；**未下载数据、未复现任何数字**，下文结果均为论文自报。

**[打开中英全文对照精读页](/pathology-atlas/learning/cardiolens-story.html)** — 正文与附录逐段双语对照，含全部 20 个公式、6 张图、27 张表、2 个算法与 56 条参考文献。

## 原文摘要

> Multimodal Large Language Models (MLLMs) have shown strong performance on medical public benchmarks, but existing evaluations remain limited as clinically grounded assessments because they often rely on isolated inputs lacking study-level structure and simplified, recognition-style tasks that are far from real diagnostic workflows. We introduce CardioLens, a leakage-resistant evaluation testbed using multi-sequence Cardiovascular Magnetic Resonance (CMR), constructed from non-public hospital archives via a rigorous report-to-QA construction and verification pipeline. CardioLens is built from 473,896 slices and 13,494 verified QA pairs across 4D Cine, LGE, perfusion, and T2-weighted imaging, and evaluates three stages of CMR interpretation: image understanding, report generation, and disease diagnosis. Across 24 state-of-the-art MLLMs, CardioLens reveals a substantial clinical reality gap. Models perform poorly overall, with performance degrading along the CMR workflow. Confusion analysis further reveals a category-collapse failure mode: models often default to frequent abnormal categories rather than reliably distinguishing clinical categories. To assess the influence of MLLM-compatible input construction, we compare random, clinically-motivated, and data-driven selection protocols under different slice budgets; performance changes only marginally, typically by about 1\%. Explicit reasoning prompts also fail to rescue performance, with reduced recall suggesting a shift toward more conservative predictions. These results show that current MLLMs remain far from reliable CMR interpretation, where clinical decisions require integrating distributed evidence across sequences, views, and temporal phases. By exposing where and how current MLLMs fall short, CardioLens provides a clinically grounded testbed for developing the next generation of MLLMs toward real-world clinical deployment.

*来源：arXiv:2606.00123v2 LaTeX 源码 `main-final.tex` 摘要环境，逐字原文，未改写、未压缩。*

## 中文摘要

> 多模态大语言模型（MLLMs）在公开医学基准上表现亮眼，但现有评测难以支撑「贴近临床」的判断：它们通常只给孤立输入，缺少检查（study）层面的结构，任务也被简化成识别式问答，离真实诊断流程很远。我们提出 CardioLens，一个抗泄漏的多序列心血管磁共振（CMR）评测平台，基于非公开医院档案库，通过严格的「报告到问答」构建与核验流程搭建。CardioLens 由 473,896 张切片与 13,494 道已核验问答对构成，覆盖 4D 电影、延迟钆增强（LGE）、灌注与 T2 加权成像，并评测 CMR 解读的三个阶段：图像理解、报告生成与疾病诊断。在 24 个当前最先进的 MLLM 上，CardioLens 揭示出显著的「临床现实差距」。模型整体表现不佳，且随 CMR 工作流程推进而持续下降。混淆分析进一步暴露了「类别坍缩」失效模式：模型往往默认落到高频异常类别，而不是可靠地
> 区分临床类别。为评估 MLLM 兼容输入构建方式的影响，我们在不同切片预算下比较随机、临床驱动与数据驱动的三种选择协议；性能变化很小，通常约 1%。显式推理提示同样无法挽救性能，召回下降提示模型转向更保守的预测。这些结果表明，当前 MLLM 离可靠的 CMR 解读仍然很远——临床决策需要在序列、视图与时间相位之间整合分布式证据。通过指出当前 MLLM 在哪里、以何种方式不足，CardioLens 为发展面向真实临床部署的下一代 MLLM 提供了贴近临床的测试床。

*译文：逐句对译上方原文摘要，未增删。原摘要中的 `1\%` 已在译文中写作「约 1%」。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 多模态大模型在公开医学基准上表现亮眼，但评测往往只给孤立图像和识别式问答
现有做法 | 现有医学视觉语言模型基准多受限于单张输入与简化任务，缺少检查层面的序列、视图和时间结构
关键缺口 | 难以判断模型能否在真实 CMR 工作流中整合分布式证据并完成完整解读
核心矛盾 | 需要抗泄漏、贴近临床的多序列评测，同时覆盖理解、报告与诊断多个阶段
本文切口 | 构建 CardioLens 多序列 CMR 评测平台，并以报告派生问答评测多个多模态大模型的临床现实差距
```

**图意说明**：这条链从公开医学基准的评测局限出发，指出缺少检查级、多序列的临床任务，再引出 CardioLens 用真实 CMR 档案构建抗泄漏评测平台。

### 论文框架图

```pipeline
输入 | 585 例多序列 CMR 的 473,896 张切片与 13,494 道经核验问答
阶段一：抗泄漏构建 | 通过放射科医生引导的报告到问答流程构造数据，并核验标签与问题
阶段二：三层任务 | 依次评测图像理解、报告生成与疾病诊断，覆盖不同 CMR 序列和临床任务
阶段三：细粒度诊断 | 变换切片预算、选择协议与推理提示，并分析混淆和类别坍缩等失败模式
输出 | 24 个多模态大模型在统一零样本协议下的分层评测结果与临床失败模式
```

**图意说明**：数据先经报告到问答流程构建与核验，再按图像理解、报告生成、疾病诊断三层组织评测，最后通过切片预算与提示扰动分析失败模式；读图时注意任务沿临床工作流逐步推进。

**原图图注中译**：CardioLens 总览。CardioLens 是一个私有多序列 CMR 评测测试床，通过放射科医生引导的报告到问答流程构建，并组织为三项临床任务。

## 论文 Pipeline 原图

![CardioLens 总览（论文 Figure 2）](/papers/medical-agent/17-cardiolens-fig2.webp)

> **原文图注**：Overview of CardioLens. CardioLens is a private multi-sequence CMR evaluation testbed constructed via a radiologist-guided report-to-QA pipeline and organized into three clinical tasks.

*图源：arXiv v2 源码 `Figures/Banner.pdf`，按原矢量图渲染为 PNG 再转 WebP，未重绘、未改图内文字。完整版与其余五张图见[全文精读页](/pathology-atlas/learning/cardiolens-story.html#figures-index)。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**把「模型能不能读一次真实心脏 MRI 检查」拆成三层可以分别打分的任务，然后用 24 个模型证明——三层分数都低、低的方式还可复现，而且加图、加推理提示都救不回来。**

- **数据**：585 例私立医院多序列 CMR（公开 100 例）、6 个影像系列共 5,969 个文件、473,896 张切片、13,494 道问答。四个序列：电影、LGE、灌注、T2；标签由放射科医生定稿的报告经规则抽取 + 人工核验得到，诊断标签来自出院记录。
- **三层任务**：图像理解 32 个子任务 10,400 题（单/多标签分类）；报告生成 4 个子任务 2,246 题（把结构化标签拼成参考报告，再看模型写得多接近）；疾病诊断 2 个子任务 848 题（病因三分类 NH/IHD/NICM，再细分成 5 个 NICM 亚型）。
- **三个失败模式（论文自报）**：① 能力沿流程坍塌——QoQMed-7B 在三层上分别是 58.8 / 49.7 / 20.5 F1〔论文 §4.2〕；② 类别坍缩——Gemma-4-31B 把 88% 的 IHD 病例判成 NICM，把 87% 的心肌炎判成 HCM〔论文 §4.2、图 4〕；③ 给更多切片（8 → 128，16 倍）或加结构化推理提示都只带来约 1 个百分点级的变化，甚至变差〔论文 §4.3–4.4〕。
- **最锋利的一条对照**：把图像换成真值结构化征象（去掉最终诊断名）后，三个模型的诊断准确率跳升 27.40–33.18 个百分点〔论文表 18〕。瓶颈在「图像 → 临床征象」，不在「征象 → 诊断」。

**推荐理由**：这是目前对「通用/医学 MLLM 在心脏 MRI 上到底行不行」回答得最完整的一篇——数据量、任务分层、切片预算消融、oracle 对照、读片者对照、交互式取序列，六个可能被用来辩解的口子都堵了一遍。对做「重建 → 测量可信度」的人来说，它的价值不在排名，而在它证明了**只给模型看更多图并不能让它学会读证据**。

> [!NOTE]
> 版本说明：arXiv 页面未标注录用信息，作者仓库 README 与徽章写的是「NeurIPS 2026 Evaluations & Datasets track」。本文只依 arXiv v2 与仓库自述，**会议录用状态未核实**。数据为 Hugging Face gated access，仓库当前未声明 LICENSE（GitHub API `license: null`）。

## 2. 问题及研究位置

论文针对的是医学 MLLM 基准的三处结构性缺陷，每一处都直接对应一个设计选择：

| 现有基准的问题 | 具体表现 | CardioLens 的对应设计 |
|---|---|---|
| 数据泄漏 | 由公开数据集拼装，可能与网络预训练语料重叠 | 取自私立医院档案库，585 例完整队列不公开下载 |
| 输入被简化 | 单张图或单体积，丢掉视图、相位、序列结构 | 保留 NIfTI 的空间与时间索引，按序列分别供给 |
| 任务被简化 | 图像级识别或短式 VQA，测不出分阶段证据综合 | 三层任务：图像理解 → 报告生成 → 疾病诊断 |

研究位置上，它属于「CMR 基准 / 评测」这一类，而不是方法论文。与既有工作的差别可以用论文表 12 的五个二值属性说清：多序列、多视图、配对报告、患者级诊断、时间维——只有 CardioLens 五个全为 ✓（ACDC 有诊断与时间维但只有电影单序列；CARE MyoPS++ 多序列但是静态、无时间维）。

> [!TIP]
> 读这篇时不要把「基准」等同于「数据更大」。它的真正卖点是**同一个基准上能同时问三个问题**：模型认不认得出征象、能不能组织成报告、能不能下诊断。三层共用同一批患者与同一套结构化标签，所以分数可以纵向比；换成三个数据集就比不了了。

## 3. 核心方法和数据流

核心转换：把「模型会不会读心脏 MRI」这个无法直接测量的能力，转换成**三个各自有明确定义、可自动计分、且共享同一批证据来源的任务**，再把「图给少了」这个最大的混杂因素用一个三档预算消融单独控制住。

```pipeline
报告定稿 | 每份报告先由 1–10 年经验的放射科医生起草，再由 10 年以上经验的资深医生审阅签发，作为图像理解与报告生成的权威来源
标签抽取 | 用正则与子任务特异词表把自由文本报告转成结构化标签；诊断标签改取出院记录，以反映临床结论而非影像解读
任务分层 | 图像理解 32 个子任务（单/多标签分类）；报告生成 4 个子任务（模板拼接出参考报告）；疾病诊断 2 个子任务（病因三分类 + NICM 五亚型）
切片构建 | 每个序列沿原生空间或时间轴取样：随机均匀抽 $K$ 张、按放射科医生的「任务→视图」路由表抽、或用 MIL 打分取 top-$K$
零样本评测 | 每组输入配一条固定模板提示，禁自由推理，只允许输出选项字母，确保跨模型可解析、可比
三层归因 | 用切片预算消融排除「图给少了」，用 oracle 结构化报告消融拆开「提证据」与「下结论」，用读片者对照排除「图信息不足」
```

### 3.1 三层任务各量什么

| 层 | 输入 | 输出 | 题量 | 参考标签来源 | 主要指标 |
|---|---|---|---|---|---|
| Level 1 图像理解 | 单个序列的 $K$ 张切片 | 单/多标签分类选项 | 10,400 | 放射科报告（人工核验） | 准确率 / 精确率 / 召回率 / F1（微平均） |
| Level 2 报告生成 | 单个序列的 $K$ 张切片 | 一段结构化临床报告 | 2,246 | 由 Level 1 标签按模板拼接 | 临床征象 F1、检查表图 F1、临床 BERTScore、ROUGE-L、CIDEr-lite |
| Level 3 疾病诊断 | 四个序列拼接的 $4K$ 张切片 | 患者级疾病类别 | 848 | 出院记录 | 准确率 + 宏 F1（一对一） |

Level 2 的参考报告不是医生手写原文，而是**用 Level 1 的结构化标签按模板拼出来的**。这是一个必须记住的设计：它保证了报告文本与标注逻辑一致，但也意味着报告生成的「上限」被模板框住了，评价的是「能否复现这套结构化表述」，而不是「能否写出医生那样的自由文本」。

### 3.2 切片选择：三种协议与一个打分器

当前 MLLM 吃不下完整 3D/4D 检查，因此每个序列必须被压成 $K$ 张切片。论文比较三种协议：

- **随机**：在该序列全部可用切片里均匀抽 $K$ 张，无临床先验。
- **启发式**：按放射科医生给出的「子任务 → 视图」路由表（论文表 5）选片。例如壁厚走电影 SAW 短轴、运动与瓣膜走 4CH、瘢痕定位走 LGE SAX。
- **数据驱动 MIL**：用一个多示例学习模型为每张切片、每个子任务打重要性分数，取 top-$K$。

MIL 是这部分唯一有训练的方法，也是附录 C 的全部内容。它把每个 CMR 序列当作一袋切片，共享 ResNet-18 编码器逐张提特征，再加可学习位置编码：

$$
\mathbf{h}_i = f_\theta(s_i)\in\mathbb{R}^{D},\qquad \tilde{\mathbf{H}} = \mathbf{H} + \mathbf{P}_{1:N}
$$

$f_\theta$ 是单通道改造的 ResNet-18，$D=512$；$\mathbf{P}$ 是可学习位置编码，用来区分基底段与心尖段这类「特征相近但位置不同」的切片。随后每个任务有一个独立的注意力头：

$$
\mathbf{H}^{\text{sa}} = \operatorname{LayerNorm}\!\left(\tilde{\mathbf{H}} + \operatorname{MHSA}(\tilde{\mathbf{H}},\tilde{\mathbf{H}},\tilde{\mathbf{H}})\right),\qquad
\mathbf{c}_j = \operatorname{CrossAttn}(\mathbf{q}_j, \mathbf{H}^{\text{sa}}, \mathbf{H}^{\text{sa}})
$$

先让切片彼此「看见」（自注意力），再用任务自己的查询向量 $\mathbf{q}_j$ 做交叉注意力，得到该任务的全局摘要 $\mathbf{c}_j$。摘要广播回每张切片后打分：

$$
w_{j,i} = \sigma\!\left(\phi_j(\hat{\mathbf{h}}_{j,i})\right)\in(0,1),\qquad
\mathbf{z}_j = \sum_{i=1}^{N} w_{j,i}\,\hat{\mathbf{h}}_{j,i}
$$

关键设计选择是**用 sigmoid 而不是 softmax**。softmax 把权重压到概率单纯形上，意味着「一张切片重要，其他就必须不重要」；sigmoid 让每张切片独立打分，允许多个不相邻切面同时重要。论文的消融（表 9）显示换成 softmax 只掉 0.020 F1，差异不大，但方向与「心脏证据分布在多个不相邻切面」的临床直觉一致。

为了把注意力压到约 $K$ 张切片上，训练目标里加了两项稀疏正则：

$$
\mathcal{L}^{(j)}_{\text{sum}} = \Bigl|\sum_{i=1}^{N} w_{j,i} - K\Bigr|,\qquad
\mathcal{L}^{(j)}_{\text{bin}} = \sum_{i=1}^{N} w_{j,i}(1-w_{j,i})
$$

前者约束权重总量（选够约 $K$ 张），后者在 $w=0.5$ 处取最大、在两端为零，推动权重接近二值。两者合起来实现「选出大约 $K$ 张、且置信度接近二值」的软约束，同时保持可微。报告生成需要一组共享切片时，再把逐子任务权重按子任务数平均：

$$
\bar{w}_i = \frac{1}{|\mathcal{T}_s|}\sum_{j\in\mathcal{T}_s} w_{j,i}
$$

> [!WARNING]
> MIL 不是被评测的模型，而是**有监督的输入选择对照**。它全程可见任务标签，在切片选择队列上自身准确率 83.6%〔论文表 7〕；把它和零样本 MLLM 并排比较是错的。论文也明确说「不为 MIL 保留独立测试集」——它的权重直接用到整个基准队列上抽片〔论文附录 C.3.1〕。

### 3.3 报告生成的五个指标

报告层用两组指标，必须分开看：

| 组 | 指标 | 量什么 | 主要弱点 |
|---|---|---|---|
| 临床事实 | 临床征象 F1 | 报告里的临床原子（状态 + 标签）与真值的集合 F1 | 不校验解剖位置挂得对不对 |
| 临床事实 | 检查表图 F1 | 把报告转成 $(s,r,o)$ 三元组后的 F1，额外要求「异常挂在正确节段/区域/层次」 | 依赖解析器质量 |
| 文本相似 | 临床 BERTScore | token 级上下文嵌入的双向匹配 F1 | 不建模否定与异常状态 |
| 文本相似 | ROUGE-L | 最长公共子序列的 F1 形式 | 只看表面形式与顺序 |
| 文本相似 | CIDEr-lite | TF-IDF 加权的 1–4 阶 n-gram 余弦相似 | 偏好少见但特异的短语 |

两族可以严重背离：多数模型的临床 BERTScore 在 93 左右，而临床征象 F1 只有 20–60；InternVL3.5-38B 的临床征象 F1 仅约 20，BERTScore 仍 93〔论文表 14〕。这是「写得像」与「说对了」的分离。

## 4. 论文证据与实验范围

### 4.1 证据强度分层

- **强（可直接引用）**：24 个模型的全局排序与三层分数；三种切片策略差异 ≤2 个百分点；$K$ 从 8 到 128 的 F1 变化至多 1.3 个百分点；oracle 报告带来的 27–33 点跳升；读片者在同样的 98 例上 97.96% 准确率而模型全部低于 38%。这些都是同一批数据、同一协议下的内部对照。
- **中（需注明条件）**：类别坍缩的混淆矩阵来自随机选择下的**单次运行**，且 RCM 13 例、ACM 2 例，单样本即可改变格子；Level-3 的宏 F1 在子集上对个别预测很敏感。
- **弱（不能当结论）**：跨机构的泛化——数据来自单一医院，跨中心未测；人的性能——只有一位放射科医生、只做三分类、没有观察者间变异。

### 4.2 关键数字（均为论文自报）

| 观察 | 数字 | 出处 |
|---|---|---|
| 能力沿流程坍塌 | QoQMed-7B：58.8 → 49.7 → 20.5（F1） | §4.2、图 3 |
| 前沿闭源不占优 | GPT-5 图像理解 49.8 F1，低于 Lingshu-7B 的 58.5 | §4.2、表 2 |
| 同族放大无效 | MedGemma 4B → 27B 提升 < 2% F1；Lingshu-7B 反超 32B（58.5 vs 50.4） | §4.2 |
| 类别坍缩 | Gemma-4-31B：88% IHD → NICM，87% 心肌炎 → HCM，F1 27.7 而准确率 50.8 | §4.2、图 4 |
| 切片策略不敏感 | 三种策略最大 F1 极差 ≤2 个百分点 | §4.3 |
| 切片预算不敏感 | 8 → 128，F1 变化至多 1.3 个百分点 | §4.3、表 3 |
| 推理提示无稳定增益 | 5 个模型 4 个 F1 下降，召回普遍下降 | §4.4、表 4 |
| oracle 征象 → 诊断 | 准确率 +27.40–33.18 点，宏 F1 +21.25–23.58 点 | 表 18 |
| 稀疏性正确 | MIL 注意力权重和 8.10（目标 8） | 表 8 |
| 读片者对照 | 医生 97.96 / 97.66；三个 MLLM 均 < 38 准确率 | 表 22 |
| 交互式取序列更差 | Gemma-4-31B 准确率 51.24 → 40.26；InternVL3.5-38B 41.20 → 21.37 | 表 25 |
| 少样本与轻量微调 | 三样本无稳定增益；QLoRA 的 F1 +3.73 但准确率 −10.01 | 表 24 |

### 4.3 三个可能被用来辩解的口子，论文怎么堵

1. **「图给少了」** → 切片预算消融：16 倍预算，F1 变化 ≤1.3 点。且 oracle 实验显示给对证据时诊断跳 27–33 点——不是量不够，是提取不出。
2. **「提示不够好」** → 推理提示 + 框架/顺序四条件对照：唯一稳定现象是召回下降，即模型变保守而非变准。
3. **「专家也做不出来」** → 独立读片者用同样的 32 张图做到 97.96%，说明图里信息足够。

> [!CAUTION]
> 不要把表 2 的「召回 67.4 / 精确率 41.8」当成「模型很敏感」。附录 J 的盲图对照显示 Lingshu-7B 在没有图像时召回高达 85.27%——它本来就爱说「有异常」，加图只是把召回压下来一点。这就是论文命名的**枚举偏置**：医学微调学到的是「报告里通常怎么写」，不是「图上要看到什么才写」。

## 5. 复现与审计重点

- **代码**：`github.com/kiwi12138/CardioLens` 可访问，含 `cardiolens_eval.py`、`run_models.py`、`mil_code/`（train / evaluate / extract_topk）与一个脱敏样例 JSON。**仓库未声明 LICENSE**（GitHub API 返回 `license: null`），README 里也未写许可；这会影响二次分发，但不影响阅读。
- **数据**：Hugging Face `kiwi12138/CardioLens` 为 gated access，需签署数据使用协议；公开发布为 100 例 / 78,707 张切片 / 2,297 道问答（1,805 图像理解 + 361 报告 + 131 诊断）。完整 585 例**不可下载**。
- **环境坑**：README 明确说 Gemma4 需要更高的 `transformers` 版本，与其他模型不兼容，因此要两个 conda 环境（`env1` 除 Gemma4 外的全部模型，`env2` 仅 Gemma4）。想一次装完再跑全部 24 个模型会失败。
- **接口坑**：推理脚本吃的是「含图像路径的 JSON 样本」，而发布的是 NIfTI 体积加评测素材。两者是不同的表示，跑之前必须先生成 2D 帧并让路径可解析——README 专门提醒了这一点。
- **未核验**：本站没有下载数据、没有装环境、没有跑任何模型；所有数字来自论文，未复算。表 15 中 HuluMed-7B 的 MIL 精确率 35.58 明显偏离同行的 15 左右，原文如此（源码 `main-final.tex` 该行未标粗体），属于原文数据本身，本站未追查原因。

## 6. 建议阅读顺序

1. **摘要 + 图 3**：先看「三层台阶」，这是全文的主结论图。
2. **§4.2 + 图 4**：看类别坍缩的混淆矩阵。这是比低分更有信息量的部分。
3. **§4.3 + 表 3**：切片预算消融。理解为什么「图给少了」这个反驳被排除。
4. **附录 G.3.3 + 表 18**：oracle 报告对照。全文因果链最强的一处。
5. **附录 I.2 + 表 22**：读片者对照。理解「图里信息是否足够」。
6. **附录 C + 算法 1–2**：如果要做「自动生成标签 + 学选片」，这里是完整可抄的实现。
7. **附录 L + 表 26/27**：如果关心「推理提示到底改变了什么」，案例研究给了机制说明。

## 7. 前后关联

- [MedRAX](?domain=medical-agent&paper=02-medrax)：同样是「模型 + 工具」，但 MedRAX 让 Agent 调工具补知识；CardioLens 证明的是在心脏病种上，光有推理提示、不给工具证据是不够的。
- MARCUS（arXiv:2603.22179）：心脏 Agent 的强基线，面向诊断问答；CardioLens 的 Level-3 正是它的评测面，两者在「跨中心掉点」上互相印证（MARCUS 在 ACDC 上仅 42.5%）。
- CineMR（arXiv:2610.01166）：把分割/体积工具接进 CMR VLM，pass@1 35.9%；CardioLens 的 oracle 实验说明「直接给结构化征象」正是这类工具路线有效的原因。
- CARA-VL（arXiv:2609.39899）：用分割掩码与规则测量自动生成 CMR 问答；与本篇「报告派生标签 + 模板拼接」是两条不同的标签来源。
- [SDUM](?domain=mri&paper=39-sdum)：心脏 MRI 重建的可扩展展开模型；本页不涉及重建，但它是「重建 → 测量」链条的上游。

### 和用户工作的关系

按调研 [C11] 的判断，这篇是当前「通用或医学 VLM 在 CMR 上不行」最权威的一份证据，与本方向的接口有三处：

1. **它补的是「VLM 该读什么」的上游证据。** 它的 oracle 实验（给真值结构化征象后诊断跳 27–33 点）直接支持「让 VLM 读工具或物理证据、而不是直接看图判断质量」这条路线；CineMR 去掉工具后从 35.9% 掉到 27.9% 是同一结论的另一个版本。
2. **它自己承认的空白正好是用户的方向。** 全文假设图像质量没问题：切片是「原始采集」的切片，不做重建，不评重建对测量的影响，也不给任何测量值的可信度。它的 §4.3 只证明了「多给切片没用」，没有回答「重建引入的误差会不会改变 EF、容积、壁厚」。
3. **可借鉴的方法论**：① 三档切片预算 + 三种选择策略用来证明「输入构建不是主因」，这套消融可以直接搬到「重建质量是否影响下游测量」；② oracle 对照把「提证据」与「下结论」拆开，适合用来定位「k 空间残差 → 测量偏差 → 提示」这条链上哪一段最脆弱；③ 报告层的两族指标（临床事实 vs 文本相似）提醒：评估「可信度提示」时不能只看措辞像不像，必须落到「指出的是不是真的不可信」上。

> [!NOTE]
> 边界：CardioLens 判的是**诊断类别**与**报告措辞**，不是**测量值的可信度**。它没有逐病例的 EF/容积真值，也没有重建前后对照。把它当作「VLM 在 CMR 诊断上不行」的证据是合适的；把它当作「VLM 判断不了重建质量」的证据则越界了——后者需要专门设计的重建-测量实验。

## 8. 链接

- [arXiv 摘要页（v2）](https://arxiv.org/abs/2606.00123)
- [arXiv HTML 全文（v2）](https://arxiv.org/html/2606.00123v2)
- [arXiv PDF（v2，60 页）](https://arxiv.org/pdf/2606.00123v2)
- [数据：Hugging Face（gated）](https://huggingface.co/datasets/kiwi12138/CardioLens)
- [代码：kiwi12138/CardioLens](https://github.com/kiwi12138/CardioLens)
- [本站全文精读页](/pathology-atlas/learning/cardiolens-story.html)

**证据说明**：机制、任务定义与全部数字来自 arXiv v2 正文与附录；仓库信息来自 GitHub API 与 README（2026-12-09 核对）。会议录用状态未核实，写明为作者仓库自述。本文是研究阅读材料，不是临床使用说明。
