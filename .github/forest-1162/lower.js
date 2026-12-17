/* BANA_FOREST_UNIFIED_CHECKLIST: presentation and routing to existing controls only. */
const forestDefaultActions={word:'topik-word',grammar:'grammar',dialogue:'dialogue-note',listen:'listen',read:'read',redo:'redo'};
function forestLockReason(p){
  if(p.carry.length)return '先補完先前的練習，才能開始今天的新內容。';
  if(p.e.localDue||p.e.due||p.e.pending?.length)return '先完成下面的到期複習或錯題，再開始今天的練習。';
  return '先完成前置任務再繼續。';
}
function forestTaskStatus(k,p){
  if(p.state[k]===true) {
    if(k==='listen'&&p.e.listen?.total)return '✓ '+p.e.listen.correct+'/'+p.e.listen.total+' 題';
    if(k==='read'&&p.e.read?.total)return '✓ '+p.e.read.correct+'/'+p.e.read.total+' 題';
    return '✓ 已完成';
  }
  if(!p.e.available?.[k]){
    if(k==='grammar'||k==='dialogue')return '待 P2｜不計';
    if(k==='redo')return '無待重做';
    return '尚未開放';
  }
  if(k==='word')return (p.e.tw.passed||0)+'/30 字';
  if(k==='listen')return '5 題';
  if(k==='read')return '10 題';
  if(k==='grammar')return '今日練習';
  return '待練習';
}
function forestShowDetails(panel,k){
  const drawer=panel.querySelector('.bfs-detail-drawer');
  const row=drawer?.querySelector('[data-course-p1-item="'+k+'"]');
  if(!row)return false;
  drawer.hidden=false;panel.dataset.bfsExpanded=k;
  for(const li of drawer.querySelectorAll('[data-course-p1-item]'))li.hidden=li!==row;
  drawer.querySelector('.bfs-drawer-close')?.focus({preventScroll:true});
  return true;
}
function forestUseCard(panel,k,p){
  const due=panel.querySelector('[data-course-p1-due]');
  const row=panel.querySelector('[data-course-p1-item="'+k+'"]');
  const fallback=k==='redo'?['redo','p3-redo','srs'].map(a=>due?.querySelector('[data-course-p1-action="'+a+'"]:enabled')).find(Boolean):null;
  const action= fallback||row?.querySelector('[data-course-p1-action="'+forestDefaultActions[k]+'"]:enabled');
  if(action){action.click();return;}
  forestShowDetails(panel,k);
}
function forestDecorateDetails(panel,p,list,check){
  panel.classList.add('bfs-unified');
  const drawer=node('section');drawer.className='bfs-detail-drawer';drawer.hidden=true;
  drawer.setAttribute('aria-label','任務資訊');
  const close=node('button','收起');close.className='bfs-drawer-close';close.type='button';
  close.onclick=()=>{const k=panel.dataset.bfsExpanded;drawer.hidden=true;delete panel.dataset.bfsExpanded;panel.querySelector('.bfs-task[data-kind="'+k+'"]')?.focus({preventScroll:true});};
  list.className='bfs-detail-actions';
  for(const li of list.children){
    li.hidden=true;
    if(li.querySelector('button:disabled'))li.prepend(node('p',forestLockReason(p)));
  }
  list.before(drawer);drawer.append(close,list);
  const options=node('div');options.className='bfs-options';
  const more=node('button','其他單字練習');more.type='button';more.onclick=()=>forestShowDetails(panel,'word');
  options.append(more);
  drawer.before(options);
  for(const sec of panel.querySelectorAll(':scope > [data-course-p1-due],:scope > [data-course-p1-carry]')){
    sec.classList.add('bfs-utility');
    const heading=sec.querySelector('h4');if(heading)heading.prepend(forestScenePicture('redo','bfs-utility-friend'));
    for(const s of sec.querySelectorAll('small')){
      if(s.textContent.includes('待 P3'))s.textContent='跨題庫排程待 P3，不計入今日必做。';
    }
  }
  const why=panel.querySelector('[data-course-p1-missing]');
  const wrap=node('section');wrap.className='bfs-check-in';
  const head=node('h4','森林打卡');head.prepend(forestScenePicture('award','bfs-utility-friend'));
  if(check.disabled&&!p.checked)why.prepend(document.createTextNode('尚未開放打卡。'));
  check.before(wrap);wrap.append(head,why,check,panel.lastElementChild);
  const rail=node('div');rail.className='bfs-utility-rail';options.before(rail);
  const due=panel.querySelector('[data-course-p1-due]');
  if(due){
    const details=node('details');details.className='bfs-utility bfs-utility-fold';
    const sum=node('summary');
    const qty=p.e.localDue||0,n=p.e.pending?.length||0;
    sum.append(forestScenePicture('redo','bfs-utility-friend'),node('span','到期複習'),node('small',qty?qty+' 字到期':n?n+' 題待重做':p.e.due?'有待複習':'無待複習'));
    due.classList.remove('bfs-utility');details.append(sum,due);rail.append(details);
  }
  const fold=node('details');fold.className='bfs-check-in bfs-utility-fold';
  const sum=node('summary');
  sum.append(forestScenePicture('award','bfs-utility-friend'),node('span','森林打卡'),node('small',p.checked?'已打卡':check.disabled?'未解鎖':'可打卡'));
  wrap.classList.remove('bfs-check-in');fold.append(sum,wrap);rail.append(fold);
  if(panel.dataset.bfsExpanded&&forestShowDetails(panel,panel.dataset.bfsExpanded)){}
}
