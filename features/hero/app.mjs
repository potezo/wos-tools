import {pairLevels,singleGoal} from '../../shared/paired-levels.mjs';
import {enhanceLevels} from '../../shared/level-picker.mjs?v=milestone1219';
import {showRequirements} from '../../shared/requirements.mjs?v=stockreset1217';
import {CloudStore} from '../../shared/cloud-store.mjs';
import {HEROES,PARTS,INITIAL,KEYS,MATERIALS,STRATEGIES,MODES,copy,zero,requiredForge,adjustCurrentSlot,forgeLabel,forgeBonus,slotName,currentIssues,calculate,normalizeTarget,generate,validateState} from './logic.mjs';
const $=s=>document.querySelector(s),fmt=n=>n.toLocaleString('ja-JP'),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STORAGE='frost-hero-planner-v1';let state,data,timer;
import {scopedStorage} from '../../shared/sync-client.mjs';
import {validSlots} from './logic.mjs';
const recoveryKey=STORAGE+'.previous-current';
const levelsKey=slots=>JSON.stringify(slots.map(s=>[s.level,s.forge,s.forgeStage??0]));
function remember(slots){
 try{if(validSlots(slots)&&!currentIssues(slots).length&&levelsKey(slots)!==levelsKey(INITIAL))
  scopedStorage.setItem(recoveryKey,JSON.stringify(slots));}catch{}
}
function captureBeforeSync(){
 for(const key of [STORAGE+'.backup',STORAGE]){
  try{remember(JSON.parse(scopedStorage.getItem(key))?.current);}catch{}
 }
}
function offerRecovery(){
 try{
  const old=JSON.parse(scopedStorage.getItem(recoveryKey));
  if(levelsKey(state.current)!==levelsKey(INITIAL)||!validSlots(old)||currentIssues(old).length||levelsKey(old)===levelsKey(INITIAL))return;
  const box=document.createElement('details'),title=document.createElement('summary');
  title.textContent='端末に残っている英雄装備の現在値を確認';
  box.style.cssText='padding:14px;background:#fff2d9;color:#573500;margin:12px 0';
  box.append(title);
  old.forEach((s,i)=>{
   const row=document.createElement('div');
   row.textContent=slotName(i)+'　神話Lv'+s.level+'　精錬'+forgeLabel(s);
   box.append(row);
  });
  const restore=document.createElement('button');
  restore.type='button';
  restore.textContent='この12部位の現在値を復元';
  restore.onclick=()=>{
   if(levelsKey(state.current)!==levelsKey(INITIAL)){box.remove();return;}
   if(!confirm('表示した12部位の現在値を復元しますか？ 復元値を下回る目標は現在値まで上がります。手持ちは変わりません。'))return;
   state.current=copy(old);box.remove();renderCurrent();refresh();
  };
  box.append(restore);$('#hero-current').before(box);
 }catch{}
}
captureBeforeSync();
const cloud=new CloudStore(STORAGE,'#hero-save-status');
const makePlan=strategy=>({id:crypto.randomUUID(),name:STRATEGIES[strategy].name,strategy,mode:'level',manual:false,target:copy(INITIAL)});
const legacyPlanNames={'ジェロ優先':'盾英雄優先','ミア優先':'槍英雄優先','グレッグ優先':'弓英雄優先'};
const labels={nuts:['100XP / 個','▧'],mithril:['配能に使用','◇'],stone:['精錬エナジー石','△'],gear:['レジェンド装備','▤']};
try{const r=await fetch(new URL('./costs.json',import.meta.url));if(!r.ok)throw new Error('素材表を読み込めませんでした');data=await r.json();state={version:1,current:copy(INITIAL),stock:zero(),plans:['jero','greg','mia','balanced'].map(makePlan)};
try{const saved=await cloud.load();if(saved)state=validateState(JSON.parse(saved));if(currentIssues(state.current).length)throw new Error('invalid current');for(const p of state.plans)if(legacyPlanNames[p.name])p.name=legacyPlanNames[p.name];}catch{state={version:1,current:copy(INITIAL),stock:zero(),plans:['jero','greg','mia','balanced'].map(makePlan)};toast('保存データを読み込めなかったため、指定の初期値で開きました。');}
renderStock();renderCurrent();recompute();renderPlans();renderReference();bind();offerRecovery();save();
}catch(e){$('#hero-notice').textContent='読み込みに失敗しました。ページを再読み込みしてください。';$('#hero-calculate').disabled=true;console.error(e);}
function toast(text){clearTimeout(timer);$('#hero-toast').textContent=text;$('#hero-toast').hidden=false;timer=setTimeout(()=>$('#hero-toast').hidden=true,4000);}
function serializable(){return {...state,plans:state.plans.map(({sequence,...p})=>p)};}
function save(){cloud.save(JSON.stringify(serializable()));}
function recompute(){singleGoal(state);for(const p of state.plans){if(p.manual){p.target=normalizeTarget(state.current,p.target);p.sequence=[];}else{const result=generate(state.current,state.stock,p.strategy,p.mode,data);p.target=result.target;p.sequence=result.sequence;}}}
function renderStock(){$('#hero-stock-fields').innerHTML=Object.entries(labels).map(([k,[sub,icon]])=>`<label class="stock-label"><span><i class="material-icon" aria-hidden="true">${icon}</i> ${MATERIALS[k]} <small>${sub}</small></span><div class="stock-input"><input id="hero-stock-${k}" type="text" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="0" value="${state.stock[k]?fmt(state.stock[k]):''}" aria-label="手持ちの${MATERIALS[k]}"><span>個</span></div></label>`).join('');$('#hero-stock-small').value=state.stock.small?fmt(state.stock.small):'';if(state.stock.small)document.querySelector('.small-xp-options').open=true;}
function numberInput(value,i,kind,plan){
const source=plan?'target':'current',p=plan?state.plans.find(p=>p.id===plan):null,slot=p?p.target[i]:state.current[i],current=state.current[i];
const min=kind==='forgeStage'?(plan&&slot.forge===current.forge?(current.forgeStage??0):0):plan?current[kind]:(kind==='level'?1:10),max=kind==='level'?100:kind==='forge'?20:slot.forge===20?0:4;
const label=kind==='level'?'神話Lv':kind==='forge'?'精錬Lv':'途中段階',changed=plan&&(value??0)>(current[kind]??0);
if(kind==='forge')return `<select class="hero-number forge-number forge-level-select ${changed?'upgraded':''}" data-slot="${i}" data-kind="${kind}" data-source="${source}" data-min="${min}" data-max="${max}" ${plan?`data-plan-id="${plan}"`:''} aria-label="${plan?esc(p.name)+' 目標':'現在'} ${slotName(i)} ${label}" title="${slotName(i)} ${label}">${Array.from({length:11},(_,n)=>n+10).map(lv=>`<option value="${lv}" ${lv===value?'selected':''} ${lv<min?'disabled':''}>${lv}</option>`).join('')}</select>`;
if(kind==='forgeStage')return `<select class="hero-number forge-number forge-stage-select ${changed?'upgraded':''}" data-slot="${i}" data-kind="${kind}" data-source="${source}" data-min="${min}" data-max="${max}" ${plan?`data-plan-id="${plan}"`:''} ${slot.forge===20?'disabled':''} aria-label="${plan?esc(p.name)+' 目標':'現在'} ${slotName(i)} ${label}" title="${slotName(i)} ${label}（0〜4、5段階で次のLv）">${Array.from({length:max+1},(_,stage)=>`<option value="${stage}" ${stage===(value??0)?'selected':''} ${stage<min?'disabled':''}>${stage}</option>`).join('')}</select>`;
return `<input type="number" step="1" min="${min}" max="${max}" value="${value??0}" ${kind==='forgeStage'&&slot.forge===20?'disabled':''} class="hero-number ${kind!=='level'?'forge-number':''} ${changed?'upgraded':''}" data-slot="${i}" data-kind="${kind}" data-source="${source}" ${plan?`data-plan-id="${plan}"`:''} aria-label="${plan?esc(p.name)+' 目標':'現在'} ${slotName(i)} ${label}" title="${slotName(i)} ${label}${kind==='forgeStage'?'（0〜4、5段階で次のLv）':''}">`;
}
function renderCurrent(){$('#hero-current').innerHTML=HEROES.map((h,g)=>`<div class="hero-current-card ${h.color}"><h3>${h.name}<span>${h.troop}兵種</span></h3>${heroBoard(g,state.current)}</div>`).join('');enhanceLevels();}
function notice(){$('#hero-notice').textContent=document.querySelector('[aria-invalid="true"]')?'入力を確認してください。':'現在から目標までの強化に必要な素材です。';}
function renderPlans(){$('#hero-add').disabled=state.plans.length>=6;const grossResults=[];$('#hero-plans').innerHTML=state.plans.slice(0,1).map((p,index)=>{const r=calculate(state.current,p.target,state.stock,data),color=p.strategy==='jero'?'shield':p.strategy==='greg'?'bow':p.strategy==='mia'?'lance':'balanced';grossResults.push(r);return `<article class="plan-card hero-plan ${color}" data-id="${p.id}"><div class="hero-plan-status ${r.feasible?'feasible':'over-budget'}"><span>${r.feasible?(r.changes.length?'✓ 手持ちで到達可能':'— 強化なし'):'! 素材が不足'}</span><div class="hero-gains"><div><small>装備Lv</small><b>＋${r.levelGain}</b></div><div><small>精錬段階</small><b>＋${r.forgeStageGain}</b></div></div></div><div class="hero-target-label"><span>${r.feasible?'到達レベル':'目標レベル'}</span><small>色付き＝強化する部位</small></div>${HEROES.map((h,g)=>`<div class="hero-target-group ${h.color}"><h3>${h.name}</h3>${heroBoard(g,p.target,p.id)}</div>`).join('')}<div class="hero-xp-note"><span>端数XP ${fmt(r.overfill)}</span></div><details class="plan-details"><summary>英雄別の内訳・強化内容 <span>＋</span></summary><div>${HEROES.map((h,g)=>`<div class="hero-breakdown ${h.color}"><h4>${h.name}</h4><p>ナット ${fmt(r.byHero[g].nuts)} / ミスリル ${fmt(r.byHero[g].mithril)}</p><p>精錬石 ${fmt(r.byHero[g].stone)} / 餌装備 ${fmt(r.byHero[g].gear)}${state.stock.small?' / 10XP '+fmt(r.byHero[g].small):''}</p></div>`).join('')}${r.changes.map(i=>`<div class="hero-change"><b>${slotName(i)}</b><span>神話 ${state.current[i].level} → ${p.target[i].level}<br>精錬 ${forgeLabel(state.current[i])} → ${forgeLabel(p.target[i])}<br>精錬補正 ＋${forgeBonus(state.current[i])}% → ＋${forgeBonus(p.target[i])}%</span></div>`).join('')||'<p>強化する部位はありません。</p>'}${p.sequence?.length?`<details class="hero-sequence"><summary>自動案の強化順（${p.sequence.length}回）</summary><ol>${p.sequence.map(c=>`<li>${slotName(c.i)}：${c.kind==='level'?`神話${c.from.level} → ${c.level}${c.forge>c.from.forge?`（精錬${forgeLabel(c.from)} → ${forgeLabel(c)}）`:''}`:`精錬${forgeLabel(c.from)} → ${forgeLabel(c)}`}</li>`).join('')}</ol></details>`:''}</div></details></article>`;}).join('');pairLevels($('#hero-plans'));enhanceLevels();showRequirements('hero',[],grossResults,state,()=>{state.plans[0].target=structuredClone(state.current);state.plans[0].manual=true;refresh();},()=>{clearErrors();renderStock();refresh();toast('手持ちをリセットしました。');});notice();}
function renderReference(){$('#hero-ascend-table').innerHTML=[20,40,60,80,100].map(l=>`<tr><th>神話${l}</th><td>${data.mythic[l].mithril}</td><td>${data.mythic[l].gear}</td><td>${requiredForge(l)}</td></tr>`).join('');$('#hero-forge-table').innerHTML=Array.from({length:50},(_,i)=>i+51).map(n=>`<tr><th>${forgeLabel({forge:Math.floor((n-1)/5),forgeStage:(n-1)%5})} → ${forgeLabel({forge:Math.floor(n/5),forgeStage:n%5})}</th><td>${data.forgeStages[n].stone}</td><td>${data.forgeStages[n].gear}</td></tr>`).join('');$('#hero-xp-table').innerHTML=data.mythic.slice(2).map((c,i)=>`<tr><th>${i+1} → ${i+2}</th><td>${fmt(c.xp)}${c.xp===0?'（配能）':''}</td><td>${fmt(Math.ceil(c.xp/100))}</td></tr>`).join('');}
function numberText(v){const s=v.normalize('NFKC').replace(/[,，\s]/g,'');return /^\d+$/.test(s)?Number(s):s===''?0:NaN;}
function setError(el,message){el.setAttribute('aria-invalid',message?'true':'false');el.setCustomValidity(message);const invalid=document.querySelector('[aria-invalid="true"]');$('#hero-input-error').hidden=!invalid;$('#hero-input-error').textContent=invalid?.validationMessage||'';$('#hero-calculate').disabled=!!invalid;notice();}
function clearErrors(){for(const e of document.querySelectorAll('[aria-invalid="true"]'))setError(e,'');}
function refresh(){recompute();renderPlans();save();}
function bind(){document.addEventListener('input',e=>{const el=e.target;if(!el.id.startsWith('hero-stock-'))return;const k=el.id.replace('hero-stock-',''),v=numberText(el.value);if(!KEYS.includes(k))return;if(!Number.isSafeInteger(v)||v<0||v>9999999){setError(el,'素材数は0〜9,999,999の整数で入力してください。');return;}setError(el,'');state.stock[k]=v;refresh();});document.addEventListener('focusout',e=>{const el=e.target;if(el.id.startsWith('hero-stock-')&&el.getAttribute('aria-invalid')!=='true'){const k=el.id.replace('hero-stock-','');if(KEYS.includes(k))el.value=state.stock[k]?fmt(state.stock[k]):'';}});
document.addEventListener('change',e=>{const el=e.target;if(el.matches('.hero-number')){const i=Number(el.dataset.slot),kind=el.dataset.kind,isCurrent=el.dataset.source==='current',plan=isCurrent?null:state.plans.find(p=>p.id===el.dataset.planId),slots=isCurrent?state.current:plan.target,value=el.tagName==='SELECT'?Number(el.value):el.valueAsNumber,previous=slots[i][kind]??0,min=Number(el.dataset.min??el.min),max=Number(el.dataset.max??el.max);const reject=text=>{el.value=previous;toast(text);};if(!Number.isInteger(value)||value<min||value>max)return reject(`${min}〜${max}の整数を入力してください。`);if(isCurrent){const before=slots[i],after=adjustCurrentSlot(before,kind,value);slots[i]=after;if(kind==='level'&&after.forge!==before.forge)toast(`精錬Lvを${after.forge}へ自動調整しました。`);if(kind==='forge'&&after.level!==before.level)toast(`神話Lvを${after.level}へ自動調整しました。`);renderCurrent();refresh();}else{slots[i]=adjustCurrentSlot(slots[i],kind,value);plan.target=normalizeTarget(state.current,plan.target);plan.manual=true;plan.sequence=[];renderPlans();save();}}

if(el.matches('[data-strategy]')){const p=state.plans.find(p=>p.id===el.dataset.strategy);p.strategy=el.value;p.name=STRATEGIES[p.strategy].name;p.manual=false;refresh();}if(el.matches('[data-mode-choice]')){const p=state.plans.find(p=>p.id===el.dataset.modeChoice);p.mode=el.value;p.manual=false;refresh();}if(el.matches('[data-name]')){const p=state.plans.find(p=>p.id===el.dataset.name);p.name=el.value.trim().slice(0,32)||STRATEGIES[p.strategy].name;renderPlans();save();}});
$('#hero-calculate').addEventListener('click',()=>{refresh();$('#hero-comparison').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});toast('自動案を再計算しました。手動の目標は維持しています。');});
$('#hero-sample').addEventListener('click',()=>{state.stock={nuts:1600,small:0,mithril:87,stone:500,gear:50};clearErrors();renderStock();refresh();toast('サンプル素材：ナット1,600・ミスリル87・精錬石500・餌装備50。');});

