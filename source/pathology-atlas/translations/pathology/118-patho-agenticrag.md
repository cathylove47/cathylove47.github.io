# Patho-AgenticRAG：迈向基于强化学习的病理视觉语言模型多模态智能体检索增强生成

> **非官方中文翻译**。版本：AAAI-26 正式论文（9 页，Proceedings, pp. 29921–29929）。  
> 原文链接：<https://ojs.aaai.org/index.php/AAAI/article/view/40239>  
> 代码：<https://github.com/Wenchuan-Zhang/Patho-AgenticRAG>  
> 扩展版：<https://arxiv.org/abs/2508.02258>  
> 说明：本译文按原文顺序完整翻译标题、作者单位、摘要、正文、脚注、图题与图中文字、表格及数据、公式、算法、致谢与参考文献。原文引用的附录 A–D 未包含在这份 9 页正式版 PDF 中，可参见扩展版。译文仅供学习交流，如有歧义请以英文原文为准。

**Wenchuan Zhang$^{1,2,*}$、Jingru Guo$^{3,*}$、Hengzhe Zhang$^{4,*}$、Penghao Zhang$^5$、Jie Chen$^2$、Shuwan Zhang$^6$、Zhang Zhang$^1$、Yuhao Yi$^{1,2,\dagger}$、Hong Bu$^{1,2}$**

$^1$ 四川大学华西医院病理科  
$^2$ 四川大学华西医院临床病理研究所  
$^3$ 多伦多大学  
$^4$ 惠灵顿维多利亚大学工程与计算机科学学院  
$^5$ 独立研究者  
$^6$ 中国医科大学附属盛京医院病理科  

电子邮箱：`zhangwenchuan@stu.scu.edu.cn`, `yuhaoyi@scu.edu.cn`

\* 这些作者贡献相同。  
$^\dagger$ 通讯作者。  
Copyright © 2026, Association for the Advancement of Artificial Intelligence (www.aaai.org). All rights reserved.（版权 © 2026，人工智能促进协会（AAAI，www.aaai.org）。保留所有权利。）

---

## 摘要

尽管视觉语言模型（Vision Language Models, VLMs）在医学影像中展现出泛化能力，但病理学由于超高分辨率、复杂组织结构和细微语义而呈现出独特挑战。这些因素使病理 VLM 容易产生幻觉，即生成与视觉证据不一致的输出，从而削弱临床信任。该领域现有的 RAG 方法大多依赖基于文本的知识库，限制了其利用诊断视觉线索的能力。为解决这一问题，我们提出 Patho-AgenticRAG，一种多模态 RAG 框架，其数据库基于权威病理学教材的页面级嵌入构建。不同于传统的纯文本检索系统，它支持文本–图像联合搜索，能够检索同时包含所查询文本和相关视觉线索的教材页面，从而避免关键图像信息的丢失。Patho-AgenticRAG 还支持推理、任务分解和多轮搜索交互，提高了复杂诊断场景中的准确性。实验表明，在多项选择诊断和视觉问答等复杂病理任务中，Patho-AgenticRAG 显著优于现有多模态模型。

**代码** — <https://github.com/Wenchuan-Zhang/Patho-AgenticRAG>  
**扩展版** — <https://arxiv.org/abs/2508.02258>

---

## 1 引言

随着大规模视觉语言模型（VLMs）的不断发展，多模态学习在自然图像理解、图文生成和医学图像分析等众多领域取得了突破性进展。与其他医学图像（如 X 射线、CT 和 MRI）相比，病理图像具有超高分辨率、细粒度结构和复杂语义关系，对模型的感知、推理和事实一致性能力提出了更高要求。

近年来，许多研究将 VLM 引入数字病理任务，如诊断辅助（Chen et al. 2025a）、风险分层（Liu et al. 2025）和问答系统（Lu et al. 2024）。然而，现有的病理 VLM 仍面临幻觉以及检索机制缺乏结构化语义控制等挑战，在需要事实支持与可追溯证据的任务中尤为突出。构建一个可靠、具备一致性保证的多模态病理 VLM 是一个关键问题。虽然检索增强生成（RAG）已被应用于医学多模态任务，以增强医学推理的准确性和可信度，但在病理图像分析中仍存在局限。MMed-RAG 提出了一种通用的多模态医学 RAG 系统（Xia et al. 2025），但其图像向量库缺乏针对器官或组织系统的细粒度标注，仅按成像模态（如 CT、X 射线）分类。一些研究仅依赖文本检索，忽视了图像在支持 VLM 推理中的关键作用，尤其是在图文一致性和视觉证据场景中（Jabal et al. 2024; Cheetirala et al. 2025）。MedRAG 和 Medical Graph RAG 等方法引入了由知识图谱引导的复杂推理，但存在设计复杂、缺乏可扩展性以及对临床任务适应性差等问题（Zhao et al. 2025; Wu et al. 2024）。Liu et al. 中的 RAG 模块也受限于指令遵循不足，阻碍了稳定的知识抽取（Liu et al. 2023）。本研究旨在为病理 VLM 构建智能检索增强生成框架，以提高模型在复杂问答和推理任务中的可信度与可解释性。

我们的方法聚焦三个维度：多模态知识检索、智能规划能力以及对病理场景的适应性。与以往基于静态提示或文本检索的 RAG 框架不同，Patho-AgenticRAG 引入了多模态图文检索模块以及具备规划能力的智能体机制，使模型能够更有效地从结构化病理知识库中检索目标图像和相应知识内容，并进行合理整合与推理。我们还引入了强化学习优化策略，使智能体在复杂且不确定的问答环境中更加稳健和具有泛化性（见图 1）。主要贡献总结如下：

- 我们提出了一种新颖的多模态检索机制，将多模态（图像–文本）向量空间建模与组织感知检索策略相结合。这显著提高了目标知识片段的召回率，同时保证了准确性，为病理诊断任务中的细粒度知识对齐提供了保障。
- 我们在 Agentic RAG 系统中构建了具备规划能力的智能体，能够针对复杂的自然语言病理问题自主规划多轮检索与推理轨迹。它动态调用相关多模态知识，并有效支持诊断任务中的长期依赖建模与多跳推理。
- 我们提出了一种面向医学诊断、基于 GRPO 的工具集成推理训练范式。该范式使智能体能够在复杂病理问答场景中做出细粒度决策，例如是否调用检索、如何重写问题，以及如何分配领域特定工具或分类器。它通过促进稳健决策和可靠的工具协调，应对医学推理的高风险特性。

**图 1：Patho-AgenticRAG 中的知识库构建与智能体训练方法**

图中文字（按图示结构翻译）：

- **传统多模态 RAG**：`OCR` → `Text` → `Text Embed. Model`；`VLM Caption`；`7.22s/page`。
- **Patho-AgenticRAG（ours）**：无需预处理即可对富含文本的图像进行基于文本的查询。
  - `Filtered high quality textbook pages`（筛选后的高质量教材页面）→ `Vision encoder`（视觉编码器）→ `Qwen2 LM Decoder` → `Proj.` → `ColQwen`。
  - `Milvus Vector Database`（Milvus 向量数据库）：`Partion1: Breast`（分区 1：乳腺）、`Partion2: Histology and Embryology`（分区 2：组织学与胚胎学）、……、`Partion15: General and Comprehensive`（分区 15：一般与综合）；`HNSW Index`（HNSW 索引）；`0.39s/page`。
