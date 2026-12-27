/* ============================================================
   Svarik — SPA-логика (Vanilla JS)
   ============================================================ */
'use strict';

/* ---------- Конфиг / константы ---------- */
const LS_KEY = 'svarik-progress-v1';
const SPARKS_PER_CORRECT = 10;
const SPARKS_LESSON_BONUS = 20;
const MAX_ELECTRODES = 3;

/* ---------- Состояние прогресса (localStorage) ---------- */
const defaultProgress = () => ({
  completedLessons: [],          // id пройденных уроков
  sparks: 0,                     // всего искр
  streak: 0,                     // серия дней
  lastActiveDate: null,          // 'YYYY-MM-DD' последней активности
  activeDays: [],                // ['YYYY-MM-DD', ...] дни с активностью
  readChapters: [],              // id прочитанных глав
  startedAt: new Date().toISOString(),
});

let progress = loadProgress();

function loadProgress() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultProgress();
    return Object.assign(defaultProgress(), JSON.parse(raw));
  } catch (e) {
    console.warn('Прогресс повреждён, начинаем заново', e);
    return defaultProgress();
  }
}

function saveProgress() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(progress)); }
  catch (e) { console.warn('Не удалось сохранить прогресс', e); }
}

function todayStr(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/** Отметить активность сегодня: обновляет серию и список дней. */
function markActivityToday() {
  const t = todayStr();
  if (progress.lastActiveDate !== t) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    progress.streak = (progress.lastActiveDate === todayStr(y)) ? progress.streak + 1 : 1;
    progress.lastActiveDate = t;
    if (!progress.activeDays.includes(t)) progress.activeDays.push(t);
    // храним только последние 60 дней
    if (progress.activeDays.length > 60) progress.activeDays = progress.activeDays.slice(-60);
    saveProgress();
  }
}

/* ---------- Метаданные ---------- */
let meta = null;                       // data/meta.json
const lessonCache = {};                // id -> данные урока
const chapterCache = {};               // id -> данные главы

async function fetchJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' для ' + url);
  return res.json();
}

/* ---------- DOM-хелперы ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 2200);
}

/* ============================================================
   Вкладки
   ============================================================ */
function switchTab(tabId) {
  $$('.tab-view').forEach(v => v.classList.toggle('hidden', v.id !== tabId));
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
  if (tabId === 'tab-reference' && !$('#ref-reader').classList.contains('hidden')) {
    // при возврате во вкладку остаёмся в открытой главе
  }
  window.scrollTo({ top: 0 });
}

$$('.nav-btn').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

/* ============================================================
   Вкладка «Задания»
   ============================================================ */
function isLessonLocked(lesson) {
  if (!lesson.locked) return false;
  return !progress.completedLessons.includes(lesson.id);
}

function renderLessons() {
  const list = $('#lesson-list');
  list.innerHTML = '';
  for (const lesson of meta.lessons) {
    const done = progress.completedLessons.includes(lesson.id);
    const locked = isLessonLocked(lesson);

    const item = el('div', 'lesson-item card' + (locked ? ' locked' : ''));
    item.appendChild(el('div', 'lesson-emoji', locked ? '🔒' : (lesson.emoji || '⚡')));

    const metaBox = el('div', 'lesson-meta');
    metaBox.appendChild(el('div', 'lesson-name', lesson.title));
    const read = lesson.chapterId && progress.readChapters.includes(lesson.chapterId);
    let statusText, statusCls = 'lesson-status';
    if (done) { statusText = '🏅 Изучено'; statusCls += ' done'; }
    else if (locked) statusText = 'Заблокирован — сначала пройди предыдущий';
    else if (read) statusText = '📖 Теория прочитана — осталось пройти проверку';
    else statusText = 'Доступен';
    metaBox.appendChild(el('div', statusCls, statusText));
    item.appendChild(metaBox);

    if (!locked) {
      const btn = el('button', 'btn-start', done ? 'Повторить' : 'Открыть урок');
      btn.type = 'button';
      btn.addEventListener('click', () => startLesson(lesson.id));
      item.appendChild(btn);
    } else {
      item.appendChild(el('span', 'lock-badge', '🔒'));
    }
    list.appendChild(item);
  }
}

