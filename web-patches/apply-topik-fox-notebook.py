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
# Earlier patch steps move their wrappers to the end on every publish. Remove
# our old copy before reinserting it so the dictation wrapper cannot supersede it.
if begin in src or end in src:
    if src.count(begin) != 1 or src.count(end) != 1:
        raise SystemExit("incomplete or duplicated notebook block")
    x, _, rest = src.partition(begin)
    _, close, y = rest.partition(end)
    if not close:
        raise SystemExit("missing notebook closing marker")
    src = x.rstrip("\n") + "\n" + y.lstrip("\n")
if src.count(anchor) != 1:
    raise SystemExit("need exactly one TOPIK overlay patch anchor")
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
