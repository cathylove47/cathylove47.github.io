# 47｜GLASS Flows：用 ODE 采样「转移核」，让奖励对齐的推理期搜索不再被 SDE 拖慢

**论文**：GLASS Flows: Efficient Inference for Reward Alignment of Flow and Diffusion Models，Peter Holderrieth、Uriel Singer、Tommi Jaakkola、Ricky T. Q. Chen、Yaron Lipman、Brian Karrer；ICLR 2026 Oral；arXiv `2509.25170`（2025-09-29，arXiv 标题为「Transition Sampling for Alignment of Flow and Diffusion Models」）
**定位**：推理期奖励对齐（Feynman-Kac Steering、搜索类方法）要从转移核 p(x_t′ | x_t) 采样，以往只能用 SDE；GLASS Flows 在预训练模型内「再套一个流匹配模型」，用 ODE 采到同样的转移，无需重训
**核验**：2026-12-02 核对 ICLR 虚拟站 oral 页与 ICLR 2026 oral 总列表（标题、作者、Oral 标记）及 arXiv 摘要；读了 arXiv 引言（转移核动机、Gaussian Latent Sufficient Statistic 命名）。官方仓库 `PeterHolderrieth/glass_flows_tutorial` 返回 200，但论文说明它只是算法 1 的最小实现，未见大规模文生图实验的公开代码。实验数字未逐项核对。

## 原文摘要

> The performance of flow matching and diffusion models can be greatly improved at inference time using reward adaptation algorithms, yet efficiency remains a major limitation. While several algorithms were proposed, we demonstrate that a common bottleneck is the *sampling* method these algorithms rely on: many algorithms require to sample Markov transitions via SDE sampling, which is significantly less efficient and often less performant than ODE sampling. To remove this bottleneck, we introduce GLASS Flows, a new sampling paradigm that simulates a ''flow matching model within a flow matching model'' to sample Markov transitions. As we show in this work, this ''inner'' flow matching model can be retrieved from any pre-trained model without any re-training, effectively combining the efficiency of ODEs with the stochastic evolution of SDEs. On large-scale text-to-image models, we show that GLASS Flows eliminate the trade-off between stochastic evolution and efficiency. GLASS Flows improve state-of-the-art performance in text-to-image generation, making it a simple, drop-in solution for inference-time scaling of flow and diffusion models.

*来源：ICLR 2026 Oral 页面摘要。*

## 中文摘要

> 借助奖励适配算法，流匹配与扩散模型的性能可在推理期大幅提升，但效率仍是主要瓶颈。已有多种算法，而我们发现它们共同依赖的「采样」方式才是瓶颈：许多算法需要通过 SDE 采样来取马尔可夫转移，这比 ODE 采样低效、效果也常常更差。为去掉这一瓶颈，我们提出 GLASS Flows，一种新的采样范式：模拟「流匹配模型之内的流匹配模型」来采样马尔可夫转移。我们证明这个「内部」流匹配模型可以从任意预训练模型中取得，无需重新训练，从而兼得 ODE 的效率与 SDE 的随机演化。在大规模文生图模型上，GLASS Flows 消除了「随机演化」与「效率」之间的取舍，提升了文生图的最优表现，是流与扩散模型推理期扩展的即插即用方案。

*译文逐句对译，未增删。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 流匹配与扩散模型可在推理期通过奖励适配提升性能
现有做法 | Feynman-Kac Steering 等搜索方法需从转移核采样候选
关键瓶颈 | 以往只能用 SDE 采马尔可夫转移，效率低且效果常更差
核心矛盾 | 推理期搜索需要随机演化，但又希望保有 ODE 的高效采样
本文切口 | 在预训练模型内构造内层流匹配，用 ODE 采同样的转移核
```

**图意说明**：这条链说明推理期奖励对齐的瓶颈在转移核采样方式，而非奖励算法本身，因此 GLASS Flows 从采样器入手。

### 论文框架图

```pipeline
输入数据 | 任意预训练的流匹配或扩散模型与奖励函数
内层流构造 | 从预训练模型提取高斯潜变量充分统计量，构造内层流匹配模型
ODE 转移采样 | 用 ODE 模拟内层流，采样马尔可夫转移核 $p(x_{t'} \mid x_t)$
奖励对齐搜索 | 在推理期结合 Feynman-Kac Steering 等算法做多候选搜索
输出结果 | 奖励对齐后的生成结果，无需重新训练且可直接替换采样器
```

**图意说明**：流程在预训练模型内部构造可提取的内层流，用 ODE 采样转移核后接入奖励对齐搜索，从而兼得随机演化与 ODE 效率。

## 为什么入选趋势线

1. **推理期扩展的瓶颈被点名并拆掉**。NTS（43）、GenSCO（44）都在「多评估、选最好」；这类算法要在每步分叉出多个候选，分叉必须有随机性，于是被迫用 SDE。GLASS 说明：转移核 p(x_t′|x_t) 可以用高斯潜变量的充分统计量构造出一个内层流，用 ODE 照样采出来（论文把这一构造命名为 Gaussian Latent Sufficient Statistic Flows）。
2. 与 Flow-GRPO（18）形成对照：Flow-GRPO 为了做策略梯度必须把 ODE 改写成 SDE，GLASS 反向证明「不必改写」；论文也展示了与 Feynman-Kac Steering 的组合。
3. **即插即用**：不改训练、不换模型，只换采样器，对已经在用大模型的人门槛低。

**本页判断**：ICLR Oral 的结果在文生图奖励对齐上，尚无医学图像证据；价值在于它让「分叉—打分—剪枝」这类搜索的单位成本下降，对需要大量候选的任务（逆问题、条件合成）更相关。

## 可以想的 idea

1. **（本页判断）MRI/逆问题里的粒子搜索**：用数据一致性残差（‖A x̂ − y‖）当奖励，GLASS 转移做 SMC/Feynman-Kac 分叉，比较与 DAPS（31）、ReSample（25）在同样 NFE 下的 PSNR 与不确定性校准；关键检验是 ODE 转移是否保住多样性，而不是仅让均值更好。
2. **（本页判断）病理合成的质量过滤**：以「分类器/基础模型特征一致性」为奖励，在潜空间做分叉剪枝，替代生成后再筛选；对照 DiffusionNFT（19）这类训练期方案，看推理期搜索在小数据域是否更稳。

## 链接

- [ICLR 2026 Oral 页面](https://iclr.cc/virtual/2026/oral/10006825)
- [OpenReview forum vH7OAPZ2dR](https://openreview.net/forum?id=vH7OAPZ2dR)
- [arXiv 2509.25170](https://arxiv.org/abs/2509.25170)
- [最小实现 PeterHolderrieth/glass_flows_tutorial](https://github.com/PeterHolderrieth/glass_flows_tutorial)
