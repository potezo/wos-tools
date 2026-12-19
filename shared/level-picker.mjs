function node(tag,cls,text){
 const el=document.createElement(tag);
 el.className=cls;
 el.textContent=text;
 return el;
}
function button(label,action,cls=''){
 const b=node('button',cls,label);
 b.type='button';
 b.onclick=action;
 return b;
}
export function choices(field){
 if(field.options)return Array.from(field.options).filter(o=>!o.disabled).map(o=>({
  value:o.value,label:o.textContent.trim(),group:o.parentElement.label||''
 }));
 const min=Number(field.min),max=Number(field.max);
 return Array.from({length:max-min+1},(_,i)=>{
  const n=min+i,start=Math.floor(Math.max(0,n-1)/20)*20+1;
  return {value:String(n),label:String(n),group:Math.max(min,start===1?0:start)+'〜'+Math.min(max,start+19)};
 });
}
function openPicker(field,trigger){
 const entries=choices(field);
 const idx=entries.findIndex(e=>e.value===field.value);
 if(idx<0)return;
 const dialog=node('dialog','level-picker','');
 const title=node('h2','',field.getAttribute('aria-label')||field.labels?.[0]?.firstChild?.textContent||'選択してください');
 title.id='picker-heading';
 dialog.setAttribute('aria-labelledby',title.id);
 const close=button('閉じる',()=>dialog.close());
 const head=node('div','pick-head','');
 head.append(title,close);
 const current=node('strong','',entries[idx].label);
 const step=node('div','pick-step','');
 function choose(item){
  dialog.close();
  if(!field.isConnected||field.value===item.value)return;
  field.value=item.value;
  field.dispatchEvent(new Event('change',{bubbles:true}));
  if(trigger.isConnected)sync(field,trigger);
 }
 const numeric=field.type==='number'||field.hasAttribute('data-level')||field.closest('.game-slot')||entries.every(e=>/^[0-9]+$/.test(e.label));
 const prev=button(numeric?'−1':'前へ',()=>choose(entries[idx-1]));
 const next=button(numeric?'＋1':'次へ',()=>choose(entries[idx+1]));
 prev.disabled=idx===0;
 next.disabled=idx===entries.length-1;
 step.append(prev,current,next);
 const groups=[...new Set(entries.map(e=>e.group))];
 const ranges=node('div','pick-groups pick-ranges','');
 const tabs=node('div','pick-groups',''),grid=node('div','pick-values','');
 function render(group){
  for(const [i,b] of Array.from(tabs.children).entries())b.setAttribute('aria-pressed',String(groups[i]===group));
  grid.replaceChildren();
  const block=Math.floor(groups.indexOf(group)/5);
  for(const [i,b] of Array.from(ranges.children).entries())b.setAttribute('aria-pressed',String(i===block));
  if(ranges.childElementCount)for(const [i,b] of Array.from(tabs.children).entries())b.hidden=Math.floor(i/5)!==block;
  const items=entries.filter(e=>e.group===group);
  const ranks=!!field.closest('.chief-targets,#current-chief');
  const rankStages=ranks&&items.every(x=>/☆\d+・段階[0-4]$/.test(x.label));
  const charm=field.dataset.kind==='charm';
  const forgeStage=field.dataset.kind==='forgeStage';
  const firstStar=rankStages?Number(items[0].label.match(/☆(\d+)/)[1]):0;
  grid.classList.toggle('pick-ranks',ranks);
  grid.classList.toggle('pick-rank-stages',rankStages);
  grid.classList.toggle('pick-text',!ranks&&items.some(x=>x.label.length>3||/[^0-9+]/.test(x.label)));
  for(const item of items){
   const label=ranks?item.label.replace(group,'').trim().replace('・段階',' +')||group:item.label;
   const rankStage=rankStages?item.label.match(/☆(\d+)・段階([0-4])$/):null;
   const milestone=rankStage?Number(rankStage[2])===0:charm?Number.isInteger(Number(item.value))&&Number(item.value)>0:forgeStage&&Number(item.value)===0;
   const shown=charm&&milestone?label+' +0':forgeStage?'+'+label:label;
   const b=button(shown,()=>choose(item),milestone?'pick-milestone':'');
   if(rankStage){
    b.style.gridRow=String(Number(rankStage[1])-firstStar+1);
    b.style.gridColumn=String(Number(rankStage[2])+1);
   }
   b.setAttribute('aria-pressed',String(item===entries[idx]));
   b.setAttribute('aria-label',milestone?item.label+'（区切り）':item.label);
   grid.append(b);
  }
 }
 if(groups.length>1)for(const group of groups)tabs.append(button(group,()=>render(group)));
 if(!field.options&&groups.length>5){
  for(let i=0;i<groups.length;i+=5){
   const end=groups[Math.min(i+4,groups.length-1)];
   ranges.append(button(groups[i].split('〜')[0]+'〜'+end.split('〜')[1],()=>render(groups[i])));
  }
 }
 render(entries[idx].group);
 dialog.append(head,step);
 if(ranges.childElementCount)dialog.append(ranges);
 if(field.dataset.kind==='charm' && field.dataset.mode!=='current'){
  const quick=node('div','pick-groups','');
  for(const item of entries.filter(e=>Number.isInteger(Number(e.value)))){
   const milestone=Number(item.value)>0;
   const b=button(milestone?item.label+' +0':item.label,()=>choose(item),milestone?'pick-milestone':'');
   b.setAttribute('aria-label',milestone?item.label+'（区切り）':item.label);
   b.setAttribute('aria-pressed',String(item===entries[idx]));
   quick.append(b);
  }
  dialog.append(quick);
  if(entries.some(e=>!Number.isInteger(Number(e.value)))){
   const stages=node('details','','');
   const summary=node('summary','','＋段階を選ぶ（＋1〜＋4）');
   summary.style.cssText='cursor:pointer;padding:14px 0;font-weight:600';
   stages.append(summary,tabs,grid);
   dialog.append(stages);
  }
 }else{
  if(tabs.childElementCount)dialog.append(tabs);
  dialog.append(grid);
 }
 dialog.onclick=e=>{if(e.target===dialog&&e.clientX!=null){
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 }};
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);
 dialog.showModal();
}
function sync(field,b){
 const label=field.selectedOptions?.[0]?.textContent.trim()||field.value;
 b.textContent=label;
 b.setAttribute('aria-label',(field.getAttribute('aria-label')||field.labels?.[0]?.firstChild?.textContent||'選択')+'：'+label);
 b.disabled=field.disabled;
}
const triggers=new WeakMap();
export function enhanceLevels(selector='main select,.game-slot input.hero-number'){
 for(const field of document.querySelectorAll(selector)){
  if(!field.options&&(!field.max||Number(field.max)>1500))continue;
  let b=triggers.get(field);
  if(!b){
   b=button('',()=>openPicker(field,b),'level-trigger');
   b.setAttribute('aria-haspopup','dialog');
   triggers.set(field,b);
   field.hidden=true;
   field.classList.add('picker-source');
   field.before(b);
  }
  b.classList.toggle('raised',field.matches('.changed,.upgraded'));
  sync(field,b);
 }
}
export function enhancePlanner(){
 enhanceLevels('main select,main input[type=number]:is([data-key=level],[data-key=research],[data-target],[data-research-target])');
}
