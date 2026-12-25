import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://cathy47.party',
  // 'always' 会让 npm run dev 下的文章配图 404；构建产物本来就是目录形式
  trailingSlash: 'ignore',
  // 发布目录沿用 public/（部署脚本和论文精读的发布脚本都写它），所以 Astro 自己的静态目录改叫 static/
  outDir: './public',
  publicDir: './static',
  redirects: {
    '/links/': '/',
    '/archives/2026/': '/archives/',
    '/archives/2026/11/': '/archives/',
    '/archives/2026/12/': '/archives/',
  },
});
