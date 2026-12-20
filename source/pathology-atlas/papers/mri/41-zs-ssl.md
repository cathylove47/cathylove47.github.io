# 41｜ZS-SSL：把一次扫描的 k 空间切成三份，自监督 + 自验证地现场训练展开网络

**论文**：Zero-Shot Self-Supervised Learning for MRI Reconstruction，Burhaneddin Yaman, Seyed Amir Hossein Hosseini, Mehmet Akçakaya（明尼苏达大学 ECE 系 / CMRR），ICLR 2022（OpenReview id 085y6YPaYjP）；arXiv:2102.07737（2021-02 首版，v4 为 2023-11-29）
**定位**：测试时适应（病人级训练）的"协议型"奠基工作——不提新网络，而是给出"单次欠采样扫描如何不靠任何外部数据、也不靠人工早停地训练展开网络"的划分与停止规则，并给出与预训练模型结合（ZS-SSL-TL）的迁移版本
**精读核验**：2026-12-02 依据 arXiv:2102.07737v4 全文（§1–5、附录 A，Figure 1–6、Table 1、Table 3；Table 2 仅得到图注与"约 8 倍"结论，柱状图具体秒数未能从文本提取）逐节读过；官方仓库 `byaman14/ZS-SSL`（TensorFlow）经 GitHub 页面核对文件列表与 README；**只读未复现、未运行代码**。

## 原文摘要

> Deep learning (DL) has emerged as a powerful tool for accelerated MRI reconstruction, but often necessitates a database of fully-sampled measurements for training. Recent self-supervised and unsupervised learning approaches enable training without fully-sampled data. However, a database of undersampled measurements may not be available in many scenarios, especially for scans involving contrast or translational acquisitions in development. Moreover, recent studies show that database-trained models may not generalize well when the unseen measurements differ in terms of sampling pattern, acceleration rate, SNR, image contrast, and anatomy. Such challenges necessitate a new methodology to enable subject-specific DL MRI reconstruction without external training datasets, since it is clinically imperative to provide high-quality reconstructions that can be used to identify lesions/disease for *every individual*. In this work, we propose a zero-shot self-supervised learning approach to perform subject-specific accelerated DL MRI reconstruction to tackle these issues. The proposed approach partitions the available measurements from a single scan into three disjoint sets. Two of these sets are used to enforce data consistency and define loss during training for self-supervision, while the last set serves to self-validate, establishing an early stopping criterion. In the presence of models pre-trained on a database with different image characteristics, we show that the proposed approach can be combined with transfer learning for faster convergence time and reduced computational complexity. The code is available at https://github.com/byaman14/ZS-SSL.

*来源：arXiv:2102.07737v4 摘要（与 ICLR 2022 正式版一致）。*

## 中文摘要

> 深度学习已成为加速 MRI 重建的有力工具，但通常需要全采样测量数据库来训练。近期的自监督与无监督方法可在没有全采样数据的情况下训练。然而，许多场景下连欠采样数据库也未必可得，尤其是正在开发中的对比度或转化型采集。此外，近期研究表明，数据库训练的模型在未见测量与训练数据在采样模式、加速倍数、信噪比、图像对比度和解剖部位上不同时，泛化不佳。这些挑战要求一种无需外部训练数据集的、针对单个受试者的深度学习 MRI 重建新方法，因为临床上必须为每一个个体提供可用于识别病灶/疾病的高质量重建。本文提出零样本自监督学习方法，进行受试者特异的加速 DL MRI 重建。该方法把一次扫描中已采到的测量划分成三个互不相交的集合：其中两个分别用于训练时的数据一致性与损失定义（自监督），最后一个用于自验证并确定早停准则。当存在在不同图像特性数据库上预训练的模型时，该方法可与迁移学习结合，加快收敛并降低计算量。代码已公开。

