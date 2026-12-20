# 50｜dDiMo：域条件与时序引导的笛卡尔/非笛卡尔动态并行 MRI 扩散重建

**论文**：Domain-Conditioned and Temporal-Guided Diffusion Modeling for Accelerated Dynamic MRI Reconstruction，Liping Zhang, Iris Yuwen Zhou, Sydney B. Montesi, Li Feng, Fang Liu，NMR in Biomedicine, 2026-03-24（DOI 10.1002/nbm.70256，PMID 41874200，PMC13197192，arXiv:2501.09305）
**定位**：动态多线圈并行 MRI 扩散重建、时空（$x\text{-}t$）与频域-时序（$k\text{-}t$）联合引导、非线性共轭梯度（NCG）平滑数据一致性、同时覆盖笛卡尔心脏 Cine 与黄金角径向自由呼吸肺部 DCE
**精读核验**：2026-12-02 依据 *NMR in Biomedicine* 2026 逐字原文摘要（OpenAlex / PubMed PMID 41874200 核验）、论文公开方法与评测摘要（SAX/LAX $4\times/8\times/10\times$ 对比 Zero-Filled / L+S / DiMo / CRNN 与 Wilcoxon 检验 $p<0.05$）及官方仓库 `I3Tlab/dDiMo` 脚本结构（`ddimo_cmr.sh`、`ddimo_dce.sh`、`default_setting`）核查撰写；**只读未复现、未下载权重或运行脚本，逐倍率具体中位 PSNR/SSIM 数值待对照 PMC 全文原表补录**。

## 原文摘要

> This study introduces a domain-conditioned and temporally guided diffusion framework for accelerated dynamic MRI reconstruction, in which the reverse diffusion process is explicitly guided to model spatiotemporal structure in time-resolved data. The framework integrates temporal information from time-resolved dimensions, allowing for the concurrent capture of intraframe spatial features and interframe temporal dynamics in diffusion modeling. Meanwhile, it employs additional spatiotemporal and self-consistent frequency-temporal priors to guide the diffusion process, ensuring precise temporal alignment and enhancing fine image detail recovery. To facilitate a smooth diffusion process, the nonlinear conjugate gradient algorithm is utilized during the reverse diffusion steps. The proposed model was tested on two types of MRI data: Cartesian-acquired multicoil cardiac MRI and golden-angle-radial-acquired multicoil free-breathing lung MRI, across various undersampling rates. It achieved high-quality reconstructions, demonstrating improved temporal alignment and structural recovery compared with other competitive reconstruction methods, both qualitatively and quantitatively. This diffusion framework exhibited robust performance in handling both Cartesian and non-Cartesian acquisitions, effectively reconstructing dynamic datasets in cardiac and lung MRI under different imaging conditions.

*来源：NMR in Biomedicine 2026（DOI 10.1002/nbm.70256，OpenAlex / PubMed PMID 41874200 逐字原文）。*

## 中文摘要

> 本研究提出一种面向加速动态 MRI 重建的域条件与时序引导扩散框架，在反向扩散过程中显式引导模型刻画时间分辨数据的时空结构。该框架整合来自时间分辨维度的时序信息，使扩散建模能够同步捕获帧内空间特征与帧间时间动态。同时，引入额外的时空先验与自洽的频域-时序先验引导扩散过程，确保精确的时间对齐并增强精细图像细节恢复。为保证反向扩散过程平滑稳定，在反向扩散步中采用非线性共轭梯度（NCG）算法。所提模型在两类 MRI 数据上进行了跨多欠采样倍率的测试：笛卡尔采集的多线圈心脏 MRI，以及黄金角径向采集的多线圈自由呼吸肺部 MRI。该框架在定性与定量指标上均取得了优于其他竞争重建方法的高质量重建效果，展现出更优的时间对齐与结构恢复能力，在笛卡尔与非笛卡尔采集以及不同成像条件下的心脏与肺部动态数据集上均表现出稳健性能。