/** Карточка серии: 🔥 N дней + искры за последние 7 дней */
function renderStreakCard() {
  $('#streak-days').textContent = progress.streak;
  const week = $('#spark-week');
  week.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = todayStr(d);
    const dot = el('div', 'spark-day' + (progress.activeDays.includes(key) ? ' done' : '') + (i === 0 ? ' today' : ''), '✨');
    dot.title = key;
    week.appendChild(dot);
  }
}

/* ============================================================
   Вкладка «Справочник»
   ============================================================ */
let currentChapterIdx = -1;

function renderToc() {
  const toc = $('#ref-toc');
  toc.innerHTML = '';
  toc.appendChild(Object.assign(el('h2', 'section-title', 'Оглавление'), { style: 'margin-top:4px' }));
  const list = el('div', 'toc-list');
  meta.reference.forEach((ch, idx) => {
    const btn = el('button', 'toc-item');
    btn.type = 'button';
    btn.appendChild(el('span', 'toc-num', String(idx + 1)));
    btn.appendChild(el('span', '', ch.title));
    if (progress.readChapters.includes(ch.id)) {
      const done = ch.lessonId && progress.completedLessons.includes(ch.lessonId);
      btn.appendChild(el('span', 'toc-read', done ? '🏅 изучено' : '✓ прочитано'));
    }
    btn.addEventListener('click', () => openChapter(idx));
    list.appendChild(btn);
  });
  toc.appendChild(list);
}

async function openChapter(idx) {
  const chMeta = meta.reference[idx];
  if (!chMeta) return;
  currentChapterIdx = idx;
  let data = chapterCache[chMeta.id];
  if (!data) {
    try {
      data = await fetchJson('data/reference/' + chMeta.id + '.json');
      chapterCache[chMeta.id] = data;
    } catch (e) {
      toast('Не удалось загрузить главу 😢');
      console.error(e);
      return;
    }
  }

  // если открыты оверлеи урока — прячем их, чтобы глава была видна
  $('#lesson-screen').classList.add('hidden');
  $('#result-screen').classList.add('hidden');
  hideHub();

  $('#ref-toc').classList.add('hidden');
  const reader = $('#ref-reader');
  reader.classList.remove('hidden');
  reader.innerHTML = '';

  // шапка с кнопкой назад
  const head = el('div', 'reader-head');
  const back = el('button', 'btn-back', hubLessonId ? '← К уроку' : '← К оглавлению');
  back.type = 'button';
  back.addEventListener('click', closeChapter);
  head.appendChild(back);
  head.appendChild(el('div', 'chapter-title', data.title));
  head.appendChild(el('span')); // балансировщик
  reader.appendChild(head);

  // содержимое
  const body = el('div', 'chapter-body');
  for (const block of data.content) body.appendChild(renderBlock(block));
  reader.appendChild(body);

  // если это теория открытого урока — крупная кнопка «Пройти проверку»
  if (hubLessonId && chMeta.lessonId === hubLessonId) {
    const goQuiz = el('button', 'btn btn-primary', '⚡ Пройти проверку');
    goQuiz.type = 'button';
    goQuiz.style.maxWidth = '560px';
    goQuiz.style.margin = '4px auto 0';
    goQuiz.addEventListener('click', () => {
      const lid = hubLessonId;
      hideHub();
      $('#ref-reader').classList.add('hidden');
      $('#ref-toc').classList.remove('hidden');
      currentChapterIdx = -1;
      startQuiz(lid);
    });
    reader.appendChild(goQuiz);
  }

  // навигация по главам
  const nav = el('div', 'ref-nav');
  const prev = el('button', 'btn-back', '← Предыдущая');
  prev.type = 'button';
  prev.disabled = idx === 0;
  if (idx > 0) prev.addEventListener('click', () => openChapter(idx - 1));
  const next = el('button', 'btn-back', 'Следующая →');
  next.type = 'button';
  next.disabled = idx === meta.reference.length - 1;
  if (idx < meta.reference.length - 1) next.addEventListener('click', () => openChapter(idx + 1));
  nav.append(prev, next);
  reader.appendChild(nav);

  // отметить прочитанной
  markChapterRead(chMeta.id);
  window.scrollTo({ top: 0 });
}

/** Отметить главу прочитанной (общая логика для справочника и теории урока). */
function markChapterRead(chapterId) {
  if (!progress.readChapters.includes(chapterId)) {
    progress.readChapters.push(chapterId);
    saveProgress();
    renderProfile();
    renderToc();
    renderLessons();
    renderHubStatus();
  }
}

