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
  const n=min+i,start=Math.floor((n-1)/20)*20+1;
  return {value:String(n),label:String(n),group:Math.max(min,start)+'〜'+Math.min(max,start+19)};
 });
}
function openPicker(field,trigger){
 const entries=choices(field);
 const idx=entries.findIndex(e=>e.value===field.value);
 if(idx<0)return;
 const dialog=node('dialog','level-picker','');
 const title=node('h2','',field.getAttribute('aria-label'));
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
 const prev=button('−1',()=>choose(entries[idx-1]));
 const next=button('＋1',()=>choose(entries[idx+1]));
 prev.disabled=idx===0;
 next.disabled=idx===entries.length-1;
 step.append(prev,current,next);
 const groups=[...new Set(entries.map(e=>e.group))];
 const tabs=node('div','pick-groups',''),grid=node('div','pick-values','');
 function render(group){
  for(const [i,b] of Array.from(tabs.children).entries())b.setAttribute('aria-pressed',String(groups[i]===group));
  grid.replaceChildren();
  const items=entries.filter(e=>e.group===group);
  const ranks=!!field.closest('.chief-targets,#current-chief');
  grid.classList.toggle('pick-ranks',ranks);
  for(const item of items){
   const label=ranks?item.label.replace(group,'').trim().replace('・段階',' +')||group:item.label;
   const b=button(label,()=>choose(item));
   b.setAttribute('aria-pressed',String(item===entries[idx]));
   b.setAttribute('aria-label',item.label);
   grid.append(b);
  }
 }
 if(groups.length>1)for(const group of groups)tabs.append(button(group,()=>render(group)));
 render(entries[idx].group);
 dialog.append(head,step);
 if(tabs.childElementCount)dialog.append(tabs);
 dialog.append(grid);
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
 b.setAttribute('aria-label',field.getAttribute('aria-label')+'：'+label);
 b.disabled=field.disabled;
}
export function enhanceLevels(){
 for(const field of document.querySelectorAll('.game-slot select:not([hidden]),.game-slot input.hero-number:not([hidden])')){
  const b=button('',()=>openPicker(field,b),'level-trigger');
  b.setAttribute('aria-haspopup','dialog');
  if(field.matches('.changed,.upgraded'))b.classList.add('raised');
  sync(field,b);
  field.hidden=true;
  field.before(b);
 }
}
