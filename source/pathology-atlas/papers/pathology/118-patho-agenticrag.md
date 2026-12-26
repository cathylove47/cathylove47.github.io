# 118｜Patho-AgenticRAG：用路由强化学习把病理教科书页检索接进病理 VLM

**论文**：Patho-AgenticRAG: Towards Multimodal Agentic Retrieval-Augmented Generation for Pathology VLMs via Reinforcement Learning
**作者**：Wenchuan Zhang、Jingru Guo、Hengzhe Zhang、Penghao Zhang、Jie Chen、Shuwan Zhang、Zhang Zhang、Yuhao Yi、Hong Bu
**发表**：AAAI 2026（Proceedings of the AAAI Conference on Artificial Intelligence，AAAI-26，pp. 29921–29929）；扩展版 arXiv:2508.02258
**定位**：面向病理视觉语言模型（VLM）的多模态 Agentic RAG。把 20 万+ 页权威病理教科书做成 ColQwen2 页级图文向量库，用 Patho-Fusion 统计量重排图文证据，再用 GRPO 训练 Agentic Router 学习“是否检索、改写几次查询、是否调用组织分区分类器”，最后由 Patho-R1-7B 结合证据作答。
**精读核验**：2026-12-26 通读 AAAI-26 正式 PDF 全文（pp. 29921–29929），核对 Fig. 1–4、Algorithm 1、Eq. (1)–(5)、Table 1–3；核对官方 GitHub 仓库与 Hugging Face 模型入口；未运行代码、未复现实验，所有数字照论文原文抄录。

## 原文摘要

> Although Vision Language Models (VLMs) have shown generalization in medical imaging, pathology presents unique challenges due to ultra-high resolution, complex tissue structures, and nuanced semantics. These factors make pathology VLMs prone to hallucinations, i.e., generating outputs inconsistent with visual evidence, which undermines clinical trust. Existing RAG approaches in this domain largely depend on text-based knowledge bases, limiting their ability to leverage diagnostic visual cues. To address this, we propose PathoAgenticRAG, a multimodal RAG framework with a database built on page-level embeddings from authoritative pathology textbooks. Unlike traditional text-only retrieval systems, it supports joint text–image search, enabling retrieval of textbook pages that contain both the queried text and relevant visual cues, thus avoiding the loss of critical image-based information. Patho-AgenticRAG also supports reasoning, task decomposition, and multi-turn search interactions, improving accuracy in complex diagnostic scenarios. Experiments show that Patho-AgenticRAG significantly outperforms existing multimodal models in complex pathology tasks like multiple-choice diagnosis and visual question answering.

*来源：AAAI-26 正式 PDF 摘要（p. 29921），逐字未删改；原文摘要中此处写作 “PathoAgenticRAG”，正文其余处为 “Patho-AgenticRAG”。*

## 中文摘要

> 尽管视觉语言模型（VLM）在医学影像中已表现出泛化能力，病理学仍因超高分辨率、复杂组织结构与细微语义而面临独特挑战。这些因素使病理 VLM 容易产生幻觉，即生成与视觉证据不一致的输出，从而削弱临床信任。现有该领域的 RAG 方法大多依赖纯文本知识库，限制了对诊断性视觉线索的利用。为此，本文提出 Patho-AgenticRAG：一个多模态 RAG 框架，其数据库建立在权威病理教科书页级嵌入之上。与传统纯文本检索系统不同，它支持文本—图像联合搜索，能够检索同时包含查询文本与相关视觉线索的教科书页面，从而避免丢失关键图像信息。Patho-AgenticRAG 还支持推理、任务分解与多轮搜索交互，提升复杂诊断场景下的准确率。实验表明，Patho-AgenticRAG 在多项选择诊断和视觉问答等复杂病理任务上显著优于现有多模态模型。

