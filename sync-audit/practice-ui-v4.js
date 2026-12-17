(function(g){
'use strict';
const sides={cloud:'雲端',web:'網站本機',windows:'Windows',android:'Android'};
const topics={'topik-submissions':'TOPIK 交卷','topik-words':'TOPIK 單字','topik-local-attempts':'TOPIK 未交卷作答','topik-grammar':'TOPIK 文法','topik-flags-only':'只有完成標記','topik-isolated-notes':'官方舊筆記','daily-core':'每日必背','daily-bubble':'泡泡用語','daily-check15-45':'15／舊 45 字抽考','daily-check60':'60 字抽考','daily-repeat-wrong':'60 字重複錯誤','official-review-attempts':'官方歷屆測驗','official-review-answers':'官方歷屆作答與錯題','official-review-notes':'官方歷屆筆記','official-review-annotations':'題目／選項筆記','official-scoped-vocabulary':'官方題目單字筆記','official-legacy-isolated':'舊版錯題（隔離保留）','opaque-practice':'其他相容資料'};
const statuses={'passed':'已通過','finished-retake-required':'已答完／超過五錯','in-progress':'未答完','orphan':'不能與原題組對上','needs-review':'多輪紀錄待核對','not-observed':'未觀察到','complete':'完成','incomplete':'尚未完成','multiple-variants':'多份彼此不同'};
const count=x=>Number.isSafeInteger(x)&&x>=0?x:0;
const knownIssue=k=>/^[a-z][a-z0-9-]{0,70}$/.test(k)?k:'未辨識';
const snapMinute=a=>new Date(Date.parse(a.source.capturedAt)+28800000).toISOString().slice(0,16);
const oldGroups=[
 ['topik-words','only-one-observed','cloud',['L02-001']],
 ['topik-grammar','conflicting-observed',null,['L04-001','L04-002']],
 ['topik-flags-only','only-one-observed','android',['L05-010']],
 ['daily-core','conflicting-observed',null,['L07-001']],
 ['daily-bubble','conflicting-observed',null,['L08-001']],
 ['daily-check15-45','only-one-observed','windows',['L09-001']],
 ['official-review-annotations','only-one-observed','windows',['L15-001','L15-002']],
 ['official-scoped-vocabulary','only-one-observed','windows',['L16-001']]
];
const laneTitle=l=>topics[l]||'練習紀錄';
const classify=path=>{
 // Priority by most specific leaf labels, without treating metadata as a score.
 const names=path.map(x=>String(x).toLowerCase());
 if(names.some(x=>/^(ids|day|days|rows|deck|deckkey|scope|mode|topic)$/.test(x)))return '題組';
 if(names.some(x=>/^(answers?|dictation|recognition|attempts?|records?|draft|wrong|missed|round|response|mine)$/.test(x)))return '作答';
 if(names.some(x=>/^(passed|complete|completed|done|submitted|finished|started|counts?|score|flag|status)$/.test(x)))return '完成狀態';
 return '其他欄位';
};
const repr=x=>x===undefined?'未觀察到':typeof x==='string'?x:JSON.stringify(x,null,2);
async function audit({uid,recon,captures,idsFor}){
 const originalRoles=['web','windows','android'];
 const anchor=['2026-12-17T11:41','2026-12-17T11:18','2026-12-17T11:21'].every((x,i)=>snapMinute(captures[originalRoles[i]])===x);
 const focusDay='2026-12-16';
 const devices=Object.fromEntries(originalRoles.map(role=>[role,{entries:recon.entries[role],ownerUid:uid,isolated:captures[role].local.isolated||[]}]));
 const session=await g.BanaPracticeAudit.compareOwnerLocal({uid,cloudFields:recon.cloud,devices,focusDay},{ownerKey:idsFor.ownerKey});
 const r=session.share;
 const lines=['12/16（台灣日期）：分開核對題組第三天及最後一次作答日期；未觀察到不是沒做。'],local=[],retention=[], mappings=new Map();
 const records=new Map();
 for(const [l,v] of Object.entries(r.lanes)){
  if(!v.union)continue;
  const rows=[];for(let from=0;from<v.union;from+=220)rows.push(...session.listLocal(l,from,220));
  records.set(l,rows);
 }
 let linkedSingles=0,oldGroupsHeld=0;
 if(anchor){
  for(const [lane,status,role,old] of oldGroups){
   const rows=(records.get(lane)||[]).filter(x=>x.status===status&&(!role||x.observations[role]!=='not-observed'));
   if(rows.length!==old.length){lines.push('舊 '+old.join('／')+'：不符合原觀察條件，不猜對照。');continue;}
   const title='舊 '+old.join('／')+(old.length>1?' 同組，不可還原組內順序':'（以相同快照與唯一觀察條件對應）');
   lines.push(title+' → '+rows.map(x=>x.stableId).join('、'));
   if(old.length>1)oldGroupsHeld++;
   for(const item of rows){mappings.set(item.stableId,{title,status});if(status==='only-one-observed')linkedSingles++;}
  }
 }else lines.push('這不是 V3 當時三份備份的時間組合；固定代號仍可用，但不推定舊 L 號。');
 for(const [role,s] of Object.entries(r.sources)){
  const show=v=>(statuses[v?.state]||'待核對')+'（通過 '+count(v?.passed)+'、答完 '+count(v?.finished)+'、未對上題組 '+count(v?.orphan)+'）';
  lines.push(sides[role]+'｜60 字：12/16 為題組第三天 '+show(s.check60CycleEndingThatDay)+'；12/16 最後作答 '+show(s.check60LastAnswerOnTaipeiDay)+'。');
  if(s.isolatedLocalEntries)lines.push(sides[role]+'｜隔離原件 '+count(s.isolatedLocalEntries)+' 項，不合併。');
  if(Object.keys(s.issues||{}).length)lines.push(sides[role]+'｜尚留待核對：'+Object.entries(s.issues).map(([k,n])=>knownIssue(k)+' '+count(n)).join('、')+'。');
 }
 for(const [l,v] of Object.entries(r.lanes)){
  if(!v.union)continue;
  lines.push(laneTitle(l)+'｜一致 '+count(v.matchingAcrossObserved)+'、內容不同 '+count(v.conflicting)+'、僅單一來源 '+count(v.onlyOneObserved)+'。');
  const isTarget=oldGroups.some(x=>x[0]===l), items=records.get(l)||[];
  for(const row of items){
   const selected=mappings.get(row.stableId), same=row.status==='matched-observed';
   if(same&&!selected)continue;
   const observed=Object.entries(row.observations).filter(([,o])=>o!=='not-observed').map(([k])=>k);
   if(row.status==='only-one-observed'&&(selected||!anchor&&isTarget)){
    const d=session.details(row.stableId), sources={};
    for(const v of d.versions)if(v.variants.length)sources[v.role]=v.variants.map(x=>({index:x.index,value:x.value}));
    retention.push({id:row.stableId,lane:l,key:d.key,scope:'normalized-audit-projection',sources,preservedRawSeparately:true});
   }
   const detail=row.status==='conflicting-observed'||!!selected?session.details(row.stableId):null;
   const fields=detail?.fields.filter(f=>f.status!=='matching-observed')||[];
   const cats=[...new Set(fields.map(x=>classify(x.path)))];
   const options=observed.map(k=>sides[k]);
   if(selected||row.status==='conflicting-observed'&&isTarget)lines.push(row.stableId+'｜'+laneTitle(l)+(selected?'；'+selected.title:'')+'；'+(row.status==='conflicting-observed'?'有差異'+(cats.length?'（'+cats.join('、')+'）':''):'僅見 '+options.join('、'))+'。');
   if(detail){
    const cells=fields.map(f=>({label:classify(f.path),localField:f.path.join(' › ')||'完整欄位',
     values:f.values.map(x=>({role:sides[x.role]||x.role,index:x.variant,value:x.presence==='observed'?repr(x.value):x.presence==='field-not-observed'?'此版本沒有這個欄位':'此端未觀察到這筆紀錄'}))}));
    const variantChoice=detail.versions.flatMap(x=>x.variants.map(v=>(sides[x.role]||x.role)+(x.variants.length>1?' 版本 '+(v.index+1):'')));
    local.push({title:row.stableId+'｜'+laneTitle(l)+(selected?'｜'+selected.title:''),choice:row.status==='conflicting-observed',roles:variantChoice,cells});
   }
  }
 }
 if(recon.unavailable.some(x=>/^_bana/.test(x)))lines.push('雲端另有型別不明的欄位，不能算作不存在。');
 return {lines,local,retention,expectedSingles:anchor?6:null,linkedSingles,oldGroupsHeld};
}
g.BanaAuditPracticeUI=Object.freeze({audit,classify});
})(globalThis);
