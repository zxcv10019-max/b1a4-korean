from pathlib import Path
import re
import sys

path = Path(sys.argv[1])
html = path.read_text(encoding='utf-8')
html = re.sub(r'<script id="bana-dictation-enter">.*?</script>\n?', '', html, flags=re.S)

helper = """<script id="bana-dictation-enter">
(() => {
  // BANA_DICTATION_ENTER_V1
  function desktop(){
    return !!(window.banaDesktop || window.chrome?.webview ||
      /Windows/i.test(navigator.userAgentData?.platform || navigator.platform) ||
      matchMedia('(hover: hover) and (pointer: fine)').matches);
  }
  function bind(form){
    const field=form?.querySelector('input');
    if(!field || form.dataset.banaDictationEnter)return;
    form.dataset.banaDictationEnter='ready';
    let composing=false;
    field.addEventListener('compositionstart',()=>{composing=true;});
    field.addEventListener('compositionend',()=>{composing=false;});
    field.addEventListener('blur',()=>{composing=false;});
    form.addEventListener('keydown',event=>{
      if(event.key!=='Enter' && event.code!=='NumpadEnter')return;
      if(event.isComposing || event.keyCode===229){
        // Let the real IME confirm its candidate, not an app shortcut.
        return;
      }
      if(event.repeat || composing)event.preventDefault();
    },true);
    form.addEventListener('submit',event=>{
      if(!composing)return;
      event.preventDefault();event.stopImmediatePropagation();
    },true);
  }
  function next(button){
    if(!button || button.dataset.banaDictationNext)return button;
    button.dataset.banaDictationNext='ready';
    button.setAttribute('aria-keyshortcuts','Enter');
    button.addEventListener('keydown',event=>{
      if((event.key==='Enter'||event.code==='NumpadEnter') &&
         (event.repeat||event.isComposing||event.keyCode===229))event.preventDefault();
    });
    return button;
  }
  function focus(target){
    if(!target || !desktop())return false;
    target.focus({preventScroll:true});
    return true;
  }
  window.banaDictationKeyboard=Object.freeze({desktop,bind,next,focus});
})();
</script>
"""

def swap(old, new):
    global html
    if html.count(new) == 1:
        return
    assert html.count(old) == 1, old
    html = html.replace(old, new, 1)

anchor = '<script id="bana-topik-script">'
assert html.count(anchor)==1
html = html.replace(anchor,helper+anchor,1)

# Daily Must shares this renderer between fullscreen and Windows mini.
swap("""      next.dataset.bwp = 'next';
      box.append(label, answer""", """      next.dataset.bwp = 'next';
      window.banaDictationKeyboard.next(next);
      box.append(label, answer""")
swap("""      let composing = false;
      input.addEventListener('compositionstart', () => { composing = true; });
      input.addEventListener('compositionend', () => { composing = false; });
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && (event.isComposing || composing || event.keyCode === 229)) event.preventDefault();
      });
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (composing) return;""", """      window.banaDictationKeyboard.bind(form);
      form.addEventListener('submit', event => {
        event.preventDefault();""")
swap("""    if (moveFocus) focus(heading);
  }
  function startQuiz""", """    if (moveFocus && !window.banaDictationKeyboard.focus(host.querySelector('#bwpResponse,[data-bwp="next"]'))) focus(heading);
  }
  function startQuiz""")

swap("""    card.append(tpGroupButton(pending.length?'下一題':'看這組結果',()=>{session.feedback=null;tpGroupDraw(true);},true));""", """    card.append(window.banaDictationKeyboard.next(tpGroupButton(pending.length?'下一題':'看這組結果',()=>{session.feedback=null;tpGroupDraw(true);},true)));""")
swap("""    let composing=false;
    input.addEventListener('compositionstart',()=>{composing=true;});
    input.addEventListener('compositionend',()=>{composing=false;});
    input.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&(composing||ev.isComposing||ev.keyCode===229))ev.preventDefault();});
    form.addEventListener('submit',ev=>{
      ev.preventDefault();if(composing)return;""", """    form.addEventListener('submit',ev=>{
      ev.preventDefault();""")
