# myblog：cathy 的博客（Astro，https://cathy47.party/）

用户的话通常很短，例如「加篇文章」「发一下」「预览下」「改下第三课」「论文精读加几篇」。先用下表确定指的是哪一块，再按「怎么干活」做。能查到的不要问用户。

## 仓库里有什么

Astro 7，自写的「中文期刊」界面，没有第三方主题。**改界面先读 `DESIGN.md`**。Markdown 由 `src/lib/markdown.js` 渲染（markdown-it + 生成期 KaTeX，公式写 `$...$` / `$$...$$`；单个换行就是换行）。当前分支 `source`（源码），远端 `origin` = `cathylove47/cathylove47.github.io`：`source` 分支放源码，`main` 分支放构建产物（GitHub Pages，现在只是**备份**）。

| 路径 | 内容 |
|---|---|
| `source/_posts/` | 文章（均为科研笔记）。配图放在与文章同名的文件夹里，随文章发布到同一网址下，例如 `扩散模型中的数据流形/fig1-*.png`、`make_figs.py` |
| `source/courses/` | **构建产物**：408 备课讲义站（上百个资料目录 + `assets/`、`index.html`），构建后由 `bin/sync-learning-sites.sh` 原样复制。不要手改，源码在 `~/code/course-notes` |
| `source/pathology-atlas/` | **构建产物**：论文精读地图，同样原样复制。不要手改，源码在子模块 `paper-reading-atlas/` |
| `source/cine-mri/`、`uploads/`、`CNAME` | 原样复制的独立页面、上传的图片和 PDF、域名 |
| `source/lab-status/` | 实验看板，不入库；由 `lab-status.timer` 每 20 分钟单独发布，整站发布不碰它 |
| `src/` | 网站本体：`pages/` 页面、`layouts/Base.astro` 外框和导航、`components/Contents.astro` 目录、`lib/` 读文章和渲染、`styles/journal.css` 全部样式 |
| `static/` | 网站图标等静态文件（Astro 的 publicDir；`public/` 是构建产物） |
| `assets/fonts/`、`bin/build-fonts.mjs` | 思源宋体字库，以及按站内用字裁剪的脚本，结果在 `src/generated/`（不入库） |
| `legacy_posts/` | 旧文章归档，不参与构建，不要恢复、不要往里加新东西 |
| `paper-reading-atlas/` | Git 子模块（`cathylove47/paper-reading-atlas`）。**自带 `AGENTS.md`，进去工作前先读它**，本文件不重复其流程 |
| `bin/deploy.sh`、`bin/sync-learning-sites.sh` | `npm run onekey` 的实现，见下文 |
| `test/site.test.js` | `npm test`：检查构建产物里文章齐全、站内链接和锚点有效、公式无报错 |
| `.claude/skills/paper-close-reading-zh/` | 精读笔记升级工作流（L0 导读 → L1 精读 → L2 批判，Source-Adjacent 证据规则，三档结论标注）。**只在写或升级论文精读笔记**（触发词：精读、论文笔记、深度阅读、升级笔记）时读，对象是 `paper-reading-atlas` 里的 `papers/` 笔记，不是博客文章 |
| `.trae/` | 旧 IDE 留下的排障笔记（端口占用、pandoc ENOENT 等）和一个 `better-markdown` skill，历史资料，不当作现状（渲染器早已不是 marked/pandoc） |
| `.deploy_git/` | 旧 `hexo deploy` 留下的 `origin/main` 克隆（gitignore）。部署已改为只 rsync 到 VPS，它不再参与发布，不要再用 |
| `public/`、`.astro/`、`src/generated/`、`node_modules/` | 构建缓存/产物，gitignore |

首页是头条加目录：头条取最近一篇 front matter 里写了 `lead` 的文章；目录按文章**第一个标签**分栏，「备课讲义」「论文精读」在最后的「栏目」里。右侧竖排版心是全站导航（归档、检索、关于、日夜切换）。

