"""Add P1 original-listening data seam after the R6 + history-rerender patches.

Pass public same-origin asset root only; keep releaseApproved false until 510
editorially and audibly verified questions are packaged and formally checked.
"""
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
file = Path(sys.argv[1])
s = file.read_text()
if 'BANA_P1_ORIGINAL_LISTENING_COURSE_V1' in s:
    raise SystemExit(0)
if 'BANA_COURSE_P1_COMPLETION_V1' not in s or 'BANA_P1_AFTER_NATIVE_HISTORY_V1' not in s:
    raise SystemExit('Apply frozen R6 + native history render before original-listening seam.')
def sub(old,new):
    global s
    if s.count(old) != 1:
        raise RuntimeError(f'Expected exactly one {old[:100]}, got {s.count(old)}')
    s = s.replace(old,new,1)
wire = (here/'p1-original-wire.js').read_text()
engine = (here/'p1-original-engine.js').read_text()
client = (here/'p1-original-course.js').read_text()
sub('function normalized(raw){\n  const r=obj(raw);', wire+'\nfunction normalized(raw){\n  const r=obj(raw);')
sub('  return {v:1,start,days,grades,refs,...(Object.keys(retries).length?{retries}:{}),',
    '  const ol=olCompact(r.ol,start);\n  return {v:1,start,days,grades,refs,...(Object.keys(ol).length?{ol}:{}),...(Object.keys(retries).length?{retries}:{}),')
sub('    refs:join(x.refs,y.refs,equalOrConflict),retries:join',
    '    refs:join(x.refs,y.refs,equalOrConflict),ol:join(x.ol||{},y.ol||{},olJoinRow),retries:join')
sub('<script id="bana-course-p1-script">','<script id="bana-course-p1-original-engine">\n'+engine+'''
</script>
<script defer src="bana-original-listening/manifest.js"></script>
<script defer src="bana-original-listening/player-art.js"></script>
<script defer src="bana-original-listening/player.js"></script>
<style id="bana-original-listening-shell">
@media(max-width:600px){
 #tpMask:has(bana-original-listening){padding:0;align-items:stretch}
 #tpMask:has(bana-original-listening) .tp-dialog{width:100%;max-height:100%;border-radius:0}
 #tpMask:has(bana-original-listening) .tp-dialog>.tp-head{display:none}
 #tpMask:has(bana-original-listening) #tpBody{padding:0}
}
</style>
<script id="bana-course-p1-script">''')
sub('const statuses=e=>',client+'\nconst statuses=e=>')
sub("function stationScore(d,day,section){\n  const score=topik.testStatus(day,section),",'''function stationScore(d,day,section){
  if(section==='listen'&&olNewDay(d,day))return olScore(d,day);
  const score=topik.testStatus(day,section),''')
sub("    if(!e.listen)parts.push('listen');",'''    if(!e.listen&&(!olNewDay(d,x)||olDayRow(d,x)))parts.push('listen');''')
sub("  if(task==='listen'||task==='read')ok=topik.testOpen(day,task);",'''  if(task==='listen'&&olNewDay(load(),day)){
    if(topik.originalBlocked()){issue='先繼續先前未交卷的 TOPIK 測驗，這一項不會覆蓋原本作答。';render();return;}
    if(!olEngine().plan(load().start,day)){issue='這天沒有排原創聽力。';render();return;}
    void olOpen(day);return;
  }
  if(task==='listen'||task==='read')ok=topik.testOpen(day,task);''')
sub("listen:true,read:true,\n      redo:redoEligible", "listen:!olNewDay(d,day)||!!olEngine()?.plan(d.start,day),read:true,\n      redo:redoEligible")
sub("    listen:e.listen?'實際作答 '+e.listen.correct+'/'+e.listen.total:'歷屆原卷 5 題，交卷後自動計入，可下班後完成。',",
    """    listen:e.listen?'實際作答 '+e.listen.correct+'/'+e.listen.total:olNewDay(load(),p.day)?
      '原創 TOPIK I 聽力 5 題，聽完並交卷後自動計入。':'歷屆原卷 5 題，交卷後自動計入，可下班後完成。',""")
sub("    redo:e.pending?.length?'低於八成的原題中，有 '+e.pending.length+' 題待重做。':",
    "    redo:e.pending?.length?'有 '+e.pending.length+' 題待重做。':")
sub("function p1SyncAuth(){\n  p1Account=owner();","function p1SyncAuth(){\n  if(p1Account!==owner())olClose();\n  p1Account=owner();")
sub("window.banaCourseP1Topik=Object.freeze({\n  grammarStatus:",'''window.banaCourseP1Topik=Object.freeze({
  originalVocab(day){
    const current=new Set(),prior=new Set(),week=muse17Week(day);
    for(const [key,row] of Object.entries(muse17Store.wordDays||{})){
      const date=Number(key);if(!Number.isSafeInteger(date)||date>day)continue;
      if(muse17Week(date)===week)for(const term of Array.isArray(row.keys)?row.keys:[])current.add(term);
      if(date<day)for(const term of Array.isArray(row.passesByMode?.dictation)?row.passesByMode.dictation:[])prior.add(term);
    }
    return {current:[...current],prior:[...prior]};
  },
  originalBlocked:()=>Boolean(state.attempt),
  originalMount(config){
    if(state.attempt)return null;
    if(!el('tpMask'))open();
    const host=el('tpBody');
    if(!host||!window.BanaOriginalListeningView)return null;
    window.banaTopikPlayer.stopWithin(host);
    screen='course-p1-original-listening';
    el('tpMask')?.querySelector('.tp-dialog')?.scrollTo(0,0);
    return window.BanaOriginalListeningView.mount(host,config);
  },
  originalVisible:()=>screen==='course-p1-original-listening'&&!!el('tpBody')?.querySelector('bana-original-listening'),
  originalExit:()=>home(),
  officialWeeklyOpen:()=>el('tpRequiredWeeklyMock')?.querySelector('button')?.click(),
  grammarStatus:''')
