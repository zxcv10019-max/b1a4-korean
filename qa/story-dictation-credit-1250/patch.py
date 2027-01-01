from pathlib import Path
import sys
def once(s,a,b):
 assert s.count(a)==1,(a[:130],s.count(a))
 return s.replace(a,b,1)
def patch(s):
 # Existing native word stores: only merge one proven correct direction.
 s=once(s,"window.banaCourseP1Topik=Object.freeze({",'''// BANA_STORY_DICTATION_CREDIT_1250
window.banaCourseP1Topik=Object.freeze({
  creditStoryRecall1250(id,day,ko,zh,mode){
    if(!['zh','ko'].includes(mode)||!tpTodaySyncAuthority(id)||!tpAutoEligible(id)||!window.Bana2027UI?.ready?.()||!window.Bana2027Season.current(day))return false;
    const d=muse17Store.wordDays?.[day],rows=window.Bana2027UI.cards('topik',day),pool=muse17WordPool(day);
    if(!d||rows?.length!==30||d.keys?.length!==30)return false;
    const key=(a,b)=>JSON.stringify([String(a).normalize('NFC').trim(),String(b).normalize('NFC').trim()]);
    const actual=d.keys.map(k=>key(k,pool.get(k)?.zh||'')).sort(),expected=rows.map(([a,b])=>key(a,b)).sort();
    if(JSON.stringify(actual)!==JSON.stringify(expected)||!expected.includes(key(ko,zh)))return false;
    const kind=mode==='zh'?'recognition':'dictation',next=structuredClone(d);
    muse17WordState(next);
    if(next.passesByMode[kind].includes(ko))return true;
    next.passesByMode[kind].push(ko);
    if(!next.passed.includes(ko))next.passed.push(ko);
    muse17Store.wordDays[day]=next;
    if(!muse17Write()){muse17Store.wordDays[day]=d;return false;}
    try{tpAutoQueue(100);tpWhQueue(100);}catch{}
    return true;
  },''')
 s=once(s,"  window.banaDailyWords = {",'''  window.banaDailyWords = {
    creditStoryRecall1250(id,day,ko,zh,mode){
      if(!['zh','ko'].includes(mode)||bwpUid()!==id||!bwpAllowed(id)||!window.Bana2027UI?.ready?.()||!window.Bana2027Season.current(day))return false;
      const d=window.Bana2027Season.iso(day),data=load(),row=data.days?.[d],rows=window.Bana2027UI.cards('daily',day);
      if(!row||rows?.length!==30||row.ids?.length!==30)return false;
      const key=(a,b)=>JSON.stringify([String(a).normalize('NFC').trim(),String(b).normalize('NFC').trim()]);
      const actual=row.ids.map(k=>key(k,details(row,k)[1])).sort(),expected=rows.map(([a,b])=>key(a,b)).sort();
      if(JSON.stringify(actual)!==JSON.stringify(expected)||!expected.includes(key(ko,zh)))return false;
      const field=mode==='zh'?'recognition':'passed',next=structuredClone(data),r=next.days[d];
      if(r[field]?.includes(ko))return true;
      r[field]=[...new Set([...(r[field]||[]),ko])];
      if(field==='passed')r.queues=(r.queues||[]).map(q=>q.filter(k=>k!==ko));
      const slot=bwpSlot();
      if(!bwpRemember(slot,next)){bwpCache.set(slot,data);return false;}
      bwpSynced=false;try{bwpQueue(100);}catch{}
      return true;
    },''')
 s=once(s," function storyContextReading1244(b,v,story,targets,onFinish=null){",'''// Only exact current-account, actually correct, original D1 word recalls
// count towards the corresponding native dictation; no guessed legacy passes.
function creditStoryRecall1250(v,answer){
 if(v.demo||view!==v||v.stage!=='study'||v.job?.phase!=='D1'||!storyContextOwner1240(v))return false;
 const b=find(load(v.id),v.job.batch.id),mode=answer?.mode,source=v.source;
 if(!b||!['daily','topik'].includes(source)||b.source!==source||!b.id.startsWith(b.first+':'+source+':locked:')||!root.Bana2027Season.current(b.first)||!['zh','ko'].includes(mode)||b.complete?.D1)return false;
 const w=b.targets.find(w=>w.ko===answer.ko&&w.zh===answer.zh);if(!w)return false;
 const receipt='story-dictation1250:'+w.id+'|'+mode,actions={...(v.modeActions||{}),[receipt]:true};
 if(Object.keys(actions).length>32||!remember(v,'practice',actions))return false;
 v.modeActions=actions;
 const api=source==='daily'?root.banaDailyWords:root.banaCourseP1Topik;
 return api?.creditStoryRecall1250?.(owner(),b.first,w.ko,w.zh,mode)===true;
}
let reconcilingRecall1250=false;
function reconcileStoryRecall1250(source,day){
 const id=owner(),d=root.Bana2027Season.day(day);
 if(reconcilingRecall1250||!storyContextOwner1240({id})||!root.Bana2027Season.current(d)||!['daily','topik'].includes(source))return false;
 const api=source==='daily'?root.banaDailyWords:root.banaCourseP1Topik;
 if(!api?.creditStoryRecall1250)return false;
 reconcilingRecall1250=true;let any=false;
 try{for(const b of load(id).batches[d]?.[source]||[]){
   if(b.source!==source||!b.id.startsWith(d+':'+source+':locked:'))continue;
   for(const w of b.targets)for(const mode of ['zh','ko'])
    if(b.answered?.D1?.practice?.['story-dictation1250:'+w.id+'|'+mode]===true)
      any=api.creditStoryRecall1250(id,d,w.ko,w.zh,mode)||any;
  }}finally{reconcilingRecall1250=false;}
 return any;
}
 function storyContextReading1244(b,v,story,targets,onFinish=null){''')
 s=once(s,"onMiss:miss=>recordStoryMiss1249(v,miss),stop:","onMiss:miss=>recordStoryMiss1249(v,miss),onCorrect:answer=>creditStoryRecall1250(v,answer),stop:")
 s=once(s,"onFinish=null,onMiss=null}={}){","onFinish=null,onMiss=null,onCorrect=null}={}){")
 s=once(s,"return {kind:'word',term,zh,mode:w?.track","return {kind:'word',term,ko,zh,mode:w?.track")
 s=once(s,"if(correct){mark(true);return;}\n    const answer=isWord?","if(correct){try{onCorrect?.({mode:item.mode,ko:item.ko,zh:item.zh});}catch{}mark(true);return;}\n    const answer=isWord?")
 # Re-apply only explicit positive receipts if a previous native save was unavailable.
 s=once(s,"storyStats:storyStats1230,watchStoryWord:watchStoryWord1248,mount","storyStats:storyStats1230,watchStoryWord:watchStoryWord1248,reconcileRecall:reconcileStoryRecall1250,mount")
 s=once(s,"  const d=muse17Store.wordDays?.[day];\n  if(startQuiz&&d)","  window.BanaIntegratedStories?.reconcileRecall?.('topik',day);\n  const d=muse17Store.wordDays?.[day];\n  if(startQuiz&&d)")
 s=once(s,"    return [data,data.days[day]];\n  }\n  // BANA_DAILY_WORD_WEEKLY_START","    if(make&&window.BanaIntegratedStories?.reconcileRecall?.('daily',day)){const next=load();return [next,next.days[day]];}\n    return [data,data.days[day]];\n  }\n  // BANA_DAILY_WORD_WEEKLY_START")
 return s
for p in sys.argv[1:]:
 p=Path(p);p.write_text(patch(p.read_text()))
