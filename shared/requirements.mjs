const number=n=>n.toLocaleString('ja-JP',{maximumFractionDigits:6});
const time=minutes=>{const n=Math.ceil(minutes);return [Math.floor(n/1440)+'日',Math.floor(n%1440/60)+'時間',Math.ceil(n%60)+'分'].join(' ');};
const resources={meat:'生肉',wood:'木材',coal:'石炭',iron:'鉄鉱'};
const millions=n=>number(n/1e6)+'M';
export function comparison(page,r,state){
 const s=state.stock,rows=[];
 function add(label,need,have,format=number,gap=Math.max(0,need-have)){
  rows.push([label,format(need),have==null?'—':format(have),have==null?'—':gap?format(gap):'0',have!=null&&gap>0]);
 }
 function items(labels,values,fmt,short){
  for(const [key,label] of Object.entries(labels))add(label,values[key],s[key],fmt,short?.[key]);
 }
 switch(page){
 case 'gems':items({guide:'ハンドブック',design:'宝石図面',secret:'宝石秘典'},r.total);break;
 case 'chief':items({alloy:'強靭な合金',polish:'研磨剤',design:'設計図面',amber:'月光琥珀'},r.need);break;
 case 'hero':{
  const xp=s.nuts*100+s.small*10;
  add('強化経験値',r.xp,xp);
  add('ナット換算（100XP）',r.xp/100,xp/100);
  items({mithril:'ミスリル',stone:'精錬石',gear:'餌装備'},r.cost);break;
 }
 case 'pets':
  items({food:'ペットの餌',manual:'調教手帳',potion:'活力薬',serum:'強化血清'},r.need,number,r.shortage);
  add('突破箱換算',Math.ceil(r.need.manual/7)+Math.ceil(r.need.potion/2)+r.need.serum,s.chest,number,r.missingChests);break;
 case 'experts':{
  const xp=s.sail*1000+s.heart*100+s.compass*10;
  add('好感度',r.xp,xp,number,r.shortage.xp);
  add('征服の帆換算',r.xp/1000,xp/1000,number,r.shortage.xp/1000);
  add('印（使用可能分）',r.sigil,s.common+r.sigil-r.common,number,r.shortage.common);
  add('学識の書',r.book,s.book);
  add('学習時間',r.minutes,s.learning+s.general,time);break;
 }
 case 'fc':
  add('火晶',r.fc,s.fc);add('精錬火晶',r.rfc,s.rfc);
  add('建造時間',r.minutes,s.building+(state.useGeneral?s.general:0),time);
  items(resources,r.resources,millions);break;
 case 'academy':
  add('精錬火晶',r.need.rfc,s.rfc);
  add('火晶微粒子',r.need.shards,s.shards);
  add('火晶（建造）',r.need.fc,s.fc);
  add('鋼材',r.need.steel,s.steel,millions);
  add('研究時間',r.researchMinutes,s.research+s.general-r.usedGeneralBuild,time);
  add('建造時間',r.buildingMinutes,s.building+r.usedGeneralBuild,time);
  items(resources,r.need,millions);break;
 }
 return rows;
}
function element(tag,text){const e=document.createElement(tag);e.textContent=text;return e;}
// Reset inventory only; expert-specific seals are stored alongside current levels.
export function clearInventory(state,page){
 for(const k of Object.keys(state.stock))state.stock[k]=0;
 if(page==='experts'||page==='expert')for(const c of state.current)c.sigil=0;
}
export function inventoryResetButton(onClick){
 const b=element('button','手持ちをリセット');
 b.type='button';
 b.className='stock-reset';
 b.style.cssText='display:inline-flex;align-items:center;justify-content:center;background:#fff;color:#946027;border:1px solid #d9b88d;border-radius:9px;padding:10px 12px;min-height:44px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap';
 b.title='手持ち素材だけをすべて0にする';
 b.onclick=onClick;
 return b;
}
export function showRequirements(page,plans,results,state,onReset,onStockReset){
 let box=document.querySelector('#overview');
 if(!box){
  box=document.createElement('section');box.id='overview';
  document.querySelector('main').firstElementChild.after(box);
 }
 const left=box.querySelector('.gross-scroll')?.scrollLeft||0;
 box.className='gross-summary';
 const notes={academy:'微粒子の交換前。一般加速は建造から順に割り当てます。',pets:'突破箱は3素材の換算合計です。餌は含みません。不足数は手持ち素材と箱を使った後の残りです。',experts:'印は共通と目標に使える専用分の合計です。',fc:'手持ちの入力欄がない資源は「—」で表示します。'};
 box.replaceChildren(element('h2','目標までの必要総数'),element('p',(page==='academy'?'':'現在から目標までの合計です。')+(notes[page]||'')));
 if(onReset){
  const bar=element('div',''),reset=element('button','目標をリセット');
  bar.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px';
  reset.type='button';
  reset.className='goal-reset';
  for(const b of [reset,...document.querySelectorAll('button.goal-reset')]){
   b.style.cssText='display:inline-flex;align-items:center;justify-content:center;background:#146780;color:white;border:1px solid #105670;border-radius:9px;padding:10px 14px;min-height:44px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap';
  }
  reset.title='この画面の目標をすべて現在値に戻す';
  reset.onclick=()=>{if(confirm('この画面の目標値だけを現在値に戻しますか？ 現在値と手持ちは変わりません。'))onReset();};
  const actions=element('div','');
  actions.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap';
  actions.append(reset);
  if(onStockReset)actions.append(inventoryResetButton(()=>{
   const extra=page==='experts'?'専用の印を含め、': '';
   if(confirm('この画面の'+extra+'手持ち素材・加速をすべて0にしますか？ 現在の育成レベルと目標は変わりません。変更は同期されます。')){
    clearInventory(state,page);
    onStockReset();
   }
  }));
  bar.append(box.firstElementChild,actions);
  box.prepend(bar);
 }
 if(!results.length)return;
 const columns=results.map(r=>comparison(page,r,state));
 const scroll=element('div','');scroll.className='gross-scroll';scroll.tabIndex=0;
 const table=document.createElement('table'),head=table.createTHead(),top=head.insertRow();
 const label=element('th','素材・時間');label.rowSpan=plans.length?2:1;top.append(label);
 plans.forEach((plan,i)=>{const th=element('th',plan.name||'案 '+(i+1));th.scope='colgroup';th.colSpan=3;top.append(th);});
 const line=plans.length?head.insertRow():top;
 for(const col of columns)for(const name of ['必要数','手持ち','不足数'])line.append(element('th',name));
 const body=table.createTBody();
 const unit=page==='hero'?'ナット':page==='experts'?'征服の帆':null;
 function annotate(cell,text){
  const note=element('small',text);
  note.style.cssText='display:block;font-size:.85em;font-weight:500;margin-top:3px';
  cell.append(note);
 }
 columns[0].forEach(([name],i)=>{
  if(unit && i===1)return;
  const row=body.insertRow(),th=element('th',name);th.scope='row';row.append(th);
  if(unit && i===0)annotate(th,unit+'換算（1個＝'+(page==='hero'?'100XP':'1,000')+'）');
  for(const [index,col] of columns.entries()){
   const [,need,have,gap,short]=col[i],td=element('td',gap);
   if(short)td.className='shortfall';
   const cells=[element('td',need),element('td',have),td];
   if(unit && i===0)cells.forEach((cell,j)=>annotate(cell,unit+' '+col[1][j+1]+'個分'));
   if(page==='pets'){
    const r=results[index];
    const [key,ratio]=({調教手帳:['manual',7],活力薬:['potion',2],強化血清:['serum',1]})[name]||[];
    if(key){
     if(index===0)annotate(th,'1箱で'+ratio+'個');
     annotate(cells[0],number(Math.ceil(r.need[key]/ratio))+'箱分');
     if(r.allocation[key])annotate(cells[1],'＋'+number(r.allocation[key])+'箱使用');
     annotate(td,number(Math.ceil(r.shortage[key]/ratio))+'箱分');
    }
    if(name==='突破箱換算'){
     if(index===0){
      th.textContent='突破箱 合計';
      annotate(th,'3素材の換算');
      row.style.borderTop='2px solid #9cb9c6';
     }
     cells.forEach(cell=>cell.textContent+='箱');
     annotate(cells[0],'素材を引くと '+number(r.totalChests)+'箱');
     annotate(cells[1],number(r.usedChests)+'箱使用');
     annotate(td,short?'追加で必要':'不足なし');
    }
   }
   row.append(...cells);
  }
 });
 scroll.append(table);box.append(scroll);scroll.scrollLeft=left;
 if(page==='academy'){const a=element('a','交換後の内訳を見る ↓');a.href='#result-panel';box.append(a);}
}
