# 28｜FactCheXcker：把报告里的数字从语言模型手里拿走，交给工具去测

**论文**：Alice Heiman, Xiaoman Zhang, Emma Chen, Sung Eun Kim, Pranav Rajpurkar. *FactCheXcker: Mitigating Measurement Hallucinations in Chest X-ray Report Generation Models.* Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR), 2025, pp. 30787–30796。DOI 未核实（CVF 页面未列）；arXiv:2411.18672（v1 2024-11-27，v2/v3 2025-05-30 / 2025-06-02，注释 "Accepted to CVPR 2025"）。

**定位**：不改模型、不重训、不动权重，只在报告生成之后接一条三步流水线——把报告里「测什么」抽成查询，把查询编译成调用检测/分割工具的 Python 代码，再把测出来的值写回报告。论文只做一件事：用气管插管（ETT）到隆突的距离，证明这条「查询—代码—更新」路线能把测量幻觉压下去。

**精读核验**：正文、5 张图、10 张表与 48 条参考文献取自 CVF 开放获取正式版 PDF（10 页）；提示词与补充实验取自同一会议的补充材料 PDF。图 1–4 由 PDF 矢量页按 300 dpi 渲染后裁切、图 5 为 PDF 内嵌位图直接提取，均转 WebP。代码结论来自 2026-12-09 只读克隆 `github.com/rajpurkarlab/FactCheXcker`（MIT，commit `c2e1025`，2025-12-30 最后推送）。**未运行任何代码、未下载权重、未用 GPU**；所有结果数字均为论文自报，个别数字用仓库里的 `results/*.csv|json` 做过只读复核，差异写在 §5。

**[打开中英全文对照精读页](/pathology-atlas/learning/factchexcker-story.html)** — 摘要、正文 6 节、补充材料 A–E、5 张图、10 张表与 48 条参考文献逐段双语对照，附术语表与「三个指标三套分母」口径卡。

## 原文摘要

> Medical vision-language models often struggle with generating accurate quantitative measurements in radiology reports, leading to hallucinations that undermine clinical reliability. We introduce FactCheXcker, a modular framework that de-hallucinates radiology report measurements by leveraging an improved query-code-update paradigm. Specifically, FactCheXcker employs specialized modules and the code generation capabilities of large language models to solve measurement queries generated based on the original report. After extracting measurable findings, the results are incorporated into an updated report. We evaluate FactCheXcker on endotracheal tube placement, which accounts for an average of 78% of report measurements, using the MIMIC-CXR dataset and 11 medical report-generation models. Our results show that FactCheXcker significantly reduces hallucinations, improves measurement precision, and maintains the quality of the original reports. Specifically, FactCheXcker improves the performance of all 11 models and achieves an average improvement of 135.0% in reducing measurement hallucinations measured by mean absolute error. Code is available at https://github.com/rajpurkarlab/FactCheXcker.

*来源：CVPR 2025 正式版 PDF 摘要，逐字原文，未改写、未压缩。*

> [!NOTE]
> arXiv v3 的摘要末句是 "improves the performance of 10/11 models"，CVF 正式版是 "all 11 models"。本页按所读的 CVF 版翻译。差异本身有信息量：表 4 显示 RadFM 的 MAE 从 0.65 升到 1.04、Composite 从 8.12 升到 11.56，是唯一变差的模型——「all 11」指的是精确率一列。

## 中文摘要

> 医学视觉语言模型常常难以在放射报告中生成准确的定量测量，由此产生的幻觉削弱了临床可信度。我们提出 FactCheXcker：一个模块化框架，它借助改进后的「查询—代码—更新」范式（query-code-update）消除放射报告测量中的幻觉。具体而言，FactCheXcker 使用专门的模块与大语言模型的代码生成能力，去求解那些依据原始报告生成的测量查询。抽取出可测量的发现之后，结果被写入一份更新后的报告。我们在气管插管位置上评估 FactCheXcker——该测量平均占报告测量总数的 78%——使用 MIMIC-CXR 数据集与 11 个医学报告生成模型。结果显示，FactCheXcker 显著减少幻觉、提升测量精度，同时保持原始报告的质量。具体来说，FactCheXcker 改善了全部 11 个模型的表现，在以平均绝对误差衡量的「减少测量幻觉」上平均改善 135.0%。代码见 https://github.com/rajpurkarlab/FactCheXcker。

