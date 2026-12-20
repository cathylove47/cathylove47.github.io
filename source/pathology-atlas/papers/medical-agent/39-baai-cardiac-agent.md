# 39｜BAAI Cardiac Agent：多序列心脏专家 + 指南核验 + 自适应复核的完整 CMR 智能体

**论文**：Taiping Qu, Hongkai Zhang, Lantian Zhang, Can Zhao, Zifei Dong, ..., Ruifang Yan, Zhongyuan Wang, Tiejun Huang, Lei Xu, Henggui Zhang. *BAAI Cardiac Agent: An intelligent multimodal agent for automated reasoning and diagnosis of cardiovascular diseases from cardiac magnetic resonance imaging.* arXiv:2604.04078v2（2026-04-05 提交 v1，2026-12-08 修订 v2，Nature 系列稿件格式；录用与正式出版未核实）。主要单位为 **北京智源人工智能研究院（BAAI，黄铁军 / 王仲远 / 张恒贵组）** 与 **首都医科大学附属北京安贞医院放射科（徐磊组）**，联合河南医科大学第一附属医院、南充市中心医院、包头市中心医院四中心回顾性验证。

**定位**：面向完整临床心脏磁共振（CMR）报告工作流的多模态智能体系统——把「序列约束的任务图 + 确定性专家模块（4 套两阶段粗到细分割 + 两级 CDS/NICMS 疾病诊断 + 17 节段定量测量）+ 指南检索核验 + 按病例证据缺口触发的自适应影像复核」整合进基于 Hulu-Med + Qwen3-VL-8B-Instruct 的推理编排器，并开放全部 12 组权重与 1,003 例 NIfTI 评测集。

**精读核验**：依据 arXiv:2604.04078v2 HTML 全文（1.01 MB）通读摘要、正文 §1–§4、图 1–6、表 1–2 与 56 条参考文献（2026-12-18）；并对官方仓库 `qutaiping/Cardiac-Agent`（50 stars，`pushed_at=2026-12-07`，Apache 2.0 徽章，含 FastAPI Web 演示、Controller/Worker 架构、12 组 Hugging Face 权重 `TaipingQu/BAAI-Cardiac-Agent` 与公开测试集 `TaipingQu/CMRAgentEvalSet`）做了只读核查。**未在本地下载权重或运行推理**，下文指标均为论文与仓库自报。

**[打开中英全文对照精读页](/pathology-atlas/learning/baai-cardiac-agent-story.html)** — 摘要、正文 §1–§4、数据/代码声明、6 张正文原图、2 张正文表与 56 条参考文献逐段双语对照，附读前口径卡与术语速查。

## 原文摘要

> Cardiac magnetic resonance (CMR) interpretation integrates information across multiple sequences. We developed the BAAI Cardiac Agent combining sequence-specific expert models with guideline verification and adaptive image review. Retrospective evaluation included 2,789 patients from four hospitals, covering seven diagnostic categories and 16,843 examination-sequence combinations across 2,984 examinations. Disease screening yielded class-specific areas under the receiver operating characteristic curve (AUCs) of 0.938-0.980 internally and 0.804-0.918 externally. For left ventricular ejection fraction, mean absolute and root mean squared errors were 6.75 and 8.79 percentage points, respectively (Pearson r = 0.904). Across 204 paired examinations, six radiologists (two junior, two mid-career and two senior) preferred adaptive reports over fixed-pipeline reports in 52.5-74.0% of examinations across experience groups. Median estimated report completion times with the agent were 177-234 s. Among five models, the agent achieved the highest mean report quality (88.61-90.75/100) and reader-reported confidence scores (88.50-95.00) across groups.

*来源：arXiv:2604.04078v2 abs 页面摘要，逐字原文，未改写、未压缩。*

## 中文摘要

> 心脏磁共振（CMR）判读需要整合来自多个序列的信息。我们开发了 BAAI Cardiac Agent，将序列特异性专家模型与指南核验及自适应影像复核相结合。回顾性评估纳入了来自四家医院的 2,789 例患者，涵盖 7 种诊断类别以及 2,984 次检查中的 16,843 个“检查–序列”组合。疾病筛查的各类别受试者工作特征曲线下面积（AUC）在内部测试集中为 0.938–0.980，在外部验证集中为 0.804–0.918。对于左室射血分数（LVEF），平均绝对误差和均方根误差分别为 6.75 和 8.79 个百分点（Pearson $r = 0.904$）。在 204 次配对检查中，六名放射科医师（两名初级、两名中级、两名高级）在 52.5%–74.0% 的检查中更偏好自适应智能体报告而非固定专家流程报告。使用该智能体的中位预估报告完成时间为 177–234 秒。在五种模型对比中，该智能体在所有年资组中均取得了最高的平均报告质量评分（88.61–90.75/100）和阅片医师自报信心评分（88.50–95.00）。

