from pathlib import Path
import sys

page = Path(sys.argv[1] if len(sys.argv) > 1 else "index.html")
src = page.read_text(encoding="utf-8")
here = Path(__file__).parent
start = "// BANA_TOPIK_DAILY_FOREST_START"
stop = "// BANA_TOPIK_DAILY_FOREST_END"
style = '<style id="bana-topik-daily-forest-style">'
anchor = "// BANA_TOPIK_FOX_NOTEBOOK_END"
if start in src or stop in src:
    if src.count(start) != 1 or src.count(stop) != 1:
        raise SystemExit("invalid daily forest block")
    a = src.index(start)
    b = src.index(stop, a) + len(stop)
    src = src[:a].rstrip("\n") + "\n" + src[b:].lstrip("\n")
if src.count(anchor) != 1:
    raise SystemExit("expected one current TOPIK overlay anchor")
script = (here / "topik-daily-forest.js").read_text(encoding="utf-8").strip()
src = src.replace(anchor, anchor + "\n" + start + "\n" + script + "\n" + stop, 1)
css = (here / "topik-daily-forest.css").read_text(encoding="utf-8").strip()
if style in src:
    a = src.index(style)
    b = src.index("</style>", a) + len("</style>")
    src = src[:a] + style + "\n" + css + "\n</style>" + src[b:]
else:
    if src.count("</head>") != 1:
        raise SystemExit("expected one page head")
    src = src.replace("</head>", style + "\n" + css + "\n</style>\n</head>", 1)
page.write_text(src, encoding="utf-8")
