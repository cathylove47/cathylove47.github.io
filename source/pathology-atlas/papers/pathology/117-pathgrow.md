# 117｜PathGrow：从报告错误里学可复用经验的脑胶质瘤报告 Agent

**论文**：PathGrow: Learning from Report Errors for Whole-Slide Pathology Reporting  
**作者**：Hanzhong Zhang、Yupei Zhang、Hao Chen、Hao Li、Chao Li  
**发表**：arXiv:2612.35774v1（2026-12-21 首发，18 页含补充材料，录用未确认）  
**定位**：多层级证据引导的结构化 WSI 报告 Agent。先把每个概念、支持证据和产生它的模块记成结构化报告，再用正确病例对照定位错误模块，把反思得到的经验受固定医学知识约束、经验证集联合评估后写入模块的 guide card；测试时经验冻结，不更新 VLM 权重。  
**核验**：2026-12-24 从 arXiv HTML 取全文（含补充材料）并核对 arXiv API；未找到公开代码链接，未运行代码；录用状态未确认。

## 原文摘要

> Whole-slide pathology reporting requires morphology and diagnosis concepts supported by tissue evidence and consistent with medical knowledge. Existing reporting agents can revisit a slide to refine a report, but converting feedback from individual cases into reusable reporting strategies remains challenging. Learning from report errors requires reviewing the evidence behind each judgment and checking what the agent learns against medical knowledge. We introduce PathGrow, a multi-level evidence-guided agent framework for structured WSI reporting. PathGrow records each report concept and its supporting evidence. To learn reusable reporting strategies, it reviews report discrepancies alongside evidence from correctly assessed cases. Proposed updates are checked against fixed medical knowledge and evaluated jointly on validation cases. In five-fold patient-level cross-validation on TCGA, learned experience raises concept balanced accuracy from 0.542 to 0.677 and the Clinical Report Quality Score (CRQS) from -0.010 to 0.328.

*来源：arXiv:2612.35774v1 官方摘要，逐字未删改。*

## 中文摘要

