from pathlib import Path
import json,sys
data=json.loads(Path(__file__).with_name('monday.json').read_text())
helper='// BANA_JAN04_AUTHORED_CONTEXT_1251 — exact date, track and source pairs; original narratives, no substitute templates.\nconst jan04Contexts1251='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n'+r'''
function jan04Story1251(batch,targets,phase,previous){
 if(batch.first!==Date.UTC(2027,0,4)/86400000||targets.length!==6||!['daily','topik'].includes(batch.source)||!['D1','D2','D3','D7'].includes(phase))return null;
 const norm=x=>String(x||'').normalize('NFC').trim();
 const row=jan04Contexts1251.find(r=>r.track===batch.source&&r.words.every(([ko,zh])=>targets.some(w=>norm(w.term)===ko&&norm(w.definition)===zh)));
 if(!row)return null;
 const map=row.words.map(([ko,zh])=>targets.findIndex(w=>norm(w.term)===ko&&norm(w.definition)===zh));
 const idx=phase==='D2'?1:phase==='D7'?2:0,scene=row.scenes[idx];
 const paras=scene.lines.map(([kr,zh])=>({kr:kr.replace(/@(\d+)(?::([^@]+))?@/gu,(_,n,form)=>'{{'+map[+n]+'|'+(form||row.words[+n][0])+'}}'),zh}));
 const questions=[];
 if(phase!=='D3'){
  const qq=[scene.quick,...(phase==='D1'?row.questions:[])];
  for(const [prompt,...choices] of qq)questions.push({kind:'comprehension',prompt,choices,answer:0,explanation:scene.lines.map(x=>x[1]).join(' ').slice(0,230)});
 }
 for(const [i,w] of targets.entries()){
  const j=map.indexOf(i),p=paras.find(p=>p.kr.includes('{{'+i+'|'));
  if(!p)throw Error('jan04 target missing '+w.term);
  const re=new RegExp('\\{\\{'+i+'\\|([^}]+)\\}','u'),form=p.kr.match(re)[1];
  const plain=p.kr.replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1'),answer=(row.meanings[j]&&typeof row.meanings[j]==='object'?row.meanings[j][idx]:row.meanings[j])||w.definition;
  if(phase==='D3'){
    const prompt=p.kr.replace(re,'___').replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1')+'（'+answer+'）';
    questions.push({kind:'blank',id:i,prompt,choices:[form,...row.blanks[j]],answer:0,explanation:w.term+'＝'+answer});
  }else questions.push({kind:'context',id:i,prompt:plain+'「'+form+'」在這句的意思是什麼？',choices:[answer,...row.options[j]],answer:0,explanation:w.term+'＝'+answer});
 }
 return G.shuffleChoices(G.validate({title:'生活故事・'+row.title+'・'+scene.title,scene:scene.title,paragraphs:paras,questions},{targets,phase,previous}));
}
'''
def patch(s):
 a='function jan1Story1247(batch,targets,phase,previous){';assert s.count(a)==1
 s=s.replace(a,helper+'\n'+a)
 a='if(!story)story=jan1Story1247(batch,targets,phase,previous);';assert s.count(a)==1
 s=s.replace(a,a+'\n    if(!story)story=jan04Story1251(batch,targets,phase,previous);')
 # Weekends are recognition only; do not render or open a new review story.
 a="if(p<0){v.wrap.append(node('p','這回認讀已完成。'),story);return;}";assert s.count(a)==1
 s=s.replace(a,"if(p<0){v.wrap.append(node('p','這回認讀已完成。'));if(!S.vocabularyWeekend(v.d))v.wrap.append(story);return;}")
 a="   v.wrap.append(story);";assert s.count(a)==1;s=s.replace(a,"   if(!S.vocabularyWeekend(v.d))v.wrap.append(story);")
 a="if(!root.Bana2027Season.current(d)||!groups.length||!['daily','topik'].includes(source))return;";assert s.count(a)==1
 s=s.replace(a,"if(!root.Bana2027Season.current(d)||root.Bana2027Season.vocabularyWeekend(d)||!groups.length||!['daily','topik'].includes(source))return;")
 # Empty weekend calendar dates do not show a misleading story button.
 a="b.onclick=()=>{if(valid())window.BanaIntegratedStories?.calendarOpen?.(track,b,date);};actions.append(b);";assert s.count(a)==1
 s=s.replace(a,"b.onclick=()=>{if(valid())window.BanaIntegratedStories?.calendarOpen?.(track,b,date);};if(!weekend||count?.saved)actions.append(b);")
 # First Saturday's special new-word session still links directly to original practice.
 a="if(review?.tracks[idx]?.review>0){const x=review.tracks[idx]";assert s.count(a)==1
 s=s.replace(a,"if(weekend&&window.Bana2027UI.stats(track,date).new>0){const w=node('button',label+'・單字練習');w.type='button';w.onclick=()=>{if(!valid())return;if(track==='daily')window.banaDailyWords?.courseP1Open?.(window.Bana2027Season.iso(date),{studyOnly:true});else window.banaCourseP1Topik?.wordOpen?.(date);};actions.append(w);}\n   "+a)
 return s
for p in sys.argv[1:]:
 p=Path(p);p.write_text(patch(p.read_text()))
