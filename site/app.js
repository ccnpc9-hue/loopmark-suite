const $ = s => document.querySelector(s), form = $('form'), key = 'loopmark.v1';
let state, steps;
function save() {
  try {
    if (state) localStorage.setItem(key, JSON.stringify(state));
    else localStorage.removeItem(key);
    $('#memory').textContent = state ? 'Progress saved in this browser only.' : 'Calculations stay in this browser.';
  } catch {
    $('#memory').textContent = 'Storage unavailable. Keep this tab open.';
  }
}
function render() {
  const {start,end,index:i,mode,demo} = state, total = steps.length;
  const done = i === total;
  const finalCount = end + (end===1?' stitch':' stitches');
  $('#summary').textContent = start+' → '+finalCount;
  $('#badge').textContent = demo ? 'Example' : mode === 'flat' ? 'Flat row' : 'Round';
  $('#count').textContent = (start-end)+' decrease'+(start-end===1?'':'s')+' in one '+(mode==='flat'?'flat row':'round');
  $('#step').textContent = done ? 'All steps complete' : 'Step '+(i+1)+' of '+total;
  const name = s => [s.k && 'K'+s.k,s.dec && 'K2tog'].filter(Boolean).join(', ');
  $('#action').textContent = done ? finalCount : name(steps[i]);
  const worked = steps.slice(0,i).reduce((sum,s)=>sum+s.k+s.dec*2,0);
  $('#remaining').textContent = done ? 'Count your stitches to check the result.' :
    (start-worked)+' unworked · '+(worked-Math.min(i,start-end))+' worked so far';
  $('progress').max = total;
  $('progress').value = i;
  $('#undo').disabled = $('#reset').disabled = !i;
  $('#next').disabled = done;
  $('#next').textContent = done ? '✓ Finished' : '✓ Step done';
  const list = $('ol');
  list.replaceChildren(...steps.map((s,j)=>{
    const li = document.createElement('li');
    li.textContent = name(s);
    if (j<i) li.className='done';
    if (j===i) li.setAttribute('aria-current','step');
    return li;
  }));
  list.scrollTop = list.children[Math.min(i,total-1)].offsetTop - 46;
  save();
}
function build(data, focus=true) {
  const plan = makePlan(data.start,data.end,data.mode);
  if (!Number.isInteger(data.index) || data.index<0 || data.index>plan.length) throw Error('Invalid progress.');
  state=data;
  steps=plan;
  $('#error').textContent='';
  $('#plan').hidden=false;
  $('#clear').hidden=false;
  $('#start').value=data.start;
  $('#end').value=data.end;
  form.elements.mode.value=data.mode;
  render();
  if (focus && matchMedia('(max-width: 740px)').matches) {
    $('#plan').focus({preventScroll:true});
    $('#plan').scrollIntoView();
  }
}
const example = () => build({start:108,end:103,mode:'round',index:0,demo:true});
$('#example').onclick=example;
form.oninput=()=>{ $('#plan').hidden=true; $('#error').textContent='' };
form.onsubmit=e=>{
  e.preventDefault();
  const read = id => /^\d+$/.test($(id).value.trim()) ? Number($(id).value) : NaN;
  const start=read('#start'),end=read('#end');
  try {
    build({start,end,mode:form.elements.mode.value,index:0,demo:start===108 && end===103});
    if(!state.demo)window.toolCount?.('use');
  } catch(err) {
    $('#error').textContent=err.message;
    $('#plan').hidden=true;
  }
};
$('#next').onclick=()=>{state.index++; render();if(!state.demo&&state.index>=Math.min(2,steps.length))window.toolCount?.('deep')};
$('#undo').onclick=()=>{state.index--; render()};
$('#reset').onclick=()=>{state.index=0; render()};
$('#clear').onclick=()=>{
  state=null; save();
  form.reset();
  $('#error').textContent='';
  $('#plan').hidden=$('#clear').hidden=true;
  $('#start').focus();
};
try {
  const stored=JSON.parse(localStorage.getItem(key));
  if (stored) build(stored,false);
  else exampleInitial();
} catch { exampleInitial() }
function exampleInitial(){build({start:108,end:103,mode:'round',index:0,demo:true},false)}

