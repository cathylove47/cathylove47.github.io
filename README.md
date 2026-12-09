# Cathy 的 Hexo 博客

博客使用 Hexo 和 Fluid 主题构建，主站部署在美国 VPS（nginx），经 Cloudflare 代理发布到：

- <https://cathy47.party/>

## 分支约定

- `source`：保存 Hexo 配置、主题和 Markdown 源码。
- `main`：旧的 GitHub Pages 静态产物分支，已停止更新（站点只部署在 VPS）。

## 本地使用

```bash
npm install
npm run server
```

新文章放在 `source/_posts/` 中。保存源码时使用：

```bash
git add -A
git commit -m "post: 文章标题"
git push origin source
```
生成静态网站：

```bash
npm run clean
npm run build
```

论文精读地图源码位于博客目录下的 `paper-reading-atlas/` Git 子模块。首次配置或在新电脑上使用时：

```bash
git submodule update --init --recursive
cd paper-reading-atlas
pnpm install --frozen-lockfile
pnpm build:static
cd ..
```

完成论文内容修改后，先在子模块中提交并推送；然后回到博客仓库提交子模块指针：

```bash
git -C paper-reading-atlas add .
git -C paper-reading-atlas commit -m "update reading notes"
git -C paper-reading-atlas push
git add paper-reading-atlas
```

确认页面正常后发布：

```bash
npm run onekey
```

部署脚本 `bin/sync-learning-sites.sh` 分别同步两个独立栏目：论文精读使用 `paper-reading-atlas/dist/static/`，发布到 `/pathology-atlas/`；课程资料使用 `../course-notes/dist/courses/`，发布到 `/courses/`。某一栏目本地尚未构建时，沿用 `hexo generate` 从 `source/<栏目>` 拷出的版本。

`npm run onekey` 用 rsync 把 `public/` 同步到 VPS 的 `/var/www/cathy47.party/`（经 Tailscale `root@100.70.90.39:19590`，密钥 `~/.ssh/vps_mac_ed25519`，可用 `VPS_HOST`/`VPS_PORT`/`VPS_KEY` 覆盖），同步完即生效。不再部署 GitHub Pages。

线上链路：Cloudflare DNS 中 `cathy47.party` 指向 VPS 并开启代理，`www` CNAME 到根域名；Origin Rule 把这两个主机名回源到 VPS 的 8443 端口（TCP 443 归 xray），SSL 模式为 Full。VPS 上 nginx 只监听 8443、使用自签证书，防火墙 `/etc/vps-guard.nft` 只放行 Cloudflare IP 段访问 8443。VPS 出问题时，可把 DNS 改回 GitHub Pages 的四个 A 记录（185.199.108–111.153）并关闭代理，但 `main` 已停更，回退后是停更前的旧内容。

两套静态产物同时保存在 `source/pathology-atlas/` 和 `source/courses/`，由 Hexo `skip_render` 原样复制。「论文精读」和「备课讲义」不放在顶部导航，入口卡片位于首页第一页（`themes/fluid/layout/index.ejs`），文章列表排在其后。讲义页不依赖论文阅读器，不共享其主题存储；两个栏目顶部均有「返回博客」按钮，直接回到 `/` 首页。文章页正文顶部有「返回」按钮：从本站进入时回到上一页，直接打开时回到首页。

「备课讲义」栏目定位为 408 备课讲义：按课次分组，每准备一次课就是一个分组，便于复用与续讲；题目答案与解析默认折叠。内容和渲染源码保存在 `paper-reading-atlas/` 子模块。新增资料后单独构建：

```bash
cd paper-reading-atlas
npm run build:courses
cd ..
npm run onekey
```

课程构建不会携带论文文件；原始附件放在子模块的 `course-site/public/<资料 ID>/`，课次分组、题目正文、标签及独立的 `solution` 解析登记在 `lib/courses.ts` 的 `lessons`（课次按日期由新到旧，课内保持备课顺序）。不要在题面或摘要中提前透露答案，也不要添加示例内容充数。

维护者收到题目或知识点即为收录请求：默认完成求解核对、整理入库、构建、发布与线上验证，不必等待再次确认。解析若与题面条件不符或有争议，先说明问题再给结论。

旧文章已保存在 `legacy_posts/`，不会参与网站构建。

## 无文章时的首页

Fluid 的首页生成器在文章集合为空时仍生成根路径页面，显示欢迎信息及「备课讲义」「论文精读」入口；不需要恢复 `legacy_posts/` 或创建虚构文章。存在文章时继续使用原有分页配置和日期排序。

运行 `npm test` 检查空首页与添加文章后的分页行为；运行 `npm run build` 生成 `public/index.html`。发布时必须包含该文件，否则博客根地址会返回 404。
