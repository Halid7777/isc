// Главный контроллер: экраны, навигация, таймер, настройка времени.
const TESTS = [window.HAL_TEST_1, window.HAL_TEST_2, window.HAL_TEST_3];

const App = {
  screen: 'menu',   // menu | setup | quiz | results
  testIdx: 0,
  count: 20,        // 20 | 'all'
  minutes: 10,      // от 1 до 180
  filter: 'all',    // all | wrong
  timerId: null
};

const appEl = document.getElementById('app');

function render(scrollTop) {
  if (App.screen === 'menu') appEl.innerHTML = Views.menu(TESTS);
  else if (App.screen === 'setup') appEl.innerHTML = Views.setup(TESTS[App.testIdx], App, App.testIdx);
  else if (App.screen === 'quiz') appEl.innerHTML = Views.quiz();
  else if (App.screen === 'results') appEl.innerHTML = Views.results(App.filter);
  if (scrollTop) window.scrollTo(0, 0);
}

function setMinutes(v) {
  App.minutes = Views.clampMinutes(v);
}

function startTimer() {
  stopTimer();
  App.timerId = setInterval(tick, 500);
}

function stopTimer() {
  if (App.timerId) { clearInterval(App.timerId); App.timerId = null; }
}

// Обновляем только цифры таймера, без перерисовки всего экрана
function tick() {
  const s = Quiz.state();
  if (!s || s.finished) { stopTimer(); return; }
  const left = Quiz.remaining();
  if (left <= 0) { showResults('timeout'); return; }
  const el = document.getElementById('timer');
  if (el) {
    el.textContent = Views.fmtTime(left);
    el.classList.toggle('warn', left <= 60000 && left > 10000);
    el.classList.toggle('danger', left <= 10000);
  }
}

function showResults(reason) {
  stopTimer();
  Quiz.finish(reason || 'manual');
  App.screen = 'results';
  App.filter = 'all';
  render(true);
}

function goMenu() {
  stopTimer();
  Quiz.reset();
  App.screen = 'menu';
  render(true);
}

// Ввод с клавиатуры и ползунок: обновляем без перерисовки, чтобы не терять фокус
appEl.addEventListener('input', (e) => {
  const act = e.target.dataset.act;
  if (act === 'min-input' || act === 'min-range') {
    const raw = e.target.value;
    if (raw === '') return;
    setMinutes(raw);
    Views.updateMinutesUI(App.minutes, App.count, TESTS[App.testIdx].questions.length);
  }
});

// Уход из поля ввода: приводим значение к допустимому диапазону
appEl.addEventListener('change', (e) => {
  if (e.target.dataset.act === 'min-input') {
    setMinutes(e.target.value || App.minutes);
    render();
  }
});

appEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  if (b.tagName === 'INPUT') return;
  e.preventDefault();

  switch (b.dataset.act) {
    case 'open':
      App.testIdx = Number(b.dataset.test);
      App.screen = 'setup';
      render(true);
      break;

    case 'menu':
      goMenu();
      break;

    case 'count':
      App.count = b.dataset.value === 'all' ? 'all' : 20;
      render();
      break;

    case 'minutes':
      setMinutes(b.dataset.value);
      render();
      break;

    case 'min-step':
      setMinutes(App.minutes + Number(b.dataset.d));
      render();
      break;

    case 'start':
      Quiz.start(TESTS[App.testIdx], App.count, App.minutes);
      App.screen = 'quiz';
      render(true);
      startTimer();
      break;

    case 'select':
      Quiz.select(Number(b.dataset.opt));
      render();
      break;

    case 'goto':
      Quiz.goto(Number(b.dataset.k));
      render(true);
      break;

    case 'next':
      Quiz.goto(Quiz.state().current + 1);
      render(true);
      break;

    case 'prev':
      Quiz.goto(Quiz.state().current - 1);
      render(true);
      break;

    case 'finish': {
      const s = Quiz.state();
      const answered = s.answers.filter(x => x !== null).length;
      const msg = `Ответов: ${answered} из ${s.order.length}. Завершить тест и посмотреть результат?`;
      if (confirm(msg)) showResults('manual');
      break;
    }

    case 'exit':
      if (confirm('Выйти в меню? Прогресс текущего теста будет потерян.')) goMenu();
      break;

    case 'again':
      stopTimer();
      Quiz.reset();
      App.screen = 'setup';
      render(true);
      break;

    case 'filter':
      App.filter = b.dataset.value;
      render();
      break;
  }
});

Theme.init();
render(true);
