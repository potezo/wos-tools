// Keep old plans in the backup format. Only the first manual target is edited.
export function singleGoal(state,fromCurrent=structuredClone){
 const i=state.plans.findIndex(p=>p.manual);
 if(i>0)state.plans.unshift(...state.plans.splice(i,1));
 const p=state.plans[0];
 if(!p.manual){
  p.target=fromCurrent(state.current);
  p.manual=true;
 }
 return p;
}

function currentSelector(t){
 const d=t.dataset;
 if(d.mode)return '[data-mode="current"][data-group="'+d.group+'"][data-index="'+d.index+'"][data-kind="'+d.kind+'"]';
 if(d.source)return '[data-source="current"][data-slot="'+d.slot+'"][data-kind="'+d.kind+'"]';
 if(d.slot!==undefined)return 'select[data-current="'+d.slot+'"]';
 const key=d.advance?'advanced':d.researchTarget?'research':'level';
 const skill=d.skill!==undefined?'[data-skill="'+d.skill+'"]':':not([data-skill])';
 return '[data-current="'+(d.expert??d.index)+'"][data-key="'+key+'"]'+skill;
}
function cell(caption){
 const box=document.createElement('span');
 box.className='value-cell';
 const label=document.createElement('small');
 label.textContent=caption;
 box.append(label);
 return box;
}
export function pairLevels(root){
 document.body.classList.add('single-goal');
 root.classList.add('goal-results');
 for(const target of root.querySelectorAll('[data-mode="target"],[data-source="target"],[data-target],[data-advance],[data-skill-target],[data-research-target]')){
  const current=document.querySelector(currentSelector(target));
  if(!current)continue;
  let pair=current.closest('.value-pair');
  if(!pair){
   pair=document.createElement('span');
   pair.className='value-pair';
   const now=cell('現在');
   const trigger=current.previousElementSibling;
   const start=trigger?.matches('.level-trigger')?trigger:current;
   start.before(pair);
   pair.append(now,cell('目標'));
   if(start!==current)now.append(start);
   now.append(current);
  }
  const goal=pair.lastElementChild;
  goal.replaceChildren(goal.firstElementChild,target);
  pair.classList.toggle('is-up',target.value!==current.value);

 }
 for(const row of root.querySelectorAll('.fc-target')){
  if(!row.querySelector('small'))row.remove();
 }
 root.querySelectorAll('.target-levels,.hero-target-group,.chief-targets,.target-head,.expert-target-card,.expert-target,.research-target label').forEach(e=>e.remove());
}