sub("  const rows=[];\n  for(const r of state.history){\n    const section=r.mode==='muse17-listen'?",
    """  const rows=window.banaCourseP1?.originalRetryRows?.(first,last)||[];
  for(const r of state.history){
    const section=r.mode==='muse17-listen'?""")
sub("  if(row?.section==='listen'){\n    const plan=tpFivePlans.find",'''  if(row?.original){
    const path=window.BanaOriginalListeningEngine?.pathOK(row.original.audio.src,'mp3|ogg|wav')?row.original.audio.src:'';
    audio=path?'<button type="button" id="courseP1RetryListen">▶ 播放本題</button>'+
      '<audio preload="metadata" id="courseP1RetryAudio" src="bana-original-listening/'+e(path)+'"></audio>':'';
  }else if(row?.section==='listen'){
    const plan=tpFivePlans.find''')
old="""      '<div class="tp-options">'+row.options.map((x,i)=>'<button type="button" data-course-p1-retry-answer="'+i+'">'+e(x)+'</button>').join('')+'</div>')+"""
new="""      '<div class="tp-options">'+row.options.map((x,i)=>{
        const pic=row.original?.options[i]?.visual;
        const src=pic?.src||pic?.path||'';
        const art=row.original?.type==='images'&&window.BanaOriginalListeningEngine?.pathOK(src,'svg|png|webp')?
          '<img style="width:72px;height:auto" src="bana-original-listening/'+e(src)+'" alt="'+e(pic.altKo||x)+'">':e(x);
        return '<button type="button" data-course-p1-retry-answer="'+i+'"'+(row.original?' disabled':'')+'>'+art+'</button>';
      }).join('')+'</div>')+"""
sub(old,new)
sub("  const startedScope=window.banaCourseP1?.owner();\n  for(const button of host.querySelectorAll('[data-course-p1-retry-answer]'))",
    """  const startedScope=window.banaCourseP1?.owner();
  let originalHeard=false;
  const clip=host.querySelector('#courseP1RetryAudio'),playBtn=host.querySelector('#courseP1RetryListen');
  if(row?.original&&clip&&playBtn){
    const status=host.querySelector('[role=status]');
    const active=()=>clip.isConnected&&startedScope===window.banaCourseP1?.owner()&&window.banaCourseP1?.ready();
    playBtn.onclick=()=>{if(active())void clip.play().catch(()=>{if(active())status.textContent='這一題暫時播不了，請再試一次。';});};
    clip.addEventListener('ended',()=>{if(active()){originalHeard=true;status.textContent='聽完了，請選答案。';
      for(const b of host.querySelectorAll('[data-course-p1-retry-answer]'))b.disabled=false;}});
  }
  for(const button of host.querySelectorAll('[data-course-p1-retry-answer]'))""")
sub("    if(picked!==row.answerIndex){button.disabled=true;host.querySelector('[role=status]').textContent='還沒答對，這題仍留在清單。';return;}",
    """    if(row.original&&!originalHeard)return;
    if(picked!==row.answerIndex){button.disabled=true;host.querySelector('[role=status]').textContent='還沒答對，這題仍留在清單。';return;}""")
sub("    refreshPersonalSummary(){summary();},\n    previousMastered(day){",'''    refreshPersonalSummary(){summary();},
    courseListeningWordHints(iso){
      if(!bwpValidDay(iso)||iso>date())return {current:[],prior:[]};
      const d=load(),current=new Set(),prior=new Set(),today=Date.parse(iso+'T00:00:00Z')/86400000;
      const begin=today-(((today+3)%7+7)%7);
      for(const [key,row] of Object.entries(d.days||{})){
        if(!bwpValidDay(key)||key>iso)continue;
        const day=Date.parse(key+'T00:00:00Z')/86400000;
        if(day>=begin)for(const t of Array.isArray(row.ids)?row.ids:[])current.add(t);
        if(key<iso)for(const t of Array.isArray(row.passed)?row.passed:[])prior.add(t);
      }
      return {current:[...current],prior:[...prior]};
    },
    previousMastered(day){''')
sub("clearListeningDraft:courseClearListeningDraft,forest:courseForest", "clearListeningDraft:courseClearListeningDraft,forest:courseForest,originalRetryRows:olRetryRows")
sub("  for(const r of hits)if(r.answerIndex===picked)d.retries[courseRetryKey(r)]=Date.now();",
    "  for(const r of hits)if(r.answerIndex===picked)d.retries[courseRetryKey(r)]=Date.now();")
file.write_text(s)
