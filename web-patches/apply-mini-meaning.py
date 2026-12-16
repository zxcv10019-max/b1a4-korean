from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
if 'BANA_MINI_MEANING_V1' in s: raise SystemExit
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
rep("""  if(miniRegular())el('tpBody')?.querySelector('.bana-mini-fox-actions')?.prepend(
    tpGroupButton('默寫這組',()=>miniRender('dictation'),true));""","""  if(miniRegular()){
    const body=el('tpBody'),list=body?.querySelector('#banaMiniFoxRows');
    const controls=tpGroupNode('div','','bana-mini-fox-actions');
    controls.append(tpGroupButton('認讀意思',()=>miniRender('recognition')),tpGroupButton('默寫這組',()=>miniRender('dictation'),true));
    list?.before(controls);
  }""")
rep("""  if(view!=='dictation'||!miniRegular()||!miniRestore)return tpGroupOldMini.apply(this,arguments);""","""  // BANA_MINI_MEANING_V1
  if(view==='recognition'&&miniRegular()&&miniRestore){
    tpGroupOldMini('words');
    miniView='recognition';
    el('tpMask').dataset.miniView='recognition';
    muse17Vocab();
    if(muse17WordState(muse17Store.wordDays[muse17WordDay])!=='recognition')muse17SwitchWordMode('recognition');
    muse17Vocab(true);return;
  }
  if(view!=='dictation'||!miniRegular()||!miniRestore)return tpGroupOldMini.apply(this,arguments);""")
rep("""// Weekly TOPIK words use their own studied days, not the Daily Must bank.""","""const tpMiniMeaningOldDraw=muse17DrawVocab;
muse17DrawVocab=function(){
  const result=tpMiniMeaningOldDraw.apply(this,arguments);
  if(!miniRestore||miniView!=='recognition')return result;
  const body=el('tpBody'),title=body?.querySelector(':scope > h3');
  if(title)title.textContent='看韓文，選中文意思';
  if(!body?.querySelector('[data-mini-meaning-back]')){
    const back=tpGroupButton('‹ 回單字組別',()=>miniRender('words'));
    back.dataset.miniMeaningBack='1';
    body?.prepend(back);
  }
  return result;
};
// Weekly TOPIK words use their own studied days, not the Daily Must bank.""")
rep("""    return {ids,passed,missed,started,queues,redo:only(r.redo).slice(0,maxRedo),custom,""","""    const recognition=only(r.recognition).sort();
    return {ids,passed,missed,started,queues,redo:only(r.redo).slice(0,maxRedo),custom,
      ...(recognition.length?{recognition}:{}),""")
rep("""    return bwpCleanRow({...newer,passed:[...a.passed,...b.passed],missed:[...a.missed,...b.missed],""","""    return bwpCleanRow({...newer,passed:[...a.passed,...b.passed],missed:[...a.missed,...b.missed],
      recognition:[...bwpList(a.recognition),...bwpList(b.recognition)],""")
rep("""    return {ids,passed,started,queue:started?only([...only(row.queue),...ids]).filter(w=>!passed.includes(w)):[]};""","""    const recognition=only(row.recognition).sort();
    return {ids,passed,started,queue:started?only([...only(row.queue),...ids]).filter(w=>!passed.includes(w)):[],
      ...(recognition.length?{recognition}:{})};""")
rep("""out[day]=bubbleClean({...best,passed:[...a.passed,...b.passed],started:a.started||b.started});""","""out[day]=bubbleClean({...best,passed:[...a.passed,...b.passed],started:a.started||b.started,
          recognition:[...bwpList(a.recognition),...bwpList(b.recognition)]});""")
