from pathlib import Path
import sys

p=Path(sys.argv[1])
out=p.read_text(encoding='utf-8')
root=Path(__file__).parent

def swap(old,new):
    global out
    assert out.count(old)==1,old
    out=out.replace(old,new,1)

swap('  function poolFor(previous) {\n',(root/'daily-bubble.js').read_text(encoding='utf-8').rstrip()+'\n  function poolFor(previous) {\n')
swap('      if(byWord.has(ko))continue;\n','')
swap('const details = (item, word) => byWord.get(word) || item.custom?.[word]', 'const details = (item, word) => item.custom?.[word] || byWord.get(word)')
swap('    shell.append(head);\n    const tabs',"""    shell.append(head);
    const bubbleTab=button('泡泡 10 字・'+(bubbleClean(load().bubbleDays?.[date()])?.passed.length||0)+'/10',()=>{
      bubbleView=!bubbleView;bubbleFeedback=null;feedback=null;
      if(!bubbleView)currentView();
      draw(true);
    },'bwp-review');
    shell.append(bubbleTab);
    if(bubbleView){
      bubbleRender(shell);
      const sync=els('small','bwp-sync-status',bwpSyncText());sync.dataset.bwpSync='1';head.append(sync);
      host.replaceChildren(shell);
      summary();
      if(moveFocus)host.querySelector('#bwpBubbleAnswer')?.focus({preventScroll:true});
      return;
    }
    const tabs""")
swap("    origin = where;\n    const [, item] = model(true);","    origin = where;\n    bubbleView=false;bubbleFeedback=null;\n    const [, item] = model(true);")
swap("view='study';bwpCycleActiveDay='';","view='study';bwpCycleActiveDay='';bubbleView=false;bubbleFeedback=null;")
swap('    return {days,seen,seenDay:newDay>oldDay?newDay:oldDay};','    return {days,seen,seenDay:newDay>oldDay?newDay:oldDay,bubbleDays:bubbleMerge(remote?.bubbleDays,local.bubbleDays)};')
swap('    return {...local,days,seen:m.seen,dailyMustAlternates};','    return {...local,days,seen:m.seen,dailyMustAlternates,bubbleDays:{...local.bubbleDays,...m.bubbleDays}};')
swap("      const changed=JSON.stringify(current)!==JSON.stringify(incoming)||view==='check45'", "      const bubbleChanged=JSON.stringify(local.bubbleDays?.[date()])!==JSON.stringify(next.bubbleDays?.[date()]);\n      const changed=bubbleChanged||JSON.stringify(current)!==JSON.stringify(incoming)||view==='check45'")
swap("||host.querySelector('#bwpCheckAnswer')?.value)", "||host.querySelector('#bwpCheckAnswer')?.value||bubbleView&&(bubbleFeedback||host.querySelector('#bwpBubbleAnswer')?.value))")
swap("""        if(current)data.days[date()]=current;
        if(JSON.stringify(local)!==JSON.stringify(data))""","""        if(current)data.days[date()]=current;
        if(bubbleView&&bubbleChanged&&local.bubbleDays?.[date()])data.bubbleDays={...data.bubbleDays,[date()]:local.bubbleDays[date()]};
        if(JSON.stringify(local)!==JSON.stringify(data))""")
swap("const dailyMustCheck15Field='_banaDailyMustCheck15V1';","const dailyMustCheck15Field='_banaDailyMustCheck15V1';\nconst dailyMustBubbleField='_banaDailyMustBubbleV1';")
swap('      const value=JSON.stringify([doc?.[dailyMustCloudField],doc?.[dailyMustCheck15Field]]);','      const value=JSON.stringify([doc?.[dailyMustCloudField],doc?.[dailyMustCheck15Field],doc?.[dailyMustBubbleField]]);')
swap('      const [prev,prevCheck]=await Promise.all([topikReviewUnpack(raw),topikReviewUnpack(checkRaw)]);','      const [prev,prevCheck,prevBubble]=await Promise.all([topikReviewUnpack(raw),topikReviewUnpack(checkRaw),topikReviewUnpack(doc?.[dailyMustBubbleField])]);')
swap('      const next=merge(bwpCloudCheckAttach(prev,prevCheck));','      const next=merge({...bwpCloudCheckAttach(prev,prevCheck),bubbleDays:prevBubble});')
swap('      const [progress,check]=bwpCloudCheckSplit(next),write={};','''      const {bubbleDays={},...ordinary}=next;
      const [progress,check]=bwpCloudCheckSplit(ordinary),write={};
      if(JSON.stringify(prevBubble)!==JSON.stringify(bubbleDays)){
        write[dailyMustBubbleField]=await topikReviewPack(bubbleDays);
        if(write[dailyMustBubbleField].length>96000)throw Error('limit');
      }''')
p.write_text(out,encoding='utf-8')
