from pathlib import Path
import sys,re
def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');root=Path(__file__).resolve().parent
 if 'bana-restore-rule-mode-script' in s:return
 s=re.sub(r'(?s)<script id="bana-normal-grammar-script">.*?</script>','',s,count=1)
 s=re.sub(r'(?s)<style id="bana-normal-grammar-style">.*?</style>','',s,count=1)
 s=s.replace("if(type==='text'&&['rules','conjugation','comparison'].includes(original.type)&&window.banaNormalGrammar)return banaNormalGrammar.convert(state,index);",'',1).replace("window.banaNormalGrammar?.attach(card);",'',1)
 old="const original=state.blocks[index];if(!TYPES[type]||original.type===type)return original;"
 assert s.count(old)==1
 s=s.replace(old,"const original=state.blocks[index];if(type==='rules'&&window.banaRuleMode&&banaRuleMode.canRestore(original))return banaRuleMode.restore(state,index);if(!TYPES[type]||original.type===type)return original;",1)
 old="card.append(head,body);ctx.list.append(card);"
 assert s.count(old)==1;s=s.replace(old,old+"window.banaRuleMode?.attach(card,b);",1)
 old="function normalizeBlocks(items){return (Array.isArray(items)?items:[]).map((value,order)=>{"
 assert s.count(old)==1;s=s.replace(old,old+"value=window.banaRuleMode?banaRuleMode.recover(value):value;",1)
 old="if(window.banaChangeSheets){const help=el('div','bcs-convert-callout');"
 assert s.count(old)==1;s=s.replace(old,"if(window.banaChangeSheets&&!b.normalRuleMode){const help=el('div','bcs-convert-callout');",1)
 for tag,name in [('style','restore-rule-mode.css'),('script','restore-rule-mode.js')]:
  block='<'+tag+' id="bana-restore-rule-mode-'+tag+'">'+(root/name).read_text(encoding='utf-8')+'</'+tag+'>'
  s=s.replace('</head>' if tag=='style' else '</body>',block+('\n</head>' if tag=='style' else '\n</body>'),1)
 p.write_bytes(s.encode('utf-8'))
if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
