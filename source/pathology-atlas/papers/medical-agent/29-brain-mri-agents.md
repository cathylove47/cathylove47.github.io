# 29｜Brain MRI Agents：免训练 LLM 把 24 个现成脑 MRI 工具编成可审计的工作流

**论文**：Agentic Large Language Models for Training-Free Neuro-Radiological Image Analysis，arXiv:2604.16729v2（v2 2026-09-01，11 页；v1 2026-04-17；CC BY 4.0；Springer LNCS 单栏模板，录用与正式出版信息未核实）  
**定位**：不做任何模型训练，让通用 LLM 只负责「选工具、看数值、下结论」，把剥颅骨、配准、BraTS 分割、病灶匹配、体积测量、RANO 分级全部交给本地确定性工具；真正比较的是三种编排架构（单 Agent、agents-as-tools、handoffs）  
**精读核验**：依据 arXiv v2 的 HTML 全文与 PDF 通读摘要、§1–5、图 1–2、表 1–3 与 34 条参考文献（2026-12-09）；代码仓库 `RadOnc-AI-group/brain-mri-agents` 只读核对目录、`agent_zoo/`、`tools/`、`util/weave_utils.py`、`dataset/README.md` 与 LICENSE（Apache-2.0），**未安装依赖、未拉取 Docker 分割器、未调用任何 LLM API、未复现任何数字**，下文结果均为论文自报。

**[打开中英全文对照精读页](/pathology-atlas/learning/brain-mri-agents-story.html)** — 摘要、正文、2 张图、3 张表与 34 条参考文献逐段双语对照，附术语表与「纳入率 / 准确率」口径卡。

## 原文摘要

> State-of-the-art large language models (LLMs) show high performance in general visual question answering. However, a fundamental limitation remains: current architectures lack the native 3D spatial reasoning required to directly analyze volumetric medical imaging, such as CT or MRI. Emerging agentic AI offers a new solution, eliminating the need for intrinsic 3D processing by enabling LLMs to orchestrate and leverage specialized external tools. Yet, the feasibility of such agentic frameworks in complex, multi-step radiological workflows remains underexplored. In this work, we present a training-free agentic pipeline for automated brain MRI analysis. Validating our methodology on several LLMs (GPT-5.4, Gemini 3.1 Pro, Claude Sonnet 4.6) with off-the-shelf domain-specific tools, our system autonomously executes complex end-to-end workflows, including preprocessing (skull stripping, registration), pathology segmentation (glioma, meningioma, metastases), and volumetric reasoning. We evaluate our framework across increasingly complex radiological tasks, from single-scan tumor and anatomy analysis to longitudinal response assessment requiring multi-timepoint comparisons. We analyze the impact of architectural design by comparing single-agent models against multi-agent "domain-expert" collaborations. To support rigorous evaluation of future agentic systems, we release a benchmark dataset of image-prompt-answer tuples derived from public data. Our results demonstrate that agentic AI can solve highly neuro-radiological image analysis tasks through tool use without the need for training or fine-tuning.

*来源：arXiv:2604.16729v2 的 `ltx_abstract`，逐字原文，未改写、未压缩。*

## 中文摘要

> 最先进的大语言模型（LLM）在通用视觉问答上表现很好。但仍存在一个根本限制：当前架构缺乏直接分析 CT 或 MRI 这类三维体积医学影像所需的三维空间推理能力。新兴的 agentic AI 提供了新的解法——让 LLM 编排并利用专门的外部工具，从而不再需要内建的三维处理能力。然而，此类 agentic 框架在复杂、多步的放射工作流中的可行性仍未被充分探索。本文提出一条免训练的 agentic 流水线，用于自动化脑 MRI 分析。我们在多个 LLM（GPT-5.4、Gemini 3.1 Pro、Claude Sonnet 4.6）上搭配现成的领域专用工具验证了该方法；系统可自主执行复杂的端到端工作流，包括预处理（颅骨剥离、配准）、病理分割（胶质瘤、脑膜瘤、转移瘤）与体积推理。我们在复杂度递增的放射任务上评估该框架，从单次扫描的肿瘤与解剖分析，到需要多时间点比较的纵向疗效评估。我们通过比较单 Agent 模型与多 Agent「领域专家」协作，分析架构设计的影响。为支持未来 agentic 系统的严格评测，我们发布一个由公开数据派生的「影像—提示—答案」三元组基准数据集。结果表明，agentic AI 可以仅靠工具使用完成高难度的神经放射影像分析任务，无需训练或微调。