swap("""    form.append(label,input,submit);card.append(form,tpGroupButton('想不起來',()=>tpGroupAnswer(session,w,'',notice)),notice);""", """    form.append(label,input,submit);
    window.banaDictationKeyboard.bind(form);
    card.append(form,tpGroupButton('想不起來',()=>tpGroupAnswer(session,w,'',notice)),notice);""")
swap("""  if(focus)(el('tp17DictationInput')||title).focus({preventScroll:true});""", """  if(focus)(page.querySelector('[data-bana-dictation-next],#tp17DictationInput')||title).focus({preventScroll:true});""")
swap("""  session.feedback={...word,correct};prepRefreshDashboard();tpGroupDraw();""", """  session.feedback={...word,correct};prepRefreshDashboard();tpGroupDraw(window.banaDictationKeyboard.desktop());""")

# Today's optional full 30-word paper and the old-word mini test.
swap("""  if(form)form.onsubmit=ev=>{
    ev.preventDefault();
    const answer=el('tp17DictationInput')?.value;
    if(answer?.trim())muse17VocabGrade(answer);
  };
  if(result)body.querySelector('[data-tp="muse17-vocab-next"]')?.focus({preventScroll:true});
};
muse17VocabGrade=function(answer)""", """  if(form)form.onsubmit=ev=>{
    ev.preventDefault();
    const answer=el('tp17DictationInput')?.value;
    if(answer?.trim())muse17VocabGrade(answer);
  };
  window.banaDictationKeyboard.bind(form);
  if(result)window.banaDictationKeyboard.next(body.querySelector('[data-tp="muse17-vocab-next"]'))?.focus({preventScroll:true});
};
muse17VocabGrade=function(answer)""")
swap("""    const form=body.querySelector('form');
    form.onsubmit=event=>{
      event.preventDefault();
      const input=el('banaMiniReviewInput')""", """    const form=body.querySelector('form');
    window.banaDictationKeyboard.bind(form);
    form.onsubmit=event=>{
      event.preventDefault();
      const input=el('banaMiniReviewInput')""")
swap("""      form.after(next);next.focus();
    };
  }
  question();
}
function setMiniStudy""", """      form.after(window.banaDictationKeyboard.next(next));next.focus();
    };
  }
  question();
  window.banaDictationKeyboard.focus(el('banaMiniReviewInput'));
}
function setMiniStudy""")

swap("""  if(act==='muse17-vocab-next'&&handled){
    const rereadTitle=""", """  if((act==='muse17-vocab-next'||act==='muse17-vocab-start')&&handled){
    const rereadTitle=""")
# The weekly assessment intentionally saves/advances with one Enter and never
# reveals correctness before explicit final submission.
swap("""      let composing=false;
      input.addEventListener('compositionstart',()=>{composing=true;});
      input.addEventListener('compositionend',()=>{composing=false;});
      input.addEventListener('keydown',e=>{if(e.key==='Enter'&&(composing||e.isComposing||e.keyCode===229))e.preventDefault();});
      const answer=value=>""", """      const answer=value=>""")
swap("""      form.addEventListener('submit',e=>{e.preventDefault();if(composing)return;if(input.value.trim())answer(input.value);else status.textContent='先輸入韓文，或按「想不起來」。';});
      form.append(label,input,submit);res.append(form,btn('想不起來',()=>answer('')));""", """      form.addEventListener('submit',e=>{e.preventDefault();if(input.value.trim())answer(input.value);else status.textContent='先輸入韓文，或按「想不起來」。';});
      form.append(label,input,submit);
      window.banaDictationKeyboard.bind(form);
      res.append(form,btn('想不起來',()=>answer('')));""")
path.write_text(html,encoding='utf-8')
