/* Account-only archive. No learning record edits, no assignment generation. */
(function(root){'use strict';
 const now=()=>Math.floor((Date.now()+28800000)/86400000);
 let timer=null,busy=null,last=null,rerun=false,status=null,captured=null;
 const account=()=>root.banaWordArchiveAccount1238;
 function queue(){
  const a=account(),id=root.banaDailyMustCloud?.uid?.();if(!id||!a?.active(id))return;
  if(busy){rerun=true;return;}
  clearTimeout(timer);timer=setTimeout(()=>void run(),2500);
 }
 async function run(){
  const a=account(),id=root.banaDailyMustCloud?.uid?.(),d=now();if(!id||!a?.active(id)||busy||navigator.onLine===false)return;
  busy=id;
  try{
   const extras=captured?.id===id?captured.rows:[];
   const rows=[...extras,...(root.banaDailyWords?.archiveRows1238?.()||[]),...(root.banaCourseP1Topik?.archiveRows1238?.()||[])];
   // The season's immutable server-confirmed plan is already durable. Archive only the actual current day's rows and review, never future dates.
   if(root.Bana2027Season?.current(d)&&root.Bana2027UI?.ready?.())for(const source of ['daily','topik']){
    const cards=root.Bana2027UI.cards(source,d)||[],review=root.Bana2027UI.reviewRows(source,d)||[];
    if(cards.length)rows.push({day:d,source,scope:source,rows:cards});
    if(review.length)rows.push({day:d,source,scope:'review',rows:review});
   }
   const signature=JSON.stringify([id,d,rows]);
   if(last?.signature===signature&&Date.now()-last.at<15*60*1000)return;
   const r=await a.sync(id,rows);
   if(a.active(id)){last={signature,at:Date.now()};status={id,...r};if(captured?.id===id&&captured.rows===extras)captured=null;}
  }catch(e){if(a?.active(id))status={id,error:String(e?.message||'word-archive-pending')};}
  finally{busy=null;if(rerun){rerun=false;queue();}}
 }
 async function capture(id,snapshot){
  const a=account();if(!a?.active(id)||!snapshot)return;
  try{const rows=await a.sourceRows(id,snapshot);if(!a.active(id))return;
   const prior=captured?.id===id?captured.rows:[],seen=new Map();
   for(const r of [...prior,...rows])seen.set(JSON.stringify(r),r);
   captured={id,rows:[...seen.values()]};queue();
  }catch{}
 }
 root.BanaWordArchiveRuntime1238=Object.freeze({queue,run,capture,status:()=>status?.id===root.banaDailyMustCloud?.uid?.()?status:null});
 for(const event of ['bana-topik-cloud-auth','bana-2027-season-ready','bana-word-archive-source-1238','online'])root.addEventListener(event,queue);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')queue();});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',queue,{once:true});else queue();
 setInterval(()=>{if(document.visibilityState==='visible')queue();},15*60*1000);
})(globalThis);
