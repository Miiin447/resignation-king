(() => {
  const storageKey = 'resignation-king-theme';
  const selector = 'select[data-theme-choice]';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const valid = (value) => ['light', 'dark', 'system'].includes(value) ? value : 'system';
  let preference = 'system';
  try { preference = valid(localStorage.getItem(storageKey)); } catch { /* storage unavailable */ }

  function render() {
    const resolved = preference === 'system' ? (system.matches ? 'dark' : 'light') : preference;
    const sheet = document.documentElement.dataset.skin === 'sheet';
    document.documentElement.dataset.theme = sheet ? 'light' : resolved;
    document.querySelectorAll(selector).forEach((choice) => { choice.value = preference; });
  }
  // Resolve before the styles load so a saved setting doesn't flash the opposite theme.
  render();
  document.addEventListener('skinchange', render);
  document.addEventListener('DOMContentLoaded', render, { once: true });
  document.addEventListener('change', (event) => {
    if (!event.target.matches?.(selector)) return;
    preference = valid(event.target.value);
    try { localStorage.setItem(storageKey, preference); } catch { /* keep the current tab usable */ }
    render();
  });
  system.addEventListener('change', () => { if (preference === 'system') render(); });
  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    preference = valid(event.newValue);
    render();
  });
})();
