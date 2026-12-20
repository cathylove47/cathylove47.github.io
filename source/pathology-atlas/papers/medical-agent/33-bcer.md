# 33｜BCER：把长程 MRI 工作流「编译」成图，再在出错的那一格上局部修

**论文**：BCER Agent: Reliable Long-Horizon MRI Workflow Execution via Compilation, Artifact Binding, and Bounded Local Recovery，arXiv:2605.29163v1（2026-05-27，11 页；MICCAI 2026 正式收录，Springer LNCS Part II 第 46–55 页，DOI `10.1007/978-3-032-38062-3_5`，Crossref 核实）  
**定位**：不把「Agent 会不会用工具」当成模型能力问题，而是当成执行结构问题——让 LLM 只写一份不可执行的计划草图，由确定性的「小脑」编译成带符号绑定的工作流图，失败时只在出错节点上做有界修补，于是长链任务的成功率从 0 拉到 93–99 %  
**精读核验**：依据 arXiv v1 的 PDF 与同版本源码包（`main.tex`、`references.bib`、`figures/` 三张原始位图）通读摘要、§1–4、图 1–3、表 1–2 与 26 条参考文献（2026-12-09）；代码仓库 `Albertlongzi/BCER` 只读核对目录树、`README.md`、`docs/METRICS.md`、`docs/TOOLS.md`、`tools/catalog.py`、`configs/tasks_registry.json`、`benchmark/benchmark_runner.py` 与 LICENSE（MIT），**未安装依赖、未下载任何权重、未跑 benchmark、未调用任何 LLM API、未复现任何数字**，下文结果均为论文自报。

**[打开中英全文对照精读页](/pathology-atlas/learning/bcer-story.html)** — 摘要、正文、1 个编号公式、3 张图、2 张表与 26 条参考文献逐段双语对照，附术语表与「SR / TCR」口径卡。

## 原文摘要

> Many recent medical VLM and agent studies are benchmarked on 2D images or comparatively short tool-calling exchanges, whereas real MRI analysis typically demands long, interdependent pipelines that operate on 3D/4D volumetric data. Under these conditions, reactive tool-calling agents are prone to cascading breakdowns triggered by faulty intermediate references, mismatched tool arguments, and limited control over cross-step dependencies. To address this, we introduce BCER (Brain–Cerebellum–Extremity–Reflector), a controller architecture aimed at dependable long-horizon MRI workflow execution. BCER decouples high-level planning from execution and provides bounded local recovery. We assess BCER on a multi-organ MRI benchmark covering brain, prostate, and cardiac tasks with both short- and long-chain workflows, using matched task contracts across controller variants and several backbone models. Relative to reactive baselines, BCER yields consistent improvements in end-to-end execution, with the most pronounced gains observed on long-chain workflows. BCER additionally enables auditability by maintaining explicit links between final outputs and intermediate artifacts and measurements. Code and benchmark are released at https://github.com/Albertlongzi/BCER.

*来源：arXiv:2605.29163v1 PDF 的 `abstract` 环境，逐字原文，未改写、未压缩。*

## 中文摘要

> 近来的医学 VLM 与 Agent 研究多在二维图像或相对较短的「工具调用往返」上做评测，而真实的 MRI 分析通常要求长而互相依赖、作用于三维/四维体积数据的流水线。在这种条件下，反应式工具调用 Agent 容易出现级联崩溃：中间结果引用出错、工具参数不匹配、对跨步依赖缺乏控制，三者都会触发它。为解决这个问题，我们提出 BCER（Brain–Cerebellum–Extremity–Reflector），一个以「长程 MRI 工作流的可靠执行」为目标的控制器架构。BCER 把高层规划与执行解耦，并提供有界局部回退。我们在一个覆盖脑、前列腺与心脏任务的多器官 MRI 基准上评估 BCER，任务既有短链也有长链，并在多个控制器变体与多个骨干模型之间使用匹配的任务契约。相对于反应式基线，BCER 在端到端执行上给出一致的提升，最显著的增益出现在长链工作流上。BCER 还通过维护「最终输出—中间产物—测量」之间的显式链接来提供可审计性。代码与基准发布于 https://github.com/Albertlongzi/BCER。