*译文：逐句对译上方原文摘要，未增删压缩。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 动态 MRI 需要高加速采集，低秩稀疏与展开网络已有广泛应用
现有做法 | 静态扩散先验逐帧处理，缺乏帧间时间耦合
关键缺口 | 高倍率下动态边界易漂移，非笛卡尔径向轨迹难做硬投影
核心矛盾 | 时空细节恢复要求帧间对齐，同时要兼容笛卡尔与径向测量算子
本文切口 | 用域条件与时序引导扩散，配非线性共轭梯度平滑数据一致性
```

**图意说明**：这条链说明 dDiMo 为何同时引入时序引导与 NCG：动态重建既要抑制帧间抖动，也要适配非笛卡尔轨迹。

### 论文框架图

```pipeline
输入数据 | 动态多线圈欠采样 k 空间与采样轨迹
域条件编码 | 结合域条件与相邻帧信息编码帧内空间和帧间时序
扩散去噪 | 条件扩散网络生成当前动态序列的先验估计
先验引导 | 用 $x\text{-}t$ 时空与自洽 $k\text{-}t$ 频时先验修正帧间错位
数据一致性 | NCG 求解含多线圈 FFT 或 NUFFT 算子的子问题
输出结果 | 时间对齐的动态 MRI 重建序列
```

**图意说明**：反向扩散每一步先去噪，再受时空与频时先验引导，最后由 NCG 精确贴合测量，逐步得到时间一致的动态序列。

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话核心直觉：**把静态 2D 扩散直接套在心脏或自由呼吸肺部动态 MRI 上，最大的问题是帧间时间抖动和非笛卡尔轨迹（如黄金角径向）下硬投影失效；dDiMo 在反向扩散里同时挂上“相邻帧 $x\text{-}t$ 时空引导 + 自洽 $k\text{-}t$ 频时先验 + 非线性共轭梯度（NCG）数据一致性”，一套框架同时打通笛卡尔多线圈心脏与非笛卡尔自由呼吸肺部动态重建。**

核心贡献拆解为三点：

1. **显式时空（$x\text{-}t$）与频域-时序（$k\text{-}t$）双引导**：反向采样不再孤立看待每一帧，而是把相邻时间帧的动态上下文和频域-时序自洽先验注入条件与引导项，在抑制时间闪烁的同时保住快速运动边界。
2. **用 NCG 替代简单硬投影**：在黄金角径向（golden-angle radial）等非笛卡尔多线圈采集中，无法像笛卡尔网格那样直接覆盖已知 $k$-space 像素；dDiMo 在反向步中嵌入非线性共轭梯度（NCG）迭代求解广义测量一致性与正则子问题，使采样轨迹平滑收敛。
3. **临床场景扎实**：不同于多数只测 fastMRI 静态脑/膝的扩散论文，本文直接验证了**多线圈心脏 Cine（SAX/LAX）**与**自由呼吸黄金角径向肺部 DCE** 两类高难度真实动态采集协议。

推荐理由：它来自放射影像物理背景扎实的团队（Li Feng、Fang Liu 等长期深耕动态径向 MRI 与并行成像），官方仓库 `I3Tlab/dDiMo` 直接给出了 CMR 与非笛卡尔肺部 DCE 两套完整启动脚本，非常适合作为动态 MRI 扩散重建的工程参照。

## 2. 问题及研究位置

动态 MRI 重建（2D+t）的物理前向模型可写为 $y_t = \mathcal{A}_t x_t + \varepsilon_t$，其中对于黄金角径向采集，算子 $\mathcal{A}_t = \mathcal{F}_{\text{NUFFT},t}\,\mathcal{S}$ 涉及非均匀傅里叶变换（NUFFT）与多线圈灵敏度 $\mathcal{S}$：

| 动态 MRI 重建路线 | 代表方法 | 核心优势 | 常见短板 |
| :--- | :--- | :--- | :--- |
| 传统低秩 + 稀疏 | L+S / XD-GRASP | 无需训练、原生支持径向轨迹 | 高加速倍率（$8\times\sim 10\times$）下时间模糊与残余条纹明显 |
| 监督动态展开网络 | CRNN / [PromptMR](09-promptmr.md) | 推理快、同域精度高 | 高度绑定训练采集轨迹与加速倍率，非笛卡尔跨域成本高 |
| 静态/分段扩散先验 | DiMo / [PDDR](25-pddr.md) | 跨轨迹灵活、细节锐利 | 需专门设计帧间耦合，否则高倍率下动态边界易漂移或耗时过长 |
| **dDiMo（本文）** | **域条件 + $x\text{-}t$ / $k\text{-}t$ 引导扩散 + NCG** | **统一支持笛卡尔与黄金角径向、时间对齐稳健** | 反向扩散内嵌 NCG 带来较高推理延迟，尚非实时级 |

## 3. 核心方法和数据流

核心转换：**把高维 2D+t 动态非笛卡尔重建拆解为“条件扩散先验恢复帧内精细解剖 + 显式 $x\text{-}t / k\text{-}t$ 时序先验对齐帧间动态 + NCG 平滑求解多线圈笛卡尔/NUFFT 测量一致性”的交替反向迭代**。

```pipeline
域条件与时序上下文编码 | 在反向扩散步 $t$ 中引入域条件及相邻时间帧信息，同步捕获帧内空间纹理与帧间动态演化
反向扩散去噪更新 | 由条件得分/扩散网络生成当前动态序列的先验估计，抑制欠采样混叠与径向条纹伪影
时空与频时先验引导 | 结合时空（$x\text{-}t$）约束与自洽频域-时序（$k\text{-}t$）先验修正帧间错位，锐化动态组织边界
NCG 数据一致性精修 | 在反向步内调用非线性共轭梯度（NCG）平滑求解含多线圈测量算子 $\mathcal{A}$（笛卡尔 FFT 或径向 NUFFT）的数据一致性子问题
```

在反向步的数据一致性与时空引导更新中，NCG 所处理的子问题可抽象表示为：

$$
\hat{x} = \arg\min_{x}\;\frac{1}{2}\|\mathcal{A}x - y\|_2^2 + \lambda_{\text{prior}}\,\|x - x_{\text{diff}}\|_2^2 + \lambda_{xt}\,\mathcal{R}_{x\text{-}t, k\text{-}t}(x)
$$

白话解释：第一项拉紧物理测量（笛卡尔多线圈或径向 NUFFT 采集到的原始 $k$-space $y$），第二项锚定扩散网络给出的干净先验估计 $x_{\text{diff}}$，第三项由时空与频时先验 $\mathcal{R}_{x\text{-}t, k\text{-}t}$ 锁住帧间运动连续性；用 NCG 求解能同时兼容笛卡尔与非笛卡尔算子且避免硬投影带来的步间振荡。

> [!NOTE]
> 上式为对摘要与方法综述中“扩散先验 + 时空/频时引导 + NCG 求解”机制的结构化形式化；具体正则项权重、迭代步数与 $k\text{-}t$ 算子展开式请以 `PMC13197192` / `arXiv:2501.09305` 原文及 `I3Tlab/dDiMo` 源码为准。

## 4. 论文证据与实验范围

- **评测数据集与协议（已核验原文摘要与公开综述）**：
  1. **笛卡尔多线圈心脏 Cine MRI**：涵盖短轴（SAX）与长轴（LAX）切面，评估 $4\times$、$8\times$、$10\times$ 等多档加速倍率；
  2. **黄金角径向多线圈自由呼吸肺部 DCE MRI**：测试非笛卡尔轨迹与真实呼吸运动状态下的动态重建能力。
- **对比方法与指标**：对照 Zero-Filled、L+S（低秩+稀疏）、DiMo 与 CRNN，采用 PSNR、SSIM、NMSE 及 Tenengrad（清晰度指标）评测，并以小提琴图展示指标分布稳定性。
- **已核验核心统计结论**：dDiMo 在绝大多数视图与加速倍率下取得最高中位 PSNR、SSIM、Tenengrad 与最低 NMSE，离散度更小、极端离群值更少，且成对 Wilcoxon 符号秩检验显示相对竞争方法具有统计显著性（$p < 0.05$）。
- **范围限制**：反向扩散循环内嵌 NCG 与 NUFFT，单例动态扫描的推理耗时显著高于前馈/展开网络（如 CRNN 或 [SDUM](39-sdum.md)），临床在线部署前仍需结合少步采样或流匹配进一步提速。

## 5. 复现与审计重点

- **官方仓库已核验**：[`I3Tlab/dDiMo`](https://github.com/I3Tlab/dDiMo)（Intelligent Imaging Innovation and Translation Lab）。
- **已核验入口脚本（源自仓库 README）**：
  - `ddimo_cmr.sh`：笛卡尔多线圈心脏 MRI 重建入口；
  - `ddimo_dce.sh`：黄金角径向多线圈自由呼吸肺部 MRI 重建入口；
  - `default_setting/`：集中存放各采集场景的默认超参配置。
- **审计关注点**：
  1. 在 `I3Tlab/dDiMo` 中核对非笛卡尔 NUFFT 后端实现（如 `torchkbnufft` / `sigpy`）以及每步反向扩散中 NCG 的内迭代次数对总推理时间的占比；
  2. 核对与 [PDDR](25-pddr.md)（MICCAI 2026 心脏分段动态扩散正则）的架构差异：PDDR 强调低成本分段正则化，dDiMo 强调显式 $x\text{-}t / k\text{-}t$ 引导与非笛卡尔 NCG 统一；
  3. 重点检查肺部自由呼吸 DCE 在强运动帧下是否出现时间拖影或动态对比增强曲线（time-intensity curve）的定量偏移。

## 6. 建议阅读顺序

期刊摘要 → §1 动态笛卡尔与非笛卡尔 MRI 扩散挑战 → §2 dDiMo 域条件、$x\text{-}t / k\text{-}t$ 先验与 NCG 反向采样算法 → 心脏 Cine（SAX/LAX $4\times/8\times/10\times$）小提琴图与 Wilcoxon 检验结果 → 自由呼吸径向肺部 DCE 定性时间剖面图 → 打开 `I3Tlab/dDiMo` 对照 `ddimo_cmr.sh` 与 `ddimo_dce.sh`。

## 7. 前后关联

- 与 [PDDR](25-pddr.md) 关联：两篇均为 2026 年动态心脏扩散 MRI 代表作，可直接对比 dDiMo（多先验引导 + NCG，兼顾非笛卡尔径向肺部）与 PDDR（分段动态扩散正则）在时空保真与耗时上的权衡。
- 与 [Preconditioned ULA-DPS](26-ula-dps.md) 关联：同样面向同时处理笛卡尔与非笛卡尔 MRI 的扩散后验求解，分别走“NCG 平滑约束”与“预处理朗之万采样”两条数值优化路线。
- 与 [SDUM](39-sdum.md)、[FM Cardiac MRI](23-fm-cardiac-mri.md) 对照：后者代表通用展开/基础模型在多协议心脏 MRI（CMRxRecon）上的高速路线，可与 dDiMo 形成“零/少样本非笛卡尔泛化 vs. 高速监督展开”的坐标对照。

## 8. 链接

- [DOI（NMR in Biomedicine 2026）](https://doi.org/10.1002/nbm.70256)
- [PubMed 摘要（PMID 41874200）](https://pubmed.ncbi.nlm.nih.gov/41874200)
- [PMC 开放获取全文（PMC13197192）](https://pmc.ncbi.nlm.nih.gov/articles/PMC13197192/)
- [arXiv 预印本 arXiv:2501.09305](https://arxiv.org/abs/2501.09305)
- [官方代码 I3Tlab/dDiMo](https://github.com/I3Tlab/dDiMo)
