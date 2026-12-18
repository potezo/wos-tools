import {branches,roles,parts12} from './logic.mjs?v=t12a';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const positions=[[1,2],[2,1],[2,3],[3,3],[3,1],[3,2],[4,2],[5,1],[5,2],[5,3]];
const edges=[[0,1],[0,2],[2,3],[1,4],[1,5],[2,5],[3,6],[4,6],[5,6],[6,7],[6,8],[6,9]];
const icons=['⚑','♥','✦','⚔','⬡','⚑','XI','＋','♥','✚'];
const iconSeries={infantry:7000,lancer:8000,marksman:9000};
const iconOffsets=[1,3,2,4,5,6,7,10,8,9];
function techArt(branch,index){
 const id=iconSeries[branch]+iconOffsets[index];
 return `<span class="tech-frame" aria-hidden="true"><span>${icons[index]}</span><img class="tech-art" width="50" height="50" alt="" referrerpolicy="no-referrer" src="https://gof-global-wiki.s3.amazonaws.com/wp-content/uploads/2023/11/science_icon_${id}.png"></span>`;
}
export function treeMarkup(state,data,result){return Object.entries(branches).map(([b,label])=>`<section class="branch"><div class="tree-heading"><h3>${label}</h3><span>現在 → 目標</span></div><div class="tree-scroll" tabindex="0" aria-label="${label}研究ツリー"><div class="research-tree"><svg class="tree-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${edges.map(([a,b])=>{const [x,y]=positions[a],[u,v]=positions[b];return `<path d="M${x*20-10},${(y-.5)*100/3} L${u*20-10},${(v-.5)*100/3}"/>`;}).join('')}</svg>${data.branches[b].map((n,i)=>{const current=state.current[b][i],target=result.targets[b][i],added=target>state.target[b][i],done=current===n.levels.length,status=done?(i===6?'解放済':'MAX'):i===6?(target?'解放予定':'未解放'):'';return `<button type="button" class="research-node ${target>current?'planned':''} ${current===n.levels.length?'complete':''}" style="grid-column:${positions[i][0]};grid-row:${positions[i][1]}" data-edit-branch="${b}" data-edit-node="${i}" aria-label="${label} ${roles[i]} ${status} 現在Lv${current} 目標Lv${target}を編集">${techArt(b,i)}${status?'<span class="node-status">'+(done?'✓ ':'')+status+'</span>':''}<strong>${roles[i]}</strong><span class="node-level">${done?current+' / '+n.levels.length:current+' → '+target+'<small> / '+n.levels.length+'</small>'}</span>${added?'<small class="auto-tag">前提で追加</small>':''}</button>`;}).join('')}</div></div>${path12(state,b,result)}<p class="tree-cost">解放・研究に必要：精錬火晶 ${result.perBranch[b].rfc} ／ 微粒子 ${result.perBranch[b].shards.toLocaleString('ja-JP')} ／ 鋼材 ${(result.perBranch[b].steel/1e6).toLocaleString('ja-JP',{maximumFractionDigits:3})}M</p><details><summary>一覧で入力</summary><div class="research-row head"><span>研究</span><span>現在</span><span>目標</span></div>${data.branches[b].map((n,i)=>`<div class="research-row"><span>${roles[i]}<small>${esc(n.name)}</small></span>${['current','target'].map(key=>`<select data-branch="${b}" data-node="${i}" data-level="${key}" aria-label="${label} ${roles[i]} ${key==='current'?'現在':'目標'}Lv">${Array.from({length:n.levels.length+1},(_,lv)=>`<option value="${lv}" ${lv===(key==='current'?state.current[b][i]:result.targets[b][i])?'selected':''} ${key==='target'&&lv<state.current[b][i]?'disabled':''}>${lv}</option>`).join('')}</select>`).join('')}</div>`).join('')}</details></section>`).join('');}
export function applyLevels(state,branch,node,current,target,data){const max=data.branches[branch]?.[node]?.levels.length;if(!Number.isInteger(current)||!Number.isInteger(target)||current<0||target<current||target>max)throw Error('現在Lv以上、最大Lv以下の目標を入力してください。');state.current[branch][node]=current;state.target[branch][node]=target;}

function path12(state,b,result){
 const t=state.t12[b],g=result.perBranch[b].gear;
 const col=(key,name)=>`<label>${name}<select data-progress="${key}" data-troop="${b}" aria-label="${branches[b]} T12 ${name}">${Array.from({length:26},(_,i)=>`<option value="${i}" ${i===t[key]?'selected':''} ${key==='goal'&&i<t.now?'disabled':''}>${i?parts12[Math.floor((i-1)/5)]+' Lv'+((i-1)%5+1)+(i===25?'（T12）':''):'未着手'}</option>`).join('')}</select></label>`;
 const lv=(n,i)=>Math.min(5,Math.max(0,n-i*5));
 return `<div class="twelve"><div class="tree-heading"><h3>${branches[b]} T12解放</h3><button type="button" data-unlock="${b}">T12を目標にする</button></div>
 <p>T11${state.current[b][6]?' ✓ 解放済':t.goal?' 解放予定':' 未解放'} → 頭から順に各Lv5 → T12${t.now===25?' ✓ 解放済':t.goal===25?' 解放予定':''}</p>
 <div class="gear-flow">${parts12.map((name,i)=>`<div class="${lv(t.now,i)===5?'done':lv(t.goal,i)>lv(t.now,i)?'next':''}"><b>${name}</b><span>${lv(t.now,i)} → ${lv(t.goal,i)}</span><small>FC${i?i+6:'5〜6'}</small></div>`).join('')}</div>
 <div class="steps12">${col('now','現在')}${col('goal','目標')}</div>
 <p>T12分　精錬火晶 ${g.rfc} ／ 微粒子 ${g.shards.toLocaleString('ja-JP')} ／ 鋼材 ${g.steel/1e6}M</p></div>`;
}
