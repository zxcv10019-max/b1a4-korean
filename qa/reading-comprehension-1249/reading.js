// BANA_READING_COMPREHENSION_1249 — preserve original text and attempted question sets.
const readingQuestionsJan1249=[
 [
 ['민수는 무엇을 보고 사진을 찍었어요?',['큰 나무 아래에 앉은 여우','벤치 옆의 코끼리','동물원 앞의 오토바이','친구가 가져온 도시락'],'大樹下坐著的狐狸是拍照對象。'],
 ['코끼리를 구경한 뒤 민수는 무엇을 했어요?',['벤치에 앉아 토마토를 먹었어요','오토바이를 타고 친구를 데려왔어요','나무 아래에서 책을 읽었어요','동물원 입구에서 표를 샀어요'],'參觀大象後，敏秀坐在長椅上吃番茄。']
 ],
 [
 ['왜 누나와 함께 공원에 갔어요?',['가수가 공연을 한다고 해서','공원에서 운동을 하려고','연못에서 낚시를 하려고','누나의 친구를 만나려고'],'因為聽說歌手要在公園演出，和姊姊一起去。'],
 ['공연이 끝나고 무엇을 했어요?',['오이가 들어 있는 김밥을 먹었어요','연못에 오리 먹이를 주었어요','가수에게 사진을 선물했어요','집에 가서 저녁을 준비했어요'],'演出結束後吃了包小黃瓜的紫菜飯捲。']
 ],
 [
 ['아이는 동물원에 갈 때 무엇을 간식으로 가져갔어요?',['바나나','사과','빵','김밥'],'孩子帶香蕉當點心去動物園。'],
 ['집에 돌아온 뒤 아이는 무엇을 했어요?',['라디오를 들으면서 고기를 구워 먹었어요','카드를 사러 다시 동물원에 갔어요','친구와 함께 생일 케이크를 만들었어요','공원에 가서 사자를 그렸어요'],'回家後一邊聽收音機，一邊烤肉吃。']
 ],
 [
 ['야구 경기를 보러 가기 전에 무엇을 샀어요?',['우유와 주스','구두와 우유','빵과 커피','토마토와 주스'],'看棒球前買了牛奶和果汁。'],
 ['길에서 만난 강아지는 무엇을 따라가고 있었어요?',['나비','고양이','자전거','어린아이'],'在路上遇到的小狗正在追蝴蝶。']
 ],
 [
 ['친구는 텃밭에서 무엇을 했어요?',['씨앗을 심고 두부를 준비했어요','모자를 만들고 머리띠를 샀어요','물을 마시고 선생님을 기다렸어요','꽃을 사고 점심을 먹었어요'],'朋友播種並準備午餐要吃的豆腐。'],
 ['우리는 텃밭에 갈 때 무엇을 썼어요?',['모자와 머리띠','안경과 마스크','모자와 장갑','머리띠와 안경'],'去菜園時戴了帽子和髮箍。']
 ],
 [
 ['학교 행사에 참석한 회사원은 어디에서 왔어요?',['대만','한국','일본','미국'],'公司職員從臺灣來參加學校活動。'],
 ['선생님은 행사에서 무엇을 소개했어요?',['여러 나라의 문화','학생들의 성적','회사의 새로운 제품','학교의 운동 경기'],'老師介紹了多個國家的文化。']
 ],
 [
 ['집에서 아버지와 함께 무엇을 봤어요?',['오래된 사진','새로운 책','텔레비전','영화 표'],'和爸爸一起看舊照片。'],
 ['어머니는 가족을 위해 무엇을 준비해 주셨어요?',['차','김밥','커피','빵'],'媽媽準備了茶，大家一起聊天。']
 ],
 [
 ['학교에 가기 전에 무엇을 했어요?',['옷을 갈아입었어요','연필을 샀어요','공책에 이름을 썼어요','친구와 밥을 먹었어요'],'為了去學校，換了衣服出門。'],
 ['교실에 도착해서 유나는 무엇을 했어요?',['공책에 자기 이름을 썼어요','오빠에게 다시 전화했어요','가방을 사러 갔어요','학교 밖에서 친구를 만났어요'],'到教室後，在筆記本寫下自己的名字。']
 ],
 [
 ['유나와 언니는 여행을 위해 무엇을 했어요?',['여행 가방을 준비했어요','비행기 표를 샀어요','회사에 휴가를 신청했어요','친구에게 전화를 했어요'],'宥娜與姊姊準備旅行包包。'],
 ['아버지는 여행을 위해 무엇을 했어요?',['회사에 휴가를 신청했어요','민수와 표를 샀어요','유나의 가방을 정리했어요','학교에 여행 계획을 냈어요'],'爸爸向公司申請休假。']
 ],
 [
 ['친구는 방에 들어오기 전에 무엇을 했어요?',['신발을 벗었어요','공책을 샀어요','가족과 저녁을 먹었어요','의사에게 전화했어요'],'朋友脫鞋才進房間。'],
 ['공부를 하면서 우리는 무엇을 했어요?',['의사가 하는 일을 공책에 정리했어요','가족의 사진을 공책에 붙였어요','신발을 정리하고 방을 청소했어요','친구와 병원에 갔어요'],'學習醫師工作內容並整理在筆記本裡。']
 ]
];
function knownStoryGrammar1249(id){
 const known=new Set();
 if(owner()!==id||!storyContextOwner1240({id}))return known;
 const add=(story,responses)=>{for(const [i,q] of (story?.questions||[]).entries()){
  const label=q?.choices?.[q.answer];if(String(q?.prompt||'').startsWith('主要文法｜')&&responses?.[i]===q.answer&&/^第 \d+ 課｜.+/u.test(label||''))known.add(label);
 }};
 for(const slot of Object.values(load(id).batches||{}))for(const groups of Object.values(slot||{}))for(const b of groups||[]){
  const a=b.answered?.D1;if(a?.submitted)add(b.stories?.D1,a.responses);
 }
 for(const r of reviewLoad(id))if(Array.isArray(r.answers))add(r.story,r.answers);
 if(libraryCache?.id===id){const lib=libraryCache.archive;for(const r of Object.values(lib?.receipts||{}))add(lib.stories?.[r.storyId]?.story,r.responses);}
 return known;
}
function readingOnly1249(story,known=new Set()){
 if(!story||!Array.isArray(story.questions)||!Array.isArray(story.paragraphs))return story;
 const alreadyKnown=q=>String(q.prompt||'').startsWith('主要文法｜')&&known.has(q.choices?.[q.answer]);
 if(story.questions.length&&story.questions.every(q=>q.kind==='comprehension')){
  const kept=story.questions.filter(q=>!alreadyKnown(q));return kept.length&&kept.length!==story.questions.length?{...story,questions:kept}:story;
 }
 const grammar=q=>String(q.prompt||'').startsWith('主要文法｜');
 const usable=q=>q?.kind==='comprehension'&&!/(?:中文意思|中文釋義|翻成中文|어떤 뜻|무슨 뜻)/u.test(q.prompt||'')&&Array.isArray(q.choices)&&q.choices.length>=2&&q.choices.length<=4&&new Set(q.choices).size===q.choices.length&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.choices.length;
 let reading=story.questions.filter(q=>usable(q)&&!grammar(q));const g=story.questions.filter(q=>usable(q)&&grammar(q)&&!alreadyKnown(q));
 const lines=story.paragraphs.map(p=>String(p.plain||p.kr||'').replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1').normalize('NFC').trim());
 const n=jan1Contexts1247.findIndex(r=>r.scenes[0][2].every(([kr])=>lines.includes(kr.replace(/@(\d+)@/gu,(_,i)=>r.words[+i][0]).normalize('NFC').trim())));
 if(n===2){
  // The original says a lion was seen, not that the drawing depicts the lion.
  // Keep attempted records unchanged; use a literal action question for new attempts.
  reading=reading.filter(q=>q.prompt!=='아이는 카드에 무엇을 그렸어요?');
  reading.push({kind:'comprehension',id:null,prompt:'아이는 사자를 본 뒤 무엇을 했어요?',choices:['생일 카드에 그림을 그렸어요','바나나를 사자에게 주었어요','집에서 라디오를 들었어요','친구에게 전화를 했어요'],answer:0,explanation:'看見獅子後，在生日卡片上畫圖；原文沒有明說畫的是獅子。'});
 }
 if(n>=0)for(const [prompt,choices,explanation] of readingQuestionsJan1249[n]){
  if(!reading.some(q=>q.prompt===prompt))reading.push({kind:'comprehension',id:null,prompt,choices,answer:0,explanation});
 }
 // Unknown source: retain only already verified narrative comprehension; no fabricated questions.
 if(!reading.length)return story;
 const hash=x=>Array.from(x).reduce((h,c)=>(Math.imul(h,31)+c.codePointAt(0))>>>0,0);
 const questions=[...reading,...g].map(q=>{
  const correct=q.choices[q.answer],ordered=q.choices.slice().sort((a,b)=>hash(q.prompt+'|'+a)-hash(q.prompt+'|'+b)||a.localeCompare(b));
  return {...q,choices:ordered,answer:ordered.indexOf(correct)};
 });
 return {...story,questions};
}
const narrative1249=s=>JSON.stringify([s.title,s.scene,s.phase,s.order,s.paragraphs.map(p=>[p.kr,p.plain,p.zh,p.marks?.map(m=>[m.id,m.form,m.start,m.end])])]);
const sameNarrative1249=(a,b)=>a&&b&&Array.isArray(a.paragraphs)&&Array.isArray(b.paragraphs)&&narrative1249(a)===narrative1249(b);
function hasCloudStoryReceipt1249(id,batchId,phase,reviewId){
 if(libraryCache?.id!==id)return false;
 const lib=libraryCache.archive,keys=new Set(Object.entries(lib?.stories||{}).filter(([,r])=>reviewId?r.reviewId===reviewId:r.batchId===batchId&&r.phase===phase).map(([key])=>key));
 return Object.values(lib?.receipts||{}).some(r=>keys.has(r.storyId));
}
function upgradeReading1249(v,story){
 if(v.job.phase!=='D1'||v.demo||!storyContextOwner1240(v)||view!==v)return story;
 const state=load(v.id),b=find(state,v.job.batch.id);
 if(!b||b.complete?.D1||Object.keys(b.answered?.D1||{}).length||hasCloudStoryReceipt1249(owner(),b.id,'D1'))return story;
 const original=b.stories?.D1;
 if(!original||JSON.stringify(original)!==JSON.stringify(story))return story;
 const next=readingOnly1249(original,knownStoryGrammar1249(owner()));
 if(next===original||JSON.stringify(next)===JSON.stringify(original))return story;
 if(!archiveOriginalStory(v.id,b,'D1',original))return story;
 b.stories.D1=next;
 if(!write(v.id,state))return story;
 v.job.batch=b;return next;
}
// Mistakes from unscored story word and verb recall. Keep them as real error
// evidence in the existing story receipt, not as correct answers or mastery.
const missPrefix1249='story-miss1249:';
function missKey1249(miss){
 if(!miss||!['zh','ko'].includes(miss.mode)||!miss.prompt||!miss.answer)return null;
 const key=missPrefix1249+JSON.stringify([miss.mode,miss.prompt,miss.answer]);return key.length<=260?key:null;
}
function recordStoryMiss1249(v,miss){
 const key=missKey1249(miss);if(!key||!storyContextOwner1240(v)||view!==v||v.demo)return false;
 if(v.job?.phase==='D1'&&v.stage==='study'){
  const errors={...(v.errors||{}),[key]:miss.mode};
  if(Object.keys(errors).length>32||!remember(v,'errors',errors))return false;
  v.errors=errors;return true;
 }
 // Old story reading remains free practice. Do not alter its old score.
 return false;
}
function storyMissTodo1249(v){
 const phase=v.job.phase,prior={D2:'D1',D3:'D2',D7:'D3'}[phase];
 if(!prior||v.demo)return [];
 const row=find(load(v.id),v.job.batch.id),errors=row?.answered?.[prior]?.errors||{};
 return Object.keys(errors).filter(k=>k.startsWith(missPrefix1249)&&!v.modeActions['seen:'+k]).flatMap(key=>{
  try{const [mode,prompt,answer]=JSON.parse(key.slice(missPrefix1249.length));return missKey1249({mode,prompt,answer})===key&&errors[key]===mode?[{key,mode,prompt,answer}]:[];}catch{return [];}
 });
}
function drawStoryMiss1249(b,v){
 const items=storyMissTodo1249(v);if(!items.length)return false;
 const item=items[0],section=tag('section','','bsf-paper'),guard=()=>view===v&&v.stage==='practice'&&storyContextOwner1240(v)&&section.isConnected;
 section.append(tag('h3','故事錯題回訪・剩 '+items.length+' 題'),tag('p',item.prompt,'bsf-prompt'));
 const form=tag('form'),field=tag('input'),status=tag('p'),submit=tag('button','核對答案');field.type='text';field.required=true;field.maxLength=120;field.lang=item.mode==='ko'?'ko':'zh-Hant';field.autocomplete='off';field.setAttribute('aria-label','故事錯題默寫');status.setAttribute('role','status');submit.type='submit';form.append(field,submit);section.append(form,status);
 let checked=false,ok=false;
 form.onsubmit=e=>{
  e.preventDefault();if(!guard())return;
  if(!checked){const x=field.value.trim();if(!x)return;
   ok=item.mode==='ko'?M.key(x)===M.key(item.answer):(root.banaChineseMeaning?.compare?.(x,item.answer)??[item.answer,...item.answer.split(/[；、;／/]/u)].map(M.key).includes(M.key(x)));
   checked=true;field.readOnly=true;status.textContent=ok?'✓ 正確':'正解：'+item.answer+'（下次到期再複習）';submit.textContent='下一步';return;
  }
  const errors={...(v.errors||{})};if(!ok)errors[item.key]=item.mode;
  const actions={...v.modeActions,['seen:'+item.key]:true};
  if(Object.keys(errors).length>32||!remember(v,'errors',errors)||!remember(v,'practice',actions)){status.textContent='錯題尚未儲存，正解：'+item.answer+'；再按一次儲存。';submit.textContent='儲存後繼續';return;}
  v.errors=errors;v.modeActions=actions;show(v);
 };
 for(const n of b.querySelectorAll('details,.bws-story'))n.hidden=true;
 b.append(section);field.focus({preventScroll:true});return true;
}
