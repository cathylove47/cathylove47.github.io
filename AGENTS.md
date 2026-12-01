# myblog：cathy 的 Hexo 博客（https://cathy47.party/）

用户的话通常很短，例如「加篇文章」「发一下」「预览下」「改下第三课」「论文精读加几篇」。先用下表确定指的是哪一块，再按「怎么干活」做。能查到的不要问用户。

## 仓库里有什么

Hexo 8 + Fluid 主题（`themes/fluid`，已入库；`themes/next` 未启用），Markdown 渲染器是 `hexo-renderer-markdown-it` + `scripts/math-renderer.js`（生成期 KaTeX，公式写 `$...$` / `$$...$$`）。当前分支 `source`（源码），远端 `origin` = `cathylove47/cathylove47.github.io`：`source` 分支放源码，`main` 分支放构建产物（GitHub Pages，现在只是**备份**）。

| 路径 | 内容 |
|---|---|
| `source/_posts/` | 文章，目前 3 篇（均为科研笔记）。配图放在与文章同名的文件夹里（`post_asset_folder: true`），例如 `扩散模型中的数据流形/fig1-*.png`、`make_figs.py` |
| `source/courses/` | **构建产物**：408 备课讲义站（上百个资料目录 + `assets/`、`index.html`），由 `skip_render` 原样复制。不要手改，源码在 `~/code/course-notes` |
| `source/pathology-atlas/` | **构建产物**：论文精读地图，同样 `skip_render`。不要手改，源码在子模块 `paper-reading-atlas/` |
| `source/about`、`categories`、`tags`、`css/custom.css`、`uploads/`、`CNAME`（`cathy47.party`） | 页面、分类标签入口、自定义样式、上传的图片和 PDF |
| `scaffolds/` | `post.md`（title/date/tags）、`page.md`、`draft.md` |
| `legacy_posts/` | 旧文章归档，不参与构建，不要恢复、不要往里加新东西 |
| `paper-reading-atlas/` | Git 子模块（`cathylove47/paper-reading-atlas`）。**自带 `AGENTS.md`，进去工作前先读它**，本文件不重复其流程 |
| `bin/deploy.sh`、`bin/sync-learning-sites.sh` | `npm run onekey` 的实现，见下文 |
| `test/homepage.test.js` | `npm test`：首页在无文章/有文章时的生成与分页 |
| `.claude/skills/paper-close-reading-zh/` | 精读笔记升级工作流（L0 导读 → L1 精读 → L2 批判，Source-Adjacent 证据规则，三档结论标注）。**只在写或升级论文精读笔记**（触发词：精读、论文笔记、深度阅读、升级笔记）时读，对象是 `paper-reading-atlas` 里的 `papers/` 笔记，不是博客文章 |
| `.trae/` | 旧 IDE 留下的排障笔记（端口占用、pandoc ENOENT 等）和一个 `better-markdown` skill，历史资料，不当作现状（渲染器早已不是 marked/pandoc） |
| `.deploy_git/` | `hexo deploy` 的本地工作区（gitignore），是 `origin/main` 的克隆，**不要手动改**，见「已知的坑」 |
| `public/`、`db.json`、`node_modules/` | 构建缓存/产物，gitignore |

首页第一页有「备课讲义」「论文精读」两张入口卡片（`themes/fluid/layout/index.ejs`），不在顶部导航；文章页正文顶部有「返回」按钮；两个栏目顶部有「返回博客」。

## 用户叫法对应哪一块

| 用户说法 | 做什么 |
|---|---|
| 加篇文章 / 写篇博客 / 把这个放到博客里 / 调研一下写成文章 | 在 `source/_posts/` 新增文章（见「加文章」），本地验证后**直接发布并验证线上**（历史会话里用户让加文章后就是直接 deploy，没有再确认） |
| 发一下 / 部署 / 上线 / 部署吧 | 提交、`git push origin source`、`npm run onekey`，再验证线上（见「发布」） |
| 预览 / 看看效果 | `npx hexo server -p <空闲端口>`，看完关掉并清理 |
| 课程 / 讲义 / 改下第三课 / 加题 / 备课 | 课程内容在 `~/code/course-notes`，**去那个仓库改**，再同步回来（见「课程讲义」）。不要直接改 `source/courses/` |
| 论文精读 / 地图 / 加论文 / 待读清单 | 在 `paper-reading-atlas/` 里做，读它的 `AGENTS.md`；精读笔记深度按 `paper-close-reading-zh` skill |
| 镜像 / notes 站 | `notes.cathy47.party`，见「VPS 与镜像」 |
| 博客打不开 / 线上没更新 | 先分清是 VPS、Cloudflare 还是浏览器缓存（见「发布」里的验证与回退） |

