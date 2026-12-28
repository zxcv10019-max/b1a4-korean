from pathlib import Path
import json, re, sys

base=Path(__file__).parent
helper=(base/'context.js').read_text()
def replace(s,a,b,expected=1):
    n=s.count(a)
    if n!=expected: raise ValueError(f'anchor {a[:100]} count {n}, expected {expected}')
    return s.replace(a,b)
def category(t,i):
    if t==0:return 'family' if i<10 else 'person' if i<14 else 'abstract' if i<16 else 'country' if i<18 else 'place' if i<22 else 'object'
    if t==1:return 'time' if i<10 else 'weekday' if i<17 else 'transport' if 18<=i<=20 else 'place'
    if t==2:return 'food' if i<12 else 'verb' if i<28 else 'adjective'
    if t==6:return 'health' if i<8 else 'medicine' if i<11 else 'procedure' if i<19 else 'health' if i<22 else 'object' if i<26 else 'place'
    if t==11:return 'color' if i<17 else 'shape' if i<26 else 'position'
    if t==15:return 'drink' if i<17 else 'ingredient' if i<27 else 'abstract'
    if t==16:return 'object' if i<27 else 'food'
    if t==18:return 'transport' if i<6 or i==22 else 'object' if i<17 else 'place'
    if t==19:return 'place' if i<4 else 'object'
    if t==28:return 'nature' if i<15 else 'animal'
    return {3:'family',4:'person',5:'body',7:'place',8:'object',9:'object',10:'clothes',12:'food',13:'food',14:'food',17:'place',20:'activity',21:'activity',22:'object',23:'object',24:'object',25:'activity',26:'activity',27:'weather',29:'time',30:'number',31:'number',32:'direction',33:'verb',34:'verb',35:'verb',36:'verb',37:'adjective',38:'adjective',39:'emotion',40:'time',41:'adjective',42:'abstract',43:'event',44:'holiday',45:'activity',46:'abstract',47:'abstract',48:'verb',49:'adjective'}[t]
