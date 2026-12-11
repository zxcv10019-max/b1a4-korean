"""Place the notebook in the former Progress slot, without removing Progress."""
import re
import sys
from pathlib import Path

page = Path(sys.argv[1])
source = page.read_text(encoding='utf-8')
def bottom_button(tab):
    matches = list(re.finditer(r'<button data-tab="' + tab + r'"[^>]*>.*?</button>', source, re.S))
    if len(matches) != 1:
        raise RuntimeError('Expected one navigation button: ' + tab)
    return matches[0][0]

def replace_img(tag, url):
    return re.sub(r'(<img class="bana-nav-icon-image" src=")[^"]+(")', lambda m: m[1] + url + m[2], tag, count=1)

def use_original_fox(tag):
    if 'data-fox-handdrawn' in tag:
        return tag
    tag, count = re.subn(r'(<img class="bana-nav-icon-image") src="[^"]+"', r'\1 data-fox-handdrawn', tag, count=1)
    if count != 1:
        raise RuntimeError('Could not locate the vocabulary tab image')
    return tag

# A newer content release already put TOPIK in the former Fox slot.
if 'id="banaTopikBottomNav"' in source:
    if source.count('id="banaTopikBottomNav"') != 1:
        raise RuntimeError('Expected one TOPIK shortcut')
    raise SystemExit(0)

if 'data-fox-workbook-nav' in source:
    current = bottom_button('flash')
    updated = use_original_fox(current)
    if updated != current:
        page.write_text(source.replace(current, updated, 1), encoding='utf-8')
    raise SystemExit(0)

home, progress = bottom_button('home'), bottom_button('progressHub')
dinosaur = re.search(r'<img class="bana-nav-icon-image" src="([^"]+)"', progress)[1]
replacement = use_original_fox(progress).replace('data-tab="progressHub"', 'data-tab="flash" data-fox-workbook-nav').replace(
    'onclick="goBottomTab(\'progressHub\')"', 'onclick="banaStartHomeWords()"').replace('</span>進度', '</span>單字練習本')
source = source.replace(home, replace_img(home, dinosaur), 1).replace(progress, replacement, 1)
source = source.replace('<h2>👤 我的</h2>', '<h2>👤 我的</h2><button type="button" class="ghost" onclick="goPage(\'progressHub\')">學習進度</button>', 1)
picker = 'window.banaStartHomeWords=function(){'
if source.count(picker) != 1:
    raise RuntimeError('Could not locate the existing word bank picker')
source = source.replace(picker, '''window.banaChooseFoxBank=function(){
  openPicker(current,quickStartFlash,{wordsOnly:true});
};
''' + picker, 1)
page.write_text(source, encoding='utf-8')
