/* Owner, 27 Nov: tapping a price card goes to the form and notes the chosen band.
   Owner, 4 Dec: where the form has band chips (maths page), the card picks the matching chip
   and the form card takes that band's pixel colours. The SEN page keeps the text note. */
(() => {
  'use strict';
  const field = document.getElementById('support-needed');
  const section = document.getElementById('free-session');
  if (!field || !section) return;
  const choice = document.getElementById('band-choice');
  const paint = () => {
    const picked = choice && choice.querySelector('input:checked');
    if (picked) section.dataset.band = picked.dataset.bandKey;
    else delete section.dataset.band;
  };
  if (choice) {
    choice.addEventListener('change', paint);
    // Back/forward can restore a checked chip.
    window.addEventListener('pageshow', paint);
    paint();
  }
  document.querySelectorAll('.sen-offer .price-band').forEach(card => {
    const link = card.querySelector('.band-pick');
    if (!link) return;
    card.addEventListener('click', event => {
      event.preventDefault();
      const chip = choice && Array.from(choice.querySelectorAll('input')).find(input => input.value === link.dataset.band);
      let target = field;
      if (chip) {
        chip.checked = true;
        paint();
        target = document.getElementById('contact-name') || field;
      } else {
        const note = 'Interested in ' + link.dataset.band + '. ';
        const rest = field.value.replace(/^Interested in [^.]*\.\s*/, '');
        field.value = (note + rest).slice(0, Number(field.maxLength) > 0 ? field.maxLength : 200);
      }
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => { try { target.focus({ preventScroll: true }); if (target === field) field.setSelectionRange(field.value.length, field.value.length); } catch (_) {} }, 450);
    });
  });
})();
