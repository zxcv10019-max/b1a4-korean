// 1221: exact-sense reviewed contexts, not a new word source.
const reviewedContext1221=[
['아침','time','早上|早晨|清晨','아침','@에 창문을 열었어요','早上打開了窗戶'],
['아침','meal','早餐|早飯','아침','@을 먹고 출근했어요','吃完早餐後去上班'],
['목요일','weekday','星期四|週四|周四|禮拜四','목요일','@에 친구와 만나기로 했어요','約好星期四與朋友見面'],
['월요일','weekday','星期一|週一|周一|禮拜一','월요일','@에 새 수업이 시작해요','星期一開始新的課程'],
['일요일','weekday','星期日|星期天|週日|周日|禮拜日|禮拜天','일요일','@에는 가족과 시간을 보내요','星期日和家人一起度過時間'],
['덕분','cause','多虧|多虧（某人或某事）|托福|託福|幸虧|托～的福|託～的福|多虧某人|多虧某人的幫忙','덕분','친구 @에 길을 쉽게 찾았어요','多虧朋友，很容易就找到了路'],
['모레','time','後天','모레','@ 친구가 집에 와요','後天朋友要來家裡'],
['점심','time','中午|正午','점심','@에 달력을 확인했어요','中午確認了日曆'],
['점심','meal','午餐|中餐|午飯','점심','친구와 @을 먹었어요','和朋友吃了午餐'],
['목소리','sound','嗓音|聲音|人聲|說話聲','목소리','전화로 친구의 @를 들었어요','透過電話聽到了朋友的聲音'],
['어린이날','holiday','兒童節','어린이날','@에 조카와 공원에 갔어요','兒童節和姪子去了公園'],
['결혼식','event','婚禮|結婚典禮|結婚儀式','결혼식','친구의 @에 갔어요','去參加了朋友的婚禮'],
['생일','event','生日','생일','친구의 @에 케이크를 샀어요','朋友生日買了蛋糕'],
['요일','weekday','星期|星期幾|星期中的某一天|曜日|週中的日子','요일','달력에서 날짜와 @을 확인했어요','在日曆上確認日期與星期幾'],
['화요일','weekday','星期二|週二|周二|禮拜二','화요일','@에 운동을 해요','星期二運動'],
['수요일','weekday','星期三|週三|周三|禮拜三','수요일','@에 도서관에 갔어요','星期三去了圖書館'],
['금요일','weekday','星期五|週五|周五|禮拜五','금요일','@에 친구를 만나요','星期五見朋友'],
['토요일','weekday','星期六|週六|周六|禮拜六','토요일','@에 시장에 갈 거예요','星期六要去市場'],
['어제','time','昨天','어제','@ 비가 왔어요','昨天下了雨'],
['오늘','time','今天','오늘','@은 날씨가 좋아요','今天天氣很好'],
['내일','time','明天','내일','@ 학교에 가요','明天去學校'],
['저녁','meal','晚餐|晚飯','저녁','가족과 @을 먹어요','和家人吃晚餐'],
['저녁','time','晚上|傍晚','저녁','@에 산책을 해요','晚上散步'],
['새벽','time','凌晨|黎明','새벽','@에 일어났어요','凌晨起床了'],
['주말','time','週末|周末','주말','@에 집에서 쉬어요','週末在家休息'],
['성탄절','holiday','聖誕節','성탄절','@에 친구에게 카드를 보냈어요','聖誕節寄卡片給朋友'],
['크리스마스','holiday','聖誕節','크리스마스','@에 가족과 식사를 했어요','聖誕節與家人一起吃飯'],
['설날','holiday','春節|農曆新年|韓國新年','설날','@에 가족을 만나요','農曆新年和家人見面'],
['추석','holiday','中秋節','추석','@에 고향에 가요','中秋節回故鄉'],
['한글날','holiday','韓文日|韓文節|韓字日','한글날','@에 한글의 역사를 배웠어요','韓文日學習了韓文字的歷史'],
['시험','event','考試','시험','다음 주에 @이 있어요','下週有考試'],
['졸업식','event','畢業典禮','졸업식','친구의 @에 참석했어요','參加了朋友的畢業典禮'],
['입학식','event','入學典禮','입학식','@에 부모님과 학교에 갔어요','入學典禮和父母一起去學校'],
['양산','object','陽傘|遮陽傘','양산','햇빛이 강해서 @을 썼어요','陽光很強，所以撐了陽傘'],
['볼펜','object','原子筆|圓珠筆','볼펜','@으로 주소를 적었어요','用原子筆寫下地址'],
['지우개','object','橡皮擦','지우개','@로 글씨를 지웠어요','用橡皮擦擦掉文字'],
['엘리베이터','object','電梯','엘리베이터','@를 타고 삼 층에 갔어요','搭電梯去了三樓'],
['운전기사','person','司機|駕駛員','운전기사','@가 길을 안내했어요','司機指引了道路'],
['씨앗','object','種子','씨앗','화분에 @을 심었어요','在花盆裡種下種子'],
['주스','drink','果汁','주스','아침에 @를 마셨어요','早上喝了果汁'],
['지갑','object','錢包|皮夾','지갑','가방에서 @을 꺼냈어요','從包包拿出錢包'],
['앨범','object','相簿','앨범','친구에게 @을 보여 줬어요','給朋友看了相簿'],['앨범','object','專輯','앨범','가수의 새 @을 샀어요','買了歌手的新專輯'],
['삼계탕','food','人蔘雞湯|人參雞湯','삼계탕','식당에서 @을 먹었어요','在餐廳吃了人參雞湯'],
['떡볶이','food','辣炒年糕','떡볶이','친구와 @를 나눠 먹었어요','和朋友一起分著吃辣炒年糕'],
['짬뽕','food','海鮮麵|辣海鮮麵','짬뽕','식당에서 @을 주문했어요','在餐廳點了海鮮麵'],
['밀크티','drink','奶茶','밀크티','카페에서 @를 마셨어요','在咖啡廳喝了奶茶']
];
const contextOptions1221={
 weekday:['星期一','星期二','星期三','星期四','星期五','星期六','星期日'],
 meal:['早餐','午餐','晚餐','宵夜','下午茶'],
 holiday:['兒童節','中秋節','聖誕節','韓文日','農曆新年','開天節'],
 event:['婚禮','生日','考試','畢業典禮','入學典禮','音樂會'],
 sound:['腳步聲','門鈴聲','說話聲','風聲','鐘聲','笑聲'],
 cause:['多虧','因為','儘管','為了','由於','不管'],
 drink:['牛奶','果汁','咖啡','奶茶','綠茶','可可'],
 ingredient:['鹽','糖','麵粉','胡椒','醬油','奶油'],
 animal:['貓','狗','馬','牛','豬','兔子','大象'],
 clothes:['上衣','褲子','裙子','外套','襪子','帽子'],
 color:['紅色','黃色','藍色','綠色','白色','黑色'],
 shape:['圓形','正方形','三角形','長方形','橢圓形'],
 position:['左邊','右邊','前面','後面','上面','下面'],
 activity:['運動','閱讀','購物','旅行','游泳','畫畫'],
 weather:['晴天','雨天','陰天','雪天','颳風','多雲'],
 emotion:['喜悅','悲傷','擔心','害怕','生氣','驚訝']
};
const contextAliases1221=[['早晨','早上','清晨'],['早餐','早飯'],['午餐','中餐','午飯'],['正午','中午'],['晚上','傍晚'],['晚餐','晚飯'],['多虧','託福','托福','幸虧'],['聲音','嗓音','人聲','說話聲'],['星期一','週一','周一','禮拜一'],['星期二','週二','周二','禮拜二'],['星期三','週三','周三','禮拜三'],['星期四','週四','周四','禮拜四'],['星期五','週五','周五','禮拜五'],['星期六','週六','周六','禮拜六'],['星期日','星期天','週日','周日','禮拜天','禮拜日'],['婚禮','結婚典禮','結婚儀式']];
// Trusted stock is read from the shipped original exact Korean/Chinese pairs at build.
// No source row is changed; no guessed meaning is accepted.
const sourceContext1221=new Map();
for(const row of sourceCatalog1221){
 const key=row[0].normalize('NFC').trim()+'\u0000'+row[1].normalize('NFC').trim();
 if(!sourceContext1221.has(key))sourceContext1221.set(key,row);
}
const contextParticle1221='에게서|한테서|에서는|에는|에도|으로는|로는|부터는|까지는|에게는|으로|에서|에게|한테|께서|께|까지|부터|처럼|보다|하고|이랑|이나|입니다|이다|이에요|예요|이었어요|였어요|이라고|라고|이라서|라서|이면|라면|인데요|인데|인가요|인가|인지|은|는|이|가|을|를|의|에|로|와|과|도|만';
function contextMark1221(text,term,i){
 const esc=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const re=new RegExp('(^|[^가-힣])('+esc+')(?=(?:(?:'+contextParticle1221+')(?=$|[\\s\\p{P}])|$|[\\s\\p{P}]))','u');
 const m=text.match(re);if(m)return{marked:text.slice(0,m.index+m[1].length)+'{{'+i+'|'+m[2]+'}}'+text.slice(m.index+m[0].length),form:m[2]};
 const tokens=[...text.matchAll(/[가-힣]+/gu)].filter(m=>G.formOK(m[0],term));
 if(tokens.length===1){const m=tokens[0];return{marked:text.slice(0,m.index)+'{{'+i+'|'+m[0]+'}}'+text.slice(m.index+m[0].length),form:m[0]};}
 return null;
}
function stockContext1221(w,i){
 const row=sourceContext1221.get(w.term.normalize('NFC').trim()+'\u0000'+w.definition.normalize('NFC').trim());if(!row)return null;
 const [term,meaning,example,translation,cat,topic]=row;
 if(!example||!translation||/오늘은 .*에 대해 배워|이곳은 .*예요|이것은 .*예요|단어를 배워/u.test(example))return null;
 const text=example.trim().replace(/[.!?。！？]+$/u,'');
 if(/[.!?。！？]\s+[가-힣]/u.test(text))return null;
 const hit=contextMark1221(text,term,i);if(!hit)return null;
 const options=sourceCatalog1221.filter(r=>r[5]===topic&&r[4]===cat&&r[0]!==term).map(r=>r[1]);
 return{...hit,zh:translation.trim().replace(/[.!?。！？]+$/u,''),approvedForm:hit.form,cat,options};
}

