# 45｜Flower：流匹配先验加退火近端的线性逆问题求解器，理论配置与报告配置不一致

**论文**：Flower: A Flow-Matching Solver for Inverse Problems，Mehrsa Pourya, Bassam El Rawas, Michael Unser（EPFL Biomedical Imaging Group），ICLR 2026 Poster（OpenReview forum QGd34p02mI，Accept (Poster)）；arXiv:2509.26287，本文依据 v2（2026-02-22，26 页，含 rebuttal 期间补的附录 8.5.4–8.5.7）
**定位**：用预训练无条件流匹配模型做免训练线性逆问题求解；三步迭代：$\mathbb E[X_1\mid X_t]$ 去噪 → 按 $\nu_t$ 退火的精确近端（CG）→ 新噪声插值回下一时刻；理论包装为「近似后验的祖先采样」；直接前作是 PnP-Flow
**精读核验**：2026-12-03 逐页通读 arXiv v2 全文（正文、全部附录、表 1–8，放大读取图 8/9/15/16/17/18 的图内标注），并对照 OpenReview 上 3 份审稿意见、作者回复与 meta-review；按表复算了正文中的定量说法。官方仓库 `mehrsapo/Flower` 只做只读检查；未运行代码，未下载权重。下文 〔论文〕= PDF 原文，〔官方页〕= OpenReview，〔代码〕= 仓库只读检查，[推断] = 本站推导、按表计算或读图。

## 阅读入口

上方「中英全文精读」可在阅读器内打开全文：逐段中英对照，公式 (1)–(59) 用 KaTeX 渲染，18 张图只把图内英文标签换成中文，8 张表、算法 1 与 42 条参考文献齐全，并在正文与图表对不上的地方加了本站讲解。原文 arXiv:2509.26287v2，CC BY 4.0。

[独立打开中英全文精读](learning/flower-story.html)

以下是本站的精读笔记；全文页里的讲解与这里的判断一致。

## 原文摘要

> We introduce Flower, a solver for linear inverse problems. It leverages a pre-trained flow model to produce reconstructions that are consistent with the observed measurements. Flower operates through an iterative procedure over three steps: (i) a flow-consistent destination estimation, where the velocity network predicts a denoised target; (ii) a refinement step that projects the estimated destination onto a feasible set defined by the forward operator; and (iii) a time-progression step that re-projects the refined destination along the flow trajectory. We provide a theoretical analysis that demonstrates how Flower approximates Bayesian posterior sampling, thereby unifying perspectives from plug-and-play methods and generative inverse solvers. On the practical side, Flower achieves state-of-the-art reconstruction quality while using nearly identical hyperparameters across various linear inverse problems. Our code is available at https://github.com/mehrsapo/Flower.

*来源：arXiv:2509.26287v2 摘要，逐字。原文以 CC BY 4.0 许可发布。*

## 中文摘要

我们提出 Flower，一种线性逆问题求解器。它利用预训练的流模型生成与观测测量相一致的重建。Flower 通过一个包含三步的迭代过程运行：(i) 流一致的终点估计，由速度网络预测去噪后的目标；(ii) 精炼步，把估计出的终点投影到由前向算子定义的可行集上；(iii) 时间推进步，把精炼后的终点沿流轨迹重新投影。我们给出理论分析，说明 Flower 如何近似贝叶斯后验采样，从而统一了即插即用方法与生成式逆问题求解器的视角。在实践方面，Flower 在多种线性逆问题上取得了最先进的重建质量，同时使用几乎相同的超参数。代码见 https://github.com/mehrsapo/Flower。

*译文：逐句对译上方摘要，未增删。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> Flower 的实质是「[DDS](../mri/20-dds.md) / DiffPIR 的结构搬到流匹配上，再把数据一致性权重定成 $\lambda_t=\sigma_n^2/\nu_t^2$」。它真正的优点是**免调参**：除步数 $N$ 外，所有任务用同一组超参。贝叶斯「后验采样」理论覆盖的是 $\gamma=1$、独立耦合的配置，而所有报告的数字都来自 $\gamma=0$、小批量 OT 耦合的配置。

