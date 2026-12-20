# WsiCaption：从整张切片生成病理报告

## 原文摘要

> Whole slide images are the foundation of digital pathology for the diagnosis and treatment of carcinomas. Writing pathology reports is laborious and error-prone for inexperienced pathologists. To reduce the workload and improve clinical automation, we investigate how to generate pathology reports given whole slide images. On the data end, we curated the largest WSI-text dataset (PathText). In specific, we collected nearly 10000 high-quality WSI-text pairs for visual-language models by recognizing and cleaning pathology reports which narrate diagnostic slides in TCGA. On the model end, we propose the multiple instance generative model (MI-Gen) which can produce pathology reports for gigapixel WSIs. We benchmark our model on the largest subset of TCGA-PathoText. Experimental results show our model can generate pathology reports which contain multiple clinical clues and achieve competitive performance on certain slide-level tasks. We observe that simple semantic extraction from the pathology reports can achieve the best performance (0.838 of F1 score) on BRCA subtyping surpassing previous state-of-the-art approaches. Our collected dataset and related code are available.

*来源：arXiv:2311.16480（https://arxiv.org/abs/2311.16480）。逐字原文，未改写、未压缩。*

## 中文摘要

> 全切片图像是数字病理学用于癌诊断与治疗的基础。撰写病理报告对经验不足的病理医师而言既费力又容易出错。为减轻工作量并提升临床自动化，我们研究如何在给定全切片图像的情况下生成病理报告。在数据方面，我们整理出了最大的 WSI—文本数据集（PathText）。具体而言，我们通过识别并清洗 TCGA 中描述诊断切片的病理报告，为视觉—语言模型收集了近 10000 对高质量 WSI—文本对。在模型方面，我们提出了多实例生成模型（MI-Gen），它能为千兆像素级 WSI 生成病理报告。我们在 TCGA-PathoText 的最大子集上对我们的模型进行了基准测试。实验结果表明，我们的模型能够生成包含多个临床线索的病理报告，并在某些切片级任务上取得有竞争力的性能。我们观察到，从病理报告中进行简单的语义抽取，就能在 BRCA 亚型分类上取得最佳性能（F1 分数 0.838），超越此前 state-of-the-art 的方法。我们收集的数据集及相关代码已公开可用。

*译文：对应上方「原文摘要」逐句对译，未增删内容、未压缩。专有名词与数字以英文原文为准。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 全切片图像是数字病理诊断与治疗的基础，撰写病理报告对经验不足的医师费力且易出错
现有做法 | 图文模型多基于局部 patch 或小图，缺少面向千兆像素 WSI 的配对数据与生成模型
关键缺口 | 高质量 WSI—文本对稀缺，传统方法也难以直接处理整张切片的巨大分辨率
核心矛盾 | 报告生成需要全局诊断语义，而 WSI 由海量局部 patch 组成，直接建模代价高
本文切入点 | 构建 WSI—文本数据集 PathText，并提出多实例生成模型 MI-Gen 生成病理报告
```

**图意说明**：这条链说明 WSI 报告生成同时受数据与尺度两道限制，因而 WsiCaption 一边整理大规模配对语料，一边用多实例生成方式聚合切片信息。数据与模型两条线共同支撑切入。

### 论文框架图

```pipeline
切片输入 | 千兆像素 WSI 与从 TCGA 报告整理得到的文本
数据集构建 | 对 TCGA 报告做 OCR、清洗与 LLM 摘要，得到 WSI—文本对
切片编码 | 切非重叠 patch，并用冻结图像编码器提取视觉特征
多实例生成 | 用 Transformer 编码器与分层二维 PAM 汇总多尺度 patch 特征
报告解码 | 自回归解码器根据切片表示生成病理报告
训练目标 | 用 WSI—文本配对数据训练多实例生成模型以生成报告
```

**图意说明**：上半段是数据管线：从 TCGA 报告提取并清洗出配对文本；下半段是模型管线：把海量 patch 编码、聚合后交给解码器生成报告。按这两条线读可以分清 PathText 与 MI-Gen 各自贡献了什么。

**原图图注中译**：图 1：从 TCGA 提取 WSI—文本对的流程。首先获取原始 PDF 文件，再用 OCR 将字符转成文本，最后用大语言模型对文本进行摘要。
## 论文 Pipeline 原图

![WsiCaption 论文框架图](/papers/pathology/38-wsicaption-pipeline.png)

> **原文图注**：Figure 1 : The pipeline of extracting WSI-text pairs from TCGA. We first get raw PDF files and then OCR is used to transform the characters into text. Finally, we resort to LLMs to summarize the text.

*图源：https://arxiv.org/html/2311.16480v1。原图直接取自论文，未重绘、未描摹。*

## 0. 零基础导读：先读这一节

> 这一节只讲直觉，不要求你懂公式。后面的章节用于深入和复现；第一次阅读时，看完本节和第 1 节就可以先停。

### 0.1 把它想成什么？

传统 WSI 分类像只填写一个诊断选项；WsiCaption 希望根据整张切片写出包含多个临床线索的短报告。

### 0.2 它为什么出现？

病理报告比单个类别包含更多信息，但公开病理图文数据多是 patch—短描述，缺少诊断级 WSI—报告配对。

### 0.3 它到底怎么做？

1. 将 TCGA 诊断 WSI 与 PDF 病理报告配对。
2. 经 OCR、LLM 摘要和质量分类器构造 PathText。
3. 冻结 visual extractor，将 WSI 转成超长 patch token 序列。
4. 用带二维多尺度位置模块的 Transformer encoder–decoder 生成报告。

### 0.4 先认清这些词

- **PathText**：由 TCGA WSI 与清洗后病理报告组成的数据集。
- **MI-Gen**：把 WSI 作为多实例输入、文本作为序列输出的生成模型。
- **NLL**：自回归文本生成常用的负对数似然损失。
- **FactEnt**：关注生成文本临床实体事实性的指标之一。

### 0.5 输入和输出

输入是 WSI patch features；输出是自然语言病理报告，也可从报告中抽取乳腺癌亚型或 HER2 语义。

### 0.6 最容易误解的地方

报告语言流畅不等于事实正确；BLEU/ROUGE 衡量词序重叠，不能替代病理医师核验或严重错误率。

**现在只记住一句话：WsiCaption = 用 PathText 和 MI-Gen 将 WSI 弱监督从单标签分类扩展到报告生成。**

## 1. 三分钟摘要与推荐理由

WsiCaption 的核心贡献一半是模型，一半是数据工程。PathText 收集 9,009 个 WSI—文本对；MI-Gen 用位置感知的多实例 encoder–decoder 生成报告。它为后续 SlideChat、CPath-Omni 和病理 VLM 提供重要前史，也暴露了 OCR、LLM 清洗和文本标签泄漏的系统风险。

## 2. 论文解决的问题及其研究位置

分类 MIL 只能输出有限标签，而真实病理报告同时描述形态、亚型、大小、比例和分子检测。WsiCaption 位于 patch caption 与 WSI 助手之间：它尚不是通用对话模型，但首次系统构建诊断 WSI 与长文本的配对和生成流程。

## 3. 核心方法和数据流

```text
TCGA PDF reports → OCR → LLM summary → quality classifier → PathText
TCGA WSI → non-overlap 256 patches → frozen ResNet/ViT/HIPT
         → Transformer encoder + hierarchical 2D PAM
         → autoregressive decoder → pathology report
