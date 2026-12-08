from pathlib import Path
import sys
def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');root=Path(__file__).resolve().parent
 if 'bana-header-sheet-script' in s:return
 old="if(window.banaChangeSheets&&!b.normalRuleMode){const help=el('div','bcs-convert-callout');"
 assert s.count(old)==1;s=s.replace(old,"if(window.banaChangeSheets){const help=el('div','bcs-convert-callout');",1)
 for tag,name in [('style','header-sheet.css'),('script','header-sheet.js')]:
  block='<'+tag+' id="bana-header-sheet-'+tag+'">'+(root/name).read_text(encoding='utf-8')+'</'+tag+'>'
  s=s.replace('</head>' if tag=='style' else '</body>',block+('\n</head>' if tag=='style' else '\n</body>'),1)
 p.write_bytes(s.encode('utf-8'))
if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
