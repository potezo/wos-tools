export const parts=level=>5*level*(level+1)/2;
const key='frost-widget-0118';
let saved;
try{saved=JSON.parse(localStorage.getItem(key))}catch{}
const inputs=['ヘクトー','グエン','ノラ'].map((name,i)=>{
 const label=document.createElement('label'),select=document.createElement('select'),amount=document.createElement('strong');
 for(let n=0;n<=10;n++)select.add(new Option('Lv.'+n,n));
 select.selectedIndex=Number.isInteger(saved?.[i])&&saved[i]>=0&&saved[i]<=10?saved[i]:[2,4,2][i];
 label.append(name+' ',select,' ',amount);
 document.querySelector('#widgets').append(label);
 select.onchange=()=>render(true);
 return {select,amount};
});
function render(save){
 const levels=inputs.map(({select,amount})=>{
  amount.textContent=parts(select.selectedIndex)+'個';
  return select.selectedIndex;
 });
 const total=document.querySelector('#widget-total');
 total.textContent='専用装備パーツ 合計 '+levels.reduce((s,n)=>s+parts(n),0)+'個';
 if(save)try{localStorage.setItem(key,JSON.stringify(levels))}catch{total.textContent+='（保存できませんでした）'}
}
render(false);