- **数据蒸馏**：`<think>This question pertains to ... we need to understand ... it falls under the ...</think>`、`<tool_call> ... </tool_call>`。
- **训练** → **Agent SFT** → `Lack of Generalizable Capabilities & Rigid Output Patterns`（缺乏泛化能力且输出模式僵化）❌。
- **少量数据用于 SFT 作为冷启动** + **用于 GRPO 的奖励设计**：`1. Format`（格式）、`2. Retrieval Query Correctness`（检索查询正确性）、`3. Partition Select Correctness`（分区选择正确性）；`Accelerates the convergence of reinforcement learning`（加速强化学习收敛）；`Performs best in the ablation study`（在消融研究中表现最佳）✅；**冷启动 + 强化学习**。
- **检索器的多模态融合公式**：`Evaluate on the training set`（在训练集上评估）；`Modify the formula`（修改公式）；`Pages consisting entirely of images are easily retrieved`（完全由图像组成的页面容易被检索）$S_t+\pi(S_t,S_v)$ ❌；`Accurately retrieves areas with high similarity concentration`（准确检索相似度高度集中的区域）$S_t+\pi(\kappa(S_t),\kappa(S_v))$ 🌟。

---

## 2 相关工作

### 2.1 多模态智能体 RAG

检索增强生成通过整合外部知识来增强大语言模型，提高其完整性和事实准确性（Lewis et al. 2020; Huang et al. 2025）。传统 RAG 系统——如 Naïve RAG（Zhai et al. 2023; Lee et al. 2024）和 Advanced RAG（Yu et al. 2024; Cho et al. 2024）——遵循固定的“检索后阅读”流程，适用于简单查询，但在需要多步推理、自适应检索或工具使用的任务上表现不足（Singh et al. 2025）。Agentic RAG 通过引入自主智能体（Gao et al. 2023）推进了这一范式，这些智能体能够规划检索（Joshi et al. 2024）、调用工具（Chen et al. 2025b）、优化输出（Ravuru, Sakhinana, and Runkana 2024），并在角色或模态之间协作（Wang et al. 2025; Jin et al. 2025; Wu et al. 2025）。然而，在医学领域，研究主要集中于文本或结构化数据（Thakrar, Basavatia, and Daftardar 2025; Zeggai et al. 2025），忽视了医学图像中蕴含的丰富诊断信息——尤其是在病理学等视觉驱动领域，组织形态、染色模式和空间结构至关重要。

### 2.2 面向医学 VLM 的强化学习

强化学习（RL）提供了一条有前景的途径，使 VLM 输出符合临床准确性要求，尤其是在幻觉可能有害的高风险场景中（Zhang et al. 2025）。一个关键挑战是维持视觉证据与文本输出之间的事实一致性（Sun et al. 2025; Chen et al. 2024）。然而，由于高质量医师标注奖励有限（Pham and Ngo 2025）、训练不稳定以及所学行为可解释性差（Zhu et al. 2025），对大型 VLM 进行直接端到端 RL 并不现实。近期工作转而采用以智能体为中心的方法，将 RL 应用于外部智能体而非模型参数。这些智能体优化决策——例如构造更好的查询、验证回答或选择外部知识（Xia et al. 2025; Jin et al. 2025; Wu et al. 2025）——从而提供更安全、更透明且更可控的优化。

---

## 3 方法论

### 3.1 整体框架

整体架构采用模块化设计，包含四个主要组件。1. **多模态病理知识库**：这是一个专用向量数据库，包含丰富的病理学教材页面集合。它作为外部存储，供智能体查询以收集相关证据，例如相似病例的图像及其对应的诊断描述；2. **智能体路由器**：这是我们框架的中央处理单元。它接收初始诊断查询，将其分解为逻辑上有序的子任务并进行规划；3. **VRAG 智能体**（Chen et al. 2025b）：该模块支持多轮检索与摘要。它与知识库交互，并将返回的教材图像蒸馏为简洁、有用的信息。4. **核心视觉语言模型（推理引擎）**（Zhang et al. 2025）：我们使用预训练的病理 VLM 作为基础推理引擎。借助 VRAG 智能体提供的上下文摘要，它执行推理以回答诊断查询。

### 3.2 多模态病理知识库的构建

为支持病理学中的检索增强推理，我们构建了一个高质量多模态知识库，整合权威的文本与视觉信息。我们通过收集 600 多部权威病理学教材整理出大规模语料——总计约 300,000 页；在去除无关内容后，保留了超过 200,000 页高质量页面，并将其转换为基于图像的样本以用于诊断相关性分析。使用 ColQwen2 模型（Faysse et al. 2025），我们将图像–文本对嵌入到统一向量空间中，以同时捕捉视觉和语义信号。嵌入使用 HNSW 算法（Malkov and Yashunin 2018）建立索引，并存储在 Milvus（Wang et al. 2021）中，以支持推理过程中的高效高维检索。完整构建细节见附录 A。

### 3.3 多模态融合

**方法** 令 $S_t \in \mathbb{R}^{N_t \times N_d}$ 表示文本–文档相似度矩阵，$S_v \in \mathbb{R}^{N_v \times N_d}$ 表示图像–文档相似度矩阵，其中 $N_t$ 是文本 token 数，$N_v$ 是图像 patch 数，$N_d$ 是文档 token 数。这两种模态通过下式融合：

$$
\operatorname{std}\!\left(\operatorname{std}(S_t[i,:])\right)\times \left[\operatorname{mean}\!\left(\kappa(S_t[i,:])\right)\right]^2
\times \operatorname{mean}\!\left(\kappa(S_v[i,:])\right)+\operatorname{mean}\!\left(\max(S_t[i,:])\right),
\tag{1}
$$

其中 $\kappa(S_t[i,:])$ 表示所有文档 token 与文本 token $i$ 之间相似度得分的峰度，$\kappa(S_v[i,:])$ 表示所有文档 token 与图像 patch $i$ 之间相似度得分的峰度。第一项刻画标准差 $\operatorname{std}(\cdot)$ 与峰度 $\kappa(\cdot)$ 如何反映 token 或图像 patch 相对于数据库文档（以 $S_t$ 或 $S_v$ 中的行表示）的相似度得分变化。这鼓励检索结果对文档中的不同 token 赋予不同重要性，文档 token 以 $j=1,\ldots,N_d$ 索引。原因在于，实践中一页中通常只有一部分与数据库文档相关，这意味着 $S_t[i,j]$ 或 $S_v[i,j]$ 中只有部分第 $j$ 个元素有实质贡献。当文档的所有部分都表现出高响应，导致标准差较低时，这可能表明文档含有噪声、嵌入存在问题，应降低其优先级。第二项 $\operatorname{mean}(\max(S_t[i,:]))$，与 CoPaLi（Faysse et al. 2025）中一样，量化每个 token 对文档中任意 token 的最大相关性 $\max(S_t[i,:])$。