*译文：对应上方英文摘要逐句对译，未增删核心数字。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 心脏磁共振判读需要整合多个序列的信息，临床报告流程复杂且耗时
现有做法 | 单一模型或固定专家流程难以覆盖多序列分割、疾病分型、定量测量与报告生成的全部环节
关键缺口 | 缺少能按病例证据缺口自动复核，并用指南对推理结果进行约束和核验的完整智能体
核心矛盾 | 既要保持多序列专家模块的确定性，又要让语言模型在临床工作流中编排与解释结果
本文切口 | 组合序列约束任务图、专用心脏专家模块、指南检索核验与自适应影像复核构建完整智能体
```

**图意说明**：这条链说明 BAAI Cardiac Agent 不是让单个视觉语言模型直接写报告，而是把专用专家、指南核验和按需复核编排成完整的临床阅片闭环。

### 论文框架图

```pipeline
输入 | 多序列 CMR 影像与患者检查信息
阶段一：任务编排 | 根据序列约束的任务图调度分割、疾病筛查、分型和定量测量专家模块
阶段二：专家推理 | 由专用模型完成粗到细分割、疾病诊断与节段定量，并汇总病例证据
阶段三：核验与复核 | 检索临床指南核验推理结果，并按证据缺口触发自适应影像复核
输出 | 结构化 CMR 报告、疾病诊断与定量结果，供放射科医师阅读和评估
```

**图意说明**：系统先按序列约束调度专家模型产出证据，再用指南核验并按缺口回看影像，最后汇总成报告；读图时注意「复核」是由病例证据缺口触发的反馈环节。

**原图图注中译**：Figure 1：BAAI Cardiac Agent 与传统 CMR 报告工作流总览。

## 论文 Figure 1 原图

![BAAI Cardiac Agent 与传统 CMR 报告工作流总览](/papers/medical-agent/39-baai-cardiac-agent-pipeline.webp)

> **原文图注（节选）**：Figure 1: Overview of the BAAI Cardiac Agent and conventional CMR reporting workflows.

*图源：arXiv:2604.04078v2 HTML 原始位图 `IDEA.png` 转 WebP，未重绘、未描摹；图内英文未替换。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**它不是又一个靠 VLM 直接看图吐报告的黑箱，而是把完整 CMR 临床阅片拆成「序列约束任务图 → 专用分割/筛查/分型/定量专家 → 指南检索核验 → 针对病例证据缺口再看图复核」的工程闭环，并在四家医院 2,789 例患者 + 6 名医师 204 例配对阅片上拿出完整临床评测，同时把 12 组专家权重和 1,003 例 NIfTI 评测集全部开源。**

四件最值得带走的事：

1. **序列约束 + 确定性执行 + 自适应复核**：先由任务图按可用序列（SAX/2CH/4CH cine、SAX LGE、Rest MPI）确定性调度专用专家，拿到定量指标与分级筛查结果后，再由基于 **Hulu-Med-7B + Qwen3-VL-8B-Instruct** 的智能体按证据缺口做自适应影像复核与指南核验。在 204 例配对盲评中，初/中/高年资医师在 **74.0% / 65.7% / 52.5%** 的检查中更偏好「自适应复核」而非「同样带指南核验的固定专家流水线」〔论文 §2.7、图 4〕。
2. **四中心真实队列与纵向随访验证**：内部北京安贞医院 2,134 例 + 外部三院（河南、南充、包头）655 例，共 2,984 次检查；CDS 内部 AUC **0.938–0.980**、外部 **0.804–0.918**；1,780 例临床报告对照中 LVEF MAE **6.75 个百分点**（$r = 0.904$）、LVEDV $r = 0.975$、LVESV $r = 0.980$；195 例纵向复查恶化筛查灵敏度 **85.7%**、NPV **96.9%**（仅漏 4/127 例）〔论文 §2.3–§2.5、表 1–2〕。
3. **工具调用 100% 精准 + 影像特征全面领跑**：3,290 条留出基准（1,610 条工具调用 + 1,680 条 VQA）上专家模块调用准确率达 **100%**；14 项 CMR 影像特征识别对比 20 个开源 VLM（含 Qwen3-VL-30B、Hulu-Med-32B、InternVL3-38B 等）在 LV 关键指标与心包积液/二尖瓣/静息灌注上大幅领先，影像所见 BERTScore F1 达 **0.9002**〔论文 §2.6、仓库 README〕。
4. **极其难得的完整开源与工程落地**：仓库不仅给 FastAPI + Controller/Worker 微服务演示，还直接公开了 **Hulu-Med + Qwen3-VL-8B VLM 权重、9 个两阶段分割权重、CDS/NICMS 权重**，外加 `TaipingQu/CMRAgentEvalSet`（1,003 个 NIfTI 公开评测集），而且工程里实现了**人工修正分割掩膜后免重跑分割直接重算功能指标**的闭环〔仓库 README〕。

**推荐理由**：对本站「心脏 MRI 与影像 Agent」专题来说，这篇是目前**开源完整度最高、最贴近国内多中心真实临床 CMR 流程**的系统级标杆。对比 [16｜MARCUS](/pathology-atlas/?domain=medical-agent&paper=16-marcus)（偏多模态心脏问诊与管理）、[27｜CineMA](/pathology-atlas/?domain=medical-agent&paper=27-cinema)（专注分割/分类骨干）和 [33｜BCER](/pathology-atlas/?domain=medical-agent&paper=33-bcer)（专注长程执行控制器），BAAI Cardiac Agent 直接把一整套可跑的 CMR 临床 Agent 底座端了出来。

## 2. 问题及研究位置

| 路线 | 代表 | 做法 | 与完整 CMR 临床报告的差距 |
|---|---|---|---|
| 单任务心脏模型 | nnU-Net、[27｜CineMA](/pathology-atlas/?domain=medical-agent&paper=27-cinema) | 单一分割、功能定量或疾病分类骨干 | 缺乏跨序列综合推理、指南核验与报告撰写闭环 |
| 通用医学 VLM | LLaVA-Med、MedM-VL、Qwen3-VL-30B | 直接看图生成文字报告 | 定量测量易幻觉，五模型医师盲评质量分明显落后 |
| 多模态心脏编排 | [16｜MARCUS](/pathology-atlas/?domain=medical-agent&paper=16-marcus)、[17｜CardioLens](/pathology-atlas/?domain=medical-agent&paper=17-cardiolens) | 多专家编排或揭示多序列 CMR 临床差距 | 未把两阶段多切面分割 + 17 节段定量 + 纵向随访 + 指南核验做成端到端可部署 CMR 系统 |
| **BAAI Cardiac Agent** | 本文（BAAI + 北京安贞医院） | 序列约束任务图 + 4 序列分割 + 两级 CDS/NICMS + 指南核验 + 自适应复核 | 外部验证 AUC 较内部下降约 0.06–0.13；LVEF MAE 6.75 pp 距临床金标准仍有误差；尚未引入 $k$ 空间重建质量前置门控 |

## 3. 核心方法和数据流

核心转换：把「让一个 VLM 一口气看懂多序列 4D 心脏数据并写出合规报告」拆解为**确定性序列专家层（算准数、分准病）+ 指南知识核验层（守规范）+ 条件触发的自适应影像复核层（补证据缺口）**。

在多模态智能体（Hulu-Med 视觉编码器 + Qwen3-VL-8B-Instruct 骨干）的监督微调阶段，模型以多序列图像 $\mathbf{I}$ 与历史上下文/工具返回 $\mathbf{C}$ 为条件，按自回归交叉熵最小化目标思考、工具调用动作与最终报告词元序列 $y_t$（补充材料公式）：

$$\mathcal{L}(\theta) = -\frac{1}{|\mathcal{T}|}\sum_{t\in\mathcal{T}} \log p_\theta\!\left(y_t \mid y_{<t},\,\mathbf{I},\,\mathbf{C}\right)$$

这里 $\mathcal{T}$ 为损失掩膜选中的助手响应词元集合（覆盖 `thoughts`、结构化 `actions` 工具调用 JSON 与自然语言 `value`），从而用同一套权重同时学会「何时该调哪个专家」「何时直接做 VQA」以及「如何在证据不足时追加看图复核」。

```pipeline
序列识别与排序 | 上传 DICOM / NIfTI 后由 Agent 自动识别序列类型（cine 2CH/4CH/SA、LGE SA、Rest MPI）并抽取关键心动周期帧
序列约束任务图 | 按当前检查实际具备的序列确定性路由至对应专家 Worker，避免缺失序列导致的幻觉调用
两阶段粗到细分割 | 4 套独立两阶段分割专家（SAX/2CH/4CH cine + SAX LGE）先粗定位再精细分割心肌与心腔，计算 LVEF/LVEDV/LVM 与 AHA 17 节段室壁厚度
两级疾病诊断 | 第一级 CDS（三切面 cine）区分 NH / IHD / NICM；第二级 NICMS（SAX+4CH cine + SAX LGE）细分为 HCM / DCM / RCM / ACM / 心肌炎
指南核验与自适应复核 | 结合 RAG 指南检索核查异常指标；若专家结论存在证据缺口或矛盾，触发 LMM 对关键切面做针对性二次视觉复核
报告生成与纵向对比 | 汇总定量表、分型与复核结论输出结构化 CMR 报告（Web 端支持导出 PDF）；若同患者存在历史检查，自动执行纵向恶化筛查
```

> [!TIP]
> 读懂这篇阅片实验最关键的一点：**对照组「固定专家流程」同样接了相同的专家模型和指南检索核验**，唯一变量就是是否开启「自适应影像复核」。高级、中级、初级医师依然在 52.5%、65.7%、74.0% 的病例中更偏好自适应版，说明增益来自「按证据缺口再看图」而不是「白嫖外部工具」。

> [!WARNING]
> **高年资医师的「临床免修改率」并不高**：在 204 例配对阅片中，高级、中级、初级医师评为 4 分（仅需措辞微调）或 5 分（无需修改）的比例分别为 **23.0%、42.6% 和 48.5%**〔论文 §2.7、图 4(b)〕。这说明系统目前最适合做**高起点的辅助初稿与纵向恶化初筛**（初级医师获益最大），距离高年资专家眼里的「完全免改签发」仍有明显差距。

## 4. 论文证据与实验范围

**1. 多中心队列规模（表 1）**：
- 总计 **2,789 例患者、2,984 次检查、16,843 个检查–序列组合**；内部北京安贞医院 2,134 例（男 72%，年龄 $47\pm 20$ 岁），外部三院（河南医科大学一附院、南充中心医院、包头中心医院）655 例（男 62%，年龄 $49\pm 18$ 岁），覆盖 NH、IHD、NICM（HCM/DCM/RCM/ACM/心肌炎）及 Others。

**2. 关键定量指标汇总**：

| 评测维度 | 核心设定 | BAAI Cardiac Agent 实测表现 |
|---|---|---|
| **多序列分割**（§2.2） | 4 序列各 180 例标注（内部测试 30 + 外部 30），对照 nnU-Net / MedSAM2 / CMR-FM 等 | 在内外部队列全部 4 种序列上均取得最高平均 DSC；外部 4 序列均取得最低平均 HD |
| **一级筛查 CDS**（§2.3.1） | 内部 $n=365$ / 外部多中心（三切面 cine） | 内部各类 AUC **0.938–0.980**（NH 0.980、IHD 0.938、NICM 0.960）；外部各类 AUC **0.804–0.918** |
| **二级分型 NICMS**（§2.3.2） | 内部 NICM $n=155$（SAX+4CH cine + SAX LGE） | 类别加权平均 AUC **0.965**、$F_1$ **0.834**（HCM 0.975/0.899、DCM 0.971/0.800、心肌炎 0.938/0.857） |
| **功能定量测量**（§2.4） | 内部 1,780 例对照临床报告（Bland–Altman） | LVEF MAE/RMSE **6.75 / 8.79 pp**（$r=0.904$）；LVEDV $r=0.975$；LVESV $r=0.980$；AHA 17 节段室壁厚度均值 MAE **1.75 mm** |
| **纵向恶化随访**（§2.5、表 2） | 内部 195 例配对复查（中位间隔 225 天，28 例恶化） | 灵敏度 **85.7%**（24/28）、特异度 **73.7%**、PPV **35.3%**、NPV **96.9%**（123/127）、平衡准确率 **79.7%** |
| **工具调用与 LMM**（§2.6） | 3,290 条基准（1,610 工具调用 + 1,680 VQA） | 工具调用准确率 **100%**；影像所见 BERTScore F1 **0.9002**（对比 18 个开源 VLM 均 $\le 0.851$） |
| **6 医师阅片评估**（§2.7） | 204 例配对 + 独立五模型盲评（单医师 ICC 0.84） | 偏好自适应版 **52.5%–74.0%**；报告质量 **88.61–90.75/100**、信心 **88.50–95.00** 均列五模型第一；中位预估完成时间 **177–234 s** |

## 5. 复现与审计重点

1. **代码与权重核查（2026-12-18）**：
   - 官方仓库 `https://github.com/qutaiping/Cardiac-Agent`（50 stars，`pushed_at=2026-12-07`，约 61.7 MB，README 标明 Apache 2.0，注意 GitHub API `license` 字段为 `null`）。
   - 架构为 FastAPI 后端（`:8005`）+ Controller 注册中心（`:30000`）+ 独立专家 Worker 进程（VLM/LLaVA、4 个分割、CDS、NICMS、metrics、MRG、RAG）。
   - Hugging Face 权重 `https://huggingface.co/TaipingQu/BAAI-Cardiac-Agent` 公开全部 12 组模型（最新 VLM 基于 `Hulu-Med-7B` + `Qwen3-VL-8B-Instruct`，另有 `legacy-llava` 分支对应旧版演示）；评测数据 `https://huggingface.co/datasets/TaipingQu/CMRAgentEvalSet` 含 1,003 个 `.nii.gz` 与全部 2D/3D API/Findings JSON。
