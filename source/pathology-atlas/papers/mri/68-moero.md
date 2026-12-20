# 68｜Moero：给深展开重建加容量——增广、提示与稀疏专家三路对照

**论文**：Yuyang Li, Yipin Deng, Zijian Zhou, Peng Hu. *Branch Learning in MRI: More Data, More Models, More Training.* arXiv:2512.20330v1（2025-12-23 提交，12 页，eess.IV），许可 CC BY 4.0。上海科技大学（ShanghaiTech University），Peng Hu 为通讯作者。arXiv 摘要页的 Comments 字段写明 "STACOM 2025 Challenge paper; Code is available at …"，源包主文件名 `stacom2025-submission.tex` 并使用 LNCS 模板；STACOM 2025 的正式论文集页与 DOI 未核实。

**定位**：把「多对比度心脏 MRI 重建怎么扩容」拆成三条可独立对照的路线——数据增广（DualSpace-CMR）、瓶颈处的向量量化提示（VQPrompt）、整级复制成专家的稀疏 MoE（Moero）——并在同一套 12 级 VarNet 基线上用 CMRxRecon25 逐一消融，包括如实报告增广在大基准上掉点、MoE 训练 3 倍时间仍略低于基线。

**精读核验**：正文、公式、图注与 24 条参考文献取自 arXiv v1 的 LaTeX 源包并与 12 页 PDF 校对；3 张图为源包原始 PNG 转 WebP，未重绘。代码结论来自 2026-12-09 直接只读核对 `github.com/5o1/Moero`（浅克隆 844 KB，83 个 Python 文件，最近提交 2025-09-15）。全文未在本地运行，未下权重、未用 GPU。

## 原文摘要

> We investigated two complementary strategies for multicontrast cardiac MR reconstruction: physics-consistent data-space augmentation (DualSpaceCMR) and parameter-efficient capacity scaling via VQPrompt and Moero. DualSpaceCMR couples image-level transforms with kspace noise and motion simulations while preserving forwardmodel consistency. VQPrompt adds a lightweight bottleneck prompt; Moero embeds a sparse mixture of experts within a deep unrolled network with histogram-based routing.
>
> In the multivendor, multisite CMRxRecon25 benchmark, we evaluate fewshot and out-of-distribution generalization. On small datasets, k-space motion-plus-noise improves reconstruction; on the large benchmark it degrades performance, revealing sensitivity to augmentation ratio and schedule. VQPrompt produces modest and consistent gains with negligible memory overhead. Moero continues to improve after early plateaus and maintains baseline-like fewshot and out-of-distribution behavior despite mild overfitting, but sparse routing lowers PyTorch throughput and makes wall clock time the main bottleneck. These results motivate scale-aware augmentation and suggest prompt-based capacity scaling as a practical path, while efficiency improvements are crucial for sparse expert models.

*来源：arXiv:2512.20330v1 摘要，逐字原文（两段），未改写、未压缩。*

## 中文摘要

> 我们研究了两条互补的多对比度心脏 MR 重建路线：物理一致的数据空间增广（DualSpaceCMR），以及通过 VQPrompt 与 Moero 实现的参数高效容量扩展。DualSpaceCMR 把图像级变换与 k 空间噪声、运动模拟耦合起来，同时保持前向模型一致；VQPrompt 增加一个轻量的瓶颈提示；Moero 则在深展开网络内部嵌入稀疏专家混合（MoE），并用基于直方图的路由分配专家。
>
> 在多厂商、多中心的 CMRxRecon25 基准上，我们评估少样本与分布外（OOD）泛化。在小数据集上，k 空间「运动 + 噪声」增广能改善重建；但在大规模基准上同样的策略反而使指标下降，说明结果对增广比例与调度方式很敏感。VQPrompt 带来幅度不大但稳定的提升，显存开销可以忽略。Moero 在早期平台期之后仍继续缓慢改善，尽管出现轻度过拟合，其少样本与分布外表现仍与基线相当；但稀疏路由降低了 PyTorch 吞吐，使实际耗时成为主要瓶颈。这些结果说明应当采用「与数据规模匹配」的增广策略，并把基于提示的容量扩展视为一条现实路径，而对稀疏专家模型而言，效率改进是必要的。

