import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';

const files = import.meta.glob('/source/_posts/*.md', { query: '?raw', import: 'default', eager: true });
const REQUIRED = ['title', 'date', 'permalink', 'description', 'categories', 'tags'];

function parse(file, raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error(`${file} 缺少 front matter（开头两行 --- 之间的部分）`);
  const data = load(m[1]);
  const missing = REQUIRED.filter((k) => !data[k]?.toString().length);
  if (missing.length) throw new Error(`${file} 的 front matter 缺少：${missing.join('、')}`);
  const time = data.date instanceof Date ? data.date.toISOString() : String(data.date).replace(' ', 'T');
  return {
    ...data,
    time,
    date: time.slice(0, 10),
    path: data.permalink.replace(/^\/|\/$/g, ''),
    // 首页按第一个标签分栏
    section: data.tags[0],
    dir: join(process.cwd(), file.replace(/\.md$/, '')),
    body: m[2],
  };
}

export const posts = Object.entries(files)
  .map(([file, raw]) => parse(file, raw))
  .sort((a, b) => b.time.localeCompare(a.time));

export const url = (post) => `/${post.path}/`;
export const day = (date) => date.replaceAll('-', '.');

/** 与文章同名文件夹里的配图、脚本等，随文章发布到同一网址下 */
export const assets = (post) => (existsSync(post.dir) ? readdirSync(post.dir) : []);

/** 读 PNG 头里的宽高，给 <img> 占位，避免图片加载时页面跳动 */
export function pngSize(post, name) {
  const file = join(post.dir, decodeURIComponent(name));
  if (!name.endsWith('.png') || !existsSync(file)) return null;
  const head = readFileSync(file).subarray(16, 24);
  return { width: head.readUInt32BE(0), height: head.readUInt32BE(4) };
}

/** 按 key(post) 的结果分组，保持文章的时间顺序 */
export function groupBy(list, key) {
  const groups = new Map();
  for (const post of list) for (const k of [key(post)].flat()) groups.set(k, [...(groups.get(k) ?? []), post]);
  return groups;
}

export const rows = (list) => list.map((p) => ({ href: url(p), title: p.title, meta: day(p.date) }));

const DIGITS = '〇一二三四五六七八九';
/** 2026-12-21 → 二〇二六年十二月 */
export function chineseMonth(date) {
  const [y, m] = date.split('-');
  const month = Number(m);
  return `${[...y].map((d) => DIGITS[d]).join('')}年${month >= 10 ? '十' : ''}${month === 10 ? '' : DIGITS[month % 10]}月`;
}
