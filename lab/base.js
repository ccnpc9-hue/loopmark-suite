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