全切片报告需要写出有组织证据支持、又符合医学知识的形态和诊断概念。现有报告 Agent 能在单个病例内回看切片、修报告，但很难把一个个病例的反馈变成跨病例可复用的策略。PathGrow 让每个概念连同支持它的证据一起记录成结构化报告；出错时对照参考报告，并找另一个类别判断正确的学习病例做对照，定位是哪个模块出了问题，再提出经验增删改。更新必须通过固定医学知识检查，还要在验证病例上整体评估，通过了才写进模块的 guide card。在 TCGA 脑胶质瘤五折患者级交叉验证上，学到的经验把概念平衡准确率从 0.542 提到 0.677，CRQS 从 -0.010 提到 0.328。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | WSI 报告要写出形态和诊断概念，既要有组织证据支持，又要符合医学知识
现有做法 | 报告生成模型直接写一段文本；病理 Agent 能在单个病例内回看切片迭代修订
关键缺口 | 单病例反馈学不到跨病例复用的策略；直接写报告的错误也无法追溯到具体模块和证据
核心矛盾 | 想从错误里学，但必须核验证据、受医学知识约束，还不能过拟合少数学习病例
本文切口 | 结构化报告 + 概念级证据记录，再用正确病例对照反思，经知识检查和验证集评估后更新经验
```

**图意说明**：这条链把问题从“这一例怎么写对”推到“错误如何变成下一例可用的经验”。PathGrow 的两个支点是：结构化报告让错误可追溯，知识检查和验证集让经验不跑偏。

### 论文框架图

```pipeline
输入 | 多张 WSI、参考病理报告、固定医学知识 $\mathcal{K}$、学习与验证病例
取景 | CONCH 聚类选 10×/40× 视野；小病灶概念用文本检索补图块；按需调用 HoVer-Net、MDFS、分子预测
概念判断 | Reader 读形态概念；决策经验把概率和其他层级证据合成；Adjudicator 定夺；Diagnoser 给类型和分级
结构化报告 | 每个概念固定记录“类别 + 支持证据 + 产生它的模块”，再由程序渲染成叙述报告
错误反思 | Reflector 对比参考报告，并配一个不同类别但判断正确的学习病例，定位模块后提出经验增/改/删
准入 | 知识检查器对照 $\mathcal{K}$；验证集上 CRQS 上升且没有概念跌超容差才接纳；测试时冻结经验
```

**图意说明**：上面是按病例走的结构化报告流程，下面是跨学习病例的经验更新流程。读图时注意“每个概念都要能指回具体视野或工具输出”，这是后面错误归因和准入检查的前提。

## 方法怎么做

- **报告里的概念**：把胶质瘤报告拆成 10 个概念——组织学类型、WHO 分级，以及 8 个 WHO 标准定义的形态学特征；每个概念预测一个类别并附支持证据，存进结构化报告 $R$，再由程序写成叙述文本（Sec. 3.1、3.2）。
- **用了哪些现成模型和工具**：Qwen3.8-27B-FP8 作为 VLM，单张 A100 80GB、温度 0、关闭 thinking、输入视野 512×512；CONCH 做图块聚类和文本检索；HoVer-Net 分割细胞核给细胞密度和核大小；MDFS 给核分裂密度；mSTAR 特征上训练的预测器估计 IDH、1p/19q 等分子标志物。经验学习不更新 VLM 任何权重（Sec. 3.2、4.1）。
- **证据获取**：每张切片取总览；用 CONCH 特征聚类全片组织图块，每个簇取最近 10× 图块；核密度最高的簇再加 40× 视野；对常占小区域的 5 个概念，按 CONCH 图文相似度用查询文本 $q_i$ 检索补充图块（Sec. 3.2）。
- **哪些部分要“学”**：学习的是各模块 guide card 里的经验——阅读经验是文字或示例图片，决策经验是在学习病例上拟合的阈值/逻辑回归权重，工具经验决定对某概念要不要调某个工具。每轮最多 5 次更新，连续两轮不被接纳就停止；测试时冻结（Sec. 3.2、3.3、4.1）。
- **结构化报告的写法**：模型不能直接写叙述报告；先把每个概念的类别、证据和来源模块固定进 $R$，之后才由程序渲染。作者的理由是，直接生成容易说出没有证据支持的话，而且错误无法追溯到具体步骤（Sec. 3.2）。
- **经验更新流程**：从空经验开始，Reflector 把学习病例上与病理医生报告的分歧转成经验更新 $\mathcal{U}_t$；每个错误病例会配一个不同类别、但该概念判断正确的学习病例作为对照；更新先过固定医学知识 $\mathcal{K}$（38 条来自 WHO 标准和文献的陈述），再在验证集上跑：CRQS 上升且没有概念跌破各自容差才接受，否则丢弃或修改后重试（Sec. 3.3、App. S1、S3）。

## 主要结果

主结果（Table 2，TCGA-LGG/GBM 五折患者级交叉验证，共 674 例；每折 128–140 例测试、159–160 例验证）：

| 数据集 | 样本数 | 方法 / 对照 | BAcc | CRQS | CFC | KIR | HR unst.↓ | HR contr.↓ | CDS↓ |
|---|---|---|---|---|---|---|---|---|---|
| TCGA-LGG/GBM | 674 例 | WsiCaption | 0.481 | 0.321 | 0.580 | 0.646 | 0.268 | 0.195 | 0.287 |
| TCGA-LGG/GBM | 674 例 | HistGen | 0.409 | 0.115 | 0.485 | 0.502 | 0.288 | 0.266 | 0.388 |
| TCGA-LGG/GBM | 674 例 | BiGen | 0.393 | 0.233 | 0.488 | 0.580 | 0.220 | 0.229 | 0.314 |
| TCGA-LGG/GBM | 674 例 | SlideChat | 0.301 | -0.051 | 0.424 | 0.393 | 0.283 | 0.335 | 0.491 |
| TCGA-LGG/GBM | 674 例 | HistoGPT | 0.349 | 0.003 | 0.431 | 0.415 | 0.288 | 0.284 | 0.447 |
| TCGA-LGG/GBM | 674 例 | PathoSynVLM | 0.411 | 0.238 | 0.520 | 0.580 | 0.245 | 0.226 | 0.319 |
| TCGA-LGG/GBM | 674 例 | SCOUT | 0.521 | 0.258 | 0.578 | 0.611 | 0.330 | 0.204 | 0.326 |
| TCGA-LGG/GBM | 674 例 | QCAgent | 0.432 | -0.005 | 0.480 | 0.415 | 0.347 | 0.285 | 0.468 |
| TCGA-LGG/GBM | 674 例 | PathReasoning | 0.529 | -0.060 | 0.464 | 0.420 | 0.405 | 0.290 | 0.527 |
| TCGA-LGG/GBM | 674 例 | BEACON | 0.534 | 0.019 | 0.526 | 0.439 | 0.407 | 0.262 | 0.466 |
| TCGA-LGG/GBM | 674 例 | PathGrow，空经验 | 0.542 | -0.010 | 0.491 | 0.474 | 0.405 | 0.295 | 0.509 |
| TCGA-LGG/GBM | 674 例 | PathGrow，学到的经验 | 0.677 | 0.328 | 0.651 | 0.647 | 0.357 | 0.184 | 0.290 |

消融实验（Table 3，五折全部测试病例，保持学到的经验不变）：

| 设置 | BAcc | CRQS | CFC | KIR | HR unst.↓ | HR contr.↓ | CDS↓ |
|---|---|---|---|---|---|---|---|
| PathGrow | 0.677 | 0.328 | 0.651 | 0.647 | 0.357 | 0.184 | 0.290 |
| w/o images | 0.491 | 0.071 | 0.565 | 0.439 | 0.388 | 0.253 | 0.418 |
| w/o reading experience | 0.630 | 0.300 | 0.626 | 0.642 | 0.355 | 0.200 | 0.308 |
| w/o tools | 0.638 | 0.210 | 0.603 | 0.546 | 0.364 | 0.208 | 0.345 |
| w/o molecular predictions | 0.645 | 0.218 | 0.598 | 0.562 | 0.363 | 0.208 | 0.343 |
| w/o cell measures and mitoses | 0.670 | 0.306 | 0.646 | 0.621 | 0.358 | 0.186 | 0.298 |
| w/o decision experience | 0.560 | 0.110 | 0.481 | 0.562 | 0.350 | 0.272 | 0.420 |
| w/o structured report | 0.590 | 0.225 | 0.627 | 0.613 | 0.405 | 0.226 | 0.373 |
| w/o writing experience | 0.677 | 0.320 | 0.689 | 0.647 | 0.405 | 0.184 | 0.310 |
| w/o structured report and experience | 0.611 | 0.238 | 0.643 | 0.598 | 0.405 | 0.209 | 0.357 |

另在 IvyGAP 的 12 个留出患者上，论文报告阅读经验对区分微血管增生和增生血管的 AUROC 有增益，并给出患者重采样得到的 95% 置信区间（Sec. 4.1、4.4、Fig. 4）。

## 在 WSI Agent 演进线中的位置

1. **[PathAgent](112-pathagent.md)（ECCV 2026）**：零训练工作流，Navigator → Perceptor → Executor 闭环，核心是在单个病例里动态缩放、记录证据并自我修正。
2. **[QCAgent](116-qcagent.md)（MICCAI 2026）**：零训练报告生成 Agent，用清单审核当前病例并检索补证据；反馈只在当前病例的迭代里使用。
3. **[PathGrow](117-pathgrow.md)（本文，arXiv 2026-12）**：把“反思”从单病例推进到跨病例：用结构化报告记录概念级证据，用正确病例对照定位出错模块，再把反思结果写成可复用经验；更新受医学知识约束，并经验证集联合评估，测试时冻结经验、不更新 VLM 权重。

## 读的时候要留个心眼

- **没有病理医生人工评估**：论文用 Qwen3.6-Plus 从参考报告和生成报告里读回概念类别来算 BAcc 和 CRQS，没有报告病理医生读者研究或专家评分；IvyGAP 的 12 例也只是自动算 AUROC（Sec. 4.1、4.4、5.1）。作者自己在局限里承认“参考类别和生成报告都由语言模型读回”，评估本身有噪声。
- **图像消融只有整体去图，没有逐条陈述换图/遮挡**：Table 3 的 w/o images 是把每个请求都以纯文本发出、不带图像，结果是 BAcc 0.677 → 0.491、CRQS 0.328 → 0.071；没有做“换掉某条陈述对应的视野”或“遮挡某块组织看某概念是否掉分”的逐陈述忠实度测试。因此能说概念整体上来自图像，但不能逐条证明某个结论依赖哪块视野。
- **学习范围窄**：所有结果来自 TCGA 脑胶质瘤（674 例）五折交叉验证和单个 VLM，经验按折冻结；没有外部医院验证，也没有跨癌种实验。医学知识是作者手工整理的 38 条，泛化到其他病种要重建知识库和经验（Sec. 4.1、5.1）。
- **金标准本身有缺**：参考报告可能写了切片里没有的组织，或很少写某些形态概念，因此有些错误无法从切片修正，有些概念也缺少足够的错误可供学习；分子标志物是从 H&E 预测的，预测错会传到诊断（Sec. 5.1）。
- **与基线的对比有适配**：QCAgent、PathReasoning、BEACON 是按各自发布实现运行，并做了 Table S4 列出的适配，不是原论文数值；其中 QCAgent 的质控模型换成了 Qwen3.5-35B-A3B，直接横比要留意。
- **代码未公开**：截至核验时全文没有给出代码仓库链接。

## 实战价值

- **“可追溯结构化报告 + 经验卡片”可复用**：即使不做经验学习，把每个概念固定记录“类别 + 证据 + 来源模块”，也比直接生成一段话更容易查错和做错误归因。
- **经验准入流程值得抄**：更新先过固定知识检查，再用验证集联合评估，能防止从少数错误病例里学出捷径；这套流程不只适用于脑胶质瘤。

## 链接

- 论文：<https://arxiv.org/abs/2612.35774>
- 代码：论文未给出公开链接
