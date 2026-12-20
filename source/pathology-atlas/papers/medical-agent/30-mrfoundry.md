# 30｜MRFoundry：把 MRI 的隐性约定写成 Agent 能读的技能，再用配对基准量它能多完成多少任务

**论文**：MRFoundry: Knowledge-guided agent loops for end-to-end MRI research，arXiv:2611.13289v1（2026-11-09，唯一版本，18 页含 6 页补充材料，MRM 期刊双栏格式；arXiv 永久非独占许可；录用与正式出版未核实）  
**定位**：不做新模型、不做新重建算法；把 MRI 里「不说清就会静默出错」的约定（坐标轴、采集支撑区、单位、梯度限制、评估口径）写成可读的 Markdown 技能文件，装进 Claude Code / Codex，再用一个 24 类任务 × 10 模型的配对基准量「装了之后 Agent 能多完成多少任务」  
**精读核验**：依据 arXiv v1 HTML 全文与同版本源码包（`main.tex`、`supporting.tex`、`main.bbl`、`figures/`）通读摘要、§1–8、图 1–5、表 1–2、补充材料 A–C 与 49 条参考文献（2026-12-09）；**未运行任何代码、未复现任何数字**，所有百分比均为论文自报；仓库 `KeWang0622/MRFoundry` 做只读核对（默认分支 `main`、HEAD `c914c3b`、135 个文件、约 11.9 MB、MIT、未归档、`.github/workflows/validate.yml` 存 CI），README 中的快速开始、技能目录与项目记忆结构均已对照。

**[打开中英全文对照精读页](/pathology-atlas/learning/mrfoundry-story.html)** — 摘要、正文 §1–8、补充材料 A–C、5 张正文图 + 2 张补充图、6 张表与 49 条参考文献逐段双语对照，附术语表与「配对完成率差」口径卡。

## 原文摘要

> AI agents can write code, use scientific software, and revise computational workflows, opening new possibilities for MRI research. Effective assistance requires connecting acquisition physics, data conventions, specialized tools, and scientific validation. We present MRFoundry, an open-source, extensible package that connects MRI knowledge to agent actions and output checks. Project-local memory preserves decisions and evidence, while reviewed contributions allow researchers to improve shared guidance. Researcher-supervised examples demonstrate skill-guided sequence auditing and acquired-data reconstruction, connecting tool use, output checks, and documented decisions. Alongside MRFoundry, we introduce MRI Agent Bench to compare agents with and without the package across models and MRI task domains. Across 240 paired Core evaluations spanning 24 task types and ten models, all-checks-passed completion increased from 67.5% without MRFoundry to 78.3% with it. Across 134 Hard pairs, completion increased from 36.6% to 44.8%. MRFoundry makes MRI workflow expertise available as reusable guidance that researchers can inspect, adapt, and extend within existing agent and scientific software environments. MRFoundry is openly available at https://github.com/KeWang0622/MRFoundry.

*来源：arXiv:2611.13289v1 的 `abstract` 环境（源码包 `main.tex`），逐字原文，未改写、未压缩。*

## 中文摘要

> AI Agent 能够编写代码、使用科学软件并修改计算工作流，这为 MRI 研究打开了新的可能性。有效的协助需要把采集物理、数据约定、专用工具与科学验证连接起来。我们提出 MRFoundry：一个开源、可扩展的软件包，它把 MRI 知识连接到 Agent 的行动与输出检查上。项目本地记忆保存决策与证据，而经过审阅的贡献让研究者得以改进共享指导。由研究者监督的示例展示了技能指导下的序列审计与实测数据重建，把工具使用、输出检查与有记录的决策连接起来。与 MRFoundry 一同，我们提出 MRI Agent Bench，用于在多个模型与 MRI 任务域上比较有、无该软件包的 Agent。在覆盖 24 类任务与十个模型的 240 对 Core 评测中，全部检查通过的完成率从无 MRFoundry 时的 67.5% 提升到 78.3%；在 134 对 Hard 上，完成率从 36.6% 提升到 44.8%。MRFoundry 让 MRI 工作流经验成为可复用的指导，研究者可以在既有的 Agent 与科学软件环境中检查、改编并扩展它。MRFoundry 公开于 https://github.com/KeWang0622/MRFoundry。

