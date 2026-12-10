import {validateSaved as gem} from '../features/gems/logic.mjs';
import {validateState as hero,currentIssues} from '../features/hero/logic.mjs';
import {validate as expert} from '../features/experts/logic.mjs';
import {validate as pet} from '../features/pets/logic.mjs';
import {validate as chief} from '../features/chief/logic.mjs';
import {validate as fc} from '../features/fc/logic.mjs';
import {validate as academy} from '../features/academy/logic.mjs';
export const scopes={gem:'frost-gem-planner-v1',hero:'frost-hero-planner-v1',expert:'frost-expert-planner-v1',pet:'frost-pet-planner-v1',chief:'frost-chief-planner-v1',fc:'frost-fc-planner-v1',academy:'frost-academy-planner-v1'};
const validators={gem,hero,expert,pet,chief,fc,academy};
export async function validateBackup(value,loadData){
 if(value?.format!=='wos-backup-v1'||!value.states||typeof value.states!=='object'||Array.isArray(value.states))throw Error('全体バックアップの形式が違います。');
 const states={};
 for(const [scope,state] of Object.entries(value.states)){
  if(!Object.hasOwn(scopes,scope))throw Error('不明なデータ種別です。');
  const copy=structuredClone(state);const result=validators[scope](copy,['gem','hero'].includes(scope)?undefined:await loadData(scope));
  if(scope==='hero'&&currentIssues(copy.current).length)throw Error('英雄装備の前提条件を確認してください。');
  states[scope]=result||copy;
 }
 if(!Object.keys(states).length)throw Error('バックアップが空です。');
 return states;
}
