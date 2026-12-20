# 71｜NFRECON：把图像与线圈都写成神经场张量积，动态三维 MRI 才跑得动

**论文**：Ray Sheombarsing, Max van Riel, David Heesterbeek, Nico van den Berg, Alessandro Sbrizzi. *Model-based Dynamic 3D MRI Reconstructions using Neural Fields and Tensor Product Expansions.* arXiv:2605.08275v1（eess.IV，交叉 cs.CV），2026-05-08 提交，16 页，CC BY 4.0。单位：荷兰乌得勒支大学医学中心（UMC Utrecht）放射治疗系 MRI 诊疗计算成像组。正式录用与期刊版本未核实（2026-12-09 用 Crossref 按标题检索无记录）。

**定位**：不是新的展开网络，而是把「重建的未知量」从离散体素换成**连续函数**：磁化强度与线圈敏感度都用「一元 SIREN 的张量积」表示，在连续域上做逐例的模型驱动优化。核心卖点是可算性——稠密网格求值从 $\prod_j P_j$ 次网络前向降到 $\sum_j P_j$ 次，动态三维的显存从「48GB 显卡跑不起来」变成 9–12GB。

**精读核验**：正文、8 个展示公式、8 张图、2 张表与 36 条参考文献取自 arXiv HTML 全文（LaTeXML 版）并与同名 PDF 逐段核对；编号沿用原文（原文只给式 1、2、3 与总目标式 4 编号，其余 4 个式子无编号，本页按出现顺序编为 (1)–(8) 并逐张注明）。代码结论来自 2026-12-09 直接读取 `github.com/RaySheombarsing/nfrecon`（只读，不运行）。未下载数据、未训练、未用 GPU。

## 原文摘要

> Conventional MRI reconstruction methods treat images and coil sensitivities as discrete objects, leading to high memory demands and limited structural awareness that hamper effective regularization. These limitations hinder accurate reconstruction in highly undersampled scenarios, such as dynamic 3D cardiac magnetic resonance (CMR). We introduce a discretization-free, memory-efficient, model-based framework for dynamic 2D and 3D MRI reconstruction from highly undersampled data. We represent magnetization and coil sensitivities as continuous objects—differentiable functions—using tensor products of univariate neural fields. This tensor product structure enables scalable optimization in high-dimensional spatiotemporal settings. Our method outperforms state-of-the-art model-based reconstructions in dynamic 2D and 3D MR settings, preserving structure and motion even under aggressive undersampling (e.g., acceleration factor 16).

*来源：arXiv:2605.08275v1 摘要页与 PDF 第 1 页，逐字原文，未改写、未压缩。*

## 中文摘要

> 传统 MRI 重建方法把图像与线圈敏感度当作离散对象处理，导致内存需求高、结构感知能力有限，两者都妨碍了正则化发挥作用。这些限制使高度欠采样场景（例如动态三维心脏磁共振 CMR）难以准确重建。我们提出一个无需离散化、内存高效的模型驱动框架，用于从高度欠采样数据重建动态二维与三维 MRI。我们把磁化强度与线圈敏感度表示为连续对象——可微函数——并用一元神经场的张量积来构造它们。这种张量积结构使高维时空场景下的优化具备可扩展性。在动态二维与三维 MR 上，我们的方法优于当前最好的模型驱动重建，即使在激进欠采样（例如加速因子 16）下也能保住结构与运动。

