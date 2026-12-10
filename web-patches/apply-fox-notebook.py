from pathlib import Path
import sys

path = Path(sys.argv[1])
source = path.read_text(encoding='utf-8')
notebook = Path(__file__).with_name('fox-notebook.html').read_text(encoding='utf-8')
script_marker = '<script id="fox-script">'
if script_marker in source:
    start = source.index('<style id="fox-style">')
    script_start = source.index(script_marker, start)
    end = source.index('</script>\n', script_start) + len('</script>\n')
    path.write_text(source[:start] + notebook + source[end:], encoding='utf-8')
    raise SystemExit(0)

edits = [
    ("function startFlash(random) {\n  const cards", "function startFlash(random) {\n  if (window.banaStartFoxNotebook && document.getElementById(\"flash\").classList.contains(\"active\")) {\n    window.banaStartFoxNotebook();\n    return;\n  }\n  const cards"),
    ("if (!flashPage || !flashPage.classList.contains(\"active\")) return;", "if (window.banaStartFoxNotebook || !flashPage || !flashPage.classList.contains(\"active\")) return;"),
    ("function quickStartFlash(i) {\n  loadFolder(i);\n  goPage(\"flash\");\n  startFlash();\n}", "function quickStartFlash(i) {\n  loadFolder(i);\n  goPage(\"flash\");\n}"),
    ("goPage(\"flash\"); startFlash(); }", "goPage(\"flash\"); }"),
    ("function goPage(id) {\n  const prevActive", "function goPage(id) {\n  if (id !== \"test\") foxTestCards = null;\n  const prevActive"),
    ("let flashCards = [], flashIndex = 0, testCards = [], matchCards = [];", "let flashCards = [], flashIndex = 0, testCards = [], matchCards = [];\nlet foxTestCards = null;"),
    ("function resetViews() {\n  flashCards", "function resetViews() {\n  foxTestCards = null;\n  flashCards"),
    ("function makeTest() {\n  const cards = getCards();", "function makeTest() {\n  const cards = foxTestCards || getCards();"),
    ("function recordTestResult(correctCount, totalCount) {\n  if(current", "function recordTestResult(correctCount, totalCount) {\n  if (foxTestCards && foxTestCards.length !== getCards().length) return;\n  if(current"),
    ("<h2>單字卡</h2><p>翻面看解釋，點擊聽發音。</p>", "<h2>快速記憶</h2><p>分頁背單字，標記不熟，再做本組測驗。</p>"),
    (" ensureScope();current=key;resetViews();goPage('practiceHub');", " Object.defineProperty(activeScope.folder, 'foxSourceBanks', {value:indices.map(i=>folders[i]).filter(Boolean)});\n ensureScope();current=key;resetViews();goPage('practiceHub');"),
]
for before, after in edits:
    if source.count(before) != 1:
        raise RuntimeError(f'Fox notebook anchor missing or ambiguous: {before}')
    source = source.replace(before, after, 1)

if source.count('</body>') != 1:
    raise RuntimeError('Fox notebook needs a single body closing tag')
path.write_text(source.replace('</body>', notebook + '</body>', 1), encoding='utf-8')
