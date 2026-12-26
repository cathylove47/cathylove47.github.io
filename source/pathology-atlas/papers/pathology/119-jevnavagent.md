# 119｜JevNavAgent：单次前向的 2B 看片智能体，用轨迹级 GRPO 学会“看哪、何时停”

**论文**：JevNavAgent: A Single-Forward Visual Navigation Agent with Trajectory-Level RL for Gigapixel Pathology  
**作者**：Yonghuang Wu、Zhenyang Liang、Pengfei Wang、Yize Ma、Guoqing Wu、Jinhua Yu（复旦大学）  
**发表**：arXiv:2611.28766v1（2026-11-21 首发，IEEE Transactions 投稿稿格式，录用状态未确认）  
**定位**：把 Jev（System One）“一次前向直接输出决策分布、0 个生成 token”的范式搬进千兆像素病理切片导航：2B 视觉语言模型每步只做一次前向，同时给出“读/停”“候选视野”“答案选项”三组分布，由确定性代码执行多尺度跳转；训练上先用反事实轨迹对齐（Stage-1），再用无需解码的在线轨迹级 GRPO（Stage-2）补上轨迹级信用分配与不对称停止。  
**精读核验**：2026-12-26 基于 arXiv:2611.28766v1 PDF 全文（15 页）逐节核对；论文未给出可核验的官方代码/项目链接（记为“未确认”）；数值均照录论文表格与正文，未自行运行代码或复现实验。

---

## 原文摘要

> Gigapixel whole-slide images (WSIs) exceed single-pass vision-language model (VLM) capacity at cellular resolution, while multiple instance learning (MIL) relies on exhaustive, query-agnostic offline patching without interactive cross-scale reasoning. Autonomous multi-step VLM navigation agents inspect diagnostic regions on demand, yet face two core bottlenecks: (1) multi-turn autoregressive action generation incurs heavy per-step decoding latency, throttling exploration and making online multi-trajectory agentic reinforcement learning (RL) costly; and (2) offline trajectory distillation suffers from an existential-versus-universal stopping asymmetry between positive detection and negative exclusion, inducing thumbnail and kinematic shortcuts while leaving imitation policies prone to passing through metastases without stopping. In the Jev (System One) paradigm, a model predicts distributions over predefined decision spaces in one forward pass per state (0 generated tokens) while deterministic code executes spatial navigation. On this principle, we build JevNavAgent, a 2B-parameter agent combining factorized stopping, spatial-candidate, and contextual-bilinear answer heads with overview modality dropout. We pair Stage-1 offline counterfactual trajectory alignment (mitigating depth and panning shortcuts) with Stage-2 online trajectory-level GRPO (Traj-GRPO), using decoding-free rollouts to optimize branch-level lesion discovery, in-polygon stopping, and step-wise confidence gain for VQA and screening. On Clean Visual WSI-VQA, JevNavAgent reaches 51.57% multi-scale (50.43% terminal-step) overall and 51.39% focal accuracy, outperforming frontier VLM agents and 4B–11B open-source cascades while running nearly 12× faster than frontier API agents (5.63s vs. 66.64–70.04s). On CAMELYON16, Stage-2 Traj-GRPO reaches 22.45% Official Test localization (converting 11/12, or 91.7%, of visited tumors into grounded stops) with 93.75% specificity and 69.77% slide accuracy, outperforming Stage-1 SFT under both matched stopping rules alongside zero-shot budget scaling.

*来源：arXiv:2611.28766v1 官方 PDF 摘要，逐字未删改。*

## 中文摘要

千兆像素全切片（WSI）在细胞级分辨率下超出单次前向视觉语言模型（VLM）的容量，而多示例学习（MIL）依赖穷举、与提问无关的离线切块，缺少交互式跨尺度推理。自主多步 VLM 导航智能体能够按需检查诊断区域，却面临两个核心瓶颈：其一，多轮自回归动作生成带来沉重的逐步解码延迟，既拖慢探索，也让在线多轨迹智能体强化学习（RL）代价高昂；其二，离线轨迹蒸馏会遇到“阳性检测是存在性证明、阴性排除是全称排除证明”的停止不对称，进而诱发缩略图和运动学捷径，使模仿策略容易路过转移灶却不停下来。Jev（System One）范式让模型对每个状态只做一次前向（生成 0 个 token），直接预测预定义决策空间上的分布，而空间导航由确定性代码执行。本文据此构建 2B 参数的 JevNavAgent：把停止、候选视野与上下文双线性答案三组头拆开，并加上全片概览模态丢弃。训练上把 Stage-1 离线反事实轨迹对齐（缓解深度与平移捷径）和 Stage-2 在线轨迹级 GRPO（Traj-GRPO，用无解码 rollout 优化分支级病灶发现、多边形内停止与逐步置信度增益）组合起来，服务于 VQA 与筛查。在 Clean Visual WSI-VQA 上，多尺度读出版本总体 51.57%（纯终态读出 50.43%）、局灶查询 51.39%，超过前沿 VLM 智能体和 4B–11B 开源级联，同时比前沿 API 智能体快约 12 倍（5.63 秒对 66.64–70.04 秒）。在 CAMELYON16 上，Stage-2 Traj-GRPO 在官方测试集达到 22.45% 定位率（把 11/12，即 91.7% 的“已访问肿瘤”转化为有落点的停止判断），特异度 93.75%，切片准确率 69.77%，在两种匹配的停止规则下都优于 Stage-1 SFT，并支持零样本测试时预算扩展。

## 中文图解：问题背景与论文框架

### 问题背景图

```pipeline
领域现状 | 千兆像素 WSI 的细胞级证据无法塞进一次 VLM 前向；病理医生会先看低倍概览，再放大可疑区域并沿组织边缘平移
现有做法 | MIL 离线穷举切块、与提问无关；多轮 VLM 智能体用自然语言和坐标 token 逐步生成动作；多尺度级联在固定预算下没有停止机制
关键缺口 | 多轮自回归每步都要解码几十个 token，单切片累计 66.64–70.04 秒，在线多轨迹 RL 难以承受；离线蒸馏又会学到“看缩略图、数步数、靠平移模式”的捷径
核心矛盾 | 阳性只需一次存在性证明（短轨迹即可），阴性需要多区域全称排除（长轨迹、多平移），两者深度与运动学分布天然不对称，模仿学习会路过肿瘤也不停
本文切入点 | 采用 Jev 单次前向范式：每状态 0 生成 token 输出「读/停、候选、答案」三组分布，由代码做确定性导航；再用反事实轨迹对齐和轨迹级 GRPO 校正停止与信用分配
```

**图意说明**：这条链把论文的两个瓶颈摆在一起：解码开销限制了在线 RL 的可行性，停止不对称则让离线模仿学歪。JevNavAgent 的切口同时针对这两点——先让每步决策变成一个前向的分布预测，再用两阶段训练把“看哪、何时停”学对。

### 论文框架图

```pipeline
输入 | 切片图像金字塔 $S=\{64,16,4,1\}$、临床问题 $Q$、选项 $A$；状态 $o_t$ 含全片缩略图 $I_{ov}$、最近至多 $K=3$ 张 512×512 视野、符号轨迹 $V_{1:t}$、候选池 $C_t$
环境与候选 | 确定性生成器每步给出至多 32 个候选：子象限细化 3×3、四向平移、4×4 网格上的至多 16 个组织根节点；仅屏蔽当前视野，父节点可重入
单次前向 | Qwen3-VL-2B-Instruct（冻结视觉、语言层 LoRA）对 $o_t$ 前向一次，得到隐状态 $h_t$，不生成任何文本 token
三组决策头 | 停止门输出 READ/STOP；候选评分器用 12 维几何特征与 $h_t$ 打分 softmax；答案头把选项双线性分数与语言头字母 logits 用门控混合
推论阶段 | 命中高倍且肿瘤支持条件则 Positive 停止；访问足够多分离区域且停止概率过阈则 Negative 停止；否则跨区域切换根节点
输出与训练 | 输出诊断答案或阳性/阴性及落点；Stage-1 反事实对齐做停止解耦 SFT，Stage-2 用强制 READ 的无解码 rollout 做轨迹级 GRPO
```

**图意说明**：上半部分是推理时的数据流：代码负责候选生成和尺度跳转，模型只做一次前向给三类分布。下半部分是两个训练阶段：先靠语料构造和停止解耦监督去掉捷径，再靠在线多轨迹 rollout 把“到达肿瘤后停下”的轨迹级信用补上。

---

## 1. 三分钟摘要与推荐理由

**一句话结论**：JevNavAgent 用“2B VLM 一次前向出分布 + 确定性代码导航”替换了多轮 VLM 智能体的自回归动作解码，并把 WSI 导航重新表述成带非对称停止的多尺度主动感知问题，再用反事实轨迹对齐和轨迹级 GRPO 同时解决捷径学习和停止转化。

它解决了什么，可以拆成三个对照：

- **对多轮 VLM 智能体（PathAgent 等）**：不再每步生成坐标串和自然语言反思。论文报告前沿 API 智能体单切片需 66.64–70.04 秒，JevNavAgent 为 5.63 秒，约快 11.8–12.4 倍（摘要、Fig. 1a、Table II）。省下的解码时间既换来多区域复核，也让在线多轨迹 RL 在单卡数小时内可跑（Sec. IV-A3）。
- **对固定预算多尺度级联 / 检索式导航（PLIP 级联等）**：那些方法“没有停止头”，B=12 时会把 12 次读取全部用完（Table IV 的 Fixed-B 行均为 12.00/12.00）；前沿多轮智能体又会在 3.5–4.4 次读取后草率停止，阴性特异度只有 27.50%–52.17%。JevNavAgent 的停止门学出不对称停止：Test 上阳性平均 10.29 次、阴性 11.75 次（Fig. 1b、Table IV）。
- **对普通离线行为克隆（含它自己的 Stage-1 SFT）**：离线模仿能覆盖肿瘤（Visited Hit 22.45%）却常常不停（只把 5/11 转为定位命中，10.20% Loc Hit）。Stage-2 Traj-GRPO 用分支级病灶发现、多边形内停止和良性卵泡硬负例三条奖励把转化率拉高到 11/12（91.7%），Test 定位 22.45%、切片准确率 69.77%（Table IV Calib. 行；Online 行 Strict Loc+Spec 67.44%）。

**推荐等级**：对做 WSI Agent、病理 VQA、主动视觉与“推理效率 + RL 后训练”的读者，**必读**；对只想拿现成基线跑分类的读者，可先读 §1、§3.1–3.2 与 §4 的表 II、IV，再决定是否深入 RL 部分。

