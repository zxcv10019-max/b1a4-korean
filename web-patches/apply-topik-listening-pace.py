"""Slow the built-in TOPIK listening player, not its vocabulary or official links."""
from pathlib import Path
import sys

page = Path(sys.argv[1] if len(sys.argv) > 1 else 'index.html')
html = page.read_text(encoding='utf-8')
review_audio = "if(act==='review-audio')return speak(question(btn.dataset.id).stimulus,btn);"
pace_review_audio = "if(act==='review-audio')return speakListeningPractice(question(btn.dataset.id).stimulus,btn);"
assert html.count(review_audio) + html.count(pace_review_audio) == 1
html = html.replace(review_audio, pace_review_audio, 1)

# The shared-player generator replaces its whole script on every build.
# The TOPIK call-site marker can survive even when the player has reverted.
def change(before, after):
    global html
    if html.count(after) == 1:
        return
    assert html.count(after) == 0 and html.count(before) == 1, before[:150]
    html = html.replace(before, after, 1)



change(
    '''    const old=active;active=null;
    setState(old.button,null);''',
    '''    const old=active;active=null;
    clearTimeout(old.gapTimer);
    setState(old.button,null);''',
)
change(
    '''    const token={button,status};
    active=token;''',
    '''    const token={button,status,gapTimer:null};
    const spokenRate=Number.isFinite(options.rate)?options.rate:rate;
    const parts=options.parts?.length?options.parts:[{text,after:0}];
    active=token;''',
)
change(
    '''      const u=new SpeechSynthesisUtterance(text);
      u.lang='ko-KR';if(chosen)u.voice=chosen;u.rate=rate;
      u.onend=e=>finish(e,false);
      u.onerror=e=>finish(e,true);
      setState(button,'playing');
      sayStatus(status,'播放中…',false);
      engine.speak(u);''',
    '''      const speakPart=i=>{
        if(active!==token)return;
        if(button&&!button.isConnected){stop();return}
        try{
          const u=new SpeechSynthesisUtterance(parts[i].text);
          u.lang='ko-KR';if(chosen)u.voice=chosen;u.rate=spokenRate;
          u.onend=e=>{
            if(active!==token)return;
            if(i+1===parts.length)finish(e,false);
            else token.gapTimer=setTimeout(()=>speakPart(i+1),parts[i].after);
          };
          u.onerror=e=>finish(e,true);
          engine.speak(u);
        }catch(error){finish(error,true);return false}
        return true;
      };
      setState(button,'playing');
      sayStatus(status,'播放中…',false);
      if(!speakPart(0))return false;''',
)
change(
    "function speak(text,button=null){return window.banaTopikPlayer.play(text,button,{status:el('tpAudioStatus')})}",
    r"""function speak(text,button=null){return window.banaTopikPlayer.play(text,button,{status:el('tpAudioStatus')})}
// BANA_TOPIK_LISTENING_PACE_V1
// A lower speech-engine rate plus explicit phrasing for the original questions.
// Speaker tags are transcript labels, not part of the spoken Korean.
const tpListeningPracticeRate=.72, tpListeningSentenceGap=240, tpListeningTurnGap=500;
function tpListeningPracticeParts(text){
  const chunks=String(text||'').split(/(?:^|\s)(?:가|나|남자|여자)\s*[:：]\s*/u);
  const parts=[];
  for(const turn of chunks.map(value=>value.trim()).filter(Boolean)){
    const sentences=turn.split(/(?<=[.!?。！？])\s+/u).map(value=>value.trim()).filter(Boolean);
    sentences.forEach((sentence,i)=>parts.push({text:sentence,after:i===sentences.length-1?tpListeningTurnGap:tpListeningSentenceGap}));
  }
  return parts;
}
function speakListeningPractice(text,button){
  const parts=tpListeningPracticeParts(text);
  return window.banaTopikPlayer.play(parts.map(x=>x.text).join(' '),button,{
    status:el('tpAudioStatus'),rate:tpListeningPracticeRate,parts
  });
}""",
)
change("if(act==='play')return speak(q.stimulus,btn);", "if(act==='play')return speakListeningPractice(q.stimulus,btn);")
change("if(act==='sound')return speak('안녕하세요. 오늘은 한국어를 공부해요.',btn);",
       "if(act==='sound')return speakListeningPractice('안녕하세요. 오늘은 한국어를 공부해요.',btn);")
change("function drawExam(){const a=state.attempt;", "function drawExam(){window.banaTopikPlayer.stopWithin(el('tpBody'));const a=state.attempt;")
change("function home(){window.speechSynthesis?.cancel();screen='home';", "function home(){window.banaTopikPlayer.stopWithin(el('tpBody'));window.speechSynthesis?.cancel();screen='home';")
page.write_text(html,encoding='utf-8')
