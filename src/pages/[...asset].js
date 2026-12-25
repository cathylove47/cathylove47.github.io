import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assets, posts } from '../lib/posts.js';

export const getStaticPaths = () =>
  posts.flatMap((post) => assets(post).map((name) => ({ params: { asset: `${post.path}/${name}` }, props: { file: join(post.dir, name) } })));

const TYPES = { css: 'text/css', js: 'text/javascript', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', webp: 'image/webp' };

export const GET = ({ props }) =>
  new Response(readFileSync(props.file), { headers: { 'Content-Type': TYPES[props.file.split('.').pop()] ?? 'text/plain; charset=utf-8' } });