/** Закрыть главу: возврат в хаб урока (если открывали теорию) или в оглавление. */
function closeChapter() {
  $('#ref-reader').classList.add('hidden');
  $('#ref-toc').classList.remove('hidden');
  currentChapterIdx = -1;
  if (hubLessonId) {
    switchTab('tab-lessons');
    showHub();
    renderHubStatus();
    return;
  }
  renderToc(); // обновить плашки «прочитано»
}

function renderBlock(block) {
  switch (block.type) {
    case 'heading': return el('h3', '', block.body);
    case 'text': {
      const p = el('p'); p.textContent = block.body; return p;
    }
    case 'list': {
      const ul = el('ul');
      for (const it of block.items) { const li = el('li'); li.textContent = it; ul.appendChild(li); }
      return ul;
    }
    case 'image': {
      const fig = el('figure', 'chapter-figure');
      const img = el('img'); img.src = block.src; img.alt = block.caption || ''; img.loading = 'lazy';
      fig.appendChild(img);
      if (block.caption) { const cap = el('figcaption'); cap.textContent = block.caption; fig.appendChild(cap); }
      return fig;
    }
    case 'callout': {
      const div = el('div', 'callout ' + (block.tone === 'tip' ? 'tip' : 'warn'));
      div.textContent = (block.tone === 'tip' ? '💡 ' : '⚠️ ') + block.body;
      return div;
    }
    case 'table': {
      const table = el('table', 'ref-table');
      const thead = el('thead'); const tr = el('tr');
      for (const h of block.headers) { const th = el('th'); th.textContent = h; tr.appendChild(th); }
      thead.appendChild(tr); table.appendChild(thead);
      const tbody = el('tbody');
      for (const row of block.rows) {
        const r = el('tr');
        for (const cell of row) { const td = el('td'); td.textContent = cell; r.appendChild(td); }
        tbody.appendChild(r);
      }
      table.appendChild(tbody);
      return table;
    }
    default: {
      const p = el('p'); p.textContent = block.body || ''; return p;
    }
  }
}

/* ============================================================
   Вкладка «Профиль»
   ============================================================ */
function renderProfile() {
  $('#prof-lessons').textContent = progress.completedLessons.length;
  $('#prof-sparks').textContent = progress.sparks;
  $('#prof-streak').textContent = progress.streak;
  $('#prof-chapters').textContent = progress.readChapters.length;
  const since = new Date(progress.startedAt);
  $('#profile-since').textContent = 'Варим с ' + since.toLocaleDateString('ru-RU');
  // достижения (заглушки, но первая может «ожить»)
  const achs = $$('.ach');
  if (achs[0]) achs[0].classList.toggle('locked', progress.sparks === 0);
}

$('#btn-reset').addEventListener('click', () => {
  if (!confirm('Сбросить весь прогресс? Искры, уроки и серия исчезнут навсегда.')) return;
  progress = defaultProgress();
  saveProgress();
  refreshAll();
  toast('Прогресс сброшен 🧹');
});

/* ---------- Верхняя статистика ---------- */
function renderTopStats() {
  $('#stat-streak-top').textContent = progress.streak;
  $('#stat-sparks-top').textContent = progress.sparks;
}

function refreshAll() {
  renderTopStats();
  renderStreakCard();
  renderLessons();
  renderToc();
  renderProfile();
}

/* ============================================================
   Хаб урока (теория + проверка) и прохождение урока
   ============================================================ */
const lessonState = {
  id: null,
  questions: [],
  qIndex: 0,
  electrodes: MAX_ELECTRODES,
  correctCount: 0,
  answered: false,       // текущий вопрос уже проверен
  selection: null,       // ответ на текущий вопрос
};

let hubLessonId = null;   // id урока, чей хаб сейчас открыт
let hubReturnTo = null;   // куда вернуться после теории ('quiz' | 'hub')

function getLessonMeta(id) {
  return meta.lessons.find(l => l.id === id) || null;
}

/** Точка входа из списка уроков — открываем хаб. */
function startLesson(id) {
  hubLessonId = id;
  hubReturnTo = null;
  showHub();
}

