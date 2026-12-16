from pathlib import Path
import sys
here=Path(__file__).resolve().parent
target=Path(sys.argv[1]);s=target.read_text()
legacy_delegate="  if(!d||muse17WordState(d)!=='dictation')return tdOldGrade(answer);"
meaning_delegate="  if(!d||muse17WordState(d)!=='dictation')return tdOldGrade.apply(this,arguments);"
if 'BANA_CHINESE_MEANING_DICTATION_V1' in s:
 # The earlier retest installer can refresh this wrapper from its canonical source.
 # Preserve the explicit synonym decision when forwarding recognition to the grader.
 if s.count(legacy_delegate)==1 and meaning_delegate not in s:
  target.write_text(s.replace(legacy_delegate,meaning_delegate,1))
 elif legacy_delegate in s or s.count(meaning_delegate)!=1:
  raise SystemExit('Unexpected TOPIK recognition grading wrapper')
 raise SystemExit(0)
def replace(old,new):
 global s
 if s.count(old)!=1:raise SystemExit(f'Need one anchor: {old[:110]} ({s.count(old)})')
 s=s.replace(old,new,1)
start='<script id="bana-topik-script">(function(){'
replace(start,'<style id="bana-chinese-meaning-style">\n'+(here/'meaning.css').read_text()+'\n</style>\n<script id="bana-chinese-meaning-script">\n// BANA_CHINESE_MEANING_DICTATION_V1\n'+(here/'meaning.js').read_text()+'\n</script>\n'+start)
for old,new in [('認讀意思','默寫中文'),('看韓文，選中文意思','看韓文，寫中文意思'),('看韓文，選意思','看韓文，寫中文意思'),('默寫韓文\':\'選中文意思','默寫韓文\':\'默寫中文')]:
 s=s.replace(old,new)
replace("  if(!result&&muse17WordQuestion?.word!==word.ko)muse17WordQuestion={word:word.ko,choices:dictation?[]:muse17WordChoices(word,pool)};",
"""  if(!result&&muse17WordQuestion?.word!==word.ko)muse17WordQuestion={word:word.ko,choices:[]};
  if(!dictation){
    let card=body.querySelector(':scope > .tp17-box[data-topik-meaning-form]');
    if(!card||card.dataset.topikMeaningForm!==String(muse17WordDay)){
      body.innerHTML=shell+tabs+'<div class="tp17-box" data-topik-meaning-form="'+muse17WordDay+'"><p data-meaning-progress></p><div data-chinese-meaning-widget></div></div>';
      card=body.querySelector('[data-topik-meaning-form]');
    }
    card.querySelector('[data-meaning-progress]').textContent='默寫中文 '+done.length+'/'+words.length+'・和韓文分開算';
    window.banaChineseMeaningInput.mount(card.querySelector('[data-chinese-meaning-widget]'),{
      word:result?.ko||word.ko, inputId:'tp17ChineseMeaningInput', reference:result?.zh||word.zh,
      feedback:result?{ok:result.correct,reference:result.zh}:null,
      onAnswer:(answer,verifiedSynonym=false)=>muse17VocabGrade(answer,verifiedSynonym),
      onNext:()=>{muse17WordQuestion=null;muse17WordFeedback=null;muse17DrawVocab();}
    });
    return;
  }""")
replace("function muse17VocabGrade(answer){","function muse17VocabGrade(answer,verifiedSynonym=false){")
replace(legacy_delegate,meaning_delegate)
replace("  if(dictation&&typeof answer!=='string'||!dictation&&!Number.isInteger(answer))return;",
        "  if(typeof answer!=='string'||!answer.trim())return;")
replace("  const correct=dictation?norm(answer)===norm(word.ko):question.choices[answer]===word.zh;",
        "  const correct=dictation?norm(answer)===norm(word.ko):verifiedSynonym===true||window.banaChineseMeaning.compare(answer,word.zh);")
replace("  const prompt=result?(dictation?result.zh:result.ko):(dictation?word.zh:word.ko);\n  const controls=result?'':dictation?\n",
        "  const prompt=result?result.zh:word.zh;\n  const controls=result?'':\n")
replace("maxlength=\"120\" required><button type=\"submit\" class=\"primary\">確認</button></form>':\n    '<div class=\"tp-options\">'+muse17WordQuestion.choices.map((value,i)=>'<button type=\"button\" data-tp=\"muse17-vocab-answer\" data-i=\"'+i+'\">'+e(value)+'</button>').join('')+'</div>';",
        "maxlength=\"120\" required><button type=\"submit\" class=\"primary\">確認</button></form>';")
replace("""    '<span data-progress-mode="recognition">認讀 <b>'+progress.recognition+'/'+progress.total+'</b></span>'+""",
        """    '<span data-progress-mode="recognition">默寫中文 <b>'+progress.recognition+'/'+progress.total+'</b></span>'+""")
