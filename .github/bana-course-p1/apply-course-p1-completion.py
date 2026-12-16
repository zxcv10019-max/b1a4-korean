"""Local staged add-on: genuine eligibility, targeted retry, and sprint gate."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
file=Path(sys.argv[1])
s=file.read_text()
if 'BANA_COURSE_P1_COMPLETION_V1' in s:
    raise SystemExit(0)
if 'BANA_COURSE_P1_SYNC_WIRE_V1' not in s:
    raise SystemExit('Apply P1 sync candidate first')
def sub(old,new):
    global s
    if s.count(old)!=1: raise RuntimeError(f'Expected unique anchor, found {s.count(old)}: {old[:100]}')
    s=s.replace(old,new,1)
# Actual station submissions may have blanks; a blank-only/abandoned attempt is not evidence.
sub("r.ids.every(id=>bank.has(id)&&Number.isInteger(r.answers?.[id])&&r.answers[id]>=0&&r.answers[id]<4)&&",
    """r.ids.every(id=>bank.has(id)&&(r.answers?.[id]===undefined||Number.isInteger(r.answers[id])&&r.answers[id]>=0&&r.answers[id]<4))&&
    r.ids.some(id=>Number.isInteger(r.answers?.[id]))&&""")
sub("'<input type=\"radio\" name=\"tpFiveQ'+no+'\" value=\"'+index+'\" required> '", 
    "'<input type=\"radio\" name=\"tpFiveQ'+no+'\" value=\"'+index+'\"'+(courseP1Day===null?' required':'')+'> '") if "'<input type=\"radio\" name=\"tpFiveQ'+no+'\" value=\"'+index+'\" required> '" in s else sub(
    "'<label style=\"display:inline-block;padding:0 8px\"><input type=\"radio\" name=\"tpFiveQ'+no+'\" value=\"'+index+'\" required> '",
    "'<label style=\"display:inline-block;padding:0 8px\"><input type=\"radio\" name=\"tpFiveQ'+no+'\" value=\"'+index+'\"'+(courseP1Day===null?' required':'')+'> '")
sub("      if(!/^[0-3]$/.test(value??'')){el('tpFiveStatus').textContent='請先答完 5 題。';return;}",
    """      if(value===null&&courseP1Day!==null)continue;
      if(!/^[0-3]$/.test(value??'')){el('tpFiveStatus').textContent='請先答完 5 題。';return;}""")
sub("    audio.pause();tpFiveReleaseLocal();\n    const now=Date.now(), id='tp_'",
    """    if(!Object.keys(answers).length){el('tpFiveStatus').textContent='請至少實際答一題再交卷。';return;}
    if(courseP1Day!==null&&Object.keys(answers).length<ids.length&&
       !confirm('還有未作答的題目。確定交卷？未答題依實際成績列入錯題。'))return;
    if(courseP1Day!==null)window.banaCourseP1.clearListeningDraft(courseP1Day,edition,first);
    audio.pause();tpFiveReleaseLocal();
    const now=Date.now(), id='tp_'""")
# Native geometry and lesson bank are reused, scoped to one available P1 grammar point.
bridge=(here/'course-p1-completion-bridge.js').read_text()
sub("window.banaCourseP1Topik=Object.freeze({",bridge+"\nwindow.banaCourseP1Topik=Object.freeze({\n  grammarStatus:courseP1Grammar,grammarOpen:courseP1GrammarOpen,retryRows:courseP1RetryRows,retryOpen:courseP1RetryOpen,\n  reviewCount:day=>Object.values(muse17Store.srsReviewDays?.[day]||{}).filter(x=>typeof x==='boolean').length,")
# Persist only authored genuine retry/sprint/check-in data in bounded account-specific sidecar.
wire=(here/'course-p1-completion-wire.js').read_text()
sub("function normalized(raw){",wire+"\nfunction normalized(raw){")
sub("  return {v:1,start,days,grades,refs};", """  const retries=compactRetries(r.retries),sprints=compactSprints(r.sprints),stamps=compactStamps(r.stamps),checkins=compactStamps(r.checkins);
  return {v:1,start,days,grades,refs,...(Object.keys(retries).length?{retries}:{}),
    ...(Object.keys(sprints).length?{sprints}:{}),...(Object.keys(stamps).length?{stamps}:{}),...(Object.keys(checkins).length?{checkins}:{})};""")
sub("    refs:join(x.refs,y.refs,equalOrConflict)});", """    refs:join(x.refs,y.refs,equalOrConflict),retries:join(x.retries||{},y.retries||{},Math.max),
    sprints:join(x.sprints||{},y.sprints||{},(j,k)=>join(j,k,chooseProof)),
    stamps:join(x.stamps||{},y.stamps||{},Math.max),checkins:join(x.checkins||{},y.checkins||{},Math.min)});""")
sub("return p1Wire.merge(d.sync,{start:d.start,days:assigned,grades:p1KnownGrades(d.lessons),refs});",
    "return p1Wire.merge(d.sync,{start:d.start,days:assigned,grades:p1KnownGrades(d.lessons),refs,\n    retries:d.retries,sprints:d.sprints,stamps:d.stamps,checkins:d.checkins});")
sub("scores:map(d.scores),sync:map(d.sync)", "scores:map(d.scores),sync:map(d.sync),retries:map(d.retries),sprints:map(d.sprints),stamps:map(d.stamps),checkins:map(d.checkins)")
sub("scores:{},sync:{}};", "scores:{},sync:{},retries:{},sprints:{},stamps:{},checkins:{}};")
sub("  const p=model();\n  for(const [host,id]", """  const p=courseReady(model());
  if(p.active)for(const placeholder of station?.querySelectorAll('.bfv-tail .bfv-sprint')||[])placeholder.hidden=true;
  for(const [host,id]""")
sub("function renderPanel(panel,p){\n  panel.replaceChildren();", """function renderPanel(panel,p){
  const sprint=panel.querySelector('[data-course-p1-sprint-pane]');
  if(sprint&&!sprint.hidden&&p.coreDone&&sprint.dataset.day===String(p.day)&&sprint.dataset.owner===(owner()||'')){
    const control=panel.querySelector('[data-course-p1-action=check-in]');
    if(control)courseCheckSet(control,p);
    return;
  }
  panel.replaceChildren();""")

# Validation at render and launch is shared; a synthetic toggle is not a pass.
client=(here/'course-p1-completion-client.js').read_text()
sub("const statuses=e=>",client+"\nconst statuses=e=>")
sub("  const day=now(),e=evidence(d,day),carry=carryover(d,day);", """  const day=now(),e=evidence(d,day),carry=carryover(d,day);
  if(d.start!==null)Object.assign(e,courseEvidence(d,day,e));""")
sub("  const state=statuses(e),missing=reviewDay(day)?[]:rows.map(r=>r[0]).filter(k=>!state[k]);",
    "  const state=statuses(e),missing=reviewDay(day)?[]:rows.map(r=>r[0]).filter(k=>e.available?.[k]&&!state[k]);")
sub("active:d.start!==null,checked:d.checks[day]===true,\n    blocked:carry.length>0||e.localDue>0||e.due>0",
    "active:d.start!==null,checked:!!courseCheckAt(d,day),\n    blocked:carry.length>0||e.localDue>0||e.due>0||e.pending?.length>0")
sub("if(!e.read)parts.push('read');",
    "if(!e.read)parts.push('read');\n    const g=topik.grammarStatus(x,e.lesson.grammar?.id);if(g&&!g.complete)parts.push('grammar');")
sub("  else if(task==='textbook')return openWords(day);",
    "  else if(task==='textbook')return openWords(day);\n  else if(task==='grammar')ok=topik.grammarOpen(day,textbook(load(),day).grammar?.id);")
sub("listen:labels.listen,read:labels.read};", "listen:labels.listen,read:labels.read,grammar:labels.grammar};")
sub("  if(p.e.due)redo.append", """  if(p.e.pending?.length)redo.append(btn('重做 '+p.e.pending.length+' 題聽力／閱讀錯題','redo',()=>topik.retryOpen()));
  if(p.e.due)redo.append""")
sub("  if(kind==='grammar'&&p.e.lesson.grammar?.sourceId)",
    "  if(kind==='grammar'&&p.e.lesson.grammar?.sourceId&&!p.e.grammarPlan)")
sub("grammar:(e.lesson.grammar?.title||'沒有下一個已配對的當課文法點')+'・'+(e.grammar?'已有達標紀錄':'五級達標待 P2'),",
    "grammar:e.grammarPlan?e.grammarPlan.title+'・本日既有測驗；五級達標待 P2':'本日沒有可完成的既有測驗；待 P2（不計入今日必做）',")
sub("'四種練習待 P2'),", "'待 P2：四種練習尚未開放（不計入今日必做）'),")
sub("    redo:e.redo?'到期錯題已處理':p.e.localDue||p.e.due?'先完成上方的到期項目':'跨題庫紀錄待 P3。'",
    """    redo:e.pending?.length?'低於八成的原題中，有 '+e.pending.length+' 題待重做。':
      e.redo?'本日可做的錯題與複習已處理':'目前沒有可重做的題。跨題庫排程待 P3。'""")
sub("li.dataset.done=String(p.state[kind]===true);", """li.dataset.done=String(p.state[kind]===true);
    li.dataset.eligible=String(e.available?.[kind]===true);""")
sub("    if(kind==='listen'||kind==='read')actionRow", "    if(kind==='grammar'&&e.grammarPlan)actionRow(li,kind,p.day,'做今日既有文法測驗',p.blocked);\n    if(kind==='listen'||kind==='read')actionRow")
sub("  const why=node('p',p.missing.length?'還差：'+p.missing.map(k=>labels[k]).join('、'):'六項都完成了。');",
    """  const why=node('p',p.missing.length?'今日必做還差：'+p.missing.map(k=>labels[k]).join('、'):'今日可做的核心任務已完成。未開放的項目不計入。');""")
sub("  if(!p.checked)panel.append(btn('今日打卡','check-in',()=>{\n    const current=model();if(current.blocked||current.review||current.missing.length)return;\n    const d=load();d.checks[current.day]=true;store(d);render();\n  },p.blocked||p.missing.length>0));\n  else panel.append(node('p','今日已打卡。'));\n  const counters=load().checks;",
    """  const check=btn('', 'check-in',courseCheckIn);
  courseCheckSet(check,p);
  panel.append(check,courseSprintPanel(p));
  const canStamp=p.coreDone&&p.sprintDone;
  const d=load(),counters={...map(d.sync.stamps),...d.stamps};""")
sub("p.day-(p.checked?0:1)", "p.day-(p.checked&&canStamp?0:1)")
sub("if(counters[d]!==true)break;", "if(!Number.isSafeInteger(counters[d]))break;")
sub("未完成不計，複習日不打斷。", "每日核心與已開放的衝刺任務都完成才計；複習日不打斷。")
sub("""  const d=load(),counters={...map(d.sync.stamps),...d.stamps};
  let streak=0;
  for(let d=p.day-(p.checked&&canStamp?0:1);d>=load().start;d--){
    if(reviewDay(d))continue;
    if(!Number.isSafeInteger(counters[d]))break;
    streak++;
  }""","  const streak=courseStreak(p);")

sub("claimDay:p1ClaimDay,rememberProof:p1RememberProof", "claimDay:p1ClaimDay,rememberProof:p1RememberProof,retryVerified:courseRetryVerified,retryPending:courseRetryPending,clearListeningDraft:courseClearListeningDraft,forest:courseForest")
sub("[data-course-p1-textbook], [data-course-p1-day]", 
    "[data-course-p1-textbook], [data-course-p1-day], [data-course-p1-retry]")
# Only consume genuine P1 status in the existing V2 visual; do not edit footer/navigation.
if "BANA_FOREST_VISUAL_V2_END" in s:
    sub(" const done={word:wordDone,grammar:ids.length>0&&mastered===ids.length,listen:!!flags.listen,read:!!flags.read,wrong:wrong>0&&pending===0};",
        " const p1Forest=window.banaCourseP1?.forest?.();\n const done=p1Forest?.state||{word:wordDone,grammar:ids.length>0&&mastered===ids.length,listen:!!flags.listen,read:!!flags.read,wrong:wrong>0&&pending===0};")
    # V2's old placeholder is omitted when its corresponding functional panel is present.
    v2Sprint='<section class="bfv-sprint"><b>衝刺段預留</b><p>聽力聽寫・閱讀限時・弱點清零（尚未開放，不計進度）</p></section>'
    sub("tail.innerHTML='"+v2Sprint+"'+", "tail.innerHTML=(p1Forest?'':'"+v2Sprint+"')+")
    anchor=" const streak=typeof computeCurrentStreak==='function'?computeCurrentStreak():0;\n const stage="
    sub(anchor," const streak=p1Forest?.streak??(typeof computeCurrentStreak==='function'?computeCurrentStreak():0);\n const stage=")
# Install separate sprint module, only when provided by the independent agent.
if len(sys.argv)>2:
    sprint=Path(sys.argv[2]).read_text()
    sub('<script id="bana-course-p1-script">','<script id="bana-course-p1-sprint">\n'+sprint+'\n</script>\n<script id="bana-course-p1-script">')
file.write_text(s)
