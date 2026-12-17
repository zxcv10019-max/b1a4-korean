#!/usr/bin/env python3
"""Use the existing compact, keyboard-preserving answer UI in vocabulary dictation."""
import sys
from pathlib import Path
src,out=map(Path,sys.argv[1:]);s=src.read_text()
def once(old,new):
    global s
    assert s.count(old)==1,(s.count(old),old[:100])
    s=s.replace(old,new,1)

# Extend the existing form's renderer, without changing the Chinese comparator or behavior.
once("    let r=records.get(host);\n    if(!r){","    const korean=state.language==='ko';\n    let r=records.get(host);\n    if(!r){")
once("      form.dataset.chineseMeaningForm='';form.className='bana-meaning-form';form.noValidate=true;\n      lead.className='bana-meaning-word';lead.lang='ko';lead.htmlFor=state.inputId;",
"""      form.dataset.chineseMeaningForm='';form.className='bana-meaning-form';form.noValidate=true;
      if(korean)form.dataset.koreanDictationForm='';
      if(state.formId)form.id=state.formId;
      lead.className='bana-meaning-word';lead.lang=korean?'zh-Hant':'ko';lead.htmlFor=state.inputId;
      if(state.externalPrompt)lead.hidden=true;""")
once("""      Object.assign(input,{type:'text',id:state.inputId,lang:'zh-Hant',maxLength:160,autocomplete:'off',autocapitalize:'off',spellcheck:false,placeholder:'輸入中文意思'});
      input.setAttribute('aria-label','輸入這個韓文單字的中文意思');input.enterKeyHint='next';""",
"""      Object.assign(input,{type:'text',id:state.inputId,lang:korean?'ko':'zh-Hant',maxLength:korean?120:160,autocomplete:'off',autocapitalize:'off',spellcheck:false,placeholder:korean?'輸入韓文':'輸入中文意思'});
      input.setAttribute('aria-label',korean?'輸入這個中文單字的韓文':'輸入這個韓文單字的中文意思');input.enterKeyHint='next';""")
once("      line.append(input,submit);form.append(lead,line,status,override);host.append(form);",
"""      const skip=korean?document.createElement('button'):null;
      if(skip){skip.type='button';skip.className='ghost bana-korean-skip';skip.textContent='想不起來';skip.hidden=true;}
      line.append(input,submit);form.append(lead,line,status,override);if(skip)form.append(skip);host.append(form);""")
once("      override.addEventListener('pointerdown',preventBlur);override.addEventListener('mousedown',preventBlur);",
"""      override.addEventListener('pointerdown',preventBlur);override.addEventListener('mousedown',preventBlur);
      skip?.addEventListener('pointerdown',preventBlur);skip?.addEventListener('mousedown',preventBlur);
      skip?.addEventListener('click',()=>{if(!r.state.feedback)r.state.onSkip?.();});""")
once("        if(!answer){status.textContent='先輸入中文意思。';return;}\n        if(s.reference&&s.reference",
"""        if(!answer){status.textContent=korean?'先輸入韓文。':'先輸入中文意思。';return;}
        if(!korean&&s.reference&&s.reference""")
once("      records.set(host,r={form,lead,input,submit,status,override,pending:null,state:null});",
     "      records.set(host,r={form,lead,input,submit,status,override,skip,pending:null,state:null});")
once("    if(!prev||prev.word!==state.word||prev.feedback&&!state.feedback){r.input.value='';r.pending=null;}",
"""    if(!prev||prev.word!==state.word||prev.questionKey!==state.questionKey||prev.feedback&&!state.feedback){r.input.value='';r.pending=null;}
    if(r.skip){
      r.skip.hidden=typeof state.onSkip!=='function'||!!state.feedback;
      r.submit.dataset.koreanNext=state.feedback?'true':'false';
    }""")