def patch(s):
    p=s.index('const DATA={"sets"')
    d,_=json.JSONDecoder().raw_decode(s[p+len('const DATA='):])
    source=[[*row,category(t,i),t] for t,s in enumerate(d['sets']) for i,row in enumerate(s['words'])]
    q=s.index('const byWord = new Map(words.map')
    p=s.rfind('const words =',0,q)
    daily=json.loads(s[s.index('[',p):s.rfind('];',p,q)+1])
    # Infer daily categories dynamically from its exact dictionary meaning, not its list position.
    source += [[*row,'',-1] for row in daily]
    s=replace(s,'function dailyReviewFallback(record,rows,targets,phase,previous,wide,variant){','const sourceCatalog1221='+json.dumps(source,ensure_ascii=False,separators=(',',':'))+';\n'+helper+'\nfunction dailyReviewFallback(record,rows,targets,phase,previous,wide,variant){')
    a="(topikReview?[...reviewedTopikLexicon,...reviewedDailyLexicon]:reviewedDailyLexicon)"
    s=replace(s,a,'[...reviewedContext1221,...reviewedDailyLexicon,...reviewedTopikLexicon]')
    s=replace(s,'if(topikReview&&!lex)try{offline=', 'if(!lex)try{offline=')
    s=replace(s,'const cat=lex?.[1]||offline?.cat||meta.kind||reviewCategory(w.term,w.definition);','const stock=stockContext1221(w,i);\n  const cat=lex?.[1]||offline?.cat||meta.kind||stock?.cat||reviewCategory(w.term,w.definition);')
    s=replace(s,"correct=meaning;marked=sentence.replace", "correct=[w.definition,...w.definition.split(/[；;、／/]/u)].map(x=>x.trim()).find(x=>reviewMeaningParts(x)[0]===reviewMeaningParts(meaning)[0])||w.definition;marked=sentence.replace")
    s=replace(s,'if(!marked&&offline){marked=offline.marked;zh=offline.zh;approvedForm=offline.approvedForm;}','if(!marked&&offline){marked=offline.marked;zh=offline.zh;approvedForm=offline.approvedForm;}\n  if(!marked&&stock){marked=stock.marked;zh=stock.zh;approvedForm=stock.approvedForm;}')
    s=replace(s,"const good=reviewMeaningParts(correct),choices=[correct]", "synonymous.push(...contextAliases1221);\n  const good=[...reviewMeaningParts(correct),...originalParts],choices=[correct]")
    s=replace(s,"let alternatives=topikReview?[...(topikChoices[cat]||[]),...(reviewNounOptions[cat]||[])]:[...(reviewNounOptions[cat]||[])];","let alternatives=[...(contextOptions1221[cat]||[]),...(topikChoices[cat]||[]),...(reviewNounOptions[cat]||[]),...(stock?.options||[])];")
    # Safe source metadata exact-day read; future dates remain disallowed.
    a='!bwpValidDay(day)||day>=date())return [];'
    if a not in s: raise ValueError('same day anchor')
    s=replace(s,a,'!bwpValidDay(day)||day>date())return [];')
    # Explicit finite marker boundaries for valid case particles and copula.
    for old in ['에게서|한테서|으로|에서|에게|한테|까지|부터|처럼|보다|하고|이랑|이나|입니다|이다|은|는|이|가|을|를|의|에|로|와|과|도|만']:
        new='에게서|한테서|에서는|에는|에도|으로는|로는|부터는|까지는|에게는|으로|에서|에게|한테|께서|께|까지|부터|처럼|보다|하고|이랑|이나|입니다|이다|이에요|예요|이었어요|였어요|이라고|라고|이라서|라서|이면|라면|인데요|인데|인가요|인가|인지|은|는|이|가|을|를|의|에|로|와|과|도|만'
        if old not in s: raise ValueError('marker boundary anchor')
        s=s.replace(old,new)
    s=replace(s,'if(!marked){const senses=w.definition.split', "if(!marked&&!stock&&!offline&&!lex&&!meta.example&&reviewedContext1221.some(x=>x[0]===w.term))throw Object.assign(Error('原詞釋義未核對：'+w.term),{code:'STORY_REVIEW_SOURCE_CONTEXT',diagnostic:{targetIndex:i}});\n  if(!marked){const senses=w.definition.split")
    s=replace(s,' });\n const settings=['," });\n const coherent=coherentCalendar1221(targets,entries,phase,previous,cap);if(coherent)return coherent;\n const settings=[")
    if 'const wide=Boolean(root.BanaDesktopWide?.active?.()),wideUpgrade=' in s:
        s=replace(s,'const wide=Boolean(root.BanaDesktopWide?.active?.()),wideUpgrade=', 'const wide=localOnly||Boolean(root.BanaDesktopWide?.active?.()),wideUpgrade=')
    else:
        s=replace(s,'else try{story=root.BanaOfflineLockedStory.generate({targets,phase,previous});}', 'else try{story=root.BanaOfflineLockedStory.generate({targets,phase,previous,choiceCount:localOnly?4:3});}')
        s=replace(s,'batch.targets,targets,phase,previous,false,1);','batch.targets,targets,phase,previous,localOnly,1);')
    # Four choices for missing bulk generation, irrespective of viewport.
    start=s.index('async function createReview(id,record,rows,')
    end=s.index('// BANA_SAVED_STORY_LIBRARY_1212',start)
    seg=s[start:end]
    seg=seg.replace('const wide=Boolean(root.BanaDesktopWide?.active?.());','const wide=localOnly||Boolean(root.BanaDesktopWide?.active?.());').replace('const wide=false;','const wide=localOnly;')
    if 'wide=localOnly' not in seg: print('WARNING: createReview wide not found')
    s=s[:start]+seg+s[end:]
    # Export only terms & meanings, phase/day/scope and bounded diagnostics. No UID, keys, answers, notes, provider data.
    s=replace(s,"message:String(e?.message||'').slice(0,180)","message:String(e?.message||'').slice(0,180),diagnostic:e?.diagnostic||null")
    target="result.replaceChildren();\n  for(const x of report.errors)"
    s=replace(s,target,"""result.replaceChildren();
  if(report.errors.length){result.append(button('複製失敗診斷（僅單字）',()=>{
   if(owner()!==id)return;
   const data={schema:1,failures:report.errors.map(x=>({scope:x.scope,day:x.day,phase:x.phase||null,code:x.code,words:(x.rows||[]).map(w=>({ko:String(w.ko||w.term||''),zh:String(w.zh||w.definition||'')})),targetIndex:Number.isInteger(x.diagnostic?.targetIndex)?x.diagnostic.targetIndex:null}))};
   const box=tag('textarea');box.readOnly=true;box.rows=7;box.value=JSON.stringify(data);result.prepend(box);box.focus();box.select();
   try{navigator.clipboard?.writeText(box.value).catch(()=>{});}catch{}
  }));}
  for(const x of report.errors)""")
    return s
if __name__=='__main__':
    for path in sys.argv[1:]:
        f=Path(path);f.write_text(patch(f.read_text()))
