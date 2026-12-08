from pathlib import Path
import sys
def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');r=Path(__file__).resolve().parent
 if 'bana-shared-translations-script' in s:return
 for tag,name in [('style','shared-translations.css'),('script','shared-translations.js')]:
  block='<'+tag+' id="bana-shared-translations-'+tag+'">'+(r/name).read_text(encoding='utf-8')+'</'+tag+'>'
  s=s.replace('</head>' if tag=='style' else '</body>',block+('\n</head>' if tag=='style' else '\n</body>'),1)
 p.write_bytes(s.encode('utf-8'))
if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