$('#hero-add').addEventListener('click',()=>{if(state.plans.length>=6)return;state.plans.push(makePlan('balanced'));refresh();$('#hero-plans').lastElementChild.scrollIntoView({block:'nearest',inline:'end',behavior:'smooth'});});
$('#hero-plans').addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const p=state.plans.find(p=>p.id===b.dataset.id);if(b.dataset.action==='duplicate'&&state.plans.length<6){const q=copy(p);q.id=crypto.randomUUID();q.name=(p.name+' コピー').slice(0,32);state.plans.splice(state.plans.indexOf(p)+1,0,q);}if(b.dataset.action==='delete'&&state.plans.length>1)state.plans=state.plans.filter(q=>q.id!==p.id);if(b.dataset.action==='auto')p.manual=false;refresh();});
$('#hero-export').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(serializable(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='frost-hero-plans.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('英雄装備の入力値と目標を書き出しました。');});$('#hero-import').addEventListener('click',()=>$('#hero-import-file').click());$('#hero-import-file').addEventListener('change',async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>500000)throw new Error('ファイルが大きすぎます');const s=validateState(JSON.parse(await f.text()));if(currentIssues(s.current).length)throw new Error('現在Lvと精錬Lvの条件が一致しません');state=s;clearErrors();renderStock();renderCurrent();refresh();toast('英雄装備のデータを読み込みました。');}catch(error){toast('読み込めませんでした：'+error.message);}finally{e.target.value='';}});
}

function heroBoard(g,values,id){
 return `<div class="game-board">${PARTS.map((part,j)=>{
  const i=g*4+j;
  return `<div class="game-slot ${HEROES[g].color}"><b>${part}</b>${['level','forge','forgeStage'].map((kind,k)=>
   `<label><span>${['神話','精錬','段階'][k]}</span>${numberInput(values[i][kind],i,kind,id)}</label>`).join('')}</div>`;
 }).join('')}</div>`;
}