*译文：对应上方英文摘要逐句对译，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 多对比度心脏 MRI 重建常用深展开 VarNet，并面临多厂商、多中心数据泛化
现有做法 | 提升容量主要靠加大网络、扩充训练数据或调整采样与训练策略
关键缺口 | 简单数据增广可能在大基准上掉点，参数扩展也会带来优化与吞吐瓶颈
核心矛盾 | 希望用更少标注数据提高重建精度与分布外泛化，同时控制训练和推理成本
本文切入点 | 在同一条 VarNet 基线上对照数据增广、瓶颈提示与稀疏专家三条扩容路线
```

**图意说明**：这条链把心脏 MRI 重建的扩容需求拆成数据、提示和模型容量三条路线，并指出每条路线都有规模匹配或效率上的代价。

### 论文框架图

```pipeline
输入欠采样 k 空间 | 输入多对比度心脏 MRI 欠采样 k 空间与线圈信息
灵敏度估计与提示 | 由线圈网络得到灵敏度图，并在瓶颈引入共享 VQ Prompt
级联网格重建 | 多个级联组成二维分支网格，每个网格单元执行 U-Net 重建
稀疏路由分支 | Moero 在网格单元内嵌入稀疏专家，用直方图路由分配不同分支
线圈合并输出 | 取中心帧并以线圈图做 RSS 合并，输出幅度重建图
训练与评估 | 用多对比度数据训练，在少样本和跨中心设置下比较各扩容路线
```

**图意说明**：在 VarNet 的级联结构上，二维分支网格组织多级重建，VQ Prompt 在瓶颈提供共享提示，Moero 则用稀疏专家扩充容量；最后经线圈合并得到幅度图。

**原图图注中译**：Moero 总览。我们将 VarNet 扩展为带有 $N_{\mathrm{cascade}}$ 与 $N_{\mathrm{branch}}$ 两个轴的二维分支网格（a）。每个级联（b）包含一个网格单元网络（c），并共享一个嵌入模块（Shared VQ Prompt）；前一级联的嵌入用于路由下一级。网格单元 U-Net 增加了 Shared VQ Prompt（d）、瓶颈（e）和 Figure Prompt（沿用 PromptMR）。Shared VQ Prompt 使用像素级特征，而 Figure Prompt 在图像空间工作。

## 论文 Pipeline 原图

![Moero 总览](/papers/mri/68-moero-fig3-branch-grid.webp)

> **原文图注**：Overview of Moero. We extend VarNet to a 2D Branch Grid (a) with axes $N_{\mathrm{cascade}}$ and $N_{\mathrm{branch}}$. Each cascade (b) contains a Grid Unit Network (c) and shares one embedding module (Shared VQ Prompt); the previous cascade's embedding routes the next. The Grid Unit U-Net is augmented with Shared VQ Prompt (d), a bottleneck (e), and a Figure Prompt (following PromptMR [18, 17]). Shared VQ Prompt uses pixel-level features, whereas Figure Prompt operates in image space.

*图源：arXiv 源包 `graph-v2.png` 转 WebP，未重绘、未描摹。*

## 1. 三分钟摘要与推荐理由

这不是一篇「新网络打败 SOTA」的论文，而是一份**对照实验报告**，三条路线各自回答一个工程问题：

1. **数据不够 → 能不能靠增广补？** DualSpace-CMR 在图像域做几何变换、在 k 空间注入热噪声与奇偶行相位鬼影，两者都保持前向模型一致。结果：小数据上有效，1,384 个体量的大基准上反而掉点〔论文 §4.3〕。
2. **容量不够 → 能不能只加参数不加显存？** 两种做法：VQPrompt 在 U-Net 瓶颈塞一个 1024 码字的向量量化模块；Moero 把每一级复制成 $N_{\mathrm{branch}}$ 个专家、用词频直方图做 k-means 路由。
3. **代价是什么？** VQPrompt 几乎免费：SSIM 0.8445 对基线 0.836，均值显存只多 0.28 GB。Moero 则把迭代速率从 1.27 压到 0.86 iter/s，4 分支训练超过 4 天，24 个 epoch 后才追到 0.834——仍低于基线。

> [!IMPORTANT]
> 最值得带走的判断是：**在这套 12 级 VarNet 上，「加参数」不是瓶颈，「加参数之后的优化与调度」才是**。MoE 的参数量确实随分支线性增长、训练显存几乎不变，但稀疏路由在 PyTorch 里要每步检测未使用参数，实际耗时变成 3 倍左右，而精度收益为负〔论文 表 2、§4.3；倍数为本站按表内数字推算〕。

证据强度：**单基准、单种子、无误差棒、8×A100**。这是一个诚实的 workshop 级消融，不是可定论的方法比较；表 1 与表 2 是本页所有数字的唯一来源。

## 2. 问题及研究位置

临床 CMR 要在一台 30 分钟的扫描里同时拿到电影、T1/T2 mapping、LGE、相位对比、灌注与黑血等多对比度序列。用一个模型统吃多任务时会出现负迁移与任务干扰；跨厂商、跨协议又会掉点；而带展开数据一致性的 DUM 参数量与显存都不便宜，尤其是多线圈与 3D/时序数据〔论文 §1〕。论文把这三件事并列成研究动机，然后只对第三件（算力/显存）给出了直接实验。

位置上，它属于 **PromptMR / PromptMR+ 这一脉的「容量侧」扩展**：

- 骨架完全沿用 PromptMR+ 的 12 级 VarNet（3 层 U-Net、通道 [72, 96, 120]），改动只在瓶颈与级间结构；
- 与「换更强的先验」不同，本文不改进数据一致性，也不改采样；
- 与「更大更深」不同，本文的容量扩展是**条件激活**的：每次前向只走一个专家，靠路由保证覆盖。

与站内已有的心脏 cine 重建工作相比，本文的差异不在精度，而在**把「参数 / 显存 / 迭代数 / 实际耗时」四个量分开报告**——这在 cine 重建论文里并不常见。

> [!NOTE]
> 论文里的 CMRxRecon25 是 2025 年的多对比度挑战数据（1,384 个 k 空间体数据、六个中心、Siemens/GE/UIH）。它不是站内 CMRxRecon2023/2024 笔记里的同一批数据，指标不能直接横向比。

## 3. 核心方法和数据流

一句话概括：**把「一个模型吃所有分布」换成「一个路由器把每个样本派给一个专家」，同时用共享的 VQ 提示保证所有专家看到同一种离散特征**。

前向模型与逆问题沿用展开网络的标准写法：

$$y_{\Omega} = \mathcal{F}_{\Omega}\,x,\qquad \hat{x} = \arg\min_{x}\ \tfrac{1}{2}\left\|\mathcal{F}_{\Omega}x - y_{\Omega}\right\|_{2}^{2} + \lambda R(x)$$

第一式是「图像经过部分傅里叶变换得到欠采样测量」；第二式在数据一致性与先验之间折中。多线圈时把 $x$ 换成 $S_c x$ 再逐线圈变换。展开网络把第二式的迭代展开成 12 级，每级交替做数据一致性与 CNN 更新。

```pipeline
输入与线圈图 | 欠采样 k 空间 $\mathbf{k}_0$ 送入敏感度图网络，得到线圈图 $S$ 与首个词频向量 $\mathrm{word\ frequency}$
两级路由 | 第 $i$ 级用上一级的 $\mathrm{word\ frequency}$ 查 k-means 聚类核，按式 (9) 输出二值掩码，只激活一个专家
专家更新 | 被选中的 Grid Unit 做「数据一致性 + 时序 U-Net 更新」，U-Net 瓶颈接 Shared VQ Prompt（图 3c/d）
更新词频 | 本级输出再经 VQ 量化，按式 (8) 统计 1024 维归一化直方图，作为下一级的路由特征
线圈合并 | 12 级后取中心帧，用线圈图做 RSS 合并，输出幅度图
```

DualSpace-CMR 的图像域那一半，把几何变换同时作用在图像与线圈敏感度上，以保持前向模型一致（图 1）；k 空间那一半则注入热噪声与奇偶行运动相位。

![图像域增广示例](/papers/mri/68-moero-fig1-image-aug.webp)

> **原文图注**：Examples of image-based augmentations applied to a fully-sampled image.

*图源：arXiv 源包 `image_augment.png` 转 WebP，未重绘。*

关键公式只有三个。**词频特征**把图像压成定长直方图：

$$\mathrm{word\ frequency} = \frac{\mathrm{bincount}\left(\mathrm{VectorQuantize}(\mathbf{x}).\mathrm{index}\right)}{N_{\mathrm{pix}}}$$

先用 VQ 把每个像素量化成码字下标，再统计每个下标出现次数，除以像素总数 $N_{\mathrm{pix}}$ 归一化；向量长度等于码本大小（本文 1024）。**路由规则**是带强制均衡的分段函数：

$$\mathrm{route} = \begin{cases}\arg\min(C_{\mathrm{routing}}), & \dfrac{\max(C_{\mathrm{routing}})}{\min(C_{\mathrm{routing}})}>3\ \text{或核未初始化},\\[6pt] \mathrm{Kernel}(\mathrm{word\ frequency}), & \text{否则}.\end{cases}$$

当最常用专家与最少用专家的次数比超过 3，就强制把样本派给最少用的那个，否则按聚类核判断。**增广端**的 k 空间运动模型是：

$$\psi(k)=\begin{cases} e^{\,j\phi_{\mathrm{odd}}}, & k\ \text{为奇数},\\ e^{\,j\phi_{\mathrm{even}}}, & k\ \text{为偶数},\end{cases}\qquad y_{\mathrm{motion}}(k,c)=\psi(k)\,y(k,c)$$

奇数行与偶数行各乘一个随机相位，相当于一次一维平移；因为相位与线圈无关，所有线圈共享同一个 $\psi(k)$。热噪声则是 $y_{\mathrm{noise}} = y + \mathcal{E}$，$\mathcal{E}\sim\mathcal{CN}(0,\sigma^{2}\mathbf{I})$，$\sigma$ 只取「轻/重」两档、由放射科医师校准。

> [!TIP]
> **为什么共享 VQ 码本这么重要**：路由用的是「词频直方图」这种离散统计量，如果每个专家用不同码本，同一个词频向量在两个专家眼里含义就不同，聚类中心也就不可比。代码里 `sync_vq_module_share_state()` 把每一级第 2–4 个分支的 VQ 模块直接替换成第 1 个分支的对象，其余参数才各自独立〔代码事实〕。

> [!WARNING]
> 消融不是「同一模型加不同模块」那么干净：表 1 的增广实验与表 2 的模型实验是**两组独立训练**，增广实验只有 12 个 epoch，而 Moero 还额外训练到 18/24 个 epoch。也就是说「Moero 不如基线」是在「训练更久」的条件下得出的，这反而加强了该负结果的份量。

## 4. 论文证据与实验范围

**数据与训练**：CMRxRecon25，1,384 个 k 空间体数据，覆盖 cine、T1/T2 mapping、LGE、相位对比、T1w/T2w、灌注、黑血；六个中心的 Siemens/GE/UIH；训练用全采样，推理用另外两个中心带病变的欠采样数据〔论文 §4.1〕。训练掩码随机取 {Uniform, kt-Gaussian, kt-Radial}，加速倍数 {4, 8, 10, 12, 16, 20, 24}，统一 20 条 ACS 行；8×A100；VQ 码本 1024〔论文 §4.2〕。

**表 1：增广在大基准上掉点**〔论文 表 1〕

| 方法 | SSIM | PSNR | NMSE |
|---|---|---|---|
| PromptMR+（基线） | 0.836 | 30.413 | 0.028 |
| + k-space 增广 | 0.824 | 29.803 | 0.030 |
| + 图像域增广 | 0.816 | 29.795 | 0.043 |

三种设置同为 12 个 epoch。k-space 增广掉 0.012 SSIM / 0.61 dB，图像域增广掉 0.020 SSIM / 0.62 dB；NMSE 从 0.028 涨到 0.043，接近 1.5 倍。作者的解释是增广比例与调度敏感：比例太低收益可忽略，太高会严重失真〔论文 §4.3〕。

**表 2：VQPrompt 稳定小赢，Moero 追不上**〔论文 表 2〕

| 方法 | SSIM-total | SSIM-rare | SSIM-fresh | 显存均值+峰值 | 迭代/秒 |
|---|---|---|---|---|---|
| PromptMR+（基线，e12） | 0.836 | 0.739 | 0.786 | 33.67+1.95 GB | 1.27 |
| + VQPrompt（e12） | 0.8442 | 0.7565 | 0.7989 | 33.95+2.42 GB | 1.18 |
| + VQPrompt（e18） | 0.8445 | 0.7595 | 0.801 | — | — |
| Moero 2 分支（e12） | 0.828 | 0.733 | 0.78 | 34.18+2.57 GB | 0.98 |
| Moero 4 分支（e12） | 0.806 | 0.71 | 0.753 | 36.62+3.26 GB | 0.86 |
| Moero 4 分支（e18） | 0.826 | 0.737 | 0.779 | — | — |
| Moero 4 分支（e24） | 0.834 | 0.744 | 0.786 | — | — |

三个可以直接读出来的事实：

1. **VQPrompt 是唯一全面优于基线的变体**：total +0.0085、rare +0.0205、fresh +0.015，显存均值只多 0.28 GB、峰值多 0.47 GB，迭代速率 1.18 对 1.27——代价约 7% 吞吐〔论文 表 2〕。
2. **MoE 的「容量」没有变成精度**：4 分支 e12 反而掉到 0.806，训练到 e24 才 0.834，仍低于基线。2 分支 e12 也只有 0.828。作者没有报告 PSNR/NMSE，因此看不到 MoE 在幅度误差上的表现。
3. **代价不对称**：显存均值 +8.8%、峰值 +67%（33.67+1.95 → 36.62+3.26）；迭代速率 0.68 倍；按作者给的「4 专家约 2 倍迭代数」，实际耗时约为基线的 3 倍〔论文 §4.3 + 本站推算〔推断〕〕。

**消融缺口（本页不替作者补）**：没有多种子与误差棒；没有 PSNR/NMSE 的模型变体结果；没有「专家数 = 1 但不路由」的对照；没有报告每条增广的单独消融数值；「小数据集上运动+噪声更好」只有文字描述，无表格、无样本量〔论文 §4.3〕。

> [!CAUTION]
> 不要拿表 2 的 SSIM 与站内 CMRxRecon2023/2024 笔记的 SSIM 直接比。这里是 2025 挑战数据、多对比度混合统计、且 SSIM-total 的类别加权方式未在正文说明。

## 5. 复现与审计重点

### 代码与可复现性

只读核对 `github.com/5o1/Moero`（2026-12-09，MIT）：

- **目录与内容**：`models/`（`moero.py` 16.9 KB、`varnet.py`、`promptvqunet.py`、`vqunet` 相关模块）、`models/modules/`（`nav.py` 9 KB 路由、`vqvae.py`、`gmm.py`）、`datasets/`（`cmr25training.py`、`cmr25inference.py`、两个自定义采样器）、`plm/`（LightningCLI 训练框架、callback、configs）、`processing/`（BART 重建、预处理、提交脚本的 notebook）、`utils/naneu/`（作者个人工具库，README 明说「未发布、可能不稳定」）。
- **有训练与推理脚本**：`main.py` 是 LightningCLI 入口；`plm/configs/task/` 下有 `bme-train-moero-12.yaml`（8 卡 DDP、30 epoch、WandB offline）、`bme-train-varnet-vq.yaml`、`4090-inference.yaml`；模型配置覆盖 `varnet-9`、`varnet-vq-12`、`moero-9x4/12x4/24x4`。这足以从零复现训练流程，但**没有一条命令式说明**，README 只列了特征清单。
- **没有权重**：仓库内无 `.ckpt`/`.pth`/`.pt`；配置里的 `ckpt_path` 指向作者本机路径（如 `/home_data/home/liyuyang/...`），照抄会直接失败。表 2 的所有数字因此都无法用现成权重复核。
- **没有增广实现**：全文 grep `augment|rigid|ghost|thermal|elastic` 在 `data/`、`datasets/`、`plm/` 中都没有命中；仓库只有掩码生成器（`data/transforms/maskgenerator.py`，且其 docstring 明说实现与 CMRxRecon25 官方样例不同）。**DualSpace-CMR（论文两条主线之一）在公开仓库里没有代码**，这是复现时最大的缺口。
- **许可**：MIT（LICENSE Part 1，Copyright 2025 5o1），但 Part 2 注明包含 fastMRI（MIT）、vqvae-pytorch（MIT）、gmm-torch（MIT）、PromptMR+（Apache-2.0）的代码，各自条款独立。仓库级 `license` 字段在 GitHub API 里显示为 `NOASSERTION`，因为文件是拼接的多许可文本；实际可商用，但要保留各部分声明。
- **依赖与数据**：`requirements.txt` 固定 `torch==2.7.1+cu118`、`torch-kmeans==0.2.0`、`lightning/jsonargparse`；README 写的是「Python 3.10, torch 12.6」，与 requirements 不一致，且明说「按原样装不上，要按顺序一步步装」。数据依赖 CMRxRecon25 的 h5 目录结构（`/home/hulabdl/CMRxRecon2025/maxsplitset/...`），需自备数据并改路径。

复现时最容易踩的坑：

1. **路由计数器口径**：`nav.py` 的 `route_cnt` 按 batch 调用累加；论文式 (9) 写的是「路由次数」，读起来像按样本。做复现对比时要统一口径。
2. **缓冲起点**：论文说「第一个 epoch 不缓冲样本」，代码里对应 `buffer_nskip=8000`（按样本计数），`buffer_maxsize=2048`。8 卡 × batch size 不同会让「第一个 epoch」落在不同位置。
3. **掩码实现与官方不同**：`maskgenerator.py` 顶部自带警告；用官方 CMRxRecon25 评测脚本时，掩码分布差异会直接改变 SSIM。
4. **显存口径**：表 2 的「均值+峰值」是训练时的 GPU 显存，与推理显存无关；Moero 推理时只走一条路径，显存应当接近基线〔推断〕。
5. **同步机制只在构造/加载时执行**：`sync_vq_module_share_state()` 在 `__init__` 与 `load_state_dict` 后调用；如果自己改结构或半途替换模块，共享会失效。

> [!WARNING]
> 论文说「MoE 不增加训练显存」，但表 2 的峰值从 1.95 GB 涨到 3.26 GB。作者的解释是「图像生成类训练显存由自动求导图主导，所以只是小幅增加」——这句话对均值成立，对峰值不成立。引用时请把两个数一起引。

## 6. 建议阅读顺序

1. 先看图 3 与 §3.3.1：把「级内的分支」「共享 VQ 提示」「词频路由」三件事分开，否则后面公式会混。
2. 读式 (8)(9)：词频怎么来、路由怎么强制均衡，这两条决定了 MoE 的行为。
3. 跳到表 1 与表 2，先看结论再看解释；作者对负结果的解释比正结果更有信息量。
4. 读 §4.3 最后一段（PyTorch 未使用参数检测、1.5×/2× 迭代数），这是全文最实用的一段工程经验。
5. 最后读 §5 结论与 §1 的动机列表，对照看哪些动机被实验回答、哪些没有。

## 7. 前后关联

- **PromptMR / PromptMR+（文献 17、18）**：本文的骨架与基线，12 级 VarNet + 图像域提示；本文的 VQPrompt 就是把 PromptBlock 换成瓶颈处的 VQ 版本。
- **E2E-VarNet（文献 13）**：整套展开结构的源头，本文没有改数据一致性，只改容量与提示。
- **CineVN（站内 61 号）**：同样面向心脏 cine，但走「小而浅 + 周期 CG」路线，参数量 2.7 M；Moero 走「同深度多专家」，两条路线在「参数效率 vs 训练效率」上正好相反，可对读。
- **CMRxRecon2023 / 2024（站内 62、63 号）**：同一挑战赛系列的早期数据与统计口径，本文用的是 2025 版；比较指标前先确认数据版本。
- **HierAdaptMR（站内 65 号）**：跨中心/跨协议的层次自适应，对应本文「OOD 泛化」那条动机的另一种解法。
- **SDUM（站内 39 号）**：可扩展展开的另一端——把模型规模推到 759 M；Moero 则试条件激活，两者可以对照「参数多」与「参数活」的差别。

## 8. 链接

- [arXiv 摘要页](https://arxiv.org/abs/2512.20330)
- [arXiv HTML 全文](https://arxiv.org/html/2512.20330v1)
- [arXiv PDF](https://arxiv.org/pdf/2512.20330v1)
- [官方代码](https://github.com/5o1/Moero)
- [CC BY 4.0 许可](https://creativecommons.org/licenses/by/4.0/)
- [中英全文精读](/pathology-atlas/learning/moero-story.html)