需要注意的是，图像模态相对于文档嵌入的相似度矩阵，即 $S_v \in \mathbb{R}^{N_v \times N_d}$，仅用于计算峰度 $\kappa(S_v[i,:])$，并不纳入来自图像模态的平均相似度信息（如 $\operatorname{mean}(S_v[i,:])$）。该设计强调关注页面上最相关的部分，这些部分通过较大的 $\kappa(S_v[i,:])$ 值识别。当一个 token 或 patch 与文档的所有部分都表现出高相似度时，它会被视为含噪检索结果，并在重排序时赋予较低分数。

**解释** 为直观理解式 (1) 如何影响重排序过程，我们在图 3 中展示了排名第一和第二的文档相对于查询文本嵌入和图像嵌入的相似度矩阵。如图 3 所示，排名第二的文档在文档嵌入的各个 token 上表现出更均匀的相似度或注意力。相比之下，排名第一的文档在文档嵌入的较少 token 上表现出更集中且更高的相似度。在这种情况下，排名第一的文档与查询的高相似度是有意义的，因为它源于对信息量最大 token 的集中关注。另一方面，排名第二的文档与查询的高相似度来自更分散的注意力，很可能由噪声引起。因此，尽管排名第二的特征在检索过程中最初具有最高的文本相似度，但经过融合公式重排序后，它降至第二位；而原先排名第二的文档则因其高相似度与集中注意力的结合升至首位。

### 3.4 具有多模态证据追踪的智能体诊断工作流

我们的系统采用多智能体工作流，将诊断查询转化为基于证据的结论。智能体路由器模块解析查询，将其分解为针对每个诊断候选的子任务，并创建高层检索计划。它将检索和证据聚合委托给 VRAG 智能体，后者在多模态知识库上执行多轮检索过程。首先，它使用候选特定的关键词进行基于文本的检索，然后基于图文相似度对结果进行重排序。通过迭代证据细化，如图 2 所示，智能体为每个候选构建包含最佳视觉证据的结构化提示。该提示被传递给视觉语言模型，由其执行对比推理，生成诊断和支持证据的报告。更多细节见附录 B。

**图 2：多轮检索与摘要过程示意图**

图中文字（按图示结构翻译）：

- **文本查询**：`Small, uniform tumor cells infiltrate in an Indian-file pattern. Which breast cancer type is this? A. Lobular breast cancer B. Ductal breast cancer C. Papillary breast cancer D. Mucinous breast cancer`（“小而均匀的肿瘤细胞以印第安列兵样模式浸润。这是哪种乳腺癌？A. 小叶乳腺癌 B. 导管乳腺癌 C. 乳头状乳腺癌 D. 黏液性乳腺癌”）。
- **图像查询**：病理图像。
- **真实答案**：`A`。
- **Think** → **Agentic Router（ours，我们的智能体路由器）** → **External Knowledge（外部知识）**。
- **工具调用 1**：`{"name": "rag", "parameters": {"query": "Histological features of invasive lobular carcinoma of the breast, including Indian-file pattern"}}`（“乳腺浸润性小叶癌的组织学特征，包括印第安列兵样模式”）。
- **工具调用 2**：`{"name": "rag", "parameters": {"query": "How to differentiate ductal, papillary, and mucinous breast carcinoma histologically"}}`（“如何在组织学上鉴别导管癌、乳头状癌和黏液癌”）。
- **分类器调用**：`{"name": "classifier", "parameters": {"partition": "Breast"}}`（分区：乳腺）。
- **数据库**：`over 200k pages of textbook`（超过 20 万页教材）、`over 150m vectors`（超过 1.5 亿个向量）；`Top20 Pages for each query`（每个查询的前 20 页）。
- **VRAG 智能体**：`Text Retrieval`（文本检索）、`Max Sim.`（最大相似度）、`Rerank by the similarity of image query`（根据图像查询相似度重排序）、`Crop & summarize info.`（裁剪并摘要信息）、`Multi-Turn Interaction`（多轮交互）。
- **工具调用 1 的 Top1 页面**：`Invasive lobular carcinoma. Characteristic histologic features are: one cell wide files of round regular tumour cells (Indian file)`（“浸润性小叶癌。特征性组织学表现：单细胞宽的规则圆形肿瘤细胞条索（印第安列兵样）”）。
- **工具调用 2 的 Top1 页面**：`Ductal and lobular carcinomas represent 75% and 25% of metastases ... papillary, cribriform or diffuse patterns ...`（“导管癌和小叶癌分别占转移灶的 75% 和 25%……乳头状、筛状或弥漫性模式……”）；`mucinous carcinoma ... B Hybrid endometrioid-like/mucinous`（“黏液性癌……B 混合性子宫内膜样/黏液性”）。
- **汇总信息**：
  - `Q1: Histological features of invasive lobular carcinoma of the breast, including Indian-file pattern`（问题 1：乳腺浸润性小叶癌的组织学特征，包括印第安列兵样模式）
  - `A: Histological features of invasive lobular carcinoma of the breast include uniform small round tumor cells infiltrating the stroma in a single-file (Indian-file) arrangement and circumferentially around ducts in a target-like pattern.`（回答：乳腺浸润性小叶癌的组织学特征包括均匀的小圆形肿瘤细胞以单列（印第安列兵样）排列浸润间质，并以靶环样模式环绕导管周围。）
  - `Q2: How to differentiate ductal, papillary, and mucinous breast carcinoma histologically`（问题 2：如何在组织学上鉴别导管癌、乳头状癌和黏液癌）
  - `A: Histologically, ductal carcinoma shows glandular, papillary, cribriform, or diffuse growth patterns, often forming nests, trabeculae, or cords. Papillary carcinoma is characterized by prominent papillary structures with central fibrovascular cores. Mucinous carcinoma displays abundant extracellular mucin, with tumor cells floating loosely in mucin pools.`（回答：在组织学上，导管癌表现为腺样、乳头状、筛状或弥漫性生长模式，常形成巢状、小梁状或条索状结构。乳头状癌的特征是显著的乳头状结构，中央具有纤维血管轴心。黏液性癌显示大量细胞外黏液，肿瘤细胞松散地漂浮在黏液池中。）
- **Patho-R1 病理推理模型最终回答**：`<think>The Indian-file pattern is a hallmark of invasive lobular carcinoma, where tumor cells infiltrate the stroma in single-file lines. Lobular carcinoma cells are typically small and uniform with scant cytoplasm and round nuclei. In contrast, ductal carcinoma (B) forms solid nests and trabeculae, papillary carcinoma (C) has fibrovascular cores in papillary structures, and mucinous carcinoma (D) shows tumor cells in mucin pools. The observation of small cells, uniform nuclei, and single-file infiltration aligns specifically with lobular carcinoma morphology.</think><answer>A</answer>`（思考：印第安列兵样模式是浸润性小叶癌的标志，肿瘤细胞以单列方式浸润间质。小叶癌细胞通常小而均匀，胞质稀少，细胞核圆形。相比之下，导管癌（B）形成实性巢和小梁，乳头状癌（C）在乳头状结构中具有纤维血管轴心，黏液性癌（D）显示肿瘤细胞位于黏液池中。小细胞、均匀细胞核和单列浸润的观察结果特异性地符合小叶癌形态。答案：A。）

