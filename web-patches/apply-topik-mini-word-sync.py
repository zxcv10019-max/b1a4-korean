from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_bytes().decode('utf-8')
if '// BANA_TOPIK_MINI_WORDS_APPLY_V1' in s:sys.exit(0)
def rep(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b,1)
old="""function tpAutoSafeToApply(){
  return !document.hidden&&(!el('tpMask')||screen==='home'&&!state.attempt&&
    !document.activeElement?.closest('#tpBody input,#tpBody select,#tpBody textarea,#tpBody [contenteditable=true]'));
}"""
rep(old,"""// BANA_TOPIK_MINI_WORDS_APPLY_V1
const tpAutoInMiniWords=()=>!!miniRestore&&el('tpMask')?.dataset.miniView==='words';
function tpAutoSafeToApply(){
  const idle=(screen==='home'||tpAutoInMiniWords())&&!state.attempt&&
    !document.activeElement?.closest('#tpBody input,#tpBody select,#tpBody textarea,#tpBody [contenteditable=true]');
  return !document.hidden&&(!el('tpMask')||idle);
}""")
rep("""    prepRefreshDashboard();
    if(el('tpBody')&&screen==='home'){
      const dialog=el('tpBody').closest('.tp-dialog'),scroller=dialog?.scrollTop,top=el('tpBody').scrollTop;""",
"""    prepRefreshDashboard();
    if(tpAutoInMiniWords()){
      if(tpTodaySyncCopy(nextMuse.wordDays[current.day])!==tpTodaySyncCopy(current.d)){
        const dialog=el('tpMask').querySelector('.tp-dialog'),scroll=dialog?.scrollTop;
        window.banaTopikPlayer.stopWithin(el('tpBody'));
        miniFoxDraw();
        if(dialog&&Number.isFinite(scroll))dialog.scrollTop=scroll;
      }
    }else if(el('tpBody')&&screen==='home'){
      const dialog=el('tpBody').closest('.tp-dialog'),scroller=dialog?.scrollTop,top=el('tpBody').scrollTop;""")
rep("""const tpAutoPreviousHome=home;
home=function(){""","""const tpAutoPreviousMiniRender=miniRender;
miniRender=function(view){
  const result=tpAutoPreviousMiniRender.apply(this,arguments);
  if(view==='words'&&tpAutoInMiniWords())tpAutoQueue(0,true);
  return result;
};
const tpAutoPreviousHome=home;
home=function(){""")
p.write_bytes(s.encode('utf-8'))
