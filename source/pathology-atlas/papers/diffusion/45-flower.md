# 45｜Flower：面向线性逆问题与压缩感知 MRI 的流匹配后验求解器

**论文**：Flower: A Flow-Matching Solver for Inverse Problems，Mehrsa Pourya, Bassam El Rawas, Michael Unser，ICLR 2026（EPFL Biomedical Imaging Group）；arXiv:2509.26287（2025-09 首版，ICLR 2026 正式发表）
**定位**：预训练 Flow Matching 逆问题求解器、三步迭代（流一致终点估计 → 测量可行集精修 → 时间推进重投影）、近似贝叶斯后验采样理论、含径向压缩感知 MRI（CS-MRI）实战实现
**精读核验**：2026-12-02 依据 arXiv:2509.26287 / ICLR 2026 逐字原文摘要（OpenAlex 核验）、OpenReview 与 ICLR 公开方法摘要及官方仓库 `mehrsapo/Flower` README（含 `environment.yml`、`download_models.sh`、`scripts/` 与 CS-MRI 径向采样 notebook）核查撰写；**只读未复现、未下载权重或运行脚本，主表逐任务具体 PSNR/SSIM/LPIPS 数值待核对 PDF 原表补录**。

## 原文摘要

> We introduce Flower, a solver for linear inverse problems. It leverages a pre-trained flow model to produce reconstructions that are consistent with the observed measurements. Flower operates through an iterative procedure over three steps: (i) a flow-consistent destination estimation, where the velocity network predicts a denoised target; (ii) a refinement step that projects the estimated destination onto a feasible set defined by the forward operator; and (iii) a time-progression step that re-projects the refined destination along the flow trajectory. We provide a theoretical analysis that demonstrates how Flower approximates Bayesian posterior sampling, thereby unifying perspectives from plug-and-play methods and generative inverse solvers. On the practical side, Flower achieves state-of-the-art reconstruction quality while using nearly identical hyperparameters across various linear inverse problems. Our code is available at https://github.com/mehrsapo/Flower.

*来源：arXiv:2509.26287 / ICLR 2026 逐字原文摘要（经 OpenAlex 核验）。*

## 中文摘要

> 本文提出 Flower，一种面向线性逆问题的求解器，利用预训练流模型生成与观测测量一致的重建结果。Flower 通过包含三个步骤的迭代过程运行：（i）流一致终点估计，由速度网络预测去噪后的目标状态；（ii）精修步，将估计出的终点投影至由前向算子定义的可行集；（iii）时间推进步，将精修后的终点沿流轨迹重新投影以推进时间步。我们给出了理论分析，证明 Flower 如何近似贝叶斯后验采样，从而统一即插即用（PnP）方法与生成式逆问题求解器的视角。在实践层面，Flower 在多种线性逆问题上使用几乎完全相同的超参数即可达到最先进的重建质量。代码开源于 https://github.com/mehrsapo/Flower。

*译文：逐句对译上方原文摘要，未增删压缩。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话核心直觉：**Flow Matching 轨迹比扩散直、采样步数少，但传统扩散逆问题求解器（如 DPS、DDRM）直接硬搬到流模型上往往调参敏感或缺乏理论统一；Flower 把每一步拆成极干净的“速度场预测干净终点 → 测量算子可行集投影 → 沿流轨迹重投影推进”三步循环，既在理论上统一了 PnP 与贝叶斯后验采样，又几乎用一套超参通吃多种线性逆问题（包括径向 CS-MRI）。**

它补齐了本库“通用扩散逆问题求解器”（DPS / DDRM / ΠGDM / DAPS / N-HMC）向 **Flow Matching 时代**过渡的关键一块拼图：

1. **极简三步循环**：无需昂贵的雅可比反传（避开类似 [DPS](28-dps.md) 中对神经网络求导的显存与数值抖动痛点），把物理约束完全放在预测出的干净终点 $\hat{x}_1$ 上做可行集投影/近端精修。
2. **统一 PnP 与后验采样的理论桥梁**：EPFL Michael Unser 团队（生物医学成像与反问题权威课题组）从贝叶斯视角证明，该三步迭代本质上在近似条件后验采样，打通了经典 Plug-and-Play 优化与现代流匹配生成求解器。
3. **跨任务超参极稳且原生带 CS-MRI 案例**：官方仓库不仅提供自然图像去模糊/超分/修复脚本，还直接附带了**径向采样压缩感知 MRI（CS-MRI）**的可运行 Notebook，工程迁移门槛极低。