# Recognize the advance label even when staging the Korean patch by itself.
if "r.submit.textContent=state.feedback?'下一題 ›':r.pending!==null?'算錯':'確認';" in s:
    once("r.submit.textContent=state.feedback?'下一題 ›':r.pending!==null?'算錯':'確認';",
         "r.submit.textContent=state.feedback?(state.nextLabel||'下一題 ›'):r.pending!==null?'算錯':'確認';")
for old in [
"    r.status.textContent=state.feedback ? (state.feedback.ok?'正確。':'不正確。 參考答案：'+state.feedback.reference):",
"    r.status.textContent=state.feedback ? (state.feedback.ok?'正確。':'不正確。')+' 參考答案：'+state.feedback.reference:",
]:
    if s.count(old)==1:
        # Preserve the Chinese branch exactly as provided by its independent patch.
        chinese=old.removeprefix("    r.status.textContent=state.feedback ? ").removesuffix(":")
        once(old,"    r.status.textContent=state.feedback ? (korean?(state.feedback.ok?'正確。 ':'不正確。 正確寫法：')+state.feedback.reference:("+chinese+")):")
        break
else:raise AssertionError('unknown feedback anchor')
css_new='''
.bana-meaning-form .bana-korean-skip{min-height:28px;margin-top:5px;padding:3px 10px;font-size:.88em}
.bana-meaning-form .bana-korean-skip[hidden],.bana-meaning-form .bana-meaning-word[hidden]{display:none}
.bana-meaning-form[data-korean-dictation-form] button[type=submit]{min-width:67px}
'''
once("</style>\n<script id=\"bana-chinese-meaning-script\">",css_new+"</style>\n<script id=\"bana-chinese-meaning-script\">")

# The whole-day TOPIK dictation path (not the listening or reading exam).
a=s.index("  const heading=result?result.zh:word.zh;")
z=s.index("\n};\nmuse17VocabGrade=function(answer)",a)
s=s[:a]+"""  const heading=result?result.zh:word.zh;
  const questionLabel=isRetry?'重考 · 剩 '+pending.length+' 題':'第一輪 · 剩 '+pending.length+' 題';
  let card=body.querySelector('[data-topik-korean-practice]');
  if(!card){
    body.innerHTML=shell+'<div class="tp17-box" data-topik-korean-practice><p data-korean-count></p>'+
      '<h3 lang="zh-Hant"></h3><div data-chinese-meaning-widget></div></div><div class="tp-actions">'+previewButton+'</div>';
    card=body.querySelector('[data-topik-korean-practice]');
  }
  card.querySelector('[data-korean-count]').textContent=questionLabel+' · 本模式 '+done+'/'+rows.length+' 字通過';
  card.querySelector('h3').textContent=heading;
  window.banaChineseMeaningInput.mount(card.querySelector('[data-chinese-meaning-widget]'),{
    language:'ko',externalPrompt:true,word:heading,questionKey:result?.ko||word?.ko,formId:'tp17DictationForm',inputId:'tp17DictationInput',
    feedback:result?{ok:result.correct,reference:result.ko}:null,
    nextLabel:pending.length?'下一題 ›':isRetry?'看重考結果 ›':needsReread?'先重讀錯字 ›':'看默寫結果 ›',
    onAnswer:answer=>muse17VocabGrade(answer),
    onNext:()=>prepRouteStart('muse17-vocab-next')
  });"""+s[z:]