- **问题**：拿一个已训练好的无条件流匹配模型当先验，不再训练，解 $y=Hx+n$〔论文 §1〕。
- **招数**：每步先用速度网络外推出干净图 $\hat x_1$，再做一次权重随时间退火的近端（proximal）数据一致性步（用 CG 求解），最后用**新采样**的高斯噪声插值到下一时刻〔论文 §3〕。
- **证据：中偏弱** [推断，按表算]：
  - 对直接前作 PnP-Flow，单次采样的 PSNR 提升多在 0.5 dB 左右（CelebA +0.03 到 +1.27 dB；AFHQ 上 −0.71 到 +0.77 dB，其中超分**低** 0.71 dB）；
  - 数据只有 128²/256² 的人脸和猫，测试集各 100 张（rebuttal 补到 1000/400 张），没有方差和显著性检验；
  - 「MRI」只有附录里两张猫图逐通道 FFT 的演示，只和零填充比较。
- **为什么值得读**：
  1. 用最干净的形式说明了「ΠGDM 高斯近似 × 线性高斯似然 = 闭式高斯后验 = 近端算子」这条链；
  2. 给出了一个可直接移植到任何「去噪器 + CG 数据一致性」框架的退火权重 $\lambda_t$；
  3. 是研究理论与实验配置错位的典型反例。

## 2. 问题及研究位置

逆问题需要的条件得分含 $\nabla_{x_t}\log p(y\mid x_t)$，而 $p(y\mid x_t)=\int p(y\mid x_1)\,p(x_1\mid x_t)\,\mathrm dx_1$ 没有闭式，各类方法的区别就在于怎么近似它〔论文 §1、§4〕[推断：积分式为本站补写]。论文把已有方法分为 (i) 沿生成路径做梯度修正，(ii) 生成更新与数据一致性交替的即插即用（PnP）两类〔论文 §1〕。

| 方法 | 怎么用测量 | 与 Flower 的关系 |
| :--- | :--- | :--- |
| [DPS](28-dps.md) | 用 $p(y\mid \hat x_1(x_t))$ 近似 $p(y\mid x_t)$，加梯度修正〔论文 §4〕 | 都用 $\hat x_1$；Flower 不对网络求导 |
| [ΠGDM](30-pigdm.md) | 假设 $p(X_1\mid x_t)\approx\mathcal N(\hat x_1,\nu_t^2 I)$，用伪逆型更新〔论文 §4〕 | **同一高斯近似**：ΠGDM 用它算 $\nabla_{x_t}\log\tilde p(y\mid x_t)$，Flower 用它直接写出 $X_1$ 的条件后验 |
| OT-ODE（Pokle 2024） | ΠGDM 搬到流，构造新速度场；从 $t_0=0.1$–$0.4$ 起步〔论文 §4、表 7/8〕 | 同一近似、不同用法；1000 张 CelebA 上 Flower 高 0.91–4.45 dB〔论文 表 5〕[推断] |
| D-Flow / Flow-Priors | 优化潜变量并反传穿过 ODE，或计算 $\operatorname{Tr}\nabla v_t^\theta$〔论文 §4〕 | 分别 142.18 s、63.771 s 一张，Flower 为 5.622 s〔论文 表 3〕 |
| PnP-Flow（Martin 2025） | 速度网络当去噪器，一步梯度数据一致性，再插值回轨迹〔论文 §4〕 | **直接前作**：benchmark、权重、基线超参都来自它〔论文 §5.1〕；Flower 把梯度步换成精确近端 |
| [DDS](../mri/20-dds.md) / DiffPIR | 扩散去噪与近端（CG）数据更新交替〔论文 §4〕 | 作者承认结构上「structurally close」，区别只在缺少贝叶斯论证〔论文 §4〕 |
| [DAPS](31-daps.md) | 也是祖先采样，用 Langevin 求 $\tilde p(X_1\mid x_t,y)$〔论文 §4〕 | Flower 在 §6 提出的非线性扩展就是退回 DAPS 式的 Langevin [推断] |

