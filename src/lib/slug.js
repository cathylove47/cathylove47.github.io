// 与旧站（hexo-util slugize）同一套规则，标签网址和标题锚点保持不变
export const slugize = (s) =>
  s.replace(/[\u0000-\u001f]/g, '')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'<>,.?/]+/g, '-')
    .replace(/^-+|-+$/g, '');
