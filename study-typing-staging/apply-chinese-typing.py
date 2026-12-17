#!/usr/bin/env python3
"""Turn only the choice-based vocabulary meanings into free written answers."""
import sys
from pathlib import Path
src,out=map(Path,sys.argv[1:])
s=src.read_text()
def once(old,new):
    global s
    assert s.count(old)==1,(s.count(old),old[:100])
    s=s.replace(old,new,1)

once("r.submit.textContent=state.feedback?'下一題 ›':r.pending!==null?'算錯':'確認';",
     "r.submit.textContent=state.feedback?(state.nextLabel||'下一題 ›'):r.pending!==null?'算錯':'確認';")

once("r.status.textContent=state.feedback ? (state.feedback.ok?'正確。':'不正確。')+' 參考答案：'+state.feedback.reference:",
     "r.status.textContent=state.feedback ? (state.feedback.ok?'正確。':'不正確。 參考答案：'+state.feedback.reference):")

start=s.index("  const choices=run.choices",s.index("function tpSpaceRender(){"))
end=s.index("\n}\nconst tpSpacePreviousDraw",start)
s=s[:start]+"""  let page=host.querySelector('.tp-space-page[data-tp-space-typed]');
  if(!page||page._banaSpaceRun!==run){
    host.innerHTML='<section class="tp-space-page" data-tp-space-typed>'+top+'<article class="tp-space-word">'+
      '<small data-space-progress></small><div data-chinese-meaning-widget></div><p data-space-storage role="status"></p></article></section>';
    page=host.querySelector('[data-tp-space-typed]');page._banaSpaceRun=run;
  }
  page.querySelector('[data-space-progress]').textContent='本輪 '+(run.pos+1)+'/'+run.words.length+' · 到期舊字';
  const storage=page.querySelector('[data-space-storage]');
  storage.textContent=run.feedback?'下次回訪：'+tpSpaceLabel(run.feedback.due):'';
  window.banaChineseMeaningInput.mount(page.querySelector('[data-chinese-meaning-widget]'),{
    word:current.ko,inputId:'tpSpaceChineseAnswer',reference:current.zh,
    nextLabel:run.pos+1<run.words.length?'下一個 ›':'查看結果 ›',
    feedback:run.feedback?{ok:run.feedback.ok,reference:current.zh}:null,
    onNext:()=>prepRouteStart('tp-space-next'),
    onAnswer:(answer,verifiedSynonym=false)=>{
      if(tpSpaceRun!==run||screen!=='topik-spacing'||run.words[run.pos]!==current||run.feedback||!answer.trim())return;
      if(run.day!==muse17Day()){prepRouteStart('tp-space-open');return;}
      const ok=verifiedSynonym===true||window.banaChineseMeaning.compare(answer,current.zh);
      if(!tpSpaceRecord(current.ko,ok,run.day)){storage.textContent='這筆複習未能儲存，請再試一次。';return;}
      run.feedback={ok,due:run.day+tpSpaceIntervals[ok?Math.min(current.step+1,tpSpaceIntervals.length-1):0]};
      if(ok)run.correct++;else run.wrong++;tpSpaceRender();
    }
  });"""+s[end:]
once("tpSpaceRun={day,pool,words,pos:0,correct:0,wrong:0,feedback:null,choices:words.length?muse17WordChoices(words[0],pool):[]};",
     "tpSpaceRun={day,words,pos:0,correct:0,wrong:0,feedback:null};")
start=s.index("  if(act==='tp-space-answer'&&tpSpaceRun")
end=s.index("  if(act==='tp-space-next'",start)
s=s[:start]+s[end:]
once("    r.choices=r.words[r.pos]?muse17WordChoices(r.words[r.pos],r.pool):[];\n","")

start=s.index("  function translateOptions(word) {")
end=s.index("  const mistakeBook",start)
s=s[:start]+s[end:]
once("  function gradeReview(entry, correct) {","  function gradeReview(entry, correct, redraw=true) {")
once("    reviewResult = correct;\n    paintMistakeBook();","    reviewResult = correct;\n    if(redraw)paintMistakeBook();")
once("    if (entry.kind !== 'spell') {\n      const prompt",
"""    if(entry.kind==='translate'){
      const host=element('div');host.dataset.chineseMeaningWidget='';
      detail.append(host,button('回錯題列表',()=>startReview(null)));
      mistakeBook.append(detail);
      const draw=()=>window.banaChineseMeaningInput.mount(host,{
        word:entry.prompt,inputId:'foxReviewChineseAnswer',reference:entry.answer,buttonClass:'fox-main',
        nextLabel:reviewResult?'回錯題列表 ›':'再試一次 ›',
        feedback:reviewResult===null?null:{ok:reviewResult,reference:entry.answer},
        onAnswer:(answer,verifiedSynonym=false)=>{
          if(reviewId!==entry.id||reviewResult!==null||!answer.trim())return;
          gradeReview(entry,verifiedSynonym===true||window.banaChineseMeaning.compare(answer,entry.answer),false);
          draw();
        },
        onNext:()=>startReview(reviewResult?null:entry.id)
      });
      draw();return;
    }
    if (entry.kind !== 'spell') {
      const prompt""")

once("  function result(correct, item) {","  function result(correct, item, waitForNext=false) {")
once("""    save();
    paint();
    scrollToNotebook();
    if (session.phase === 'quiz' && session.round[session.pos]?.step === 'spell') el('foxPlay')?.click();
  }
  const normalize""","""    save();
    if(!waitForNext)showNextFoxStep();
  }
  function showNextFoxStep(){
    paint();scrollToNotebook();
    if(session.phase==='quiz'&&session.round[session.pos]?.step==='spell')el('foxPlay')?.click();
  }
  const normalize""")