*译文：对应上方英文摘要逐句对译，未增删内容。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 传统 MRI 重建把图像与线圈敏感度当作离散对象，内存需求高、结构感知有限
现有做法 | 展开网络与离散网格正则化难以应对高度欠采样，尤其动态三维 CMR
关键缺口 | 高维时空场景下离散化导致优化不可扩展，正则化效果受限
核心矛盾 | 需要在连续表示下同时建模图像、线圈与时间，又要让优化规模可控
本文切口 | 用一元神经场的张量积构造图像与线圈的连续表示，做免离散化的模型驱动重建
```

**图意说明**：这条链把动态三维重建的瓶颈归因于离散体素表示本身，张量积神经场正是为了在连续空间里把高维拟合的规模压下来。

### 论文框架图

```pipeline
任务输入 | 高度欠采样的动态二维或三维 MRI k 空间读出及采集位置
表示构造 | 每个坐标方向一个 SIREN，配系数张量分别表示磁化强度与线圈敏感度
联合前向 | 在采样点求图像与归一化线圈图，相乘后经空间傅里叶变换得到线圈 k 空间
优化目标 | 数据一致项加空间 TV、时间 TV 与线圈平滑正则，每例独立优化
重建输出 | 在任意指定分辨率上求值得到动态 MRI 重建图像与线圈图
```

**图意说明**：图像与线圈分别用可微神经场表示，前向只在实际采集位置比对 k 空间残差并辅以平滑正则，优化完成后可在任意分辨率求值出图。

## 论文 Pipeline 原图

![NFRECON 的神经场展开结构](/papers/mri/71-nfrecon-pipeline.webp)

> **原文图注**：Schematic overview of a Neural Field Expansion (NFE). To each coordinate direction, we associate a univariate MLP $\varphi_j$, where $1\le j\le d$. The components of $\varphi_j$ are scalar univariate functions, which we interpret as learnable analogs of Fourier modes. We define a subspace of $d$-variate mappings by taking the span of the tensor products of the components of $\varphi_1$, …, $\varphi_d$. Elements in this subspace are referred to as NFEs.

*图源：arXiv HTML 版原图 `nfe.png` 转 WebP，未重绘、未描摹；图内英文标签保留原样。*

## 1. 三分钟摘要与推荐理由

这篇论文的贡献可以压成一句话：**把「图像 = 离散体素网格」这个前提拆掉，动态三维才装得下**。具体做了四件事：

1. **表示**：磁化强度 $m(t,x)$ 与线圈敏感度 $S(x)$ 都写成「$d$ 个只吃一个坐标的 SIREN，输出取张量积再加权求和」。形式上是广义傅里叶级数的类比：一元网络替代基函数，系数张量替代傅里叶系数〔论文 §2.1〕。
2. **算得动**：在稠密网格上求值一个多元网络要 $\prod_j P_j$ 次前向，张量积只要 $\sum_j P_j$ 次；求导与积分也退化成一维运算。给的具体数字：动态二维 $(8,288,112)$ 从 $23$GB 降到 $750$MB（$31$ 倍）；动态三维 $(16,128,64,64)$ 从「48GB 上不可行」降到 $12$GB〔论文 §1、§2.2〕。
3. **物理模型**：连续版的并行成像目标 = 加权 $L^2$ 数据一致 + 空间 TV + 时间 TV + 线圈平滑，全部写成连续域上的期望，再用随机采样离散化。线圈图不是 ESPIRiT 预估计，而是与图像**联合**优化出来的〔论文 §3〕。
4. **三种场景**：OCMR 回顾性 8/12/16 倍（165 层、78 人，有参考）；大腿压力袖带前瞻性三维未分箱数据（9 人，CASPR 轨迹，参考来自另一次扫描）；三维 CMR（1 人，16 倍，只有目视）。

> [!IMPORTANT]
> 最值得带走的是**那条复杂度差**，不是「又用了 SIREN」。动态三维取 $(16,128,64,64)$ 时，多元网络要算 $8.4\times10^6$ 个点，张量积只要 $272$ 个点；差四个数量级。这也解释了为什么全文把「省显存」当主贡献：不是顺带好处，而是方法能否存在的前提。

证据强度要分三层看：**二维 CMR 强但没数值表**（只有图 5 的两条折线，没有 SSIM/PSNR 的具体数字）；**三维大腿中等**（每名受试者 54 次比较，但参考来自另一次扫描、只做刚体配准）；**三维 CMR 弱**（单例、无参考、CS 超参数靠目视）。此外**全文没有与任何深度学习重建对比**，只有与 BART 的 CS 基线比。

## 2. 问题及研究位置

论文的出发点是一个很具体的工程事实：动态三维 MRI 的未知量是四维的（时间 + 三个空间轴），如果把它当离散网格存，光是激活值和梯度就吃满显存。作者给的对照是 $(16,128,64,64)$ 的网格——单个多元神经场在 48GB 显卡上无法优化〔论文 §1〕。

在这个问题上，现有路线各有短板：

- **CS / 低秩 + 稀疏**：不依赖训练数据，但需要很强的正则，且必须显式构造时空数组。对未分箱的四维读出，构造数组本身就爆内存——这正是实验 $(ii)$ 不做 CS 的原因〔论文 §4.2.1〕。
- **监督深度学习**：需要大量全采样配对数据，换扫描仪/协议就要重训；而且仍然把图像当离散对象，重建被绑在固定分辨率上〔论文 §1〕。
- **已有的神经场 MRI**（IMJENSE、时空 INR 等）：大多用**完整多元网络**，代价随维数迅速上升；IMJENSE 把线圈图换成低阶多项式以避免过参数化，但只做静态二维；把神经场扩到动态二维的工作则仍把线圈图当预计算离散数组、正则也仍绑定离散形式〔论文 §1 相关工作〕。

作者的定位很明确：**保留「逐例优化、不需要训练集」这条无监督路线的优点，同时用张量积结构把它推到四维**。所以它既不是「更快的展开网络」，也不是「更强的先验」，而是**换一种未知量的参数化**。

与她的工作最直接的关系有两处：

1. **线圈图的参数化**。她的实验结论是混合线圈图（hybrid coil map）对精度影响最大。这篇给出另一种答案：线圈图不预估计、不当离散数组，而是与图像一起作为连续函数联合优化，只加一个平滑惩罚。代价是问题更病态（所以需要正则），收益是不需要单独的中心 k 空间校准。
2. **「逐例优化」作为速度的反面**。她的主线是「薄级联、训练一次、推理快」；这篇是「不训练、每例优化 3–45 分钟」。两者在速度-精度-泛化的三角里各占一角，对照着看很清楚。

## 3. 核心方法和数据流

先说白话：**它把「重建一张图」换成了「拟合两个函数」**——一个函数给任意时刻、任意位置的磁化强度，另一个给任意位置的线圈敏感度；拟合的损失就是「这两个函数预测的 k 空间要和实测对得上，同时函数本身要平滑」。

前向模型（连续版 SENSE）：

$$m_c(t,x) = m(t,x)\,S_c(x),\qquad \widehat{m_c}(t,\xi)=\mathcal{F}_x\left[m_c(t,\cdot)\right](\xi)$$

第一式是线圈图像：磁化强度逐点乘该线圈的敏感度；第二式是对空间做傅里叶变换得到该线圈的 k 空间。数据只在采集到的 $(\xi,t)$ 上有值，所以损失里只对这些位置求和。

神经场展开的定义（原文式 2）：

$$\Phi(y):=\sum_{k_1=0}^{N_1-1}\cdots\sum_{k_d=0}^{N_d-1}c_{k_1\ldots k_d}\left[\varphi_1(y_1)\right]_{k_1}\cdots\left[\varphi_d(y_d)\right]_{k_d}$$

读法：每个坐标方向一个 MLP $\varphi_j$，输出 $N_j$ 个标量；第 $k$ 个「基函数」就是各方向取第 $k_j$ 个输出的乘积；系数张量 $c$ 决定怎么加权。可学的有两部分：网络权重 $\Theta$ 与系数 $c$。

完整目标（原文式 4）：

$$\mathcal{L}=\mathcal{L}_{\text{data}}+\lambda_{\text{TV}x}\mathcal{L}_{\text{TV}x}+\lambda_{\text{TV}t}\mathcal{L}_{\text{TV}t}+\lambda_{\text{coil}}\mathcal{L}_{\text{coil}}$$

四项分别管：对得上测量、空间别太碎、时间别跳、线圈图要平滑。

```pipeline
构造表示 | 每个坐标方向一个 SIREN $\varphi_j$（首层频率 $\omega_{\text{init}}$、隐层 $\omega_{\text{hidden}}$），配系数张量 $a$（图像）或 $\bm{b}$（线圈）
联合前向 | 在采样点上求 $m(t,x)$ 与 $S(x)=\tilde{S}(x)/\|\tilde{S}(x)\|_2$，相乘得线圈图像 $m_c$，空间傅里叶后只在采集位置取残差
数据一致 | 式 (4)：加权 $L^2$，权重 $w_c=|\widehat{d_c}|^{-1/2}$，对随机抽的时刻与线圈取期望
正则 | 空间 TV $\mathbb{E}\|\nabla_x m\|_2$、时间 TV $\mathbb{E}|\partial_t m|$、线圈 $\mathbb{E}\sum_j|\partial_j S_c|^2$，都在连续点与测量网格点的混合集上估计
优化 | AdamW，学习率 $5\text{–}10\times10^{-6}$，3500–10000 步，曲线停滞即降 lr；无训练集、每例独立优化
出图 | 在任意指定分辨率上求值 $m$（`evaluate` 子命令），可同时导出线圈图
```

几个实现细节决定了能不能复现：

- **两个场的模态数不同**：图像比线圈多一个时间维，且各维模态数普遍更大。论文表 2 给的二维例子是 $(64,96,84)$ 对 $(64,48)$，三维是 $(84,96,64,64)$ 对 $(64,48,48)$〔论文 表 2〕。
- **频率嵌入**：首层大（代码里 350–450）、隐层小（50），且与坐标方向无关〔论文 表 2 说明、代码 `siren_nfe.yaml`〕。
- **正则的采样是「混合」的**：一半连续随机点、一半来自测量所在的笛卡尔网格。作者的理由是数据一致只锚定离散测量点，正则若完全不看这些点就会在别处使劲〔论文 §3.2〕。
- **数据一致用开方形式**：$\sqrt{\sum_\xi|\cdot|^2 w}$ 而不是平方和，为的是对未分箱读出的重尾残差稳健〔论文 §3.2〕。

> [!TIP]
> **为什么「加个开方」不是小事**：平方损失里一个巨大的 k 空间残差会被平方放大，优化会被个别坏点带偏；开方后它只线性进入。实验 $(ii)$ 用的是未分箱原始读出，每条读出对应一个独立时刻、k 空间覆盖极稀，正是最容易出重尾残差的情形。这个选择和「不做时间分箱」是配套的。

> [!WARNING]
> 表 2 的模态数与仓库示例配置**对不上**，而且不是四舍五入级别的差异：论文二维 $(64,96,84)$，代码 `ocmr.yaml` 是 `[78,96,128]`；论文三维大腿 $(84,96,64,64)$，代码 `thigh.yaml` 是 `[96,64,84,112]`；论文三维 CMR $(48,84,96,64)$，代码 `3d_cmr.yaml` 是 `[48,64,96,84]`（后两维顺序也换了）。复现时以哪套为准，论文与 README 都没有交代〔代码事实，2026-12-09〕。

## 4. 论文证据与实验范围

**数据（三套公开数据）**：

| 场景 | 数据 | 参考从哪来 | 指标 |
|---|---|---|---|
| $(i)$ 动态二维 CMR | OCMR，165 层 / 78 名健康受试者，含全部 1.5T 与 3T 全采样 | 全采样 + ESPIRiT 线圈图重建 | SSIM、PSNR（只画在图 5） |
| $(ii)$ 动态三维 MRI | 大腿压力袖带数据（[34]，9 人），前瞻性 CASPR、未分箱 | 另一次扫描的 9 个固定压力水平全采样图 | SSIM、PSNR（图 6 箱线图） |
| $(iii)$ 动态三维 CMR | 1 人，自门控自由呼吸 3D GRE，28 线圈，$115\times192\times96$，原生 9 倍再二次抽样到 16 倍 | 无 | 仅目视 |

![OCMR 上的动态二维重建（AF=16）](/papers/mri/71-nfrecon-ocmr.webp)

> **原文图注**：Dynamic 2D reconstruction of selected OCMR slices at AF = 16. Columns show ground truth (GT), CS, and NFE reconstructions. Rows correspond to different slices at a single time frame: the first two rows show 3T scans and the last two rows 1.5T scans.

*图源：arXiv HTML 版原图 `ocmr_slices_orientation_2.png` 转 WebP，未重绘；图内标签保留原样。*


**结果的核心事实**（全部来自论文正文与图，本页不臆造数字）：

- 二维：CS 在 AF 8 就出现闪烁与条带、细结构发糊，AF 12/16 时「视觉上不可靠」；NFE 在所有加速倍数下都不闪烁、不条带，AF 8 只损失极细细节，1.5T 少数切片最弱〔论文 §4.3.1〕。图 5 只有箱线图、**全文没有给出数值表**；按坐标轴目测，SSIM 中位数 NFE 约 0.97/0.965/0.96 对 CS 约 0.935/0.88/0.815（8/12/16 倍），PSNR 约 43.5/42.5/41.5 dB 对 32.5/28.7/25.7 dB〔本站按图 5 坐标轴读数，非论文报告值〕。斜率差异比绝对高下更重要：加速越高，差距越大。
- 三维大腿：重建「有轻微噪声」，受试者 2、5、9 是离群者；误差集中在**外侧脂肪—肌肉交界**，NFE 在那里边界更锐、更厚，作者归因于空间 TV 偏强〔论文 §4.3.2、图 7〕。每名受试者 54 次比较（6 个压力循环 × 9 个相位）。图 7 是全文少数给出具体数字的地方：最好受试者三个相位的 SSIM / PSNR 为 0.91/30.75、0.92/30.62、0.91/30.05，最差为 0.84/26.25、0.86/27.16、0.85/27.09〔论文 图 7 图内标注〕。
- 三维 CMR：CS 闪烁、条带、细结构模糊；NFE 细节保留更好、噪声更小〔论文 §4.3.3〕。只有单例。

**资源开销（表 2，这是全文最硬的证据）**：

| 数据集 | 模态数（图像 / 线圈） | 显存 | 重建时间 |
|---|---|---|---|
| $(i)$ 二维 CMR | $(64,96,84)$ / $(64,48)$ | 800MB–1200MB | 3–5 min |
| $(ii)$ 三维 MRI | $(84,96,64,64)$ / $(64,48,48)$ | 12GB | 45 min |
| $(iii)$ 三维 CMR | $(48,84,96,64)$ / $(48,64,48)$ | 9GB | 15 min |

网络骨干固定为 3 个隐层、每层 256 个神经元〔论文 表 2 说明〕。

**这张表要打折看的地方**：

1. **没有与深度学习重建比**。全文的对比对象只有 BART 的 CS（低秩 + 时间 TGV + 空间小波），而且 CS 的超参数只在 OCMR 的单个切片、8 倍加速上做过一次贝叶斯优化就沿用到所有切片与所有加速倍数〔论文 §4.2.1〕。NFE 那边是逐数据集调过的。这个对比对 NFE 有利。
2. **三维大腿的参考不干净**。参考来自另一次扫描，中间只做刚体配准（ELASTIX），残余形变与强度漂移都会压低指标；而且每个相位只取「与参考最像的那个时刻」计算指标，这对方法是有利的挑选规则〔论文 §4.2.2〕。作者对此是明说的，但结论只能读成「相对 CS 更好」，不能读成「绝对质量高」。
3. **三维 CMR 没有参考**，CS 的超参数只能目视网格搜索。作者自己在第 5 节写「无法声称任一方法达到最优」。
4. **无误差棒、无显著性检验、无重复实验**。二维图 5 是折线、三维图 6 是箱线，但都没有给出配对的统计检验。

> [!NOTE]
> 论文的消融是**隐式的**：没有「去掉张量积」「去掉时间 TV」「去掉线圈正则」的对照表，只有第 4.2.2 节六条调参观察 (O1)–(O6)。这些观察来自 OCMR 单个切片上的扰动实验，不是正式消融。想引用「时间 TV 贡献多少」这类结论，这篇给不了。

## 5. 代码与可复现性

**仓库**：`github.com/RaySheombarsing/nfrecon`，Apache-2.0（`LICENSE` 全文为标准 Apache 2.0，`pyproject.toml` 也声明 `OSI Approved :: Apache Software License`），Python 3.11（`requires-python = ">=3.11,<3.12"`），用 `uv` 管依赖、Hydra 1.3 管配置，MLflow 可选。114 个文件、约 2MB，2026-06-29 最后推送。

结构（只读核对）：

```
nfrecon/
  cli.py              入口：reconstruct / evaluate 两个子命令
  reconstruct.py      Hydra 主程序：data/model/loss/trainer 装配
  evaluate.py         只做前向求值，输出 .npy
  neural_fields/      nfe.py（张量积核心）、siren.py、mlp.py、nfe_factories.py
  forward_models/     multicoil.py（线圈归一化 + 前向）
  loss/               multicoil_loss.py（四项损失）、loss_base.py（加权求和）
  optimizer/          trainer.py（训练循环、checkpoint）
  samplers/           grids.py、samplers.py（连续/离散混合采样）
  utils/              fourier.py、kspace.py、io.py
