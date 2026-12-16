from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
if 'BANA_DAILY_15_WEEKLY_PRIORITY_V1' in s: raise SystemExit
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
rep("""const dailyMustCheck15Field='_banaDailyMustCheck15V1';""","""const dailyMustCheck15Field='_banaDailyMustCheck15V1';
const dailyMustCheckMissesField='_banaDailyMustCheckMissesV1';""")
rep("""  const progress={...packet},check={};
  if(!packet.days||typeof packet.days!=='object')return [progress,check];""","""  const progress={...packet},check={},archive={};
  if(!packet.days||typeof packet.days!=='object')return [progress,check,archive];""")
rep("""      const {check15,check45,...rest}=row||{};
      if(check15||check45){""","""      const {check15,check45,check15Mistakes,...rest}=row||{};
      if(Array.isArray(check15Mistakes)&&check15Mistakes.length)(archive[day]||=[]).push({ids:rest.ids,check15Mistakes});
      if(check15||check45){""")
rep("""  return [progress,check];
}
function bwpCloudCheckAttach(progress,check){
  if(!progress.days||!check||typeof check!=='object')return progress;""","""  return [progress,check,archive];
}
function bwpCloudCheckAttach(progress,check,archive){
  if(!progress?.days)return progress;""")
rep("""    if(!Array.isArray(rows)||!Array.isArray(check[day]))continue;
    for(const row of rows){
      if(!Array.isArray(row?.ids))continue;
      const matched=check[day].find(x=>Array.isArray(x?.ids)&&x.ids.length===row.ids.length&&x.ids.every((w,i)=>w===row.ids[i]));""","""    if(!Array.isArray(rows))continue;
    for(const row of rows){
      if(!Array.isArray(row?.ids))continue;
      const same=x=>Array.isArray(x?.ids)&&x.ids.length===row.ids.length&&x.ids.every((w,i)=>w===row.ids[i]);
      const matched=Array.isArray(check?.[day])?check[day].find(same):null;
      const saved=Array.isArray(archive?.[day])?archive[day].find(same):null;
      if(Array.isArray(saved?.check15Mistakes))row.check15Mistakes=saved.check15Mistakes;""")
rep("""doc?.[dailyMustCheck15Field],doc?.[dailyMustBubbleField]]""","""doc?.[dailyMustCheck15Field],doc?.[dailyMustBubbleField],doc?.[dailyMustCheckMissesField]]""")
rep("""      const [prev,prevCheck,prevBubble]=await Promise.all([topikReviewUnpack(raw),topikReviewUnpack(checkRaw),topikReviewUnpack(doc?.[dailyMustBubbleField])]);""","""      const [prev,prevCheck,prevBubble,prevArchive]=await Promise.all([topikReviewUnpack(raw),topikReviewUnpack(checkRaw),topikReviewUnpack(doc?.[dailyMustBubbleField]),topikReviewUnpack(doc?.[dailyMustCheckMissesField])]);""")
rep("""...bwpCloudCheckAttach(prev,prevCheck),bubbleDays:prevBubble""","""...bwpCloudCheckAttach(prev,prevCheck,prevArchive),bubbleDays:prevBubble""")
rep("""      const [progress,check]=bwpCloudCheckSplit(ordinary),write={};""","""      const [progress,check,archive]=bwpCloudCheckSplit(ordinary),write={};
      if(JSON.stringify(prevArchive)!==JSON.stringify(archive)){
        write[dailyMustCheckMissesField]=await topikReviewPack(archive);
        if(write[dailyMustCheckMissesField].length>96000)throw Error('limit');
      }""")
rep("""  function bwpCleanRow(r){""","""  // BANA_DAILY_15_WEEKLY_PRIORITY_V1
  function bwpCheck15MistakesFor(row){
    if(!Array.isArray(row?.ids))return [];
    const run=bwpCheckRun(row.check15,row.ids,bwpShortSize);
    const actualWrong=(run?.answers||[]).filter(a=>a[1]===false).map(a=>a[0]);
    return bwpUnique([...bwpList(row.check15Mistakes),...actualWrong].filter(w=>row.ids.includes(w))).sort();
  }
  function bwpCleanRow(r){""")
rep("""    const check15=bwpCheckRun(r.check15,ids,bwpShortSize),check45=bwpCheckCycle(r.check45);""","""    const check15=bwpCheckRun(r.check15,ids,bwpShortSize),check45=bwpCheckCycle(r.check45);
    const check15Mistakes=bwpCheck15MistakesFor({...r,ids,check15});""")
