from pathlib import Path
import sys

page = Path(sys.argv[1] if len(sys.argv) > 1 else "index.html")
src = page.read_text()
here = Path(__file__).parent
style = '<style id="bana-topik-fox-notebook-style">'
begin = "// BANA_TOPIK_FOX_NOTEBOOK_START"
end = "// BANA_TOPIK_FOX_NOTEBOOK_END"
script = (here / "topik-fox-notebook.js").read_text().strip()
css = (here / "topik-fox-notebook.css").read_text().strip()
anchor = "// BANA_TOPIK_BIWEEKLY_MISTAKES_END"
if src.count(anchor) != 1:
    raise SystemExit("need exactly one TOPIK overlay patch anchor")
if begin in src:
    x, sep, rest = src.partition(begin)
    _, close, y = rest.partition(end)
    if not sep or not close:
        raise SystemExit("incomplete notebook block")
    src = x + begin + "\n" + script + "\n" + end + y
else:
    src = src.replace(anchor, anchor + "\n" + begin + "\n" + script + "\n" + end, 1)
if style in src:
    before, _, rest = src.partition(style)
    _, close, after = rest.partition("</style>")
    if not close:
        raise SystemExit("incomplete notebook style")
    src = before + style + "\n" + css + "\n</style>" + after
else:
    if src.count("</head>") != 1:
        raise SystemExit("need exactly one head anchor")
    src = src.replace("</head>", style + "\n" + css + "\n</style>\n</head>", 1)
page.write_text(src)