## 加文章

1. 新建 `source/_posts/<标题>.md`（`npx hexo new "标题"` 用 `scaffolds/post.md`，文件名即标题，`filename_case: 0`）。**照现有文章的 front matter 写**，不要只用脚手架默认值：
   ```yaml
   ---
   title: 文章标题
   date: 2026-11-26 15:00:00      # 本地时间；config 里 future: true，写未来日期也会显示
   permalink: research/<英文短 slug>/   # 现有文章都手写，默认 :year/:month/:day/:title/ 不好看
   description: 一两句摘要（首页卡片用）
   categories:
     - 科研笔记
   tags:
     - ...
   comments: false
   ---
   ```
   导语后写 `<!-- more -->`，首页只显示这之前的内容。
2. 配图：放进与文章同名的文件夹；用脚本画图（matplotlib 等）就把脚本一起留在该文件夹里，便于复现（先例：`make_figs.py`）。
3. 调研类文章：用户明确要求**尽可能多检索、多找新的**（2025–2026 的新工作不能漏），论文信息对照 arXiv/会议页面核实，只在摘要里见到、没读到原文的数字标「未核实」。写完要覆盖最新进展再交付。
4. 本地验证：`npx hexo generate`，确认无 error，`grep -c 'class="katex'` 检查公式、检查配图被复制；`npm test` 通过。需要看页面再 `npx hexo server -p 4007`（默认 4000 常被占，用 `-p` 换端口；`lsof -nP -iTCP:4000 -sTCP:LISTEN` 查占用）。
5. 提交信息沿用：`post: 文章标题`；改版式/主题用 `blog: ...`；部署相关改动用 `deploy: ...`。

## 发布（实际路径）

**主站在美国 VPS（Zont，Tailscale `100.70.90.39` 端口 19590，nginx 监听 8443，前面是 Cloudflare 代理），不是 GitHub Pages。** GitHub Pages 的 `main` 只是**备份**，且比 VPS 慢，不要等它。`.github/` 里没有博客的构建 workflow，部署全靠本机脚本。

标准流程（先本地验证通过）：

```bash
git add <改动的文件> && git commit -m "post: 标题"     # 只提交自己改的文件
git push origin source
npm run onekey                                          # = bash bin/deploy.sh
```

`bin/deploy.sh` 依次做：`hexo clean` → `NODE_ENV=production hexo generate` → `bin/sync-learning-sites.sh`（把 `paper-reading-atlas/dist/static` 覆盖到 `public/pathology-atlas`，把 `../course-notes/dist/courses` 覆盖到 `public/courses`）→ `rsync -az --delete --exclude CNAME public/ root@100.70.90.39:/var/www/cathy47.party/`（密钥 `~/.ssh/vps_mac_ed25519`，可用 `VPS_HOST/VPS_PORT/VPS_KEY` 覆盖；**rsync 完成即上线**）→ `hexo deploy`（把同一份 `public/` 推到 `origin/main` 作备份）。

- 前提：Mac 的 Tailscale 在线（VPS 的 SSH 只走 tailnet），`git@github.com` 的 SSH 能用。
- 验证（发完必做）：`curl -sk -o /dev/null -w "%{http_code}\n" https://cathy47.party/<路径>` 检查首页、新文章、新配图返回 200；CDN 缓存最多约 10 分钟，浏览器 Cmd+Shift+R。
- 回退：VPS 出问题时，把 Cloudflare DNS 中 `cathy47.party` 改回 GitHub Pages 的四个 A 记录（185.199.108–111.153）并关闭代理。**这是改 DNS，必须先问用户。**
- 不单独用 `hexo deploy`（只推 GitHub，线上 VPS 不会更新）；也不要手动往 `origin/main` 推。
- 仅更新论文精读时用 `paper-reading-atlas` 的 `npm run publish:site`（先 `--dry-run`），它会一次性同步发布仓库、博客 `source` 分支、`.deploy_git` 并 rsync 到 VPS，不要手动只更新其中一处。

