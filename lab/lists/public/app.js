'use strict';
const $=s=>s.startsWith('#')?document.getElementById(s.slice(1)):document.querySelector(s),form=$('form'),out=$('#out'),save=$('#save');
const get=id=>$('#'+id).value.trim();
const sampleValues=()=>JSON.stringify(Array.from(form.elements,x=>x.type==='checkbox'?x.checked:x.value.trim()));
const originalValues=sampleValues();
let custom=false;
function requireThat(ok,message){if(!ok)throw new Error(message)}
function number(id,max=10000,min=0,integer=false){
 const raw=get(id),x=Number(raw);
 requireThat(/^\d*\.?\d+$/.test(raw)&&x>=min&&x<=max&&(!integer||Number.isInteger(x)), $('label[for="'+id+'"]')?.textContent+' must be '+(integer?'a whole number ':'')+'between '+min+' and '+max+'.');
 return x;
}
const fmt=(n,d=2)=>String(+n.toFixed(d));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function table(head,rows){
 return '<div class="scroll"><table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const hero=(v,desc)=>'<div class="answer"><strong>'+esc(v)+'</strong><p>'+esc(desc)+'</p></div>';
const svg=body=>'<svg class="chart" aria-hidden="true" viewBox="0 0 440 130">'+body+'</svg>';
function download(name,text){
 save.hidden=false;save.textContent='↓ Download '+name;
 save.onclick=()=>{
 if(custom)window.toolCount?.('deep');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=name;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 };
}
function invalidate(){
 save.hidden=true;save.onclick=null;$('#error').textContent='';$('em').textContent='Edited';
 out.innerHTML='<p>Run the tool to update your results.</p>';
}
function render(demo=false,scroll=true){
 invalidate();
 try{
   out.innerHTML=calculate();
   custom=!demo&&sampleValues()!==originalValues;
   if(custom)window.toolCount?.('use');
   $('em').textContent=demo?'Example':'Updated';
   if(scroll&&matchMedia('(max-width:800px)').matches){$('section').focus({preventScroll:true});$('section').scrollIntoView()}
 }catch(e){save.hidden=true;$('#error').textContent=e.message;$('em').textContent='Check inputs'}
}
function start(){
 form.oninput=invalidate;form.onsubmit=e=>{e.preventDefault();render()};
 $('#example').onclick=()=>{form.reset();render(true)};
 render(true,false);
}

function calculate(){
 const groups=new Map();
 for(const [side,id] of ['left','right'].entries()){
 const start=number(side?'b':'a',10000000,1,true),raw=$('#'+id).value;
 requireThat(!raw.includes('\t'),'Paste one column at a time. Tabs indicate extra columns.');
 const lines=raw.split('\n');
 requireThat(lines.length<=20000&&raw.length<=2000000,'Keep each list under 2 MB of text and at most 20,000 lines.');
 requireThat(raw.trim(),'Paste at least one item into each list.');
 lines.forEach((line,i)=>{
 if(!line.trim())return;
 let key=$('#trim').checked?line.trim():line;
 if($('#ignore').checked)key=key.toLowerCase();
 if(!groups.has(key))groups.set(key,[[],[]]);
 groups.get(key)[side].push([line,start+i]);
 });
 }
 const rows=[];let pairs=0;
 for(const [a,b] of groups.values()){
 const n=Math.min(a.length,b.length);pairs+=n;
 const side=a.length>b.length?'A':'B';
 for(const [val,line] of (side==='A'?a:b).slice(n))rows.push([val,a.length,b.length,side+' · '+line]);
 }
 const head=['Item','A qty','B qty','Extra row'];
 if(rows.length)download('unmatched.txt',[head,...rows].map(r=>r.join('\t')).join('\n'));
 return hero(rows.length+' unmatched',pairs+' paired · '+groups.size+' distinct items')+(rows.length?table(head,rows.slice(0,200))+'<p>'+(rows.length>200?'Showing the first 200 rows. ':'')+'A · 3 means an extra copy in List A, row 3.</p>':'<p>All items match, including duplicate counts.</p>');
}

start();
