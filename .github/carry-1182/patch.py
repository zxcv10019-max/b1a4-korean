from pathlib import Path
import sys

def patch(s):
 anchor='</style><style id="bana-forest-bottom-nav">'
 assert s.count(anchor)==1 and 'BANA_FOREST_WORD_PAIR_MOBILE_1179' in s
 return s.replace(anchor, '''</style><style id="bana-word-card-fit-1182">
/* BANA_WORD_CARD_FIT_1182: both rows fit the existing card at every width. */
.bfs-grid .bfs-task.bfs-word-pair{
  box-sizing:border-box;grid-template-rows:minmax(0,1fr);
  grid-template-columns:minmax(0,1fr) clamp(37px,39%,61px);
  gap:3px;padding:1px 4px;
}
.bfs-grid .bfs-word-pair>.bfs-full-mascot{width:100%;height:auto;max-height:100%;align-self:center;}
.bfs-grid .bfs-word-pair .bfs-word-head{height:100%;min-height:0;grid-template-rows:15px minmax(0,1fr);}
.bfs-grid .bfs-word-pair .bfs-word-head strong{font-size:14px;line-height:15px;}
.bfs-grid .bfs-word-pair .bfs-word-entries{min-width:0;min-height:0;grid-template-rows:repeat(2,minmax(0,1fr));}
.bfs-grid .bfs-word-pair .bfs-word-entries button{
  height:100%;min-height:0;min-width:0;box-sizing:border-box;
  grid-template-columns:minmax(0,1fr) auto 8px;grid-template-rows:12px 10px;align-content:center;
  align-items:center;gap:0 2px;margin:0;padding:0;
}
.bfs-grid .bfs-word-pair .bfs-word-label{display:contents;}
.bfs-grid .bfs-word-pair .bfs-word-label b{grid-column:1/4;grid-row:1;white-space:nowrap;overflow-wrap:normal;line-height:12px;}
.bfs-grid .bfs-word-pair .bfs-word-label small{grid-column:2/3;grid-row:2;font-size:11px;line-height:10px;}
.bfs-grid .bfs-word-pair .bfs-word-unit{display:none;}
.bfs-grid .bfs-word-pair .bfs-word-arrow{grid-column:3;grid-row:2;width:8px;min-width:0;text-align:center;font-size:0;line-height:12px;justify-self:center;}
.bfs-grid .bfs-word-pair .bfs-word-arrow::after{content:'';display:inline-block;width:4px;height:4px;border:solid currentColor;border-width:1px 1px 0 0;transform:rotate(45deg);vertical-align:middle;}
.bfs-grid .bfs-word-pair .bfs-word-entries progress{
  grid-column:1;grid-row:2;height:4px;min-height:0;box-sizing:border-box;margin:0;padding:0;
}
</style><style id="bana-forest-bottom-nav">''')

if __name__=='__main__':
 Path(sys.argv[2]).write_text(patch(Path(sys.argv[1]).read_text()))
