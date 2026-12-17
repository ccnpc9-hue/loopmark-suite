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
