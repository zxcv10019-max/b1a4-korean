from pathlib import Path
import sys

p=Path(sys.argv[1]);s=p.read_text()
marker="// BANA_TOPIK_COURSE_MOBILE_KEYBOARD_V1"
if marker in s: sys.exit(0)
start=s.index("function drawStudy(){")
end=s.index("function courseAction(",start)
old=s[start:end]
prefix=r'''// BANA_TOPIK_COURSE_MOBILE_KEYBOARD_V1
const tpCourseTouch=()=>Boolean(window.BanaAndroid)||matchMedia('(pointer: coarse) and (max-width: 820px)').matches;
function tpCourseKeepVisible(){
  const input=el('tpCourseAnswer'), panel=el('tpMask')?.querySelector('.tp-dialog');
  if(!input||!panel||!tpCourseTouch()||document.activeElement!==input)return;
  const row=input.closest('#tpCourseTouchRow');
  if(!row)return;
  const viewport=window.visualViewport, limits=panel.getBoundingClientRect(),box=row.getBoundingClientRect();
  const bottom=Math.min(limits.bottom,(viewport?.offsetTop||0)+(viewport?.height||innerHeight))-9;
  const top=Math.max(limits.top,viewport?.offsetTop||0)+9;
  if(box.bottom>bottom)panel.scrollTop+=box.bottom-bottom;
  else if(box.top<top)panel.scrollTop+=box.top-top;
}
function tpCourseMobileMarkup(body,html,feedback){
  if(!tpCourseTouch()){body.innerHTML=html;return;}
  const draft=document.createElement('div');draft.innerHTML=html;
  const form=draft.querySelector('#tpCourseForm'),input=form.querySelector('#tpCourseAnswer'), button=form.querySelector('button[type="submit"]');
  const row=document.createElement('div');row.id='tpCourseTouchRow';
  form.querySelector('label').after(row);row.append(input,button);input.readOnly=false;
  form.closest('article').classList.add('tp-course-keyboard');
  let active=body.querySelector('#tpCourseAnswer'), clickedInput=document.activeElement===active;
  if(!active||!active.closest('#tpCourseTouchRow')){
    body.replaceChildren(...draft.childNodes);
    active=el('tpCourseAnswer');
  }else{
    // Only replace surrounding content. Detaching the active input closes the mobile IME.
    const liveForm=active.closest('form'),liveCard=liveForm.closest('article'),nextCard=form.closest('article');
    const swap=(container,keep,template,nextKeep)=>{
      const before=[],after=[];
      let passed=false;
      for(const node of template.childNodes){if(node===nextKeep){passed=true;continue;}(passed?after:before).push(node);}
      for(const node of [...container.childNodes])if(node!==keep)node.remove();
      keep.before(...before);keep.after(...after);
    };
    swap(body,liveCard,draft,nextCard);
    swap(liveCard,liveForm,nextCard,form);
    const liveRow=active.closest('#tpCourseTouchRow');
    swap(liveForm,liveRow,form,row);
    swap(liveRow,active,row,input);
    active.lang=input.lang;active.value=input.value;
    if(clickedInput&&!feedback)active.setSelectionRange(active.value.length,active.value.length);
  }
  const target=active.closest('form');
  active.dataset.feedback=feedback?'1':'0';
  active.onbeforeinput=ev=>{if(active.dataset.feedback==='1')ev.preventDefault();};
  active.onkeydown=ev=>{if(ev.key==='Enter'&&(ev.isComposing||ev.keyCode===229))ev.preventDefault();};
  target.querySelector('button[type="submit"]').onpointerdown=ev=>{ev.preventDefault();};
  body.querySelector('[data-tp="course-accept"]')?.addEventListener('pointerdown',ev=>ev.preventDefault());
  if(document.activeElement!==active)active.focus({preventScroll:true});
  requestAnimationFrame(tpCourseKeepVisible);
}
window.visualViewport?.addEventListener('resize',tpCourseKeepVisible);
window.visualViewport?.addEventListener('scroll',tpCourseKeepVisible);
'''
new=old.replace(" body.innerHTML=courseTop('需通過兩個方向各30題；答錯會留下來重練。')"," const quizMarkup=courseTop('需通過兩個方向各30題；答錯會留下來重練。')")
a=" body.querySelector('form').onsubmit"
assert new.count(a)==1 and new!=old
new=new.replace(a," tpCourseMobileMarkup(body,quizMarkup,f);"+chr(10)+a)
new=new.replace("};el('tpCourseAnswer')?.focus()","};if(!tpCourseTouch())el('tpCourseAnswer')?.focus()")
s=s[:start]+prefix+new+s[end:]
style=r'''<style id="bana-topik-course-mobile-keyboard">
#tpMask .tp-course-keyboard{padding:12px;}
#tpMask .tp-course-keyboard h3{margin:4px 0;}
#tpMask .tp-course-keyboard .tp-course-prompt{font-size:clamp(20px,6vw,27px);margin:8px 0 12px;padding:9px;min-height:0;}
#tpMask .tp-course-keyboard #tpCourseForm{margin:3px 0;display:block;}
#tpMask #tpCourseTouchRow{display:grid;grid-template-columns:minmax(0,1fr) max-content;gap:8px;align-items:center;margin:5px 0;scroll-margin:9px;}
#tpMask #tpCourseTouchRow input{min-width:0;width:100%;margin:0;font-size:16px;min-height:44px;padding:8px;}
#tpMask #tpCourseTouchRow button{width:auto;margin:0;min-height:44px;padding:8px 12px;white-space:nowrap;}
#tpMask .tp-course-keyboard #tpCourseForm .tp-note{margin:5px 0;font-size:12px;}
</style>'''
first=s.index('<script id="bana-topik-script">')
s=s[:first]+style+s[first:]
s=s.replace('<summary>原有 30 字課程與文法</summary>',
    '<summary>備用｜原有 30 字課程與文法</summary><p class="tp-note">可選練習，不計入每日任務或晚間解鎖；既有進度會保留。</p>',1)
p.write_text(s)
