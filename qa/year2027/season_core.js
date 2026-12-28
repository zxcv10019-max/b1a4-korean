/* BANA_2027_SEASON — pure calendar & source planning. Existing records have no role in the new epoch. */
(function(root){'use strict';
 const START=Date.UTC(2027,0,1)/86400000, MS=86400000;
 const iso=d=>new Date(d*MS).toISOString().slice(0,10);
 const day=s=>typeof s==='number'?s:Date.parse(s+'T00:00:00Z')/MS;
 const dow=d=>new Date(d*MS).getUTCDay();
 const norm=s=>typeof s==='string'?s.trim().normalize('NFC'):'';
 const key=r=>JSON.stringify([norm(r[0]),norm(r[1])]);
 const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const pause=d=>day(d)>=START-3&&day(d)<START;
 const current=d=>day(d)>=START;
 const valid=r=>Array.isArray(r)&&/^[가-힣]+(?: [가-힣]+){0,3}$/.test(norm(r[0]))&&norm(r[0]).length<=30&&/[\u3400-\u9fff]/u.test(norm(r[1]))&&norm(r[1]).length<=100&&!['은정기가','은전기가','엘리베리터'].includes(norm(r[0]));
 const clean=r=>[norm(r[0]),norm(r[1]),norm(r[2]).slice(0,220),norm(r[3]).slice(0,220)];
 const newDay=(d,saturday=false)=>current(d)&&dow(day(d))!==0&&(dow(day(d))!==6||saturday||day(d)===START+1);
 const weekStart=d=>day(d)-((dow(day(d))+6)%7);
 function chooseSources(doc,parse){
   if(!Array.isArray(doc?.folders)||!Array.isArray(doc?.groups)||!Array.isArray(doc?.categories))throw Error('season-source-missing');
   const cat=doc.categories.filter(x=>norm(x.name)==='大家的韓國語');
   if(cat.length!==1)throw Error('season-textbook-not-unique');
   const gs=doc.groups.filter(g=>g.categoryId===cat[0].id);
   const alpha=gs.filter(g=>norm(g.name)==='韓國40音');
   if(alpha.length!==1)throw Error('season-alphabet-not-unique');
   const gOrder=[alpha[0],...gs.filter(g=>g!==alpha[0])].map(g=>g.id);
   const textbook=doc.folders.filter(f=>gOrder.includes(f.groupId)&&!f.topikPackId).sort((a,b)=>gOrder.indexOf(a.groupId)-gOrder.indexOf(b.groupId));
   const a=textbook.findIndex(f=>f.groupId===alpha[0].id&&norm(f.name)==='韓國40音');
   if(a<0)throw Error('season-alphabet-bank-missing');const first=textbook.splice(a,1)[0];textbook.unshift(first);
   const packs=doc.folders.filter(f=>/^bana_topik_i_words_\d+$/.test(f.topikPackId||'')).sort((a,b)=>Number(a.topikPackId.split('_').at(-1))-Number(b.topikPackId.split('_').at(-1)));
   if(!packs.length||packs[0].topikPackId!=='bana_topik_i_words_0'||new Set(packs.map(f=>f.topikPackId)).size!==packs.length)throw Error('season-topik-topic-one-missing');
   const rows=banks=>{const seen=new Set(),out=[];for(const f of banks)for(const p of parse(f.content||'')){
     const meta=f.cardMeta?.[p.term],ex=Array.isArray(meta?.examples)?meta.examples[0]:null;
     const r=clean([p.term,p.definition,meta?.example||ex?.kr||ex?.example,meta?.exampleZh||ex?.zh||ex?.exampleZh]);
     if(valid(r)&&!seen.has(key(r))){seen.add(key(r));out.push(r);}
   }return out;};
   const daily=rows(textbook),topik=rows(packs);
   if(daily.length<30||topik.length<30)throw Error('season-stock-short');
   return {v:1,start:START,daily,topik,first:{daily:first.name,topik:packs[0].name}};
 }
 // Stable chronological schedule. A Korean/Chinese pair is consumed exactly once across tracks;
 // distinct Chinese senses of an identical Korean form may occur on DIFFERENT days, unchanged.
 function schedule(source,to,saturday=false){
   to=day(to);if(!Number.isInteger(to)||to<START||to-START>3660||source?.start!==START)throw Error('season-date');
   const out={},used=new Set();
   const draw=stock=>{
     const selected=[],terms=new Set();
     for(const row of stock){const k=key(row);if(!valid(row)||used.has(k)||terms.has(row[0]))continue;
       selected.push(clean(row));used.add(k);terms.add(row[0]);if(selected.length===30)break;}
     return selected;
   };
   for(let d=START;d<=to;d++){
     if(!newDay(d,saturday))continue;
     // TOPIK topic order first; the personal bank fills with next available distinct pairs.
     const topik=draw(source.topik),daily=draw(source.daily);
     out[d]={daily,topik};
   }
   return out;
 }
 function reviewDates(d,saturday=false){
   d=day(d);if(!current(d))return [];
   const begin=Math.max(START,weekStart(d));
   const available=[];for(let x=begin;x<d;x++)if(newDay(x,saturday))available.push(x);
   if(dow(d)===0)return available;
   if(newDay(d,saturday)&&available.length===2)return available;
   return [];
 }
 function review(source,d,saturday=false){
   const plan=schedule(source,d,saturday), dates=reviewDates(d,saturday),cap=dow(day(d))===0?150:60;
   return Object.fromEntries(['daily','topik'].map(t=>[t,dates.flatMap(x=>plan[x]?.[t]||[]).slice(0,cap)]));
 }
 root.Bana2027Season=Object.freeze({START,iso,day,dow,pause,current,valid,key,exact,newDay,chooseSources,schedule,reviewDates,review});
})(globalThis);
