from pathlib import Path
import sys
for n in sys.argv[1:]:
 p=Path(n);s=p.read_text()
 start=s.index('.bfs-grid .bfs-task.bfs-word-pair')
 end=s.index('.bfs-word-entries button:focus-visible',start)
 s=s[:start]+""".bfs-grid .bfs-task.bfs-word-pair{height:65px;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) clamp(37px,39%,61px);justify-content:stretch;align-items:center;gap:4px;padding:3px 6px 3px 9px;}
.bfs-word-head{display:grid;grid-template-rows:15px minmax(0,1fr);height:100%;min-width:0;}
.bfs-word-head strong{margin:0;line-height:1.05;font-size:14px;}
.bfs-grid .bfs-word-pair>.bfs-full-mascot{width:100%;min-width:0;}
.bfs-word-entries{display:grid;grid-template-rows:repeat(2,minmax(0,1fr));min-height:0;}
.bfs-grid .bfs-word-entries button{display:grid;align-content:center;gap:1px;width:100%;min-width:0;min-height:0;padding:0 1px;border:0;border-radius:6px;background:transparent;color:#40281c;text-align:left;line-height:1.05;font-size:12px;cursor:pointer;box-shadow:none;}
.bfs-grid .bfs-word-entries button:hover,.bfs-grid .bfs-word-entries button:focus-visible{background:#fff8ee;}
.bfs-word-label{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:2px;min-width:0;}
.bfs-word-label b{overflow-wrap:normal;}
.bfs-word-label small{white-space:nowrap;font-size:12px;}
.bfs-word-arrow{color:#6e4033;font-size:1.16em;}
.bfs-word-entries progress{appearance:none;width:100%;height:4px;border:1px solid #cfa99a;border-radius:9px;overflow:hidden;background:#fff7ed;accent-color:#9b5b47;pointer-events:none;}
.bfs-word-entries progress::-webkit-progress-bar{background:#fff7ed;}
.bfs-word-entries progress::-webkit-progress-value{background:#9b5b47;border-radius:9px;}
.bfs-word-entries progress::-moz-progress-bar{background:#9b5b47;border-radius:9px;}
@media(max-width:410px){
.bfs-grid .bfs-task.bfs-word-pair{padding-inline:4px;}
.bfs-grid .bfs-word-entries button{grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:0 2px;}
.bfs-grid .bfs-word-label{display:contents;}
.bfs-word-label b{grid-column:1/3;grid-row:1;white-space:nowrap;}
.bfs-word-label small{grid-column:2/4;grid-row:2;font-size:11px;}
.bfs-word-label small .bfs-word-unit{display:none;}
.bfs-word-arrow{grid-column:3;grid-row:1;}
.bfs-word-entries progress{grid-column:1;grid-row:2;}
}
"""+s[end:]
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b)
 rep("BANA_FOREST_WORD_PAIR_1177: word practice", "BANA_FOREST_WORD_PAIR_COMPACT_1178: word practice")
 rep("head.append(node('strong','單字'),friend);","head.append(node('strong','單字'));")
 rep("card.append(head,choices);grid.append(card);continue;","head.append(choices);card.append(head,friend);grid.append(card);continue;")
 rep("caption.append(node('b',title),node('small',count+'/'+total+' 字'));","const tally=node('small',count+'/'+total);tally.append(node('span',' 字'));tally.lastElementChild.className='bfs-word-unit';\n        caption.append(node('b',title),tally);")
 rep("['daily-word-study','每日必背',p.e.dw.wordPassed","['daily-word-study','每日單字',p.e.dw.wordPassed")
 rep("['topik-word','TOPIK 原單字',p.e.tw.passed","['topik-word','TOPIK 單字',p.e.tw.passed")
 p.write_text(s)
