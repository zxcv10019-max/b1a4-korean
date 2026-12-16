// BANA_DAILY_CHECK_KEYBOARD_START
  const bwpCheckFrames=new WeakMap();
  function bwpCheckQuestion(context){
    const {run}=context;
    const answered=new Set(run.answers.map(x=>x[0]));
    return run.ids.find(ko=>!answered.has(ko));
  }
  function bwpCheckLatest(context){return JSON.stringify([context.kind,context.day,context.run.round,context.run.ids]);}
  function bwpCheckKeepInput(host,context,moveFocus){
    if(!context.run||bwpCheckFinished(context.run))return false;
    const form=host.querySelector('#bwpCheckAnswer')?.form;
    const frame=form&&bwpCheckFrames.get(form);
    if(!frame||frame.round!==bwpCheckLatest(context))return false;
    const word=bwpCheckQuestion(context);
    if(!word)return false;
    // Cloud refreshes of this same round do not clear an in-progress composition.
    if(!frame.composing())frame.update(context,word);
    if(moveFocus&&document.activeElement!==frame.input)window.banaDictationKeyboard.focus(frame.input);
    return true;
  }
  function bwpCheckBind(context,step,form,prompt,input,submit,skip,hint){
    let shown=context,word=bwpCheckQuestion(context),composing=false;
    const track=e=>{composing=e.type==='compositionstart';};
    input.addEventListener('compositionstart',track);
    input.addEventListener('compositionend',track);
    input.addEventListener('blur',()=>{composing=false;});
    form.addEventListener('keydown',e=>{
      if((e.key==='Enter'||e.code==='NumpadEnter')&&
        (composing||e.isComposing||e.keyCode===229||e.repeat))e.preventDefault();
    },true);
    const keepFocus=e=>{
      if(document.activeElement===input&&e.button===0&&e.isPrimary!==false)e.preventDefault();
    };
    for(const control of [submit,skip]){
      // Cancel the pointer's default focus transfer, not its click. Leave Tab/Enter accessible.
      control.addEventListener('pointerdown',keepFocus);
      control.addEventListener('mousedown',keepFocus);
    }
    const advance=(skipAnswer=false)=>{
      if(composing){
        hint.textContent='請先完成鍵盤上的韓文字，再按下一題。';
        return;
      }
      if(skipAnswer||input.value.trim())bwpCheckAnswer(shown,word,skipAnswer?'':input.value);
      else{hint.textContent='先輸入答案，或按「想不起來」。';input.focus({preventScroll:true});}
    };
    form.addEventListener('submit',event=>{event.preventDefault();advance();});
    skip.addEventListener('click',()=>advance(true));
    bwpCheckFrames.set(form,{
      round:bwpCheckLatest(context),input,composing:()=>composing,
      update(next,nextWord){
        const moved=word!==nextWord;
        shown=next;word=nextWord;
        if(!moved)return;
        // Change the question, not the input DOM node; Android keeps its existing keyboard open.
        const {run,pool,size}=next;
        step.textContent='第 '+(run.answers.length+1)+' / '+size+' 題・看中文寫韓文';
        prompt.textContent=pool.find(row=>row[0]===nextWord)?.[1]||'中文資料尚未同步';
        input.value='';
        submit.textContent=run.answers.length+1===size?'交卷':'下一題 ›';
        hint.textContent=size+' 字都答完再看分數與錯字。';
      }
    });
  }
// BANA_DAILY_CHECK_KEYBOARD_END
