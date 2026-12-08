from pathlib import Path
import sys,re
def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');r=Path(__file__).resolve().parent
 old='function changeSheetReading(b){return banaChangeSheets.html(b.changeSheet)}'
 new="function changeSheetReading(b){return (b.type==='rules'&&b.title?'<h3 class=\"bcs-block-title\">'+rich(b.title,b.titleHighlights||[])+'</h3>':'')+banaChangeSheets.html(b.changeSheet)}"
 if old in s:s=s.replace(old,new,1)
 else:assert new in s,'Sheet title anchor changed'
 for tag,marker,name in [('style','bana-floating-palette-style','floating-palette.css'),('script','bana-floating-palette-script','floating-palette.js')]:
  block='<'+tag+' id="'+marker+'">'+(r/name).read_text(encoding='utf-8')+'</'+tag+'>'
  if marker in s:s=re.sub('<'+tag+' id="'+marker+'">[\\s\\S]*?</'+tag+'>',lambda _:block,s,count=1)
  else:s=s.replace('</head>' if tag=='style' else '</body>',block+('\n</head>' if tag=='style' else '\n</body>'),1)
 p.write_bytes(s.encode('utf-8'))
if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
