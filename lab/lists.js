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
