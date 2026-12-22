from pathlib import Path
s=Path('stage-1191/index.html').read_text()
head='''<meta http-equiv="Content-Security-Policy" content="connect-src 'none'">
<script>
const ActualDate=Date;window.Date=class extends ActualDate{constructor(...v){super(...(v.length?v:['2026-12-22T02:30:00Z']));}static now(){return ActualDate.parse('2026-12-22T02:30:00Z');}};
</script>'''
stage='''<script>
(async()=>{
 const done=(text)=>{const r=document.createElement('pre');r.id='BANA1191-QA';r.textContent=text;document.body.append(r);};
 try{
  if(!window.BanaIntegratedStories||window.BanaDailyFreshCandidate?.DAY!=='2026-12-22')throw Error('independent entrypoint missing');
  const cards=Array.from({length:30},(_,i)=>({ko:'연습'+String.fromCharCode(0xac00+i),zh:'練習字義'+i}));
  window.banaDailyMustCloud={uid:()=> 'fixture-only'};
  let cloudMutations=0,releaseRead;
  const proof=new Promise(resolve=>{releaseRead=resolve;});
  window.banaDailyFreshCloud={read:()=>proof,run:async()=>{cloudMutations++;throw Error('unexpected mutation');}};
  const receipt={uid:'fixture-only',id:'a'.repeat(64),day:'2026-12-22',status:'active',words:cards.map(w=>[w.ko,w.zh]),answers:{ko:[],zh:[],missed:[]}};
  const exerciseHost=document.createElement('div');exerciseHost.id='qaDailyHost';document.body.append(exerciseHost);
  const sameDate=new Date().toISOString().slice(0,10);
  if(sameDate!=='2026-12-22')throw Error('fixture day');
  let submits=0;
  window.fetch=async()=>({ok:true,json:async()=>({schema:1,storyProgressWrite:false,storyMainFlow:false,storyDailyGate:false})});
  window.banaStoryAccountProgress={uid:()=>null,active:()=>false,submit:async()=>{submits++;throw Error('unexpected cloud write');}};
  const app=window.BanaIntegratedStories;
  if(await app.canWriteStories()!==false)throw Error('write flag');
  const click=(dlg,text)=>{const b=[...dlg.querySelectorAll('button')].find(e=>e.textContent===text);if(!b)throw Error(text+' missing');b.click();};
  window.banaDailyWords.enterMini(exerciseHost,()=>{});
  if(!exerciseHost.textContent.includes('正在核對今日新字')||exerciseHost.querySelector('[data-bwp-fixed-daily]')||exerciseHost.textContent.includes('0/30'))throw Error('showed unconfirmed Daily progress');
  releaseRead(receipt);
  const wait=async select=>{for(let i=0;i<45;i++){const n=select();if(n)return n;await new Promise(resolve=>setTimeout(resolve,40));}throw Error('entry timed out');};
  await wait(()=>exerciseHost.querySelector('[data-bwp-fixed-daily] [data-bana-story-entry]'));
  exerciseHost.querySelectorAll('.bwp-tab')[1].click();
  await wait(()=>exerciseHost.querySelector('[data-bwp-fixed-daily] [data-bana-story-entry]'));
  click(exerciseHost,'接著讀單字故事');
  await wait(()=>document.querySelector('#banaStoryFlowDialog mark'));
  const dlg=document.getElementById('banaStoryFlowDialog');
  if(!dlg?.open||dlg.querySelectorAll('mark').length!==6||!dlg.textContent.includes('小狐狸本機短篇'))throw Error('original local story did not open');
  click(dlg,'取消高亮，開始作答');
  if(dlg.querySelector('mark'))throw Error('markers still shown');
  const groups=[...dlg.querySelectorAll('fieldset')];
  if(groups.length!==7)throw Error('answer UI');
  for(const g of groups)g.querySelector('input').click();
  click(dlg,'交卷後看中文');
  if(dlg.querySelector('fieldset')||!dlg.querySelector('.bws-zh'))throw Error('grade and chinese UI');
  const saved=app.prepare('daily').state;
  const first=Object.values(saved.batches)[0].daily[0];
  if(!first.answered.D1?.submitted||Object.keys(first.answered.D1.responses).length!==7||(submits!==0||cloudMutations!==0))throw Error('local unanswered or cloud attempt');
  await app.open('daily',null);
  if(!dlg.querySelector('.bws-zh')||submits!==0)throw Error('reopen did not preserve the attempt');
  done('PASS 1191 actual mini Daily redraw entry, 6 highlighted marks removed, 7 answers persisted across open, Chinese after submit, zero cloud writes');
 }catch(e){done('FAIL '+e.message);}
})();
</script>'''
# Only the isolated synthetic browser fixture supplies mock bank rows and no network.
s=s.replace('<head>','<head>'+head,1)
assert s.count('</body>')==1
Path('smoke-browser.html').write_text(s.replace('</body>',stage+'</body>',1))
