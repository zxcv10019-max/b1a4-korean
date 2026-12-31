/* BANA 1242: exact-surface story conjugation fallback. Local only, no writes.
  The lexical entries are manually reviewed common Korean dictionary lemmas with
  attested polite, past, and prospective forms; connective endings are productive.
  No sentence is invented; all answer spans must be verbatim in the saved story. */
(function(root){'use strict';
const rows="하다|做;進行|해요|했어요|할\n가다|去;前往;走|가요|갔어요|갈\n오다|來;到|와요|왔어요|올\n보다|看;觀看;觀賞|봐요|봤어요|볼\n먹다|吃|먹어요|먹었어요|먹을\n마시다|喝|마셔요|마셨어요|마실\n읽다|讀;閱讀|읽어요|읽었어요|읽을\n쓰다|寫;使用;用|써요|썼어요|쓸\n듣다|聽|들어요|들었어요|들을\n공부하다|學習;念書;讀書|공부해요|공부했어요|공부할\n일하다|工作|일해요|일했어요|일할\n만나다|見面;碰面|만나요|만났어요|만날\n사다|買;購買|사요|샀어요|살\n주다|給;贈送;送|줘요|줬어요|줄\n받다|收;收到;接受;領取;領|받아요|받았어요|받을\n좋아하다|喜歡|좋아해요|좋아했어요|좋아할\n있다|有;在|있어요|있었어요|있을\n없다|沒有;不在|없어요|없었어요|없을\n기다리다|等待;等候;等|기다려요|기다렸어요|기다릴\n준비하다|準備|준비해요|준비했어요|준비할\n넣다|放入;放進;放|넣어요|넣었어요|넣을\n찍다|拍;拍照|찍어요|찍었어요|찍을\n전화하다|打電話;電話|전화해요|전화했어요|전화할\n걸다|掛;打電話;撥|걸어요|걸었어요|걸\n도착하다|到達;抵達|도착해요|도착했어요|도착할\n확인하다|確認;檢查|확인해요|확인했어요|확인할\n돕다|幫忙;幫助|도와요|도왔어요|도울\n도와주다|幫忙;幫助|도와줘요|도와줬어요|도와줄\n바뀌다|變更;改變;變動|바뀌어요|바뀌었어요|바뀔\n바꾸다|更換;更改;換|바꿔요|바꿨어요|바꿀\n알려 주다|通知;告訴;說明|알려 줘요|알려 줬어요|알려 줄\n알리다|通知;告知|알려요|알렸어요|알릴\n알다|知道;了解|알아요|알았어요|알\n모르다|不知道;不懂|몰라요|몰랐어요|모를\n말하다|說;講|말해요|말했어요|말할\n이야기하다|聊天;談話;說|이야기해요|이야기했어요|이야기할\n생각하다|想;以為;認為|생각해요|생각했어요|생각할\n정하다|決定;約定|정해요|정했어요|정할\n결정하다|決定|결정해요|결정했어요|결정할\n연락하다|聯絡|연락해요|연락했어요|연락할\n걱정하다|擔心|걱정해요|걱정했어요|걱정할\n쉬다|休息|쉬어요|쉬었어요|쉴\n챙기다|帶上;備齊;帶|챙겨요|챙겼어요|챙길\n깜빡하다|忘記;一時忘記|깜빡해요|깜빡했어요|깜빡할\n응원하다|支持;加油;應援|응원해요|응원했어요|응원할\n출근하다|上班|출근해요|출근했어요|출근할\n퇴근하다|下班|퇴근해요|퇴근했어요|퇴근할\n기대하다|期待|기대해요|기대했어요|기대할\n올리다|上傳;發;提高|올려요|올렸어요|올릴\n공개하다|公開;發布|공개해요|공개했어요|공개할\n웃기다|逗人笑;好笑|웃겨요|웃겼어요|웃길\n웃다|笑|웃어요|웃었어요|웃을\n포장하다|打包;包裝|포장해요|포장했어요|포장할\n고르다|挑;選|골라요|골랐어요|고를\n만들다|製作;做|만들어요|만들었어요|만들\n찾다|找;尋找|찾아요|찾았어요|찾을\n잊다|忘;忘記|잊어요|잊었어요|잊을\n열다|打開;開|열어요|열었어요|열\n닫다|關;關閉|닫아요|닫았어요|닫을\n켜다|打開;開啟|켜요|켰어요|켤\n끄다|關閉;關|꺼요|껐어요|끌\n꺼지다|熄滅;關閉|꺼져요|꺼졌어요|꺼질\n놓다|放;放置|놓아요|놓았어요|놓을\n나가다|出去;離開;壞|나가요|나갔어요|나갈\n들어가다|進入;進去|들어가요|들어갔어요|들어갈\n들어오다|進來;進入|들어와요|들어왔어요|들어올\n걷다|走路;走|걸어요|걸었어요|걸을\n타다|搭;乘坐|타요|탔어요|탈\n내리다|下;下車|내려요|내렸어요|내릴\n앉다|坐|앉아요|앉았어요|앉을\n서다|站|서요|섰어요|설\n일어나다|起床;起來;發生|일어나요|일어났어요|일어날\n자다|睡;睡覺|자요|잤어요|잘\n입다|穿;穿衣|입어요|입었어요|입을\n신다|穿鞋;穿|신어요|신었어요|신을\n씻다|洗|씻어요|씻었어요|씻을\n감다|洗頭;洗|감아요|감았어요|감을\n말리다|吹乾;弄乾|말려요|말렸어요|말릴\n정리하다|整理|정리해요|정리했어요|정리할\n사용하다|使用;用|사용해요|사용했어요|사용할\n움직이다|動;移動|움직여요|움직였어요|움직일\n보내다|寄;送;傳|보내요|보냈어요|보낼\n전하다|傳達;轉達|전해요|전했어요|전할\n시작하다|開始|시작해요|시작했어요|시작할\n끝나다|結束|끝나요|끝났어요|끝날\n마치다|完成;結束|마쳐요|마쳤어요|마칠\n노래하다|唱歌|노래해요|노래했어요|노래할\n부르다|唱;叫|불러요|불렀어요|부를\n춤추다|跳舞|춤춰요|춤췄어요|춤출\n연습하다|練習|연습해요|연습했어요|연습할\n기록하다|記錄;紀錄|기록해요|기록했어요|기록할\n물어보다|詢問;問|물어봐요|물어봤어요|물어볼\n묻다|詢問;問|물어요|물었어요|물을\n대답하다|回答|대답해요|대답했어요|대답할\n예약하다|預約|예약해요|예약했어요|예약할\n진료하다|看診;診療|진료해요|진료했어요|진료할\n치료하다|治療|치료해요|치료했어요|치료할\n검사하다|檢查|검사해요|검사했어요|검사할\n입원하다|住院|입원해요|입원했어요|입원할\n퇴원하다|出院|퇴원해요|퇴원했어요|퇴원할\n낫다|好轉;痊癒|나아요|나았어요|나을\n아프다|痛;疼;不舒服;不適|아파요|아팠어요|아플\n나다|出現;出;發生|나요|났어요|날\n흘리다|流;流出|흘려요|흘렸어요|흘릴\n재다|量;測|재요|쟀어요|잴\n붙이다|貼;黏|붙여요|붙였어요|붙일\n놓이다|放;被放置|놓여요|놓였어요|놓일\n설명하다|解釋;說明|설명해요|설명했어요|설명할\n추천하다|推薦|추천해요|추천했어요|추천할\n먹이다|餵|먹여요|먹였어요|먹일\n넘어지다|跌倒;摔倒|넘어져요|넘어졌어요|넘어질\n걱정되다|擔心|걱정돼요|걱정됐어요|걱정될\n다치다|受傷|다쳐요|다쳤어요|다칠\n부딪치다|撞到;碰撞|부딪쳐요|부딪쳤어요|부딪칠\n설레다|雀躍;怦怦跳;興奮|설레요|설렜어요|설렐\n바쁘다|忙;忙碌|바빠요|바빴어요|바쁠\n피곤하다|疲倦;累|피곤해요|피곤했어요|피곤할\n늦다|遲;晚|늦어요|늦었어요|늦을\n반갑다|高興;開心|반가워요|반가웠어요|반가울\n든든하다|安心;有依靠|든든해요|든든했어요|든든할\n행복하다|幸福;快樂|행복해요|행복했어요|행복할\n귀엽다|可愛|귀여워요|귀여웠어요|귀여울\n괜찮다|沒關係;還可以;沒事|괜찮아요|괜찮았어요|괜찮을\n아쉽다|可惜;遺憾|아쉬워요|아쉬웠어요|아쉬울\n궁금하다|好奇;想知道|궁금해요|궁금했어요|궁금할\n따뜻하다|溫暖|따뜻해요|따뜻했어요|따뜻할\n매콤하다|微辣;辣|매콤해요|매콤했어요|매콤할\n고소하다|芝麻香;堅果香|고소해요|고소했어요|고소할\n헤어지다|分手;離別|헤어져요|헤어졌어요|헤어질\n보고 싶다|想見;想念|보고 싶어요|보고 싶었어요|보고 싶을\n다행이다|幸好;萬幸|다행이에요|다행이었어요|다행일\n크다|大|커요|컸어요|클\n작다|小|작아요|작았어요|작을".split('\n').map(s=>s.split('|'));
const nfc=x=>String(x??'').trim().normalize('NFC');
const all=x=>Array.isArray(x)?x:[];
const term=t=>nfc(t?.ko||t?.term),meaning=t=>nfc(t?.zh||t?.definition);
const strip=x=>nfc(x).replace(/\{\{\d+\|([^{}\n]+)\}\}/gu,'$1');
const terms=x=>nfc(x).split(/[;；、，,/]/u).map(x=>x.trim()).filter(x=>x.length);
const matches=(zh,words)=>words.some(w=>w&&nfc(zh).includes(w));
function endings(lemma,present,past,future){
 const stem=lemma.slice(0,-1),p=present?.slice(0,-1),pa=past?.slice(0,-1);
 const out=new Map(),add=(form,label,code)=>{if(form)out.set(form,{form,label,code});};
 add(present,'現在禮貌式','present-polite');add(past,'過去禮貌式','past-polite');
 if(future){add(future+' 거예요','未來計畫','future-plan');add(future+' 때','～的時候','future-time');add(future+' 예정이에요','預定','future-plan'); add(future+'지','～與否','future-question');}
 const fixed=[['고','連接（-고）'],['다가','過程轉折（-다가）'],['며','並列（-며）'],['기로','決定（-기로）'],['기로 했어요','決定（-기로 하다）'],['기','名詞化（-기）'],['기 전에','～之前'],['지만','轉折（-지만）'],['고 싶어요','想要（-고 싶다）'],['고 싶다고','想要（轉述）'],['고 있었어요','正在（過去）'],['고 있어요','正在'],['다고','間接引述（-다고）']];
 for(const [s,l] of fixed)add(stem+s,l,'connective');
 if(p){add(p+'서','因果／承接（-아/어서）','connective');add(p+'도','讓步（-아/어도）','connective');add(p+'야','必要（-아/어야）','connective');add(p+'야 해요','必須（-아/어야 하다）','connective');add(p+'서','因果／承接（-아/어서）','connective');add(p,'非敬語／連接（-아/어）','connective');}
 if(pa){add(pa+'고','過去連接','past-connective');add(pa+'지만','過去轉折','past-connective');add(pa+'다고','過去轉述','past-connective');}
 if(future){add(future+' 수 있어요','能夠','future-plan');add(future+' 수 없어요','不能','future-plan');}
 const c=stem.codePointAt(stem.length-1),tail=c&&c>=0xac00&&c<=0xd7a3?(c-0xac00)%28:null;
 if(tail!==null){
  const s=tail===8?stem.slice(0,-1)+String.fromCodePoint(c-8):stem;
  // -는 forms are action-verb forms only; actual attested story span is checked.
  add(s+'는','現在修飾（-는）','attributive');add(s+'는지','間接疑問（-는지）','connective');
  add(stem+(tail&&tail!==8?'으려고':'려고'),'意圖（-(으)려고）','connective');
  add(stem+(tail&&tail!==8?'으면':'면'),'條件（-(으)면）','connective');
  add(stem+(tail&&tail!==8?'으면서':'면서'),'同時（-(으)면서）','connective');
 }
 // Do not offer bare stem or standalone dictionary form: cloze must contain an inflection.
 return [...out.values()];
}
function exact(s,f){
 const out=[];for(let i=s.indexOf(f);i>=0;i=s.indexOf(f,i+1)){
  const end=i+f.length;if(/[가-힣\p{L}\p{N}]/u.test(s[i-1]||'')||/[가-힣\p{L}\p{N}]/u.test(s[end]||''))continue;out.push({start:i,end});
 }return out;
}
const entries=rows.map(([base,gloss,present,past,future])=>({base,gloss:gloss.split(';'),forms:endings(base,present,past,future)}));
function targetRows(targets,base){return all(targets).filter(v=>term(v)===base);}
function qForStory(story,targets,snapshot){
 let ps=all(story?.paragraphs),candidates=[],standalone=[];
 // Productive 하다 compounds: exact given target/source base and meaning, no
 // guessed lexical entry; derive the standard suffixes of 하다 only.
 const additions=[];
 for(const v of [...all(targets),...all(snapshot?.vocabulary)]){
  const base=term(v),def=meaning(v);
  if(!/^[가-힣]+(?: [가-힣]+)*하다$/u.test(base)||!def||entries.some(e=>e.base===base)||additions.some(e=>e.base===base))continue;
  const prefix=base.slice(0,-2);
  additions.push({base,gloss:terms(def),forms:endings(base,prefix+'해요',prefix+'했어요',prefix+'할')});
 }
 const expanded=[...entries,...additions];
 for(const [pi,p] of ps.entries()){
  const raw=nfc(p?.kr),plain=p?.plain==null?strip(raw):nfc(p.plain),zh=nfc(p?.zh);
  if(!plain||!zh||raw&&strip(raw)!==plain||/\{\{|\}\}/u.test(plain))continue;
  for(const entry of expanded){
   const tr=targetRows(targets,entry.base),exactTarget=tr.length>0&&tr.every(x=>matches(meaning(x),entry.gloss));
   if(tr.length&&!exactTarget)continue;
   // If not an explicit target, require the exact saved story and the aligned
   // Chinese clause. The caller already checks same-account ownership. No
   // unrelated textbook snapshot is required: the lexical forms are static.
   if(!exactTarget&&!matches(zh,entry.gloss))continue;
   // Exact target marker is produced by the validated story source. For an
   // independently vetted lemma/meaning whose actual inflection is outside
   // this surface list, ask its standard present form (not a fabricated cloze).
   if(exactTarget){
    const present=entry.forms.find(v=>v.code==='present-polite');
    const marked=[...raw.matchAll(/\{\{(\d+)\|([^{}\n]+)\}\}/gu)].find(m=>term(all(targets)[Number(m[1])])===entry.base);
    const bare=exact(plain,entry.base).length===1;
    if(present&&(marked||bare))standalone.push({sentence:plain,zh,prompt:'＿＿',before:'',after:'',base:entry.base,meaning:meaning(tr[0]),tense:'現在禮貌式（基本詞形練習，不是原句填空）',tenseCode:'present-polite',answer:present.form,why:'原故事使用「'+(marked?marked[2]:entry.base)+'」；此題只練習其已核實原形 '+entry.base+' 的現在禮貌式 '+present.form+'。',source:{book:'原故事＋常用韓語詞形',sourceBook:'原故事',paragraph:pi,lesson:null,vocabulary:[]},tenseProof:'STORY_MARKED_TARGET_VETTED_STANDARD_FORM'});
   }
   for(const f of entry.forms){
    const spans=exact(plain,f.form);if(spans.length!==1)continue;
    const [span]=spans;
    // Ignore competing lexical interpretations of the exact same expression.
    if(expanded.some(e=>e.base!==entry.base&&e.forms.some(v=>v.form===f.form)))continue;
    const before=plain.slice(0,span.start),after=plain.slice(span.end);
    if(before+f.form+after!==plain)continue;
    const def=exactTarget?meaning(tr[0]):entry.gloss[0];
    candidates.push({rank:(exactTarget?100:0)+f.form.length+(f.code==='past-polite'||f.code==='present-polite'?15:0)+(f.code==='future-plan'?10:0),q:{sentence:plain,zh,prompt:before+'＿＿'+after,before,after,start:span.start,end:span.end,base:entry.base,meaning:def,tense:f.label,tenseCode:f.code,answer:f.form,why:'依原故事的實際動詞變化「'+entry.base+' → '+f.form+'」訂正，須填入原句形式。',source:{book:'原故事＋常用韓語詞形',sourceBook:'原故事',paragraph:pi,lesson:null,vocabulary:[]},tenseProof:exactTarget?'STORY_TARGET_EXACT_ATTESTED_FORM':'STORY_SENTENCE_EXACT_ATTESTED_FORM_WITH_CHINESE_CONTEXT'}});
   }
  }
 }
 // Prioritize target verbs, then clear inflection rather than arbitrary stem matching.
 candidates.sort((a,b)=>b.rank-a.rank);
 return candidates.find(c=>c.rank>=100)?.q||standalone[0]||candidates[0]?.q||null;
}
root.BanaStoryVerb1242=Object.freeze({qForStory,entries,diagnostic:(targets)=>all(targets).some(t=>/다$/u.test(term(t)))?'STORY_TARGET_VERB_FORM_UNSUPPORTED':'STORY_SENTENCE_VERB_NOT_VERIFIED'});
if(typeof module!=='undefined'&&module.exports)module.exports=root.BanaStoryVerb1242;
})(globalThis);