*译文：逐句对应上方摘要，未增删；"physics-guided DL / PG-DLR"在正文里就是展开网络，本页统一称展开网络。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 深度学习加速 MRI 重建强依赖全采样数据库，数据库模型跨条件泛化也常变差
现有做法 | 自监督方法免除全采样真值但仍需欠采样数据库；单图方法缺少原则性停止判据
关键缺口 | 新对比度或开发中的采集连欠采样数据库也不可得，尚无单受试者训练方案
核心矛盾 | 单样本可训练参数多易过拟合，需要不依赖真值的验证规则决定何时停止
本文切口 | 把单次扫描的 k 空间分成三份，用留出验证集实现零样本自监督训练与早停
```

**图意说明**：这条链从数据库依赖与跨条件泛化问题出发，指出单样本训练缺少早停判据，从而引出用第三份 k 空间做验证的核心设计。

### 论文框架图

```pipeline
输入数据 | 单次欠采样多线圈 MRI 扫描的 k 空间测量点与线圈敏感度
三分划分 | 将已采点划分为数据一致性集合 Θ、损失集合 Λ 与验证集合 Γ
多次重划分 | 固定验证集 Γ，对剩余点做 K 次随机二分，形成多个自监督样本对
单样本训练 | 用 Θ 做数据一致性前向、在 Λ 上算损失，从零或预训练权重更新展开网络
验证与停止 | 在 Γ 上计算验证损失，观察 L 曲线拐点并保存对应模型参数
输出结果 | 用全部已采点做数据一致性，输出该受试者的最终 MRI 重建
```

**图意说明**：流程的关键是把「输入点、损失点、验证点」分开：训练只接触前两份，停止由 Γ 上的验证损失决定，最终推理再把全部测量放回数据一致性。

## 1. 三分钟摘要与推荐理由

一句话：**把这一次扫描采到的 k 空间点 Ω 拆成三份——Θ 进网络的数据一致性（DC）层，Λ 只用来算损失，Γ 只用来算验证损失——在这一个样本上从零（或从预训练权重）训练展开网络，验证损失一抬头就停，最后用全部 Ω 做 DC 输出重建。**

要点：

1. **三分划分**（式 7）：Ω = Θ ⊔ Λ ⊔ Γ。此前的自监督（SSDU，式 6）只有 Θ/Λ 两份，用在单样本上会过拟合、必须手工早停。多出的 Γ 让"早停"第一次有了原则性的、不依赖真值的判据。
2. **多次重划分**：Γ 固定，Ω\Γ 被随机切 K 次（式 8）得到 (Θk, Λk) 对，把单个样本变成 K 个自监督样本。图 2a 显示 K=1 时验证损失无拐点，K>1 时呈 L 型曲线，拐点即停止点；正文取 K=10，并称 K=25/50/100 表现相近。
3. **参数多于数据也能训**：展开网络 592,129 个参数（§4.2），多于单层切片的采样点数；作者把这点当成关键发现——靠自验证停下来，不靠小网络。
4. **迁移版 ZS-SSL-TL**：用别的数据库预训练的权重初始化再做 ZS-SSL。Table 2 图注称收敛时间比 ZS-SSL 快约 8 倍；Table 3 显示不管预训练来自什么域，最终都被"拉回"到这个病人上。

推荐理由：这是"病人级、测试时训练"路线最干净的起点：训练目标、停止规则、与预训练的接口都定义清楚，后续的 MetaCS、AdaptNet、D2SA 都可以当作对它某个环节的改进（见 §7）。需要警惕：全部结果是 fastMRI 回顾性欠采样、多线圈 2D 单切片、30 张测试切片，且主文只报 PSNR/SSIM。

## 2. 问题及研究位置

问题：数据库训练的重建网络在采样模式、加速倍数、SNR、对比度、解剖部位变化时泛化变差（§1 引 Knoll 2019、Muckley 2021 fastMRI 迁移赛道）；而一些应用（动态、新对比度、开发中的序列）根本凑不出数据库。要求"为每一个个体"给出可诊断的重建。

位置（均为本文自述的对照关系）：

- **监督展开网络**（VarNet/MoDL 一族）：需要全采样数据库；本文作为上界/泛化失败的对照。
- **SSDU**（Yaman et al., MRM 2020，站内 [12 号 MC-SSDU](12-mc-ssdu.md) 是其延伸）：自监督但要欠采样数据库；本文把它的掩码思想搬到单样本，并加上验证集。
- **DIP 型单图方法**（Ulyanov 2018；Senouf 2019；Jafari 2021 的重建版，即本文的 DIP-Recon）：全部测量同时用于 DC 与损失（式 10），没有停止判据，只能人工选早停（附录 Figure 8 选 50 epoch）。
- **Hosseini et al. 2020a（EMBC）**：同组更早的"扫描特异微调"，只有两份划分，无验证集。
- **CG-SENSE**：临床并行成像基线。
- 站内关系：[02 号 DC-CNN](02-dc-cnn.md)、[03 号 MoDL](03-modl.md) 是被用作骨架的那类展开网络。

## 3. 核心方法和数据流

```text
前向：y_Ω = E_Ω x + n，E_Ω = [P_Ω F C_i]_{i=1..nc}（多线圈，CSM 来自中心 24×24 ACS 的 ESPIRiT）
网络：展开 10 次迭代；正则单元 = ResNet（输入/输出卷积 + 15 个残差块，
      3×3 核、64 通道、实虚部拼成 2 通道），DC 单元 = 共轭梯度（CG）；
      参数在各次迭代间共享，共 592,129 个参数

