from pathlib import Path
import sys
for f in map(Path,sys.argv[1:]):
 s=f.read_text(encoding='utf-8')
 def replace(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a),str(f))
  s=s.replace(a,b,1)
 assert 'BANA_FOREST_UNIFIED_CHECKLIST' in s
 replace('<meta name="bana-content-version" content="1162">','<meta name="bana-content-version" content="1163">')
 start=s.index("  if(kind==='dialogue'&&p.e.lesson.dialogs.length)")
 end=s.index("\n}\n",start)
 s=s[:start]+'''
  // BANA_FOREST_DIALOGUE_ROUTE_1163: viewing a lesson is not course completion.
  if(kind==='dialogue'){
    const target=p.e.lesson.dialogs.find(x=>dialogues.some(d=>d.id===x.id));
    if(!target){detail.append(node('p','目前沒有可閱讀的當課對話。'));return;}
    detail.append(btn('看當課對話（不計達標）','dialogue-note',()=>{
      if(!dialogues.some(d=>d.id===target.id)||typeof openDialogueReader!=='function'){
        issue='目前讀不到當課對話，學習紀錄未變更。';render();return;
      }
      window.banaTopik?.close?.(false);
      const open=()=>{goPage('dialogue');openDialogueReader(target.id);};
      if(window.banaReaderReturn?.withOrigin)window.banaReaderReturn.withOrigin('dialogue',open);
      else open();
    },p.review));
  }'''.lstrip('\n')+s[end:]
 replace("    if(k==='grammar'||k==='dialogue')return '待 P2｜不計';","    if(k==='dialogue'&&p.e.lesson.dialogs.some(x=>dialogues.some(d=>d.id===x.id)))return '看當課對話';\n    if(k==='grammar'||k==='dialogue')return '待 P2｜不計';")
 f.write_text(s,encoding='utf-8')
