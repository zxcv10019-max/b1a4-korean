(function(g){
'use strict';
const side={cloud:'雲端',web:'網站本機',windows:'Windows',android:'Android'};
const states={'passed':'已通過','finished-retake-required':'已交完／錯超過五題','in-progress':'未答完','orphan':'找到紀錄但未能綁定原題組','needs-review':'有多個版本，須核對','not-observed':'這份備份未觀察到','complete':'完成','incomplete':'尚未完成','multiple-variants':'多個版本'};
const topics={'topik-submissions':'TOPIK 交卷','topik-words':'TOPIK 單字','topik-local-attempts':'TOPIK 未交卷作答','topik-grammar':'TOPIK 文法','topik-flags-only':'只有完成標記','topik-isolated-notes':'官方錯題／筆記（待核對）','official-review-attempts':'官方歷屆測驗', 'official-review-answers':'官方歷屆作答與錯題', 'official-review-notes':'官方歷屆筆記', 'official-review-annotations':'題目／選項筆記', 'official-scoped-vocabulary':'官方題目單字筆記', 'official-legacy-isolated':'舊版錯題（隔離保留）','daily-core':'每日必背一般單字','daily-bubble':'泡泡用語','daily-check15-45':'15／舊 45 字抽考','daily-check60':'60 字抽考','daily-repeat-wrong':'60 字重複錯誤','opaque-practice':'其他相容資料'};
const numeric=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const safeCode=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{0,70}$/.test(s)?s:'其他未辨識格式';
const label=k=>topics[k]||safeCode(k);
const ns=(x,k)=>numeric(x?.[k]);
async function audit({uid,cloud,entries,captures,unavailable}){
 if(!g.BanaPracticeAudit?.compare)throw new Error('practice-module-missing');
 const focusDay='2026-12-16';
 const devices=Object.fromEntries(Object.entries(entries).map(([role,values])=>[role,{entries:values,ownerUid:uid,isolated:captures[role].local.isolated||[]}]));
 const r=await g.BanaPracticeAudit.compare({uid,cloudFields:cloud,devices,focusDay});
 const rows=['核對日：12/16（台灣時間）。區分這輪第三個學習日和最後有作答的日期；找不到不是未通過。'];
 if(unavailable.some(x=>/^_bana/.test(x)))rows.push('另有 '+unavailable.filter(x=>/^_bana/.test(x)).length+' 個雲端練習欄位型別無法解讀，不能視為空白。');
 for(const [role,s] of Object.entries(r.sources)){
  if(!side[role])continue;
  const show=v=>(states[v?.state]||'待核對')+'（通過 '+ns(v,'passed')+'，已作答完成 '+ns(v,'finished')+'，未對上題組 '+ns(v,'orphan')+'）';
  rows.push(side[role]+'｜60 字：12/16 為該輪第三天 '+show(s.check60CycleEndingThatDay)+'；12/16 為最後一次作答日 '+show(s.check60LastAnswerOnTaipeiDay)+'。');
  for(const [key,l] of [['dailyCore','每日必背'],['dailyBubble','泡泡']]){
   const v=s[key],range=v?.dictatedRange;
   rows.push(side[role]+'｜'+l+'：'+(states[v?.state]||'待核對')+(range?'；默寫 '+range.map(numeric).join('～'):'')+'。');
  }
  const t=s.topikSubmittedOnTaipeiDay;
  rows.push(side[role]+'｜12/16 有完整作答的交卷，閱讀 '+ns(t,'fullReadingAttempts')+'、聽力 '+ns(t,'fullListeningAttempts')+'；部分作答或科目混合 '+ns(t,'partialOrMixed')+'，同 ID 歷史有衝突 '+ns(t,'competingAttempts')+'。');
  if(s.isolatedLocalEntries)rows.push(side[role]+'｜隔離保留 '+numeric(s.isolatedLocalEntries)+' 項，沒有算成同步完成。');
  if(Object.keys(s.issues||{}).length)rows.push(side[role]+'｜待處理的格式或來源：'+Object.entries(s.issues).map(([k,n])=>safeCode(k)+' '+numeric(n)).join('、')+'。');
 }
 let serial=0;
 for(const [lane,v] of Object.entries(r.lanes)){
  if(!v.union)continue;
  rows.push(label(lane)+'：'+Object.entries(side).map(([k,n])=>n+' '+ns(v.counts,k)).join('／')+'；多端一致 '+numeric(v.matchingAcrossObserved)+'、有衝突 '+numeric(v.conflicting)+'、只有一端可見 '+numeric(v.onlyOneObserved)+'。');
  const groups=new Map();
  for(const a of v.records||[]) {
   const observations=Object.entries(side).filter(([role])=>['one-variant','multiple-variants'].includes(a.observations?.[role]))
    .map(([role,zh])=>zh+(a.observations[role]==='multiple-variants'?'（多版本）':'')).join('、');
   const state=({'conflicting-observed':'內容不同','matched-observed':'已觀察來源內容一致','only-one-observed':'僅一端可見'})[a.status]||'待核對';
   // Clean matches are counted above; every visible exception has its own alias.
   if(a.status==='matched-observed'&&!a.isHeld)continue;
   const alias=/^L[0-9]{2}-[0-9]{3,4}$/.test(a.alias)?a.alias:'P'+(++serial);
   const gk=state+(a.isHeld?'／保留不合併':'')+(observations?'／'+observations:'');
   if(!groups.has(gk))groups.set(gk,[]);
   groups.get(gk).push(alias);
  }
  for(const [group,aliases] of groups)rows.push(label(lane)+'｜'+group+'：'+aliases.join('、'));
  if(v.aliasesOmitted)rows.push(label(lane)+'｜另 '+numeric(v.aliasesOmitted)+' 筆已計入上方總數，超出逐筆顯示限額。');
 }
 rows.push('作答、錯題與筆記比對未涵蓋的內容仍保留；一般待同步標記不等於 TOPIK 或每日必背的逐筆回執。');
 return rows;
}
g.BanaAuditTopik=Object.freeze({audit});
})(globalThis);
