const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p));}
function plain(s){return JSON.parse(JSON.stringify(s))}
async function run(file){
 const s=fs.readFileSync(file,'utf8'),storage=new Map(),ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});
 ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
 vm.runInContext(scriptFor(s,'root.BANAStoryModel=Object.freeze'),ctx);
 vm.runInContext(scriptFor(s,'root.BanaOfflineLockedStory=Object.freeze'),ctx);
 vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={createReview,reviewLoad,reviewSave,reviewKey,visibleStoryRows1227,storyTemplate1227,coherentHome1227,dailyReviewFallback};root.BanaIntegratedStories=Object.freeze'),ctx);
 const qa=ctx.qa,rows=[['시계','鐘錶'],['커튼','窗簾'],['전등','電燈'],['전구','燈泡'],['스탠드','檯燈'],['드라이어','吹風機']].map(([ko,zh])=>({ko,zh})),day=20812;
 const old={title:'補產故事',scene:'카페에서 만난 친구들',paragraphs:[{plain:'친구들은 카페에서 만나서 각자의 일상을 이야기했어요.'},{plain:'민수는 “집에 시계가 있어요”라고 했고, 다른 친구는 “집에 커튼이 있어요”라고 말했어요.'}],questions:[{answer:0}],order:[0,1,2,3,4,5],phase:'D1'};
 for(const scope of ['daily','topik']){
 const rec={scope,source:scope,day,rows};
 qa.reviewSave('qa',[...qa.reviewLoad('qa'),{id:'old-'+scope,key:qa.reviewKey(scope,day,rows),scope,day,rows,story:old,answers:[0]}]);
 const a=await qa.createReview('qa',rec,rows);
 const b=await qa.createReview('qa',rec,rows);
 assert(!qa.storyTemplate1227(a.story)&&!qa.storyTemplate1227(b.story));
 assert.notEqual(a.story.scene,b.story.scene);
 for(const v of [a,b]){
 assert.equal(v.story.paragraphs.length,4);
 assert.equal(v.story.questions.length,7);
 assert.equal(new Set(v.story.paragraphs.flatMap(p=>p.marks.map(m=>m.id))).size,6);
 assert(v.story.questions.every(q=>q.choices.length===4&&new Set(q.choices).size===4));
 const oldRow={scope,day,rows,story:old},newRow={scope,day,rows,story:v.story};
 assert.equal(qa.visibleStoryRows1227([oldRow,newRow]).length,1);
 assert.equal(qa.visibleStoryRows1227([oldRow,{...newRow,day:day+1}]).length,2);
 assert.equal(qa.visibleStoryRows1227([oldRow,{...newRow,scope:scope==='daily'?'topik':'daily'}]).length,2);
 }
 assert.deepEqual(plain(qa.reviewLoad('qa').find(x=>x.id==='old-'+scope).answers),[0]);
 console.log('PASS',file,scope,'actual six source words, two different four-sentence scenes, four options, six marks, superseded template hidden, old answers retained');
 }
 const fixtures=[
 ['엘리베이터|電梯','할아버지|爺爺','할머니|奶奶','지우새|橡皮擦','필통|筆盒','핸드폰|手機'],
 ['카메라|相機','수첩|手冊','교과서|教科書','교재|教材','사전|字典','열쇠|鑰匙'],
 ['지갑|錢包','돈|錢','신용카드|信用卡','명함|名片','가족사진|全家福','손수건|手帕'],
 ['휴지|面紙','잡지|雜誌','신문|報紙','텔레비전|電視','에어컨|冷氣','냉장고|冰箱'],
 ['달력|月曆','운동화|運動鞋','위|上','아래|下','밑|底','옆|旁'],
 ['가운데|中間','사이|間','오른쪽|右邊','왼쪽|左','앞|前','뒤|後'],
 ['안|裡','근처|附近','전화번호|電話號碼','번호|號碼','우리 집|我家','팩스|傳真'],
 ['날|日','무슨 날|什麼日子','어린이날|兒童節','어버이날|父母節','한글날|韓文日','크리스마스|聖誕節'],
 ['추석|中秋節','양력|國曆','음력|農曆','요일|星期','모레|後天','생일|生日'],
 ['결혼식|婚禮','시험|考試','졸업식|畢業典禮','약속|約會','동창회|同學會','수업|上課'],
 ['날|日','무슨 날|什麼日子','어버이날|父母節','한글날|韓文日','크리스마스|聖誕節'],
 ['추석|中秋節','양력|國曆','음력|農曆'],
 ['시험|考試','졸업식|畢業典禮','약속|約會','동창회|同學會','수업|上課']
 ];
 for(let i=0;i<fixtures.length;i++){
   const rs=fixtures[i].map(x=>{const [ko,zh]=x.split('|');return {ko,zh}});
   const rec={scope:'daily',source:'daily',day:day+5+i,rows:rs};
   const a=await qa.createReview('qa',rec,rs,{initial:true,localOnly:true,onlyMissing:true});
   const b=await qa.createReview('qa',rec,rs);
   assert.notEqual(a.story.scene,b.story.scene,'scene fixture '+i);
   assert(!qa.storyTemplate1227(b.story),'not generic fixture '+i);
   assert.equal(new Set(b.story.paragraphs.flatMap(p=>p.marks.map(m=>m.id))).size,rs.length);
   console.log('PASS reported group',i+1,b.story.scene);
 }
 const offlineFixtures=[
 ['이 사람|這個人','서울|首爾','은행원|銀行員','동생|弟弟、妹妹','엘리베이터|電梯','대학교|大學'],
 ['영어|英語','모델|模特兒','요리|料理','간호사|護士','운동|運動','창문|窗戶'],
 ['문|門','사무실|辦公室','영화 감상|看電影','시계|時鐘','한국어|韓語','책상|書桌'],
 ['독서|讀書','회사 동료|同事','외국어|外語','여기|這裡','음악 감상|聽音樂','연예인|藝人'],
 ['비서|秘書','회계사|會計師','의사|醫生','이것|這個','중국어|中文','화장실|廁所'],
 ['콧물|鼻水','배|肚子','상처|傷口','체온|體溫','배탈|腸胃不適','물약|藥水'],
 ['기숙사|宿舍','입원|住院','검사|檢查','예약|預約','아파트|公寓','치과|牙科'],
 ['진료|診療','내과|內科','수술|手術','붕대|繃帶','원룸|套房','체중|體重'],
 ['퇴원|出院','안과|眼科','주사|注射','마스크|口罩','소독약|消毒藥水','입|嘴巴'],
 ['약|藥','알약|藥丸','응급실|急診室','치료|治療','주택|住宅','키|身高']
 ];
 for(const [i,pairs] of offlineFixtures.entries()){
  const targets=pairs.map(x=>{const [term,definition]=x.split('|');return {term,definition}});
  const a=ctx.BanaOfflineLockedStory.generate({targets,phase:'D1',choiceCount:4});
  const b=ctx.BanaOfflineLockedStory.generate({targets,phase:'D2',previous:a,choiceCount:4});
  assert.notEqual(a.scene,b.scene);assert.notEqual(a.order.join(),b.order.join());
  assert.equal(b.questions.length,7);
  console.log('PASS offline curated alternate',i+1,b.scene);
 }
 // Unknown sense cannot use the exact curated story.
 const changed=rows.map((w,i)=>({term:w.ko,definition:i===0?'小時':w.zh}));
 assert.equal(qa.coherentHome1227(changed,'D2',null,4,1),null);
 console.log('PASS exact sense guard');
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