> [!NOTE]
> 小批量 OT 耦合训练的流有一个额外难点：$p(x_t\mid x_1)$ 算不出来〔论文 §2.1〕。这正是后面理论与实验错位的根源。

## 3. 核心方法和数据流

核心转换：把「在带噪的 $x_t$ 上求难以计算的似然梯度」变成「在干净图空间里，对一个高斯先验和线性高斯似然求闭式后验」。这个后验的均值恰好就是一次近端算子。

```pipeline
目标估计 | 速度网络外推终点 $\hat x_1=x_t+(1-t)\,v_t^\theta(x_t)$；网络最优时等于 $\mathbb E[X_1\mid X_t=x_t]$（命题 1）
高斯化先验 | ΠGDM 近似 $\tilde p(x_1\mid x_t)=\mathcal N(\hat x_1,\nu_t^2 I)$，$\nu_t=(1-t)/\sqrt{t^2+(1-t)^2}$ 随时间退火到 0
近端精炼 | 后验均值 $\mu_t=\operatorname{prox}_{\nu_t^2F_y}(\hat x_1)$，用 CG 解 $(\nu_t^{-2}I+\sigma_n^{-2}H^\top H)z=\nu_t^{-2}\hat x_1+\sigma_n^{-2}H^\top y$；$\gamma=1$ 时再加 $\kappa_t\sim\mathcal N(0,\Sigma_t)$
重新加噪推进 | 采新噪声 $\epsilon$，令 $x_{t+\Delta t}=(1-t-\Delta t)\epsilon+(t+\Delta t)\tilde x_1$（命题 3），重复 $N$ 次直到 $t=1$
```

### 3.1 第 1 步：目标估计

$$
\hat x_1(x_t)=x_t+(1-t)\,v_t^\theta(x_t)
\tag{10}
$$

$x_t$ 是当前带噪状态，$(1-t)$ 是走到终点剩下的时间，所以这一步就是「沿当前速度一步 Euler 走到 $t=1$」。命题 1 说明：若 $v^\theta$ 是条件流匹配损失的最优解，则 $\hat x_1=\mathbb E[X_1\mid X_t=x_t]$。证明只用到 $v_t^*=\mathbb E[X_1-X_0\mid X_t]$〔论文 §3、§8.2.2〕。

> [!TIP]
> 命题 1 的证明没有用到 $X_0$ 与 $X_1$ 独立，所以它对 OT 耦合同样成立 [推断，依据式 27–28]。速度网络在 Flower 里只被当作 MMSE 去噪器使用，流 ODE 的确定性输运本身并没有被用到。

### 3.2 第 2 步：测量感知精炼

$$
\tilde x_1=\mu_t+\gamma\kappa_t,\qquad \mu_t=\operatorname{prox}_{\nu_t^2F_y}\big(\hat x_1\big),\qquad F_y(x)=\frac{1}{2\sigma_n^2}\|Hx-y\|_2^2
\tag{11-12}
$$

$F_y$ 是高斯似然的负对数，$\sigma_n$ 必须已知；$\nu_t^2$ 既是近端步长，也是先验方差（$\nu_0=1$，$\nu_1=0$）；$\gamma\in\{0,1\}$ 控制是否加后验协方差的噪声〔论文 §3〕。

**$\nu_t$ 从哪来。** 论文只说这个 $\nu_t$ 在 $p_{X_1}$ 为标准高斯时正确〔论文 §3〕。补全推导 [推断]：取 $X_1\sim\mathcal N(0,I)$ 且与 $X_0$ 独立，则 $\operatorname{Cov}(X_1,X_t)=tI$，$\operatorname{Var}(X_t)=(t^2+(1-t)^2)I$，于是

$$
\operatorname{Var}(X_1\mid X_t)=1-\frac{t^2}{t^2+(1-t)^2}=\frac{(1-t)^2}{t^2+(1-t)^2}=\nu_t^2
$$

条件均值 $\frac{t}{t^2+(1-t)^2}x_t$ 恰好就是最优速度场给出的 $\hat x_1$。若先验每像素方差为 $s^2$，同样的推导给出 $\nu_t^2=\frac{s^2(1-t)^2}{t^2s^2+(1-t)^2}$。图像归一化到 $[-1,1]$ 后 $s^2<1$，所以论文的 $\nu_t$ 大体上高估了先验不确定性，近端会更偏向数据 [推断]。