# Grouped TOPIK vocabulary; retain the input while grading/advancing, never change grading.
once("function tpGroupDraw(focus=false){",
"""function tpGroupDrawKorean(card,session,state,pending,total){
  let count=card.querySelector('[data-group-korean-count]'),host=card.querySelector('[data-chinese-meaning-widget]');
  if(!host){
    count=tpGroupNode('p');count.dataset.groupKoreanCount='';
    const prompt=tpGroupNode('h4');
    host=tpGroupNode('div');host.dataset.chineseMeaningWidget='';
    const notice=tpGroupNode('p');notice.dataset.groupKoreanNotice='';notice.setAttribute('role','status');
    card.replaceChildren(count,prompt,host,notice);
  }
  count.textContent='本組默寫通過 '+state.count+'/'+total+(pending.length?' · 剩 '+pending.length+' 題':'');
  const w=session.feedback||pending[0],notice=card.querySelector('[data-group-korean-notice]');
  card.querySelector('h4').textContent=w.zh;notice.textContent='';
  return window.banaChineseMeaningInput.mount(host,{
    language:'ko',externalPrompt:true,word:w.zh,questionKey:w.ko,formId:'tp17DictationForm',inputId:'tp17DictationInput',
    feedback:session.feedback?{ok:w.correct,reference:w.ko}:null,
    nextLabel:pending.length?'下一題 ›':'看這組結果 ›',
    onAnswer:value=>tpGroupAnswer(session,w,value,notice),
    onSkip:()=>tpGroupAnswer(session,w,'',notice),
    onNext:()=>{if(tpGroupSession===session&&session.feedback){session.feedback=null;tpGroupDraw(true);}}
  });
}
function tpGroupDraw(focus=false){""")
once("""  const page=tpGroupNode('section','','tp-grouped-dictation');
  page.setAttribute('aria-label','TOPIK 分組默寫');""",
"""  const canType=Boolean(session.feedback||pending.length);
  const prior=host.querySelector('.tp-grouped-dictation');
  if(canType&&prior?._banaGroupedKorean===session){
    for(const [i,b] of [...prior.querySelectorAll('.tp-grouped-nav button')].entries()){
      const words=all.slice(i*10,(i+1)*10);
      b.textContent='第 '+(i+1)+' 組 · '+tpGroupStatus(data,words).count+'/'+words.length;
    }
    tpGroupDrawKorean(prior.querySelector('.tp17-box'),session,state,pending,total);
    return;
  }
  const page=tpGroupNode('section','','tp-grouped-dictation');
  if(canType)page._banaGroupedKorean=session;
  page.setAttribute('aria-label','TOPIK 分組默寫');""")
a=s.index("  const card=tpGroupNode('div','','tp17-box');",s.index("function tpGroupDraw(focus=false){"))
z=s.index("    card.append(tpGroupNode('h4',state.weak.length?",a)
s=s[:a]+"""  const card=tpGroupNode('div','','tp17-box');
  const notice=tpGroupNode('p');notice.setAttribute('role','status');
  if(canType){
    tpGroupDrawKorean(card,session,state,pending,total);
  }else{
    card.append(tpGroupNode('p','本組默寫通過 '+state.count+'/'+total));
"""+s[z:]

# Daily Must normal groups only. Preserve retries, history and the completion screens.
once("  function draw(moveFocus = false) {",
"""  function bwpCoreKorean(shell,item,done){
    let card=shell.querySelector('[data-bwp-korean-core]');
    if(!card){
      card=els('section','bwp-result bwp-check-card');card.dataset.bwpKoreanCore='';
      const part=els('div');part.dataset.chineseMeaningWidget='';
      card.append(els('h2','','第 '+(item.group+1)+' 組：看中文，默寫韓文'),part,
        button('先回去看單字',()=>{view='study';feedback=null;draw(true);bwpQueue(100);},'bwp-review'));
      shell.append(card);
    }
    const word=feedback?.word||item.queues[item.group][0];
    return window.banaChineseMeaningInput.mount(card.querySelector('[data-chinese-meaning-widget]'),{
      language:'ko',word:details(item,word)[1],questionKey:word,inputId:'bwpResponse',buttonClass:'bwp-primary',
      feedback:feedback?{ok:feedback.correct,reference:feedback.word}:null,
      nextLabel:miniHost&&groupDone(item)?'回這組單字 ›':done?'看今日結果 ›':groupDone(item)?'看本組結果 ›':'下一題 ›',
      onAnswer:value=>answer(word,value),
      onSkip:()=>answer(word,''),
      onNext:()=>{if(feedback){feedback=null;draw(true);}}
    });
  }
  function draw(moveFocus = false) {""")