rep("""data.bubbleDays={...data.bubbleDays,[day]:{ids,passed:[],started:true,queue:shuffled(ids)}};""","""data.bubbleDays={...data.bubbleDays,[day]:{...saved,ids,passed:[],started:true,queue:shuffled(ids)}};""")
rep("""  let dailyCover='',miniExamples=false;""","""  let dailyCover='',miniExamples=false,bwpMeaningState=null;
  function bwpMeaningButton(bubble,ids){
    const [data,core]=model();
    const selected=bubble?bubbleClean(data.bubbleDays?.[bwpLessonDay()]):core;
    const n=ids.filter(w=>selected?.recognition?.includes(w)).length;
    return button('認讀意思 '+n+'/'+ids.length,()=>{
      const today=bwpLessonDay();
      bwpMeaningState={day:today,group:core.group,bubble,queue:shuffled(ids),feedback:null};
      if(bubble&&!selected){
        data.bubbleDays={...data.bubbleDays,[today]:{ids,passed:[],started:false,queue:[]}};
        save(data);
      }
      draw(true);
    },'bwp-review');
  }
  function bwpMeaningRender(shell,item){
    const run=bwpMeaningState,data=load();
    if(!run||run.day!==bwpLessonDay())return;
    const row=run.bubble?bubbleClean(data.bubbleDays?.[run.day]):data.days[run.day];
    const ids=run.bubble?(row?.ids||[]):groupWords(item,run.group);
    const meaning=w=>run.bubble?byWord.get(w)?.[1]:details(item,w)?.[1];
    const count=ids.filter(w=>row?.recognition?.includes(w)).length;
    const card=els('section','bwp-result bwp-check-card');
    card.dataset.bwpMeaning='1';
    card.append(els('h2','',run.bubble?'泡泡：看韓文，選中文':'第 '+(run.group+1)+' 組：看韓文，選中文'),
      els('p','','認讀 '+count+'/'+ids.length+'・不算入默寫'),
      button('‹ 回這組單字',()=>{bwpMeaningState=null; if(!run.bubble)view='study';draw(true);},'bwp-review'));
    if(run.feedback){
      const {word,ok}=run.feedback;
      card.append(els('p','',ok?'正確。':'不正確。'),els('strong','',word),els('p','',meaning(word)),
        button('下一題 ›',()=>{run.feedback=null;draw(true);},'bwp-primary'));
    }else{
      const word=run.queue.find(w=>ids.includes(w)&&!row?.recognition?.includes(w));
      if(!word)card.append(els('p','','這組認讀完成！'));
      else{
        const question=els('strong','bwp-prompt',word);question.lang='ko';card.append(question);
        const right=meaning(word);
        const decoys=shuffled([...new Set([...ids.map(meaning),...words.map(w=>w[1])])].filter(x=>x&&x!==right)).slice(0,3);
        const options=els('div','bwp-cover-actions');options.setAttribute('role','group');options.setAttribute('aria-label','中文意思');
        for(const zh of shuffled([right,...decoys]))options.append(button(zh,()=>{
          if(bwpMeaningState!==run||run.day!==bwpLessonDay()||run.feedback)return;
          const current=load(),saved=run.bubble?bubbleClean(current.bubbleDays?.[run.day]):current.days[run.day];
          if(!saved?.ids.includes(word))return;
          const ok=zh===right;
          if(ok){saved.recognition=[...new Set([...(saved.recognition||[]),word])];
            if(run.bubble)current.bubbleDays[run.day]=saved;
            save(current);bwpQueue(100);
          }
          run.queue=run.queue.filter(x=>x!==word);if(!ok)run.queue.push(word);
          run.feedback={word,ok};draw(true);
        },'bwp-review'));
        card.append(options);
      }
    }
    shell.append(card);
  }""")
rep("""    if(bwpCarryDay){
      shell.append(button('回今天的每日必背'""","""    if(bwpMeaningState&&bwpMeaningState.day!==bwpLessonDay())bwpMeaningState=null;
    if(miniHost&&bwpMeaningState){
      bwpMeaningRender(shell,item);host.replaceChildren(shell);summary();return;
    }
    if(bwpCarryDay){
      shell.append(button('回今天的每日必背'""")
rep("""        controls.append(bwpMiniExamplesButton(miniHost));""","""        controls.append(bwpMiniExamplesButton(miniHost),bwpMeaningButton(true,ids));""")
rep("""      stage.append(form);
    }
    shell.append(stage);
  }
  function poolFor""","""      stage.append(form);
      if(miniHost)stage.append(bwpMeaningButton(true,ids));
    }
    shell.append(stage);
  }
  function poolFor""")
rep("""        actions?.append(bwpMiniExamplesButton(host),start);""","""        actions?.append(bwpMiniExamplesButton(host),bwpMeaningButton(false,groupWords(item)),start);""")
rep("""      shell.append(form, button('先回去看單字', () => { view = 'study'; draw(true); bwpQueue(100); }, 'bwp-review'));""","""      shell.append(form, button('先回去看單字', () => { view = 'study'; draw(true); bwpQueue(100); }, 'bwp-review'));
      if(miniHost)shell.append(bwpMeaningButton(false,groupWords(item)));""")
rep("""    leaveMini() {
      if (!miniHost) return;""","""    leaveMini() {
      if (!miniHost) return;
      bwpMeaningState=null;""")
rep("""    bwpCarryDay='';
    bwpGeneration++;""","""    bwpCarryDay='';bwpMeaningState=null;
    bwpGeneration++;""")
rep("""      stage.append(els('p','',ok?'答對了！':'這個字等一下再考'),els('strong','',word),els('p','',byWord.get(word)[1]),
        button('繼續 ›',()=>{bubbleFeedback=null;draw(true);},'bwp-primary'));""","""      // BANA_BUBBLE_ENTER_NEXT_V1
      const next=button('繼續 ›',()=>{bubbleFeedback=null;draw(true);},'bwp-primary');
      next.dataset.bwpBubbleNext='1';window.banaDictationKeyboard.next(next);
      stage.append(els('p','',ok?'答對了！':'這個字等一下再考'),els('strong','',word),els('p','',byWord.get(word)[1]),next);""")
rep("""      let composing=false;
      input.addEventListener('compositionstart',()=>{composing=true;});
      input.addEventListener('compositionend',()=>{composing=false;});
      input.addEventListener('keydown',event=>{if(event.key==='Enter'&&(composing||event.isComposing||event.repeat||event.keyCode===229))event.preventDefault();});
      const submit=els('button','bwp-primary','送出答案');submit.type='submit';
      form.append(label,input,submit);""","""      const submit=els('button','bwp-primary','送出答案');submit.type='submit';
      form.append(label,input,submit);window.banaDictationKeyboard.bind(form);""")
rep("        if(composing||!input.value.trim()||bwpLessonDay()!==today)return;","        if(!input.value.trim()||bwpLessonDay()!==today)return;")
rep("""      if(moveFocus)host.querySelector('#bwpBubbleAnswer')?.focus({preventScroll:true});""","""      if(moveFocus){
        const field=host.querySelector('#bwpBubbleAnswer');
        if(field)field.focus({preventScroll:true});
        else window.banaDictationKeyboard.focus(host.querySelector('[data-bwp-bubble-next]'));
      }""")
p.write_text(s)