**建议投入方式**：第一遍读 Sec. III-A/B 与 Fig. 2(a)，搞清“单次前向三组头 + 代码导航”的接口；第二遍读 Sec. III-C/D 的语料构造和奖励公式，同时把 Table VI、VII 当作捷径诊断证据；最后对照 Table II、IV、V、VIII，注意 Online 与 Calib. 两种停止规则、纯 Step-T 与多尺度读出之间的口径差异。不要跳过 §5 的审计点。

> [!IMPORTANT]
> 这篇最值得带走的不是某个涨点，而是一个结构性判断：**把“动作生成”从自回归 token 解码里拿出来，变成预定义决策空间上的一次前向分布预测，同时把“何时停”当作存在性与全称性不对称的轨迹级信用问题来训练**。前一半买来了效率与在线 RL 的可行性，后一半才是阴性特异度与定位转化的来源。

## 2. 问题及研究位置

### 2.1 论文要解决的问题

【原文】摘要与引言将瓶颈归纳为两条：多轮自回归动作生成的逐步解码延迟让探索变慢、让在线多轨迹智能体 RL 变贵；“离线轨迹蒸馏存在阳性检测与阴性排除之间的 existential-versus-universal 停止不对称”，并造成 thumbnail 与 kinematic 捷径（Abstract；Sec. I）。

这两条在论文里不是泛泛而谈，而被具体观测到：

- **延迟**：前沿 API 智能体单张切片累计 66.64–70.04 秒；论文在 CAMELYON16 Test 上观察到前沿智能体阳性/阴性都只看约 3.5–3.6 次就停（Fig. 1b、Table IV）。
- **停止不对称与捷径**：阳性判别只需一个高倍视野验证病灶；阴性判别要在多个区域都排除。未对齐的语料里，阳性轨迹往往更短（$t\in\{3,4\}$），阴性轨迹更长并带侧向平移，学生模型于是把“步数少”或平移模式当成标签捷径。Table VII 的消融直接呈现了这三种失败：只训阳性（Pos-Only）特异度 0.00%；未对齐蒸馏（Unaligned）把侧向平移全留给阴性，阳性定位退化到 13.04%；在中间 READ 步也给“Negative”监督（READ-Neg）则阳性敏感度塌到 0.00%。
- **轨迹级停止缺口**：即使做了反捷径对齐，逐状态模仿仍缺轨迹级信用。Stage-1 SFT 在 Test 上“已访问肿瘤”22.45%，但转成落点停止的只有 5/11（10.20% Loc Hit），正文称策略“偶尔会读过肿瘤焦点”（Sec. IV-C1）。

用主动感知的语言，论文把 WSI 解读形式化为一个部分可观测马尔可夫决策过程（POMDP）：智能体在 $S=\{64,16,4,1\}$ 四层图像金字塔上逐步选视野，预算 $B$ 封顶，最终必须决定 READ 或 STOP，并在 STOP 时给出答案或阳性/阴性。关键点在于：策略本身看不到剩余预算计数器，也看不到查询类别（Sec. III-A3、Sec. IV-A）。

### 2.2 学习问题形式化

| 要素 | 论文中的定义 | 原文位置 |
|---|---|---|
| 状态观测 $o_t$ | 全片缩略图 $I_{ov}$、最近至多 $K=3$ 张 512×512 裁片、符号视野轨迹 $V_{1:t}$、候选池 $C_t$、问题 $Q$、选项 $A$；另有切片几何元数据（像素尺寸、μm/pixel） | Sec. III-A1, Eq. (2) |
| 动作空间 | 离散 $\{\text{READ},\text{STOP}\}$；READ 时从候选 $c_i\in C_t$ 选下一个视野（来自至多 $N_t\le 32$ 个候选）；STOP 时输出选项或阳性/阴性 | Sec. III-A2, III-B |
| 状态转移 | 确定性生成器 $G(V_{1:t},I_{ov})$ 产生子象限细化、四向平移与跨区域根提案；仅屏蔽当前视野，粗父节点可重入（Unrestricted Parent Re-Entry） | Sec. III-A2 |
| 监督来源 | 离线：WSI-VQA 用 PLIP 做尺度感知树搜索与 DAgger 式干扰恢复路线；CAMELYON16 用带标注保护的 GPT-6.1-Terra 轨迹加合成路线。在线：仅用任务级答案/肿瘤多边形构造分支奖励、停止对齐与硬负例 | Sec. III-C1, III-D |
| 预测粒度 | WSI 级选择题（$M=4$）或切片级二分类（阳性/阴性）；同时要求定位落点（高倍视野中心在多边形内且 512×512 肿瘤面积分数 $\ge 0.25$） | Sec. IV-A2, IV-A2b |

### 2.3 在方法谱系中的位置

论文 Related Work 把 WSI 解读分成三类，JevNavAgent 站在它们的交叉处：

1. **MIL 与全片基础模型**（ABMIL、CLAM、TransMIL、HIPT、CTransPath、UNI、CONCH、Prov-GigaPath）：离线预抽取固定 patch 特征再做聚合，没有按提问在线获取新高倍视野的能力（Sec. II-A）。
2. **病理 VLM 与全片 VQA**（PLIP、Quilt-LLaVA、PathChat、MedGemma、Patho-R1、WSI-VQA、SlideChat）：多在预裁剪 ROI 或离线 patch 嵌入上作答，不能主动决定“下一处放大哪里”；直接看低分辨率全片概览时，小病灶不可见且会出现肯定偏置（Sec. II-B）。
3. **主动视觉导航与单次前向决策**：一条线是检索/扫描级联（PLIP + 终端 VLM、PathNavigate）与多轮自回归智能体（PathAgent），另一条线是 TypeSafe AI 的 Jev 范式（Jevons paradox 的命名来源：去掉自回归解码后单步成本足够低，使多区域复核与多轨迹 RL 反而可行）。JevNavAgent 把 Jev 与 POMDP 多尺度导航结合，是“病理主动导航 + 单次前向决策 + 在线 agentic RL”的合流点（Sec. I、II-C）。

与同主题工作的区别可归结为：**PathAgent 类方法把“思考”写在 token 里，JevNavAgent 把“思考”压在隐状态 $h_t$ 与三组轻量头的分布里；多尺度级联在固定 B 下没有停止机制，JevNavAgent 把停止当成可学习的一等决策。**

## 3. 核心方法和数据流

先把核心转换说白：**它把一个“多轮生成坐标与反思文本”的对话式看片问题，转化成一个“每步一次前向预测三个预定义分布 + 确定性代码做空间调度”的 POMDP 控制问题**。因此推理不再有解码延迟，训练也能在单卡上反复采样整条轨迹。

### 3.1 确定性多尺度环境

```pipeline
金字塔 | 四级下采样 $S=\{64,16,4,1\}$，对应约 0.625×、2.5×、10×、40×（0.25 μm/pixel）
视野参数 | 每步视野 $v_t=(x_t,y_t,s_t,b_t)$；$(x_t,y_t)$ 为 level-0 归一化中心，$s_t\in S$ 为下采样因子，$b_t$ 是 512×512 裁片的 level-0 像素框（越界白填充）
状态观测 | $o_t=(I_{ov},\{I_k\}_{k=\max(1,t-K+1)}^{t},V_{1:t},C_t,Q,A)$：全片缩略图（≤1024×1024，像素上限 262,144）+ 至多 $K=3$ 张最近裁片 + 符号轨迹 + 候选集 + 问题与选项
候选生成 | $t\ge1$ 时：子象限 3×3 细化（尺度再降 4 倍）与四向平移（半步长 256 像素）；所有步：4×4 缩略图网格上按组织掩码取至多 $N_{\text{root}}=16$ 个根节点；$N_t\le32$
父节点重入 | 生成器只屏蔽当前所站视野 $v_t$（按量化框键去重），不屏蔽曾访问的粗父节点，因而可回到 $s\in\{64,16\}$ 探索其余子象限
预算解耦 | 环境外部记录 $B-t$，并在安全边界把 $C_B$ 置空；序列化给模型的文本 prompt 不包含剩余步数字段，避免策略把“计数耗尽”当作停止线索
```

**图意说明**：环境把“看哪里”拆成规则化的候选提议，模型无需从全空间回归坐标；同时不把预算喂给策略，使同一个 checkpoint 能在测试时改变 $B$（Table V）。

> [!TIP]
> **为什么去掉了剩余步数？** 这是防捷径的细节：如果 prompt 里写“还剩 2 步”，模型可以学会“数到 0 就停”而不看组织。把预算 enforcement 留给外部 wrapper，预算从训练时的固定值变成推理时可调的旋钮——Table V 的零样本预算扩展（$B\in\{4,6,8,10,12\}$）就建立在这个解耦上。

### 3.2 单次前向决策架构

```pipeline
编码 | Qwen3-VL-2B-Instruct（28 层，$d=2048$，冻结视觉塔，语言层 LoRA：$r=16,\alpha=32$，dropout 0.05）读取 $o_t$，得到末层终末非填充 token 的隐状态 $H_{\text{last}}$，再 $h_t=\mathrm{LayerNorm}(H_{\text{last}})$
提示近因 | 每张裁片前加“放大倍率 + 四舍五入中心”前缀；用户文本末尾重锚定已访问尺度列表 $(s_1,\dots,s_t)$、问题 $Q$ 与带字母序的选项 $\{“A”:a_1,\dots\}$
停止门 | 线性分类头输出 READ/STOP 两类 softmax：$p_{\text{type}}(a_t^{\text{type}}\mid o_t)=\mathrm{Softmax}(W_{\text{type}}h_t+b_{\text{type}})$
候选评分 | 每个 $c_i$ 取 12 维几何特征 $\phi(c_i)$（中心、$\\log_4 s_i$、归一化框、缩略图组织比例、相对当前视野的偏移、是否根节点、相对尺度步），偏移经 tanh 后由两层 GELU MLP 与 $h_t$ 的线性查询做缩放点积，对 $C_t$ 取 softmax
答案头 | 对选项文本做 Layer-0 输入嵌入均值 $e(a_j)$，与 $h_t$ 做双线性打分 $z_{\text{bil}}$；再与语言头字母 logits $\ell_{\text{LM}}(\nu_j)$ 均值中心化后按门控 $g_t$ 混合，输出 $p_{\text{ans}}$ 与 $p_{\text{cand}}$
```

**图意说明**：三组头都从同一个 $h_t$ 读出、每个状态只做一次多模态前向，生成 0 个 token。候选是“几何打分”而不是生成坐标，答案既保留上下文化的隐状态，又不丢掉预训练语言头对选项字母的先验。

