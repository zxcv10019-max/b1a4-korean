from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
if 'BANA_DAILY_REVIEW_60_150_V1' in s: raise SystemExit
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
rep("const dailyMustCheckMissesField='_banaDailyMustCheckMissesV1';","""const dailyMustCheckMissesField='_banaDailyMustCheckMissesV1';
const dailyMustCheck60Field='_banaDailyMustCheck60V1';""")
rep("const progress={...packet},check={},archive={};","const progress={...packet},check={},archive={},cycle60={};")
rep("if(!packet.days||typeof packet.days!=='object')return [progress,check,archive];","if(!packet.days||typeof packet.days!=='object')return [progress,check,archive,cycle60];")
rep("      const {check15,check45,check15Mistakes,...rest}=row||{};","""      const {check15,check45,check60,check15Mistakes,...rest}=row||{};
      if(check60)(cycle60[day]||=[]).push({ids:rest.ids,check60});""")
rep("  return [progress,check,archive];\n}\nfunction bwpCloudCheckAttach(progress,check,archive){","  return [progress,check,archive,cycle60];\n}\nfunction bwpCloudCheckAttach(progress,check,archive,cycle60){")
rep("""      if(Array.isArray(saved?.check15Mistakes))row.check15Mistakes=saved.check15Mistakes;""","""      if(Array.isArray(saved?.check15Mistakes))row.check15Mistakes=saved.check15Mistakes;
      const expanded=Array.isArray(cycle60?.[day])?cycle60[day].find(same):null;
      if(expanded?.check60)row.check60=expanded.check60;""")
rep("doc?.[dailyMustBubbleField],doc?.[dailyMustCheckMissesField]]","doc?.[dailyMustBubbleField],doc?.[dailyMustCheckMissesField],doc?.[dailyMustCheck60Field]]")
rep("const [prev,prevCheck,prevBubble,prevArchive]=await", "const [prev,prevCheck,prevBubble,prevArchive,prev60]=await")
rep("topikReviewUnpack(doc?.[dailyMustCheckMissesField])]);","topikReviewUnpack(doc?.[dailyMustCheckMissesField]),topikReviewUnpack(doc?.[dailyMustCheck60Field])]);")
rep("bwpCloudCheckAttach(prev,prevCheck,prevArchive)","bwpCloudCheckAttach(prev,prevCheck,prevArchive,prev60)")
rep("""      const [progress,check,archive]=bwpCloudCheckSplit(ordinary),write={};""","""      const [progress,check,archive,cycle60]=bwpCloudCheckSplit(ordinary),write={};
      if(JSON.stringify(prev60)!==JSON.stringify(cycle60)){
        write[dailyMustCheck60Field]=await topikReviewPack(cycle60);
        if(write[dailyMustCheck60Field].length>96000)throw Error('limit');
      }""")
rep("""const topikWeeklyDictationField='_banaWeeklyDictationV1';""","""const topikWeeklyDictationField='_banaWeeklyDictationV1';
const topikWeekly150Field='_banaWeeklyDaily150V1';""")
rep("""      const before=await topikReviewUnpack(snap.data()?.[topikWeeklyDictationField]);
      const next=merge(before);
      if(JSON.stringify(before)!==JSON.stringify(next)){
        const value=await topikReviewPack(next);
        if(value.length>240000)throw Error('limit');
        if(!authorized())throw Error('auth');
        tx.set(ref,{[topikWeeklyDictationField]:value},{merge:true});
      }""","""      const doc=snap.data(),[before,large]=await Promise.all([topikReviewUnpack(doc?.[topikWeeklyDictationField]),topikReviewUnpack(doc?.[topikWeekly150Field])]);
      const next=merge({...before,...large}),write={};
      const packets={[topikWeeklyDictationField]:{},[topikWeekly150Field]:{}};
      for(const [id,row] of Object.entries(next))packets[row.kind==='daily'&&row.rows.length===150?topikWeekly150Field:topikWeeklyDictationField][id]=row;
      for(const [field,old] of [[topikWeeklyDictationField,before],[topikWeekly150Field,large]]){
        if(JSON.stringify(old)===JSON.stringify(packets[field]))continue;
        const value=await topikReviewPack(packets[field]);
        if(value.length>240000)throw Error('limit');
        write[field]=value;
      }
      if(!authorized())throw Error('auth');
      if(Object.keys(write).length)tx.set(ref,write,{merge:true});""")
