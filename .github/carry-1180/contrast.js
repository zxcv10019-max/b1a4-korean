// BANA_SPACING_RELATED_CHOICES_1180: reviewed contrast groups; never pad with random words.
const tpSpaceContrast = [
'가족|家人/家庭|친척|親戚|부모님|父母/爸媽|형제|兄弟|자매|姊妹/姐妹|부부|夫妻',
'아버지|爸爸/父親|어머니|媽媽/母親|할아버지|爺爺/祖父|할머니|奶奶/祖母|아들|兒子|딸|女兒',
'형|哥哥（男性稱呼）/哥哥|오빠|哥哥（女性稱呼）/哥哥|누나|姊姊（男性稱呼）/姊姊/姐姐|언니|姊姊（女性稱呼）/姊姊/姐姐|동생|弟妹/弟弟妹妹|남동생|弟弟|여동생|妹妹',
'눈|眼睛；雪/眼睛、雪/眼睛/雪|귀|耳朵|코|鼻子|입|嘴巴/嘴|목|脖子/喉嚨|손|手|발|腳',
'비|雨/下雨|눈|雪/眼睛；雪/眼睛、雪|구름|雲|바람|風|안개|霧|서리|霜',
'봄|春天/春季|여름|夏天/夏季|가을|秋天/秋季|겨울|冬天/冬季',
'아침|早上/早晨/早餐|점심|中午/午餐|저녁|晚上/傍晚/晚餐|새벽|凌晨/清晨|밤|夜晚/晚上/栗子',
'어제|昨天|오늘|今天|내일|明天|그저께|前天|모레|後天',
'자주|常常/經常|가끔|偶爾/有時|항상|總是/一直|보통|通常/一般|거의|幾乎',
'경찰|警察|소방관|消防員|의사|醫師/醫生|간호사|護理師/護士|선생님|老師|기자|記者',
'경찰서|警察局|우체국|郵局|은행|銀行|병원|醫院|약국|藥局/藥房|도서관|圖書館',
'버스|公車/巴士|지하철|地鐵/捷運|기차|火車|택시|計程車|비행기|飛機',
'책|書/書本|신문|報紙|잡지|雜誌|사전|字典/詞典|공책|筆記本',
'사과|蘋果/道歉|배|梨子/梨/肚子/船|바나나|香蕉|포도|葡萄|딸기|草莓|수박|西瓜|귤|橘子',
'빵|麵包|떡|年糕|과자|餅乾/零食|케이크|蛋糕|사탕|糖果|초콜릿|巧克力',
'물|水|우유|牛奶|커피|咖啡|주스|果汁|녹차|綠茶|맥주|啤酒',
'셔츠|襯衫|바지|褲子|치마|裙子|모자|帽子|양말|襪子|신발|鞋子/鞋',
'입다|穿衣服/穿|신다|穿鞋/穿鞋襪|쓰다|戴帽子/寫/使用/苦|끼다|戴手套/戴戒指|벗다|脫下/脫|걸다|掛',
'읽다|讀/閱讀|쓰다|寫/使用/苦|듣다|聽/聆聽|말하다|說/說話|묻다|問/詢問|대답하다|回答',
'가다|去/走|오다|來|들어가다|進去/進入|나가다|出去|올라가다|上去|내려가다|下去',
'앉다|坐/坐下|서다|站/站立|눕다|躺/躺下|일어나다|起身/起床/發生|걷다|走路/走',
'자다|睡覺|일어나다|起床/起身/發生|쉬다|休息|잠들다|入睡|깨다|醒來/打破',
'크다|大/高|작다|小|길다|長|짧다|短|높다|高|낮다|低',
'춥다|冷/寒冷|덥다|熱/炎熱|따뜻하다|溫暖|시원하다|涼爽',
'왼쪽|左邊/左側|오른쪽|右邊/右側|앞|前面|뒤|後面|옆|旁邊|안|裡面|밖|外面',
'학교|學校|교실|教室|교무실|教師辦公室|운동장|操場|식당|餐廳|기숙사|宿舍',
'방학|寒暑假/學校放假/放假|휴가|休假/請假|주말|週末|평일|平日|공휴일|國定假日',
'만나다|見面/遇見|기다리다|等/等待|헤어지다|分開/分手|인사하다|打招呼|연락하다|聯絡',
'바쁘다|忙/忙碌|피곤하다|累/疲倦|심심하다|無聊|힘들다|辛苦/吃力|편하다|舒服/方便',
'기쁘다|高興/喜悅|슬프다|悲傷/難過|화나다|生氣|놀라다|吃驚/嚇一跳|부럽다|羨慕',
'검다|黑/黑色|희다|白/白色|빨갛다|紅/紅色|파랗다|藍/藍色|노랗다|黃/黃色',
].map(row=>{const x=row.split('|');return Array.from({length:x.length/2},(_,i)=>[x[i*2],x[i*2+1].split('/')]);});
const tpSpaceGlossKey = s=>String(s).normalize('NFKC').replace(/[\p{P}\s]/gu,'').replaceAll('臺','台').replaceAll('姊','姐');
function tpSpaceChoices(word){
  const target=tpSpaceGlossKey(word.zh);
  const groups=tpSpaceContrast.filter(g=>g.some(([ko,aliases])=>ko===word.ko&&aliases.some(x=>tpSpaceGlossKey(x)===target)));
  if(!groups.length)return [];
  const keySet=new Set(String(word.zh).split(/[、,，;；/／]/u).map(tpSpaceGlossKey).filter(Boolean));keySet.add(target);
  for(const group of groups)for(const [ko,aliases] of group)if(ko===word.ko)for(const a of aliases)keySet.add(tpSpaceGlossKey(a));
  const picked=[], seen=new Set(keySet);
  for(const group of groups)for(const [ko,aliases] of group){
    const keys=aliases.map(tpSpaceGlossKey);
    if(ko===word.ko||keys.some(k=>seen.has(k)))continue;
    picked.push(aliases[0]);keys.forEach(k=>seen.add(k));
  }
  if(!picked.length)return [];
  const shuffle=xs=>{for(let i=xs.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]];}return xs;};
  return shuffle([word.zh,...shuffle(picked).slice(0,3)]);
}