### 发布/推送要不要先问

- 默认直接发布：加文章、改版式、「发一下 / 部署 / 上线 / 部署吧 / 放到博客里」都是授权，做完整流程（提交 → push `source` → `npm run onekey` → 线上验证），不必再确认。
- 课程讲义和论文精读的「收录请求」（用户发来题目、知识点、待读清单）同样默认走完整流程含发布和线上验证（course-notes README 与 paper-reading-atlas 的 AGENTS 都这么规定）。
- 先问：force push 覆盖远端；删除文章或线上内容；改 `bin/deploy.sh`、域名、Cloudflare/DNS；改 VPS 的 sshd、防火墙（`/etc/vps-guard.nft`）、Tailscale；花钱。

## 课程讲义（`source/courses`）← `~/code/course-notes`

- 源码仓库 `~/code/course-notes`（`github.com/cathylove47/course-notes`，Vite + React，**独立仓库**，不是子模块）。讲义内容在它的 `lib/courses.ts`，原始附件在 `course-site/public/<资料 ID>/`，PDF/脚本在 `docs/`、`scripts/`。它的 `AGENTS.md`/README 写了课次、题目、解析的格式和「收到题目即收录」的约定，**进去干活前先读**，这里不重复。
- 命令（均在 `course-notes` 里，出自它的 `package.json`）：`npm run build:courses` 构建到 `dist/courses/`；`npm run sync:courses` 把构建产物拷到 `~/code/myblog/source/courses` 和 `~/code/pathology-atlas-src/courses`；`npm run check:courses` 只检查是否漂移。
- 全流程：在 course-notes 改内容并提交 → `build:courses` → `sync:courses` → 回到本仓库提交 `source/courses`（提交信息 `courses: ...` 或 `chore(courses): ...`）→ push `source` → `npm run onekey` → 验证线上。
- **坑**：`bin/sync-learning-sites.sh` 发布时用的是 `../course-notes/dist/courses`（本机构建产物），不是 `source/courses`。所以 onekey 前必须先重新 `build:courses`，否则会发布旧的 dist；该目录不存在时才回退到 `origin/main` 上已发布的 `courses/`（也是旧的）。

## 论文精读（`source/pathology-atlas`）← `paper-reading-atlas` ← `~/code/pathology-atlas-src`

- 源码在子模块 `paper-reading-atlas/`（独立仓库 `cathylove47/paper-reading-atlas`），流程以它的 `AGENTS.md` 为准：改完在子模块里提交并 push，然后 `npm run publish:site`。
- `~/code/pathology-atlas-src` **不是独立仓库**：它是本仓库的 **git worktree**（`git worktree list`），检出 `main` 分支，即 GitHub Pages 发布仓库的工作目录。`publish:site` 在这里提交 `pathology-atlas/` 并 push 到 `origin/main`（提交信息 `Sync pathology atlas: <源码提交标题> (source <sha>)`），同时把同一份内容写入本仓库 `source/pathology-atlas`、更新子模块指针、push `source`、把 `.deploy_git` 快进到 `origin/main`，最后 rsync 到 VPS。
- 因此：不要在 `pathology-atlas-src` 里手改页面；不要对 `main` 手动 push；要换分支/清理 worktree 之前先问用户。

## VPS 与镜像

