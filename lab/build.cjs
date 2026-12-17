const fs=require('node:fs'), path=require('node:path');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
for(const id of ['frames','listen','lists','bake','sync']){
 const {brand,title,tag,intro,theme,art,fields,button,result,notes}=require('./'+id+'.cjs');
 const dir=id+'/public';
 fs.mkdirSync(dir,{recursive:true});
 const put=(name,value)=>fs.writeFileSync(dir+'/'+name,value);
 put('index.html',`<!doctype html><html lang="en"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${escape(title)} | ${brand}</title><meta name="description" content="${escape(intro)}">
 <link rel="stylesheet" href="style.css"><script defer src="app.js"></script></head>
 <body class="${id}"><header><b><svg viewBox="0 0 32 32" width="31" aria-hidden="true">${art}</svg>${brand}</b><span>Runs in your browser</span></header>
 <main><div class="hero"><small>${tag}</small><h1>${title}</h1><p>${intro}</p></div>
 <div class="layout"><form novalidate autocomplete="off"><div class="bar"><h2>Inputs</h2><button type="button" id="example">Load example</button></div>
 ${fields}<p role="alert" id="error"></p><button class="primary">${button} <span>→</span></button></form>
 <section tabindex="-1"><div class="bar"><h2>${result}</h2><em>Example</em></div>
 <div id="out" aria-live="polite"></div><button id="save" hidden>↓ Download</button></section></div>
 <article>${notes.map(([a,b])=>'<div><h3>'+a+'</h3><p>'+b+'</p></div>').join('')}</article>
 </main><footer>${brand} &nbsp; / &nbsp; No account, ads or uploads. Your inputs stay on this device.</footer></body></html>`);
 put('style.css',':root{'+theme.split(' ').map((v,i)=>'--'+['accent','soft','bg','ink'][i]+':#'+v).join(';')+'}\n'+read('base.css'));
 put('app.js',read('base.js')+'\n'+read(id+'.js')+'\nstart();\n');
 put('_headers','/*\n  Content-Security-Policy: default-src \'none\'; script-src \'self\'; style-src \'self\'; img-src \'self\'; base-uri \'none\'; form-action \'none\'; frame-ancestors \'none\'\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n');
 fs.writeFileSync(id+'/wrangler.jsonc',JSON.stringify({name:id,compatibility_date:'2026-12-01',workers_dev:true,preview_urls:false,assets:{directory:'./public'}},null,2));
}
require('../observe/prepare.cjs');
