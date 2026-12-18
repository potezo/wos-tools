// https://wiki.wosforge.org/wiki/Crystal_Laboratory — mean output in thousandths.
const cost=[20,50,100,130,160],yieldMilli=[1450,2150,3180,3435,3710];
export function estimate(missing,pace,build,stock){
 let produced=0,refine=0,pulls=0;
 while(produced<missing*1000){
  const dayIndex=pulls%pace,tier=Math.floor(dayIndex/20);
  // Week start: pace minus six attempts. Then one discounted attempt each day.
  refine+=cost[tier]*(dayIndex===0||dayIndex>=pace-6?0.5:1);
  produced+=yieldMilli[tier];
  pulls++;
 }
 return {pace,weeks:Math.ceil(pulls/pace),refine,total:build+refine,gap:Math.max(0,build+refine-stock)};
}
const fmt=n=>n.toLocaleString('ja-JP');
export function showRefining(result,stock,opened){
 const box=document.querySelector('#overview');
 const row=[...box.querySelectorAll('tbody tr')].find(r=>r.cells[0].textContent==='精錬火晶');
 const missing=Math.max(0,result.rfc-stock.rfc);
 if(!row||!missing)return;
 const plans=[20,40,100].map(n=>estimate(missing,n,result.fc,stock.fc));
 const mid=plans[1],note=document.createElement('small');
 note.className='refine-note';
 note.textContent='週40回で約'+mid.weeks+'週';
 row.cells[3].append(note);
 const cell=row.parentElement.insertRow(row.sectionRowIndex+1).insertCell();
 cell.colSpan=4;cell.className='refine-panel';
 cell.innerHTML=`<details id="refine-options"><summary>精錬火晶 ${fmt(missing)}個を作る目安　通常火晶 約${fmt(mid.refine)}個（週40回）</summary>
 <div class="refine-grid">${plans.map(p=>`<div><strong>週${p.pace}回</strong><b>約${p.weeks}週</b>
 <span>精錬用</span><b>${fmt(p.refine)}</b>
 <span>建造込み</span><b>${fmt(p.total)}</b>
 <span>手持ち差引後</span><b>${fmt(p.gap)}</b></div>`).join('')}</div>
 <p>単位は通常火晶の個数です。建造分 ${fmt(result.fc)}個と精錬用を合計し、手持ち ${fmt(stock.fc)}個を引いた不足分を表示します。</p>
 <p>週の初日にまとめて精錬し、残り6日は毎日1回。毎日初回半額で、週の1回目から計算します。最終週は必要な回数まで。実際の獲得数は抽選で変わります。</p>
 <p>週内の回数別の消費火晶と平均獲得数（1回あたり）</p>
 <div class="refine-tiers">${cost.map((c,i)=>`<span>${i*20+1}〜${i*20+20}回</span><span>火晶 ${c}個</span><span>平均 ${yieldMilli[i]/1000}個</span>`).join('')}</div>
 </details>`;
 cell.firstElementChild.open=opened;
}
