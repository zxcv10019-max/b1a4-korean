from pathlib import Path
import re, sys
path=Path(sys.argv[1])
source=Path(__file__).with_name('daily-check-keyboard.js').read_text(encoding='utf-8').rstrip()
html=path.read_text(encoding='utf-8')
html=re.sub(r'// BANA_DAILY_CHECK_KEYBOARD_START\n.*?// BANA_DAILY_CHECK_KEYBOARD_END\n','',html,flags=re.S)
def replace(old,new):
    global html
    n=html.count(old)
    if n!=1: raise SystemExit(f'Daily check keyboard expected one anchor, got {n}: {old[:100]}')
    html=html.replace(old,new,1)
pairs=[
 ("""    const close=button('返回今日單字',()=>{currentView();draw(true);bwpQueue(100);},'bwp-review');""",
  """    const close=button('返回今日單字',()=>{stage.querySelector('#bwpCheckAnswer')?.blur();currentView();draw(true);bwpQueue(100);},'bwp-review');"""),
 ("""      const skip=button('想不起來',()=>bwpCheckAnswer(context,current,''),'bwp-skip');""",
  """      const skip=els('button','bwp-skip','想不起來');
      skip.type='button';"""),
 ("""      window.banaDictationKeyboard.bind(form);
      form.addEventListener('submit',e=>{
        e.preventDefault();
        if(input.value.trim())bwpCheckAnswer(context,current,input.value);
        else{hint.textContent='先輸入答案，或按「想不起來」。';input.focus();}
      });
      stage.append(step,form);""",
  """      bwpCheckBind(context,step,form,prompt,input,submit,skip,hint);
      window.banaDictationKeyboard.bind(form);
      stage.append(step,form);"""),
 ("""    save(data);draw(true);
  }


  const bubbleWords=""",
  """    save(data);
    if(bwpCheckFinished(run))bwpHost()?.querySelector('#bwpCheckAnswer')?.blur();
    draw(true);
  }


  const bubbleWords="""),
 ("""    const item = restore(), done = isComplete(item);
    // BANA_MINI_COMPLETED_WORDS_V1""",
  """    const item = restore(), done = isComplete(item);
    if(!bubbleView&&(view==='check45'||view==='check15'&&done)&&bwpCheckKeepInput(host,bwpCheckContext(load()),moveFocus)){
      const sync=host.querySelector('[data-bwp-sync]');
      if(sync)sync.textContent=bwpSyncText();
      summary();return;
    }
    // BANA_MINI_COMPLETED_WORDS_V1"""),
 ("""    const back = button('‹ 返回', () => miniHost ? miniBack?.() : goPage(origin), 'bwp-back');""",
  """    const back = button('‹ 返回', () => {
      host.querySelector('#bwpCheckAnswer')?.blur();
      return miniHost ? miniBack?.() : goPage(origin);
    }, 'bwp-back');"""),
]
for old,new in pairs:
    html=html.replace(new,old,1)
anchor='  function bwpCheckDraw(data,shell){'
replace(anchor,source+'\n'+anchor)
for old,new in pairs:
    replace(old,new)
path.write_text(html,encoding='utf-8')
