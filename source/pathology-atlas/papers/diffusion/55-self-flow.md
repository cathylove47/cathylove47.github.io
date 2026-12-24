# 55｜Self-Flow：用双时间步调度和 EMA 自蒸馏摆脱外部编码器的跨模态自监督流匹配

**论文**：Self-Supervised Flow Matching for Scalable Multi-Modal Synthesis，Hila Chefer\*、Patrick Esser\*、Dominik Lorenz、Dustin Podell、Vikash Raja、Vinh Tong、Antonio Torralba、Robin Rombach（Black Forest Labs；Antonio Torralba 同属 MIT；\*同等贡献）；ICML 2026（PMLR 306:13346–13380）；arXiv `2603.06507v1`（2026-03-06）
**定位**：把表征学习直接做进流匹配训练本身——不借 DINOv2 / SigLIP 等外部编码器，靠「双时间步调度（Dual-Timestep Scheduling）」制造 token 级信息不对称，再用 EMA 教师的更干净深层特征自蒸馏浅层学生，打通图像、视频、音频与多模态联合训练的扩展规律
**精读核验**：2026-12-24 核对 PMLR 官方论文页 `proceedings.mlr.press/v306/chefer26a.html`（HTTP 200，确认 ICML 2026、PMLR 306:13346–13380）与 arXiv `2603.06507v1` 摘要页及 HTML 全文（§1–5、Appendix A–I、Table 1–6）；只读检查官方代码仓库 `black-forest-labs/Self-Flow`（Apache-2.0，main 分支 commit `8e65aef`，2026-05-23，`README.md`、`sample.py`、`src/model.py`、`src/sampling.py`）与 Hugging Face `Hila/Self-Flow` 元数据。**未下载权重、未运行训练或采样**；下文〔论文〕为 arXiv v1 正文/附录事实，〔代码〕为仓库只读核查结果，〔推断〕为本站分析或迁移判断。

## 原文摘要

> Strong semantic representations improve the convergence and generation quality of diffusion and flow models. Existing approaches largely rely on external models, which require separate training, operate on misaligned objectives, and exhibit unexpected scaling behavior. We argue that this dependence arises from the model's training objective, which poses a denoising task with little incentive to learn semantic representations. We introduce Self-Flow: a self-supervised flow matching paradigm that integrates representation learning within the generative framework. Our key mechanism, Dual-Timestep Scheduling, applies heterogeneous noise levels across tokens, creating an information asymmetry that forces the model to infer missing information from corrupted inputs. This drives learning strong representations alongside generative capabilities without external supervision. Our method generalizes across modalities and enables multi-modal training while following expected scaling laws, achieving superior image, video, and audio generation.

*来源：arXiv:2603.06507v1 摘要页逐字保留；已与 PMLR v306 官方页逐句核对一致（PMLR 仅 `model's` 使用弯撇号）。*

## 中文摘要

强语义表征能够提升扩散与流模型的收敛速度和生成质量。现有方法大多依赖外部模型，这需要单独训练、在错位的目标上运行，并表现出出乎意料的缩放行为。我们认为这种依赖源于模型自身的训练目标——它只提出了一个几乎没有动力去学习语义表征的去噪任务。我们提出 Self-Flow：一种将表征学习整合进生成框架的自监督流匹配范式。我们的核心机制「双时间步调度」（Dual-Timestep Scheduling）在不同 token 上施加异质噪声水平，制造信息不对称，迫使模型从受损输入中推断缺失信息。这在无需外部监督的情况下，同时驱动强表征与生成能力的学习。我们的方法可泛化至不同模态，支持遵循预期缩放规律的多模态训练，并在图像、视频和音频生成上取得更优性能。

