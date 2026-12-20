# 49｜NextStep-1：自回归 Transformer 吐连续图像 token，用小型流匹配头代替扩散解码器

**论文**：NextStep-1: Toward Autoregressive Image Generation with Continuous Tokens at Scale，NextStep Team（StepFun，Chunrui Han 等）；ICLR 2026 Oral；arXiv `2508.10711`（2025-08-14）
**定位**：文生图自回归（AR）要么依赖沉重的扩散模型处理连续 token，要么用 VQ 离散化而有量化损失；NextStep-1 用 14B 的因果 Transformer 做逐 token 预测，每个连续图像 token 由一个 157M 的流匹配头采样，文本仍走普通语言建模头
**核验**：2026-12-02 核对 arXiv 摘要页（作者、日期、代码链接）、ICLR 2026 oral 总列表（标题在列）与官方仓库 `stepfun-ai/NextStep-1`（返回 200，README 标 ICLR 2026 Oral）。本页只读了摘要与检索得到的 §6.2 摘要，未逐节核对实验；摘要未给具体指标，故本页不引用数字。

## 原文摘要

> Prevailing autoregressive (AR) models for text-to-image generation either rely on heavy, computationally-intensive diffusion models to process continuous image tokens, or employ vector quantization (VQ) to obtain discrete tokens with quantization loss. In this paper, we push the autoregressive paradigm forward with NextStep-1, a 14B autoregressive model paired with a 157M flow matching head, training on discrete text tokens and continuous image tokens with next-token prediction objectives. NextStep-1 achieves state-of-the-art performance for autoregressive models in text-to-image generation tasks, exhibiting strong capabilities in high-fidelity image synthesis. Furthermore, our method shows strong performance in image editing, highlighting the power and versatility of our unified approach. To facilitate open research, we will release our code and models to the community.

## 中文摘要

> 当前主流的文生图自回归（AR）模型要么依赖沉重、计算密集的扩散模型来处理连续图像 token，要么采用向量量化（VQ）得到有量化损失的离散 token。本文推进自回归范式：NextStep-1 是一个 14B 的自回归模型，搭配一个 157M 的流匹配头，以离散文本 token 与连续图像 token、用下一 token 预测目标训练。NextStep-1 在文生图任务上取得自回归模型中的最优表现，展现出强大的高保真图像合成能力。此外，该方法在图像编辑上也表现强劲，体现了统一方案的能力与通用性。为促进开放研究，我们将向社区发布代码与模型。

*译文逐句对译，未增删。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 文生图自回归模型要处理图像 token，但连续与离散两条路线各有代价
现有做法 | 要么依赖沉重的扩散模型处理连续图像 token，要么用 VQ 离散化带来量化损失
关键缺口 | 连续 token 的逐 token 建模缺少可扩展的高效分布采样方式
核心矛盾 | 自回归需要离散、易预测的 token，而高保真图像又适合连续的表示
本文切口 | 用大规模因果 Transformer 预测连续图像 token，并以小型流匹配头采样每个 token
```

**图意说明**：这条链对比连续 token 配扩散与离散 token 配 VQ 的两难，引出用自回归主干加小型流匹配头处理连续图像 token 的折中方案。

### 论文框架图

```pipeline
输入 | 文本 token 序列与连续图像 token 序列
自回归主干 | 14B 因果 Transformer 对离散文本与连续图像 token 做下一 token 预测
文本预测 | 文本 token 走普通语言建模头输出
图像采样 | 每个连续图像 token 由 157M 流匹配头条件采样得到
输出 | 高保真生成图像，也可用于图像编辑任务
```

**图意说明**：文本与连续图像 token 共用同一个自回归主干，文本由语言建模头输出，图像 token 则交由流匹配头逐 token 采样，体现统一序列建模的数据流。
## 为什么入选趋势线

1. **扩散/流匹配被「降级」为一个局部头**：在 AR 里，流匹配不再是整个生成框架，而是逐 token 的条件分布建模器（接近「扩散头」的思路）。这代表另一个趋势——理解与生成统一的大模型里，连续生成靠一个小流头，而不是单独的扩散主干。
2. **连续 token 绕开量化损失**：与 RAE（16）、RAEv2（17）、PixelDiT（50）讨论的「VAE/自动编码器是否有损」是同一问题的另一端：这里把 AR 的离散瓶颈去掉。
3. 与 LLaDA（20）、Flexibility Trap（51）构成「语言模型与图像生成的范式交汇」：扩散语言模型在往 AR 靠拢，AR 图像模型在往连续/流靠拢。

**本页判断**：论文自己讨论了「tokenizer 是关键」以及连续潜空间自回归的稳定性挑战；对医学影像（高分辨率、3D、长序列）而言，14B 规模与逐 token 推理成本是直接障碍，更可能被借鉴的是「流匹配头」这个模块。

## 可以想的 idea

1. **（本页判断）把 AR + 流匹配头用于 WSI 的 patch 序列生成**：病理 WSI 天然是大量 patch token 的序列，可考虑用病理基础模型特征当连续 token，流头采样下一个 patch 的特征，再由解码器还原；对比扩散式 patch 生成在全局一致性（组织结构拼接）上的差异。
2. **（本页判断）MRI k 空间逐行/逐线预测**：把 k 空间采样线当序列，流头预测下一条线的连续值，作为欠采样补全的一种生成式先验，与 Flower（45）这类基于流匹配的逆问题求解器对比。

## 链接

- [arXiv 2508.10711](https://arxiv.org/abs/2508.10711)
- [ICLR 2026 Oral 列表](https://iclr.cc/virtual/2026/events/oral)
- [官方代码 stepfun-ai/NextStep-1](https://github.com/stepfun-ai/NextStep-1)
