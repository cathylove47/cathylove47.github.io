# 61｜CineVN：15 级变分网络 + 周期 CG 数据一致性的心脏电影重建

**论文**：Marc Vornehm, Jens Wetzl, Daniel Giese, Florian Fürnrohr, Jianing Pang, Kelvin Chow, Rolf Gebker, Rizwan Ahmad, Florian Knöll. *CineVN: Variational network reconstruction for rapid functional cardiac cine MRI.* Magnetic Resonance in Medicine 2025;93(1):138–150. DOI 10.1002/mrm.30260（2024-08-26 在线发表，CC BY 4.0）。无 arXiv 预印本。

**定位**：把 E2E 变分网络（E2E-VN）从单帧静态 MRI 扩到动态心脏电影，用「多级浅网络 + 三个训练技巧 + 周期共轭梯度块」在 $R=8$–$20$ 的两激发与实时 cine 上同时保住图像指标与下游心室功能/应变。

**精读核验**：正文、公式、图注与 41 条参考文献取自 PMC 作者稿（PMC11518642，NIHMS 2022546，25 页），已用 Crossref 元数据核对正式版卷期页码（93 卷 1 期 138–150 页）；代码结论来自 2026-12-09 直接读取 `github.com/marcvornehm/CineVN`。全文未在本地运行，未用 GPU。

## 原文摘要

> Purpose: To develop a reconstruction method for highly accelerated cardiac cine MRI with high spatiotemporal resolution and low temporal blurring, and to demonstrate accurate estimation of ventricular volumes and myocardial strain in healthy subjects and in patients.
>
> Methods: The proposed method, called CineVN, employs a spatiotemporal Variational Network combined with conjugate gradient descent for optimized data consistency and improved image quality. The method is first evaluated on retrospectively undersampled cine MRI data in terms of image quality. Then, prospectively accelerated data are acquired in 18 healthy subjects both segmented over two heartbeats per slice as well as in real-time with 1.6 mm isotropic resolution. Ventricular volumes and strain parameters are computed and compared to a compressed sensing reconstruction and to a conventional reference cine MRI acquisition. Lastly, the method is demonstrated in 46 patients and ventricular volumes and strain parameters are evaluated.
>
> Results: CineVN outperformed compressed sensing in image quality metrics on retrospectively undersampled data. Functional parameters and myocardial strain were the most accurate for CineVN compared to two state-of-the-art compressed sensing methods.
>
> Conclusion: Deep learning-based reconstruction using our proposed method enables accurate evaluation of cardiac function in real-time cine MRI with high spatiotemporal resolution. This has the potential to improve cardiac imaging particularly for patients with arrhythmia or impaired breath-hold capability.

*来源：PMC11518642 摘要，逐字原文，未改写、未压缩。*

## 中文摘要

> 目的：开发一种用于高度加速心脏电影 MRI 的重建方法，要求具有高时空分辨率与低时间模糊，并在健康受试者与患者中证明其能准确估计心室容积与心肌应变。
>
> 方法：所提出的方法称为 CineVN，它把时空变分网络与共轭梯度下降结合起来，以优化数据一致性并改善图像质量。该方法首先在回顾性欠采样的电影 MRI 数据上按图像质量进行评估。随后，在 18 名健康受试者中前瞻性地采集加速数据，既包括每层跨两个心动周期的分段采集，也包括空间分辨率 1.6 mm 各向同性的实时采集。计算心室容积与应变参数，并与压缩感知重建以及常规参考电影 MRI 采集进行比较。最后，在 46 名患者上演示该方法并评估心室容积与应变参数。
>
> 结果：在回顾性欠采样数据上，CineVN 在图像质量指标上优于压缩感知。与两种最先进的压缩感知方法相比，CineVN 的功能参数与心肌应变最为准确。
>
> 结论：使用我们提出的方法进行基于深度学习的重建，可以在高时空分辨率的实时电影 MRI 中准确评估心脏功能。这有望改善心脏成像，特别是对心律失常或屏气能力受损的患者。

