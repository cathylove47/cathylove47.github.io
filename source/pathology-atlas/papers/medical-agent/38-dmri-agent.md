# 38｜dMRI-Agent：用专家协议与分层 Planner-Executor 在 3D Slicer 里自动化计算弥散 MRI 工作流

**论文**：Wei Zhang, Chengjin Li, Guanlin Huang, Yui Lo, Ye Wu, Li Yin, Yuqian Chen, Fan Zhang. *dMRI-Agent: An LLM-Driven Intelligent Agent for Automating Computational Diffusion MRI Workflows.* arXiv:2612.22002v1（2026-12 提交，cs.AI / q-bio.NC；录用与正式发表未核实）。作者单位为电子科技大学（Fan Zhang 团队，SlicerDMRI / WhiteMatterAnalysis 核心作者）、百度智能云、南京理工大学、四川大学华西医院与天津大学。

**定位**：把复杂且易出错的计算弥散 MRI（dMRI）全流程——从 DICOM 转 BIDS、HCP 预处理、TBSS、纤维束追踪与束识别（WMA）到结构连接组——封装为「渐进披露的专家协议 + 全局 Planner / 阶段 Executor 分层协作 + 3D Slicer 插件」，同时在含隐蔽数据损坏的基准上与 Claude Code / Codex / Qwen Code 做同模型对照。

**精读核验**：依据 arXiv:2612.22002v1 HTML 全文（60k 字符）通读摘要、§1–§2.4、图 2–3 与表 1–2（2026-12-18）；并通过 GitHub API 只读核查官方仓库 `NeuroDMRI/dMRI-Agent`（MIT 协议，`pushed_at=2026-11-05`）。**未运行代码或 3D Slicer 插件**，下文所有误差与 Token 节省比例均为论文自报。

## 原文摘要

> Diffusion MRI (dMRI) is essential for characterizing white-matter connectivity and brain tissue microstructure, supporting a wide range of neuroscientific and clinical investigations. However, dMRI analysis involves complex computational workflows spanning data preprocessing, tissue modeling, connectivity analysis, and result interpretation, whose execution requires substantial domain expertise and coordination across heterogeneous software tools. Here, we introduce dMRI-Agent, a large language model (LLM)-driven intelligent agent system that automates dMRI processing and analysis through natural-language instructions. dMRI-Agent incorporates an expert-guided protocol design that integrates domain-specific knowledge and established analysis practices to guide and constrain agent decision-making. Further, dMRI-Agent adopts an adaptive Planner-Executor architecture that separates global workflow planning from stage-level execution, mitigating contextual burden and improving computational efficiency. Integrated into 3D Slicer, dMRI-Agent provides an accessible interface for user interaction, data management, and result visualization, leveraging an established neuroimaging platform and its broader user and developer ecosystem. Evaluations across heterogeneous datasets and benchmark dMRI workflows demonstrate that dMRI-Agent reproduces manually generated reference outputs while incurring substantially lower computational costs than representative general-purpose agents. Together, these findings establish the potential of intelligent agents to enable reliable, efficient, and extensible automation of complex dMRI analysis, lowering the barrier to conducting reproducible neuroimaging research. Code and usage instructions are available at https://github.com/NeuroDMRI/dMRI-Agent.

*来源：arXiv:2612.22002v1 HTML 正文摘要，逐字原文，未改写、未压缩。*

## 中文摘要