**停止门（Eq. 3）**：

$$
p_{\text{type}}(a_t^{\text{type}}\mid o_t)=\operatorname{Softmax}\left(W_{\text{type}}h_t+b_{\text{type}}\right),\qquad W_{\text{type}}\in\mathbb{R}^{2\times d},\ b_{\text{type}}\in\mathbb{R}^2 .
$$

这个式子实际就是拿 $h_t$ 做一个二分类线性层，输出“继续读（READ=0）”与“停止（STOP=1）”的概率。去掉它，智能体没有终止决策，就退化成固定预算的扫描器。

**候选评分（Eq. 4–5）**：

$$
s_{\text{cand}}(c_i\mid o_t)=\frac{\psi_{k,c}\!\left(\tilde{\phi}(c_i)\right)^{\top} q_c(h_t)}{\sqrt{d_{\text{proj}}}},\qquad
p_{\text{cand}}(c_i\mid o_t)=\frac{\exp s_{\text{cand}}(c_i\mid o_t)}{\sum_{j=1}^{N_t}\exp s_{\text{cand}}(c_j\mid o_t)} .
$$

其中 $\tilde{\phi}(c_i)$ 是 12 维几何特征（对相对偏移 $\Delta x_i,\Delta y_i$ 先做 $\tanh$），$\psi_{k,c}:\mathbb{R}^{12}\to\mathbb{R}^{d_{\text{proj}}}$ 是两层 GELU MLP（$d_{\text{proj}}=256$），$q_c(h_t)=W_{q,c}h_t+b_{q,c}$ 是由当前隐状态生成的查询。它做的是“用当前看到的东西去给候选视野排序”：候选不是从全片里自由回归，而是在 $C_t$ 内做带几何先验的指针选择。若去掉候选头，READ 动作无从选择，只剩随机或固定扫描。

**门控上下文双线性答案头（Eq. 6–7）**：

$$
z_{\text{bil}}(a_j\mid o_t)=\frac{\left(W_{k,a}e(a_j)+b_{k,a}\right)^{\top}\left(W_{q,a}h_t+b_{q,a}\right)}{\sqrt{d_{\text{proj}}}},
$$

$$
z_{\text{ans}}(a_j\mid o_t)=(1-g_t)\,z_{\text{bil}}(a_j\mid o_t)+g_t\,\tilde{\ell}_{\text{LM}}(\nu_j),\qquad
\tilde{\ell}_{\text{LM}}(\nu_j)=\ell_{\text{LM}}(\nu_j)-\frac{1}{M}\sum_{m=1}^{M}\ell_{\text{LM}}(\nu_m),
$$

$$
g_t=\sigma\!\left(w_g^{\top}h_t+b_g\right),\qquad p_{\text{ans}}(a_j\mid o_t)=\operatorname{Softmax}_j\left(z_{\text{ans}}(a_j\mid o_t)\right).
$$

第一式让 28 层上下文化的查询 $h_t$ 与 Layer-0 的选项嵌入 $e(a_j)$ 做双线性匹配；第二式把它的分数与语言头在选项字母 token $\nu_j$ 上的 logits 混合，$g_t$ 是依样本变化的门（$w_g,b_g$ 零初始化，因此初始 $g_t=0.5$）。第三式把选项分数变成概率。它解决了“纯静态选项嵌入缺少上下文”与“纯语言头字母先验缺少视觉条件”的两难：前者是 $M_0$ 基线，会 98.58% 保持 Step-0 预测不变；后者会忽略新看到的高倍证据。去掉这项混合，就退回静态双线性头。

**全片概览丢弃（Eq. 8）**：

$$
\tilde{I}_{ov}=
\begin{cases}
I_{\text{gray}}, & \xi=1,\\
I_{ov}, & \xi=0,
\end{cases}
\qquad
\xi\sim\operatorname{Bernoulli}\!\left(p_{\text{drop}}\cdot \mathbb{I}[a_t^{\text{type}*}=\text{STOP}\wedge t\ge 1]\right),\ p_{\text{drop}}=0.5,
$$

其中 $I_{\text{gray}}$ 是 384×384 的 (210,210,210) 中性灰图。它只在 Stage-1 SFT 的终态 STOP 且已至少看过一张裁片时以 0.5 概率替换缩略图；READ 态与 Stage-2 rollout 始终保留缩略图。作用是逼答案读出头依赖新取得的高倍证据，而不是每次回看缩略图抄 Step-0 答案。

> [!NOTE]
> 这三件套（门控双线性答案头 + 放大倍率/尾部重锚定提示 + 概览丢弃）合起来把 Step-0/Step-T 预测“刚性”从 98.58% 压到 58.69%（M3；Sec. I 贡献 1，Table VI）。但 Table VI 同时显示 M2/M3 单独使用时 $\Delta_{\text{zoom}}$ 为负（−8/−6）：打破缩略图依赖还不够，必须配合对齐语料才能把“会改答案”变成“改对答案”。

### 3.3 Stage-1：离线反事实轨迹对齐

```pipeline
起什么语料 | WSI-VQA：无区域标注，用 PLIP 对四叉树候选按 $(Q,a^*)$ 排序，尺度相关实际像素前景阈值 0.03/0.12/0.25/0.25；宏观题至多 2 条到 DS=4 的路线，局灶/分级题至多 3 条到 DS=1 的路线（无合格则回退 DS=4），再加 DAgger 式低排名干扰恢复路线
筛查语料 | CAMELYON16 训练切片：合并 GPT-6.1-Terra 在标注保护停止与 oracle 闭合阳性链下采集的候选偏好，以及合成的多分支与近失恢复路线；GT 多边形只用于离线构造、Stage-2 奖励与评测
阴性准入 | 每条阴性终态记录必须满足 $T\ge6$、$s_T\in\{4,1\}$，且在 DS≤4 视野中心里贪心计得至少 2 个彼此 level-0 距离 $\ge8000$ 像素的区域；否则截断到至多 3 个合规前缀或丢弃
长短与平移配平 | 在 CAM 长时域集合上按每个 $t\in\{6,\dots,12\}$ 与终态尺度 $s_T\in\{4,1\}$ 把正负停止记录配成 0.5；保留 19 条早停阳性（$t\in\{3,4\}$），加入 0–8 步良性前缀与近失边缘恢复的合成长路线
停止解耦监督 | 只用 Eq. (11)：READ 态才监督 $p_{\text{cand}}$，STOP 态才监督 $p_{\text{ans}}$，$p_{\text{type}}$ 所有状态都监督
```

**图意说明**：Stage-1 不是简单“拿轨迹做模仿”，而是先主动构造一份在停止深度、终态尺度、平移模式上正负配平的反事实语料，再只在 STOP 态监督答案头。这两步分别针对 Table VII 的 Unaligned 和 READ-Neg 两种塌缩。

**阴性准入与配平（Eq. 9–10）**：

$$
\mathcal{M}_{\text{neg}}=\left\{V_{1:T}\ \middle|\ T\ge 6,\ s_T\in\{4,1\},\ \left|R_{8000}(V_{1:T})\right|\ge 2\right\},
$$

$$
\Pr_{D_{\text{CAM}}^{\text{long}}}\!\left(Y=1,\ a_t^{\text{type}*}=\text{STOP},\ t,\ s_T\right)=0.5,\qquad \forall t\in\{6,\dots,12\},\ s_T\in\{4,1\}.
$$

第一式中 $|R_{8000}(V_{1:T})|$ 是按 level-0 坐标中至少相隔 8000 像素贪心计数得到的已访问高倍（DS≤4）区域数；它要求阴性停止必须真的覆盖多个分离区域，防止“随便看一眼就判阴性”。第二式把长时域、各终态尺度上的正负停止语料配成 1:1；正文报告配平后（64,16,4）模式的阳性:阴性停止数为 113:125、（16,4,1）为 26:23、侧向平移（16,4,4）为 12:13。

**停止解耦 SFT 损失（Eq. 11）**：

$$
\mathcal{L}_{\text{SFT}}(\theta)=
\mathcal{L}_{\text{CE}}\!\left(p_{\text{type}}(o_t),a_t^{\text{type}*}\right)
+\mathbb{I}[a_t^{\text{type}*}=\text{READ}]\,\mathcal{L}_{\text{CE}}\!\left(p_{\text{cand}}(o_t),c_t^*\right)
+\mathbb{I}[a_t^{\text{type}*}=\text{STOP}]\,\mathcal{L}_{\text{CE}}\!\left(p_{\text{ans}}(o_t),y^*\right).
$$

三项分别是：每步都学的 READ/STOP 分类、只在 READ 态学的候选选择、只在 STOP 态学的最终答案。中间变量 $c_t^*$ 为目标候选索引，$y^*$ 为正确选项。为什么解耦关键？正文指出 CAM 训练记录中 87.5%（2,450/2,799）是到达肿瘤前的中间 READ 记录并带阴性字段标签；若在这些步也监督答案头为“Negative”，阳性敏感度会塌到 0（Table VII Row 3）。去掉这个解耦，就退化成 READ-Neg 的 0.00% 定位、100% 特异度坍缩。

> [!WARNING]
> 论文的 Stage-1 训练语料并非纯人工轨迹：CAMELYON16 侧用了前沿 VLM（GPT-6.1-Terra）在“标注保护停止与 oracle 闭合阳性链”下采集的候选偏好加合成路线；WSI-VQA 侧用 PLIP 排序生成路线。也就是说，**Stage-1 质量依赖教师模型与 GT 多边形构造**，而 GT 多边形在推理时不可得。复现时这两部分语料生成代码与提示词是否公开，直接决定能否复刻 Table VII 的 Row 4。

### 3.4 Stage-2：轨迹级 GRPO（Traj-GRPO）

