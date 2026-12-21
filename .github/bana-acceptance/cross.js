/* BANA_CROSS_VOCAB_1185: read-only, sense-aware review evidence. */
(function(root){'use strict';
const koKey=s=>typeof s==='string'?s.normalize('NFC').replace(/\s+/gu,'').trim():'';
const zhKey=s=>typeof s==='string'?s.normalize('NFKC').replace(/\s+/gu,'').trim():'';
const glosses=s=>[...new Set(String(s||'').split(/[、,，;；／/]+/u).map(zhKey).filter(x=>x&&x!=='中文資料尚未同步'))];
// Exception is exact and qualified by the meaning in both records; not a general gloss-based synonym rule.
const familyGloss='家庭主婦';
const termKey=(ko,zh)=>zh===familyGloss&&['가정주부','주부'].includes(ko)?'@homemaker':ko;
const finiteDate=x=>Number.isSafeInteger(x)&&x>0;
function gather(records,day,dueToPeer){
 const out=[];
 for(const r of Array.isArray(records)?records:[]){
  if(!finiteDate(r?.day)||r.day>day||(!dueToPeer&&r.day===day)||!Array.isArray(r.rows))continue;
  const passed=new Set([...(Array.isArray(r.recognition)?r.recognition:[]),...(Array.isArray(r.dictation)?r.dictation:[])].map(koKey));
  for(const row of r.rows)if(Array.isArray(row)&&row[0]&&row[1]&&passed.has(koKey(row[0])))out.push({ko:row[0],zh:row[1]});
 }
 return out;
}
function make(entries){
 const set=new Set();
 for(const w of entries||[]){const ko=koKey(w?.ko);if(ko)for(const z of glosses(w.zh))set.add(termKey(ko,z)+'\0'+z);}
 const has=(ko,zh)=>{const k=koKey(ko),senses=glosses(zh);return Boolean(k&&senses.length&&senses.every(z=>set.has(termKey(k,z)+'\0'+z)));};
 return Object.freeze({has,size:set.size});
}
root.BanaCrossVocabulary=Object.freeze({make,gather,koKey});
})(globalThis);
