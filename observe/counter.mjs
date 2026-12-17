import { DurableObject } from 'cloudflare:workers';
const until=Date.parse('2026-12-31T00:00:00+08:00');

const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex'};
const reply=status=>new Response(null,{status,headers});
export class Counter extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);
  this.sql=ctx.storage.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS counts(day TEXT,source TEXT,event TEXT,n INTEGER,PRIMARY KEY(day,source,event))');
 }
 add(source,event){
  const day=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  this.sql.exec('INSERT INTO counts VALUES(?,?,?,1) ON CONFLICT(day,source,event) DO UPDATE SET n=n+1',day,source,event);
 }
 report(){return this.sql.exec('SELECT * FROM counts ORDER BY day,source,event').toArray()}
}
export default {
 async fetch(req,env){
  const url=new URL(req.url);
  if(!url.pathname.startsWith('/_metrics/'))return env.ASSETS.fetch(req);
  const db=env.COUNTS.getByName('daily');
  if(url.pathname==='/_metrics/report'&&req.method==='GET'){
   const key=req.headers.get('authorization')||'';
   if(!/^Bearer [A-F0-9]{64}$/.test(key))return reply(403);
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key.slice(7)));
   if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase()!==env.REPORT_SHA256)return reply(403);
   return Response.json({rows:await db.report()}, {headers});
  }
  const m=url.pathname.match(/^\/_metrics\/(direct|search|community|referral|recruit)\/(visit|use|deep|probe)$/);
  const same=req.headers.get('Sec-Fetch-Site')==='same-origin'||req.headers.get('Origin')===url.origin;
  if(!m||req.method!=='POST'||!same||url.search||Number(req.headers.get('Content-Length')||0)!==0)return reply(400);
  if(m[2]==='probe'){await db.report();return reply(204)}
  if(Date.now()<until&&!/bot|crawler|spider|headless|lighthouse|preview/i.test(req.headers.get('user-agent')||''))await db.add(m[1],m[2]);
  return reply(204);
 }
};