function coherentCalendar1221(targets,entries,phase,previous,cap){
 if(phase!=='D1'||previous||targets.length!==6)return null;
 const map=new Map(targets.map((w,i)=>[w.term,i]));
 const has=words=>words.every(w=>map.has(w));
 const mark=w=>'{{'+map.get(w)+'|'+w+'}}';
 const sense=(w,aliases)=>reviewMeaningParts(targets[map.get(w)].definition).some(x=>aliases.includes(x));
 let lines,scene,title,prompt,choices,explanation;
 if(has(['아침','목요일','덕분','모레','월요일','일요일'])){
  const meal=sense('아침',['早餐','早飯']),morning=sense('아침',['早上','早晨','清晨']);if(!meal&&!morning)return null;
  lines=[
   [mark('월요일')+(meal?'에 '+mark('아침')+'을 먹고': ' '+mark('아침')+'에')+' 친구에게 전화했어요.',meal?'星期一吃過早餐後打電話給朋友。':'星期一早上打電話給朋友。'],
   ['친구는 '+mark('모레')+' 말고 '+mark('목요일')+'에 만나자고 했어요.','朋友提議不要後天，改星期四見面。'],
   [mark('일요일')+'에는 가족 모임이 있어서 시간이 없대요.','朋友說星期日要家庭聚會而沒有時間。'],
   ['친구 '+mark('덕분')+'에 이번 주 약속을 정할 수 있었어요.','多虧朋友，順利約好了這星期見面的時間。']
  ];
  scene='친구와 약속 잡기';title='和朋友安排見面時間';prompt='친구와 언제 만나기로 했어요?';choices=['목요일','수요일','월요일','일요일'];explanation='朋友提議星期四見面。';
 }else if(has(['점심','목소리','어린이날','결혼식','생일','요일'])){
  const meal=sense('점심',['午餐','中餐','午飯']),noon=sense('점심',['中午','正午']);if(!meal&&!noon)return null;
  lines=[
   [(meal?mark('점심')+'을 먹고':mark('점심')+'에')+' 달력에서 오늘 날짜와 '+mark('요일')+'을 확인했어요.',meal?'吃過午餐後，在日曆上確認今天的日期和星期幾。':'中午看日曆確認了今天的日期和星期幾。'],
   ['친구에게 전화했는데 '+mark('목소리')+'가 정말 밝았어요.','打電話給朋友，朋友的聲音聽起來很開朗。'],
   ['친구는 '+mark('어린이날')+'에 조카 '+mark('생일')+'을 축하하러 간다고 했어요.','朋友說兒童節要去幫姪子慶生。'],
   ['다음 주말에는 사촌의 '+mark('결혼식')+'에 함께 가기로 했어요.','約好下個週末一起去參加堂表親的婚禮。']
  ];
  scene='달력을 보며 일정 확인하기';title='看日曆安排聚會';prompt='친구는 어린이날에 무엇을 하러 가요?';choices=['조카 생일을 축하하러','결혼식에 참석하러','병원에 진료받으러','학교에 공부하러'];explanation='朋友說兒童節要去幫姪子慶生。';
 }else return null;
 // These are two audited, coherent D1 passages; all answer meanings derive from the locked row.
 const paragraphs=lines.map(([kr,zh])=>({kr,zh}));
 const questions=[{kind:'comprehension',prompt,choices:choices.slice(0,cap),answer:0,explanation}];
 for(const [i,w] of targets.entries()){
  const p=paragraphs.find(p=>p.kr.includes('{{'+i+'|'));if(!p)return null;
  const plain=p.kr.replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1');
  questions.push({kind:'context',id:i,prompt:plain+'「'+w.term+'」的中文意思是什麼？',choices:entries[i].choices,answer:0,explanation:w.term+'＝'+w.definition});
 }
 return G.shuffleChoices(G.validate({title:'單字故事・'+title,scene,paragraphs,questions},{targets,phase,previous}));
}
