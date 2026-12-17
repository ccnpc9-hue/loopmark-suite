// Embedding the arena avoids file:// canvas taint when using WebGL2 offline.
const fs = require('node:fs'),
  path = require('node:path');
process.chdir(path.join(__dirname, '..'));
const read = (file) => fs.readFileSync(file, 'utf8');
const data = (file) =>
  'data:image/png;base64,' + fs.readFileSync('assets/' + file + '.png').toString('base64');
fs.writeFileSync('arena-data.js', 'window.ARENA_DATA="' + data('arena') + '";');
if (process.argv.includes('--assets')) process.exit(0);
let html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + read('style.css') + '</style>')
  .replace(
    /<script src="([^"]+)"><\/script>/g,
    (_, file) => '<script>\n' + read(file).replace(/<\/script/gi, '<\\/script') + '\n</script>',
  );
for (const file of [
  'cover-six',
  'astral',
  'spirit',
  'ultimate-arcane',
  'ultimate-blades',
  'ultimate-spirits',
])
  html = html.replaceAll('assets/' + file + '.png', () => data(file));
const target = '星烬双生.html';
fs.writeFileSync(target, html);
console.log(target, (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MB');
