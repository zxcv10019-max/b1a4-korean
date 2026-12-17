/* Per browser/account random key. Only this audit namespace is written. No secret or backup storage. */
(function(g){'use strict';
const E=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function open(uid){
 if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid))throw Error('owner');
 const tag=hex(await crypto.subtle.digest('SHA-256',E.encode('bana-audit-v4-owner\0'+uid)));
 const k='bana-audit-v4-local-id-key:'+tag;
 let raw=localStorage.getItem(k);
 if(raw===null){raw=hex(crypto.getRandomValues(new Uint8Array(32)));localStorage.setItem(k,raw);raw=localStorage.getItem(k);}
 if(!/^[a-f0-9]{64}$/.test(raw||''))throw Error('stable-key-unavailable');
 const bytes=Uint8Array.from(raw.match(/../g),x=>parseInt(x,16));
 const key=await crypto.subtle.importKey('raw',bytes,{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Object.freeze({ownerKey:bytes,id:async(prefix,namespace,input)=>prefix+'-'+hex(await crypto.subtle.sign('HMAC',key,E.encode('bana-audit-v4\0'+namespace+'\0'+input))).slice(0,20).toUpperCase()});
}
g.BanaOwnerAuditId=Object.freeze({open});
})(globalThis);
