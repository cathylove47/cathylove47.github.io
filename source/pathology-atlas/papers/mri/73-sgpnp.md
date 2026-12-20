# 73｜SGPnP：把预训练扩散模型直接装进 PnP，用随机重加噪跨越病态逆问题鞍点

**论文**：Chicago Y. Park, Edward P. Chandler, Yuyang Hu, Michael T. McCann, Cristina Garcia-Cardona, Brendt Wohlberg, Ulugbek S. Kamilov. *Stochastic Generative Plug-and-Play Priors.* arXiv:2604.03603v2（2026-04-04 提交 v1，2026-10-30 修订 v2，CC BY 4.0；录用与正式出版未核实）。作者单位为 **UW–Madison**（Ulugbek S. Kamilov CIG 实验室）、**Washington University in St. Louis** 与 **Los Alamos National Laboratory**（Michael T. McCann、Brendt Wohlberg）。

**定位**：不走传统逆扩散采样轨道，而是给出 PnP 去噪器的分数（score）解释，把宽噪声谱预训练的扩散去噪器直接塞进 PnP-ADMM / PnP-PGM；核心机制是每步**随机重加噪（stochastic re-noising）**并分离注入噪声 $\sigma_k^{\text{inject}}$ 与条件噪声 $\sigma_k^{\text{cond}}$，同时给出 PnP 框架下首个逃离严格鞍点的理论保证。

**精读核验**：依据 arXiv:2604.03603v2 HTML 全文（98k 字符）通读摘要、背景、算法 1–2 与表 1–2（2026-12-18）；通过 GitHub API 只读核查官方仓库 `uw-cig/SGPnP`（MIT 协议，9 stars，`pushed_at=2026-04-08`，含 `sample.py`、`configs/`、`deepinv/`、`guided_diffusion/`、`demo_data/`）。**未在本地运行或下载权重**，下文数值均为论文自报。

## 原文摘要

> Plug-and-play (PnP) methods are widely used for solving imaging inverse problems by incorporating a denoiser into an optimization algorithm. Score-based diffusion models (SBDMs) have recently demonstrated strong generative performance via a denoiser trained across a wide range of noise levels. Despite their shared reliance on denoisers, it remains unclear how to systematically use SBDMs as priors within the PnP framework without relying on reverse diffusion sampling. In this paper, we establish a score-based interpretation of PnP that justifies using pretrained SBDMs directly within PnP algorithms. Building on this connection, we introduce a stochastic generative PnP (SGPnP) framework that uses stochastic re-noising to better leverage the broad noise-level conditioning of pretrained SBDMs, significantly improving reconstruction quality in severely ill-posed inverse problems. We show that noise injection induces optimization on a Gaussian-smoothed objective and enables avoidance of strict saddle points under suitable conditions. Experiments on challenging inverse tasks, such as multi-coil MRI reconstruction and large-mask natural image inpainting, demonstrate consistent improvement over conventional PnP methods and achieve performance competitive with diffusion-based solvers.

*来源：arXiv:2604.03603v2 摘要，逐字原文，未改写、未压缩。*

## 中文摘要

> 即插即用（PnP）方法通过把去噪器嵌入优化算法，被广泛用于求解成像逆问题。基于分数的扩散模型（SBDM）近期借助跨越宽噪声范围训练的去噪器展现出强大的生成能力。尽管两者都依赖去噪器，如何在不依赖逆扩散采样的情况下把 SBDM 系统地用作 PnP 先验仍不清晰。本文建立了 PnP 的分数解释，从而论证了在 PnP 算法中直接使用预训练 SBDM 的合理性。基于这一联系，我们提出随机生成式即插即用（SGPnP）框架，利用随机重加噪更充分地发挥预训练 SBDM 的宽噪声条件化能力，在重度病态逆问题中显著提升重建质量。我们证明了噪声注入等价于在高斯平滑目标上进行优化，并在适当条件下能够逃离严格鞍点。在多线圈 MRI 重建和大掩膜自然图像修复等困难逆任务上的实验表明，SGPnP 一致优于传统 PnP 方法，并取得了与扩散求解器相当甚至更优的表现。

