/* BANA_P1_ORIGINAL_LISTENING_WIRE_V1
 * Optional R6 sidecar field, appended only when nonempty. No private note text,
 * audio, translations, vocabulary, or raw audio events are synced.
 */
const olID=x=>typeof x==='string'&&/^bana-original-listen-[a-z0-9-]{1,59}$/.test(x);
const olToken=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const olExact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function olCompactRow(v){
  if(v==='!')return v;
  if(!Array.isArray(v)||v.length!==10)return null;
  const [ids,rev,created,lease,mode,answers,plays,finished,heard,reserved]=v;
  if(!Array.isArray(ids)||ids.length!==5||new Set(ids).size!==5||!ids.every(olID)||
     !Number.isInteger(rev)||rev<1||rev>1000000||!clock(created)||
     !(mode===null||mode==='practice'||mode==='exam')||
     (lease!==null&&(!Array.isArray(lease)||lease.length!==2||!olToken(lease[0])||!clock(lease[1])||lease[1]<created))||
     !Array.isArray(answers)||answers.length!==5||!answers.every(a=>a===null||Number.isInteger(a)&&0<=a&&a<=3)||
     !Array.isArray(plays)||plays.length!==5||!plays.every(n=>Number.isInteger(n)&&n>=0&&n<=(mode==='exam'?1:99))||
     !Number.isSafeInteger(heard)||heard<0||heard>31||!Number.isSafeInteger(reserved)||reserved<0||reserved>31||
     (mode===null&&plays.some(Boolean))||(mode!=='exam'&&reserved!==0)||
     plays.some((n,i)=>(heard&(1<<i))&&!n||mode==='exam'&&n&&!(reserved&(1<<i)))||
     (finished!==null&&(!clock(finished)||finished<created||lease!==null||!mode||answers.includes(null)||plays.includes(0)||heard!==31)))return null;
  return [ids.slice(),rev,created,lease===null?null:lease.slice(),mode,answers.slice(),plays.slice(),finished,heard,reserved];
}
const olCompact=(r,start)=>tidy(r,k=>dayKey(k)&&+k>=start,olCompactRow);
function olJoinRow(a,b){
  if(a==='!'||b==='!')return '!';
  if(!olExact(a[0],b[0])||a[2]!==b[2])return '!';
  if(a[7]!==null&&b[7]===null)return a;
  if(b[7]!==null&&a[7]===null)return b;
  if(a[7]!==null&&b[7]!==null)return olExact(a,b)?a:'!';
  if(a[1]!==b[1])return a[1]>b[1]?a:b;
  return olExact(a,b)?a:'!';
}