**与贝叶斯后验的对应（命题 2）。** 在 ΠGDM 近似加高斯似然下，

$$
\mu_t=\big(\nu_t^{-2}I+\sigma_n^{-2}H^\top H\big)^{-1}\big(\nu_t^{-2}\hat x_1+\sigma_n^{-2}H^\top y\big),\qquad \Sigma_t=\big(\nu_t^{-2}I+\sigma_n^{-2}H^\top H\big)^{-1}
\tag{16-17}
$$

后验精度等于先验精度 $\nu_t^{-2}I$ 加测量精度 $\sigma_n^{-2}H^\top H$；均值是网络估计与反投影测量的精度加权平均，也就是一次 Wiener / Kalman 更新 [推断]。它等价于最小化 $\frac{1}{2\sigma_n^2}\|Hx-y\|^2+\frac{1}{2\nu_t^2}\|x-\hat x_1\|^2$（式 18），所以近端步和后验均值是同一个量〔论文 §3、§8.2.3〕。换成 MRI 里熟悉的写法，就是 Tikhonov 形式

$$
\big(H^\top H+\lambda_t I\big)\mu_t=H^\top y+\lambda_t\hat x_1,\qquad \lambda_t=\frac{\sigma_n^2}{\nu_t^2}
$$

Flower 真正的增量是 $\lambda_t$ 由 $\sigma_n$ 和 $\nu_t$ 自动给出，不再按任务手调 [推断，代数变形]。

**$\kappa_t$ 的采样。** 取 $\epsilon_1\sim\mathcal N(0,I_d)$、$\epsilon_2\sim\mathcal N(0,I_M)$，令 $\kappa_t=\Sigma_t(\nu_t^{-1}\epsilon_1+\sigma_n^{-1}H^\top\epsilon_2)$，其协方差为 $\Sigma_t\Sigma_t^{-1}\Sigma_t=\Sigma_t$〔论文 §8.2.5〕。这需要再做一次 $\Sigma_t\times$ 向量，所以 $\gamma=1$ 时每步要解两次 CG [推断]。

**CG 实现。** 凡是需要 $\Sigma_t b$ 的地方都改为用 CG 解线性方程组，最多 50 次迭代，残差容差 $10^{-5}$〔论文 §5〕。作者在 rebuttal 中称「通常几次迭代就收敛，比一次网络前向便宜」〔官方页〕。按表 3 推算，每步额外开销约 26 ms，PnP-Flow 一整步约 30 ms，与这一说法大致吻合 [推断]。

> [!WARNING]
> 以下 CG 行为论文没有讨论，均为本站推断：
>
> - 系统矩阵条件数为 $1+\nu_t^2\|H\|^2/\sigma_n^2$。单线圈 Cartesian 的 $H^\top H$ 只有 0、1 两种特征值，CG 两步收敛，也可以直接在 k 空间写闭式解；多线圈 SENSE 的特征值连续分布，每次 CG 迭代要做「线圈数 × 帧数」次 FFT。
> - 附录 MRI 演示取 $\sigma_n=0.002$，在 $t=0.9$ 时 $\lambda_t\approx3.3\times10^{-4}$。也就是说，几乎全程都在做硬数据一致性：已采 k 空间被测量替换，零空间完全由先验填。

### 3.3 第 3 步：时间推进

$$
x_{t+\Delta t}=(1-t-\Delta t)\,\epsilon+(t+\Delta t)\,\tilde x_1,\qquad \epsilon\sim\mathcal N(0,I)
\tag{13}
$$

其中 $\epsilon$ 每次迭代都重新从 $\mathcal N(0,I)$ 采样，不是 $x_t$ 里原来那份 $x_0$〔论文 §3〕。