```

PAM 将 padding 后的一维 token reshape 为二维，用 3、7、13 大小的卷积核捕获多尺度空间关系，并汇合各 encoder 层的隐藏状态。

## 4. 关键实验、数据集与指标

- PathText：9,009 个 WSI—text pairs。
- BRCA generation split：845 train / 98 val / 98 test。
- HIPT-ViT + MI-Gen：BLEU-1/2/3/4 为 0.446/0.286/0.183/0.120，METEOR 0.171，ROUGE 0.271，FactEnt 0.532。
- 从生成报告抽取语义：BRCA subtype F1 0.838，高于 CLAM-SB 0.823、TransMIL 0.806。
- HER2 F1 0.678，略高于 TransMIL 0.670。

这些结果证明文本能承载下游信号，但不能据此断言模型可自动签发临床报告。

## 5. 官方代码仓库审计

复现评级 **B+**。仓库提供 OCR、数据说明、PathText 下载、TCGA-BRCA 预提取 features、模型、baselines、训练/测试入口和 checkpoint。优点是数据链较完整；风险是部分资源依赖网盘，OCR/LLM 清洗版本和原始报告 provenance 需要自行记录。

## 6. 环境、显存、存储和数据准备要求

论文的生成模型使用 4×A100 80GB；冻结 visual extractor 后仍需处理每张 WSI 超过 10k token 的长序列。最低成本路径是使用公开 BRCA features 与 caption JSON，只复现生成器。完整 PathText 重建还需 TCGA WSI、PDF、OCR、LLM 和质量过滤。

## 7. 建议复现路径

1. **最小测试**：下载公开 ResNet50 features、caption 和 checkpoint，对单个病例生成文本。
2. **标准实验**：复现 BRCA split 的 BLEU、ROUGE、METEOR、FactEnt。
3. **事实性审计**：随机抽取病例，对照原 PDF 标注错误实体、遗漏和幻觉，而非只看 n-gram 指标。
4. **外部验证**：在非 TCGA 报告模板和不同医院 WSI 上测试，观察文本 shortcut 是否失效。

## 8. 建议代码阅读顺序

`README.md` → `ocr/` → PathText 数据格式 → `models/` → `modules/` 中位置模块 → `main.py` → `baselines/`。

## 9. 值得借鉴的思想与可迁移组件

- 数据构建链本身应作为模型的一部分审计。
- 文本可作为丰富监督，但必须保留原报告、OCR、摘要和过滤结果的数据谱系。
- 临床生成任务应报告实体级事实性和危害性错误，而不只报告语言相似度。

## 10. 局限、复现风险和博士课题切入点

OCR 与 LLM 摘要会产生级联错误；人工质量集只有 88 对；主要生成评估限于 TCGA-BRCA；单张二维 WSI 无法可靠推断真实三维病灶尺寸。可研究可追溯报告生成、证据 patch 对齐、拒答机制、病理医师盲评和多中心报告风格迁移。

## 11. 与前后论文的关联

先读 MI-Zero 理解图文对齐，再读 WsiCaption 的 WSI-to-text，最后进入 SlideChat/CPath-Omni 的指令学习和 WSI-Agents 的多模型核验。它们的共同难点不是语言流畅度，而是视觉证据是否足够。

## 12. 官方链接

- [MICCAI 官方 PDF](https://papers.miccai.org/miccai-2024/paper/0761_paper.pdf)
- [Springer DOI](https://doi.org/10.1007/978-3-031-72083-3_51)
- [官方代码与数据](https://github.com/cpystan/Wsi-Caption)