*译文：对应上方英文摘要逐句对译，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 心脏电影 MRI 需要高时空分辨率与低时间模糊，以准确评估心室功能与心肌应变
现有做法 | 压缩感知重建常用，但在高加速倍率下容易损失细节并产生时间模糊
关键缺口 | 展开网络在动态心脏数据上既要能运行，又不能把心脏运动抹平
核心矛盾 | 数据一致性、时空正则化与运动保真需同时兼顾，单帧静态方法无法直接沿用
本文切口 | 用 15 级时空变分网络配合周期共轭梯度块，在加速 cine 上兼顾图像与功能指标
```

**图意说明**：这条链从心脏电影重建的时空要求出发，指出静态展开网络的局限，引出兼顾数据一致性与运动保真的 CineVN。

### 论文框架图

```pipeline
输入 | 欠采样心脏 cine 的 k 空间数据，以及时间平均 k 空间估计的线圈敏感度图
级联展开 | 15 级级联，每级包含可学习的数据一致性项与时序 U-Net 精修项
训练技巧 | 使用相位循环、k-t 加权和可学习数据一致性权重，避免相位伪影与过冲
周期 CG 块 | 每三级插入共轭梯度块替换状态，强化数据一致性并优化图像质量
输出 | 重建的心脏电影序列，用于心室容积与心肌应变估计
```

**图意说明**：数据从欠采样 k 空间进入 15 级展开网络，每级先做数据一致性与精修，并周期性用 CG 块校正状态，最终输出用于功能分析的 cine 序列。

**原图图注中译**：CineVN 的架构，包含 $N=15$ 级级联。每个级联包含一个数据一致性（DC）项和一个精修（R）项。每三个级联后插入一个共轭梯度（CG）块。可训练参数以红色标出。
## 论文 Pipeline 原图

![CineVN 结构](/papers/mri/61-cinevn-pipeline.webp)

> **原文图注**：Architecture of the CineVN consisting of $N=15$ cascades. Each cascade contains a data consistency (DC) and a refinement (R) term. After every third cascade, we insert a conjugate gradient (CG) block. Trainable parameters are denoted in red.

*图源：PMC 原图 `nihms-2022546-f0001.jpg` 转 WebP，未重绘、未描摹。*

## 1. 三分钟摘要与推荐理由

CineVN 不是再换一个更强的去噪器，而是回答一个工程问题：**展开网络在动态心脏数据上，到底需要什么才能既跑得动又不把心脏运动抹平？** 作者的答案是三件事，每件都只加很小的代价：

1. **多级、每级浅**：15 级展开，每级只用一个 16 通道、两次池化、卷积核为 3 的 2D+t U-Net，时间维不池化、用 circular padding。整网约 2.7 M 参数〔论文 §2.1〕。
2. **三个几乎零成本的改进**：k-t 空间的可学习权重（每级 1000 个控制点，三线性插值）、每级随机全局相位移（相位循环）、每三级插入一次 10 步共轭梯度数据一致性块。
3. **用下游指标而不是只看 PSNR**：在 18 名志愿者上，EF、SV、EDV、ESV 四项在两种协议下都与 GRAPPA 参考无显著差异；PRS 与 PCS 虽在各方法上都显著偏离参考，但 CineVN 的偏差最小、一致性界限最窄〔论文 图 5、§4.3〕。

> [!IMPORTANT]
> 这篇最值得带走的判断是：**在心脏 cine 上，「多级浅网络 + 真实的数据一致性求解」比「更大的去噪器」更划算**。2.7 M 参数在一个扫描仪旧卡（Tesla M60）上做到 6–8 s/层在线重建，这个量级是它能进临床流程的原因〔论文 §3.2〕。

证据强度是**回顾性部分强、前瞻性部分中等、患者部分弱**：回顾性有 38 层测试集、两种采样模式、12 个指标全部领先；前瞻性只有目视与下游功能指标；患者组没有参考 GRAPPA，只能做方法间比较〔论文 §3、§4.3〕。

## 2. 问题及研究位置

临床心脏 cine 的常规做法是分段采集 + GRAPPA（$R=2$），需要长时间屏气；对心律失常或不能屏气的患者不友好。加速与实时采集能缓解，但代价是时空分辨率下降，而且**时间正则化会把运动抹平**，直接导致 EDV 低估、ESV 高估，进而 SV 与 EF 低估，应变曲线也被压平〔论文 §1.1，引文献 17/19/20〕。

论文的位置很清楚：它属于 E2E-VarNet / E2E-VN 这一脉「k 空间展开 + 可学习 DC + CNN 正则」，但把静态版本改成时空版本，并针对动态问题的两个痛点（高维、数据一致性不足）分别给出机制：

- 高维 → 用 k-t 权重让不同级分工修改 k-t 空间的不同部分；
- 数据一致性不足 → 每三级用一次真正的最小二乘求解，而不是只靠标量权重把测量线性混回去。

与同期路线相比：PromptMR 系列用提示条件与多帧通道，SDUM 用逐级线圈敏感度估计与 SWDC，LoopMR 用可学习步长与软 DC；CineVN 的差异点是**固定 ESPIRiT 线圈图 + 周期 CG 块 + 相位循环**，参数量小一个量级。

## 3. 核心方法和数据流

前向模型与逆问题：

$$\mathbf{k} = \mathbf{M}\mathcal{F}\mathbf{S}\mathbf{x} + \boldsymbol{\epsilon},\qquad \mathbf{x}^{*} = \arg\min_{\mathbf{x}} \left\lVert \mathbf{M}\mathbf{E}\mathbf{x} - \mathbf{k} \right\rVert_2^2 + \mathcal{R}(\mathbf{x})$$

第一式把「图像 → 乘线圈敏感度 → 傅里叶 → 欠采样」写成一次线性映射加噪声；第二式是标准的正则化逆问题，$\mathcal{R}$ 就是后面用网络替代的先验。

展开成 15 级后，k 空间更新为

$$\mathbf{k}_{n+1} = \mathbf{k}_{n} - \lambda_n \mathbf{M}\left(\mathbf{k}_{n} - \mathbf{k}_0\right) - \mathbf{W}_n \odot \mathbf{E}\left( e^{-\phi_n}\,\Theta_n\left( e^{\phi_n}\,\mathbf{E}^{H}\mathbf{k}_n \right) \right)$$

三项分别是：保留当前估计；减去**只作用在已采集位置**的数据一致性残差（权重 $\lambda_n$ 可训练）；减去被 $\mathbf{W}_n$ 调制的精修更新。$\Theta_n$ 是该级的时空 U-Net，$\phi_n$ 是该级随机抽到的相位。

```pipeline
输入与敏感度 | 输入补零 k 空间 $\mathbf{k}_0$；线圈图由时间平均 k 空间用 ESPIRiT 预估计，训练中不更新
数据一致性 | $\lambda_n\mathbf{M}(\mathbf{k}_n-\mathbf{k}_0)$：只在采样位置把当前估计拉向测量，$\lambda_n$ 是每级一个可学习标量
相位循环 | 图像域先乘 $e^{i\phi_n}$ 再送入 U-Net，输出乘 $e^{-i\phi_n}$，$\phi_n\sim U[0,2\pi)$ 且所有帧共用同一个相位
k-t 加权精修 | U-Net 输出变回 k 空间后，逐元素乘 $\mathbf{W}_n$；$\mathbf{W}_n$ 由 $10\times10\times10$ 控制点三线性插值得到
周期 CG 块 | 每 3 级把状态整个换成 $\arg\min_{\mathbf{x}}\lVert\mathbf{MEx}-\mathbf{k}_0\rVert_2^2+\mu_n\lVert\mathbf{x}-\mathbf{E}^{H}\mathbf{k}_n\rVert_2^2$ 的解，零初始化、10 步
输出 | 第 15 级后做 $\mathbf{x}_N=\mathbf{E}^{H}\mathbf{k}_N$，只用第一组敏感度做线圈合并
```

几个实现细节决定了它能不能复现：

- **时间维**：2D 卷积 + 1D 时间卷积分开做，时间核大小 3，时间维不池化、circular padding；空间池化两次，首层 16 通道、每池化一次翻倍〔论文 §2.1.1〕。
- **k-t 权重**：$\mathbf{W}_n$ 每级独立，初始化为全 1，所以训练起点等价于没有这个模块〔代码事实〕。
- **CG 块**：$c=3$，即第 3、6、9、12 级之后替换一次状态；$\mu_n$ 可训练，CG 固定 10 步、零初始化〔论文 §2.1.4〕。
- **损失**：SSIM 损失 + $\perp$ 损失，权重用多任务不确定性加权自动学（式 8）〔论文 §2.3〕。

> [!TIP]
> **相位循环的直觉**：网络只需要学「怎么把一幅图的相位弄对」，不需要学「绝对相位是多少」。每级把输入整体转一个随机角度再转回来，等于强迫精修项对全局相位不变。作者说没有它时网络会收敛到相位分段常数、在幅度图上留下伪影的解〔论文 §2.1.3〕。

> [!WARNING]
> 代码里 `phase_cycling=True` 时，`reg_term` 无论训练还是推理都会调用 `rotate_phase`，没有判断 `self.training`；而 `configs/cine.yaml` 正是 `phase_cycling: True`。**默认配置下推理是随机的**：同一输入两次重建结果不完全相同。若要确定性结果，推理前需把该开关关掉〔代码事实，2026-12-09；论文未提这一点〕。

## 4. 论文证据与实验范围

**回顾性（有全采样参考）**：OCMR 数据，训练 186 层 / 验证 44 层 / 测试 38 层，场强 0.55T–3T，含 SAX 与长轴；$R\in\{8,12,16,20\}$，GRO 与厂商原型两种采样模式各做一遍〔论文 表 1、2.2.4〕。测试集上 12 个指标全部是 CineVN 最高且与另外两种方法显著不同：

| R | GRO PSNR：CineVN / VN / TTV-CS | 原型 PSNR：CineVN / VN / TTV-CS |
|---|---|---|
| 8x | 44.7 / 40.4 / 42.3 | 44.5 / 41.2 / 42.2 |
| 12x | 43.4 / 40.1 / 41.4 | 43.1 / 39.3 / 39.4 |
| 16x | 42.6 / 36.4 / 40.5 | 42.3 / 39.8 / 37.7 |
| 20x | 41.7 / 35.3 / 39.8 | 41.4 / 35.8 / 35.9 |

单位 dB，数据取自论文 表 3〔论文〕。加速越高、采样模式越不理想，三个改动的价值越大；纯 VN 在 $R=20$ 的 GRO 上掉到 35.3 dB，比 TTV-CS 还低，作者归因于动态问题维度高、数据一致性不足〔论文 §4.2〕。

**前瞻性志愿者（18 人，248 层）**：每层三种协议（GRAPPA $R=2$、两激发 $R\approx8$、实时 $R\approx16$），1.6 mm 各向同性、层厚 6 mm、回顾性门控到 25 相位。EF、SV、EDV、ESV 在两种协议下都与参考无显著差异；两项应变在各方法上都显著偏离参考，但 CineVN 偏差最小、一致性界限最窄；TTV-CS 在两种协议的大多数指标上都显著偏离〔论文 图 5、§4.3〕。

**前瞻性患者（46 人，560 层）**：只有实时协议，无参考采集。CineVN 与 Vendor CS 在 EDV、PRS、PCS 上有显著差异；TTV-CS 与另外两者在所有指标上都显著不同。作者据此推断 CineVN 更适合估计应变、Vendor CS 更适合估计 EDV〔论文 §4.3〕。

**分割失败率**（可当作重建质量的下游指标）：CineVN 9 层（3.1%）、Vendor CS 19 层（6.5%）、TTV-CS 33 层（11.3%）〔论文 §3.2〕。

**速度**：A100 上约 1 s/电影层（推理）；扫描仪 M60 上用 FIRE 在线重建约 6–8 s/层〔论文 §3.1、§3.2〕。

> [!NOTE]
> 论文的消融（三项改动各自的贡献）只以支撑表 S1 的形式给出，PMC 页面上是附件，本次未取得具体数值；正文只说三者「各自都有改善」〔论文 §4.1〕。所以本页不引用任何消融数字。

## 5. 复现与审计重点

**代码仓库**：`github.com/marcvornehm/CineVN`（2024-10-29 最后推送，约 513 KB）。

- **许可要小心**：README 的 LICENSE.md 明说「除下列部分外，本仓库当前未授权，商用需联系作者」；fastMRI 派生部分为 MIT，VISTA/GRO-CAVA 派生部分为俄亥俄州立大学的非商业许可〔代码事实〕。**不能默认它是开源可商用**。
- **权重齐全**：`models/` 下直接附带 GRO 采样、$R=8/12/16/20$ 四个 checkpoint（`.ckpt`），不需要额外申请〔代码事实〕。
- **数据**：只用公开 OCMR；预处理脚本会下载或读取 OCMR 的 h5，做相位 padding、POCS 填非对称回波、裁掉读出过采样、回顾性欠采样、ESPIRiT 线圈图、以及与 TTV-CS 的参考重建〔README〕。
- **环境**：Python 3.10，CUDA 11.8；requirements 固定了 CuPy 与 PyTorch 版本，README 明确说更新的 CUDA 不行〔README〕。
- **可复现范围**：数据可得性声明只承诺「用 GRO 采样模式复现回顾性研究」；厂商原型采样模式没有对应的公开脚本，前瞻性研究也无法复现〔论文 DATA AVAILABILITY〕。

**复现时最容易踩的坑**：

1. 推理随机性（见上文相位循环），做数值对比时要固定或关闭它。
2. CG 块每 3 级一次、10 步、零初始化；改步数会直接改变时间与结果，`cgdc_iter`、`cgdc_interval` 都在配置里。
3. 线圈图是预估计后冻结的，和 E2E-VarNet 端到端学敏感度不同；换数据集要重跑 ESPIRiT（依赖 BART）。
4. $R$ 与掩膜：训练时在 $R\pm2$ 内随机取 5 张掩膜，测试是固定 $R$；跨 $R$ 的外推能力论文没有系统报告。
5. 参数量口径：约 2.7 M 是「15 级全部权重不共享」的总和，与配置里 16 通道、两次池化一致〔本站按配置推算〕。

> [!CAUTION]
> 不要把表 3 的 PSNR 与其它论文的 cine PSNR 直接比。这里是 OCMR 上**按层**统计的均值（含长轴、含 0.55T 数据），与 CMRxRecon 挑战赛按病例/按模态的统计口径不同，数值不可横向比较。

## 6. 建议阅读顺序

1. 先看图 1 与 §2.1，把「一级 = DC + R」和「CG 是级间操作」分清。
2. 读 §2.1.2–2.1.4 三个改动，每个都问一句：它加了多少参数、多少延迟？
3. 跳到 表 3 与 图 5：前者说明图像域收益，后者说明临床指标收益。
4. 读 §4.1 看作者如何解释「纯 VN 反而不如 TTV-CS」。
5. 最后读 §4.3 的局限（屏气状态差异、无患者参考、采样模式次优），这些是后续工作的入口。

## 7. 前后关联

- **E2E-VN（文献 23）**：CineVN 的直接骨架。差别是敏感度图从端到端学习改成 ESPIRiT 预估计，并加了三个动态扩展。
- **MoDL（文献 41）**：同样把 CG 放进展开网络，但 MoDL 每级都解一次；CineVN 每 3 级一次，作者解释为「定期重置优化状态以跳出局部极小」。
- **相位循环（文献 30）**：Ong 等的相位正则化重建给了相位循环的原始动机，CineVN 把它当成不需改损失函数的正则化。
- **PromptMR / PromptMR+**：同样面向 CMRxRecon 的心脏 cine，路线是提示条件 + 多帧通道 + 可学 DC；参数量比 CineVN 大一到两个数量级，速度与精度的权衡点不同。
- **SDUM（39 号）**：同一年代的「可扩展展开」路线，用逐级敏感度估计与 SWDC，规模从 42 M 到 759 M；CineVN 是它的反面样本——小而浅、靠数值优化补数据一致性。
- **本站其它 cine 相关精读**：与 CMRxRecon 系列的对比见对应笔记。

## 8. 链接

- [DOI（Wiley 正式版）](https://doi.org/10.1002/mrm.30260)
- [PMC 全文（PMC11518642）](https://pmc.ncbi.nlm.nih.gov/articles/PMC11518642/)
- [PMC 作者稿 PDF](https://pmc.ncbi.nlm.nih.gov/articles/PMC11518642/pdf/nihms-2022546.pdf)
- [官方代码](https://github.com/marcvornehm/CineVN)
- [OCMR 数据集](https://www.ocmr.info/)
- [中英全文精读](/pathology-atlas/learning/cinevn-story.html)