> 弥散磁共振成像（dMRI）对于刻画白质连接性与脑组织微结构至关重要，支撑着广泛的神经科学与临床研究。然而，dMRI 分析涵盖数据预处理、组织建模、连接性分析与结果解释等复杂计算工作流，其执行需要深厚的领域专业知识以及对异构软件工具的协调。本文提出 dMRI-Agent：一个由大语言模型（LLM）驱动的智能体系统，可通过自然语言指令自动化 dMRI 处理与分析。dMRI-Agent 引入专家引导的协议设计，把领域知识与成熟分析规范融入其中，用于指导并约束智能体决策；同时采用自适应 Planner–Executor 架构，将全局工作流规划与阶段级执行分离，减轻上下文负担并提升计算效率。系统集成于 3D Slicer 中，借助成熟神经影像平台及其广泛的用户与开发者生态，提供易用的交互、数据管理与结果可视化界面。在多源异构数据集与基准 dMRI 工作流上的评测表明，dMRI-Agent 能够复现人工生成的参考结果，且计算成本显著低于代表性通用智能体。这些结果表明智能体有望实现复杂 dMRI 分析的可靠、高效、可扩展自动化，降低可复现神经影像研究的门槛。代码与使用说明公开于 https://github.com/NeuroDMRI/dMRI-Agent。

