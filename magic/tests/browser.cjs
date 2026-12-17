const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path'),
  fs = require('node:fs');
const url = (file) => pathToFileURL(path.resolve(__dirname, '..', file)).href;
const output = path.resolve(__dirname, 'screens');
async function open(w = 1440, h = 810, gl = false) {
  fs.mkdirSync(output, { recursive: true });
  const executablePath =
    process.env.CHROME_PATH;
  const browser = await chromium.launch({
    ...(executablePath ? {executablePath} : {channel:'chrome'}),
    headless: true,
    args: gl ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [],
  });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (err) => {
    console.error(err);
    errors.push(String(err));
  });
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) console.log(msg.text().slice(0, 240));
  });
  const snap = async (name) => page.screenshot({ path: path.join(output, name + '.jpg'), quality: 93 });
  return { browser, page, errors, snap };
}
module.exports = { open, url, output };
