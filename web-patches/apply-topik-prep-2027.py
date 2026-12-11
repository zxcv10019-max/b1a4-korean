"""Augment the existing TOPIK practice area and Fox workbook without replacing data."""
import json
import re
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
target = Path(sys.argv[1] if len(sys.argv) > 1 else "index.html")
page = target.read_text(encoding="utf-8")


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError("Expected exactly one match for " + old[:120])
    return text.replace(old, new, 1)


def transform_script(text, script_id, func):
    start = f'<script id="{script_id}">'
    pattern = re.compile(re.escape(start) + r"(.*?)</script>", re.S)
    if len(list(pattern.finditer(text))) != 1:
        raise ValueError("Expected exactly one script " + script_id)
    return pattern.sub(lambda m: start + func(m[1]) + "</script>", text, count=1)


def prep_script(source):
    if "const prepPlanKey=" in source:
        return source
    html = json.dumps((here / "topik-prep-2027.html").read_text(), ensure_ascii=False)
    js = (here / "topik-prep-2027.js").read_text().replace("/*__BANA_PREP_MARKUP__*/", html)
    source = replace_once(source, "window.banaTopik={open,", js + "\nwindow.banaTopik={open,")
    source = replace_once(source,
        '''b.innerHTML='<p class="tp-lead">每天一點，向初級前進。</p><p>先學單字與文法，再用聽力、閱讀檢查自己。內容：1500個備考與生活詞彙、50組學習路線、16個文法、1回原創模擬題。</p><div id="tpNotice" role="status"></div><div class="tp-actions">''',
        '''b.innerHTML='<div id="tpNotice" role="status"></div>'+prepMarkup+'<details class="tp-legacy-course"><summary>原有 30 字課程與文法</summary><div class="tp-actions">''')
    source = replace_once(source,
        '''原有每日挑戰仍保留。</p><h3>模擬考試</h3>''',
        '''原有每日挑戰仍保留。</p></details><h3>原創計時練習</h3>''')
    source = replace_once(source,
        '''還沒有考試紀錄，完成後會顯示在這裡。</p>')+'</div>';
}''',
        '''還沒有考試紀錄，完成後會顯示在這裡。</p>')+'</div>';\n prepBindHome();\n}''')
    source = replace_once(source, "if(courseAction(act,btn))return;", "if(prepRouteStart(act,btn)||courseAction(act,btn))return;")
    source = replace_once(source,
        "state.attempt=null;persist();reviewWrong=false;screen='result';",
        "state.attempt=null;persist();prepRefreshDashboard();reviewWrong=false;screen='result';")
    source = replace_once(source,
        "(mode==='full'?(section==='listen'?40:60):mode==='read'?60:section==='listen'?8:12)*60000",
        "(mode.startsWith('prep-')?10:mode==='full'?(section==='listen'?40:60):mode==='read'?60:section==='listen'?8:12)*60000")
    source = replace_once(source, "h.mode==='wrong'?'錯題重練':'短練習'", "h.mode==='wrong'?'錯題重練':h.mode==='prep-listen'?'每日聽力':h.mode==='prep-read'?'每日閱讀':'短練習'")
    source = replace_once(source, "BANA FOREST · TOPIK I</small><h2 id=\"tpTitle\">初級備考森林", "BANA FOREST · TOPIK I / II</small><h2 id=\"tpTitle\">小狐狸的備考森林")
    source = replace_once(source, "TOPIK I · 初級備考</small><b>1500詞彙，陪你每天學30個。</b><span>1500詞彙 · 每日30字 · 50組雙向測驗", "TOPIK I / II · 自學備考</small><b>跟狐狸一起準備韓檢</b><span>每天兩組 10 字 · 聽讀小練習 · 寫作自查")
    anchor = "document.addEventListener('visibilitychange',()=>{if(state.attempt)"
    source = replace_once(source, anchor,
        "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepDashboardInit,{once:true});else prepDashboardInit();\n" + anchor)
    return source


def fox_script(source):
    if "window.banaFoxTodayStats" in source:
        return source
    source = replace_once(source, "  window.banaStartFoxNotebook = function () {",
        (here / "topik-prep-fox.js").read_text() + "\n  window.banaStartFoxNotebook = function () {")
    source = replace_once(source, "        session.phase = 'story';",
        "        session.phase = 'story';\n        session.wordsPassedAt ||= Date.now();")
    source = replace_once(source, "if (correct) { entry.reviewed = true; persist(); updateMistakeButton(); }",
        "if (correct) { entry.reviewed = true; entry.reviewedAt = Date.now(); persist(); updateMistakeButton(); }")
    source = replace_once(source, "    reviewResult = correct;\n    paintMistakeBook();",
        "    window.dispatchEvent(new Event('bana-fox-study-updated'));\n    reviewResult = correct;\n    paintMistakeBook();")
    source = replace_once(source, "    persist();\n    updateHome();\n  }",
        "    persist();\n    updateHome();\n    window.dispatchEvent(new Event('bana-fox-study-updated'));\n  }")
    source = replace_once(source, "    setStatus(); select(index); scrollToNotebook();",
        "    const target = topikGroupOverride?.folder === bank && topikGroupOverride.group < count ? topikGroupOverride.group : index;\n    setStatus(); select(target); scrollToNotebook();")
    return source


page = transform_script(page, "bana-topik-script", prep_script)
page = transform_script(page, "fox-script", fox_script)
style = '<style id="bana-topik-prep-2027-style">'
css = (here / "topik-prep-2027.css").read_text()
page = re.sub(re.escape(style) + r".*?</style>\s*", "", page, flags=re.S)
page = replace_once(page, '<script id="bana-topik-script">', style + css + "</style>\n" + '<script id="bana-topik-script">')
target.write_text(page, encoding="utf-8")
