---
title: 读 Yupei Zhang 的论文：报告里的分子标记，是测出来的还是推出来的？
date: 2026-12-26 00:01:00
permalink: research/yupei-zhang-writing-style/
description: 同样一张胶质瘤切片，配上实测的基因表达数据，和配上模型预测的分子状态，能支持的说法不同。对照读一篇多模态论文和 PathGrow 的病例图。
categories:
  - 科研笔记
tags:
  - 论文写作
  - 计算病理
  - 病理 Agent
person:
  name: Yupei Zhang
  at: 剑桥大学，临床神经科学博士生
  works: 计算病理、多模态学习、胶质瘤报告生成
  why: 两篇论文都把组织形态和分子信息放到一起，证据却走了两条不同的路。
  checked: 2026-12-26
  links:
    主页: https://helenypzhang.github.io/
    论文: https://helenypzhang.github.io/publications/
    GitHub: https://github.com/helenypzhang
comments: false
---

PathGrow 图 5 里，坏死旁边写着 I87，IDH 野生型旁边写着 M8。想复核第一项，可以把那块图放大。想复核第二项，要先问：**M8 连到的是一张化验单，还是另一个模型？**

<!-- more -->

## 同一个作者，两种分子信息

Yupei Zhang 在剑桥大学临床神经科学系读博，研究计算病理和多模态学习。这里选了两篇共同一作：MICCAI 2024 的子空间融合论文，以及和 [Hanzhong Zhang](/research/hanzhong-zhang-writing-style/) 共同署名的 PathGrow。前者读了正文、补充材料和公开审稿，后者读了预印本的方法和实验，重点看病例图，没有逐项复核附录。

## 先看两张图里箭头从哪里出发

早一篇论文从肿瘤分类标准的变化讲起：只看组织长什么样还不够，分子标记也会影响分类。图 1 左半边把基因信息拆成两组，一组和肿瘤本身有关，一组和肿瘤微环境（tumour microenvironment）有关。两组信息分别去同一张切片上找对应的形态。右半边才处理两路一起训练时，更新方向打架的问题。

到了 PathGrow，切片还在，**分子信息的来源变了**。按第 3.2 节，模型先从切片提取 mSTAR 特征，再让预测器估计 IDH 等分子标记的状态。图 5 的 M8 就来自这一步。它没有给这个病例增加一份独立的分子检测结果。

我喜欢把两篇的动词圈出来。前一篇在讲怎么把两份资料放在一起；后一篇在讲怎么从一份资料推断另一项属性。都画成两路输入，读者很容易漏掉中间的「预测」。

## 从图 5 读回表 3

图 5 展示同一个病例的两版报告。用上经验后，读片模块对着示例，在相同视野认出了坏死。核分裂检测器给了密度，分子预测器也给了判断。诊断从星形细胞瘤Ⅲ级改成胶质母细胞瘤Ⅳ级，与该病例的参考报告一致。

这么多环节一起变，病例图没法单独说明 M8 帮了多少忙。要找这个答案，得回到表 3。

| PathGrow 的输入变化 | 概念平均平衡准确率 |
|---|---:|
| 完整系统 | 0.677 |
| 去掉分子预测 | 0.645 |
| 去掉细胞测量和核分裂信息 | 0.670 |

论文报告，TCGA-LGG/GBM，固定学到的经验，取五折测试结果的均值。它衡量的是少一类信息后，系统判断报告各项内容的表现。不能把 0.645 读成 IDH 预测器的准确率，也不能拿这张表证明图 5 的改判全靠分子预测。

## 审稿人为什么还想要一组对照

在早一篇的 [MICCAI 公开讨论](https://papers.miccai.org/miccai-2024/434-Paper3080.html)里，审稿人问：为什么一定要把肿瘤和微环境相关基因分开？作者在 R3Q4 中解释了生物学动机，也指向表 1 里没有做这种划分的其他方法。

可那些方法的网络也不同。正式版表 2 分别拿掉了基因引导的一致性策略和梯度协调模块，没有单独换分组规则。我更想看一个朴素的比较：两路结构不动，每组基因数不动，只打乱基因归属。这样才能直接问，分组里的生物学知识到底帮了多少忙。

## 写报告时，我会多留一列

除了「判断」和「编号」，再留一列「来源」，标清是视野所见、工具计数、模型估计，还是实际检测。能点开一个编号，解决的是去哪里查；看到来源，才知道拿什么去查。

## 论文和代码

- [Knowledge-driven Subspace Fusion and Gradient Coordination for Multi-modal Learning，MICCAI 2024](https://papers.miccai.org/miccai-2024/paper/3080_paper.pdf) · [代码](https://github.com/helenypzhang/Subspace-Multimodal-Learning)
- [PathGrow，arXiv:2612.35774](https://arxiv.org/abs/2612.35774)
