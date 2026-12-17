(()=>{
 const until=Date.parse('2026-12-31T00:00:00+08:00');
 if(location.protocol!=='https:'||navigator.webdriver||navigator.globalPrivacyControl||navigator.doNotTrack==='1'||location.search.includes('no_count=1')||Date.now()>=until)return;
 let host='';
 try{host=new URL(document.referrer).hostname}catch{}
 const campaign=new URLSearchParams(location.search).get('utm_source');
 const channel=campaign==='knitgroup'||campaign==='recruit'?'recruit':campaign==='reddit'||/(^|\.)reddit\.com$/.test(host)?'community':/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host)?'search':host&&host!==location.hostname?'referral':'direct';
 let memory={};
 function send(action){
  if(document.visibilityState!=='visible'||Date.now()>=until)return;
  const now=Date.now();
  try{memory=JSON.parse(sessionStorage.getItem('tool-count')||'null')||memory}catch{}
  if(!memory.time||now-memory.time>1800000)memory={source:channel};
  memory.time=now;
  for(const event of ['visit',action]){
   if(memory[event]||(event==='deep'&&!memory.use))continue;
   memory[event]=true;
   fetch('/_metrics/'+memory.source+'/'+event,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  }
  try{sessionStorage.setItem('tool-count',JSON.stringify(memory))}catch{}
 }
 window.toolCount=send;
 document.addEventListener('visibilitychange',()=>send('visit'));
 send('visit');
})();
