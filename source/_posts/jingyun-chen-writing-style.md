---
title: 读陈敬昀的论文：把医生看片的过程写成方法
date: 2026-12-24 22:30:00
permalink: research/jingyun-chen-writing-style/
description: 拆哈工大（深圳）博士生陈敬昀的三篇方法论文（H2ASeg、PathAgent、AdaptivePath）：都从医生怎么看片出发，让每个模块对应一个动作，下一篇再从上一篇的短板写起。附三处读表时要留意的数字。
categories:
  - 科研笔记
tags:
  - 论文写作
  - 写作风格
  - 计算病理
  - 病理 Agent
person:
  name: 陈敬昀
  latin: Jingyun Chen
  at: 哈尔滨工业大学（深圳），计算机博士生
  works: 病理全切片 Agent、多模态大模型、医学图像分析
  why: 病理 Agent 这条线更新快，三篇方法论文都有代码；叙事总从医生的工作流程出发，值得学。
  checked: 2026-12-24
  links:
    主页: https://g14ntdo4.github.io/
    GitHub: https://github.com/G14nTDo4
    Google Scholar: https://scholar.google.com/citations?user=5FWIniMAAAAJ
comments: false
---

这篇是**读后笔记**，不是论文精读：重点看论文怎么组织、故事怎么讲，方法只讲到够用为止。

## 是谁，读了哪些

- 陈敬昀（Jingyun Chen），哈工大（深圳）计算机博士生，2025 年在同校本科毕业。方向是病理全切片（WSI）Agent、多模态大模型和医学图像分析。
- 读了三篇方法论文的正文：**H2ASeg**（MICCAI 2024，共同一作）、**PathAgent**（ECCV 2026，一作）、**AdaptivePath**（arXiv 2026-08，共同一作）。
- PathAgent 读的是 2025-11 的 arXiv v1，没有拿到 ECCV 正式版，两版的数字可能不同。三篇的补充材料都没读。
- 另外两篇没有读正文：npj Digital Medicine 2026 的 HE2FISH 只看了摘要，IEEE BIBM 2026 的 AdaTKD 只看了主页简介。

## 核心套路：先写医生怎么做，再让模块对上去

三篇的动机都不是「现有网络缺一个模块」，而是「医生不是这样看片的」。

| 论文 | 医生的动作 | 对应的模块 |
|---|---|---|
| H2ASeg | 对照 PET 和 CT 找到肿瘤，再看周围细节勾边界 | MCSA 做两种模态的交互；TAMW 突出肿瘤特征、修边界 |
| PathAgent | 低倍扫一遍，挑可疑区域，证据不够就换地方或放大 | Navigator 选区域；Perceptor 描述形态；Executor 判断够不够 |
| AdaptivePath | 决定看哪里、看多大范围，再逐项核对证据 | Navigator 定位置和范围；Interpreter 描述；Deliberator 逐选项审证据；Arbiter 裁决 |

这样写有两个好处：

1. **模块不显得是拼出来的。** 每个模块都有一个医生的动作撑着，读者不用先懂公式就知道它为什么在那里。
2. **审稿人会接过这个说法。** H2ASeg 的公开审稿里，2 号审稿人给 5 分的理由就包括融合方法「closely mirroring the analytical approaches utilized by radiologists」。三位审稿人给了 3、5、5 分，论文提前录用。

## 引言：把已有方法分类，每类一个短标签

PathAgent 的图 1 最值得学。它把已有方法分成三类，每类只贴一个词：

- CLIP 类：**Caption-bound**，受限于预设的描述模板。
- 视觉语言模型：**Region-limited**，只能看缩略图或局部。
- 拼接 patch 的大模型：**Evidence-insufficient**，给不出可追溯的证据。

第四格放自己的方法，正好补上前三个缺口。读者只看这一张图，就知道论文要解决什么。

AdaptivePath 把这件事写得更紧，摘要里两句话就说完：一类把密集采样的 patch 压成全局表示，**削弱了预测与形态证据的联系**；另一类靠预训练模型和启发式规划选区域，**没有经过病理训练的策略来决定看哪里、看多大**。两个缺口分别由后面的证据审核和 Navigator 来补。

## 最值得学的一点：下一篇从上一篇的短板写起

PathAgent 的卖点是**免训练**（training-free）：用现成模型搭起来，不需要昂贵的标注。

约九个月后的 AdaptivePath 换了立场。它把 PathAgent 和同类系统放在一起点名：导航依赖预训练模型或生成的计划，推理也没有逐选项核对证据。于是新方法请 6 位病理医生审核标签，用强化学习专门训练一个 Navigator。

同一个特点，上一篇写成优势，下一篇写成局限，而且两次都说得通：

- PathAgent 比的是需要大量训练数据的方法，所以「免训练」是优势。
- AdaptivePath 比的是同类 Agent，所以「导航没学过病理」是局限。

这不算自相矛盾，而是**换了对照组**。对做系列工作的人来说，这是很省力的选题方法：自己最清楚上一篇哪里没做好，把它写成下一篇的第一段就行。

## 实验：最后一定回到医生

故事从医生开始，实验也在医生那里收尾，而且一篇比一篇做得扎实。