function showHub() {
  const lm = getLessonMeta(hubLessonId);
  if (!lm) return;
  switchTab('tab-lessons');
  $('#lesson-hub').classList.remove('hidden');
  $('#hub-title').textContent = (lm.emoji || '⚡') + ' ' + lm.title;
  renderHubStatus();
  window.scrollTo({ top: 0 });
}

function hideHub() {
  $('#lesson-hub').classList.add('hidden');
}

function closeHub() {
  hubLessonId = null;
  hubReturnTo = null;
  hideHub();
  refreshAll();
}

function renderHubStatus() {
  if (!hubLessonId || $('#lesson-hub').classList.contains('hidden')) return;
  const lm = getLessonMeta(hubLessonId);
  if (!lm) return;
  const done = progress.completedLessons.includes(lm.id);
  const read = lm.chapterId && progress.readChapters.includes(lm.chapterId);

  $('#hub-status').textContent = done ? '🏅 Тема изучена — можно повторить'
    : read ? '📖 Теория прочитана — осталось пройти проверку'
    : 'Сначала прочитай теорию или сразу пройди проверку';

  const theoryBadge = $('#hub-theory-badge');
  theoryBadge.textContent = done ? '🏅' : (read ? '✓' : '');
  theoryBadge.className = 'hub-badge ' + (done ? 'done' : (read ? 'read' : ''));
  $('#hub-theory-desc').textContent = read
    ? 'Глава справочника уже прочитана — можно открыть повторно'
    : 'Открой главу справочника и прочитай её';

  const quizBadge = $('#hub-quiz-badge');
  quizBadge.textContent = done ? '🏅' : '';
  quizBadge.className = 'hub-badge ' + (done ? 'done' : '');
}

/** Открыть теорию (главу справочника) этого урока из хаба. */
function openTheoryFromHub() {
  const lm = getLessonMeta(hubLessonId);
  if (!lm || !lm.chapterId) { toast('Для этого урока теория ещё готовится 🚧'); return; }
  const idx = meta.reference.findIndex(c => c.id === lm.chapterId);
  if (idx < 0) { toast('Глава не найдена 😢'); return; }
  hubReturnTo = 'hub';
  hideHub();
  switchTab('tab-reference');
  openChapter(idx);
}

/** Начать задания урока (из хаба или из теории). */
async function startQuiz(id) {
  let data = lessonCache[id];
  if (!data) {
    try {
      data = await fetchJson('data/lessons/' + id + '.json');
      lessonCache[id] = data;
    } catch (e) {
      toast('Не удалось загрузить урок 😢');
      console.error(e);
      if (hubLessonId) showHub();
      return;
    }
  }
  lessonState.id = id;
  lessonState.questions = data.questions;
  lessonState.qIndex = 0;
  lessonState.electrodes = MAX_ELECTRODES;
  lessonState.correctCount = 0;
  hideHub();
  $('#lesson-screen').classList.remove('hidden');
  renderQuestion();
}

/** Выйти с экрана заданий: обратно в хаб (или закрыть всё, если хаба нет). */
function closeLesson() {
  $('#lesson-screen').classList.add('hidden');
  $('#result-screen').classList.add('hidden');
  if (hubLessonId) { showHub(); renderHubStatus(); }
}

function renderElectrodes() {
  const box = $('#electrodes');
  box.innerHTML = '';
  for (let i = 0; i < MAX_ELECTRODES; i++) {
    const s = el('span', i < lessonState.electrodes ? '' : 'lost', '⚡');
    box.appendChild(s);
  }
}

function updateLessonProgress() {
  const pct = Math.round((lessonState.qIndex / lessonState.questions.length) * 100);
  $('#lesson-progress').style.width = pct + '%';
}

function renderQuestion() {
  lessonState.answered = false;
  lessonState.selection = null;
  const q = lessonState.questions[lessonState.qIndex];
  const zone = $('#question-zone');
  zone.innerHTML = '';
  updateLessonProgress();
  renderElectrodes();

  const checkBtn = $('#btn-check');
  checkBtn.disabled = true;
  checkBtn.textContent = 'Проверить';
  checkBtn.onclick = () => onCheck();

  zone.appendChild(el('h2', 'q-title', q.question));

  if (q.type === 'quiz') renderQuiz(zone, q, checkBtn);
  else if (q.type === 'visual') renderVisual(zone, q, checkBtn);
  else if (q.type === 'matching') renderMatching(zone, q, checkBtn);
  else zone.appendChild(el('p', '', 'Неизвестный тип задания'));
}