rep("  const bwpShortSize=15,bwpCycleSize=45,bwpRetryAbove=5,bwpCycleStart='2026-12-13';","""  // BANA_DAILY_REVIEW_60_150_V1
  const bwpShortSize=15,bwpCycleSize=60,bwpLegacyCycleSize=45,bwpRetryAbove=5,bwpCycleStart='2026-12-13';""")
rep("""    const check15=bwpCheckRun(r.check15,ids,bwpShortSize),check45=bwpCheckCycle(r.check45);""","""    const check15=bwpCheckRun(r.check15,ids,bwpShortSize),check45=bwpCheckCycle(r.check45,undefined,bwpLegacyCycleSize),check60=bwpCheckCycle(r.check60,undefined,bwpCycleSize);""")
rep("""...(check45?{check45}:{}),...(check15Mistakes.length""","""...(check45?{check45}:{}),...(check60?{check60}:{}),...(check15Mistakes.length""")
rep("""      check15:bwpCheckMerge(a.check15,b.check15),check45:bwpCheckMergeCycle(a.check45,b.check45),""","""      check15:bwpCheckMerge(a.check15,b.check15),check45:bwpCheckMergeCycle(a.check45,b.check45),check60:bwpCheckMergeCycle(a.check60,b.check60),""")
rep("  function bwpCheckCycle(raw,day){","  function bwpCheckCycle(raw,day,size=bwpCycleSize){")
rep("    if(rows.length<bwpCycleSize)return null;\n    const run=bwpCheckRun(raw.run,[...keys],bwpCycleSize);","    if(rows.length<size)return null;\n    const run=bwpCheckRun(raw.run,[...keys],size);")
rep("""  function bwpCyclePlan(data){""","""  function bwpStoredCycle(item,day){
    return bwpCheckCycle(item?.check60,day,bwpCycleSize)||bwpCheckCycle(item?.check45,day,bwpLegacyCycleSize);
  }
  function bwpCyclePlan(data){""")
rep("""    const endpoint=studied.findLast(d=>!!bwpCheckCycle(data.days[d].check45,d));
    const last=endpoint&&bwpCheckCycle(data.days[endpoint].check45,endpoint);""","""    const endpoint=studied.findLast(d=>!!bwpStoredCycle(data.days[d],d));
    const last=endpoint&&bwpStoredCycle(data.days[endpoint],endpoint);""")
rep("""    const cached=poolFor(null),snap=new Map(),meanings=new Set(),weak=new Set();
    for(const day of days){
      const row=data.days[day];
      for(const ko of row.ids){
        const card=byWord.get(ko)||row.custom?.[ko]||cached.get(ko);
        if(!card)continue;
        if(!snap.has(ko)&&!meanings.has(card[1])){snap.set(ko,[ko,card[1]]);meanings.add(card[1]);}
        if(row.missed.includes(ko))weak.add(ko);
      }
    }
    return {rows:[...snap.values()],weak:[...weak]};""","""    const cached=poolFor(null),snap=new Map(),meanings=new Set(),weak=new Set(),daily15=new Set(),found=[];
    for(const day of days){
      const row=data.days[day];
      for(const ko of bwpCheck15MistakesFor(row))daily15.add(ko);
      for(const ko of bwpList(row.missed))weak.add(ko);
      for(const ko of row.ids){
        const card=row.custom?.[ko]||byWord.get(ko)||cached.get(ko);
        if(card)found.push([ko,card[1]]);
      }
    }
    found.sort((a,b)=>Number(daily15.has(b[0]))-Number(daily15.has(a[0])));
    for(const [ko,zh] of found)if(!snap.has(ko)&&!meanings.has(zh)){snap.set(ko,[ko,zh]);meanings.add(zh);}
    return {rows:[...snap.values()],weak:[...weak],daily15:[...daily15]};""")
