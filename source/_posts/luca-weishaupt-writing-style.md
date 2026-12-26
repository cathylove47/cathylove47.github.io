---
title: 读 Luca Weishaupt 的 SlideSeek：先让多 Agent 找证据，再报鉴别诊断
date: 2026-12-26 00:04:00
permalink: research/luca-weishaupt-writing-style/
description: 从一个甲状腺病例看 SlideSeek 怎样找鉴别诊断的关键证据，再看它和专家挑图的对照究竟证明了什么。
categories:
  - 科研笔记
tags:
  - 论文写作
  - 计算病理
  - 病理 Agent
person:
  name: Luca L. Weishaupt
  at: 哈佛-MIT HST 博士生，Mahmood Lab
  works: 数字病理、多模态大模型、多 Agent 诊断
  why: 他让系统自己找图，再和专家替同一个模型挑好图的情况比较。
  checked: 2026-12-26
  links:
    主页: https://www.lucaweishaupt.com/
    Google Scholar: https://scholar.google.com/citations?user=Z3y8b2IAAAAJ&hl=en
    GitHub: https://github.com/luca-weishaupt
    实验室: https://mahmoodlab.org/
comments: false
---

SlideSeek 图 1 的最右边摆着一份报告。显微镜下看到了什么，在哪张图上看到的，最后诊断是什么，都写得很清楚。但主结果表里，哪一列在给这份报告打分？

<!-- more -->

## 同一篇论文，换了一次主角

Luca L. Weishaupt 在哈佛与 MIT 的 HST 项目读博，在 Mahmood Lab 做数字病理。他和 Chengkuan Chen 是 SlideSeek 的共同第一作者。我读了预印本第二版正文、病例图和扩展表 10–12，回头对照了第一版摘要，没有逐表核查局部图像分类的实验。

[第一版](https://arxiv.org/abs/2506.20964v1)先介绍病理模型 PathChat+，说到 *Furthermore* 才引出 SlideSeek。到了[第二版](https://arxiv.org/abs/2506.20964v2)，先交代能够自己在全切片里探索的 SlideSeek，PathChat+ 成了支撑它读懂局部形态的模型。

这个改动其实换了读者对实验的期待。讲模型，我想知道给它一块图能认出什么。讲系统，我想知道没人替它挑图，它能不能把关键的那一块找出来。

## 图 4 的甲状腺病例，比架构图更好懂

负责统筹的 Agent 先提出几种可能，里面有乳头状癌、滤泡性肿瘤和结节性甲状腺肿。负责探索的 Agent 逐级放大，先看结节和包膜，再去高倍视野里找血管侵犯。最终报告把滤泡癌排在首位，鉴别诊断里还保留了滤泡性腺瘤。

这一页最有用的地方，是能看出**上一步的疑问怎么变成了下一步的动作**。如果只是把几段模型对话贴出来，读者很难判断为什么需要分工。

## 专家已经圈好十块图，能不能赢

DDxBench 有 150 张切片。模型给出一个首选诊断，再列两个鉴别诊断。作者在同一套病例上做了一个很强的对照：直接让 PathChat+ 看专家从每张片上挑出的十块含瘤区域。结果如下（论文第二版，图 3、扩展表 11–12）。

| 输入方式 | 首选命中 | 前三个候选中命中 |
|---|---:|---:|
| 专家选区交给 PathChat+ | 80.0% | 92.0% |
| SlideSeek 从整张切片开始找 | 86.0% | 92.7% |

首选诊断的比较，论文报告 p = 0.059。可以说这一组病例上系统自己找图也做到了接近专家选区的水平，不能据此宣称显著胜出。两组看的区域数量、倍率也不一样，不能把差距全部算作多 Agent 分工的贡献。

## 再回到开头那份报告

首选诊断答对了，不代表每句话都能从引用的图上看到。第二版讨论里甚至提到一例编出了免疫组化检测的情况。诊断命中率和报告逐句核查，分明是两场考试。

以后展示一个会写报告的系统，我会把病例图里的句子和结果表对齐。表里只考了诊断，图上就把诊断标清楚；要说显微所见也可靠，还得抽出来逐条核对。这是我读 SlideSeek 最想记住的地方。

## 论文和主页

- [SlideSeek，第二版](https://arxiv.org/abs/2506.20964v2) · [Luca Weishaupt 的主页](https://www.lucaweishaupt.com/)
- 接着读：[Rundong Wang 怎么检查报告里缺了什么](/research/rundong-wang-writing-style/)
