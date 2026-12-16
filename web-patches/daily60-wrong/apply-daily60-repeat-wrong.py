#!/usr/bin/env python3
"""Add idempotent 60-word mistake evidence and expose it in the existing Fox notebook."""
import argparse
import re
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('source',type=Path)
p.add_argument('output',type=Path)
args=p.parse_args()
initial=args.source.read_bytes()
source=initial.decode('utf-8')
already=bool(re.search(r'BANA_DAILY_60_REPEAT_WRONG_V1|\bbwp60Wrong\w*\b|\bdailyMustCheck60WrongField\b|\bfoxAllMistakes\b',source))
def once(before,after):
    global source
    if already:
        # Reuse the exact resolved fragments as postconditions. One marker is not enough.
        if source.count(after)!=1:
            raise RuntimeError(f'Partial or incompatible 60-word notebook patch: {after[:110]}')
        return
    if source.count(before)!=1:
        raise RuntimeError(f'Missing or ambiguous patch anchor: {before[:105]}')
    source=source.replace(before,after,1)
def scope(start,end,fn):
    global source
    prefix,tail=source.split(start,1);body,suffix=tail.split(end,1)
    source=body;fn();source=prefix+start+source+end+suffix
def transport():
    once("const dailyMustCheck60Field='_banaDailyMustCheck60V1';",
         "const dailyMustCheck60Field='_banaDailyMustCheck60V1';\nconst dailyMustCheck60WrongField='_banaDailyMustCheck60WrongV1';")
    once('doc?.[dailyMustCheck60Field]]);','doc?.[dailyMustCheck60Field],doc?.[dailyMustCheck60WrongField]]);')
    once("      const beforeText=JSON.stringify(prev);",
         """      // Protect the existing progress transaction if the separate evidence packet cannot be decoded.
      const priorWrong=await topikReviewUnpack(doc?.[dailyMustCheck60WrongField]).catch(()=>null);
      const beforeText=JSON.stringify(prev);""")
    once('),bubbleDays:prevBubble});', '),bubbleDays:prevBubble,check60Wrong:priorWrong?.rows});')
    once('      const {bubbleDays={},...ordinary}=next;', '      const {bubbleDays={},check60Wrong=[],...ordinary}=next;')
    once('      if(JSON.stringify(prev60)!==JSON.stringify(cycle60)){',
         """      if(JSON.stringify(priorWrong?.rows||[])!==JSON.stringify(check60Wrong)||priorWrong===null){
        const packed=priorWrong&&await topikReviewPack({rows:check60Wrong}).catch(()=>null);
        if(packed&&packed.length<=96000)write[dailyMustCheck60WrongField]=packed;
        // Never erase an unreadable packet or block the rest of Daily Must at its size cap.
        else Object.defineProperty(next,'bwp60WrongPending',{value:true});
      }
      if(JSON.stringify(prev60)!==JSON.stringify(cycle60)){""")
scope('// BANA_DAILY_MUST_CLOUD_START','// BANA_DAILY_MUST_CLOUD_END',transport)
def fox():
    once("  const mistakeTypes = {spell:'聽力默寫',translate:'單字翻譯',story:'故事句意'};",
         """  const mistakeTypes = {spell:'聽力默寫',translate:'單字翻譯',story:'故事句意',daily60:'看中文寫韓文'};
  function foxAllMistakes(){
    const all={...mistakes};
    for(const entry of window.banaDailyWords?.check60WrongEntries?.()||[])all[entry.id]=entry;
    return all;
  }""")
    once('    const count = Object.values(mistakes).filter(entry => !entry.reviewed).length;',
         '    const count = Object.values(foxAllMistakes()).filter(entry => !entry.reviewed).length;')
    once("""    if (correct) { entry.reviewed = true; entry.reviewedAt = Date.now(); persist(); updateMistakeButton(); }
    else putMistake(entry);""",
         """    if(entry.kind==='daily60'){
      if(correct&&!window.banaDailyWords?.reviewCheck60Wrong?.(entry.id,entry.answer)){
        startReview(null);return;
      }
    }else if (correct) { entry.reviewed = true; entry.reviewedAt = Date.now(); persist(); updateMistakeButton(); }
    else putMistake(entry);""")
    once("      const prompt = element('p', entry.prompt, 'fox-kr'); prompt.lang = 'ko'; detail.append(prompt);",
         "      const prompt = element('p', entry.prompt, 'fox-kr'); prompt.lang = entry.kind==='daily60'?'zh-Hant':'ko'; detail.append(prompt);")
    once("(entry.kind==='spell'?'正確寫法：':'正確意思：')+entry.answer",
         "(entry.kind==='spell'||entry.kind==='daily60'?'正確寫法：':'正確意思：')+entry.answer")
    once("      const spell = entry.kind==='spell';\n      input.required = true;\n      input.lang = spell ? 'ko' : 'zh-Hant';",
         """      const spell = entry.kind==='spell', daily60=entry.kind==='daily60';
      input.required = true;
      input.lang = spell||daily60 ? 'ko' : 'zh-Hant';""")
    once("      input.placeholder = spell ? '輸入聽到的韓文' : '輸入中文翻譯';",
         "      input.placeholder = spell ? '輸入聽到的韓文' : daily60 ? '輸入這個詞的韓文' : '輸入中文翻譯';")
    once("""    if (reviewId && mistakes[reviewId]) { paintReview(mistakes[reviewId]); return; }
    const entries = Object.values(mistakes).sort((a,b) => b.lastWrong-a.lastWrong);""",
         """    const all=foxAllMistakes();
    if (reviewId && all[reviewId]) { paintReview(all[reviewId]); return; }
    const entries = Object.values(all).sort((a,b) => b.lastWrong-a.lastWrong);""")
    once("mistakeTypes[entry.kind]+' · '+entry.label+' · 答錯 '+entry.times+' 次'",
         "mistakeTypes[entry.kind]+' · '+entry.label+' · 答錯 '+entry.times+(entry.kind==='daily60'?' 次以上':' 次')")
    once("  el('foxMistakes').setAttribute('aria-controls','foxMistakeBook');",
         """  window.addEventListener('bana-daily60-wrong-updated',()=>{
    updateMistakeButton();
    if(!mistakeBook.hidden&&(!reviewId||!foxAllMistakes()[reviewId])){
      reviewId=null;reviewResult=null;paintMistakeBook();
    }
  });
  el('foxMistakes').setAttribute('aria-controls','foxMistakeBook');""")