```pipeline
无解码 rollout | 从 Stage-1 参考策略 $\pi_{\text{ref}}$ 初始化；每组 $G$ 条轨迹在受限候选子集 $S_{g,t}\subseteq C_t$ 上强制 READ 到 horizon（每条 1 条贪心 + $G-1$ 条温度 0.85 采样），直接读 $q_\theta(c\mid o_{g,t},S_{g,t})$，不生成 token
两种专门化 | CAM16 版：每次更新 3 阳性 + 2 阴性 $B=12$ rollout；VQA+KL 版：每次更新 2 条 WSI $B=3$ + 2 阳性 + 1 阴性 CAM $B=6$ rollout
CAM 奖励 | 每条阳性 rollout 切成 3 步粗到细分支，$r_{\text{branch}}(b)=1.5\,\mathbb{I}[\text{Hit}(v_{\text{leaf}})]+0.8\max_{v_k\in b} f_{\text{win}}(v_k)$；对阳性分支组做组内标准化得 $\hat{A}_{\text{branch}}$
三类信用 | ① 分支发现：$\ell_{\text{br}}$ 只奖到达肿瘤的分支（$\alpha_b=0.35$，阈值 $\delta_{\text{adv}}=0.15$）；② 肿瘤支持停止：高倍阳性视野罚“不 STOP/不判阳”，零重叠良性叶罚“READ/判阳”；③ 硬负卵泡守卫：阴性 rollout 中取误报风险最高的两个高倍态，罚“继续读/不判阴”
VQA 奖励 | 每次放大转移 $r_{g,t}=2\Delta P_{g,t}+r_{\text{fg}}(I_{g,t+1})$：$\Delta P_{g,t}=p_{\text{ans}}(y^*\mid o_{g,t+1})-p_{\text{ans}}(y^*\mid o_{g,t})$，前景比例 $\ge0.25$ 奖 $+0.20$ 否则罚 $-0.40$
KL 锁与蒸馏 | CAM 版在各状态加 $\beta_c=0.05$ 的 KL（类型与答案）及候选分布 KL；VQA 版对终态和离线状态加 $1.5w_V$ 的正向蒸馏 $\mathrm{DKL}(p_{\text{ref}}^{\text{ans}}\|p_\theta^{\text{ans}})$，并优化每条 rollout 中 $|r_{g,t}|$ 最大的单次放大
```

**图意说明**：Stage-2 用“强制继续读”的 rollout 去探索“如果再多看几步会怎样”，再用组内相对优势把到达肿瘤的分支、在肿瘤内及时 STOP 的高倍态、以及会误报的良性卵泡态分别奖惩。因为无解码，这些 rollout 是纯前向，单卡可跑。

**分支奖励与优势（Eq. 12–13）**：

$$
r_{\text{branch}}(b)=1.5\,\mathbb{I}\!\left[\text{Hit}(v_{\text{leaf}})\right]+0.8\max_{v_k\in b}f_{\text{win}}(v_k),
\qquad
\hat{A}_{\text{branch}}(b)=\frac{r_{\text{branch}}(b)-\mu_{\mathcal{B}}}{\sigma_{\mathcal{B}}+\varepsilon}\,\mathbb{I}[\sigma_{\mathcal{B}}>\varepsilon],
$$

其中 $f_{\text{win}}(v)$ 是视野 $v$ 中心 512×512 level-0 评分窗内的肿瘤面积分数；$\text{Hit}(v)$ 要求中心在肿瘤多边形内、$f_{\text{win}}(v)\ge0.25$、窗口不越界且 $s\le4$；$\mathcal{B}$ 是同组阳性 rollout 的所有分支，$\mu_{\mathcal{B}},\sigma_{\mathcal{B}}$ 为分支组均值与样本标准差，$\varepsilon=10^{-5}$。它给“叶子落在肿瘤内”高分，也给“分支里曾经过肿瘤”保底分——即使后面绕回良性组织，前面找到肿瘤的分支仍得到信用。去掉分支级信用，只剩终局奖励时，路径中途的发现很难被归因。

**CAM16 轨迹级目标（Eq. 14）**：

$$
\mathcal{L}_{\text{CAM}}^{(2)}(\theta)=\frac{1}{N_{\text{terms}}}\left[
\sum_{u\in J^+}\left(\ell_{\text{br},u}+\ell_{\text{align},u}+\beta_c d_u\right)
+\sum_{u\in H^-}\left(\ell_{\text{neg},u}+\beta_c\,d_{\text{ta}}(o_u)\right)
+\ell_{\text{hit}}+0.50\,\ell_{\text{WSI}}
\right],
$$

其中 $\ell_{\text{br},u}=-\alpha_b\hat{A}_{\text{branch}}(b(u))\log q_\theta(c_u\mid o_u,S_u)$（仅 $| \hat{A}_{\text{branch}}|>\delta_{\text{adv}}$ 时非零）；$\ell_{\text{align},u}$ 在阳性 rollout 的高倍视野（$s_u\le4,t>0$）上：肿瘤支持视野（$\text{Hit}(v_u)\vee f_{\text{win}}(v_u)\ge0.30$）施加 $-1.6(1+0.5f_{\text{win}}(v_u))(\log p_{\text{type}}(\text{STOP}\mid o_u)+\log p_{\text{ans}}(\text{Pos}\mid o_u))$，零重叠良性叶施加 $-0.65\,m_u^{\text{read}}\log p_{\text{type}}(\text{READ}\mid o_u)-0.55\,\mathbb{I}[p_{\text{ans}}(\text{Pos}\mid o_u)>0.5]\log p_{\text{ans}}(\text{Neg}\mid o_u)$；$\ell_{\text{neg},u}=-0.80(m_u^{\text{read}}\log p_{\text{type}}(\text{READ}\mid o_u)+\log p_{\text{ans}}(\text{Neg}\mid o_u))$，对 $H^-$ 中误报风险 $p_{\text{stop}}p_{\text{pos}}$ 最高的两个高倍态施加；$d_{\text{ta}}(o)$ 是类型与答案分布对参考策略的 KL，$d_u=d_{\text{ta}}(o_u)+\mathbb{I}[\ell_{\text{br},u}\ne0]\mathrm{DKL}(q_\theta\|q_{\text{ref}})$；$\ell_{\text{hit}}$ 为一条离线阳性命中锚（权重 1.50 加 KL），$\ell_{\text{WSI}}$ 为一条离线 WSI-VQA 回放状态。式子的白话是：**找到肿瘤的分支要被奖励，看到肿瘤就该停并判阳，在肿瘤里继续读或把良性卵泡当阳性要被罚，同时别偏离 Stage-1 太远。**

**VQA+KL 目标（Eq. 15）**：

$$
\tilde{\mathcal{L}}_{\text{VQA}}^{(2)}(\theta)=\sum_{g=1}^{G}\left[
-w_V 0.45\,r_{g,t_g^*}\log q_{\theta,g}(c_{g,t_g^*})
+0.25\,w_V\hat{A}_g\log q_{\theta,g}(c_{g,t_g^*})
+\beta_v\,\mathrm{DKL}(q_\theta\|q_{\text{ref}})_{g,t_g^*}
+1.5w_V\,\mathrm{DKL}(p_{\text{ref}}^{\text{ans}}\|p_\theta^{\text{ans}})_{g,T}
-0.25w_V\,\mathbb{I}[I_{Gg}>0]\log p_\theta^{\text{ans}}(y^*\mid o_{g,T})
\right]
+1.5w_V\,\mathrm{DKL}(p_{\text{ref}}^{\text{ans}}\|p_\theta^{\text{ans}})_{\text{offline}},
$$

其中 $t_g^*=\arg\max_t |r_{g,t}|$ 是每条 rollout 中奖励幅度最大的单次放大转移；$\hat{A}_g$ 是回合回报 $R_g=\mathbb{I}[\hat{y}_{g,T}=y^*]+0.8\,p_{\text{ans}}(y^*\mid o_{g,T})+1.2\,I_{Gg}+r_{\text{scale}}-0.3\,\mathbb{I}[f_{g,T}^{\text{fg}}<0.15]$ 的组内标准化优势，$I_{Gg}=p_{\text{ans}}(y^*\mid o_{g,T})-p_{\text{ans}}(y^*\mid o_{g,0})$ 为截断梯度后的回合增益（$r_{\text{scale}}=0.15$ 当 $B=3$）；$w_V=1.2$，$\beta_v=0.06$。它实际是在奖励“这次放大让正确选项置信度涨得最多”的候选选择，并用正向 KL 锁住答案分布不漂。去掉 $\Delta P_t$ 的逐步信用，VQA 版的 RL 就只剩终局对错，难以定位是哪一次放大起了作用。在联合版中，它再与一个伴随的筛查项 $\tilde{\mathcal{L}}_{\text{CAM,joint}}^{(2)}$（$\alpha_b=0.45$、$\delta_{\text{adv}}=0.20$、肿瘤支持停止对 $f_{\text{win}}\ge0.25$、自适应硬负例守卫）联合优化。

### 3.5 推理期停止编排与预算扩展

论文给了两套停止规则，**读 Table IV 时必须分清**：

| 规则 | 触发条件（高倍 $s_t\le4$） | 何时判阴性 | 用途 |
|---|---|---|---|
| Online 多区域编排 | $E_+(o_t)=\mathbb{I}[(p_{\text{stop}}\ge0.50\wedge p_{\text{pos}}\ge0.885)\vee(H_t>1\wedge p_{\text{stop}}\ge0.86\wedge p_{\text{pos}}\ge0.83)]=1$ | $H_t\ge4\wedge p_{\text{stop}}\ge0.50$ 主动停阴性；否则切根继续找；$t=B$ 时 $E_+(o_B)=1$ 才判阳 | 完整的多区域推理编排 |
| Calib. 阈值读出 | 轨迹首次跨过 $p_{\text{stop}}\ge0.50\wedge p_{\text{pos}}\ge0.70$ 即停 | 同左，未判定则随轨迹终止 | 更简单的阈值规则，与 Stage-1/2 对齐比较 |

其中 $p_{\text{stop}}(o_t)=p_{\text{type}}(\text{STOP}\mid o_t)$，$p_{\text{pos}}(o_t)=p_{\text{ans}}(\text{Pos}\mid o_t)$；$H_t$ 是已访问的 $s\le4$ 且归一化欧氏距离至少 0.06 的视野的贪心计数。根切换在未访问根节点中按 $s_{\text{cand}}$ 取最大（离已访问 DS=64 中心至少 0.05），最后两视野满足 $s\le4$，或 $t\ge3$ 且 $s_t\le4$。预算扩展通过把 $B=12$ 的轨迹前缀截断到 $B\in\{4,6,8,10,12\}$ 实现；Stage-1 SFT 若在 $t=B$ 时还没停，则记为 Negative（Sec. III-E2）。

WSI-VQA 侧另有一个**多尺度读出**（Eq. 16）：

$$
\hat{y}=\arg\max_{a_j\in A}\left[(1-\alpha_{m_Q})p_{\text{ans}}(a_j\mid o_0)+\alpha_{m_Q}p_{\text{ans}}(a_j\mid o_T)\right],
$$

