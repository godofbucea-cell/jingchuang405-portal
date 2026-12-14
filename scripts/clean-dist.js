const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'public', 'dist');

try {
  fs.rmSync(distDir, { recursive: true, force: true });
  console.log('已清理 public/dist');
} catch (err) {
  console.warn('清理 public/dist 失败（OneDrive 可能占用文件），继续构建…');
}