2. **与你「心脏 MRI 重建 + 质检 Agent」方向的直接切入点**：
   - 该系统默认输入的 DICOM/NIfTI 已经是高质量临床重建图像，**没有任何 $k$ 空间欠采样或重建伪影前置质检机制**。
   - 由于它完整开源了分割 Worker、定量计算 Worker 和 VLM 编排层，你可以直接把欠采样重建（如 CineVN / SDUM / SGPnP）+ 物理噪声图（[74｜PICO-SNR](/pathology-atlas/?domain=mri&paper=74-pico-snr)）接在它最前端，定量测量「加速重建伪影如何传导到 LVEF 误差（6.75 pp 基线）与 CDS/NICMS 误诊」，甚至给它加一道「重建质量门控」工具。
3. **口径与局限审计**：
   - 纵向随访的 PPV 只有 **35.3%**（68 例阳性中 44 例为假阳性），论文将其明确定位为高 NPV（96.9%）的「排阴与优先复核队列分流器」，不能直接当自动告警结论。
   - 阅片完成时间（177–234 s）是医师**预估完成时间**（estimated completion time），而非前瞻性临床 PACS 真实计时。

## 6. 建议阅读顺序

1. 先点上方链接打开**中英全文对照精读页**，重点读「00 读前概念」与 §1、图 1，搞清三层架构（任务图 + 专家 + 自适应复核）。
2. 精读 §2.4–§2.7（图 3–4 与表 2），重点对比「固定流水线 vs 自适应复核」以及高/中/初级医师的可用性评分差异。
3. 直接对照 `qutaiping/Cardiac-Agent` 的 `app/services/heart_agent.py` 与 `serve/` 目录，确认各专家 Worker 的接口协议。