## 2. 问题及研究位置

随着 [Flow Matching](08-flow-matching.md) 和 [Rectified Flow](09-rectified-flow.md) 逐步替代传统 DDPM/SDE，如何用**预训练流模型**零样本求解线性逆问题 $y = Hx + n$ 成为 2025–2026 的焦点：

| 预训练生成先验逆问题路线 | 代表方法 | 核心机制 | 常见痛点 |
| :--- | :--- | :--- | :--- |
| 得分扩散似然梯度引导 | [DPS](28-dps.md)、[ΠGDM](30-pigdm.md) | 穿越去噪网络求雅可比梯度 | 显存占用大、步长超参对任务和噪声水平高度敏感 |
| 扩散分解 / 退火求解 | [DDRM](29-ddrm.md)、[DAPS](31-daps.md)、[N-HMC](34-nhmc.md) | 奇异值分解或解耦噪声退火 | 面向传统扩散 SDE/DDPM，并非针对流匹配直线路径设计 |
| 流匹配即插即用 | PnP-Flow | 流速度场作去噪器交替梯度步 | 与精确贝叶斯后验采样之间的理论联系较弱 |
| **Flower（本文）** | **三步终点估计-可行集投影-流轨迹推进** | **统一 PnP 与近似贝叶斯后验采样** | 依赖预训练流模型质量，面向强非线性和盲逆问题仍需扩展 |

## 3. 核心方法和数据流

核心转换：**把“在含噪中间态 $x_t$ 上强行求难算的似然梯度 $\nabla_{x_t}\log p_t(y \mid x_t)$”转化为“先用流速度场直推到干净终点 $\hat{x}_1$，在干净图像空间用前向算子 $H$ 做确定性可行集精修，再按流轨迹重投影回下一时刻 $t + \Delta t$”**。

```pipeline
流一致终点估计 | 在时刻 $t$，用预训练速度网络 $v_\theta(x_t, t)$ 沿当前直线流方向一步预测干净目标估计 $\hat{x}_1 = x_t + (1 - t)\,v_\theta(x_t, t)$
测量可行集精修 | 将干净终点估计 $\hat{x}_1$ 投影或近端更新到物理测量算子 $H$ 定义的约束集（满足 $H x \approx y$），得到测量一致终点 $\tilde{x}_1$
时间推进重投影 | 将精修后的终点 $\tilde{x}_1$ 结合噪声分量沿条件流路径重投影到下一时刻 $t' = t + \Delta t$，生成 $x_{t'}$
迭代收敛出图 | 重复上述三步循环直至 $t \to 1$，输出兼具流先验细节与物理测量一致性的重建结果
```

以线性条件最优传输流路径 $x_t = (1-t)x_0 + t x_1$（$t \in [0, 1]$，其中 $x_0$ 为源噪声、$x_1$ 为干净图像）为例，三步核心更新可直观概括为（精确精修算子与时间推进随机权重以 ICLR 2026 正文公式为准）：

