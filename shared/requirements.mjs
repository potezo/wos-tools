const number=n=>n.toLocaleString('ja-JP',{maximumFractionDigits:6});
const time=minutes=>{const n=Math.ceil(minutes);return [Math.floor(n/1440)+'日',Math.floor(n%1440/60)+'時間',Math.ceil(n%60)+'分'].join(' ');};
const resources={meat:'生肉',wood:'木材',coal:'石炭',iron:'鉄鉱'};
const amounts=(labels,values)=>Object.entries(labels).map(([key,label])=>[label,number(values[key])]);
const millions=values=>Object.entries(resources).map(([key,label])=>[label,number(values[key]/1e6)+'M']);
export function requirements(page,r){
 switch(page){
 case 'gems':return amounts({guide:'ハンドブック',design:'宝石図面',secret:'宝石秘典'},r.total);
 case 'chief':return amounts({alloy:'強靭な合金',polish:'研磨剤',design:'設計図面',amber:'月光琥珀'},r.need);
 case 'hero':return [['強化経験値',number(r.xp)+' XP'],['ナット換算（100XP）',number(r.xp/100)],...amounts({mithril:'ミスリル',stone:'精錬石',gear:'餌装備'},r.cost)];
 case 'pets':return [...amounts({food:'ペットの餌',manual:'調教手帳',potion:'活力薬',serum:'強化血清'},r.need),['突破箱換算',number(Math.ceil(r.need.manual/7)+Math.ceil(r.need.potion/2)+r.need.serum)]];
 case 'experts':return [['好感度',number(r.xp)],['征服の帆換算',number(r.xp/1000)],['印（専用・共通の合計）',number(r.sigil)],['学識の書',number(r.book)],['学習時間',time(r.minutes)]];
 case 'fc':return [['火晶',number(r.fc)],['精錬火晶',number(r.rfc)],['建造時間',time(r.minutes)],...millions(r.resources)];
 case 'academy':return [['火晶微粒子',number(r.need.shards)],['火晶（建造）',number(r.need.fc)],['鋼材',number(r.need.steel/1e6)+'M'],['研究時間',time(r.researchMinutes)],['建造時間',time(r.buildingMinutes)],...millions(r.need)];
 }
}
function element(tag,text){const e=document.createElement(tag);e.textContent=text;return e;}
export function showRequirements(page,plans,results){
 let box=document.querySelector('#overview');
 if(!box){
  box=document.createElement('section');box.id='overview';
  document.querySelector('main').firstElementChild.after(box);
 }
 box.className='gross-summary';box.setAttribute('aria-label','目標までの必要総数');
 const title=element('h2','目標までの必要総数');
 const note=element('p',page==='academy'?'手持ち・微粒子への交換・加速使用を含まない建造と研究の合計です。':'手持ちを引く前の必要量です。自動案の目標は手持ちに応じて変わります。');
 box.replaceChildren(title,note);
 if(!results.length)return;
 const columns=results.map(r=>requirements(page,r));
 if(page==='academy'){
  const grid=element('div','');grid.className='gross-grid';
  for(const [label,value] of columns[0]){const card=element('div','');card.append(element('span',label),element('strong',value));grid.append(card);}
  const link=element('a','不足・交換の内訳を見る ↓');link.href='#result-panel';box.append(grid,link);return;
 }
 const scroll=element('div','');scroll.className='gross-scroll';scroll.tabIndex=0;
 const table=element('table','');const head=table.createTHead().insertRow();head.append(element('th','素材・時間'));
 plans.forEach((plan,i)=>{const th=element('th',plan.name||'案 '+(i+1));th.scope='col';head.append(th);});
 const body=table.createTBody();
 columns[0].forEach(([label],i)=>{const row=body.insertRow();const th=element('th',label);th.scope='row';row.append(th);columns.forEach(c=>row.append(element('td',c[i][1])));});
 scroll.append(table);box.append(scroll);
}