*译文：逐句对译上方原文摘要，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | LLM 通用视觉问答强，但缺少直接分析三维医学影像的空间推理
现有做法 | 自动化分割模型成熟，但串联多步临床流程仍需人工脚本与条件判断
关键缺口 | 多模型级联的前置条件与中间文件管理难以维护
核心矛盾 | 影像留在本地保证隐私，决策却需要 LLM 规划工具并接受审计
本文切口 | 免训练地用 LLM 编排现成脑 MRI 工具，并比较三种多 Agent 架构
```

**图意说明**：这条链说明 Brain MRI Agents 为何不训练新模型：让 LLM 只负责规划工具调用，把三维处理交给本地确定性工具。

### 论文框架图

```pipeline
输入数据 | 自然语言问题与多时间点 T1、T2、T1c、FLAIR，影像保留本地
规划调度 | LLM 依据工具描述判断前置条件，选择下一步工具调用
工具执行 | 在本地运行剥颅骨、配准、肿瘤与脑区分割及病灶分析
测量分级 | 跨时间点匹配病灶、计算体积，并按 RANO 规则分级
评测审计 | 分别核对工具调用精确率召回率与最终答案正确性
输出结果 | 可审计的脑 MRI 分析结果与工具调用轨迹
```

**图意说明**：只有文本与文件指针在 LLM 侧流转，影像和计算留在本地；最后分别审计工具路径与答案，便于定位流程对但答案错的情况。

**原图图注中译**：图 1：Agentic 脑 MRI 分析流水线总览。只有文本对象上传到 LLM 服务器，影像保留在本地；分割操作（病灶匹配、体积提取）的输出以信息性文本提供给 Agent。图 2：多 Agent 设置的不同设计。

## 论文 Pipeline 原图

![Agentic 脑 MRI 分析流水线：只有文本上云，影像留在本地](/papers/medical-agent/29-brain-mri-agents-pipeline.webp)

> **原文图注**：Fig. 1. Overview of the agentic brain MRI analysis pipeline. Only text objects are uploaded to the LLM server; images are kept local. Outputs from segmentation operations (lesion matching, volume extraction) are provided to the agent in an informative text.

![三种 Agent 架构：agents-as-tools、handoffs 与 single agent](/papers/medical-agent/29-brain-mri-agents-architectures.webp)

> **原文图注**：Fig. 2. Different designs of multi-agent setup.

*图源：图 1 取作者仓库 `assets/main-figure.png`（9564×4081 原始位图），图 2 由 arXiv v2 PDF 第 5 页 300 dpi 渲染后裁切，均转 WebP；未重绘、图内文字未译。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**这篇把「LLM 会不会用工具」从「工具准不准」里切了出来，并证明两者可以完全解耦。** 最好的配置（GPT-5.4 + handoffs）在 64 个工作流里工具调用精确率与召回率都是 1.0，但其中 17 个最终答案仍然错。对做质检 Agent 的人来说，这 17 个才是要研究的对象。

- **问题**：自动化分割已经很成熟（BraTS 系列），但把十几个模型串成一条临床流水线仍要人写脚本、管中间文件、记住每个模型的前置条件（要不要剥颅骨、配准到 SRI24 还是 MNI152）。规则脚本一遇到新病种或新输入条件就膨胀成不可维护的条件分支。
- **做法**：24 个原子工具（论文口径；仓库实际注册 22 个，见 §5）+ 一个自然语言入口。工具分四域：预处理（SynthStrip、ANTsPy 配准与重采样）、分割（BraTS Orchestrator 的胶质瘤术前/术后、转移瘤、脑膜瘤、儿童肿瘤 + SynthSeg 32 个脑区）、分析（连通域枚举、Panoptica 的 IoU 纵向匹配、逐病灶体积与几何、PyRadiomics、USCLobes 定位）、实用（配准校验、图像加载、RAG 取脑区词表与 RANO 标准、可视化）。
- **三种架构**：单 Agent（22 个工具全塞给一个模型，每次调用都背全部工具描述）；agents-as-tools（三个专家包装成工具，编排器发 Request、收 Response）；handoffs（把完整上下文与历史整体交给下一个 Agent）。
- **结果（论文自报）**：任务 1 单时间点体积测量，人工准确率最高 0.958（GPT-5.4 的 handoffs 与 single 并列）；任务 2.1 纵向分析最高 0.913（GPT-5.4 handoffs）；RANO 最高 0.867（Claude handoffs、GPT handoffs、GPT single 并列）。as-tools 在几乎所有模型上都最差，且在长任务里错误集中到分割环节（Gemini 21 个、Claude 14 个）。
- **成本**：每次运行 5–20 美分（作者结论段的量级说法），与表 1–2 的 token 数一致——GPT-5.4 handoffs 在任务 1 只用 16.6K 输入 / 435 输出 token。

**推荐理由**：它给「测量可信」这条线提供了两个可直接搬走的东西。第一是**评测切分**：工具保真度与答案正确性分开报，这正是 k 空间留出残差该被安放的位置——重建质检关心的恰恰是「流程全对、数值全错」。第二是**本地执行 + 文本上云**的接口约定，它让「LLM 不接触影像」成为架构约束而非提示词礼貌请求。它缺的是我们最在意的一环：输入是已经重建好的 NIfTI，k 空间从未出现，因此它无法判断一个体积是在多差的重建上算出来的。

## 2. 问题及研究位置

| 路线 | 代表 | 解决什么 | 剩下的问题 |
|---|---|---|---|
| 原生三维 MLLM | M3D、Med3DVLM | 直接吃体积、出诊断 | 三维建模代价高、空间定位不精确〔引 [21]〕 |
| 二维工具型 Agent | MedRAX | 胸片 VQA 的工具调用 | 只有二维，无多时间点 |
| 定量分析平台 | TissueLab | 病理与放射的量化工具链 | 不是自然语言编排 |
| 多 Agent 对话 | MedAgentSim | 诊断对话仿真 | 不落到真实影像处理工具 |
| 静态 VQA 基准 | OmniBrainBench、BraTS-QA | 视觉理解 | 单步、二维、不测规划与工具调用 |
| **Brain MRI Agents** | — | 免训练编排 + 三种架构对照 + 多时间点任务 | 只做脑 MRI；不碰重建；无级联决策 |

与用户工作的关系（以调研文件 `cluster-C-vlm-agent.md` 与候选清单 B2 条为准）：这是目前把「工具出数 → 脚本核对 → 人审抽样」三段做全、并且**把 Agent 编排本身当作自变量**来测的唯一开源实现。它的评测口径可以直接迁移：我们的质检 Agent 也应该分三栏报——工具调用是否走了该走的路（走了预留 k 空间线没有）、花了多少、以及最终「哪些测量不可信」的判断对不对。区别在于它的「确定性核验」只核对数值与容差，我们的核验必须是物理的：留出 k 空间残差与重建残差是否一致。

> [!NOTE]
> 这篇的模板是 Springer LNCS 单栏（ECCV/MICCAI 风格），正文只有 8 页（第 9 页起为参考文献）、无附录、无补充材料，全文 0 个编号公式。所以很多实现细节只能去仓库里找——本页的多处「代码事实」都来自这种补读。

## 3. 核心方法和数据流

核心转换：把「这次扫描该怎么分析」这个需要专家知识的多步决策，拆成**一串原子工具调用**，让语言模型只负责「下一步调哪个」；再用「查询—期望工具序列—期望答案」三元组把编排质量变成可打分的对象。

```pipeline
输入 | 给一个自然语言问题与若干时间点的 $T_1,T_2,T_{1c},\text{FLAIR}$；影像留在本地，跨网络只有文本与文件指针
规划 | LLM 依据工具描述选择下一步：先 check_if_registered 判断前置条件，再决定要不要 skullstrip / 共配准 / 配准到 SRI24 或 MNI152
执行 | 工具在本地跑：BraTS 分割器输出肿瘤子区，SynthSeg 输出 32 个脑区；分割结果以文件指针返回，Agent 用 load_image 装进上下文
测量 | 连通域枚举病灶、Panoptica 按 IoU 做跨时间点匹配、逐病灶体积与包围盒/质心、PyRadiomics 纹理
分级 | 需要疗效判断时用 RAG 取影像版 RANO 规则，按体积变化与新病灶判 CR / PR / SD / PD
判分 | 工具调用按集合比对（顺序无关）得精确率/召回率；回答先用 LLM 评委抽要点算纳入率，再用确定性脚本核数值
```

三种架构的差别只在上表的「规划 → 执行」这一段：

| 架构 | 上下文怎么流 | 工具描述重复几次 | 主要失效模式 |
|---|---|---|---|
| 单 Agent | 一个模型持有全部 22 个工具 | 每次调用都重发全部描述 → 最贵 | 上下文过长时忽略前置条件 |
| agents-as-tools | 编排器 ↔ 专家，结构化 Request/Response | 编排器只看 3 个「Agent 工具」→ 最省 token | 显式通信丢前置知识，重复预处理 |
| handoffs | 完整上下文与历史整体交接 | 每个专家只背自己的工具 | 交接链长时误差传播 |

> [!TIP]
> 把它想成医院的会诊：单 Agent 是一位什么都会的全科医生，每次都要把整本操作手册带上；as-tools 是「我开单子、你去查、结果填在固定表格里回来」；handoffs 是「这个病人归你了，病历全给你」。表 1–2 的结果说明：会诊（handoffs）在准确率与成本上同时赢过开单子（as-tools），因为后者在单据上丢掉了最关键的上下文——「这个术后病人该用哪个分割器」。

> [!WARNING]
> 「免训练」不等于「无模型」。所有分割能力都来自 BraTS 优胜模型与 SynthSeg 的预训练权重，由 `docker_pull_segmenters.sh` 拉取容器（README 注明约需 140 GB 磁盘）。论文的「training-free」指的是不训练 LLM，不是不依赖训练好的网络。把这句话读成「不需要任何训练过的组件」会完全误解这篇的定位。

## 4. 论文证据与实验范围

**任务 1：单时间点体积测量（表 1，150 个病例 / 769 条查询，人工准确率一列）**

| LLM | as-tools | handoffs | single | 最好一格的输入 token |
|---|---|---:|---:|---:|
| Claude Sonnet 4.6 | 0.891 | **0.952** | 0.943 | 33.2K |
| GPT 5.4 | 0.875 | **0.958** | **0.958** | 16.6K |
| Gemini 3.1 Pro | 0.819 | 0.919 | 0.920 | 30.1K |

**任务 2.1：纵向反应分析（表 2，75 个病例 / 809 条查询）**

| LLM | as-tools | handoffs | single | 分割错误（as-tools / handoffs / single） |
|---|---|---:|---:|---|
| Claude Sonnet 4.6 | 0.776 | **0.891** | 0.878 | 14 / 0 / 0 |
| GPT 5.4 | 0.896 | **0.913** | 0.874 | 5 / 0 / 0 |
| Gemini 3.1 Pro | 0.737 | 0.887 | **0.908** | 21 / 0 / 0 |

**任务 2.2：RANO 分级（表 3，30 个病例，全部人工评定）**

| 架构 | Claude | GPT 5.4 | Gemini |
|---|---:|---:|---:|
| as-tools | 0.733 | 0.767 | 0.700 |
| handoffs | **0.867** | **0.867** | 0.767 |
| single | 0.833 | **0.867** | 0.800 |

> [!CAUTION]
> RANO 那一列每格只有 3.3 个百分点。30 个病例、9 种配置、准确率跨 0.700–0.867，等于「错 4 例」与「错 9 例」的区别。原文没给置信区间、没做配对检验、没给四类（CR/PR/SD/PD）的混淆矩阵，因此这张表只能支持「能跑通」，不能支持「某个模型更会判疗效」。

- **解耦的证据**：GPT-5.4 handoffs 在 64 个工作流里工具调用精确率与召回率都是 1.0，其中 17 个最终回答准确率不到 1.0。也就是说约四分之一的完美流程输出了错误数值——错误来自底层工具（分割偏差）而不是调度。
- **失败模式**：所有配置共有的错误是「连续两个时间点肿瘤体积都为零」被读成 CR（LUMIERE 真值为 SD）。18 例 PD 中最好配置错判 2 例。
- **成本行为**：Claude 在全部任务上都更贵（分词器不同 + 输出更啰嗦）；handoffs 与 single 的 token 差在任务 1 是 33.2K vs 36.6K（Claude），在任务 2 是 49.7K vs 56.9K——上下文越长，单 Agent 的重复开销越明显。
- **数据规模**：62 例胶质瘤（20 术前 + 42 术后）、24 例转移瘤、7 例脑膜瘤来自 BraTS 2021/2023/2024、EGD、UCSF、Proteas、LUMIERE；另加 12 例 TUM 院内未处理病例（8 术前胶质瘤 + 4 转移瘤，研究豁免）。其中 11 例需要配准到 SRI24。

## 5. 复现与审计重点（代码与可复现性）

- **代码**：`github.com/RadOnc-AI-group/brain-mri-agents`（Apache-2.0，2026-08-25 创建、2026-09-29 最后推送，43 个文件 / 3.4 MB）。目录清楚：`agent_zoo/`（三种架构各一个文件）、`tools/`（9 个工具模块）、`util/`（数据容器、上下文、Weave 评测工具）、`dataset/`（两份任务 JSON + README）、`run_single.py`（交互式单次运行）、`weave_evaluation.py`（批量评测）。没有训练脚本，也没有权重——与「免训练」一致。
- **工具数量的三处口径**：论文说 24 个；`tools/` 与 `util/data_types.py` 里带 `@function_tool` 的函数数出 30 个；`agent_zoo/single_agent.py` 实际注册给单 Agent 的是 22 个（`tools/planning.py` 的 `find_ctv_mets_postop`、`is_tumor_touching_dura`，以及 `visualize_result_with_overlay`、`generate_missing_modality` 都没挂上）。论文的 24 与仓库的任何一栏都对不上，引用时别当准数。
- **提示词与工具集不一致**：handoffs 版的预处理 Agent 在 `tools` 列表里把 `check_if_registered` 注释掉了，但系统提示里仍写着「使用 check_if_registered 工具控制……」，而 `multi_agent_handoffs.py` 文件头注释也承认「handoffs API 不在 Agent 之间传消息，所以分割 Agent 必须自己知道前置条件」。这解释了为什么 handoffs 版仍会报 1–8 个预处理错误，也说明复现时不能只照提示词理解。
- **数据**：`dataset/task2_cases.json`（311 KB）与 `dataset/task3_cases.json`（490 KB）里有查询、期望工具序列与期望答案，但**没有影像**。README 明确写 TUM 院内患者因隐私被剔除，其余影像须从 BraTS、LUMIERE、UCSF、Proteas 等原始来源自行下载并按给定目录结构摆放。所以「发布基准数据集」发布的是标注与目录约定。
- **环境**：Python 3.11.5 + uv，NVIDIA GPU + CUDA 12.4+，Docker（GPU），以及至少一个 OpenAI 兼容接口的 API key（`api_keys.yaml`）。分割容器约 140 GB。`pyproject.toml` 钉住了 `brats==0.0.15`、`openai==2.21.0`、`openai-agents==0.8.4`、`weave==0.52.28`，依赖树相当重。
- **判分口径的实现**：`util/weave_utils.py` 里 LLM 评委（默认 `gpt-5-mini`，脚本里设成 `gpt-5`）的提示词明确允许数值 ±10% 误差（计数类除外）、坐标容差 5 mm、cm³↔mm³ 自动换算，并把「题目没问但答了」的要点记为幻觉。**容差是提示词里写死的，不是论文正文里的定义**。
- **未验证的部分**：本站没有安装任何依赖、没有拉容器、没有调用 API。表 1–3 的数字无法在本机复核；模型名（GPT-5.4、Gemini 3.1 Pro、Claude Sonnet 4.6、评委 GPT-5.5）是时点服务名，temperature 设为 0 但没有固定 seed、也没有记录服务端快照，换时间复现不能保证同一串数字。

> [!TIP]
> 若要接到我们的线路上，最小改动同样是**新增工具**：一个「留出 k 空间残差」工具（返回残差 RMS、空间分布图与是否与重建残差一致），一个「下游测量敏感度」工具（同一测量在重建与参考上的差值）。因为它的调度只依赖工具描述与返回值，新增工具不需要改循环，也不需要重新训练——这与 Dx-Rx 的接口设计是同一个道理。

## 6. 建议阅读顺序

1. 图 1 + §3 第一段：先看清抽象边界（影像不出本地）与四域工具的分工。
2. 图 2 + §3.2：三种架构的控制流差异，这是全文唯一的自变量。
3. 表 1 的人工准确率列：先建立「架构差异 ≥ 模型差异」的直觉。
4. §4 第 3–4 段：as-tools 的失败机制与「64 个完美流程里 17 个答错」——这是全篇最有价值的两段。
5. 表 2：长任务如何把错误集中到分割环节。
6. 表 3 + §4 第 5 段：RANO 的 30 例与「两个时间点都为零 → 误读 CR」的失败模式。
7. `util/weave_utils.py`：判分口径的真实实现（±10%、5 mm、幻觉定义）。

## 7. 前后关联

- **MedRAX（02）**：同一套「LLM + 工具」思路的二维先驱。MedRAX 在胸片上做 VQA，本文把同一范式推到三维多时间点，并且第一次把编排架构当作自变量。
- **MedAgent-Pro（04）**：分层计划 + 逐步证据反思。本文没有显式计划层，规划体现在工具调用序列里；两者可以互补——把 MedAgent-Pro 的计划层套在本文的工具集上，也许能治 as-tools 的「重复剥颅骨」。
- **Dx-Rx（23）**：同样是「工具出数、模型决策」，但 Dx-Rx 的关键是「修复前测量、修复后复测、可回退」；本文没有回退机制，错误一旦发生就顺着链路传下去。两篇合起来正好是「有版本控制」与「无版本控制」的对照。
- **MRBench（MRI 域 66）**：把「评测条件」变成可配置对象的思路一致。MRBench 评的是重建模型的鲁棒性，本文评的是 Agent 编排的保真度；两者的共同缺口都是「没有把重建质量作为上游变量」。
- **SDUM（MRI 域 39）/ UniField++（24）**：这篇的输入是重建后的 NIfTI。把它接在 SDUM 后面，就得到一条完整链路——而链上唯一没人校验的一环，正是「重建出来的图像是否让这些体积测量失真」，也就是我们质检 Agent 要占的位置。
- **与质检 Agent 的关系**：可直接借三件东西——三栏评测口径（工具保真度 / 成本 / 答案质量）、本地执行 + 文本上云的接口约束、把 RANO 这类临床规则蒸馏成 RAG 文档的做法。要越过的界有两条：它完全不碰 k 空间；它的「确定性核验」只核数值容差，不核物理一致性。

## 8. 链接

- [arXiv 摘要页（v2）](https://arxiv.org/abs/2604.16729)
- [arXiv HTML 全文（v2）](https://arxiv.org/html/2604.16729v2)
- [原文 PDF（v2）](https://arxiv.org/pdf/2604.16729v2)
- [作者代码与基准仓库（Apache-2.0）](https://github.com/RadOnc-AI-group/brain-mri-agents)
- [数据集说明（仓库内）](https://github.com/RadOnc-AI-group/brain-mri-agents/blob/main/dataset/README.md)
- [中英全文精读](/pathology-atlas/learning/brain-mri-agents-story.html)

**本地 PDF**：`papers/medical-agent/29-brain-mri-agents.pdf` 为 arXiv v2（2026-09-01，11 页）的原始 PDF，非出版社排版。

**证据说明**：会议归属未核实。arXiv 页面只显示 cs.CV / cs.AI 分类与 v1/v2 时间，模板为 Springer LNCS 单栏，但截至 2026-12-09 未检索到录用证据或论文集条目，因此只标「arXiv 预印本」。arXiv 页面标注许可为 CC BY 4.0；代码仓库为 Apache-2.0。本文是研究阅读材料，不是临床使用说明。