*译文：对应上方 CVF 版英文摘要逐句对译，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 放射报告生成模型常需输出定量测量，如气管插管位置
现有做法 | 医学视觉语言模型直接生成报告数字，容易产生测量幻觉
关键缺口 | 语言模型不擅长精确测量，缺少把报告中的测量需求交给工具核验的机制
核心矛盾 | 报告既需要自然语言表达，又要求数值可靠可核查
本文切口 | 在报告生成后接查询—代码—更新流水线，由工具测量并写回报告
```

**图意说明**：这条链把测量幻觉问题定位到“语言模型不该负责精确数字”这一环节。FactCheXcker 不改模型本身，而是在生成之后追加查询、代码执行与写回三步。

### 论文框架图

```pipeline
输入 | 模型生成的原始放射报告与对应胸片
查询生成 | 从报告中抽取可测量发现，生成待求解的测量查询
代码生成 | 用大语言模型把查询编译成调用检测/分割工具的 Python 代码
工具执行 | 运行工具得到测量结果，例如气管插管到隆突的距离
报告更新 | 把测得的数值写回原报告，得到修正后的报告
输出 | 减少测量幻觉、保留原有报告质量的更新报告
```

**图意说明**：原始报告先被解析成测量查询，再转成可执行代码调用检测/分割工具，最后把测量值写回报告。语言模型只负责生成查询与代码，具体数字由工具计算，因此可核查。

**原图图注中译**：图 1：FactCheXcker 流水线示意，采用“查询—代码—更新”范式缓解胸片报告生成模型中的测量幻觉。

## 论文 Figure 1 原图

![FactCheXcker 三步流水线](/papers/medical-agent/28-factchexcker-pipeline.webp)

> **原文图注**：Figure 1. An illustration of FactCheXcker pipeline, which uses a query-code-update approach to alleviate measurement hallucinations in chest X-ray report generation models.

*图源：CVF 正式版 PDF 第 1 页右栏矢量图，300 dpi 渲染后裁切、转 WebP，未重绘、未描摹。图中文字（Original Report / Query Generator / Executable Code / Updated Report 等）均为原文内容。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**报告里的数字不该由语言模型写，应该由工具去测；语言模型只负责「把报告翻译成计算需求」和「把计算结果翻译回报告」。** 在 MIMIC-CXR 的 2,288 次检查、11 个报告生成模型上，ETT 测量 MAE 平均从 1.93 cm 降到 0.82 cm；失败率（误差 > 1.5 cm）的 11 模型平均从 52.7% 降到 13.8%——论文自己只说「几乎减半」，实际是按图 4 标注算出来的下降幅度更大〔论文 表 4、图 4，均值为本站按图上 11 组数字计算〕。

- **问题**：报告生成模型能写出「气管插管终止于隆突上方 2.3 cm」这样的句子，但 2.3 这个数是语言模型「说」出来的，不是「量」出来的。有效测量要求同时完成五件事——识别可测量发现、确认它在图里、定位它、找到解剖标志、做尺寸换算——而端到端模型没有为任何一件专门设计。
- **做法（三步）**：① **查询生成器**用 GPT-4o mini 从报告里抽出「measure the distance between the endotracheal tube and the carina」这样的查询；② **代码生成器**把查询与一份 API 参考一起交给 LLM，让它写出调用 `find` / `distance` 等函数的 Python，再由解释器真正执行；③ **报告更新器**把结果写回句子，对象若是幻觉就整条删掉，并按 5 ± 2 cm 指南判断位置是否需要提示重新调整。
- **门控**：只有当原始报告提及 ETT 时才改写。所以召回率在更新前后完全不动——所有提升都来自精确率与测量值，而不是「把漏报补回来」。
- **工具**：`exists` 用 ResNet-50+（10,000 张 MIMIC-CXR 训练样本，30 epoch）；`find` 用 CarinaNet+（22 家医院 1,100 张私有胸片微调）；分割用 TorchXRayVision 的 ChestX-Det（14 个解剖区）；像素到 cm 用 DICOM 像素间距。
- **结果（论文自报）**：ETT 存在精确率 0.49 → 0.65；测量 MAE 1.93 → 0.82（平均改善 135%）；Composite 7.25 → 2.54（186%）；位置精确率 0.84 → 0.94。GPT4V 的失败率从 90.0% 降到 12.5%；11 个模型平均从 52.7% 降到 13.8%（此均值为本站按图 4 的 11 组数字计算，论文正文只写「几乎减半」）。

**推荐理由**：这是目前与我们「用确定性工具否决语言模型输出」最直接相关的一篇，而且它把这件事做成了**可插拔的接口**而不是一个新的训练目标。可直接借走的三样：① 把「报告→计算需求」和「计算结果→报告」拆成两次 LLM 调用、中间夹一层可执行代码；② 用显式的空列表分支（`if not carina_objects: return "..."`）把「对象不存在」与「测值为零」分开；③ 用返回值而不是提示词驱动报告改写。它缺的正是我们要补的那一环：**它只换测量值，不给测量打可信度，也不看下游临床结论**——工具测错了，报告就自信地写错值。失败案例分析里 60% 是「管子误识别」、35% 是「隆突被遮蔽」，恰好都落在「该给这个测量标一个不可信」的位置上。

## 2. 问题及研究位置

| 路线 | 代表 | 解决什么 | 剩下的问题 |
|---|---|---|---|
| 端到端报告生成 | CheXpertPlus、CheXagent、MAIRA-2、RadFM | 生成流畅、结构完整的报告 | 数字靠语言先验「编」，越具体的值越危险 |
| 事后事实核查 | FacTool、ProgramFC、FActScore | 判断陈述是否有依据 | 面向开放文本，没有「重新测一遍」这一步 |
| 多模态幻觉检测 | CHAIR、POPE、NOPE | 二值化对象是否存在 | 不处理数值；POPE 需要对模型提问，闭源 API 场景不可用 |
| LLM + 外部 API | HuggingGPT、ViperGPT | 用代码调用工具扩展能力 | 面向自然图像与开放任务，没有医学测量与指南 |
| 单任务专用模型 | CarinaNet 类 | 在固定任务上做准 | 只能回答一个问题，不能读懂报告要问什么 |
| **FactCheXcker** | — | 从报告抽取需求 → 写代码 → 调工具 → 改写报告 | 只有 ETT 一个任务；不给测量打可信度；依赖视觉工具精度 |

与用户工作的关系：这条流水线的形状——**「LLM 只做翻译，数值交给工具」**——与质检 Agent 的「证据必须来自工具返回」同源。差别在于它止步于「把值改对」：更新后的报告是一个**没有不确定性标注**的确定句。「2.7 cm」和「工具置信度 0.4 的 2.7 cm」在它这里没有区别。而表 5 的失败率说明，剩下那 10–23% 的病例正是工具本身错了的地方——这恰好是我们「提示哪些测量不可信」要覆盖的区域。

> [!NOTE]
> 论文把幻觉分成「对象幻觉」与「测量幻觉」两类，但明确说本文只做后者（§3.1），理由是「更普遍、更迫切需要」。存在任务只在 §5.2 顺带评估，且只报精确率——因为门控决定了它不可能改善召回。

## 3. 核心方法和数据流

核心转换：把「这个数字对不对」这个需要视觉判断的问题，拆成**「报告要问什么」→「用什么函数组合回答」→「执行得到数值」→「把数值写回句子」**四步，中间两步由 LLM 完成但**不产生数值**，数值只可能来自工具返回值。

```pipeline
读报告 | 查询生成器（GPT-4o mini）只看文本，输出若干「measure …」查询；报告没提 ETT 就返回空串，后续步骤全部跳过
写代码 | 代码生成器收到查询 + API 参考（exists / find / distance / width / height / diameter / dimensions / within），写出 `def get_result(cxr_image)`，要求对空列表显式返回「not present」
执行 | Python 解释器真正运行这段代码；每次 `find` 调 CarinaNet+ 输出隆突与 ETT 尖端的 $(x,y)$，`distance` 用像素间距把 $\Delta x,\Delta y$ 换算成 cm 后取欧氏距离
判读 | 规则：$3\le d\le 7$ cm 判为 correct，否则 incorrect（作者明说 GPT-4o mini 判不准阈值方向，所以不用模型）
改写 | 报告更新器把新值写进原句，矛盾处删改，并按指南加「建议调整位置」之类措辞；其余句子原样保留
```

指标一侧有两个式子值得写清。MAE 的定义论文只给了文字，这里按正文口径补全：

$$
\mathrm{MAE}=\frac{1}{N}\sum_{i=1}^{N}\left|\hat{m}_i-m_i\right|,\qquad \hat{m}_i=0\ \text{若模型未给出数值}
$$

$N$ 是真值报告含具体测量的样本数，$\hat{m}_i$ 是模型（或更新后报告）给出的厘米值，$m_i$ 是真值。关键在于那个补零约定：漏报不会被排除，而是按「报了 0 cm」计入误差——这让指标对假阴性极敏感。论文的编号公式只有一个：

$$
\mathrm{COMPOSITE}=\frac{\mathrm{MAE}}{\mathrm{F1\text{-}SCORE}}
$$

F1 = 1 时它退化为 MAE；F1 越低，分母越小，同样的测量误差被放大得越多。于是「测不准」与「说不全」被合成一个惩罚项，越低越好。

> [!TIP]
> 把这条流水线想成**看病时的化验单**：医生（LLM）负责决定开哪几项检查、并把结果翻译成病历里的话；但化验数值只能来自检验科（工具），医生不能自己编一个血红蛋白。FactCheXcker 的关键设计是「化验单是代码」——它可执行、可复现、可审计，而不是一段自然语言的请求。

> [!WARNING]
> 「改善 135%」不是「改善了 135 个百分点」。论文的改善率定义为 $(v_{\text{orig}}-v_{\text{upd}})/v_{\text{upd}}$，分母是**更新后的值**。代入 CheXagent 的 1.98 → 0.68：$(1.98-0.68)/0.68=191.2\%$，与表中 191.0% 吻合。所以 135% 只说明新误差约为旧误差的 $1/2.35$。

## 4. 论文证据与实验范围

![11 个模型的可测量发现分布](/papers/medical-agent/28-factchexcker-radar.webp)

> **原文图注**：Figure 2. Distribution of measurable findings across different models. The radial axis shows the percentage of each finding type relative to the total measurable findings for each model. Notably, endotracheal tubes (shown in red) represent, on average, 78% of measurements across all models. The remaining categories account for an average of 12.1%, 8.4%, 0.7%, and 0.5% of measurements, respectively.

*图源：CVF 正式版 PDF 第 2 页矢量图，300 dpi 渲染后裁切、转 WebP，未重绘。读法：顶点是模型不是类别（含 GroundTruth 顶点）；红线（ETT）在 GPT4V、CheXagent、MedVersa 上接近 100%，在 VLCI、RadFM 上掉到 30–45%——「ETT 占比高」只说明有大量数值可测，并不预言测得准。*

**主表（表 4，MIMIC-CXR 测试集，2,288 次检查、182 例提及 ETT）**

| 模型 | 存在精确率 原始→更新 | MAE 原始→更新 | MAE 改善 | Composite 原始→更新 | 位置精确率 原始→更新 |
|---|---|---:|---:|---:|---|
| CheXagent | 0.70 → 0.76 | 1.98 → 0.68 | 191% | 4.12 → 1.39 | 0.85 → 0.90 |
| CheXpertPlus | 0.64 → 0.68 | 1.44 → 0.66 | 118% | 2.09 → 0.92 | 0.90 → 0.94 |
| Cvt2distilgpt2 | 0.71 → 0.72 | 3.82 → 0.89 | 329% | 6.37 → 1.46 | 0.73 → 0.88 |
| GPT4V | 0.20 → 0.58 | 2.35 → 0.39 | 503% | 11.19 → 1.22 | 1.00 → 1.00 |
| LLM-CXR | 0.08 → 0.58 | 2.41 → 0.91 | 165% | 18.54 → 1.65 | 0.74 → 0.97 |
| MAIRA-2 | 0.63 → 0.68 | 1.43 → 0.99 | 44% | 2.01 → 1.34 | 0.76 → 0.91 |
| MedVersa | 0.73 → 0.80 | 1.07 → 0.86 | 24% | 1.49 → 1.13 | 0.84 → 0.94 |
| RGRG | 0.50 → 0.60 | 1.58 → 0.76 | 108% | 2.51 → 1.09 | 0.77 → 0.96 |
| RaDialog | 0.67 → 0.69 | 0.99 → 0.86 | 15% | 1.43 → 1.23 | 0.81 → 0.92 |
| RadFM | 0.28 → 0.47 | 0.65 → 1.04 | **−38%** | 8.12 → 11.56 | 1.00 → 1.00 |
| VLCI | 0.25 → 0.54 | 3.50 → 0.98 | 257% | 21.88 → 4.90 | 0.80 → 0.88 |
| 平均 | 0.49 → 0.65 | 1.93 → 0.82 | 135% | 7.25 → 2.54 | 0.84 → 0.94 |

**失败率（图 4，误差 > 1.5 cm 记为失败）**

按图 4 的横轴顺序列出：

| 模型 | 原始 | 更新 |
|---|---:|---:|
| CheXpertPlus | 67.4% | 13.8% |
| GPT4V | 90.0% | 12.5% |
| MAIRA-2 | 37.6% | 14.8% |
| CheXagent | 68.2% | 10.6% |
| RaDialog | 18.8% | 13.3% |
| Cvt2distilgpt2 | 46.9% | 11.5% |
| MedVersa | 29.8% | 14.5% |
| LLM-CXR | 75.3% | 15.5% |
| RadFM | 44.4% | 11.1% |
| VLCI | 40.9% | 22.7% |
| RGRG | 59.9% | 11.8% |
| 平均（本站计算） | 52.7% | 13.8% |

**参考的实验范围**

- **任务只有一个**：ETT 到隆突的距离。论文用图 2 论证这个选择——ETT 平均占模型报告测量的 78.3%，真值里占 61%。选它不是随意的，但也意味着**没有任何第二任务**的证据。
- **数据一个**：MIMIC-CXR 2.0.0（2,288 次检查、182 例 ETT）。外部验证只有一个 CheXpert Plus 小集（表 8），重叠的含管报告只有 4–18 份——方向可信、幅度不可信。
- **工具精度是上限**：CarinaNet+ 在 MIMIC 测试集上的 MAE 是 0.94 cm（表 2），而更新后各模型的 MAE 落在 0.39–1.04 cm。也就是说，多数模型已经贴近工具本身的下限，剩下的误差主要是视觉模块的误差。
- **分层分析**（表 7）：按性别、年龄段、是否有对照、指征类型分层，结论方向一致；但「性别未知」「年龄未知」子群的 MAE 明显更差（1.15 vs 0.82），说明元数据缺失往往伴随更难的影像。
- **门控消融**（表 10）：若不看报告、对所有图像都跑一遍，精确率只从 0.49 升到 0.57，再也上不去（因为 11 个模型共用同一个检测器，精确率被钉死在 0.57），Composite 的「改善」被放大到 546%——这个数不能与表 4 的 186% 比。

> [!CAUTION]
> 三个指标的分母完全不同。存在精确率在**全部 2,288 份报告**上算；测量 MAE 在**真值含测量（约 181 例）**的样本上算，且模型没给值时补 0；位置精确率在**模型报告提及 ETT** 的样本上算。混读会得出互相矛盾的数字。

> [!WARNING]
> 位置精确率接近饱和（0.84 → 0.94）有一半是同义反复：真值的位置标签是「按 3–7 cm 规则从真值测量推出来的」，而流水线判位置也用同一条规则。它衡量的是「测量是否落进区间」，不是「临床判断是否正确」。

## 5. 复现与审计重点

### 代码与可复现性

只读核对 `github.com/rajpurkarlab/FactCheXcker`（clone 于 2026-12-09，commit `c2e1025efb9290408fe5d1e0eed78ad97ca0cc81`，2025-12-30 最后推送；仓库约 33 MB）：

| 核对项 | 实际情况 |
|---|---|
| 目录结构 | 根目录 `FactCheXcker.py`（三步主干）、`api.py`（`CXRObject` / `CXRSegmentation` / `CXRImage` / `CXRModuleRegistry`）、`llm.py`（Azure OpenAI 客户端）、`helpers.py`、`constants.py`；`tools/{exists,find,segment}.py`；`models/{LitResnet,ETTModel,CarinaNet/}`；`prompts/`（5 个提示词 + 1 份 Radiopaedia 指南 + 2 份 API 说明）；`configs/config.json`；`results/`（缓存、11 模型输出、指标 JSON、LaTeX 表）；`examples/`（3 张图 + 3 份报告） |
| 训练脚本 | **有模型定义与训练工具，没有端到端训练入口**。`models/LitResnet.py` 是 ResNet-50 的 Lightning 模块（含 CIFAR-10 模板残留），`utils/fine_tune_helpers.py`、`utils/training_helper.py` 是 CarinaNet 的微调/验证工具，但**没有任何 `__main__` 或 train 命令**；论文的 30 epoch / OneCycleLR 配置只写在正文 |
| 推理脚本 | 有：`FactCheXcker.run_pipeline(cxr_image)` 与 notebook `factchexcker_examples.ipynb`。但脚本硬编码 `checkpoints/finetuned_carinanet.pth`、`checkpoints/ett-resnet-30epoch.ckpt`，这两个文件**不在仓库**（`.gitignore` 第 2 行 `checkpoints/`） |
| 权重 | **不发布**。README 未给下载链接；`constants.py` 里五个路径全是 `<Update Here!>` 占位符 |
| LICENSE | MIT（Copyright 2025 Rajpurkar Lab / Harvard Medical AI） |
| 论文数字能否重造 | 部分可以。`results/metrics/MIMIC-MODEL-GUIDED.json` 与表 4、表 5、表 6 抽查逐格一致（11 行的位置精确率全部核对过；Composite 也确实等于 MAE/F1，如 CheXagent $0.68/0.49=1.39$）；`results/mimic/update-model-guided/update-model-guided.csv` 有 25,168 行（11 模型 × 2,288 例）。但**没有 checkpoint 就无法重跑**，只能复算已有数字 |

**只读复算发现的三处不一致**（都以论文/仓库为准，不替它修正）：

1. **MAE 的口径对不上 CSV**。按 CSV 里「`present=True` 且 `gt_measurement` 非空」的行逐例复算，CheXagent 的 MAE 是 0.739（n=66），论文与 `MIMIC-MODEL-GUIDED.json` 都写 0.68；把全部 181 行零值填充后算是 2.867，对应表里的「原始」1.98 也不吻合。说明最终指标不是在 `update-model-guided.csv` 上直接算的，中间还有一层筛选或额外的 overlap 定义（json 里另有一个 `num_measurement_overlap` 字段，CheXagent 为 33），而这一步没有脚本。差 0.06 cm 量级不大，但**复现时无法从 CSV 反推出表里的数**，这是最容易卡住的地方。**这是复现时最容易卡住的地方**。
2. **正文与图 4 的失败率不一致**。§5.3 写「GPT4V 从 77.5% 降到 22.5%」，图 4 标注是 90.0% → 12.5%。用 CSV 按「误差 > 1.5 cm」复算：只在更新后确实给出数值的行上算是 10.0%（与图 4 的 12.5% 接近），把 181 行全部零值填充后算是 75.1%。这些数字互不相同，说明正文那句用的既不是图 4 的口径、也不是 CSV 的任何一种简单口径。本站只按图 4 与 CSV 的排序引用，不引用 77.5/22.5。
3. **代码有三处小缺陷，直接跑会挂**。`FactCheXcker.validate_report()` 里 `update.replcae(":", "")` 拼错；`CXRImage.segment()` 调用 `self.cache`，而 `cache` 参数在 `__init__` 里被注释掉了；`CXRImage.within()` 缩放完坐标后直接 `return None`。这三处都不在主路径上（`run_pipeline` 不调 `validate_*`，`segment` 只在配置里启用时才用），但说明仓库是「发布版」而不是「干净可跑版」。

> [!TIP]
> 若要把它接到我们的线路上，最小改动是**给工具返回值加一个可信度字段**，而不是改提示词：让 `find` 同时返回定位置信度（CarinaNet+ 本身就有 confidence），让报告更新器在低置信时把句子写成「约 X cm（工具置信度低，建议复核）」。因为整条链路只依赖「返回一个字符串」，加字段不需要改循环，也不需要重新训练。

- **环境**：`requirements.txt` 里混入了从 conda/macOS 本地路径直接导出的 `file://` 包（如 `numpy @ file:///Users/runner/...`），**不能直接 pip install**；`environment.yml` 是 `factchexcker` 的 conda 导出，Python 3.10，相对可用。
- **外部依赖**：查询生成与报告更新需要 Azure OpenAI（`llm.py` 只有 Azure 客户端；`constants.py` 里 `OPENAI_API_VERSION` / `OPENAI_AZURE_ENDPOINT` / `OPENAI_MODEL_NAME` 全是占位符）。所以完整复现是「本地工具 + 外部 API」混合。
- **数据**：MIMIC-CXR 需 PhysioNet 认证；CarinaNet+ 的私有 1,100 张（22 家医院）不公开——这是「工具精度不可复现」的硬边界。

