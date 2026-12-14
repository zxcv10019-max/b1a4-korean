from pathlib import Path
import json
import re
import sys

p=Path(sys.argv[1])
root=Path(__file__).parent
src=p.read_text(encoding='utf-8')
a='// BANA_TOPIK_STATION_TEN_START\n'
b='// BANA_TOPIK_STATION_TEN_END\n'
src=re.sub(re.escape(a)+r'.*?'+re.escape(b),'',src,flags=re.S)
style='<style id="bana-topik-station-ten-style">'
src=re.sub(re.escape(style)+r'.*?</style>\n?','',src,flags=re.S)
rows=[]
for line in (root/'topik-station-reading-ten.tsv').read_text(encoding='utf-8').splitlines():
    if not line.strip():continue
    kind,prompt,stimulus,choices,answer,zh,task,passage,evidence,reason,options,why,vocab=line.split('\t')
    choices,options,why=choices.split('|'),options.split('|'),why.split('|')
    stimulus=stimulus.replace('\\n','\n')
    passage=passage.replace('\\n','\n')
    assert 0<=int(answer)<4
    assert len(set(choices))==len(set(options))==len(why)==4 and len(choices)==len(options)==4
    assert evidence in stimulus or evidence in prompt,(kind,evidence)
    assert all([prompt,stimulus,zh,task,passage,evidence,reason,*choices,*options,*why])
    vocab=[pair.split('=',1) for pair in vocab.split('；')]
    assert len(vocab)>=3 and all(len(pair)==2 and all(pair) for pair in vocab)
    item=dict(q=dict(id=f'readStation{len(rows)+1:02d}',section='read',kind=kind,
          stimulus=stimulus,prompt=prompt,options=choices,answer=int(answer),explanation=reason),
          guide=dict(prompt=zh,task=task,passage=passage,evidence=evidence,reason=reason,options=options,optionReasons=why,vocab=vocab))
    rows.append(item)
assert len(rows)==10
assert [item['q']['kind'] for item in rows]==['topic','blank','notice_match','notice_mismatch','detail_mismatch','order','insert','main','passage_blank','passage_detail']
assert len({item['q']['answer'] for item in rows})==4
assert rows[-1]['q']['stimulus']==rows[-2]['q']['stimulus']
for item in rows:
    assert 'official' not in item['q']['id']
bank=json.dumps(rows,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
js="""// BANA_TOPIK_STATION_TEN_V1
const tpStationReadingBankV2=__BANK__;
const tpStationReadingRowsV2=new Map(tpStationReadingBankV2.map(({q})=>[q.id,q]));
for(const {q,guide} of tpStationReadingBankV2)tpReviewGuide[q.id]=guide;
const tpReadTenExistingQuestion=question;
question=function(id){return tpStationReadingRowsV2.get(id)||tpReadTenExistingQuestion(id);};
const tpReadTenExistingPractice=muse17Practice;
muse17Practice=function(section){
  if(section!=='read'||state.attempt)return tpReadTenExistingPractice.apply(this,arguments);
  start('muse17-read',tpStationReadingBankV2.map(({q})=>q.id));
};
const tpReadTenExam=drawExam;
drawExam=function(){
  const result=tpReadTenExam.apply(this,arguments);
  const q=question(state.attempt?.ids[state.attempt?.pos]);
  if(state.attempt?.mode==='muse17-read'&&tpStationReadingRowsV2.has(q?.id)){
    const section=el('tpBody')?.querySelector('.tp-question');
    if(section)section.dataset.stationReadingTen='1';
  }
  return result;
};
const tpReadTenDaily=muse17DrawDaily;
muse17DrawDaily=function(){
  const result=tpReadTenDaily.apply(this,arguments);
  if(!state.attempt&&!tpStationReadLatest()){
    const entry=el('tp17Daily')?.querySelector('[data-forest-subject="read"] [data-tp="muse17-read"]');
    if(entry)entry.textContent='站內閱讀 · 10 題';
  }
  return result;
};
""".replace('__BANK__',bank)
anchor='// BANA_TOPIK_READING_REVIEW_ENTRY_END\n'
assert src.count(anchor)==1
src=src.replace(anchor,anchor+a+js+b,1)
def add_review_text(old,new):
    global src
    if src.count(new)==1:return
    assert src.count(old)==1,old
    src=src.replace(old,new,1)
add_review_text("""      '</span><span>'+e(meaning)+(j===q.answer?' · 正解':j===choice?' · 你選的':'')+'</span></li>').join('');""","""      '</span><span>'+e(meaning)+(j===q.answer?' · 正解':j===choice?' · 你選的':'')+
      (d.optionReasons?.[j]?'<small class="tp-station-option-why">'+e(d.optionReasons[j])+'</small>':'')+'</span></li>').join('');""")
anchor='</body>'
assert src.count(anchor)==1
src=src.replace(anchor,style+"""
#tpMask [data-station-reading-ten] .tp-stimulus,#tpMask [data-review-guide^="readStation"] .tp-guide-translation{white-space:pre-line;overflow-wrap:anywhere}
#tpMask .tp-station-option-why{display:block;margin-top:3px;color:inherit;opacity:.85}
</style>
"""+anchor,1)
p.write_text(src,encoding='utf-8')
