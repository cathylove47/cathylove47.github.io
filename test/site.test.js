// 检查 npm run build 的产物，发布前由 bin/deploy.sh 运行
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'public');
const STANDALONE = /^(courses|pathology-atlas|cine-mri|lab-status|uploads)(\/|$)/;
const pages = readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.html') && !STANDALONE.test(f));
const html = (file) => readFileSync(join(out, file), 'utf8');

test('每篇文章都有页面，并且出现在首页目录里', () => {
  const home = html('index.html');
  for (const file of readdirSync(join(root, 'source/_posts')).filter((f) => f.endsWith('.md'))) {
    const path = readFileSync(join(root, 'source/_posts', file), 'utf8').match(/^permalink:\s*(\S+)/m)[1].replace(/^\/|\/$/g, '');
    assert.ok(existsSync(join(out, path, 'index.html')), `${file} 没有生成 /${path}/`);
    assert.ok(home.includes(`href="/${path}/"`), `首页缺少 ${file}`);
  }
});

test('站内链接、图片和锚点都能打开', () => {
  const broken = [];
  for (const page of pages) {
    const base = new URL(page.replace(/index\.html$/, ''), 'https://cathy47.party/');
    for (const [, raw] of html(page).matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const link = new URL(raw.replaceAll('&amp;', '&'), base);
      if (link.origin !== base.origin) continue;
      let file = join(out, decodeURIComponent(link.pathname));
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      const id = decodeURIComponent(link.hash.slice(1));
      if (!existsSync(file)) broken.push(`${page} → ${raw}`);
      else if (id && !STANDALONE.test(link.pathname.slice(1)) && !readFileSync(file, 'utf8').includes(`id="${id}"`)) broken.push(`${page} → ${raw}（没有这个锚点）`);
    }
  }
  assert.deepEqual(broken, []);
});

test('没有渲染失败的公式', () => {
  assert.deepEqual(pages.filter((p) => html(p).includes('katex-error')), []);
});
