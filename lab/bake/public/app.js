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

function updateShapes(){for(const i of [0,1])$('#'+i+'side').disabled=!$('#'+i+'shape').selectedIndex}
updateShapes();form.onchange=updateShapes;form.onreset=()=>queueMicrotask(updateShapes);
function calculate(){
 function pan(i){
 const n=number(i+'n',24,1,true),w=number(i+'width',150,1),round=!$('#'+i+'shape').selectedIndex,l=round?w:number(i+'side',150,1);
 return {n,round,w,l,area:n*w*l*(round?Math.PI/4:1)*(get(i+'unit')==='in'?2.54:1)**2};
 }
 const a=pan(0),b=pan(1),ratio=b.area/a.area;
 const pretty=n=>n<.01||n>99999?String(+n.toPrecision(4)):fmt(n,3);
 const weight=get('batter')?number('batter',1000000,.1)*ratio:null;
 const items=get('ingredients')?get('ingredients').split('\n').filter(s=>s.trim()):[];
 requireThat(items.length<=60,'Use at most 60 ingredients.');
 const rows=items.map((s,i)=>{
 const m=s.trim().match(/^(\d*\.?\d+)\s+([^\d/½¼¾⅓⅔⅛⅜⅝⅞].*)$/);
 requireThat(m&&+m[1]>0&&+m[1]<=1000000&&!/^[\s]/.test(m[2]),'Ingredient '+(i+1)+': use a decimal amount, a space and a name, e.g. 1.5 cups sugar.');
 return [m[2],m[1],pretty(+m[1]*ratio)];
 });
 function draw(o,x){
 const w=96*o.w/Math.max(o.w,o.l),l=96*o.l/Math.max(o.w,o.l);
 return '<rect x="'+(x-w/2)+'" y="'+(53-l/2)+'" width="'+w+'" height="'+l+'" rx="'+(o.round?48:4)+'" fill="var(--soft)" stroke="currentColor" stroke-width="4"/><text x="'+x+'" y="60" text-anchor="middle" fill="currentColor" font-weight="bold">×'+o.n+'</text>';
 }
 return hero((ratio<.001?pretty(ratio):fmt(ratio,5))+'× recipe',weight?pretty(weight)+' g total · '+pretty(weight/b.n)+' g per new pan':'Divide the scaled batch equally among '+b.n+' pan'+(b.n>1?'s':''))+svg(draw(a,100)+draw(b,340)+'<path fill="none" stroke="currentColor" stroke-width="3" d="M181 52h78m-15-15 15 15-15 15"/><text x="100" y="125" fill="currentColor" text-anchor="middle">Original</text><text x="340" y="125" fill="currentColor" text-anchor="middle">New</text>')+(rows.length?table(['Ingredient','Original','New total'],rows):'')+'<p>Shapes are illustrative. Total base area: '+fmt(a.area)+' → '+fmt(b.area)+' cm². Calculations use the unrounded ratio.</p>';
}

start();