/* --- quiz: один правильный вариант --- */
function renderQuiz(zone, q, checkBtn) {
  const box = el('div', 'options');
  q.options.forEach((opt, i) => {
    const b = el('button', 'opt-btn', opt);
    b.type = 'button';
    b.addEventListener('click', () => {
      if (lessonState.answered) return;
      $$('.opt-btn', box).forEach(x => x.classList.remove('selected'));
      b.classList.add('selected');
      lessonState.selection = { kind: 'choice', value: i };
      checkBtn.disabled = false;
    });
    box.appendChild(b);
  });
  zone.appendChild(box);
}

/* --- visual: картинка + опции ИЛИ тап по hotspot --- */
function renderVisual(zone, q, checkBtn) {
  if (q.imageOptions) {
    // выбор картинки-варианта
    const grid = el('div', 'image-options');
    q.imageOptions.forEach((io, i) => {
      const b = el('button', 'img-opt');
      b.type = 'button';
      const img = el('img'); img.src = io.src; img.alt = io.label;
      b.appendChild(img);
      b.appendChild(el('div', '', io.label));
      b.addEventListener('click', () => {
        if (lessonState.answered) return;
        $$('.img-opt', grid).forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
        lessonState.selection = { kind: 'imageChoice', value: i };
        checkBtn.disabled = false;
      });
      grid.appendChild(b);
    });
    zone.appendChild(grid);
    return;
  }

  if (q.hotspots) {
    // тап-поиск дефекта
    const wrap = el('div', 'q-image-wrap clickable');
    wrap.style.position = 'relative';
    const img = el('img'); img.src = q.image; img.alt = ''; img.draggable = false;
    wrap.appendChild(img);
    wrap.addEventListener('click', (ev) => {
      if (lessonState.answered) return;
      const rect = img.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * 100;
      const py = ((ev.clientY - rect.top) / rect.height) * 100;
      const hit = q.hotspots.some(h => Math.hypot(px - h.x, py - h.y) <= h.radius);
      // маркер клика
      const m = el('div', 'hotspot-marker');
      m.style.left = px + '%'; m.style.top = py + '%';
      if (!hit) m.style.borderColor = 'var(--red)';
      wrap.appendChild(m);
      setTimeout(() => m.remove(), 900);
      if (hit) {
        lessonState.selection = { kind: 'tap', value: true };
        checkBtn.disabled = false;
        toast('Попадание! Жми «Проверить» 🎯');
      } else {
        lessonState.selection = { kind: 'tap', value: false };
        checkBtn.disabled = false;
      }
    });
    zone.appendChild(wrap);
    zone.appendChild(el('div', 'match-hint', 'Нажми прямо на дефект на картинке'));
    return;
  }

  // картинка + обычные опции
  if (q.image) {
    const wrap = el('div', 'q-image-wrap');
    const img = el('img'); img.src = q.image; img.alt = '';
    wrap.appendChild(img);
    zone.appendChild(wrap);
  }
  if (q.options) {
    const box = el('div', 'options');
    q.options.forEach((opt, i) => {
      const b = el('button', 'opt-btn', opt);
      b.type = 'button';
      b.addEventListener('click', () => {
        if (lessonState.answered) return;
        $$('.opt-btn', box).forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
        lessonState.selection = { kind: 'choice', value: i };
        checkBtn.disabled = false;
      });
      box.appendChild(b);
    });
    zone.appendChild(box);
  }
}

