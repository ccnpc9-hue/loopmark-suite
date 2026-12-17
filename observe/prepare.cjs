const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(f,'utf8');
const write=fs.writeFileSync;
const verification=fs.existsSync(__dirname+'/google.json')?JSON.parse(read(__dirname+'/google.json')):{};
for(const name of ['knit','lists','listen','frames','bake','sync']){
 const base=path.resolve(__dirname,'..',name==='knit'?'.':'lab/'+name);
 const assets=name==='knit'?'site':'public',dir=base+'/'+assets+'/';
 const url='https://'+name+'.loopmark-tools.workers.dev/';
 const tag=verification[name]||'';
 if(tag&&!/^[\w-]+$/.test(tag))throw Error('Invalid verification token');
 const head='<link rel="canonical" href="'+url+'">'+(tag?'<meta name="google-site-verification" content="'+tag+'">':'')+'<script defer src="count.js"></script>';
 const notice='<div class="privacy">Through Dec 30, 2026 (UTC+8), we count visits, custom runs and key actions by traffic source. A tab flag prevents repeat counts. No input values are sent. <a href="/?no_count=1">Open without counting</a></div>';
 let html=read(dir+'index.html').replace(/<!--meta-->[\s\S]*?<!--endmeta-->/g,'').replace(/<!--notice-->[\s\S]*?<!--endnotice-->/g,'');
 html=html.replace('<title>','<!--meta-->'+head+'<!--endmeta--><title>').replace('</footer>','</footer><!--notice-->'+notice+'<!--endnotice-->');
 write(dir+'index.html',html);
 write(dir+'count.js',read(__dirname+'/count.js'));
 write(dir+'robots.txt','User-agent: *\nAllow: /\nDisallow: /_metrics/\nSitemap: '+url+'sitemap.xml\n');
 write(dir+'sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+url+'</loc></url></urlset>');
 if(!read(dir+'style.css').includes('.privacy{'))fs.appendFileSync(dir+'style.css','\n.privacy{font:13px/1.6 system-ui;color:#465362;padding:0 4px 24px}.privacy a{color:inherit}\n');
 if(name!=='knit')write(dir+'_headers',read(dir+'_headers').replace("connect-src 'self'; ",'').replace("script-src","connect-src 'self'; script-src"));
 const rel=name==='knit'?'./observe/':'../../observe/';
 write(base+'/wrangler.jsonc',JSON.stringify({name,main:rel+'counter.mjs',compatibility_date:'2026-12-01',workers_dev:true,preview_urls:false,assets:{directory:'./'+assets,binding:'ASSETS',run_worker_first:['/_metrics/*'],not_found_handling:'none'},durable_objects:{bindings:[{name:'COUNTS',class_name:'Counter'}]},migrations:[{tag:'v1',new_sqlite_classes:['Counter'] }],observability:{enabled:false}},null,2));
}
