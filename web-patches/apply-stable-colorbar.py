from pathlib import Path
import sys

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');r=Path(__file__).resolve().parent
 if 'bana-stable-colorbar-script' in s:return
 old="if(b.type==='rules')compactRuleEditor(ctx,card,b)});"
 assert s.count(old)==1;s=s.replace(old,"if(b.type==='rules'){compactRuleEditor(ctx,card,b);window.banaStableColorbar?.attach(card)}});",1)
 s=s.replace('</head>','<style id="bana-stable-colorbar-style">'+(r/'stable-colorbar.css').read_text(encoding='utf-8')+'</style>\n</head>',1)
 s=s.replace('</body>','<script id="bana-stable-colorbar-script">'+(r/'stable-colorbar.js').read_text(encoding='utf-8')+'</script>\n</body>',1);p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
