"""Apply locally to the generated 1148 HTML (post-P0; after any other patches)."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
target=Path(sys.argv[1])
s=target.read_text()
if 'BANA_COURSE_P1_V1' in s:
    raise SystemExit(0)
if 'BANA_COURSE_P0_V1' not in s:
    raise SystemExit('P1 requires the P0 course projection')
def replace_once(before, after):
    global s
    if s.count(before)!=1:
        raise RuntimeError(f'expected one patch anchor; found {s.count(before)}: {before[:90]}')
    s=s.replace(before,after,1)
replace_once('  window.banaDailyWords = {','''  window.banaDailyWords = {
    // P1 observes only the existing required scored daily run.
    courseP1Status(day){
      const item=bwpValidDay(day)?load().days[day]:null;
      const assigned=item?.ids?.length===limit;
      const core=assigned&&isComplete(item);
      const run=core?bwpCheckRun(item.check15,item.ids,bwpShortSize):null;
      return {assigned,core,passed:run?.answers?.length||0,done:!!run&&bwpCheckPassed(run)};
    },
    courseP1Open(day){
      if(!bwpValidDay(day)||day>date()||day!==date()&&!this.courseP1Status(day).assigned)return false;
      open('home',day);
      if(this.courseP1Status(day).core){bubbleView=false;bwpCheckOpen('check15');}
      return true;
    },''')
replace_once("    const day=date(),row=data.days[day];\n    const ready=isComplete(row)&&row.ids.length===limit;",
             "    const day=bwpLessonDay(),row=data.days[day];\n    const ready=isComplete(row)&&row.ids.length===limit;")
replace_once("function tpFiveRender(focus=true){", "function tpFiveRender(focus=true, courseP1Day=null){")
replace_once("const day=muse17Day(), {edition,first,from,to}=tpFiveSlot(day,tpFiveOffset)",
             "const day=courseP1Day??muse17Day(), {edition,first,from,to}=tpFiveSlot(day,tpFiveOffset)")
replace_once("  el('tpFiveForm').addEventListener('submit',ev=>{",
             """  if(courseP1Day!==null)window.banaCourseP1.attachListeningForm(el('tpFiveForm'),day,edition,first);
  el('tpFiveForm').addEventListener('submit',ev=>{
    if(courseP1Day!==null&&(!window.banaCourseP1.ready()||ev.currentTarget.dataset.courseP1Owner!==(window.banaCourseP1.owner()||''))){
      ev.preventDefault();return;
    }""")
replace_once("started:tpFiveStarted||now,deadline:now+60000};",
             "started:tpFiveStarted||now,deadline:now+60000,...(courseP1Day===null?{}:{courseP1Day,courseP1Owner:window.banaCourseP1.owner()})};")
replace_once("if(act==='tp-five-next'){tpFiveOffset=(tpFiveOffset+1)%(tpFivePlans.length);tpFiveRender();return true;}",
             """if(act==='tp-five-next'){
    const courseDay=el('tpFiveForm')?.hasAttribute('data-course-p1-day')?Number(el('tpFiveForm').dataset.courseP1Day):null;
    tpFiveOffset=(tpFiveOffset+1)%(tpFivePlans.length);tpFiveRender(true,courseDay);return true;
  }""")
replace_once("if(name)muse17Mark(name,true);",
             "if(name)muse17Mark(name,true,Number.isInteger(result.courseP1Day)?result.courseP1Day:muse17Day());")
replace_once("// BANA_TOPIK_OFFICIAL_FIVE_END",
             """// BANA_TOPIK_OFFICIAL_FIVE_END
// P1 bridge stays in the official TOPIK closure; all scoring is the existing grading engine.
window.banaCourseP1Topik=Object.freeze({
  wordStatus(day){
    const record=muse17Store.wordDays?.[day], words=tdWords(record,muse17WordPool(day));
    const progress=muse17ModeProgress(record,words);
    return {assigned:!!record?.keys?.length,done:progress.dictation>=muse17Goal,total:progress.total,passed:progress.dictation};
  },
  testStatus(day,section){
    const result=state.history.find(r=>{
      if(r?.mode!=='muse17-'+section||!Number.isFinite(r.finished)||
         (r.courseP1Day??prepDay(r.finished))!==day||!Array.isArray(r.ids)||
         (r.courseP1Owner===undefined?!!window.banaCourseP1?.owner():r.courseP1Owner!==window.banaCourseP1?.owner()))return false;
      const bank=section==='listen'?tpFiveQuestions:tpStationReadingRowsV2;
      const count=section==='listen'?5:10;
      if(r.ids.length!==count||new Set(r.ids).size!==count||
         !r.ids.every(id=>bank.has(id)&&Number.isInteger(r.answers?.[id])&&r.answers[id]>=0&&r.answers[id]<4))return false;
      return r.score?.total===count;
    });
    return result?{correct:result.score.correct,total:result.score.total}:null;
  },
  dueWords(){return tpSpaceList().length;},
  accountChanged(){
    if(el('tpMask')&&state.attempt?.mode==='muse17-read'&&Number.isInteger(state.attempt.courseP1Day)&&
       state.attempt.courseP1Owner!==window.banaCourseP1.owner())close(false);
  },
  wrongOpen(){
    if(!el('tpMask'))open();
    prepRouteStart('tp-space-open',{dataset:{}});
  },
  wordOpen(day){
    if(!el('tpMask'))open();
    if(day===muse17Day()&&!muse17Store.wordDays?.[day]?.keys?.length){muse17Vocab();return true;}
    if(!muse17Store.wordDays?.[day]?.keys?.length)return false;
    muse17WordDay=day;muse17WordQuestion=muse17WordFeedback=null;tdPreview=true;muse17DrawVocab();
    el('tpMask')?.querySelector('.tp-dialog')?.scrollTo(0,0);
    return true;
  },
  testOpen(day,section){
    if(!el('tpMask'))open();
    if(state.attempt){
      if(section==='read'&&state.attempt.mode==='muse17-read'&&
         (state.attempt.courseP1Owner??null)===window.banaCourseP1.owner()&&
         (state.attempt.courseP1Day??prepDay(state.attempt.started))===day){
        tpStationReadResume();return true;
      }
      return false;
    }
    if(section==='listen'){
      tpFiveForSplit=false;tpFiveOffset=0;tpFiveRender(true,day);return true;
    }
    muse17Practice('read');
    if(state.attempt?.mode!=='muse17-read')return false;
    state.attempt.courseP1Day=day;state.attempt.courseP1Owner=window.banaCourseP1.owner();persist();
    return true;
  },
  refresh(){window.banaCourseP1?.render();}
});
const courseP1PriorRoute=prepRouteStart;
prepRouteStart=function(act,btn){
  if(act==='muse17-vocab-start'&&muse17WordDay<muse17Day()&&screen==='muse17-vocab'){
    const entry=muse17Store.wordDays?.[muse17WordDay];
    if(entry?.keys?.length){
      const prev=entry.quiz;entry.quiz=true;
      if(muse17Write()){tdPreview=false;muse17DrawVocab();tdFocus();}
      else entry.quiz=prev;
      return true;
    }
  }
  return courseP1PriorRoute.apply(this,arguments);
};
const courseP1PriorFinish=finish;
finish=function(){
  const value=courseP1PriorFinish.apply(this,arguments);
  window.banaCourseP1?.render();
  return value;
};
const courseP1PriorDaily=muse17DrawDaily;
muse17DrawDaily=function(){
  const value=courseP1PriorDaily.apply(this,arguments);
  for(const side of ['listen','read']){
    const badge=el('tp17Daily')?.querySelector('[data-forest-subject="'+side+'"] .tp-daily-forest-chip');
    if(badge&&window.banaCourseP1Topik.testStatus(muse17Day(),side))badge.textContent='今天已完成';
  }
  window.banaCourseP1?.render();
  return value;
};""")
replace_once("function muse17TaskBox(title,minutes,info,actions,piece){\n  const done",
             """function muse17TaskBox(title,minutes,info,actions,piece){
  // New checklist credit only comes from a fully answered, graded station attempt.
  if(piece==='listen'||piece==='read')piece='';
  const done""")
module=(here/'course-p1.js').read_text()
if '</script' in module.lower():
    raise RuntimeError('unexpected inline-script close')
insert='<script id="bana-course-p1-script">\n'+module+'\n</script>\n'
index=s.lower().rfind('</body>')
if index<0: raise RuntimeError('missing body')
target.write_text(s[:index]+insert+s[index:])
