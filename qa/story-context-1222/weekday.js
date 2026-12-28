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
  return null;
 };
 const parts=value.replace(/[()（）\[\]【】]/gu,'、').split(/[、,，;；/／|・·]+/u).filter(Boolean);
 const days=parts.map(parse);
 return days.length&&days.every(d=>d!==null&&d>=0&&d===days[0])?days[0]:null;
}
function weekdayMatch1222(word,gloss){const i=weekdayTerms1222.indexOf(word);return i>=0&&weekdayMeaning1222(gloss)===i;}
