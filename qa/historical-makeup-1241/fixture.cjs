'use strict';
const day=x=>Date.parse(x+'T00:00:00Z')/86400000;
const D21=day('2026-12-21'),D25=day('2026-12-25'),D28=day('2026-12-28'),D30=day('2026-12-30');
const rows=x=>x.split('|').map(v=>{const i=v.indexOf(':');return {ko:v.slice(0,i),zh:v.slice(i+1)};});
// Exact word/meaning groups user supplied in 12/29 diagnostic, not claims about their date assignment.
const groups=[
 rows('토요일:星期六（土曜日）'),rows('모델:模特兒'),
 rows('옷장:衣櫃|책장:書櫃'),rows('칫솔:牙刷|빗:梳子'),
 rows('파티:派對|화요일:星期二（火曜日）|수요일:星期三（水曜日）'),rows('추석:中秋節|양력:國曆|음력:農曆'),
 rows('드라이어:吹風機|커튼:窗簾|전등:電燈|스탠드:檯燈'),rows('요리사:廚師|의사:醫生|간호사:護士|변호사:律師'),
 rows('날:日|무슨 날:什麼日子|어버이날:父母節|한글날:韓文日|크리스마스:聖誕節'),rows('난로:暖爐|텔레비전:電視機|전자레인지:微波爐|전기밥솥:電子鍋|다리미:熨斗'),
 rows('시계:鐘、表|은행원:銀行員|의사:醫生|간호사:護士|회계사:會計師|비서:秘書'),
 rows('연예인:藝人|모델:模特兒|동생:弟弟、妹妹|이 사람:這個人|회사 동료:同事|여기:這裡'),
 rows('이것:這個|책상:書桌|영어:英語|한국어:韓語|중국어:中文|외국어:外語'),
 rows('운동:運動|영화 감상:看電影|음악 감상:聽音樂|독서:看書|요리:烹飪|서울:首爾'),
 rows('대학교:大學|사무실:辦公室|화장실:廁所|엘리베리터:電梯|문:門|창문:窗戶'),
 rows('회사원:上班族|공책:筆記本|강아지:小狗|고양이:小貓|사람:人|이분:這位'),
 rows('운동선수:運動選手|선생님:老師|공무원:公務員|점원:店員'),
 rows('엘리베이터:電梯|할아버지:爺爺|할머니:奶奶|지우새:橡皮擦|필통:筆盒|핸드폰:手機'),
 rows('회사 동료:同事|은전기가:司機|회계사:會計師|이 사람:這個人|은행원:銀行員|가정주부:家庭主婦'),
 rows('호주:澳洲|태국:泰國|필리필:菲律賓|인도네시아:印尼|고등학생:高中生|대학생:大學生'),
 rows('구두:皮鞋|모자:帽子|바지:種子|가수:歌手|주수:果汁|사자:獅子'),
 rows('아저시:先生、大叔|비써요:貴|가짜:假的|치마:裙子|고추:辣椒|배:船、肚子、梨子')
];
const daily40=[...groups.slice(10,17).flat()];if(daily40.length!==40)throw Error('fixture');
const rec=(source,d,rows,scope=source)=>({day:d,source,scope,rows});
const archive=[rec('daily',D21,daily40),rec('daily',D25,groups[8]),rec('topik',D25,groups[5]),rec('daily',D28,groups[0]),rec('topik',D28,groups[3])];
const source=[rec('daily',D21,daily40.map((w,i)=>i===0?{...w,zh:''}:w)),rec('daily',D25,groups[8]),rec('topik',D28,groups[3]),rec('daily',D30,groups[20]),rec('topik',D30,groups[18])];
module.exports={day,D21,D25,D28,D30,groups,daily40,archive,source,rec};