![成功案例与四类失败案例](/papers/medical-agent/28-factchexcker-cases.webp)

> **原文图注**：Figure 5. FactCheXcker Case Studies. (Left) Given an input image and an initial model-generated report, FactCheXcker generates queries for the code generator, which synthesizes a program. This program is then executed using a Python interpreter to produce the output. The update module leverages this output to generate an updated report with accurate measurements. (Right) Failure cases include tube misidentifications and obscured carina landmarks.

*图源：CVF 正式版 PDF 第 8 页内嵌位图直接提取（无矢量版），未重绘。左侧代码里那两行 `if not carina_objects: return "carina not present in the image."` 是补充材料提示词强制要求的空值分支——它让「对象不存在」与「测值为零」不会被混为一谈。右侧四个失败案例全部是「点画错了」（绿点隆突、红点 ETT），没有一个来自代码或改写环节。*

- **建议审计顺序**：① 先只跑 `exists` 与 `find`（不依赖 API），用 `results/mimic/cache/` 里的预计算结果核对；② 复算 `MIMIC-MODEL-GUIDED.json` 与表 4 是否逐格一致；③ 再打通 LLM 两段（需要 key）；④ 最后才谈失败率口径。

## 6. 建议阅读顺序

1. 图 1 + §3.2：先看清三步接口。注意「可执行代码」框里那几行是真的 Python，不是伪代码。
2. 补充材料 A 的五个提示词：这是全文唯一给出实现细节的地方，尤其是「空列表要返回 not present」这一条，它决定了「对象不存在」与「测值为零」不会被混淆。
3. 表 2 + 表 3：工具本身有多准。读完后应该记住「MAE 0.94 cm」这个下限，再看表 4 时就不会误读。
4. 表 4：主结果。先验算一遍 191% 是怎么来的，再去看 135%。
5. 图 3 + 图 4：改进发生在长尾而不是整体平移——这是临床最关心的部分。
6. §5.5 + 图 5：失败模式的分布（60% 管子误识别、35% 隆突遮蔽、5% 旋转）直接界定了这条流水线的能力上限。
7. 表 10：门控消融，理解「为什么不干脆对所有图像都跑一遍」。

