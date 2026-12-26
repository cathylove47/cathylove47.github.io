---
title: 读 Chunze Yang 的 PathNavigate：把「先问再找」倒过来
date: 2026-12-26 00:09:00
permalink: research/chunze-yang-writing-style/
description: 问题里没写出关键形态，拿问题去搜图就可能漏掉它。PathNavigate 先找这张切片上不寻常的区域，再让问题参与排序。
categories:
  - 科研笔记
tags:
  - 论文写作
  - 计算病理
  - 病理 Agent
person:
  name: Chunze Yang
  at: 西安交通大学，计算机科学与技术学院
  works: 计算病理、病理 Agent、全切片视觉问答
  why: 他把问句什么时候参与选图当成了实验变量。
  checked: 2026-12-26
  links:
    Google Scholar: https://scholar.google.com/citations?user=bmTNYucAAAAJ
    论文页面: https://neurips.cc/virtual/2026/loc/sydney/poster/154224
comments: false
---

「这是什么组织学类型？」这句话没有告诉你去找哪种细胞、哪种排列。假如模型第一步就拿它和每块组织算相似度，决定答案的那一小块，可能根本排不到前面。

<!-- more -->

## 给习惯做法起一个名字

Chunze Yang 署名西安交通大学计算机科学与技术学院，是 PathNavigate 的第一作者。我读了论文正文、主要图表和部分附录，也对照了公开的推理说明，没有运行代码。论文列在 [NeurIPS 2026 海报日程](https://neurips.cc/virtual/2026/loc/sydney/poster/154224)里。

引言把许多现成系统的共同做法叫作 *question-first*，也就是让问题决定第一轮从哪里找。这个名字取得好。读完不用记住前面几套系统各用了什么模型，只要盯着一个地方：**问句在哪一步开始给图块打分？**

## 顺着图 1 找问句的位置

图 1 的后两栏对我最有用。前一种做法按问题找图，选完图再推理。PathNavigate 先粗扫一遍这张切片，找相对少见的组织形态，形成候选池。到池子里挑下一批要细看的区域时，才把问题和图像的匹配程度算进来。

这里有个容易说过头的地方。粗扫时仍然会根据问题类型安排视野间距和预算。推迟的是用题目内容给局部图像排相关性，没把问题整个藏起来。

那它怎么知道哪里少见？每张切片都有一份从头开始更新的记忆。遇到新图块，先算为了学会重建它，记忆需要做多大调整。这个量越大，作者就越觉得值得回头看看。反常只意味着值得检查，还不能据此下诊断。

## 先看表 3，再看表 2

表 3 把候选区域改成随机选择，WSI-VQA 总分由 56.34 降到 49.50；保留扫描、去掉 PLIP 问句重排，降到 53.42（论文报告）。这两个对照分别在问，第一轮圈地和第二轮筛选有没有用。

表 2 却有个更值得追的问题。下表是论文报告的 WSI-VQA 分项分数：

| 方法 | 选择题 | 开放题 |
|---|---:|---:|
| PathAgent | 51.54 | 13.91 |
| PathNavigate | 52.21 | 61.00 |

选择题的差距不到一个点，开放题却差得很远。我顺着[原始实验说明](https://github.com/Pureeeee/PathNavigate_/blob/HEAD/original/README.md)往下查，发现复现流程跑两遍。选择题取第一遍结果，第二遍对部分乳腺癌组织学类型的开放题加了优先考虑浸润性发现的提示。

这不能告诉我们提示贡献了多少。但如果要把开放题的变化单独归因于导航顺序，我还想看到提示完全相同的对照。

## 我会借用的画法

把两条流程上下对齐，用一根箭头标出问句进入排序的位置。然后在旁边放一块被旧流程漏掉的组织，让读者看清为什么挪动这根箭头会改变答案。

## 论文和代码

- [PathNavigate](https://arxiv.org/abs/2605.23559) · [代码](https://github.com/Pureeeee/PathNavigate_)
- 同一组作者把问题扩到多张切片：[Jiusong Ge 的 PlanPath](/research/jiusong-ge-writing-style/)