- 主站：Zont LA VPS（`/var/www/cathy47.party`）。CloudCone LA VPS（`ssh vps2`，72.18.82.11）上的 **`notes.cathy47.party` 是博客的镜像**（nginx，`/var/www/notes`，Let's Encrypt，同时作为 xray Reality 的自偷站点，目标 `127.0.0.1:8443`）。两台机器的服务和防火墙细节见 `~/code/infra/vps.md`，那里是权威来源。
- **镜像不会被 `npm run onekey` 更新**。2026-12-01 实测：`/var/www/notes` 不是 git 仓库，内容是 2026-11-28 从 GitHub Pages `main` 拷过去的一份快照，root 没有 crontab（每日同步任务是待办，尚未建）。所以镜像目前落后于线上，**不要对用户说「镜像已同步」**。要追平：从 `origin/main` 拿产物同步到 `/var/www/notes`（动手前读 `~/code/infra/AGENTS.md`，改 VPS 前备份，只动这一个站点，不要碰 xray/nginx 的 8443 反代配置；SSH 加 `-o BatchMode=yes -o ConnectTimeout=8`）。
- 不要把 VPS 的 IP 凭据、密码、代理配置写进本仓库任何文件。

## 用户偏好

- 中文回复，结论先行，给出证据（命令输出、URL 状态码），最后一句话说下一步。
- 抓取、调研、生成的成果**直接做成博客内容或独立 HTML 页面**，不要留下额外的 Markdown 摘要或过程性临时文件。文章用 `source/_posts/*.md` 本身就是 Hexo 的正式源文件，这条说的是不要另外留散落的 `.md`/草稿/日志。`[推断：偏好来自小红书抓取会话，对博客文章按此理解]`
- 测试产物用完立即清理：预览用的 `hexo server` 进程、临时文章（如 `mathtest.md`）、`/tmp` 里的出图目录都要删；`npx hexo clean` 会清掉 `public/` 和 `db.json`。
- 配图要真的加进文章并发布：用户曾反馈「我好像没看到你加图片」，交付前确认线上图片 URL 返回 200。
- 用户对「弄了这么久」敏感：不要反复重复检查；一次构建验证 + 一次线上验证即可。
- 不动用户 Mac 的网络设置（FlClash、系统代理），不要重启 FlClash。

## 已知的坑

- **`hexo deploy` 会强推 `.deploy_git`**。如果 `origin/main` 被别处更新过（例如 `publish:site` 从 `pathology-atlas-src` 推过），而 `.deploy_git` 落后，强推会把线上备份回退。`publish:site` 已处理快进；手动操作时先确认 `git -C .deploy_git fetch origin && git -C .deploy_git status -sb` 不落后。
- `hexo-deployer-git` 默认忽略隐藏文件，`_config.yml` 里 `ignore_hidden: false` 就是为了保留 `pathology-atlas/.nojekyll`，不要删。
- `hexo clean` 会删除 `public/`；`public/index.html` 必须在发布包里，否则根地址 404（`npm run build` 后检查）。
- `README.md` 里有一部分描述已过期：它说课程构建来自 `paper-reading-atlas/dist/courses`，实际已拆到 `course-notes`（以 `bin/sync-learning-sites.sh` 为准）。`[需用户拍板是否让我更新 README]`
- 端口 4000 常被占，`hexo server` 报 `EADDRINUSE` 时换 `-p`，不要杀不认识的进程。
- Cloudflare 缓存与浏览器缓存会让「已部署」看起来没生效：用 `curl` 看状态码和内容，别只凭浏览器判断。
- 仓库里的 `source/courses`（约 625 个文件）和 `source/pathology-atlas`（约 1049 个文件）是入库的产物，`git status` 看到它们大面积变动属正常，提交时按文件范围分开提交，不要夹带其他改动。

## 快速配方

```bash
# 预览一篇新文章
npx hexo generate && npx hexo server -p 4007      # 看完 Ctrl-C；有临时文件就删

# 发布
git push origin source && npm run onekey
curl -sk -o /dev/null -w "%{http_code}\n" https://cathy47.party/research/<slug>/

# 课程讲义有更新
cd ~/code/course-notes && npm run build:courses && npm run sync:courses
cd ~/code/myblog && git add source/courses && git commit -m "courses: ..." && git push origin source && npm run onekey

# 论文精读有更新
cd ~/code/myblog/paper-reading-atlas && npm run publish:site -- --dry-run   # 确认无误再去掉 --dry-run
```
