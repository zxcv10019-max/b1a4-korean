from pathlib import Path
import sys
ROOT = Path(__file__).resolve().parent

def patch(html: str) -> str:
    def once(old, new):
        nonlocal html
        assert html.count(old) == 1, (old[:120], html.count(old))
        html = html.replace(old, new, 1)
    once("window.banaDailyMustCloud={", (ROOT/'daily-fresh-candidate.js').read_text() + (ROOT/'daily-fresh-cloud.js').read_text() + 'window.banaDailyMustCloud={')
    once("  const drelApi=()=>window.banaDailyReleaseCloud;\n  const drelEligible=()=>date()==='2026-12-21'&&!bwpCarryDay&&bwpLessonDay()===date()&&bwpAllowed(bwpUid())&&drelApi()?.read;", """  const drelDay=window.BanaDailyFreshCandidate.DAY;
  let dnewMake=null,dnewAttemptAt=0,dnewLegacy=false;
  const dnewToday=()=>date()===drelDay&&!bwpCarryDay&&bwpLessonDay()===drelDay;
  const dnewScope=()=>dnewToday()&&!dnewLegacy;
  const drelApi=()=>date()===drelDay?window.banaDailyFreshCloud:window.banaDailyReleaseCloud;
  const drelEligible=()=>(date()==='2026-12-21'||dnewToday())&&!bwpCarryDay&&bwpLessonDay()===date()&&bwpAllowed(bwpUid())&&drelApi()?.read;
  const dnewText='正在核對今日新字；還沒收到雲端確認，原有紀錄會保留。';
  function dnewSaved(day){
   return day===drelDay&&dailyReleaseUid===bwpUid()&&dailyReleaseDay===day&&dailyRelease?.status==='active'?dailyRelease:null;
  }
  async function dnewPrepare(force=false){
   if(!dnewScope()||!drelEligible()||bwpBusy||navigator.onLine===false||dnewMake||(!force&&Date.now()-dnewAttemptAt<15000))return;
   const uid=bwpUid(),day=date(),live=()=>dnewScope()&&bwpAllowed(uid)&&uid===bwpUid()&&day===date()&&!!bwpHost()?.isConnected;
   if(!live())return;
   dnewAttemptAt=Date.now();
   const work=Promise.resolve().then(async()=>{
    try{
     const remote=await drelGet(force);
     if(remote||!live())return;
     const raw=bwpReadData(bwpSlot(uid))||{days:{}},snapshot=bwpSnapshot(raw);
     const accepted=await drelApi().run(uid,day,'prepare',null,
      {stock:[...byWord].map(([ko,v])=>[ko,v[1]]),local:{days:snapshot.days,bubbleDays:raw.bubbleDays||{},wrong:snapshot.check60Wrong}},null,live);
     if(!live()||dailyReleaseUid!==uid||dailyReleaseDay!==day)return;
     dailyRelease=accepted;dailyReleaseMsg='';
    }catch(e){
     if(!live())return;
     const code=/^daily-[a-z-]+$/u.test(e?.message||'')?e.message:'daily-cloud-not-confirmed';
     dailyReleaseMsg='還沒核對到今天的新字（'+code+'）。原有紀錄未被替換。';
    }finally{
     if(dnewMake===work)dnewMake=null;
     if(live())draw();
    }
   });
   dnewMake=work;
  }
  function dnewPending(host) {
   const shell=els('article','bwp-shell'),head=els('header','bwp-head'),intro=els('section','bwp-intro'),message=els('p','',dailyReleaseMsg||dnewText);
   message.setAttribute('role','status');
   head.append(button('‹ 回備考森林',()=>miniHost?miniBack?.():goPage('forest'),'bwp-back'),els('h1','','小狐狸的每日單字'));
   intro.append(art(),message);
   shell.append(head,intro,button('再確認一次',()=>void dnewPrepare(true),'bwp-review'),button('查看原本的練習',()=>{dnewLegacy=true;draw();},'bwp-review'));
   host.replaceChildren(shell);
  }""")
    once("  window.BanaFixedDaily=Object.freeze({\n    async progress(day){", """  window.BanaFixedDaily=Object.freeze({
    pending(day){return day===drelDay&&!dnewSaved(day);},
    async progress(day){""")
    once("   if(!r.fresh1188&&drelCorrectionTarget(r)){", "   if(day==='2026-12-21'&&!r.fresh1188&&drelCorrectionTarget(r)){")
    once("       dailyRelease=await drelApi().run(uid,day,'answer',{id:r.id},null,{mode:md,word:word[0],correct:ok},()=>!!drelEligible()&&uid===bwpUid()&&day===date());",
         """       const accepted=await drelApi().run(uid,day,'answer',{id:r.id},null,{mode:md,word:word[0],correct:ok},()=>!!drelEligible()&&uid===bwpUid()&&day===date());
       if(uid!==bwpUid()||day!==date()||dailyReleaseUid!==uid||dailyReleaseDay!==day)return;
       dailyRelease=accepted;""")
    once("   view.append(head);\n   const status=els('p','bwp-audio-status',dailyReleaseMsg);",
         """   view.append(head);
   if(day===drelDay&&!dailyReleaseQuestion)view.append(button('查看原本的練習',()=>{dnewLegacy=true;draw();},'bwp-review'));
   const status=els('p','bwp-audio-status',dailyReleaseMsg);""")
    once("    storyRows(day){\n      if(!bwpValidDay(day))return [];","""    storyRows(day){
      if(day===drelDay)return (dnewSaved(day)?.words||[]).map(([ko,zh])=>({ko,zh}));
      if(!bwpValidDay(day))return [];""")
    once("  function currentView() {\n    const [, item]", """  function currentView() {
    if(dnewScope()){view='study';feedback=null;activeDate=bwpLessonDay();return;}
    const [, item]""")
    once("  function open(where, due='', stayMini=false) {\n    bwpCarryDay=", """  function open(where, due='', stayMini=false) {
    dnewLegacy=false;
    bwpCarryDay=""")
    once("    bubbleView=false;bubbleFeedback=null;\n    const [, item] = model(true);",
         """    bubbleView=false;bubbleFeedback=null;
    if(dnewScope()){if(!stayMini)goPage(pageId);draw(true);return;}
    const [, item] = model(true);""")
    once("      bwpCarryDay='';\n      miniHost = host;", "      bwpCarryDay='';dnewLegacy=false;\n      miniHost = host;")
    once("    if(drelEligible()){drelGet(false).catch(()=>{});if(drelAccepted()){drelMount(null,host);return;}}",
         """    if(dnewScope()){
      activeDate=drelDay;
      if(drelAccepted()&&dnewSaved(drelDay))drelMount(null,host);
      else{
        dnewPending(host);
        if(drelEligible())void dnewPrepare();
      }
      return;
    }
    if(!dnewToday()&&drelEligible()){drelGet(false).catch(()=>{});if(drelAccepted()){drelMount(null,host);return;}}""")
    once("    const shell = els('article', 'bwp-shell');\n    const head = els('header', 'bwp-head');\n    const heading = els('h1', '', bwpCarryDay?", """    const shell = els('article', 'bwp-shell');
    if(dnewToday()&&dnewLegacy)shell.append(button('回今天核對中的新字',()=>{dnewLegacy=false;draw();},'bwp-review'));
    const head = els('header', 'bwp-head');
    const heading = els('h1', '', bwpCarryDay?""")
    once("""        if(task==='daily-word-study')window.BanaFixedDaily?.progress(stamp(p.day)).then(r=>{
          if(!r||!entry.isConnected)return;
          tally.firstChild.nodeValue=r.passed+'/'+r.total;
          meter.max=r.total;meter.value=r.passed;
        }).catch(()=>{});""","""        if(task==='daily-word-study'){
          const iso=stamp(p.day),onlyReceipt=iso===window.BanaDailyFreshCandidate.DAY;
          if(onlyReceipt){tally.textContent='等待核對';meter.removeAttribute('value');}
          window.BanaFixedDaily?.progress(iso).then(r=>{
            if(!r||!entry.isConnected)return;
            if(onlyReceipt)tally.textContent=r.passed+'/'+r.total+' 字';
            else tally.firstChild.nodeValue=r.passed+'/'+r.total;
            meter.max=r.total;meter.value=r.passed;
          }).catch(()=>{});
        }""")
    return html

if __name__ == '__main__':
    src,dst=map(Path,sys.argv[1:3])
    dst.write_text(patch(src.read_text()))
