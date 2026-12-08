from pathlib import Path
import sys
def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');root=Path(__file__).resolve().parent
 if 'bana-normal-grammar-script' in s:return
 old="const original=state.blocks[index];if(!TYPES[type]||original.type===type)return original;"
 assert s.count(old)==1;s=s.replace(old,"const original=state.blocks[index];if(type==='text'&&['rules','conjugation','comparison'].includes(original.type)&&window.banaNormalGrammar)return banaNormalGrammar.convert(state,index);if(!TYPES[type]||original.type===type)return original;",1)
 old="card.append(head,body);ctx.list.append(card);"
 assert s.count(old)==1;s=s.replace(old,old+"window.banaNormalGrammar?.attach(card);",1)
 for tag,name in [('style','normal-grammar.css'),('script','normal-grammar.js')]:
  block='<'+tag+' id="bana-normal-grammar-'+tag+'">'+(root/name).read_text(encoding='utf-8')+'</'+tag+'>'
  s=s.replace('</head>' if tag=='style' else '</body>',block+('\n</head>' if tag=='style' else '\n</body>'),1)
 p.write_bytes(s.encode('utf-8'))
if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
