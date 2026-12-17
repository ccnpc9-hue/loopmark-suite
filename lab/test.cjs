const {chromium}=require('../.test-tools/node_modules/playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),url=require('node:url');
process.chdir(__dirname);
const live=process.argv.includes('--live');
const cases={
 lists:['4 unmatched',{left:'ab\n\nAB\nab',right:'ab\nAB',a:'5'},'A · 8',{right:''},'Paste at least'],
 frames:['8.4 in',{widths:'20, 30',wall:'80',hooks:'5, 8'},'48',{wall:'48'},'do not fit'],
 bake:['0.78125× recipe',{'1unit':'cm','1width':'20.32','1n':'2'},'1× recipe',{'1n':'0'},'whole number'],
 listen:['66 min/day',{hr:'0',min:'1',days:'1',speed:'0.5'},'2 min/day',{min:'60'},'whole number'],
 sync:['exact match',{tc:'315'},'3000 ms early',{last:'1'},'increasing']
};
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
await Promise.all(Object.entries(cases).map(async([id,[ex,valid,expected,invalid,msg]])=>{
 const page=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true});
 page.setDefaultTimeout(4000);
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 const origin='https://'+id+'.loopmark-tools.workers.dev';
 page.on('request',r=>{if(/^http/.test(r.url())&&(!live||new URL(r.url()).origin!==origin))errors.push('unexpected network request')});
 const read=s=>page.locator(s).innerText();
 async function contains(t,s='#out'){assert.ok((await read(s)).includes(t),id+' '+t+' got: '+await read(s)+' '+errors)}
 async function submit(fields){
 for(const [k,v] of Object.entries(fields)){
 const item=page.locator('[id="'+k+'"]');
 if(await item.evaluate(e=>e.tagName)==='SELECT')await item.selectOption({label:v});else await item.fill(v);
 }
 await page.click('.primary');
 }
 for(const width of [1280,390,320]){
 await page.setViewportSize({width,height:850});
 const response=await page.goto(live?origin+'/':url.pathToFileURL(process.cwd()+'/'+id+'/public/index.html').href,{timeout:25000});
 if(live){
   assert.equal(response.status(),200);
   assert.ok(response.headers()['content-security-policy']?.includes("default-src 'none'"),id+' missing CSP');
   assert.ok((await response.body()).equals(fs.readFileSync(id+'/public/index.html')),id+' HTML mismatch');
 }
 await contains(ex);
 if(!live)await page.screenshot({path:id+'/'+width+'.png',fullPage:true});
 if(width===390&&['lists','sync'].includes(id)){
 const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#save')]);
 const data=fs.readFileSync(await dl.path(),'utf8');assert.ok(data.includes(id==='lists'?'A · 3':'00:10:13,000'));
 }
 await submit(valid);await contains(expected);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+' overflow');
 await submit(invalid);await contains(msg,'#error');
 await page.click('#example');await contains(ex);
 }
 if(id==='lists'){await submit({left:'<img src=x>',right:'a'});assert.equal(await page.locator('img').count(),0);await submit({left:'a'});await contains('0 unmatched')}
 if(id==='frames'){await submit({mode:'Fixed end margins',margin:'5',widths:'20, 20',wall:'100'});await contains('50 in')}
 if(id==='bake'){await submit({'0shape':'Rectangle','1shape':'Rectangle'});await contains('0.625×');await submit({ingredients:'1/2 cup'});await contains('decimal','#error')}
 if(id==='sync'){await submit({srt:'oops'});await contains('Check block','#error');await submit({srt:'1\n00:00:01,000 --> 00:00:02,000\nOne\n\n2\n00:00:04,000 --> 00:00:05,000\nTwo',first:'1',ta:'2',last:'2',tb:'5'});await contains('00:00:05,000')}
 assert.deepEqual(errors,[]);console.log(id,'OK');await page.close();
}));
}finally{await browser.close()}
})();
