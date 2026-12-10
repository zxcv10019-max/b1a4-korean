from pathlib import Path
import runpy
import sys

page = Path(sys.argv[1])
source = page.read_text(encoding='utf-8')
def apply_notebook_navigation():
    runpy.run_path(str(Path(__file__).with_name('apply-fox-navigation.py')), run_name='__main__')

if 'window.banaStartHomeWords=' in source:
    apply_notebook_navigation()
    raise SystemExit(0)

recent_rows = "folders.map((f,i)=>({f,i,record:folderPracticeStats?.[i]})).filter(x=>x.record?.lastStudy&&Number.isFinite(Date.parse(x.record.lastStudy))).sort((a,b)=>Date.parse(b.record.lastStudy)-Date.parse(a.record.lastStudy))"
recent_helper = """
function recentPracticeBanks() {
 return folders.map((f,i)=>({f,i,record:folderPracticeStats?.[i]}))
  .filter(item=>Number.isFinite(Date.parse(item.record?.lastStudy)))
  .sort((a,b)=>Date.parse(b.record.lastStudy)-Date.parse(a.record.lastStudy));
}
window.banaStartHomeWords=function(){
 const recent=recentPracticeBanks().find(({f})=>parseCards(f.content||'').length>0);
 if(recent)quickStartFlash(recent.i);
 else openPicker(-1,quickStartFlash,{wordsOnly:true});
};
"""

edits = (
    ("""onclick="banaHomePractice('flash')" """.rstrip(), 'onclick="banaStartHomeWords()"'),
    ('<strong>單字卡</strong><small>翻面・發音</small>', '<strong>單字練習</strong><small>背單字與本組測驗</small>'),
    ('const rows=' + recent_rows, 'const rows=recentPracticeBanks()'),
    ('function overview(){const grid=', recent_helper + '\nfunction overview(){const grid='),
    ("function model(){const root={key:'root',name:'全部題庫'", "function model(wordsOnly=false){const root={key:'root',name:'全部題庫'"),
    ("if(window.banaIsEmptyAutoPracticeFolder?.(f))return;let p=root;", "if(window.banaIsEmptyAutoPracticeFolder?.(f))return;const count=parseCards(f.content||'').length;if(wordsOnly&&!count)return;let p=root;"),
    ("count:parseCards(f.content||'').length,path:pathFor(f),parent:p", "count,path:pathFor(f),parent:p"),
    ("function openPicker(selected,onSelect){closePicker();const m=model(),focus=", "function openPicker(selected,onSelect,{wordsOnly=false}={}){closePicker();const m=model(wordsOnly),focus="),
    ("selected:Number(selected),onSelect};lockBodyScroll();", "selected:Number(selected),onSelect,wordsOnly};lockBodyScroll();"),
    ("picker.m=model();picker.node=picker.m.root;", "picker.m=model(picker.wordsOnly);picker.node=picker.m.root;"),
)
for before, after in edits:
    if source.count(before) != 1:
        raise RuntimeError(f'Missing or ambiguous home practice marker: {before[:120]}')
    source = source.replace(before, after, 1)

page.write_text(source, encoding='utf-8')

apply_notebook_navigation()