rep("""  function bwpCheckSample(keys,day,size,old,weak=[]){""","""  function bwpCheckSample(keys,day,size,old,weak=[],must=[]){""")
rep("""    if(!old)order.sort((a,b)=>Number(weakSet.has(b))-Number(weakSet.has(a)));
    if(old&&order.length>size&&order.slice(0,size).every(w=>old.ids.includes(w))){
      [order[size-1],order[size]]=[order[size],order[size-1]];
    }""","""    const mustSet=new Set(must),rank=w=>(mustSet.has(w)?2:0)+(!old&&weakSet.has(w)?1:0);
    order.sort((a,b)=>rank(b)-rank(a));
    if(old&&order.length>size&&order.slice(0,size).every(w=>old.ids.includes(w))&&rank(order[size-1])===rank(order[size])){
      [order[size-1],order[size]]=[order[size],order[size-1]];
    }""")
rep("""    const cycle=(next.days&&size>=bwpCycleSize||run&&!bwpCheckPassed(run))
      ?{state:'due',label:bwpCheckFinished(run)?'必做・待重抽':run?'必做・'+run.answers.length+'/45':'必做・待測驗'}
      :run&&bwpCheckPassed(run)?{state:'complete',label:'已通過 ✓'}
        :{state:'waiting',label:next.days?'可考單字未滿 45 個':(next.waiting??0)+'/3 天'};""","""    const count=run?.ids.length||bwpCycleSize;
    const cycle=(next.days&&size>=bwpCycleSize||run&&!bwpCheckPassed(run))
      ?{state:'due',count,label:bwpCheckFinished(run)?'必做・待重抽':run?'必做・'+run.answers.length+'/'+count:'必做・待測驗'}
      :run&&bwpCheckPassed(run)?{state:'complete',count:bwpCycleSize,label:'已通過 ✓'}
        :{state:'waiting',count:bwpCycleSize,label:next.days?'可考單字未滿 '+bwpCycleSize+' 個':(next.waiting??0)+'/3 天'};""")
rep("const first=button('三天 45 字抽考',","const first=button('三天 '+cycle.count+' 字抽考',")
rep("""      const stored=bwpCycleActiveDay&&bwpCheckCycle(data.days[bwpCycleActiveDay]?.check45,bwpCycleActiveDay);""","""      const stored=bwpCycleActiveDay&&bwpStoredCycle(data.days[bwpCycleActiveDay],bwpCycleActiveDay);""")
rep("""      return {...plan,run,pool,size:bwpCycleSize,kind:view};""","""      return {...plan,run,pool,size:run?.ids.length||bwpCycleSize,kind:view};""")
rep("""    const weak=now.kind==='check45'&&!now.run?bwpCycleRows(data,now.days).weak:[];
    const run=bwpCheckSample(now.pool.map(x=>x[0]),now.day,now.size,now.run,weak);
    if(now.kind==='check45'){bwpCycleActiveDay=now.day;now.row.check45={days:now.days||now.cycle.days,rows:now.pool,run};}""","""    const priority=now.kind==='check45'?bwpCycleRows(data,now.days||now.cycle.days):{weak:[],daily15:[]};
    const run=bwpCheckSample(now.pool.map(x=>x[0]),now.day,now.size,now.run,priority.weak,priority.daily15);
    if(now.kind==='check45'){
      bwpCycleActiveDay=now.day;
      const field=now.size===bwpLegacyCycleSize?'check45':'check60';
      now.row[field]={days:now.days||now.cycle.days,rows:now.pool,run};
    }""")
rep("""    const name=kind==='check15'?'今日 15 字抽考':'三天 45 字抽考';""","""    const name=kind==='check15'?'今日 15 字抽考':'三天 '+size+' 字抽考';""")
rep("""    if(context.kind==='check45')context.row.check45={...context.cycle,run};""","""    if(context.kind==='check45')context.row[sizeField(context.size)]={...context.cycle,run};""".replace("sizeField(context.size)","context.size===bwpLegacyCycleSize?'check45':'check60'"))
rep("""    return button('每日必背週日默寫 · 100 字',""","""    return button('每日必背週日默寫 · 150 字',""")
rep("""const key='bana_weekly_dictation_v1',amount=100,dayMs=86400000;""","""const key='bana_weekly_dictation_v1',expandedKey='bana_weekly_daily150_v1',dayMs=86400000;
const amountFor=kind=>kind==='daily'?150:100;
const isExpanded=r=>r.kind==='daily'&&r.rows.length===150;""")
rep("""       !timestamp(r.started)||!Array.isArray(r.rows)||r.rows.length!==amount)continue;
    const rows=r.rows.map(cleanWord);""","""       !timestamp(r.started)||!Array.isArray(r.rows)||!(r.rows.length===100||r.kind==='daily'&&r.rows.length===150))continue;
    const rows=r.rows.map(cleanWord),amount=rows.length;""")