### 3.5 面向智能体路由器的工具集成强化学习

传统 RAG 系统是静态的，无法适应查询复杂度。为解决这一问题，我们引入强化学习框架，使智能体能够学习动态路由策略（Qian et al. 2025）。智能体的任务是生成一条决策路径，指定是否以及如何调用 RAG 系统。形式上，给定输入查询 $Q_{\mathrm{orig}}$，智能体的策略 $\pi$ 输出路径 $P$，并优化以最大化对真实决策路径 $P_{\mathrm{gt}}$ 的期望相似度：

$$
\max_{\pi}\ \mathbb{E}_{P\sim \pi(Q_{\mathrm{orig}})}\left[R_{\mathrm{final}}(P,P_{\mathrm{gt}})\right]
\tag{2}
$$

分层奖励 $R_{\mathrm{final}}$ 逐步比较生成路径与目标路径（见算法 1）。智能体通过一系列决策构建路径：

- **决策 1：是否调用 RAG？**
  - **路径 A（不调用 RAG）**：若智能体决定为 `False`，则决策过程终止。这适用于无需外部知识即可回答的简单查询。最终路径：`{rag: False}`。
  - **路径 B（调用 RAG）**：若为 `True`，则进入下一决策。
- **决策 2：如何分解任务？**（仅在调用 RAG 时适用）  
  智能体可以选择一次或多次重写查询，以更好地揭示核心语义并提高检索质量。这不是机械式改写，而是有针对性的转换，以更好地与检索引擎对齐。
- **决策 3：是否使用组织特定分类器？**（仅在调用 RAG 时适用）  
  智能体决定是否启用分类器，将检索限制在相关知识分区内。
  - **路径 B.1（全局检索）**：若为 `False`，RAG 从整个语料库中检索文档。最终路径：`{rag: True, rewrite count: n, classifier: False}`。
  - **路径 B.2（基于分类器的检索）**：若为 `True`，则进入下一决策。
- **决策 4：分类器是否将查询分配到正确分区？**（仅在启用分类器时适用）  
  智能体从可用集合 $\{C_1,\ldots,C_m\}$ 中选择一个分类器，并尝试将查询分配到正确分区。该决策的有效性取决于分类器的选择以及分类的正确性。最终路径：`{rag: True, rewrite count: n, classifier: True, partition: C_j}`。

**图 3：利用模态融合的重排序过程示意图**

图中文字（按图示结构翻译）：

- **原始文本查询**：`This image shows monophasic synovial sarcoma. What are its key histologic features? A. Dense, uniform spindle cells with scant cytoplasm in short, intersecting fascicles. B. Biphasic: glandular epithelium with spindle cell stroma. C. Scattered adipocytes in fibrous stroma with atypia. D. Large polygonal cells with coarse eosinophilic granules.`（“该图像显示单相滑膜肉瘤。其关键组织学特征是什么？A. 致密、均匀的梭形细胞，胞质稀少，排列成短的交错束。B. 双相：腺上皮伴梭形细胞间质。C. 纤维间质中散在异型脂肪细胞。D. 大型多边形细胞，含粗大的嗜酸性颗粒。”）
- **重写后的搜索查询**：`What are the histological features of monophasic synovial sarcoma?`（“单相滑膜肉瘤的组织学特征是什么？”）
- **检索说明**：`Each query token embedding is matched to the most similar image-patch embedding on indexed pages, and their similarity scores are summed to rank the pages.`（每个查询 token 嵌入与索引页面上最相似的图像 patch 嵌入匹配，并对其相似度分数求和以对页面排序。）
- **文本检索得到的 Top20 候选页面**（相似度分数依次为 0.5878、0.6190、0.6558、0.6602）：
  - `Cytologic appearance of sarcoma/PNET ... Ewing`（肉瘤/PNET 的细胞学表现……Ewing）
  - `... monophasic synovial sarcoma with ...`（……单相滑膜肉瘤伴……）
  - `Monophasic synovial sarcoma. The tumor ...`（单相滑膜肉瘤。肿瘤……）
  - `Synovial sarcoma with adenocarcinoma-like appearance`（具有腺癌样外观的滑膜肉瘤）
- **重排序**：`Rerank` $\pi$；输入图像查询；计算 `Text Similarity Matrix`（文本相似度矩阵）与 `Image Similarity Matrix`（图像相似度矩阵）；得到 `Patho-Fusion Score`（Patho-Fusion 分数）：`0.6671`（最终 Top1）与 `0.6638`（落选）。

**算法 1：分层奖励计算**

```text
输入: 智能体路径 P, 真实路径 P_gt
 1: R_final ← 0
 2: if P.rag ≠ P_gt.rag then
 3:     return R_final                 ▷ 决策 1 错误
 4: end if
 5: if P_gt.rag = False then
 6:     R_final ← 4                    ▷ 决策 1 正确（路径 A）
 7: else
 8:     R_final ← 1                    ▷ 决策 1 正确（路径 B）
 9:     if P.rewrite_count = P_gt.rewrite_count then
10:         R_final ← R_final + 1      ▷ 决策 2 正确
11:     end if
12:     if P.classifier = P_gt.classifier then
13:         if P.classifier = False then
14:             R_final ← R_final + 2  ▷ 决策 3 正确（路径 B.1）
15:         else
16:             R_final ← R_final + 1  ▷ 决策 3 正确（路径 B.2）
17:             if P.partition = P_gt.partition then
18:                 R_final ← R_final + 1  ▷ 决策 4 正确
19:             end if
20:         end if
21:     end if
22: end if
23: return R_final
```

**使用 GRPO 的强化学习训练** 我们使用 GRPO 算法（Shao et al. 2024）训练策略 $\pi_\theta$。对于每个查询 $Q_{\mathrm{orig}}$，智能体生成多条决策路径：

$$
G_Q=\{(P_1,r_1),(P_2,r_2),\ldots,(P_n,r_n)\}
\tag{3}
$$

其中每个 $P_i$ 是一条完整决策路径，$r_i$ 是其对应的奖励分数 $r_i\in[0,4]$，基于分层奖励函数。我们在组内对奖励进行归一化，以计算优势函数 $A_i(P_i\mid Q)$：

$$
A_i(P_i\mid Q)=\frac{r_i-\mu_Q}{\sigma_Q+\eta}
\tag{4}
$$

其中 $\mu_Q$ 和 $\sigma_Q$ 是组 $G_Q$ 内奖励的均值和标准差，$\eta$ 是用于数值稳定性的小常数。

为更新策略，我们采用 GRPO 目标，它通过组归一化优势和与参考模型的 KL 正则化扩展了 PPO。具体而言，对于同一查询生成的一组输出 $\{o_i\}_{i=1}^G$，我们优化：

