// Relationship phase 1 is Stranger. Each completed ten-level advancement adds one.
export function relationshipRank(s){return 1+Math.floor((s.level-1)/10)+(s.level%10===0&&s.advanced?1:0);}
export function relationshipLabel(rank){return rank<=1?'好感度Lv1':`好感度Lv${(rank-1)*10}・進展後`;}
export function skillRequirement(skill,level){
 if(!skill.requirements||!Number.isInteger(level)||level<1||level>=skill.requirements.length)return null;
 let relationship=1,skillTotal=0;
 for(let l=1;l<=level;l++){const row=skill.requirements[l];if(!row)return null;relationship=Math.max(relationship,row.relationship??1);skillTotal=Math.max(skillTotal,row.skillTotal??0);}
 return {relationship,skillTotal};
}
export function skillUnlocked(expert,index,state){const req=skillRequirement(expert.skills[index],1);return !!req&&relationshipRank(state)>=req.relationship;}
export function assessExpert(expert,current,target){
 const currentRank=relationshipRank(current),rank=relationshipRank(target),currentIssues=[],blocked=[],unknown=[],sequence=[];
 const initial=current.skills.map((s,j)=>skillUnlocked(expert,j,current)?s.level:0);
 const currentTotal=initial.reduce((n,v)=>n+v,0);
 current.skills.forEach((s,j)=>{if(s.level<=1)return;const req=skillRequirement(expert.skills[j],s.level);if(!req){unknown.push(`${expert.skills[j].name}の条件表が未確認です。`);return;}
  if(currentRank<req.relationship)currentIssues.push(`${expert.skills[j].name}の現在Lv${s.level}には${relationshipLabel(req.relationship)}が必要です。`);
  if(req.skillTotal>currentTotal-1)currentIssues.push(`${expert.skills[j].name}の現在Lv${s.level}に対してスキル合計Lvが不足しています。入力値を確認してください。`);
 });
 if((current.research??0)>0&&(current.level!==100||!current.advanced))currentIssues.push('現在の研究進捗には好感度Lv100・進展後が必要です。');
 if(target.level>current.level||rank>currentRank)sequence.push({kind:'affinity',level:target.level,advanced:target.advanced});
 const levels=initial.slice();
 for(let j=0;j<4;j++)if(levels[j]===0&&skillUnlocked(expert,j,target)){levels[j]=1;sequence.push({kind:'unlock',skill:j,to:1});}
 // All gates are monotone. Taking any allowed upgrade cannot obstruct later upgrades.
 for(let turn=0;turn<100;turn++){
  let changed=false;
  for(let j=0;j<4;j++){
   if(levels[j]>=target.skills[j])continue;
   const next=levels[j]+1,req=skillRequirement(expert.skills[j],next),total=levels.reduce((n,v)=>n+v,0);
   if(!req||rank<req.relationship||total<req.skillTotal)continue;
   const from=levels[j];levels[j]=next;sequence.push({kind:from===0?'unlock':'skill',skill:j,from,to:next,totalBefore:total});changed=true;
  }
  if(!changed)break;
 }
 for(let j=0;j<4;j++){
  // Legacy saves use Lv1 for locked slots. This is a placeholder, not a learned skill.
  if(target.skills[j]===1&&levels[j]===0)continue;
  if(levels[j]>=target.skills[j])continue;
  const req=skillRequirement(expert.skills[j],levels[j]+1),reasons=[],total=levels.reduce((n,v)=>n+v,0);
  if(!req){unknown.push(`${expert.skills[j].name} Lv${levels[j]+1}の条件が未確認です。`);continue;}
  if(rank<req.relationship)reasons.push(`${relationshipLabel(req.relationship)}が必要`);
  if(total<req.skillTotal)reasons.push(`強化直前のスキル合計Lv${req.skillTotal}が必要（この案で到達${total}、不足${req.skillTotal-total}）`);
  blocked.push({skill:j,next:levels[j]+1,target:target.skills[j],reasons,message:`${expert.skills[j].name}：Lv${levels[j]+1}で停止。${reasons.join('／')}`});
 }
 const researchFrom=current.research??0,researchTo=target.research??0;
 if(researchTo>researchFrom){
  if(target.level!==100||!target.advanced)blocked.push({message:'研究には好感度Lv100・進展後が必要です。'});
  else if(researchTo>(expert.research.confirmedGateMax??0))unknown.push('研究601以降の追加解放条件は未確認です。費用のみ試算し、達成可能とは判定しません。');
  else sequence.push({kind:'research',from:researchFrom,to:researchTo});
 }
 return {reachable:currentIssues.length===0&&blocked.length===0&&unknown.length===0,currentIssues,blocked,unknown,sequence,achievedSkills:levels,skillTotal:levels.reduce((n,v)=>n+v,0)};
}
export function assessPlan(state,plan,data){const experts=state.current.map((c,i)=>c.enabled?assessExpert(data.experts[i],c,plan.target[i]):null);return {reachable:experts.every(e=>!e||e.reachable),experts,blocked:experts.some(e=>e&&(e.blocked.length||e.currentIssues.length)),unknown:experts.some(e=>e&&e.unknown.length)};}

// Complete a requested target with a feasible prerequisite path. Prefer upgrades
// within the chosen relationship tier, then lower book costs; not a global optimum.
export function completePrerequisites(expert,current,requested){
 const target=structuredClone(requested),original=structuredClone(requested);
 const raiseRank=rank=>{if(relationshipRank(target)>=rank)return;const level=(rank-1)*10;if(level>100)throw new Error('好感度の条件が対応範囲外です');target.level=level;target.advanced=true;};
 if((target.research??0)>0){target.level=100;target.advanced=true;}
 for(let j=0;j<4;j++)if(target.skills[j]>current.skills[j].level){const req=skillRequirement(expert.skills[j],target.skills[j]);if(!req)return {target:original,error:'目標スキルの条件が未確認です。'};raiseRank(req.relationship);}
 for(let turn=0;turn<100;turn++){
  const assessment=assessExpert(expert,current,target);
  if(assessment.currentIssues.length||assessment.unknown.length)return {target:original,error:[...assessment.currentIssues,...assessment.unknown].join('／')};
  if(assessment.reachable)return {target,changed:JSON.stringify(original)!==JSON.stringify(target)};
  const candidates=[];
  for(let j=0;j<4;j++){
   const next=assessment.achievedSkills[j]+1;
   if(next>=expert.skills[j].levels.length)continue;
   const req=skillRequirement(expert.skills[j],next);
   if(!req||assessment.skillTotal<req.skillTotal)continue;
   candidates.push({j,next,rank:Math.max(relationshipRank(target),req.relationship),book:expert.skills[j].levels[next].book});
  }
  candidates.sort((a,b)=>a.rank-b.rank||a.book-b.book||a.j-b.j);
  const best=candidates[0];if(!best)return {target:original,error:'確認済みの条件では前提を補えません。条件表示を確認してください。'};
  raiseRank(best.rank);target.skills[best.j]=Math.max(target.skills[best.j],best.next);
 }
 return {target:original,error:'前提条件の計算上限に達しました。'};
}
