const fs = require("node:fs");
process.chdir(__dirname);
const esbuild = require("esbuild");
const read = (f) => fs.readFileSync(f, "utf8");
const { outputFiles } = esbuild.buildSync({
  entryPoints: ["app.js"],
  write: false,
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2023",
  minify: true,
  legalComments: "inline",
  charset: "ascii",
});
const licenses = [
  "pdfjs-dist/LICENSE",
  "pdf-lib/LICENSE.md",
  "fflate/LICENSE",
  "@pdf-lib/standard-fonts/LICENSE.md",
  "@pdf-lib/upng/LICENSE",
  "pako/LICENSE",
  "tslib/LICENSE.txt",
]
  .map((f) =>
    fs.existsSync("node_modules/" + f)
      ? f + "\n" + read("node_modules/" + f)
      : "",
  )
  .join("\n");
const code=outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const hash=require("node:crypto").createHash("sha256").update(code).digest("base64");
const html = read("index.html")
  .replace("APP_HASH",()=>hash)
  .replace("/*CSS*/", () => read("style.css"))
  .replace("/*APP*/", () => code)
  .replace(
    "</body>",
    () =>
      '<template id="licenses">' +
      licenses.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
      "</template></body>",
  );
fs.mkdirSync("public", { recursive: true });
fs.writeFileSync("public/index.html", html);
fs.writeFileSync(
  "public/_headers",
  "/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  Content-Security-Policy: frame-ancestors 'none'; connect-src 'none'; form-action 'none'\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n",
);
console.log("Built offline page:", Buffer.byteLength(html));
