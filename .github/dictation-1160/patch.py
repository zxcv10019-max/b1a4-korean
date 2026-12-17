"""Keep TOPIK dictation's shared answer form mounted while scores are saved."""
from pathlib import Path
import re,sys

def patch(file):
 s=file.read_text(encoding='utf-8')
 def swap(a,b):
  nonlocal s
  if s.count(a)!=1: raise ValueError(f'{file}: anchor {a[:130]!r}, got {s.count(a)}')
  s=s.replace(a,b,1)
 swap('  window.banaChineseMeaning=Object.freeze({compare});', '''  function exact(entered,expected){
    if(!compare(entered,expected))return false;
    const got=alternatives(entered), wanted=alternatives(expected);
    return lexical(entered)===lexical(expected)||(got.length>0&&got.every(word=>wanted.includes(word)));
  }
  window.banaChineseMeaning=Object.freeze({compare,exact});''')
 swap('  const records=new WeakMap();\n  function mount(host,state){','''  // BANA_SHARED_DICTATION_1160
  const records=new WeakMap();
  const wordId=s=>s?.identity??s?.word;
  function mount(host,state){
    const korean=state.language==='ko';''')
 swap("      const override=document.createElement('button');\n      form.dataset.chineseMeaningForm", "      const override=document.createElement('button'), skip=document.createElement('button');\n      form.dataset.chineseMeaningForm")
 swap("      lead.className='bana-meaning-word';lead.lang='ko';lead.htmlFor=state.inputId;", "      lead.className='bana-meaning-word';lead.lang=korean?'zh-Hant':'ko';lead.htmlFor=state.inputId;")
 swap("""      Object.assign(input,{type:'text',id:state.inputId,lang:'zh-Hant',maxLength:160,autocomplete:'off',autocapitalize:'off',spellcheck:false,placeholder:'輸入中文意思'});
      input.setAttribute('aria-label','輸入這個韓文單字的中文意思');input.enterKeyHint='next';""",
 """      Object.assign(input,{type:'text',id:state.inputId,lang:korean?'ko':'zh-Hant',maxLength:korean?120:160,autocomplete:'off',autocapitalize:'off',spellcheck:false,placeholder:korean?'輸入韓文單字':'輸入中文意思'});
      input.setAttribute('aria-label',korean?'輸入這個單字的韓文':'輸入這個韓文單字的中文意思');input.enterKeyHint='next';""")
 swap("      line.append(input,submit);form.append(lead,line,status,override);host.append(form);","""      skip.type='button';skip.className='bana-meaning-override';skip.textContent='想不起來';skip.hidden=true;
      line.append(input,submit);form.append(lead,line,status,override,skip);host.append(form);
      skip.addEventListener('click',()=>r.state.onSkip?.());""")
 swap("      override.addEventListener('pointerdown',preventBlur);override.addEventListener('mousedown',preventBlur);","      override.addEventListener('pointerdown',preventBlur);override.addEventListener('mousedown',preventBlur);\n      skip.addEventListener('pointerdown',preventBlur);skip.addEventListener('mousedown',preventBlur);")
 swap("""        if(!answer){status.textContent='先輸入中文意思。';return;}
        if(s.reference&&s.reference!=='中文資料尚未同步'&&!window.banaChineseMeaning.compare(answer,s.reference)){""",
 """        if(!answer){status.textContent=korean?'先輸入韓文。':'先輸入中文意思。';return;}
        if(!korean&&s.reference&&s.reference!=='中文資料尚未同步'&&!window.banaChineseMeaning.compare(answer,s.reference)){""")
 swap("""        s.onAnswer(answer);
      });
      records.set(host,r={form,lead,input,submit,status,override,pending:null,state:null});""",
 """        const autoAdvance=korean||window.banaChineseMeaning.exact(answer,s.reference);
        s.onAnswer(answer);
        // Only advance once the original grader actually saved an accepted response.
        const saved=r.state;
        if(autoAdvance&&saved!==s&&saved.feedback?.ok===true&&wordId(saved)===wordId(s)&&form.isConnected)saved.onNext();
      });
      records.set(host,r={form,lead,input,submit,status,override,skip,pending:null,state:null});""")
 swap("""    if(!prev||prev.word!==state.word||prev.feedback&&!state.feedback){r.input.value='';r.pending=null;}""",
      """    if(!prev||wordId(prev)!==wordId(state)||prev.feedback&&!state.feedback){r.input.value='';r.pending=null;}""")
 swap("""    r.status.textContent=state.feedback ? (state.feedback.ok?'正確。':'不正確。')+' 參考答案：'+state.feedback.reference:""",
      """    r.status.textContent=state.feedback ? (state.feedback.ok?'正確。':'不正確。參考答案：'+state.feedback.reference):""")
 swap("    r.override.hidden=r.pending===null||!!state.feedback;","    r.override.hidden=korean||r.pending===null||!!state.feedback;\n    r.skip.hidden=!state.onSkip||!!state.feedback;")
 # Retain the form, label and input after the normal grader renders feedback.
 start=s.index("  const heading=result?result.zh:word.zh;",s.index("const tdRereadThreshold"))
 end=s.index("\n};\nmuse17VocabGrade=function(answer)",start)
 s=s[:start]+'''  const questionLabel=isRetry?'重考 · 剩 '+pending.length+' 題':'第一輪 · 剩 '+pending.length+' 題';
  let card=body.querySelector(':scope > .tp17-box[data-topik-korean-form]');
  if(!card||card.dataset.topikKoreanForm!==String(muse17WordDay)){
    body.innerHTML=shell+'<div class="tp17-box" data-topik-korean-form="'+muse17WordDay+'"><p data-korean-progress></p><div data-chinese-meaning-widget></div></div><div class="tp-actions">'+previewButton+'</div>';
    card=body.querySelector('[data-topik-korean-form]');
  }
  card.querySelector('[data-korean-progress]').textContent=questionLabel+' · 本模式 '+done+'/'+rows.length+' 字通過';
  const control=window.banaChineseMeaningInput.mount(card.querySelector('[data-chinese-meaning-widget]'),{
    language:'ko',word:result?.zh||word.zh,identity:result?.ko||word.ko,inputId:'tp17DictationInput',
    feedback:result?{ok:result.correct,reference:result.ko}:null,
    onAnswer:value=>muse17VocabGrade(value),
    onNext:()=>{muse17WordQuestion=null;muse17WordFeedback=null;muse17DrawVocab();}
  });
  control.form.id='tp17DictationForm';
'''.rstrip()+s[end:]
 a=s.index("  const page=tpGroupNode('section','','tp-grouped-dictation');",s.index("function tpGroupDraw"))
 b=s.index("    card.append(tpGroupNode('h4',state.weak.length?",a)
 s=s[:a]+'''  let ui=session.dictationUi;
  if(!ui||ui.page.parentNode!==host){
    const page=tpGroupNode('section','','tp-grouped-dictation');
    page.setAttribute('aria-label','TOPIK 分組默寫');
    const title=tpGroupNode('h3','第 '+(session.index+1)+' 組默寫');
    title.tabIndex=-1;title.id='tpTodayVocabTitle';
    const nav=tpGroupNode('nav','','tp-grouped-nav');
    nav.setAttribute('aria-label','選擇默寫組別');
    const card=tpGroupNode('div','','tp17-box'),progress=tpGroupNode('p');
    const widget=tpGroupNode('div');widget.dataset.chineseMeaningWidget='';
    const summary=tpGroupNode('section');
    card.append(progress,widget,summary);
    page.append(tpGroupButton('‹ 回單字組別',tpGroupBack),title,nav,card);
    host.replaceChildren(page);
    ui=session.dictationUi={page,title,nav,progress,widget,summary};
  }
  const {page,title,nav,progress,widget,summary}=ui;
  const groupButtons=[];
  for(let i=0;i<Math.ceil(all.length/10);i++){
    const words=all.slice(i*10,i*10+10),count=tpGroupStatus(data,words).count;
    const btn=tpGroupButton('第 '+(i+1)+' 組 · '+count+'/'+words.length,()=>tpGroupChoose(session.day,i));
    btn.setAttribute('aria-pressed',String(i===session.index));groupButtons.push(btn);
  }
  nav.replaceChildren(...groupButtons);
  progress.textContent='本組默寫通過 '+state.count+'/'+total+(pending.length?' · 剩 '+pending.length+' 題':'');
  const active=Boolean(session.feedback||pending.length);
  widget.hidden=!active;summary.hidden=active;summary.replaceChildren();
  const card=summary,notice=tpGroupNode('p');
  notice.setAttribute('role','status');
  if(active){
    const f=session.feedback,w=f||pending[0];
    const control=window.banaChineseMeaningInput.mount(widget,{
      language:'ko',word:w.zh,identity:w.ko,inputId:'tp17DictationInput',
      feedback:f?{ok:f.correct,reference:f.ko}:null,
      onAnswer:value=>tpGroupAnswer(session,w,value,control.status),
      onSkip:()=>tpGroupAnswer(session,w,'',control.status),
      onNext:()=>{session.feedback=null;tpGroupDraw(true);}
    });
    control.form.id='tp17DictationForm';
    if(focus&&!f&&document.activeElement!==control.input)control.input.focus({preventScroll:true});
  }else{
    if(widget.contains(document.activeElement))title.focus({preventScroll:true});
'''+s[b:]
 swap("""  page.append(card);host.replaceChildren(page);
  if(focus)(page.querySelector('[data-bana-dictation-next],#tp17DictationInput')||title).focus({preventScroll:true});
}
function tpGroupAnswer""",
 """  if(focus&&!active&&document.activeElement!==title)title.focus({preventScroll:true});
}
function tpGroupAnswer""")
 s,n=re.subn(r'(<meta name="bana-content-version" content=")1159(")',r'\g<1>1160\2',s)
 if n!=1: raise ValueError('Not 1159')
 file.write_text(s,encoding='utf-8')
for file in sys.argv[1:]:patch(Path(file))
