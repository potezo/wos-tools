export const branches={infantry:'盾兵',lancer:'槍兵',marksman:'弓兵'};
export const materials={shards:'火晶微粒子',steel:'鋼材',rfc:'精錬火晶',fc:'火晶',meat:'生肉',wood:'木材',coal:'石炭',iron:'鉄鉱'};
export const stockLimit=k=>['meat','wood','coal','iron','steel'].includes(k)?999999999999:999999999;
export const roles=['部隊容量','HP','殺傷力','攻撃力','防御力','集結容量','T11解放','訓練','治療','救急'];
export const FC_DAILY_MAX=2000;
export const parts12=['頭','肩','胴','脚','武器'];
export const academyRank=n=>n===0?'未建設':'FC'+(1+Math.floor((n-1)/5))+((n-1)%5?'-'+(n-1)%5:'');
const blank12=()=>Object.fromEntries(Object.keys(branches).map(b=>[b,{now:0,goal:0}]));
export function cost12(now,goal){
 const out={rfc:0,shards:0,steel:0,fc:goal===0?0:goal<=2?5:6+Math.floor((goal-1)/5)};
 for(let i=now;i<goal;i++){
  const n=(i<5?[10,15,20,25,30]:[10,10,15,20,30])[i%5];
  out.rfc+=n;out.shards+=7*n;out.steel+=n*(i<5?4000:3600);
 }
 return out;
}
export function initial(){return {version:1,t12:blank12(),stock:{...Object.fromEntries(Object.keys(materials).map(k=>[k,0])),research:0,general:0,building:0},current:Object.fromEntries(Object.keys(branches).map(k=>[k,Array(10).fill(0)])),target:Object.fromEntries(Object.keys(branches).map(k=>[k,Array(10).fill(0)])),settings:{academy:0,furnace:5,researchSpeed:0,buildingSpeed:0,buildReduction:0,days:30,fcDaily:200,steelDaily:0,steelHourly:0},auto:true};}
export function validate(s,data){const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;if(s?.version!==1||typeof s.auto!=='boolean')throw Error('保存形式が不正です');s.t12??=blank12();s.stock.rfc??=0;
for(const b in branches){
 const t=s.t12[b];
 if(!t||!int(t.now,0,25)||!int(t.goal,t.now,25))throw Error('T12の進捗を確認してください');
 if(t.now&&!s.current[b][6])throw Error(branches[b]+'の現在のT11解放を先に設定してください');
}
for(const k of [...Object.keys(materials),'research','general','building'])if(!int(s.stock?.[k],0,stockLimit(k)))throw Error(`手持ちは0〜${stockLimit(k).toLocaleString('ja-JP')}の整数で入力してください`);for(const b of Object.keys(branches))for(const key of ['current','target']){if(s[key]?.[b]?.length!==10)throw Error('研究データが不正です');s[key][b].forEach((v,i)=>{if(!int(v,0,data.branches[b][i].levels.length)||key==='target'&&v<s.current[b][i])throw Error('目標は現在Lv以上で指定してください');});}const limits={academy:[0,46],furnace:[1,10],researchSpeed:[0,2000],buildingSpeed:[0,2000],buildReduction:[0,50],days:[0,3650],fcDaily:[0,FC_DAILY_MAX],steelDaily:[0,20],steelHourly:[0,9999999]};for(const [k,[a,b]]of Object.entries(limits))if(!Number.isFinite(s.settings?.[k])||s.settings[k]<a||s.settings[k]>b||!['researchSpeed','buildingSpeed','buildReduction'].includes(k)&&!Number.isInteger(s.settings[k]))throw Error('設定値が範囲外です');if(s.settings.fcDaily%10)throw Error('火晶の1日交換数は10個単位です');return s;}
// Infantry's more complete official prerequisite rows are used as a planning template
// for the equivalent positions in all three trees. UI explicitly marks this provisional.
export function requirement(i,lv){let fc=1,deps=[];if(i===1||i===2){fc=lv>=8?5:lv>=7?4:lv>=5?3:lv>=2?2:1;deps=[[0,lv>=5?5:lv>=4?4:3]];}else if(i===3||i===4){fc=lv>=7?5:3;deps=[[i===3?2:1,lv>=8?8:lv>=7?7:6]];}else if(i===5){fc=lv>=4?5:4;deps=[[1,lv>=8?8:lv>=7?7:6],[2,lv>=8?8:lv>=7?7:6]];}else if(i===6){fc=5;deps=[[3,12],[4,12],[5,12]];}else if(i>6){fc=5;deps=[[6,1]];}return {fc,deps};}
export function expand(current,target){const out=target.map((v,i)=>Math.max(v,current[i]));let changed=true;while(changed){changed=false;out.forEach((v,i)=>{for(let lv=current[i]+1;lv<=v;lv++)for(const [j,min]of requirement(i,lv).deps)if(out[j]<min){out[j]=min;changed=true;}});}return out;}
export function calculate(s,data){validate(s,data);const need=Object.fromEntries(Object.keys(materials).map(k=>[k,0])),rows=[],issues=[],targets={},perBranch={};let requiredFC=1,researchSeconds=0;
for(const b of Object.keys(branches)){const current=s.current[b],requested=s.target[b].slice(),progress=s.t12[b],gear=cost12(progress.now,progress.goal);
 if(progress.goal)requested[6]=1;
 const target=s.auto?expand(current,requested):requested;targets[b]=target;const subtotal={shards:0,steel:0,seconds:0};for(let i=0;i<10;i++){
 if(current[i]){const req=requirement(i,current[i]);if(req.deps.some(([j,v])=>current[j]<v))issues.push(`${branches[b]}：現在の${roles[i]}に前提不足があります`);if(1+(req.fc-1)*5>s.settings.academy)issues.push(`${branches[b]}：現在の${roles[i]}と学園Lvを確認してください`);}
 for(let lv=current[i]+1;lv<=target[i];lv++){const r=data.branches[b][i].levels[lv-1],req=requirement(i,lv);requiredFC=Math.max(requiredFC,req.fc);if(req.deps.some(([j,v])=>target[j]<v))issues.push(`${branches[b]} ${roles[i]}Lv${lv}：前提研究が不足`);for(const k in r.cost)need[k]+=r.cost[k];subtotal.shards+=r.cost.shards;subtotal.steel+=r.cost.steel;const seconds=Math.ceil(r.seconds/(1+s.settings.researchSpeed/100));subtotal.seconds+=seconds;researchSeconds+=seconds;rows.push({branch:b,node:i,level:lv,seconds,...r.cost});}}
 subtotal.gear=gear;
 for(const key of ['rfc','steel','shards']){need[key]+=gear[key];subtotal[key]=(subtotal[key]||0)+gear[key];}
 if(gear.fc>5&&s.settings.academy<1+(gear.fc-1)*5)issues.push(branches[b]+'のT12目標には戦争学園FC'+gear.fc+'が必要です。FC5以降の建造費は火晶画面で計算してください。');
 perBranch[b]=subtotal;}
const requiredIndex=rows.length?1+(requiredFC-1)*5:s.settings.academy,buildingTarget=Math.max(s.settings.academy,requiredIndex);let buildingSeconds=0;for(let n=s.settings.academy;n<buildingTarget;n++){const r=data.building[n];for(const k in r.cost)need[k]+=r.cost[k];buildingSeconds+=Math.ceil(r.seconds*(1-s.settings.buildReduction/100)/(1+s.settings.buildingSpeed/100));}
if(buildingTarget>1+(s.settings.furnace-1)*5)issues.push(`大溶鉱炉FC${Math.ceil((buildingTarget-1)/5)+1}が必要です（大溶鉱炉の費用は含みません）`);
const researchMinutes=Math.ceil(researchSeconds/60),buildingMinutes=Math.ceil(buildingSeconds/60);const usedResearch=Math.min(s.stock.research,researchMinutes),usedBuilding=Math.min(s.stock.building,buildingMinutes),usedGeneralBuild=Math.min(s.stock.general,buildingMinutes-usedBuilding),usedGeneralResearch=Math.min(s.stock.general-usedGeneralBuild,researchMinutes-usedResearch);const waitBuild=buildingMinutes-usedBuilding-usedGeneralBuild,waitResearch=researchMinutes-usedResearch-usedGeneralResearch;
let missing=Math.max(0,need.shards-s.stock.shards);const exchangeFC=Math.min(Math.ceil(missing/13),Math.floor(Math.max(0,s.stock.fc-need.fc)/10),s.settings.days*Math.floor(s.settings.fcDaily/10))*10;missing=Math.max(0,missing-exchangeFC/10*13);const exchangeSteelShards=Math.min(missing,Math.floor(Math.max(0,s.stock.steel-need.steel)/5000),s.settings.days*s.settings.steelDaily);missing-=exchangeSteelShards;
const exchangeDays=Math.max(exchangeFC?Math.ceil(exchangeFC/s.settings.fcDaily):0,exchangeSteelShards?Math.ceil(exchangeSteelShards/s.settings.steelDaily):0);const total={...need,fc:need.fc+exchangeFC,steel:need.steel+exchangeSteelShards*5000};const remaining={},shortage={};for(const k in need){const have=s.stock[k]+(k==='shards'?exchangeFC/10*13+exchangeSteelShards:0);remaining[k]=Math.max(0,have-total[k]);shortage[k]=Math.max(0,total[k]-have);}
return {need,total,remaining,shortage,targets,rows,perBranch,issues:[...new Set(issues)],requiredFC,buildingTarget,researchMinutes,buildingMinutes,usedResearch,usedBuilding,usedGeneralBuild,usedGeneralResearch,waitBuild,waitResearch,exchangeFC,exchangeSteel:exchangeSteelShards*5000,exchangeShards:exchangeFC/10*13+exchangeSteelShards,exchangeDays,steelDays:s.settings.steelHourly?Math.ceil(shortage.steel/(s.settings.steelHourly*24)):null,materialReady:Object.values(shortage).every(v=>v===0)};}
