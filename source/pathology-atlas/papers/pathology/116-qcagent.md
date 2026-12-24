# 116｜QCAgent：按清单反复查漏补缺的零训练 WSI 报告生成 Agent

**论文**：QCAgent: An agentic framework for quality-controllable pathology report generation from whole slide image  
**作者**：Rundong Wang、Wei Ba、Ying Zhou、Yingtai Li、Bowen Liu、Baizhi Wang、Yuhao Wang、Zhidong Yang、Kun Zhang、Rui Yan、S. Kevin Zhou  
**发表**：MICCAI 2026（[官方开放获取页](https://papers.miccai.org/miccai-2026/0838-Paper1286.html)；arXiv:2603.01647v1，2026-03-02 首发）  
**定位**：零训练（training-free）的 WSI 报告质控 Agent。用清单驱动“审核缺项 → CONCH 文本检索补证据 → Patho-R1 重新看 patch → 修订报告”的闭环，最多迭代 3 轮。  
**核验**：2026-12-24 核对 arXiv HTML 全文、MICCAI 2026 官方页（含审稿意见与作者答复）与 GitHub 仓库（`cs-w0r1d/qcagent`，MIT 许可）；未运行代码。

## 原文摘要

> Recent methods for pathology report generation from whole-slide image (WSI) are capable of producing slide-level diagnostic descriptions but fail to ground fine-grained statements in localized visual evidence. Furthermore, they lack control over which diagnostic details to include and how to verify them. Inspired by emerging agentic analysis paradigms and the diagnostic workflow of pathologists, who selectively examine multiple fields of view, we propose QCAgent, an agentic framework for quality-controllable WSI report generation. The core innovations of this framework are as follows: (i) it incorporates a customized critique mechanism guided by a user-defined checklist specifying required diagnostic details and constraints; (ii) it re-identifies informative regions in the WSI based on the critique feedback and text-patch semantic retrieval, a process that iteratively enriches and reconciles the report. Experiments demonstrate that by making report requirements explicitly prompt-defined, constraint-aware, and verifiable through evidence-grounded refinement, QCAgent enables controllable generation of clinically meaningful and high-coverage pathology reports from WSI.

*来源：arXiv:2603.01647v1 官方摘要，逐字未删改。*

## 中文摘要

现有 WSI 报告生成方法能写出切片级诊断描述，但细粒度陈述没有落到局部视觉证据上，也不能控制要写哪些诊断细节、更没法逐项核验。QCAgent 借用病理医生反复切换视野的检查方式：先让现成基础模型写一份初稿，再按用户给定的清单做结构化审核，找出缺失字段，把它们转成检索问题；用 CONCH 在切片里找相关 patch，交给 Patho-R1 重新描述，再把新证据写回报告。这个“审核—取证据—修订”的循环最多跑 3 轮，遇到图像无法支持的内容就标成需要更多信息。整个过程不训练任何模型。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | WSI 报告生成模型已经能生成切片级诊断描述
现有做法 | 大多一次性生成报告，细粒度陈述难以对应到局部视觉证据
关键缺口 | 无法控制要包含哪些诊断细节，也没有逐项核验和补证据的机制
核心矛盾 | 报告既要完整、可核查、少幻觉，但单次解码既不知道缺什么，也不会自己回去找证据
本文切口 | 用用户清单驱动审核、CONCH 检索和 Patho-R1 重看 patch，形成可迭代的质控闭环
```

**图意说明**：这条链把问题定位在“缺证据 grounding 和缺少可控性”。QCAgent 的卖点不是训练新模型，而是把“查漏—补证—改写”写成可循环的流程。

### 论文框架图

```pipeline
输入 | WSI、CONCH patch 特征、PRISM 初稿、用户定义的质量清单
初稿 | PRISM 写全片初稿；Tool-1 聚类选代表 patch；Patho-R1 写 patch 描述，Agent 融合成初始报告
审核 | 核心 Agent 对照清单检查上一轮报告，输出缺失字段和形态学检索问题
检索 | Tool-2 用 CONCH 文本编码检索 top-3 相似 patch，并排除前面已取过的 patch
重看 | 新 patch 交给 Patho-R1 重新描述，补充证据 $\mathcal{E}_t$
修订 | Agent 按“补充证据优先于初稿”的规则改写报告，回到审核，最多 3 轮
输出 | 通过清单或迭代用完后的报告；图像无法支持的字段记为 need_more_info
```

**图意说明**：上半轮先做全片初稿和聚类 patch 证据，下半轮是按清单反复审核、检索、重看和修订。循环的终止条件有三条：满足清单、剩余缺项都不能靠图像解决、达到最大轮数。

## 方法怎么做

- **全程免训练**：PRISM 写全片初稿，CONCH 编码 patch 特征和文本查询，Patho-R1 写 patch 描述，Qwen3-VL-30B-A3B-Thinking 当核心 Agent；论文没有训练或微调这些模型（Sec. 3.1、Conclusion）。
- **初始轮**：PRISM 先给全片报告；Tool-1 在 patch 特征空间聚类，从每个簇均匀采样组成代表性 patch 集合；Patho-R1 分批写 patch 级描述；Agent 把全片初稿和局部证据融合成初始报告（Sec. 2）。
- **质控轮**：Agent 每轮输出三样东西：缺失关键字段 $\mathcal{M}_t$、形态学检索问题 $\mathcal{Q}_t$、修订草稿。检索问题遵循“缺什么就取什么”，例如缺脉管侵犯（LVI）就生成“胃腺癌中 LVI 的组织病理学证据”这类查询（Sec. 2）。
- **三条硬规则**：NO-FABRICATION（不能编临床信息，无法核实就省略并标 need_more_info）、EVIDENCE PRIORITY（补充证据 > 数据集上下文 > WSI 报告）、FIELD CLASSIFICATION（缺失字段分成 image_related 和 admin_required）（Sec. 2）。
- **检索细节**：Tool-2 在 CONCH 嵌入空间用 FAISS 做内积检索，每轮每个查询取 top-$K=3$ 个 patch，排除之前取过的，再裁回原 WSI 的高分辨率 patch 交给 Patho-R1（Sec. 2、3.1）。
- **终止条件**：报告满足全部清单；或剩余缺项都无法由图像证据解决；或达到最大轮数 $T=3$（Sec. 2、3.1）。

## 主要结果

| 数据集 | 样本数 | 方法 / 对照 | BLEU-1 | BLEU-4 | ROUGE-L | METEOR | Field Recall | BERTScore |
|---|---|---|---|---|---|---|---|---|
| TCGA-STAD（英文） | 论文未说明 | PRISM（一轮初稿基线） | 0.0986 | 0.0319 | 0.0947 | 0.0985 | 0.3208 | 0.1245 |
| TCGA-STAD（英文） | 论文未说明 | QCAgent | 0.2857 | 0.0836 | 0.2784 | 0.4087 | 0.6335 | 0.2738 |
| 自建胃癌队列（中文） | 524 张 H&E WSI | PRISM（一轮初稿基线） | 0.0226 | 0.0083 | 0.0484 | 0.0333 | 0.1908 | -0.0831 |
| 自建胃癌队列（中文） | 524 张 H&E WSI | QCAgent | 0.0924 | 0.0186 | 0.2490 | 0.2307 | 0.4863 | 0.2370 |

数字照抄 Table 1。Field Recall 的定义是“生成报告成功覆盖的临床关键病理字段占全部关键字段的比例”，是覆盖率而不是准确率（Sec. 3.1）。

消融实验（Table 2，TCGA-STAD 随机抽取 100 张 WSI）：

| 配置 | 平均长度 | R1-Recall | R2-Recall | RL-Recall | BS-Recall | Field Recall |
|---|---|---|---|---|---|---|
| Full（QCAgent） | 130 | 0.5706 | 0.3061 | 0.5139 | 0.3703 | 0.6690 |
| w/o Retrieval | 138 | 0.5561 | 0.2652 | 0.4809 | 0.3423 | 0.6440 |
| w/o Patho-R1 | 98 | 0.5310 | 0.2696 | 0.4495 | 0.3986 | 0.7306 |

## 在 WSI Agent 演进线中的位置

把三篇工作串起来看，都是“让 Agent 在切片里反复取证据”，但分工一路在变：

1. **[PathAgent](112-pathagent.md)（ECCV 2026）**：零训练动态缩放，Navigator → Perceptor → Executor 做开放式看片问答，核心是“把看哪里和怎么推理显式写出来”。
2. **[QCAgent](116-qcagent.md)（本文，MICCAI 2026）**：同样零训练，但任务转成报告生成；不学导航器，而是用清单驱动“审核缺项 → CONCH 检索补证据 → 修订”，把反馈限制在当前病例内。
3. **[PathGrow](117-pathgrow.md)（arXiv 2026-12）**：进一步把单个病例的反馈升级成跨病例可复用的经验，用结构化报告和概念级证据记录支撑错误归因，并加医学知识约束与验证集准入；测试时经验冻结，仍不更新 VLM 权重。

## 读的时候要留个心眼

- **消融表里有个反常，正文没解释**：去掉 Patho-R1 后 Field Recall 反而最高（0.7306 对完整模型的 0.6690），BS-Recall 也更高（0.3986 对 0.3703），但平均长度从 130 降到 98；正文只说去掉 Patho-R1 导致“最严重的性能下降”，没有解释 Field Recall 为何上升（Table 2、Sec. 3.3）。作者在 [MICCAI 公开答复](https://papers.miccai.org/miccai-2026/0838-Paper1286.html)里承认：没有图像证据时，大模型会凭先验填字段，例如写“LVI: not identified”，覆盖率因此变高；完整版受规则约束，会把没依据的项标为“未定”。但完整版是否真做到，论文没有给出换图或去图的对照。
- **Field Recall 是覆盖率**：作者答复里也明确它是 coverage metric，看金标准里的临床字段（肿瘤类型、分级、浸润深度、LVI、PNI、切缘、淋巴结、分期等）有没有被覆盖；论文没说明写错了算不算覆盖。因此“覆盖率高”不等于“写对了”，不能当成精确率或临床准确率。
- **只和 PRISM 初稿比**：主表对照只有 PRISM 的一轮初稿，没有和 HistGen、R2Gen、其他报告生成模型或 LLM 比；结论里也说专家评估是未来工作（Sec. 3.1、Conclusion）。
- **TCGA-STAD 样本数未说明**：正文只说用 TITAN 提供的切片级报告作金标准，但没有给切片数量；自建中文队列 524 张是私有数据，复现困难。
- **“反幻觉”主要靠规则和定性图**：主表没有幻觉率、临床一致率等定量指标，只用重叠指标、BERTScore、Field Recall 和定性对比（Fig. 2、Fig. 3）；规则要求标 need_more_info，但论文没统计标了多少、标得准不准。
- **代码只有编排部分**：仓库 README 写明不含数据、模型权重和中间结果，CONCH 特征与 PRISM 初稿都要自己先准备。

## 实战价值

- **零训练报告质检基线**：直接拿现成 PRISM 初稿 + CONCH 检索 + 病理 VLM 重描述，就能拼出一个可运行的“查漏补缺”流水线，不用先训导航器。
- **清单可以按科室改**：缺项、约束和写作模板都写在 prompt 里，适合做质量控制原型；但上线前要自己补 Field Recall 的精确率和人工评估。

## 链接

- 论文：<https://arxiv.org/abs/2603.01647>
- MICCAI 官方页（含审稿意见与作者答复）：<https://papers.miccai.org/miccai-2026/0838-Paper1286.html>
- 代码：<https://github.com/cs-w0r1d/qcagent>