*译文：对应上方英文摘要逐句对译，未增删核心内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | PnP 方法把去噪器嵌入优化算法求解成像逆问题，扩散模型去噪器具强生成先验
现有做法 | 传统 PnP 用固定低噪声 CNN 去噪器，逆扩散后验采样则依赖扩散轨道和额外调参
关键缺口 | 如何不经逆扩散采样，把宽噪声谱预训练 SBDM 系统接入 PnP 框架尚不清晰
核心矛盾 | 经典优化数据一致性稳但先验弱易陷局部解，扩散生成强但数据一致性与成本受限
本文切口 | 建立 PnP 的分数解释，提出随机重加噪 SGPnP，把预训练扩散去噪器直接用作 PnP 先验
```

**图意说明**：这条链指出确定性 PnP 与逆扩散采样各自的短板，核心矛盾是生成先验强度与经典优化数据一致性之间难以兼得，SGPnP 从分数解释切入来打通两者。

### 论文框架图

```pipeline
输入数据 | 欠采样测量 y、前向算子与预训练 VE/VP 分数扩散模型
分数解释映射 | 将预训练扩散模型按缩放与等效噪声映射为 PnP 去噪器 D(·;σ)
数据一致性步 | 在 PnP-ADMM 或 PnP-PGM 中先用近端算子处理测量约束，得到当前估计
随机重加噪 | 对估计注入强度可控的高斯噪声，再交给扩散去噪器按条件噪声去噪
双噪声退火 | 随迭代协调注入噪声与条件噪声日程，使优化等价于高斯平滑目标并帮助逃离严格鞍点
输出结果 | 迭代收敛的成像逆问题重建结果
```

**图意说明**：框架把每次迭代分成数据一致性近端步与带随机重加噪的扩散去噪步；两种噪声日程随迭代退火，使扩散先验在优化过程中逐步收口到测量一致解。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**传统 PnP 用固定低噪声 CNN 去噪器，遇到高倍欠采样 MRI 或大洞修复会卡在局部平庸解；SGPnP 把宽噪声谱的预训练扩散去噪器直接塞进 PnP-ADMM/PGM，并每步主动注入随机高斯噪声再按退火日程去噪，既拿到优化算法的强数据一致性，又激发了扩散先验的生成补全能力。**

三个关键收获：

1. **统一 VE/VP 扩散去噪器与 PnP 的映射关系**：不需要改扩散模型权重，只需把预训练 VE/VP 扩散模型按缩放与等效噪声 $\sigma$ 映射成 PnP 去噪器 $\mathsf{D}_\theta(\cdot;\sigma)$，即便在确定性 PnP（DPIR / PnP-ADMM）中替换 DRUNet 也能立涨 PSNR/LPIPS〔论文 §3.1、表 2〕。
2. **随机重加噪（SGPnP）打破 SNORE 的「掉 PSNR」魔咒**：与同样注入噪声的 SNORE 不同，SGPnP 允许注入噪声强度 $\sigma_k^{\text{inject}}$ 与传给去噪器的条件噪声 $\sigma_k^{\text{cond}}$ 随迭代 $k$ 退火配合；理论上证明其等价于优化高斯平滑目标，并给出 **PnP 领域首个逃离严格鞍点（strict saddle points）的保证**〔论文 §3.2、算法 1–2〕。
3. **fastMRI 4× 多线圈 CS-MRI 领先 DPS 与 DiffPIR**：在表 1 的 4× 多线圈 CS-MRI 上，SGPnP 达到 **32.54 dB PSNR / 0.881 SSIM / 0.119 LPIPS**，大幅超过 DPIR（26.93 dB）、SNORE（27.41 dB），也高出 DPS（29.60 dB）与 DiffPIR（29.81 dB）近 2.7–2.9 dB〔论文表 1〕。

**推荐理由**：Ulugbek Kamilov 组是 PnP / RED 成像反问题方向的奠基级团队之一，且代码以 MIT 协议干净开源（基于 `deepinv` 与 `guided_diffusion`）。它直击了「PnP 稳但生成弱 vs 扩散生成强但数据一致弱且慢」这一核心矛盾，对 MRI 重建先验设计极有启发。

## 2. 问题及研究位置

| 路线 | 代表 | 机制 | 局限 |
|---|---|---|---|
| 确定性 PnP | DPIR、PnP-ADMM | 固定或窄噪声范围 CNN 去噪器（如 DRUNet）+ 物理近端步 | 重度病态（大掩膜、高加速 MRI）下易陷局部极小/模糊，不会补全高频结构 |
| 随机正则 PnP | SNORE | 向确定性去噪器输入加固定噪声缓解分布失配 | 经验上常掉 0.6–0.7 dB PSNR，未发挥宽噪声扩散先验 |
| 逆扩散后验采样 | [28｜DPS](/pathology-atlas/?domain=diffusion&paper=28-dps)、DiffPIR、[20｜DDS](/pathology-atlas/?domain=mri&paper=20-dds) | 围绕逆扩散 SDE/ODE 轨道注入似然梯度或近端步 | 受限于扩散采样步长/轨道设计，不易直接复用经典优化框架（ADMM/PGM） |
| **SGPnP** | 本文（UW–Madison CIG + LANL） | 分数解释接入预训练 SBDM + 随机重加噪退火 PnP-ADMM/PGM + 鞍点逃离理论 | 需调节步长 $\gamma_k$ 与双噪声日程 $(\sigma_k^{\text{inject}}, \sigma_k^{\text{cond}})$ |

## 3. 核心方法和数据流

核心转换：把「按逆扩散时间轴走采样轨道」换回「**按经典优化算法（ADMM / PGM）做数据一致性近端步，再通过随机重加噪把当前迭代点送进宽噪声谱 SBDM 去噪器**」。

以算法 1（SGPnP-ADMM）为例，第 $k$ 步的核心更新为：

$$\bm{z}_k = \operatorname{prox}_{\gamma_k g}(\bm{x}_k - \bm{s}_k), \qquad \bm{x}_{\textsf{input}} = (\bm{s}_k + \bm{z}_k) + \sigma_k^{\text{inject}}\bm{n}, \quad \bm{n}\sim\mathcal{N}(\bm{0},\bm{I})$$

$$\bm{x}_{k+1} = \mathsf{D}_\theta(\bm{x}_{\textsf{input}};\,\sigma_k^{\text{cond}}), \qquad \bm{s}_{k+1} = \bm{s}_k + \bm{z}_k - \bm{x}_{k+1}$$

第一行先用物理前向算子 $\bm{A}$ 的数据保真近端算子 $\operatorname{prox}_{\gamma_k g}$ 把图像拉回测量一致，再主动叠加高斯噪声 $\sigma_k^{\text{inject}}\bm{n}$ 把迭代点推入 SBDM 熟悉的高噪声流形平滑区；第二行用预训练扩散去噪器在条件噪声 $\sigma_k^{\text{cond}}$ 下做强生成去噪，并更新对偶变量 $\bm{s}_{k+1}$。

```pipeline
初始化 | 从零填充伴随重建 $\bm{x}_0 = \bm{A}^H\bm{y}$ 与零对偶变量 $\bm{s}_0 = \bm{0}$ 出发
物理数据一致性 | 执行 $\bm{z}_k = \operatorname{prox}_{\gamma_k g}(\bm{x}_k - \bm{s}_k)$（ADMM）或梯度步（PGM），保证多线圈 $k$ 空间测量一致
随机重加噪 | 采样 $\bm{n}\sim\mathcal{N}(\bm{0},\bm{I})$，构造 $\bm{x}_{\textsf{input}} = (\bm{s}_k + \bm{z}_k) + \sigma_k^{\text{inject}}\bm{n}$，触发高斯平滑目标并逃离鞍点
扩散先验去噪 | 调用宽噪声谱预训练 SBDM 去噪器 $\bm{x}_{k+1} = \mathsf{D}_\theta(\bm{x}_{\textsf{input}};\,\sigma_k^{\text{cond}})$，借高层噪声恢复缺失结构
退火与对偶更新 | 更新对偶残差 $\bm{s}_{k+1} = \bm{s}_k + \bm{z}_k - \bm{x}_{k+1}$，随 $k$ 增大逐步退火噪声至收敛于无平滑目标驻点
```

> [!TIP]
> 为什么「故意把已经算得挺干净的图重新加噪」反而能提 3 dB？直觉上看：在重度欠采样下，确定性 PnP 很容易早早锁死在一个「光滑但缺细节」的鞍点附近；主动注入噪声等价于对目标函数做高斯平滑、把浅坑填平，同时让 SBDM 在中高噪声区间发挥真正的生成想象力，随后退火收口回数据一致解。

> [!WARNING]
> **评测口径注意**：表 1 中 DPS 属于后验采样（追求样本感知分布而非单纯 MMSE/PSNR），SGPnP 与之同表比较 PSNR 时天然更偏向重建保真度；不过表 1 显示 SGPnP 在 fastMRI CS-MRI 上连感知指标 LPIPS（0.119 vs DPS 0.147）也占优，说明其并非单纯过平滑。

## 4. 论文证据与实验范围

**主实验（表 1，fastMRI 4× 复数多线圈 CS-MRI 与 FFHQ 自然图像逆问题）**：

| 任务 | 指标 | Input | DPIR | SNORE | DPS | DiffPIR | **SGPnP** |
|---|---|---:|---:|---:|---:|---:|---:|
| **fastMRI 4× CS-MRI** | PSNR $\uparrow$ | 22.43 | 26.93 | 27.41 | 29.60 | 29.81 | **32.54** |
| **fastMRI 4× CS-MRI** | SSIM $\uparrow$ | 0.622 | 0.731 | 0.714 | 0.799 | 0.783 | **0.881** |
| **fastMRI 4× CS-MRI** | LPIPS $\downarrow$ | 0.333 | 0.235 | 0.256 | 0.147 | 0.174 | **0.119** |
| FFHQ 大掩膜修复 | PSNR / LPIPS | 18.17 / 0.289 | 18.42 / 0.264 | 18.50 / 0.250 | 23.69 / 0.176 | 25.09 / 0.115 | **25.21 / 0.108** |
| FFHQ 4× 超分 | PSNR / LPIPS | 24.61 / 0.305 | 26.54 / 0.255 | 26.40 / 0.240 | 28.66 / **0.140** | 29.69 / 0.194 | **29.90** / 0.194 |
| FFHQ 去模糊 | PSNR / LPIPS | 23.69 / 0.326 | 33.42 / 0.123 | 33.18 / 0.085 | 33.92 / 0.076 | 33.48 / 0.110 | **34.52 / 0.068** |

**消融（表 2，仅把去噪器从 DRUNet 换成 SBDM）**：在去模糊任务上，DPIR 从 33.42 → **34.14 dB**（SDPnP-DPIR），PnP-ADMM 从 33.31 → **34.06 dB**（SDPnP-ADMM），证实宽噪声谱扩散去噪器本身即带来明显增益。

## 5. 复现与审计重点

1. **官方代码核查（2026-12-18）**：`https://github.com/uw-cig/SGPnP`（MIT 协议，9 stars，`pushed_at=2026-04-08`，仓库约 2.5 MB），包含 `sample.py`、`configs/`、`datasets/`、`deepinv/`、`demo_data/`、`guided_diffusion/`、`requirements.txt`。
2. **代码审计重点**：核对 `configs/` 中 fastMRI 任务所使用的预训练扩散权重来源、总去噪步数（NFE）以及 $\sigma_k^{\text{inject}}$ 与 $\sigma_k^{\text{cond}}$ 的具体退火曲线，以便与站内已做过推理走查的 DPS / DiffPIR / DDRM 在同 NFE 下公平对照。
3. **未验证边界**：论文 MRI 实验聚焦于 2D 脑部 4× 多线圈回顾性欠采样，尚未在 8× 高加速、非笛卡尔轨迹或动态心脏 cine 上评测。

