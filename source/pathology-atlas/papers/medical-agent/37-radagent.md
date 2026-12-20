# 37｜RadAgent：用诊断检查表、10 个 MCP 工具与 GRPO 把三维放射读片变成可审计轨迹

**论文**：Mélanie Roschewitz, Kenneth Styppa, Yitian Tao, Jiwoong Sohn, Jean-Benoit Delbrouck, Benjamin Gundersen, Nicolas Deperrois, Christian Bluethgen, Julia E. Vogt, Bjoern Menze, Farhad Nooralahzadeh, Michael Krauthammer, Michael Moor. *RadAgent: A tool-using AI agent for stepwise interpretation of chest computed tomography.* arXiv:2604.15231v2（2026-04-16 提交 v1，2026-06-01 修订 v2，录用状态未核实）。作者单位为 **ETH Zurich**（D-BSSE、ETH AI Center、计算机系，Michael Moor / Julia Vogt 组）、**Stanford University**（AIMI 中心与放射科，Jean-Benoit Delbrouck 等）与 **University of Zurich**（Bjoern Menze / Michael Krauthammer 组）。

**定位**：针对三维放射体数据（论文以胸部 CT 验证，架构直接面向 3D 断层影像）的 RL 训练工具型 Agent：先用 3D VLM 出初稿，再沿临床 9 类检查表逐步调用 10 个 MCP 视觉/VLM 工具核验并维护持久草稿本（scratchpad），最后汇总成可逐条溯源的报告。

**精读核验**：依据 arXiv:2604.15231v2 HTML 全文通读摘要、图 1、Results 与 Methods（2026-12-18）；并通过 GitHub API 只读核查官方仓库 `eth-medical-ai-lab/rad-agent`（60 stars，`pushed_at=2026-06-03`，无根目录 LICENSE 字段）。**未下载权重、未运行代码**，下文指标均为论文自报。

## 原文摘要

> Vision-language models (VLM) have markedly advanced AI-driven interpretation and reporting of complex medical imaging, such as computed tomography (CT). Yet, existing methods largely relegate clinicians to passive observers of final outputs, offering no interpretable reasoning trace for them to inspect, validate, or refine. To address this, we introduce RadAgent, a tool-using AI agent that generates CT reports through a stepwise and interpretable process. Each resulting report is accompanied by a fully inspectable trace of intermediate decisions and tool interactions, allowing clinicians to examine how the reported findings are derived. In our experiments, we observe that RadAgent improves chest CT report generation over its 3D VLM counterpart, CT-Chat, across three dimensions. Clinical accuracy improves by 5.8 points (35.4% relative) in macro-F1 and 5.1 points (18.6% relative) in micro-F1. Robustness under adversarial conditions improves by 24.7 points (41.9% relative). Furthermore, RadAgent achieves 37.0% in faithfulness, a new capability entirely absent in its 3D VLM counterpart. By structuring the interpretation of chest CT as an explicit, tool-augmented and iterative reasoning trace, RadAgent brings us closer toward transparent and reliable AI for radiology.

*来源：arXiv:2604.15231v2 摘要，逐字原文，未改写、未压缩。*

## 中文摘要

> 视觉语言模型（VLM）显著推动了 AI 驱动的复杂医学影像（如计算机断层扫描 CT）解译与报告生成。然而，现有方法大多让临床医生只能被动查看最终输出，没有可解释的推理轨迹供其检查、验证或修正。为此，我们提出 RadAgent：一个通过逐步且可解释的过程生成 CT 报告的工具调用型 AI 智能体。每份生成的报告都附带完整可审的中间决策与工具交互轨迹，让临床医生能够检查各项所见是如何推导出来的。在实验中，RadAgent 相比其 3D VLM 对照模型 CT-Chat 在三个维度上全面提升胸部 CT 报告生成：临床准确度上 macro-F1 提升 5.8 个百分点（相对提升 35.4%）、micro-F1 提升 5.1 个百分点（相对提升 18.6%）；对抗条件下的鲁棒性提升 24.7 个百分点（相对提升 41.9%）；此外 RadAgent 达到了 37.0% 的忠实度（faithfulness），这是其 3D VLM 对照完全不具备的新能力。通过将胸部 CT 解译组织为显式、工具增强且迭代的推理轨迹，RadAgent 让我们更接近透明、可靠的放射学 AI。

