/* BANA_FOREST_SCENE_1161: read-only presentation of the existing course model. */
const forestSceneArt=__FOREST_ART__;
let forestSceneMotion=true;
let forestScenePrior=null;
function forestScenePicture(k,cls){
  const img=node('img');img.src=forestSceneArt[k];img.alt='';img.className=cls;img.draggable=false;return img;
}
function forestSceneDraw(panel,p){
  const old=panel.querySelector(':scope > .bfs-scene');
  if(!p.active||p.review){old?.remove();return;}
  const scene=node('section');scene.className='bfs-scene';scene.dataset.motion=forestSceneMotion?'on':'off';
  scene.setAttribute('aria-label','森林學習任務總覽');
  const day=node('section');day.className='bfs-day';day.append(forestScenePicture('day','bfs-landscape'));
  const title=node('div');title.className='bfs-title';
  const completed=rows.filter(([k])=>p.state[k]===true).length;
  title.append(node('strong','☀ 白天核心 '+completed+'／'+rows.length));
  const toggle=node('button',forestSceneMotion?'動畫：開':'動畫：關');toggle.type='button';
  toggle.setAttribute('aria-label','森林動畫');toggle.setAttribute('aria-pressed',String(forestSceneMotion));
  toggle.addEventListener('click',()=>{
    forestSceneMotion=!forestSceneMotion;
    for(const s of document.querySelectorAll('.bfs-scene')){
      s.dataset.motion=forestSceneMotion?'on':'off';
      const b=s.querySelector('.bfs-title button');b.textContent=forestSceneMotion?'動畫：開':'動畫：關';
      b.setAttribute('aria-pressed',String(forestSceneMotion));
    }
  });
  title.append(toggle);day.append(title);
  const names={word:'單字',grammar:'文法',dialogue:'對話',listen:'聽力',read:'閱讀',redo:'錯題'};
  const trail=node('div');trail.className='bfs-trail';trail.setAttribute('role','img');
  trail.setAttribute('aria-label','森林小路：完成 '+completed+'／'+rows.length+' 項');
  const grid=node('div');grid.className='bfs-grid';
  const key=(owner()||'guest')+'|'+p.day;
  const done=rows.filter(([k])=>p.state[k]===true).map(([k])=>k);
  if(forestScenePrior?.key!==key)forestScenePrior={key,done,bloom:[]};
  else if(String(forestScenePrior.done)!==String(done))forestScenePrior={key,done,bloom:done.filter(k=>!forestScenePrior.done.includes(k))};
  const bloom=forestScenePrior.bloom;
  for(const [k] of rows){
    const isDone=p.state[k]===true;
    const plot=node('span',isDone?'✓':'✿');plot.dataset.done=String(isDone);
    if(bloom.includes(k))plot.classList.add('bfs-bloom');
    trail.append(plot);
    const card=node('button');card.type='button';card.className='bfs-task';card.dataset.kind=k;
    const status=isDone?'✓ 已完成':(!p.e.available?.[k]?({grammar:'待 P2',dialogue:'待 P2',redo:'無待重做'}[k]||'未開放'):'待練習');
    card.setAttribute('aria-label',names[k]+'，'+status);
    const label=node('span');label.append(node('strong',names[k]),node('small',status));
    card.append(label,forestScenePicture(k,'bfs-mascot'));
    card.addEventListener('click',()=>{
      const target=panel.querySelector('[data-course-p1-item="'+k+'"]');
      if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
    });
    grid.append(card);
  }
  day.append(trail,grid);scene.append(day);
  const night=node('section');night.className='bfs-night';night.append(forestScenePicture('night','bfs-landscape'));
  const nt=node('div');nt.className='bfs-night-title';
  nt.append(node('strong','☾ 夜色衝刺'),node('small',p.coreDone?'已開放':'完成核心後開放'));night.append(nt);
  const ng=node('div');ng.className='bfs-sprints';
  for(const [k,label] of [['dictation','聽寫'],['reading','閱讀限時'],['weak','弱點清零']]){
    const b=node('button');b.type='button';
    const proof=p.sprintState?.[k]===true;
    b.append(node('span',label),node('small',proof?'✓ 完成':!p.coreDone?'未解鎖':p.sprintState?.available?.[k]===false?'未開放':'查看任務'));
    b.disabled=!p.coreDone;
    b.addEventListener('click',()=>{
      const target=panel.querySelector('[data-course-p1-sprint]');
      const action=target?.querySelector('[data-course-p1-action="sprint"]');
      if(action){action.focus({preventScroll:true});action.scrollIntoView({block:'center'});}
    });
    ng.append(b);
  }
  night.append(ng);scene.append(night);
  const badge=node('div');badge.className='bfs-award';
  const counted=Boolean(p.checked&&p.coreDone&&p.sprintDone&&courseStamped(load(),p.day));
  badge.dataset.earned=String(counted);
  const message=node('span');
  message.append(node('strong',counted?'✦ 今日完成！':'今日森林徽章'),node('small',counted?'森林徽章已點亮':'完成今日清單後點亮'));
  badge.append(forestScenePicture('award','bfs-medal'),message,node('span','✦ ✿ ✦'));
  scene.append(badge);
  if(old)old.replaceWith(scene);else panel.insertBefore(scene,panel.firstElementChild?.nextSibling||null);
}
