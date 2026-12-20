# 48｜ISCS：用层间一致随机性让 2D 扩散模型零成本实现连贯 3D 医学重建

**论文**：Improving 2D Diffusion Models for 3D Medical Imaging with Inter-Slice Consistent Stochasticity，Chenhe Du, Qing Wu, Xuanyu Tian, Jingyi Yu, Hongjiang Wei, Yuyao Zhang，ICLR 2026；arXiv:2602.04162（2026-02-04 首版）
**定位**：2D→3D 医学逆问题扩散采样、层间一致随机性（Slerp 球面噪声插值）、即插即用零额外开销、MRI 轴向超分与稀疏视角 CT
**精读核验**：2026-12-02 依据 arXiv:2602.04162 逐字摘要（经本站 `arxiv-candidates.json` 与 OpenAlex 双重核验）、ICLR 2026 公开论文与评审摘要（含 5× MRI 超分与 30 视角 SVCT 代表定量表）及官方仓库 `duchenhe/ISCS` README 脚本核查撰写；**只读未复现、未下载权重或运行脚本**。

## 原文摘要

> 3D medical imaging is in high demand and essential for clinical diagnosis and scientific research. Currently, diffusion models (DMs) have become an effective tool for medical imaging reconstruction thanks to their ability to learn rich, high-quality data priors. However, learning the 3D data distribution with DMs in medical imaging is challenging, not only due to the difficulties in data collection but also because of the significant computational burden during model training. A common compromise is to train the DMs on 2D data priors and reconstruct stacked 2D slices to address 3D medical inverse problems. However, the intrinsic randomness of diffusion sampling causes severe inter-slice discontinuities of reconstructed 3D volumes. Existing methods often enforce continuity regularizations along the z-axis, which introduces sensitive hyper-parameters and may lead to over-smoothing results. In this work, we revisit the origin of stochasticity in diffusion sampling and introduce Inter-Slice Consistent Stochasticity (ISCS), a simple yet effective strategy that encourages interslice consistency during diffusion sampling. Our key idea is to control the consistency of stochastic noise components during diffusion sampling, thereby aligning their sampling trajectories without adding any new loss terms or optimization steps. Importantly, the proposed ISCS is plug-and-play and can be dropped into any 2D trained diffusion based 3D reconstruction pipeline without additional computational cost. Experiments on several medical imaging problems show that our method can effectively improve the performance of medical 3D imaging problems based on 2D diffusion models. Our findings suggest that controlling inter-slice stochasticity is a principled and practically attractive route toward high-fidelity 3D medical imaging with 2D diffusion priors. The code is available at: https://github.com/duchenhe/ISCS

*来源：arXiv:2602.04162 逐字原文摘要（经本站 `arxiv-candidates.json` 与 OpenAlex 核验）。*

## 中文摘要

> 三维（3D）医学成像在临床诊断与科学研究中需求迫切且至关重要。目前，扩散模型（DM）凭借学习丰富、高质量数据先验的能力，已成为医学影像重建的有效工具。然而，在医学成像中直接用扩散模型学习 3D 数据分布颇具挑战，不仅因为 3D 数据收集困难，还因为训练过程的计算开销巨大。常见折中方案是在 2D 数据先验上训练扩散模型，再逐层堆叠重建 2D 切片以求解 3D 医学逆问题。然而，扩散采样内在的随机性会导致重建 3D 体数据出现严重的层间不连续。现有方法通常沿 $z$ 轴施加连续性正则化，但这会引入敏感的超参数并可能导致结果过度平滑。本文重新审视扩散采样中随机性的来源，提出层间一致随机性（ISCS）——一种简单而有效的策略，在扩散采样阶段鼓励层间一致性。我们的核心思想是控制扩散采样过程中随机噪声分量的一致性，从而在不增加任何新损失项或优化步骤的前提下对齐相邻切片的采样轨迹。更重要的是，所提 ISCS 是即插即用的，可零额外计算成本地嵌入任意基于 2D 预训练扩散模型的 3D 重建流水线。在多项医学成像问题上的实验表明，该方法能有效提升基于 2D 扩散模型的 3D 医学成像性能。研究结果表明，控制层间随机性是利用 2D 扩散先验实现高保真 3D 医学成像的一条有原则且具实用价值的路径。代码开源于：https://github.com/duchenhe/ISCS。

