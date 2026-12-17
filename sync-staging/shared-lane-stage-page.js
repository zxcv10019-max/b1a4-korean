/* Unactivated staging only. No active-pointer setter, no legacy writes, no automatic migration. */
(function(g){'use strict';
const status=document.getElementById('stage-state'), result=document.getElementById('stage-result'),
 start=document.getElementById('stage-start'), recheck=document.getElementById('stage-recheck');
const known='20597defbdb768a562cc5bc4f72b069d81b60f744d1a0f3562cab8befce697fe';
const config=g.BanaRecoveryFirebaseConfig;
const utf=new TextEncoder();
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',utf.encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const insist=(x,code)=>{if(!x)throw Object.assign(Error(code),{code})};
let activeCtx=null, saved=null, running=false, epoch=0;
function paint(msg){status.textContent=msg;start.disabled=!activeCtx||running;recheck.disabled=start.disabled||!saved;}
const text={
 'owner-changed':'登入帳號已改變，已停止。','already-active':'新版已啟用；此工具不會重新發布或覆蓋。',
 'source-changed':'雲端原件有新變更。先更新未啟用分片，再考慮切換。','source-readback-diff':'分片讀回與雲端原件不同，停止。',
 'bad-plan':'分片格式或大小未通過。','no-source-data':'雲端總數低於已確認的題庫或筆記數，已停止。'
};
function show(r){result.textContent='雲端原件：'+r.totals.folders+' 庫／'+r.totals.words+' 字、文法 '+r.totals.grammar+'、對話 '+r.totals.dialogues+
 '\n未啟用分片：'+r.docCount+' 筆；最大 '+r.maxBytes+' bytes；總校驗及欄位數一致。'+
 '\n新版識別：'+r.revision+'\n雲端原件版本時間：'+r.updatedAt+'\n啟用指標：不存在，未切換。';}
try{
 insist(location.protocol==='https:'&&location.hostname==='zxcv10019-max.github.io'&&location.pathname.startsWith('/b1a4-korean/'),'wrong-site');
 insist(config?.projectId==='b1a4-cc0af','wrong-project');
 if(!firebase.apps.length)firebase.initializeApp(config);
 const auth=firebase.auth(), P=g.BanaShardPlan;
 auth.onAuthStateChanged(async user=>{
  const ticket=++epoch;activeCtx=null;saved=null;result.textContent='';
  if(!user){paint('請先在同一瀏覽器登入 BANA Forest。');return;}
  try {
   if(await sha(user.uid)!==known||ticket!==epoch||auth.currentUser?.uid!==user.uid){
    if(ticket===epoch)paint('不是原本 BANA Forest 帳號。沒有讀寫資料。');return;
   }
   const uid=user.uid, driver=g.BanaFirebaseShardDriver.makeFirebaseDriver(firebase,{uid}),
     store=g.BanaContentStore.buildStore({uid,driver,lanePlan:g.BanaLanePlan,canonical:P.canonical}),
     readSource=g.BanaMigrationSourceDraft.checkedLegacyReader({auth,projectId:config.projectId,uid});
   activeCtx={uid,store,driver,readSource};
   paint('已確認原帳號，尚未寫入。');
  }catch(e){if(ticket===epoch)paint('無法確認帳號。沒有寫入。');}
 });
 async function run(operation){
  if(!activeCtx||running)return;
  const ticket=epoch,ctx=activeCtx;
  const valid=()=>insist(ticket===epoch&&ctx===activeCtx&&auth.currentUser?.uid===ctx.uid,'owner-changed');
  running=true;paint('正在伺服器讀回驗證…');
  try {await operation(ctx,valid);if(ticket===epoch)paint('已讀回核對，正式同步仍未切換。');}
  catch(e){if(ticket===epoch)paint(text[e.code]||'驗收未通過，沒有切換同步。已寫的資料只可能是未啟用分片。');}
  finally{running=false;start.disabled=!activeCtx;recheck.disabled=start.disabled||!saved;}
 }
 async function requireNotActive(ctx){insist(!await ctx.driver.read('banaSyncV2/'+ctx.uid+'/pointers/active'),'already-active');}
 start.onclick=()=>run(async(ctx,valid)=>{
  saved=null;result.textContent='';
  await requireNotActive(ctx);valid();
  const cloud=await ctx.readSource();valid();
  const data=g.BanaMigrationSourceDraft.countSource(cloud.fields);
  insist(data.folders>=239&&data.words>=5638&&data.grammar>=72&&data.dialogues>=18,'no-source-data');
  const p=await ctx.store.stage(cloud.fields);valid();
  const server=await ctx.store.readAt(p.revision);valid();
  insist(P.canonical(server)===P.canonical(cloud.fields),'source-readback-diff');
  const again=await ctx.readSource();valid();
  insist(again.updateTime===cloud.updateTime&&P.canonical(again.fields)===P.canonical(server),'source-changed');
  await requireNotActive(ctx);valid();
  const rootUpperBound=128+utf.encode(p.rootPath).length+utf.encode(P.canonical(p.doc)).length;
  const largest=Math.max(rootUpperBound,...p.docs.map(x=>x.bytes));
  insist(hash(p.revision)&&largest>0&&largest<=P.CAP,'bad-plan');
  saved={revision:p.revision,updatedAt:cloud.updateTime,totals:data,docCount:p.docs.length+1,maxBytes:largest};show(saved);
 });
 recheck.onclick=()=>run(async(ctx,valid)=>{
  const prior=saved;if(!prior)return;
  await requireNotActive(ctx);valid();
  const cloud=await ctx.readSource(), staged=await ctx.store.readAt(prior.revision);valid();
  if(cloud.updateTime!==prior.updatedAt||P.canonical(cloud.fields)!==P.canonical(staged)){
   saved=null;result.textContent='';insist(false,'source-changed');
  }
  show(prior);
 });
}catch(e){paint('驗收工具未正確載入，沒有讀寫資料。');}
})(globalThis);