/* Read-only migration planner. No network, Firebase, storage or activation side effects. */
(function(root){
'use strict';
const PART=262144, HEADER=8192, CAP=PART+HEADER, MAX_PARTS=256;
const enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
const routes={
 'folders':'folders groups categories collapsedGroups collapsedCategories subfolders collapsedSubfolders',
 'grammar':'grammarPoints grammarCategories',
 'one-on-one':'oneOnOne',
 'materials':'sentenceEntries dialogues dialogueCategories lyricsSongs novels novelChapters voiceSpeed',
 'study-records':'stats masteryData wrongBookData graduationData folderPracticeStats flashSeenData activityLog favorites',
 'topik-current':'_banaTopikTodayWordsV1 _banaTopikPracticeV1 _banaTopikCompactV2',
 'topik-review':'_banaTopikOfficialReviewV1 _banaTopikOfficialAnnotationsV1',
 'topik-history':'_banaTopikWordHistoryV1',
 'topik-course':'_banaCourseP1V1',
 'weekly':'_banaTopikWeeklyOfficialV1 _banaWeeklyDictationV1 _banaWeeklyDaily150V1',
 'daily-must':'_banaDailyMustProgressV1 _banaDailyMustCheck15V1 _banaDailyMustCheckMissesV1 _banaDailyMustCheck60V1 _banaDailyMustCheck60WrongV1 _banaDailyMustBubbleV1',
 'workbook':'_banaFoxPassedWordsV1'
};
const groups=new Map(Object.entries(routes).flatMap(([group,names])=>names.split(' ').map(name=>[name,group])));
const plain=v=>v&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const tag=v=>/^[a-f0-9]{64}$/.test(v||'');
const utf=s=>enc.encode(s).length;
function need(yes,msg){if(!yes)throw Object.assign(Error(msg),{banaCode:['document budget exceeded','too many chunks'].includes(msg)?'SHARD_CAP':'SHARD_INVALID'});}
function canonical(o){
 if(Object.is(o,-0))return '-0';
 if(o===null||typeof o==='boolean'||typeof o==='string'||typeof o==='number'&&Number.isFinite(o))return JSON.stringify(o);
 if(Array.isArray(o))return '['+o.map(canonical).join(',')+']';
 need(plain(o),'unrepresentable source value');
 return '{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canonical(o[k])).join(',')+'}';
}
const digest=async b=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',b)), x=>x.toString(16).padStart(2,'0')).join('');
function size(path,data){
 const value=v=>typeof v==='string'?utf(v)+1:typeof v==='number'&&Number.isSafeInteger(v)?8:v instanceof Uint8Array?v.byteLength:(()=>{throw Error('unexpected stored type');})();
 return 48+path.split('/').reduce((n,s)=>n+utf(s)+1,0)+Object.entries(data).reduce((n,[k,v])=>n+utf(k)+1+value(v),0);
}
// Transport from the original REST response is typed JSON. Never coerce Firestore numbers,
// timestamps, references or bytes to app-native values during the lossless migration.
async function build(uid,fields){
 need(typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid),'invalid UID');
 need(plain(fields)&&Object.keys(fields).length>0,'missing typed source fields');
 for(const v of Object.values(fields))need(plain(v)&&Object.keys(v).length===1,'non-typed source field');
 const original=canonical(fields), revision=await digest(enc.encode(original));
 const base='banaSyncV2/'+uid+'/versions/'+revision;
 const lanes=Object.create(null);
 for(const [key,v] of Object.entries(fields)) (lanes[groups.get(key)||'legacy-extra']??=Object.create(null))[key]=v;
 const docs=[], add=(path,data,limit)=>{const bytes=size(path,data);need(bytes<=limit,'document budget exceeded');docs.push({path,data,bytes,limit});};
 const manifests=[];
 for(const lane of Object.keys(lanes).sort()){
  const bytes=enc.encode(canonical(lanes[lane])), parts=Math.ceil(bytes.length/PART);
  need(parts<=MAX_PARTS,'too many chunks');const checksum=await digest(bytes);
  const data={parts, byteLength:bytes.length,checksum,fieldCount:Object.keys(lanes[lane]).length};
  const lp=base+'/lanes/'+lane;add(lp,data,HEADER);manifests.push(lane);
  for(let i=0;i<parts;i++){
   const payload=bytes.slice(i*PART,(i+1)*PART), hash=await digest(payload);
   add(lp+'/chunks/'+String(i).padStart(6,'0'),{payload,hash},CAP);
  }
 }
 add(base,{lanes:manifests.join(','),checksum:revision,fieldCount:Object.keys(fields).length,schema:2},HEADER);
 return {base,revision,docs};
}
async function verify(plan,read){
 need(typeof plan?.base==='string'&&tag(plan.revision)&&plan.base.endsWith('/versions/'+plan.revision),'invalid version pointer');
 const index=await read(plan.base);
 need(index?.schema===2&&index.checksum===plan.revision&&typeof index.lanes==='string'&&Number.isSafeInteger(index.fieldCount)&&index.fieldCount>0&&size(plan.base,index)<=HEADER,'missing revision index');
 const lanes=index.lanes.split(','), allowed=new Set([...Object.keys(routes),'legacy-extra']);
 need(lanes.every(l=>allowed.has(l))&&new Set(lanes).size===lanes.length,'invalid lane index');
 const restored=Object.create(null);
 for(const lane of lanes){
  const lp=plan.base+'/lanes/'+lane,m=await read(lp);
  need(m&&Number.isSafeInteger(m.parts)&&m.parts>0&&m.parts<=MAX_PARTS&&Number.isSafeInteger(m.byteLength)&&m.byteLength>0&&Math.ceil(m.byteLength/PART)===m.parts&&tag(m.checksum),'invalid lane manifest');
  const expected=plan.docs?.find(x=>x.path===lp)?.data;
  need((!plan.docs||expected&&canonical(expected)===canonical(m))&&size(lp,m)<=HEADER,'manifest differs');
  const joined=new Uint8Array(m.byteLength);
  for(let i=0;i<m.parts;i++){
   const p=lp+'/chunks/'+String(i).padStart(6,'0'), val=await read(p);
   need(val?.payload instanceof Uint8Array&&Object.keys(val).length===2&&tag(val.hash)&&val.payload.length===Math.min(PART,m.byteLength-i*PART)&&size(p,val)<=CAP&&await digest(val.payload)===val.hash,'shard missing, oversized or damaged');
   joined.set(val.payload,i*PART);
  }
  need(await digest(joined)===m.checksum,'lane checksum mismatch');
  const values=JSON.parse(dec.decode(joined));
  need(plain(values)&&Object.keys(values).length===m.fieldCount,'lane field count mismatch');
  for(const [k,v] of Object.entries(values)){
   need((groups.get(k)||'legacy-extra')===lane&&!Object.hasOwn(restored,k),'duplicate or misrouted key');
   restored[k]=v;
  }
 }
 need(Object.keys(restored).length===index.fieldCount&&size(plan.base,index)<=HEADER&&await digest(enc.encode(canonical(restored)))===plan.revision,'source checksum mismatch');
 return restored;
}
root.BanaShardPlan=Object.freeze({build,verify,canonical,size,PART,HEADER,CAP});
if(typeof module==='object')module.exports=root.BanaShardPlan;
})(globalThis);