*译文：逐句对译上方原文摘要，未增删内容；百分号与数字按原文照录。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
MRI 研究现状 | Agent 已能写代码、调用科学软件并修改计算工作流
领域障碍 | 采集物理、数据约定、单位与检查口径分散在论文和实验室经验里
关键缺口 | Agent 在任务进行中拿不到这些隐性约定，可能静默出错
核心矛盾 | 重建可以在坐标轴或采样约定错误时仍“成功”运行
本文切口 | 把 MRI 知识写成可读技能文件供 Agent 调用，并用配对基准评测
```

**图意说明**：这条链从 Agent 参与 MRI 研究的现状出发，说明隐性领域约定缺失会让流程静默出错，因此本文把知识写成技能并配套评测基准。

### 论文框架图

```pipeline
输入 | 研究者的目标、任务环境与已安装的科学软件
技能调用 | Agent 查阅相关技能，规划行动与输出检查
外部计算 | 单独安装的应用执行依赖任务的科学计算
项目记忆 | 本地记忆保存决策、证据与经验，经审阅后可贡献为共享技能
输出 | 带输出检查与决策记录的研究产物，并用 MRI Agent Bench 配对评测
```

**图意说明**：按研究循环读，研究者提出目标后，Agent 借技能规划并调用外部软件，产物再对照目标审查；项目记忆把决策与证据保留下来供后续复用。

**原图图注中译**：Fig. 1：MRFoundry 的指导式研究循环。A：研究者指定目标。B：AI Agent 查阅相关技能并规划行动与检查。C：单独安装的应用执行与任务相关的计算。D：研究者对照目标审阅产物。

## 论文 Figure 1 原图

![MRFoundry 的指导式研究循环](/papers/medical-agent/30-mrfoundry-loop.webp)

> **原文图注**：Fig. 1. MRFoundry's guidance-based research loop. A: the researcher specifies a goal. B: an AI agent consults relevant skills and plans actions and checks. C: separately installed applications perform task-dependent computations. D: artifacts are reviewed with the researcher against the goal.

*图源：arXiv 源码包 `figures/figure-1.pdf`，按 200 dpi 转 WebP 后放入站点，未重绘、未描摹。图中所有文字为原文内容。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**它卖的不是 Agent 能力，而是 Agent 的「领域常识」**。把这些常识写成可读的 Markdown，装进任何宿主，然后量「装了之后同一批任务多完成几个」。240 对 Core 上 67.5 % → 78.3 %（+10.8 个百分点，95 % CI 0.8–21.2）；134 对 Hard 上 36.6 % → 44.8 %（+8.2，CI −3.9–19.7）〔论文 §3.4、表 2、表 S1〕。

- **问题**：一次重建可以在坐标轴或采样约定出错的情况下「成功」运行；一个合法的序列文件仍然需要物理与数值检查。做这些判断所需的知识分散在论文、文档与实验室经验里，而 Agent 在任务进行中拿不到它。作者的原话是「A reconstruction can execute successfully with incorrect axes or sampling conventions」〔论文 §1〕。
- **做法**：七个技能（导航、研究工作流、硬件、序列设计、常规重建、深度学习重建、弥散 MRI），每个是一个 `SKILL.md` 加可选的 `references/` 与 `scripts/`；开头写「何时使用」，正文写决策要点并链接来源。用 `npx skills add KeWang0622/MRFoundry` 装进宿主。
- **记忆**：项目本地 `.mrfoundry/` 笔记本（`INDEX.md`、`preferences.md`、`environment.md`、`runs/`、`lessons.md`），默认被 Git 排除。一条经验要写观察、证据、适用范围、重新验证条件。
- **贡献**：本地经验 → 去掉私有上下文 → 分支 + PR → 自动检查结构链接 → 维护者评审科学相关性 → 合入共享技能。
- **评测**：MRI Agent Bench 的 Core（24 类 × 10 模型 = 240 对）与 Hard（3×15×2 = 90 对，加 4×11×1 = 44 对），配对设计，同一套冻结的自动检查判分，无 LLM 评委。
- **两个受监督示例**：一个黄金角径向 GRE 的构建 + 事后技能审计（图 3），一个 0.3 T M4Raw 四通道脑切片的两种掩膜重建比较（图 4）。

**推荐理由**：它给的正是我们做「物理可验证质检 Agent」时最缺的那一层——**把「该检查什么」写成可执行、可判定的条件，并且按领域分工**。更值得借的是它的评测协议：配对、同一套冻结检查、检查独立于 Agent 自己的报告、不用 LLM 评委。它的短板也清楚：证据全在「作者自选、以合成为主」的任务上，Hard 不显著，而且它完全不碰 k 空间留出残差这类物理量——那正是我们要往前推的位置。

## 2. 问题及研究位置

| 路线 | 代表 | 解决什么 | 剩下的问题 |
|---|---|---|---|
| 通用编码 Agent | ReAct、SWE-agent、Data Interpreter | 会写代码、会跑工具、会看执行反馈 | 不懂 MRI 的约定；能跑通，但跑错 |
| 面向序列的 Agent | Agent4MR | 序列生成 + 物理感知验证 | 只管序列这一段 |
| 长程工作流控制器 | BCER | 编译、产物绑定、有界局部回退 | 只管执行可靠性，知识仍在人脑里 |
| 工具型影像 Agent | MedRAX、Dx-Rx | 工具面板 + 循环 + 报告 | 工具集固定；证据停在图像域 |
| 技能/知识层 | Claude Skills、Codex skills | 让 Agent 读 Markdown 获得领域知识 | 没有 MRI 内容，也没有配对评测 |
| **MRFoundry** | — | MRI 知识 + 项目记忆 + 人审贡献 + 配对基准 | 知识层不接管执行；评测任务作者自选；无 k 空间物理验证 |

> [!NOTE]
> 论文把自己明确定位为「知识层」，不是「控制器」：原文两次写 *execution and recovery remain the host's responsibility*（§1 末与 §4.1）。这个界线决定了它的评测只能量「任务完成度」，量不了「执行可靠性」——后者是 BCER 的题目。

与用户工作的关系：我们的质检 Agent 需要「哪些测量不可信」这种判断，而这类判断的前提是**知道一批具体的约定**（例如加速倍数的分母必须是实际采集行数，不是存储列数）。这篇给的正是这套约定的组织方式，以及「怎么把一条经验变成可复用规则而不变成教条」（图 2 的 195/256 反例）。它也给了我们评测质检 Agent 时可以照搬的协议。

## 3. 核心方法和数据流

核心转换：把「Agent 懂不懂 MRI」这个无法直接测量的东西，拆成**一份份可读、可审、可 diff 的文本文件**，然后把它当成唯一干预变量，在配对沙箱里量它对任务完成度的影响。

```pipeline
技能层 | 七个 $SKILL.md$：开头写「何时使用」，正文写决策要点，链接 `references/` 与 `scripts/`；装进宿主后由 Agent 自选读取
执行层 | 宿主（Claude Code / Codex）规划并调用另行安装的科学软件（PyPulseq、KomaMRI、BART、SigPy、DIPY）；MRFoundry 不接管执行与恢复
检查层 | 产物对照研究请求做定量检查：时序、上限、轨迹一致性、数据残差、迭代稳定性；失败会触发修改实现或修改假设
记忆层 | 项目本地 `.mrfoundry/` 记录请求、输入标识、版本、参数、命令、输出与失败尝试；一条经验 = 观察 + 证据 + 范围 + 重验条件
贡献层 | 挑出有支撑的改动 → 移除私有上下文 → PR → 自动检查结构链路 → 维护者评审 → 合入共享技能
评测层 | 配对沙箱、同一请求模型标签与时限、同一套冻结自动检查；完成 = 全部检查通过，无 LLM 评委
```

> [!TIP]
> 把它想成「实验室的 SOP 装订册」：以前 SOP 只在老博士脑子里和散落的 PPT 里，Agent 读不到；现在 SOP 是一叠 `.md`，Agent 可以自己翻，翻错了可以 diff，改动了要过 PR。**它不改模型的脑子，只改 Agent 手边有什么可查。**

> [!WARNING]
> 「技能装了」和「技能被读了」是两件事。论文明确写 *skill reading is agent-selected*（§2.5）：干预是「装了并给了发现说明」，不是「强制注入」。所以 +10.8 这个数里，有多少来自「真的读了」、多少来自「知道有这么个东西所以更谨慎」，论文没有分离——这也是 §4.3 第一条自我批评。

### 3.1 技能的分工（表 1）

| 技能 | 目录名 | 支持的决策 |
|---|---|---|
| MRI 导航 | `mri-research` | 物理、数据约定、跨域导航 |
| 研究工作流 | `mri-research-workflow` | 研究设计、证据审阅、报告 |
| 硬件 | `mri-hardware` | 接收加权与采集约束 |
| 序列设计 | `pulse-sequence-design` | 事件、时序、轨迹、仿真 |
| 重建 | `mri-reconstruction` | 编码、校准、正则化 |
| 深度学习重建 | `deep-learning-recon` | 训练、划分、基线、泛化 |
| 弥散 MRI | `diffusion-mri` | 梯度、模型假设、拟合解释 |

> [!NOTE]
> 「重建」与「深度学习重建」被拆成两个技能，是一个方法论主张：前者逼你想**编码模型与坐标约定**，后者逼你想**训练/验证划分与基线**。两类检查点不同，所以不能合成一个文件。

### 3.2 两个受监督示例到底做了什么

- **序列（图 3）**：PyPulseq 1.5.0.post1 导出 220 mm FOV、5 mm 层厚、10° 翻转、TE/TR 5/15 ms、128 辐条 × 64 采样点的黄金角径向 GRE。回读时序错误 0；导出与预写轨迹最大差 0.00162 cycles/m；KomaMRI 在 13,497 自旋模体上仿真；RF 积分步长 10 → 5 μs，完整复数信号只变 0.071 %（补充材料表 S3 记 0.07096 %）。
- **重建（图 4）**：0.3 T、四通道 M4Raw T2 脑切片，存储 256 列、实际采集 195 行。两个掩膜保留 110 / 67 行（R = 1.77 / 2.91），共享 24 行 ESPIRiT 校准，L1 小波权重 0.01、db4、200 次迭代。初始 SENSE → 固定权重 L1 是一次**有记录的修改**。

> [!CAUTION]
> 序列示例的技能阅读发生在**事后审计**：构建/仿真是 2026-09-23，技能阅读是 10-28 对未改动产物的复查（补充材料 C.1、图 3 图注）。所以它不能当作「技能指导了构建」的证据。作者主动写明这点，这一点很值得学。

### 3.3 评测协议（这是全篇最可复用的部分）

| 要素 | 做法 |
|---|---|
| 配对 | 同一任务实例、同一请求模型标签、同一标称推理档、同工具、同输入、同时限，两个独立 Linux 命名空间 |
| 干预 | 冻结快照 `bd49b955`（2026-10-31）整个包 + 发现说明；对照组保留相同宿主系统技能目录 |
| 网络 | 网页搜索禁用，允许包索引 |
| 判分 | 每个冻结检查全过才算完成；检查独立审查产物（导出序列、数值、代码、说法 vs 所给结果） |
| 评委 | 无 LLM 评委 |
| 区间 | 双向（任务类型 × 模型）聚类自助法，4,000 次，种子 0 |
| 审计 | Core 公开任务、数据、判分器、结果导出；Hard 材料保持私有 |

## 4. 论文证据与实验范围

**主结果（表 S1 / 图 5）**

| 集合 | 对数 | 无技能 → 有技能 | 变化（pp） | 95 % CI（pp） | P（非聚类 McNemar） |
|---|---:|---|---:|---|---:|
| Core | 240 | 162/240 → 188/240 | +10.8 | [+0.8, +21.2] | 0.0004 |
| Hard | 134 | 49/134 → 60/134 | +8.2 | [−3.9, +19.7] | 0.061 |

**分领域（表 S2）**

| 领域 | 对数 | 无 → 有 | 仅有时完成 / 仅无时完成 |
|---|---:|---|---|
| 弥散 | 20 | 17/20 → 15/20 | 0 / 2 |
| 功能 MRI | 10 | 8/10 → 9/10 | 1 / 0 |
| 硬件 / 场 | 20 | 13/20 → 14/20 | 3 / 2 |
| 灌注 / CEST | 20 | 14/20 → 18/20 | 4 / 0 |
| 重建 | 20 | 13/20 → 15/20 | 4 / 2 |
| 弛豫测量 / QSM | 20 | 13/20 → 19/20 | 6 / 0 |
| 序列设计 | 70 | 34/70 → 45/70 | 14 / 3 |
| 波谱 | 10 | 8/10 → 8/10 | 1 / 1 |
| 研究设计 / 统计 | 20 | 17/20 → 17/20 | 2 / 2 |
| 写作 / 审阅 | 30 | 25/30 → 28/30 | 4 / 1 |

> [!IMPORTANT]
> 增益集中在**约定密集**的领域：弛豫测量/QSM（13 → 19，6 胜 0 负）与序列设计（34 → 45，14 胜 3 负）。这两个方向恰好最依赖单位、轴向与约定，与「技能提供的是约定与检查，不是新能力」的解释一致。唯一退步的是弥散（17 → 15），作者没有解释，只说失败的子检查未被指明。

**两个受监督示例的数值（补充材料表 S3–S4）**

| 检查 | 110 行掩膜 | 67 行掩膜 |
|---|---:|---:|
| 零填充 RSS 幅度偏差（%） | 21.24 | 28.92 |
| 初始 SENSE 幅度偏差 | 43.55 | 70.26 |
| 最终 L1 幅度偏差 | 30.33 | 33.62 |
| 初始 SENSE 已采样数据残差 | 30.08 | 21.87 |
| 最终 L1 已采样数据残差 | 30.88 | 24.84 |
| 初始 SENSE 留出源残差 | 103.11 | 202.50 |
| 最终 L1 留出源残差 | 85.72 | 91.38 |
| 最终 L1 200 → 400 次迭代变化 | 0.0477 | 0.0741 |

> [!WARNING]
> 这张表最值得读的不是「L1 更好」，而是**三个口径同时摆出来的诚实**：L1 相对 SENSE 降低了幅度偏差（43.55 → 30.33），但零填充仍然最接近含噪参考（21.24），而已采样数据残差反而上升（30.08 → 30.88）。「更像参考」与「更贴数据」是两个方向，论文没有把这次修改包装成成功。

> [!CAUTION]
> 三条口径必须分开：**Core/Hard 的区间**是「对所选任务/模型面板的敏感性」，「P 值」是次级非聚类 McNemar，两者不同源；**表 2 里每个模型的分母**是 24 / 30 / 11，三列不能横向比较；**表 S4 的分母**是行数（110 行 vs 67 行），不是体素数。混读会得到互相矛盾的数字。

- **统计口径**：双向聚类自助法 4,000 次、种子 0；Core 加权的是**任务类型**而非领域；Hard 保留不均衡的实例/分组覆盖；Hard 的区间包含零。
- **token 计数**：总 token 有/无比值 1.048（Core）与 1.062（Hard）；**每个完成尝试的 token** 比值 0.903 与 0.868，计入了不成功尝试的 token。这说明装了技能后总量略增但「有效产出」更省，作者很克制地说明这只是 token，不是钱、延迟或能耗。
- **模型名**：Claude Haiku/Opus/Sonnet 5.5、Gemini 3.8 Flash / 4 Argon、GPT-5.3 Codex、GPT-6.1 Sol/Terra、Kimi K3、MAI Code 1.1 Flash，都是该时间点的网关请求标签，实际后端快照未独立留存。

## 5. 复现与审计重点：代码与可复现性

- **代码**：`github.com/KeWang0622/MRFoundry`（MIT，2026-12-07 最后推送，默认分支 `main`，HEAD `c914c3b`，2026-11-12）。README 给出 `npx skills add KeWang0622/MRFoundry` 的安装方式、七个技能目录与 `.mrfoundry/` 结构。**已核对的仓库事实**：135 个文件、约 11.9 MB、16 个 `test_*.py`、`.github/workflows/validate.yml`（CI 检查结构、版本一致性、链接与上游可用性）。这是**技能包与工具脚本**，不是训练代码，也没有权重。
- **权重**：无。仓库不含任何模型参数；所有科学计算调用外部软件（PyPulseq、KomaMRI、BART、SigPy、DIPY、FreeSurfer/FSL 等），后者保留各自的安装、访问与许可。
- **数据**：不随仓库发布。示例用 M4Raw Brain v1.6（CC BY 4.0）与 Stanford HARDI（PDDL 1.0）。
- **基准**：MRI Agent Bench 在**另一个仓库** `KeWang0622/MRIAgentBench`（Core v0.1.0 曾以 BlochBench 之名发布）。Core 的任务、数据、判分器、结果导出公开；Hard 材料、逐任务结果与轨迹保持私有，公开汇总无法复算它的聚类区间。
- **受评测快照**：`bd49b955`（2026-10-31）。这是复现的**唯一正确起点**；`main` 之后的提交（含 2026-11-12 的 #36）不属于受评测版本。
- **未验证的部分**：本站未 `npm i`、未装技能、未跑任何科学软件、未下载 M4Raw 或 HARDI。补充材料里注明「证据归档」保留了脚本、报告与哈希，但本地路径与私有运行笔记依赖需要适配、大型派生数组被省略，且**校验和一致不等于数值复现**。
- **审计顺序建议**：① 先读 `skills/mri-research/references/project-memory.md` 与 `tool-setup.md`，这两份决定「记忆怎么记」与「环境怎么验」；② 读 `paper/evidence/` 下的原始报告，核对表 S3/S4 的每个数；③ 再看 Core 任务目录里的 `task.example.json` 与判分器，理解「全部检查通过」到底检查什么；④ 最后才考虑重跑，注意 Hard 的 134 对无法复现。

> [!TIP]
> 若要借它的结构到我们自己的线路上，最小改动是**新增一个技能文件**而不是改 Agent：把「留出 k 空间残差」写成一个可判定的检查（返回残差 RMS + 空间分布 + 是否超过阈值），挂到 `mri-reconstruction` 的 `references/` 下。因为技能层与执行层解耦，加一个 `.md` 不需要改任何代码。

> [!WARNING]
> 有一处**检查本身出错**的记录：一个 Hard 实例的图像子检查接受了零填充重建（§4.3 与补充材料 C.3）。作者保留原始分数没有重算——这是诚实的处理，但也说明「检查本身要能被检查」。这正是我们做质检 Agent 时最该内建的一条。

## 6. 建议阅读顺序

1. **§1 第 2 段**：先看清它要解决的是什么——「重建可以在坐标轴错了的情况下成功运行」。这一句是全篇的动机。
2. **图 1 + §2.1**：接口是什么。注意底部两条回流（Revise / Retrieve + revalidate），以及图注那句「项目记忆的作用未被测量」。
3. **表 1 + §2.1.1**：技能的划分。读完后应该能说出「为什么重建与深度学习重建要分开」。
4. **§2.2 + 图 2**：记忆与贡献。195 / 256 那个反例是全文最具体的一次「经验如何抽象成规则」。
5. **§2.5 + 表 2 + 图 5**：评测协议。这是最可复用的部分，读完应该能自己写出配对设计。
6. **§3.1–3.2 + 图 3/4**：两个受监督示例。重点不是结果好坏，而是「检查分了几层」。
7. **补充材料 C.1–C.3**：执行条件、失败重跑、资源策略变化。这一节写得比很多正式论文都细。
8. **§4.3**：作者自己的六条硬伤。这一节的价值高于 §5 结论。

## 7. 前后关联

- **BCER Agent（调研 [B7]，未入库）**：长程 MRI 工作流的编译 + 产物绑定 + 有界局部回退。MRFoundry 是「知识层」，BCER 是「控制层」，两者互补而不重叠；论文自己在 §1 就把这条界线画出来了。
- **Dx-Rx（23）**：也是「工具 + 循环 + 报告」，但 Dx-Rx 的工具集固定、循环自己管版本回退。MRFoundry 不接管执行，所以没有版本栈；它把「回退」交给宿主，把「该检查什么」写进技能。
- **FactCheXcker（28）**：同样关心「测量能不能信」，但 FactCheXcker 用专用模块**重算**报告里的数值，MRFoundry 用**检查清单**约束 Agent 的产物。一个是重算，一个是约定——我们要做的质检 Agent 大概两者都要。
- **MedQ-Bench（26）**：评测 VLM 对 MRI 质量的判断。MRFoundry 的 Core 里也有图像子检查，但它评的是「任务产物对不对」，不是「模型对图像质量的判断准不准」。
- **SDUM（MRI 域 39）/ CineVN（61）**：这两篇是重建算法本身。MRFoundry 恰好是它们**外面**那一层——谁来决定「跑哪个重建、用什么掩膜、怎么判它对不对」。把 MRFoundry 的技能层接到 cine 重建上，缺的那块正是「重建出来的图像是否让下游测量失真」，而这不在它的技能集里。
- **与质检 Agent 的关系**：可直接借三件——① 技能的「何时使用 + 决策要点 + 来源」三件事结构；② 配对 + 同一套冻结检查 + 无 LLM 评委的评测协议；③ 「一条经验要写范围与重验条件」的记录格式。要越过的界有三条——证据全是图像域/文件域、没有 k 空间留出残差、Hard 不显著且任务作者自选。

## 8. 链接

- [arXiv 摘要页（v1）](https://arxiv.org/abs/2611.13289)
- [arXiv HTML 全文](https://arxiv.org/html/2611.13289v1)
- [原文 PDF（v1）](https://arxiv.org/pdf/2611.13289v1)
- [arXiv 源码包（LaTeX + 原始图）](https://arxiv.org/e-print/2611.13289)
- [作者代码仓库（MIT）](https://github.com/KeWang0622/MRFoundry)
- [MRI Agent Bench 公开任务](https://github.com/KeWang0622/MRIAgentBench)
- [交互式教程](https://kewang0622.github.io/slides/mrfoundry/)
- [中英全文精读](/pathology-atlas/learning/mrfoundry-story.html)

**证据说明**：会议归属未核实。arXiv v1 为 MRM 期刊双栏格式、18 页（含 6 页补充材料），截至 2026-12-09 未检索到录用证据或期刊 DOI，因此只标「arXiv 预印本」。arXiv 页面标注为永久非独占分发许可；代码仓库为 MIT。本文是研究阅读材料，不是临床使用说明，也不是「装了就能做科研」的背书——Hard 的区间跨零，这一点论文自己写在摘要的第二段。