*译文逐句对译上方原文摘要，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 语义表征能显著加速扩散与流匹配收敛并提升生成质量
现有做法 | REPA 等方法借助冻结的外部编码器做特征对齐，或直接对齐自身深层特征（SRA）
关键缺口 | 外部编码器越强生成反而可能变差，且跨视频与音频模态时对齐往往倒退
核心矛盾 | 均匀加噪的流匹配只需局部去噪，缺少语义激励；直接全掩码或逐 token 独立噪声又破坏推理一致性
本文切口 | 用双时间步调度在保持单 token 边际分布的同时制造信息不对称，驱动 EMA 自蒸馏表征学习
```

**图意说明**：这条链指出了外部对齐（逆向缩放、跨模态失效）与现有内部对齐（受限于纯流目标的表征天花板）的双重困境，引出 Self-Flow 将自监督机制内嵌进流匹配的核心切口。

### 论文框架图

```pipeline
双时间步加噪 | 采样两个时间步 $t, s \sim p(t)$ 与随机掩码 $M$，按 $\boldsymbol{\tau}$ 对不同 token 施加异质噪声得到 $\mathbf{x}_{\boldsymbol{\tau}}$
构造干净视角 | 取更低噪声水平 $\tau_{\min} = \min(\boldsymbol{\tau}) \in \{t, s\}$，对同一输入做均匀加噪得到教师视图 $\mathbf{x}_{\tau_{\min}}$
学生前向 | 学生网络 $f_\theta$ 接收逐 token 时间步条件 $(\mathbf{x}_{\boldsymbol{\tau}}, \boldsymbol{\tau})$，输出速度预测并提取浅层 $l$ 投影特征
EMA 教师前向 | EMA 教师 $f_{\theta'}$ 观察更干净视图 $(\mathbf{x}_{\tau_{\min}}, \tau_{\min})$，提取更深层 $k$（$l < k$）的语义特征
联合优化 | 同时最小化异质输入上的流匹配损失 $\mathcal{L}_{\mathrm{gen}}$ 与跨视图余弦对齐损失 $\gamma \mathcal{L}_{\mathrm{rep}}$
跨模态输出 | 同一套框架直接用于图像、视频、音频、混合三模态及联合视频-动作预测，推理时退回标准均匀时间步 ODE/SDE
```

**图意说明**：训练时学生必须借助较干净 token 的上下文去推断高噪 token 的速度和深层教师特征；推理时所有 token 共用同一时间步，不引入额外的外部编码器或后微调阶段。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> Self-Flow 的核心判断很直接：REPA 之所以有效，是因为均匀加噪的流匹配只考「局部去噪」，不逼模型学全局语义；但绑定外部编码器（如 DINOv2）会带来**逆向缩放**与**跨模态失效**。Self-Flow 用「双时间步调度 + EMA 教师观察更干净视角」把自监督掩码预测无缝塞进流匹配，**首次在 ImageNet 上不借助外部模型反超 REPA**（5.70 vs 5.89），并在 T2I、视频、音频与多模态扩展上全面胜出〔论文 §1、§3、§4〕。

- **解决什么问题**：摆脱扩散/流匹配表征对齐对外部预训练编码器（DINOv2、SigLIP 2、V-JEPA 2、MERT）的依赖，避免换模态就找不到好教师、模型做大反而被弱教师锁死上限的瓶颈〔论文 §1、§3.2〕。
- **核心招数**：两件事合在一起——
  1. **Dual-Timestep Scheduling**：每个样本只抽**两个**时间步 $t, s \sim p(t)$，把比例为 $\mathcal{R}_M \le 0.5$ 的 token 分给 $s$、其余分给 $t$；既有信息不对称，又保持每个 token 的边际噪声分布不变，避免全掩码或 Diffusion Forcing 带来的训练-推理鸿沟〔论文 §3.3〕。
  2. **跨视图 EMA 自蒸馏**：EMA 教师看更干净的均匀加噪图 $\mathbf{x}_{\tau_{\min}}$（$\tau_{\min}=\min(t,s)$）并输出深层 $k=0.7D$ 特征，学生看混合噪声图 $\mathbf{x}_{\boldsymbol{\tau}}$，在浅层 $l=0.3D$ 经投影头做余弦相似度对齐〔论文 §3.4、App. A.3〕。
- **最硬的证据**：
  - ImageNet $256\times256$（无 CFG，4M 步）：Self-Flow FID **5.70**，超过外部对齐 REPA（5.89）和内部对齐 SRA（7.27）；叠加到语义自编码器 RAE 上还能把 1M 步 FID 从 3.24 降到 **2.95**〔论文 Table 1〕。
  - T2I 缩放（290M → 1B）：**625M 的 Self-Flow 击败 1B 的 REPA**；在 FD-DINOv2 指标上也反超直接对齐 DINOv2 的 REPA（167.98 vs 173.35）〔论文 Table 2、Fig. 6〕。
  - 视频与音频：外部对齐 V-JEPA 2、Depth Anything 3、MERT 基本无效甚至倒退，Self-Flow 在视频 FVD（47.81 vs 49.59）和音频三项 CLAP FAD 上全线第一〔论文 Table 3–4〕。
- **为什么值得读**：它是 `REPA` → `REPA-E` / `RAE` / `RAEv2` 这条「表征对齐加速生成」主线的关键转折点——从「借外部视觉模型」转向「生成模型自己做自监督」，对缺乏通用强外部编码器的医学影像（如 3D MRI、动态 cine、特定染色病理）尤其有方法论启发〔推断〕。

## 2. 问题及研究位置

论文先给出一个刺眼的实证反常（Fig. 2a）：在标准 REPA 设置下把对齐教师从 DINOv2-B 依次换成更强的 DINOv2-L、DINOv3-B、DINOv3-H+，生成 FID **单调变差**——最弱最小的 DINOv2-B 最好，最强的 DINOv3-H+ 最差〔论文 §3.2〕。与此同时，在非 ImageNet 模态上，外部编码器更是频频失灵：T2I 里带文本监督的 SigLIP 2 反不如 DINOv2；视频里对齐 V-JEPA 2 和 Depth Anything 3 甚至差于纯流匹配；音频里对齐 MERT 几乎没有收益〔论文 §1、§4.1〕。

| 路线 / 代表作 | 表征来源 | 是否改推理/多阶段 | 核心短板 | 与 Self-Flow 的关系 |
| :--- | :--- | :--- | :--- | :--- |
| REPA（ICLR 2025） | 冻结外部编码器（DINOv2 等） | 否（推理丢投影头） | 逆向缩放、受外部编码器上限与模态覆盖束缚〔论文 §3.2、§4.1〕 | 最主要对照；Self-Flow 在图像/视频/音频全面超越 |
| [REPA-E](15-repa-e.md)（ICCV 2025） | 外部编码器 + REPA 梯度反传 VAE | 否（可导出 E2E-VAE） | 仍依赖外部教师（DINOv2）定义对齐方向 | 互补方向；论文 App. G.2 指出 Self-Flow 也可探索端到端调 VAE |
| [RAE](16-rae.md) / [RAEv2](17-raev2.md) | 直接把冻结外部编码器当作潜空间 | 需配套训练解码器 | 绑定特定视觉编码器，跨分辨率/跨模态受限〔论文 §2〕 | **可正交叠加**：RAE + Self-Flow 在 ImageNet 1M 步把 FID 从 3.24 降到 2.95〔论文 Table 1〕 |
| MaskDiT / SD-DiT 等显式 SSL | 模型自身（掩码/判别任务） | 常需额外纯扩散微调收口 | 训练-推理分布不一致，效果弱于外部对齐〔论文 §2〕 | Self-Flow 用双时间步保留边际分布，免去二阶段收口 |
| SRA / LayerSync（内部对齐） | 自身深层特征（无外部模型） | 否 | 仍只由均匀加噪流目标驱动，语义受限，落后 REPA〔论文 §1、App. A.5〕 | 无外部模型最强基线（App. A.5 实测 SRA 优于 LayerSync）；Self-Flow 显式补足语义激励 |
| Diffusion Forcing（NeurIPS 2024） | 逐 token 独立随机噪声 | 否 | 训练期几乎见不到低/高均匀噪声，图像生成明显退化〔论文 §3.3、Fig. 2b〕 | 反面对照，直接催生只抽两个时间步的 Dual-Timestep Scheduling |

> [!NOTE]
> 论文特别提醒了一个常被忽视的评测偏差：过去表征对齐多在 ImageNet 类条件生成上验证，而 DINOv2 的训练集 LVD-142M 本身包含 ImageNet 及 1.42 亿张围绕 ImageNet 检索的图像，因此 DINOv2 在 ImageNet 上享有「主场红利」〔论文 §3.1、App. G.1〕。跳出 ImageNet 看 T2I、视频和音频时，Self-Flow 从训练早期就拉开优势〔论文 App. G.1〕。

## 3. 核心方法和数据流

核心转换：把「找一个与当前模态匹配、又不卡缩放上限的外部语义编码器」这个外部依赖难题，转化为「在流匹配内部用两个噪声水平制造 token 间信息不对称，让浅层学生从混合受损视图预测 EMA 教师在更干净视图上的深层特征」的自监督问题〔论文 §3.3–3.4〕。

```pipeline
双时间步采样 | 从调度分布 $p(t)$ 独立抽取 $t, s$，按掩码率 $\mathcal{R}_M \le 0.5$ 随机选出子集 $M$，拼出逐 token 时间步 $\boldsymbol{\tau} \in \mathbb{R}^N$
异质与干净构造 | 按 $\mathbf{x}_{\boldsymbol{\tau}} = \operatorname{diag}(\mathbf{1}-\boldsymbol{\tau})\mathbf{x}_0 + \operatorname{diag}(\boldsymbol{\tau})\mathbf{x}_1$ 构造学生输入，并用 $\tau_{\min}=\min(t,s)$ 构造均匀加噪的教师输入 $\mathbf{x}_{\tau_{\min}}$
逐 token 调制前向 | 学生 $f_\theta(\mathbf{x}_{\boldsymbol{\tau}}, \boldsymbol{\tau})$ 对每个 token 独立做时间步嵌入与 adaLN 调制，预测速度场并经投影头取第 $l=0.3D$ 层特征
EMA 教师特征 | 衰减率 $0.9999$ 的 EMA 教师 $f_{\theta'}(\mathbf{x}_{\tau_{\min}}, \tau_{\min})$ 无梯度前向，取第 $k=0.7D$ 层隐状态作自监督目标
联合损失更新 | 优化 $\mathcal{L} = \mathcal{L}_{\mathrm{gen}} + \gamma \mathcal{L}_{\mathrm{rep}}$（$\gamma=0.8$）；推理时退回标量时间步均匀广播，按标准 ODE/SDE 采样
```

### 3.1 流匹配基础与逐 token 时间步推广

论文基于 Rectified Flow 的直线概率路径，令干净样本表示为 $N$ 个 $C$ 维 token 序列 $\mathbf{x}_0 \in \mathbb{R}^{N\times C}$，标准高斯噪声 $\mathbf{x}_1 \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$，线性插值为〔论文 §3.1〕：

$$
\mathbf{x}_t = (1-t)\mathbf{x}_0 + t\mathbf{x}_1, \quad t \in [0, 1]
$$

这里 $t=0$ 为干净数据、$t=1$ 为纯噪声，路径上的真实速度场为 $\mathbf{v}_t = \mathbf{x}_1 - \mathbf{x}_0$。标准流匹配训练网络 $f_\theta(\mathbf{x}_t, t)$ 回归该速度场〔论文 §3.1〕：

$$
\mathcal{L}_{\mathrm{gen}} = \mathbb{E}_{\mathbf{x}_0, \mathbf{x}_1, t}\left\|f_\theta(\mathbf{x}_t, t) - (\mathbf{x}_1 - \mathbf{x}_0)\right\|^2
$$

为了支持不同 token 处于不同噪声水平，架构上仅需把时间步条件从单个标量 $t \in \mathbb{R}^1$ 扩成逐 token 向量 $\boldsymbol{\tau} \in \mathbb{R}^N$，令每个 token 分别经过时间步嵌入和 adaLN 调制〔论文 App. A.3；代码 `src/model.py` `PerTokenDiTBlock`〕。

### 3.2 Dual-Timestep Scheduling（双时间步调度）

给定干净序列 $\mathbf{x}_0$，每次训练迭代按三步构造异质加噪输入〔论文 §3.3〕：
1. 从任务对应的噪声分布中独立采样两个时间步 $t, s \sim p(t)$；
2. 独立采样均匀随机数 $u_i \stackrel{\mathrm{iid}}{\sim} \mathcal{U}(0,1)$，取随机子集 $M = \{i \in \{1,\dots,N\} \mid u_i < \mathcal{R}_M\}$（$\mathcal{R}_M \le 0.5$）；
3. 构造逐 token 时间步向量 $\boldsymbol{\tau} \in \mathbb{R}^N$ 并逐 token 插值加噪：

$$
\tau^i = \begin{cases} s & \text{if } i \in M \\ t & \text{otherwise} \end{cases}, \qquad \mathbf{x}_{\boldsymbol{\tau}} = \operatorname{diag}(\mathbf{1}-\boldsymbol{\tau})\mathbf{x}_0 + \operatorname{diag}(\boldsymbol{\tau})\mathbf{x}_1
$$

这一步的实际含义是：整张图（或整段视频/音频）里只出现**两种**噪声等级，较干净的那批 token 作为上下文锚点，迫使网络跨越局部邻域去推断较脏那批 token 的内容；同时，由于 $t$ 和 $s$ 都来自同一个 $p(t)$，**单个 token 的边际时间步分布完全不变**，且至少一半以上的 token 共享同一主噪声水平 $t$，大大减轻了与推理期均匀加噪之间的分布错位〔论文 §3.3〕。

> [!TIP]
> 论文 Fig. 2(b) 有一个非常干净的发现：**即便完全不加表征对齐损失**，仅把普通流匹配的均匀时间步换成 Dual-Timestep Scheduling，生成质量也已经略微变好；反观全掩码（置 $t=1$）和 Diffusion Forcing（每 token 独立采噪声）则会大幅拉低生成质量〔论文 §3.3〕。

### 3.3 Self-Flow 自蒸馏与总目标

设 $\tau_{\min} = \min(\boldsymbol{\tau}) \in \{t, s\}$，即本次抽到的两个时间步里更干净的那个。Self-Flow 维护一个衰减率为 $0.9999$ 的 EMA 教师 $f_{\theta'}$，让它看**全体 token 均为 $\tau_{\min}$ 的更干净输入** $\mathbf{x}_{\tau_{\min}}$；而学生 $f_\theta$ 看混合输入 $\mathbf{x}_{\boldsymbol{\tau}}$，把第 $l$ 层隐状态过轻量 MLP 投影头 $h_\theta^{(l)}$ 后，与教师第 $k$ 层特征做余弦相似度对齐〔论文 §3.4、App. A.3〕：

$$
\mathcal{L}_{\mathrm{rep}} = -\mathbb{E}_{\mathbf{x}_0, \mathbf{x}_1, \boldsymbol{\tau}}\,\cos\!\left(h_\theta^{(l)}(\mathbf{x}_{\boldsymbol{\tau}}, \boldsymbol{\tau}),\, f_{\theta'}^{(k)}(\mathbf{x}_{\tau_{\min}}, \tau_{\min})\right)
$$

其中强制选择 $l < k$（全文默认 $l = 0.3D$、$k = 0.7D$，$D$ 为 Transformer 深度；在 28 层 SiT-XL/2 上对应学生第 8 层、教师第 20 层），利用扩散/流模型深层天然语义更强的层级不对称，把「教师的更干净视角 + 更深语义层」双重优势蒸馏给学生的较浅层〔论文 §3.4、App. A.3、App. H〕。总训练损失为〔论文 §3.4〕：

$$
\mathcal{L} = \mathcal{L}_{\mathrm{gen}} + \gamma \cdot \mathcal{L}_{\mathrm{rep}}
$$

全文固定 $\gamma = 0.8$，投影头增加约 10M 参数；其中 $\mathcal{L}_{\mathrm{gen}}$ 直接计算在异质加噪输入 $(\mathbf{x}_{\boldsymbol{\tau}}, \boldsymbol{\tau})$ 上〔论文 §1、§3.4、App. A.3〕。

### 3.4 时间步分布与各模态配置对照

论文沿用 SD3 / FLUX.2 的时间步偏移函数 $s(\alpha, t) = \frac{\alpha t}{1 + (\alpha - 1)t}$ 对训练分布（trainshift）和采样网格（sampleshift）做维度适配〔论文 App. A.2〕：

| 模态 / 任务 | 骨干与规模 | 自编码器（潜 token 形状） | 掩码率 $\mathcal{R}_M$ | 训练时间步分布 $p(t)$ | 推理采样设定（定量无 CFG） |
| :--- | :--- | :--- | :---: | :--- | :--- |
| ImageNet $256^2$ | SiT-XL/2（~675M） | SD-VAE（$256\times 16$，$2\times2$ patch） | 0.25 | 均匀分布 $\mathcal{U}(0,1)$ | 250 步 SDE |
| ImageNet + RAE | SiT-XL/1（~675M） | RAE / DINOv2（$256\times 768$） | 0.25 | plateau-logit-normal，$\alpha=10.0$ | 50 步，shift $6.93$ |
| T2I（20M 内部数据） | FLUX.2 变体（~625M） | SD-VAE（多模态换 FLUX.2 AE，$256\times 128$） | 0.25 | 均匀（SD-VAE）；logit-normal $\alpha=4.63$（FLUX.2） | 50 步 ODE，shift $1.78$ / $6.93$ |
| T2V（6M 内部视频） | FLUX.2 变体（~625M） | WAN2.2 AE（45 帧 192p，~3k×48） | 0.10 | logit-normal $\alpha=2.95$（App. C 另试 5% 高噪 $[0.95,1]$） | 50 步 ODE，shift $15.0$ |
| T2A（1M FMA 10s） | FLUX.2 变体（~625M） | Songbloom AE（$250\times 64$） | 0.50 | logit-normal $\alpha=1.0$（基线最优为 $0.75$） | 50 步 ODE，shift $6.93$ |

> [!WARNING]
> 论文 §5 和 App. B–C 明确指出：**Self-Flow 对噪声调度 $p(t)$ 比普通流匹配更敏感**。双时间步混合会把整体信噪比拉向均值，可能导致极高噪（低 SNR）区域训练不足，因此在音频上需要把 trainshift 从 0.75 略提至 1.0，在视频上加入 5% 的 $[0.95, 1.00]$ 均匀采样可进一步改善逐帧 FID〔论文 §5、App. B–C〕。

## 4. 论文证据与实验范围

所有定量指标均在**不使用 CFG** 的条件下报告（避免引导强度掩盖模型本身差异），并在各自训练集的留出验证集上评测〔论文 §4、App. A.3–A.4〕。

### 4.1 单模态结果：ImageNet、T2I、T2V、T2A

**ImageNet $256\times256$ 类条件生成（Table 1，无 CFG，50K 随机类别采样）**〔论文 Table 1、App. A.4〕：

| 模型 | 外部表征 | 训练步数 | FID $\downarrow$ | sFID $\downarrow$ | IS $\uparrow$ | Prec. $\uparrow$ | Rec. $\uparrow$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| SiT-XL/2 | 无 | 7M | 8.3 | 6.30 | 130.57 | 0.69 | 0.67 |
| SRA | 无 | 4M | 7.27 | 5.87 | 143.06 | 0.69 | 0.68 |
| **Self-Flow（Ours）** | **无** | **4M** | **5.70** | **4.97** | 151.40 | **0.72** | 0.67 |
| REPA（DINOv2） | 有 | 4M | 5.89 | 5.73 | **157.66** | 0.70 | **0.69** |
| RAE | 语义 AE | 1M | 3.24 | 6.73 | 218.53 | 0.83 | 0.54 |
| **RAE + Self-Flow** | 语义 AE | **1M** | **2.95** | **5.50** | **222.34** | **0.84** | **0.56** |

- ImageNet 上 Self-Flow 直到约 **3M 步后**才反超 REPA，论文归因于 DINOv2 在 ImageNet 相关数据上的强先验〔论文 App. G.1〕；2M 步线性探测（Fig. 4b）证实浅中层表征显著强于标准流匹配〔论文 §4.1〕。

**跨模态单任务汇总（Table 2–4，625M FLUX.2 骨干，无 CFG）**〔论文 Table 2–4、Fig. 1a〕：

| 模态（步数） | 核心指标 | Vanilla Flow | SRA（内部） | REPA / 外部最优 | 其他外部编码器 | **Self-Flow** |
| :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| T2I（1M） | FID $\downarrow$ / FD-DINO $\downarrow$ / CLIP $\uparrow$ | 4.08 / 204.49 / 30.66 | 3.70 / 176.79 / 30.78 | DINOv2: 3.92 / 173.35 / 30.67 | SigLIP 2: 3.97 / 196.75 / 30.68 | **3.61** / **167.98** / **30.88** |
| T2V（600K） | FVD $\downarrow$ / 逐帧 FID $\downarrow$ | 50.95 / 9.28 | 49.75 / 9.02 | DINOv2: 49.59 / 9.39 | DA3: 51.52 / 9.85；V-JEPA2: 53.55 / 9.91 | **47.81** / **8.92** |
| T2A（350K） | CLAP / CLAP-M / CLAP-A $\downarrow$ | 148.874 / 0.1695 / 0.1059 | 147.215 / 0.1664 / 0.1034 | MERT: 148.883 / 0.1677 / 0.1040 | — | **145.645** / **0.1634** / **0.1001** |

- T2I 上 Self-Flow 收敛速度比 REPA 快约 **$2.8\times$**，且 REPA 后期趋于平台而 Self-Flow 持续下降〔论文 Fig. 1a〕；更关键的是，Self-Flow 连 **FD-DINOv2** 都打赢了直接对齐 DINOv2 的 REPA（167.98 vs 173.35）〔论文 §4.1〕。

### 4.2 缩放规律、多模态与具身任务

- **模型与算力缩放（Fig. 6）**：在 T2I 上扫 4 档规模——290M（8 层）、420M（14 层）、625M（21 层）、1B（28 层）。模型越大，Self-Flow 对 REPA 的优势越大，**625M Self-Flow 超过 1B REPA**；按 FLOPs 计，即使算进教师额外前向的开销，Self-Flow 仍持续改善而 REPA 边际收益衰减〔论文 §4.1、§5、Fig. 6〕。
- **单一骨干混合三模态（§4.2、Table 6、App. D）**：用 200M 图像（FLUX.2 AE）+ 6M 视频（WAN2.2 AE）+ 1M 音频（Songbloom AE）联合训练单一 625M 主干（仅各模态独立输入/输出投影层，单批只含单模态，batch 38/8/16，采样概率 57%/30%/13%）。在全部 **5 组**损失权重 $(w_I, w_V, w_A)$ 下，6 项跨模态指标**无一例外全部优于** Vanilla Flow Matching（相对改善：图像 FID $-2.85\%$ 至 $-8.55\%$，逐帧 FID $-2.01\%$ 至 $-9.59\%$，视频 FVD $-3.72\%$ 至 $-9.09\%$，音频 FAD CLAP $-0.75\%$ 至 $-3.08\%$）〔论文 Table 6〕。
- **具身视频-动作与联合视频-音频（§4.2、App. E–F）**：从视频偏重的多模态模型初始化，在 RT-1（73.5k episodes）上微调 100k 步同时预测 49 帧视频和 6 步 7D 机器人动作，在 SIMPLER 模拟器上评测。30k 步时全任务领先（Vanilla FM 在 Open and Place 成功率为 0）；100k 步时简单单物体任务趋同，多物体/多步序列化任务（Move Near、Open and Place）保持显著优势〔论文 §4.2、App. E〕。联合视频-音频生成（App. F）中，**仅纯视频预训练的 Self-Flow 在 FVD 上甚至超过多模态预训练的 Vanilla FM**〔论文 App. F〕。
- **4B 定性扩展**：另训了一个 4B 参数多模态模型（高分辨率图文+视频，100K 步），展示出明显更稳的文字排版渲染（Fig. 9、App. I）〔论文 §4.3、App. I〕。

### 4.3 消融实验（§4.4、App. H）

| 消融改动（ImageNet 类条件） | 结果与结论（论文 Fig. 11a & Fig. 21） |
| :--- | :--- |
| 去掉自监督损失 $\mathcal{L}_{\mathrm{rep}}$ | FID 恶化超 **4 点**（最关键组件）〔论文 §4.4〕 |
| 保留 $\mathcal{L}_{\mathrm{rep}}$ 但去掉双时间步掩码 | FID 恶化超 **1 点**，说明不能只靠跨层自对齐〔论文 §4.4〕 |
| 限制第二时间步 $s \in [t, t-0.2]$ | 恶化几乎等同于去掉掩码，必须从全分布 $p(t)$ 独立采样〔论文 §4.4〕 |
| 余弦相似度换 $\ell_1$ 损失 | 特征范数持续膨胀，训练后期数值不稳定、FID 反升〔论文 §4.4〕 |
| 改变学生层 $l$ / 教师层 $k$ | 默认 $l=0.3D, k=0.7D$ 附近稳定（如学生层 4/8/12 差异小）；教师过浅或学生过深均变差〔论文 App. H〕 |

## 5. 复现与审计重点

### 5.1 官方代码与开源边界（2026-12-24 核查）

- **开源情况**：官方仓库 `black-forest-labs/Self-Flow`（Apache-2.0，main 分支最新 commit `8e65aef`，2026-05-23）**仅包含 ImageNet $256\times256$ 推理脚本与模型定义**（`sample.py`、`src/model.py`、`src/sampling.py`、`src/utils.py`、`requirements.txt`）；Hugging Face `Hila/Self-Flow` 仅提供 1 个权重 `selfflow_imagenet256.pt`（约 2.72 GB，Apache-2.0）〔代码〕。
- **缺失内容**：**没有训练脚本**，因此双时间步采样逻辑、EMA 教师更新、$\mathcal{L}_{\mathrm{rep}}$ 细节、以及 T2I / T2V / T2A / 混合多模态 / 4B / RT-1 具身任务的训练代码与权重均未公开；且 200M 图像与 6M 视频为 Black Forest Labs 内部数据集，外部无法精确复现 T2I/T2V 绝对分数〔论文 App. A.1；代码〕。

> [!WARNING]
> **论文与代码核查出的两处关键实现细节**：
> 1. **VAE 权重名不一致**：论文 App. A.2 脚注 1 写 ImageNet 与 T2I 使用 `stabilityai/sd-vae-ft-mse`，但官方推理脚本 `sample.py` 第 66 行实际加载 `stabilityai/sd-vae-ft-ema`（`scale_factor = 0.18215`）〔论文 App. A.2；代码 `sample.py`〕。
> 2. **时间方向约定翻转**：论文公式 (1) 定义 $t=0$ 为干净图、$t=1$ 为纯噪声，但 `src/model.py` 的 `SelfFlowDiT.forward` 在进入骨干前做了 `timesteps = 1 - timesteps` 并对输出取负 `-x`，以兼容 SiT/REPA 的 `ICPlan`（$t=1$ 干净、$t=0$ 噪声）和 `learn_sigma=True`（输出通道翻倍后在 `shufflechannel` 中丢弃后半）〔代码 `src/model.py`、`sample.py`、`src/sampling.py`〕。自写训练脚本时若把时间方向或 $\tau_{\min}$ 取反（误把更脏的时间步喂给教师），结果会静默失效〔推断〕。

### 5.2 方法边界、算力代价与审计疑问

1. **训练期额外开销**：每步必须多跑一次 EMA 教师的无梯度前向（在 28 层里至少跑到第 $k=0.7D=20$ 层）；论文在 Fig. 6(b) 声称按 FLOPs 计仍优于 REPA，但正文未给单步 wall-clock / 显存增量表〔论文 §5、Fig. 6b〕。
2. **仅与无 CFG 基线对比**：Table 1–4 均未报告加 CFG 后的系统级 SOTA（例如与 [REPA-E](15-repa-e.md) 1.26、[RAEv2](17-raev2.md) 1.06 同口径对照）；ImageNet 4M 步（约 800 epoch，若 batch=256，论文正文未明写 ImageNet batch size，属未核实）的 FID 5.70 是纯无引导值，切勿与带引导指标混比〔论文 Table 1、App. A.3〕。
3. **跨模态只测了单批单模态**：多模态训练并未真正把图文音混在同一序列做跨模态自蒸馏，而是每个 mini-batch 只含一种模态、共享主干权重〔论文 App. D〕。
4. **向医学影像迁移的待验证假设**〔推断，未实验〕：
   - 医学影像（如 3D MRI / 动态心脏 cine / 多倍率 H&E WSI）往往缺少覆盖该模态的强外部视觉教师，Self-Flow 的「零外部编码器」机制天然契合这一缺口；
   - 但视频实验显示时间冗余高时掩码率需降到 $\mathcal{R}_M=0.10$，且对 $p(t)$ 的低 SNR 覆盖敏感；心脏 cine MRI 的高帧间冗余或 WSI 高倍块间的重复纹理，很可能同样对 $\mathcal{R}_M$ 与时间步 shift 非常敏感，需要小规模实测才能确认是否成立。

## 6. 建议阅读顺序

1. **先看动机与反常**：§1 + §3.2（Fig. 2a 外部编码器逆向缩放、Fig. 2b 全掩码/Diffusion Forcing 掉点），10 分钟建立「为什么不能一直靠 DINOv2」的问题意识。
2. **精读核心方法**：§3.3–3.4（Eq. 4–7、Fig. 3），结合官方 `src/model.py` 的 `PerTokenDiTBlock` 和 `SelfFlowPerTokenDiT._forward` 看清逐 token 条件化改了哪些行。
3. **扫主实验与消融**：Table 1–4、Fig. 6（缩放）、§4.4（Fig. 11a 消融）与 App. H（Fig. 21 层选择），重点看「625M 胜 1B REPA」和「视频/音频外部编码器倒退」。
4. **按需读工程细节**：App. A.2–A.3（时间步分布公式 Eq. 8–10 与各模态 shift）、App. B–C（低 SNR 修正）以及 App. G.2（与 RAE/FLUX.2 语义潜空间的叠加）。

## 7. 前后关联

- **流匹配基石**：[Flow Matching](08-flow-matching.md) 与 [Rectified Flow](09-rectified-flow.md) 提供了直线插值与速度回归框架（Eq. 1–2）；[LDM](06-ldm.md) 与 [DiT](07-dit.md) 提供了潜空间与 adaLN-Zero Transformer 主干。
- **表征对齐三条分岔路**：
  - [REPA-E](15-repa-e.md) 把外部 REPA 梯度继续反传到 VAE 做端到端联合微调；Self-Flow 则把外部教师换成自身 EMA，两者方向正交（论文 App. G.2 明确把「Self-Flow + 端到端 VAE」列为下一步工作）。
  - [RAE](16-rae.md) 与 [RAEv2](17-raev2.md) 直接拿预训练语义编码器做潜空间；Self-Flow 在 Table 1 证明二者可叠加（RAE 3.24 → RAE + Self-Flow 2.95），同时指出语义自编码器绑定编码器、跨模态受限。
- **同期生成范式对照**：[Drifting](46-drifting.md) 从训练期分布漂移绕开多步采样，[RiT](54-rit.md) 在像素空间诊断流匹配主干的带宽瓶颈，[Flower](45-flower.md) 将预训练流匹配用于免训练逆问题求解；Self-Flow 聚焦的则是流匹配训练期的**内生语义表征与跨模态可扩展性**。

## 8. 链接

- 正式发表（ICML 2026 / PMLR v306）：[proceedings.mlr.press/v306/chefer26a.html](https://proceedings.mlr.press/v306/chefer26a.html)（pp. 13346–13380）
- 预印本：[arXiv 2603.06507](https://arxiv.org/abs/2603.06507) ｜ [arXiv HTML v1](https://arxiv.org/html/2603.06507v1)
- 官方项目页：[bfl.ai/research/self-flow](https://bfl.ai/research/self-flow)
- 官方代码（Apache-2.0，仅推理）：[black-forest-labs/Self-Flow](https://github.com/black-forest-labs/Self-Flow)
- 官方权重（ImageNet 256 SiT-XL/2）：[Hugging Face Hila/Self-Flow](https://huggingface.co/Hila/Self-Flow)
