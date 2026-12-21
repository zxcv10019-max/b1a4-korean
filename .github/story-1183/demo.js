(function(root){'use strict';
const rows=[['비','雨'],['우산','雨傘'],['버스','公車'],['약속','約定'],['늦다','遲到'],['연락하다','聯絡']];
const paragraphs={
 D1:[['오늘은 {{0|비}}가 와서 {{1|우산}}을 가져왔어요.','今天下雨，所以我帶了傘。'],['친구와 {{3|약속}}이 있어서 {{2|버스}}를 탔어요.','我和朋友有約，所以搭了公車。'],['길이 막혀서 {{4|늦었어요}}.','因為塞車，我遲到了。'],['그래서 친구에게 {{5|연락했어요}}.','所以我聯絡了朋友。']],
 D2:[['저녁에 동생과 {{3|약속}}이 있었어요.','晚上我和弟弟有約。'],['{{4|늦을}} 것 같아서 동생에게 먼저 {{5|연락했어요}}.','我覺得可能會遲到，就先聯絡了弟弟。'],['{{2|버스}}에서 내리자 갑자기 {{0|비}}가 왔어요.','一下公車就突然下雨了。'],['저는 {{1|우산}}이 없어서 식당으로 뛰어갔어요.','我沒帶傘，所以跑進了餐廳。']],
 D3:[['학교에 가기 전에 {{0|비}}가 왔어요.','上學前下雨了。'],['저는 {{1|우산}}을 들고 {{2|버스}}를 기다렸어요.','我拿著傘等公車。'],['수업에 {{4|늦을}} 것 같아서 선생님께 {{5|연락했어요}}.','我怕上課遲到，就聯絡老師。'],['수업 후에 선생님과 이야기할 {{3|약속}}이 있었어요.','下課後我和老師約好要談事情。']],
 D7:[['도서관에서 친구를 만나기로 {{3|약속}}했어요.','我和朋友約好在圖書館見。'],['밖에 {{0|비}}가 와서 {{1|우산}}을 들고 나갔어요.','外面下雨，所以我拿傘出門。'],['{{2|버스}}가 늦게 와서 약속 시간에 조금 {{4|늦었어요}}.','公車晚到，所以我赴約時晚了一點。'],['도서관 앞에 도착한 뒤 친구에게 {{5|연락했어요}}.','我到門口後聯絡了朋友。']]
};
// Standalone noun 약속 requires a word boundary; the noun is written with a particle.
paragraphs.D7[0]=['도서관에서 친구와 만날 {{3|약속}}이 있었어요.','我和朋友約好在圖書館見。'];
const title={D1:'雨天的約會',D2:'和弟弟吃晚餐',D3:'上學路上的雨',D7:'圖書館見面'};
const scenes={D1:'和朋友見面',D2:'和弟弟吃晚餐',D3:'上學',D7:'到圖書館'};
const comps={D1:['왜 늦었어요?',['길이 막혔어요.','버스를 놓쳤어요.','버스를 잘못 탔어요.'],'文中說「길이 막혀서」，是因為塞車。'],
 D2:['왜 식당으로 뛰어갔어요?',['비가 왔는데 우산이 없었어요.','동생이 버스를 타고 갔어요.','식당 문이 곧 닫혀요.'],'突然下雨，而且沒帶傘。'],
 D7:['어디에서 친구를 만나기로 했어요?',['도서관','학교','식당'],'第一句的見面地點是圖書館。']};
const alts=[['雪','霧'],['雨衣','雨鞋'],['計程車','火車'],['通知','確認'],['提早到','準時到'],['回覆訊息','轉達消息','確認收到']];
const blanks=[['하늘에서 물방울이 떨어져요. ___가 와요.','비',['눈','안개']],
 ['밖에 비가 와요. ___을 펴서 비를 막아요.','우산',['버스','약속']],
 ['정류장에서 시내 ___를 타고 학교에 가요.','버스',['우산','약속']],
 ['친구와 세 시에 만날 ___이 있어요.','약속',['버스','우산']],
 ['약속은 3시인데 이미 3시 반이에요. 지금 가도 ___.','늦어요',['일러요','도와요']],
 ['부모님께 도착했다고 문자로 ___.','연락해요',['늦어요','걸어요']]];
function demo(phase,previous){
 const ps=paragraphs[phase].map(([kr,zh])=>({kr,zh}));
 const qs=[];
 if(phase==='D3')for(const [i,[q,good,other]] of blanks.entries())qs.push({kind:'blank',id:i,prompt:q,choices:[...other,good],answer:2,explanation:good+'：'+rows[i][1]});
 else{
  const [prompt,choices,explanation]=comps[phase];qs.push({kind:'comprehension',prompt,choices,answer:0,explanation});
  for(const i of (phase==='D7'?[0,1,2,3,4,5]:phase==='D1'?[5]:[1])){
   const k=ps.find(p=>p.kr.includes('{{'+i+'|')).kr.replace(/\{\{\d+\|([^}]+)\}\}/g,'$1');
   qs.push({kind:'context',id:i,prompt:k+' 這句的「'+rows[i][0]+'」是什麼意思？',choices:[...alts[i],rows[i][1]],answer:alts[i].length,explanation:rows[i][0]+'：'+rows[i][1]});
  }
 }
 for(const [i,q] of qs.entries()){
  const shift=(i+({D1:1,D2:2,D3:0,D7:1}[phase]))%q.choices.length;
  q.choices=q.choices.slice(shift).concat(q.choices.slice(0,shift));
  q.answer=(q.answer-shift+q.choices.length)%q.choices.length;
 }
 return root.BanaStoryGenerator.validate({title:title[phase],scene:scenes[phase],paragraphs:ps,questions:qs},{targets:rows.map(([term,definition])=>({term,definition})),phase,previous});
}
root.BanaStoryDemo=Object.freeze({rows,story:demo});
})(globalThis);
