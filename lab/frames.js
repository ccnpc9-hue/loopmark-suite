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