## 用户叫法对应哪一块

| 用户说法 | 做什么 |
|---|---|
| 加篇文章 / 写篇博客 / 把这个放到博客里 / 调研一下写成文章 | 在 `source/_posts/` 新增文章（见「加文章」），本地验证后**直接发布并验证线上**（历史会话里用户让加文章后就是直接 deploy，没有再确认） |
| 关注 / follow 这个人（给个主页） | 写一篇人物笔记并发布，见「关注一个人」 |
| 发一下 / 部署 / 上线 / 部署吧 | 提交、`git push origin source`、`npm run onekey`，再验证线上（见「发布」） |
| 预览 / 看看效果 | `npm run build && npx astro preview --port <空闲端口>`（改样式时用 `npm run dev`，但它不含讲义、精读等独立页面），看完关掉 |
| 课程 / 讲义 / 改下第三课 / 加题 / 备课 | 课程内容在 `~/code/course-notes`，**去那个仓库改**，再同步回来（见「课程讲义」）。不要直接改 `source/courses/` |
| 论文精读 / 地图 / 加论文 / 待读清单 | 在 `paper-reading-atlas/` 里做，读它的 `AGENTS.md`；精读笔记深度按 `paper-close-reading-zh` skill |
| 镜像 / notes 站 | `notes.cathy47.party`，见「VPS 与镜像」 |
| 博客打不开 / 线上没更新 | 先分清是 VPS、Cloudflare 还是浏览器缓存（见「发布」里的验证与回退） |

## 加文章

1. 新建 `source/_posts/<标题>.md`，front matter 如下，除 `lead` 外都必填，缺了构建会直接报错：
   ```yaml
   ---
   title: 文章标题
   date: 2026-11-26 15:00:00      # 本地时间，写未来日期也会显示
   permalink: research/<英文短 slug>/   # 文章网址，每篇手写
   description: 一两句摘要（文章页开头和检索用）
   categories:
     - 科研笔记
   tags:                          # 第一个标签决定首页放在哪一栏
     - ...
   lead:                          # 可选：上首页头条
     title: 头条标题
     image: 同名文件夹里的图.png
     alt: 图的说明
     note: 朱批，一两句最抓人的话
     text: 一句话说明这篇讲什么
   ---
   ```
2. 配图：放进与文章同名的文件夹；用脚本画图（matplotlib 等）就把脚本一起留在该文件夹里，便于复现（先例：`make_figs.py`）。配图用白底，图注写在 `![图注](图.png)` 里，会显示在页边。
3. 调研类文章：用户明确要求**尽可能多检索、多找新的**（2025–2026 的新工作不能漏），论文信息对照 arXiv/会议页面核实，只在摘要里见到、没读到原文的数字标「未核实」。写完要覆盖最新进展再交付。
4. 本地验证：`npm run build && npm test`。需要看页面再 `npx astro preview --port 4007`。
5. 提交信息沿用：`post: 文章标题`；改版式/主题用 `blog: ...`；部署相关改动用 `deploy: ...`。

## 文章写法

写新文章前先读本节，再打开同类先例照着写。版面、配色、字体见 `DESIGN.md`，这里只管文字。

**所有文章**

- 开头一两句说清这篇讲什么、不讲什么，或直接给一句话结论；然后 `<!-- more -->`。不写「随着……的发展」这类铺垫。
- 小标题直接写结论或问题，例如「为什么要加噪：把细线摊成厚带」「下一篇从上一篇的短板写起」，不用「背景」「方法」「总结」。
- 用平常话写短句，一段只讲一件事。先给具体例子，再给术语；术语第一次出现时附英文，例如「流形假设（manifold hypothesis）」。
- 列点用「**关键词**：说明」。同类对比用表格，有先后或主次用编号，其余写成段落。加粗只给关键判断，一段最多一处。
- 引号用「」。少用「首先/其次/综上所述」、排比和夸张形容词。
- 文章写给读者看，不要留下和用户的对话（「如果你指的是……请告诉我」）、检索过程或工作日志。

