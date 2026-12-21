from pathlib import Path
root=Path(__file__).parent
def patch(s):
 def put(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:120],s.count(a))
  s=s.replace(a,b)
 # The sole vocabulary comparison in both new-deck pickers is backed by the
 # same evidence. It is built in memory, scoped to current authenticated data.
 put("function banaDistinctDailyDate(day){",'<script-sentinel>\nfunction banaDistinctDailyDate(day){')
 s=s.replace('<script-sentinel>',(root/'cross.js').read_text())
 put("window.banaTopikVerifiedOldWords=tpWhVerifiedOldWords;", """window.banaTopikVerifiedOldWords=tpWhVerifiedOldWords;
window.banaTopikMasteredSenses=iso=>{
 const day=Date.parse(iso+'T00:00:00Z')/86400000;
 if(!Number.isSafeInteger(day)||day<=0)return [];
 const uid=tpWordsAccount().uid;
 const blocked=tpWhBlocked(), ready=uid&&tpWordsBound(uid,day);
 const cloud=ready?[...tpWhCloudRows,...(tpWordsVerified?.uid===uid&&tpWordsVerified.today===day?tpWordsVerified.history:[])]:[];
 const recorded=[...tpWhLocal(day),...tpWhTodayRecords(day),...cloud];
 // Older local results can help when the stored translation was saved with the word.
 for(const [key,row] of Object.entries(muse17Store.wordDays||{})){
   const d=Number(key);if(!Number.isSafeInteger(d)||d>day||blocked(d)||!Array.isArray(row?.topikSyncRowsV1))continue;
   const keys=new Set(row.keys||[]);
   recorded.push({day:d,rows:row.topikSyncRowsV1.filter(p=>Array.isArray(p)&&keys.has(p[0])),
     recognition:row.passesByMode?.recognition??row.passed,dictation:row.passesByMode?.dictation});
 }
 return window.BanaCrossVocabulary.gather(recorded.filter(r=>!blocked(r.day)),day,true);
};
window.banaTopikCrossReady=iso=>{
 const day=Date.parse(iso+'T00:00:00Z')/86400000,auth=tpWordsAccount();
 return auth.resolved&&(!auth.uid||Boolean(tpWordsBound(auth.uid,day)&&tpWordsVerified?.uid===auth.uid&&tpWordsVerified.today===day));
};
window.banaTopikCrossPrepare=iso=>{
 const day=Date.parse(iso+'T00:00:00Z')/86400000;
 if(window.banaTopikCrossReady(iso))return Promise.resolve(true);
 if(day!==muse17Day())return Promise.reject(Error('date'));
 return tpWordsPull().then(()=>window.banaTopikCrossReady(iso));
};
window.banaUnifiedVocab=iso=>window.BanaCrossVocabulary.make([
 ...(window.banaDailyWords?.masteredSenses?.(iso)||[]),...window.banaTopikMasteredSenses(iso)]);
window.banaTopikAssignedSenses=iso=>{
 const day=Date.parse(iso+'T00:00:00Z')/86400000;
 if(!Number.isSafeInteger(day)||day<=0)return [];
 const row=muse17Store.wordDays?.[day];
 const pool=muse17WordPool(day);
 const stored=new Map((row?.topikSyncRowsV1||[]).filter(x=>Array.isArray(x)));
 const local=(row?.keys||[]).map(ko=>({ko,zh:stored.get(ko)||pool.get(ko)?.zh||''}));
 const auth=tpWordsAccount();
 if(tpWordsVerified?.uid!==auth.uid||tpWordsVerified?.today!==day)return local;
 return local.concat((tpWordsVerified?.winner?.rows||[]).map(([ko,zh])=>({ko,zh})));
};""")
 put("    storyRows(day){\n      if(!bwpValidDay(day))return [];", """    masteredSenses(day){
      if(!bwpValidDay(day))return [];
      const data=load(),out=[];
      const add=(row,stockOnly=false)=>{
        if(!Array.isArray(row?.ids))return;
        const eligible=new Set(row.ids);
        for(const ko of new Set([...bwpList(row.passed),...bwpList(row.recognition)])){
          if(!eligible.has(ko))continue;
          const zh=(stockOnly?byWord.get(ko):(row.custom?.[ko]||byWord.get(ko)))?.[1];
          if(zh)out.push({ko,zh});
        }
      };
      for(const d of new Set([...Object.keys(data.days||{}),...Object.keys(data.dailyMustAlternates||{})])){
        if(!bwpValidDay(d)||d>day)continue;
        add(data.days?.[d]);for(const x of (Array.isArray(data.dailyMustAlternates?.[d])?data.dailyMustAlternates[d]:[]))add(x);
      }
      for(const [d,raw] of Object.entries(data.bubbleDays||{}))if(bwpValidDay(d)&&d<=day)add(bubbleClean(raw),true);
      return out;
    },
    dailyAssignedSenses(day){
      if(!bwpValidDay(day))return [];
      const d=load(),row=d.days?.[day],bubble=bubbleClean(d.bubbleDays?.[day]);
      return [...(row?.ids||[]).map(ko=>({ko,zh:details(row,ko)[1]})),
        ...(bubble?.ids||[]).map(ko=>({ko,zh:byWord.get(ko)?.[1]}))];
    },
    storyRows(day){
      if(!bwpValidDay(day))return [];""")
 # Protect a saved list whether or not there are already answers; never change the old cloud list.
 put("  const keepAssigned=old?.keys?.length&&(held||model.localAnswered(old));","  const keepAssigned=Boolean(old?.keys?.length);")
 a=s.index("    const reserve=iso>='2026-12-15'?")
 b=s.index("    if(result.kind==='receive'){",a)
 s=s[:a]+"""    const vocabulary=window.banaUnifiedVocab(iso);
    const dailyToday=window.BanaCrossVocabulary.make(window.banaDailyWords?.dailyAssignedSenses?.(iso)||[]);
    const learned=[...pool].filter(([ko,w])=>vocabulary.has(ko,w.zh)).map(([ko])=>ko);
    const reserve=[...pool].filter(([ko,w])=>dailyToday.has(ko,w.zh)).map(([ko])=>ko);
    const remote=verified?.winner||null;
    for(const [ko,zh] of remote?.rows||[])if(!pool.has(ko))pool.set(ko,{ko,zh,bank:'今日同步清單'});
    const own=null; // saved local assignments returned above; remote assignments remain unchanged.
    const result=remote?{kind:'receive',record:remote}:model.select({old,own,remote,pool:[...pool.keys()],learned,reserved:reserve,held,api});
"""+s[b:]
 put("      const fixed = new Set([...(bubbleClean(data.bubbleDays?.[day])?.ids||[]),...bwpOtherTopikKeys(day),...bwpAlreadyMastered(data,day)].map(bwpDailyDistinctKey));", """      const shared=window.banaUnifiedVocab(day), other=window.BanaCrossVocabulary.make(window.banaTopikAssignedSenses(day));
      const meaning=w=>(pool.textbook.get(w)||pool.everyday.get(w)||byWord.get(w)||pool.get(w))?.[1]||'';
      const blocked=w=>shared.has(w,meaning(w))||other.has(w,meaning(w));
      const fixed = new Set([...(bubbleClean(data.bubbleDays?.[day])?.ids||[])].map(bwpDailyDistinctKey));""")
 put("filter(w => pool.has(w)&&!fixed.has(bwpDailyDistinctKey(w))).slice(0, maxRedo)","filter(w => pool.has(w)&&!fixed.has(bwpDailyDistinctKey(w))&&!blocked(w)).slice(0, maxRedo)")
 put("      const allowed = word => !separate.has(bwpDailyDistinctKey(word));","      const allowed = word => !separate.has(bwpDailyDistinctKey(word))&&!blocked(word);")
 # Never create a Daily draft from incomplete signed-in cross-list evidence.
 put("  function model(make = false) {\n    const data=load(),day=bwpLessonDay();\n    if(make&&!data.days[day]){",
 """  let bwpCrossPending=null,bwpCrossError='';
  function bwpCompareFresh(day,again=false){
    if(window.banaTopikCrossReady?.(day))return true;
    if(again)bwpCrossError='';
    if(!bwpCrossPending&&!bwpCrossError){
      const task=Promise.resolve().then(()=>window.banaTopikCrossPrepare?.(day)).then(ok=>{if(!ok)throw Error('not-ready');})
        .catch(()=>{bwpCrossError='還沒核對 TOPIK 紀錄，暫不派新字，原本的紀錄不受影響。';})
        .finally(()=>{if(bwpCrossPending===task)bwpCrossPending=null;draw();});
      bwpCrossPending=task;
    }
    return false;
  }
  for(const event of ['bana-topik-cloud-auth','online'])
     window.addEventListener(event,()=>{bwpCrossError='';draw();});
  function model(make = false) {
    const data=load(),day=bwpLessonDay();
    if(make&&!data.days[day]&&!bwpCompareFresh(day))return [data,null];
    if(make&&!data.days[day]){""")
 put("  function currentView() {\n    const [, item] = model(true);",
     "  function currentView() {\n    const [, item] = model(true);\n    if(!item)return;")
 put("    const [, item] = model(true);\n    view = item.started[item.group] ? 'quiz' : 'study';",
     "    const [, item] = model(true);\n    if(!item){if(!stayMini)goPage(pageId);draw(true);return;}\n    view = item.started[item.group] ? 'quiz' : 'study';")
 put("  function restore() {\n    const [, item] = model(true);",
     "  function restore() {\n    const [, item] = model(true);\n    if(!item)return null;")
 put("    const item = restore(), done = isComplete(item);", """    const item=restore();
    if(!item){
      const waiting=els('section','bwp-result');
      waiting.append(els('p','',bwpCrossError||'正在核對每日與 TOPIK 的練習紀錄，不會先派新字。'));
      if(bwpCrossError)waiting.append(button('再確認一次',()=>{bwpCompareFresh(bwpLessonDay(),true);draw();},'bwp-review'));
      host.replaceChildren(waiting);return;
    }
    const done=isComplete(item);""")
 put("      const listPriorPractice=new Set(bwpPriorPracticed(load(),bwpLessonDay()).map(bwpDailyDistinctKey));",
     "      const listPriorPractice=new Set(bwpPriorPracticed(load(),bwpLessonDay()).map(bwpDailyDistinctKey));\n      const listTopik=window.BanaCrossVocabulary.make(window.banaTopikMasteredSenses(bwpLessonDay()));")
 put("        if (item.redo.includes(word)) row.append(els('span', 'bwp-redo', '再遇一次'));",
     "        if(listTopik.has(ko,zh))row.append(els('span','bwp-redo','TOPIK 已通過・回訪'));\n        else if (item.redo.includes(word)) row.append(els('span', 'bwp-redo', '再遇一次'));")
 return s
if __name__=='__main__':
 import sys
 Path(sys.argv[2]).write_text(patch(Path(sys.argv[1]).read_text()))