命题 3：在 $p_{X_0}=\mathcal N(0,I)$、$X_0\perp X_1$、$\tilde p(x_1\mid x_t,y)=\mathcal N(\mu_t,\Sigma_t)$ 三个条件下，下一步的分布为 $\mathcal N\big((t+\Delta t)\mu_t,(t+\Delta t)^2\Sigma_t+(1-t-\Delta t)^2I\big)$，式 13 就是它的重参数化〔论文 §3、§8.2.4〕。作者强调新注入的噪声「至关重要」〔论文 §5.1〕。

> [!TIP]
> 证明的式 37→38 假设：给定 $X_1$ 后，$X_{t+\Delta t}$ 与 $X_t$ 独立。在同一个 $x_0$ 连起来的直线路径上这并不成立（给定 $X_1$ 和 $X_t$ 后，$X_{t+\Delta t}$ 是确定值）。它只在「每个时刻用独立噪声」的过程中成立。这个过程的单时刻边缘分布和 $p(x_1\mid x_t)$ 与直线路径相同，所以定理 1 仍然成立。但这说明 Flower 走的是「去噪 → 重新加噪」的多步采样，与[一致性模型](10-consistency-models.md)的多步采样同构，而不是沿 ODE 轨迹前进 [推断]。

### 3.4 定理 1 与假设边界

定理 1：若 $x_0\sim p(x_0\mid y)$，且每步都精确地从 $p(x_{t+\Delta t}\mid x_t,y)$ 采样，则最终 $x_1\sim p(x_1\mid y)$。注 1：只有当 $X_0\perp X_1$ 时，初值才化为 $\mathcal N(0,I)$〔论文 §3、§8.2.1〕。定理 1 的证明只有一行边缘化恒等式（式 26），不含任何近似。它还意味着：只要转移核精确，$N=1$ 也能得到精确样本。所以 Flower 的误差全部来自下表里的近似，而不是离散化 [推断]。

| 假设（论文未编号，按 §1 贡献 2 的顺序） | 用在哪 | 何处失效 |
| :--- | :--- | :--- |
| (i) 速度网络对无条件流匹配最优 | 命题 1 | 有限网络；$t$ 小时 $\hat x_1$ 是模糊的平均图（图 3、图 10 第一列）；先验域不匹配 [推断] |
| (ii) $H$ 线性、噪声高斯、$\sigma_n$ 已知 | 命题 2 | 非线性只有 §6 的 Langevin 思路；$\sigma_n$ 标错会直接改变 $\lambda_t$；推导全程是实数；运动和线圈灵敏度失配不在框架内 [推断]。非各向同性噪声有 §8.3 扩展 |
| (iii) 源与目标独立 | 注 1、命题 3、$\nu_t$ 推导 | **主表全部用小批量 OT 权重**〔论文 §5.1〕：初值和命题 3 都不成立，命题 1 仍成立 [推断] |
| (隐含) 各向同性高斯近似 | 命题 2、3 | $t$ 小时 $p(x_1\mid x_t)$ 多峰且各向异性 [推断] |
| (隐含) $\gamma=1$ | 「是后验样本」 | **报告的数字全部用 $\gamma=0$**：输出是近似后验均值加注入噪声，不是后验样本；玩具实验显示会丢掉尾部〔论文 §8.4.1〕 |

> [!WARNING]
> 实际报告的算法（$\gamma=0$ + OT）更准确的描述是「PnP-Flow 换成免调参的精确近端」。贝叶斯框架严格覆盖的变体（$\gamma=1$ + IND）只在二维 GMM 上做了目测验证 [推断]。

## 4. 论文证据与实验范围

**设置**〔论文 §5.1〕：

- 数据：CelebA 128×128、AFHQ-Cat 256×256，归一化到 $[-1,1]$；验证集 32 张，测试集各 100 张。
- 任务：去噪 $\sigma_n=0.2$；去模糊 61×61 高斯核（$\sigma_n=0.05$）；超分 2×/4×；随机修复（去掉 70% 像素）；方框修复。
- 指标：PSNR / SSIM / LPIPS。合理性检查：去噪退化图恰为 20.00 dB，与 $20\log_{10}(2/0.2)$ 一致 [推断]。
- 基线：OT-ODE、D-Flow、Flow-Priors、PnP-Flow1/5、PnP-GS、DiffPIR（FFHQ 权重，作者承认先验不匹配）。表中没有 DPS、DDS、DAPS。
- 超参：基线沿用 PnP-Flow 的网格搜索最优值；Flower 全部 $\gamma=0$，CelebA $N=100$，AFHQ 依次 $N=$100/100/500/200/100〔论文 表 7/8〕。

