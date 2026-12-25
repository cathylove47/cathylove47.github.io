import { day, posts, url } from '../lib/posts.js';

const plain = (body) =>
  body.replace(/<!--[\s\S]*?-->|<(script|style|svg)[\s\S]*?<\/\1>|<[^>]+>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`#>|]+|-{3,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const GET = () =>
  Response.json(posts.map((p) => ({ url: url(p), title: p.title, date: day(p.date), text: `${p.tags.join(' ')} ${p.description} ${plain(p.body)}` })));
