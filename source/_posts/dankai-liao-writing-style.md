---
title: 读 Dankai Liao 的论文：把找证据和读证据拆开
date: 2026-12-26 00:12:00
permalink: research/dankai-liao-writing-style/
description: 模型拿到关键视野后能答题，自己从整张切片开始找呢？EviPathBench 把两件事分开考，PathStream 则让模型跟着医生看。
categories:
  - 科研笔记
tags:
  - 论文写作
  - 计算病理
  - 病理 Agent
person:
  name: Dankai Liao
  at: 新加坡国立大学，电子与计算机工程系
  works: 病理证据定位、流式阅片助手、多模态评测
  why: 用两种不同的考试，区分模型是找不到病灶，还是找到了也看不懂。
  checked: 2026-12-26
  links:
    Google Scholar: https://scholar.google.com/citations?user=llaVX_MAAAAJ
    EviPathBench 代码: https://github.com/dankaiii/EviPathBench
    PathStream 代码: https://github.com/dankaiii/PathStream
comments: false
---

我最想从一篇病理问答论文里查到的一句话是：**答题前，谁替模型挑好了要看的地方？** 题目、答案、模型都不变，只要这件事变了，考的就可能是另一种能力。

<!-- more -->

## 一道题，拆成找、看、合起来判断

Dankai Liao 署名新加坡国立大学电子与计算机工程系。我读了他排在首位的两篇预印本，EviPathBench 和 PathStream，主要看正文、图 1 和结果表，没有逐项核查附录。两篇的作者里也都有[蔡凌翰](/research/linghan-cai-writing-style/)。

EviPathBench 没有直接从「整张片子进，诊断出」开始打分。作者把不同倍率下的阅片路径串成树，从树上抽出几种不同的题。给一块图选描述，给一句描述找图，在低倍图里指出下一块该去的地方，或者把已经选好的多尺度证据合起来做判断。

最后一种最像常见的问答。表 1 里，这道四选一题最好的模型答对了 93.44%，专家是 96.6%（论文报告）。初看很容易觉得，下一步只差把模型做得更强一点了。

## 一旦要自己移动视野

作者另用乳腺切片考自主探索。下面是 Gemini-3-Flash 在表 1 任务 3B 的**无条件命中率**（论文报告），也就是把前面已经走偏的路径一并算上：

| 目标倍率 | 命中率 |
|---|---:|
| 2.5 倍 | 52.17% |
| 10 倍 | 18.48% |
| 40 倍 | 2.02% |

假如低倍就选错了分支，高倍图即使看得再清楚，也可能根本没有要找的东西。只统计上一步选对的样本，会漏掉这种累积误差。

这里最忌讳写成「准确率从 93% 跌到 2%」。前面是给好证据的选择题，后面是另一个队列上的位置命中率，模型也不相同。把两项摆在一起，是为了说明前一场考试漏考了什么。

## PathStream 把鼠标留在医生手里

第二篇里，医生决定平移和缩放，模型按照视野出现的先后顺序看片。刚才已经说过的形态还在屏幕上时，助手可以不说话。新东西出现了，再补一句描述。最后才把这次阅片看到的内容合起来给出诊断。

这时「什么时候开口」「开口说什么」「最后判断和病例是否相符」就能分开测。表 1 里，相比同数据微调的 Qwen3-VL-4B，PathStream 判断是否该开口的宏平均 F1 从 93.97 到 95.10，整次阅片的诊断相关性评分从 62.76 到 77.87（论文报告）。后者是模型裁判给出的相关性分数，不是诊断正确率。

## 我会先标出谁在动鼠标

想比较两套看片系统，先写清一行输入：拿到的是专家挑好的图块、医生走过的轨迹，还是只能自己探索的整张切片？这比先问它用了几个 Agent 更有用。沿着录像跟得好，也还没回答真人使用时医生会不会更快、更少漏看。

## 论文和代码

- [EviPathBench](https://arxiv.org/abs/2607.19261) · [代码](https://github.com/dankaiii/EviPathBench)
- [PathStream](https://arxiv.org/abs/2611.30167) · [代码](https://github.com/dankaiii/PathStream) · [阅片轨迹](https://huggingface.co/datasets/DK-NOTAVAILABLE/PathStream-TCGA-Trajectories)