**表 1 / 表 2：Flower1-OT 减 PnP-Flow1**（100 张）[推断，按表算]

| 数据集 | 指标 | 去噪 | 去模糊 | 超分 | 随机修复 | 方框修复 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CelebA | PSNR (dB) | +0.48 | +0.50 | +1.27 | +0.03 | +0.72 |
| CelebA | LPIPS | −0.010 | −0.014 | −0.011 | 0.000 | −0.015 |
| AFHQ | PSNR (dB) | +0.51 | +0.77 | −0.71 | −0.03 | +0.19 |
| AFHQ | LPIPS | −0.033 | −0.049 | +0.101 | +0.003 | −0.040 |

- 单次采样 PSNR 第一名：CelebA 去噪是 PnP-GS（32.64），随机修复是 D-Flow（33.67），其余三项是 Flower；AFHQ 去噪 PnP-GS（32.58）、超分 PnP-Flow1（26.94）、随机修复 PnP-Flow1（33.00）、方框修复 D-Flow（26.26），Flower 只在去模糊上第一（28.64）〔论文 表 1/2〕[推断，排序]。
- 5 次平均使 PSNR 提高 0.33–0.87 dB，但在全部 10 组「数据集 × 任务」里 LPIPS 都变差 [推断]。作者在 §8.5.4 承认这一点。

**表 3：速度**（CelebA 128² 去模糊，V100）：OT-ODE 6.549 s，D-Flow 142.18 s，Flow-Priors 63.771 s，PnP-Flow1 3.020 s，Flower1 5.622 s；显存 Flower 0.217 GB，PnP-Flow 0.216 GB〔论文 表 3〕。

**表 4：耦合**（CelebA）：IND 减 OT，Flower1 的 PSNR 为 +0.15 到 +0.71 dB，Flower5 为 +0.23 到 +0.91 dB [推断]。理论设置反而更好，但主表为与基线一致报告了 OT〔论文 §5.1、§8.5.2〕。

**表 5 / 表 6：扩大测试集**（rebuttal 补，1000/400 张）：Flower1 减 PnP-Flow1，CelebA 为 +0.03 到 +1.29 dB，AFHQ 超分仍为 −0.72 dB；Flower1 相对 100 张结果的变化 ≤0.11 dB（AFHQ 方框修复 +0.49，PnP-Flow1 同步 +0.46，属测试集构成变化）[推断]。仍无方差或置信区间。

**附录图中的单张图数字**（读图）[推断]：

- 图 15（去模糊）：$N=10$ 时幂律 $\alpha=0.5$ 达 34.28 dB，均匀调度 32.11 dB；$N=100$ 时四种调度都在 34.77–34.88 dB。耗时约 0.53 s（$N=10$）对 5.2 s（$N=100$）。
- 图 17（FFT + 掩模，猫图）：Cartesian 零填充 21.44 → Flower 33.17 dB；radial 零填充 25.97 → 30.14 dB。没有 SENSE、CS 或学习方法作对照。

