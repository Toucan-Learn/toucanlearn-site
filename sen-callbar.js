// Owner, 30 Nov: on phones, a bar with one-tap Call and WhatsApp once the visitor scrolls past
// the opening. It steps aside over the form, the "Prefer to talk?" section and while typing.
(() => {
  'use strict';
  const bar = document.querySelector('[data-sen-callbar]');
  const phone = matchMedia('(max-width: 767px), (max-width: 1100px) and (hover: none) and (pointer: coarse)');
  if (!bar) return;
  const covered = new Set();
  const watch = ['.sen-form-section', '.sen-talk', '.site-footer'].map(s => document.querySelector(s)).filter(Boolean);
  let typing = false;
  const update = () => {
    const show = phone.matches && scrollY > innerHeight * 0.6 && covered.size === 0 && !typing;
    bar.hidden = !phone.matches;
    bar.classList.toggle('is-on', show);
    bar.toggleAttribute('inert', !show);
    document.body.classList.toggle('has-sen-callbar', phone.matches);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => (e.isIntersecting ? covered.add(e.target) : covered.delete(e.target)));
      update();
    });
    watch.forEach(el => io.observe(el));
  }
  document.addEventListener('focusin', e => { typing = !!e.target.closest('input, textarea, select'); update(); });
  document.addEventListener('focusout', () => { typing = false; setTimeout(update, 0); });
  addEventListener('scroll', update, { passive: true });
  phone.addEventListener?.('change', update);
  update();
})();
