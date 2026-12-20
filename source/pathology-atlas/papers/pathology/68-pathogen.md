# 68｜PathoGen：在良性组织里合成病变，用 inpainting 生成带标注训练样本

**论文**：Controllable Diffusion-Based Lesion Inpainting for Scalable Histopathology Data Augmentation；arXiv:2601.08127，首发 2026-01-13，最新 v2（2026-07-01）；未核实会议或期刊接收。  
**定位**：病变合成、可控 lesion inpainting、分割数据增广；不是把患者伪影区恢复成真实组织。  
**精读核验**：2026-10-22 核对完整摘要/版本、官方训练推理 README、模型卡和 PDF 数据声明；未逐表审计全部正文实验。2026-11-20 用官方权重在 BACH、TIGER、PUMA、RINGS 上跑过推理（见下方第 4 节第 6 条与[推理记录](/pathology-atlas/learning/pathogen-repro.html)），未训练、未复现论文指标。本次补漏入库，非本周新首发。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 稀有病变的病理分割数据稀缺，专家逐像素标注是主要瓶颈
现有做法 | 传统随机数据增广难以生成可信病变形态，也难以保持原有组织架构
关键缺口 | 即使能合成图像，若病变位置与标注区域不能对应，合成样本无法直接用于分割训练
核心矛盾 | 需要生成逼真且可控的病变，同时保留背景上下文并自动获得像素级标注
本文切口 | 在良性组织掩码区域内做条件 inpainting，按参考外观合成病变并利用掩码天然得到标注
```

**图意说明**：这条链从稀有病变的标注瓶颈出发，指出普通增广无法兼顾形态真实性与组织上下文，最后落到「用掩码限定生成区域、用参考图控制外观」的 inpainting 方案。

### 论文框架图

```pipeline
输入 | 良性目标组织 crop、标出待生成区域的 mask 与病变外观参考图
阶段一：条件去噪 | 以 Stable Diffusion Inpainting UNet 为基础，在 mask 内按参考图条件生成局部组织变化
阶段二：病变生成 | 只替换注意力处理器，在保持背景组织上下文的同时生成病变形态与外观
阶段三：标注复用 | 由输入 mask 直接得到合成病变的像素级区域标注
输出 | 合成病变图像及对应标注，与真实数据一起训练下游分割模型
```

**图意说明**：良性组织提供背景，mask 决定在哪里生成，参考图决定生成什么外观；由于 mask 本身就是标注区域，合成结果可以直接加入分割训练集。

## 30 秒看懂

**一句话**：PathoGen 在良性组织里按掩码"长"出病变，用合成样本补稀有病变的分割训练数据。

**问题**：稀有病理连几十例都凑不齐，专家逐像素标注是最硬的瓶颈；随机增广造不出可信的病变形态，也保不住组织架构。

**瓶颈**：能核验的只有摘要级数字；而 inpainting 只是操作形式——同一个词既能填伪影也能插病变，任务目标、掩码语义与评价协议全都不同。

**insight**：保留背景上下文、只控制局部变化。病变位置由掩码指定、外观由参考图给，于是"标注区域"天然已知，合成样本可以直接当带标签的分割数据用。

## 3 分钟讲清

**方法（按顺序）**：
1. 输入三件：良性目标组织 crop、白色表示待生成区的 mask、病变/组织外观来源图。
2. 基座是 Stable Diffusion Inpainting UNet，发布物只替换注意力处理器（约 190 MB 的 `attention.pt`，基座要另下）。
3. 在 mask 内以来源图为条件去噪，生成组织形态变化。
4. 输出合成病变图 + 已知区域标注，与真实数据一起训练下游分割模型。
5. 覆盖肾、皮肤、乳腺、前列腺四个方向。

**作者证据在哪**：只能定位到摘要口径——六位病理专家真伪辨认准确率 57.75%、相对基线的 win rate 35.4%、下游 Dice 最多提升 0.18。各器官子集的划分、读者研究设计与增益分布都要回原 PDF 核对，别把"最多 0.18"当平均值。

**和上一代的区别**：与 RestorePath 同为 inpainting 但目标相反（恢复受损区 vs 插入病变）；与 ArtiDiffuser 的合成不同——那是让下游不怕伪影，这是补类别样本；与 CHIS 是"mask→image"的另一条实现路径。

**讲 PPT 用这张**：任务定义图（良性背景 + mask + 外观来源 → 合成病变）配六人读者研究；所有数字回原文核过再上表。

## 1. 问题及研究位置

- 稀有病变缺少像素级标注，随机增强不一定产生正确病变形态。
- inpainting 是操作形式，既可以填伪影，也可以插入病变；相同名称不代表相同医学任务。
- 原文评价四个器官方向：肾、皮肤、乳腺、前列腺；未据此推广到所有器官或全 WSI 真实修复。

## 2. 核心方法和数据流

```text
良性目标组织 crop + 白色为待生成区的 mask + 病变/组织外观来源图
  → Stable Diffusion Inpainting UNet + 自定义注意力处理
  → 在目标区域内条件去噪并生成组织变化
  → 得到合成病变图像与已知区域标注
  → 与真实数据共同训练下游分割模型