*译文：对应上方原文摘要逐句对译，未增删内容、未压缩。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 病理 VLM 已能做题，但切片超高分辨率、组织复杂、语义细，输出常与视觉证据不一致
现有做法 | 现有病理 RAG 多依赖纯文本知识库；通用医学多模态 RAG 又只按影像模态粗分，缺少组织分区
关键缺口 | 病理诊断同时依赖文字描述与典型镜下图像，纯文本检索会丢掉关键视觉证据
核心矛盾 | 固定“检索—阅读”流程不适应问题复杂度，单轮检索也缺少可追溯证据与分区控制
本文切口 | 教科书页级图文向量库 + 图文融合重排 + GRPO 训练的路由 Agent，做多轮检索与推理
```

**图意说明**：这条链把“病理 VLM 幻觉”追溯到“检索只吃文本、不看病灶图”，再引出本文的三件套：页级图文库、Patho-Fusion 重排和会规划的路由器。

### 论文框架图

```pipeline
输入 | 病理问题（含图像与文本）以及权威病理教科书页面
建库 | 筛出 20 万+ 高质量页，用 ColQwen2 做页级图文嵌入，HNSW + Milvus 按 15 个组织分区索引
初检 | 根据问题或改写后的查询取回 top-20 教科书页
重排 | 用 Patho-Fusion 综合文本相似度矩阵与图像相似度矩阵的峰度、标准差与最大相似度重排
路由 | Agentic Router 决定是否调用 RAG、改写查询次数、是否启用组织分区分类器及目标分区
多轮取证 | VRAG Agent 多轮检索、裁剪教科书页并总结证据，交给 Patho-R1-7B 推理作答
```

**图意说明**：数据流按“离线建库 → 在线路由与检索 → 证据重排 → 多轮总结 → VLM 作答”展开。真正被 GRPO 训练的是路由器，VLM 与检索器本身不在这轮 RL 里更新（Sec. 3.1、3.5）。

## 1. 三分钟摘要与推荐理由

**一句话**：Patho-AgenticRAG 把“病理教科书”做成**页级图文向量库**，让检索同时看文字和页面上的病理图，再训练一个**会决定要不要查、怎么查、查哪个组织分区**的路由器，把检索证据喂给 Patho-R1-7B。

它针对了三个具体缺口：

1. **纯文本 RAG 丢图**：病理诊断高度依赖镜下形态，纯文本检索无法返回“长什么样”的视觉线索；本文用 ColQwen2 页级嵌入，以整页为检索单元，保留页面中的图文布局（Sec. 3.2）。
2. **检索相似度不区分“集中命中”与“到处都像”**：Patho-Fusion 用行内相似度的标准差、峰度与最大值做重排，把注意力集中在少数 token 的页面排前，把“均匀高相似”的噪声页压低（Sec. 3.3、Eq. (1)、Fig. 3）。
3. **静态 RAG 不会按问题复杂度调节**：Agentic Router 用 GRPO 学习四步决策（是否调用 RAG、查询改写次数、是否使用分区分类器、分区是否正确），并在需要时做多轮检索（Sec. 3.4、3.5、Algorithm 1）。

**推荐理由**：这是目前把“多模态页级 RAG + 组织分区路由 + 工具调用 RL”完整串起来的病理 AAAI 工作，和同组 [Patho-R1](111-patho-r1.md) 天然衔接；适合作为 WSI Agent 的外部知识检索基线。但 RL 训练代码未开源、评测数据规模小，复现时要把重点放在推理链路与 Table 2 的分组读法上。

> [!IMPORTANT]
> 这篇论文的 RL 训练对象是 **Agentic Router 的外部决策路径**，不是病理 VLM 的参数，也不是检索相关性模型；阅读时不要把 Algorithm 1 的 4 分路径奖励误当成“检索结果奖励”。

## 2. 问题及研究位置

**问题形式化**：给定病理问题 $Q_{\text{orig}}$（可含图像 $I$）与教科书页库 $\mathcal{D}$，系统需要输出诊断答案 $A$。它要同时解决三件事：(i) 从 $\mathcal{D}$ 找回含相关文字与视觉线索的页面；(ii) 决定是否值得检索、是否需要按组织分区收缩检索范围、需要改写几次查询；(iii) 把多轮检索到的页面证据总结后交给 VLM 推理。

| 维度 | 本文设定 |
|---|---|
| 输入 | 病理诊断问题（文本 + 可选图像），如“Indian-file pattern 提示哪种乳腺癌？” |
| 外部知识 | 20 万+ 页权威病理教科书页面，15 个组织分区，页级图文向量索引 |
| 检索单元 | 整页（page-level），而非句子或单张图 |
| 决策粒度 | 路径级：`rag`、`rewrite_count`、`classifier`、`partition` 四个字段（Algorithm 1） |
| 输出 | 诊断答案与基于教科书页证据的推理文本 |

**研究位置**：传统 RAG（Naïve RAG、Advanced RAG）是固定“retrieve-then-read”，对简单查询够用，但不适合需要多步推理、自适应检索或工具调用的病理问题（Sec. 2.1）。医学多模态 RAG 中，MMed-RAG 的图像向量库只按成像模态（CT、X-ray 等）粗分，缺少器官/组织系统级标注；MedRAG、Medical Graph RAG 依赖知识图谱，结构复杂、扩展性差；还有不少工作只做文本检索（Sec. 1）。本文的位置是：**把检索单元升级为教科书整页（图 + 文），把“检索策略”升级为由 GRPO 训练的路由决策**，并复用同组 Patho-R1-7B 作为推理引擎。

> [!NOTE]
> 与 [QCAgent](116-qcagent.md) 的区别：QCAgent 是零训练的报告质控 Agent，检索对象是**当前切片的 patch 特征**（CONCH）；Patho-AgenticRAG 检索的是**外部教科书页**，并且专门训练了路由器。二者都把 Patho-R1 当作形态推理/作答模型，但知识来源与是否训练完全不同。

## 3. 核心方法和数据流

```pipeline
知识库构建 | 600+ 本病理教科书约 30 万页，过滤后保留 20 万+ 页，按 15 个组织分区组织
页级嵌入 | ColQwen2 把整页图文编码到同一向量空间，HNSW 索引写入 Milvus（Fig. 1、Fig. 2）
查询与路由 | Agentic Router 解析问题并输出决策路径：是否调用 RAG、改写次数 $n$、是否用分区分类器、分区 $C_j$
初检与重排 | 文本检索取 top-20 页；Patho-Fusion 用文本/图像相似度矩阵的统计量重排（Eq. (1)）
多轮取证 | VRAG Agent 调检索工具多轮取页，裁剪页面、总结与问题相关的文本与图像证据
推理输出 | Patho-R1-7B 结合总结证据与原始问题生成带证据的答案（Fig. 2）
```

**图意说明**：离线部分负责“把书变成可检索的页级向量”，在线部分由路由器决定检索策略，VRAG Agent 负责真正取页和总结，Patho-R1 负责最终推理。RL 只发生在路由器的决策路径上。

### 3.1 多模态病理知识库

作者收集 600 多本权威病理教科书，约 30 万页，过滤后保留**20 万+ 高质量页面**，转换为图像形式以保留版面中的图与文（Sec. 3.2）。用 **ColQwen2** 把页级图文编码到统一向量空间，采用 **HNSW** 索引存入 **Milvus**（Sec. 3.2；Fig. 2 标注库规模为 20 万+ 页、1.5 亿+ 向量）。知识库在概念上切成 **15 个组织分区**（Fig. 1 示例：Partition 1 Breast、Partition 2 Histology and Embryology、……、Partition 15 General and Comprehensive），供路由器按需启用分区分类器。

### 3.2 Patho-Fusion：为什么不是简单加权平均

设文本—文档相似度矩阵为 $\mathbf{S}_t \in \mathbb{R}^{N_t \times N_d}$，图像—文档相似度矩阵为 $\mathbf{S}_v \in \mathbb{R}^{N_v \times N_d}$：$N_t$ 是查询文本 token 数，$N_v$ 是查询图像 patch 数，$N_d$ 是文档 token 数。论文给出的融合重排公式为（Eq. (1)，p. 29923）：

$$
\operatorname{std}\!\left(\operatorname{std}(\mathbf{S}_t[i,:])\right)\times
\left[\operatorname{mean}\!\left(\kappa(\mathbf{S}_t[i,:])\right)\right]^2
\times \operatorname{mean}\!\left(\kappa(\mathbf{S}_v[i,:])\right)
+ \operatorname{mean}\!\left(\max(\mathbf{S}_t[i,:])\right)
$$

其中 $\kappa(\cdot)$ 为一行的峰度（kurtosis），$\operatorname{std}(\cdot)$ 为标准差，$\mathbf{S}_t[i,:]$ 是第 $i$ 个查询 token 对所有文档 token 的相似度行。原文对 $\operatorname{std}(\operatorname{std}(\mathbf{S}_t[i,:]))$ 外层 std 的聚合下标没有显式写出（从上下文看应对查询 token $i$ 聚合）；这里按论文印刷式抄录。

**它在做什么**：第一项衡量“相似度分布是否尖锐、是否有少数 token 特别像”——高方差、高峰度说明查询只对页面里少数真正相关的 token 强响应，应该被奖励；如果整页到处都像，相似度分布平坦、标准差小，则更像噪声页，降权。第二项 $\operatorname{mean}(\max(\mathbf{S}_t[i,:]))$ 沿用 CoPaLi 的最大相似度聚合，保证基本相关性。图像模态**只通过峰度**进入公式：论文明确说没有使用 $\operatorname{mean}(\mathbf{S}_v[i,:])$，因为图像平均相似度高也可能只是噪声（Sec. 3.3）。Fig. 3 的定性例子是：原始文本相似度排第一的页面经融合后掉到第二，原因是它的注意力更分散；原来排第二的页面因“高相似 + 集中注意力”升到第一。

### 3.3 路由决策与分层奖励（以及“检索奖励”到底是什么）

Agentic Router 针对原始问题 $Q_{\text{orig}}$ 输出一条路径 $P$，训练目标是让期望路径奖励最大（Eq. (2)）：

$$
\max_{\pi}\ \mathbb{E}_{P\sim\pi(Q_{\text{orig}})}
\left[R_{\text{final}}(P, P_{\text{gt}})\right]
$$

路径由四步决策组成（Sec. 3.5）：

- **Decision 1：是否调用 RAG？** 不调用则终止，路径为 `{rag: False}`，适合无需外部知识的简单题；调用则进入下一步。
- **Decision 2：如何分解任务？** 路由器可改写查询一次或多次，使查询更贴合检索语义；路径记录改写次数 $n$。
- **Decision 3：是否使用组织分区分类器？** 不用则全库检索；用了则从 $\{C_1,\dots,C_m\}$ 中选分区。
- **Decision 4：分区是否正确？** 检查所选分区 $C_j$ 是否把问题放进了正确的组织分区。

正文给出的分层奖励 Algorithm 1 只比较路径字段是否与参考路径 $P_{\text{gt}}$ 一致，$R_{\text{final}} \in [0,4]$：

| 路径情况 | 得分规则（Algorithm 1） |
|---|---|
| `rag` 判断不一致 | 直接 0 分 |
| `rag = False` 且判断正确 | 4 分（Path A） |
| `rag = True` 且判断正确 | 先得 1 分（Path B） |
| 改写次数 `rewrite_count` 一致 | 再加 1 分 |
| 不使用 classifier 且判断正确 | 再加 2 分（Path B.1，满分 4） |
| 使用 classifier 且判断正确 | 再加 1 分；若 `partition` 也正确，再加 1 分（Path B.2，满分 4） |

> [!WARNING]
> **不要把两类“检索/路由奖励”混为一谈**：
> 1. **路由/路径奖励（Algorithm 1 的 $R_{\text{final}}$）**：评的是路由器输出的**结构化路径**——是否调用 RAG、改写次数、是否用分类器、分区对不对。它是离散的路径匹配分数，不是检索相关性，也不是答案正确性。
> 2. **检索查询正确性（Fig. 1 的 “Retrieval Query Correctness”）**：评的是**改写后的查询内容**是否写对。正文只在 Fig. 1 列出这个奖励名字，**没有给公式**；Algorithm 1 在 Decision 2 里只比较 `rewrite_count`（改写次数），改写次数对就给 1 分，**并不检查改写内容对不对**。两件事并不等价。
> 3. **Format**（Fig. 1 的 “1. Format”）约束输出格式；Algorithm 1 也未把 format 写进 4 分规则。**Partition Select Correctness**（Fig. 1 的 “3. Partition Select Correctness”）大致对应 Algorithm 1 的 Decision 3/4，但正文同样没有单独给它的奖励公式。
> 4. **检索命中率**：Table 1 离线评估 Patho-Fusion 重排（Sec. 4.1）。Algorithm 1 没有把这张表的 Recall 写进路由奖励。
>
> **参考路径从哪里来？** [扩展版附录 C.1、Fig. 5](https://arxiv.org/pdf/2508.02258) 报告：作者从 Quilt-VQA 和 Path-VQA 训练集筛出 Patho-R1 答错和答对的题各 2,200 道，分别作为需要和不需要检索的样本，再用 QwenMax 蒸馏工具调用路径。附录 C 没有另列查询内容正确性的评分公式。
>
> [推测] 我会在同一道题上分别跑一次检索和不检索。原本答错也可能是因为看错图，教材未必能纠正；原本答对也可能只是猜中。**答错与否可以用来挑训练题，却不能直接量出查教材的收益。**

**GRPO 更新**：对每个问题采样一组路径 $G_Q=\{(P_1,r_1),\dots,(P_n,r_n)\}$，组内归一化优势（Eq. (4)）：

$$
A_i(P_i\mid Q)=\frac{r_i-\mu_Q}{\sigma_Q+\eta}
$$

再最大化带 KL 正则的 GRPO 目标（Eq. (5) 的简化写法）：

$$
\mathbb{E}_{q\sim P(Q),\{o_i\}\sim\pi_{\theta_{\text{old}}}}
\left[
\frac{1}{G}\sum_{i=1}^{G}\frac{1}{|o_i|}\sum_{t=1}^{|o_i|}
\min\!\left(
\frac{\pi_\theta(o_{i,t}\mid q,o_{i,<t})}{\pi_{\theta_{\text{old}}}(o_{i,t}\mid q,o_{i,<t})}\hat A_{i,t},
\ \operatorname{clip}(\cdot,1-\epsilon,1+\epsilon)\hat A_{i,t}
\right)
-\beta D_{\text{KL}}\big(\pi_\theta\|\pi_{\text{ref}}\big)
\right]
$$

**SFT 冷启动**：Fig. 1 与 Sec. 4.2 指出，直接 GRPO 收敛差；SFT 数据太多又会让输出模式僵化、泛化差；所以先用**少量 SFT 数据**做冷启动再 GRPO。正文与 Fig. 4 对比了无 SFT（GRPO4k）、大 SFT（SFT4k-GRPO400）与轻量 SFT（SFT400-GRPO4k）。

## 4. 论文证据与实验范围

### 4.1 协议与检索实验

- **检索评测**：100 对由领域专家整理的“图像—问题—答案”，随机 50% 训练、50% 测试；Patho-Fusion 的参数只在训练折上优化，防数据泄漏（Sec. 4.1）。
- **指标**：Recall@1/5、MRR@1/5/20、NDCG@1/5/20；因为重排阶段只有 20 个候选，Recall@20 对所有方法相同，表中省略。
- **闭卷基准**：PathVQA、Quilt-VQA 的 Yes/No 题；PathMMU-test 与 PathMMU-test-tiny（左右两组各 5 个子集列）；MedXpertQA；OmniMedVQA（Bright Challenge）。推理引擎为 Patho-R1-7B。

**Table 1 检索对比**（p. 29925；括号内为排名）：

| Method | Rec@1 | Rec@5 | MRR@1 | MRR@5 | MRR@20 | NDCG@1 | NDCG@5 | NDCG@20 |
|---|---|---|---|---|---|---|---|---|
| CoPaLi (Text) | 0.640 (2) | **0.900 (1)** | 0.640 (2) | 0.734 (2) | 0.736 (2) | 0.740 (2) | 0.804 (2) | 0.796 (2) |
| CoPaLi (Image) | 0.060 (3) | 0.220 (3) | 0.060 (3) | 0.112 (3) | 0.170 (3) | 0.080 (3) | 0.174 (3) | 0.359 (3) |
| WeiMoCIR | 0.060 (3) | 0.200 (4) | 0.060 (3) | 0.102 (4) | 0.158 (4) | 0.080 (3) | 0.163 (4) | 0.342 (4) |
| Patho-Fusion (ours) | **0.720 (1)** | 0.880 (2) | **0.720 (1)** | **0.777 (1)** | **0.784 (1)** | **0.820 (1)** | **0.824 (1)** | **0.827 (1)** |

注意：Patho-Fusion 在 8 个指标里拿了 7 个第一，但 **Rec@5 低于纯文本 CoPaLi（0.880 对 0.900）**；纯图像 CoPaLi 与 WeiMoCIR 极差（Rec@1 仅 0.060），说明通用图文融合不能直接搬到病理页检索。

### 4.2 表 2 怎么读：左右两组、各 5 个来源列

> [!NOTE]
> **Table 2 的分组**：原表不是“9 个模型 × 10 个指标”，而是 **2 个测试集组 × 每组 5 个来源子集**。左组标题是 **PathMMU-test**，右组标题是 **PathMMU-test-tiny**；两组列名完全相同，依次为 **Atlas、EduContent、PathCLS、PubMed、SocialPath**。原表把两组并排放，所以一行有 10 个数字；读表时必须先按左右切成两组，不能把第 6 列当成左组的第 6 个指标。

**Table 2 左组：PathMMU-test（p. 29927）**

| Model | Atlas | EduContent | PathCLS | PubMed | SocialPath |
|---|---|---|---|---|---|
| InternVL2-8B | 43.68 | 44.86 | 23.77 | 44.56 | 45.40 |
| InternVL2.5-8B | 50.06 | 50.62 | 32.84 | 50.02 | 50.87 |
| InternVL3-8B | 54.07 | 50.80 | 39.09 | 54.04 | 53.32 |
| Llama-3.2-11B-VI | 41.05 | 37.49 | 26.72 | 38.82 | 39.21 |
| Llama-3.2V-11B-cot | 51.81 | 45.45 | 30.76 | 48.15 | 46.10 |
| LLaVA-Onevision-7B | 21.65 | 21.27 | 12.01 | 27.77 | 21.25 |
| Qwen2.5VL-7B | 41.18 | 43.20 | 24.82 | 42.77 | 39.67 |
| Patho-R1-7B | 75.34 | 66.43 | 45.40 | 66.06 | 67.93 |
| **Patho-AgenticRAG** | **78.32** | **70.96** | **53.16** | **69.69** | **71.06** |

**Table 2 右组：PathMMU-test-tiny（p. 29927）**

| Model | Atlas | EduContent | PathCLS | PubMed | SocialPath |
|---|---|---|---|---|---|
| InternVL2-8B | 46.63 | 50.59 | 21.47 | 49.11 | 51.38 |
| InternVL2.5-8B | 51.44 | 50.59 | 29.38 | 55.87 | 57.80 |
| InternVL3-8B | 58.17 | 54.90 | 42.94 | 57.65 | 60.55 |
| Llama-3.2-11B-VI | 45.19 | 38.04 | 29.38 | 39.50 | 41.74 |
| Llama-3.2V-11B-cot | 49.04 | 47.06 | 29.94 | 53.38 | 45.41 |
| LLaVA-Onevision-7B | 31.25 | 21.18 | 13.56 | 31.32 | 18.35 |
| Qwen2.5VL-7B | 44.23 | 49.41 | 24.86 | 44.84 | 40.83 |
| Patho-R1-7B | **81.73** | 75.29 | 44.63 | **72.24** | 67.89 |
| **Patho-AgenticRAG** | 79.33 | **76.47** | **57.22** | **72.24** | **74.70** |

**读表结论（与正文互证）**：
- 左组 PathMMU-test：Patho-AgenticRAG **5/5 子集第一**，比同底座 Patho-R1-7B 分别高 2.98、4.53、7.76、3.63、3.13 个百分点。
- 右组 PathMMU-test-tiny：Patho-AgenticRAG **3 胜 1 负 1 平**——Atlas 输给 Patho-R1（79.33 对 81.73），PubMed 打平（72.24），EduContent、PathCLS、SocialPath 胜出。因此正文“best overall performance across most tasks”是准确的，但不能说“全胜”。
- 同一模型在 tiny 组并非单调更好/更差，说明子集采样与题目难度会显著影响分数；不能只看总表头不看列名。

### 4.3 其他闭卷基准（Table 3）与消融（Fig. 4）

**Table 3**（p. 29927；Quilt/Path 为 Yes/No 题，MedXpert 为 MedXpertQA，OmniMed 为 OmniMedVQA Bright Challenge）：

| Model | Quilt-VQA | Path-VQA | MedXpert | OmniMed Bright |
|---|---|---|---|---|
| InternVL2-8B | 60.56 | 61.36 | 10.00 | 40.56 |
| InternVL2.5-8B | 60.06 | 64.78 | 22.22 | 49.78 |
| InternVL3-8B | 33.82 | 18.56 | 15.56 | 65.28 |
| Llama-3.2-11B-VI | 63.27 | 63.50 | 13.33 | 47.08 |
| Llama-3.2V-11B-cot | 54.81 | 56.42 | 21.11 | 54.83 |
| LLaVA-Onevision-7B | 24.20 | 52.38 | 16.67 | 31.46 |
| Qwen2.5VL-7B | 52.19 | 41.82 | 12.22 | 43.60 |
| Patho-R1-7B | 64.72 | 46.97 | 22.00 | 70.79 |
| **Patho-AgenticRAG** | **75.80** | **80.34** | **60.00** | **90.11** |

**消融证据（Sec. 4.2、Fig. 4）**：
- 不做 SFT 直接 GRPO 收敛差；SFT 数据过多导致“缺乏泛化能力、输出模式僵化”；轻量 SFT（SFT400）再 GRPO 是折中。
- 正文给出的具体数：PathVQA 从 GRPO4k 的 77.51% 提到 SFT400+GRPO4k 的 80.34%；Quilt-VQA 从 60.93% 提到 75.80%（+14.87）。
- Fig. 4 对比了 Patho-R1、+Qwen3、+GRPO4k、+SFT4k-GRPO400、+SFT400-GRPO4k 五组设置，但**没有单独报告“只做 SFT400、不做 GRPO”这一组**，所以主文无法把 SFT 冷启动与 GRPO 的增量完全拆开。

### 4.4 Claim–Evidence Map 与局限

| 主张 | 支撑证据 | 强度 |
|---|---|---|
| 页级图文融合重排优于纯文本/纯图像/通用融合 | Table 1：7/8 指标第一；Rec@5 仍输纯文本 | [显式] |
| Patho-AgenticRAG 在复杂病理问答上优于 Patho-R1 与通用 VLM | Table 2/3：PathMMU-test 5/5 第一；tiny 3 胜 1 负 1 平；Quilt/Path/MedXpert/OmniMed 全第一 | [显式] |
| 少量 SFT 冷启动 + GRPO 优于无 SFT 或大 SFT | Fig. 4、Sec. 4.2 给出 PathVQA/Quilt-VQA 两个点 | [显式] |
| 路由器学到“是否检索/分区”的泛化策略 | 没有单独的路由准确率、路径分析或跨数据集路由表 | [推测] |
| 加入检索能减少病理 VLM 幻觉 | 主表只有准确率，未给幻觉率/证据忠实度指标；Table 3 的提升可间接支持 | [隐含] |

**主要局限**：
1. **检索评测规模小**：Table 1 的检索集只有 100 对（训练/测试各 50），没有报告置信区间或多次随机划分；Patho-Fusion 有多个统计量（std、kurtosis、max、平方）在 50 个训练样本上优化，存在过拟合风险（Sec. 4.1）。
2. **RL 奖励只覆盖路由路径，未覆盖答案质量与检索证据命中**：Algorithm 1 最高 4 分完全由路径字段匹配决定，既不看最终答案对不对，也不看取回的页面是否真包含证据；检索查询正确性在 Fig. 1 出现但正文无公式（Sec. 3.5、Fig. 1）。
3. **缺少关键消融**：没有“只 SFT400 不 GRPO”组，也没有“去掉路由器、固定始终检索”或“去掉分区分类器”的主表对照；因此路由 RL 带来的净收益不能从现有表格单独读出（Sec. 4.2、Fig. 4）。
4. **数字与表述的小矛盾**：正文称 Quilt-VQA 相对 Patho-R1 “+13.37% improvement（75.80% vs. 64.72%）”，但 75.80−64.72 = **11.08 个百分点**；MedXpert（60.00 vs. 22.00）与 OmniMed（90.11 vs. 70.79）的差分别是 38.00 与 19.32 个百分点，论文把百分点差写成“% improvement”。引用时建议直接写原始分数，不照抄“+13.37%”。
5. **知识库与评测数据可得性**：200k+ 页教科书库、100 对检索评测集、训练/测试划分都未在仓库中完整提供，无法独立复现 Table 1–3 的绝对数。

## 5. 复现与审计重点

**官方仓库已核验**（2026-12-26）：[Patho-AgenticRAG](https://github.com/Wenchuan-Zhang/Patho-AgenticRAG)。以下是代码结构核对，未运行：

```text
README.md
requirements.txt
demo/                  # patho_agenticrag.py、vrag_agent.py、wrapper.py、agent_prompt.md
search_engine/         # milvus_ingestion.py、milvus_search_engine(_api).py、offline_rerank.py
multimodal_fusion/     # 融合公式搜索/分析脚本（gp_evolution、ndcg、similarity_discovery 等）
pdf_datasets/          # 19 个组织分区文件夹、共 57 张示例页图
docs/                  # agent_demo_detailed.ipynb、casestudy.png
```

**关键缺口**：
- **没有 GRPO/RL 训练代码**：仓库只给推理 demo、Milvus 检索和融合公式分析脚本，没有 Agentic Router 的 SFT/GRPO 训练脚本、奖励实现或训练数据；Algorithm 1 的 `Format` 与 `Retrieval Query Correctness` 奖励在代码中如何实现**未确认**。
- **模型权重可下载**：README 指向 Hugging Face 的 `WenchuanZhang/Agentic-Router`、`autumncc/Qwen2.5-VL-7B-VRAG`（VRAG Agent）与 `WenchuanZhang/Patho-R1-7B`（需 token）。
- **服务拓扑**：README 的 vLLM 启动示例为 Agentic-Router 占 1 张 GPU、VRAG-Agent 占 2 张、Patho-R1 占 2 张，外加 Milvus 服务；最小复现约需 5 张 GPU 级显存与 Docker/Milvus 环境。
- **数据**：仓库只带 57 张示例教科书页，完整 20 万+ 页库、100 对检索评测和 PathMMU/其他基准的题目与 prompt 需另行准备。

**复现 Rubric**：

| 维度 | 评级 | 说明 |
|---|---|---|
| 代码可运行性 | 中等 | 推理 demo 与 Milvus 检索代码齐全；RL 训练缺失 |
| 数据可得性 | 困难 | 完整知识库、检索评测集未开源，仅 57 张示例页 |
| 超参完整性 | 部分公开 | 扩展版附录 C.2：Qwen3-4B，SFT 用 400 题、学习率 $10^{-5}$；GRPO 用 4,000 题，actor 和 critic 学习率分别为 $10^{-6}$ 和 $10^{-5}$，两阶段各 3 轮。未见完整批量和 KL 设置 |
| 训练成本 | 困难 | 扩展版附录 C.2 报告使用 8 张 RTX 4090 训练路由器；这是论文配置，不是推理最低要求 |
| 评测协议 | 中等 | 扩展版附录 D 给出提示词和评测说明；未确认完整划分脚本和随机种子 |
| 依赖环境 | 中等 | `requirements.txt` + Milvus Docker + 3 个模型；版本未完全锁定 |
| 总体难度 | 困难 | 复现推理链路可行；复现训练与表 1–3 绝对数困难 |

**建议复现路径**：
1. **最小验证**：按 README 启 Milvus 与三个模型，跑 `demo/patho_agenticrag.py`，核对 Fig. 2 的多轮 tool call 与 `crop & summarize` 流程是否复现。
2. **检索验证**：用仓库 `search_engine/offline_rerank.py` 与 `multimodal_fusion/` 在自带 57 张页图上验证 Eq. (1) 的排序方向（集中注意力页应排前）。
3. **训练验证**：按 Algorithm 1 分别构造不检索、检索但不分区、检索且分区的路径，逐项核分。附录 C 给出了训练设置，但缺少原始蒸馏轨迹和完整奖励实现，不能把自行实现的路由器当作原版。
4. **迁移对照**：把 Agentic-Router 的“是否检索/分区”逻辑接到 [QCAgent](116-qcagent.md) 的 CONCH patch 检索或 WSI Agent 上，作为外部知识路由的对照实验（属于未验证设想）。

## 6. 建议阅读顺序

1. **Abstract + Sec. 1**：先抓“为什么病理 RAG 必须保留图像”和三条贡献。
2. **Fig. 1 + Sec. 3.1–3.2**：看清知识库怎么建（教科书页 → ColQwen2 → HNSW/Milvus → 15 分区），以及 Fig. 1 里 Reward Design 的三项名字。
3. **Sec. 3.3 + Eq. (1) + Fig. 3**：重点读 Patho-Fusion 为什么用 std/kurtosis 而不是平均相似度；注意公式印刷式的外层 std 下标问题。
4. **Sec. 3.4–3.5 + Algorithm 1 + Eq. (2)–(5)**：重点区分“路由/路径奖励”与 Fig. 1 的 “Retrieval Query Correctness”；看 Algorithm 1 的 4 分怎么分配。
5. **Sec. 4.1 + Table 1**：检索实验的 100 对协议与 Rec@5 例外。
6. **Sec. 4.1–4.2 + Table 2/3 + Fig. 4**：先按左右两组读 Table 2，再看 Table 3 全指标与 SFT/GRPO 消融。
7. **仓库 `demo/` 与 `search_engine/`**：看推理链路实际如何调用 Milvus、VRAG Agent 和 Patho-R1。

## 7. 前后关联

- **[Patho-R1](111-patho-r1.md)（AAAI 2026，同组）**：提供 7B 病理推理底座。Patho-AgenticRAG 直接把它当推理引擎，相当于在 Patho-R1 外包一层“教科书页图文 RAG + 路由 RL”。
- **[PathAgent](112-pathagent.md)（ECCV 2026）**：零训练 WSI Agent，强在切片内动态缩放和显式证据轨迹；Patho-AgenticRAG 不导航 WSI，而是检索外部教科书页，并且用 GRPO 训练路由器，二者可以互补（切片内取证 + 外部知识取证）。
- **[WholeSight](114-wholesight.md)（arXiv 2026-12）**：把 WSI 变成交互环境，用 SFT + 在线 RL 联合训练单一多模态 Agent 学看片与推理；Patho-AgenticRAG 的 RL 只训练外部路由器，不更新 VLM，代表“agent-centric RL”路线（Sec. 2.2 也明确说直接端到端 RL 大 VLM 不现实）。
- **[QCAgent](116-qcagent.md)（MICCAI 2026）**：零训练报告质控 Agent，用 CONCH 检索当前切片 patch、Patho-R1 重看 patch；Patho-AgenticRAG 用同一底座模型，但检索对象换成教科书页，且多了路由 RL。两篇可对照“病例内检索”与“外部知识检索”。

## 8. 链接

- AAAI 官方页：<https://ojs.aaai.org/index.php/AAAI/article/view/40239>
- 扩展版 arXiv：<https://arxiv.org/abs/2508.02258>
- 官方代码：<https://github.com/Wenchuan-Zhang/Patho-AgenticRAG>
- 模型入口：<https://huggingface.co/WenchuanZhang/Agentic-Router>｜<https://huggingface.co/autumncc/Qwen2.5-VL-7B-VRAG>｜<https://huggingface.co/WenchuanZhang/Patho-R1-7B>