## 7. 前后关联

- **Dx-Rx（医疗 Agent 23）**：同样把「测量」从多模态模型手里拿走交给确定性工具，但 Dx-Rx 处理的是「图像有伪影」，FactCheXcker 处理的是「报告里的数字不对」。两者都没有给测量打可信度——这是共同缺口。
- **MedQ-Bench（26）**：提供的是「VLM 自己看图能不能判出图像质量」的基线；FactCheXcker 提供的是「绕过 VLM、直接让工具测」的对照。两者拼起来正好回答「VLN 直接判别 vs 读工具测量」哪个更可靠。
- **CineMR / ORION 类「测量→报告」工作**：FactCheXcker 是反方向——从报告倒推该测什么。把两者接起来，就是「先测量、再写报告、再回头核对报告里的数字」的闭环。
- **SDUM（MRI 39）/ CineVN（MRI 61）**：那边关心「重建出来的图像是否失真」，这边关心「报告里的数字是否失真」。中间那一层——「重建失真如何传导到测量失真」——两边都没做，这正是质检 Agent 的位置。
- **与质检 Agent 的关系**：这篇给了三件可直接借的东西——可执行代码作为中间层、空值分支显式化、返回值驱动改写；也划出两条我们要越过的界：不给测量打可信度、不看下游临床结论。

