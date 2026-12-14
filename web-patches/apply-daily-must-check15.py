from pathlib import Path
import sys

p=Path(sys.argv[1])
root=Path(__file__).parent
original=p.read_text(encoding='utf-8')
a=original.index('<script id="bwpScript">')
b=original.index('</script>',a)
html=original[a:b]
if 'BANA_DAILY_MUST_CHECK15_V1' in html:
    assert original.count('BANA_DAILY_MUST_CHECK15_V1')==1 and original.count('BANA_DAILY_CHECK15_TRANSPORT_V1')==1
    sys.exit(0)

def swap(old,new):
    global html
    assert html.count(old)==1,old
    html=html.replace(old,new,1)

anchor='  function poolFor(previous) {'
swap(anchor, (root/'daily-must-check15.js').read_text(encoding='utf-8')+'\n'+anchor)
swap("""    return {ids,passed,missed,started,queues,redo:only(r.redo).slice(0,maxRedo),custom,
      at:""", """    const check15=bwpCheckRun(r.check15,ids,bwpShortSize),check45=bwpCheckCycle(r.check45);
    return {ids,passed,missed,started,queues,redo:only(r.redo).slice(0,maxRedo),custom,
      ...(check15?{check15}:{}),...(check45?{check45}:{}),at:""")
swap("""      queues:newer.queues.map((q,i)=>[...q,...other.queues[i]]),custom:{...other.custom,...newer.custom}});""",
     """      queues:newer.queues.map((q,i)=>[...q,...other.queues[i]]),custom:{...other.custom,...newer.custom},
      check15:bwpCheckMerge(a.check15,b.check15),check45:bwpCheckMergeCycle(a.check45,b.check45)});""")
swap("""    currentView();draw();
  }
  function bwpQueue""","""    if(view!=='check15'&&view!=='check45')currentView();draw();
  }
  function bwpQueue""")
swap("""    bwpGeneration++;bwpSynced=false;feedback=null;""","""    bwpGeneration++;bwpSynced=false;feedback=null;view='study';bwpCycleActiveDay='';""")
swap("""(feedback||host.querySelector('.bwp-quiz'))""","""(feedback||host.querySelector('.bwp-quiz:not(.bwp-check-quiz)')||host.querySelector('#bwpCheckAnswer')?.value)""")
swap("""    shell.append(tabs);
    if (view === 'study' || groupDone(item)) shell.append(dailyWeeklyButton(host));
    if (view === 'study') {""","""    if(view==='check15'&&!done) view='study';
    const checks=view==='check15'||view==='check45';
    if(!checks){
      shell.append(tabs);
      if(done&&item.ids.length===limit&&!feedback){
        const run=bwpCheckRun(item.check15,item.ids,bwpShortSize);
        const label=bwpCheckFinished(run)?'看今日 15 字抽考結果':run?'繼續今日 15 字抽考':'今日 15 字抽考';
        const check=button(label,()=>bwpCheckOpen('check15'),'bwp-primary bwp-check-start');
        check.dataset.bwpCheckStart='true';
        shell.append(check);
      }
      if(view==='study'||groupDone(item)){
        const cycle=button('三天 45 字抽考',()=>bwpCheckOpen('check45'),'bwp-review');
        cycle.dataset.bwpCheckCycle='true';
        shell.append(cycle,dailyWeeklyButton(host));
      }
    }
    if(checks){
      bwpCheckDraw(load(),shell);
    } else if (view === 'study') {""")
swap("""host.querySelector('#bwpResponse,[data-bwp="next"]')""","""host.querySelector('#bwpCheckAnswer,#bwpResponse,[data-bwp="next"]')""")
swap("if (oldDay < date(-1)) delete data.days[oldDay].custom;",
     "if (oldDay < date(-6)) delete data.days[oldDay].custom;")
swap("      const changed=JSON.stringify(current)!==JSON.stringify(incoming);",
     "      const changed=JSON.stringify(current)!==JSON.stringify(incoming)||view==='check45'&&JSON.stringify(bwpCheckContext(local))!==JSON.stringify(bwpCheckContext(next));")
swap("      bwpSynced=!!incoming;", """      const fullySaved=JSON.stringify(bwpMergeRemote(packet,local))===JSON.stringify(packet);
      bwpSynced=!!incoming&&fullySaved;
      if(!fullySaved)bwpAgain=true;""")
