import {pairLevels,singleGoal} from '../../shared/paired-levels.mjs';
import {enhanceLevels} from '../../shared/level-picker.mjs?v=milestone1219';
import {showRequirements} from '../../shared/requirements.mjs?v=stockreset1217';
import {CHARM_VALUES,charmLabel,validCharm} from './charm-stages.mjs';
import {CloudStore} from '../../shared/cloud-store.mjs';
import {DEFAULT_LEVELS,TROOPS,MATERIALS,STRATEGIES,clone,zero,summarize,autoPlan,validateSaved} from './logic.mjs';
const $=s=>document.querySelector(s), fmt=n=>n.toLocaleString('ja-JP'), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Keep persisted group indices stable; reorder presentation only.
const troopRows=[0,2,1].map(g=>[TROOPS[g],g]);
const KEY='frost-gem-planner-v1';let state, costs, toastTimer;
const cloud=new CloudStore(KEY,'#save-status');
const defaultPlan=(strategy,index)=>({id:crypto.randomUUID(),name:STRATEGIES[strategy].name,strategy,manual:false,target:clone(DEFAULT_LEVELS)});
try{
 const response=await fetch(new URL('./costs.json',import.meta.url));if(!response.ok)throw new Error('cost data');const data=await response.json();costs=data.costs;costs.stages=data.stages;
 state={version:1,stock:zero(),current:clone(DEFAULT_LEVELS),cap:11,plans:['shield','bow','lance','balanced'].map(defaultPlan)};
 try{const stored=await cloud.load();if(stored)state=validateSaved(JSON.parse(stored));}catch{toast('保存データを読み込めなかったため、初期値で開きました。');}
 renderSetup();recompute();renderPlans();renderReference();bindEvents();save();
}catch(e){$('#comparison-notice').textContent='計算データを読み込めませんでした。ページを再読み込みしてください。';$('#calculate').disabled=true;console.error(e);}
function toast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,4500);}
function save(){cloud.save(JSON.stringify(state));}
function recompute(){singleGoal(state);for(const p of state.plans){if(!p.manual){const a=autoPlan(state.current,state.stock,p.strategy,state.cap,costs);p.target=a.target;p.sequence=a.sequence;}else{p.target=p.target.map((r,g)=>r.map((l,i)=>Math.max(state.current[g][i],Math.min(state.cap,l))));p.sequence=[];}}}

function levelInput(value,g,i,mode,id=''){const min=mode==='current'?0:state.current[g][i], changed=mode!=='current'&&value>min,label=`${mode==='current'?'現在':esc(state.plans.find(p=>p.id===id)?.name||'目標')} ${TROOPS[g].name} ${TROOPS[g].gear[Math.floor(i/3)]} 宝石${i%3+1}`,attrs=`data-mode="${mode}" data-group="${g}" data-index="${i}" data-id="${id}"`;const choices=CHARM_VALUES.filter(n=>n>=min&&n<=state.cap);
 const groups=[...new Set(choices.map(Math.floor))];
 return `<div class="gem-stage-cell"><select class="gem-input ${changed?'upgraded':''}" data-kind="charm" ${attrs} aria-label="${label} Lv・段階">${groups.map(l=>`<optgroup label="Lv${l}">${choices.filter(n=>Math.floor(n)===l).map(n=>`<option value="${n}" ${n===value?'selected':''}>${l?'Lv'+l+(n===l?'':' +'+Math.round((n-l)*10)):'未装備'}</option>`).join('')}</optgroup>`).join('')}</select></div>`;}

function selectedValue(el){const g=Number(el.dataset.group),i=Number(el.dataset.index),min=el.dataset.mode==='current'?0:state.current[g][i];return Math.max(min,Number(el.value));}

