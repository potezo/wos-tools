import {enhancePlanner,enhanceLevels} from '../../shared/level-picker.mjs';
import {showRequirements} from '../../shared/requirements.mjs?v=t12a';
import {treeMarkup,applyLevels} from './view.mjs?v=icons1218';
import {parseResource,formatResource} from '../../shared/resource-units.mjs';
import {CloudStore} from '../../shared/cloud-store.mjs';
import {academyRank,initial,validate,calculate,branches,materials,roles,stockLimit,FC_DAILY_MAX} from './logic.mjs?v=t12a';
const $=s=>document.querySelector(s),fmt=n=>n.toLocaleString('ja-JP'),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const millionKeys=new Set(['steel','meat','wood','coal','iron']);
const million=n=>`${(n/1e6).toLocaleString('ja-JP',{maximumFractionDigits:6})}M`;
const materialAmount=(key,n)=>millionKeys.has(key)?million(n):fmt(n);
const stockAmount=(key,n)=>millionKeys.has(key)?million(n):formatResource(n);
const duration=n=>`${Math.floor(n/1440)}日 ${Math.floor(n%1440/60)}時間 ${Math.ceil(n%60)}分`;
let state=initial(),data;
const cloud=new CloudStore('frost-academy-planner-v1','#save-status');
const field=(scope,key,label,min,max,step=1)=>`<label>${label}<input type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" data-scope="${scope}" data-key="${key}" value="${state[scope][key]}" aria-label="${label}"></label>`;
const select=(key,label,values)=>`<label>${label}<select data-scope="settings" data-key="${key}" aria-label="${label}">${values.map(([v,t])=>`<option value="${v}" ${state.settings[key]===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
function controls(){ $('#stock').innerHTML=Object.entries(materials).map(([k,v])=>`<label>${v}の手持ち<input type="text" inputmode="text" autocomplete="off" spellcheck="false" data-scope="stock" data-key="${k}" data-resource="true" value="${stockAmount(k,state.stock[k])}" aria-label="${v}の手持ち" aria-describedby="resource-help"></label>`).join('');$('#speedups').innerHTML=[['research','研究専用加速（分）'],['building','建造専用加速（分）'],['general','一般加速（分）']].map(([k,v])=>field('stock',k,v,0,999999999)).join('');$('#settings').innerHTML=select('academy','現在の戦争学園',[[0,'未建設'],...Array.from({length:46},(_,i)=>[i+1,academyRank(i+1)])])+select('furnace','現在の大溶鉱炉',Array.from({length:10},(_,i)=>[i+1,'FC'+(i+1)]))+field('settings','researchSpeed','研究速度ボーナス（%）',0,2000,.1)+field('settings','buildingSpeed','建造速度ボーナス（%）',0,2000,.1)+field('settings','buildReduction','建造時間短縮（%）',0,50,.1);$('#exchange').innerHTML=field('settings','days','交換予定日数',0,3650)+field('settings','fcDaily','1日あたり交換する火晶',0,FC_DAILY_MAX,10)+field('settings','steelDaily','1日あたり鋼材交換の回数',0,20)+`<label>鋼材の1時間生産量（M）<input type="text" inputmode="text" data-scope="settings" data-key="steelHourly" data-resource="true" value="${million(state.settings.steelHourly)}" aria-label="鋼材の1時間生産量（M）" aria-describedby="resource-help"></label>`;$('#auto').checked=state.auto;}
document.addEventListener('error',e=>{
 if(e.target.matches?.('img.tech-art'))e.target.hidden=true;
},true);
function research(result){$('#research').innerHTML=treeMarkup(state,data,result);}
function render(){const r=calculate(state,data);research(r);
 for(const field of document.querySelectorAll('select[data-level="target"]')){
  const row=field.closest('.research-row');
  row.classList.toggle('is-up',field.value!==row.querySelector('select[data-level="current"]').value);
 }
 enhancePlanner();showRequirements('academy',[],[r],state,()=>{document.querySelector('[data-preset="reset"]').click();},()=>{controls();$('#error').hidden=true;render();save();});$('#result').innerHTML=`<p class="notice">${r.materialReady?'設定した交換後の素材は足ります。':'素材に不足があります。'} 前提条件は暫定判定です。ゲーム内での開始可否も確認してください。</p>${r.issues.length?`<div class="error">${r.issues.map(esc).join('<br>')}</div>`:''}<div class="metrics"><div class="metric"><span>研究時間（速度反映後）</span><b>${duration(r.researchMinutes)}</b></div><div class="metric"><span>学園建造時間</span><b>${duration(r.buildingMinutes)}</b></div><div class="metric"><span>必要な戦争学園</span><b>${academyRank(Math.max(r.buildingTarget,...Object.values(r.perBranch).map(v=>1+(v.gear.fc-1)*5)))}</b></div></div><div class="scroll-table"><table><thead><tr><th>素材</th><th>建造・研究・解放</th><th>交換消費</th><th>不足 / 残り</th></tr></thead><tbody>${Object.entries(materials).map(([k,label])=>`<tr><th>${label}</th><td>${materialAmount(k,r.need[k])}</td><td>${k==='fc'?fmt(r.exchangeFC):k==='steel'?million(r.exchangeSteel):'—'}</td><td class="${r.shortage[k]?'short':''}">${r.shortage[k]?'不足 '+materialAmount(k,r.shortage[k]):'残り '+materialAmount(k,r.remaining[k])}</td></tr>`).join('')}</tbody></table></div><p>交換で得る微粒子 <strong>${fmt(r.exchangeShards)}</strong> ／ 必要交換日数 <strong>${r.exchangeDays}日</strong>（予定 ${state.settings.days}日以内）</p><p class="muted">研究・建造用の素材を確保した後の交換です。交換しきれない分は上表の不足に残ります。</p>${r.steelDays!==null?`<p>鋼材の不足を生産で補う目安：${fmt(r.steelDays)}日</p>`:''}<h3>加速の割り当て</h3><p>建造専用 ${duration(r.usedBuilding)} ＋ 一般 ${duration(r.usedGeneralBuild)}</p><p>研究専用 ${duration(r.usedResearch)} ＋ 一般 ${duration(r.usedGeneralResearch)}</p><p class="${r.waitBuild+r.waitResearch?'short':''}">加速で埋まらない時間：建造 ${duration(r.waitBuild)} ／ 研究 ${duration(r.waitResearch)}</p><details><summary>兵種別の研究費用・追加する各Lv（${r.rows.length}件）</summary><div class="scroll-table"><table><thead><tr><th>兵種</th><th>精錬火晶</th><th>微粒子</th><th>鋼材</th><th>研究時間</th></tr></thead><tbody>${Object.entries(r.perBranch).map(([b,v])=>`<tr><th>${branches[b]}</th><td>${fmt(v.rfc)}</td><td>${fmt(v.shards)}</td><td>${million(v.steel)}</td><td>${duration(Math.ceil(v.seconds/60))}</td></tr>`).join('')}</tbody></table><table><thead><tr><th>研究</th><th>微粒子</th><th>鋼材</th><th>時間</th></tr></thead><tbody>${r.rows.map(row=>`<tr><th>${branches[row.branch]} ${roles[row.node]} ${row.level}</th><td>${fmt(row.shards)}</td><td>${million(row.steel)}</td><td>${duration(Math.ceil(row.seconds/60))}</td></tr>`).join('')}</tbody></table></div><p class="muted">部位ごとの費用一覧です。実行順は学園Lvと前提研究に合わせてください。</p></details>`;}
function save(){cloud.save(JSON.stringify(state));}
try{data=await (await fetch(new URL('./costs.json',import.meta.url))).json();const raw=await cloud.load();if(raw)state=validate(JSON.parse(raw),data);controls();render();$('#sources').innerHTML=Object.entries(branches).map(([b,label])=>`<h3>${label}</h3><div class="sources">${data.branches[b].map(n=>`<a href="${n.source}" target="_blank" rel="noopener">${esc(n.name)}</a>`).join('')}</div>`).join('');if(!raw)save();}catch(e){$('#error').hidden=false;$('#error').textContent='読み込めませんでした：'+e.message;throw e;}
document.addEventListener('change',e=>{const el=e.target,old=structuredClone(state);try{if(el.dataset.progress){
 const t=state.t12[el.dataset.troop];t[el.dataset.progress]=Number(el.value);t.goal=Math.max(t.now,t.goal);
 }else if(el.dataset.scope){state[el.dataset.scope][el.dataset.key]=el.dataset.resource?parseResource(el.value):el.value===''?NaN:Number(el.value);}else if(el.dataset.branch){const b=el.dataset.branch,i=Number(el.dataset.node),key=el.dataset.level;state[key][b][i]=Number(el.value);if(key==='current')state.target[b][i]=Math.max(state.target[b][i],state.current[b][i]);}else if(el.id==='auto')state.auto=el.checked;else return;validate(state,data);if(el.dataset.resource)el.value=el.dataset.key==='steelHourly'?million(state.settings.steelHourly):stockAmount(el.dataset.key,state.stock[el.dataset.key]);el.removeAttribute('aria-invalid');$('#error').hidden=true;render();save();}catch(err){state=old;if(el.dataset.progress)render();el.setAttribute('aria-invalid','true');$('#error').hidden=false;$('#error').textContent=err.message;}});
document.addEventListener('click',e=>{const unlock=e.target.dataset.unlock;
 if(unlock){
  for(const b in branches)if(unlock===b||unlock==='all')state.t12[b].goal=25;
  $('#error').hidden=true;render();save();return;
 }
 const preset=e.target.dataset.preset;if(!preset)return;state.target=structuredClone(state.current);for(const b of Object.keys(branches)){state.t12[b].goal=state.t12[b].now;if(preset==='capacity')state.target[b][0]=5;else if(preset==='all'||preset===b)state.target[b][6]=1;}$('#error').hidden=true;render();save();});

let editing=null;
const dialog=$('#research-editor');
function syncEditor(){
 const c=$('#editor-current'),t=$('#editor-target');
 t.min=c.value;
 if(+t.value<+c.value)t.value=c.value;
 $('#editor-form').classList.toggle('is-up',c.value!==t.value);
 enhanceLevels('#editor-current,#editor-target');
}
dialog.addEventListener('change',syncEditor);
document.addEventListener('click',e=>{const button=e.target.closest('[data-edit-branch]');if(!button)return;const b=button.dataset.editBranch,i=Number(button.dataset.editNode),n=data.branches[b][i];editing={b,i};$('#editor-title').textContent=branches[b]+' · '+roles[i];const art=button.querySelector('img.tech-art');
 if(art&&!art.hidden)$('#editor-title').prepend(art.cloneNode());
 $('#editor-description').textContent=n.name+' ／ 最大Lv'+n.levels.length;$('#editor-current').value=state.current[b][i];$('#editor-target').value=calculate(state,data).targets[b][i];for(const id of ['editor-current','editor-target'])$('#'+id).max=n.levels.length;$('#editor-error').textContent='';syncEditor();dialog.showModal();$('#editor-current').previousElementSibling.focus();});
dialog.addEventListener('click',e=>{const b=e.target.closest('[data-adjust]');if(!b)return;const input=$('#'+b.dataset.input),max=Number(input.max),v=Number(input.value);input.value=b.dataset.adjust==='max'?max:b.dataset.adjust==='zero'?0:Math.max(0,Math.min(max,v+Number(b.dataset.adjust)));if(Number($('#editor-target').value)<Number($('#editor-current').value))$('#editor-target').value=$('#editor-current').value;syncEditor();});
$('#editor-cancel').onclick=()=>dialog.close();
$('#editor-form').onsubmit=e=>{e.preventDefault();const old=structuredClone(state);try{applyLevels(state,editing.b,editing.i,Number($('#editor-current').value),Number($('#editor-target').value),data);validate(state,data);dialog.close();render();save();document.querySelector(`[data-edit-branch="${editing.b}"][data-edit-node="${editing.i}"]`)?.focus();}catch(error){state=old;$('#editor-error').textContent=error.message;}};