*译文：对应上方英文摘要逐句对译，未增删核心内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | dMRI 刻画白质连接与微结构，支撑神经科学与临床研究
现有做法 | 预处理、组织建模、纤维追踪与连接组分析依赖多套软件工具
关键缺口 | 长程工作流需深厚领域知识，通用编码 Agent 上下文膨胀且易出错
另一矛盾 | 截断文件、梯度表错位等隐蔽数据损坏难以被基本检查发现
本文切口 | 用渐进披露专家协议和 Planner–Executor 分层架构约束并编排流程
```

**图意说明**：这条链先说明 dMRI 工作流的多工具与长链路负担，再指出通用 Agent 的上下文和容错缺口，最后引出专家协议加分层执行。

### 论文框架图

```pipeline
输入数据 | 用户在 3D Slicer 输入的自然语言请求与 dMRI 数据目录
渐进协议披露 | 先看工作流索引，再按需展开阶段协议与质检规则
全局规划 | Planner 将长程任务拆为阶段计划并追踪被试与会话
阶段执行与质检 | Executor 在独立上下文调用 FSL、SlicerDMRI 与 WMA 等工具
异常隔离 | 记录损坏病例并让其余有效被试继续完成流水线
输出结果 | 白质束、FA 骨架与连接矩阵及结构化质检摘要
```

**图意说明**：流程先按需披露协议并做全局规划，再由阶段执行器在干净上下文中运行工具和质检，异常被隔离后继续交付结果与可视化。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**与通用 Coding Agent 直接硬扛长程 dMRI 脚本不同，dMRI-Agent 用「渐进披露的专家协议」约束方法边界，再用「全局 Planner + 阶段 Executor」拆掉上下文膨胀，在 5 类真实 dMRI 流水线上几乎零误差复现人工金标准，同时把总 Token 消耗压低 77.8%–88.5%。**

三个亮点：

1. **5 大经典 dMRI 流水线近乎 100% 复现人工参考**：涵盖 DICOM→BIDS、HCP 预处理、TBSS、纤维束追踪与束识别（WMA）、结构连接组构建；除 FSL `eddy` 随机体素采样带来的极微小差异（DWI NRMSE $= 0.0019$、Pearson $r = 0.999996$、脑掩膜 Dice $= 0.9939$）外，其余四项任务的关键数值误差均为 $0$、Dice/相关性均为 $1.000$〔论文 §2.1、表 1〕。
2. **引入「隐蔽异常」基准（Hidden Abnormalities）**：不只是测顺风局——基准里故意埋了损坏的 DICOM 导出、被截断的 DWI 文件（文件存在但内容残缺）、以及能过基本 shape 检查但会毁掉微结构分析的**梯度表（bvec）排序错位**，检验 Agent 能否做阶段质检并跳过坏例继续处理有效被试〔论文 §2.3〕。
3. **同模型对照通用 Coding Agent 大幅省成本**：在完全匹配的底层模型（Claude Sonnet 4.6 vs Claude Code、GPT-5.4 vs Codex、Qwen 3.6 Plus vs Qwen Code，另加 DeepSeek v3.2 配置）和相同协议下，总 Token 消耗降低 **77.8%–88.5%**，成本归一化消耗指数降低 **59.4%–77.1%**〔论文 §2.4、图 2–3〕。

**推荐理由**：这是 2026 年 12 月刚出炉、且**开源（MIT）并集成到 3D Slicer** 的 MRI 领域专用 Agent。它把 [30｜MRFoundry](/pathology-atlas/?domain=medical-agent&paper=30-mrfoundry) 的「领域技能/协议」思路和 [33｜BCER](/pathology-atlas/?domain=medical-agent&paper=33-bcer) 的「长程阶段解耦与异常容错」思路落到了具体的神经影像生态（FSL / SlicerDMRI / WMA / BIDS）里。

## 2. 问题及研究位置

| 路线 | 代表 | 做法 | 局限 |
|---|---|---|---|
| 通用 Coding Agent | Claude Code、Codex、Qwen Code | 直接读长上下文并在单一会话跑完多阶段脚本 | 长链路下上下文迅速膨胀，Token 成本高，易受历史杂讯干扰 |
| MRI 知识技能包 | [30｜MRFoundry](/pathology-atlas/?domain=medical-agent&paper=30-mrfoundry) | 提供 Markdown 技能与项目记忆，由外部宿主执行 | 不提供内置分层执行器与可视化 GUI |
| 通用神经影像工具编排 | [29｜Brain MRI Agents](/pathology-atlas/?domain=medical-agent&paper=29-brain-mri-agents) | 免训练 LLM 编排 24 个脑 MRI 工具 | 侧重单病例读片/分析，不覆盖批处理 BIDS/HCP/TBSS/连接组与隐蔽损坏检测 |
| **dMRI-Agent** | 本文（UESTC Fan Zhang 组，MIT） | 渐进披露专家协议 + Planner–Executor 分层架构 + 3D Slicer 插件 | 需预先编写并维护协议文档、脚本模板与质检工具，把部分推理复杂度前移到工程准备 |

## 3. 核心方法和数据流

核心转换：把「单会话里一次性塞满所有文档和上百条命令输出」的扁平 Agent，改成**按需分层披露协议（progressive disclosure）+ 全局 Planner 与阶段 Executor 隔离上下文**的流水线系统。

```pipeline
自然语言请求 | 用户在 3D Slicer 界面输入目标 dMRI 任务与数据目录
渐进协议披露 | Agent 先看简洁工作流索引，再按任务需要主动展开对应阶段的专家协议（目标、工具选择、输入输出、质检与异常处理），避免 RAG 碎片错配
全局规划（Planner） | Planner 将长程 dMRI 流水线拆解为阶段计划（如转换→预处理→拟合→追踪→连接组）并追踪被试/会话单元
阶段执行与质检（Executor） | Executor 在独立干净的局部上下文中调用 FSL/SlicerDMRI/WMA 等工具与模板脚本，执行阶段完整性校验（如 bvec 排序、截断文件检测）
异常隔离与续跑 | 遇到损坏 DICOM 或梯度表错位时记录并报告异常被试，保持其余有效被试继续完成流水线
可视化交付 | 将最终白质束、FA 骨架与连接矩阵直接加载进 3D Slicer 视图并输出结构化质检摘要
```

> [!TIP]
> 作者专门讨论了**协议颗粒度的平衡**：把中间文件名和每个小步骤写得过死，反而会让 LLM 稍有偏差就卡壳崩溃；好的协议只钉死「处理目标、预期产物、质检判据与异常处理原则」，再辅以经过测试的 wrapper 脚本与检查工具。

> [!WARNING]
> **工程前移成本**：论文 Discussion 坦承，渐进披露协议、封装脚本与质检小工具大幅降低了运行时 Token 消耗与出错率，但需要领域专家投入前期开发与维护成本——本质上是把一部分「运行时推理负担」转移成了「事前协议工程」。

## 4. 论文证据与实验范围

**1. 五大工作流复现精度（表 1）**：

| 任务 | 数据来源 / 场景 | 与人工参考一致性 |
|---|---|---|
| Task 1：DICOM → BIDS 组织 | Qilu ASD（10 例，含 2 例损坏导出） | 文件组织 F1 $= 1.000$，NIfTI NRMSE $= 0$，bval MAE $= 0\text{ s/mm}^2$，bvec 角度误差 $= 0^\circ$；正确识别损坏序列 |
| Task 2：HCP 预处理 | HCP 原始 dMRI（含 1 例截断文件） | DWI NRMSE $= 0.0019$，Pearson $r = 0.999996$，脑掩膜 Dice $= 0.9939$，`aparc+aseg` Dice $= 1.000$ |
| Task 3：TBSS 白质组分析 | Qilu ASD（6 HC + 6 ASD，含 1 例梯度表错位） | 骨架化 FA NRMSE $= 0$，$r = 1.000$，骨架掩膜 Dice $= 1.000$ |
| Task 4：纤维束追踪与束识别（WMA） | SMU MDD（6 例，含 1 例梯度表错位） | 白质束 Dice $= 1.000$，纤维条数差 $= 0$ |
| Task 5：结构连接组构建 | Huaxi MDD（5 被试含 1 双会话 = 6 单元） | 纤维数与平均长度矩阵 NRMSE $= 0$、$r = 1.000$，节点表匹配率 $100\%$ |

**2. 同模型对比通用 Coding Agent（图 2–3）**：
- 对照组：Claude Sonnet 4.6（vs Claude Code）、GPT-5.4（vs Codex）、Qwen 3.6 Plus（vs Qwen Code），外加 DeepSeek v3.2 配置。
- 所有组合均完成 5 项基准任务；三组同模型对照中，dMRI-Agent 使总 Token 消耗下降 **77.8%–88.5%**，成本归一化消耗指数下降 **59.4%–77.1%**，在链路最长的 WMA 与连接组任务上省得最多。

## 5. 复现与审计重点

1. **官方仓库核查（2026-12-18）**：`https://github.com/NeuroDMRI/dMRI-Agent`（MIT 协议，3 stars，`pushed_at=2026-11-05`），包含 3D Slicer 插件与示例协议。
2. **审计重点**：看仓库中「渐进披露协议」的目录组织方式，以及检测截断 NIfTI 与 `bvec` 排序异常的具体质检脚本——这两类检查对做 MRI 质检 Agent 极有参考价值。
3. **评测规模提醒**：基准每项任务为 5–12 例精选病例（为控制多模型重复跑实验的时间成本），临床大规模队列下的长尾异常覆盖仍待进一步验证。

