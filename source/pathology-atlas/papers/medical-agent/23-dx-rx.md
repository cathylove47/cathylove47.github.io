# 23｜Dx-Rx：先测量、再修复、可回退的三维 MRI 盲修复 Agent

**论文**：Measure Before You Repair: An Explainable Agent for Blind Restoration of Multi-Artifact 3-D MRI，arXiv:2611.03996v1（2026-11-02，唯一版本；CC BY 4.0；arXiv 注释写明 Submitted to ISBI 2027，录用状态未核实）  
**定位**：不让多模态模型看图猜伪影，而是给它五个确定性诊断工具去「测」、四个修复工具去「修」，每次修复后可复测、可回退到任意版本，最后写一份经确定性核查的放射科风格报告  
**精读核验**：依据 arXiv v1 PDF 与同版本源码包（`main.tex`、`numbers.tex`、`figures/`）通读摘要、§1–7、图 1–3、表 1–4 与 24 条参考文献（2026-12-09）；源码包里的 `numbers.tex` 声明由结果文件自动生成，正文所有数字与之一致；**未运行任何代码、未复现任何数字**，下文结果均为论文自报。代码仓库 `itu-biai/measure-before-you-repair` 核验存在（MIT，2026-11-02 创建、2026-11-05 最后推送），README 与论文的七个对照系统、五个 MLLM 一一对应。

**[打开中英全文对照精读页](/pathology-atlas/learning/dx-rx-story.html)** — 摘要、正文、3 张图、4 张表与 24 条参考文献逐段双语对照，附术语表与「去除误差」口径卡。

## 原文摘要

> A brain MRI scan can carry an unknown mix of artifacts, so restoration has to be blind, yet most deep-learning methods are built to correct one known artifact. We present Dx-Rx, an agent in which a multimodal large language model (MLLM) measures suspected artifacts before it repairs them. To our knowledge, it is the first agent to restore whole 3-D MRI volumes, whereas earlier MRI agents restore 2-D slices. In a loop, it looks at slices of the 3-D volume, calls five diagnostic tools (noise, spike, ghosting, bias field, motion) and four restoration tools in any order it chooses, checks each repair, can return to any earlier version to change the order, and ends with a radiology-style report of its diagnostic reasons, the repairs it applied and their results. We simulated up to five artifacts on 148 whole 3-D T1-weighted volumes, at levels calibrated to radiologists' grades of real scans. An MLLM that only looked at the image, as earlier MRI agents do, removed at most 19.7 % of the artifact error. With the best of five MLLMs, Dx-Rx removed a mean 64.5 %, nearly matching the 64.6 % of the same tools given the ground-truth artifacts, which are never known for a clinical scan. With all five models, it made no volume worse and was on par with or better than an expert rule-based pipeline built from the same tools (62.3 %). Code and demo are public at https://itu-biai.github.io/measure-before-you-repair.

*来源：arXiv:2611.03996v1 源码 `main.tex` 的 `abstract` 环境，逐字原文，未改写、未压缩。*

## 中文摘要

> 一次脑 MRI 扫描可能带着一组未知混合的伪影，因此修复只能是盲的；然而大多数深度学习方法都是被造来纠正某一种已知伪影的。我们提出 Dx-Rx：一个多模态大语言模型（MLLM）在动手修复之前，先用工具测量它怀疑存在的伪影的 Agent。据我们所知，这是第一个修复完整三维 MRI 体积的 Agent，此前的 MRI Agent 只修复二维切片。它在一个循环里工作：查看三维体积的切片，按自己选择的任意顺序调用五个诊断工具（噪声、尖峰、鬼影、偏置场、运动）与四个修复工具，对每次修复做检查，可以回到任意一个更早的版本以改变修复顺序，最后输出一份放射科风格的报告，写明诊断理由、做过的修复及其结果。我们在 148 个完整三维 T1 加权体积上模拟了最多五种伪影，伪影强度按放射科医生对真实扫描的评级做了标定。一个只看图像、与此前 MRI Agent 做法相同的 MLLM，最多去掉 19.7 % 的伪影误差。在五个 MLLM 中最好的那个上，Dx-Rx 平均去掉 64.5 %，几乎追平了把真实伪影直接告诉同一批工具时的 64.6 %——而临床上永远不知道真实伪影。在五个模型上，它都没有让任何一个体积变差，并与用同一批工具搭的专家规则流水线（62.3 %）持平或更好。代码与演示公开在 https://itu-biai.github.io/measure-before-you-repair。

