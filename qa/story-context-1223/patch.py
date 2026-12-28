from pathlib import Path
import sys
helper=(Path(__file__).parent/'contexts.js').read_text()
def once(s,a,b):
    assert s.count(a)==1,(a[:100],s.count(a))
    return s.replace(a,b)
def patch(s):
    s=once(s,"function reviewCanonical(x){", "function reviewCanonical(x){if(x.ko==='지우새'&&x.zh==='橡皮擦')return {term:'지우개',definition:'橡皮擦'};")
    s=once(s,'function dailyReviewFallback(record,rows,targets,phase,previous,wide,variant){',helper+'\nfunction dailyReviewFallback(record,rows,targets,phase,previous,wide,variant){')
    s=once(s,'[...reviewedContext1221,...reviewedDailyLexicon,...reviewedTopikLexicon].find','[...reviewedContext1223,...reviewedContext1221,...reviewedDailyLexicon,...reviewedTopikLexicon].find')
    s=once(s,'const coherent=coherentCalendar1221(targets,entries,phase,previous,cap);','const coherent=coherentGroups1223(targets,entries,phase,previous,cap)||coherentCalendar1221(targets,entries,phase,previous,cap);')
    return s
if __name__=='__main__':
    for arg in sys.argv[1:]:
        p=Path(arg);p.write_text(patch(p.read_text()))
