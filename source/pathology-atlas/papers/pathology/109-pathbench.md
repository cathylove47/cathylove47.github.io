# 109｜PathBench：32 个基础模型、41 个任务的统一线性探测基准——头部模型差别不显著，模型大小不预测效果

**论文**：A benchmark study of vision and pathology foundation models for computational pathology
**作者**：Rohan Bareja、Francisco Carrillo-Perez、Yuanning Zheng、Marija Pizurica、Tarak Nath Nandi、Lu Tian、Jeanne Shen、Ravi Madduri、……、Olivier Gevaert（斯坦福大学等）
**发表**：Nature Communications 17:9012，2026（2026-07-24 在线；2025-09-09 收稿，2026-07-08 接收）
**定位**：把通用视觉模型（VM）、通用视觉语言模型（VLM）、病理视觉模型（Path-VM）、病理视觉语言模型（Path-VLM）放进同一冻结特征 + 线性探测协议，在 TCGA 与外部/域外数据上比较，并用 bootstrap Wald 检验判断差异是否显著。
**核验**：2026-12-02 读 Nature 页面（摘要、引言、结果前半、代码可用性、收稿日期）；结果后半（集成、规模分析细节）未逐段读；未运行代码。

## 原文摘要

> To advance precision medicine in pathology, artificial intelligence (AI)-driven foundation models must generalize across diverse datasets, tissues, and clinical tasks. However, their comparative performance and generalizability in computational pathology remain incompletely characterized. Here, we benchmark 32 AI foundation models across four categories, including general vision models (VM), general vision-language models (VLM), pathology-specific vision models (Path-VM), and pathology-specific vision-language models (Path-VLM), using slide- and patch-level tasks from The Cancer Genome Atlas (TCGA), Clinical Proteomic Tumor Analysis Consortium (CPTAC), external benchmarking datasets, and out-of-domain datasets. […] Model size and pretraining dataset scale do not consistently predict downstream performance. Finally, late decision-level ensembling improves aggregate performance across external datasets and tissue types, highlighting complementary strengths across foundation models.

*来源：Nature Communications 页面摘要，节选。*

## 中文摘要

> 为推进病理精准医疗，AI 驱动的基础模型必须在不同数据集、组织与临床任务上泛化，但它们的相对表现与泛化能力仍未被充分刻画。本文在 TCGA、CPTAC、外部基准数据集与域外数据集的切片级和图块级任务上，对 32 个 AI 基础模型做基准测试，涵盖通用视觉模型、通用视觉语言模型、病理视觉模型与病理视觉语言模型四类。〔中间句：TCGA 任务上 Path-VM 稳居前列；CPTAC 与域外数据显示更细微的泛化行为，排名呈小幅但一致的变动；头部模型差异常很小且依赖任务；Path-VM 优于 Path-VLM、与 VM 相当〕模型规模与预训练数据量并不能稳定预测下游表现。最后，决策级后期集成提升了外部数据集和各组织上的总体表现，说明不同基础模型各有互补优势。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 病理基础模型快速增多，覆盖通用/病理、视觉/视觉语言四类，选型缺少统一依据
现有做法 | 各研究在自有数据集和任务上报告指标，模型规模与预训练数据量常被当作效果代理
关键缺口 | 缺少在同一冻结特征加线性探测协议下、覆盖内部与域外任务的系统比较
核心矛盾 | 模型排名随队列和任务漂移，头部差异可能只是统计波动而非真实优势
本文切口 | 用 32 个基础模型、41 个任务和 bootstrap Wald 检验建立统一基准
```

**图意说明**：这条链说明病理基础模型虽然数量众多，但缺少统一协议与统计检验；PathBench 把比较转成可复现、可检验的基准问题。

### 论文框架图

```pipeline
输入 | TCGA、CPTAC、外部与域外数据集的切片级和图块级任务样本
特征提取 | 冻结 32 个基础模型，分别抽取切片或图块表征，统一线性探测头
任务评估 | 覆盖四类模型与 41 个任务，比较各模型在不同队列上的表现
统计检验 | 用 bootstrap Wald 检验与 FDR 校正判断模型差异是否显著
分析与集成 | 考察模型规模、数据量、模型类别影响，并评估决策级后期集成
输出 | 统一的模型排名、泛化分析结论与可复用的基准网站和代码
```

**图意说明**：先冻结所有模型提取特征，再用同一线性探测协议跑任务并以统计检验判断差异，最后汇总排名并分析泛化与集成。

## 为什么入选趋势线

- **「谁更强」变成统计问题**：全文 41 个任务、53 个数据集、17,500 多张 WSI；在 TCGA 任务上 Virchow2、Prov-GigaPath、H-optimus-0、UNI、UNI2 构成前五（平均 AUROC 0.824–0.830），但在这些 TCGA 任务上，Wald 检验经 FDR 校正后头部模型之间没有显著差异。
- **与基础模型热潮对照**：Path-VM 显著优于 Path-VLM（域外切片级任务除外）；规模、数据量不稳定预测效果；决策级集成有增益。这给 [PRISM2](103-prism2.md) 一类「语言监督切片模型」的声明提供了一个第三方的检验框架（PRISM2 自报「线性探测不弱于既有基础模型」）。
- 同一时间窗的鲁棒性证据：扫描仪导致的嵌入漂移（arXiv:2601.04163，只读摘要）发现 14 个基础模型都没有对扫描仪变化保持稳健，AUC 稳定的同时校准会漂移——说明只看 AUROC 的基准有盲区。
- 代码 MIT 许可，PathBench 网站公开。

## 可以想的 idea

1. **本页判断**：这个基准只测线性探测。把 [nnMIL](51-nnmil.md)、[ASMIL](108-asmil.md) 这类 MIL 聚合器放进同一批 41 个任务，看「换聚合器」与「换基础模型」哪个变量方差更大。
2. **本页判断**：论文里后期集成有用，但没分解是特征互补还是分歧可当不确定度。可以按「模型分歧—预测错误」做选择性预测曲线，并加入扫描仪变化下的校准漂移指标。

## 链接

- 论文：<https://www.nature.com/articles/s41467-026-76004-6>
- 代码：<https://github.com/gevaertlab/benchmarking-path-models>；基准网站：<https://pathbench.stanford.edu/>
- 相关：<https://arxiv.org/abs/2601.04163>