## 6. 建议阅读顺序

1. 读摘要与 §2.3（隐蔽异常基准设计），理解为什么只查「文件是否存在」远远不够。
2. 看 §2.1 与 §2.4（表 1 与图 2–3），重点关注同模型对比下的 Token 降幅来源。
3. 结合 GitHub 仓库 `NeuroDMRI/dMRI-Agent` 里的协议模板与 Planner–Executor 代码，对照 Discussion 关于「协议约束力度」的经验总结。

## 7. 前后关联

- **知识协议同源**：与 [30｜MRFoundry](/pathology-atlas/?domain=medical-agent&paper=30-mrfoundry) 一样强调把 MRI 隐性约定写成结构化文本技能，但 dMRI-Agent 更进一步给出了内置 Planner–Executor 与 3D Slicer 交互闭环。
- **执行可靠性对照**：可与 [33｜BCER](/pathology-atlas/?domain=medical-agent&paper=33-bcer) 的工作流图编译 + 局部回退对照阅读。
- **上游 dMRI 物理重建**：[76｜FINDER](/pathology-atlas/?domain=mri&paper=76-finder-mri) 解决高加速 dMRI 采集端的 EPI 几何畸变与欠采样，而 dMRI-Agent 自动化了重建后的下游白质微结构与连接组流水线。

## 8. 链接

- [arXiv 论文](https://arxiv.org/abs/2612.22002)
- [arXiv HTML 全文](https://arxiv.org/html/2612.22002v1)
- [官方代码（NeuroDMRI，MIT）](https://github.com/NeuroDMRI/dMRI-Agent)
