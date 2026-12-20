# 14｜BaseRSI：让基座模型把自己验证过的 harness 免训练写进权重

**论文**：BaseRSI: Recursive Self-Improvement of a Base Vision-Language Model via Training-Free Harness Internalization，arXiv:2611.24578v2（v1 2026-11-18，v2 2026-12-01；CVPR 2027 投稿模板，未见录用证据）  
**定位**：递归自我改进（RSI）从「改外挂」走向「改权重」：外环用严格的接纳检验筛 harness 条目，内环用逐块激活差（ReGap）+ 键值神经元回归（ReKey）把条目免训练写进基座  
**精读核验**：依据 arXiv v2 的 LaTeX 源码全文（正文 §1–6、Eq.1–11、Table 1–2、Figure 1–5 与附录 A–G）与官方仓库 `beita6969/BaseRSI` 固定提交 `4810004`（只核对了目录结构与 README，未逐行读实现）整理（2026-12-08）；**未运行官方代码，未复现任何数字**，下文结果均为论文自报。

**[打开中英全文对照精读页](/pathology-atlas/learning/basersi-story.html)** — 正文与附录逐段双语对照，含全部公式、图表、证明与案例研究。

## 原文摘要

> Recursive self-improvement (RSI) is moving from the harness of prompts and tools around a base model toward the model itself. However, existing RSI still faces key challenges, including *harness-bound gains* that stay outside the base model, *black-box supervision* that reads only the model's outputs, and *imprecise edits* whose site and strength are fixed in advance. To address these challenges, we propose BaseRSI, a new paradigm of *Recursive Harness Internalization*: the base model improves its harness, then writes what the harness adds into its own weights through training-free edits, round after round on its own responses. To support this paradigm, we introduce *ReGap*, a mechanism that supervises every transformer block with the high-dimensional activation difference that the harness makes at that block alone, and updates the block's weights along this signal in a low-dimensional subspace. Building on this mechanism, we further propose *ReKey*, an algorithm that writes this signal by regression into a few key–value neurons of every block, and measures the site and strength of each edit on the model's own responses. Moreover, the base model fills every role of this recursion with forward passes alone, and its edits, written at different sites, compose in one checkpoint without refitting. Experimental results on ten visual reasoning benchmarks show that BaseRSI consistently improves a base vision-language model both in distribution and on held-out benchmarks. Our code is available at https://github.com/beita6969/BaseRSI.

*来源：arXiv:2611.24578v2 LaTeX 源码 `sections/00_abstract.tex`，逐字原文。*

## 中文摘要

> 递归自我改进（RSI）正在从基座模型外围由提示词与工具构成的 harness，转向模型本身。然而，现有 RSI 仍面临几个关键挑战：*受限于 harness 的增益*停留在基座模型之外；*黑盒监督*只读取模型的输出；*不精确的编辑*其位置与强度是事先固定的。为应对这些挑战，我们提出 BaseRSI，一种*递归 harness 内化*的新范式：基座模型改进自己的 harness，然后通过免训练编辑把 harness 所增添的东西写进自己的权重，在自己的回答上一轮又一轮地进行。为支撑这一范式，我们引入 *ReGap*：一种机制，用 harness 仅在某个 Transformer 块上造成的高维激活差来监督每一个块，并在低维子空间中沿此信号更新该块的权重。在此机制之上，我们进一步提出 *ReKey*：一种算法，通过回归把这一信号写进每个块的少量键值神经元，并在模型自己的回答上实测每次编辑的位置与强度。此外，基座模型仅用前向传播就承担了这一递归中的所有角色，而写在不同位置的编辑无需重新拟合即可组合进同一个检查点。在十个视觉推理基准上的实验表明，BaseRSI 在分布内与留出基准上都持续提升了基座视觉语言模型。代码见 https://github.com/beita6969/BaseRSI。