**证据**

- 数字要写明出处和条件（哪篇、哪张表、什么数据集或设置）。来源容易混时逐处标：`论文报告`、`自跑`、`内部记录`、`[推断]`、`未核实`。
- 自己的判断写成判断（「像是笔误」「可能是换了测试子集」），不替作者下结论。
- 没读正文、没拿到正式版、没看补充材料，在文中直接写明。论文带年份和会议，预印本写 arXiv 编号。

**按类型选结构**

| 类型 | 先例 | 结构 |
|---|---|---|
| 概念讲解 | `扩散模型中的数据流形.md` | 一句话版本 → 最简单的例子加图 → 逐步加公式，每个公式后用白话解释 → 常见误解 → 图怎么做的 → 参考 |
| 调研选题 | `LLM前沿机制如何迁移到加速MRI重建.md` | 检索日期和标注说明 → 结论先行 → 全景表 → 最值得做的几条（依据、最小实验、预期与风险）→ 不建议做及理由 → 论文索引 |
| 人物笔记 | `jingyun-chen-writing-style.md` | 见「关注一个人」 |

配图能自己算就自己画，图里每个面板在正文都要有一句说明；公式、图、表后面都要接一句「这说明什么」。

用户对写法提出新要求或改了措辞时，把规则更新到本节。

## 关注一个人

用户给一个人的主页，就在 `source/_posts/` 写一篇人物笔记，先例是 `jingyun-chen-writing-style.md`。第一个标签用 `论文写作`，重点是论文怎么组织、怎么讲故事，不写成方法精读。

- 必须读一作论文的正文，不能只看摘要；没读的论文在文中写明。关键数字对着原表核对（PDF 抽字会错列），同一数字在不同表、不同论文里不一致的要指出来。MICCAI、OpenReview 有公开审稿的一并读。
- 小节顺序：是谁、读了哪些（含没读的）→ 核心套路 → 引言和图 1 怎么写 → 最值得学的一点 → 实验怎么安排 → 读表时要留意的地方 → 审稿人问了什么 → 语言习惯 → 我可以借鉴什么（联系 MRI 重建或病理，最后写要避免什么）→ 论文和代码。没有材料的小节就删掉，不硬凑。
- 标题写出这个人的特点（「读陈敬昀的论文：把医生看片的过程写成方法」），不用「某某论文总结」。
- front matter 加 `person`，「关注的人」页面 `/people/` 和首页计数会自动更新：
  ```yaml
  person:
    name: 中文名或常用名
    latin: 英文名            # 可选
    at: 单位，身份
    works: 研究方向
    why: 一句话说为什么值得关注
    checked: 2026-12-24     # 最近一次查看的日期，有新论文时更新笔记并改它
    links:
      主页: https://...
  ```

## 发布（实际路径）

**主站在美国 VPS（Zont，Tailscale `100.70.90.39` 端口 19590，nginx 监听 8443，前面是 Cloudflare 代理），不是 GitHub Pages。** GitHub Pages 的 `main` 只是**备份**，且比 VPS 慢，不要等它。`.github/` 里没有博客的构建 workflow，部署全靠本机脚本。

标准流程（先本地验证通过）：

```bash
git add <改动的文件> && git commit -m "post: 标题"     # 只提交自己改的文件
git push origin source
npm run onekey                                          # = bash bin/deploy.sh
```

`bin/deploy.sh` 依次做：`npm run build`（裁剪字体 → `astro build` 到 `public/` → `bin/sync-learning-sites.sh` 把 `source/` 里入库的讲义、论文精读等独立页面放进 `public/`）→ `npm test`（不通过就不发布）→ `rsync -az --delete --exclude CNAME --exclude /lab-status/ public/ root@100.70.90.39:/var/www/cathy47.party/`（密钥 `~/.ssh/vps_mac_ed25519`，可用 `VPS_HOST/VPS_PORT/VPS_KEY` 覆盖；**rsync 完成即上线**）。不再部署 GitHub Pages，`origin/main` 停止更新。

