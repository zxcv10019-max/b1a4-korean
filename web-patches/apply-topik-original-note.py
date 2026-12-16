"""Use the app's existing saved-note reader in TOPIK '我的文法'; no stored data changes."""
from pathlib import Path
import sys
p = Path(sys.argv[1])
s = p.read_text()
def swap(before,after):
    global s
    if s.count(after)==1:
        return
    if s.count(before)!=1:
        raise RuntimeError(f'Expected one anchor, found {s.count(before)}: {before[:120]}')
    s=s.replace(before,after,1)
marker='// BANA_TOPIK_PERSONAL_ORIGINAL_NOTE_V1\n'
start=s.index('function tppgStudy(lesson,day){')
if s[max(0,start-len(marker)):start]==marker:
    start-=len(marker)
end=s.index('function tppgQuiz(){',start)
s=s[:start]+"""// BANA_TOPIK_PERSONAL_ORIGINAL_NOTE_V1
function tppgStudy(lesson,day){
  const done=tppgComplete(day),active=tppgRun?.day===day&&tppgRun.lesson.id===lesson.id&&!tppgRun.finished;
  tppgFrame('讀原筆記',(done?'<p>✓ 今日已完成</p>':'')+
    '<div id="tppgSavedNote"></div>'+
    tpdgButton('tppg-start',active?'繼續練習':done?'再練一次':'開始練習'));
  const inlineHost=el('tppgSavedNote');
  window.banaOpenGrammarNote?.(lesson.id,{inlineHost});
  if(!inlineHost.querySelector('#banaGrammarNoteMask'))inlineHost.textContent='暫時無法開啟原筆記。';
  el('tpMask')?.querySelector('.tp-dialog')?.scrollTo(0,0);
}
"""+s[end:]
swap("""window.banaOpenGrammarNote=function(id){const g=grammarPoints.find(g=>g.id===id);if(!g)return;if(!byId('banaGrammarNoteMask'))returnFocus=document.activeElement;byId('banaGrammarNoteMask')?.remove();const mask=document.createElement('div');mask.id='banaGrammarNoteMask';mask.className='hero-modal-mask show';mask.dataset.grammarId=id;""",
"""window.banaOpenGrammarNote=function(id,options){const g=grammarPoints.find(g=>g.id===id);if(!g)return;
 const inlineHost=options?.inlineHost instanceof HTMLElement&&options.inlineHost.id==='tppgSavedNote'?options.inlineHost:null;
 if(!inlineHost&&!byId('banaGrammarNoteMask'))returnFocus=document.activeElement;
 byId('banaGrammarNoteMask')?.remove();
 const mask=document.createElement('div');mask.id='banaGrammarNoteMask';mask.className=inlineHost?'bgn-inline-reader':'hero-modal-mask show';mask.dataset.grammarId=id;
 if(inlineHost)mask.dataset.tppgOriginal='1';""")
swap(""" document.body.appendChild(mask);mask.addEventListener('click',event=>{const b=event.target.closest('[data-bgn-action]');""",
""" if(inlineHost){
  const article=mask.querySelector('.bgn-reader');article.removeAttribute('role');article.removeAttribute('aria-modal');
  for(const button of mask.querySelectorAll('[data-bgn-action="edit"],[data-bgn-action="close"],[data-bgn-action="favorite"]')){button.disabled=true;button.hidden=true;}
  inlineHost.append(mask);
 }else document.body.appendChild(mask);
 mask.addEventListener('click',event=>{const b=event.target.closest('[data-bgn-action]');""")
swap(""" const action=b.dataset.bgnAction;if(action==='close')closeReader();""",
""" const action=b.dataset.bgnAction;if(inlineHost&&action!=='audio')return;if(action==='close')closeReader();""") if """ const action=b.dataset.bgnAction;if(action==='close')closeReader();""" in s else swap("""const action=b.dataset.bgnAction;if(action==='close')closeReader();""","""const action=b.dataset.bgnAction;if(inlineHost&&action!=='audio')return;if(action==='close')closeReader();""")
swap(""" mask.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeReader()}""",
""" if(inlineHost)return;
 mask.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeReader()}""")
swap("""    if (document.querySelector('#banaGrammarNoteMask')) { document.querySelector('#banaGrammarNoteMask [data-bgn-action=close]')?.click(); return true; }""",
"""    const grammarMask = document.getElementById('banaGrammarNoteMask');
    if (grammarMask) {
      if (grammarMask.hasAttribute('data-tppg-original')) {
        document.querySelector('#tpBody [data-tp="tppg-back"]')?.click();
      } else grammarMask.querySelector('[data-bgn-action=close]')?.click();
      return true;
    }""")
swap("""      window[name] = function (...args) {
        begin(kind);
        if (kind === 'grammarEditor' || kind === 'dialogueEditor') {""",
"""      window[name] = function (...args) {
        if (kind === 'grammar' && args[1]?.inlineHost) return original.apply(this,args);
        begin(kind);
        if (kind === 'grammarEditor' || kind === 'dialogueEditor') {""")
swap(""" marker.before(switcher);show(false);
}
const previous=window.banaOpenGrammarNote;""",
""" if(mask.hasAttribute('data-tppg-original')){show(true);return;}
 marker.before(switcher);show(false);
}
const previous=window.banaOpenGrammarNote;""")
swap("""if(!visible(mask))return;const reader=mask.querySelector('.bgn-reader');if(!reader)return;""",
"""if(!visible(mask)||mask.hasAttribute('data-tppg-original'))return;const reader=mask.querySelector('.bgn-reader');if(!reader)return;""")
css="""<style id="bana-topik-original-note-style">
#tpMask #tppgSavedNote { min-width:0; margin:6px 0 12px; }
#tpMask #banaGrammarNoteMask[data-tppg-original] { position:static; display:block; width:100%; min-width:0; padding:0; background:transparent; }
#tpMask #banaGrammarNoteMask[data-tppg-original] > .bgn-reader { position:relative; display:block; width:100%; min-width:0; max-width:none; height:auto; max-height:none; margin:0; overflow:visible; transform:none; box-sizing:border-box; }
#tpMask #banaGrammarNoteMask[data-tppg-original] :is(.bn-note-back,.bgn-head-actions,.bgn-read-footer,.bana-reader-float,[data-bgn-action=edit],[data-bgn-action=close],[data-bgn-action=favorite]) { display:none!important; }
#tpMask #banaGrammarNoteMask[data-tppg-original] .bgn-note-section p { white-space:pre-wrap; overflow-wrap:anywhere; }
</style>
"""
if '<style id="bana-topik-original-note-style">' not in s:
    k=s.lower().index('</head>')
    s=s[:k]+css+s[k:]
p.write_text(s)
