from pathlib import Path
import sys
for name in sys.argv[1:]:
 p=Path(name)
 s=p.read_text()
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b)
 rep("  function draw(moveFocus = false) {\n    const host = miniHost || $(pageId);", """  // BANA_DAILY_CARRY_SHARED_DICTATION: a past day's existing queue uses the shared input.
  function bwpCarryMount(part,item,moveFocus){
    const day=bwpLessonDay(),group=item.group,result=feedback;
    const word=result?.word||item.queues[group][0];
    const submit=value=>{
      if(!feedback&&bwpCarryDay===day&&bwpLessonDay()===day&&model()[1].group===group)answer(word,value);
    };
    const control=window.banaChineseMeaningInput.mount(part,{
      language:'ko',word:details(item,word)[1],identity:word,inputId:'bwpCarryAnswer',
      buttonClass:'bwp-primary',feedback:result?{ok:result.correct,reference:word}:null,
      onAnswer:submit,onSkip:()=>submit(''),
      onNext:()=>{if(feedback===result&&bwpCarryDay===day){feedback=null;draw(true);}}
    });
    if(moveFocus&&control.input.isConnected&&document.activeElement!==control.input)
      control.input.focus({preventScroll:true});
  }
  function draw(moveFocus = false) {
    const host = miniHost || $(pageId);""")
 rep("    const shell = els('article', 'bwp-shell');\n    const head = els('header', 'bwp-head');", """    const carryQuiz=Boolean(bwpCarryDay&&!bubbleView&&!bwpMeaningState&&view==='quiz'&&(feedback||!groupDone(item)));
    const carryKey=bwpCarryDay+':'+item.group;
    const previous=carryQuiz?host.querySelector('[data-bwp-carry-dictation]'):null;
    if(previous?.dataset.bwpCarryDictation===carryKey){
      const page=previous.closest('.bwp-shell');
      const pill=page.querySelector('.bwp-head .bwp-tag');
      if(pill)pill.replaceWith(progress(item.passed.length));
      const tab=page.querySelector('.bwp-tab[data-group="'+item.group+'"] small');
      if(tab)tab.textContent=groupPassed(item,item.group)+'/10';
      const sync=page.querySelector('[data-bwp-sync]');
      if(sync)sync.textContent=bwpSyncText();
      bwpCarryMount(previous,item,moveFocus);summary();return;
    }
    const shell = els('article', 'bwp-shell');
    const head = els('header', 'bwp-head');""")
 rep("||!miniHost&&!bwpCarryDay&&(bubbleView||view==='study')){","||!miniHost&&(bwpCarryDay&&!['check15','check45'].includes(view)||bubbleView||view==='study')){")
 rep("if(ids.length&&(miniHost||!activeBubble))head.append", "if(ids.length&&(miniHost||bwpCarryDay||!activeBubble))head.append")
 rep("    } else if (feedback) {\n      const box = els('section', 'bwp-result');", """    } else if (carryQuiz) {
      const box=els('section','bwp-result bwp-check-card');
      box.append(els('h2','','看中文，默寫韓文'));
      const part=els('div');part.dataset.chineseMeaningWidget='';
      part.dataset.bwpCarryDictation=carryKey;
      box.append(part);
      shell.append(box,button('先回去看單字',()=>{feedback=null;view='study';draw(true);bwpQueue(100);},'bwp-review'));
    } else if (feedback) {
      const box = els('section', 'bwp-result');""")
 rep('    if (moveFocus && !window.banaDictationKeyboard.focus(host.querySelector(\'#bwpCheckAnswer,#bwpResponse,[data-bwp="next"]\'))) focus(heading);', '''    if(carryQuiz){bwpCarryMount(shell.querySelector('[data-bwp-carry-dictation]'),item,moveFocus);return;}
    if (moveFocus && !window.banaDictationKeyboard.focus(host.querySelector('#bwpCheckAnswer,#bwpResponse,[data-bwp="next"]'))) focus(heading);''')
 p.write_text(s)
