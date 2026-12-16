#!/usr/bin/env python3
"""Apply day-check keyboard viewport/accessibility changes without touching grading."""
import argparse,pathlib
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('source',type=pathlib.Path)
parser.add_argument('output',type=pathlib.Path)
args=parser.parse_args()
local=pathlib.Path(__file__).resolve().parent
source=args.source.read_text(encoding='utf-8')
if 'BANA_DAILY_CHECK_VISIBLE_KEYBOARD_START' in source:
    args.output.write_text(source,encoding='utf-8')
    raise SystemExit(0)
def once(old,new):
    global source
    if source.count(old)!=1:
        raise ValueError(f'Missing or ambiguous unique anchor: {old[:105]}')
    source=source.replace(old,new,1)
css=(local/'keyboard-visibility.css').read_text(encoding='utf-8')
geometry=(local/'keyboard-geometry.js').read_text(encoding='utf-8')
once('/* Daily check: compact bookmark card, reuses pocket colors and controls. */',
     css+'\n/* Daily check: compact bookmark card, reuses pocket colors and controls. */')
once('  const bwpCheckFrames=new WeakMap();',geometry+'\n  const bwpCheckFrames=new WeakMap();')
once("    let shown=context,word=bwpCheckQuestion(context),composing=false;",
     "    let shown=context,word=bwpCheckQuestion(context),composing=false,imeEnter=false;")
once("""      if((e.key==='Enter'||e.code==='NumpadEnter')&&
        (composing||e.isComposing||e.keyCode===229||e.repeat))e.preventDefault();""",
     """      if(e.key!=='Enter'&&e.code!=='NumpadEnter')return;
      if(e.isComposing||e.keyCode===229){
        // Let the IME confirm its candidate. Do not let that same key submit a question.
        imeEnter=true;
        setTimeout(()=>{imeEnter=false;},0);
        return;
      }
      if(composing||e.repeat)e.preventDefault();""")
once("""      if(composing){
        hint.textContent='請先完成鍵盤上的韓文字，再按下一題。';
        return;
      }
      if(skipAnswer||input.value.trim())bwpCheckAnswer(shown,word,skipAnswer?'':input.value);
      else{hint.textContent='先輸入答案，或按「想不起來」。';input.focus({preventScroll:true});}""",
     """      if(imeEnter)return;
      if(composing){
        hint.dataset.bwpKeyboardMessage='1';
        hint.textContent='請先完成鍵盤上的輸入，再按下一題。';
        return;
      }
      if(skipAnswer||input.value.trim())bwpCheckAnswer(shown,word,skipAnswer?'':input.value);
      else{
        hint.dataset.bwpKeyboardMessage='1';
        hint.textContent='先輸入答案，或按「想不起來」。';input.focus({preventScroll:true});
      }""")
once("""        input.value='';
        submit.textContent=run.answers.length+1===size?'交卷':'下一題 ›';
        hint.textContent=size+' 字都答完再看分數與錯字。';""",
     """        input.value='';
        submit.textContent=run.answers.length+1===size?'交卷':'下一題 ›';
        delete hint.dataset.bwpKeyboardMessage;
        hint.textContent=size+' 字都答完再看分數與錯字。';
        bwpCheckScheduleDock();""")
once("""      form.append(prompt,input,submit,skip,hint);
      bwpCheckBind(context,step,form,prompt,input,submit,skip,hint);
      window.banaDictationKeyboard.bind(form);
      stage.append(step,form);""",
     """      const controls=els('div','bwp-check-actions');
      controls.append(input,submit,skip);
      form.append(prompt,controls,hint);
      const mount=els('div','bwp-check-mount');
      mount.append(form);
      bwpCheckBind(context,step,form,prompt,input,submit,skip,hint);
      bwpCheckAttachDock(form,mount,input);
      window.banaDictationKeyboard.bind(form);
      stage.append(step,mount);""")
args.output.write_text(source,encoding='utf-8')