```

官方模型卡将结构描述为 `UNet2DConditionModel` 和 `SkipAttnProcessor`，发布的是约 190MB 的 `attention.pt`，仍需独立下载 Stable Diffusion Inpainting 基座；不是一个小文件包含整个生成器。

## 3. 论文证据与实验范围

以下来自摘要，未复算、未逐项核验全部子实验协议：

| 评价 | 作者报告 | 解释边界 |
|---|---|---|
| 六位病理专家真伪辨认 | accuracy 57.75% | 衡量感知辨别，不等于诊断正确率 |
| 相对基线的生成质量偏好 | win rate 35.4% | 多方法排序的胜率，不是临床一致率 |
| 数据增广后的分割 | Dice 最多增加 0.18 | 是最大增益，不代表四套数据平均都提升同样幅度 |

应回到原 PDF 核对病变类别、划分、读者研究设计以及各子集增益后再用于定量汇报。

## 4. 复现与审计重点

1. `ClinicalAI/PathoGen` 有 `train.py`、`inference.py`、`configs/`、`src/` 和依赖；Hugging Face `mkoohim/PathoGen` 给出 attention 权重与使用接口。权重页 MIT 不自动涵盖所有外部基座许可证。
2. README 的训练例子为 512²、batch 2、lr 1e-5、100 epochs；它是配置入口，不是本站显存或耗时测量。
3. 文档安装例子仍有 `yourusername` 占位，实际代码入口应使用已核验的 ClinicalAI 仓库；不要机械复制错误链接。
4. 第一组实验固定病变类别和背景，比较真实数据、传统增广、合成病变增广；按患者/切片划分，排除外观来源图进入测试集的泄漏。
5. 迁移到伪影修复需要改变目标、mask 语义与评价协议；不是仅换输入图即可宣称复现 RestorePath。
6. **本站推理（2026-11-20，非复现）**：官方 `attention.pt`，四个数据集各 40 个窗口，同一位置分别给肿瘤参考与良性参考，用 CellViT-SAM-H 数 mask 内新出现的肿瘤细胞。伪造率差值（肿瘤参考 − 良性参考）：BACH +35.9 pp、TIGER +23.4 pp、PUMA +12.6 pp（分割器噪声底 11.5%）、RINGS −5.7 pp 不显著（SAM-H 基本不把前列腺癌核判为肿瘤，指标失效）。乳腺上参考图确实控制生成内容，但良性参考也有约 15% 伪造。作者测试划分未公开，KPI 未取得，FID/KID 未复算。

## 5. 建议阅读顺序

摘要的任务定义 → 原 PDF 方法与四数据集 → 官方三文件样本格式 → 模型卡 attention/base 分工 → 分割数据稀缺实验 → 六人读者研究。

## 6. 前后关联

- [RestorePath](49-restorepath.md)：同为 inpainting，一个恢复受损区域，一个合成病变训练样本。
- [ArtiDiffuser](57-artidiffuser.md)：合成伪影增强鲁棒性，与合成病变扩充类别的目的不同。
- [CHIS](61-chis.md)：mask-to-image 对生成的另一种实现路径。
- [CPathOGen](52-cpathogen.md)：生成干预可以用于审计模型，不只是扩充数据。

## 原文摘要

> Expert-annotated training data remains the critical bottleneck for AI in histopathology, particularly for rare pathologies where even dozens of cases may be unavailable. While data augmentation offers a solution, existing methods fail to generate sufficiently realistic lesion morphologies that preserve tissue-specific architectures. Here we present PathoGen, a diffusion-based generative model enabling controllable, high-fidelity lesion inpainting into benign histopathology images. We validate PathoGen across four datasets representing kidney, skin, breast, and prostate pathology. Quantitative assessment confirms PathoGen outperforms state-of-the-art baselines in image fidelity and distributional similarity. Evaluation by six expert pathologists revealed that synthetic images by PathoGen were only marginally distinguished from real tissue image slightly above chance (57.75% accuracy), demonstrating strong perceptual realism of PathoGen-generated lesions. PathoGen achieved the highest win rate (35.4%) when pathologists ranked generation quality against all baselines. Crucially, augmenting training sets with PathoGen-synthesized lesions improves segmentation Dice scores by up to 0.18 compared to traditional augmentations, with maximum benefit in data-scarce regimes. By simultaneously generating realistic morphology and pixel-level annotations, PathoGen effectively addresses both data scarcity and annotation cost, two critical bottlenecks in computational pathology development.

*来源：[arXiv v2 摘要页](https://arxiv.org/abs/2601.08127v2)，完整原文。*

## 7. 链接

- [摘要与 v1/v2 日期](https://arxiv.org/abs/2601.08127)
- [原文 PDF](https://arxiv.org/pdf/2601.08127)
- [官方训练推理代码](https://github.com/ClinicalAI/PathoGen)
- [attention 权重与模型卡](https://huggingface.co/mkoohim/PathoGen)
