"""Display each TOPIK word mode's own count; never rewrite previous answers."""
import re
import sys
from pathlib import Path

target = Path(sys.argv[1] if len(sys.argv) > 1 else 'index.html')
page = target.read_text(encoding='utf-8')
opener = '<script id="bana-topik-script">'
a = page.index(opener) + len(opener)
b = page.index('</script>', a)
js = page[a:b]

def replace(old, new):
    global js
    if js.count(old) == 1:
        js = js.replace(old, new, 1)
    elif js.count(new) != 1:
        raise RuntimeError('Missing/duplicate TOPIK mode-progress anchor: ' + old[:130])

replace('function muse17Vocab(startQuiz=false){', '''function muse17ModeProgress(d, words) {
  const keys = new Set(words.map(w=>w.ko));
  const count = list => new Set((Array.isArray(list)?list:[]).filter(k=>keys.has(k))).size;
  // Legacy records without mode metadata were recognition-only (previous migration).
  const recognition = d?.passesByMode ? d.passesByMode.recognition : d?.passed;
  return {recognition:count(recognition),dictation:count(d?.passesByMode?.dictation),total:keys.size};
}
function muse17Vocab(startQuiz=false){''') if 'function muse17ModeProgress(' not in js else None
replace('  const count=d.passed.filter(key=>words.some(w=>w.ko===key)).length;',
        '  const progress=muse17ModeProgress(d,words);')
replace("""    '<span class="tp-fox-count">今日 '+words.length+' 字<b aria-hidden="true"> · </b>已通過 '+count+'/'+words.length+'</span></div>'+""",
        """    '<span class="tp-fox-count">今日 '+words.length+' 字</span></div>'+
    '<div class="tp-fox-mode-progress" role="group" aria-label="今日單字的兩種進度">'+
    '<span data-progress-mode="recognition">認讀 <b>'+progress.recognition+'/'+progress.total+'</b></span>'+
    '<span data-progress-mode="dictation">默寫 <b>'+progress.dictation+'/'+progress.total+'</b></span></div>'+""")
replace("""  d.mode=mode;
  if(!muse17Write()){d.mode=prev;return;}""",
        """  const previousPositions=d.positionsByMode, previousPosition=d.pos;
  d.positionsByMode={...previousPositions,[prev]:previousPosition};
  d.mode=mode;
  d.pos=d.positionsByMode[mode]??0;
  if(!muse17Write()){
    d.mode=prev;d.pos=previousPosition;d.positionsByMode=previousPositions;return;
  }""")
replace('任一種答對就算進今天的進度，切換不會清掉已做的題目。',
        '認讀與默寫各自計分，切換不會清掉已做的題目。')
replace("""<b>今天已通過 '+d.passed.length+'/'+muse17Goal+' 個新字</b>""",
        """<b>'+ (dictation?'默寫':'認讀') +'已通過 '+done.length+'/'+words.length+' 字</b>""")
replace("""<p>今日已通過 '+d.passed.length+'/'+muse17Goal+' 個 · 本模式 '+done.length+'/'+words.length+'</p>""",
        """<p>'+ (dictation?'默寫':'認讀') +'進度 · 本模式 '+done.length+'/'+words.length+'</p>""")
replace('  const stats=muse17WordCount();',
        '  const stats=muse17ModeProgress(muse17Store.wordDays?.[muse17Day()],tdWords(muse17Store.wordDays?.[muse17Day()]));')
replace("""museQuietCount()+'/'+muse17Goal+'；已通過 '+Math.min(stats,muse17Goal)+'/'+muse17Goal+' 字。'""",
        """museQuietCount()+'/'+muse17Goal+'；認讀 '+stats.recognition+'/'+(stats.total||muse17Goal)+'，默寫 '+stats.dictation+'/'+(stats.total||muse17Goal)+'。'""")
replace("""      const read=desc.match(/已讀\\s*([0-9]+\\/[0-9]+)/),pass=desc.match(/已通過\\s*([0-9]+\\/[0-9]+)/);
      if(read)status.append(tpForestChip('已讀 '+read[1]));
      if(pass)status.append(tpForestChip('已通過 '+pass[1]));""",
        """      const read=desc.match(/已讀\\s*([0-9]+\\/[0-9]+)/);
      const recognition=desc.match(/認讀\\s*([0-9]+\\/[0-9]+)/),dictation=desc.match(/默寫\\s*([0-9]+\\/[0-9]+)/);
      if(read)status.append(tpForestChip('已讀 '+read[1]));
      if(recognition)status.append(tpForestChip('認讀 '+recognition[1]));
      if(dictation)status.append(tpForestChip('默寫 '+dictation[1]));""")
replace("""    const done=muse17WordCount();
    words.querySelector('b').textContent='練 30 個新字';
    words.querySelector('small').textContent=(done>=muse17Goal?'✓ ':'')+Math.min(done,muse17Goal)+'/'+muse17Goal+' 字';
    words.dataset.done=String(done>=muse17Goal);""",
        """    const d=muse17Store.wordDays?.[muse17Day()], progress=muse17ModeProgress(d,tdWords(d));
    const total=progress.total||muse17Goal;
    words.querySelector('b').textContent='練 30 個新字';
    words.querySelector('small').textContent='認讀 '+progress.recognition+'/'+total+' · 默寫 '+progress.dictation+'/'+total;
    words.dataset.done=String(progress.total>0&&Math.max(progress.recognition,progress.dictation)>=total);""")
page = page[:a]+js+page[b:]
tag='<style id="bana-topik-mode-progress-style">'
css = """#tpMask .tp-fox-mode-progress{
 display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:3px 0 6px;
}
#tpMask .tp-fox-mode-progress span{
 display:flex;align-items:center;justify-content:center;gap:6px;
 min-width:0;border-radius:999px;border:1px solid #d9e4d0;padding:4px 5px;
 background:#eef3e5;color:#3f5741;font-size:12px;line-height:1.23;white-space:nowrap;
}
#tpMask .tp-fox-mode-progress [data-progress-mode=dictation]{
 border-color:#edd7ce;background:#faebe3;color:#704b42;
}
#tpMask .tp-fox-mode-progress b{font-variant-numeric:tabular-nums}
"""
page = re.sub(re.escape(tag)+r'.*?</style>\s*','',page,flags=re.S)
assert page.count('</head>') == 1
target.write_text(page.replace('</head>',tag+'\n'+css+'</style>\n</head>',1),encoding='utf-8')
