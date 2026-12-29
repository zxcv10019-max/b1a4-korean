from pathlib import Path
import sys
for file in sys.argv[1:]:
 p=Path(file); s=p.read_text()
 # Unnamed grid areas on one-column mobile cause implicit extra tracks, moving existing cards out of order.
 a='grid-column:1/-1;grid-area:calendar}'
 assert s.count(a)==1
 s=s.replace(a,'grid-column:1/-1}')
 # Reserve named area only while the actual parent has a named template.
 a='@media(min-width:1024px){html.bana-wide-desktop #forest #banaCourseP1Home>.bfs-scene:has(>.bfc-calendar){grid-template-areas:"day day" "calendar calendar" "weekly night" "badge night"!important}'
 assert s.count(a)==1
 s=s.replace(a,a+'html.bana-wide-desktop #forest #banaCourseP1Home>.bfs-scene>.bfc-calendar{grid-area:calendar}')
 a='</style>'
 i=s.index(a,s.index('<style id="bana-forest-calendar-1234">'))
 css='''
/* BANA_FOREST_CALENDAR_LAYOUT_1235 — all existing mobile rows remain in the original single-column flow. */
html:not(.bana-wide-desktop):not(.bana-tablet-wide) #forest #banaCourseP1Home>.bfs-scene:has(>.bfc-calendar){grid-template-columns:minmax(0,1fr)!important;grid-template-areas:none!important;grid-auto-flow:row!important}
html:not(.bana-wide-desktop):not(.bana-tablet-wide) #forest #banaCourseP1Home>.bfs-scene:has(>.bfc-calendar)>*{grid-area:auto!important;grid-column:1/-1!important;min-width:0}
@media(min-width:600px){
 html.bana-tablet-wide #forest #banaCourseP1Home>.bfs-scene:has(>.bfc-calendar){grid-template-areas:"day day" "calendar calendar" "weekly night" "badge night"!important}
 html.bana-tablet-wide #forest #banaCourseP1Home>.bfs-scene>.bfc-calendar{grid-area:calendar}
}
@media(min-width:600px) and (max-width:1100px){
 html.bana-tablet-wide #forest #banaCourseP1Home>.bfs-scene:has(>.bfc-calendar){grid-template-areas:"day" "calendar" "night" "weekly" "badge"!important}
}
'''
 s=s[:i]+css+s[i:]
 p.write_text(s)
