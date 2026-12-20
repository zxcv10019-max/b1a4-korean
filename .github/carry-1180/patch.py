from pathlib import Path
from advance import patch as advance
def patch(src):
    src=advance(src)
    start=src.index('// BANA_TOPIK_SPACING_START')
    end=src.index('// BANA_TOPIK_SPACING_END',start)
    sub=src[start:end]
    def rep(old,new):
        nonlocal sub
        assert sub.count(old)==1,old
        sub=sub.replace(old,new)
    rep('function tpSpaceAdvance(run){',Path(__file__).with_name('contrast.js').read_text()+'\nfunction tpSpaceAdvance(run){')
    rep('run.pos++;run.feedback=null;', 'run.pos++;run.feedback=null;run.revealed=false;')
    rep('muse17WordChoices(run.words[run.pos],run.pool)','tpSpaceChoices(run.words[run.pos])')
    rep('feedback:null,choices:words.length?muse17WordChoices(words[0],pool):[]','feedback:null,revealed:false,choices:words.length?tpSpaceChoices(words[0]):[]')
    rep('const choices=run.choices.map', 'const choices=run.choices.map')
    rep("  const feedback=run.feedback;\n  const next=", """  const fallback=!run.choices.length;
  const recall=run.revealed?'<p role="status">參考答案：'+e(current.zh)+'</p><div class="tp-space-choices"><button type="button" data-tp="tp-space-answer" data-i="1">我答對了</button><button type="button" data-tp="tp-space-answer" data-i="0">還不熟</button></div>':
    '<button type="button" data-tp="tp-space-reveal">看參考答案</button>';
  const feedback=run.feedback;
  const next=""")
    rep("""    '<p>選出這個單字的中文意思：</p><div class="tp-space-choices" role="group" aria-label="中文意思">'+choices+'</div>'+next+'</article></section>';""",
        """    (fallback?'<p>先想一想中文意思：</p>'+(feedback?'':recall):'<p>選出這個單字的中文意思：</p><div class="tp-space-choices" role="group" aria-label="中文意思">'+choices+'</div>')+next+'</article></section>';""")
    rep("  if(act==='tp-space-answer'&&tpSpaceRun&&screen==='topik-spacing'){","""  if(act==='tp-space-reveal'&&tpSpaceRun&&screen==='topik-spacing'&&!tpSpaceRun.choices.length&&!tpSpaceRun.feedback){
    tpSpaceRun.revealed=true;tpSpaceRender();return true;
  }
  if(act==='tp-space-answer'&&tpSpaceRun&&screen==='topik-spacing'){""")
    rep('    if(!word||run.feedback||!Number.isInteger(picked)||run.choices[picked]===undefined)return true;',"""    const recall=!run.choices.length;
    if(!word||run.feedback||!Number.isInteger(picked)||(recall?(!run.revealed||![0,1].includes(picked)):run.choices[picked]===undefined))return true;""")
    rep('const ok=run.choices[picked]===word.zh;', 'const ok=recall?picked===1:run.choices[picked]===word.zh;')
    return src[:start]+sub+src[end:]
if __name__=='__main__':
    import sys
    Path(sys.argv[2]).write_text(patch(Path(sys.argv[1]).read_text()))
