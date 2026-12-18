// Owner, 18 Dec: most ad visitors from Spain were landing on the English IELTS page and leaving.
// On /ielts only, a browser whose first language is Spanish or Catalan goes to /es/ielts, and an Italian one to
// /it/ielts, before anything is drawn. The ad's ?query and #section travel with it, so the campaign,
// the click id and the section are read on the page the visitor ends up on.
// Choosing English from the language menu wins: arriving here from another page of this site is
// remembered on this browser, and that browser is never handed over again.
(() => {
  if (!/^\/ielts(?:\.html)?$/.test(location.pathname)) return;
  const first = String((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
  const target = /^(?:es|ca)(?:-|$)/.test(first) ? '/es/ielts' : /^it(?:-|$)/.test(first) ? '/it/ielts' : '';
  if (!target) return;
  const read = (store, key) => { try { return window[store].getItem(key); } catch (_) { return null; } };
  const write = (store, key) => { try { window[store].setItem(key, '1'); } catch (_) { /* Works without storage. */ } };
  if (read('localStorage', 'toucan-ielts-english') === '1') return;
  let fromThisSite = false;
  try { fromThisSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (_) {}
  if (fromThisSite) { write('localStorage', 'toucan-ielts-english'); return; }
  // No referrer, in a tab that was already handed over: most likely the language menu again. Stay, for this visit.
  if (!document.referrer && read('sessionStorage', 'toucan-ielts-handed') === '1') return;
  write('sessionStorage', 'toucan-ielts-handed');
  // consent.js reads this, so the page being left never starts a Clarity recording of its own.
  window.toucanHandover = true;
  // Keep the English page from flashing while the other page loads; show it again if the hand-over fails.
  const root = document.documentElement;
  root.style.visibility = 'hidden';
  setTimeout(() => { root.style.visibility = ''; }, 4000);
  location.replace(target + location.search + location.hash);
})();
