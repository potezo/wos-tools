import {client,configured,user,authError,stateRequest,scopedStorage} from './sync-client.mjs';
import {scopes,validateBackup} from './backup.mjs';
const $=s=>document.querySelector(s),status=$('#transfer-status');
$('#account-status').textContent=authError?'ログインまたは保存先の確認に失敗しました。設定を確認してください。':user?'ログイン済み：'+user.email:configured?'ログインすると、自分のデータを端末間で同期できます。':'同期用の保存先はまだ接続されていません。現在はこのブラウザだけに保存します。';
$('#login-form').hidden=!configured||!!user;$('#logout').hidden=!user;
$('#login-form').onsubmit=async event=>{event.preventDefault();const b=event.submitter;b.disabled=true;try{const {error}=await client.auth.signInWithOtp({email:$('#email').value.trim(),options:{shouldCreateUser:false,emailRedirectTo:new URL('./account.html',location.href).href}});if(error)throw error;$('#account-status').textContent='ログインリンクを送りました。このブラウザでメールのリンクを開いてください。';}catch{$('#account-status').textContent='送信できませんでした。登録済みメールアドレスと保存先のメール設定を確認してください。';}finally{b.disabled=false;}};
function download(value,name){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function collect(){const states={},revisions={};for(const [scope,key] of Object.entries(scopes)){let state=null;const raw=scopedStorage.getItem(key);const meta=JSON.parse(scopedStorage.getItem(key+'.cloud')||'null');if(user){const r=await stateRequest(scope);if(!r.ok)throw Error('保存先を読み込めませんでした。');const remote=await r.json();state=remote.state;revisions[scope]=remote.revision;}if(raw&&(!user||meta?.pending))state=JSON.parse(raw);if(state)states[scope]=state;}return {format:'wos-backup-v1',exportedAt:new Date().toISOString(),states,revisions};}
$('#export-all').onclick=async()=>{try{const value=await collect();download(value,'wos-backup.json');status.textContent=Object.keys(value.states).length+'種類のデータを書き出しました。';}catch(e){status.textContent=e.message;}};
$('#logout').onclick=async()=>{const pending=Object.values(scopes).some(key=>{try{return JSON.parse(scopedStorage.getItem(key+'.cloud')||'null')?.pending;}catch{return false;}});if(pending){status.textContent='未同期の入力があります。バックアップを保存し、各ページで同期を完了してからログアウトしてください。';return;}await client.auth.signOut();location.reload();};
let staged=null;
const loadData=async scope=>{const r=await fetch('./'+(scope==='pet'?'pet':scope)+'-costs.json');if(!r.ok)throw Error('素材表を読み込めません。');return r.json();};
$('#import-file').onchange=async e=>{staged=null;$('#import-apply').disabled=true;try{const f=e.target.files[0];if(!f)return;if(f.size>1500000)throw Error('ファイルが大きすぎます。');staged=await validateBackup(JSON.parse(await f.text()),loadData);$('#import-preview').textContent=Object.keys(staged).join(' / ')+' を取り込みます。現在の内容は先にバックアップされます。';$('#import-apply').disabled=false;}catch(e){status.textContent=e.message;}};
$('#import-apply').onclick=async()=>{if(!staged)return;const b=$('#import-apply');b.disabled=true;try{
 const backup=await collect();download(backup,'wos-before-import.json');
 // A single server transaction checks all revisions before any write.
 if(user){const changes={};for(const [scope,state]of Object.entries(staged)){changes[scope]={revision:backup.revisions[scope],state};}const {data,error}=await client.rpc('planner_import',{p_changes:changes});if(error)throw Error('取り込めませんでした。同時更新または保存先の設定を確認してください。');for(const [scope,state]of Object.entries(staged)){scopedStorage.setItem(scopes[scope],JSON.stringify(state));scopedStorage.setItem(scopes[scope]+'.cloud',JSON.stringify({revision:data[scope].revision,pending:false}));}}
 else for(const [scope,state]of Object.entries(staged)){scopedStorage.setItem(scopes[scope],JSON.stringify(state));scopedStorage.setItem(scopes[scope]+'.cloud',JSON.stringify({revision:0,pending:true}));}
 status.textContent=user?'取り込みとサーバー保存が完了しました。':'このブラウザへの取り込みが完了しました。サーバーには保存していません。';staged=null;
 }catch(e){status.textContent=e.message;b.disabled=false;}};
