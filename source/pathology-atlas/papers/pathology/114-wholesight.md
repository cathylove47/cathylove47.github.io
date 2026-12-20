# 114｜WholeSight：把千兆像素 WSI 变成交互训练环境，用在线 RL 联合学看片与推理

**论文**：Thinking with Whole Slide Images: Learning to Reason through Interactive Exploration  
**作者**：Jiuhan Zhou、Yanyan Huang、Peixiang Huang、Yongbing Zhang、Liang Wan、Lequan Yu  
**发表**：arXiv:2612.24837（2026-12-15，录用状态未确认）  
**定位**：最新一代端到端交互式 WSI Agent。打破“独立导航器”或“预先规划路径”的割裂，用双层空间接地接口（问题引导区域搜索 + 观察条件高倍局部检查）把 WSI 变为交互环境，让**单一多模态 Agent 通过 SFT + 在线强化学习**在无人工区域标注下联合学会取证与推理。  
**核验**：2026-12-19 核对 arXiv 官方 API 元数据与 GitHub 仓库存在（`HCOOH46/WholeSight`，创建与最近推送 2026-12-16）；基于摘要与仓库元信息整理，未读全文、未运行代码；数字为作者自报。

## 原文摘要

> Reasoning over gigapixel whole-slide images (WSIs) requires acquiring diagnostic evidence across spatial locations and magnifications, while using each observation to decide what to inspect next. Existing WSI multimodal systems rely largely on fixed slide representations, predefined inspection workflows, or separate navigation modules, leaving evidence acquisition outside the learned reasoning policy. We introduce WholeSight, a framework that turns gigapixel WSIs into interactive training environments, enabling a single multimodal agent to learn evidence acquisition and reasoning jointly. Its spatially grounded, two-level interface supports question-guided regional search and observation-conditioned local inspection at higher magnification. The same environment supports supervised fine-tuning on tool-use trajectories followed by online reinforcement learning through the agent's own interactions, using task feedback without manually annotated regions. Across 2,956 questions spanning ten evaluation settings, WholeSight achieves 54.13% overall accuracy, outperforming the strongest evaluated WSI system of comparable scale by 11.10 percentage points. Adaptive inspection outperforms advance-planned inspection by 6.06 points, and the learned policy improves over its original backbone across every evaluation, including slides from outside the TCGA training cohort.

*来源：arXiv:2612.24837v1 官方摘要，逐字未删改。*

## 中文摘要

> 对千兆像素全视野病理切片（WSI）进行推理，需要跨空间位置与倍率获取诊断证据，并利用每一步观察来决定下一步检查哪里。现有 WSI 多模态系统大多依赖固定切片表征、预定义检查流程或独立导航模块，使得证据采集停留在学到的推理策略之外。本文提出 WholeSight，将千兆像素 WSI 转化为交互式训练环境，使单一多模态智能体能够联合学习证据获取与推理。其空间接地的双层接口支持问题引导的区域搜索，以及基于当前观察的高倍局部细查。同一套环境支持先在工具调用轨迹上进行监督微调，再通过智能体自身交互开展在线强化学习，全程只需任务级反馈而无需人工标注区域。在覆盖 10 个评测设定的 2,956 道问题上，WholeSight 取得 54.13% 的总体准确率，比同规模最强已评测 WSI 系统高出 11.10 个百分点；自适应动态看片比预先规划看片高出 6.06 个百分点，且学到的策略在全部评测（含 TCGA 训练队列之外的外部切片）上均优于原骨干模型。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
WSI 推理现状 | 千兆像素切片推理需跨位置、跨倍率取证，再据观察决定下一步看哪里
现有系统 | 多数依赖固定切片表征、预定义检查流程或独立导航模块
关键缺口 | 证据采集游离在学到的推理策略之外，看片与推理割裂
核心矛盾 | 预先规划路径缺乏观察闭环反馈，难以根据所见动态调整
本文切口 | 把 WSI 变成交互式训练环境，用单一多模态 Agent 联合学取证与推理
```

**图意说明**：这条链先指出 WSI 推理本身需要边走边看，再对比现有系统的开环做法，说明把证据采集留在策略之外是关键缺口，由此引出交互式训练环境这一本文切口。

### 论文框架图

```pipeline
输入 | 问题与千兆像素 WSI 构成的交互环境
双层接口 | 问题引导的区域搜索 + 基于当前观察的高倍局部细查
阶段一：监督微调 | 在工具调用轨迹上做 SFT，让 Agent 学会基本看片与推理
阶段二：在线强化学习 | Agent 在自身交互中用任务级反馈继续优化策略
输出 | 无需人工区域标注即可完成证据获取与推理的 WSI Agent
```

**图意说明**：框架按 Agent 与环境交互的顺序展开：先由双层接口决定看哪里，再经 SFT 与在线强化学习两阶段把看片和推理联合起来，全程只用任务级反馈。

## 为什么这篇是当前 WSI Agent 最关键的新标杆

1. **直接定量打穿了 `CPathAgent` 的开环弱点**：摘要给出极硬的消融证据——**自适应动态看片（adaptive inspection）比预先规划看片（advance-planned inspection）高出 6.06 个百分点**，把“为什么必须真闭环”直接量化坐实。
2. **也直接回应了同组前作 [AdaptivePath](104-adaptivepath.md) 的解耦局限**：不再用“与问题无关的独立 Navigator”，而是用**问题引导的区域搜索 + 观察条件的高倍局部细查**，让单一多模态 Agent 通过**在线 RL（仅靠任务级反馈，不需要人工框标注）**联合学“往哪看”和“怎么推”。
3. **2026-12 刚刚发布且开源**：仓库 `HCOOH46/WholeSight` 刚放出（2026-12-16），非常适合第一时间拿来拆代码、对标基线。

## 值得思考的新切入点

- **从“纯放大看图”扩展到“定量 + 质控工具箱”**：WholeSight 的双层接口聚焦在区域搜索与高倍放大，如果把 `CellViT` 核计数工具、伪影/模糊 QC 拦截器接入同一交互环境，并加入 `CleanSlide` 风格的反事实证据忠实度奖励，会是非常扎实的新一代工作。

## 链接

- 论文：<https://arxiv.org/abs/2612.24837>
- 代码：<https://github.com/HCOOH46/WholeSight>