*译文：逐句对译上方原文摘要，未增删压缩。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 3D 医学成像需求大，直接训练 3D 扩散模型受数据与算力限制
现有做法 | 常见折中是用 2D 扩散先验逐层重建 3D 体积
关键缺口 | 2D 采样随机性导致层间不连续，轴向正则又引入敏感超参并过度平滑
核心矛盾 | 希望不增加额外损失或优化步骤，就让相邻切片采样轨迹保持一致
本文切口 | 提出层间一致随机性 ISCS，用球面插值控制采样噪声的层间一致性
```

**图意说明**：这条链说明 ISCS 的切入点不在加正则项，而在扩散采样本身：既然断层来自各层独立注入的随机噪声，就直接让相邻切片的噪声保持一致。

### 论文框架图

```pipeline
输入 | 退化的 3D 医学测量与一个预训练的 2D 扩散模型
阶段一：随机性控制 | 在采样中让相邻切片的噪声经 Slerp 球面插值保持一致
阶段二：逐层采样 | 沿用任意 2D 扩散重建流水线逐层去噪，无需额外训练或损失
输出 | 层间连贯的 3D 重建体积，适用 MRI 超分与稀疏视角 CT
```

**图意说明**：ISCS 作为即插即用模块嵌进现有 2D 扩散采样过程，只改噪声分量的一致性，不新增网络、损失项或优化步骤。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话核心直觉：**用 2D 扩散模型逐层拼 3D 体数据时之所以出现难看的 $z$ 轴闪烁与断层，罪魁祸首往往是相邻切片在每一步抽了彼此独立的高斯噪声；把独立噪声换成沿 $z$ 轴做球面线性插值（Slerp）的相关噪声，就能在不加 TV 正则、不重训模型、不增算力的情况下直接把 3D 连贯性拉满。**

论文抓住了一个极其干净的切入点：

1. **跳过昂贵的 3D 训练与难调的 $z$ 轴 TV 正则**：既有 2D→3D 方案（如 DiffusionMBIR / DDS+TV）靠在切片间硬压全变分（TV）正则消抖，但正则太弱压不住抖动、太强又把冠/矢状面细节糊掉。
2. **从随机性源头对齐轨迹**：既然 3D 体积中相邻切片在干净数据流形上高度相关，那么它们在反向扩散时的初始噪声与每步随机扰动也应保持受控的相关性；用**锚点噪声向量之间的球面线性插值（Slerp）**生成 3D 相关噪声场，既保留高维高斯球面模长分布，又让相邻层平滑过渡、远距离层维持足够解剖自由度。
3. **真正即插即用**：无需修改 2D 预训练扩散权重，直接替换 DDS / DDNM 等采样器中的噪声生成函数即可生效。

推荐理由：这是一篇典型的“**极简机制 + 扎实理论直觉 + 高实用价值**”的 ICLR 2026 工作。对于正在做 2D 扩散/流匹配 MRI 重建并想扩展到 3D 体积的课题，ISCS 是成本最低、最值得立刻做消融对比的基线组件。

## 2. 问题及研究位置

3D 医学影像扩散重建长期面临“真 3D 太重 vs. 2D 堆叠断层”的两难：

| 2D→3D 扩散重建路线 | 层间一致性手段 | 额外训练 / 计算开销 | 核心短板 |
| :--- | :--- | :--- | :--- |
| 逐层独立 2D 采样（如原版 DDS/DDNM） | 无 | 无 | $z$ 轴切片抖动、冠/矢状面出现明显条纹断层 |
| 2D 采样 + $z$ 轴 TV 正则（如 DDS+TV） | 每步附加轴向 TV 优化 | 有额外迭代与权重调参 | 超参敏感，易过度平滑轴向组织边界 |
| 正交双/三平面 2D 融合（如 TPDM） | 训练多视角 2D 模型联合采样 | 需多视角训练与多倍 NFE | 推理耗时翻倍、需全向高分训练数据 |
| 3D 潜扩散 / 3D DDIP（如 [DDIP](32-ddip.md)、[RSF](45-rsf.md)） | 原生 3D 架构或体级适配 | 高显存或长测试优化 | 数据与显存门槛高 |
| **ISCS（本文）** | **噪声球面插值（Slerp）控制层间随机性** | **零额外训练、几乎零额外算力** | 本身不注入显式 3D 解剖先验，极厚层大跨度插值仍受限于测量信息 |

## 3. 核心方法和数据流

核心转换：**把“事后在图像空间用 TV 正则强行抹平相邻切片差异”转化为“事前在噪声流形上通过 Slerp 对齐相邻切片的随机采样轨迹”**。

```pipeline
设定锚点噪声 | 沿 $z$ 轴按步长间隔选取若干锚点切片，独立采样标准高维高斯噪声向量 $\epsilon^{(k)} \sim \mathcal{N}(0, I)$
球面插值构造 3D 噪声 | 对锚点之间的第 $s$ 层切片，用球面线性插值（Slerp）生成与邻层平滑相关且保持单位球面方差的噪声 $\epsilon_s$
嵌入 2D 反向采样 | 将构造好的层间一致噪声直接替换 2D 扩散逆问题求解器（如 DDS、DDNM）中的初始噪声与随机注入项
数据一致性迭代 | 按原 2D 采样器照常执行去噪与 3D 测量一致性更新，输出轴向连贯的高保真 3D 医学体积
```

对于两个相邻锚点噪声 $z_0, z_1$ 之间的插值比例 $\alpha \in [0, 1]$，球面线性插值（Slerp）定义为：

$$
\text{Slerp}(z_0, z_1; \alpha) = \frac{\sin\!\big((1-\alpha)\Omega\big)}{\sin\Omega}\,z_0 + \frac{\sin(\alpha\Omega)}{\sin\Omega}\,z_1, \qquad \cos\Omega = \frac{\langle z_0, z_1 \rangle}{\|z_0\|_2\,\|z_1\|_2}
$$

白话解释：高维标准高斯随机向量几乎全部集中在同一半径的薄球壳上；如果直接做线性加权平均 $(1-\alpha)z_0 + \alpha z_1$，插值后的噪声方差会变小、偏离预训练扩散模型见过的噪声分布；而 Slerp 沿着球面走大圆弧，既让相邻切片噪声方向几乎一致，又严格守住了正确的方差尺度。

> [!TIP]
> Slerp 在本框架里相当于一个“无损分布的噪声耦合器”：局部看（$\alpha$ 变化小），相邻两层几乎沿着同一条去噪轨迹演化；全局看（跨多个锚点），不同解剖位置的切片依然拥有独立的高维随机自由度，不会强行把整颗大脑压成同一个模板。

## 4. 论文证据与实验范围

论文在三类典型 3D 医学逆问题上评测：稀疏视角 CT（SVCT，30 视角）、有限角 CT（LACT）与 **5× MRI 各向同性超分（ZSR）**，并与 FDK / 双三次插值、ADMM-TV、原始 DDS/DDNM 及 DDS+TV 对比（以下核心指标源自 ICLR 2026 论文主表检索核验）：

| 任务与基准 | 基线方法 | PSNR (dB) | SSIM | 观察要点 |
| :--- | :--- | :---: | :---: | :--- |
| **5× MRI 超分** | DDS（原始逐层） | 37.04 | 0.933 | 独立噪声导致轴向断层与细节抖动 |
| **5× MRI 超分** | DDS + TV | 38.03 | 0.952 | $z$ 轴 TV 提升连续性，但引入调参与轻度平滑 |
| **5× MRI 超分** | **DDS + ISCS（本文）** | **38.87** | **0.958** | 无额外优化步，相比 DDS 提升 $+1.83\,\text{dB}$，优于 TV |
| **30 视角 SVCT** | FDK / DDS / DDS+TV | 22.33 / 31.84 / 32.51 | 0.463 / 0.890 / 0.918 | TV 带来约 $+0.67\,\text{dB}$ 增益 |
| **30 视角 SVCT** | **DDS + ISCS（本文）** | **33.16** | **0.925** | 相比 DDS 再涨 $+1.32\,\text{dB}$，且层间绝对差显著收敛 |

- **层间一致性与轨迹证据**：除常规轴向 PSNR/SSIM 外，论文专门评测了切片间绝对差（$S\text{Diff}_{\text{recon}}$）与反向采样步数轨迹，验证 ISCS 从早期迭代开始即维持更高 PSNR 轨迹，显著缩小与真实体积层间差异的落差。
- **范围边界**：MRI 主实验侧重 **5× $z$ 轴超分辨率（ZSR）**，尚未直接汇报 3D 多线圈欠采样 $k$-space（如 3D Cartesian / 径向并行成像）的大规模基准表，迁移到 $k$-space 重建时仍需结合 3D 傅里叶一致性算子实测。

## 5. 复现与审计重点

- **官方仓库已核验**：[`duchenhe/ISCS`](https://github.com/duchenhe/ISCS)（ICLR 2026 官方实现，提供完整测试脚本与预训练扩散权重 GitHub Releases 下载入口）。
- **已核验入口与依赖**：
  - 推理脚本：`bash recon_ZSR.sh`（MRI $z$ 轴超分）、`bash recon_CBCT.sh`（LACT / SVCT 重建），支持直接读取 NIfTI（`.nii` / `.nii.gz`）3D 体数据；
  - 依赖库：`torch`、`torchvision`、`numpy`、`PyYAML`、`ml-collections`、`SimpleITK`（CT 部分另需 `astra-toolbox` 或 `carterbox-torch-radon`）。
- **审计关注点**：
  1. 核对锚点间距（anchor stride）这一唯一核心超参对不同层厚或解剖变化剧烈区域（如颅底/心脏瓣膜）的敏感度；
  2. 确认 ISCS 是仅作用于初始噪声 $x_T$、还是每一步反向采样注入随机项 $\epsilon_t$ 均施加 Slerp（以及在确定性 DDIM/ODE 采样器如 Flow Matching 中是否同样适用——这本身就是一个很好的迁移实验点）；
  3. 测试将 ISCS 插入 3D 并行 MRI 的 DDS / [UPMRI](22-upmri.md) 采样循环，核验在 $R=8\times$ 高倍率下的层间保真与病灶不抹除表现。

## 6. 建议阅读顺序

原文摘要 → §1 2D 扩散拼 3D 的随机性断层诊断 → §3 ISCS 球面插值数学构造与锚点机制 → 5× MRI 超分与 SVCT/LACT 主对比表及层间差分析 → 轨迹演化图与锚点间距消融 → 打开 `duchenhe/ISCS` 直接通读 `recon_ZSR.sh` 与噪声插值实现。

## 7. 前后关联

- 与 [DDS](20-dds.md) 关联：ISCS 直接以 DDS 作为核心骨干采样器，零成本补齐了 DDS 处理 3D 体积时依赖额外 $z$ 轴 TV 正则的短板。
- 与 [DDIP](32-ddip.md) 对照：DDIP 用测试时 3D 适配解决 3D 逆问题与域偏移，计算代价高；ISCS 完全免训练、免优化，两者在“零样本速度”与“强域偏移适应”上各占一端。
- 与 [DRIFT](49-drift.md) 对照：两者均覆盖 MRI 轴向（through-plane）超分；ISCS 是面向任意预训练 2D 扩散的免训练采样技巧，DRIFT 则是专门训练的两阶段层厚条件 Rectified Flow。
- 与 [SVI](../diffusion/35-svi.md)、[Noise Trajectory Search](../diffusion/43-noise-trajectory-search.md) 关联：同属“通过调控高维噪声结构来对齐多帧/多切片生成轨迹”的统一视角，可顺着噪声流形控制这条线进一步思考 4D 动态心脏 MRI。

## 8. 链接

- [arXiv:2602.04162](https://arxiv.org/abs/2602.04162)（ICLR 2026）
- [ICLR 2026 论文摘要页](https://proceedings.iclr.cc/paper_files/paper/2026/hash/429b5216a4d08850c586fbf809e17877-Abstract-Conference.html)
- [官方代码 duchenhe/ISCS](https://github.com/duchenhe/ISCS)
