from pathlib import Path
import sys

page = Path(sys.argv[1])
source = page.read_text(encoding='utf-8')
if '<style id="bana-bank-page">' in source:
    raise SystemExit(0)

edits = [
    (
        '<button type="button" class="wl-back" onclick="wlBack()">‹</button>',
        '<button type="button" class="wl-back" onclick="wlBack()" aria-label="返回">‹</button>',
    ),
    (
        '<div class="wl-title" id="wlTitle">題庫</div>',
        '<h1 class="wl-title" id="wlTitle">題庫</h1>',
    ),
    (
        '''      <div class="wl-start-row">
        <button type="button" class="wl-start-btn" id="wlStartBtn" onclick="wlStartLearning()">▶ 開始學習</button>
      </div>
      <div id="graduationPanel" class="graduation-panel"></div>''',
        '''      <section class="wl-bank-overview" aria-labelledby="wlProgressTitle">
        <div class="wl-overview-heading">
          <h2 id="wlProgressTitle">題庫進度</h2>
          <button type="button" class="wl-start-btn" id="wlStartBtn" onclick="wlStartLearning()">▶ 開始學習</button>
        </div>
        <div id="graduationPanel" class="graduation-panel"></div>
      </section>''',
    ),
    (
        '<label class="bana-word-search"><span>搜尋單字</span><input id="banaWordSearch" type="search" placeholder="輸入韓文或中文" oninput="banaWordQuery=this.value;renderWordList()"></label>',
        '<div class="bana-word-search"><input id="banaWordSearch" type="search" aria-label="搜尋單字" placeholder="搜尋韓文或中文" oninput="banaWordQuery=this.value;renderWordList()"></div>',
    ),
    (
        '''  box.classList.toggle("graduated", stats.graduated);
  box.innerHTML = `
    <div class="graduation-title">🏆 題庫畢業進度</div>''',
        '''  box.classList.toggle("graduated", stats.graduated);
  const rulesOpen = box.querySelector(".wl-progress-rules")?.open;
  box.innerHTML = `''',
    ),
    (
        '''    <div style="margin-top:10px;font-weight:800;color:#74816c;">筆試通關標準：80%　${stars ? `<span class="star-rating">${stars}</span>` : ""}</div>''',
        '''    <details class="wl-progress-rules"${rulesOpen ? " open" : ""}>
      <summary>通關規則</summary>
      <p>筆試通關標準 80%　${stars ? `<span class="star-rating">${stars}</span>` : ""}</p>
    </details>''',
    ),
    (
        "    box.querySelector('.graduation-title').after(row);",
        "    box.prepend(row);",
    ),
    (
        'row.after(help);',
        '''box.querySelector('.wl-progress-rules').append(help);''',
    ),
    (
        'help.after(extra)',
        "box.querySelector('.wl-progress-rules').before(extra)",
    ),
    (
        "b.textContent=type==='grammar'?'這個題庫的文法':type==='dialogue'?'這個題庫的對話':'這個題庫的日常用語';",
        "b.textContent=type==='grammar'?'文法':type==='dialogue'?'對話':'日常用語';",
    ),
    (
        "b.textContent='🌱 這個題庫的故事';",
        "b.textContent='故事';",
    ),
]

for before, after in edits:
    if source.count(before) != 1:
        raise RuntimeError(f'Missing or ambiguous bank page marker: {before[:110]}')
    source = source.replace(before, after, 1)

