const {chromium}=require('./.test-tools/node_modules/playwright-core');
const assert=require('node:assert/strict');
const make=require('./site/plan');
let cases=0;
for(const mode of ['flat','round']) for(const start of [...Array.from({length:199},(_,i)=>i+2),2000]){
 for(let end=Math.ceil(start/2);end<start;end++){
  const steps=make(start,end,mode);
  assert.equal(steps.reduce((a,s)=>a+s.k+s.dec*2,0),start);
  assert.equal(steps.reduce((a,s)=>a+s.k+s.dec,0),end);
  const gaps=steps.map(s=>s.k);
  if(!steps.at(-1).dec) gaps[0]+=gaps.pop();
  assert.ok(Math.max(...gaps)-Math.min(...gaps)<=1);
  cases++;
 }
}
console.log(cases,'plans OK');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-proxy-server']});
 try{
 for(const width of [320,390,1280]){
 const p=await browser.newPage({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('site/index.html')).href);
 const check=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const submit=async(a,b)=>{
 await p.fill('#start',String(a));await p.fill('#end',String(b));await p.click('form button.primary');await check();
 };
 const eq=async(s,t)=>assert.equal(await p.textContent(s),t);
 await check();
 await p.screenshot({path:width+'.png',fullPage:true});
 await eq('#badge','Example');
 await submit(100,93);
 await eq('#action','K12, K2tog');
 await p.click('#next');await p.reload();await eq('#step','Step 2 of 7');
 await p.click('#undo');await eq('#step','Step 1 of 7');
 await p.locator('.toggle span').last().click();await submit(32,31);
 await eq('#action','K15, K2tog');await p.click('#next');await eq('#action','K15');await p.click('#next');await eq('#action','31 stitches');
 await p.click('#reset');await eq('#step','Step 1 of 2');
 await submit(2,1);await eq('#action','K2tog');await p.click('#next');await eq('#action','1 stitch');await check();
 await submit(2000,1000);assert.equal(await p.locator('li').count(),1000);
 for(const pair of [['',3],[0,1],[20,9],[10,10],[10,11],[3.5,2],[2001,1800],['1e2',70]]){
 await submit(...pair);assert.ok(await p.textContent('#error'));assert.ok(await p.isHidden('#plan'));
 }
 await p.click('#example');await eq('#summary','108 → 103 stitches');
 await p.click('#clear');assert.equal(await p.evaluate(()=>localStorage.length),0);
 assert.deepEqual(errors,[]);
 console.log(width,'OK');await p.close();
 }
 }finally{await browser.close()}
})();

