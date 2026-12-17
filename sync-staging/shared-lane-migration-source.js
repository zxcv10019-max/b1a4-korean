/* Staging migration source helper. Read an account's own legacy Firestore document through its existing app login. */
(function(g){'use strict';
function checkedLegacyReader({auth,projectId,uid,fetcher=fetch,allowedProject='b1a4-cc0af'}){
 const check=(v,code)=>{if(!v)throw Object.assign(Error(code),{code});};
 const fixed=()=>{const u=auth.currentUser;check(u&&u.uid===uid,'owner-changed');return u};
 check(projectId===allowedProject&&/^[a-z0-9-]+$/.test(projectId),'wrong-project');
 check(/^[A-Za-z0-9_-]{1,128}$/.test(uid),'bad-account');
 const name='projects/'+projectId+'/databases/(default)/documents/b1a4StudyData/'+uid;
 const url='https://firestore.googleapis.com/v1/'+name;
 return async()=>{
  const signedIn=fixed(), idToken=await signedIn.getIdToken();fixed();
  const res=await fetcher(url,{headers:{Authorization:'Bearer '+idToken},cache:'no-store',credentials:'omit',redirect:'error'});
  fixed();
  check(res.ok,'legacy-read-http-'+Number(res.status));
  const cloud=await res.json();fixed();
  check(cloud?.name===name&&typeof cloud.updateTime==='string'&&cloud.fields&&Object.keys(cloud.fields).length>0,'invalid-legacy-response');
  return {updateTime:cloud.updateTime,fields:cloud.fields};
 };
}
const array=value=>Array.isArray(value?.arrayValue?.values)?value.arrayValue.values:[];
function countSource(fields){
 function cards(value){
  return String(value||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).filter(line=>{
   const p=line.includes('\t')?line.split('\t'):line.includes(' - ')?line.split(' - '):line.includes(',')?line.split(','):line.split(/\s{2,}/);
   return !!(p[0]||'').trim()&&!!p.slice(1).join(' ').trim();
  }).length;
 }
 const folders=array(fields.folders);
 return {folders:folders.length,words:folders.reduce((n,x)=>n+cards(x?.mapValue?.fields?.content?.stringValue),0),grammar:array(fields.grammarPoints).length,dialogues:array(fields.dialogues).length};
}
g.BanaMigrationSourceDraft=Object.freeze({checkedLegacyReader,countSource});
if(typeof module==='object')module.exports=g.BanaMigrationSourceDraft;
})(globalThis);