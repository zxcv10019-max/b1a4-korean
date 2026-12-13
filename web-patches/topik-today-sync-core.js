((root)=>{
'use strict';
const fields=['recognition','dictation','missed','seen','wrong','retrySeen'];
const json=value=>JSON.stringify(value);
const cleanText=(value,max)=>typeof value==='string'&&value.length<=max?value.trim().normalize('NFC'):'';
const modeOf=value=>value==='recognition'?'recognition':'dictation';
const MAX_BYTES=30000;
function normalize(value) {
  if(!value||value.v!==1||!Number.isInteger(value.day)||value.day<19000||value.day>50000||
     !Array.isArray(value.rows)||value.rows.length<1||value.rows.length>30)throw Error('invalid');
  const rows=[], keys=new Set();
  for(const row of value.rows){
    if(!Array.isArray(row)||row.length!==2)throw Error('invalid');
    const ko=cleanText(row[0],120),zh=cleanText(row[1],300);
    if(!ko||!zh||keys.has(ko))throw Error('invalid');
    keys.add(ko);rows.push([ko,zh]);
  }
  const result={v:1,day:value.day,rows};
  for(const field of fields){
    if(!Array.isArray(value[field])||value[field].length>30)throw Error('invalid');
    const selected=new Set(value[field]);
    result[field]=rows.map(row=>row[0]).filter(word=>selected.has(word));
  }
  result.seen=rows.map(row=>row[0]).filter(key=>result.seen.includes(key)||result.dictation.includes(key)||result.wrong.includes(key));
  result.retryStarted=value.retryStarted===true;
  result.quiz=value.quiz===true;
  result.mode=modeOf(value.mode);
  result.cursor=keys.has(value.cursor)?value.cursor:null;
  return result;
}
function decode(raw){
  if(raw===undefined||raw===null)return null;
  if(typeof raw!=='string'||raw.length>MAX_BYTES)throw Error('invalid');
  try{return normalize(JSON.parse(raw));}catch{throw Error('invalid');}
}
function encode(value){const raw=json(normalize(value));if(raw.length>MAX_BYTES)throw Error('invalid');return raw;}
function same(a,b){return !!a&&!!b&&a.day===b.day&&json(a.rows)===json(b.rows);}
function fromLocal(day,d,lookup) {
  if(!d?.keys?.length)return null;
  const rows=d.keys.map(ko=>[ko,lookup.get(ko)?.zh]);
  // If a bank is missing, do not publish an incomplete substitute for today's deck.
  if(rows.some(x=>!x[1]))throw Error('missing-words');
  const mode=d.passesByMode, retry=d.dictationRetestV1;
  return normalize({v:1,day,rows,recognition:mode?.recognition??d.passed??[],dictation:mode?.dictation??[],
    missed:d.missed??[],seen:retry?.seen??[],wrong:retry?.wrong??[],retrySeen:retry?.retrySeen??[],
    retryStarted:retry?.retryStarted,quiz:d.quiz,mode:d.mode,cursor:d.keys[d.pos]});
}
function current(raw,day){
  const saved=decode(raw);
  if(saved?.day>day)throw Error('time');
  return saved?.day===day?saved:null;
}
function merge(day,remote,local){
  if(local&&local.day!==day||remote&&remote.day!==day)throw Error('time');
  if(!remote){if(!local)throw Error('missing');return normalize(local);}
  if(!local)return normalize(remote);
  const meanings=new Map(local.rows), allowed=new Set(remote.rows.filter(([ko,zh])=>meanings.get(ko)===zh).map(row=>row[0]));
  const result={...remote};
  for(const field of fields)result[field]=[...new Set([...remote[field],...local[field].filter(word=>allowed.has(word))])];
  if(same(remote,local)){
    result.quiz=remote.quiz||local.quiz;
    result.retryStarted=remote.retryStarted||local.retryStarted;
    // Do not replace canonical mode unless there was no started cloud quiz.
    if(!remote.quiz&&local.quiz){result.mode=local.mode;result.cursor=local.cursor;}
  }
  return normalize(result);
}
function apply(saved,prior,local){
  const compatible=same(saved,local), base=compatible?{...prior}:{};
  const keys=saved.rows.map(row=>row[0]), active=compatible&&prior.quiz?local:saved;
  return {...base, keys, passed:keys.filter(key=>saved.recognition.includes(key)||saved.dictation.includes(key)),
    passesByMode:{recognition:saved.recognition,dictation:saved.dictation},missed:saved.missed,
    quiz:saved.quiz,mode:active.mode,pos:Math.max(0,keys.indexOf(active.cursor)),
    dictationRetestV1:{seen:saved.seen,wrong:saved.wrong,retrySeen:saved.retrySeen,retryStarted:saved.retryStarted},
    topikSyncRowsV1:saved.rows};
}
const api={current,decodeStored:decode,normalize,encode,fromLocal,same,merge,apply};
root.BanaTopikTodaySync=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
