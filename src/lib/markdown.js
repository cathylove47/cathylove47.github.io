import MarkdownIt from 'markdown-it';
import cjkFriendly from 'markdown-it-cjk-friendly';
import texmath from 'markdown-it-texmath';
import katex from 'katex';
import { slugize } from './slug.js';

// breaks / typographer 与旧站一致：单个换行就是换行，直引号自动转弯引号
const md = new MarkdownIt({ html: true, breaks: true, linkify: true, typographer: true, quotes: '“”‘’' });
// 让紧贴中文标点的 **加粗** 也能识别，例如「由**一个参数（角度）**决定」
md.use(cjkFriendly);
md.use(texmath, {
  engine: katex,
  delimiters: ['dollars', 'beg_end'],
  katexOptions: { throwOnError: false, strict: false },
});

const { rules } = md.renderer;

rules.heading_open = (tokens, i, options, env, self) => {
  const token = tokens[i];
  const inline = tokens[i + 1].children;
  const base = slugize(inline.map((t) => t.content).join(''));
  const n = (env.ids[base] = (env.ids[base] ?? 0) + 1);
  const id = n === 1 ? base : `${base}-${n}`;
  token.attrSet('id', id);
  if (token.tag === 'h2') {
    const text = inline.filter((t) => !t.type.startsWith('link_'));
    env.toc.push({ id, html: self.renderInline(text, options, env) });
  }
  return self.renderToken(tokens, i, options);
};

rules.image = (tokens, i, options, env) => {
  const src = tokens[i].attrGet('src');
  const alt = md.utils.escapeHtml(tokens[i].content);
  const size = env.sizeOf(src);
  const wh = size ? ` width="${size.width}" height="${size.height}"` : '';
  env.figures += 1;
  return `<span class="fig"><img src="${md.utils.escapeHtml(src)}" alt="${alt}"${wh} loading="lazy"><span class="cap"><b>图 ${env.figures}</b>${alt}</span></span>`;
};

rules.table_open = () => '<div class="tw"><table>';
rules.table_close = () => '</table></div>';

rules.link_open = (tokens, i, options, env, self) => {
  if (/^https?:\/\/(?!cathy47\.party)/.test(tokens[i].attrGet('href'))) {
    tokens[i].attrSet('target', '_blank');
    tokens[i].attrSet('rel', 'noopener');
  }
  return self.renderToken(tokens, i, options);
};

export function render(body, sizeOf = () => null) {
  const env = { ids: {}, toc: [], figures: 0, sizeOf };
  const html = md.render(body.replace(/<!--\s*more\s*-->/, ''), env);
  return { html, toc: env.toc };
}
