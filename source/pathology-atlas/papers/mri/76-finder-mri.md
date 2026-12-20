# 76｜FINDER：零样本 INR 场图细化 + 双域展开网络，联合消除高加速弥散 EPI 的欠采样与几何畸变

**论文**：Namgyu Han, Seong Dae Yun, Chaeeun Lim, Sunghyun Seok, Sunju Kim, Yoonhwan Kim, ..., Tae Hyung Kim, Berkin Bilgic, Jaejin Cho. *FINDER: Zero-Shot Field-Integrated Network for Distortion-free EPI Reconstruction in Diffusion MRI.* arXiv:2603.26117v1（2026-03-27 提交，11 页、4 图；录用与正式出版未核实）。作者单位为 **世宗大学（Sejong University，Jaejin Cho 通信）**、**MGH Martinos 生物医学成像中心 / 哈佛医学院（Berkin Bilgic 组）**、**德国于利希研究中心 INM-4（Seong Dae Yun）** 与 **弘益大学（Tae Hyung Kim）**。

**定位**：针对高加速（$5\times$）弥散 MRI 的反向相位编码（blip-up / blip-down）EPI，不再「先重建再后处理去畸变」，而是用**无需外部训练数据的扫描专属零样本联合优化**，把坐标 MLP（INR）$B_0$ 场图细化模块嵌进双域深度展开重建（虚拟线圈 + 图像域 U-Net + $k$ 空间网络）的物理畸变前向模型中。

**精读核验**：依据 arXiv:2603.26117v1 HTML 全文（29k 字符）通读摘要、§2.2、表 1、图 4 与 §4 讨论（2026-12-18）；并通过 GitHub API 只读核查官方仓库 `jaejin-cho/FINDER-MRI`（`pushed_at=2026-04-03`，GitHub API `license` 字段为 `null`）。**未在本地运行代码**，下文指标与运行时间均为论文自报。

## 原文摘要

> Echo-planar imaging (EPI) remains the cornerstone of diffusion MRI, but it is prone to severe geometric distortions due to its rapid sampling scheme that renders the sequence highly sensitive to B0 field inhomogeneities. While blip-up and blip-down acquisition (BUDA) combined with field-integrated reconstruction mitigates these distortions, high acceleration factors severely degrade initial image reconstructions, consequently introducing substantial errors into the estimated field maps. To address this challenge, we propose FINDER, a zero-shot, scan-specific framework that jointly performs distortion-free EPI reconstruction and B0 field map refinement without requiring external training datasets. FINDER integrates two synergistic modules within a physics-guided optimization framework: (1) a physics-informed implicit neural representation (INR) field estimator that continuously models and refines direction-specific B0 field maps from spatial coordinates, diffusion gradient vectors, and multi-scale features, and (2) a dual-domain unrolled reconstruction network utilizing a virtual coil strategy with simultaneous image-domain and k-space regularization. Evaluated on 5-fold accelerated in vivo multi-direction diffusion MRI data, FINDER outperforms state-of-the-art methods including TOPUP, FD-net, and BUDA-LORAKS across all quantitative metrics, reducing field map RMSE from 19.43 Hz (TOPUP) to 13.57 Hz while achieving superior anatomical fidelity and microstructural FA map estimation.

*来源：arXiv:2603.26117v1 HTML 摘要核对整理（原文行内公式 $B_0$ 按纯文本与规范照录）。*

## 中文摘要

> 回波平面成像（EPI）是弥散 MRI 的基石，但由于其快速采样方案对 $B_0$ 磁场不均匀性高度敏感，极易产生严重几何畸变。虽然反向相位编码采集（BUDA）结合场图集成重建能够缓解畸变，但在高加速倍率下初始重建图像严重退化，进而给估计的场图带来显著误差。为此，我们提出 FINDER：一个无需外部训练集的零样本、扫描专属框架，联合执行无畸变 EPI 重建与 $B_0$ 场图细化。FINDER 在物理引导的优化框架内耦合了两个协同模块：（1）物理引导的隐式神经表示（INR）场图估计器，由空间坐标、弥散梯度向量与多尺度特征连续建模并细化各弥散方向专属的 $B_0$ 场图；（2）采用虚拟线圈策略、兼具图像域与 $k$ 空间同步正则化的双域展开重建网络。在 5 倍加速的 *in vivo* 多方向弥散 MRI 数据上，FINDER 在全部定量指标上优于 TOPUP、FD-net 与 BUDA-LORAKS，将脑区场图 RMSE 从 TOPUP 的 19.43 Hz 降至 13.57 Hz，并实现了更优的解剖保真度与微结构 FA 图估计。

