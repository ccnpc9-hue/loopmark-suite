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
 const t=number('hr',999,0,true)*60+number('min',59,0,true),s=number('speed',4,.25),d=number('days',365,1,true),b=number('budget',1440,1,true);
 requireThat(t>0,'Enter the time left in your audiobook.');
 requireThat(Math.abs(s*100-Math.round(s*100))<1e-8,'Enter speed to two decimal places at most.');
 const daily=x=>Math.ceil(t/(x*d)-1e-9);
 const need=daily(s),delta=b-need,minutes=Math.ceil(t/s-1e-9),minSpeed=Math.ceil(100*t/(b*d))/100;
 const speeds=[...new Set([1,1.25,1.5,1.75,2,s])].sort((a,b)=>a-b);
 const bars=Array.from({length:61},(_,i)=>{
 const ht=16+Math.abs(Math.sin(i*1.16)*Math.cos(i*.14))*85;
 return '<rect x="'+(7+i*7)+'" y="'+(65-ht/2)+'" width="4" height="'+ht+'" rx="2" fill="currentColor" opacity="'+(i<Math.round(61*Math.min(b/need,1))?1:.18)+'"/>';
 }).join('');
 return hero(need+' min/day',Math.floor(minutes/60)+'h '+minutes%60+'m left at '+s+'× · '+d+' listening day'+(d>1?'s':''))+svg(bars)+'<p><b>'+(delta>=0?delta+' min/day to spare.':'Short by '+(-delta)+' min/day.')+'</b> '+(minSpeed>4?'Even 4× exceeds your budget.': 'To fit your budget, use at least '+Math.max(.25,minSpeed)+'×.')+'</p>'+table(['Speed','Min/day','Fits '+b+' min?'],speeds.map(x=>[x+'×'+(x===s?' •':''),daily(x),daily(x)<=b?'Yes':'No']))+'<p>• Your selected speed. The waveform shows how much of your daily target fits.</p>';
}

start();