> [!CAUTION]
> 正文说法与表、图核对后不一致的地方 [推断]：
>
> 1. **§8.5.3 的 $\gamma$ 数字与图不符**：正文写「$\gamma=1$ 单次 30.84，$\gamma=0$ 单次 33.01（图 8）」。图 8（$\gamma=0$）标注 Flower1-OT 为 36.05，图 9（$\gamma=1$）标注 Flower1-OT 为 33.01，「30.84」在两张图里都找不到。所以 33.01 实际上是 $\gamma=1$ 的值，两者差 3.04 dB。「$\gamma=1$ 平均 100 次 ≈ $\gamma=0$ 平均 5 次」与图一致（36.99 对 36.97）。正文所引图号也有误：应为图 9，求解路径应为图 10、11。
> 2. **AFHQ「在去模糊、方框修复和随机修复上优于基线」**：随机修复 PSNR 低于 PnP-Flow1（32.97 对 33.00）、LPIPS 更差；方框修复 PSNR 低于 D-Flow 和 Flow-Priors；去模糊 LPIPS 远差于 OT-ODE（0.255 对 0.123）；超分落后 0.71 dB 未提。
> 3. **「相对 PnP-Flow 只有轻微开销」**：表 3 中 Flower 是 PnP-Flow 的 1.86 倍。
> 4. **「$N$ 始终与 PnP-Flow 一致」**：表 8 中 AFHQ 去模糊 Flower 用 $N=100$，PnP-Flow 用 $N=500$。
> 5. **§8.5.5「步数多时各调度收敛到相近」**：图 16 随机修复在 $N=100$ 时，四种调度仍相差 2.1 dB（33.90–36.02）。
> 6. **§8.5.7 非各向同性噪声**：正文写 $\sigma_n=3$ 和 $1$，在 $[-1,1]$ 归一化下与图 18 去噪退化图的 21.20 dB 不相容，单位未交代。
> 7. §3 中的「Proposition 8.2.4」应为命题 3。

## 5. 复现与审计重点

**代码事实**〔代码，只读检查〕：

- 仓库建在 PnP-Flow 的 benchmark 上。权重放在 HuggingFace `mehrsapo/flower-weights`，包括 CelebA、AFHQ-Cat 两个数据集，各有 OT、no-OT、gradient_step 三类模型；LICENSE 标为 Other。
- 唯一的 MRI 示例 `flower_demo/exps_cs_mri_radial.ipynb` 用 256×256 RGB 猫图逐通道做 FFT 加 radial 掩模；`Ht` 取了 `torch.real`，CG 内积按实数写。没有多线圈、线圈灵敏度，也没有 fastMRI。
- 主表 flow 权重直接来自 PnP-Flow，作者只额外训练了 Flower-IND；论文没有报告训练算力〔论文 §5.1〕。

**审稿与 rebuttal**〔官方页〕：

| 审稿人 | 分数 / 置信度 | 主要质疑 | 作者回应 |
| :--- | :--- | :--- | :--- |
| kQup | 页面评分 4，评论称提到 6；置信度 2 | 只有 100 张图；提升不显著；只适用于线性问题和各向同性噪声；与前作区别不清 | 补表 5/6、§8.3 非各向同性噪声、§8.5.7 傅里叶实验；重写 §4 |
| rzV5 | 6 / 4 | 应写明仅限线性问题、仅为近似后验；测试集太小；$\Sigma_t$ 求逆怎么做；验证/测试划分描述矛盾 | 改写文字；加 CG 实现说明；澄清 32 张验证、100 张测试 |
| Kgmh | 8 / 页面显示 3（评论称将提高） | 要求平均次数消融；问高阶 / 自适应求解器；要求验证 MRI 等真实问题 | 补 §8.5.4、§8.5.5、§8.5.7；称高阶求解器与条件均值结构冲突，留作未来工作 |
| AC | Accept (Poster) | 理论扎实、写作清楚，认为实验疑虑已在 rebuttal 中回应 | — |

- 所谓 MRI 实验是 Kgmh 要求后补的猫图 FFT 演示，并非 MRI 数据实验。
- Kgmh 称平均「接近 MAP」，这是口误：多次平均逼近的是后验均值（MMSE）[推断]。

**审计清单** [推断]：

1. 复现时把 $\gamma=0$ + OT（主表配置）和 $\gamma=1$ + IND（理论配置）分开报告，不要用后者的理论为前者背书。
2. 跨方法比较时核对 NFE 与 CG 次数：AFHQ 上 Flower 和 PnP-Flow 的 $N$ 并不总是相同（表 8）。
3. 用于 MRI 时须自备复数、多线圈先验，CG 要按复数内积重写，$\sigma_n$ 要按归一化后的尺度标定。
4. 想要不确定性图时，$\gamma=1$ 的扰动观测采样每步多一次 CG，单次 PSNR 下降约 3 dB（图 8 对图 9）。论文没有做任何不确定性校准评估。

