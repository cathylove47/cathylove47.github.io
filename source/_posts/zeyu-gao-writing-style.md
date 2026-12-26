---
title: 读高泽宇的 ALPaCA：把「模型多强」拆成一套能复核的评测
date: 2026-12-26 00:02:00
permalink: research/zeyu-gao-writing-style/
description: 同一句「答对了」，可能指选对了选项，也可能只是开放回答里有一部分正确。跟着 ALPaCA 的原始计数读懂这两个分数。
categories:
  - 科研笔记
tags:
  - 论文写作
  - 计算病理
  - 病理 Agent
person:
  name: 高泽宇
  latin: Zeyu Gao
  at: 剑桥大学肿瘤学系，博士后
  works: 计算病理、全切片问答、病理多模态大模型
  why: 同一张图里把模型看到了什么、回答对了多少、谁给它打分放在一起，方便读者复核。
  checked: 2026-12-26
  links:
    主页: https://zeyugaoai.github.io/
    Google Scholar: https://scholar.google.com/citations?user=CeP6dkcAAAAJ
    GitHub: https://github.com/ZeyuGaoAi
    ORCID: https://orcid.org/0000-0003-2365-8318
comments: false
---

开放题答对一半，能不能算答对？如果一篇论文把「完全正确」和「部分正确」加在一起，读者最好还能看见原来两栏各有多少。

<!-- more -->

## 从几篇 Agent 论文的作者表找过来

在 [PathNavigate](/research/chunze-yang-writing-style/) 和 [PlanPath](/research/jiusong-ge-writing-style/) 的作者表里，都能看到高泽宇。他在西安交通大学读博，后来到剑桥大学肿瘤学系做博士后。[西安交大的介绍](https://eie.xjtu.edu.cn/dzxxxb/info/1042/11323.htm)里有这段经历。

我这次读的是他一作的 ALPaCA，发表于 *Nature Communications*。重点看正文、图 3 和图 4、公开审稿与回复，原始数据只核了图 4 的部分工作表，没有逐项核查补充实验。它做的是全切片问答，正好可以拿来理解后面那些会自己选图的 Agent 到底多做了哪一步。

## 为什么图 4 先画输入，再报分数

病理大模型面对的第一个问题，是怎么把一张巨大的切片交给语言模型。ALPaCA 比较了六种把图块特征整理成模型输入的办法，最后把按形态归纳代表特征的 GMM 和让文本参与筛选的 LongFormer 组合起来。

那通用模型要怎么比？图 4a 先把两种可能的输入画出来：一张全片缩略图，或者一组代表性图块。前者保住布局，后者留住局部细节。看到模型名后面的 T 和 RP，先弄清它看到了什么，再看它答对多少。

## 开放题的分数，我按原表算了一遍

图 4c 用 GPT-4o 给开放回答分档。下表摘自论文随附的 Source Data，取 Overall 部分的 1,357 道题。最后一列把完全正确和部分正确相加，再除以总题数。

| 模型 | 完全正确 | 部分正确 | 两者合计占比 |
|---|---:|---:|---:|
| Gemini-2.0，代表性图块 | 362 | 336 | 51.4% |
| ALPaCA | 628 | 331 | 70.7% |

放在一起，最显眼的是两者拿到「部分正确」的次数很接近，真正拉开距离的是「完全正确」。只给最后一列，读者看不到这一点。也不能把 70.7% 写成「七成回答完全正确」。

按原始计数，两行相差 261 题，折合约 19.2 个百分点。论文正文在这段比较里写的是 15%。用图 4c 的这两行和上述算法，我没能复算出这个数，所以保留原始计数和计算口径。

## 为什么有个队列没有开放题

公开审稿里有人追问，剑桥的卵巢癌队列 CUH-OV 为什么只有封闭题？作者解释，数据使用协议限制把报告传给外部服务，不能照搬用第三方模型从报告生成开放题的流程。这个队列的结果只回答了有选项时模型表现如何。

## 我会把评测表再拆一列

读自动报告时，我尤其想知道「部分正确」剩下的那部分是什么。漏写了一种形态，和把一种形态说反了，都可能被压进同一栏。要是还能分别列出遗漏和矛盾，读者才知道这套系统最需要改的是补漏，还是纠错。

## 论文和代码

- [ALPaCA 正文、源数据与公开审稿](https://www.nature.com/articles/s41467-026-76372-z) · [开放全文](https://pmc.ncbi.nlm.nih.gov/articles/PMC13586377/)
- [代码](https://github.com/ZeyuGaoAi/ALPaCA) · [数据](https://huggingface.co/CNX-PathLLM/datasets) · [模型](https://huggingface.co/CNX-PathLLM/Llama-slideQA)
