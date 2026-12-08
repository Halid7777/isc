// Логика теста: выбор вопросов, таймер, ответы, подсчёт результата.
// Состояние хранится только в памяти: каждый запуск теста независим.
const Quiz = (() => {
  let s = null; // текущая сессия

  function sample(arr, n) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
  }

  // test — объект теста, count — 20 или 'all', minutes — 5 | 10 | 15
  function start(test, count, minutes) {
    const indexes = test.questions.map((_, i) => i);
    const order = count === 'all' ? indexes : sample(indexes, Math.min(count, indexes.length));
    const now = Date.now();
    s = {
      test,
      order,                                  // порядок вопросов (индексы в test.questions)
      answers: new Array(order.length).fill(null), // выбранный вариант (индекс) или null
      current: 0,
      minutes,
      startedAt: now,
      endsAt: now + minutes * 60 * 1000,
      finished: false,
      reason: null,                           // 'manual' | 'timeout'
      usedMs: 0
    };
    return s;
  }

  function state() { return s; }
  function question(k) { return s.test.questions[s.order[k]]; }

  function select(optIdx) {
    if (!s || s.finished) return;
    const cur = s.current;
    // повторное нажатие на выбранный вариант снимает ответ
    s.answers[cur] = s.answers[cur] === optIdx ? null : optIdx;
  }

  function goto(k) {
    if (!s || s.finished) return;
    if (k >= 0 && k < s.order.length) s.current = k;
  }

  function remaining() {
    if (!s) return 0;
    return Math.max(0, s.endsAt - Date.now());
  }

  function finish(reason) {
    if (!s || s.finished) return;
    s.finished = true;
    s.reason = reason;
    s.usedMs = Math.min(Date.now() - s.startedAt, s.minutes * 60 * 1000);
  }

  // Вопрос засчитывается, только если в исходном файле у него отмечен правильный ответ.
  // Вопросы без отмеченного правильного ответа в подсчёт не входят.
  function isScorable(q) { return q.options.some(o => o.correct); }

  function results() {
    let correct = 0, wrong = 0, unanswered = 0, scorable = 0, unscorable = 0;
    s.order.forEach((qi, k) => {
      const q = s.test.questions[qi];
      const a = s.answers[k];
      if (!isScorable(q)) { unscorable++; return; }
      scorable++;
      if (a === null) unanswered++;
      else if (q.options[a].correct) correct++;
      else wrong++;
    });
    const percent = scorable ? Math.round((correct / scorable) * 100) : 0;
    return { correct, wrong, unanswered, scorable, unscorable, percent, total: s.order.length };
  }

  function grade(pct) {
    if (pct >= 90) return 'Отлично (5)';
    if (pct >= 75) return 'Хорошо (4)';
    if (pct >= 60) return 'Удовлетворительно (3)';
    return 'Неудовлетворительно (2)';
  }

  function reset() { s = null; }

  return { start, state, question, select, goto, remaining, finish, results, grade, isScorable, reset };
})();