$$
\begin{aligned}
J_{\mathrm{GRPO}}(\theta)
&=\mathbb{E}_{q\sim P(Q),\,\{o_i\}_{i=1}^G\sim \pi_{\theta_{\mathrm{old}}}(O\mid q)}
\Bigg[
\frac{1}{G}\sum_{i=1}^{G}\frac{1}{|o_i|}\sum_{t=1}^{|o_i|}\\
&\quad \min\Bigg(
\frac{\pi_\theta(o_{i,t}\mid q,o_{i,<t})}{\pi_{\theta_{\mathrm{old}}}(o_{i,t}\mid q,o_{i,<t})}\hat{A}_{i,t},\\
&\qquad\qquad
\operatorname{clip}\!\left(
\frac{\pi_\theta(o_{i,t}\mid q,o_{i,<t})}{\pi_{\theta_{\mathrm{old}}}(o_{i,t}\mid q,o_{i,<t})},
1-\epsilon,1+\epsilon
\right)\hat{A}_{i,t}
\Bigg)\\
&\quad-\beta D_{\mathrm{KL}}\!\left(
\pi_\theta(o_{i,t}\mid q,o_{i,<t})
\,\middle\|\,
\pi_{\mathrm{ref}}(o_{i,t}\mid q,o_{i,<t})
\right)
\Bigg]
\end{aligned}
\tag{5}
$$

这里，$\hat{A}_{i,t}$ 是每个输出内第 $t$ 步的优势，相对于同一查询的其他输出计算。这种组内比较帮助智能体从相对改进中学习，从而在复杂推理路径中实现更有效的决策。详见附录 C。

---

## 4 实验

### 4.1 多模态融合

**基线方法** 为进行基线比较，我们将所提方法与 CoPaLi（Faysse et al. 2025）以及用于组合图像检索的加权模态融合与相似度方法（Weighted Modality Fusion and Similarity for Composed Image Retrieval, WeiMoCIR）（Wu, Lin, and Yang 2024）进行评估。

- 对于仅支持单模态的 CoPaLi（Faysse et al. 2025），我们分别对每种模态执行检索。评分函数为

$$
\sum_{i=1}^{N_q}\max_{j=1,\ldots,N_d}\left\langle E_q(i),E_d(j)\right\rangle,
\tag{6}
$$

其中 $E_q$ 为 $E_t$ 或 $E_v$，因此 $N_q=N_t$ 或 $N_q=N_v$，$\langle\cdot,\cdot\rangle$ 表示内积。每个查询嵌入 $E_q(i)$ 与最相关的文档嵌入 $E_d(j)$ 匹配，其中 $j=1,\ldots,N_d$，并在所有查询 token 或 patch 上聚合结果。

- 在 WeiMoCIR 中，查询嵌入计算为

$$
q=(1-\alpha)\cdot e_v+\alpha\cdot e_t,
\tag{7}
$$

其中 $e_v=\operatorname{mean}(E_v(i,:))$ 是所有 patch $i=1,\ldots,N_v$ 上的平均视觉嵌入，$e_t=\operatorname{mean}(E_t(i,:))$ 是所有 token $i=1,\ldots,N_t$ 上的平均文本嵌入。参数 $\alpha=0.1$ 表示文本模态的加权系数。查询与数据库文档之间的最终相似度分数通过内积计算：

$$
\frac{1}{N_d}\sum_{j=1}^{N_d}\left\langle q,e_{d,j}\right\rangle,
\tag{8}
$$

其中 $e_{d,j}$ 是文档的第 $j$ 个 token 嵌入。

**数据集与评估协议** 数据集由领域专家整理的 100 对图像、问题和答案组成。我们随机划分数据集，使用 50% 用于训练，50% 用于测试。模态融合函数仅在训练数据上优化，以防止潜在的数据泄漏。所有模态融合方法均在测试集上评估，并报告召回率、平均倒数排名（MRR）和归一化折损累计增益（NDCG）指标。

**实验结果** 实验结果如表 1 所示。由于重排序阶段只有 20 个结果，且所有算法的 Recall@20 相同，因此省略 Recall@20。结果表明，所提出的模态融合方法相比基线方法具有明显优势。虽然仅使用文本模态进行检索已经能取得不错性能，但若不使用式 (1) 中提出的融合策略，检索结果仍不理想。仅使用图像模态的方法或 WeiMoCIR 的表现显著低于所提融合方法。这主要是因为二者都严重依赖图像模态进行检索，而病理图像需要较强的领域专业知识才能解读，通用嵌入方法可能无法为该任务提供最优表示。尽管 WeiMoCIR 在通用检索基准上表现强劲，但在医学多模态检索场景中表现不佳。总体而言，这些发现表明，通用多模态融合策略不足以适用于病理领域，而本文专门设计的融合机制具有更优的有效性。

**表 1：检索方法比较。括号内数字表示排名。**（原文最佳值加粗）

| 方法 | Rec@1 | Rec@5 | MRR@1 | MRR@5 | MRR@20 | NDCG@1 | NDCG@5 | NDCG@20 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| CoPaLi（文本） | 0.640 (2) | **0.900 (1)** | 0.640 (2) | 0.734 (2) | 0.736 (2) | 0.740 (2) | 0.804 (2) | 0.796 (2) |
| CoPaLi（图像） | 0.060 (3) | 0.220 (3) | 0.060 (3) | 0.112 (3) | 0.170 (3) | 0.080 (3) | 0.174 (3) | 0.359 (3) |
| WeiMoCIR | 0.060 (3) | 0.200 (4) | 0.060 (3) | 0.102 (4) | 0.158 (4) | 0.080 (3) | 0.163 (4) | 0.342 (4) |
| **Patho-Fusion（ours）** | **0.720 (1)** | 0.880 (2) | **0.720 (1)** | **0.777 (1)** | **0.784 (1)** | **0.820 (1)** | **0.824 (1)** | **0.827 (1)** |

### 4.2 Patho-AgenticRAG 评估结果

**消融分析** 我们进行了三项主要消融研究，以探究 GRPO 之前 SFT 的必要性及数据比例。结果表明，跳过 SFT 会导致 GRPO 期间收敛不佳。然而，使用大量数据进行 SFT 会使模型缺乏泛化能力并表现出僵化的输出模式。因此，在 GRPO 之前使用少量 SFT 数据作为冷启动是最优策略。值得注意的是，在 GRPO 之前采用轻量级 SFT 阶段（例如 SFT400）可实现最佳整体平衡。该设置跨多个数据集持续优于“无 SFT”和“大规模 SFT”基线。例如，在 PathVQA 基准上，使用 SFT400+GRPO4k 将性能从 77.51%（仅 GRPO4k）提升至 80.34%。类似地，在 Quilt-VQA 数据集上，性能从 60.93%（GRPO4k）提升至 75.80%，增加了 +14.87%，表明在偏好优化之前进行少量监督引导显著增强了模型能力。这些结果表明，SFT400 提供了有效的“冷启动”，在不损害灵活性或泛化性的前提下引导策略初始化，如图 4 所示。

