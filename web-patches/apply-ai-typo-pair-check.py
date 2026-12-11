from pathlib import Path
import sys

path = Path(sys.argv[1])
s = path.read_text(encoding='utf-8')
src = Path(__file__).with_name('ai-typo-pair-check.js').read_text(encoding='utf-8')
marker = '/* BANA_AI_TYPO_PAIR_CHECK_START */'
if marker in s:
    start = s.index(marker)
else:
    start = s.index('function aiCheckFolderTypos(btnEl) {')
end = s.index('function aiGenerateFolderExamples(btnEl) {', start)
s = s[:start] + src + s[end:]
start = s.index('function renderTypoCheckResults() {')
end = s.index('function dismissTypoFix(i) {', start)
s = s[:start] + '''function renderTypoCheckResults() {
  ensureTypoCheckModal();
  const wrap = document.getElementById("typoCheckResultsWrap");
  const scan = banaTypoScan;
  const notice = '<p id="banaTypoNotice" role="status">'+esc(banaTypoNotice)+'</p>';
  const next = scan && scan.known && scan.pending.length && !scan.started
    ? '<button type="button" class="ghost" onclick="banaContinueTypoFromModal(this)">繼續用 AI 檢查其他單字</button>' : '';
  if (!typoCheckItems.length) {
    wrap.innerHTML = notice + (!banaTypoNotice ? '<div class="empty" style="padding:20px 0;">沒有發現明顯的拼寫或詞義問題。</div>' : '') + next;
  } else {
    wrap.innerHTML = notice + typoCheckItems.map((item, i) => `
      <div class="sen-grammar-card" style="margin-bottom:10px;">
        <div style="font-weight:900;">${esc(item.original)}${item.suggestion?` → <span style="color:#3f7a1f;">${esc(item.suggestion)}</span>`:''}</div>
        <div style="font-size:12px;color:var(--muted);margin-top:4px;">${item.kind==='meaning'?'詞義不符':'拼寫'}${item.issue?'：'+esc(item.issue):''}</div>
        <div class="btns" style="margin-top:8px;">
          ${item.suggestion?`<button type="button" class="primary cute-btn" style="font-size:12px;padding:6px 12px;" onclick="applyTypoFix(${i})">✅ 套用修正</button>`:''}
          <button type="button" class="ghost" style="font-size:12px;padding:6px 12px;" onclick="dismissTypoFix(${i})">忽略</button>
        </div>
      </div>`).join("") + next;
  }
  document.getElementById("typoCheckMask").classList.add("show");
}
function applyTypoFix(i) {
  const item = typoCheckItems[i];
  if(!item||!item.suggestion)return;
  const card = banaTypoCard(item);
  typoCheckItems.splice(i,1);
  if(card&&banaTypoScan?.folder===current){
    card.term=item.suggestion;
    renderCardEditor();serializeEditorCards();
  }else{
    banaTypoNotice='題庫內容已變更，這項舊建議未套用。';
  }
  renderTypoCheckResults();
}
''' + s[end:]
path.write_text(s, encoding='utf-8')