## 7. 前后关联

- **同方向心脏 MRI Agent**：与 [16｜MARCUS](/pathology-atlas/?domain=medical-agent&paper=16-marcus)（ECG+超声+CMR 跨模态心脏 Agent）和 [17｜CardioLens](/pathology-atlas/?domain=medical-agent&paper=17-cardiolens)（585 例多序列 CMR MLLM 评测）构成心脏 CMR Agent 三角对照。
- **底层心脏分割基线**：可把仓库里的 4 套两阶段分割 Worker 与 [27｜CineMA](/pathology-atlas/?domain=medical-agent&paper=27-cinema)（UKB 7.5 万例预训练骨干）在同一评测集上对比重复扫描一致性与 LVEF 误差。
- **上游重建与质检联动**：接上 [61｜CineVN](/pathology-atlas/?domain=mri&paper=61-cinevn) / [66｜MRBench](/pathology-atlas/?domain=mri&paper=66-mrbench) / [74｜PICO-SNR](/pathology-atlas/?domain=mri&paper=74-pico-snr)，可把「重建质量 → 下游心脏分割与诊断 Agent」打通成端到端闭环研究。

## 8. 链接

- [arXiv 论文（v2）](https://arxiv.org/abs/2604.04078)
- [arXiv HTML 全文](https://arxiv.org/html/2604.04078v2)
- [官方代码仓库（qutaiping/Cardiac-Agent）](https://github.com/qutaiping/Cardiac-Agent)
- [模型权重（Hugging Face）](https://huggingface.co/TaipingQu/BAAI-Cardiac-Agent)
- [公开评测集 CMRAgentEvalSet（Hugging Face）](https://huggingface.co/datasets/TaipingQu/CMRAgentEvalSet)
