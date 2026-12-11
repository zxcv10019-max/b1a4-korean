"""Use the TOPIK playback controls and Korean voice in the existing word banks."""
from pathlib import Path
import re
import sys

here=Path(__file__).resolve().parent
target=Path(sys.argv[1] if len(sys.argv)>1 else "index.html")
page=target.read_text(encoding="utf-8")
marker='<script id="bana-topik-shared-player">'

def once(text, old, new):
    if text.count(old)!=1:
        raise RuntimeError("Expected one match: "+old[:140])
    return text.replace(old,new,1)

def apply_in(text, start, end, fn):
    i=text.index(start)
    j=text.index(end,i)
    return text[:i]+fn(text[i:j])+text[j:]

def topik(s):
    i=s.index("function voice(){")
    j=s.index("function remaining(",i)
    s=s[:i]+"""function voice(){return window.banaTopikPlayer.voice()}
function speak(text,button=null){return window.banaTopikPlayer.play(text,button,{status:el('tpAudioStatus')})}
"""+s[j:]
    s=once(s,"window.speechSynthesis?.cancel();persist();el('tpMask')","window.banaTopikPlayer.stopWithin(el('tpMask'));window.speechSynthesis?.cancel();persist();el('tpMask')")
    s=once(s,"if(act==='play')return speak(q.stimulus);","if(act==='play')return speak(q.stimulus,btn);")
    s=once(s,"if(act==='sound')return speak('안녕하세요. 오늘은 한국어를 공부해요.');","if(act==='sound')return speak('안녕하세요. 오늘은 한국어를 공부해요.',btn);")
    s=once(s,"if(act==='review-audio')return speak(question(btn.dataset.id).stimulus);","if(act==='review-audio')return speak(question(btn.dataset.id).stimulus,btn);")
    s=once(s,"speak(DATA.sets[studyGroup].words[st.pos][0]);","speak(DATA.sets[studyGroup].words[st.pos][0],btn);")
    s=once(s,"speak(DATA.sets[studyGroup].words[st.pos][2]);","speak(DATA.sets[studyGroup].words[st.pos][2],btn);")
    return s

def word_list(s):
    s=once(s,"onclick=\"speakKorean('${jsAttr(c.term)}')\"", "onclick=\"banaTopikPlayer.play('${jsAttr(c.term)}')\"")
    s=once(s,"class=\"wc-icon-btn wc-speak\" title=\"發音\" onclick=\"event.stopPropagation();speakKorean('${jsAttr(c.term)}')\">🔊",
        "class=\"wc-icon-btn wc-speak bana-topik-player-button\" title=\"播放單字\" aria-label=\"播放單字\" onclick=\"event.stopPropagation();banaTopikPlayer.play('${jsAttr(c.term)}',this)\">▶")
    s=once(s,"class=\"wc-icon-btn wc-speak wc-example-speak\" title=\"播放例句發音\" onclick=\"event.stopPropagation();speakKorean('${jsAttr(c.example)}')\">🔊",
        "class=\"wc-icon-btn wc-speak wc-example-speak bana-topik-player-button\" title=\"播放例句\" aria-label=\"播放例句\" onclick=\"event.stopPropagation();banaTopikPlayer.play('${jsAttr(c.example)}',this)\">▶")
    return s

def update_fox(s):
    i=s.index("  function speakStudyWord(")
    j=s.index("  function editCell(",i)
    return s[:i]+"""  function speakStudyWord(text, control) {
    const tick=++listenAttempt;
    window.banaTopikPlayer.play(text,control,{onError:()=>{
      if(tick===listenAttempt && control.isConnected && !el('foxPractice').hidden) {
        setStatus('沒有播出韓文，請再點一次愛心。');
      }
    }});
  }
"""+s[j:]

if marker in page:
    a=page.index(marker)+len(marker)
    b=page.index("</script>",a)
    page=page[:a]+(here/"topik-shared-player.js").read_text()+page[b:]
    page=apply_in(page,'<script id="fox-script">','</script>',lambda script: script if "banaTopikPlayer.play(text,control" in script else update_fox(script))
    target.write_text(page,encoding="utf-8")
    raise SystemExit(0)

start="function renderWordList() {"
page=apply_in(page,start,"\nfunction ",word_list)
page=once(page,"function closeWordList() {","function closeWordList() {\n  window.banaTopikPlayer?.stopWithin(document.getElementById('wordListOverlay'));")
page=once(page,"actions.append(btn('聽發音',()=>speakKorean(w.term)),favorite);","actions.append(banaTopikPlayer.button(w.term,'播放單字'),favorite);")
page=once(page,r"btn('播放',()=>speakKorean(/[\u3400-\u9fff]/.test(t)?w.term:t))",r"banaTopikPlayer.button(/[\u3400-\u9fff]/.test(t)?w.term:t,'播放發音提示')")
page=once(page,"btn('聽例句',()=>speakKorean(e.kr))","banaTopikPlayer.button(e.kr,'播放例句')")
page=once(page,"function closeWord(skipReturn=false){if(!detail)return;","function closeWord(skipReturn=false){if(!detail)return;banaTopikPlayer.stopWithin(detail.mask);")
page=once(page,"$('#wfSpeak').onclick=()=>{const w=word();if(w) speakKorean(w.term)};",
    "$('#wfSpeak').classList.add('bana-topik-player-button');$('#wfSpeak').textContent='▶ 播放單字';$('#wfSpeak').onclick=()=>{const w=word();if(w) banaTopikPlayer.play(w.term,$('#wfSpeak'))};")
page=apply_in(page,'<script id="fox-script">','</script>',update_fox)
tag='<script id="bana-topik-script">'
page=apply_in(page,tag,'</script>',topik)
page=once(page,tag,'<style id="bana-topik-shared-player-style">'+(here/'topik-shared-player.css').read_text()+"</style>\n"+marker+(here/'topik-shared-player.js').read_text()+"</script>\n"+tag)
target.write_text(page,encoding="utf-8")
