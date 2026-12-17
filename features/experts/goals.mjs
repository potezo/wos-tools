import {completePrerequisites,skillRequirement} from './requirements.mjs';
import {targetOf} from './logic.mjs';

export const NEW_EXPERT_GOALS=[
 {id:'gareth',name:'ガレス',scope:'1/18・兵士訓練',description:'鉄枝宝箱を獲得できる最初の段階を目指します。',goals:[{label:'鉄林の贈物を解放',skill:0,level:1}]},
 {id:'baldur',name:'バルド',scope:'同盟イベント・素材獲得',description:'戦火の栄誉Lv6で同盟争覇ショップに学識の書、Lv10で共通の印が追加。交換にはショップ通貨が必要です。',goals:[{label:'学識の書の交換を解放',skill:1,level:6},{label:'共通の印の交換を解放',skill:1,level:10}]},
 {id:'fabian',name:'ファビアン',scope:'兵器工場・凛風',description:'絶境救援は対象イベント内の即時回復。Lv4で40万、Lv7で70万。軍需産業の巨頭は対象イベントの集結容量を増やします。',goals:[{label:'即時回復40万',skill:1,level:4},{label:'即時回復70万',skill:1,level:7},{label:'集結容量スキルLv10',skill:3,level:10}]},
 {id:'valeria',name:'ヴァレリア',scope:'SvS準備・戦争フェーズ',description:'出撃準備Lv6で個人ポイント報酬の追加段階を解放。戦場の協奏曲と圧倒する力はSvS戦争フェーズ用です。追加報酬にはイベント側の達成条件もあります。',goals:[{label:'準備報酬の追加段階',skill:0,level:6},{label:'戦闘2スキルLv10',skills:[1,1,10,10]}]}
];

// A new comparison starts at current values, never at another plan's targets.
// Enable only the selected expert in the returned copy; leave live state untouched.
export function newExpertGoal(state,data,expertId,goalIndex){
 const guide=NEW_EXPERT_GOALS.find(e=>e.id===expertId),goal=guide?.goals[goalIndex];
 const i=data.experts.findIndex(e=>e.id===expertId);
 if(!goal||i<0)throw new Error('育成目標が見つかりません');
 const current=structuredClone(state.current),target=targetOf(current),c=current[i],e=data.experts[i];
 current[i].enabled=true;
 const requested=goal.skills??c.skills.map((s,j)=>j===goal.skill?goal.level:s.level);
 target[i].skills=requested.map((level,j)=>Math.max(level,c.skills[j].level));
 // Lv1 in legacy state can mean locked. Explicit goals must unlock their skills.
 const rank=Math.max(1,...target[i].skills.map((level,j)=>(goal.skills?goal.skills[j]>1:j===goal.skill)?skillRequirement(e.skills[j],level)?.relationship??1:1));
 if(target[i].level<(rank-1)*10||target[i].level===(rank-1)*10&&!target[i].advanced){target[i].level=(rank-1)*10;target[i].advanced=true;}
 const result=completePrerequisites(e,c,target[i]);
 if(result.error)throw new Error(result.error);
 target[i]=result.target;
 return {current,plan:{id:crypto.randomUUID(),name:guide.name+'・'+goal.label,priority:expertId,manual:true,target}};
}
