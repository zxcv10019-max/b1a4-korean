"""Optional, local-only sync candidate. Apply after apply-course-p1.py."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
file=Path(sys.argv[1])
s=file.read_text()
if 'BANA_COURSE_P1_SYNC_WIRE_V1' in s:
    raise SystemExit(0)
if 'BANA_COURSE_P1_V1' not in s:
    raise SystemExit('Apply P1 first')
def replace(old,new):
    global s
    if s.count(old)!=1:
        raise RuntimeError(f'Expected one anchor, {s.count(old)} occurrences: {old[:100]}')
    s=s.replace(old,new,1)
wire=(here/'course-p1-sync-wire.js').read_text()
replace('<script id="bana-course-p1-script">','<script id="bana-course-p1-sync-wire">\n'+wire+'</script>\n<script id="bana-course-p1-script">')

# Detect the native owner binding in the same document; StorageEvent is only sent to other tabs.
replace("setOwner:uid=>localStorage.setItem('banaSyncOwner',uid),online:",
        """setOwner:uid=>{
  const previous=localStorage.getItem('banaSyncOwner');
  localStorage.setItem('banaSyncOwner',uid);
  if(previous!==uid)window.dispatchEvent(new Event('bana-course-p1-owner-ready'));
},online:""")
cloud=(here/'course-p1-sync-cloud.js').read_text()
replace('// Weekly official mock scores are independent from dictation and ordinary quizzes.',cloud+'\n// Weekly official mock scores are independent from dictation and ordinary quizzes.')
start=s.index('  testStatus(day,section){')
end=s.index('  dueWords(){',start)
s=s[:start]+'''  testStatus(day,section){
    const result=state.history.find(r=>{
      if(!courseP1GenuineResult(r,section))return false;
      const uid=window.banaCourseP1?.owner();
      const localDay=Number.isInteger(r.courseP1Day)&&r.courseP1Owner===uid?r.courseP1Day:null;
      const joined=uid?window.banaCourseP1?.claimDay(r,section):null;
      // A same-ID collision or a stale/reset result may never claim today's work by fallback.
      const actual=joined==='!'?null:joined??localDay??(uid?null:prepDay(r.finished));
      return actual===day&&!courseP1WasReset(r,day);
    });
    return result?{correct:result.score.correct,total:result.score.total}:null;
  },
  proofs(uid){
    if(!uid||window.banaCourseP1?.owner()!==uid)return [];
    return state.history.flatMap(r=>{
      const section=r.mode==='muse17-listen'?'listen':r.mode==='muse17-read'?'read':null;
      if(!section||r.courseP1Owner!==uid||!Number.isInteger(r.courseP1Day)||
         !courseP1GenuineResult(r,section)||courseP1WasReset(r,r.courseP1Day))return [];
      return [{r,section,day:r.courseP1Day}];
    });
  },
'''+s[end:]
replace('// P1 bridge stays in the official TOPIK closure;', '''const courseP1GenuineResult=(r,section)=>{
  if(!r||r.mode!=='muse17-'+section||!Number.isFinite(r.finished)||
    !Number.isFinite(r.started)||r.started>r.finished||!Array.isArray(r.ids))return false;
  const bank=section==='listen'?tpFiveQuestions:tpStationReadingRowsV2;
  const count=section==='listen'?5:10;
  return r.ids.length===count&&new Set(r.ids).size===count&&
    (section!=='listen'||tpFivePlans.some(plan=>JSON.stringify(tpFiveIds(plan))===JSON.stringify(r.ids)))&&
    r.ids.every(id=>bank.has(id)&&Number.isInteger(r.answers?.[id])&&r.answers[id]>=0&&r.answers[id]<4)&&
    r.score?.total===count&&Number.isInteger(r.score.correct)&&r.score.correct>=0&&r.score.correct<=count;
};
function courseP1WasReset(r,day){
  const resets=tpAutoCutoffs();
  return r.started<Math.max(resets[day]||0,resets[prepDay(r.started)]||0,resets[prepDay(r.finished)]||0);
}
// P1 bridge stays in the official TOPIK closure;''')
# Retain opaque textbook grades: exact same question identity on both devices, without storing user prompts/answers in Firestore.
replace('id:JSON.stringify([clue,[...as].sort()]),clue',
        'id:p1Hash(JSON.stringify([clue,[...as].sort()])),legacyId:JSON.stringify([clue,[...as].sort()]),clue')
replace('drafts:map(d.drafts),checks:map(d.checks),scores:map(d.scores)', 'drafts:map(d.drafts),checks:map(d.checks),scores:map(d.scores),sync:map(d.sync)')
replace('drafts:{},checks:{},scores:{}};', 'drafts:{},checks:{},scores:{},sync:{}};')
replace("    const actual=owner(), vault=localStorage.getItem('banaSyncOwner'), topikOwner=localStorage.getItem('banaTopikTodayOwnerV1');\n    return actual?vault===actual&&(!topikOwner||topikOwner===actual):!vault&&!topikOwner;",
        """    const actual=owner(), vault=localStorage.getItem('banaSyncOwner'),
      topikOwner=localStorage.getItem('banaTopikTodayOwnerV1'), practice=localStorage.getItem('banaTopikPracticeOwnerV1');
    return actual?vault===actual&&[topikOwner,practice].every(x=>!x||x===actual):!vault&&!topikOwner&&!practice;""")
replace("  try{localStorage.setItem(scopedKey(),JSON.stringify(d));issue='';return true;}",
        "  try{localStorage.setItem(scopedKey(),JSON.stringify(d));issue='';p1SyncQueue();return true;}")

replace("  const lesson=lessons.find(l=>l.lesson===saved.lesson)||lessons.find(l=>!done(l));","""  const syncDay=map(d.sync?.days)[day];
  if(syncDay==='!')return {lesson:null,wordItems:[],grammar:null,dialogs:[],conflict:true};
  const lesson=lessons.find(l=>l.lesson===(syncDay?.[0]??saved.lesson))||lessons.find(l=>!done(l));""")
replace("families.find(f=>f.id===saved.grammar)||families.find(f=>!previous.has(f.id))",
        "families.find(f=>f.id===saved.grammar||syncDay?.[1]&&p1Hash(f.id)===syncDay[1])||families.find(f=>!previous.has(f.id))")
replace("  const value=courseP1PriorFinish.apply(this,arguments);",
        "  const value=courseP1PriorFinish.apply(this,arguments);\n  window.banaCourseP1?.rememberProof();")
replace("  return day<now()-1&&archived?.total", "  return !owner()&&day<now()-1&&archived?.total")
replace("  panel.append(header);", """  panel.append(header);
  if(owner()){const status=node('small',p1SyncNotice||'同步候選版・完成狀態以實際作答為準。');status.dataset.courseP1Sync='1';panel.append(status);}
  if(p.e.lesson.conflict)panel.append(node('p','這天在兩台裝置安排了不同教材；保留原紀錄，先不把兩份內容算在一起。'));""")
replace("const dates=[...new Set([day-1,...Object.keys(d.days).map(Number)])]",
        "const dates=[...new Set([day-1,...Object.keys(d.days).map(Number),...Object.keys(map(d.sync?.days)).map(Number)])]")
replace("const grammar=reviewDay(day)?null:families.find(f=>f.id===saved.grammar||syncDay?.[1]&&p1Hash(f.id)===syncDay[1])||families.find(f=>!previous.has(f.id))||null;",
        """const grammar=reviewDay(day)?null:syncDay
    ?(families.find(f=>syncDay[1]&&p1Hash(f.id)===syncDay[1])||null)
    :(families.find(f=>f.id===saved.grammar)||families.find(f=>!previous.has(f.id)&&
       !Object.entries(map(d.sync?.days)).some(([when,row])=>Number(when)<day&&Array.isArray(row)&&row[0]===lesson.lesson&&row[1]===p1Hash(f.id)))||null);""")
replace("function textbook(d, day, persist=false){","const gradeOf=(grades,w)=>grades[w.id]??grades[w.legacyId];\nfunction textbook(d, day, persist=false){")
replace("evidence[w.id]==='correct'","gradeOf(evidence,w)==='correct'")
replace("tally[w.id]==='correct'","gradeOf(tally,w)==='correct'")
replace("!Object.hasOwn(rec,w.id)),...l.wordItems.filter(w=>rec[w.id]==='miss')","!gradeOf(rec,w)),...l.wordItems.filter(w=>gradeOf(rec,w)==='miss')")

sync=(here/'course-p1-sync-client.js').read_text()
replace('window.banaCourseP1=Object.freeze({render,attachListeningForm,owner,ready});',sync+'\nwindow.banaCourseP1=Object.freeze({render,attachListeningForm,owner,ready,claimDay:p1ClaimDay,rememberProof:p1RememberProof});')
replace("  issue='';inventory=null;topik.accountChanged();", "  issue='';inventory=null;p1SyncAuth();topik.accountChanged();")
replace("window.addEventListener('focus',()=>{inventory=null;render();});", "window.addEventListener('focus',()=>{inventory=null;p1SyncQueue(0);render();});")
replace("  const d=load(), day=now();\n  if(d.start", "  const d=load(), day=now();\n  p1SyncQueue();\n  if(d.start")
file.write_text(s)
