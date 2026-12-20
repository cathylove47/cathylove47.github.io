# 104｜AdaptivePath：把 WSI 看片变成「学出来的主动感知」，导航轨迹可追溯

**论文**：Agentic Visual Reasoning in Whole-Slide Pathology Images via Active Perception
**作者**：Jingyun Chen、Fengchun Liu、Linghan Cai、Songhan Jiang、Shenjin Huang、Hongpeng Wang、Lequan Yu、Yongbing Zhang
**发表**：arXiv:2608.08648（2026-08-09），录用状态未确认
**定位**：WSI 取证被写成序贯决策：Navigator 用 PPO 学「往哪看、看多大」，Interpreter 把观察转成问题相关证据，Deliberator 跨倍率修正答案，Arbiter 汇总出终答。导航策略与具体问题无关，只由病理医生审核的异常区域标签训练。
**核验**：2026-12-02 读 arXiv 摘要页并核对 GitHub 仓库存在（创建 2026-08-09，最近推送 2026-11-10）；未读全文、未运行代码；摘要里的数字均为作者自报。

## 原文摘要

> Whole-slide visual reasoning requires identifying sparse diagnostic evidence in gigapixel pathology slides and integrating observations across spatial scales. Existing WSI methods either compress densely sampled patches into global representations or use pretrained vision-language models with heuristic region selection, weakening links between predictions and morphology or lacking pathology-trained observation policies. We present AdaptivePath, an active-perception framework that formulates WSI evidence acquisition as sequential decision making. […] AdaptivePath achieves state-of-the-art zero-shot performance on WSI and region pathology VQA benchmarks and reaches 80.14% accuracy for cancer subtype classification across six TCGA cohorts. In a blinded diagnostic-utility study, pathologists using AdaptivePath-selected observation sequences achieve 82.9% accuracy. […]

*来源：arXiv:2608.08648 摘要，节选。*

## 中文摘要

> 全切片视觉推理需要在千兆像素切片里找到稀疏的诊断证据，并跨空间尺度整合观察。现有 WSI 方法要么把密集采样的图块压成全局表示，要么用预训练视觉语言模型加启发式选区，使预测与形态的联系变弱，或缺少经病理训练的观察策略。我们提出 AdaptivePath，把 WSI 证据获取表述为序贯决策。Navigator 从病理医生审核的标签中学习与问题无关、由异常驱动的导航，选择观察位置与空间范围，避免昂贵的逐问题轨迹标注；训练采用交替的表示学习与近端策略优化，再用几何与外观一致性目标微调以稳定聚焦轨迹。推理时在有限 ROI 预算下由低到高倍率分层获取稀疏观察。AdaptivePath 在 WSI 级与区域级病理 VQA 基准上取得零样本最优，并在六个 TCGA 队列的癌症亚型分类上达到 80.14%；在盲法诊断效用研究中，使用其选出观察序列的病理医生准确率为 82.9%。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | WSI 视觉推理要在千兆像素切片中定位稀疏诊断证据，并跨空间尺度整合观察
现有做法 | 一类把密集采样的图块压成全局表示，另一类用视觉语言模型加启发式选区
关键缺口 | 预测与形态证据的联系被削弱，且缺少经病理训练的观察策略
核心矛盾 | 逐问题标注观察轨迹代价昂贵，而固定选区又难以覆盖跨倍率证据
本文切口 | 把看哪里、看多大写成序贯决策，用医生审核的异常标签训练问题无关导航
```

**图意说明**：从 WSI 取证的稀疏性出发，先指出两类现有做法各自的缺口，再引出「学出来的主动感知」这一设计动机。

### 论文框架图

```pipeline
输入数据 | 待诊 WSI、临床问题与有限的 ROI 观察预算
导航模块 | Navigator 以 PPO 学习异常驱动的导航，选择观察位置与空间范围
解释模块 | Interpreter 把多倍率稀疏观察转成问题相关证据
裁决模块 | Deliberator 跨倍率修正答案，Arbiter 汇总证据给出终答
训练目标 | 交替表示学习与 PPO，并用几何与外观一致性目标稳定聚焦轨迹
```

**图意说明**：按推理时的角色分工串联输入、导航、解释、裁决与汇总；训练目标单独一行说明各模块如何协同习得。

## 为什么入选趋势线

- **从「训练无关的提示式 Agent」到「学出来的观察策略」**：同期 PathFound（arXiv:2512.23545，用强化学习训练的推理模型做「初诊→取证→定论」）、JevNavAgent（arXiv:2611.28766，单次前向的导航头加轨迹级 GRPO）都在往同一个方向走：让「看哪里」变成可训练的对象，而不只是 prompt。（后两篇只读了摘要。）
- **可追溯**：导航序列本身就是证据链，论文用病理医生盲评来检验它是否有诊断价值，这比只报 VQA 准确率更接近「Agent 是否值得信」。
- 与库内 [HistoSelect](15-histoselect.md)（问题引导粗到细选块，省 70% token）构成对照：一个选块、一个选位置与倍率。

## 可以想的 idea

1. **本页判断**：Navigator 不依赖问题，所以同一份轨迹可缓存给多个问题；可以量化「共享轨迹」相对问题条件导航损失多少准确率、省多少 ROI 预算。
2. **本页判断**：用 [CleanSlide](110-cleanslide.md) 的「去图像/换图像」对照检验 AdaptivePath：把选出的 ROI 换成随机 ROI 或删去后，答案是否真的变差？这能判断它用的是证据还是语言先验。

## 链接

- 论文：<https://arxiv.org/abs/2608.08648>
- 代码：<https://github.com/G14nTDo4/AdaptivePath>（发布的是 Navigator 与推理流程；同账号还有 PathAgent）