其中 $m_Q\in\{\text{Macro},\text{Focal}\}$ 是问题类别，$\alpha_{\text{Macro}}=0.5$ 融合全片建筑学上下文，$\alpha_{\text{Focal}}=1.0$ 保持纯 Step-T 细胞级读出。它不增加模型前向，只复用 Step-0 与 Step-T 的概率；但**需要知道查询是 Macro 还是 Focal**——论文说主动导航时策略拿不到查询类别，而 MS 读出的 51.57% 依赖这个类别门控，纯 Step-T 的 50.43% 才是完全无类别元数据的读出口径（Table II 脚注、Sec. III-E2）。

## 4. 论文证据与实验范围

### 4.1 两个基准与切分

| 基准 | 规模和切分 | 任务与指标 |
|---|---|---|
| Clean Visual WSI-VQA | 1,353 道模型审计的选择题，485 张 TCGA-BRCA H&E WSI；slide-disjoint：训练 1,002 题/332 片、验证 179 题/77 片、测试 172 题/76 片；合计 351 道 held-out 评测题（153 张未见片） | Macro-Global 207 题（142 片）vs Micro-Focal 144 题（98 片）；临床桶 A–E：分级 96、亚型 66、浸润 45、局灶存在/排除 89、多发现描述 55；总体/分桶准确率、读取步数、端到端延迟、Step-0 vs Step-T、$\Delta_{\text{zoom}}$、预测一致性、L1 信念偏移 |
| CAMELYON16 | 按官方文档排除 20 张部分标注的阳性训练片；311 张验证过的千兆像素 WSI（约 535 GiB）：训练 136（68 阳/68 阴）、Dev 46（23/23）、Official Test 129（49 阳/80 阴） | 阳性定位命中（Pos Loc Hit，要求高倍终止、中心在多边形内且 512×512 肿瘤面积分数 $\ge0.25$、且判阳）、Visited Hit（轨迹曾访问满足条件的肿瘤视野）、阴性排除特异度、Strict Loc+Spec、切片准确率、读取次数；预算 B=12 |

【原文】Table I 标题注明所有任务共享同一动作金字塔 $S=\{64,16,4,1\}$；Sec. IV-A 说明策略在主动导航中不接收查询类别元数据。CAMELYON16 的 311 张验证切片约为 535 GiB，排除 20 张部分标注片是为了避免“落在未标注转移灶却被罚成良性”（Sec. IV-A1）。

### 4.2 主结果表 II：Clean Visual WSI-VQA（351 题）

| 类别 | 方法 | 参数 | Val | Test | Total⋆ | Macro | Micro-Focal⋆ | Clin A–D | Reads | Time (s) |
|---|---|---|---|---|---|---|---|---|---|---|
| I 前沿 | GPT-6.1-Terra | — | 41.90 | 51.16 | 46.44 | 52.17 | 38.19 | 45.61 | 3.33 | 70.04 |
| I 前沿 | GPT-6.1-Sol | — | 48.60 | 51.16 | 49.86 | 53.14 | 45.14 | 50.00 | 2.69 | 66.64 |
| II 开源 ZS | Patho-R1-7B | 7B | 32.96 | 38.95 | 35.90 | 36.71 | 34.72 | 33.78 | 0.00 | 0.78 |
| II 开源 ZS | Quilt-LLaVA-7B | 7B | 37.99 | 39.53 | 38.75 | 34.78 | 44.44 | 36.15 | 0.00 | 0.68 |
| II 开源 ZS | Qwen3-VL-8B | 8B | 40.22 | 45.35 | 42.74 | 48.79 | 34.03 | 41.22 | 0.00 | 0.66 |
| III 竞争导航 | Quilt-LLaVA + TissueNav | 7B | 40.22 | 36.63 | 38.46 | 35.27 | 43.06 | 36.49 | 3.00 | 1.54 |
| III 竞争导航 | PathNavigate | 7B | 36.31 | 43.02 | 39.60 | 38.65 | 40.97 | 38.51 | 2.98 | 1.94 |
| III 竞争导航 | PathAgent | 11B | 37.99 | 42.44 | 40.17 | 47.34 | 29.86 | 39.19 | 2.98 | 3.96 |
| III 竞争导航 | Qwen3-VL-2B + PLIP | 2B | 39.66 | 50.58 | 45.01 | 51.21 | 36.11 | 45.95 | 2.98 | 1.83 |
| III 竞争导航 | Qwen3-VL-8B + PLIP | 8B | 44.13 | 49.42 | 46.72 | 51.69 | 39.58 | 44.93 | 2.98 | 1.88 |
| III 竞争导航 | MedGemma-4B + PLIP | 4B | 50.28 | 50.58 | 50.43 | 53.14 | 46.53 | 51.35 | 2.98 | 2.53 |
| IV 2B 控制 | Thumbnail-Only (Step 0) | 2B | 42.46 | 37.21 | 39.89 | 43.96 | 34.03 | 41.89 | 0.00 | 0.44 |
| IV 2B 控制 | Random-Nav | 2B | 48.04 | 48.84 | 48.43 | 47.83 | 49.31 | 51.69 | 3.00 | 1.57 |
| IV 2B 控制 | TissuePeak-Nav | 2B | 47.49 | 50.00 | 48.72 | 49.28 | 47.92 | 53.38 | 3.00 | 1.68 |
| IV 2B 控制 | SurpriseNav | 2B | 48.04 | 49.42 | 48.72 | 50.24 | 46.53 | 54.05 | 2.98 | 1.64 |
| IV 2B 控制 | PLIP-Nav | 2B | 48.04 | 50.00 | 49.00 | 49.28 | 48.61 | 53.38 | 2.98 | 1.78 |
| IV 消融 | JevNavAgent-M1 (SFT) | 2B | 46.93 | 50.00 | 48.43 | 49.76 | 46.53 | 53.38 | 3.11 | 4.78 |
| IV 消融 | JevNavAgent-M2 (SFT) | 2B | 45.25 | 50.58 | 47.86 | 47.34 | 48.61 | 52.36 | 3.13 | 4.91 |
| IV 消融 | JevNavAgent-M3 (SFT) | 2B | 43.58 | 50.00 | 46.72 | 46.86 | 46.53 | 51.35 | 3.11 | 6.21 |
| V 本文 | JevNavAgent (SFT, Step-T) | 2B | 50.84 | 48.84 | 49.86 | 50.24 | 49.31 | 53.38 | 3.09 | 5.25 |
| V 本文 | + Traj-GRPO (Step-T) | 2B | 50.84 | 50.00 | 50.43 | 49.76 | 51.39 | 53.38 | 3.05 | 5.63 |
| V 本文 | + Traj-GRPO (MS) | 2B | 51.40 | 51.74 | 51.57 | 51.69 | 51.39 | 54.73 | 3.05 | 5.63 |

*说明：Table II 不含 M0 行（M0 只在 Table VI 的放大诊断中报告 Step-0/Step-T 为 46.44/47.01）；Table II 的 M1/M2/M3 行是 SFT 消融配置；PathNavigate 与 PathAgent 是按本文统一四叉树候选池和固定步数预算适配后的结果（Table II 脚注）。⋆ 为主指标；绿色上标为相对 Qwen3-VL-8B + PLIP 的增益。Table II 的墙钟延迟在 eager-attention 评测下记录（4.78–6.21s）。*

**怎么读 Table II**：

- 纯 Step-T 的 `+ Traj-GRPO` 达 50.43%（177/351），与最强 4B 级联 `MedGemma-4B + PLIP` 的 50.43% 总体打平，但 Micro-Focal 51.39% 对 46.53%；多尺度读出 `MS` 进一步到 51.57%（181/351；Val 51.40、Test 51.74），超过表中所有基线的 Total。注意 **MS 用了查询类别门控**（Macro/Focal），而 Step-T 不用。
- 相对 8B `Qwen3-VL-8B + PLIP`，Step-T 总增益 +3.71 pp、Micro-Focal +11.81 pp；相对前沿 `GPT-6.1-Sol`，总增益仅 +0.57 pp（50.43 vs 49.86），但 Micro-Focal +6.25 pp（51.39 vs 45.14）。
- 同骨干控制（Category IV）很关键：2B Random-Nav 已把准确率从 Thumbnail-Only 的 39.89% 拉到 48.43%，PLIP-Nav 到 49.00%；说明“有高倍视野可看”本身贡献最大的一块，JevNavAgent 的增量主要在细胞级 Micro-Focal 与 Bucket D。正文也承认这一点（Sec. IV-B2）。
- 延迟：JevNavAgent 5.25–5.63 s，前沿 API 66.64–70.04 s（约 11.8–12.4×）；但比 PLIP 级联（1.83–2.53 s）慢约 2–3 倍，因为多了多步单次前向。表里的 Time 是整条 episode 的墙钟秒数。

**Table III 五桶临床细分**（351 题；A 分级 96、B 亚型 66、C 浸润 45、D 局灶存在/排除 89、E 多发现描述 55）：

| 方法 | A | B | C | D⋆ | E | A–D⋆ |
|---|---|---|---|---|---|---|
| Patho-R1-7B (ZS) | 16.67 | 63.64 | 40.00 | 26.97 | 47.27 | 33.78 |
| Quilt-LLaVA-7B (ZS) | 21.88 | 46.97 | 44.44 | 39.33 | 52.73 | 36.15 |
| Qwen3-VL-8B (ZS) | 37.50 | 62.12 | 53.33 | 23.60 | 50.91 | 41.22 |
| PathNavigate (7B) | 19.79 | 63.64 | 42.22 | 38.20 | 45.45 | 38.51 |
| JevNavAgent (SFT) | 41.67 | 62.12 | 51.11 | 60.67 | 30.91 | 53.38 |
| + GRPO (Step-T) | 43.75 | 62.12 | 44.44 | 61.80 | 34.55 | 53.38 |
| + GRPO (MS) | 42.71 | 66.67 | 48.89 | 61.80 | 34.55 | 54.73 |

D 桶是最大亮点：`+ GRPO` 61.80%（55/89），正文称比 Qwen3-VL-8B + PLIP 高 32.59 pp。但 E 桶（多发现长描述）只有 34.55%，明显低于 7B–8B 模型的 45.45%–56.36%；作者自己把这归因于多发现综合更吃语言能力而非高倍单点验证（Sec. IV-B2）。这是**任务边界**：本文方法主要补的是局部细胞级感知与排除，而不是长文本综合。

### 4.3 Fig. 1 与 Table IV：CAMELYON16 定位、排除与不对称停止

