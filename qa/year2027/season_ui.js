/* Frontend for the 2027 season. No action before date, and no new deck until server-confirmed source. */
(function(root){'use strict';
 const S=root.Bana2027Season;
 const SATURDAY=false; // user choice still pending; candidate only
 let info=null,job=null,reviewState={},failure='',view=null;
 const uid=()=>root.bana2027Cloud?.uid()||null;
 const now=()=>Math.floor((Date.now()+8*3600000)/86400000);
 const sameOwner=()=>info&&info.uid===uid()&&localStorage.getItem('banaSyncOwner')===uid();
 const ready=()=>!!sameOwner();
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(text,fn)=>{const b=node('button',text,'bwp-review');b.type='button';b.onclick=fn;return b;};
 function refresh(){root.banaCourseP1?.render?.();root.dispatchEvent(new Event('bana-2027-season-ready'));}
 async function ensure(){
   if(!S.current(now()))return false;
   const id=uid();if(!id||localStorage.getItem('banaSyncOwner')!==id){failure='season-account';return false;}
   if(ready())return true;
   if(job?.id===id)return job.promise;
   failure='';const j={id};job=j;
   j.promise=(async()=>{try{
     const result=await root.bana2027Cloud.prepare(id,SATURDAY);
     if(uid()!==id||result.uid!==id)throw Error('season-account');
     info=result;reviewState=await root.bana2027Cloud.reviewState(id);
     if(uid()!==id)throw Error('season-account');return true;
   }catch(e){info=null;failure=String(e?.message||'season-cloud-unavailable');return false;}
     finally{if(job===j)job=null;refresh();}
   })();return j.promise;
 }
 function cards(track,d=now()){
   if(!ready()||!S.current(d)||!['daily','topik'].includes(track))return null;
   return S.schedule(info,d,info.saturday)[S.day(d)]?.[track]||[];
 }
 function reviewRows(track,d=now()){
   if(!ready()||!S.current(d))return [];
   return S.review(info,d,info.saturday)[track];
 }
 function stats(track,d=now()){
   const rows=cards(track,d),r=reviewRows(track,d),old=reviewState?.[S.iso(S.day(d))]?.[track]||{};
   return {new:rows?.length??null,review:r.length,passed:(old.passed||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<r.length).length};
 }
 const msg=()=>failure?'未確認新版資料：'+failure+'。舊紀錄尚未改動。':'正在確認新學期來源與舊紀錄封存…';
 function status(host,track,d=now()){
   const p=stats(track,d),line=node('p',p.new==null?msg():'今日新字 '+p.new+'｜今日複習 '+p.review+'｜已通過回訪 '+p.passed,'bwp-tag');
   line.dataset.season2027Track=track;host.append(line);
   if(!ready())host.append(button('確認新學期資料',()=>ensure()));
   else {
     if(p.review)host.append(button('認讀抽考 '+p.passed+'/'+p.review,()=>openReview(host,track,d)));
     host.append(button('舊字故事回訪',e=>root.BanaIntegratedStories?.openReviewPicker(track,e.currentTarget)));
   }
 }
 function choices(rows,i){
   const correct=rows[i][1],options=[correct],seen=new Set(options);
   // Prefer nearby words from this same ordered source/topic group.
   const all=[...rows.slice(Math.max(0,i-12),i+13),...rows];
   for(const r of all){if(r[0]===rows[i][0]||seen.has(r[1]))continue;seen.add(r[1]);options.push(r[1]);if(options.length===4)break;}
   if(options.length!==4)return null;
   // Stable but varying correct answer position; question answers are not styled in advance.
   const shift=(i*7+3)%4;return options.slice(shift).concat(options.slice(0,shift));
 }
 function openReview(host,track,d){
   if(!host?.isConnected||!ready())return;
   const id=uid(),rows=reviewRows(track,d);if(!rows.length)return;
   const wrap=node('section',null,'bwp-shell');
   host.replaceChildren(wrap);view={id,track,d,host,wrap,rows};renderReview(view);
 }
 function renderReview(v){
   if(view!==v||uid()!==v.id||!v.host.isConnected)return;
   const old=reviewState[S.iso(S.day(v.d))]?.[v.track]||{passed:[],missed:[]};
   const p=v.rows.findIndex((_,i)=>!old.passed.includes(i)),total=v.rows.length;
   v.wrap.replaceChildren(button('‹ 回備考森林',()=>{view=null;root.banaTopik?.close?.(false);goPage('forest');root.banaCourseP1?.render?.();}),node('h2',(v.track==='daily'?'每日單字':'TOPIK 單字')+'・認讀複習'),node('p','已通過 '+old.passed.length+'/'+total+'，不需全默寫'));
   const story=button('故事回訪',e=>root.BanaIntegratedStories?.openReviewPicker(v.track,e.currentTarget));
   if(p<0){v.wrap.append(node('p','這回認讀已完成。'),story);return;}
   const r=v.rows[p],opts=choices(v.rows,p),feedback=node('p','');feedback.setAttribute('role','status');
   v.wrap.append(node('h3',r[0]),feedback);
   if(!opts){v.wrap.append(node('p','可用選項不足（season-review-options）。原作答保留。'));return;}
   let busy=false;
   for(const text of opts){const b=button(text,async()=>{
     if(busy||view!==v||uid()!==v.id)return;busy=true;v.wrap.querySelectorAll('button').forEach(x=>x.disabled=true);
     try{
       const correct=text===r[1],answer=await root.bana2027Cloud.review(v.id,v.track,S.day(v.d),p,correct);
       if(view!==v||uid()!==v.id)return;
       const iso=S.iso(S.day(v.d));reviewState={...reviewState,[iso]:{...reviewState[iso],[v.track]:answer}};
       if(correct)renderReview(v);else{feedback.textContent='正解：'+r[1]+'，再練一次。';v.wrap.append(button('繼續',()=>renderReview(v)));}
     }catch(e){feedback.textContent='尚未收到同步回執，原紀錄保留：'+String(e?.message||'season-review-receipt');busy=false;v.wrap.querySelectorAll('button').forEach(x=>x.disabled=false);}
   });b.style.cssText='display:block;width:100%;text-align:left;min-height:44px;margin:6px 0';v.wrap.append(b);}
   v.wrap.append(story);
 }
 root.Bana2027UI=Object.freeze({ensure,ready,stats,cards,reviewRows,status,newDay:d=>S.newDay(S.day(d),SATURDAY),msg,openReview});
 root.addEventListener('bana-topik-cloud-auth',()=>{info=null;job=null;reviewState={};view=null;if(S.current(now()))void ensure();});
 root.addEventListener('online',()=>{if(S.current(now()))void ensure();});
})(globalThis);