/* --- matching: соединяем пары тапами --- */
function renderMatching(zone, q, checkBtn) {
  const matched = new Set();
  let leftSel = null;
  const totalPairs = q.pairs.length;

  const grid = el('div', 'match-grid');
  const colL = el('div', 'match-col');
  const colR = el('div', 'match-col');
  grid.append(colL, colR);

  // перемешиваем правую колонку детерминированно-случайно
  const rights = q.pairs.map((p, i) => ({ text: p.right, pairIdx: i }));
  for (let i = rights.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rights[i], rights[j]] = [rights[j], rights[i]];
  }

  q.pairs.forEach((p, i) => {
    const b = el('button', 'match-btn', p.left);
    b.type = 'button';
    b.dataset.side = 'left'; b.dataset.idx = i;
    colL.appendChild(b);
  });
  rights.forEach(r => {
    const b = el('button', 'match-btn', r.text);
    b.type = 'button';
    b.dataset.side = 'right'; b.dataset.idx = r.pairIdx;
    colR.appendChild(b);
  });

  zone.appendChild(grid);
  zone.appendChild(el('div', 'match-hint', 'Найди пару: слева — элемент, справа — значение'));

  grid.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.match-btn');
    if (!btn || lessonState.answered || btn.classList.contains('matched')) return;

    if (btn.dataset.side === 'left') {
      $$('.match-btn.selected', colL).forEach(x => x.classList.remove('selected'));
      btn.classList.add('selected');
      leftSel = Number(btn.dataset.idx);
      return;
    }
    if (leftSel === null) { toast('Сначала выбери элемент слева 👈'); return; }

    const rightIdx = Number(btn.dataset.idx);
    if (rightIdx === leftSel) {
      // верная пара
      btn.classList.add('matched');
      const lb = [...colL.children].find(x => Number(x.dataset.idx) === leftSel);
      lb.classList.remove('selected'); lb.classList.add('matched');
      matched.add(leftSel);
      leftSel = null;
      if (matched.size === totalPairs) {
        lessonState.selection = { kind: 'matchDone', value: true };
        checkBtn.disabled = false;
      }
    } else {
      // неверно — трясём, минус электрод сразу
      btn.classList.add('wrongpair');
      setTimeout(() => btn.classList.remove('wrongpair'), 400);
      loseElectrode();
      if ($('#lesson-screen').classList.contains('hidden')) return; // урок окончен
    }
  });
}

function loseElectrode() {
  lessonState.electrodes--;
  renderElectrodes();
  if (lessonState.electrodes <= 0) {
    $('#lesson-screen').classList.add('hidden');
    $('#fail-screen').classList.remove('hidden');
  }
}

/* ---------- Проверка ответа ---------- */
function isCurrentCorrect(q) {
  const s = lessonState.selection;
  if (!s) return false;
  if (q.type === 'quiz') return s.kind === 'choice' && s.value === q.correct;
  if (q.type === 'matching') return s.kind === 'matchDone';
  if (q.type === 'visual') {
    if (q.imageOptions) return s.kind === 'imageChoice' && s.value === q.correct;
    if (q.hotspots) return s.kind === 'tap' && s.value === true;
    return s.kind === 'choice' && s.value === q.correct;
  }
  return false;
}

function onCheck() {
  if (lessonState.answered) return;
  const q = lessonState.questions[lessonState.qIndex];
  const ok = isCurrentCorrect(q);
  lessonState.answered = true;

  // подсветка правильных/неправильных вариантов
  if (q.type === 'quiz' || (q.type === 'visual' && q.options && !q.imageOptions && !q.hotspots)) {
    const btns = $$('#question-zone .opt-btn');
    btns.forEach((b, i) => {
      if (i === q.correct) b.classList.add('correct');
      else if (lessonState.selection && lessonState.selection.value === i) b.classList.add('wrong');
    });
  }
  if (q.type === 'visual' && q.imageOptions) {
    const btns = $$('#question-zone .img-opt');
    btns.forEach((b, i) => b.classList.toggle('correct', i === q.correct));
  }

  if (ok) {
    lessonState.correctCount++;
    progress.sparks += SPARKS_PER_CORRECT;
    markActivityToday();
    saveProgress();
  } else {
    loseElectrode();
    if (lessonState.electrodes <= 0) return; // покажет fail-экран
  }

  showResultOverlay(q, ok);
}

function showResultOverlay(q, ok) {
  $('#result-emoji').textContent = ok ? '✅' : '❌';
  $('#result-title').textContent = ok ? 'Верно! +' + SPARKS_PER_CORRECT + ' ✨' : 'Не совсем…';
  $('#result-explain').textContent = q.explanation || '';

  const link = $('#result-ref-link');
  if (q.referenceChapter) {
    const idx = meta.reference.findIndex(c => c.id === q.referenceChapter);
    if (idx >= 0) {
      link.classList.remove('hidden');
      link.textContent = '📖 Читать: ' + meta.reference[idx].title;
      link.onclick = (ev) => {
        ev.preventDefault();
        // закрыть все оверлеи урока, включая хаб, и открыть главу из справочника
        $('#result-screen').classList.add('hidden');
        $('#lesson-screen').classList.add('hidden');
        hubLessonId = null;
        hubReturnTo = null;
        hideHub();
        switchTab('tab-reference');
        openChapter(idx);
      };
    } else link.classList.add('hidden');
  } else link.classList.add('hidden');

  const cont = $('#btn-continue');
  const isLast = lessonState.qIndex === lessonState.questions.length - 1;
  cont.textContent = isLast ? 'Завершить' : 'Продолжить';
  $('#result-screen').classList.remove('hidden');
}