**Fig. 1（a/b）** 是全文最重要的两张图：Fig. 1a 把 WSI-VQA 准确率对单 episode 延迟画成散点，JevNavAgent + Traj-GRPO 位于左上（准确率 51.57% MS、51.39% focal，5.63 s），前沿智能体位于右侧（66.64–70.04 s）。Fig. 1b 是停止行为：在 129 张 Test 上，固定 B 管线用满 12 次读取（虚线），前沿智能体阳性/阴性都约 3.6 次就停，特异度只有 27.5%–52.2%；JevNavAgent + Traj-GRPO 在阳性上 10.29 次、阴性上 11.75 次，呈不对称停止，图中 Strict Loc+Spec 柱标注 66.7（对应 Table IV 的 Calib. 行 66.67）。

**Table IV（B=12；Dev 46 / Official Test 129）** 照录 Test 全部行与 Dev 关键行：

| Split | 方法 | 停止模式 | Pos Loc Hit⋆ | Visited Hit | Pos Recall | Neg Spec | Strict Loc+Spec⋆ | Slide Acc⋆ | Reads (Pos/Neg) |
|---|---|---|---|---|---|---|---|---|---|
| Dev | GPT-6.1-Terra | Dynamic | 17.39 | 17.39 | 95.65 | 52.17 | 34.78 | 73.91 | 3.83/4.30 |
| Dev | GPT-6.1-Sol | Dynamic | 30.43 | 30.43 | 95.65 | 52.17 | 41.30 | 73.91 | 4.43/3.57 |
| Dev | PathNavigate (7B) | Fixed-B | 0.00 | 21.74 | 100.0 | 0.00 | 0.00 | 50.00 | 12.00/12.00 |
| Dev | PathAgent (11B) | Fixed-B | 8.70 | 30.43 | 100.0 | 0.00 | 4.35 | 50.00 | 12.00/12.00 |
| Dev | MedGemma-4B + PLIP | Fixed-B | 8.70 | 30.43 | 95.65 | 13.04 | 10.87 | 54.35 | 12.00/12.00 |
| Dev | Qwen3-VL-8B + PLIP | Fixed-B | 8.70 | 30.43 | 100.0 | 0.00 | 4.35 | 50.00 | 12.00/12.00 |
| Dev | JevNavAgent (SFT, Online) | Dynamic | 30.43 | 30.43 | 47.83 | 95.65 | 63.04 | 71.74 | 9.91/11.91 |
| Dev | JevNavAgent + Traj-GRPO | Dynamic | 21.74 | 26.09 | 30.43 | 91.30 | 56.52 | 60.87 | 10.70/11.91 |
| Test | GPT-6.1-Terra | Dynamic | 18.37 | 18.37 | 73.47 | 27.50 | 24.03 | 44.96 | 3.67/3.80 |
| Test | GPT-6.1-Sol | Dynamic | 10.20 | 10.20 | 51.02 | 48.75 | 34.11 | 49.61 | 3.45/3.61 |
| Test | PathNavigate (7B) | Fixed-B | 0.00 | 22.45 | 100.0 | 0.00 | 0.00 | 37.98 | 12.00/12.00 |
| Test | PathAgent (11B) | Fixed-B | 12.24 | 26.53 | 100.0 | 0.00 | 4.65 | 37.98 | 12.00/12.00 |
| Test | MedGemma-4B + PLIP | Fixed-B | 12.24 | 26.53 | 89.80 | 15.00 | 13.95 | 43.41 | 12.00/12.00 |
| Test | Qwen3-VL-8B + PLIP | Fixed-B | 12.24 | 26.53 | 100.0 | 1.25 | 5.43 | 38.76 | 12.00/12.00 |
| Test | Random-Nav (2B) | Fixed-B | 0.00 | 4.08 | 4.08 | 95.00 | 58.91 | 60.47 | 12.00/12.00 |
| Test | Grid-Nav (2B) | Fixed-B | 4.08 | 4.08 | 53.06 | 51.25 | 33.33 | 51.94 | 12.00/12.00 |
| Test | SurpriseNav (2B) | Fixed-B | 0.00 | 22.45 | 18.37 | 86.25 | 53.49 | 60.47 | 12.00/12.00 |
| Test | PLIP-Nav (2B) | Fixed-B | 6.12 | 26.53 | 14.29 | 88.75 | 57.36 | 60.47 | 12.00/12.00 |
| Test | JevNavAgent (SFT, Online) | Dynamic | 10.20 | 22.45 | 30.61 | 88.75 | 58.91 | 66.67 | 10.16/11.45 |
| Test | JevNavAgent (SFT, Calib.) | Dynamic | 14.29 | 14.29 | 79.59 | 23.75 | 20.16 | 44.96 | 7.29/7.39 |
| Test | JevNavAgent + Traj-GRPO (Online) | Dynamic | 16.33 | 24.49 | 20.41 | 98.75 | 67.44 | 68.99 | 10.96/11.97 |
| Test | JevNavAgent + Traj-GRPO (Calib.) | Dynamic | 22.45 | 24.49 | 30.61 | 93.75 | 66.67 | 69.77 | 10.29/11.75 |

注：always-Negative 基线在 Test 上 0.00% Loc Hit、62.02% Slide Acc / Strict Loc+Spec（Table IV 脚注）。Metrics 的白话：**Visited Hit** 只看轨迹有没有经过合格的肿瘤高倍视野；**Pos Loc Hit** 还要求最终停在那里并判阳，两者之比就是“停止转化率”；**Strict Loc+Spec** 要求阳性片定位正确且阴性片排除正确（分母 129）；**Slide Acc** 是二分类准确率（阳性召回 + 阴性排除，允许阳性判对但不满足定位）。例如 Traj-GRPO Calib. 的 Visited Hit 24.49%（12/49）、Loc Hit 22.45%（11/49），转化率 91.7%（11/12）；其阴性 75/80=93.75%，Strict Loc+Spec=(11+75)/129=66.67%，Slide Acc=(15+75)/129=69.77%。

**读 Table IV 要抓的关键证据**：

1. **停止行为把“覆盖”和“转化”分开**：固定 B 的 PathAgent 在 Test 上 Visited Hit 26.53%，但 Loc Hit 只有 12.24%、特异度 0.00%——它“经过”了肿瘤但不把“经过”转成停止判断，还会把正常片全判阳。前沿 GPT 智能体相反：特异度 27.5%–48.75%，但只看 3.4–3.8 次就停，定位最高只有 18.37%。
2. **Stage-2 提升来自停止转化与硬负例抑制，而非更多覆盖**：Test 上 Stage-1 SFT 的 Visited Hit 22.45%，Traj-GRPO 24.49%（同量级），但 Loc Hit 从 10.20% 提到 22.45%（Calib.）/16.33%（Online）；良性卵泡误报被压低（Calib. 特异度 93.75%，而 SFT Calib. 只有 23.75%）。正文称训练中 $p_{\text{stop}}(\cdot\mid\text{Tumor})$ 从 70.1%（1–10 步）升到 94.9%（41–50 步，选更新 45），良性卵泡误报风险从 7.58% 降到 2.35%（31–40 步），分支搜索奖励从 0.072 升到 0.362，5.0×（Fig. 3c）。
3. **两种停止规则给出不同最优**：Online 的最高 Strict Loc+Spec 67.44%（+Traj-GRPO），Calib. 的最高定位 22.45% 与切片准确率 69.77%（+Traj-GRPO）；SFT 在 Calib. 下特异度塌到 23.75%，说明校准阈值高度依赖 RL 后的停止概率校准。摘要与贡献里的 22.45%/69.77% 对应 Calib. 行，而贡献 4 说的 67.44% Strict 对应 Online 行——**不要把它们拼成同一套配置的数字**。
4. **Dev 与 Test 的差异**：Dev（46 片）上 SFT 定位 30.43%、切片准确率 71.74% 高于 Stage-2 的 21.74%/60.87%；正文称这是 2 张切片的差异并称“split variance”。Test 上 Stage-2 反超。样本量小（Dev 23 阳/23 阴），不能把 Dev 的差距当系统性问题，也不能忽略。

### 4.4 Table V 与 Fig. 3：零样本预算扩展

| Split | B | Loc Hit⋆ | Visited | Pos Recall | Neg Spec | Slide Acc⋆ |
|---|---|---|---|---|---|---|
| Dev (46) | 4 | 8.70 | 8.70 | 8.70 | 100.0 | 54.35 |
| Dev | 6 | 13.04 | 17.39 | 17.39 | 100.0 | 58.70 |
| Dev | 8 | 13.04 | 17.39 | 17.39 | 100.0 | 58.70 |
| Dev | 10 | 26.09 | 30.43 | 43.48 | 95.65 | 69.57 |
| Dev | 12 | 30.43 | 30.43 | 47.83 | 95.65 | 71.74 |
| Test (129) | 4 | 4.08 | 10.20 | 10.20 | 97.50 | 64.34 |
| Test | 6 | 8.16 | 16.33 | 20.41 | 93.75 | 65.89 |
| Test | 8 | 8.16 | 16.33 | 20.41 | 93.75 | 65.89 |
| Test | 10 | 10.20 | 20.41 | 30.61 | 90.00 | 67.44 |
| Test | 12 | 10.20 | 22.45 | 30.61 | 88.75 | 66.67 |

这张表来自 Stage-1 SFT（2B）在 $B\in\{4,6,8,10,12\}$ 下的前缀截断评测，不是 Stage-2。Dev 上从 B=4 到 12，Loc Hit 8.70%→30.43%（+21.74 pp）、Slide Acc 54.35%→71.74%，特异度维持 95.65%；Test 上 B=4→10 单调改善（Visited 10.20%→20.41%，Slide Acc 64.34%→67.44%），但 B=10→12 出现拐点：Visited 继续涨到 22.45%，特异度从 90.00% 降到 88.75%，SFT 的 Test Slide Acc 反从 67.44% 微降到 66.67%（Sec. IV-C2）。这个拐点本身就是停止规则与预算交互的证据：**更多读取不必然更好，策略的停止校准会随预算变化**。

### 4.5 捷径诊断：Table VI、Table VII 与 Fig. 4

**Table VI（351 个 WSI-VQA case 的 episode 内放大诊断）**：

| 变体 | Step-0 | Step-T⋆ | $\Delta_{\text{zoom}}$ | Step-0/Step-T 一致率 | L1 偏移 |
|---|---|---|---|---|---|
| M0（浅层静态双线性头） | 46.44 | 47.01 | +2 | 98.58 | 0.021 |
| M1（+门控上下文头） | 46.15 | 48.43 | +8 | 64.39 | 0.375 |
| M2（+尺度/近因提示） | 50.14 | 47.86 | −8 | 76.35 | 0.318 |
| M3（+概览丢弃） | 48.43 | 46.72 | −6 | 58.69 | 0.424 |
| JevNavAgent (v5 / SFT) | 39.89 | 49.86 | +35 | 58.69 | 0.396 |
| + Traj-GRPO | 42.74 | 50.43 | +27 | 65.81 | 0.343 |