*译文：对应上方英文摘要逐句对译，未增删核心数字。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 视觉语言模型已可用于 CT 等复杂医学影像的报告生成
现有做法 | 端到端 3D VLM 直接输出整段报告，医生只能被动查看最终结果；免训练工具智能体依赖提示规划，停止时机未优化
关键缺口 | 缺少可检查、可验证、可修正的中间推理轨迹，报告难以溯源且对抗条件下脆弱
本文入口 | 用 3D VLM 出初稿，再由 GRPO 训练的 14B 编排策略按临床检查表调用 MCP 工具取证
```

**图意说明**：这条链说明单纯让 3D VLM 直出报告为何不可审计，RadAgent 用「初稿 + 检查表复核 + 工具取证」补上中间推理轨迹。

### 论文框架图

```pipeline
输入 | 三维胸部 CT 体数据与临床查询
初稿生成 | 先用 3D VLM（CT-Chat）生成初步报告草稿
检查表规划 | 14B 语言策略沿 9 类临床检查表决定下一项待核验问题
工具取证 | 通过 MCP 调用 10 个分割、分类、调窗、切片抽取与 2D/3D VQA 工具
草稿本汇总 | 将工具输出写入持久草稿本并绑定证据，最终生成报告与完整可审计轨迹
策略训练 | 用临床准确度、轨迹规范与忠实度组成的复合奖励，以 GRPO 优化编排策略
```

**图意说明**：3D VLM 先给出底稿，GRPO 训练的策略沿检查表反复调用工具并把证据记入草稿本，最终报告与每一步工具证据保持可追溯。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**不把 3D 放射读片当成「看一眼体数据直接吐一段字」的黑箱，而是用 GRPO 训练一个 14B 编排策略，让它按 9 类临床检查表反复调用 10 个 MCP 工具（分割、分类、调窗、切片抽取、2D/3D VQA）并把证据记进草稿本，再汇总出可审计报告。**

三条最值得关注的结论：

1. **临床准确度与可审计性同步提升**：在 CT-RATE 与外部 RadChestCT 评测（18 种常见病理）上，RadAgent 比其内部也作为初稿工具使用的 3D VLM（CT-Chat）在 macro-F1 上高 **+5.8 分（+35.4% 相对）**，micro-F1 高 **+5.1 分（+18.6% 相对）**〔论文摘要与 Results〕。
2. **对抗鲁棒性暴涨 + 忠实度从 0 到 37.0%**：在对抗干扰条件下鲁棒性比 CT-Chat 高 **+24.7 分（+41.9% 相对）**，并实现了 **37.0% 的 trace faithfulness**——临床医生可以直接核对报告里的每句发现到底对应哪次工具输出〔论文摘要〕。
3. **工程范式干净且易迁移到 3D MRI**：全部 10 个影像工具通过 **Model Context Protocol (MCP)** 暴露，编排器是单一 14B 语言策略模型 + 复合奖励 GRPO 训练；只要把后端工具替换成 MRI 分割/序列选择/定量工具，这套架构几乎可以原样迁移到 3D 脑/心脏 MRI 读片与质检。

**推荐理由**：ETH Zurich（Michael Moor / Bjoern Menze）+ Stanford AIMI（Jean-Benoit Delbrouck）的强强联手之作，且官方代码已开源（60 stars）。它和站内 [28｜FactCheXcker](/pathology-atlas/?domain=medical-agent&paper=28-factchexcker)、[23｜Dx-Rx](/pathology-atlas/?domain=medical-agent&paper=23-dx-rx) 共同构成了「把放射 AI 从黑箱 VLM 推向可审计工具 Agent」的核心脉络。

## 2. 问题及研究位置

| 路线 | 代表 | 做法 | 缺口 |
|---|---|---|---|
| 端到端 3D VLM | CT-Chat、M3D 等 | 3D 编码器直接生成整段报告 | 无法溯源、易幻觉、对抗脆弱，医生无法核验中间步骤 |
| 免训练多工具 Agent | [02｜MedRAX](/pathology-atlas/?domain=medical-agent&paper=02-medrax)、[29｜Brain MRI Agents](/pathology-atlas/?domain=medical-agent&paper=29-brain-mri-agents) | 靠提示词让通用闭源/开源 LLM 调影像工具 | 工具规划与停止时机未经针对性优化，易冗余调用或漏检 |
| 局部测量纠错 | [28｜FactCheXcker](/pathology-atlas/?domain=medical-agent&paper=28-factchexcker) | 只对报告里的定量测量项写代码重测 | 覆盖面局限于数值型测量，不覆盖系统性读片清单 |
| **RadAgent** | 本文（ETH + Stanford） | 3D VLM 初稿 + 9 类临床检查表 + 10 个 MCP 工具 + 持久草稿本 + GRPO 14B 策略训练 | 目前实验只在胸部 CT（CT-RATE / RadChestCT）验证，未直接跑 3D MRI；37.0% 忠实度仍有提升空间 |

## 3. 核心方法和数据流

核心转换：把 3D 放射报告生成拆成「**先由 3D VLM 出初稿 → 再由 RL 训练的编排 Agent 沿着 9 类临床检查表逐项调 MCP 工具取证与纠偏 → 最后只基于草稿本证据汇总报告**」。

```pipeline
初稿生成 | 给定 3D CT 体数据与查询，先调用开源 3D VLM（CT-Chat）生成初步报告草稿
检查表规划 | 14B 语言编排策略按 9 类临床检查表（如肺实质结节/肿块/局灶与弥漫性病变等）决定下一个要核验的问题
MCP 工具调用 | 通过 MCP 服务器从 10 个开源 3D/2D 工具中择一执行：器官分割、分类器、CT 调窗、2D 切片抽取、2D/3D VQA 等
草稿本更新 | 将工具输出写入持久 scratchpad，显式绑定「初步所见 ↔ 对应工具证据」，发现遗漏或矛盾时继续追查
终稿汇总 | 检查表关键项覆盖完毕后，综合草稿本里的全部证据产出最终临床报告与完整可审计轨迹
GRPO 策略训练 | 用包含临床准确度、轨迹规范与忠实度的复合奖励，通过 GRPO 优化 14B 编排策略
```

> [!TIP]
> 注意「初稿 + 检查表复核」与纯 ReAct 的差别：如果让 Agent 从零开始看 3D 体数据，往往第一步就迷路；先让 CT-Chat 给一份底稿，再让 GRPO 训出来的 Agent 扮演「主治医师逐条复核底稿」的角色，能用可控步数把漏诊和幻觉拉回来。

> [!WARNING]
> **模态迁移边界**：论文全部训练与评测都基于胸部 CT（CT-RATE 与 RadChestCT 的 18 类病理标签，经自定义文本分类器抽取计算 F1）。若迁移到多序列 MRI（如心脏 cine 或脑部 T1/T2/FLAIR/DWI），除替换 MCP 工具外，还需要重新设计多对比度检查表与不依赖单一文本分类器的物理/定量核验信号。

## 4. 论文证据与实验范围

- **数据集**：内部训练/验证/测试用 **CT-RATE**；外部泛化验证用 **RadChestCT**（原含 82 类异常标签，评测对齐到 CT-RATE 的 18 种常见病理，复用统一文本分类器计算 macro/micro-F1）〔论文 Datasets and evaluation〕。
- **核心对比（相对内部 3D VLM 基线 CT-Chat）**：
  - 临床准确度：**macro-F1 +5.8 个百分点（+35.4% 相对）**，**micro-F1 +5.1 个百分点（+18.6% 相对）**；
  - 对抗鲁棒性：**+24.7 个百分点（+41.9% 相对）**；
  - 轨迹忠实度（faithfulness）：**37.0%**（端到端 3D VLM 不具备此项可审计能力）〔论文摘要〕。

## 5. 复现与审计重点

1. **代码仓库核查（2026-12-18）**：官方仓库 `https://github.com/eth-medical-ai-lab/rad-agent` 公开可访问（60 stars，`pushed_at=2026-06-03`），项目页 `https://rad-agent.github.io/`；注意 GitHub API 显示 `license: null`，二次分发前需核对仓库内授权说明。
2. **最值得借的工程模块**：① 全部 3D 视觉工具的 **MCP 封装接口**；② 9 类临床检查表与 scratchpad 提示模板；③ GRPO 复合奖励里对 faithfulness 与工具调用成本的权衡写法。
3. **算力与数据前提**：14B 策略模型的 GRPO 训练 + 10 个并发 3D 工具推理对显存和吞吐要求较高；复现时建议先跑推理轨迹与 MCP 工具链，再按需微调策略。

