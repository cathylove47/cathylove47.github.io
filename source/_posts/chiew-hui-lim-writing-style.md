---
title: 读 Chiew Hui Lim 的 PathTrace：给病理 Agent 的看片过程记账
date: 2026-12-26 00:03:00
permalink: research/chiew-hui-lim-writing-style/
description: 诊断对了，圈出来的证据却在肿瘤外。PathTrace 把看过、选中和引用分开记，再和病理标注逐一核对。
categories:
  - 科研笔记
tags:
  - 论文写作
  - 计算病理
  - 病理 Agent
person:
  name: Chiew Hui Lim
  at: 莫纳什大学马来西亚校区，信息技术学院
  works: 病理全切片 Agent 的评测与证据追踪
  why: 单作者的 workshop 论文，不训练新模型，却把「准确率很高、证据没落在肿瘤上」写成了一个可复现的审计问题。
  checked: 2026-12-26
  links:
    Google Scholar: https://scholar.google.com/citations?user=4uUBfnAAAAAJ
    ORCID: https://orcid.org/0009-0004-0859-4584
    OpenReview: https://openreview.net/profile?id=~Chiew_Hui_Lim1
comments: false
---

假设一份报告判断「有肿瘤」，答案是对的。点开报告附的几个红色标记，却发现全在病理医生勾出的肿瘤边界之外。你会给这份报告打几分？

<!-- more -->

## 从报告倒着走回切片

PathTrace 由莫纳什大学马来西亚校区的 Chiew Hui Lim 独立署名，发表于 MICCAI 2026 的 COMPAYL 工作坊。我读了会议公开版、三张结果表和 OpenReview 上的审稿讨论，没有找到配套代码。

图 1 把一个很实际的需求拆成三个动作。每次移动或放大时，记下看到了哪一片组织；选中某处当作证据时，给它做个标记；最后提交判断时，记下引用了哪些标记。

把顺序倒过来读就更直观了。报告引用的地方，当时真的打开过吗？打开过，标记落在了哪里？标记连到的图像，和医生圈出的肿瘤区域重叠吗？

## 答案和标记，两个分母

在 PANDA 的 250 张前列腺穿刺切片上，使用 Qwen-2.5-VL-7B 看图、没有额外筛选证据的系统，肿瘤有无二分类准确率是 83%。同一配置下，77% 的证据标记在标注肿瘤之外（论文表 3）。

前一个数字按切片数，后一个按证据标记数。一张切片可以有多个标记。所以**不能说有 77% 的诊断是猜的**，也不知道答对的病例里具体有多少是靠错位的证据答对的。要回答后一句，得把病例和标记逐个配起来。

## 两张表里同名的一行

我原本想查引入病理图文模型 CONCH 帮忙筛选之后，标记有没有更准。结果发现同名配置在两处对应的数字不同：

| 原文位置和配置 | 找到肿瘤的比例 | 标记落在肿瘤外的比例 |
|---|---:|---:|
| 表 1，+ CONCH gate | 0.68 | 0.68 |
| 表 3，+ CONCH gate | 0.52 | 0.73 |
| 表 3，+ CONCH + tissue | 0.68 | 0.68 |

表 1 那一行的数值和表 3 加上组织过滤的结果相同。原文没有把两处标签的关系交代清楚。要比较过滤步骤，我会用表 3 里并排给出的配置。

## 审稿人问了一个距离问题

[公开审稿](https://openreview.net/forum?id=uvReiDTojE)里有个追问：标在肿瘤外面的点，是挨着边界，还是散在完全不相干的组织里？这两种情况都算没命中，严重程度却可能不同。评审还问，CONCH 既参与推荐候选区域，又负责筛选标记，这道检查究竟有多独立？

我最想借用的是第一个问题。下次展示一个落错位置的证据点，旁边多放一张带肿瘤边界的局部放大图。让读者看到它偏了多远，比再贴一段模型的解释有用。

## 论文和讨论

- [PathTrace 会议页](https://papers.miccai.org/miccai-2026-sat/COMPAYL_034.html) · [论文全文](https://papers.miccai.org/miccai-2026-sat/paper/COMPAYL_034.pdf)
- 如果切片本来就没有肿瘤，该怎么核查？接着读[张文豪的 Countersign](/research/wenhao-zhang-writing-style/)。
