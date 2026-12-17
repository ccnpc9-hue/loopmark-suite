const {chromium}=require('../.test-tools/node_modules/playwright-core');
const assert=require('node:assert/strict');
const live=process.argv.includes('--live');
const dir=__dirname;
const url=live?'https://magic.loopmark-tools.workers.dev/':require('node:url').pathToFileURL(dir+'/index.html').href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 const errors=[],files=new Set();
 const scripts=new Map();
 page.on('response',r=>{if(r.url().endsWith('.js'))scripts.set(r.url(),r)});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith('https:')){if(!r.ok())errors.push(r.status()+' '+r.url());files.add(r.url())}});
 page.on('requestfailed',r=>errors.push(r.url().slice(0,100)));
 const res=await page.goto(url,{timeout:180000});
 if(live)assert.equal(res.status(),200);
 console.log(await page.title(),files.size,errors);
 const click=id=>page.locator('[data-do='+id+']:visible').first().click({timeout:10000});
 await click('mute');await click('select');
 assert.equal(await page.locator('.hero').count(),6);
 assert.equal(await page.locator('.ultArt').evaluateAll(images=>images.filter(i=>i.naturalWidth>0).length),3);
 if(live){
 const fs=require('node:fs');
 for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.js'))){
 const r=scripts.get(url+file);
 if(!r)throw Error(file);
 assert.ok((await r.body()).equals(fs.readFileSync(dir+'/'+file)),file);
 }
 }
 await page.locator('[data-do=hero][data-id=fire]').click();
 await click('start');await page.waitForSelector('#hud .skill');
 await page.mouse.click(870,415,{button:'right'});
 await page.waitForFunction(()=>document.querySelector('.cast .slot b')?.textContent);
 await page.keyboard.press('q');
 await page.waitForFunction(()=>document.querySelector('.heroName')?.textContent.includes('维拉'));
 await page.keyboard.press('p');await page.waitForSelector('.pause .note');
 await click('leave');await click('menu');await page.waitForSelector('#title');
 assert.deepEqual(errors,[]);
 console.log('Start, cast, switch, pause, menu OK. HTTPS resources:',files.size);
 }finally{await browser.close()}
})();
