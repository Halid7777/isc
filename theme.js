// Тема оформления: светлая / тёмная. Сохраняется в браузере.
const Theme = (() => {
  const KEY = 'haltester-theme';

  function get() {
    try { return localStorage.getItem(KEY) || 'light'; } catch (e) { return 'light'; }
  }

  function apply(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    const btn = document.getElementById('themeBtn');
    if (btn) {
      // Кнопка показывает, на какую тему переключится
      btn.textContent = mode === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-label', mode === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#171e2e' : '#ffffff');
  }

  function set(mode) {
    try { localStorage.setItem(KEY, mode); } catch (e) { /* хранилище недоступно — тема просто не запомнится */ }
    apply(mode);
  }

  function toggle() {
    set(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  }

  function init() {
    apply(get());
    const btn = document.getElementById('themeBtn');
    if (btn) btn.addEventListener('click', toggle);
  }

  return { init, set, toggle, get };
})();