*译文：逐句对译上方原文摘要，未增删。*

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 递归自我改进正在从模型外围的提示与工具（harness）转向模型权重本身
现有做法 | 现有方法多停留在 harness 增益、只从输出做黑盒监督，或按预设位置与强度做不精确编辑
关键缺口 | harness 增益留在请求中、黑盒蒸馏慢且易学进噪声、权重编辑位置与强度不精确
本文入口 | 递归 harness 内化，用 ReGap 逐块监督与 ReKey 键值神经元回归把 harness 写进权重
```

**图意说明**：这条链把三个已有挑战分别对应到 harness 增益、黑盒监督与不精确编辑上，说明 BaseRSI 为什么要把编辑放到逐块激活层面。

### 论文框架图

```pipeline
输入 | 基座视觉语言模型、可演化的 harness 条目与基准题目
外环：harness 演化 | 模型从自身失败中提出 harness 修改，经留一基准、sign-flip 检验与 Holm 校正筛选
内环：师生对齐 | 带 harness 的模型作教师、无 harness 的模型作学生，逐轮在学生回答上迭代
ReGap 逐块监督 | 在每个块上只替换输入请求，计算教师—学生的直接激活差作为监督目标
ReKey 权重编辑 | 实测编辑位置与强度，用岭回归和降秩把激活差写入键值神经元
输出 | 免训练的权重更新，部署时不再依赖 harness 的改进模型
```

**图意说明**：外环负责筛选真正值得内化的 harness 条目，内环用 ReGap 产生逐块监督目标、ReKey 把它写成权重更新，推理时不再需要 harness。

**原图图注中译**：BaseRSI 总览。上：递归 harness 内化包含演化 harness 的外环，以及带 harness 的模型逐轮教不带 harness 的模型的内环。左：ReGap 用教师—学生差距监督每个块，并将其保持为低维更新。右：ReKey 在实测的位置与强度上把差距写入键值神经元。

## 论文 Pipeline 原图

![BaseRSI 总览（论文 Figure 3）](/papers/medical-agent/14-basersi-pipeline.png)

> **原文图注**：Overview of BaseRSI. *Top:* Recursive Harness Internalization runs an outer loop that evolves the harness and an inner loop in which the model with its harness teaches the model alone, round after round. *Left:* ReGap supervises every block with the teacher–student gap and keeps it as a low-dimensional update. *Right:* ReKey writes the gap into key–value neurons at a measured site and strength.

*图源：arXiv v2 源码 `figures/fig3_framework_d46.pdf`，按原矢量图渲染，未重绘。*

## 1. 三分钟摘要与推荐理由

> [!IMPORTANT]
> 一句话：**把「加了 harness 的自己」当老师、「没加 harness 的自己」当学生，逐块取两者激活之差，用一次岭回归写进每块几个新增的 MLP 神经元**——不做反向传播，部署时不再需要 harness。

- **问题**：harness（提示流程、工具、图像视图操作）能让 VLM 变强，但增益「住在请求里」：每次请求都要重付上下文成本，拿掉 harness 就没了；而现有把 harness 蒸进权重的方法只在输出端监督（轨迹、奖励、输出分布），慢且会把噪声一起学进去。
- **两层循环**：外环让基座从自己的失败里提 harness 条目，经「留一基准 + 按图聚类的 sign-flip 检验 + Holm 校正」筛选；内环把通过的条目写进权重，在学生自己的回答上迭代（DAgger 式）。
- **ReGap**：在老师的状态上，只把第 $l$ 块的输入请求换掉，得到该块的「直接效应」$\vec g_l$，作为该块的监督目标；所有块的差加起来恰好把学生变成老师（命题 2）。
- **ReKey**：先实测条目该写在哪（MLP 神经元还是 patch embedding），再用岭回归 + 降秩把 $\vec g_l$ 写成 $r{+}1$ 个 SwiGLU 神经元，最后用留出回答上的线搜索定步长。
- **结果（论文自报）**：Qwen3.8-27B 的 ID 平均 60.4 → 72.1，OOD 64.5 → 70.6；8 代共 269 个候选，只接纳 2 个（更细视图、计数流程）；内化成本 45.5 H800 GPU·h，流程编辑只改 0.23% 的权重。

**推荐理由**：MedRSI（12）把失败变成新工具，但新能力仍在 Agent 外面；BaseRSI 给出了「外挂增益 → 权重」的一条免训练路径，同时它的接纳检验是目前 RSI 文献里统计上最严的一版，值得单独借鉴。

## 2. 问题及研究位置

| 路线 | 代表 | 改的是什么 | BaseRSI 指出的问题 |
|---|---|---|---|
| harness 演化 | Meta-Harness、RRSI、GEPA、VideoHarness-RSI | 冻结权重外的提示/工具/程序 | 增益受限于 harness：每次请求重付、拿掉即失 |
| 模型–harness 共演化 / harness 蒸馏 | Co-evolution、SFT/RL/蒸馏类 | 权重 + harness，输出端监督 | 黑盒监督：信号要经所有块反传，慢，学进噪声 |
| 权重编辑 | ROME、MEMIT、T-Patcher、上下文压缩类 | 少数层的 MLP / 最后一层 | 编辑不精确：位置与强度按预设规则定 |
| **BaseRSI** | — | 外环演化 harness，内环逐块写进权重 | 位置、强度、监督信号都实测 |

> [!NOTE]
> 论文是**通用视觉推理**工作（BabyVision、BLINK、CharXiv 等），不是医学论文。放在医学 Agent 领域，是因为它与 MedRSI、SAGEAgent 同属「自演化 Agent」这条线，且外环接纳检验可直接迁移到医学场景。

## 3. 核心方法和数据流

核心转换：把「怎样让模型学会 harness 带来的行为」这个需要梯度训练的问题，变成「每个块需要额外输出多少」这个可以用前向传播直接读出、再用线性回归求解的问题。

```pipeline
外环：自提条目 | 原始权重的基座读自己在拟合题上的失败，写候选条目 $c=(\kappa_c,a_c)$：作用域 $\kappa_c(q)\in\{0,1\}$ 由基座当路由器回答，动作 $a_c$ 加一段流程或换更细的视图
接纳检验 | 在验证题上算每个基准的配对增益 $d_b(c)$，取「任意留出一个基准后宏平均的单侧 sign-flip $p$ 值」的最大值 $p_{\mathrm{gen}}(c)$，与 Holm 阈值 $\alpha_c$ 比较（$\alpha=0.10$）
ReGap：读逐块差 | 在老师状态上只替换第 $l$ 块看到的提示状态：$\vec g_l=F_l(\vec s^{c}_{l-1};\vec z^{c}_{l-1})-F_l(\vec s^{c}_{l-1};\vec z_{l-1})$，得到每块的 (MLP 输入, 差) 配对
ReKey：定位置 | 把学生线性注意力层的输出换成老师的，看能消掉多少 KL：$\eta(c)$ 高 → 写进 MLP 神经元；低 → 改 patch kernel $K'=B^{\top}K$（视图类条目）
ReKey：回归写入 | 每块做岭回归 $\hat W_l$，降到 $r$ 个主方向，每个方向占一个键值神经元，另一个神经元放平均差 $\vec b_l$；键 $\vec k_l$ 也用岭回归拟合，负责「何时生效」
ReKey：定强度并迭代 | 在留出学生回答上线搜索步长 $\gamma$；编辑后的学生重新作答、老师重新标注，合并全部轮次重拟合（共 3 轮）
```

### 3.1 内环目标

$$
e_n\in\arg\min_{e\in\mathcal{E}}\ \mathbb{E}_{q\sim\mathcal{Q}}\,\mathbb{E}_{y\sim\pi_{e}(\cdot\mid q)}\,\overline{\mathrm{KL}}\big(\pi^{c}_{\theta_0}\,\big\|\,\pi_{e}\big)
$$

老师 $\pi^{c}_{\theta_0}$ 是请求里带条目 $c$ 的基座，学生 $\pi_e$ 是带编辑 $e$、只看原始请求的基座；期望在**学生自己生成的回答**上取。作用域外 $c(q)=q$，同一目标自动要求编辑「别动原来的行为」。

> [!TIP]
> 为什么要在学生自己的回答上迭代：编辑会改变回答，而只在老师回答上拟合的编辑，到了学生自己的分布上会掉效果（模仿学习的协变量偏移）。论文的消融里「只用老师回答」与「迭代同样次数」相比确实更差，说明增益来自「重放谁的回答」，而不是多拟合几次。

### 3.2 ReGap：逐块的直接效应

$$
\vec g_l=F_l\big(\vec s^{c}_{l-1};\,\vec z^{c}_{l-1}\big)-F_l\big(\vec s^{c}_{l-1};\,\vec z_{l-1}\big)
$$

两项用同一组回答状态 $\vec s^{c}_{l-1}$，只差在第 $l$ 块注意力读到的提示状态（带条目 / 不带条目），所以 $\vec g_l$ 是条目**只在这一块**造成的增量，不同块的差互不重叠。它扮演了训练中梯度的角色：沿 $\vec g_l$ 走单位步长恰好消掉该块与老师的距离，而它只来自前向传播。

### 3.3 ReKey：键值神经元

$$
E_l(\vec x)=\gamma\,\omega_\beta\big(\vec k_l^{\top}\vec x\big)\sum_{i=0}^{r}\big(\vec u_{l,i}^{\top}\vec x\big)\vec v_{l,i},\qquad \omega_\beta(z)=z\,\sigma(\beta z)
$$

每一项就是一个 SwiGLU 神经元：门控支路用键 $\vec k_l$ 判断「这个位置该不该生效」，上投影读 $\vec u_{l,i}$，下投影写 $\vec v_{l,i}$。因此编辑只改每块 $r{+}1$ 个神经元，其他权重逐位不变，模型结构不变，可直接用标准推理引擎部署；不同条目占不同神经元，能叠加、也能单独删除。

| 实测量 | 怎么测 | 决定什么 |
|---|---|---|
| 位置 $\eta(c)$ | 把学生线性注意力输出换成老师的，看 KL 消掉的比例 | MLP 神经元 or patch kernel |
| 读出方向 | 岭回归 + 降秩（reduced-rank） | 每块写哪 $r$ 个方向 |
| 键 $\vec k_l$ | 岭回归区分「有差的位置」与其他位置 | 在哪些请求/位置生效 |
| 强度 $\gamma$ | 留出回答上对 $\overline{\mathrm{KL}}$ 做线搜索 | 抵消岭回归的收缩 |

## 4. 论文证据与实验范围

**设置**：基座 Qwen3.8-27B；5 个分布内基准（BabyVision、BLINK、CharXiv、VisuLogic、VLMs Are Biased）提供 640 道开发题（按图像分成 270 拟合 / 370 验证）；5 个留出基准（ChartQAPro、HallusionBench、PerceptionBench、SpatialViz、VisualPuzzles）不进任何循环；**每个测试集 128 题**，三次运行取均值。

| 方法（Qwen3.8-27B） | ID 平均 | OOD 平均 |
|---|---|---|
| 基座 | 60.4 | 64.5 |
| CoT | 62.4 | 67.1 |
| 两阶段 zoom-in | 63.4 | 68.4 |
| RRSI（最强 harness 演化） | 65.1 | 68.3 |
| SFT / GRPO | 60.9 / 61.2 | 65.1 / 63.9 |
| 仅视图编辑 | 68.0 | 68.8 |
| harness 留在请求里 | 69.6 | 68.4 |
| 输出端蒸馏（同一老师，叠在视图编辑上） | 68.9 | 67.9 |
| **BaseRSI** | **72.1** | **70.7** |

（表中 BaseRSI 的 OOD 平均写作 70.7，摘要/文中的 +6.1 按未四舍五入的均值计算。）

- **跨模型**：在 Gemma-4-31B、Qwen3.6-27B、Qwen3.5-9B 上，ID 平均分别 +11.4、+9.8、+6.0，OOD +5.3、+4.0、+2.4，30 个基准分数全部上升（附录 F）。
- **机制核验**：负号、打乱、取自别的块的差都消不掉 KL；同神经元、同键、同范数的随机编辑不改变 ID 平均；只写最后一块复原率 0.005，写全部 64 块 0.593。
- **作用域**：编辑后的模型在作用域内 32% 的回答里引用了计数流程，作用域外只有 0.5%。

> [!WARNING]
> **增益拆解**：ID +11.7 里，单是「视图编辑」（patch 16→8、图像 token 2048–4096）就贡献了 +7.6，OOD +6.1 里贡献了 +4.3。也就是说，最大的一块增益本质上是**更高的视觉分辨率**，被写进 patch kernel 和预处理配置；ReGap/ReKey 写入的「计数流程」在视图编辑之上再加 ID +4.1、OOD +1.9。读主表时要把这两部分分开看。

> [!WARNING]
> **统计口径**：每个测试集只有 128 题，单个基准的三次运行标准差多在 1–4 个点，一题约 0.8 个点。BabyVision、VLMs Are Biased 上 +16～+21 的提升远超噪声，但部分 OOD 基准上的 +3 左右只比噪声大一点。另外，外环 269 个候选只接纳 2 个，这说明门槛严，同时也意味着「递归」在这次实验里实际只走了两步。

## 5. 复现与审计重点

1. **视图编辑与推理成本**：patch 改为 8 会让图像 token 数大约翻到 4 倍，论文 Figure 4h 报告了推理成本，复现时要单独测「仅视图编辑」的延迟与显存，而不是只看「无 harness、单次调用」。
2. **接纳检验的数据隔离**：拟合题与验证题按图像划分；回归只用拟合题，岭权重、步长、复原率用拟合题里按哈希留出的折。复现需使用作者发布的开发划分（`basersi/config/development_manifest.jsonl`）。
3. **基座可得性**：Qwen3.8-27B 的线性注意力 + 全注意力混合结构是「位置」判定（$\eta$）的前提；换成纯全注意力模型时，这一判据是否仍成立论文未讨论。
4. **未确认**：Hugging Face 上 `beita6969/BaseRSI-27B` 权重与 `BaseRSI-Dataset` 由 README 声明，本站未下载核对。

## 6. 建议阅读顺序

1. §1 引言 + Figure 2：先看三条已有路线与三个挑战的对应。
2. §4.1 递归 harness 内化（Eq.3–5）：外环接纳检验和内环目标。
3. §4.2 ReGap（Eq.6–7）+ 附录 A.1：理解「逐块直接效应」为什么精确。
4. §4.3 ReKey（Eq.8–11）+ 附录 A.2–A.3：位置、回归、强度三个实测量；视图条目如何变成 patch kernel 的伴随重采样。
5. Table 2 与 Figure 5(a)：把视图编辑和流程编辑的贡献拆开看。
6. 附录 B（接纳检验与 Lemma：族错误率）、附录 G 案例研究。

## 7. 前后关联

- **前置**：MedRSI（12）——RSI 在医学 Agent 中的「快发现、慢注册」；本篇把「注册」从工具库换成了权重。
- **同期**：SAGEAgent（13）——自演化 Agent 的另一种形态（代价感知取证）。
- **方法渊源**：DAgger（在学生自己的分布上迭代）、ROME/MEMIT（MLP 作为键值记忆）、FlexiViT（patch kernel 重采样）、Holm 多重比较。

## 8. 链接

- 论文：https://arxiv.org/abs/2611.24578 （v2：https://arxiv.org/abs/2611.24578v2）
- 代码：https://github.com/beita6969/BaseRSI （核对提交 `4810004`）
- 中英全文对照精读：/pathology-atlas/learning/basersi-story.html
