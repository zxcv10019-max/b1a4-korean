from pathlib import Path
import re
import sys

page = Path(sys.argv[1])
source = page.read_text(encoding='utf-8')
bank_open = 'window.banaOpenBankLanguage=openBank;'
heading = 'function heading(type)'
return_logic = """
function updateBankGrammarBack() {
 const button = document.getElementById('bankGrammarBack');
 const bank = location?.kind === 'bank'
  ? folders.find(folder => folder.languageFolderId === location.id) : null;
 button.textContent = bank ? '← 返回單字' : '← 返回題庫';
 button.onclick = () => {
  const index = bank ? folders.indexOf(bank) : -1;
  if (index >= 0) openWordList(index);
  else goPage('library');
 };
}
"""

start = source.index(bank_open) + len(bank_open)
end = source.index(heading, start)
source = source[:start] + '\n' + return_logic + source[end:]
if 'id="bankGrammarBack"' not in source:
    anchor = '''<header class="bl-page-heading"><button type="button" class="ghost" onclick="goPage('library')">← 返回題庫</button><div class="studio-eyebrow">BANA FOREST / GRAMMAR</div>'''
    if source.count(anchor) != 1:
        raise RuntimeError('Missing grammar heading marker')
    source = source.replace(anchor, anchor.replace('class="ghost" onclick=', 'class="ghost" id="bankGrammarBack" onclick=', 1), 1)

original_heading = "function heading(type){const page=document.getElementById(type)"
source = source.replace(original_heading, "function heading(type){if(type==='grammar')updateBankGrammarBack();const page=document.getElementById(type)", 1)

toolbar_wrapper = 'const oldWordList=renderWordList;renderWordList=function(){const r=oldWordList.apply(this,arguments);const toolbar='
if toolbar_wrapper in source:
    start = source.index(toolbar_wrapper)
    end = source.index('window.banaDailyExpressionFolder=', start)
    source = source[:start] + source[end:]
story_marker = '<style id="bana-wordlist-story-entry-style">'
if story_marker in source:
    start = source.index(story_marker)
    end = source.index('</script>\n', start) + len('</script>\n')
    source = source[:start] + source[end:]

source = re.sub(r'^#banaWordToolbar \.bana-bank-language-actions[^\n]*\{\n(?:.*\n)*?^\}\n', '', source, flags=re.M)
source = re.sub(r'^#banaWordToolbar \.bana-bank-language-actions[^\n]*\{[^\n]*\}\n', '', source, flags=re.M)

page.write_text(source, encoding='utf-8')