## 6. 建议阅读顺序

1. 读摘要与图 1（a/b/c），看清「初稿 → 检查表 + MCP 工具循环 → GRPO 复合奖励」全貌。
2. 精读 Results 中临床准确度、对抗鲁棒性与 faithfulness 评测定义。
3. 对照官方仓库 `eth-medical-ai-lab/rad-agent` 检查 10 个 MCP 工具的输入输出协议与奖励函数实现。

## 7. 前后关联

- **同谱系可审计放射 Agent**：与 [02｜MedRAX](/pathology-atlas/?domain=medical-agent&paper=02-medrax)（2D 胸片工具 Agent）、[28｜FactCheXcker](/pathology-atlas/?domain=medical-agent&paper=28-factchexcker)（测量幻觉纠错）和 [29｜Brain MRI Agents](/pathology-atlas/?domain=medical-agent&paper=29-brain-mri-agents)（免训练 24 工具脑 MRI 编排）构成从免训练到 RL 训练的演进链。
- **反事实与幻觉核验**：可与 [34｜Möbius（CounterVHD）](/pathology-atlas/?domain=medical-agent&paper=34-mobius) 和 [32｜Radiology-Safeguards](/pathology-atlas/?domain=medical-agent&paper=32-radiology-safeguards) 的后置安全闸门对照阅读。

## 8. 链接

- [arXiv 论文（v2）](https://arxiv.org/abs/2604.15231)
- [arXiv HTML 全文](https://arxiv.org/html/2604.15231v2)
- [官方代码（ETH Medical AI Lab）](https://github.com/eth-medical-ai-lab/rad-agent)
- [项目主页](https://rad-agent.github.io/)
