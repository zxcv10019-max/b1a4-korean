from pathlib import Path
import json
import re
import sys

page = Path(sys.argv[1] if len(sys.argv) > 1 else 'index.html')
here = Path(__file__).parent
source = page.read_text(encoding='utf-8')
rows = [line.split('\t') for line in (here / 'daily-word-pocket.tsv').read_text(encoding='utf-8').splitlines() if line.strip()]
assert len(rows) >= 30 and all(len(row) == 4 and all(row) for row in rows)
assert len({row[0] for row in rows}) == len(rows)
script = (here / 'daily-word-pocket.js').read_text(encoding='utf-8')
assert script.count('__BANA_WORD_POCKET_DATA__') == 1
script = script.replace('__BANA_WORD_POCKET_DATA__', json.dumps(rows, ensure_ascii=False).replace('<','\\u003c'))
start = '<!-- BANA_DAILY_WORD_POCKET_START -->'
end = '<!-- BANA_DAILY_WORD_POCKET_END -->'
source = re.sub(re.escape(start) + r'.*?' + re.escape(end) + r'\n?', '', source, flags=re.S)
page_anchor = '      <section id="practiceHub" class="page">'
assert source.count(page_anchor) == 1
section = '<section id="banaDailyWordsPage" class="page" aria-labelledby="bwpTitle"></section>'
source = source.replace(page_anchor, start + '\n' + section + '\n' + end + '\n' + page_anchor, 1)
assert source.count('</body>') == 1
css = (here / 'daily-word-pocket.css').read_text(encoding='utf-8')
source = source.replace('</body>', start + '\n<style id="bwpStyles">\n' + css + '</style>\n<script id="bwpScript">\n' + script + '</script>\n' + end + '\n</body>', 1)
page.write_text(source, encoding='utf-8')
