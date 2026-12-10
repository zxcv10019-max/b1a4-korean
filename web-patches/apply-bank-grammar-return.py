from pathlib import Path
import sys

page = Path(sys.argv[1])
source = page.read_text(encoding='utf-8')
if 'function openGrammarFromBankWords(' in source:
    raise SystemExit(0)

grammar_header = '''<header class="bl-page-heading"><button type="button" class="ghost" onclick="goPage('library')">← 返回題庫</button><div class="studio-eyebrow">BANA FOREST / GRAMMAR</div>'''
bank_open = 'window.banaOpenBankLanguage=openBank;'
return_logic = """
let bankGrammarVisit = null;
let bankGrammarVisitId = 0;

function updateBankGrammarBack() {
 const button = document.getElementById('bankGrammarBack');
 const fromWords = !!bankGrammarVisit && location?.id === bankGrammarVisit.folder.languageFolderId
  && history.state?.bankGrammarVisit === bankGrammarVisit.id;
 button.textContent = fromWords ? '← 返回單字' : '← 返回題庫';
 button.onclick = fromWords ? () => history.back() : () => goPage('library');
}

function openGrammarFromBankWords(index) {
 const folder = folders[index];
 if (!folder) return;
 const scroll = document.getElementById('wlStudyView').scrollTop;
 closeWordList();

 const originState = history.state;
 const id = ++bankGrammarVisitId;
 bankGrammarVisit = {id, folder, scroll, originState, language: location};
 history.replaceState({...originState, bankWordsOrigin:id}, '');
 openBank(index, 'grammar');
 // goPage skips the history entry when the previous underlying page was grammar.
 if (history.state?.bankWordsOrigin === id) history.pushState({page:'grammar'}, '');
 history.replaceState({...history.state, bankGrammarVisit:id}, '');
 updateBankGrammarBack();
}

window.addEventListener('popstate', event => {
 const visit = bankGrammarVisit;
 if (!visit || event.state?.bankWordsOrigin !== visit.id) return;
 bankGrammarVisit = null;
 const index = folders.indexOf(visit.folder);
 history.replaceState(visit.originState, '');
 if (index < 0) return;
 event.stopImmediatePropagation();
 location = visit.language;
 const previous = isRestoringNav;
 isRestoringNav = true;
 try { goPage(visit.originState?.page || 'library'); }
 finally { isRestoringNav = previous; }
 openWordList(index);

 const list = document.getElementById('wlStudyView');
 const button = document.querySelector('#banaWordToolbar [data-bank-grammar]');
 button?.focus({preventScroll:true});
 list.scrollTop = visit.scroll;
 requestAnimationFrame(() => {
  if (wlCurrentFolder === index) list.scrollTop = visit.scroll;
 });
}, true);
"""
edits = (
    (grammar_header, grammar_header.replace('class="ghost" onclick=', 'class="ghost" id="bankGrammarBack" onclick=', 1)),
    (bank_open, bank_open + '\n' + return_logic),
    (
        "function heading(type){const page=document.getElementById(type)",
        "function heading(type){if(type==='grammar')updateBankGrammarBack();const page=document.getElementById(type)",
    ),
    (
        "b.onclick=()=>{const i=wlCurrentFolder;closeWordList();openBank(i,type)};line.appendChild(b)",
        """if(type==='grammar')b.dataset.bankGrammar='';
b.onclick=()=>{const i=wlCurrentFolder;if(type==='grammar'){openGrammarFromBankWords(i);return}closeWordList();openBank(i,type)};line.appendChild(b)""",
    ),
)
for before, after in edits:
    if source.count(before) != 1:
        raise RuntimeError(f'Missing or ambiguous bank grammar navigation marker: {before[:110]}')
    source = source.replace(before, after, 1)

page.write_text(source, encoding='utf-8')
