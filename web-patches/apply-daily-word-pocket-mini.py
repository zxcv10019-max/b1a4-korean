from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_bytes().decode('utf-8')
if '// BANA_DAILY_WORD_POCKET_MINI_V1' in s:sys.exit(0)
def rep(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a),n)
 s=s.replace(a,b)
rep("[['words','背單字'],['dictation','默寫'],['grammar','文法']]","[['words','背單字'],['dictation','默寫'],['grammar','文法'],['daily','每日必背']]")
rep("  if(!miniRestore||!['words','dictation','grammar'].includes(view))return;","""  if(!miniRestore||!['words','dictation','grammar','daily'].includes(view))return;
  if(view==='daily'&&!window.banaDailyWords?.enterMini)view='words';
  if(view!=='daily')window.banaDailyWords?.leaveMini();""")
rep("  if(view==='dictation'&&miniRegular()){","""  if(view==='daily'){
    window.banaDailyWords.enterMini(el('tpBody'),()=>miniRender('words'));
  }else if(view==='dictation'&&miniRegular()){""")
rep("    try{miniRender('words');}catch(error){setMiniStudy(false);throw error;}","""    try{miniRender(el('banaDailyWordsPage')?.classList.contains('active')?'daily':'words');}
    catch(error){setMiniStudy(false);throw error;}""")
rep("  const {previous,screen:priorScreen,focus,overflow,scroll}=miniRestore;","""  window.banaDailyWords?.leaveMini();
  const {previous,screen:priorScreen,focus,overflow,scroll}=miniRestore;""")
rep("""  if(focus?.isConnected)focus.focus({preventScroll:true});
  return true;
}
const miniOriginalQuietDraw""","""  window.banaDailyWords?.refreshFull();
  if(focus?.isConnected)focus.focus({preventScroll:true});
  return true;
}
const miniOriginalQuietDraw""")
rep('#banaDailyWordsPage .bwp-shell',':is(#banaDailyWordsPage,[data-bwp-mini]) .bwp-shell',3)
rep('let origin = \'home\', activeDate = \'\', feedback = null, view = \'\', memory = null, savedLocally = true;',"""let origin = 'home', activeDate = '', feedback = null, view = '', memory = null, savedLocally = true;
  // BANA_DAILY_WORD_POCKET_MINI_V1
  let miniHost = null, miniBack = null;
  function currentView() {
    const [, item] = model(true);
    view = item.started[item.group] ? 'quiz' : 'study';
    feedback = null;
    activeDate = date();
  }
  window.banaDailyWords = {
    enterMini(host, back) {
      if (!host || miniHost === host && host.querySelector('.bwp-shell')) return;
      miniHost = host;
      miniBack = back;
      host.dataset.bwpMini = 'true';
      $(pageId)?.replaceChildren();
      currentView();
      draw(true);
    },
    leaveMini() {
      if (!miniHost) return;
      delete miniHost.dataset.bwpMini;
      miniHost.replaceChildren();
      miniHost = miniBack = null;
    },
    refreshFull() {
      if (!$(pageId)?.classList.contains('active')) return;
      currentView();
      draw();
    }
  };""")
rep("""  function draw(moveFocus = false) {
    const host = $(pageId);
    if (!host || !host.classList.contains('active')) return;""","""  function draw(moveFocus = false) {
    const host = miniHost || $(pageId);
    if (!host || !miniHost && !host.classList.contains('active')) return;""")
rep("    const back = button('‹ 返回', () => goPage(origin), 'bwp-back');",
    "    const back = button('‹ 返回', () => miniHost ? miniBack?.() : goPage(origin), 'bwp-back');")
rep("if ($(pageId).classList.contains('active') && date() !== activeDate) draw();",
    "if ((miniHost || $(pageId).classList.contains('active')) && date() !== activeDate) draw();",2)
p.write_bytes(s.encode('utf-8'))
