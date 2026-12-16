/* P0 read-only client adapter. The original backup and sync schema remain intact. */
(function(){
  'use strict';
  const api=window.BanaCourseP0Core;
  const override=__BANA_COURSE_P0_MAP__;
  const get=()=>api.build({groups,subfolders,categories,folders,grammarPoints,dialogues,sentenceEntries},override,parseCards);
  window.banaCourseP0=Object.freeze({snapshot:get,courseLabel:api.sourceLabel});
  const node=(tag,cls,t)=>{
    const el=document.createElement(tag);if(cls)el.className=cls;if(t!==undefined)el.textContent=t;return el;
  };
  const addLabel=(card,meta)=>{
    if(!meta||card.querySelector('.bcp0-source'))return;
    const title=card.querySelector('.bgn-card-top,h3,.folder-title');
    (title||card).append(node('span','bcp0-source',api.sourceLabel(meta)));
  };
  const previousGrammar=renderGrammarList, previousDialogue=renderDialogueList;
  const previousCard=makeDialogueCardHtml;
  makeDialogueCardHtml=function(d){const html=previousCard.apply(this,arguments);return typeof html==="string"?html.replace(/<([a-z]+)(?=\s|>)/i,(all)=>all+' data-course-p0-dialogue="'+esc(d.id)+'"'):html;};
  let opened=new Set();
  renderGrammarList=function(){
    const result=previousGrammar.apply(this,arguments),grid=document.getElementById('grammarCardGrid');
    if(!grid)return result;
    const index=get(),rows=new Map(index.grammar.map(r=>[r.id,r]));
    const cards=[...grid.querySelectorAll('.bgn-card[data-id]')];
    const visible=new Map(cards.map(c=>[c.dataset.id,c]));
    for(const card of cards)addLabel(card,rows.get(card.dataset.id));
    for(const family of index.grammarGroups){
      const group=family.sourceIds.map(id=>visible.get(id)).filter(Boolean);
      if(group.length<2)continue;
      const wrap=node('details','bcp0-family');wrap.dataset.courseP0Group=family.id;
      wrap.open=opened.has(family.id);
      const head=node('summary','bcp0-family-title');
      head.append(node('b','',family.title),node('small','','保留 '+group.length+' 筆原始筆記'));
      const badges=node('div','bcp0-badges');
      const seen=new Set();
      for(const id of family.sourceIds.filter(id=>visible.has(id))){
        const label=api.sourceLabel(rows.get(id));if(seen.has(label))continue;seen.add(label);
        badges.append(node('span','bcp0-source',label));
      }
      head.append(badges);wrap.append(head);
      const sources=node('div','bcp0-family-sources');wrap.append(sources);
      group[0].before(wrap);for(const card of group)sources.append(card);
      wrap.addEventListener('toggle',()=>{if(wrap.open)opened.add(family.id);else opened.delete(family.id);});
    }
    if(cards.length){
      const check=node('p','bcp0-inventory','資料核對：'+index.inventory.grammarRecords+' 筆原始文法，合併顯示 '+index.inventory.grammarGroups+' 個文法點。');
      const audit=node('details','bcp0-family bcp0-inventory'),summary=node('summary','','P0 資料核對（唯讀）');
      const counts=index.inventory;
      audit.append(summary,check,node('p','','題庫 '+counts.banks+'・單字 '+counts.words+'・對話 '+counts.dialogues+'・用語 '+counts.expressions),
        node('p','','原始筆記、學習紀錄和收藏未修改。每日任務與同步規則不變。'));
      grid.prepend(audit);
    }
    return result;
  };
  renderDialogueList=function(){
    const result=previousDialogue.apply(this,arguments),grid=document.getElementById('dialogueGrid');
    if(!grid)return result;
    const rows=new Map(get().dialogue.map(r=>[r.id,r]));
    for(const card of grid.querySelectorAll('[data-course-p0-dialogue]'))addLabel(card,rows.get(card.dataset.courseP0Dialogue));
    // Legacy non-folder dialogue cards use a separate markup and remain fully functional.
    return result;
  };
  if(document.getElementById('grammar')?.classList.contains('active'))renderGrammarList();
})();
