from pathlib import Path
import re
import sys

page=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
here=Path(__file__).parent
src=page.read_text(encoding='utf-8')
anchor='// BANA_TOPIK_DAILY_FOREST_END'
start='// BANA_TOPIK_QUIZ_STICKERS_START'
stop='// BANA_TOPIK_QUIZ_STICKERS_END'
assert src.count(anchor)==1 and 'function muse17ModeProgress(' in src
src=re.sub(r'\n'+re.escape(start)+r'.*?'+re.escape(stop), '', src, count=1, flags=re.S)
block=(here/'topik-quiz-stickers.js').read_text(encoding='utf-8').strip()
src=src.replace(anchor, anchor+'\n'+start+'\n'+block+'\n'+stop, 1)
tag='<style id="bana-topik-quiz-stickers-style">'
src=re.sub(re.escape(tag)+r'.*?</style>\s*','',src,flags=re.S)
css=(here/'topik-quiz-stickers.css').read_text(encoding='utf-8')
assert src.count('</head>')==1
page.write_text(src.replace('</head>',tag+'\n'+css+'</style>\n</head>',1),encoding='utf-8')