*译文：逐句对译上方原文摘要，未增删内容；代码链接按原文保留。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 医学 VLM 与 Agent 多在二维图像或短工具调用链上评测
现有做法 | 反应式工具调用 Agent 靠提示词约束依赖，灵活但缺少执行结构
关键缺口 | 中间产物引用出错、参数不匹配会让长链工作流发生级联崩溃
核心矛盾 | 长程 MRI 流程需要可靠执行，而 LLM 规划又具有不确定性
本文切口 | 提出 BCER，把规划与执行解耦并提供有界局部恢复
```

**图意说明**：这条链说明 BCER 的动机：长程 MRI 工作流的主要失败来自执行结构，而非单个工具能力不足。

### 论文框架图

```pipeline
输入数据 | 体积数据、元数据与自然语言目标组成的三元组
计划生成 | Brain 生成受约束但不可执行的计划草图
编译与绑定 | Cerebellum 将草图编译为工作流图，并把符号令牌解析为病例内真实路径
工作流执行 | 按依赖顺序调度工具层节点，记录中间产物与执行轨迹
局部修复 | 节点失败时 Reflector 只修复该节点或子工作流，保留已成功上游
输出结果 | 带可审计链接的最终结果与中间证据
```

**图意说明**：流程把不可执行的计划草图经确定性编译与符号绑定变为可运行工作流，执行中遇到失败只在局部修补，最终保留完整可追溯链。

**原图图注中译**：图 1：BCER 概览。Brain 根据用户目标与可用 MRI 输入生成受约束的计划草图；Cerebellum 将草图编译为可执行工作流图，并在运行时约束下执行，从 Extremity（MRI 工具库）调度工具，同时记录中间产物与结果；每当发生失败，Reflector 执行有界的单步或子工作流修复。

## 论文 Figure 1 原图

![BCER 四个部件：大脑出草图、小脑编译执行、四肢是工具层、反射器做局部修复](/papers/medical-agent/33-bcer-overview.webp)

> **原文图注**：Fig. 1. BCER overview. The Brain produces a constrained plan sketch from the user goal and the available MRI inputs. The Cerebellum compiles the sketch into an executable workflow graph and runs it under run-time constraints, dispatching tools from the Extremity (MRI tool library) while logging intermediate artifacts and outcomes. The Reflector carries out bounded step- or sub-workflow repair whenever failures occur.

*图源：arXiv 源码包 `figures/fig1_overview.jpg`（2798×940）转 WebP，未重绘；图内文字为原文内容，未翻译。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**长链 MRI 工作流的主要失败不在工具，而在执行结构。** 把「规划」压成一份不可执行的草图，让它经过一次确定性的编译（补默认值、解析依赖、把路径换成符号令牌），再给失败节点加一个局部重试，长链报告任务的成功率就从 ReAct 的 0/22 与 0/46 变成 93/93 与 99/99〔论文 Table 2，骨干 Qwen3-VL-30B-A3B-Thinking〕。

- **问题**：医学 VLM/Agent 的评测大多停在二维图像、预选输入、切片级判读或很短的工具体调用轨迹上。真实 MRI 分析是一串互相依赖的阶段（有时从原始 k 空间开始的重建起步），中间产物要在多个工具之间流转。在长链上，一次不稳定的调用（写错路径、参数模式不符、漏一步）就会切断下游依赖，让整条工作流坍塌，哪怕每个工具单独都很准。
- **做法**：四部件分工。**Brain** 只产出「计划草图」——列出步骤与约束，不可执行，允许字段留空。**Cerebellum** 把草图对照任务级接口与依赖约束做检查、只补分发必需的默认值、生成可运行的工作流图，并在每次工具调用前把 `@case.*` / `@node.<id>.<field>` / `@seq.*` / `@runtime.*` 这类令牌解析成真实路径。**Extremity** 是统一的工具层（参数模式、类型化输出、归一化错误码）。**Reflector** 只对失败的那个节点或一小段子工作流做修补重试，先确定性修复、必要时才用受限 LLM 修复。
- **评测**：8 个任务、1030 例，跨 4 个公开数据集（BraTS 2018、fastMRI Prostate、ACDC、CMRxRecon）与脑/前列腺/心脏三个域；四种控制器构成消融梯：ReAct → ReAct+Bind → ReAct+Bind+Ref → BCER。指标是任务契约上的 SR 与 TCR。
- **结果（论文自报）**：总体 SR/TCR 从 65/74 → 83/90 → 87/95 → 99/99。最极端的一格是前列腺报告：前三列全为 0，BCER 为 99/99；心脏报告是唯一逐级爬升的一行（0/22 → 63/66 → 88/89 → 93/93）。三个骨干（Qwen-3、GPT-5-mini、Gemini-3-flash）上排序一致。
- **代价**：作者自己写明——提升可执行性是以降低灵活性换来的；假定工具库经策展且接口明确，不做开放式工具发现。

**推荐理由**：它给「测量可信」这条线提供的不是又一个指标，而是**一个可借的执行骨架**。我们想让 VLM 读工具证据、指出哪些测量不可信，最怕的就是「某一格测量其实算错了，但整条报告照样流畅输出」。BCER 的做法把这个风险前移到结构层：① 中间产物一律经符号绑定，模型拿不到「自己编的路径」；② 失败必须以显式节点失败的形态暴露，而不是悄悄污染下游；③ 报告结论必须与中间产物、测量值、规则轨迹处于同一条可追溯链上。第三点正是「物理可验证」的接口位置——把 k 空间留出残差做成一个节点，它自然就进入了可审计链。

## 2. 问题及研究位置

| 路线 | 代表 | 解决什么 | 剩下的问题 |
|---|---|---|---|
| 医学 VQA / 报告生成 | LLaVA-Med、VILA-M3 | 单步图像理解与描述 | 不是多步工作流，无中间产物管理 |
| Agent + 医学工具 | MedAgents、MMedAgent、MedAgent-Pro | 让 LLM 组织工具做诊断 | 工具链短；依赖靠提示词约束 |
| 反应式工具调用 | ReAct、Reflexion | 灵活、短程有效 | 长链上一次坏调用即级联崩溃 |
| 代码即动作 | CodeAct | 用可执行代码替代字符串动作 | 执行语义仍由模型自担，缺病例级边界 |
| 模块化流水线 | Nipype 等 | 流程可复现、依赖显式 | 手工写死，不接自然语言目标 |
| 反思类修复 | Reflexion、Self-Refine | 整轮/整体重写回答 | 粒度太粗，长链里代价爆炸 |
| **BCER** | — | 规划—执行分离 + 符号绑定 + 有界局部回退 | 工具库封闭；不评临床准确性；无真实退化扫描 |

与用户工作的关系：这篇与我们「物理可验证的重建质检 Agent」在**结构层**同构，而不是在任务层同构。它管的正是我们最担心的那一段——多个工具串起来之后，第 3 步的产物到底是不是第 7 步真正吃到的那份文件。它有心脏任务（CardiacRpt，输入是 k 空间 / DICOM，110 例），链路里就包含 GRAPPA 重建，所以这条线可以直接延伸：在 `reconstruct_grappa` 之后插一个「留出 k 空间残差」节点，把残差与下游 LVEF 之类的测量一起绑定到报告结论上。

> [!NOTE]
> 论文的关键词是 *Medical Agent · MRI · Tool orchestration · Auditability*，模板是 Springer LNCS 单栏（MICCAI 风格），正文 8 页 + 第 9 页结论续与致谢、第 10–11 页参考文献，无附录、无补充材料，全文只有 **1 个编号公式**（式 1，任务输入三元组）。所有机制性细节都在文字里，动作级细节只能去仓库看——本页多处「代码事实」都来自这种补读。

## 3. 核心方法和数据流

核心转换：把「让 LLM 边想边调工具」这个一步一险的过程，拆成 **规划（不可执行）→ 编译（确定性）→ 执行（受约束）→ 局部修复（有界）** 四段，中间隔一道显式的数据流契约。前面那道契约是「草图」，后面那道是「符号令牌」。

```pipeline
输入 | 体积 $V$、元数据 $M$、自然语言目标 $g$ 组成三元组 $I=(V,M,g)$；不告诉系统需要哪些步骤
规划 | Brain 从 $(V,M,g)$ 产出受约束的计划草图：步骤名与约束，允许字段留空，不碰工具与路径
编译 | Cerebellum 对照任务级接口与依赖约束检查草图，只补分发必需的默认值，产出带类型的病例作用域工作流图
绑定 | 每次调用前把 `@case.*` / `@node.<id>.<field>` / `@seq.*` / `@runtime.*` 解析成当前病例内的真实路径与值
执行 | 按依赖顺序跑节点，记录事件轨迹（状态/输出/错误），执行病例级作用域与沙箱约束
修复 | 必需节点失败时，Reflector 只重试该节点或受影响的子图：先确定性修复，必要时受限 LLM 修复，保留已成功的上游
审计 | 最终结论与中间产物、测量值、规则轨迹保持显式链接，供下游逐条复核
```

形式化上，论文只给了任务定义的式子：

$$
I = (V, M, g)
$$

这一行几乎不承载信息量，它真正说的是「输入里没有步骤清单」——步骤必须由 Brain 提出、由 Cerebellum 编译。其余机制全是文字描述，没有可引用的公式。

> [!TIP]
> 把它想成编译器的经典三段：Brain 是源码（人写的、可能不完整），Cerebellum 是前端 + 链接器（补符号、查类型、产可执行文件），Extremity 是运行时库，Reflector 是异常处理器。**关键设计不是「让 LLM 少干活」，而是让 LLM 的输出必须过一遍类型检查**——草图里的 `@node.recon.cine_4d` 若指不到真实产物，编译期就失败，而不是等到第七步才发现读到空文件。

> [!WARNING]
> 「编译」这个词容易被误读成「套固定模板」。作者在 §2.2 特意澄清：编译不实例化固定任务模板，而是把部分指定的计划转成显式依赖的可执行形式。仓库里确实有 `agent/plans/templates/*.json` 十来个模板（`cardiac_full_pipeline.json`、`prostate_full_pipeline.json` 等），那是给 planner 的参考骨架，不是编译产物。两者不要混为一谈。

**四列消融梯的机制差异**（表 2 的读法全靠这张对照）：

| 变体 | 规划层 | 产物引用方式 | 失败处理 | 主要失败类型（论文描述） |
|---|---|---|---|---|
| ReAct | 交错边想边做 | 模型自己写路径字符串 | 无 | 参数/模式不符、路径与输入选择错误 |
| ReAct+Bind | 同上 | 符号令牌 + 运行时解析 | 无 | 工作流级遗漏：漏步骤、处理链不完整 |
| ReAct+Bind+Ref | 同上 | 符号令牌 | 局部修复 | 结构不完整（步骤缺失或指定不足） |
| **BCER** | 草图 + 确定性编译 | 符号令牌 | 有界局部修复 | 少数工具与契约的稳健性极限 |

## 4. 论文证据与实验范围

**表 1：基准任务套件（8 任务 / 1030 例 / 4 数据集）**

| 任务 | 链型 | 输入 | 器官 | 病例数 | 金标准输出 |
|---|---|---|---|---|---|
| Denoise | S | NIfTI | 脑 / 前列腺 | 200 | 去噪后体积 |
| SuperRes | S | NIfTI | 多器官 | 310 | 超分后体积 |
| Segment | S | DICOM / NIfTI | 脑 | 100 | 器官掩膜 |
| Recon | S | k 空间 | 心脏 | 10 | 重建图像体积 |
| Register | S | DICOM / NIfTI | 前列腺 | 100 | 对齐后体积 |
| BrainGrade | L | NIfTI | 脑 | 100 | 分级/类别标签 |
| ProstateRpt | L | DICOM | 前列腺 | 100 | 结构化报告 |
| CardiacRpt | L | k 空间 / DICOM | 心脏 | 110 | 结构化报告 |
| 合计 | – | – | – | 1030 | – |

**表 2：控制器阶梯（SR % / TCR %，骨干 Qwen3-VL-30B-A3B-Thinking）**

| 任务 | ReAct | ReAct+Bind | ReAct+Bind+Ref | BCER |
|---|---|---|---|---|
| Denoise | 95/95 | 98/98 | 100/100 | 100/100 |
| Super-resolution | 75/75 | 90/90 | 95/95 | 100/100 |
| Segmentation | 89/91 | 98/99 | 100/100 | 100/100 |
| Reconstruction | 100/100 | 100/100 | 100/100 | 100/100 |
| Registration | 69/77 | 100/100 | 100/100 | 100/100 |
| Brain grading | 70/82 | 100/100 | 100/100 | 100/100 |
| Prostate report | 0/46 | 0/72 | 0/72 | 99/99 |
| Cardiac report | 0/22 | 63/66 | 88/89 | 93/93 |
| **合计** | **65/74** | **83/90** | **87/95** | **99/99** |

> [!WARNING]
> 表 2 有四个必须知道的读法边界。① 只有**一个**骨干模型；图 3 是跨骨干，但那张图只有聚合柱状图、没有逐任务数字。② 每格**一次运行**，无重复、无方差、无置信区间。③ 「Reconstruction 100/100」只有 10 例，信息量远小于同行。④ **仓库 README（最后推送 2026-10-01）已公开声明**：发表后复核发现基线评测框架存在问题，对前列腺报告任务的对比结果影响显著，ReAct 三条分支（`react`、`react_token`、`react_token_reflector`）已暂时从 benchmark CLI 撤下，修正结果待重跑。也就是说，表 2 的前三列目前处于作者自己标注的「待复核」状态，而 BCER 那一列的工具与任务仍在。这一条是 2026-12-09 核对的仓库事实，正式版论文不会写它。

> [!CAUTION]
> SR/TCR 衡量的是**执行可靠性**，不是诊断准确率，也不是影像质量。一个把前列腺癌分级判错、但交付物齐备且格式合格的运行，SR 仍记 1；反之，一个参数写错却口头声称完成的运行，SR 记 0。论文在 §3.1 明确写了这一点，但表 2 的 99/99 太容易被读成「99 分」。

- **跨骨干**：图 3 给出 Qwen-3、GPT-5-mini、Gemini-3-flash 三组柱（具体版本号见图例）。短链上方法差距不大（ReAct 已 82 % 以上）；长链上 ReAct 最低跌到 23 %（SR），而 BCER 三组都贴近 100 %。作者的论断是「瓶颈不只是模型容量，还包括对中间产物与依赖的执行控制」。
- **错误复核**：论文说剩余失败聚集在「少数工具或契约的稳健性极限」上，并举例「少数短链超分病例中必需的 resample 未完整执行」。这是全文唯一给出的残余错误描述，没有分布统计。
- **没有的**：没有临床准确性、没有影像质量指标（PSNR/SSIM 一个都没报）、没有真实退化数据、没有成本（token/时间）对比、没有人工评审。

![心脏病例走查：目标 → 计划草图 → 符号绑定 → 执行产物 → 证据链](/papers/medical-agent/33-bcer-cardiac.webp)

> **原文图注**：Fig. 2. BCER end-to-end cardiac workflow walkthrough. From top to bottom, the figure depicts four linked layers of execution … Bottom: evidence-backed traceability, where final conclusions stay linked to intermediate artifacts, measurements, and rule traces for downstream review.

*图源：arXiv 源码包 `figures/fig2_cardiac.jpg`（2928×1547）转 WebP，未重绘、图内文字未译。*

**图 2 是全文唯一的具体病例走查**：一个心脏病例从原始多线圈 k 空间出发，经 GRAPPA 重建 → cine 分割 → 特征提取 → 表型分类 → 报告合成。图中给出的数值（LV EDV 219.9 mL、RV EDV 127.2 mL、LVEF 29 %、RVEF 47 %，规则轨迹 `LVEDV>180 mL, LVEF<40 % → DCM`）是**演示病例**，不是基准结果。仓库 README 里另有一个 CMRxRecon 短轴病例的实测：LV EDV 132.7 mL、ESV 42.4 mL、EF 68.0 %（14 层中的 10 层），GRAPPA R=4 相对全采样参考 NRMSE 0.051，而零填充为 0.239——这组数字只在 README，论文正文没有。

## 5. 复现与审计重点（代码与可复现性）

- **代码**：`github.com/Albertlongzi/BCER`（MIT，最后推送 2026-10-01；483 个文件、6.8 MB）。目录与论文一致：`agent/`（`plans/sketch_compiler.py`、`subagents/{sketch_planner,reflector,alignment_gate}.py`、`rules/`、`skills/`、`hooks/circuit_breaker.py`）、`commands/`（工具注册表与分发器）、`tools/`（20 余个工具包装）、`benchmark/`（runner + scorer + smoke）、`runtime/`（记忆、产物索引、沙箱）、`core/plan_dag.py`、`llm/`（OpenAI / Anthropic / Gemini / vLLM 适配器）、`configs/tasks_registry.json`。
- **训练/推理脚本**：**没有训练脚本**——BCER 是控制器，工具是调用方；推理入口是 `python benchmark/benchmark_runner.py --task … --arm bcer --runs-root runs`。`benchmark/smoke.py` 是免数据的三步冒烟（`dummy_load_case` → `dummy_segment` → `dummy_generate_report`），README 说五分钟、无 GPU、无权重即可跑通，本站未运行。
- **权重**：**仓库不附带任何模型权重**。`assets/checkpoints/` 里只有一个 `README_REMOVED.txt`，说明 `prostate_distortion`（前列腺扩散畸变恢复）相关权重已从公开版移除。要跑真工具须用 `scripts/download_assets.sh` 从网络拉取：前列腺解剖与 BraTS 分割是 MONAI bundle，`prostate_mri_lesion_seg` 与 ACDC 心脏权重标注为 **NON-COMMERCIAL**，`external/nnunet_phys_seg` 是 vendored 的物理增强 nnUNet V1 后端。也就是说：框架 MIT，但**完整推理链路含非商用组件**，商用/再分发前必须读 `docs/ASSETS.md`。
- **数据**：不随仓库发布。四个数据集都要自己申请：fastMRI Prostate（发布协议）、BraTS 2021（Synapse 账号）、ACDC（注册）、CMRxRecon（挑战赛发布）。`scripts/manifest_builder.py` 按目录扫描 NIfTI/DICOM/HDF5 生成用例清单，布局容错。
- **环境**：分层 conda 环境（`envs/base|inference|cardiac|recon|radiomics.yml`），工具分发由 `BCER_TOOL_DISPATCH` 控制（`inprocess` / `auto` / `subprocess`）。GPU 层需要 conda 的 libmamba 求解器，README 明说在旧求解器上求解会跑一小时以上——这是一个具体的复现坑。
- **论文没写、只在仓库里的评测机制**：`docs/METRICS.md` 定义了四个指标——SR、TCR、**ERR（可修复故障的恢复率）**、**安全停机率（不可修复故障时是否正确拒绝而非编造）**；并给出八种故障注入：`token_mutation`、`path_mutation`（Tier-1 确定性可修）、`argument_omission`、`semantic_swap`、`space_mismatch`（Tier-2 需 LLM 修）、`missing_modality`、`scope_violation`、`timeout`（不可修，必须安全停机）。**这整套东西 v1 正文一个字都没写**，表 2 也只报 `fault=none` 的正常执行。
- **口径实现位置**：`benchmark/benchmark_runner.py:_compute_tcr / _compute_err / _compute_safe_halt`；契约在 `configs/tasks_registry.json`（9 条，论文说 8 个任务——多出的是 `medium_register_prostate` 之类的中间粒度条目）。校验器（`path_exists`、`nifti_nonempty`、`nifti_affine_match`）写在契约的 `validators` 字段里，论文正文没有清单。
- **工具数量**：README 说「20 个 MRI 域工具」，仓库核对一致——`tools/catalog.py:build_registry` 里有 19 个显式 `reg.register(...)` 加 DICOM 一组的 1 个工具，合计 20（其中 `rag_search` 与 `sandbox_exec` 标为 experimental）。论文正文只说「the Extremity (MRI tool library)」，没给数量。
- **未验证的部分**：本站未 `pip install -e .`、未跑 smoke、未拉权重、未申请任何数据集、未调用任何模型 API。表 2 与图 3 的数字无法在本机复核；模型名（Qwen-3 / GPT-5-mini / Gemini-3-flash）是时点服务名，换时间复现不保证同串数字。

> [!TIP]
> 若要把它接到我们的质检线路上，最小改动同样是**新增工具**而不是改控制器：写一个 `holdout_kspace_residual` 工具（输入重建后的体积与原始多线圈 k 空间，输出留出线的残差 RMS、残差空间图、以及与重建残差的一致性判据），注册进 `tools/catalog.py`，再在 `configs/tasks_registry.json` 的 `long_cardiac_full` 契约里把它的输出加进 `required_artifacts`。这样做的好处是：残差就自动进入了 BCER 的可审计链，报告结论必须能回溯到它。

## 6. 建议阅读顺序

1. 图 1 + §2.2 前两段（Brain / Extremity）：先建立「规划与执行分开、工具是统一接口」的直觉。
2. §2.2 的 Cerebellum 第二段：`@seq.*` / `@node.*` / `@case.*` / `@runtime.*` 四个令牌。这是全文唯一的技术核心，也是与 ReAct 的分水岭。
3. §2.2 的 Reflector 段：注意「两级修复」与「只重试失败节点」两句——这是「有界」的全部含义。
4. 表 1：看一眼 1030 例与 8 个任务，特别是 Recon 只有 10 例。
5. 表 2：重点读中间三列而不是最后一列，看错误类型如何迁移（尤其 Prostate report 整行 0 → 99）。
6. 图 3：跨骨干，确认排序与模型规模无关。
7. 仓库 `docs/METRICS.md`：论文没写的 ERR 与安全停机率在这里，八种故障注入也在这里。

## 7. 前后关联

- **Dx-Rx（23）**：同样是「把判断交给确定性环节、把调度留给模型」。Dx-Rx 的可回退靠**不可变版本列表**（每次修复追加新版本、可回到任意旧版）；BCER 的修复靠**有界局部重试**（只修失败节点、保留上游）。两者是「数据层版本控制」与「控制层局部重试」的互补解，可以同时用。
- **Brain MRI Agents（29）**：同一批「LLM 选工具、确定性工具出数」的思路，但那篇把编排架构（单 Agent / agents-as-tools / handoffs）当自变量，走的是「换架构」；这篇走的是「换执行语义」。Brain MRI Agents 的工具保真度与答案正确性分开报，正是 BCER 的 SR/TCR 想解决的问题的另一种切法。
- **MedAgent-Pro（04）**：分层计划 + 逐步证据反思。BCER 的计划层是**不可执行草图**，MedAgent-Pro 的计划层更接近可执行工作流；前者靠编译补细节，后者靠反思补细节。
- **MedRAX（02）**：ReAct 工具调用的二维先驱。表 2 里 ReAct 那一列（短链 69–100、长链 0–70）就是 MedRAX 式设计在长链上的真实表现。
- **MRBench（MRI 域 66）**：都是「把评测条件变成可配置对象」。MRBench 评重建模型的鲁棒性，BCER 评控制器执行可靠性；两者的共同缺口是**都不把上游重建质量当作下游任务的变量**。
- **SDUM（MRI 域 39）/ UniField++（24）**：BCER 的 CardiacRpt 输入是原始 k 空间，链路里有 GRAPPA 重建。把它接在 SDUM 这类展开重建后面，「重建质量 → 下游测量」这一段就完整了——而这段上唯一没人校验的位置，正是我们质检 Agent 要占的。
- **与质检 Agent 的关系**：可直接借三件东西——① 符号绑定（让「模型编的路径」在结构上不可能）；② 显式节点失败 + 事件轨迹（失败必须可见而非静默）；③ 结论—产物—规则的三段可审计链（把物理核验塞进链里就完成了）。要越过的界有两条：它的证据链里没有 k 空间，它的可靠性指标完全不看测量值对不对。

## 8. 链接

- [arXiv 摘要页（v1）](https://arxiv.org/abs/2605.29163)
- [原文 PDF（v1）](https://arxiv.org/pdf/2605.29163)
- [arXiv 源码包（LaTeX + 原始图）](https://arxiv.org/e-print/2605.29163)
- [Springer 正式版（DOI 10.1007/978-3-032-38062-3_5）](https://doi.org/10.1007/978-3-032-38062-3_5)
- [作者代码与基准仓库（MIT）](https://github.com/Albertlongzi/BCER)
- [中英全文精读](/pathology-atlas/learning/bcer-story.html)

**证据说明**：录用与出版信息已核实——Crossref 记录 DOI `10.1007/978-3-032-38062-3_5`，题名与本文一致，收录于 *Medical Image Computing and Computer Assisted Intervention – MICCAI 2026, Proceedings, Part II*，页码 46–55，日期 2026-09-26，作者姓序 Long / Li / Chen / Gao / Li / Yang 与 arXiv 版一致。本页阅读的是 arXiv v1，正式版排版后的页码与图表编号可能不同。arXiv 页面标注许可为非独占分发（nonexclusive-distrib 1.0），正式版版权归 Springer；代码仓库为 MIT，但完整推理链路含非商用权重组件（见 §5）。本文是研究阅读材料，不是临床使用说明。