## 8. 链接

- [CVF 开放获取页面](https://openaccess.thecvf.com/content/CVPR2025/html/Heiman_FactCheXcker_Mitigating_Measurement_Hallucinations_in_Chest_X-ray_Report_Generation_Models_CVPR_2025_paper.html)
- [CVF 正式版 PDF（10 页）](https://openaccess.thecvf.com/content/CVPR2025/papers/Heiman_FactCheXcker_Mitigating_Measurement_Hallucinations_in_Chest_X-ray_Report_Generation_Models_CVPR_2025_paper.pdf)
- [补充材料 PDF](https://openaccess.thecvf.com/content/CVPR2025/supplemental/Heiman_FactCheXcker_Mitigating_Measurement_CVPR_2025_supplemental.pdf)
- [arXiv 摘要页（v3）](https://arxiv.org/abs/2411.18672)
- [作者代码仓库（MIT）](https://github.com/rajpurkarlab/FactCheXcker)
- [中英全文精读](/pathology-atlas/learning/factchexcker-story.html)

**证据说明**：会议归属以 CVF 开放获取页面与 arXiv 注释（"Accepted to CVPR 2025"）为准，页码 30787–30796 来自 CVF 页面著录。CVF 页面声明「除水印外与录用版一致，最终出版版见 IEEE Xplore」，未声明 CC 许可，版权归作者或其他权利人所有；代码仓库为 MIT。本文是研究阅读材料，不是临床使用说明。