*译文：逐句对译上方原文摘要，未增删内容；百分号与数字按原文照录。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 脑 MRI 常同时带有噪声、尖峰、鬼影、偏置场与运动等未知混合伪影
现有做法 | 多数深度学习修复模型针对单一已知伪影，或对每次扫描无差别跑全部修复
关键缺口 | 单伪影模型不泛化，全修流水线可能让部分扫描体积变差，固定规则顺序也无法重排
核心矛盾 | 修复必须盲做，又需要知道坏了什么、按什么顺序修，才能避免引入新损伤
本文切口 | 让 MLLM 调用确定性诊断与修复工具，在可回退版本上形成测量—修复循环
```

**图意说明**：这条链指出盲修复中「先测量、再决定、可回退」的必要性，从而引出 Dx-Rx 的工具化诊断与修复循环。

### 论文框架图

```pipeline
输入 | 未知伪影的三维 T1 体积，无干净扫描、无标签
工具调度 | MLLM 只能选择诊断、修复、查看比较与结束行动，自行决定调用顺序
诊断修复 | 五个诊断工具测量五类伪影，四个修复工具写出新版本并各自动做前后复测
检查回退 | 任意工具可作用于任意版本，可比较版本差异并回退重排修复顺序
报告核查 | finish 输出放射科风格报告，三条确定性规则核对修复、数字与结论
输出 | 经核查的恢复体积与可溯源报告
```

**图意说明**：从输入体积开始，模型只负责选择工具与顺序，诊断和修复的数值由确定性工具产生，最终报告还需经规则核查，保证过程可回退、数字可溯源。

**原图图注中译**：Fig. 3. 一个测试体积（t0122：尖峰与鬼影）从输入到输出的完整过程，使用 GPT-6.1 Terra。

## 论文 Figure 3 原图

![Dx-Rx 在一个测试体积上的完整轨迹](/papers/medical-agent/23-dx-rx-case.png)

> **原文图注**：Fig. 3. One test volume (t0122: spike and ghosting) from input to output, GPT-6.1 Terra.

*图源：arXiv 源码包 `figures/v8/fig2_v8.pdf`，按 200 dpi 转 PNG 后放入站点，未重绘、未描摹。图中所有文字（工具名、数值、报告正文）为原文内容。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**把「判断伪影」这件事从多模态模型手里拿走，交给确定性工具；模型只负责「选哪个、按什么顺序、什么时候停」。** 只看图的 MLLM 最多去掉 19.7 % 的伪影误差，拿到五个诊断工具的结果后跳到 61.7 %，加循环到 64.5 %，与被告知真实伪影的 oracle（64.6 %）几乎重合〔论文 Table 2–3〕。

- **问题**：一次脑 MRI 可能同时带噪声、射频尖峰、鬼影、线圈阴影（偏置场）与头部运动中的任意几种，事先不知道是哪几种，所以修复必须是盲的。单伪影模型不会互相泛化；对每次扫描无脑跑全部修复不安全——在他们测试集上让 11 个体积变差；专家流水线的「检测门控 + 固定顺序」是手工写死、不可重排的。
- **做法**：MLLM 只能通过 11 个工具加一个 `finish` 行动。`look` / `compare` 只读；5 个诊断工具各判一种伪影（存在/不存在 + 数值 + 置信度 + 理由 + 证据图）；4 个修复工具（去尖峰、去鬼影、DRUNet 去噪、N4 去偏置）作用于整个三维体积并写出新版本。**每个修复工具在修复前后各跑一次对应诊断工具**，把 before/after 一起返回。
- **版本语义**：每次修复追加一个新版本，旧版本全保留，任何工具可作用于任意版本——所以「回退」是换句柄继续，「换顺序」在日志里天然可验证（图 3 里回到 v0 后新版本编号是 v5 而非 v1′）。
- **报告与忠实性**：`finish` 输出一份放射科标题的报告；三条确定性检查：(a) 列出的修复 = 返回版本的版本历史，(b) 每个数字 = 某次工具返回，(c) 结论 = 自身 yes/no。全过才算 faithful，五个模型上 87.2–99.3 %。
- **结果（论文自报）**：148 个测试体积（IXI，82 Guy's / 47 Hammersmith / 19 IoP），其中 5 个无伪影、3 个五种全有。Terra 上 64.5 ± 18.9 %，oracle 64.6 ± 15.6 %，规则流水线 62.3 ± 17.9 %，无修复基线 PSNR 32.3 dB / SSIM 0.951。五个模型全部 0 个体积变差。

**推荐理由**：这是目前与我们「用证据否决工具输出」最接近的思路，而且**它把「可回退」做成了数据结构**：不可变版本列表 + 工具返回自带 before/after，比在提示词里要求模型自我检查可靠得多。可以直接借走的三件事：① 诊断—修复的仪器化工具集；② 用确定性规则核查报告（不靠 LLM 评委）；③ 用真实数据的放射科评级反推合成伪影强度刻度。它缺的正是我们要补的那一环：证据停在图像域，没有 k 空间留出残差；对象是脑 T1，没有 cine；也不看任何下游测量。

## 2. 问题及研究位置

| 路线 | 代表 | 解决什么 | 剩下的问题 |
|---|---|---|---|
| 单伪影深度学习 | 传统 de-artifact 网络 | 一种已知伪影 | 多伪影同时出现时不泛化 |
| 无脑全修 | Apply-all 流水线 | 不需要检测 | 让 11 个体积变差（本文实测） |
| 检测门控 + 固定顺序 | 专家规则流水线 | 不修不存在的伪影 | 顺序手工写死，一种修复干扰另一种时不能改道 |
| VLM 看图标损坏 | AgentMRI、MRI-AgentNet | 自然语言的损坏命名 | VLM 在**轻度**退化上最不可靠〔引 MedQ-Bench〕 |
| 提示级联检索 | ResMAP（MICCAI 2025） | 混合伪影修复 | 无逐步验证、无回退 |
| 通用图像 Agent | AgenticIR（ICLR 2025） | 规划 + 质量判断 + 重排 | 自然图像，无物理量、无医学评级 |
| **Dx-Rx** | — | 仪器化测量 + 可回退循环 + 可核查报告 | 全模拟伪影、只有脑 T1、证据不用 k 空间、不看下游测量 |

与用户工作的关系（以调研文件 `cluster-C-vlm-agent.md` 的 [C18] 条目为准）：这篇在思想上与我们「用留出 k 空间线否决坏工具」最接近——「修复前测量、修复后复测、可回退、报告数字可溯源」四件事它都做了。但它的证据是**图像域**的伪影测量（σ、条纹 RMS、A–P 泄漏），不是实测 k 空间；对象是 3D 脑 T1，不是 cine；也不评下游测量值。调研把它归入「安全机制四类」中的第②类：修复前测量、修复后检查、可回退。

> [!NOTE]
> 论文的关键词写的是 *3-D brain MRI, agentic AI, mixed artifacts, medical image restoration, explainability*，投的是 ISBI 双栏模板（4 页正文 + 第 5 页仅伦理/致谢/文献）。所以它每个实验只能给一张表，很多消融细节（工具阈值、提示词全文、失败案例分布）都在代码仓库而不是论文里。

## 3. 核心方法和数据流

核心转换：把「这次扫描坏了什么、该怎么修」这个需要视觉判断的问题，拆成**一串可测量的标量**（噪声 σ、尖峰 z 值、鬼影间距与 RMS、N4 场范围、A–P 泄漏），再让语言模型在一个不可变版本列表上做「选工具、比数值、改顺序」的调度。

```pipeline
输入 | 只给一个 $192\times240\times240$、1 mm 的三维 T1 体积 $v_0$；没有干净扫描、没有标签、文件名不透明且所有体积共用同一头信息
诊断 | 五个确定性工具各返回 present/absent、数值、置信度、理由与证据图；工具作用于完整三维体积，MLLM 只通过 look 看到二维切片
修复 | 四个修复工具（去尖峰、去鬼影、DRUNet 去噪、N4 去偏置）写出新版本 $v_1,v_2,\dots$；每个工具在修复前后各跑一次对应诊断工具，把 before/after 一起返回
检查与回退 | 任何工具可作用于任意版本：既可比较两版之差及其 RMS，也可回到 $v_0$ 换一个顺序重来（版本号全局递增，回退在日志里可验证）
终止 | finish 返回一个版本与一份放射科标题报告（发现 / 做了什么 / 印象 / 建议 / 是否重扫）
核查 | 三条确定性规则对照运行日志：(a) 修复列表 = 版本历史；(b) 每个数字 = 某次工具返回；(c) 结论 = 自身 yes/no
```

系统提示里唯一给出的「规则」是运动的重扫线：运动工具返回 $0.033$ 或更大（白质强度的 3.3 %）即建议重扫——这个值来自 MR-ART 数据集中「放射科判为不可用与可用等概率」的水平。提示不给修复顺序，也不给任何数据线索。

> [!TIP]
> 把它想成急诊的分诊台：护士（诊断工具）先量血压体温，医生（MLLM）决定查哪一项、要不要复查、要不要换方案。关键设计是**每做一项处置，仪器自动再量一次并打印在处置单上**，医生不必自己记得去复测——这既省调用，也让事后审计只对着处置单就行。

> [!WARNING]
> 「忠实」不等于「正确」。三条检查只保证报告与运行日志一致：一个把鬼影误判成尖峰、并且忠实汇报了这个误判的报告，依然算 faithful。论文的忠实率 87.2–99.3 % 与诊断正确率 89.7–92.0 % 是两个独立口径，不能互相替代。

## 4. 论文证据与实验范围

**主表：流水线与 Agent（Table 2，138 个可修复体积）**

| 方法 | 去除误差（%） | 变差（/148） | PSNR | SSIM |
|---|---:|---:|---:|---:|
| 不修复 | 0 | – | 32.3 ± 3.7 | 0.951 ± 0.036 |
| Apply-all | 52.1 ± 15.8 | 11 | 38.0 ± 3.4 | 0.981 ± 0.010 |
| 规则流水线 | 62.3 ± 17.9 | 0 | 40.1 ± 8.2 | 0.985 ± 0.012 |
| **Dx-Rx（GPT-6.1 Terra）** | **64.5 ± 18.9** | **0** | **40.7 ± 9.1** | 0.985 ± 0.012 |
| Oracle（真值伪影） | 64.6 ± 15.6 | 0 | 40.4 ± 8.2 | 0.985 ± 0.012 |

**消融：每个部件贡献多少（Table 3，去除误差 %）**

| 变体 | Claude Haiku 5.5 | GPT-6 Luna | Qwen 3.8-27B |
|---|---:|---:|---:|
| 单次通过，无诊断工具 | 19.7 ± 25.8 | 19.6 ± 24.4 | 3.3 ± 13.0 |
| 单次通过 + 诊断工具 | 61.7 ± 18.6 | 60.0 ± 21.3 | 61.7 ± 18.6 |
| 循环，无诊断工具 | 60.1 ± 21.1 | 62.0 ± 18.9 | 59.3 ± 22.0 |
| **Dx-Rx（循环 + 诊断工具）** | 62.2 ± 18.0 | 62.4 ± 17.8 | 63.1 ± 18.3 |

**模型规模与代价（Table 4）**

| 模型 | 去除误差（%） | vs 规则流水线 | 诊断正确率 | 忠实报告 | 成本（$/体积） |
|---|---:|---:|---:|---:|---:|
| Claude Haiku 5.5 | 62.2 ± 18.0 | 11 / 14 | 90.9 | 95.9 | 0.003 |
| GPT-6 Luna | 62.4 ± 17.8 | 8 / 9 | 91.5 | 96.6 | 0.002 |
| Qwen 3.8-27B | 63.1 ± 18.3 | 13 / 6 | 91.2 | 87.2 | 0.010 |
| GPT-6.1 Terra | 64.5 ± 18.9 | 8 / 0∗ | 92.0 | 97.3 | 0.017 |
| Claude Sonnet 5.5 | 62.2 ± 18.8 | 13 / 13 | 89.7 | 99.3 | 0.035 |

> [!WARNING]
> 三条口径要分清：主指标「去除误差」分母是 **138**（有可修复伪影的体积），「变差」分母是 **148**（全部测试体积），PSNR/SSIM 分母是 **143**（含 5 个只有运动的体积）。混读会得出 64.5 % 与 43.6 % 之类互相矛盾的数字。

> [!CAUTION]
> 全部 148 个体积都是**模拟伪影**：偏置场 → 以 k 空间分段移动副本表示的刚体运动 → 鬼影与尖峰（TorchIO，取模前保持复数）→ Rician 噪声与取模。等级虽按放射科评级标定，但「模拟伪影上的修复能力」不等于「真实退化扫描上的修复能力」。论文没有任何真实退化扫描的定量结果。

- **统计**：按体积逐例比较，Wilcoxon 符号秩检验，零差值舍去，每次比较内多个模型做 Holm 校正。Dx-Rx 与 oracle 的差异在所有模型上都不显著（$p\ge0.06$）；与规则流水线相比只有 Terra 达到显著（8 胜 0 负，$p=0.04$）。
- **改序的价值**：固定顺序是先尖峰后鬼影；18 次测试运行中 Dx-Rx 改为先鬼影，其中 16 次优于 oracle、0 次更差。图 3（t0122）就是这条：先尖峰修到 v4 只有 56.3 %，回 v0 先修鬼影再修尖峰到 96.5 %。
- **消融的读法**：诊断工具贡献 19.7 → 61.7（Qwen 更是 3.3 → 61.7，几乎从随机水平拉齐）；循环只再贡献约 1–3 个百分点，且在 GPT-6 Luna 上不显著。所以标题「measure before you repair」站得住，但「loop」的贡献是二阶的。

## 5. 复现与审计重点

- **代码**：`github.com/itu-biai/measure-before-you-repair`（MIT，2026-12-09 核验）。README 给出 `src/bamr/{data,tools,fixes,agent,eval}` 的目录划分、七套对照系统与论文的映射表（`chain_u`=Apply-all，`chain`=规则，`agent`=Dx-Rx，`agent_eyes`=循环无诊断，`router`/`router_readings`=两种单次通过），以及 `zsh scripts/test5.sh compute && zsh scripts/test5.sh models` 这条「论文测试运行的确切配方」。
- **数据**：不随仓库发布。需自行下载 IXI（CC BY-SA 3.0）放到同级 `dataset/`，MR-ART（OpenNeuro ds004173，CC0）由脚本第 2 步下载。DRUNet 权重从 KAIR v1.0 拉取并校验 sha256；HD-BET 首次使用时自取权重。
- **环境**：Python 3.12 + uv；Apple MPS 优先、否则 CPU。**需要 OpenRouter key 才能跑任何 MLLM 步骤**（`.env`），所以完整复现是「本地工具 + 外部 API」混合，成本按表 4 为 0.002–0.035 美元/体积。
- **模型名**：论文写的 Claude Haiku/Sonnet 5.5、GPT-6 Luna、GPT-6.1 Terra、Qwen 3.8-27B 都是该时间点的服务名，通过 OpenRouter 并固定 provider；换时间复现时这些模型可能已下线，这是可复现性上的一个现实风险。
- **未验证的部分**：本站未跑 `uv sync`、未下载 IXI/MR-ART、未调用任何 API。仓库内的 `splits/` 只给受试者名单，不给预处理后的体积；`configs/dataset_v2.yaml` 里有伪影等级与 `stage3.frozen` 开关，论文数值应由 `numbers.tex` 对应的结果文件生成，但结果文件本身不在版本库里。
- **审计顺序建议**：① 先跑不依赖 API 的诊断工具，在开发集上核对阈值与尺度；② 复现 148 体积的测试集划分（看 `splits/` 与 `build_v2.py split`）；③ 用一个模型跑 oracle 与规则流水线两行，确认 64.6 / 62.3；④ 最后才跑 Agent（成本最高、方差最大）。

> [!TIP]
> 若要把它接到我们的线路上，最小改动是**新增两个工具**而不是改提示词：一个「留出 k 空间残差」诊断工具（返回残差 RMS 与空间分布图），一个「下游测量变化」诊断工具。因为 Agent 的调度逻辑只依赖「工具返回 present/absent + 数值 + before/after」，新增工具不需要改循环，也不需要重新训练。

## 6. 建议阅读顺序

1. 图 1 + §2 第一段：先看清接口（11 工具 + finish、版本句柄、系统提示里只有运动重扫线）。
2. 图 2：一个工具到底返回什么。这是理解「为什么它不用自己复测」的关键。
3. 表 1 + 表 2：能力矩阵与主结果，注意 52.1/62.3/64.5/64.6 四个数的分母与含义。
4. 表 3：消融。读完后应该能说出「增益来自测量，不是来自循环」。
5. 图 3：唯一的完整轨迹案例，也是「改序」这一主张的全部证据。
6. §3 第二段：伪影等级如何用 MR-ART 的熵增标定——这是可迁移到其他模态的方法论。

## 7. 前后关联

- **AgentMRI / MRI-AgentNet（调研 [C16]，未入库）**：本文明确把自己放在它们的对立面——它们让 VLM「看」出损坏类型，本文让工具「测」。这是全篇最重要的对比轴。
- **MedRAX（02）**：同样是「工具 + 语言模型」，但 MedRAX 让 Agent 自己挑工具做诊断，Dx-Rx 的工具集是固定的仪器面板，Agent 只挑顺序。
- **MedAgent-Pro（04）**：分层计划 + 逐步证据反思。Dx-Rx 没有显式的计划层，反思体现在「复测 → 回退 → 改序」的动作上。
- **ORION-CMR（19）**：都做「确定性测量 → 语言」的翻译。ORION 把测量写成报告，Dx-Rx 把测量写成诊断证据；两者都默认测量本身可信，都没有给测量打可信度。
- **CineMR（15）**：同样把工具调用做成可训练动作序列，并报告了「体积工具自身正确 28–34 %，模型最终答案只有 4–11 %」——说明测量到结论之间还会再错一次。Dx-Rx 的诊断正确率 89.7–92.0 % 是同一个问题的另一种呈现。
- **SDUM（MRI 域 39）**：Dx-Rx 处理的是「重建之后图像有伪影」，SDUM 处理的是「k 空间欠采样」。两者接起来才是完整链路，而这条链上唯一没人校验的位置，正是「重建出来的图像是否让下游测量失真」。
- **与质检 Agent 的关系**：这篇给了三件可直接借的东西——仪器化工具集、不可变版本 + 回退、确定性报告核查；也划出了我们要越过的三条界：证据停在图像域、只有脑 T1 无 cine、完全不看下游测量。

## 8. 链接

- [arXiv 摘要页（v1）](https://arxiv.org/abs/2611.03996)
- [arXiv HTML 全文](https://arxiv.org/html/2611.03996v1)
- [原文 PDF](https://arxiv.org/pdf/2611.03996)
- [arXiv 源码包（LaTeX + 原始图）](https://arxiv.org/e-print/2611.03996)
- [作者项目页（含视频演示与完整报告）](https://itu-biai.github.io/measure-before-you-repair/)
- [作者代码仓库（MIT）](https://github.com/itu-biai/measure-before-you-repair)
- [中英全文精读](/pathology-atlas/learning/dx-rx-story.html)

**证据说明**：会议归属未核实。arXiv 注释写明 "Submitted to ISBI 2027"，但截至 2026-12-09 未检索到录用证据或论文集条目，因此只标「arXiv 预印本」。arXiv 页面标注许可为 CC BY 4.0；代码仓库为 MIT。本文是研究阅读材料，不是临床使用说明。