out=original[:a]+html+original[b:]
a=out.index('// BANA_DAILY_MUST_CLOUD_START\n')+len('// BANA_DAILY_MUST_CLOUD_START\n')
b=out.index('// BANA_DAILY_MUST_CLOUD_END',a)
html=out[a:b]
anchor="const dailyMustCloudField='_banaDailyMustProgressV1';"
swap(anchor,anchor+"""
// BANA_DAILY_CHECK15_TRANSPORT_V1: older clients may write ordinary progress
// without altering the independently stored daily check results.
const dailyMustCheck15Field='_banaDailyMustCheck15V1';
function bwpCloudCheckSplit(packet){
  const progress={...packet},check={};
  if(!packet.days||typeof packet.days!=='object')return [progress,check];
  progress.days={};
  for(const [day,rows] of Object.entries(packet.days)){
    if(!Array.isArray(rows)){progress.days[day]=rows;continue;}
    progress.days[day]=rows.map(row=>{
      const {check15,check45,...rest}=row||{};
      if(check15||check45){
        (check[day]||=[]).push({ids:rest.ids,...(check15?{check15}:{}),...(check45?{check45}:{})});
      }
      return rest;
    });
  }
  return [progress,check];
}
function bwpCloudCheckAttach(progress,check){
  if(!progress.days||!check||typeof check!=='object')return progress;
  for(const [day,rows] of Object.entries(progress.days)){
    if(!Array.isArray(rows)||!Array.isArray(check[day]))continue;
    for(const row of rows){
      if(!Array.isArray(row?.ids))continue;
      const matched=check[day].find(x=>Array.isArray(x?.ids)&&x.ids.length===row.ids.length&&x.ids.every((w,i)=>w===row.ids[i]));
      if(matched?.check15)row.check15=matched.check15;
      if(matched?.check45)row.check45=matched.check45;
    }
  }
  return progress;
}""")
swap("""      const value=snap.exists?snap.data()?.[dailyMustCloudField]:null;""","""      const doc=snap.exists?snap.data():null;
      const value=JSON.stringify([doc?.[dailyMustCloudField],doc?.[dailyMustCheck15Field]]);""")
swap("""      const raw=snap.data()?.[dailyMustCloudField];
      const before=await topikReviewUnpack(raw);
      const next=merge(before);
      if(!raw&&!Object.keys(next.days||{}).length)return next;
      if(JSON.stringify(before)!==JSON.stringify(next)){
        const value=await topikReviewPack(next);
        if(value.length>96000)throw Error('limit');
        if(!allowed())throw Error('auth');
        tx.set(ref,{[dailyMustCloudField]:value},{merge:true});
      }""","""      const doc=snap.data();
      const raw=doc?.[dailyMustCloudField],checkRaw=doc?.[dailyMustCheck15Field];
      const [prev,prevCheck]=await Promise.all([topikReviewUnpack(raw),topikReviewUnpack(checkRaw)]);
      const beforeText=JSON.stringify(prev);
      const next=merge(bwpCloudCheckAttach(prev,prevCheck));
      if(!raw&&!Object.keys(next.days||{}).length)return next;
      const [progress,check]=bwpCloudCheckSplit(next),write={};
      if(beforeText!==JSON.stringify(progress)){
        write[dailyMustCloudField]=await topikReviewPack(progress);
        if(write[dailyMustCloudField].length>96000)throw Error('limit');
      }
      if(JSON.stringify(prevCheck)!==JSON.stringify(check)){
        write[dailyMustCheck15Field]=await topikReviewPack(check);
        if(write[dailyMustCheck15Field].length>96000)throw Error('limit');
      }
      if(!allowed())throw Error('auth');
      if(Object.keys(write).length)tx.set(ref,write,{merge:true});""")
out=out[:a]+html+out[b:]
anchor='</style>\n<script id="bwpScript">'
css="""/* Daily check: compact bookmark card, reuses pocket colors and controls. */
.bwp-check-start { margin: 2px 0 4px; }
.bwp-check-card { gap: 8px; text-align: center; }
.bwp-check-card .bwp-quiz { padding: 8px 0; border: 0; box-shadow: none; background: transparent; }
.bwp-check-card .bwp-list { align-self: stretch; text-align: left; width: 100%; }
.bwp-check-card .bwp-word-line { flex-wrap: wrap; }
.bwp-check-score { font-weight: 700; }
"""
assert out.count(anchor)==1
p.write_text(out.replace(anchor,css+anchor,1),encoding='utf-8')
