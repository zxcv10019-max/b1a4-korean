from pathlib import Path
import sys
helper=(Path(__file__).parent/'weekday.js').read_text()
def once(s,a,b):
    assert s.count(a)==1,(a[:100],s.count(a))
    return s.replace(a,b)
def patch(s):
    s=once(s,'function dailyReviewFallback(record,rows,targets,phase,previous,wide,variant){',helper+'\nfunction dailyReviewFallback(record,rows,targets,phase,previous,wide,variant){')
    a='const lex=[...reviewedContext1221,...reviewedDailyLexicon,...reviewedTopikLexicon].find(z=>z[0]===w.term&&z[2].split(\'|\').some(x=>originalParts.includes(reviewMeaningParts(x)[0])));'
    b="""const weekday=weekdayTerms1222.includes(w.term),verifiedWeekday=weekdayMatch1222(w.term,w.definition);
  if(weekday&&!verifiedWeekday)throw Object.assign(Error('日期詞釋義未核對：'+w.term),{code:'STORY_REVIEW_SOURCE_CONTEXT',diagnostic:{targetIndex:i}});
  const lex=[...reviewedContext1221,...reviewedDailyLexicon,...reviewedTopikLexicon].find(z=>z[0]===w.term&&(verifiedWeekday||z[2].split('|').some(x=>originalParts.includes(reviewMeaningParts(x)[0]))||allSenseMatch1222(w.term,w.definition,z[2].split('|'))));"""
    s=once(s,a,b)
    s=once(s,"const meaning=senses.split('|').find(x=>originalParts.includes(reviewMeaningParts(x)[0]));","const meaning=verifiedWeekday?w.definition:(senses.split('|').find(x=>originalParts.includes(reviewMeaningParts(x)[0]))||(allSenseMatch1222(w.term,w.definition,senses.split('|'))?w.definition:null));")
    s=once(s,"const safe=x=>{const alt=reviewMeaningParts(x);","const safe=x=>{if(verifiedWeekday&&weekdayMatch1222(w.term,x))return false;if(allSenseMatch1222(w.term,x,[correct,w.definition]))return false;const alt=reviewMeaningParts(x);")
    s=once(s,'const stock=stockContext1221(w,i);','const stock=stockContext1221(w,i)||stockAliasContext1222(w,i);')
    return s
if __name__=='__main__':
    for arg in sys.argv[1:]:
        p=Path(arg);p.write_text(patch(p.read_text()))
