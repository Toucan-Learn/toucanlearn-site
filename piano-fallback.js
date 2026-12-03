// Homepage opening: pick this visit's piano sky now and show that sky's poster as the
// still, so the still, the showcase poster and the live sky are one picture
// (owner, 3 Dec: the piano flashed when the homepage opened and when switched to).
(() => {
  const skies = ['green', 'earth', 'pixel', 'og'];
  let sky = null;
  try { sky = new URLSearchParams(location.search).get('sky'); } catch (_) { /* Random below. */ }
  if (!skies.includes(sky)) sky = skies[Math.floor(Math.random() * skies.length)];
  window.toucanPianoSky = sky;
  const img = document.currentScript && document.currentScript.previousElementSibling;
  if (!img || !img.classList.contains('showcase-fallback') || matchMedia('(max-width: 767px)').matches) return;
  img.loading = 'eager';
  img.dataset.sky = sky;
  img.src = `/assets/projects/toucan-piano-home-${sky}.webp?v=20261203-taller-1`;
})();