$\Delta_{\text{zoom}}=N_{0\to1}-N_{1\to0}$ 是“看后改对”减“看后改错”的净翻转数。M0 在跑了 3.12 次裁片读取后仍有 98.58%（346/351）的最终预测与 Step-0 相同，L1 偏移仅 0.021；M1 把一致率压到 64.39%、L1 偏移放大 18 倍到 0.375，净增 +1.42 pp（47.01→48.43）。但 M2/M3 单独使用时 $\Delta_{\text{zoom}}$ 为负（−8/−6），因为未对齐语料会带来噪声性的晚期修正；只有配合反事实轨迹对齐的 v5 才把净翻转做正（+35，+74 题改对、−39 题改错，准确率 39.89→49.86，+9.97 pp）。Stage-2 后 Step-0→Step-T 为 42.74→50.43（$\Delta_{\text{zoom}}=+27$，+7.69 pp）。Fig. 4a 把一致率从 98.6% 压到 58.7%–65.8%，Fig. 4b 的 $\alpha$ 扫描显示 Macro-Global 在 $\alpha=0.50$ 见顶（51.69%）、Micro-Focal 单调升到 $\alpha=1.00$（51.39%），多尺度读出的 $\alpha_{m_Q}$ 正是在拟合这两个最优点。

**Table VII（CAMELYON16 Dev 46 片，B=12 的蒸馏捷径消融）**：

| 方案 | 侧向平移 (16,4,4) 停止数 正:负 | Reads (P/N) | Loc Hit⋆ | Spec | Acc⋆ |
|---|---|---|---|---|---|
| 1. Pos-Only | 66:0 | 3.57/3.00 | 21.74 | 0.00 | 50.00 |
| 2. Unaligned | 0:70 | 3.83/8.17 | 13.04 | 30.43 | 65.22 |
| 3. READ-Neg | 12:13 | 11.78/12.00 | 0.00 | 100.0 | 50.00 |
| 4. Ours (v5) | 12:13 | 9.91/11.91 | 30.43 | 95.65 | 71.74 |

四行对应三种失败与一种修复：只训阳性→把“平移”全留给阳性（66:0），阴性全判阳（Spec 0）；直接加原始 VLM 阴性轨迹→平移模式全在阴性（0:70），学生把“步数短 $t\le4$”当阳性触发器（阳性只读 3.83 次），定位掉到 13.04%；在新初始化下做多区域排除与运动学对齐但在 READ 态也监督答案→87.5% 的态是 READ、12.5% 是 STOP（2,450 READ 对 349 STOP），阳性敏感度塌到 0.00%；从 M3 热启动、只在 STOP 态监督答案（v5）才同时得到 30.43% 定位、95.65% 特异度、71.74% 准确率。Fig. 1 与 Table VII 一起证明：**简单蒸馏之所以失败，不是因为模型容量，而是因为语料本身的停止深度与平移模式泄漏了标签。**

### 4.6 Table VIII：Stage-2 各 checkpoint 的跨任务权衡

| Stage-2 checkpoint | VQA⋆ | Focal | Loc⋆ | Spec | Acc⋆ |
|---|---|---|---|---|---|
| 1. Stage-1 SFT (v5) | 49.86 | 49.31 | 10.20 | 88.75 | 66.67 |
| 2. + GRPO (Heads) | 48.43 | 49.31 | 0.00 | 100.0 | 62.02 |
| 3. + GRPO (WiSE-FT) | 47.29 | 47.92 | 20.41 | 88.75 | 68.99 |
| 4. + GRPO (CAM16) | 46.15 | 44.44 | 22.45 | 93.75 | 69.77 |
| 5. + GRPO (VQA+KL) | 51.57 | 51.39 | 14.29 | 82.50 | 61.24 |

注：第 1–4 行是纯 Step-T VQA 准确率；第 5 行报的是查询门控多尺度读出（51.57%；纯 Step-T 为 50.43%）；第 2 行冻结整个 2B 骨干只更新决策头；第 4 行专门学 CAM16 多边形引导停止；第 5 行优化 VQA 的 $\Delta P_t$ 并加软 KL 锁。每行是单个保存的 checkpoint，不能迭加。

关键信息：冻结 2B 骨干、只训头（Row 2）在定位上 0.00%——良性卵泡在探索 rollout 中数量远多于肿瘤 patch，冻结特征迫使头把全局偏置推向 Negative；语言层 LoRA 对 Stage-2 是必需的。CAM16 专门化（Row 4）把定位从 10.20% 提到 22.45%、准确率 66.67%→69.77%，但 VQA 从 49.86% 掉到 46.15%、Focal 44.44%；VQA+KL（Row 5）把 VQA 提到 51.57%、Focal 51.39%，但 CAM16 定位只到 14.29%、特异度 82.50%、准确率 61.24%，接近 always-Negative 的 62.02%。WiSE-FT 权重插值（Row 3）在两者之间折中（Loc 20.41%、Acc 68.99%）。这就是论文结论承认的“两个任务专门化 Stage-2 checkpoint”：**没有一个统一 checkpoint 同时在 VQA 与筛查上最优**，与 [WholeSight](114-wholesight.md) 追求的“单 Agent 联合学习”形成对照。

### 4.7 定性证据（Fig. 5）

Fig. 5 给两个 held-out episode：CAMELYON16 Official Test case 016 上，+Traj-GRPO (CAM16) 从缩略图经 DS=64→16→4 钻到转移灶，Step 3 时 $P(\text{STOP})$ 从 0.1% 跳到 99.1%、$P(\text{Positive})$ 到 94.8%，立即停阳；WSI-VQA TCGA-BH-A0B5 的 Micro-Focal 题（“有无淋巴血管侵犯？A 有/B 无”）上，+Traj-GRPO (VQA+KL) 在 Step-0 误选 A（51.2% vs 44.2%），经 DS=64→16→4（10×）看到间质血管后，把正确选项 B 的置信度从 44.2% 抬到 82.3%（+38.1 pp）。这两例是示意性的，说明概率随尺度变化的机制，不构成统计证据。

## 5. 复现与审计重点

### 5.1 可复现性七维 rubric

| 维度 | 评估 | 依据 |
|---|---|---|
| 代码可运行性 | 困难 / 未确认 | 论文未给代码或项目链接；模型结构、候选生成、损失与推理规则写得较细，但从零重写工作量大（环境 + 三组头 + 两阶段训练 + 教师轨迹构造） |
| 数据可得性 | 中等 | WSI-VQA 基于公开 TCGA-BRCA 重建，但“Clean Visual WSI-VQA”的 1,353 题筛选流程和题面未确认公开；CAMELYON16 公开但 535 GiB，且需按官方文档排除 20 张部分标注片 |
| 超参完整性 | 较完整 | LoRA $r=16,\alpha=32$、dropout 0.05、AdamW lr $2\times10^{-5}$、cosine、warmup 0.05、梯度累积 4/有效 batch 4、bf16；候选数、特征维、头宽、KL 权重、阈值均有；但 Stage-2 的每任务轨迹数、horizon、采样细节部分只在正文零散给出；随机种子未报告 |
| 训练成本 | 中 | Stage-1 语料 16,635 个转移/15,875 状态/449 张训练 WSI；Stage-2 单卡 1.04 h（30 步 VQA+KL，约 0.7 h 到更新 20）与 4.18 h（60 步 CAM16，约 3.1 h 到更新 45）；未写 GPU 型号与显存 |
| 评测协议 | 中等/需细读 | 两基准、两种停止规则（Online/Calib.）、两种 VQA 读出（Step-T/MS）并列，口径不同；无置信区间、显著性检验或多种子方差；Dev 样本少 |
| 依赖环境 | 中等 | Qwen3-VL-2B-Instruct、PLIP（用于 VQA 路线构造）、GPT-6.1-Terra（用于 CAM 教师轨迹）；后两者是外部模型依赖，API 版本不可锁定 |
| 总体难度 | 困难 | 不只训一个模型，还要复现“反事实轨迹语料构造 + 停止解耦 SFT + 两套轨迹级 GRPO + 两种推理编排” |

### 5.2 论文内部口径与审计点

> [!WARNING]
> **口径 1：51.57% 与 50.43% 不是同一读出。** 51.57% 是 `+ Traj-GRPO (MS)` 用 Eq. (16) 的查询门控多尺度读出，需要 Macro/Focal 类别 $\alpha_{m_Q}$；50.43% 是纯 Step-T（$\alpha=1$ 等价），策略在导航时不接收查询类别。摘要同时给出两者；与纯 Step-T 基线比时应使用 50.43%（51.39% Focal）。Table VIII 的第 5 行也只在 MS 读出下为 51.57%。

> [!WARNING]
> **口径 2：22.45%/69.77% 与 67.44% 来自不同停止规则。** 22.45% Loc Hit、93.75% Spec、69.77% Slide Acc 是 `+ Traj-GRPO (Calib.)`；67.44% Strict Loc+Spec、68.99% Slide Acc 是 `+ Traj-GRPO (Online)`。两者同为 B=12 的 Test 结果，但触发停止的逻辑不同（Online 有多区域 $E_+$ 公式与 $H_t\ge4$ 主动阴性停，Calib. 是首次跨过 $p_{\text{stop}}\ge0.50,p_{\text{pos}}\ge0.70$ 即停）。

> [!WARNING]
> **口径 3：Dev 上 SFT 优于 Stage-2，Test 上反之。** Dev Loc Hit 30.43%（SFT）vs 21.74%（Traj-GRPO），Slide Acc 71.74% vs 60.87%；Test 则 Stage-2 全面占优。作者解释为 2 张切片的 split variance（23 张阳性），但这也提示 Stage-2 checkpoint 选择与 Dev 的关系需要核清——按论文说法，Stage-2 两个专门化 checkpoint 是在 Stage-1 上分别训练，具体 checkpoint 选择准则正文未完全说明；Table VIII 的更新 45 对应 CAM16（Fig. 3c 称“update 45 is selected”）。

> [!CAUTION]
> **公平性：PathNavigate 与 PathAgent 是被本文适配过的。** Table II 脚注明确说二者在“统一四叉树候选池 + 固定步数预算”下重跑。因此 Table II 里 PathAgent 的 40.17%/29.86% 不等于原论文设置下的成绩，不能拿来批评原作者；但反过来，固定预算确实去掉了原智能体的停与动态缩放优势，这也是本文的“受控环境比较”。类似地，Table IV 里把所有 Fixed-B 管线都设成用满 12 次读取，这对原本没有停止头的方法是其原貌，但和 Dynamic 方法（前沿 API 智能体）的读取数不可直接等量比较。