start=s.index("      const header = element('h3', '選出中文意思')")
end=s.index("\n    }\n  }\n  function promptForStory",start)
s=s[:start]+"""      const host=element('div');host.dataset.chineseMeaningWidget='';
      const sameSession=session;let feedback=null,nextUsed=false;
      stage.append(element('h3','看韓文，寫中文意思'),host);
      const draw=()=>window.banaChineseMeaningInput.mount(host,{
        word:word.term,inputId:'foxChineseAnswer',reference:word.definition,buttonClass:'fox-main',feedback,
        onAnswer:(answer,verifiedSynonym=false)=>{
          if(session!==sameSession||!host.isConnected||feedback||!answer.trim())return;
          const ok=verifiedSynonym===true||window.banaChineseMeaning.compare(answer,word.definition);
          if(!ok)trackWordMistake(word,'translate');
          feedback={ok,reference:word.definition};
          result(ok,item,true);draw();
        },
        onNext:()=>{if(session===sameSession&&host.isConnected&&feedback&&!nextUsed){nextUsed=true;showNextFoxStep();}}
      });
      draw();"""+s[end:]

once("/* ---- 一題一題（App 模式）：大字題目＋羅馬拼音＋進度條＋選擇題卡片 ---- */",
"""/* Use a stable input node so the keyboard can stay open across submit and advance. */
function renderWrittenSingleMeaning(q,c,i,total,saved,answeredCount,correctCount){
  let shell=q.querySelector('[data-bana-single-written]');
  if(!shell){
    q.innerHTML='<div class="oo-quiz-shell" data-bana-single-written>'+
      '<div class="oo-quiz-topline"><div data-written-question></div><div data-written-count></div></div>'+
      '<div class="oo-quiz-progress-track"><div class="oo-quiz-progress-fill"></div></div>'+
      '<div class="oo-quiz-roman" data-written-roman></div><div data-chinese-meaning-widget></div>'+
      '<div class="btns" data-written-nav style="justify-content:space-between;margin-top:14px"></div></div>';
    shell=q.querySelector('[data-bana-single-written]');
  }
  shell.querySelector('[data-written-question]').textContent='第 '+(i+1)+' / '+total+' 題・'+c.label;
  shell.querySelector('[data-written-count]').textContent='已作答 '+answeredCount+'／'+total;
  shell.querySelector('.oo-quiz-progress-fill').style.width=Math.round(answeredCount/total*100)+'%';
  shell.querySelector('[data-written-roman]').innerHTML=esc(romanizeHangul(c.prompt))+
    (/[가-힣]/.test(String(c.prompt))?addSpeakButtonHtml(c.prompt):'');
  shell.querySelector('[data-written-nav]').innerHTML=
    '<button type="button" class="ghost" '+(i===0?'disabled':'')+' onclick="renderSingleTestQuestion('+(i-1)+')">‹ 上一題</button>'+
    '<button type="button" class="ghost" '+(i>=total-1?'disabled':'')+' onclick="renderSingleTestQuestion('+(i+1)+')">下一題 ›</button>';
  const host=shell.querySelector('[data-chinese-meaning-widget]'), answer=c.answer||c.definition||'';
  window.banaChineseMeaningInput.mount(host,{
    word:c.prompt,inputId:'singleChineseAnswer',reference:answer,
    feedback:saved?{ok:saved.ok,reference:answer}:null,
    nextLabel:i<total-1?'下一題 ›':'查看成績 ›',
    onAnswer:(value,verifiedSynonym=false)=>{
      if(currentQIndex===i&&testCards[i]===c&&!testResults[i]&&value.trim())
        submitSingleTestChoice(value,true,verifiedSynonym);
    },
    onNext:()=>{if(currentQIndex===i&&testCards[i]===c&&testResults[i])goToNextTestQuestion();}
  });
  document.getElementById("score").textContent=answeredCount?`正確：${correctCount} ／ 已作答 ${answeredCount}`:"";
  const prog=document.getElementById("testProgress");
  if(prog)prog.innerHTML=testCards.map((_,idx)=>{
    const r=testResults[idx], cls='bubble'+(r?(r.ok?' done':' wrong'):'')+(idx===i?' current':'');
    return `<div class="${cls}" onclick="renderSingleTestQuestion(${idx})" style="cursor:pointer;">${idx+1}</div>`;
  }).join('');
}

/* ---- 一題一題（App 模式）：題目＋羅馬拼音＋進度條 ---- */""")
once("""  // Mixed mode alternates question directions; distractors stay in this question's target language.""",
"""  if(c.mode==='koToZh'){renderWrittenSingleMeaning(q,c,i,total,saved,answeredCount,correctCount);return;}
  // Mixed mode alternates question directions; distractors stay in this question's target language.""")
once("""function submitSingleTestChoice(choice) {
  const i = currentQIndex;
  const c = testCards[i];
  const ans = c.answer || c.definition || "";
  const ok = choice === ans;""",
"""function submitSingleTestChoice(choice,written=false,verifiedSynonym=false) {
  const i = currentQIndex;
  const c = testCards[i];
  const ans = c.answer || c.definition || "";
  if(written&&(c.mode!=='koToZh'||testResults[i]||!String(choice).trim()))return;
  const ok = written?(verifiedSynonym===true||window.banaChineseMeaning.compare(choice,ans)):choice===ans;""")
out.write_text(s)
