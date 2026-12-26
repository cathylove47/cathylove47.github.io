---
title: 读 Bryan Wong 的论文：BEACON 挑位置，BayesPath 给证据打折
date: 2026-12-26 00:13:00
permalink: research/bryan-wong-writing-style/
description: 形态相似的区域不一定能分清两个诊断，反复看到同一种形态也不等于找到了多份独立证据。两篇论文各解一个问题。
categories:
  - 科研笔记
tags:
  - 论文写作
  - 计算病理
  - 病理 Agent
person:
  name: Bryan Wong
  at: KAIST 数据科学博士生，A*STAR IAIC 访问学者
  works: 可信视觉语言模型、全切片图像 Agent、医学图像分析
  why: 把「下一眼看哪里」和「这一眼值多少」分成了两个能单独验证的问题。
  checked: 2026-12-26
  links:
    主页: https://bryanwong17.github.io/
    Google Scholar: https://scholar.google.com/citations?user=4RmNmQcAAAAJ
    GitHub: https://github.com/bryanwong17
comments: false
---

假设切片上有两块地方值得放大。第一块很像肿瘤，但两个候选诊断都可以长这样。第二块没那么典型，却有机会排除其中一个。只准看一眼，你会选哪块？

<!-- more -->

## 从一张图里的两种「相关」说起

Bryan Wong 在 KAIST 读数据科学博士。我读了他第一作者的两篇预印本 BEACON 和 BayesPath 的正文与主表，补充材料只查了评测和实现细节。他早期的多实例学习工作没有展开。

BEACON 的图 1 把检索问题讲得很具体。搜「和问题最相关的区域」，容易把好几个诊断共有的形态排在前面。如果改问「看完这里，最有可能把哪两个答案分开」，挑图的标准就变成了期望信息增益。

## 同一个概率，两种用法

读 BEACON 时我在式 5 停了一下。它先从同一张切片里取回一批候选图块，再看这些图块的描述分别支持哪个答案。平均下来得到一组概率，供这一轮挑选最有信息量的图块。下一轮换了候选池，这个估计也会重算。之前看到了什么，由控制器手里的文字记录接着传。

BayesPath 则要把观察一路记下去。于是出现了新麻烦：上一眼看错了，下一眼又看了一个相邻区域，能不能把两次相同的判断当成两票？

图 1 用一张卵巢肿瘤切片说明问题。模型反复把视野误读成肺部肿瘤。普通的逐次累积会让错误答案越来越稳。作者分别处理模型原本偏爱的答案、彼此相似的视野和容易混淆的类别。**看得多有没有用，取决于多出来的观察是不是新证据。**

## 两篇论文用了同一套题，为什么不直接减分数

BEACON 和 BayesPath 都在 MultiPathQA 上给了五项均分，分别是 37.69 和 58.6（两篇论文各自的表 1）。但检索模型和打分流程都变了，BayesPath 还会借同任务其他未标注切片来估计答案偏好和混淆关系。这个差值不能单独算到「记住之前的观察」头上。

我更愿意看 BayesPath 表 1 里同一组模型组件下的三列（论文报告，%）：

| 方法 | TCGA 分类 | ExpertVQA 问答 | SlideBench 问答 |
|---|---:|---:|---:|
| PathNavigate | 6.2 | 46.9 | 57.5 |
| BayesPath | 75.3 | 47.7 | 58.4 |

最醒目的差距在分类。换成两项问答，均值都只相差不到一个百分点。要是我关心的是写报告，读到这里就不会拿五项平均分替报告质量背书了。

## 我会借用哪张图

把候选诊断写在列上，候选视野放在行上。先画一行「两种诊断都支持」，再画一行「只支持其中一种」。读者先做一次选择，再看信息增益的公式，就知道这个公式在替谁做什么决定。

## 论文和代码

- [BEACON](https://arxiv.org/abs/2608.05757) · [代码](https://github.com/bryanwong17/BEACON)
- [BayesPath](https://arxiv.org/abs/2611.33935) · [代码](https://github.com/bryanwong17/BayesPath)
- 对照读：[Chunze Yang 的 PathNavigate](/research/chunze-yang-writing-style/)
