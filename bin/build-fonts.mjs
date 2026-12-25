// 思源宋体全字库 4 MB 多，这里只留站内用到的字，切成两份：
//   core：界面和至少一半文章都用到的字，每页都要；rest：其余的字，浏览器按需下载。
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import subsetFont from 'subset-font';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'src/generated');
const read = (dir, test) =>
  readdirSync(join(root, dir), { recursive: true }).filter((f) => test.test(f)).map((f) => readFileSync(join(root, dir, f), 'utf8'));

const ui = read('src', /\.(astro|js)$/).join('');
const posts = read('source/_posts', /\.md$/);
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');

const used = new Map();
for (const text of posts) for (const c of new Set(text)) used.set(c, (used.get(c) ?? 0) + 1);
// 后一串是排版时自动替换出来的字符（弯引号、省略号、破折号等），原文里不一定有
const core = new Set([...ui, ...ascii, ...'“”‘’…–—©®™±·《》「」【】、，。：；？！（）']);
for (const [c, n] of used) if (n * 2 >= posts.length) core.add(c);
const rest = new Set([...used.keys()].filter((c) => !core.has(c)));

const parts = { core, rest };
const text = (set) => [...set].filter((c) => c >= ' ').sort().join('');
const source = readFileSync(join(root, 'assets/fonts/NotoSerifSC-VF.woff2'));
const hash = createHash('sha256').update(text(core) + '\n' + text(rest)).update(source).update(readFileSync(import.meta.filename)).digest('hex');
const cssFile = join(out, 'fonts.css');

if (existsSync(cssFile) && readFileSync(cssFile, 'utf8').includes(hash)) {
  console.log('字体：用字没有变化，沿用上次的结果');
} else {
  mkdirSync(out, { recursive: true });
  let css = `/* ${hash} */\n`;
  for (const [name, set] of Object.entries(parts)) {
    // 不要用 variationAxes 裁字重：harfbuzz 会把 CFF2 字体的 head 外框写坏，浏览器会拒收
    const font = await subsetFont(source, text(set), { targetFormat: 'woff2' });
    writeFileSync(join(out, `${name}.woff2`), font);
    const range = [...text(set)].map((c) => `U+${c.codePointAt(0).toString(16)}`).join(',');
    css += `@font-face{font-family:"Blog Serif";src:url("./${name}.woff2") format("woff2");font-weight:200 900;font-display:swap;unicode-range:${range}}\n`;
    console.log(`字体：${name} ${set.size} 字，${Math.round(font.length / 1024)} KB`);
  }
  writeFileSync(cssFile, css);
}
