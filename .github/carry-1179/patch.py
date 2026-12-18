from pathlib import Path
import sys
for base in sys.argv[1:]:
 p=Path(base);s=p.read_text(); a=s.index('@media(max-width:410px){\n.bfs-grid .bfs-task.bfs-word-pair'); z=s.index('.bfs-word-entries button:focus-visible',a)
 s=s[:a]+"""@media(max-width:410px){
.bfs-grid .bfs-task.bfs-word-pair{padding-inline:4px;grid-template-rows:minmax(0,1fr);}
.bfs-grid .bfs-word-pair>.bfs-full-mascot{width:min(100%,57px);}
.bfs-word-head{grid-template-rows:15px minmax(0,1fr);}
.bfs-word-entries{grid-template-rows:repeat(2,minmax(0,1fr));}
.bfs-grid .bfs-word-entries button{grid-template-columns:minmax(0,1fr) auto auto;grid-template-rows:11px 10px;align-items:center;gap:0 2px;line-height:11px;}
.bfs-grid .bfs-word-label{display:contents;}
.bfs-word-label b{grid-column:1/3;grid-row:1;white-space:nowrap;line-height:11px;}
.bfs-grid .bfs-word-label small{grid-column:2/4;grid-row:2;font-size:10px;line-height:10px;}
.bfs-word-label small .bfs-word-unit{display:none;}
.bfs-word-arrow{grid-column:3;grid-row:1;line-height:11px;}
.bfs-grid .bfs-word-entries progress{grid-column:1;grid-row:2;box-sizing:border-box;padding:0;margin:0;height:4px;min-height:0;}
}
"""+s[z:]
 assert s.count('BANA_FOREST_WORD_PAIR_COMPACT_1178')==1
 s=s.replace('BANA_FOREST_WORD_PAIR_COMPACT_1178','BANA_FOREST_WORD_PAIR_MOBILE_1179');p.write_text(s)
