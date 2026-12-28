// 1222 uses finite weekday aliases only for story meaning validation, never changes the locked vocabulary.
const weekdayTerms1222=['월요일','화요일','수요일','목요일','금요일','토요일','일요일'];
function weekdayMeaning1222(raw){
 const value=String(raw||'').normalize('NFKC').replace(/\s+/gu,'').trim();
 if(!value)return null;
 const parse=piece=>{
  const m=/^(?:星期|禮拜|礼拜|週|周)([一二三四五六日天1234567])$/u.exec(piece);
  if(m)return '一二三四五六日'.indexOf({'1':'一','2':'二','3':'三','4':'四','5':'五','6':'六','7':'日','天':'日'}[m[1]]||m[1]);
  const h=/^([月火水木金土日])曜日?$/u.exec(piece);
  if(h)return '月火水木金土日'.indexOf(h[1]);
  const e=/^(mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\.?$/i.exec(piece);
  if(e)return ['mon','tue','wed','thu','fri','sat','sun'].indexOf(e[1].slice(0,3).toLowerCase());
  return null;
 };
 const annotated=/^(.+)[（(]([月火水木金土日一二三四五六日天1234567])[）)]$/u.exec(value);
 if(annotated){const p=parse(annotated[1]),a=annotated[2],h='月火水木金土日'.indexOf(a),n='一二三四五六日'.indexOf({'1':'一','2':'二','3':'三','4':'四','5':'五','6':'六','7':'日','天':'日'}[a]||a);return p!==null&&(p===h||p===n)?p:null;}
 const parts=value.replace(/[()（）\[\]【】]/gu,'、').split(/[、,，;；/／|・·]+/u).filter(Boolean);
 const days=parts.map(parse);
 return days.length&&days.every(d=>d!==null&&d>=0&&d===days[0])?days[0]:null;
}
function weekdayMatch1222(word,gloss){const i=weekdayTerms1222.indexOf(word);return i>=0&&weekdayMeaning1222(gloss)===i;}

const senseGroups1222=[["아침",["早上","早晨","清晨","一大早"]],["아침",["早餐","早飯","早點"]],["점심",["中午","正午","午間"]],["점심",["午餐","午飯","中餐"]],["저녁",["晚上","傍晚","夜晚"]],["저녁",["晚餐","晚飯"]],["요일",["星期","星期幾","週幾","周幾","禮拜幾","礼拜几","曜日","星期中的某一天","週中的日子","星期別"]],["덕분",["多虧","托福","託福","幸虧","多虧（某人或某事）","多虧某人或某事","托某人的福","託某人的福","托～的福","託～的福","多虧某人","多虧某人的幫忙","拜某人所賜"]],["모레",["後天","后天","明天的下一天"]],["목소리",["嗓音","聲音","人聲","說話聲","人的聲音","說話的聲音","嗓子聲音"]],["어린이날",["兒童節","儿童节","小朋友的節日"]],["결혼식",["婚禮","婚礼","結婚典禮","結婚儀式","結婚的典禮"]],["생일",["生日","出生紀念日","生辰"]],["한글날",["韓文日","韓文節","韓字日","韓國文字日","韓國語文字日"]],["운전기사",["司機","駕駛員","駕駛","開車的司機"]],["엘리베이터",["電梯","升降機"]],["양산",["陽傘","遮陽傘","太陽傘"]],["볼펜",["原子筆","圓珠筆","球珠筆"]],["지우개",["橡皮擦","橡皮","擦子"]],["저희",["我們","我們（謙稱）"]],["필리핀",["菲律賓","菲律賓共和國"]],["오른쪽",["右邊","右側","右方","右面"]],["시험",["考試","測驗"]],["앨범",["專輯","音樂專輯","唱片專輯"]],["앨범",["相簿","相冊","照片簿"]],["청소",["打掃","清潔","掃除"]],["삼계탕",["人蔘雞湯","人參雞湯","蔘雞湯","參雞湯"]],["떡볶이",["辣炒年糕","韓式辣炒年糕","炒年糕"]],["짬뽕",["海鮮麵","辣海鮮麵","韓式辣海鮮麵"]],["밀크티",["奶茶","牛奶茶"]],["코미디",["喜劇","搞笑劇"]],["외동딸",["獨生女","獨女"]],["물병자리",["水瓶座","寶瓶座"]],["동생",["弟弟","妹妹","弟妹","弟弟妹妹","弟弟、妹妹"]],["가정주부",["家庭主婦","全職主婦"]],["주부",["主婦","家庭主婦"]],["은행원",["銀行員","銀行職員","銀行行員","行員"]],["점원",["店員","商店店員","店鋪職員"]],["변호사",["律師"]],["의사",["醫生","醫師","醫師（職業）"]],["간호사",["護士","護理師"]],["운동선수",["運動員","運動選手","體育選手"]],["지갑",["皮夾","錢包","銀包"]],["손목시계",["手錶","腕錶"]],["씨앗",["種子","籽"]],["주스",["果汁","水果汁"]],["한국어",["韓語","韓文","韓國語"]],["중국어",["中文","華語","中國語"]],["일본어",["日文","日語","日本語"]],["영어",["英語","英文"]],["버스",["巴士","公車","公共汽車"]],["택시",["計程車","出租車","的士"]],["자전거",["自行車","腳踏車","單車"]],["지하철",["地鐵","捷運"]],["슈퍼마켓",["超市","超級市場"]],["우체국",["郵局","郵政局"]],["공항",["機場","飛機場"]],["기차",["火車","列車"]],["콧물",["鼻水","流鼻水","鼻涕"]],["입",["嘴巴","嘴","口"]],["배",["肚子","腹部"]],["배",["梨","梨子"]],["배",["船","船隻"]],["회사 동료",["同事","公司同事"]],["여기",["這裡","這裏","這兒"]],["이 사람",["這個人","這位"]],["식당",["餐廳","飯館","食堂"]]];
function annotatedKey1222(v){
 return String(v||'').normalize('NFKC').trim()
 .replace(/\s*\((?:名詞|動詞|形容詞|副詞|代詞|連接詞|量詞|N|V|Adj|Adv)\)\s*$/iu,'')
 .replace(/臺/g,'台').replace(/裏/g,'裡').replace(/禮/g,'礼')
 .replace(/[\s\p{P}]/gu,'').toLowerCase();
}
function senseEquivalent1222(term,a,b){
 if(annotatedKey1222(a)===annotatedKey1222(b))return true;
 return senseGroups1222.some(([ko,labels])=>ko===term&&labels.some(x=>annotatedKey1222(x)===annotatedKey1222(a))&&labels.some(x=>annotatedKey1222(x)===annotatedKey1222(b)));
}
function allSenseMatch1222(term,raw,known){
 const parts=String(raw||'').split(/[；;、，,／/]/u).map(x=>x.trim()).filter(Boolean);
 const candidates=known.flatMap(x=>[x,...String(x).split(/[；;、，,／/]/u)]).map(x=>x.trim()).filter(Boolean);
 return parts.length>0&&parts.every(p=>candidates.some(k=>senseEquivalent1222(term,p,k)));
}
function stockAliasContext1222(w,i){
 if(!w.term||!w.definition)return null;
 const rows=sourceCatalog1221.filter(row=>row[0]===w.term);
 const match=rows.filter(row=>allSenseMatch1222(w.term,w.definition,[row[1]]));
 if(match.length!==1)return null;
 return stockContext1221({term:w.term,definition:match[0][1]},i);
}