rep("""  try{const v=JSON.parse(localStorage.getItem(key)||'{}');return cleanMap(v?.[bucket(owner)]);}""","""  try{
    const v=JSON.parse(localStorage.getItem(key)||'{}'),large=JSON.parse(localStorage.getItem(expandedKey)||'{}');
    return cleanMap({...v?.[bucket(owner)],...large?.[bucket(owner)]});
  }""")
rep("""    const all=JSON.parse(localStorage.getItem(key)||'{}'),next=cleanMap(value);
    if(stable(all?.[bucket(owner)]||{})===stable(next))return true;
    localStorage.setItem(key,JSON.stringify({...(obj(all)?all:{}),[bucket(owner)]:next}));
    window.banaFlushLocalState?.();""","""    const next=cleanMap(value),old=mapOf(owner);
    if(stable(old)===stable(next))return true;
    for(const [storage,expanded] of [[key,false],[expandedKey,true]]){
      const all=JSON.parse(localStorage.getItem(storage)||'{}');
      const rows=Object.fromEntries(Object.entries(next).filter(([,r])=>isExpanded(r)===expanded));
      if(stable(all?.[bucket(owner)]||{})!==stable(rows))localStorage.setItem(storage,JSON.stringify({...(obj(all)?all:{}),[bucket(owner)]:rows}));
    }
    window.banaFlushLocalState?.();""")
rep("""    if(started)return {state:'due',anchor,answered:Object.keys(started.answers).length};
    if(anchor>=earliest&&getCount(anchor)>=amount)return {state:'due',anchor,answered:0};""","""    if(started)return {state:'due',anchor,answered:Object.keys(started.answers).length,amount:started.rows.length};
    if(anchor>=earliest&&getCount(anchor)>=amountFor(kind))return {state:'due',anchor,answered:0,amount:amountFor(kind)};""")
rep("""(task.answered?' '+task.answered+'/100':'')""","""(task.answered?' '+task.answered+'/'+task.amount:'')""")
rep("""  const r=current(view);
  const page=node('section',null,'bana-weekly-dictation');
  const heading=node('h3',kinds[view.kind]+'｜週日 100 字默寫');heading.tabIndex=-1;
  const note=node('p',date(view.sunday)+' 週日回合 · 100 字一次考，不分組');""","""  const r=current(view),amount=r?.rows.length||amountFor(view.kind);
  const page=node('section',null,'bana-weekly-dictation');
  const heading=node('h3',kinds[view.kind]+'｜週日 '+amount+' 字默寫');heading.tabIndex=-1;
  const note=node('p',date(view.sunday)+' 週日回合 · '+amount+' 字一次考，不分組');""")
rep("' 個可考單字；滿 100 個才開考。'","' 個可考單字；滿 '+amount+' 個才開考。'")
rep("btn('開始這回 100 字',","btn('開始這回 '+amount+' 字',")
rep("+(amount-bad.length)+'／100'","+(amount-bad.length)+'／'+amount")
rep("node('h4','100 字已作答')","node('h4',amount+' 字已作答')")
rep("+'／100 題 · 交卷後才顯示正解'","+'／'+amount+' 題 · 交卷後才顯示正解'")
rep("    const second=dailyWeeklyButton(host);","    const second=dailyWeeklyButton(host,weekly);")
rep("""  function dailyWeeklyButton(host){
    return button('每日必背週日默寫 · 150 字',""","""  function dailyWeeklyButton(host,weekly){
    return button('每日必背週日默寫 · '+(weekly?.amount||150)+' 字',""")
p.write_text(s)
