let sample=true;
$('#srt').addEventListener('input',()=>{
 if(sample){
 for(const id of ['first','last','mid','ta','tb','tc'])$('#'+id).value='';
 sample=false;
 }
});
form.onreset=()=>{sample=true};
function parseTime(s){
 if(/^\d+([.,]\d{1,3})?$/.test(s))return Math.round(Number(s.replace(',','.'))*1000);
 const m=s.match(/^(\d{1,2}):([0-5]\d):([0-5]\d)(?:[.,](\d{1,3}))?$/);
 requireThat(m,'Use a time like 00:01:23.500 or seconds like 83.5.');
 return ((+m[1]*60+Number(m[2]))*60+Number(m[3]))*1000+Number((m[4]||'').padEnd(3,'0'));
}
function stamp(t){
 const pad=x=>String(x).padStart(2,'0');
 return [Math.floor(t/3600000),Math.floor(t/60000)%60,Math.floor(t/1000)%60].map(pad).join(':')+','+String(t%1000).padStart(3,'0');
}
function calculate(){
 const text=get('srt'),map=new Map();
 requireThat(text&&text.length<4000000,'Paste numbered SRT text under 4 million characters.');
 const cues=text.split(/\n[ \t]*\n+/).map((block,i)=>{
 const [id,line,...body]=block.split('\n'),match=line?.match(/^(\S+)\s+-->\s+(\S+)\s*$/);
 requireThat(/^\d+$/.test(id)&&!map.has(+id)&&match&&body.length&&!body.some(x=>x.includes('-->')),'Check block '+(i+1)+'. Use unique cue numbers, a timing line and text, separated by blank lines.');
 const a=parseTime(match[1]),b=parseTime(match[2]);
 requireThat(b>a,'Cue '+id+' needs an end time after its start.');
 map.set(+id,a);return {id,a,b,body};
 });
 function anchor(key,time){
 const id=number(key,9999999,0,true),t=parseTime(get(time));
 requireThat(map.has(id)&&t<360000000,'Check cue '+id+' and its video time (under 100 hours).');
 return [map.get(id),t];
 }
 const [x,u]=anchor('first','ta'),[y,v]=anchor('last','tb');
 requireThat(y>x&&v>u,'Choose two cues and video times in increasing order.');
 const rate=(v-u)/(y-x),convert=t=>Math.round(u+(t-x)*rate);
 let check='Middle cue not checked.',warn=false;
 if(get('mid')||get('tc')){
 const [m,n]=anchor('mid','tc');requireThat(m>x&&m<y,'Choose a check cue between the anchors.');
 const diff=convert(m)-n;warn=Math.abs(diff)>250;
 check='Middle cue: '+(diff?Math.abs(diff)+' ms '+(diff>0?'late':'early'):'exact match')+'.'+(warn?' Check for missing scenes or a different cut.':'');
 }
 const preview=[];
 const content=cues.map(({id,a,b,body},i)=>{
 const l=convert(a),r=convert(b);
 requireThat(l>=0&&r<360000000&&r>l,'Cue '+id+' would be outside the SRT range or too short. Adjust the anchors.');
 if(i<4||i===cues.length-1)preview.push([id,stamp(a),stamp(l)]);
 return [id,stamp(l)+' --> '+stamp(r),...body].join('\r\n');
 }).join('\r\n\r\n');
 download('adjusted.srt',content+'\r\n');
 return hero(cues.length+' cues',fmt(rate,6)+'× time scale · first anchor shift '+(u-x)+' ms')+'<p class="'+(warn?'warning':'')+'">'+check+'</p>'+table(['Cue','Original start','New start'],preview)+'<p>Preview of up to five cues. UTF-8 SRT download includes all cues.</p>';
}