start=s.index('  function bwpMeaningRender(shell,item){')
end=s.index('  function bwpMiniExamplesButton(host){',start)
s=s[:start]+"""  function bwpMeaningRender(shell,item){
    const run=bwpMeaningState,data=load();
    if(!run||run.day!==bwpLessonDay())return;
    const row=run.bubble?bubbleClean(data.bubbleDays?.[run.day]):data.days[run.day];
    const ids=run.bubble?(row?.ids||[]):groupWords(item,run.group);
    const meaning=w=>run.bubble?byWord.get(w)?.[1]:details(item,w)?.[1];
    const count=ids.filter(w=>row?.recognition?.includes(w)).length;
    let card=shell.querySelector('[data-bwp-meaning]');
    if(!card){
      card=els('section','bwp-result bwp-check-card');
      card.dataset.bwpMeaning='1';
      card.append(els('h2','',run.bubble?'泡泡：看韓文，寫中文':'第 '+(run.group+1)+' 組：看韓文，寫中文'),
        els('p','bwp-meaning-progress'),
        button('‹ 回這組單字',()=>{bwpMeaningState=null;if(!run.bubble)view='study';draw(true);},'bwp-review'));
      const part=els('div');
      part.dataset.chineseMeaningWidget='';
      card.append(part);shell.append(card);
    }
    card.querySelector('.bwp-meaning-progress').textContent='默寫中文 '+count+'/'+ids.length+'・與韓文默寫分開';
    const part=card.querySelector('[data-chinese-meaning-widget]');
    const word=run.feedback?.word||run.queue.find(w=>ids.includes(w)&&!row?.recognition?.includes(w));
    if(!word){part.textContent='這組中文默寫完成！';return;}
    const right=meaning(word);
    window.banaChineseMeaningInput.mount(part,{
      word,inputId:'bwpChineseMeaningInput',buttonClass:'bwp-primary',reference:right,
      feedback:run.feedback?{ok:run.feedback.ok,reference:right}:null,
      onNext:()=>{run.feedback=null;draw(true);},
      onAnswer:(value,verifiedSynonym=false)=>{
        if(bwpMeaningState!==run||run.day!==bwpLessonDay()||run.feedback)return;
        const current=load(),saved=run.bubble?bubbleClean(current.bubbleDays?.[run.day]):current.days[run.day];
        if(!saved?.ids.includes(word))return;
        const ok=verifiedSynonym===true||window.banaChineseMeaning.compare(value,right);
        if(ok){
          saved.recognition=[...new Set([...(saved.recognition||[]),word])];
          if(run.bubble)current.bubbleDays[run.day]=saved;
          save(current);bwpQueue(100);
        }
        run.queue=run.queue.filter(x=>x!==word);if(!ok)run.queue.push(word);
        run.feedback={word,ok};draw(true);
      }
    });
  }
"""+s[end:]
replace("""    if(miniHost&&bwpMeaningState){
      shell.replaceChildren();bwpMeaningRender(shell,item);host.replaceChildren(shell);
      const scroller=host.closest('.tp-dialog');if(scroller)scroller.scrollTop=0;
      summary();return;
    }""",
"""    if(bwpMeaningState){
      const prev=host.querySelector(':scope > .bwp-shell:has([data-bwp-meaning])');
      if(prev){bwpMeaningRender(prev,item);summary();return;}
      shell.replaceChildren();bwpMeaningRender(shell,item);host.replaceChildren(shell);
      const scroller=host.closest('.tp-dialog');if(scroller)scroller.scrollTop=0;
      summary();return;
    }""")
replace("""    if(miniHost&&(bubbleView||view!=='check15'&&view!=='check45')){
      const dateKey=bwpLessonDay(),data=load(),cached=bubbleClean(data.bubbleDays?.[dateKey]);
      const ids=bubbleView?(cached?.ids||(dateKey===date()?bwpDailyBubbleIds(data,dateKey,item.ids):[])):groupWords(item);
      if(ids.length)head.append(bwpMeaningButton(bubbleView,ids));
    }""",
"""    if(miniHost&&(bubbleView||view!=='check15'&&view!=='check45')||!miniHost&&!bwpCarryDay&&(bubbleView||view==='study')){
      const dateKey=bwpLessonDay(),data=load(),cached=bubbleClean(data.bubbleDays?.[dateKey]);
      const ids=bubbleView?(cached?.ids||(dateKey===date()?bwpDailyBubbleIds(data,dateKey,item.ids):[])):groupWords(item);
      const activeBubble=bubbleView&&(bubbleFeedback||cached?.started&&cached.passed.length<bubbleSize);
      if(ids.length&&(miniHost||!activeBubble))head.append(bwpMeaningButton(bubbleView,ids));
    }""")
target.write_text(s)