## 6. 建议阅读顺序

1. 读 §2–§3.1，理解 VE/VP 扩散模型与 PnP 去噪器的统一缩放映射（式 8–9）。
2. 精读 §3.2 与算法 1–2（SGPnP-ADMM 与 SGPnP-PGM），重点区分 $\sigma_k^{\text{inject}}$ 和 $\sigma_k^{\text{cond}}$ 的作用。
3. 看表 1 的 CS-MRI 对比与 `uw-cig/SGPnP` 的 `sample.py` 实现，直接跑通 `demo_data/`。

## 7. 前后关联

- **扩散后验采样对比**：直接对话 [06｜Score-MRI](/pathology-atlas/?domain=mri&paper=06-score-mri)、[14｜CM-RED](/pathology-atlas/?domain=mri&paper=14-cm-red) 与 [20｜DDS](/pathology-atlas/?domain=mri&paper=20-dds)——同样利用预训练扩散先验解 MRI 逆问题，SGPnP 从优化（ADMM/PGM）而非逆扩散轨迹出发。
- **物理不确定性联动**：结合 [74｜PICO-SNR](/pathology-atlas/?domain=mri&paper=74-pico-snr) 的体素级噪声估计，可进一步审计 SGPnP 在不同加速倍率下到底是在「补真细节」还是「放大噪声」。

## 8. 链接

- [arXiv 论文（v2）](https://arxiv.org/abs/2604.03603)
- [arXiv HTML 全文](https://arxiv.org/html/2604.03603v2)
- [官方代码（UW–Madison CIG Lab，MIT）](https://github.com/uw-cig/SGPnP)