function renderSetup(){for(const k of MATERIALS)$('#stock-'+k).value=state.stock[k]?fmt(state.stock[k]):'';$('#level-cap').value=state.cap;$('#secret-field').hidden=state.cap<=11;$('#current-levels').innerHTML=gemBoard(state.current);enhanceLevels();}
function renderPlans(){$('#add-plan').disabled=state.plans.length>=6;const grossResults=[];$('#plans').innerHTML=state.plans.slice(0,1).map((p,index)=>{const r=summarize(state.current,p.target,state.stock,costs), shares=r.byTroop.map(c=>r.total.design?c.design/r.total.design*100:0);grossResults.push(r);return `<article class="plan-card ${p.strategy} ${p.manual?'manual':''}" data-plan="${p.id}"><div class="plan-status ${r.feasible?'feasible':'over-budget'}"><span>${r.feasible?(r.steps?'✓ 手持ちで到達可能':'— 強化なし'):'! 素材が不足'}</span><strong>＋${r.steps}<small> 段階</small></strong></div><div class="target-heading"><span>${r.feasible?'到達レベル':'目標レベル'}</span><span>色付き＝強化する宝石</span></div><div class="target-levels game-board">${gemBoard(p.target,p.id)}</div><div class="allocation-title"><span>素材の配分</span><small>設計図の消費比率</small></div><div class="allocation-bar" aria-label="設計図配分 盾${Math.round(shares[0])}% 槍${Math.round(shares[2])}% 弓${Math.round(shares[1])}%">${troopRows.map(([t,g])=>`<span class="${TROOPS[g].color}" style="width:${shares[g]}%"></span>`).join('')}</div><div class="allocation-legend">${troopRows.map(([t,g])=>`<span class="${t.color}"><i></i>${t.name} ${Math.round(shares[g])}%</span>`).join('')}</div><details class="plan-details"><summary>兵種別の内訳・強化内容 <span>＋</span></summary><div>${troopRows.map(([t,g])=>`<div class="troop-breakdown"><b class="${t.color}">${t.name}</b><span>指南 ${fmt(r.byTroop[g].guide)} / 設計図 ${fmt(r.byTroop[g].design)}${state.cap>11?` / 秘典 ${fmt(r.byTroop[g].secret)}`:''}</span></div>`).join('')}<div class="upgrade-list">${r.changes.length?r.changes.slice().sort((a,b)=>[0,2,1].indexOf(a.group)-[0,2,1].indexOf(b.group)).map(c=>`<p><span>${TROOPS[c.group].name} ${TROOPS[c.group].gear[Math.floor(c.index/3)]}${c.index%3+1}</span><b>${charmLabel(c.from)} → ${charmLabel(c.to)}</b></p>`).join(''):'<p>強化できる素材数を入力してください。</p>'}</div>${p.sequence?.length?`<details class="sequence"><summary>自動案の強化順（${p.sequence.length}回）</summary><ol>${p.sequence.map(c=>`<li>${TROOPS[c.group].name} ${TROOPS[c.group].gear[Math.floor(c.index/3)]}${c.index%3+1}：${charmLabel(c.level)} → ${charmLabel(c.to)}</li>`).join('')}</ol></details>`:''}</div></details></article>`;}).join('');pairLevels($('#plans'));enhanceLevels();showRequirements('gems',[],grossResults,state,resetGemTargets,()=>{for(const k of MATERIALS){const el=$('#stock-'+k);el.value='';inputError(el,'');}recompute();renderPlans();save();toast('手持ちをリセットしました。');});notice();}
function notice(){$('#comparison-notice').textContent=document.querySelector('[aria-invalid="true"]')?'入力を確認してください。':'現在から目標までの強化に必要な素材です。';}
function renderReference(){$('#cost-table').innerHTML=costs.stages.slice(1).map((c,i)=>`<tr><th>${charmLabel(costs.stages[i].value)} → ${charmLabel(c.value)}</th><td>${fmt(c.guide)}</td><td>${fmt(c.design)}</td><td>${fmt(c.secret)}</td></tr>`).join('');}
function cleanNumber(value){const normalized=value.normalize('NFKC').replace(/[,，\s]/g,'');return /^\d+$/.test(normalized)?Number(normalized):normalized===''?0:NaN;}
function inputError(el,message){el.setAttribute('aria-invalid',message?'true':'false');el.setCustomValidity(message);const errors=[...document.querySelectorAll('[aria-invalid="true"]')];$('#input-error').hidden=!errors.length;$('#input-error').textContent=errors.length?errors[0].validationMessage:'';$('#calculate').disabled=!!errors.length;notice();}
function resetGemTargets(){
 const plan=state.plans[0];
 plan.target=clone(state.current);
 plan.manual=true;
 recompute();
 renderPlans();
 save();
 toast('目標だけを現在のLv・段階に戻しました。');
}
function bindEvents(){for(const k of MATERIALS){const el=$('#stock-'+k);el.addEventListener('input',()=>{const value=cleanNumber(el.value);if(!Number.isSafeInteger(value)||value<0||value>9999999){inputError(el,'素材数は0〜9,999,999の整数で入力してください。');return;}inputError(el,'');state.stock[k]=value;recompute();renderPlans();save();});el.addEventListener('blur',()=>{if(el.getAttribute('aria-invalid')!=='true')el.value=state.stock[k]?fmt(state.stock[k]):'';});}
 document.addEventListener('change',e=>{const el=e.target;if(el.matches('.gem-input')){const value=selectedValue(el),g=Number(el.dataset.group),i=Number(el.dataset.index),min=el.dataset.mode==='current'?0:state.current[g][i];if(!validCharm(value)||value<min||value>state.cap){toast(`Lv${min}〜${state.cap}の整数を入力してください。`);el.value=el.dataset.mode==='current'?state.current[g][i]:state.plans.find(p=>p.id===el.dataset.id).target[g][i];return;}if(el.dataset.mode==='current'){state.current[g][i]=value;recompute();renderSetup();toast('現在レベルを更新しました。目標は現在Lv以上に調整します。');}else{const p=state.plans.find(p=>p.id===el.dataset.id);p.target[g][i]=value;p.manual=true;p.sequence=[];}renderPlans();save();}
 if(el.matches('[data-strategy]')){const p=state.plans.find(p=>p.id===el.dataset.strategy);p.strategy=el.value;p.manual=false;p.name=STRATEGIES[p.strategy].name;recompute();renderPlans();save();}
 if(el.matches('[data-name]')){const p=state.plans.find(p=>p.id===el.dataset.name);p.name=el.value.trim().slice(0,32)||STRATEGIES[p.strategy].name;renderPlans();save();}});
 $('#level-cap').addEventListener('change',e=>{const cap=Number(e.target.value);if(state.current.flat().some(l=>l>cap)||state.plans.some(p=>p.manual&&p.target.flat().some(l=>l>cap))){e.target.value=state.cap;toast('現在Lvまたは目標が上限を超えています。先に該当Lvを調整してください。');return;}state.cap=cap;renderSetup();recompute();renderPlans();save();});
 $('#calculate').addEventListener('click',()=>{recompute();renderPlans();save();$('#comparison').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});toast('自動案を再計算しました。手動で調整した案は維持しています。');});
 $('#sample').addEventListener('click',()=>{state.stock={guide:2000,design:2000,secret:0};document.querySelectorAll('[aria-invalid="true"]').forEach(e=>inputError(e,''));renderSetup();recompute();renderPlans();save();toast('サンプルとして指南2,000・設計図2,000を入力しました。');});
 $('#reset-target').addEventListener('click',()=>{
  if(confirm('全宝石の目標だけを現在のLv・段階に戻します。現在値と手持ち素材は変わりません。'))resetGemTargets();
 });
 $('#add-plan').addEventListener('click',()=>{if(state.plans.length>=6)return;const strategy=Object.keys(STRATEGIES).find(s=>!state.plans.some(p=>p.strategy===s))||'balanced';state.plans.push(defaultPlan(strategy));recompute();renderPlans();save();$('#plans').lastElementChild.scrollIntoView({block:'nearest',inline:'end',behavior:'smooth'});});
 $('#plans').addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const p=state.plans.find(p=>p.id===b.dataset.id);if(b.dataset.action==='duplicate'&&state.plans.length<6){const copy=clone(p);copy.id=crypto.randomUUID();copy.name=(p.name+' コピー').slice(0,32);state.plans.splice(state.plans.indexOf(p)+1,0,copy);}if(b.dataset.action==='delete'&&state.plans.length>1)state.plans=state.plans.filter(q=>q.id!==p.id);if(b.dataset.action==='auto')p.manual=false;recompute();renderPlans();save();});
 $('#export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='frost-gem-plans.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('目標と入力値を書き出しました。');});
 $('#import').addEventListener('click',()=>$('#import-file').click());$('#import-file').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>200000)throw new Error('ファイルが大きすぎます');state=validateSaved(JSON.parse(await file.text()));document.querySelectorAll('[aria-invalid="true"]').forEach(el=>inputError(el,''));renderSetup();recompute();renderPlans();save();toast('保存した目標を読み込みました。');}catch(error){toast('読み込めませんでした：'+error.message);}finally{e.target.value='';}});
}

function gemBoard(levels,id=''){
 return [2,0,1].flatMap(g=>TROOPS[g].gear.map((gear,side)=>
  `<div class="game-slot ${TROOPS[g].color}"><b>${TROOPS[g].name}・${gear}</b><div class="gem-guide"><span>現在</span><span>目標</span></div><div class="gem-trio">${[0,1,2].map(j=>{
   const i=side*3+j;
   return levelInput(levels[g][i],g,i,id?'target':'current',id);
  }).join('')}</div></div>`
 )).join('');
}