once("""    if(miniHost&&!bubbleView&&!feedback&&view==='quiz'&&groupDone(item))view='study';
    const shell = els('article', 'bwp-shell');""",
"""    if(miniHost&&!bubbleView&&!feedback&&view==='quiz'&&groupDone(item))view='study';
    const coreKorean=!bwpMeaningState&&!bubbleView&&view==='quiz'&&(feedback||!groupDone(item));
    const previousCore=coreKorean&&host.querySelector(':scope > .bwp-shell[data-bwp-korean-key]');
    const coreKey=bwpLessonDay()+':'+item.group;
    if(previousCore?.dataset?.bwpKoreanKey===coreKey){
      previousCore.querySelector('.bwp-head > .bwp-tag')?.replaceWith(progress(item.passed.length));
      const sync=previousCore.querySelector('[data-bwp-sync]');if(sync)sync.textContent=bwpSyncText();
      bwpCoreKorean(previousCore,item,done);summary();return;
    }
    const shell = els('article', 'bwp-shell');""")
a=s.index("    } else if (feedback) {\n      const box = els('section', 'bwp-result');",s.index("  function draw(moveFocus = false) {"))
z=s.index("    } else if (groupDone(item)) {",a)
s=s[:a]+"""    } else if(coreKorean){
      shell.dataset.bwpKoreanKey=coreKey;
      bwpCoreKorean(shell,item,done);
"""+s[z:]
a=s.index("    } else {\n      const current = item.queues[item.group][0];",s.index("  function draw(moveFocus = false) {"))
z=s.index("\n    if(miniHost&&!bwpCarryDay",a)
s=s[:a]+"    }"+s[z:]

# Bubble and the mini window's standalone old-word dictation share the same input
# without introducing new progress stores or changing their grade rules.
once("  function bubbleRender(shell){",
"""  function bwpBubbleKorean(stage,row,today){
    let host=stage.querySelector('[data-chinese-meaning-widget]');
    if(!host){host=els('div');host.dataset.chineseMeaningWidget='';stage.append(host);}
    const word=bubbleFeedback?.[0]||row.queue[0];
    if(!word)return;
    stage.querySelector('[data-bubble-korean-progress]').textContent='已背會 '+row.passed.length+'/10';
    return window.banaChineseMeaningInput.mount(host,{
      language:'ko',word:byWord.get(word)[1],questionKey:word,inputId:'bwpBubbleAnswer',buttonClass:'bwp-primary',
      feedback:bubbleFeedback?{ok:bubbleFeedback[1],reference:word}:null,
      nextLabel:row.passed.length===bubbleSize?'回泡泡單字 ›':'下一題 ›',
      onNext:()=>{if(bubbleFeedback){bubbleFeedback=null;draw(true);}},
      onAnswer:value=>{
        if(bubbleFeedback||!value.trim()||bwpLessonDay()!==today)return;
        const current=load(),latest=bubbleClean(current.bubbleDays?.[today]);
        if(latest?.queue[0]!==word){draw(true);return;}
        const ok=normalize(value)===word,queue=latest.queue.slice(1);
        if(!ok)queue.push(word);
        current.bubbleDays={...current.bubbleDays,[today]:{...latest,queue,passed:ok?[...latest.passed,word]:latest.passed}};
        save(current);
        bubbleFeedback=[word,ok];draw(true);
      }
    });
  }
  function bubbleRender(shell){""")
once("""    stage.append(els('h2','',bubbleTitle),els('p','','已背會 '+row.passed.length+'/10'),back);""",
"""    const progressLine=els('p','','已背會 '+row.passed.length+'/10');
    progressLine.dataset.bubbleKoreanProgress='';
    stage.append(els('h2','',bubbleTitle),progressLine,back);""")
