const badge=document.querySelector('.login-state');
const account=new URL('../account.html',import.meta.url);
const here=location.pathname===account.pathname;
const retry=document.querySelector('#retry-login');
const set=(state,label)=>{
 badge.dataset.state=state;
 badge.textContent=label;
 if(retry)retry.hidden=state!=='error';
};
function failed(){
 set('error','認証確認エラー');
 if(here)document.querySelector('#account-status').textContent='認証サービスに接続できません。少し待ってから再確認してください。';
 else location.replace(account.href);
}
const timer=setTimeout(failed,15000);
import('./sync-client.mjs').then(({configured,user,authError})=>{
 clearTimeout(timer);
 if(user){
  set('ok','● ログイン中');
  badge.title=user.email;
  if(here){
   const resume=document.createElement('a');
   resume.href=new URL('../index.html',import.meta.url).href;
   resume.textContent='ホームに戻る →';
   document.querySelector('#account-status').after(resume);
  }
 }else{
  if(authError||!configured)set('error',configured?'認証確認エラー':'同期未設定');
  else set('guest','未ログイン');
  if(!here)location.replace(account.href);
 }
}).catch(()=>{clearTimeout(timer);failed();});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