## 6. 建议阅读顺序

先读 §3 的式 10–13，再读命题 2 的证明（§8.2.3），确认「后验均值 = 近端」。接着读 §3 末段和 §8.5.2–8.5.3，理解 $\gamma$ 与耦合的取舍。然后对照表 1、2、7、8 核对第 4 节列出的数字。最后读 §8.5.7 和 OpenReview 上 Kgmh 的讨论，判断它与 MRI 的实际距离。

## 7. 前后关联

- **上游**：[Flow Matching](08-flow-matching.md)、[Rectified Flow](09-rectified-flow.md) 提供先验；[ΠGDM](30-pigdm.md) 提供高斯近似；[DPS](28-dps.md)、[DDRM](29-ddrm.md) 是扩散时代的对照。
- **同构方法**：[DDS](../mri/20-dds.md)（扩散去噪 + CG 近端）与 Flower 的循环结构几乎相同；[DAPS](31-daps.md) 用同样的祖先采样，但用 Langevin 解内层；[N-HMC](34-nhmc.md) 同样追求免任务调参。
- **MRI 方向**：[UPMRI](../mri/22-upmri.md)、[MPFlow](../mri/18-mpflow.md) 是真正面向多线圈 MRI 的流匹配方法，可以对照 Flower 在先验和投影步设计上的空缺。
- **先验训练**：[JiT](01-jit.md)、[MeanFlow](12-meanflow.md) 讨论先验怎么训，Flower 讨论先验怎么配合测量使用，两者只在第 1 步（去噪器）交汇。
- **用于展开式 MRI 重建时** [推断]：
  - 优点是先验与算子解耦，换掩模、换加速倍数都不用重训；
  - 缺点是每张图要做 $N$ 次网络前向加 $N$ 次多线圈 CG，比固定少量级联的展开网络慢一到两个数量级；
  - 零空间完全由先验填充，是幻觉的直接来源；
  - 最值得借用的是 $\lambda_t=\sigma_n^2/\nu_t^2$ 这一退火数据一致性日程。
- **和我工作的关系（自跑）**：
  - 设置（自跑）：fastMRI knee 多线圈，ESPIRiT（24 条 ACS 线）+ SENSE 合并，裁到 320²，按 99 分位归一化；先验是 JiT 式 ViT（384/12/6，patch 16，x 预测，v 损失，150k 步）；求解器是 Flower 式近端，CG 10 次，$\gamma=0$，$\sigma=0.002$（标定一次后冻结，正好落在网格边界）。
  - 结果（自跑）：等距掩模名义 R=8–16 时（含中心 8% 列，实际加速只有 5.1–7.1 倍），x 预测只比 SENSE 高 +0.3 到 +1.3 dB（按表 +0.28 到 +1.33 dB；例如 R=8 时 SENSE 26.79 对 28.09，R=12 时 26.15 对 27.48，R=16 时 25.66 对 26.56）。耗时 noise100 调度 2.05 s/层，t0.4_20 调度 0.41 s/层，SENSE 0.024 s/层。
  - 结论（自跑）：同条件下 v 预测崩到 18–23 dB，所以这次“通过”不能算 x 预测的方法学优势；提升幅度与论文对 PnP-Flow 约 0.5 dB 的增益是同一信号：求解器只给出“去噪器 + 近端 DC + 重新加噪”的骨架，质量上限由先验决定 [推断]。
  - 状态：该支线已于 12-04 归档，不立项。

## 8. 链接

- [arXiv:2509.26287](https://arxiv.org/abs/2509.26287)（本文依据 v2；许可 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，作者 Pourya, El Rawas, Unser；本站摘要译文与公式转述均基于该许可署名使用）
- [OpenReview：Flower（ICLR 2026 Poster）](https://openreview.net/forum?id=QGd34p02mI)
- [官方代码 mehrsapo/Flower](https://github.com/mehrsapo/Flower)
- [权重 mehrsapo/flower-weights（HuggingFace）](https://huggingface.co/mehrsapo/flower-weights)
