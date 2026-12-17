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

const margin=$('#margin');
function toggleMargin(){margin.disabled=$('#mode').selectedIndex===0}
toggleMargin();$('#mode').onchange=toggleMargin;form.onreset=()=>queueMicrotask(toggleMargin);
function calculate(){
 const wall=number('wall',10000,1),unit=get('unit');
 function list(id){
 const vals=get(id).split(',').map(x=>x.trim());
 requireThat(vals.every(x=>/^\d*\.?\d+$/.test(x)),'Use comma-separated decimal numbers in the selected unit.');
 return vals.map(Number);
 }
 const w=list('widths'), n=w.length, h=get('hooks')?list('hooks'):w.map(x=>x/2);
 requireThat(n<=16&&w.every(x=>x>=.1&&x<=wall),'Enter 1–16 widths between 0.1 and the wall width.');
 requireThat(h.length===n&&h.every((x,i)=>x>=0&&x<=w[i]),'Each frame needs one hook offset within its width.');
 const free=wall-w.reduce((a,b)=>a+b,0),fixed=$('#mode').selectedIndex;
 requireThat(!fixed||n>1,'Use equal gaps for a single centered frame.');
 const edge=fixed?number('margin',wall):free/(n+1);
 const gap=fixed?(free-edge*2)/(n-1):edge;
 requireThat(gap>=-1e-9,'The frames and margins do not fit. Reduce a width or margin.');
 let x=edge, shapes='',rows=[];
 const scale=430/wall;
 w.forEach((width,i)=>{
 const l=5+x*scale,b=width*scale,mark=l+h[i]*scale;
 shapes+='<rect x="'+l+'" y="30" width="'+b+'" height="76" fill="var(--soft)" stroke="currentColor" stroke-width="2"/><path d="M'+mark+' 14v29" stroke="currentColor" stroke-dasharray="3 3"/><circle cx="'+mark+'" cy="14" r="4" fill="currentColor"/>';
 if(b>22)shapes+='<text x="'+(l+b/2)+'" y="74" text-anchor="middle" fill="currentColor">'+(i+1)+'</text>';
 rows.push([i+1,fmt(x),fmt(x+width),fmt(x+h[i])]);x+=width+gap;
 });
 return hero(fmt(Math.max(0,gap))+' '+unit,n===1?'Space on each side':'Between frames · '+fmt(edge)+' '+unit+' at each end')+svg(shapes+'<path stroke="currentColor" d="M5 114v10m0-5h430m0-5v10"/>')+table(['Frame','Left','Right','Hook ('+unit+')'],rows)+'<p>Measure from the left wall edge ('+unit+'). Dots mark hooks. Widths to scale, heights illustrative.</p>';
}

start();
