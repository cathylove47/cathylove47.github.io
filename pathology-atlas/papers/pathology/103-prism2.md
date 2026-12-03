# 103｜PRISM2：用「临床对话」监督的切片级基础模型，不额外训练就能比肩临床级癌检测产品

**论文**：End-to-end multimodal pathology foundation model with clinical dialogue
**作者**：Eugene Vorontsov、George Shaikovski、Adam Casson、Julian Viret、Eric Zimmermann 等（作者列表较长，页面折叠；机构含 Paige、Microsoft Research、Memorial Sloan Kettering）
**发表**：Nature Medicine 32(9):3203–3213，2026（2026-07-31 在线；2025-10-16 收稿，2026-06-12 接收）
**定位**：切片级（slide-level）基础模型的监督信号不再只是「报告文本」，而是把 70 万份病理报告改写成 1400 万条问答对话；同一个模型既能直接回答「有没有淋巴血管侵犯」，也能给出可做线性探测的切片嵌入。
**核验**：2026-12-02 读 Nature 页面全文（摘要、Main、Results、Discussion、Code availability）；未运行代码，未复现任何数字。

## 原文摘要

> Recent rapid progress in the field of computational pathology has been enabled by foundation models. These models are beginning to move beyond encoding image patches toward whole-slide understanding, but their clinical utility remains limited. Here we present PRISM2, a multimodal slide-level foundation model trained on 2.3 million whole-slide images and 14 million question−answer pairs derived from 700,000 pathology reports. Through clinical dialogue supervision, PRISM2 aligns histomorphology with diagnostic reasoning, yielding representations that support both prompt-based inference and transferable embeddings for downstream tasks. With prompt-based inference, PRISM2 achieves or exceeds (P < 0.05) the balanced accuracy of clinical-grade products calibrated for cancer detection in the prostate, breast and breast lymph node. […]

*来源：Nature Medicine 页面摘要，节选。*

## 中文摘要

> 计算病理的快速进展由基础模型推动。这些模型正从编码图像块走向整张切片的理解，但临床可用性仍有限。本文提出 PRISM2，一个多模态切片级基础模型，用 230 万张全切片图像和由 70 万份病理报告衍生的 1400 万条问答对训练。通过临床对话监督，PRISM2 把组织形态与诊断推理对齐，得到既能做提示式推理、又能迁移到下游任务的表示。提示式推理下，PRISM2 在前列腺、乳腺和乳腺淋巴结的癌症检测上达到或超过（P < 0.05）经过校准的临床级产品的平衡准确率。〔后续句：线性探测下嵌入不比既有基础模型差；生存预测微调优于从零训练〕

## 为什么入选趋势线

- **监督信号升级**：论文自己的论点是单写报告不够（报告格式不一、信息密度不均），所以加了问答，并在第二阶段冻结切片编码器、微调 Phi-3 Mini。这是「切片级基础模型用语言监督」这条线上目前最大规模的一篇（2.3M WSI）。
- **双嵌入设计**：base 嵌入（轻量，适合生物标志物、生存）与 diagnostic 嵌入（来自 40 亿参数语言模型，适合癌检测与分型）。作者明确建议：任务不在对话训练分布里时用 base。
- **证据（均为论文自报）**：泛癌检测线性探测 AUC 0.967（diagnostic）/0.956（base），PRISM 0.947，TITAN 0.931；MSK 结直肠 RFS 生存嵌入 C-index 0.809，对比从零训练的生存专用模型 0.773。
- **自报局限**：训练与评测切片的扫描都来自 MSK；Virchow2 只用 0.5 μm/px；perceiver 用交叉注意力、没有位置编码，CAMELYON17 分期是最不稳的一项；训练问答自带错误率（互补是/否问题约 18%）。

## 可以想的 idea

1. **本页判断**：「报告里没提就当阴性」生成的互补是/否问题错误率最高（约 18%），可以用 MIL 注意力或病理医生小样本核验做去噪，看提示式推理的校准差距（论文 Fig. 5 里观测 AMR 与最大 AMR 的落差）能收回多少。
2. **本页判断**：没有位置编码的 perceiver 在分期任务上偏弱，可以在同一对话监督下换成带位置编码、多倍率的聚合器，检验「全局空间推理」是不是缺口，而不是数据规模。

## 链接

- 论文：<https://www.nature.com/articles/s41591-026-04521-4>
- 权重（研究用途）：<https://huggingface.co/paige-ai/Prism2>、<https://huggingface.co/paige-ai/Prism2-survival>
- 瓦片编码器 Virchow2：<https://huggingface.co/paige-ai/Virchow2>
- 对照：[CARE](46-care.md)、[STAMP](106-stamp.md)、[PathBench](109-pathbench.md)
