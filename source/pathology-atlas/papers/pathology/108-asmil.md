# 108｜ASMIL：MIL 的注意力在训练中来回震荡，用 EMA 锚点把它稳住

**论文**：ASMIL: Attention-Stabilized Multiple Instance Learning for Whole Slide Imaging
**作者**：Linfeng Ye、Shayan Mohajer Hamidi、Zhixiang Chi、Guang Li、Mert Pilanci、Takahiro Ogawa、Miki Haseyama、Konstantinos N. Plataniotis（多伦多大学、斯坦福大学、北海道大学）
**发表**：ICLR 2026（PDF 首页标注 Published as a conference paper at ICLR 2026）；arXiv:2603.06658（2026-03-01）
**定位**：指出基于注意力的 MIL 有一个新失效模式——同一张 WSI 的注意力分布在不同 epoch 间震荡、不收敛——并用「EMA 锚点模型 + 归一化 sigmoid + 随机丢 token」一次处理震荡、注意力过度集中、过拟合三个问题。
**核验**：2026-12-02 读 arXiv 摘要页与论文 PDF 前两页（摘要、引言）并核对 GitHub 仓库存在；未读实验章节，未运行代码；数字为作者自报。

## 原文摘要

> Attention-based multiple instance learning (MIL) has emerged as a powerful framework for whole slide image (WSI) diagnosis, leveraging attention to aggregate instance-level features into bag-level predictions. Despite this success, we find that such methods exhibit a new failure mode: unstable attention dynamics. Across four representative attention-based MIL methods and two public WSI datasets, we observe that attention distributions oscillate across epochs rather than converging to a consistent pattern, degrading performance. […] ASMIL uses an anchor model to stabilize attention, replaces softmax with a normalized sigmoid function in the anchor to prevent over-concentration, and applies token random dropping to mitigate overfitting. Extensive experiments demonstrate that ASMIL achieves up to a 6.49% F1 score improvement over state-of-the-art methods.

*来源：arXiv:2603.06658 摘要，节选。*

## 中文摘要

> 基于注意力的多实例学习（MIL）已成为 WSI 诊断的强大框架，利用注意力把实例级特征聚合成包级预测。尽管成功，我们发现这类方法存在一种新的失效模式：不稳定的注意力动态。在四种代表性的注意力 MIL 方法和两个公开 WSI 数据集上，我们观察到注意力分布在各个 epoch 之间来回震荡而不是收敛到一致的模式，从而降低性能。〔后续句：这是在过拟合与注意力过度集中两个已知问题之外新增的第三个问题〕ASMIL 用一个锚点模型稳定注意力，在锚点中用归一化 sigmoid 取代 softmax 以避免过度集中，并用随机丢弃 token 缓解过拟合。实验显示相对最优方法 F1 最多提升 6.49%。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 基于注意力的多实例学习已广泛用于 WSI 诊断，通过注意力把实例特征聚合成包级预测
现有做法 | 现有研究主要应对过拟合与注意力过度集中，通常靠改进聚合器或正则化来提升性能
关键缺口 | 作者发现注意力分布在训练 epoch 间来回震荡、不收敛，这会降低性能并削弱热图可信度
核心矛盾 | 弱监督训练既需要稳定可解释的注意力，又容易在少量切片标签下过拟合
本文切口 | 引入 EMA 锚点稳定注意力，并用归一化 sigmoid 与随机丢弃 token 同时抑制集中和过拟合
```

**图意说明**：这条链从注意力 MIL 的已知问题推进到作者新发现的注意力震荡，再落到「稳定注意力、抑制集中、缓解过拟合」三个相互关联的切口。

### 论文框架图

```pipeline
输入 | 一张 WSI 的实例特征与切片级标签
阶段一：在线模型 | 注意力 MIL 网络根据实例特征计算注意力并输出切片预测
阶段二：EMA 锚点 | 锚点模型以指数移动平均跟随在线模型，不参与梯度更新，为注意力提供稳定参照
阶段三：注意力约束 | 在线模型通过 KL 对齐锚点注意力，锚点使用归一化 sigmoid，同时随机丢弃部分 token
输出 | 更稳定的注意力分布与切片级预测，用于 WSI 分类和注意力热图解释
```

**图意说明**：在线模型负责正常前向与预测，EMA 锚点提供缓慢变化的注意力目标，约束项与 token 丢弃再共同稳住训练；这条数据流对应 ASMIL 的稳定化训练过程。

## 为什么入选趋势线

- **MIL 的研究重心从「更强的聚合器」转向「训练是否稳、能否通用」**：库内 [nnMIL](51-nnmil.md)（Nature BME）走的是工程通用化（大批量、滑窗推理、不确定性）；ASMIL 走的是训练动力学。两者的重点都不在设计新的聚合结构。
- **度量方式值得学**：用同一张 WSI 相邻 epoch 注意力分布的 Jensen–Shannon 散度量化震荡，并论证注意力热图常被当作临床证据，所以不稳定本身就是可信度问题。
- **机制**：锚点模型与在线模型的注意力模块同构，只做 EMA 更新、不反传；在线模型用 KL 向锚点靠拢；锚点里用归一化 sigmoid 避免 softmax 的指数敏感；token 随机丢弃做正则。作者称把锚点和归一化 sigmoid 插入已有注意力 MIL 方法，F1 最多再涨 10.73%。
- 代码与数据公开：Linfeng-Ye/ASMIL。

## 可以想的 idea

1. **本页判断**：注意力 JS 散度能不能当单张切片的可信度信号？检验它与预测错误、与 nnMIL 滑窗集成分歧的相关性，若成立就是免训练的「该不该信这张热图」打分。
2. **本页判断**：基础模型特征变强以后，注意力震荡是减轻还是加重？在 UNI2/Virchow2 特征上重做震荡度量，可判断该问题是「特征不好」还是「弱监督本身」的问题。

## 链接

- 论文：<https://arxiv.org/abs/2603.06658>
- 代码：<https://github.com/Linfeng-Ye/ASMIL>
