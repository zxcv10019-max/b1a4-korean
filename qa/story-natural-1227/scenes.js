// BANA_COHERENT_STORY_1227: exact senses, hand-reviewed alternative scenes.
const homeMeanings1227={
 '시계':['時鐘','鐘','鐘表','鐘、表','鐘；表','鐘錶','表','鐘、手錶','時鐘、手錶','鐘；手錶','時鐘；手錶'],
 '커튼':['窗簾','簾子'], '전등':['電燈','燈','電燈、燈'], '전구':['燈泡'],
 '스탠드':['檯燈','台燈','桌燈','臺燈'], '드라이어':['吹風機','電吹風','吹髮器']
};
const homeChoices1227={
 '시계':['月曆','溫度計','指南針','計算機'], '커튼':['窗戶','百葉窗','紗窗','門簾'],
 '전등':['插座','開關','手電筒','燈罩'], '전구':['燈罩','電池','插頭','電線'],
 '스탠드':['吊燈','手電筒','壁燈','夜燈'], '드라이어':['電風扇','電捲棒','電熨斗','吸塵器']
};
const homeScenes1227=[
 ['늦잠을 잔 아침','睡過頭的早晨',[
 ['아침에 민수는 @시계@를 보고 늦잠을 잤다는 걸 알았어요.','早上敏秀看了時鐘，才發現自己睡過頭了。'],
 ['@커튼@을 열었지만 방은 여전히 어두웠어요.','拉開窗簾，但房間還是很暗。'],
 ['@전등@의 @전구@가 나가서 책상 위의 @스탠드@를 켰어요.','電燈的燈泡壞了，所以打開書桌上的檯燈。'],
 ['머리를 감고 @드라이어@로 말린 뒤 서둘러 출근했어요.','洗頭後用吹風機吹乾，接著匆忙出門上班。']
 ],'왜 스탠드를 켰어요?',['전구가 나가서','책을 찾으려고','친구가 와서','밤에 일하려고'],'電燈的燈泡壞了。'],
 ['비 오는 저녁의 정전','下雨夜晚停電',[
 ['비가 많이 오는 저녁에 유나는 @드라이어@로 머리를 말리고 있었어요.','下著大雨的晚上，宥娜正在用吹風機吹頭髮。'],
 ['갑자기 @전등@이 꺼져서 @커튼@을 열고 밖을 봤어요.','電燈突然熄滅，她拉開窗簾往外看。'],
 ['옆집도 어두워서 @전구@가 고장 난 게 아니라 정전이라는 걸 알았어요.','隔壁也很暗，她才知道不是燈泡壞了，而是停電。'],
 ['잠시 후 전기가 들어오자 @스탠드@를 켜고 @시계@를 봤어요.','不久後恢復供電，她打開檯燈看了時鐘。']
 ],'전등은 왜 꺼졌어요?',['정전이 돼서','전구가 깨져서','유나가 잠들어서','방이 너무 밝아서'],'鄰居家也很暗，是停電。'],
 ['새 방을 꾸미는 주말','布置新房間的週末',[
 ['주말에 지우는 새 방의 책상 위에 @스탠드@를 놓았어요.','週末智友把檯燈放在新房間的書桌上。'],
 ['창문에 @커튼@을 달고 벽에는 @시계@를 걸었어요.','在窗戶裝上窗簾，牆上掛上時鐘。'],
 ['@전등@이 너무 어두워서 밝은 @전구@로 바꿨어요.','電燈太暗，所以換了比較亮的燈泡。'],
 ['방을 다 정리한 뒤 욕실에서 @드라이어@로 머리를 말렸어요.','整理好房間後，去浴室用吹風機吹乾頭髮。']
 ],'지우는 왜 전구를 바꿨어요?',['전등이 너무 어두워서','커튼이 너무 길어서','시계가 멈춰서','책상이 작아서'],'房間的電燈太暗。']
];
function storyTemplate1227(story){
 const ps=story?.paragraphs||[], texts=ps.map(p=>String(p.plain||p.kr||'').replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1'));
 return texts.some(t=>/친구들은 (?:카페에서 만나서 각자의 일상을|공원에서 만나서 요즘 어떻게|전화로 서로의 일상을)|친구들은 단체 채팅방에서 오늘의 일을/u.test(t))||
 texts.filter(t=>/다른 친구는.{0,150}라고 말했어요/u.test(t)).length>=2||
 texts.join(' ').match(/집에\s+[가-힣 ]{1,30}(?:이|가) 있어요/gu)?.length>=3||
 /^例句串讀・|^單字例句・/u.test(story?.title||'');
}
function coherentHome1227(targets,phase,previous,cap,variant){
 if(phase==='D3'||targets.length!==6||!targets.every(w=>homeMeanings1227[w.term]&&allSenseMatch1222(w.term,w.definition,homeMeanings1227[w.term])))return null;
 const map=new Map(targets.map((w,i)=>[w.term,i]));if(map.size!==6)return null;
 for(let k=0;k<homeScenes1227.length;k++){
  const [scene,title,lines,prompt,choices,explanation]=homeScenes1227[(Math.max(0,variant-1)+k)%homeScenes1227.length];
  const paragraphs=lines.map(([kr,zh])=>({kr:kr.replace(/@([^@]+)@/gu,(_,term)=>'{{'+map.get(term)+'|'+term+'}}'),zh}));
  const questions=[{kind:'comprehension',prompt,choices:choices.slice(0,cap),answer:0,explanation}];
  for(const [i,w] of targets.entries()){
   const p=paragraphs.find(p=>p.kr.includes('{{'+i+'|'));const plain=p.kr.replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1');
   const opts=[w.definition,...homeChoices1227[w.term]].slice(0,cap);
   questions.push({kind:'context',id:i,prompt:plain+'「'+w.term+'」的中文意思是什麼？',choices:opts,answer:0,explanation:w.term+'＝'+w.definition});
  }
  try{return G.shuffleChoices(G.validate({title:'生活故事・'+title,scene,paragraphs,questions},{targets,phase,previous}));}catch{}
 }
 return null;
}
// Display superseded mechanical examples only until a verified alternative exists
// for the same track/date/exact row set. Transport and receipts still use all rows.
function visibleStoryRows1227(rows){
 const key=row=>JSON.stringify([row.scope,row.day,(row.rows||[]).map(w=>[String(w.ko||w.term||'').normalize('NFC').trim(),String(w.zh||w.definition||'').normalize('NFC').trim()]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))]);
 const rank=row=>Number(String(row.reviewId||'').split('-')[0])||((row.createdAt||0)*86400000)+(row.number||0);
 const replacements=new Map();
 for(const row of rows){if(!row.story?.title?.startsWith('生活故事・')||storyTemplate1227(row.story))continue;
  const k=key(row),old=replacements.get(k);if(!old||rank(row)>=rank(old))replacements.set(k,row);
 }
 // Replacing reading material is intentionally only a display operation.
 // All raw answers and original cloud receipts remain independently recoverable.
 return rows.filter(row=>!replacements.has(key(row))||replacements.get(key(row))===row);
}