$$
\hat{x}_1 = x_t + (1-t)\,v_\theta(x_t, t), \qquad \tilde{x}_1 = \mathcal{P}_{H, y}(\hat{x}_1), \qquad x_{t'} = t'\,\tilde{x}_1 + (1 - t')\,\tilde{x}_0
$$

白话解释：第一步相当于“顺着当前速度箭头一口气看清终点长什么样”；第二步在干净图像空间里用物理测量 $y$ 把终点修准（例如把 CS-MRI 已知的傅里叶/径向频域数据校正回去）；第三步把修准后的终点重新插值回下一时间节点 $t'$，既保持在预训练流模型熟悉的概率路径上，又不断把物理一致性往前推进。

> [!TIP]
> 对比 [DDS](../mri/20-dds.md)（扩散分解采样器）与 Flower：两者核心直觉高度同源——都是“先预测干净图像（Tweedie / 速度外推）→ 在干净空间做物理一致性投影 → 再退回轨迹下一步”，区别在于 Flower 原生建立在连续流匹配的直线路径上，并补上了近似贝叶斯后验采样的理论推导。

## 4. 论文证据与实验范围

- **评测任务与数据集（已核验 OpenReview / 官方仓库）**：
  - 自然图像线性逆问题：高斯去模糊、超分辨率、图像修复（如 AFHQ-Cat 等公开基准），评测 PSNR、SSIM、LPIPS；
  - **医学压缩感知成像**：采用真实 MRI 采样模式（如径向傅里叶采样）的 **Compressed Sensing MRI（CS-MRI）** 评测，并与 PnP-Flow 等流匹配逆问题基线对比。
- **核心结论**：在多类线性逆问题上使用**几乎一致的默认超参数**即可取得领先重建质量，在 CS-MRI 傅里叶欠采样基准上有效恢复高频细节（主表具体分任务 PSNR/SSIM/LPIPS 数值待对照 ICLR 2026 PDF 原表补录）。
- **范围限制**：
  - 理论与实验聚焦**已知线性前向算子 $H$**，对于盲逆问题（未知运动、线圈灵敏度失配）或高度非线性物理算子尚未直接展开；
  - 仓库本身侧重推理求解器，依赖外部预训练好的流模型权重。

## 5. 复现与审计重点

- **官方仓库已核验**：[`mehrsapo/Flower`](https://github.com/mehrsapo/Flower)（ICLR 2026 官方实现，EPFL BIG）。
- **已核验运行入口（源自仓库 README）**：
  - 环境配置：`conda env create -f environment.yml && conda activate flower`
  - 权重下载：`bash download_models.sh`
  - 推理脚本：`scripts/` 下提供各逆问题运行脚本（如 `bash scripts/run_gaussian_deblurring.sh`），并内置 **径向 CS-MRI** Jupyter Notebook 示例。
- **审计关注点**：
  1. 核对 CS-MRI Notebook 中使用的流模型先验是自然图像模型还是 MRI 专训流模型，以及径向采样算子是否支持多线圈复数 $k$-space（还是单线圈模拟幅度图）；
  2. 重点对比 Flower 与 [UPMRI](../mri/22-upmri.md)（ICLR 2026 投影条件流匹配，直接无监督训练于多线圈 $k$-space）及 [MPFlow](../mri/18-mpflow.md)（MICCAI 2026 多模态后验引导流匹配）在同 NFE 下的精度与耗时；
  3. 检查时间推进步中噪声重注入比例（确定性重用 $x_0$ vs. 随机重采样）对高加速 MRI 幻觉与方差的影响。

## 6. 建议阅读顺序

原文摘要 → §1 为何需要统一 PnP 与流匹配逆问题求解器 → §2–§3 Flower 三步迭代推导与贝叶斯后验近似定理 → 跨任务统一超参实验与 CS-MRI 傅里叶采样结果 → 打开 `mehrsapo/Flower` 直接通读 CS-MRI Notebook 与三步核心循环代码。

## 7. 前后关联

- 与 [Flow Matching](08-flow-matching.md)、[Rectified Flow](09-rectified-flow.md) 关联：是流匹配基础底座在“免训练线性逆问题求解”上的直接代表作。
- 与 [DPS](28-dps.md)、[DDRM](29-ddrm.md)、[DAPS](31-daps.md)、[N-HMC](34-nhmc.md) 关联：补齐站内扩散逆问题求解器谱系从 DDPM/SDE 到 Flow Matching 的关键演进节点。
- 与 [UPMRI](../mri/22-upmri.md)、[MPFlow](../mri/18-mpflow.md)、[DDS](../mri/20-dds.md) 关联：适合横向对比“通用流逆问题求解器（Flower）”与“MRI 专用多线圈流匹配（UPMRI/MPFlow）”在投影步与速度场设计上的异同。

## 8. 链接

- [arXiv:2509.26287](https://arxiv.org/abs/2509.26287)（ICLR 2026）
- [OpenAlex 元数据](https://doi.org/10.48550/arxiv.2509.26287)
- [官方代码 mehrsapo/Flower](https://github.com/mehrsapo/Flower)