> [!CAUTION]
> **基线读取数与信息量不一致。** Table II 的 Thumbnail-Only 与开放 VLM ZS 行 Reads=0，Time 仅 0.44–0.78 s；PathAgent 3.96 s；JevNavAgent 5.25–5.63 s。本文自己比 PLIP 级联（1.83–2.53 s）慢，但 11.8–12.4× 的“快”是对 66–70 s 的前沿多轮 API 智能体而言。论文没有给出每步前向的 GPU 型号、批大小与显存，也未单独报告 Stage-1 训练耗时。

### 5.3 局限与威胁结论的因素

1. **只有乳腺队列**：WSI-VQA 来自 TCGA-BRCA，CAMELYON16 是乳腺癌腋窝淋巴结转移；结论作者自己承认“breast-only cohorts”（Conclusion）。跨器官、跨染色、跨扫描仪的泛化没有实验，不能从这两基准推出通用病理导航能力。
2. **微转移定位瓶颈**：正文明确说“定位小于 2 mm 的微转移（Test 27 张，占切片面积 <0.01%）在 12 次读取预算内是主要物理瓶颈（0.00% 定位）”。也就是说，即使总体定位 22.45% 不低，真正难的亚毫米病灶基本没被抓住；“22.45% 定位”主要来自较大转移灶（Table IV 正文称 Calib. 的宏转移定位 50.00%，11/22，SFT 22.73%）。临床筛查若看微转移，这个数字不够。
3. **两个任务专门化的 Stage-2 checkpoint**：CAM16 专门化伤 VQA（46.15% vs SFT 49.86%），VQA+KL 专门化伤筛查（Loc 14.29%、Acc 61.24% 接近 always-Negative 62.02%）。论文结论把它列为 limitation；对“一个 Agent 多任务”的目标，目前要按任务切换权重/读出。
4. **Stage-2 依赖 Stage-1 与教师轨迹构造**：CAM 训练语料用 GPT-6.1-Terra 在标注保护下采集的偏好 + 合成路线；WSI-VQA 用 PLIP 树搜索。换教师或换数据，Table VII 的配平与 v5 效果能否保持未知。没有消融把“教师偏好”和“合成路线”分开。
5. **统计可靠性**：没有报告随机种子、多次训练方差或置信区间；Test 129 片中阳性 49、阴性 80，单个切片约 0.78/1.25 个百分点；Dev 只有 46 片，正文自己用“2 张切片”解释 Stage-2 的 Dev 差异。Table VIII 的各行是不同 checkpoint 的单次评测，缺少重复实验支撑“WiSE-FT 更平衡”这类细粒度结论。
6. **表 VI 的 Step-0 下降与 dropout 的评测口径**：v5 的 Step-0 准确率 39.89% 恰好等于 Table II 的 Thumbnail-Only 39.89%，比 M0 的 46.44% 低 6.55 pp；论文用“Step-T 提升”和 $\Delta_{\text{zoom}}$ 解读，但 Step-0 评估时概览丢弃是否开启、v5 是否因此在缩略图-only 上更弱，正文未展开。读 $\Delta_{\text{zoom}}$ 时应同时看绝对准确率，而不是只看净翻转。
7. **VQA 的 E 桶与多发现综合**：E 桶 34.55%，低于 7B–8B 通用模型；作者承认该场景更依赖语言能力。这意味着方法并不提升所有病理 VQA，而是主攻细胞级局灶感知与排除。
8. **代码未确认**：论文没有公开仓库链接。按仓库规范记为“未确认”，不做猜测。

## 6. 建议阅读顺序

1. **摘要 + Fig. 1 + Fig. 2**：先抓住两个瓶颈（延迟、停止不对称）和“单次前向三组头 + 代码导航”的整体图。Fig. 2(a) 的框图对应 §3.2，Fig. 2(b)(c) 对应 Stage-1/Stage-2。
2. **Sec. III-A/B + Eq. (2)–(8)**：精读环境状态 $o_t$、候选生成、预算解耦与三组头，尤其 Eq. (7) 的门控混合和 Eq. (8) 的概览丢弃。配合 §3.1–3.2 的 pipeline。
3. **Table II + Table III + Table VI**：看 VQA 主结果与 Step-0/Step-T 捷径诊断，理解“为什么单靠架构变化不够，要配合语料对齐”。
4. **Sec. III-C/C1–C3 + Eq. (9)–(11) + Table VII**：读停止不对称如何被形式化为 $\mathcal{M}_{\text{neg}}$ 与 Eq. (10) 的配平，再看四种训练机制的消融（Table VII）。
5. **Sec. III-D + Eq. (12)–(15) + Fig. 3c + Table VIII**：如果关心 RL，逐项对照分支发现、肿瘤支持停止、硬负卵泡守卫与 VQA 置信度增益；Table VIII 的跨任务权衡必须一起看。
6. **Sec. III-E + Table IV + Table V**：区分 Online 与 Calib.、Step-T 与 MS，读预算扩展的拐点（B=10→12）。
7. **Sec. IV-A（数据切分与指标定义）+ Sec. V（局限）**：最后回看数据排除与指标语义，核对“22.45% 定位”“69.77% 切片准确率”“91.7% 转化率”的分母。

## 7. 前后关联

**与 WSI Agent 主线的关系**：

- **[PathAgent](112-pathagent.md)（ECCV 2026）**：零训练的 Navigator → Perceptor → Executor 多轮智能体，靠自然语言反思和生成的坐标逐步取证据。JevNavAgent 的 Sec. II-C 把 PathAgent 当作多轮自回归的代表，并在统一候选池 + 固定预算下重跑；Table II 中 PathAgent（11B 适配版）40.17% Total / 29.86% Micro-Focal、3.96 s，JevNavAgent（2B）50.43% / 51.39%、5.63 s。两者对照体现“生成式多轮反思 vs 单次前向分布决策”的取舍：前者能生成可读推理，后者更快、可在隐空间直接 RL，但不再有文本证据链。
- **[AdaptivePath](104-adaptivepath.md)**：把 Navigator 抽出来用 PPO 训练，仍保留下游零样本 VLM/LLM 审议。JevNavAgent 不单独训练 Navigator，而是把候选打分、停止与答案放进同一 VLM 的同一个前向，再用轨迹级 GRPO 联合优化。
- **[WholeSight](114-wholesight.md)（arXiv 2026-12）**：在交互式 WSI 环境里用 SFT + 在线 RL 让单一多模态 Agent 联合学区域搜索与高倍检查，目标是统一多任务。JevNavAgent 同样用 SFT + 在线 GRPO，但动作空间是预定义分布、每步 0 token；Table VIII 显示它目前仍需两个任务专门化 checkpoint，正留下“统一多任务 RL”的方向（与 WholeSight 的动机相同、实现路径不同）。
- **[QCAgent](116-qcagent.md)**：零训练、清单驱动的报告质控 Agent，迭代审核—检索—重看；它复用现成 VLM（PRISM/CONCH/Patho-R1）做报告生成质检，和 JevNavAgent 的“可学习导航 + VQA/筛查”不同任务。两者共同点是都把“证据获取”放在闭环里；QCAgent 靠规则与检索，JevNavAgent 靠一次前向分布与 RL。
- **[PathGrow](117-pathgrow.md)**：把单病例反馈升级为跨病例可复用经验，测试时冻结权重；与 JevNavAgent 的“在线更新权重”路线相对。

**与病理推理/RL 的关系**：

- **[Patho-R1](111-patho-r1.md)（AAAI 2026）**：在给定图像上训练单轮生成式推理（GRPO / DAPO）。JevNavAgent 把 GRPO 用于多步选区和停止（Sec. II-C）。论文报告 Patho-R1-7B 零样本总准确率为 35.90%（Table II），D 桶为 26.97%（Table III）。两套系统的输入和训练不同，这个比较不能单独量出主动导航的贡献。
- **MIL / 全片表征**（如 [WSI-FiVE](12-wsi-five.md)、[SlideChat](16-slidechat.md)、[DSMIL](03-dsmil.md)）：这些固定离线特征或一次性全片编码，缺少“根据中间发现再放大”的闭环；JevNavAgent 的 2B 单前向 + 确定性导航是它们与多轮 VLM 之间的一条新中间路线。
- **GRPO 家族**：从 Patho-R1 的单轮推理 GRPO，到 JevNavAgent 的 trajectory-level GRPO（分支级/步级信用、硬负例、KL 锁），这类工作把“组相对优势”从文本 token 层推进到空间决策与停止层。

**对照阅读**：把这篇与 [BayesPath](120-bayespath.md) 放在一起。前者从轨迹奖励学习停止，后者维护候选答案的可信度，再判断是否值得多看一眼。比较时先问：模型停下来，是因为找到了病灶，还是因为已经很相信某个答案？

## 8. 链接

- **论文**：<https://arxiv.org/abs/2611.28766>（v1，2026-11-21；PDF：<https://arxiv.org/pdf/2611.28766>）
- **代码**：未确认（论文全文未给出可核验的官方代码仓库或项目页）
- **数据**：WSI-VQA 基于 TCGA-BRCA（需按论文的“Clean Visual WSI-VQA”流程重建）；CAMELYON16 官方挑战数据（需按官方文档排除 20 张部分标注片）
- **相关前作/范式**：
  - [PathAgent](112-pathagent.md) · [AdaptivePath](104-adaptivepath.md) · [WholeSight](114-wholesight.md) · [QCAgent](116-qcagent.md) · [PathGrow](117-pathgrow.md) · [Patho-R1](111-patho-r1.md)
  - Jev 范式源博客与文档（论文参考文献 [27][28]）：<https://typesafe.ai/blog/introducing-system-one-models-and-jev>、<https://docs.typesafe.ai/>

---

### 自测题

1. **概念题**：JevNavAgent 在每一步总共做几次视觉前向？它输出的三组分布分别是什么、分别由哪个头产生？为什么说它“0 个生成 token”却能完成多步看片？
2. **反事实题**：如果在 Stage-1 中不加 Eq. (11) 的停止解耦、在中间 READ 态也让答案头学“Negative”，Table VII 的哪一行最接近这种退化？如果去掉 Stage-2 的分支级奖励 $\ell_{\text{br}}$、只保留肿瘤内停止对齐，为什么可能再次出现「看过病灶却没停在病灶上」的现象？
