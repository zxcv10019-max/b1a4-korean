from pathlib import Path
import re
import sys
page=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
here=Path(__file__).parent
src=page.read_text(encoding='utf-8')
anchor='// BANA_TOPIK_REVIEW_GUIDE_END'
a='// BANA_TOPIK_RESET_DAY_START'
b='// BANA_TOPIK_RESET_DAY_END'
src=re.sub(r'\n'+re.escape(a)+r'.*?'+re.escape(b),'',src,flags=re.S)
assert src.count(anchor)==1
src=src.replace(anchor,anchor+'\n'+a+'\n'+(here/'topik-reset-day.js').read_text(encoding='utf-8').strip()+'\n'+b,1)
tag='<style id="bana-topik-reset-day-style">'
src=re.sub(re.escape(tag)+r'.*?</style>\s*','',src,flags=re.S)
assert src.count('</body>')==1
src=src.replace('</body>',tag+'\n'+(here/'topik-reset-day.css').read_text(encoding='utf-8')+'</style>\n</body>',1)
page.write_text(src,encoding='utf-8')
