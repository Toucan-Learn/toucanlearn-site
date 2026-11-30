// Owner, 30 Nov: when a review card has spare room, its quote grows to fill it.
// A card only grows inside the height it already has, so equal-height rows and the
// review ring keep their size; the longest quote in a row stays as it is.
(() => {
  'use strict';
  const MAX = 1.45;
  const cards = () => [...document.querySelectorAll('figure.review-quote, .ah-review')];
  const quoteParts = card => {
    const paras = card.querySelectorAll(':scope > blockquote p');
    if (paras.length) return [...paras];
    const q = card.querySelector('.ah-review-line > q');
    return q ? [q] : [];
  };
  const size = (parts, scale, bases) => parts.forEach((el, i) => {
    if (scale === 1) el.style.removeProperty('font-size');
    else el.style.setProperty('font-size', `${(bases[i] * scale).toFixed(2)}px`, 'important');
  });
  function fit(card) {
    const parts = quoteParts(card);
    if (!parts.length || !card.offsetParent) return;
    const bases = parts.map(el => parseFloat(getComputedStyle(el).fontSize));
    const height = card.clientHeight;
    // Every box between the quote and the card must still hold its text (some clip or clamp it),
    // and the quote must end above the card's footer. Offsets, not screen boxes: the ring tilts cards.
    const boxes = [];
    for (let el = parts[0]; el && el !== card; el = el.parentElement) boxes.push(el);
    const last = parts[parts.length - 1];
    const footer = card.querySelector(':scope > figcaption');
    const top = el => { let y = 0; for (let n = el; n && n !== card; n = n.offsetParent) y += n.offsetTop; return y; };
    const fits = () => card.clientHeight <= height + 1 && card.scrollHeight <= height + 1
      && boxes.every(el => el.scrollHeight <= el.clientHeight + 1 || getComputedStyle(el).display === 'inline')
      && (!footer || top(last) + last.offsetHeight <= top(footer) - 6);
    if (!fits()) return;
    let lo = 1, hi = MAX;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      size(parts, mid, bases);
      if (fits()) lo = mid; else hi = mid;
    }
    size(parts, lo > 1.03 ? lo : 1, bases);
  }
  function fitAll() {
    const all = cards();
    all.forEach(card => size(quoteParts(card), 1, []));
    all.forEach(fit);
  }
  let queued;
  const later = (ms = 250) => { clearTimeout(queued); queued = setTimeout(fitAll, ms); };
  if (document.readyState === 'complete') later(0); else addEventListener('load', () => later(300), { once: true });
  document.fonts?.ready.then(() => later(300));
  addEventListener('resize', () => later(300));
})();
