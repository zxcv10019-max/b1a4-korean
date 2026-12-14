from pathlib import Path
import re
import sys
p=Path(sys.argv[1])
here=Path(__file__).parent
html=p.read_text(encoding='utf-8')
start='// BANA_TOPIK_GROUPED_WORDS_START\n'
end='// BANA_TOPIK_GROUPED_WORDS_END\n'
transport_start='// BANA_WEEKLY_DICTATION_TRANSPORT_START\n'
transport_end='// BANA_WEEKLY_DICTATION_TRANSPORT_END\n'
for a,b in [(start,end),(transport_start,transport_end)]:
    html=re.sub(re.escape(a)+r'.*?'+re.escape(b),'',html,flags=re.S)
html=re.sub(r'<(?:style|script) id="bana-weekly-dictation[^"]*">.*?</(?:style|script)>\n?', '', html, flags=re.S)
html=re.sub(r'  // BANA_DAILY_WORD_WEEKLY_START\n.*?  // BANA_DAILY_WORD_WEEKLY_END\n','',html,flags=re.S)
html=re.sub(r"    if \(view === 'study'[^\n]*\) shell.append\(dailyWeeklyButton\(host\)\);\n", '', html)
def splice(marker,insert):
    global html
    assert html.count(marker)==1,marker
    html=html.replace(marker,insert+marker,1)
splice('// BANA_TOPIK_CLEAN_LAYOUT_END\n',start+(here/'topik-dictation-groups.js').read_text(encoding='utf-8').rstrip()+'\n'+end)
splice('// BANA_TOPIK_OFFICIAL_REVIEW_TRANSPORT_END\n',transport_start+(here/'weekly-dictation-transport.js').read_text(encoding='utf-8').rstrip()+'\n'+transport_end)
splice('<script id="bana-topik-script">','<style id="bana-weekly-dictation-style">'+(here/'weekly-dictation.css').read_text(encoding='utf-8')+'</style>\n')
splice("""    if (view === 'study') {
""","""    if (view === 'study' || groupDone(item)) shell.append(dailyWeeklyButton(host));
""")
splice("  const groupWords = (item", """  // BANA_DAILY_WORD_WEEKLY_START
  let dailyCover='';
  function dailyCoverButtons(host){
    const filters=els('div','bwp-cover-actions');
    filters.setAttribute('aria-label','遮住單字欄位');
    for(const [field,label] of [['zh','中文'],['ko','韓文']]){
      const active=dailyCover===field;
      const t=button((active?'顯示':'遮住')+label,()=>{
        dailyCover=active?'':field;draw();
        host.querySelector('[data-bwp-cover="'+field+'"]')?.focus({preventScroll:true});
      },'bwp-review');
      t.dataset.bwpCover=field;t.setAttribute('aria-pressed',String(active));filters.append(t);
    }
    return filters;
  }
  function dailyWeeklyRows(){
    const [data]=model(),cached=poolFor(null),out=[];
    for(const [day,item] of Object.entries(data.days||{})){
      const stamp=Date.parse(day+'T00:00:00Z')/86400000;
      if(!Number.isInteger(stamp)||!item)continue;
      const seen=new Set([...(item.passed||[]),...(item.missed||[])]),weak=new Set(item.missed||[]);
      for(const ko of seen){
        const row=byWord.get(ko)||item.custom?.[ko]||cached.get(ko);
        if(row)out.push({ko:row[0],zh:row[1],day:stamp,weak:weak.has(ko)});
      }
    }
    return out;
  }
  function dailyWeeklyButton(host){
    return button('每日必背週日默寫 · 100 字',()=>window.banaWeeklyDictation?.open('daily',host,dailyWeeklyRows,()=>draw(true)),'bwp-review');
  }
  // BANA_DAILY_WORD_WEEKLY_END
""")
html=html.replace("item.started[item.group] ? '繼續默寫' : '開始默寫'", "item.started[item.group] ? '繼續第 '+(item.group+1)+' 組默寫' : '默寫第 '+(item.group+1)+' 組'",1)
if 'row.dataset.bwpMasked=dailyCover;' not in html:
    old="        row.append(korean, heart, els('span', 'bwp-meaning', zh));"
    assert html.count(old)==1
    html=html.replace(old,'''        row.dataset.bwpMasked=dailyCover;
        if(dailyCover!=='ko')row.append(korean,heart);
        if(dailyCover!=='zh')row.append(els('span','bwp-meaning',zh));''',1)
    html=html.replace("      shell.append(introduction);","      shell.append(introduction,dailyCoverButtons(host));",1)

old_example="        if (example) li.append(kr);"
old_translation="        if (translation) li.append(els('p', 'bwp-example bwp-translation', translation));"
if old_example in html: html=html.replace(old_example,"        if (example && dailyCover!=='ko')li.append(kr);",1)
if old_translation in html: html=html.replace(old_translation,"        if (translation && dailyCover!=='zh')li.append(els('p', 'bwp-example bwp-translation', translation));",1)

splice('</body>','<script id="bana-weekly-dictation-script">'+(here/'weekly-dictation.js').read_text(encoding='utf-8')+'</script>\n')
p.write_text(html,encoding='utf-8')