examples/dynamic/
  ocmr/               2D CMR：configs/ + processing/（读 OCMR h5、GRO 掩模）+ run.sh
  3d_mri_thigh/       3D 大腿：configs/ + processing/ + run.sh
  3d_cmr/             3D CMR：configs/ + processing/ + run.sh
```

只读核对结论：

- **有权重吗**：没有，也不需要。这是逐例优化方法：每个数据集跑一次 `reconstruct` 得到 checkpoint，再用 `evaluate` 在任意分辨率上求值。仓库不带任何 `.pt` 预训练参数〔代码事实〕。
- **有训练/推理脚本吗**：有，而且拆得很干净。`reconstruct` 训练（优化）一例，`evaluate` 只做前向：`uv run nfrecon evaluate <ckpt> <out> --resolution nt nz ny nx --compute_coil_maps`，输出 `*_magnetization.npy` 与线圈图〔代码事实〕。
- **数据格式与预处理**：k 空间存 `.npz`，键为 `kspace_vals_<t>`、`kspace_coords_<t>`、`fov`、`dt`、`gridsize`。三个示例各带一个 `processing/*_to_nfrecon.py`，README 明确说这些是「示例」不是库的一部分。OCMR 那份还附了 GRO 掩模的 Python 移植（声明忠实翻译自数据集的 MATLAB 实现）〔代码事实〕。
- **损失与论文的对应**：`multicoil_loss.py` 的四项与式 (4)–(8) 一一对应，权重在 yaml 里（`data_consistency: 1.0`）。默认配置给出的数值量级差异很大——OCMR 是 `dmdt: 0.05, dmdx: 0.35, jac_coil_sense: 5e-3`，三维 CMR 是 `dmdt: 16.0, dmdx: 25.0, jac_coil_sense: 0.6`。论文正文完全没给这些权重，只能从代码拿〔代码事实〕。
- **评价代码不在仓库里**：`evaluate.py` 只导出 npy，没有 SSIM/PSNR 计算，也没有 ELASTIX 配准脚本，更没有 CS（BART）基线代码。也就是说**图 5、图 6 的数字无法从仓库直接复现**，只能拿到重建结果后自己算〔代码事实〕。
- **论文与代码至少三处不一致**（除上文表 2 的模态数外）：
  1. 论文 §4.2.2 写「SGD with the weighted Adam optimizer」，代码是 `torch.optim.AdamW`（带 decoupled weight decay 的 Adam），不是 SGD〔代码事实〕。
  2. 论文表 1 的迭代次数是 5000/10000/3500，代码配置里是 `epochs: 15000`（OCMR 与大腿）/`8000`（三维 CMR）。「epoch」在这里实际是「一步优化迭代」，但数字仍不一致〔代码事实〕。
  3. 论文说「A learning-rate scheduler reduces the rate when the data-consistency term stagnates」，代码是 `ReduceLROnPlateau(factor=0.75, patience=850/650)`，监控的是总损失还是数据一致项，配置里看不出来〔代码事实〕。

> [!CAUTION]
> 这套代码的「复现」含义与展开网络完全不同：**没有训练集、没有训练/测试划分、没有可比的 checkpoint**。每一例数据都从随机初始化开始优化。所以「复现表 2」= 在同一例数据上跑 3500–10000 步看显存与时间；「复现图 5」= 对 165 层逐一优化再自己写评估脚本。后者是数百个 GPU 小时级别的工程，作者显然没有把它打包进仓库。

**可复现范围**：以「读懂张量积怎么实现、把它挪到自己的问题上」为目的，这个仓库够用——`nfe.py` 只有 200 多行，`_eval_nfe` 就是一次逐维 `einsum`，`partial_jac` 用 `jacrev` 对单个一元网络求导。以「复现论文所有数字」为目的，缺评估代码、缺 CS 基线、缺配准脚本，工作量不小。

## 6. 建议阅读顺序

1. 先看 §2.2 与图 1：把「$d$ 个一元网络 → 张量积 → 求和」这条链路走顺，特别确认「方向之间没有交互」。
2. 读式 (1)–(3)：只是把经典张量积基的 $\psi$ 换成 $[\varphi_j]$，重点看注 2.3 承认的「不正交、不构成基」。
3. 跳到 §3.2 的四个正则项，每项问一句：它在哪个域、惩罚的是梯度模还是梯度平方、为什么这样选。
4. 读 §3.2 最后一段「网格偏向的随机离散化」——这是全文最像工程经验的地方，也是显存能省下来的第二个原因。
5. 看表 2：显存与时间才是这篇的主结果；再回头看 §4.3 的定性描述。
6. 最后读 §5 的三条局限（超参多、三维 CMR 单例、模态不正交），这些是后续工作的入口。

## 7. 前后关联

- **IMJENSE（文献 [9]）**：最直接的先行工作。同样用 SIREN 表示磁化强度，但线圈图用低阶多项式、且没有张量积结构、只做静态二维。本文的两处改动就是「线圈也变成神经场」与「张量积」。
- **时空 INR（文献 [8]）**：把神经场扩到动态二维，但线圈图是预计算离散数组、正则仍绑定离散形式（Casorati 低秩）。对照可见本文的两个主张——联合估计线圈、连续域正则——各自对应什么缺口。
- **SIREN（文献 [30]）**：所有一元网络的骨架。频率嵌入的「首层大、隐层小」直接来自它。
- **CineVN（61 号）**：同样面向心脏电影，但走「15 级浅展开 + 周期 CG」的训练一次、推理毫秒级路线。与本篇的「不训练、每例优化数十分钟」是速度-泛化三角的两端。
- **SDUM（39 号）**：可扩展展开的代表，用逐级线圈敏感度估计与 SWDC，规模从 42M 到 759M。它的线圈图是**学出来但仍是离散张量**；本篇是**学出来且是连续函数**。
- **HyperCMR（69 号）/ Moero（68 号）**：CMRxRecon 系的损失工程与 MoE 扩容，都属于「改已有展开网络」；本篇属于「换未知量的参数化」，不在同一坐标系里。
- **她自己的线圈图结论**：混合线圈图（局部 + 全局）对精度影响最大。本篇给的是一个极端答案——完全放弃「预估计线圈图」，改为联合优化连续函数。是否值得，取决于她能否接受逐例优化的时间成本。

## 8. 链接

- 论文（arXiv v1）：<https://arxiv.org/abs/2605.08275>
- arXiv HTML 全文：<https://arxiv.org/html/2605.08275v1>
- 官方代码（Apache-2.0）：<https://github.com/RaySheombarsing/nfrecon>
- 全文中英对照精读：[/pathology-atlas/learning/nfrecon-story.html](/pathology-atlas/learning/nfrecon-story.html)