*译文：对应上方英文摘要逐句对译，未增删核心数字。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 弥散 MRI 依赖 EPI，但 EPI 对 $B_0$ 场不均匀性敏感，容易产生严重几何畸变
现有做法 | BUDA 结合场图集成重建可减轻畸变，但高加速下初图混叠会让场图估计误差变大
关键缺口 | 传统流程先把畸变与重建分开处理，场图误差会形成「烂初图→烂场图→烂去畸变」循环
核心矛盾 | 高加速导致初始重建差，而场图细化又依赖可靠初图，两者互相制约
本文切口 | 用扫描专属零样本 INR 场图细化器与双域展开网络联合优化，在重建循环中同步修正 $B_0$ 场图
```

**图意说明**：这条链说明 FINDER 针对的是高加速 EPI 中「场图与重建互相拖累」的死循环，因此不再分步去畸变，而是把场图细化嵌入重建循环联合优化。

### 论文框架图

```pipeline
输入 | 5 倍加速的多方向弥散 EPI blip-up/down 多线圈 k-space
阶段一：场图估计 | 用 INR 以空间坐标、弥散梯度方向与多尺度特征为输入，连续建模并细化各方向专属 $B_0$ 场图
阶段二：双域展开重建 | 通过虚拟线圈与图像域 U-Net、k 空间网络联合正则，执行无畸变 EPI 重建
阶段三：交替优化 | 在场图与重建图像之间反复更新，让物理畸变前向模型与数据一致性共同约束结果
输出 | 无几何畸变的弥散 MRI 图像、细化后的 $B_0$ 场图与微结构 FA 图估计
```

**图意说明**：INR 场图模块与双域重建网络在同一个物理前向模型下交替更新，场图越准、重建越好，反之重建又为场图提供更可靠依据；读图时注意这是联合优化而非串联后处理。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**5 倍加速的弥散 EPI 里，初始 SENSE 满屏混叠导致 TOPUP 算出来的 $B_0$ 场图本身就是错的（19.43 Hz 误差）；FINDER 用扫描专属的零样本交替优化，把连续平滑的 INR 场图细化器和双域展开重建塞进同一个物理畸变前向模型，同步把场图误差压到 13.57 Hz、NRMSE 从 0.2066 压到 0.1311。**

三个核心要点：

1. **打破「烂初图 → 烂场图 → 烂去畸变」死循环**：传统 TOPUP 和自监督 FD-net 依赖高度混叠的初始 blip-up/down SENSE 图来估场图，高加速下误差严重（TOPUP 19.43 Hz、FD-net 31.07 Hz）；FINDER 在重建循环中同步微调 $B_0$ 场图，且以连续可微的 INR 强制场图空间平滑，把脑区场图 RMSE 降到 **13.57 Hz**〔论文图 4〕。
2. **双域展开 + 虚拟线圈（Virtual Coil）+ 方向条件 INR**：INR 输入包含三维空间坐标 $(x,y,z)$、弥散梯度方向 $(g_x, g_y, g_z)$ 与轻量 CNN 编码的初图/TOPUP 特征，能捕捉随弥散方向变化的涡流/场漂移；重建端用虚拟线圈 $\mathcal{V}_C$ 同时施加图像域 U-Net 与 $k$ 空间网络双域正则〔论文 §2.2〕。
3. **零样本扫描专属（无需大训练集）但算力代价高**：完全在单次扫描的多线圈 $k$ 空间上自监督优化，不依赖外部配对全采样 dMRI 训练集；作者也诚实报告了代价——逐行相位调制前向模型显存和算力极重，32 个弥散方向的整卷推理在 **H100 上需约 1 小时**（不过仍快于 CPU 上的 BUDA-LORAKS 4.5 小时）〔论文 §4〕。

**推荐理由**：哈佛/MGH Martinos 中心（Berkin Bilgic，BUDA-EPI 核心发明者）与世宗大学（Jaejin Cho）的延续力作，并开源了代码 `jaejin-cho/FINDER-MRI`。对于关心「**把真实扫描物理瑕疵（$B_0$ 场不均、相位畸变、涡流）写进前向模型而非当纯 2D 欠采样玩**」的研究者，这是极佳范本。

## 2. 问题及研究位置

| 路线 | 代表 | 做法 | 高加速（$5\times$）下的缺口 |
|---|---|---|---|
| 图像域后处理去畸变 | FSL TOPUP、FD-net | 先各自重建 blip-up/down 图，再估计位移/场图做几何矫正 | $5\times$ 下初图严重混叠导致场图误差大（19.4–31.1 Hz），中心脑区噪声放大 |
| 传统场图集成重建 | BUDA-LORAKS | 将固定初始 $B_0$ 场图嵌入低秩 Hankel 前向重建 | 场图固定不更新，CPU 迭代极慢（32 方向约 4.5 h），FA 图仍存噪声 |
| 常规零样本展开 | [41｜ZS-SSL](/pathology-atlas/?domain=mri&paper=41-zs-ssl) | 扫描专属自监督 $k$ 空间划分训练展开网络 | 假设理想傅里叶编码，未联合建模与更新 $B_0$ 畸变场图 |
| **FINDER** | 本文（Sejong + MGH/Harvard） | 零样本扫描专属：方向条件 INR 细化 $B_0$ 场图 + 虚拟线圈双域展开网络联合优化 | 逐行相位调制前向算子计算与显存开销高（H100 全 32 方向推理 ~1 h），交替优化对超参敏感 |

## 3. 核心方法和数据流

核心转换：把「固定初始 $B_0$ 场图的单向重建」升级为「**图像 $x_d$ 与各弥散方向专属场图 $\Delta B_{0,d}$ 在物理畸变前向模型下的零样本联合优化**」，并用 INR 隐式保证场图平滑、用双域正则同时压制图像混叠与 $k$ 空间缺口。

对第 $d$ 个弥散方向，双域深度展开正则项由图像域 U-Net（$\mathcal{N}_{\text{i}}$）和 $k$ 空间网络（$\mathcal{N}_{\text{k}}$）通过虚拟线圈策略 $\mathcal{V}_C$ 协同约束：

$$\mathcal{R}_{\text{DL}}(x_d;\hat{\phi}) = \lambda_{\text{i}}\big\|x_d - \mathcal{V}_C^H \mathcal{N}_{\text{i}}(\mathcal{V}_C x_d)\big\|_2^2 + \lambda_{\text{k}}\big\|\mathcal{F}x_d - \mathcal{N}_{\text{k}}(\mathcal{F}x_d)\big\|_2^2$$

其中虚拟线圈 $\mathcal{V}_C$ 把复数共轭对称信息显式引入通道以增强相位与低频约束，$\mathcal{N}_{\text{i}}$ 去除空间变化噪声与残余混叠，$\mathcal{N}_{\text{k}}$ 补全缺失频域成分；而外层的 $B_0$ 场图由输入 $(x,y,z)$ 与弥散梯度向量 $(g_x,g_y,g_z)$ 的多尺度傅里叶特征 5 层 MLP（INR）动态更新。

```pipeline
初始场与初图 | 对 $5\times$ 欠采样 blip-up / blip-down EPI 跑初始 SENSE 重建，并用 TOPUP 估计粗糙初始 $B_0$ 场图
INR 场图细化 | 轻量 CNN 提取初图与初始场潜特征，与多尺度傅里叶编码的 $(x,y,z)$ 和弥散方向 $(g_x,g_y,g_z)$ 拼入 5 层 MLP，输出方向专属平滑场图
物理畸变前向算子 | 把当前细化后的 $B_0$ 场图以逐行相位调制嵌入 EPI 编码算子，保证 blip-up 与 blip-down 在物理上统一对齐
双域展开重建 | 结合虚拟线圈 $\mathcal{V}_C$、图像域 U-Net $\mathcal{N}_{\text{i}}$ 与 $k$ 空间网络 $\mathcal{N}_{\text{k}}$ 交替展开去伪影与数据一致
交替零样本优化 | 无需外部训练集，仅靠单次扫描的自监督 $k$ 空间一致性交替更新展开权重与 INR 场图，最终输出无畸变 DWI 与 FA 图
```

> [!TIP]
> 为什么要把弥散梯度向量 $(g_x, g_y, g_z)$ 也喂进 INR？因为弥散 MRI 不同扩散方向施加强扩散敏感梯度时会诱发**方向相关的涡流（eddy current）磁场**；把梯度方向作为 INR 条件，就能用一个连续网络同时吸收静态 $B_0$ 不均匀与方向性涡流畸变。

> [!WARNING]
> **极高的计算瓶颈**：论文 §4 非常坦诚——逐行相位调制的物理前向算子显存与计算成本极大，处理全 3D 体积 × 32 个弥散方向时，每 epoch 训练需约 **2 天**，全卷推理在 **NVIDIA H100 上需约 1 小时**；且双网络交替优化对损失权重和学习率调度较敏感。

## 4. 论文证据与实验范围

**定量主结果（表 1，5× 加速 *in vivo* 32 方向弥散 MRI 全切片与全方向平均）**：

| 指标 | TOPUP | FD-net | BUDA-LORAKS | **FINDER** |
|---|---:|---:|---:|---:|
| NRMSE $\downarrow$ | 0.3426 | 0.3471 | 0.2066 | **0.1311** |
| LCC $\uparrow$ | 0.9520 | 0.9410 | 0.9778 | **0.9904** |
| SSIM $\uparrow$ | 0.6037 | 0.5579 | 0.7949 | **0.8451** |
| HFEN $\downarrow$ | 0.5334 | 0.6305 | 0.3702 | **0.2669** |
| LPIPS $\downarrow$ | 0.2934 | 0.3485 | 0.1646 | **0.0925** |

- **脑区 $B_0$ 场图 RMSE（图 4）**：TOPUP $19.43\text{ Hz}$、FD-net $31.07\text{ Hz}$、**FINDER $13.57\text{ Hz}$**。
- **微结构保真度（图 3）**：在 32 方向平均 DWI 与 FA（各向异性分数）图上，TOPUP 和 FD-net 中心脑区噪声严重放大，BUDA-LORAKS 仍有明显中心噪声，FINDER 的 FA 图与真值一致性最佳。

## 5. 复现与审计重点

1. **官方仓库核查（2026-12-18）**：`https://github.com/jaejin-cho/FINDER-MRI`（`pushed_at=2026-04-03`，GitHub API `license` 字段为 `null`）。
2. **复现成本预警**：单次 32 方向全卷零样本优化需要 H100 级大显存和数小时级耗时；本地测试建议先截取单层（single slice）+ 少量弥散方向（如 $b=0$ + 6 方向）验证前向算子与 INR 场图收敛，再考虑加速方案（如论文展望中提到的图像域位移 + 雅可比调制或元学习初始化）。
3. **评测范围**：目前仅在单组 5× 加速 *in vivo* 32 方向脑部 dMRI 数据上展示，多中心、多场强（如 7T 更剧烈 $B_0$ 畸变）及病灶案例尚待补充。

