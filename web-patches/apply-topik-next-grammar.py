from pathlib import Path
import re
import sys
page=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
here=Path(__file__).parent
s=page.read_text(encoding='utf-8')
anchor='// BANA_TOPIK_QUIZ_STICKERS_END'
a='// BANA_TOPIK_NEXT_GRAMMAR_START'
b='// BANA_TOPIK_NEXT_GRAMMAR_END'
s=re.sub(r'\n'+re.escape(a)+r'.*?'+re.escape(b),'',s,flags=re.S)
assert s.count(anchor)==1
s=s.replace(anchor,anchor+'\n'+a+'\n'+(here/'topik-next-grammar.js').read_text(encoding='utf-8').strip()+'\n'+b,1)
tag='<style id="bana-topik-next-grammar-style">'
s=re.sub(re.escape(tag)+r'.*?</style>\s*','',s,flags=re.S)
assert s.count('</head>')==1
s=s.replace('</head>',tag+'\n'+(here/'topik-next-grammar.css').read_text(encoding='utf-8')+'</style>\n</head>',1)
page.write_text(s,encoding='utf-8')
