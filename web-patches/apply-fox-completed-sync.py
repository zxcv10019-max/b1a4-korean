"""Append-only Google sync for completed Fox workbook words, not full sessions."""
from pathlib import Path
import sys

here=Path(__file__).resolve().parent
target=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
page=target.read_text()
marker='<script id="bana-fox-completed-sync-core">'

def apply_once(src, old, new):
    if src.count(old)!=1:
        raise RuntimeError('Missing or ambiguous Fox completion sync anchor: '+old[:125])
    return src.replace(old,new,1)

core=(here/'fox-completed-sync-core.js').read_text()
bank=(here/'fox-completed-bank.js').read_text()
cloud=(here/'fox-completed-cloud.js').read_text()

if marker not in page:
    anchor='</script><script>(function(){\'use strict\';\nconst $=id=>document.getElementById(id),defaults={folders:'
    page=apply_once(page,anchor,'</script>'+marker+core+'</script><script>(function(){\'use strict\';\nconst $=id=>document.getElementById(id),defaults={folders:')
    anchor='const refs=uid=>firebaseDb.collection(CLOUD_COLLECTION).doc(uid);'
    page=apply_once(page,anchor,anchor+'\n'+cloud)
    anchor="snap=>ok(snap.exists?snap.data():null,{cache:snap.metadata.fromCache,pending:snap.metadata.hasPendingWrites}),fail)"
    page=apply_once(page,anchor,"snap=>{observeFox(uid,snap);ok(snap.exists?snap.data():null,{cache:snap.metadata.fromCache,pending:snap.metadata.hasPendingWrites})},fail)")
    anchor="firebaseAuth.onAuthStateChanged(user=>{cloudUser=user||null;"
    page=apply_once(page,anchor,"firebaseAuth.onAuthStateChanged(user=>{try{foxProgress.begin(user?.uid||null,localStorage.getItem('banaSyncOwner'));}catch(error){foxProgress.status('無法載入狐狸同步設定；練習本仍保留。');}cloudUser=user||null;")
    anchor='<button type="button" data-sync>立即同步</button>'
    page=apply_once(page,anchor,anchor+'<button type="button" data-fox-sync>同步狐狸單字進度</button>')
    anchor='</div><div id="banaSyncConflict" hidden>'
    page=apply_once(page,anchor,'</div><p id="banaFoxSyncStatus" role="status" aria-live="polite">只同步已背完的單字，不同步故事、答題內容或未完成的練習。</p><div id="banaSyncConflict" hidden>')
    anchor="section.querySelector('[data-sync]').onclick=()=>engine?.sync();"
    # panel() is outside the install closure; delegate via the existing engine event target.
    page=apply_once(page,anchor,anchor+"section.querySelector('[data-fox-sync]').onclick=()=>window.dispatchEvent(new Event('bana-fox-sync-now'));")
    anchor="window.addEventListener('bana-fox-study-updated',()=>foxProgress.changed());"
    page=apply_once(page,anchor,anchor+"\nwindow.addEventListener('bana-fox-sync-now',syncFoxExplicit);")
    anchor="p.querySelector('[data-sync]').disabled=!logged||uiState.kind==='loading';"
    page=apply_once(page,anchor,anchor+"p.querySelector('[data-fox-sync]').disabled=!logged;")
# Skip only exact vocabulary-complete synced groups; a local story can still be resumed.
i=page.index('<script id="fox-script">')
end=page.index('</script>',i)
fox=page[i:end]
if 'window.banaFoxSyncCollect=collectFoxSyncWords;' not in fox:
    anchor='  const oldGraduationStats = getGraduationStats;'
    fox=apply_once(fox,anchor,bank+'\n'+anchor)
    fox=apply_once(fox,'    const completed = finishedWordKeys(folder);',
        '    const completed = finishedWordKeys(folder);\n    for(const progressKey of foxSyncUsedKeys(folder))completed.add(progressKey);')
    fox=apply_once(fox,"saved && saved.phase !== 'complete' && folders.some(f => bankKey(f) === saved.bankId && parseCards(f.content).length)", "saved && saved.phase !== 'complete' && folders.some(f => bankKey(f) === saved.bankId && parseCards(f.content).length && (saved.phase==='story'||!foxSyncedGroup(f,saved.group)))")
    fox=apply_once(fox,"if (data.sessions[id + ':' + index]?.phase !== 'complete') return index;", "if (data.sessions[id + ':' + index]?.phase !== 'complete' && !foxSyncedGroup(bank,index)) return index;")
    fox=apply_once(fox,"if (Number.isInteger(current)) recordFolderPractice('flashcard');", "if (Number.isInteger(current) && !foxSyncedGroup(bank,group)) recordFolderPractice('flashcard');")
    fox=apply_once(fox,"if (session.phase !== 'complete' && !session.story && !session.storyError) generateStory();", "if (session.phase !== 'complete' && !session.story && !session.storyError && (!foxSyncedGroup(bank,group)||session.phase==='story')) generateStory();")
    anchor="    const selector = el('foxGroup');\n    selector.replaceChildren(...Array.from({length:Math.ceil(cards.length / size)}, (_, i) =>\n      new Option('第 ' + (i + 1) + ' 組 · ' + (i * size + 1) + '–' + Math.min((i + 1) * size, cards.length), i)));\n    selector.value = group;"
    fox=apply_once(fox,anchor,'    foxRefreshGroupOptions();')
    fox=apply_once(fox,"&& saved.group < count\n      ? saved.group : nextGroup", "&& saved.group < count && (saved.phase==='story'||!foxSyncedGroup(bank,saved.group))\n      ? saved.group : nextGroup")
    fox=apply_once(fox,"setStatus(); select(target); scrollToNotebook();", "setStatus(); select(target); if(foxSyncedGroup(bank,target)&&session.phase==='study')setStatus('這組單字已同步，現在可以複習；故事進度仍保留在原裝置。'); scrollToNotebook();")
    # The older Fox TOPIK shortcut picks a workbook group, not TOPIK plan progress.
    fox=apply_once(fox,"(_,i)=>i).find(i=>!wordsPassed(data.sessions[id+':'+i]));", "(_,i)=>i).find(i=>!wordsPassed(data.sessions[id+':'+i])&&!foxSyncedGroup(candidate.f,i));")
page=page[:i]+fox+page[end:]
target.write_text(page)
