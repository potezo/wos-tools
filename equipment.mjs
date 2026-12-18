const fmt=n=>n.toLocaleString('ja-JP');
export function rowsFor(data,keys,stages){
 const rows=data.stages||data.ranks, totals=keys.map(()=>0);
 let previous=totals.slice();
 const result=[];
 for(const row of rows.slice(1)){
  keys.forEach((k,i)=>totals[i]+=row[k]);
  if(!stages&&(data.stages?!Number.isInteger(row.value):row.stage!==0))continue;
  const [lv,step]=String(row.value).split('.');
  const name=data.stages?'Lv'+lv+(step?' +'+step:''):row.name.replace(/・段階0$/,'').replace('・段階',' +');
  result.push({name,values:totals.map((n,i)=>[n-previous[i],n])});
  previous=totals.slice();
 }
 return result;
}
async function setup(id,materials){
 const panel=document.getElementById(id),body=panel.querySelector('tbody'),quantity=panel.querySelector('select'),steps=panel.querySelector('input'),scroll=panel.querySelector('.ref-scroll');
 try{
  const response=await fetch('./features/'+id+'/costs.json');
  if(!response.ok)throw Error();
  const data=await response.json();
  function draw(){
   const rows=rowsFor(data,materials,steps.checked),count=Number(quantity.value);
   body.innerHTML=rows.map(({name,values})=>'<tr><th scope="row">'+name+'</th>'+values.map(([need,total])=>'<td>'+fmt(need*count)+'<small>'+fmt(total*count)+'</small></td>').join('')+'</tr>').join('');
   panel.querySelector('.ref-caption').textContent='上段は前の行からの必要数、下段は未装備からの累計です。'+(steps.checked?'':'途中段階を含めた合計を表示しています。');
  }
  steps.onchange=()=>{draw();scroll.scrollTop=0};
  quantity.onchange=draw;
  draw();
 }catch{panel.querySelector('.ref-caption').textContent='素材表を読み込めませんでした。ページを再読み込みしてください。'}
}
setup('gems',['guide','design','secret']);
setup('chief',['alloy','polish','design','amber']);
