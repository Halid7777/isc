// Отрисовка экранов. Только формирование HTML, без логики теста.
const Views = (() => {
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const LETTER_COLORS = ['#7c5cff', '#ff5c9d', '#ff9f43', '#20c9a6', '#3d8bff', '#e25cff', '#ffc247', '#4ade80'];
  // Цвет каждого теста: свой для меню и экрана настроек
  const TEST_COLORS = ['#20c9a6', '#7c5cff', '#ff7a18'];
  const TEST_ICONS = ['📗', '📘', '📙'];
  const MIN_MIN = 1, MAX_MIN = 180;
  const PRESETS = [5, 10, 15, 20, 30, 45, 60, 90];

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtTime(ms) {
    const t = Math.ceil(ms / 1000);
    const m = Math.floor(t / 60), s = t % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function clampMinutes(v) {
    v = Math.round(Number(v));
    if (!isFinite(v)) return 10;
    return Math.min(MAX_MIN, Math.max(MIN_MIN, v));
  }

  // Подсказка про время: сколько секунд на вопрос
  function hintHtml(minutes, count, N) {
    const qCount = count === 'all' ? N : Math.min(20, N);
    const secPerQ = (minutes * 60) / qCount;
    const warn = secPerQ < 30;
    const text = `Вопросов: ${qCount}. На один вопрос примерно ${Math.round(secPerQ)} сек.` +
                 (warn ? ' Времени может не хватить — добавьте минут или выберите 20 вопросов.' : '');
    return { text, warn };
  }

  // ----- Экран 1: выбор теста -----
  function menu(tests) {
    return `
      <div class="hero">
        <h1>Выберите тест 🚀</h1>
        <p>Каждый тест независим: свои вопросы, свой таймер и свой результат.</p>
      </div>
      ${tests.map((t, i) => `
        <button class="card test-card" type="button" data-act="open" data-test="${i}"
                style="--tc:${TEST_COLORS[i]}">
          <span class="num">${TEST_ICONS[i]}</span>
          <span class="badge">${esc(t.source)}</span>
          <span class="title">${esc(t.title)}</span>
          <span class="meta">Вопросов в тесте: ${t.questions.length}</span>
        </button>`).join('')}
    `;
  }

  // ----- Экран 2: настройки перед стартом -----
  function setup(test, cfg, testIdx) {
    const N = test.questions.length;
    const h = hintHtml(cfg.minutes, cfg.count, N);
    const c = TEST_COLORS[testIdx] || '#7c5cff';
    return `
      <a href="#" class="back-link" data-act="menu">← Назад к тестам</a>
      <div class="hero" style="margin-top:6px">
        <h1 style="color:${c}">${esc(test.title)}</h1>
        <p>Источник: ${esc(test.source)} · вопросов в тесте: ${N}</p>
      </div>

      <div class="card">
        <div class="option-group">
          <div class="label">Количество вопросов</div>
          <div class="seg">
            <button type="button" data-act="count" data-value="20" class="${cfg.count === 20 ? 'active' : ''}">
              20 вопросов<small>случайная выборка</small>
            </button>
            <button type="button" data-act="count" data-value="all" class="${cfg.count === 'all' ? 'active' : ''}">
              Все ${N}<small>все вопросы теста</small>
            </button>
          </div>
        </div>

        <div class="option-group">
          <div class="label">Время на весь тест <small>(от ${MIN_MIN} до ${MAX_MIN} мин)</small></div>

          <div class="chips">
            ${PRESETS.map(m => `
              <button type="button" data-act="minutes" data-value="${m}"
                      class="${cfg.minutes === m ? 'active' : ''}">${m} мин</button>`).join('')}
          </div>

          <div class="stepper">
            <button type="button" data-act="min-step" data-d="-5">−5</button>
            <button type="button" data-act="min-step" data-d="-1">−1</button>
            <div class="min-display">
              <input id="minInput" type="number" inputmode="numeric" min="${MIN_MIN}" max="${MAX_MIN}"
                     value="${cfg.minutes}" data-act="min-input" aria-label="Минуты">
              <span>мин</span>
            </div>
            <button type="button" data-act="min-step" data-d="1">+1</button>
            <button type="button" data-act="min-step" data-d="5">+5</button>
          </div>

          <input id="minRange" class="range" type="range" min="${MIN_MIN}" max="${MAX_MIN}" step="1"
                 value="${cfg.minutes}" data-act="min-range" aria-label="Минуты ползунком">
          <div class="range-labels"><span>1 мин</span><span>60</span><span>120</span><span>180 мин</span></div>

          <div id="hint" class="hint ${h.warn ? 'warn' : ''}">${esc(h.text)}</div>
        </div>

        <button class="btn btn-primary btn-block" type="button" data-act="start">Начать тест 🚀</button>
      </div>
    `;
  }

  // Обновить только подсказку и связанные элементы без перерисовки экрана
  function updateMinutesUI(minutes, count, N) {
    const inp = document.getElementById('minInput');
    const rng = document.getElementById('minRange');
    const hint = document.getElementById('hint');
    if (inp && document.activeElement !== inp) inp.value = minutes;
    if (rng) rng.value = minutes;
    if (hint) {
      const h = hintHtml(minutes, count, N);
      hint.textContent = h.text;
      hint.classList.toggle('warn', h.warn);
    }
  }

  // ----- Экран 3: прохождение теста -----
  function quiz() {
    const s = Quiz.state();
    const N = s.order.length;
    const k = s.current;
    const q = Quiz.question(k);
    const a = s.answers[k];
    const answered = s.answers.filter(x => x !== null).length;

    return `
      <div class="quiz-bar">
        <div class="counter">${k + 1} / ${N}</div>
        <div id="timer" class="timer">${fmtTime(Quiz.remaining())}</div>
        <button class="btn" type="button" data-act="finish">Завершить</button>
      </div>
      <div class="progress"><div style="width:${((k + 1) / N) * 100}%"></div></div>

      <div class="card">
        <div class="question-text">${esc(q.question)}</div>
        <div class="options">
          ${q.options.map((o, i) => `
            <button class="opt ${a === i ? 'selected' : ''}" type="button" data-act="select" data-opt="${i}"
                    style="--c:${LETTER_COLORS[i % LETTER_COLORS.length]}">
              <span class="letter">${LETTERS[i]}</span>
              <span>${esc(o.text)}</span>
            </button>`).join('')}
        </div>
      </div>

      <div class="nav">
        <button class="btn" type="button" data-act="prev" ${k === 0 ? 'disabled' : ''}>← Назад</button>
        ${k < N - 1
          ? `<button class="btn btn-primary" type="button" data-act="next">Далее →</button>`
          : `<button class="btn btn-primary" type="button" data-act="finish">Завершить</button>`}
      </div>

      <div class="card">
        <div class="muted small">Отвечено: ${answered} из ${N}. Переход к вопросу:</div>
        <div class="grid" style="margin-top:8px">
          ${s.order.map((_, i) => `
            <button type="button" data-act="goto" data-k="${i}"
              class="${s.answers[i] !== null ? 'answered' : ''} ${i === k ? 'current' : ''}">${i + 1}</button>`).join('')}
        </div>
      </div>

      <button class="btn btn-block" type="button" data-act="exit">Выйти в меню без результата</button>
    `;
  }

  // ----- Экран 4: результат и разбор -----
  function results(filter) {
    const s = Quiz.state();
    const r = Quiz.results();
    const timeoutNote = s.reason === 'timeout'
      ? '<p class="warn"><b>⏰ Время вышло</b> — тест завершён автоматически.</p>' : '';

    const items = [];
    s.order.forEach((qi, k) => {
      const q = s.test.questions[qi];
      const a = s.answers[k];
      const scorable = Quiz.isScorable(q);
      let status;
      if (!scorable) status = 'none';
      else if (a !== null && q.options[a].correct) status = 'right';
      else status = 'wrong';
      if (filter === 'wrong' && status !== 'wrong') return;

      const correctTexts = q.options.filter(o => o.correct).map(o => o.text).join(' / ');
      items.push(`
        <div class="review-item ${status}">
          <span class="qnum">Вопрос ${k + 1}</span>
          <div class="qtext">${esc(q.question)}</div>
          ${a !== null
            ? `<div class="line ${status === 'right' ? 'ok' : 'bad'}">Ваш ответ: ${esc(q.options[a].text)}</div>`
            : `<div class="line bad">Ваш ответ: нет ответа</div>`}
          ${status === 'wrong' && scorable
            ? `<div class="line ok">Правильный ответ: ${esc(correctTexts)}</div>` : ''}
          ${!scorable
            ? `<div class="note">В исходном файле у этого вопроса не отмечен правильный ответ — в подсчёт не входит.</div>` : ''}
        </div>`);
    });

    return `
      <div class="card score">
        <div class="pct">${r.percent}%</div>
        <div class="grade">${Quiz.grade(r.percent)}</div>
        <div class="muted small">${esc(s.test.title)}</div>
        ${timeoutNote}
      </div>

      <div class="stats">
        <div class="stat"><b>${r.correct}</b><span>верно</span></div>
        <div class="stat"><b>${r.wrong + r.unanswered}</b><span>ошибок${r.unanswered ? ` (без ответа: ${r.unanswered})` : ''}</span></div>
        <div class="stat"><b>${s.order.length}</b><span>вопросов в тесте</span></div>
        <div class="stat"><b>${fmtTime(s.usedMs)}</b><span>затрачено из ${s.minutes} мин</span></div>
      </div>
      ${r.unscorable ? `<p class="note">Не засчитано вопросов без правильного ответа в файле: ${r.unscorable}.</p>` : ''}

      <div class="row" style="margin:14px 0">
        <button class="btn btn-primary" type="button" data-act="again">Пройти ещё раз</button>
        <button class="btn" type="button" data-act="menu">В меню</button>
      </div>

      <h2>Разбор</h2>
      <div class="filter">
        <button type="button" data-act="filter" data-value="all" class="${filter !== 'wrong' ? 'active' : ''}">Все</button>
        <button type="button" data-act="filter" data-value="wrong" class="${filter === 'wrong' ? 'active' : ''}">Только ошибки</button>
      </div>
      ${items.length ? items.join('') : '<p class="muted">Ошибок нет 🎉</p>'}
    `;
  }

  return { menu, setup, quiz, results, fmtTime, esc, clampMinutes, updateMinutesUI, MIN_MIN, MAX_MIN };
})();
