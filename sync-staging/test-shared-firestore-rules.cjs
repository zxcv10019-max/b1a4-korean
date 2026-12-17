
const {spawn}=require('node:child_process'),A=require('node:assert/strict');
const jar=process.env.FIRESTORE_EMULATOR_JAR, p=48483, project='demo-bana-owner-only';
if(!jar) throw Error('FIRESTORE_EMULATOR_JAR must specify the local Firestore Emulator JAR');
const path=require('node:path'),fs=require('node:fs');
const r=fs.readFileSync(path.join(__dirname,'firestore-shared-emulator.rules'),'utf8');
const child=spawn('python3',['-c','import os,sys; data=os.read(3,65536); fd=os.memfd_create("fixture-rules",flags=0); os.write(fd,data); os.lseek(fd,0,0); args=sys.argv[1:]; args[args.index("RULESFD")]="/proc/self/fd/"+str(fd); os.execvp(args[0],args)','java','-XX:ActiveProcessorCount=2','-jar',jar,'--host','127.0.0.1','--port',String(p),'--rules','RULESFD','--project_id',project,'--single_project_mode','true'],{stdio:['ignore','pipe','pipe','pipe']});
child.stdio[3].on('error',console.error); child.stdio[3].end(r);
let log='';child.stdout.on('data',x=>log+=String(x));child.stderr.on('data',x=>log+=String(x));child.on('error',console.error);
const base='http://127.0.0.1:'+p+'/v1/projects/'+project+'/databases/(default)/documents/';
const add=(x)=>Buffer.from(JSON.stringify(x)).toString('base64url');
const token=(uid,email='one@bana.test',verify=true)=>{let now=Math.floor(Date.now()/1000);return add({alg:'none',typ:'JWT'})+'.'+add({iss:'https://securetoken.google.com/'+project,aud:project,iat:now,exp:now+3600,auth_time:now,sub:uid,user_id:uid,email_verified:verify,email,firebase:{sign_in_provider:'password',identities:{}}})+'.';};
const h='a'.repeat(64), fresh='c'.repeat(64), prior='b'.repeat(64),hash='f'.repeat(64),uid='oneFixture';
const prefix='banaSyncV2/'+uid+'/',manifest=prefix+'versions/'+h, lane=prefix+'lanes/daily-must/revisions/'+hash, part=lane+'/chunks/000000', pointer=prefix+'pointers/active';
const s=stringValue=>({stringValue}), i=x=>({integerValue:String(x)});
const content={payload:{bytesValue:'YWJj'},hash:s(hash)},desc={parts:i(1),byteLength:i(3),checksum:s(hash),fieldCount:i(1)},m={schema:i(2),laneRevisions:{mapValue:{fields:{'daily-must':s(hash)}}},checksum:s(h),fieldCount:i(1)},ptr={schema:i(2),revision:s(prior),base:s(prior)};
let checks=0;
async function req(path, method='GET', auth=token(uid), fields, query=''){
 const out=await fetch(base+path+query,{method,headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(fields?{'Content-Type':'application/json'}:{})},body:fields?JSON.stringify({fields}):undefined});
 const body=await out.json();return [out.status,body];
}
async function check(name,expected,...args){const [status,body]=await req(...args);A.equal(status,expected,name+' '+JSON.stringify(body));console.log('PASS '+name+' '+status);checks++;return body;}
(async()=>{
 for(let x=0;x<50;x++){if(log.includes('Dev App Server is now running'))break;if(child.exitCode!==null)throw Error(log);await new Promise(r=>setTimeout(r,100));}
 await check('seed emulator legacy document',200,'b1a4StudyData/'+uid,'PATCH','owner',{stats:i(77)});
 const legacy=await check('owner reads legacy',200,'b1a4StudyData/'+uid);
 await check('owner cannot update frozen legacy',403,'b1a4StudyData/'+uid,'PATCH',token(uid),{stats:i(88)});
 await check('no pointer before staging',404,pointer);
 await check('owner creates own shard',200,part,'PATCH',token(uid),content);
 await check('owner creates own lane',200,lane,'PATCH',token(uid),desc);
 await check('owner seals own immutable manifest',200,manifest,'PATCH',token(uid),m);
 for(const [name,path] of [['chunk',part],['lane',lane],['manifest',manifest]]){
  await check('owner re-reads '+name,200,path);
  await check('other verified UID cannot read '+name,403,path,'GET',token('twoFixture','two@bana.test'));
  await check('anonymous cannot read '+name,403,path,'GET','');
 }
 const unsealed=prefix+'lanes/topik-current/revisions/'+fresh+'/chunks/000001';
 await check('different verified UID cannot create valid new unsealed chunk under member',403,unsealed,'PATCH',token('twoFixture','two@bana.test'),content);
 await check('anonymous cannot create valid new unsealed chunk under member',403,unsealed,'PATCH','',content);
 await check('owner can create that exact unsealed chunk after both denials',200,unsealed,'PATCH',token(uid),content);
 const second='banaSyncV2/twoFixture/', ownToken=token('twoFixture','two@bana.test');
 await check('second owner independently creates their valid own manifest',200,second+'versions/'+h,'PATCH',ownToken,m);
 await check('other UID denied pointer on primary account',403,pointer,'PATCH',ownToken,{...ptr,revision:s(h)});
 await check('unverified owner read refused',403,part,'GET',token(uid,'one@bana.test',false));
 await check('owner cannot replace existing shard',403,part,'PATCH',token(uid),{...content,payload:{bytesValue:'eHl6'}});
 await check('owner cannot delete existing shard',403,part,'DELETE');
 await check('owner cannot replace manifest',403,manifest,'PATCH',token(uid),{...m,fieldCount:i(2)});
 await check('owner cannot append to sealed revision',403,lane+'/chunks/000001','PATCH',token(uid),content);
 await check('other UID collection listing denied',403,prefix+'versions','GET',token('twoFixture','two@bana.test'));
 await check('anonymous collection listing denied',403,prefix+'versions','GET','');
 await check('staging did not create pointer',404,pointer);
 await check('owner cannot activate unapproved base',403,pointer,'PATCH',token(uid),{...ptr,base:s(hash),revision:s(h)});
 await check('owner cannot activate unapproved revision',403,pointer,'PATCH',token(uid),{...ptr,revision:s(fresh)});
 await check('owner activates approved sealed revision',200,pointer,'PATCH',token(uid),{...ptr,revision:s(h)});
 await check('owner seals distinct root reusing earlier lane',200,prefix+'versions/'+fresh,'PATCH',token(uid),{...m,checksum:s(fresh)});
 await check('owner cannot change frozen legacy base',403,pointer,'PATCH',token(uid),{...ptr,base:s(hash),revision:s(fresh)});
 await check('CAS coordinator can update pointer same legacy base to new sealed root',200,pointer,'PATCH',token(uid),{...ptr,revision:s(fresh)});
 await check('owner cannot remove active pointer',403,pointer,'DELETE');
 const after=await check('legacy readback identical after stage+activation+update',200,'b1a4StudyData/'+uid);A.deepEqual(legacy,after);
 console.log('MATRIX COMPLETE',checks,'all against localhost only');
})().catch(e=>{console.error(e,log);process.exitCode=1}).finally(()=>child.kill('SIGTERM'));