(() => {
  'use strict';
  const words = __BANA_WORD_POCKET_DATA__;
  const byWord = new Map(words.map(row => [row[0], row]));
  const key = 'bana_daily_word_pocket_v1';
  const limit = 30, batchSize = 10, maxRedo = 5;
  const pageId = 'banaDailyWordsPage';
  const $ = id => document.getElementById(id);
  const date = (offset = 0) => new Date(Date.now() + (8 + offset * 24) * 3600000).toISOString().slice(0, 10);
  const normalize = word => String(word).normalize('NFC').trim().replace(/\s+/g, ' ');
  const els = (tag, cls, value) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value != null) el.textContent = value;
    return el;
  };
  const button = (value, fn, cls = '') => {
    const el = els('button', cls, value);
    el.type = 'button';
    el.addEventListener('click', fn);
    return el;
  };
  let origin = 'home', activeDate = '', feedback = null, view = '', memory = null, savedLocally = true;
  function load() {
    try {
      if (!savedLocally && memory) return memory;
      const data = JSON.parse(localStorage.getItem(key) || 'null');
      if (data && typeof data.days === 'object' && data.days !== null) return data;
    } catch {}
    return memory || { days: {}, cursor: 0 };
  }
  function save(data) {
    memory = data;
    try {
      localStorage.setItem(key, JSON.stringify(data));
      savedLocally = true;
    } catch { savedLocally = false; }
  }
  function poolFor(previous) {
    const pool = new Map(byWord), textbook = new Map(), everyday = new Map();
    // Use the existing Korean textbook first; unrelated and TOPIK banks stay out.
    const banks = typeof folders === 'undefined' ? [] : folders;
    for (const bank of banks) {
      const name = [...(window.banaTidyPicker?.pathFor?.(bank) || []), bank.name].join(' › ');
      if (/TOPIK|토픽|檢定|模考|備考/i.test(name) || !/大家的韓國語|日常|生活|聊天|泡泡|會話/.test(name)) continue;
      for (const { term, definition } of parseCards(bank.content)) {
        const word = normalize(term);
        if (!/^[가-힣]+(?: [가-힣]+){0,3}$/.test(word) || word.length > 24 ||
            !/[\u3400-\u9fff]/u.test(definition) || definition.length > 100) continue;
        const meta = bank.cardMeta?.[term], example = Array.isArray(meta?.examples) ? meta.examples[0] : null;
        const kr = String(meta?.example || example?.kr || example?.example || '').slice(0, 220);
        const zh = String(meta?.exampleZh || example?.zh || example?.exampleZh || '').slice(0, 220);
        const card = [word, definition, kr, zh];
        const source = /大家的韓國語/.test(name) ? textbook : /聊天|泡泡/.test(name) ? null : everyday;
        if (source && !source.has(word)) source.set(word, card);
        if (!pool.has(word)) pool.set(word, card);
      }
    }
    const lastWords = previous?.custom || {};
    for (const word of previous?.missed || []) if (!pool.has(word) && lastWords[word]) pool.set(word, lastWords[word]);
    pool.textbook = textbook;
    pool.everyday = everyday;
    return pool;
  }
  function model(make = false) {
    const data = load(), day = date();
    if (make && !data.days[day]) {
      const previous = data.days[date(-1)], pool = poolFor(previous);
      const separate = new Set(bubblePick(day));
      const allowed = word => !separate.has(word);
      const ordered = [...new Set([...pool.textbook.keys(), ...pool.everyday.keys(), ...byWord.keys()])].filter(allowed);
      const redo = Array.isArray(previous?.missed) ? [...new Set(previous.missed)].filter(w => pool.has(w)).slice(0, maxRedo) : [];
      const ids = [...redo], custom = {};
      let seen = new Set((data.seen || []).filter(word => pool.has(word)));
      const add = word => {
        if (ids.length < limit && !ids.includes(word)) { ids.push(word); seen.add(word); }
      };
      const own = [...pool.textbook.keys()].filter(allowed);
      for (const word of own) if (!seen.has(word)) add(word);
      if (own.length >= limit) {
        const yesterday = new Set(previous?.ids || []);
        for (const word of own) if (!yesterday.has(word)) add(word);
        for (const word of own) add(word);
      }
      for (const word of ordered) if (!seen.has(word)) add(word);
      if (ids.length < limit) {
        // Start a new round only after assigning the last unseen words.
        // Prefer not to repeat yesterday other than intentional missed cards.
        seen = new Set(ids);
        const yesterday = new Set(previous?.ids || []);
        for (const word of ordered) if (!yesterday.has(word)) add(word);
        for (const word of ordered) add(word);
      }
      for (const word of ids) {
        const personal = pool.textbook.get(word) || pool.everyday.get(word);
        if (personal || !byWord.has(word)) custom[word] = personal || pool.get(word);
      }
      data.seen = [...seen];
      data.days[day] = { ids, redo, queues: [[], [], []], passed: [], missed: [], started: [false, false, false], group: 0, custom };
      // Older scores need only IDs and statuses, not a second copy of the bank.
      for (const oldDay of Object.keys(data.days)) if (oldDay < date(-1)) delete data.days[oldDay].custom;
      save(data);
    }
    return [data, data.days[day]];
  }
  const groupWords = (item, group = item.group) => item.ids.slice(group * batchSize, (group + 1) * batchSize);
  const groupPassed = (item, group = item.group) => groupWords(item, group).filter(word => item.passed.includes(word)).length;
  const groupDone = item => groupPassed(item) === batchSize;
  const details = (item, word) => byWord.get(word) || item.custom[word];
  function shuffled(list) {
    const order = [...list];
    for (let pos = order.length - 1; pos > 0; pos--) {
      const target = Math.floor(Math.random() * (pos + 1));
      [order[pos], order[target]] = [order[target], order[pos]];
    }
    if (order.length > 1 && order.every((word, i) => word === list[i])) order.push(order.shift());
    return order;
  }
  function isComplete(item) {
    return !!item && item.ids.every(id => item.passed.includes(id));
  }
  function focus(el) {
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
  function art() {
    const image = els('img', 'bwp-art');
    image.alt = '';
    const src = document.querySelector('#banaTopikBottomNav img')?.src;
    if (src) image.src = src;
    return image;
  }
  function progress(passed) {
    const bubblePassed = dailyBubblePassed();
    const total = limit + bubbleSize;
    const allWords = passed === limit && bubblePassed === bubbleSize;
    const pending = bwpRequiredTasks().pending;
    const complete = allWords && !pending;
    const s = els('span', 'bwp-tag', `已背會 ${passed + bubblePassed}/${total}${pending ? '・有必做測驗' : complete ? '・今日完成 ✓' : ''}`);
    s.dataset.finished = String(complete);
    return s;
  }
  function summary() {
    const [, item] = model();
    const passed = item?.passed.length || 0;
    for (const [where, host] of [
      ['home', document.querySelector('#banaTopikToday > ul')],
      ['practiceHub', $('practiceHub')],
    ]) {
      if (!host) continue;
      let card = host.querySelector('.bwp-entry');
      if (!card) {
        const home = where === 'home';
        card = button('', () => open(where), home ? 'bwp-entry bwp-plan-entry btp-task' : 'bwp-entry');
        card.dataset.bwpEntry = where;
        if (home) {
          const slot = els('li', 'bwp-plan-slot');
          card.append(els('b', '', '每日必背'), progress(0));
          slot.append(card);
          host.append(slot);
        } else {
          const text = els('span', 'bwp-entry-copy');
          text.append(els('strong', '', '每日必背'), els('small', '', '原題庫 30 字＋泡泡 10 字，和 TOPIK 分開'));
          card.append(art(), text, progress(0), els('span', 'bwp-arrow', '›'));
          const anchor = host.querySelector(':scope > .bp-heading');
          if (anchor) anchor.after(card);
          else host.prepend(card);
        }
      }
      const label = card.querySelector('.bwp-tag');
      const next = progress(passed);
      if (label.textContent !== next.textContent) label.replaceWith(next);
    }
  }
  function open(where) {
    origin = where;
    const [, item] = model(true);
    view = item.started[item.group] ? 'quiz' : 'study';
    feedback = null;
    activeDate = date();
    goPage(pageId);
    draw(true);
  }
  function restore() {
    const [, item] = model(true);
    if (date() !== activeDate) {
      activeDate = date();
      feedback = null;
      view = item.started[item.group] ? 'quiz' : 'study';
    }
    return item;
  }
  function selectGroup(group) {
    const old = restore();
    if (old.group === group) return;
    const [data, item] = model();
    item.group = group;
    save(data);
    feedback = null;
    view = item.started[group] ? 'quiz' : 'study';
    draw(true);
  }
  function sound(word, control, status) {
    if (window.banaTopikPlayer?.play) window.banaTopikPlayer.play(word, control, { status });
    else if (typeof speakKorean === 'function') speakKorean(word);
  }
  function draw(moveFocus = false) {
    const host = $(pageId);
    if (!host || !host.classList.contains('active')) return;
    const item = restore(), done = isComplete(item);
    const shell = els('article', 'bwp-shell');
    const head = els('header', 'bwp-head');
    const heading = els('h1', '', '小狐狸的每日必背');
    heading.id = 'bwpTitle';
    const back = button('‹ 返回', () => goPage(origin), 'bwp-back');
    const copy = els('div', 'bwp-head-copy');
    copy.append(els('small', '', '日常韓文手帳 · 不算入 TOPIK'), heading);
    head.append(back, copy, progress(item.passed.length));
    shell.append(head);
    const tabs = els('nav', 'bwp-tabs');
    tabs.setAttribute('aria-label', '單字組別');
    for (let group = 0; group < 3; group++) {
      const tab = button('', () => selectGroup(group), 'bwp-tab');
      tab.dataset.group = String(group);
      tab.setAttribute('aria-pressed', String(group === item.group));
      tab.append(els('b', '', '第 ' + (group + 1) + ' 組'),
        els('small', '', groupPassed(item, group) + '/' + batchSize));
      tabs.append(tab);
    }
    shell.append(tabs);
    if (view === 'study') {
      const introduction = els('div', 'bwp-intro');
      const wordsIntro = els('div');
      wordsIntro.append(els('h2', '', '第 ' + (item.group + 1) + ' 組・10 個字'), els('p', '', '先讀例句，等一下看中文默寫韓文。'));
      introduction.append(art(), wordsIntro);
      shell.append(introduction);
      const list = els('ol', 'bwp-list');
      const audioStatus = els('span', 'bwp-audio-status');
      audioStatus.setAttribute('role', 'status');
      for (const word of groupWords(item)) {
        const [ko, zh, example, translation] = details(item, word);
        const li = els('li', 'bwp-word');
        const row = els('div', 'bwp-word-line');
        const korean = els('strong', '', ko);
        korean.lang = 'ko';
        const heart = button('♡', e => sound(ko, e.currentTarget, audioStatus), 'bwp-heart');
        heart.setAttribute('aria-label', '播放 ' + ko);
        row.append(korean, heart, els('span', 'bwp-meaning', zh));
        if (item.redo.includes(word)) row.append(els('span', 'bwp-redo', '再遇一次'));
        const kr = els('p', 'bwp-example', example);
        kr.lang = 'ko';
        li.append(row);
        if (example) li.append(kr);
        if (translation) li.append(els('p', 'bwp-example bwp-translation', translation));
        list.append(li);
      }
      shell.append(list, audioStatus);
      const start = button(groupDone(item) ? '查看完成紀錄' : (item.started[item.group] ? '繼續默寫' : '開始默寫'), startQuiz, 'bwp-primary');
      start.dataset.bwp = 'start';
      shell.append(start);
    } else if (feedback) {
      const box = els('section', 'bwp-result');
      box.dataset.correct = String(feedback.correct);
      box.setAttribute('role', 'status');
      const label = els('h2', '', feedback.correct ? '答對了！' : '這個字等一下再考');
      const answer = els('p', 'bwp-feedback-answer', feedback.word);
      answer.lang = 'ko';
      const next = button(done ? '看今日結果' : groupDone(item) ? '看本組結果' : '下一題 ›', () => {
        feedback = null;
        draw(true);
      }, 'bwp-primary');
      next.dataset.bwp = 'next';
      box.append(label, answer, els('p', '', details(item, feedback.word)[1]), next);
      shell.append(box);
    } else if (groupDone(item)) {
      const box = els('section', 'bwp-result');
      box.dataset.correct = 'true';
      if (done) {
        box.append(art(), els('h2', '', dailyBubblePassed() === bubbleSize ? '今天 40 個字都背會了！' : '原題庫 30 字完成，還有泡泡 10 字'),
          els('p', '', item.missed.length ? '卡住的字，明天再抽最多 5 個來練。' : '今天的小狐狸印章到手！'));
      } else {
        const nextGroup = [1, 2].map(offset => (item.group + offset) % 3).find(group => groupPassed(item, group) < batchSize);
        box.append(art(), els('h2', '', '這組 10 個字都背會了！'), els('p', '', '原題庫已背會 ' + item.passed.length + '/30。'),
          button('去第 ' + (nextGroup + 1) + ' 組 ›', () => selectGroup(nextGroup), 'bwp-primary'));
      }
      box.append(button('再看這組單字', () => { view = 'study'; draw(true); }, done ? 'bwp-primary' : 'bwp-review'));
      shell.append(box);
    } else {
      const current = item.queues[item.group][0];
      const form = els('form', 'bwp-quiz');
      form.noValidate = true;
      form.append(els('h2', '', '看到中文，寫出韓文原形。'));
      const label = els('label', 'bwp-prompt', details(item, current)[1]);
      label.htmlFor = 'bwpResponse';
      const input = els('input');
      input.type = 'text';
      input.id = 'bwpResponse';
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      input.maxLength = 120;
      input.placeholder = '輸入這張卡的韓文';
      const submit = els('button', 'bwp-primary', '送出答案');
      submit.type = 'submit';
      const hint = els('p', 'bwp-hint', '答錯會回到這組後面，三組都寫對才完成今天的任務。');
      hint.setAttribute('aria-live', 'polite');
      form.append(label, input, submit, button('想不起來', () => answer(current, ''), 'bwp-skip'), hint);
      let composing = false;
      input.addEventListener('compositionstart', () => { composing = true; });
      input.addEventListener('compositionend', () => { composing = false; });
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && (event.isComposing || composing || event.keyCode === 229)) event.preventDefault();
      });
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (composing) return;
        if (input.value.trim()) answer(current, input.value);
        else {
          hint.textContent = '先輸入答案，或按「想不起來」。';
          input.focus({ preventScroll: true });
        }
      });
      shell.append(form, button('先回去看單字', () => { view = 'study'; draw(true); }, 'bwp-review'));
    }
    if (!savedLocally) shell.append(els('p', 'bwp-hint', '這個裝置目前無法儲存，重開後可能不會保留進度。'));
    host.replaceChildren(shell);
    summary();
    if (moveFocus) focus(heading);
  }
  function startQuiz() {
    restore();
    const [data, item] = model();
    if (!item.started[item.group]) {
      item.queues[item.group] = shuffled(groupWords(item));
      item.started[item.group] = true;
      save(data);
    }
    view = 'quiz';
    draw(true);
  }
  function answer(word, response) {
    if (date() !== activeDate) { draw(true); return; }
    const [data, item] = model();
    const queue = item?.queues[item.group];
    if (!queue || queue[0] !== word) { draw(true); return; }
    const correct = normalize(response) === word;
    queue.shift();
    if (correct) {
      if (!item.passed.includes(word)) item.passed.push(word);
    } else {
      if (!item.missed.includes(word)) item.missed.push(word);
      queue.push(word);
    }
    save(data);
    feedback = { word, correct };
    draw(true);
  }
  const init = () => {
    BOTTOM_TAB_MAP[pageId] = 'home';
    summary();
    if ($(pageId).classList.contains('active')) {
      updateBottomNav(pageId);
      draw();
    }
    // The existing router owns browser and Android Back. Refresh only our own
    // content if a history entry restores this page.
    window.addEventListener('popstate', () => { summary(); draw(); });
    window.addEventListener('storage', event => { if (event.key === key) summary(); });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        summary();
        if ($(pageId).classList.contains('active') && date() !== activeDate) draw();
      }
    });
    window.setInterval(() => {
      if (document.hidden) return;
      summary();
      if ($(pageId).classList.contains('active') && date() !== activeDate) draw();
    }, 60000);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