**图 4：多个医学问答数据集上的消融研究结果**

图中文字（按图示结构翻译）：

- 纵轴：`Accuracy(%)`（准确率，%），范围 0.00%–100.00%。
- 横轴数据集：`Pathmmu_test`、`Pathmmu_test_tiny`、`MedXpertQA`、`OmniMedVQA BRIGHTChallenge`、`Path-VQA`、`Quilt-VQA`。
- 图例：`Patho-R1`、`+Qwen3`、`+GRPO4k`、`+SFT4k-GRPO400`、`+SFT400-GRPO4k`。
- 各数据集的准确率（按上述图例顺序）：
  - `Pathmmu_test`：63.37%、65.27%、67.04%、64.34%、67.83%；
  - `Pathmmu_test_tiny`：69.53%、65.35%、72.29%、68.73%、73.19%；
  - `MedXpertQA`：20.00%、52.22%、60.00%、62.22%、60.00%；
  - `OmniMedVQA BRIGHTChallenge`：70.79%、87.96%、90.07%、88.41%、90.11%；
  - `Path-VQA`：46.97%、76.12%、77.51%、68.86%、80.34%；
  - `Quilt-VQA`：64.72%、65.31%、60.93%、60.64%、75.80%。

**封闭式基准结果** 封闭式问题在病理相关任务中起着至关重要的作用，尤其是在诊断分类中。为评估模型在此类任务上的性能，我们考虑两类封闭式问题数据集：(1) 是/否问题，选自 PathVQA 和 Quilt-VQA；(2) 多项选择题，来自 PathMMU（Sun et al. 2024）、MedXpertQA（Zuo et al. 2025）和 OmniMedVQA（Hu et al. 2024）。封闭式基准上的结果总结在表 2 和表 3 中。Patho-AgenticRAG 在大多数任务上取得了最佳整体性能，显著优于通用视觉语言模型（如 InternVL3、Qwen2.5VL）和领域专用基线，如 Patho-R1-7B（Zhang et al. 2025）。具体而言，与 Patho-R1 相比，Patho-AgenticRAG 在 Quilt-VQA 上提升 +13.37%（75.80% 对 64.72%），在 MedXpertQA 上提升 +38.00%（60.00% 对 22.00%）。最大差距出现在 MedXpertQA 上，凸显了检索增强推理在知识密集型任务中的重要性。在 OmniMedVQA Bright Challenge 上，模型从 70.79%（Patho-R1）提升至 90.11%，增加了 +19.32%，表明在泛化性和诊断精度方面均有显著提升。详见附录 D。

**表 2：多任务上的模型性能比较。左组为 PathMMU-test 上的结果，右组为 PathMMU-test-tiny 上的结果。最佳与次佳性能分别以加粗和下划线标出。**

| 模型 | PathMMU-test Atlas | PathMMU-test EduContent | PathMMU-test PathCLS | PathMMU-test PubMed | PathMMU-test SocialPath | PathMMU-test-tiny Atlas | PathMMU-test-tiny EduContent | PathMMU-test-tiny PathCLS | PathMMU-test-tiny PubMed | PathMMU-test-tiny SocialPath |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| InternVL2-8B | 43.68 | 44.86 | 23.77 | 44.56 | 45.40 | 46.63 | 50.59 | 21.47 | 49.11 | 51.38 |
| InternVL2.5-8B | 50.06 | 50.62 | 32.84 | 50.02 | 50.87 | 51.44 | 50.59 | 29.38 | 55.87 | 57.80 |
| InternVL3-8B | 54.07 | 50.80 | 39.09 | 54.04 | 53.32 | 58.17 | 54.90 | 42.94 | 57.65 | 60.55 |
| Llama-3.2-11B-VI | 41.05 | 37.49 | 26.72 | 38.82 | 39.21 | 45.19 | 38.04 | 29.38 | 39.50 | 41.74 |
| Llama-3.2V-11B-cot | 51.81 | 45.45 | 30.76 | 48.15 | 46.10 | 49.04 | 47.06 | 29.94 | 53.38 | 45.41 |
| LLaVA-Onevision-7B | 21.65 | 21.27 | 12.01 | 27.77 | 21.25 | 31.25 | 21.18 | 13.56 | 31.32 | 18.35 |
| Qwen2.5VL-7B | 41.18 | 43.20 | 24.82 | 42.77 | 39.67 | 44.23 | 49.41 | 24.86 | 44.84 | 40.83 |
| Patho-R1-7B | <u>75.34</u> | <u>66.43</u> | <u>45.40</u> | <u>66.06</u> | <u>67.93</u> | **81.73** | <u>75.29</u> | <u>44.63</u> | <u>72.24</u> | <u>67.89</u> |
| Patho-AgenticRAG | **78.32** | **70.96** | **53.16** | **69.69** | **71.06** | <u>79.33</u> | **76.47** | **57.22** | **72.24** | **74.70** |

**表 3：在 Quilt-VQA、Path-VQA、MedXpert 和 OmniMed 上的性能比较。**

> **译注（非原文）**：正文把 Quilt-VQA 的提升写作「+13.37%」。按表 3 的两项分数计算，75.80% − 64.72% = 11.08 个百分点，相对提升约为 17.12%。译文保留原报数值。

| 模型 | 是/否（YorN）Quilt | 是/否（YorN）Path | MedXpert Path | OmniMed Bright |
|---|---:|---:|---:|---:|
| InternVL2-8B | 60.56 | 61.36 | 10.00 | 40.56 |
| InternVL2.5-8B | 60.06 | <u>64.78</u> | <u>22.22</u> | 49.78 |
| InternVL3-8B | 33.82 | 18.56 | 15.56 | 65.28 |
| Llama-3.2-11B-VI | 63.27 | 63.50 | 13.33 | 47.08 |
| Llama-3.2V-11B-cot | 54.81 | 56.42 | 21.11 | 54.83 |
| LLaVA-Onevision-7B | 24.20 | 52.38 | 16.67 | 31.46 |
| Qwen2.5VL-7B | 52.19 | 41.82 | 12.22 | 43.60 |
| Patho-R1-7B | <u>64.72</u> | 46.97 | 22.00 | <u>70.79</u> |
| Patho-AgenticRAG | **75.80** | **80.34** | **60.00** | **90.11** |

---

## 5 结论

我们提出了 Patho-AgenticRAG，一种面向病理诊断的新型多模态检索增强生成框架。通过利用智能体动态查询基于图像的向量数据库，并采用任务分解、查询规划和证据聚合，我们的方法显著增强了视觉语言模型在病理任务中的推理能力。我们的框架通过促进知识对齐、支持基于证据的推理以及提高生成输出的事实一致性，解决了病理诊断中幻觉这一关键问题。在答案精度和证据可追溯性等关键指标上，Patho-AgenticRAG 相比现有最先进多模态模型取得了显著提升，代表了在面向真实病理应用的图像内容与推理融合方面的重要进展。

---

## 致谢

本工作受国家自然科学基金（No. 62303338）资助。

---

## 参考文献

