const p1Wire=window.BanaCourseP1SyncWire;
const p1Hash=s=>window.BanaSyncCore.fingerprint(s).slice(7);
const p1Digest=r=>p1Hash(JSON.stringify([r.mode,r.started,r.finished,r.ids,r.ids.map(id=>r.answers[id])]));
let p1Account=null,p1Epoch=0,p1Timer=0,p1Unsubscribe=null,p1SyncedFingerprint=null,p1WatcherSetup=false,p1Busy=false,p1Again=false;
let p1SyncNotice='';
function p1ClaimDay(result,section){
  if(!owner()||!ready())return null;
  const ref=map(load().sync.refs)[result.id];
  if(!ref)return null;
  if(ref==='!'||ref[1]!==section||ref[0]>now()||ref[2]!==p1Digest(result))return '!';
  return ref[0];
}
function p1KnownGrades(grades){
  return Object.fromEntries(Object.entries(map(grades)).map(([lesson,rows])=>[lesson,
    Object.fromEntries(Object.entries(map(rows)).flatMap(([id,flag])=>{
      if(p1Wire.hash(id))return [[id,flag]];
      // One-way conversion from the private, pre-sync preview key; no answer text leaves this device.
      try{const parsed=JSON.parse(id);
        if(Array.isArray(parsed)&&typeof parsed[0]==='string'&&Array.isArray(parsed[1]))
          return [[p1Hash(id),flag]];
      }catch{}
      return [];
    }))]));
}
function p1Intent(){
  const d=load(),assigned={};
  for(const [day,row] of Object.entries(d.days)){
    if(Number(day)<=now()&&Number.isInteger(row?.lesson)&&row.lesson>0&&!Object.hasOwn(map(d.sync.days),day))
      assigned[day]=[row.lesson,row.grammar?p1Hash(row.grammar):null];
  }
  const refs={};
  for(const item of topik.proofs(owner())){
    if(item.day<=now()&&p1Wire.examId(item.r.id))refs[item.r.id]=[item.day,item.section,p1Digest(item.r)];
  }
  return p1Wire.merge(d.sync,{start:d.start,days:assigned,grades:p1KnownGrades(d.lessons),refs});
}
function p1RememberProof(){
  if(!owner()||!ready())return;
  try{
    const d=load(),proposed=p1Intent();
    if(p1Wire.encode(proposed)!==p1Wire.encode(d.sync)){d.sync=proposed;store(d);}
  }catch{p1SyncNotice='每日清單未能附加同步識別，原始作答仍保留。';}
}
function p1Apply(packet){
  const before=load(), local=p1Intent();
  const next=p1Wire.merge(local,packet);
  const grades={...before.lessons};
  for(const [lesson,completed] of Object.entries(next.grades)){
    grades[lesson]={...map(grades[lesson]),...completed};
  }
  if(p1Wire.encode(before.sync)===p1Wire.encode(next)&&before.start===next.start&&
     JSON.stringify(before.lessons)===JSON.stringify(grades))return next;
  if(!store({...before,start:next.start,lessons:grades,sync:next}))throw Error('p1-storage');
  return next;
}
function p1Live(uid,epoch,cloud){
  return uid&&p1Epoch===epoch&&owner()===uid&&cloud.uid()===uid&&ready();
}
function p1SyncAuth(){
  p1Account=owner();p1Epoch++;p1SyncedFingerprint=null;p1SyncNotice='';p1WatcherSetup=false;
  p1Unsubscribe?.();p1Unsubscribe=null;clearTimeout(p1Timer);p1Timer=0;p1SyncQueue(0);
}
function p1SyncQueue(delay=500){
  const candidate=owner(),cloud=window.banaCourseP1Cloud;
  if(!candidate||!cloud||!ready()||cloud.uid()!==candidate||!navigator.onLine)return;
  if(p1Account!==candidate){p1SyncAuth();return;}
  if(p1Busy){p1Again=true;return;}
  if(p1Timer!==0&&delay!==0)return;
  clearTimeout(p1Timer);
  p1Timer=setTimeout(()=>{p1Timer=0;p1SyncOnce();},delay);
}
async function p1SyncOnce(){
  const uid=owner(),cloud=window.banaCourseP1Cloud,epoch=p1Epoch;
  if(!cloud||!p1Live(uid,epoch,cloud)||!navigator.onLine||p1Busy)return;
  const alive=()=>p1Live(uid,epoch,cloud);
  try{
    p1Busy=true;
    if(!p1WatcherSetup){
      p1WatcherSetup=true;
      p1Unsubscribe=cloud.watch?.(uid,alive,raw=>{
        if(!alive())return;
        try{p1Apply(p1Wire.decode(raw));p1SyncQueue();render();}
        catch{p1SyncNotice='每日清單暫未同步，未覆寫其他備份。';}
      })||null;
    }
    const intent=p1Intent(), encoded=p1Wire.encode(intent);
    if(p1SyncedFingerprint===encoded)return;
    const wire=await cloud.run(uid,alive,raw=>{
      const remote=p1Wire.decode(raw),next=p1Wire.merge(remote,intent);
      return next.start===null?raw:p1Wire.encode(next);
    });
    if(!alive())return;
    const received=p1Wire.decode(wire);
    const joined=p1Apply(received);
    p1SyncedFingerprint=p1Wire.encode(received);
    if(p1SyncedFingerprint!==p1Wire.encode(joined))p1SyncQueue();
    p1SyncNotice='每日清單帳號資料已讀取。舊測驗以核對實際作答為準。';
    render();
  }catch(error){
    if(alive()){
      p1SyncNotice=error?.message==='p1-limit'?'同步容量不足；每日清單仍保留在本機。':
        '每日清單暫未同步；本機和原有備份未被覆寫。';
      if(error?.message!=='p1-unready')p1SyncedFingerprint=null;
      for(const panel of [by('banaCourseP1Home'),by('banaCourseP1Station')]){
        const status=panel?.querySelector('small[data-course-p1-sync]');
        if(status)status.textContent=p1SyncNotice;
      }
    }
  }finally{
    p1Busy=false;
    if(p1Again){p1Again=false;p1SyncQueue();}
  }
}
window.addEventListener('online',()=>p1SyncQueue(0));
window.addEventListener('bana-course-p1-owner-ready',()=>{
  if(!ready())return;
  p1SyncQueue(0);
  render();
});