scope('<style id="fox-style">','<style id="bwpStyles">',fox)
def daily():
    local=Path(__file__).resolve().parent
    once("  let bwpCycleActiveDay='';","  let bwpCycleActiveDay='';\n"+(local/'daily60-ledger.js').read_text(encoding='utf-8'))
    once("  window.banaDailyWords = {\n", """  window.banaDailyWords = {
    check60WrongEntries:bwp60WrongEntries,
    reviewCheck60Wrong:bwp60WrongReview,
""")
    once("    return {days,seen:bwpSeen(local),seenDay:Object.keys(days).at(-1)||''};",
         "    return {days,seen:bwpSeen(local),seenDay:Object.keys(days).at(-1)||'',check60Wrong:bwp60WrongFromData(local)};")
    once("    return {days,seen,seenDay:newDay>oldDay?newDay:oldDay,bubbleDays:bubbleMerge(remote?.bubbleDays,local.bubbleDays)};",
         """    return {days,seen,seenDay:newDay>oldDay?newDay:oldDay,bubbleDays:bubbleMerge(remote?.bubbleDays,local.bubbleDays),
      check60Wrong:bwp60WrongMerge(snapshot.check60Wrong,bwp60WrongFromData(remote))};""")
    once("    return {...local,days,seen:m.seen,dailyMustAlternates,bubbleDays:{...local.bubbleDays,...m.bubbleDays}};",
         """    const next={...local,days,seen:m.seen,dailyMustAlternates,bubbleDays:{...local.bubbleDays,...m.bubbleDays}};
    if(m.check60Wrong.length)next.check60Wrong=m.check60Wrong;else delete next.check60Wrong;
    return next;""")
    once("""    bwpRemember(bwpSlot(),data);
    bwpQueue();""",
         """    bwp60WrongRemember(data);
    bwpRemember(bwpSlot(),data);
    window.dispatchEvent(new Event(bwp60WrongEvent));
    bwpQueue();""")
    once("    if(document.readyState!=='loading')bwpRefresh();\n    bwpQueue(130);",
         "    if(document.readyState!=='loading')bwpRefresh();\n    window.dispatchEvent(new Event(bwp60WrongEvent));\n    bwpQueue(130);")
    once("        if(JSON.stringify(local)!==JSON.stringify(data))bwpRemember(bwpSlot(uid),data);",
         """        if(JSON.stringify(local)!==JSON.stringify(data)){
          bwpRemember(bwpSlot(uid),data);
          window.dispatchEvent(new Event(bwp60WrongEvent));
        }""")
    once("      if(JSON.stringify(local)!==JSON.stringify(next))bwpRemember(bwpSlot(uid),next);",
         """      if(JSON.stringify(local)!==JSON.stringify(next)){
        bwpRemember(bwpSlot(uid),next);
        window.dispatchEvent(new Event(bwp60WrongEvent));
      }""")
    once("      bwpSynced=!!incoming&&fullySaved;", "      bwpSynced=!!incoming&&fullySaved&&!packet.bwp60WrongPending;")
    once("      now.row[field]={days:now.days||now.cycle.days,rows:now.pool,run};",
         """      // Preserve the verifiable final round before an otherwise lossy redraw.
      if(field==='check60')bwp60WrongRemember(data);
      now.row[field]={days:now.days||now.cycle.days,rows:now.pool,run};""")
    once("    stage.append(close);shell.append(stage);\n  }\n  function bwpCheckAnswer",
         """    if(size===bwpCycleSize&&bwpCheckFinished(run))stage.append(bwp60WrongShortcut(data));
    stage.append(close);shell.append(stage);
  }
  function bwpCheckAnswer""")
    once("      if(!bwpCarryDay&&!miniHost)shell.append(bwpRequiredPanel(host));\n    }\n    if(checks){",
         """      if(!bwpCarryDay&&!miniHost){
        shell.append(bwpRequiredPanel(host));
        if(view==='study'||done)shell.append(bwp60WrongShortcut(load()));
      }
    }
    if(checks){""")
scope('<script id="bwpScript">','</script>',daily)
final=source.encode('utf-8')
if already and final!=initial:
    raise RuntimeError('Installed patch verification attempted to modify the input')
if not (already and args.source.resolve()==args.output.resolve()):
    args.output.write_bytes(final)
