"""Place the notebook in the former Progress slot, without removing Progress."""
import re
import sys
from pathlib import Path

page = Path(sys.argv[1])
source = page.read_text(encoding='utf-8')
if 'data-fox-workbook-nav' in source:
    raise SystemExit(0)

def bottom_button(tab):
    matches = list(re.finditer(r'<button data-tab="' + tab + r'"[^>]*>.*?</button>', source, re.S))
    if len(matches) != 1:
        raise RuntimeError('Expected one navigation button: ' + tab)
    return matches[0][0]

def replace_img(tag, url):
    return re.sub(r'(<img class="bana-nav-icon-image" src=")[^"]+(")', lambda m: m[1] + url + m[2], tag, count=1)

home, progress = bottom_button('home'), bottom_button('progressHub')
dinosaur = re.search(r'<img class="bana-nav-icon-image" src="([^"]+)"', progress)[1]
fox = Path(__file__).with_name('fox-nav-icon.txt').read_text(encoding='utf-8').strip()
replacement = replace_img(progress, fox).replace('data-tab="progressHub"', 'data-tab="flash" data-fox-workbook-nav').replace(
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