单个样本的训练（离线无数据库）
  1. 固定验证集 Γ ⊂ Ω：|Γ|/|Ω| = 0.2，均匀随机
  2. 在 Ω\Γ 上重复 K=10 次随机二分：Λk 占 Ω\Γ 的 ρ = 0.4，Θk = (Ω\Γ)\Λk
  3. 每个 epoch、对每个 k：
        x̂ = f(y_Θk, E_Θk; θ)          # Θk 进 DC
        loss = L(y_Λk, E_Λk x̂)        # 归一化 ℓ1-ℓ2，k 空间里算
     Adam，lr = 5e-4，batch size 1
  4. 每个 epoch 末算验证损失（式 9）：
        x̂ = f(y_{Ω\Γ}, E_{Ω\Γ}; θ(l))；L(y_Γ, E_Γ x̂)
     验证损失出现上升趋势（L 曲线拐点）→ 停在 epoch L
  5. 推理：f(y_Ω, E_Ω; θ(L))，全部已采点进入 DC

ZS-SSL-TL：步骤 3 之前 θ ← 在别的数据库上监督训练好的权重，其余不变
```

设计要点：

- **验证在 k 空间里做**：Γ 是已采到的点，没有真值图像也能算；验证时让网络只看 Ω\Γ，才是对"没见过的 k 空间点"的泛化测量。
- **验证和推理用的输入不同**：验证用 Ω\Γ，推理用全 Ω（式 9 后一段）。这点与"最后多喂 20% 的数据"相关，仓库 README 的 `--stop_training` 参数是"连续多少个 epoch 验证损失不降就停"，并保存最低验证误差对应的模型。
- **和 DIP 的区别**：DIP-Recon 用全部点既做输入也做目标，网络可以直接复制输入；ZS-SSL 的损失在被留出的 Λk 上，不能被恒等映射满足。

## 4. 论文证据与实验范围

数据：fastMRI 膝（Cor-PD、Cor-PDFS，15 线圈）与脑（Ax-FLAIR、Ax-T2，16 线圈），回顾性欠采样，保留 24 条 ACS 线；均匀掩码 R=4 为主（相干混叠更难），随机掩码放附录。监督/SSDU 基线用 300 张切片训练（膝来自 15 人、脑来自 30 人）。测试 30 张切片（Table 1 / 3 标题）。

- **同分布对照（Table 1，均匀 R=4）**：Cor-PD PSNR/SSIM——监督 39.966/0.952，SSDU 39.545/0.949，ZS-SSL 39.550/0.948，ZS-SSL-TL 40.102/0.951，DIP-Recon 32.668/0.793，CG-SENSE 34.521/0.862。Ax-FLAIR——监督 37.375/0.934，ZS-SSL 36.861/0.935，ZS-SSL-TL 37.250/0.937，DIP-Recon 30.637/0.799。结论：零样本版本约与监督持平，ZS-SSL-TL 在 Cor-PD 的 PSNR 略高（+0.14 dB）；纯 ZS-SSL 在 FLAIR 上比监督低约 0.5 dB。无标准差，也未做显著性检验（本页判断：差异量级下应谨慎说"持平"）。
- **K 与早停（Figure 2a）**：单个膝切片上的损失曲线，仅为定性展示，没有跨切片的停止点分布统计。
- **TL 提速（Figure 2b、Table 2）**：ZS-SSL-TL 的收敛时间约为 ZS-SSL 的 1/8（K=10，4×V100 机器）；Table 2 的具体秒数本页未读到，只能引用图注。CG-SENSE 与 DIP 方法更快但质量差。作者承认单样本训练的耗时需要"次日读片"之类的工作流来容忍。
- **跨条件泛化（Table 3，PSNR/SSIM：监督 vs DIP-Recon-TL vs ZS-SSL-TL）**：
  - 条纹伪影（Fig. 4，Cor-PDFS）：36.365 / 26.924 / 36.121，监督指标略优，但作者指出条纹伪影与指标不相关、靠读片发现——这一点仅有定性图支撑。
  - 换掩码（Fig. 5a，随机→均匀）：39.167 / 34.093 / 40.088。
  - 换加速（Fig. 5b，R4→R6）：38.262 / 32.658 / 38.301。
  - 换对比度（Fig. 6a，Cor-PDFS→Cor-PD）：37.566 / 34.855 / 39.855。
  - 换解剖（Fig. 6b，脑→膝）：37.494 / 35.458 / 40.407；（Fig. 12a，脑对比度）35.578 / 32.655 / 38.767；（Fig. 12b，膝→脑）36.242 / 30.849 / 37.134。
  - 附录脚注：域外迁移有时指标略高于域内迁移，但域内迁移通常少约 2 倍迭代就收敛。
- **ZS-SSL 纯版没有出现在 Table 3**：作者只在迁移实验里用 ZS-SSL-TL，理由是纯 ZS-SSL 没有域先验，天然不受域偏移影响（§4.5）。这意味着"换掩码/换加速时纯 ZS-SSL 与监督的差距"在正文里没有直接给数。

范围限制：仅 fastMRI 膝/脑、回顾性欠采样、2D 切片；仅一种展开网络（共享参数 ResNet+CG）；未报告临床读片评估、不同噪声水平、真实前瞻性加速扫描；未与同期其他测试时方法（如 Darestani 的 TTT）对比。

## 5. 复现与审计重点

官方仓库 `byaman14/ZS-SSL`（TensorFlow，README 另链 PyTorch 版 `byaman14/ZS-SSL-PyTorch`）：

- **代码**：`zs_ssl_train.py`（训练）、`zs_ssl_test.ipynb`（测试）、`UnrollNet.py` / `models/networks.py`（展开网络与 ResNet）、`data_consistency.py`（CG-DC）、`parser_ops.py`（展开块数、划分比例、早停参数）、`environment.yml`。
- **预训练权重**：仓库自带 `pretrained_models/Supervised_Rate4_10K_15RB_100E_5e4_Uniform/`（TF checkpoint），可直接作 TL 初始化；要求架构一致。
- **README 明确的实现细节**：训练掩码在 k 空间"无信号的外圈"应置 1 以保持一致（沿用 SSDU 仓库做法）；`--stop_training` 为连续无改善的 epoch 数，设为总 epoch 数即关闭早停。
- **许可**：README 声明 © 明尼苏达大学、含美国专利申请，**仅授权非营利机构与美国政府机构做教育与研究用途**，不可出售/再分发——引用代码或权重前要核对。
- **未发布内容**：本页浏览的仓库文件清单里没有 fastMRI 预处理脚本与 Table 1/3 的批量评测脚本；论文用的 30 张测试切片的挑选规则、DIP-Recon 的实现也未见（本页判断：复现表格需自行补）。

审计清单（本页判断）：
1. 验证集 Γ 的 20% 在推理时回到 DC——需核对最终重建是否确实用 Ω 而不是 Ω\Γ，这是 PSNR 的来源之一。
2. 停止点是由最低验证损失还是"L 曲线拐点"决定的：正文说拐点，代码 README 说"保存最低验证误差的模型"，两者不完全相同。
3. Table 3 的基线来自监督模型"没有适应"，而 ZS-SSL-TL 有额外的单样本优化；公平对比要把计算量（秒/切片）一起报。
4. 数字没有方差，30 张切片上差 0.1–0.5 dB 不宜解读。

## 6. 建议阅读顺序

摘要 → §3 + Figure 1（三分划分的图示） → 式 (7)(8)(9)（划分与验证损失） → Figure 2（K 与 L 曲线、TL 收敛） → §4.2/4.4（网络与超参，比例 0.2 / 0.4） → Table 1 → Figure 4–6 + Table 3 → 附录 Table 2 图注（时间） → 仓库 `parser_ops.py`。

## 7. 前后关联

本组 5 篇的读法：**Darestani ICML 2022 TTT → ZS-SSL ICLR 2022 → MetaCS CVPR 2023 → AdaptNet ECCV 2024 → D2SA NeurIPS 2025**，主线是"测试时到底适应什么、怎么适应、适应多少"。

- **Darestani（ICML 2022，测试时训练）**：同期、同一问题域的前一篇（本文 §2 引用的是其 ICML 2021 鲁棒性基准）；二者的精确差别以 40 号笔记为准。本文自己的贡献是把"何时停"变成了协议的一部分。
- **ZS-SSL（本文）**：给出三分划分与 k 空间验证早停，并把"适应什么"定为整套展开网络参数（59 万参数全放开）。
- **MetaCS（CVPR 2023）**：从"每次从随机/预训练初始化做数百步"出发，把初始点用元学习预先优化，本页判断：它针对的是本文每次从头/从预训练起步的耗时问题。
- **AdaptNet（ECCV 2024）**：改"适应多少"，只调少量参数/模块，本页判断：它针对的是本文全参数放开的开销与稳定性。
- **D2SA（NeurIPS 2025）**：本组最新一篇；具体机制以 44 号笔记为准。

后三篇的描述为本页对任务分工的归纳，未在本页核对原文，以各自笔记为准。

对你的研究构思（为测试时适应设计的展开网络、少参数、病人级适应、安全回退）的启发——均为本页判断：

- **展开网络本身该为 TTA 设计**：本文用共享参数的 10 次展开 + CG-DC，59 万参数已经多于单片测量数；可以对照站内 [39 号 SDUM](39-sdum.md)，问"哪些参数应在测试时开放"，而不是全放开。
- **少参数适应**：本文没有做参数子集的消融（只有"全部"与"预训练初始化"两种），这是留给 AdaptNet 一类的空间。
- **病人级适应**：Γ 验证集是天然的病人内、无真值的质量信号，可以复用做模块选择、学习率选择，而不只是早停。
- **安全回退**：本文的 L 曲线拐点能防止过拟合，但没有"适应后反而比预训练差就回退"的机制；Table 3 的 Cor-PDFS 条纹案例里 ZS-SSL-TL 略低于监督（36.121 vs 36.365），说明回退判据值得单独设计，可用 Γ 上的验证损失比较"适应前 vs 适应后"作为最简版本。
- 与 [37 号通用先验](37-general-prior.md)：那里是生成式先验在 OOD 上"小而通用"，本文是判别式展开网络在 OOD 上"现场训练"，两者都在回答"域偏移时不依赖大模型怎么办"。

## 8. 链接

- [arXiv:2102.07737](https://arxiv.org/abs/2102.07737)
- [ICLR 2022 / OpenReview](https://openreview.net/forum?id=085y6YPaYjP)
- [官方代码 byaman14/ZS-SSL（TensorFlow）](https://github.com/byaman14/ZS-SSL)
- [PyTorch 版 byaman14/ZS-SSL-PyTorch](https://github.com/byaman14/ZS-SSL-PyTorch)
- [SSDU 仓库 byaman14/SSDU](https://github.com/byaman14/SSDU)