- 前提：Mac 的 Tailscale 在线（VPS 的 SSH 只走 tailnet），`git@github.com` 的 SSH 能用。
- 验证（发完必做）：`curl -sk -o /dev/null -w "%{http_code}\n" https://cathy47.party/<路径>` 检查首页、新文章、新配图返回 200；CDN 缓存最多约 10 分钟，浏览器 Cmd+Shift+R。
- 回退：VPS 出问题时，可把 Cloudflare DNS 中 `cathy47.party` 改回 GitHub Pages 的四个 A 记录（185.199.108–111.153）并关闭代理，但 `origin/main` 已停止更新，回退后看到的是停更前的旧内容。**这是改 DNS，必须先问用户。**
- 不要往 `origin/main` 推（GitHub Pages 已停用）。
- 仅更新论文精读时用 `paper-reading-atlas` 的 `npm run publish:site`（先 `--dry-run`），它会同步博客 `source/pathology-atlas`、推送 `source` 分支并 rsync 到 VPS，不要手动只更新其中一处。

### 发布/推送要不要先问

- 默认直接发布：加文章、改版式、「发一下 / 部署 / 上线 / 部署吧 / 放到博客里」都是授权，做完整流程（提交 → push `source` → `npm run onekey` → 线上验证），不必再确认。
- 课程讲义和论文精读的「收录请求」（用户发来题目、知识点、待读清单）同样默认走完整流程含发布和线上验证（course-notes README 与 paper-reading-atlas 的 AGENTS 都这么规定）。
- 先问：force push 覆盖远端；删除文章或线上内容；改 `bin/deploy.sh`、域名、Cloudflare/DNS；改 VPS 的 sshd、防火墙（`/etc/vps-guard.nft`）、Tailscale；花钱。

## 课程讲义（`source/courses`）← `~/code/course-notes`

- 源码仓库 `~/code/course-notes`（`github.com/cathylove47/course-notes`，Vite + React，**独立仓库**，不是子模块）。讲义内容在它的 `lib/courses.ts`，原始附件在 `course-site/public/<资料 ID>/`，PDF/脚本在 `docs/`、`scripts/`。它的 `AGENTS.md`/README 写了课次、题目、解析的格式和「收到题目即收录」的约定，**进去干活前先读**，这里不重复。
- 命令（均在 `course-notes` 里，出自它的 `package.json`）：`npm run build:courses` 构建到 `dist/courses/`；`npm run sync:courses` 把构建产物拷到 `~/code/myblog/source/courses` 和 `~/code/pathology-atlas-src/courses`；`npm run check:courses` 只检查是否漂移。
- 全流程：在 course-notes 改内容并提交 → `build:courses` → `sync:courses` → 回到本仓库提交 `source/courses`（提交信息 `courses: ...` 或 `chore(courses): ...`）→ push `source` → `npm run onekey` → 验证线上。
- 发布只用本仓库入库的 `source/courses`，不读 `../course-notes/dist`。所以讲义改完必须 `sync:courses` 并提交到这里才会上线；在 course-notes 构建前先 `git pull`，否则会用旧源码覆盖新讲义。

## 论文精读（`source/pathology-atlas`）← `paper-reading-atlas` ← `~/code/pathology-atlas-src`

- 源码在子模块 `paper-reading-atlas/`（独立仓库 `cathylove47/paper-reading-atlas`），流程以它的 `AGENTS.md` 为准：改完在子模块里提交并 push，然后 `npm run publish:site`。
- `~/code/pathology-atlas-src` 是本仓库的 **git worktree**（`git worktree list`），检出 `main` 分支，即已停用的 GitHub Pages 发布分支。`publish:site` 不再使用它；course-notes 的 `sync:courses` 仍会往里拷 `courses/`，属历史残留。
- 因此：不要在 `pathology-atlas-src` 里手改页面；不要对 `main` 手动 push；要清理这个 worktree 之前先问用户。

