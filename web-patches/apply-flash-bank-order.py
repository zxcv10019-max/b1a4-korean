from pathlib import Path
import sys,json
p=Path(sys.argv[1])
s=p.read_text(encoding='utf-8')
if 'bana-flash-bank-order' in s: raise SystemExit(0)
pairs=json.loads("[[\"if (random || !flashCards.length) flashCards = shuffle(cards);\",\"/* bana-flash-bank-order */\\n  flashCards = random ? shuffle(cards) : cards.slice();\"],[\"<span>FLASHCARDS / 回想練習</span><button type=\\\"button\\\" class=\\\"ghost\\\" onclick=\\\"startFlash(true)\\\">打亂順序 ↻</button>\",\"<span>FLASHCARDS / 回想練習</span><div style=\\\"display:flex;gap:6px;flex-wrap:wrap\\\"><button type=\\\"button\\\" class=\\\"ghost\\\" onclick=\\\"startFlash(false)\\\">題庫順序</button><button type=\\\"button\\\" class=\\\"ghost\\\" onclick=\\\"startFlash(true)\\\">打亂順序 ↻</button></div>\"]]")
for old,new in pairs:
    if old not in s: raise RuntimeError('Flash order anchor missing: '+old)
    s=s.replace(old,new)
p.write_text(s,encoding='utf-8')