- **H2ASeg**：没有医生参与，用权重分析代替。前景权重显示浅层偏重 CT 的纹理，深层偏重 PET 的语义，作者说这与两种模态的临床作用一致。
- **PathAgent**：让病理医生在推理过程中插手，介入越多，准确率越高、迭代越少。这说明系统能协作，但没有直接证明选出的区域有用。
- **AdaptivePath**：做盲测，只把系统选出的图给医生看，让医生作答。

第三种设计最有说服力，因为它把「选区域」和「回答问题」拆开了：

| 给医生看的图来自 | 医生的准确率 |
|---|---|
| 医生自己的看片轨迹 | 89.7% |
| AdaptivePath | 82.9% |
| PathAgent | 50.9% |
| 随机取样 | 34.3% |

想证明中间步骤有用，就**把中间产物单独交给人去用**。这比放几张可视化图有力得多。

## 读表时要留意的三处

这几处是我对着原表核出来的，论文正文里没有解释。

1. **PathAgent 的多轮推理，平均只有 1.21 轮。** 上限设的是 5 轮，但表 3 里完整版平均迭代 1.21 次，说明多数问题第一轮就结束了。论文把它写成效率高，这没错；但「换个地方再找证据」的多轮过程，实际只在少数病例上发生。注意按论文的算法，放大某个区域后直接作答仍算同一轮，所以放大看细节的比例从这个数里看不出来。
2. **PathAgent 同一设置有两个数。** SlideBench-VQA（BCNB）的总准确率，表 1 和正文写 55.72%，表 2 和表 3 写 54.72%，而表 1 与表 3 的五个分项完全相同。像是笔误，引用时要小心。
3. **PathAgent 在 WSI-VQA 上的成绩，两篇对不上。** 自己的论文里是 56.32%，到 AdaptivePath 的对比表里变成 51.54%；WSI-LLaVA 也从 54.63% 变成 45.71%。AdaptivePath 自己是 54.92%，低于 PathAgent 当初报告的数。可能是换了测试子集或评测方式，但正文没有说明。

第三处尤其值得引以为戒：**基线数字和自己以前的论文不同，就该加一句脚注**。自己不写，熟悉这条线的审稿人也会问。

## 审稿人问了什么

H2ASeg 的公开审稿里，这几个问题换到别的论文上同样会被问到，投稿前可以逐条自查：

- 用了深监督，**其他方法用的是同一个损失吗**？
- 标准差是**多次运行之间的，还是病例之间的**？
- 训练时间、显存、计算量是多少？
- 前景权重符合临床直觉，**那背景权重为什么不符合**？作者回复说背景权重方差大、解释性弱，所以只分析了前景。
- 「CNN 缺少全局建模能力」这种常见说法，有审稿人直接表示不同意。

## 语言习惯

- 模块名用角色，不用缩写：Navigator、Interpreter、Deliberator、Arbiter。比 H2ASeg 时期的 MCSA、TAMW 好记得多。
- 摘要里每个模块配一个动词：locating、extracting、integrating。
- 结论越来越克制。PathAgent 写「the first training-free interactive agent specifically designed for WSI analysis」；AdaptivePath 的贡献里没有再写 first，结论还主动说明只能看 H&E 染色，需要免疫组化或分子检测的问题不在能力范围内。

## 我可以借鉴什么

- 动机先写**人是怎么做的**，再让每个模块对应一个动作。对 MRI 重建来说，可以从医生读片时先看哪里、最怕丢什么写起。
- 图 1 给每类已有方法贴一个**短标签**，第四格留给自己。
- 写完一篇就列出它的短板，作为下一篇的开头。
- 把中间产物单独交给人或下游任务去用，证明它有用。
- 要避免：用叙事盖过数字（多轮推理只有 1.21 轮）；基线数字变了却不解释。

## 论文和代码

| 论文 | 发表 | 备注 |
|---|---|---|
| [AdaptivePath](https://arxiv.org/abs/2608.08648) | arXiv 2026-08 | 共同一作，已读正文，[代码](https://github.com/G14nTDo4/AdaptivePath) |
| [PathAgent](https://arxiv.org/abs/2511.17052) | ECCV 2026 | 一作，已读 arXiv v1，[代码](https://github.com/G14nTDo4/PathAgent) |
| [H2ASeg](https://arxiv.org/abs/2403.18339) | MICCAI 2024 | 共同一作，已读正文和[公开审稿](https://papers.miccai.org/miccai-2024/368-Paper0500.html) |
| [HE2FISH](https://www.nature.com/articles/s41746-026-03238-5) | npj Digital Medicine 2026 | 第四作者，只看了摘要 |
| AdaTKD | IEEE BIBM 2026 | 只看了主页简介 |

另外维护两个仓库：[Awesome-Pathology-Agents](https://github.com/G14nTDo4/Awesome-Pathology-Agents) 收集病理 Agent 的论文和数据集；[SWAN](https://github.com/G14nTDo4/SWAN) 在 2026-12-14 刚发布，把 6 个病理 Agent 和 1 个基线放进同一套读片、编码和预算设置里比较。做病理 Agent 的对比实验，可以先看 SWAN。