$('#btn-continue').addEventListener('click', () => {
  $('#result-screen').classList.add('hidden');
  if (lessonState.electrodes <= 0) return;
  if (lessonState.qIndex < lessonState.questions.length - 1) {
    lessonState.qIndex++;
    renderQuestion();
  } else {
    finishLesson();
  }
});

function finishLesson() {
  const total = lessonState.questions.length;
  const firstTime = !progress.completedLessons.includes(lessonState.id);
  if (firstTime) {
    progress.completedLessons.push(lessonState.id);
    progress.sparks += SPARKS_LESSON_BONUS;
  }
  markActivityToday();
  saveProgress();

  $('#finish-sparks').textContent = '+' + (lessonState.correctCount * SPARKS_PER_CORRECT + (firstTime ? SPARKS_LESSON_BONUS : 0));
  $('#finish-accuracy').textContent = Math.round((lessonState.correctCount / total) * 100) + '%';
  $('#lesson-screen').classList.add('hidden');
  $('#result-screen').classList.add('hidden');
  $('#finish-screen').classList.remove('hidden');
}

$('#btn-finish').addEventListener('click', () => {
  $('#finish-screen').classList.add('hidden');
  refreshAll();
  // если урок открыт из хаба — возвращаемся в хаб с обновлённым статусом «изучено»
  if (hubLessonId === lessonState.id) { showHub(); renderHubStatus(); return; }
  hubLessonId = null;
  const next = meta.lessons.find(l => !progress.completedLessons.includes(l.id) && !isLessonLocked(l));
  toast(next ? 'Новый урок открыт! 🎓' : 'Все уроки пройдены! 🏆');
});

$('#btn-retry').addEventListener('click', () => {
  $('#fail-screen').classList.add('hidden');
  startQuiz(lessonState.id);
});

$('#btn-quit').addEventListener('click', () => {
  $('#fail-screen').classList.add('hidden');
  refreshAll();
  if (hubLessonId) { showHub(); renderHubStatus(); return; }
  hubLessonId = null;
});

$('#btn-lesson-close').addEventListener('click', () => {
  if (confirm('Выйти из проверки? Прогресс этого прохождения не сохранится.')) closeLesson();
});

/* ---------- Кнопки хаба ---------- */
$('#btn-hub-close').addEventListener('click', closeHub);
$('#hub-theory').addEventListener('click', openTheoryFromHub);
$('#hub-quiz').addEventListener('click', () => startQuiz(hubLessonId));
$('#btn-to-theory').addEventListener('click', () => {
  // из экрана заданий — в хаб, а оттуда в теорию (проверка прерывается)
  $('#lesson-screen').classList.add('hidden');
  $('#result-screen').classList.add('hidden');
  if (!hubLessonId) hubLessonId = lessonState.id;
  showHub();
  openTheoryFromHub();
});

/* ============================================================
   PWA: service worker + install prompt
   ============================================================ */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW не зарегистрирован:', err));
  });
}

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
});

/* ============================================================
   Старт
   ============================================================ */
async function boot() {
  try {
    meta = await fetchJson('data/meta.json');
  } catch (e) {
    document.body.innerHTML = '<div style="padding:40px;text-align:center;font-family:sans-serif">' +
      '<h2>😢 Не удалось загрузить данные</h2><p>Открой приложение через HTTP-сервер (например, <code>npx serve .</code>), а не двойным кликом по index.html.</p></div>';
    console.error(e);
    return;
  }
  refreshAll();
}

boot();

/* ---------- Тестовые экспорты (только для jsdom-смоук-теста, не влияют на рантайм) ---------- */
if (typeof window !== 'undefined') {
  window.__test = { lessonState: () => lessonState, progress: () => progress, closeLesson, startQuiz, openChapter };
}
