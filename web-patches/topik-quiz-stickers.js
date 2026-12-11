// Only the two ordinary vocabulary answer screens; leave mini study and test logic alone.
const tpStickersPreviousDraw=muse17DrawVocab;
muse17DrawVocab=function(){
  const result=tpStickersPreviousDraw.apply(this,arguments);
  const d=muse17Store.wordDays?.[muse17WordDay], body=el('tpBody');
  if(!body||!d?.quiz||body.querySelector('.tp-fox-notebook,.tp-sticker-quiz-cover')||
     document.documentElement.classList.contains('bana-mini-study'))return result;
  const modes=body.querySelector(':scope > .tp17-word-modes');
  const card=body.querySelector(':scope > .tp17-box'), title=body.querySelector(':scope > h3');
  const back=body.querySelector(':scope > [data-tp="home"]');
  if(!modes||!card||!title||!back)return result;
  const dict=muse17WordState(d)==='dictation';
  const progress=muse17ModeProgress(d,tdWords(d));
  const cover=document.createElement('header');
  cover.className='tp-sticker-quiz-cover';
  cover.dataset.stickerQuiz=dict?'dictation':'recognition';
  cover.innerHTML='<div class="tp-sticker-quiz-intro"><span class="tp-sticker-quiz-label">'+tpFoxStrawberry+
    (dict?' 小狐狸的默寫貼紙':' 小狐狸的認讀貼紙')+'</span>'+
    '<div class="tp-sticker-quiz-counts"><span>認讀 '+progress.recognition+'/'+progress.total+
    '</span><span>默寫 '+progress.dictation+'/'+progress.total+'</span></div></div>'+
    '<span class="tp-sticker-quiz-mascot" aria-hidden="true"></span>';
  title.textContent=dict?'看中文，寫韓文':'看韓文，選意思';
  cover.querySelector('.tp-sticker-quiz-label').after(title);
  back.after(cover);
  modes.classList.add('tp-sticker-quiz-modes');
  body.querySelector(':scope > .tp17-sub')?.remove();
  card.classList.add('tp-sticker-quiz-card');
  // Recognize a quiz option only by its own button action; no change to titles or answers.
  card.querySelectorAll('[data-tp="muse17-vocab-answer"]').forEach((button,i)=>{
    const tag=document.createElement('i');
    tag.className='tp-sticker-answer-tag';tag.dataset.letter=['A','B','C','D'][i]||'·';
    tag.setAttribute('aria-hidden','true');button.prepend(tag);
  });
  card.querySelector(':scope > p:not([role])')?.classList.add('tp-sticker-card-progress');
  back.classList.add('tp-sticker-quiz-back');
  body.querySelector(':scope > .tp-actions')?.classList.add('tp-sticker-quiz-footer');
  return result;
};