- Cheetirala, S. N.; Raut, G.; Patel, D.; Sanatana, F.; Freeman, R.; Levin, M. A.; Nadkarni, G. N.; Dawkins, O.; Miller, R.; Steinhagen, R. M.; et al. 2025. Less Context, Same Performance: A RAG Framework for Resource-Efficient LLM-Based Clinical NLP［中译：更少上下文，同样性能：面向资源高效型基于 LLM 的临床 NLP 的 RAG 框架］. arXiv:2505.20320.
- Chen, C.; Weishaupt, L. L.; Williamson, D. F.; Chen, R. J.; Ding, T.; Chen, B.; Vaidya, A.; Le, L. P.; Jaume, G.; Lu, M. Y.; et al. 2025a. Evidence-based diagnostic reasoning with multi-agent copilot for human pathology［中译：基于多智能体副驾驶的人病理学循证诊断推理］. arXiv:2506.20964.
- Chen, J.; Ouyang, R.; Gao, A.; Chen, S.; Chen, G. H.; Wang, X.; Zhang, R.; Cai, Z.; Ji, K.; Yu, G.; Wan, X.; and Wang, B. 2024. HuatuoGPT-Vision, Towards Injecting Medical Visual Knowledge into Multimodal LLMs at Scale［中译：HuatuoGPT-Vision：迈向大规模向多模态 LLM 注入医学视觉知识］. arXiv:2406.19280.
- Chen, Y.; Shen, Y.; Huang, W.; Zhou, S.; Lin, Q.; Cai, X.; Yu, Z.; Shi, B.; and Qiao, Y. 2025b. Learning Only with Images: Visual Reinforcement Learning with Reasoning, Rendering, and Visual Feedback［中译：仅用图像学习：具备推理、渲染与视觉反馈的视觉强化学习］. arXiv:2507.20766.
- Cho, J.; Mahata, D.; Irsoy, O.; He, Y.; and Bansal, M. 2024. M3docrag: Multi-modal retrieval is what you need for multi-page multi-document understanding［中译：M3DocRAG：多模态检索是理解多页多文档所需的一切］. arXiv:2411.04952.
- Faysse, M.; Sibille, H.; Wu, T.; Omrani, B.; Viaud, G.; Hudelot, C.; and Colombo, P. 2025. ColPali: Efficient Document Retrieval with Vision Language Models［中译：ColPali：基于视觉语言模型的高效文档检索］. In ICLR.
- Gao, Y.; Xiong, Y.; Gao, X.; Jia, K.; Pan, J.; Bi, Y.; Dai, Y.; Sun, J.; Wang, H.; and Wang, H. 2023. Retrieval-augmented generation for large language models: A survey［中译：大语言模型的检索增强生成：综述］. arXiv:2312.10997.
- Hu, Y.; Li, T.; Lu, Q.; Shao, W.; He, J.; Qiao, Y.; and Luo, P. 2024. Omnimedvqa: A new large-scale comprehensive evaluation benchmark for medical lvlm［中译：OmniMedVQA：面向医学 LVLM 的新型大规模综合评估基准］. In Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition, 22170–22183.
- Huang, L.; Yu, W.; Ma, W.; Zhong, W.; Feng, Z.; Wang, H.; Chen, Q.; Peng, W.; Feng, X.; Qin, B.; et al. 2025. A survey on hallucination in large language models: Principles, taxonomy, challenges, and open questions［中译：大语言模型幻觉综述：原理、分类、挑战与开放问题］. ACM Transactions on Information Systems, 43(2): 1–55.
- Jabal, M. S.; Warman, P.; Zhang, J.; Gupta, K.; Jain, A.; Mazurowski, M.; Wiggins, W.; Magudia, K.; and Calabrese, E. 2024. Language Models and Retrieval Augmented Generation for Automated Structured Data Extraction from Diagnostic Reports［中译：利用语言模型与检索增强生成从诊断报告中自动抽取结构化数据］. arXiv:2409.10576.
- Jin, B.; Zeng, H.; Yue, Z.; Yoon, J.; Arik, S.; Wang, D.; Zamani, H.; and Han, J. 2025. Search-r1: Training llms to reason and leverage search engines with reinforcement learning［中译：Search-R1：通过强化学习训练 LLM 推理并利用搜索引擎］. arXiv:2503.09516.
- Joshi, A.; Sarwar, S. M.; Varshney, S.; Nag, S.; Agrawal, S.; and Naik, J. 2024. Reaper: Reasoning based retrieval planning for complex rag systems［中译：REAPER：面向复杂 RAG 系统的基于推理的检索规划］. In Proceedings of the 33rd ACM International Conference on Information and Knowledge Management, 4621–4628.
- Lee, C.; Roy, R.; Xu, M.; Raiman, J.; Shoeybi, M.; Catanzaro, B.; and Ping, W. 2024. Nv-embed: Improved techniques for training llms as generalist embedding models［中译：NV-Embed：将 LLM 训练为通用嵌入模型的改进技术］. arXiv:2405.17428.
- Lewis, P.; Perez, E.; Piktus, A.; Petroni, F.; Karpukhin, V.; Goyal, N.; Küttler, H.; Lewis, M.; Yih, W.-t.; Rocktäschel, T.; et al. 2020. Retrieval-augmented generation for knowledge-intensive nlp tasks［中译：面向知识密集型 NLP 任务的检索增强生成］. Advances in neural information processing systems, 33: 9459–9474.
- Liu, H.; Son, K.; Yang, J.; Liu, C.; Gao, J.; Lee, Y. J.; and Li, C. 2023. Learning customized visual models with retrieval-augmented knowledge［中译：利用检索增强知识学习定制化视觉模型］. In Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition, 15148–15158.
- Liu, P.; Ji, L.; Gou, J.; Fu, B.; and Ye, M. 2025. Interpretable Vision-Language Survival Analysis with Ordinal Inductive Bias for Computational Pathology［中译：面向计算病理学的可解释视觉–语言生存分析：带序数归纳偏置］. In The Thirteenth International Conference on Learning Representations.
- Lu, M. Y.; Chen, B.; Williamson, D. F.; Chen, R. J.; Zhao, M.; Chow, A. K.; Ikemura, K.; Kim, A.; Pouli, D.; Patel, A.; et al. 2024. A multimodal generative AI copilot for human pathology［中译：面向人类病理学的多模态生成式 AI 副驾驶］. Nature, 634(8033): 466–473.
- Malkov, Y. A.; and Yashunin, D. A. 2018. Efficient and robust approximate nearest neighbor search using hierarchical navigable small world graphs［中译：使用分层可导航小世界图的高效稳健近似最近邻搜索］. IEEE Transactions on Pattern Analysis and Machine Intelligence, 42(4): 824–836.
- Pham, T.-H.; and Ngo, C. 2025. RARL: Improving Medical VLM Reasoning and Generalization with Reinforcement Learning and LoRA under Data and Hardware Constraints［中译：RARL：在数据与硬件约束下通过强化学习和 LoRA 改进医学 VLM 的推理与泛化］. arXiv:2506.06600.
- Qian, C.; Acikgoz, E. C.; He, Q.; Wang, H.; Chen, X.; Hakkani-Tür, D.; Tur, G.; and Ji, H. 2025. Toolrl: Reward is all tool learning needs［中译：ToolRL：奖励是工具学习所需的一切］. arXiv:2504.13958.
- Ravuru, C.; Sakhinana, S. S.; and Runkana, V. 2024. Agentic retrieval-augmented generation for time series analysis［中译：面向时间序列分析的智能体检索增强生成］. arXiv:2408.14484.
- Shao, Z.; Wang, P.; Zhu, Q.; Xu, R.; Song, J.; Bi, X.; Zhang, H.; Zhang, M.; Li, Y.; Wu, Y.; et al. 2024. Deepseekmath: Pushing the limits of mathematical reasoning in open language models［中译：DeepSeekMath：突破开放语言模型数学推理的极限］. arXiv:2402.03300.
- Singh, A.; Ehtesham, A.; Kumar, S.; and Khoei, T. T. 2025. Agentic retrieval-augmented generation: A survey on agentic rag［中译：智能体检索增强生成：Agentic RAG 综述］. arXiv:2501.09136.
- Sun, Y.; Si, Y.; Zhu, C.; Zhang, K.; Shui, Z.; Ding, B.; Lin, T.; and Yang, L. 2025. CPathAgent: An Agent-based Foundation Model for Interpretable High-Resolution Pathology Image Analysis Mimicking Pathologists’ Diagnostic Logic［中译：CPathAgent：模仿病理医生诊断逻辑、面向可解释高分辨率病理图像分析的基于智能体的基础模型］. arXiv:2505.20510.
- Sun, Y.; Wu, H.; Zhu, C.; Zheng, S.; Chen, Q.; Zhang, K.; Zhang, Y.; Wan, D.; Lan, X.; Zheng, M.; et al. 2024. Pathmmu: A massive multimodal expert-level benchmark for understanding and reasoning in pathology［中译：PathMMU：面向病理学理解与推理的大规模多模态专家级基准］. In European Conference on Computer Vision, 56–73.
- Thakrar, K.; Basavatia, S.; and Daftardar, A. 2025. Cultivating Multimodal Intelligence: Interpretive Reasoning and Agentic RAG Approaches to Dermatological Diagnosis［中译：培育多模态智能：面向皮肤病诊断的解释性推理与 Agentic RAG 方法］. arXiv:2507.05520.
- Wang, J.; Yi, X.; Guo, R.; Jin, H.; Xu, P.; Li, S.; Wang, X.; Guo, X.; Li, C.; Xu, X.; et al. 2021. Milvus: A Purpose-Built Vector Data Management System［中译：Milvus：专为向量数据管理打造的系统］. In Proceedings of the 2021 International Conference on Management of Data, 2614–2627.
- Wang, Q.; Ding, R.; Chen, Z.; Wu, W.; Wang, S.; Xie, P.; and Zhao, F. 2025. Vidorag: Visual document retrieval-augmented generation via dynamic iterative reasoning agents［中译：VidoRAG：通过动态迭代推理智能体实现视觉文档检索增强生成］. arXiv:2502.18017.
- Wu, J.; Deng, Z.; Li, W.; Liu, Y.; You, B.; Li, B.; Ma, Z.; and Liu, Z. 2025. MMSearch-R1: Incentivizing LMMs to Search［中译：MMSearch-R1：激励 LMM 进行搜索］. arXiv:2506.20670.
- Wu, J.; Zhu, J.; Qi, Y.; Chen, J.; Xu, M.; Menolascina, F.; and Grau, V. 2024. Medical graph rag: Towards safe medical large language model via graph retrieval-augmented generation［中译：Medical Graph RAG：通过图检索增强生成迈向安全医学大语言模型］. arXiv:2408.04187.
- Wu, R.-D.; Lin, Y.-Y.; and Yang, H.-F. 2024. Training-free Zero-shot Composed Image Retrieval via Weighted Modality Fusion and Similarity［中译：通过加权模态融合与相似度实现免训练零样本组合图像检索］. In International Conference on Technologies and Applications of Artificial Intelligence, 77–90. Springer.
- Xia, P.; Zhu, K.; Li, H.; Wang, T.; Shi, W.; Wang, S.; Zhang, L.; Zou, J.; and Yao, H. 2025. MMed-RAG: Versatile Multimodal RAG System for Medical Vision Language Models［中译：MMed-RAG：面向医学视觉语言模型的通用多模态 RAG 系统］. In The Thirteenth International Conference on Learning Representations.
- Yu, S.; Tang, C.; Xu, B.; Cui, J.; Ran, J.; Yan, Y.; Liu, Z.; Wang, S.; Han, X.; Liu, Z.; et al. 2024. Visrag: Vision-based retrieval-augmented generation on multi-modality documents［中译：VisRAG：面向多模态文档的基于视觉的检索增强生成］. arXiv:2410.10594.
- Zeggai, A.; Traikia, I.; Lakehal, A.; and Boulesnane, A. 2025. AI-VaxGuide: An Agentic RAG-Based LLM for Vaccination Decisions［中译：AI-VaxGuide：面向疫苗接种决策的基于 Agentic RAG 的 LLM］. arXiv:2507.03493.
- Zhai, X.; Mustafa, B.; Kolesnikov, A.; and Beyer, L. 2023. Sigmoid loss for language image pre-training［中译：用于语言–图像预训练的 Sigmoid 损失］. In Proceedings of the IEEE/CVF international conference on computer vision, 11975–11986.
- Zhang, W.; Zhang, P.; Guo, J.; Cheng, T.; Chen, J.; Zhang, S.; Zhang, Z.; Yi, Y.; and Bu, H. 2025. Patho-R1: A Multimodal Reinforcement Learning-Based Pathology Expert Reasoner［中译：Patho-R1：一种基于多模态强化学习的病理专家推理器］. arXiv:2505.11404.
- Zhao, X.; Liu, S.; Yang, S.-Y.; and Miao, C. 2025. Medrag: Enhancing retrieval-augmented generation with knowledge graph-elicited reasoning for healthcare copilot［中译：MedRAG：利用知识图谱启发推理增强医疗副驾驶的检索增强生成］. In Proceedings of the ACM on Web Conference 2025, 4442–4457.
- Zhu, W.; Dong, X.; Li, X.; Qiu, P.; Chen, X.; Razi, A.; Sotiras, A.; Su, Y.; and Wang, Y. 2025. Toward Effective Reinforcement Learning Fine-Tuning for Medical VQA in Vision-Language Models［中译：面向视觉语言模型医学 VQA 的有效强化学习微调］. arXiv:2505.13973.
- Zuo, Y.; Qu, S.; Li, Y.; Chen, Z.; Zhu, X.; Hua, E.; Zhang, K.; Ding, N.; and Zhou, B. 2025. MedXpertQA: Benchmarking Expert-Level Medical Reasoning and Understanding［中译：MedXpertQA：基准测试专家级医学推理与理解］. arXiv:2501.18362.
