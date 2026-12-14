/**
 * 构建后修补 index.html：去掉 crossorigin（IIS 反代下可能导致外网 CSS/JS 不生效）
 */
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'public', 'dist', 'index.html');

if (!fs.existsSync(htmlPath)) {
  console.error('未找到 public/dist/index.html，请先构建前端');
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/\s+crossorigin/g, '');
html = html.replace(
  /<link[^>]*fonts\.googleapis\.com[^>]*>\s*/i,
  ''
);

fs.writeFileSync(htmlPath, html, 'utf8');
console.log('已修补 dist/index.html（移除 crossorigin 与 Google Fonts）');
