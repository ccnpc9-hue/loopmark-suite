const fs = require('node:fs');
const path = require('node:path');
process.chdir(path.join(__dirname, '..'));
const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('style.css', 'utf8');
const scripts = [...html.matchAll(/<script src="([\w-]+\.js)"/g)].map(m => m[1]);
const images = (html + css).match(/assets\/[\w-]+\.png/g) || [];
fs.mkdirSync('public/assets', {recursive: true});
for (const file of new Set(['index.html', 'style.css', ...scripts, ...images])) {
  fs.copyFileSync(file, path.join('public', file));
}
