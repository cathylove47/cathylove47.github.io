# 110｜CleanSlide：病理 VLM 的准确率里，有多少来自图像证据？

**论文**：Contamination, Prior, or Evidence? Decomposing and Training Evidence Use in Whole-Slide Vision-Language Models
**作者**：Wenhao Zhang、Zhongliang Zhou、Shiyuan Zhang、Yiqing Yang、Pinqiao Wang、Lehan Yang、Hanyin Wang、John Kang、Sheng Li
**发表**：arXiv:2609.32185（2026-09-26），录用状态未确认
**定位**：病理 VLM 通常只报准确率，但准确率会把数据污染、语言先验、图像证据混在一起。论文先给出一个动机实验：淋巴结转移预测里，多数公开病理 VLM 无论喂整张 WSI、标注病灶还是完全不给图，结果几乎不变；再给出基准 CleanSlide 与训练法 Pair-DPO。
**核验**：2026-12-02 读 arXiv 摘要页；未读全文，未见代码（摘要称将发布基准与代码）；数字为作者自报。

## 原文摘要

> Pathology vision-language models (VLMs) are conventionally evaluated by accuracy, but accuracy alone does not measure evidence use: it may conflate dataset contamination, prior knowledge, and image evidence. In a motivating study of lymph-node metastasis prediction, we found that most public pathology VLMs showed minimal differences when changing from feeding the models with whole-slide images, an annotated lesion, or no image at all. […] First, we present CleanSlide, a TCGA-based VQA benchmark designed to eliminate image- and question-side contamination. It contains 149K audited multiple-choice questions over 9,985 slides, with patient- and tissue-source-disjoint splits. […] Second, we propose Pair-DPO, a preference loss over counterfactual slide pairs from the same question and source. […] Experiments show that our method gains 15.29% from image evidence on the CleanSlide, compared with 2.81% for the best published model.

*来源：arXiv:2609.32185 摘要，节选。*

## 中文摘要

> 病理视觉语言模型（VLM）通常按准确率评测，但准确率并不能度量证据使用：它可能把数据集污染、先验知识与图像证据混在一起。在一项淋巴结转移预测的动机研究中，我们发现大多数公开病理 VLM 在「输入整张全切片图像」「输入标注病灶」「完全不给图」之间几乎没有差别。〔中间句：为分离这些因素，提出两项贡献〕其一，CleanSlide：基于 TCGA 的 VQA 基准，旨在消除图像侧与问题侧污染，含 9,985 张切片上 14.9 万道经审计的选择题，按患者与组织来源互不相交划分，每道题都审计选项捷径、题干泄漏、跨划分重复与盲解可解性。其二，Pair-DPO：在同一问题、同一来源的反事实切片对上的偏好损失，通过控制共有混杂因素，消去问题本身带来的信号，让图像证据成为偏好的来源。实验显示本方法在 CleanSlide 上由图像证据带来 15.29% 的增益，最优已发表模型仅为 2.81%。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 病理视觉语言模型快速增多，但通常只用问答准确率来衡量能力
现有做法 | 已有评测把准确率当作证据使用的代理，难以区分先验、污染与图像证据
关键缺口 | 多数公开病理 VLM 在喂整张 WSI、喂标注病灶与完全不给图时结果几乎不变
核心矛盾 | 模型答对可能来自数据污染或语言先验，而不是真正读取了切片图像证据
本文切口 | 提出 CleanSlide 基准与 Pair-DPO，把图像证据的贡献单独分离出来
```

**图意说明**：这条链指出病理 VLM 的准确率会把数据污染、语言先验与图像证据混在一起，因此需要专门基准与训练方法来量出模型到底用了多少图像证据。

### 论文框架图

```pipeline
模型输入 | TCGA 切片、经审计的选择题与同题同来源的反事实切片对
基准构建 | CleanSlide 按患者与组织来源互不相交划分，并审计选项捷径与题干泄漏
证据评测 | 比较不给图、换图与正常输入下的表现，量化图像证据带来的增益
偏好训练 | Pair-DPO 在同一问题、同一来源的反事实切片对上构造偏好损失
最终输出 | 得到更依赖图像证据的病理 VLM，并给出证据使用增益的量化评测
```

**图意说明**：先由 CleanSlide 建立能排除污染与捷径的评测，再用 Pair-DPO 把反事实切片对变成训练信号，最后用证据增益检验模型是否真的看图。

## 为什么入选趋势线

- **「幻觉」在 WSI 问答里的另一种说法**：模型答对不等于看了图。这条线与库内 [NHP](101-nhp.md)、[AQuA](100-aqua.md)（生成端的幻觉检测）呼应，把可信度问题从生成扩到理解端。
- **对 Agent 与选块方法是一把尺子**：[HistoSelect](15-histoselect.md)、[AdaptivePath](104-adaptivepath.md) 都声称答案「由病理医生一致的区域支撑」，CleanSlide 的做法（盲解、去图、换图）能直接检验这些声称。
- **训练端的新意**：Pair-DPO 的偏好对由「同题、同来源、发现相反且已核实」的两张真实切片构成，既不引入编辑伪影，也避免弥漫/分级特征（浸润、坏死、分级）上难验证的标签。
- 同期还有只读摘要的 PathAgentBench（arXiv:2607.19261）：测多倍率取证；二者都显示评测重点在从「答对」转向「取证」。

## 可以想的 idea

1. **本页判断**：把「去图 / 换图」的差值当作报告项，对 [AdaptivePath](104-adaptivepath.md)、[HistoSelect](15-histoselect.md) 的选块做同样检验——换成随机块后掉多少？掉得少说明模型在用先验。
2. **本页判断**：Pair-DPO 依赖「相反发现的真实切片对」，对 Gleason/分级这类序数标签可扩展成有序偏好；这与 [PRISM2](103-prism2.md) 用对话改写报告的数据构造形成两条互补路线，值得对比谁更少引入噪声标签。

## 链接

- 论文：<https://arxiv.org/abs/2609.32185>
- 代码：摘要称将发布，2026-12-02 未检索到仓库
- 相关：<https://arxiv.org/abs/2607.19261>
