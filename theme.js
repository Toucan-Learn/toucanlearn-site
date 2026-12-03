// Follow the device's light/dark setting. The sun/moon button only lasts for this visit
// (sessionStorage), so the next visit follows the device again.
(() => {
  const root = document.documentElement;
  const t = text => window.toucanText?.[text] ?? text;
  try { localStorage.removeItem('toucan-theme'); } catch (_) { /* Clear the old forever-choice. */ }
  try {
    const saved = sessionStorage.getItem('toucan-theme');
    if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
  } catch (_) { /* The device preference and toggle work without storage. */ }

  document.addEventListener('DOMContentLoaded', () => {
    const device = window.matchMedia('(prefers-color-scheme: dark)');
    const toggles = document.querySelectorAll('[data-theme-toggle]');
    const isDark = () => root.dataset.theme === 'dark' ||
      (root.dataset.theme !== 'light' && device.matches);
    const update = () => {
      const dark = isDark();
      toggles.forEach(toggle => {
        toggle.setAttribute('aria-pressed', String(dark));
        toggle.setAttribute('aria-label', dark
          ? (toggle.dataset.themeLightLabel || t('Switch to light mode'))
          : (toggle.dataset.themeDarkLabel || t('Switch to dark mode')));
      });
    };

    toggles.forEach(toggle => toggle.addEventListener('click', () => {
      const theme = isDark() ? 'light' : 'dark';
      root.dataset.theme = theme;
      try { sessionStorage.setItem('toucan-theme', theme); } catch (_) { /* Keep the choice for this page. */ }
      update();
    }));
    device.addEventListener('change', update);
    update();
  }, { once: true });
})();
