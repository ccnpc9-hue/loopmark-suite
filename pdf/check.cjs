const { chromium } = require("../.test-tools/node_modules/playwright-core");
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  url = require("node:url"),
  path = require("node:path");
const { PDFDocument } = require("pdf-lib"),
  { unzipSync } = require("fflate");
process.chdir(__dirname);
fs.mkdirSync("qa", { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 928 } });
    const requests = [],
      errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message.slice(0, 250));
    });
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) requests.push(r.url());
    });
    p.on("console", (msg) => {
      if (msg.type() === "error") console.log(msg.text().slice(0, 200));
    });
    p.setDefaultTimeout(8000);
    const loc = (s) => p.locator(s),
      click = (s) => loc(s).first().click(),
      fill = (s, v) => p.fill(s, v),
      shot = (n) => p.screenshot({ path: "qa/" + n + ".png", fullPage: true });
    const input = (files) => p.setInputFiles("#files", files);
    const wait = async () => {
      await p.waitForFunction(() => !document.querySelector("#zone").inert);
      return p.innerText("#message");
    };
    const width = async (w) => {
      await p.setViewportSize({ width: w, height: 840 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "horizontal overflow",
      );
    };
    const download = async (s) => {
      const [d] = await Promise.all([p.waitForEvent("download"), click(s)]);
      return fs.readFileSync(await d.path());
    };
    const build = async () => {
      await click("#build");
      console.log("Prepare:", await wait());
    };
    const live=process.argv.includes("--live");
    const endpoint="https://parcel-pdf.loopmark-tools.workers.dev/";
    const res=await p.goto(live?endpoint:url.pathToFileURL(path.resolve("public/index.html")).href,{timeout:90000});
    if(live){
      assert.equal(res.status(),200);
      assert.ok(res.headers()["content-security-policy"].includes("connect-src 'none'"));
      assert.ok((await res.body()).equals(fs.readFileSync("public/index.html")));
      assert.deepEqual(requests,[endpoint]);
      requests.length=0;
      console.log("HTTPS 200, CSP, byte match. Disconnecting now.");
    }
    await p.context().setOffline(true);
    await click("#privacy");
    assert.match(await p.innerText("#body"), /never sends file names/);
    await click("#close");
    await shot("home");
    await click("#demo");
    await p.waitForTimeout(700);
    console.log("Sample:", await wait());
    await shot("pages");
    assert.equal(await loc(".card").count(), 6);
    await build();
    await shot("export");
    const zip = unzipSync(await download("#zip"));
    let count = 0;
    for (const [name, data] of Object.entries(zip)) {
      const doc = await PDFDocument.load(data);
      console.log(name, data.length, doc.getPageCount());
      assert.ok(data.length <= 100000);
      count += doc.getPageCount();
      fs.writeFileSync("qa/" + name, data);
    }
    assert.equal(count, 6);
    await p.selectOption("#mode", "fit");
    await build();
    assert.match(await wait(), /Enable image/);
    await fill("#limit", "250");
    await click("#shrink");
    await build();
    assert.match(await p.innerText("#results"), /fits without compression/);
    await click("#shrink");
    await p.selectOption("#mode", "size");
    await fill("#limit", "100");
    await build();
    await width(390);
    await shot("mobile");
    await width(320);
    await fill("#limit", "10");
    await build();
    assert.match(await wait(), /Linked pages/);
    await fill("#range", "1, 3-4");
    await click("#selectRange");
    await click("#extract");
    assert.equal(await loc(".card").count(), 3);
    await click("#undo");
    await click('[data-a="turn"]');
    await click('[data-a="right"]:not([disabled])');
    await p.selectOption("#mode", "one");
    await build();
    const merged = await download("button[data-index]");
    fs.writeFileSync("qa/merged.pdf", merged);
    const doc = await PDFDocument.load(merged);
    assert.equal(doc.getPage(1).getRotation().angle, 90);
    await p.selectOption("#mode", "count");
    await fill("#each", "2");
    await build();
    assert.equal(await loc(".part").count(), 3);
    await p.selectOption("#mode", "manual");
    await build();
    assert.equal(await loc(".part").count(), 2);
    await click("#reset");
    await width(390);
    await shot("phone");
    await input({
      name: "broken.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("bad"),
    });
    assert.match(await wait(), /damaged/);
    const form = await PDFDocument.create();
    form.getForm().createTextField("Name").addToPage(form.addPage());
    await input({
      name: "form.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await form.save()),
    });
    assert.match(await wait(), /Forms/);
    await input(["qa/merged.pdf", "qa/phone.png"]);
    console.log(await wait());
    assert.equal(await loc(".card").count(), 7);
    await click("#shrink");
    await p.selectOption("#mode", "one");
    await build();
    const flat = await download("button[data-index]");
    fs.writeFileSync("qa/image.pdf", flat);
    assert.equal((await PDFDocument.load(flat)).getPageCount(), 7);
    await click("#help");
    await click("#close");
    await click("#reset");
    await input(["qa/home.png"]);
    await wait();
    await p.selectOption("#mode", "fit");
    await p.selectOption("#unit", "KB");
    await fill("#limit", "10");
    await click("#shrink");
    await build();
    assert.match(await wait(), /Smallest tested/);
    await fill("#limit", "85");
    await build();
    const fit = await download("button[data-index]");
    assert.ok(fit.length <= 85000);
    console.log("One-file result:", fit.length, await p.innerText("#results"));
    fs.writeFileSync("qa/fit.pdf", fit);
    await click("#reset");
    const chinese = await browser.newPage();
    await chinese.setContent(
      '<meta charset="utf-8"><h1>材料清单</h1><p>申请编号 12345</p>',
    );
    const cn = await chinese.pdf();
    await chinese.close();
    await input([
      { name: "中文.pdf", mimeType: "application/pdf", buffer: cn },
      { name: "Second.pdf", mimeType: "application/pdf", buffer: merged },
    ]);
    await wait();
    assert.equal(await loc(".card").count(), 7);
    await click(".preview");
    await click("#close");
    await p.selectOption("#mode", "one");
    await build();
    const cnOut = await download("button[data-index]");
    fs.writeFileSync("qa/chinese.pdf", cnOut);
    assert.equal((await PDFDocument.load(cnOut)).getPageCount(), 7);
    await click(".card input");
    await click("#remove");
    assert.equal(await loc(".card").count(), 6);
    await click("#reset");
    await input({
      name: "large.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.alloc(50000001),
    });
    assert.match(await wait(), /50 MB/);
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
    console.log("PASS; offline after load, no processing requests");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 450), e.stack.split("\n").slice(-2));
  process.exitCode = 1;
});
