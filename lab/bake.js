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
