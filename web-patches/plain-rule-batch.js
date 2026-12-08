(function(){'use strict';
const ko=/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u,zh=/[\u3400-\u9fff]/u;
function parse(raw){const text=String(raw??'').replace(/\r\n?|\r/g,'\n');if(!text.trim())return[];try{return banaForestNotes.parseBatch(text)}catch(first){if(/^\s*(?:韓文|韩文|한국어|中文|中文翻譯|中文翻译)\s*[:：]/mu.test(text))throw first;const rows=[];text.split('\n').forEach((value,index)=>{const line=value.trim();if(!line)return;if(zh.test(line)&&!ko.test(line)&&!/[\t|｜]/.test(line)){const previous=rows.at(-1);if(!previous||previous.zh)throw Error('第 '+(index+1)+' 行請和韓文配對；多行同一組可使用「韓文：」「中文：」。');previous.zh=line;return}try{rows.push(...banaForestNotes.parseBatch(line))}catch(error){throw Error('第 '+(index+1)+' 行無法辨識，請填「韓文 | 中文」。')}});return rows}}
window.banaPlainRuleBatch={parse};
})();