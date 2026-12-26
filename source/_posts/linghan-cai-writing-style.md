---
title: 读蔡凌翰的论文：病理 Agent 圈出的那块组织，到底支持谁？
date: 2026-12-26 00:07:00
permalink: research/linghan-cai-writing-style/
description: 从 AttriMIL 的正负分数读到 PathAgent 的证据检索。热图能告诉你模型重视哪里，但那块组织支持还是反对诊断，得另问一句。
categories:
  - 科研笔记
tags:
  - 论文写作
  - 计算病理
  - 病理 Agent
person:
  name: 蔡凌翰
  latin: Linghan Cai
  at: 哈尔滨工业大学（深圳）博士生；海德堡大学访问博士生
  works: 计算病理、弱监督全切片学习、多模态医学 AI、病理 Agent
  why: 一作 AttriMIL 把「注意力不等于贡献」拆成一个可检验的问题，后来参与的证据获取工作也沿着同一条思路往前走。
  checked: 2026-12-26
  links:
    主页: https://medcai.github.io/
    Google Scholar: https://scholar.google.com/citations?user=KvZLMFoAAAAJ
    GitHub: https://github.com/MedCAI
comments: false
---

模型圈了一块组织，旁边写着「重要」。把它放进报告之前，我还想知道：这块地方是让模型更怀疑有肿瘤，还是让它打消了怀疑？

<!-- more -->

## 从 PathAgent 往前翻

蔡凌翰在哈尔滨工业大学（深圳）读计算机博士，有在德国访学的经历。我从他和[陈敬昀](/research/jingyun-chen-writing-style/)合作的 PathAgent 找到他的主页。主页把这篇列为共同一作。沿着论文表往回看，他更早的一篇一作论文 AttriMIL，恰好能解释我看 Agent 证据图时的一个疑问。

这次读的是 AttriMIL 预印本的正文和表 I–III，后半段可视化主要看了图注。正式版发表于 *Medical Image Analysis*，下面的数字只取预印本。PathAgent 的流程另有笔记，EviPathBench 和 PathStream 的实验放在 [Dankai Liao 那篇](/research/dankai-liao-writing-style/)里讲。

## 注意力高，有可能是在投反对票

先把大模型放到一边。传统的多实例学习把一张切片分成很多图块，给每一块分配一个权重，再把特征加起来，交给分类器判断整张切片。

图 1 追问的就是这个权重的含义。加权时分量大，只说明这一块在汇总时受到重视。最后的分类器完全可能把它认作支持阴性的线索。只把权重涂成红色，方向就丢了。

AttriMIL 把分类器也算进去，给每个图块一个带正负号的分数。**符号说的是对模型判断的作用方向，不是病理医生给这块组织下的诊断。** 这点比怎么配色更要紧。

## 新分数有了，怎么知道它有用

一项约束管片内：相邻的组织块，分数别无缘无故跳变。另一项管片间：阳性切片里最支持阳性的图块，应该比阴性切片里得分最高的图块还突出。

表 I 把两项约束的强度分别放到行和列。固定空间约束权重为 0.1，沿着同一行读，能看到排序约束并非越强越好（预印本报告，AUC，%）：

| 排序约束权重 | Camelyon16 | TCGA-NSCLC |
|---|---:|---:|
| 0 | 89.01 | 95.30 |
| 0.001 | 91.31 | 95.47 |
| 10 | 82.93 | 94.29 |

这个表验证的是整张切片分类有没有受益。想知道被涂红的每一块是不是病灶，还得回到区域标注上去查，不能让分类成绩替定位作证。

## 回到会写报告的 Agent

PathAgent 把局部视野带回问答过程。蔡凌翰参与的 EviPathBench 又把「能否自己找到关键区域」单列出来。连起来读，我会把病例图的图注写得更具体一点：它看了哪里，这块图支持哪一句话，有没有哪种诊断反而因此变得不大可能？

这三句里，热图最多先回答第一句。后两句才决定这块图值不值得跟在报告后面。

## 论文和代码

- AttriMIL：[正式版](https://doi.org/10.1016/j.media.2025.103631) · [预印本和表 I](https://arxiv.org/html/2404.00351v1) · [代码](https://github.com/MedCAI/AttriMIL)
- [PathAgent](https://arxiv.org/abs/2511.17052) · [EviPathBench](https://arxiv.org/abs/2607.19261) · [PathStream](https://arxiv.org/abs/2611.30167)