style = """
<style id="bana-bank-page">
#wordListOverlay{background:#f8f6ed}
#wordListOverlay>.wl-header{
  max-width:none;padding:7px max(12px,calc((100% - 1120px)/2));
  background:#fffdf5;border-bottom:1px solid #e4e7d8;
}
#wordListOverlay>.wl-header .wl-title{font-size:15px;color:#385441}
#wordListOverlay>.wl-header .wl-back,#wordListOverlay>.wl-header .wl-settings-btn{border-radius:10px;background:#edf1e6}
#wlStudyView{max-width:1144px;padding:0 12px}
#wlStudyView .wl-bank-overview{
  margin:10px 0;padding:10px 12px 6px;
  border:1px solid #dce5d5;border-radius:14px;background:#edf2e7;
}
#wlStudyView .wl-overview-heading{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
#wlProgressTitle{margin:0;font-size:14px;line-height:1.35;color:#385441}
#wlStudyView .wl-start-btn{
  width:auto;min-height:38px;margin:0;padding:6px 12px;border-radius:9px;
  background:#45674c;color:#fffdf6;font-size:13px;line-height:1.4;box-shadow:none;
}
#wlStudyView #graduationPanel{
  grid-template-columns:repeat(4,minmax(0,1fr));gap:5px 7px;margin:7px 0 0;padding:0;
  background:transparent;border:0;box-shadow:none;
}
#wlStudyView #graduationPanel .graduation-row{
  display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 6px;align-items:center;
  margin:0;padding:6px 8px;border-radius:8px;background:#fffdf5;color:#52674f;font-size:12px;
}
#wlStudyView #graduationPanel .graduation-bar{grid-row:2;grid-column:1/-1;height:4px;margin:0;background:#dce5d5}
#wlStudyView #graduationPanel .graduation-fill{background:#789775}
#wlStudyView #graduationPanel .graduation-fill.gold{background:#aa8143}
#wlStudyView .wl-progress-rules,#wlStudyView .bws-other-practice{grid-column:1/-1;min-width:0;margin:0}
#wlStudyView .wl-progress-rules summary{min-height:26px;padding:4px 0;color:#52674f;font-size:11px;cursor:pointer}
#wlStudyView .wl-progress-rules p{margin:0 0 5px;color:#52674f;font-size:11px;line-height:1.6}
#wlStudyView .bws-other-practice .graduation-row{margin-bottom:4px}
#wlStudyView #graduationPanel .graduation-badge{margin:0;padding:7px;font-size:13px}
#banaWordToolbar{
  display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 8px;
  margin:0;padding:9px;border:1px solid #e5e6d9;border-radius:13px;background:#fffdf6;
}
#banaWordToolbar .bana-word-search{width:100%;min-width:0}
#banaWordToolbar .bana-word-search input{width:100%;min-height:38px;padding:6px 9px;border-radius:8px;font-size:13px}
#banaWordToolbar .bana-word-pages{width:auto;min-width:0;justify-content:flex-end;font-size:11px}
#banaWordToolbar .bana-word-pages>span:first-child{margin:0;overflow-wrap:anywhere}
#banaWordToolbar .bana-bank-language-actions{
  grid-column:1/-1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:0;padding:0;
}
#banaWordToolbar .bana-bank-language-actions button{
  width:100%;min-width:0;min-height:36px;padding:3px 4px;margin:0;white-space:normal;
  border:1px solid #e4e7d8;border-radius:8px;background:#f7f7ee;color:#4d664a;font-size:12px;
}
#banaWordToolbar .bana-bank-language-actions [data-bws-wordlist]{background:#e9f0e2;border-color:#d4dfcf}
#banaWordToolbar #bnWordFilters{
  grid-column:1/-1;min-width:0;margin:0;padding:6px 0 0;border-top:1px solid #e7e9de;
}
#banaWordToolbar #bnWordFilters button{min-height:32px;padding:3px 9px;color:#52674f}
#banaWordToolbar #bnWordFilters button[aria-pressed=true]{background:#e1eadb;color:#36523d;border-color:#c6d5bf}
#wlBody.wf-bank-word-grid{
  max-width:none;padding-top:8px;grid-template-columns:repeat(2,minmax(0,1fr));
}
#wlBody .word-card.wf-bank-word.bn-compact-word{
  grid-template-columns:2.2ch minmax(0,1fr) 32px;gap:0 6px;
  min-height:70px!important;padding:3px 4px 3px 7px!important;
}
#wlBody .bn-compact-word .wc-main{display:contents}
#wlBody .bn-compact-word .wc-term-row{grid-column:2;grid-row:1}
#wlBody .bn-compact-word .wc-def{grid-column:2;grid-row:2;align-self:start}
#wlBody .bn-compact-word .wc-icon-btn{grid-column:3;grid-row:2}
#wlBody .bn-compact-word .wc-icon-btn,#wlBody .bn-compact-word .wf-word-heart{width:32px;height:32px}
#wlBody .bn-compact-word .bn-open-word{min-height:32px}
@media(min-width:900px){
  html:not(.bana-android) #wlBody.wf-bank-word-grid{grid-template-columns:repeat(4,minmax(0,1fr))}
}
#wlBody #bnWordFilterEmpty{margin:4px 0;padding:10px;color:#52674f}
@media(max-width:560px){
  #wlStudyView #graduationPanel{grid-template-columns:repeat(2,minmax(0,1fr))}
  #banaWordToolbar .bana-word-pages{max-width:90px}
}
</style>
"""
if source.count('</body>') != 1:
    raise RuntimeError('Bank page needs one body closing tag')

page.write_text(source.replace('</body>', style + '</body>', 1), encoding='utf-8')