## VPS 与镜像

- 主站：Zont LA VPS（`/var/www/cathy47.party`）。CloudCone LA VPS（`ssh vps2`，72.18.82.11）上的 **`notes.cathy47.party` 是博客的镜像**（nginx，`/var/www/notes`，Let's Encrypt，同时作为 xray Reality 的自偷站点，目标 `127.0.0.1:8443`）。两台机器的服务和防火墙细节见 `~/code/infra/vps.md`，那里是权威来源。
- **镜像不会被 `npm run onekey` 更新**。2026-12-01 实测：`/var/www/notes` 不是 git 仓库，内容是 2026-11-28 从 GitHub Pages `main` 拷过去的一份快照，root 没有 crontab（每日同步任务是待办，尚未建）。所以镜像目前落后于线上，**不要对用户说「镜像已同步」**。要追平：把本机 `public/`（`npm run build` 后）或主站 `/var/www/cathy47.party` 的产物同步到 `/var/www/notes`（`origin/main` 已停更，不能再当来源；动手前读 `~/code/infra/AGENTS.md`，改 VPS 前备份，只动这一个站点，不要碰 xray/nginx 的 8443 反代配置；SSH 加 `-o BatchMode=yes -o ConnectTimeout=8`）。
- 不要把 VPS 的 IP 凭据、密码、代理配置写进本仓库任何文件。

## 用户偏好

- 中文回复，结论先行，给出证据（命令输出、URL 状态码），最后一句话说下一步。
- 抓取、调研、生成的成果**直接做成博客内容或独立 HTML 页面**，不要留下额外的 Markdown 摘要或过程性临时文件。文章用 `source/_posts/*.md` 本身就是正式源文件，这条说的是不要另外留散落的 `.md`/草稿/日志。`[推断：偏好来自小红书抓取会话，对博客文章按此理解]`
- 测试产物用完立即清理：预览用的 `astro preview` 进程、临时文章（如 `mathtest.md`）、`/tmp` 里的出图目录都要删。
- 配图要真的加进文章并发布：用户曾反馈「我好像没看到你加图片」，交付前确认线上图片 URL 返回 200。
- 用户对「弄了这么久」敏感：不要反复重复检查；一次构建验证 + 一次线上验证即可。
- 不动用户 Mac 的网络设置（FlClash、系统代理），不要重启 FlClash。

## 已知的坑

- 每次构建会清空并重建 `public/`；它必须含 `index.html` 才能发布（`npm test` 会查）。
- 不要给 `bin/build-fonts.mjs` 的裁剪加字重范围：会写坏字体，浏览器拒收后悄悄退回系统字体，本机装了思源宋体时看不出来。
- Cloudflare 缓存与浏览器缓存会让「已部署」看起来没生效：用 `curl` 看状态码和内容，别只凭浏览器判断。
- 仓库里的 `source/courses`（约 625 个文件）和 `source/pathology-atlas`（约 1049 个文件）是入库的产物，`git status` 看到它们大面积变动属正常，提交时按文件范围分开提交，不要夹带其他改动。

## 快速配方

```bash
# 预览一篇新文章
npm run build && npm test && npx astro preview --port 4007      # 看完 Ctrl-C；有临时文件就删

# 发布
git push origin source && npm run onekey
curl -sk -o /dev/null -w "%{http_code}\n" https://cathy47.party/research/<slug>/

# 课程讲义有更新
cd ~/code/course-notes && npm run build:courses && npm run sync:courses
cd ~/code/myblog && git add source/courses && git commit -m "courses: ..." && git push origin source && npm run onekey

# 论文精读有更新
cd ~/code/myblog/paper-reading-atlas && npm run publish:site -- --dry-run   # 确认无误再去掉 --dry-run
```