rep("""      ...(check15?{check15}:{}),...(check45?{check45}:{}),at:Number.isSafeInteger(r.at)""","""      ...(check15?{check15}:{}),...(check45?{check45}:{}),...(check15Mistakes.length?{check15Mistakes}:{}),at:Number.isSafeInteger(r.at)""")
rep("""      check15:bwpCheckMerge(a.check15,b.check15),check45:bwpCheckMergeCycle(a.check45,b.check45)});""","""      check15:bwpCheckMerge(a.check15,b.check15),check45:bwpCheckMergeCycle(a.check45,b.check45),
      check15Mistakes:[...bwpCheck15MistakesFor(a),...bwpCheck15MistakesFor(b)]});""")
rep("""    else now.row.check15=run;
    save(data);draw(true);""","""    else {
      const archive=bwpCheck15MistakesFor(now.row);
      if(archive.length)now.row.check15Mistakes=archive;
      now.row.check15=run;
    }
    save(data);draw(true);""")
rep("""      if(!correct&&!context.row.missed.includes(word))context.row.missed.push(word);""","""      if(!correct){
        context.row.check15Mistakes=bwpCheck15MistakesFor(context.row);
        if(!context.row.missed.includes(word))context.row.missed.push(word);
      }""")
rep("""      if(context.waiting!=null)stage.append(els('p','bwp-hint','下一回：已累積 '+context.waiting+'/3 天。'));""","""      if(kind==='check15'){
        const past=bwpCheck15MistakesFor(context.row);
        if(past.length){
          const log=els('details','bwp-check-history');log.dataset.bwpCheckHistory='1';
          log.append(els('summary','','這天累計錯字・'+past.length+' 個（含重抽，列入週考優先）'));
          const words=els('ul','bwp-list');
          for(const word of past)words.append(els('li','bwp-word',word+'｜'+(meanings.get(word)||details(context.row,word)[1])));
          log.append(words);stage.append(log);
        }
      }
      if(context.waiting!=null)stage.append(els('p','bwp-hint','下一回：已累積 '+context.waiting+'/3 天。'));""")
rep("""      const seen=new Set([...(item.passed||[]),...(item.missed||[])]),weak=new Set(item.missed||[]);
      for(const ko of seen){
        const row=byWord.get(ko)||item.custom?.[ko]||cached.get(ko);
        if(row)out.push({ko:row[0],zh:row[1],day:stamp,weak:weak.has(ko)});
      }""","""      for(const variant of [item,...bwpList(data.dailyMustAlternates?.[day])]){
        const missed15=new Set(bwpCheck15MistakesFor(variant));
        const seen=new Set([...bwpList(variant.passed),...bwpList(variant.missed),...missed15]);
        const weak=new Set(bwpList(variant.missed));
        for(const ko of seen){
          const row=variant.custom?.[ko]||byWord.get(ko)||cached.get(ko);
          if(row)out.push({ko:row[0],zh:row[1],day:stamp,weak:weak.has(ko)||missed15.has(ko),daily15Miss:missed15.has(ko)});
        }
      }""")
rep("""    const current=r.day>=anchor-6,weak=r.weak===true;
    if(!found)rows.set(k,{pair,day:r.day,current,weak});""","""    const current=r.day>=anchor-6,weak=r.weak===true;
    const recentMiss=source==='daily'&&r.daily15Miss===true?(current?2:1):0;
    if(!found)rows.set(k,{pair,day:r.day,current,weak,recentMiss});""")
rep("""      found.current||=current;found.weak||=weak;""","""      found.current||=current;found.weak||=weak;found.recentMiss=Math.max(found.recentMiss,recentMiss);""")
rep(""".sort((a,b)=>Number(b.current)-Number(a.current)||Number(b.weak)-Number(a.weak)||Number(tested.has(norm(a.pair[0])))-Number(tested.has(norm(b.pair[0]))))""",""".sort((a,b)=>b.recentMiss-a.recentMiss||Number(b.current)-Number(a.current)||Number(b.weak)-Number(a.weak)||Number(tested.has(norm(a.pair[0])))-Number(tested.has(norm(b.pair[0]))))""")
rep("""    res.append(node('p','優先用這一週練過的字和錯字；不足時補以前練過的字，不混用另一個詞庫。'));""","""    res.append(node('p',view.kind==='daily'?'優先抽每日 15 字抽考答錯的字，再補本週和以前背過的每日必背；不混用 TOPIK。':'優先用這一週練過的字和錯字；不足時補以前練過的字，不混用另一個詞庫。'));""")
rep("      for (const oldDay of Object.keys(data.days)) if (oldDay < date(-6) && data.days[oldDay].passed?.length===limit) delete data.days[oldDay].custom;",
"""      for(const oldDay of Object.keys(data.days)){
        const old=data.days[oldDay];
        if(oldDay>=date(-6)||old.passed?.length!==limit||!old.custom)continue;
        const keep=new Set([...bwpCheck15MistakesFor(old),...bwpList(old.missed)]);
        old.custom=Object.fromEntries(Object.entries(old.custom).filter(([word])=>keep.has(word)));
        if(!Object.keys(old.custom).length)delete old.custom;
      }""")
p.write_text(s)
