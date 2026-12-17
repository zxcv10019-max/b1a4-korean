import sys,re
from pathlib import Path
p=Path(__file__).parent
src=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2])
start=src.index("</script><script>(function(){'use strict';\nconst $=id=>document.getElementById(id),defaults=")
stop=src.index('\n</script>\n<style id="bana-daily-batch-style">',start)
sec=src[start:stop]
def one(a,b):
 global sec
 if sec.count(a)!=1: raise RuntimeError((a,sec.count(a)))
 sec=sec.replace(a,b,1)
blob=[]
for name in ['shard-plan.js','shared-lane-prototype.js','shared-lane-firebase-driver.js','client-logical.js','client-primary.js']:
 asset=p/name
 if name=='shard-plan.js' and not asset.exists(): asset=p.parent/'sync-audit'/name
 code=asset.read_text()
 code=re.sub(r"(?m)^if\(typeof module==='object'\)module.exports=[^\n]+;\n","",code)
 code=code.replace('else g.BanaLanePlan=adaptor(g.BanaShardPlan);','g.BanaLanePlan=adaptor(g.BanaShardPlan);')
 if '</script' in code.lower(): raise RuntimeError(name)
 blob.append(code)
inject="</script>\n<script id=\"bana-sync-v2-shards-client\">\n"+"\n".join(blob)+"\n</script><script>"
one("</script><script>",inject)
one("let engine,installDone=", "let v2=null,v2AppReady=false,v2Starting=null,v2Epoch=0,syncV2Now=()=>engine?.sync();\nlet engine,installDone=")
one("const logged=!!engine?.uid;", "const logged=!!cloudUser;")
one("section.querySelector('[data-sync]').onclick=()=>engine?.sync();","section.querySelector('[data-sync]').onclick=()=>syncV2Now();")
one("const refs=uid=>firebaseDb.collection(CLOUD_COLLECTION).doc(uid);","""const v2Uid=()=>v2AppReady&&v2?.ready()?firebaseAuth.currentUser?.uid||null:null;
const refs=uid=>{if(v2Uid()!==uid)throw Error('v2-primary-not-ready');return v2.refs(uid);};
const v2Transaction=work=>{if(!v2Uid())return Promise.reject(Error('v2-primary-not-ready'));return v2.transaction(work);};
syncV2Now=async function(){
 if(v2Uid())return engine?.sync();
 if(cloudUser&&cloudUser.uid===firebaseAuth.currentUser?.uid)return connectV2(cloudUser);
 return engine?.sync();
};
async function connectV2(user){
 const uid=user.uid;
 if(v2Starting?.uid===uid)return v2Starting.promise;
 const epoch=++v2Epoch, same=()=>v2Epoch===epoch&&firebaseAuth.currentUser?.uid===uid;
 v2AppReady=false;v2?.close();v2=null;
 const record={uid,promise:null};v2Starting=record;
 record.promise=(async ()=>{
  try{
   status('loading','正在確認同一個 Google 帳號的雲端進度…');
   if(document.readyState==='loading')await new Promise(done=>document.addEventListener('DOMContentLoaded',done,{once:true}));
   if(!same())return;
   v2=BanaV2Logical.firebaseAdapter(firebase,uid,firebaseConfig.projectId);
   let installed=false;
   const primary=await v2.initialize(async primary=>{
    if(!same())throw Error('v2-owner-changed');
    const first=localStorage.getItem(BanaV2Primary.marker(uid))!=='verified';
    if(!first)return;
    if(!canApply())throw Error('v2-edit-in-progress');
    const normalized=engine.normalized(primary.data());
    const fields=Object.fromEntries(Object.entries(storageKeys).map(([field,key])=>[key,JSON.stringify(normalized[field])]));
    let outcome;
    // App startup can write one local default while the first IDB backup is
    // pending. Verify the newest local snapshot as well, never bypass the guard.
    for(let attempt=0;attempt<4;attempt++){
     try{
      outcome=await BanaV2Primary.install({
        uid,storage:localStorage,indexedDB,canonical:BanaShardPlan.canonical,mainKeys:Object.values(storageKeys),
        fields,remoteSignature:engine.signature(primary.data()),check:()=>same()&&canApply()
      });
      break;
     }catch(e){
      if(e.code!=='v2-local-changed-during-archive'||attempt===3||!same()||!canApply())throw e;
      await new Promise(done=>setTimeout(done,150));
     }
    }
    if(outcome.initialized){installed=true;assignModels(normalized);window.banaFlushLocalState?.();}
   });
   if(!same())return;
   if(installed){
    // Replay no old 1156 in-memory reducer, timer or draft after cutover.
    // Firebase retains the existing login across this reload.
    status('loading','雲端資料已讀取，正在重新載入練習本…');
    location.reload();
    return;
   }
   v2AppReady=true;
   // Watch installed after primary read. No upload until every core transport
   // callback is scoped to this authenticated UID and the old journal is ignored.
   try{foxProgress.begin(uid,localStorage.getItem('banaSyncOwner'));}catch(error){foxProgress.status('狐狸本機進度仍保留，稍後重試。');}
   observeFox(uid,primary);
   window.dispatchEvent(new Event('bana-topik-cloud-auth'));
   await engine.connect(uid);
  }catch(e){
   if(!same())return;
   v2AppReady=false;v2?.close();v2=null;
   status('pending',e.code==='v2-pointer-not-active'?'雲端同步尚未啟用；本機資料未上傳，稍後會再確認。':
    e.code==='v2-owner-marker-hold'?'這台曾使用另一個帳號，原資料保留，未套用雲端。':
    e.message==='v2-edit-in-progress'?'先完成正在編輯的內容，再按「立即同步」。':'尚未完成雲端核對；這台的資料保留，未標記為已同步。');
  }finally{if(v2Starting===record)v2Starting=null;}
 })();
 return record.promise;
}
window.banaSyncV2Readback=async()=>{
 const uid=v2Uid();if(!uid)return {serverVerified:false};
 const snap=await refs(uid).get();return {serverVerified:snap.exists,revision:snap.revision};
};""")
sec=sec.replace("uid:()=>firebaseAuth.currentUser?.uid||null","uid:v2Uid")
sec=sec.replace("firebaseDb.runTransaction(","v2Transaction(")
sec=sec.replace("firebase.firestore.FieldValue.delete()","BanaV2Logical.DELETE")
sec=sec.replace("topikFirestoreSize({...doc,...patch})>=topikSoftSize","topikFirestoreSize(patch)>=topikSoftSize")
sec=sec.replace("topikFirestoreSize({...doc,[field]:next})>1000000","topikFirestoreSize({[field]:next})>1000000")
sec=sec.replace("readJSON('banaSyncJournal:'+uid,null)","readJSON(BanaV2Primary.journal(uid),null)").replace("localStorage.setItem('banaSyncJournal:'+uid,JSON.stringify(data))","localStorage.setItem(BanaV2Primary.journal(uid),JSON.stringify(data))")
one("firebaseAuth.onAuthStateChanged(user=>{try{foxProgress.begin(user?.uid||null,localStorage.getItem('banaSyncOwner'));}catch(error){foxProgress.status('無法載入狐狸同步設定；練習本仍保留。');}cloudUser=user||null;cloudDocRef=user?refs(user.uid):null;window.dispatchEvent(new Event('bana-topik-cloud-auth'));engine.connect(user?.uid||null).catch(()=>status('error','初始化同步失敗，請先匯出備份再重試。'))});",
"""firebaseAuth.onAuthStateChanged(user=>{
 cloudUser=user||null;cloudDocRef=null;
 if(user){connectV2(user);return;}
 ++v2Epoch;v2Starting=null;v2AppReady=false;v2?.close();v2=null;
 try{foxProgress.begin(null,localStorage.getItem('banaSyncOwner'));}catch{}
 window.dispatchEvent(new Event('bana-topik-cloud-auth'));engine.connect(null).catch(()=>{});
});""")
one("window.addEventListener('online',()=>engine.sync());document.addEventListener('visibilitychange',()=>{if(!document.hidden&&engine.uid)engine.sync()})","window.addEventListener('online',()=>syncV2Now());document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cloudUser)syncV2Now()})")
one("uploadCloudNow=()=>engine.sync();loadCloudData=()=>engine.sync();","uploadCloudNow=()=>syncV2Now();loadCloudData=()=>syncV2Now();")
assert 'firebaseDb.runTransaction' not in sec
assert "const refs=uid=>firebaseDb.collection(" not in sec
out.write_text(src[:start]+sec+src[stop:])
