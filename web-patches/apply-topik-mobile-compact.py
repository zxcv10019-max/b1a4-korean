from pathlib import Path
import re
import sys

page=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
here=Path(__file__).parent
s=page.read_text(encoding='utf-8')
anchor='// BANA_TOPIK_NEXT_GRAMMAR_END'
a='// BANA_MOBILE_COMPACT_START'
b='// BANA_MOBILE_COMPACT_END'
s=re.sub(r'\n'+re.escape(a)+r'.*?'+re.escape(b),'',s,flags=re.S)
assert s.count(anchor)==1
s=s.replace(anchor,anchor+'\n'+a+'\n'+(here/'topik-mobile-compact.js').read_text(encoding='utf-8').strip()+'\n'+b,1)
tag='<style id="bana-mobile-compact-style">'
s=re.sub(re.escape(tag)+r'.*?</style>\s*','',s,flags=re.S)
# Append after the other page themes so the phone-only density rules win.
assert s.count('</body>')==1
s=s.replace('</body>',tag+'\n'+(here/'topik-mobile-compact.css').read_text(encoding='utf-8')+'</style>\n</body>',1)
page.write_text(s,encoding='utf-8')
