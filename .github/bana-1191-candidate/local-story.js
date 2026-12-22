// Offline story notes for the exact locked vocabulary. No provider or cloud transport.
(function(root){
'use strict';
const norm=s=>String(s).normalize('NFKC').replace(/[\s\p{P}]/gu,'').toLowerCase();
const settings={
 D1:['書店裡的字卡','책방','여우는 작은 책방에서 낱말 카드를 발견했어요.','小狐狸在一間小書店裡找到單字卡。',['책방','학교','병원'],[2,0,4,1,5,3]],
 D2:['圖書館的單字筆記','도서관','다음 날 여우는 도서관에서 새 낱말 공책을 펼쳤어요.','隔天，小狐狸在圖書館翻開一本新的單字筆記。',['도서관','빵집','공원'],[3,5,1,4,0,2]],
 D3:['車站等車時的字卡','기차역','여우는 기차역에서 친구를 기다리며 낱말 카드를 읽었어요.','小狐狸在火車站等朋友時讀起了單字卡。',['기차역','시장','교실'],[1,3,0,5,2,4]],
 D7:['公園座椅上的複習','공원','일주일 뒤 여우는 공원 벤치에서 낱말 공책을 다시 읽었어요.','一週後，小狐狸在公園的長椅上重讀單字筆記。',['공원','서점','수영장'],[4,2,5,0,3,1]]
};
const lines=[
 ['첫 장에는 ','가 적혀 있었어요.','第一頁寫著'],
 ['다음 장에는 ','가 있었어요.','下一頁有'],
 ['마지막 장에서 여우는 ','를 읽었어요.','最後一頁，小狐狸讀了']
];
function generate({targets,phase,previous,rng=Math.random}){
 const G=root.BanaStoryGenerator,config=settings[phase];
 if(!config||!Array.isArray(targets)||targets.length!==6||!targets.every(w=>/^[가-힣]+(?: [가-힣]+){0,3}$/u.test(w.term)&&typeof w.definition==='string'&&w.definition.length<=120))throw Object.assign(Error('無法離線讀取這一批原字表。'),{code:'STORY_LOCAL_WORDS'});
 let [title,scene,kr0,zh0,where,order]=config;
 if(phase==='D2'&&previous?.order?.join()===order.join())order=[...order.slice(1),order[0]];
 if(phase==='D2'&&norm(previous?.scene)===norm(scene)){
   scene='문구점';title='文具店字卡';kr0='다음 날 여우는 문구점에서 낱말 카드를 찾았어요.';zh0='隔天，小狐狸在文具店找到單字卡。';where=['문구점','빵집','공원'];
 }
 const paragraphs=[{kr:kr0,zh:zh0}],cloze=phase==='D3';
 const plainBy=new Map(), quoted=i=>'‘{{'+i+'|'+targets[i].term+'}}’', noMark=s=>s.replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1');
 // Quoted target words are intentionally vocabulary notes, not fabricated conjugations.
 for(let p=0;p<3;p++){
  const a=order[p*2],b=order[p*2+1],pre=lines[p][0],zh=lines[p][2];
  const kr=pre+quoted(a)+', '+quoted(b)+' 두 단어를 '+['찾았어요.','확인했어요.','다시 읽었어요.'][p];
  // Keep the Korean grammatical regardless of the pronunciation of each quoted entry.
  const fixed=['여우는 첫 장에서 ', '여우는 다음 장에서 ', '마지막 장에서 여우는 '][p]+kr.slice(pre.length);
  paragraphs.push({kr:fixed,zh:zh+'「'+targets[a].term+'」和「'+targets[b].term+'」。'});
  plainBy.set(a,noMark(fixed));plainBy.set(b,noMark(fixed));
 }
 const q=cloze?[]:[{kind:'comprehension',prompt:'여우는 어디에서 낱말을 읽었어요?',choices:where,answer:0,explanation:'第一句的地點是 '+scene+'。'}];
 for(const i of order){
  const w=targets[i];
  if(cloze){
   const choices=[w.term,...[...new Set([...order.filter(j=>j!==i).map(j=>targets[j].term),'정류장','고양이','시간표'])].filter(x=>!G.formOK(x,w.term))].slice(0,3);
   q.push({kind:'blank',id:i,prompt:'공책에 쓴 낱말은 ___입니다. 第 '+(order.indexOf(i)+1)+' 題，中文提示：'+w.definition,choices,answer:0,explanation:w.term+'＝'+w.definition});
  }else{
   const sameMeaning=new Set([w.definition,...w.definition.split(/[；;、／/]/u)].map(norm));
   const choices=[w.definition];
   for(const z of [...order.filter(j=>j!==i).map(j=>targets[j].definition),'這不是這個詞的意思','這句沒有說明該詞義']){
    if(!sameMeaning.has(norm(z))&&!choices.some(x=>norm(x)===norm(z)))choices.push(z);
    if(choices.length===3)break;
   }
   q.push({kind:'context',id:i,prompt:plainBy.get(i)+' 「'+w.term+'」的中文意思是什麼？',choices,answer:0,explanation:w.term+'＝'+w.definition});
  }
 }
 return G.shuffleChoices(G.validate({title:'小狐狸本機短篇・'+title,scene,paragraphs,questions:q},{targets,phase,previous}),rng);
}
root.BanaOfflineLockedStory=Object.freeze({generate});
})(globalThis);