## 6. 建议阅读顺序

1. 读摘要与 §2.2（图 1），理清「INR 场图估计器」与「虚拟线圈双域展开网络」怎样耦合进同一前向模型。
2. 对照表 1 与图 4，重点看场图 RMSE 改善（19.43 → 13.57 Hz）如何直接拉动 NRMSE 与 FA 图质量。
3. 务必读 §4（Discussion），作者对显存、训练时间、交替优化敏感性与未来提速方向的剖析非常实在。

## 7. 前后关联

- **零样本与神经场谱系**：与 [41｜ZS-SSL](/pathology-atlas/?domain=mri&paper=41-zs-ssl)（扫描专属自监督展开）和 [71｜NFRECON](/pathology-atlas/?domain=mri&paper=71-nfrecon)（神经场连续建模）同源，FINDER 把 INR 专用于建模连续平滑的 $B_0$ 物理场图。
- **上下游闭环**：FINDER 解决弥散 MRI **采集/重建端**的高加速与几何畸变问题，其输出的干净 DWI 恰好对接下游的 [38｜dMRI-Agent](/pathology-atlas/?domain=medical-agent&paper=38-dmri-agent) 白质微结构与连接组自动化流水线。

## 8. 链接

- [arXiv 论文](https://arxiv.org/abs/2603.26117)
- [arXiv HTML 全文](https://arxiv.org/html/2603.26117v1)
- [官方代码（FINDER-MRI）](https://github.com/jaejin-cho/FINDER-MRI)