a=s.index("    if(bubbleFeedback){\n      const [word,ok]=bubbleFeedback;",s.index("  function bubbleRender(shell){"))
b=s.index("    }else if(!row.started||row.passed.length===bubbleSize){",a)
s=s[:a]+"""    if(bubbleFeedback||row.started&&row.passed.length<bubbleSize){
      stage.dataset.bwpBubbleKoreanKey=today;
      bwpBubbleKorean(stage,row,today);
"""+s[b:]
a=s.index("    }else{\n      const word=row.queue[0];",s.index("  function bubbleRender(shell){"))
b=s.index("\n    shell.append(stage);",a)
s=s[:a]+"    }"+s[b:]
once("""    if(bubbleView){
      shell.append(tabs);if(!bwpCarryDay&&!miniHost)shell.append(bwpRequiredPanel(host));""",
"""    if(bubbleView){
      const bubbleKey=bwpLessonDay(),prior=host.querySelector(':scope > .bwp-shell');
      const liveBubble=prior?.querySelector('[data-bwp-bubble-korean-key]');
      if(liveBubble?.dataset.bwpBubbleKoreanKey===bubbleKey){
        const row=bubbleClean(load().bubbleDays?.[bubbleKey]);
        if(row&&(bubbleFeedback||row.started&&row.passed.length<bubbleSize)){
          prior.querySelector('.bwp-head > .bwp-tag')?.replaceWith(progress(item.passed.length));
          const indicator=prior.querySelector('[data-bwp-bubble-tab]');
          if(indicator){indicator.querySelector('small').textContent=row.passed.length+'/10';indicator.setAttribute('aria-label','泡泡 10 字・'+row.passed.length+'/10');}
          const sync=prior.querySelector('[data-bwp-sync]');if(sync)sync.textContent=bwpSyncText();
          bwpBubbleKorean(liveBubble,row,bubbleKey);summary();return;
        }
      }
      shell.append(tabs);if(!bwpCarryDay&&!miniHost)shell.append(bwpRequiredPanel(host));""")

a=s.index("  let i=0;\n  function question(){",s.index("function miniReviewDictation(){"))
b=s.index("\n}\nfunction setMiniStudy",a)
s=s[:a]+"""  let i=0,feedback=null;
  body.innerHTML='<div class="tp17-box"><h3>舊字默寫</h3><p>這是複習，不計入今天的新字。</p><div data-chinese-meaning-widget></div></div>';
  const host=body.querySelector('[data-chinese-meaning-widget]');
  function question(){
    const row=words[i];
    if(!row){
      host.innerHTML='<p role="status" tabindex="-1">'+(words.length?'這批複習完成。':'目前沒有可複習的單字。')+'</p>';
      host.firstElementChild.focus();return;
    }
    window.banaChineseMeaningInput.mount(host,{
      language:'ko',word:row.zh,questionKey:row.ko,inputId:'banaMiniReviewInput',
      feedback, nextLabel:i+1<words.length?'下一題 ›':'查看結果 ›',
      onAnswer:value=>{
        if(feedback||!value.trim())return;
        const norm=text=>muse17WordKey(text).replace(/\\s+/gu,'');
        feedback={ok:norm(value)===norm(row.ko),reference:row.ko};question();
      },
      onNext:()=>{if(feedback){i++;feedback=null;question();}}
    });
  }
  question();
  window.banaDictationKeyboard.focus(el('banaMiniReviewInput'));"""+s[b:]
once(".bana-meaning-form[data-korean-dictation-form] button[type=submit]{min-width:67px}",
""".bana-meaning-form[data-korean-dictation-form] button[type=submit]{min-width:67px}
html.bana-mini-study #tpBody [data-korean-dictation-form] :is(input,button[type=submit]){min-height:33px;padding:3px 7px}
html.bana-mini-study #tpBody [data-korean-dictation-form] .bana-meaning-word{margin:0 0 4px}
html.bana-mini-study #tpBody [data-korean-dictation-form] .bana-meaning-status{margin-top:3px}""")
out.write_text(s)
