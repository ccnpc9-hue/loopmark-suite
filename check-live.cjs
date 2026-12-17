const {chromium}=require('./.test-tools/node_modules/playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url='https://knit.loopmark-tools.workers.dev/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(15000);
    const res=await page.goto(url);
    console.log(res.status(),await page.title());
    assert.equal(res.status(),200);
    assert.ok((await res.body()).equals(fs.readFileSync('site/index.html')));
    for(const f of ['app.js','style.css','plan.js']){
      const bytes=await page.evaluate(async f=>Array.from(new Uint8Array(await (await fetch(f)).arrayBuffer())),f);
      assert.ok(Buffer.from(bytes).equals(fs.readFileSync('site/'+f)),f);
    }
    await page.fill('#start','100');
    await page.fill('#end','93');
    await page.click('form button.primary');
    assert.equal(await page.textContent('#action'),'K12, K2tog');
    await page.click('#next');
    await page.reload();
    assert.equal(await page.textContent('#step'),'Step 2 of 7');
    console.log('4 files, calculation, reload OK');
  } finally {await browser.close()}
})();
