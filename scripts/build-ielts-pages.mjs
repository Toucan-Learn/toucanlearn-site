// Builds /es/ielts and /it/ielts from ielts.html: the IELTS ad landing exists in English, Spanish and Italian.
// Shared words (menu, footer, form, reviews) come from i18n/<lang>.json; the page's own words from i18n/ielts-<lang>.json.
//   node scripts/build-ielts-pages.mjs                  write es/ielts.html and it/ielts.html (fails on any missing words)
//   node scripts/build-ielts-pages.mjs it               write one language
//   node scripts/build-ielts-pages.mjs --missing it     list the English text that still needs words in that language
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { clone } from './build-language-pages.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const origin = 'https://toucanlearn.co.uk';
// Each language's page puts the tutor who speaks it first.
const pages = { es: { first: 'joan' }, it: { first: 'sara' } };
const without = ['vi', 'fr'];

export function build(lang, english = read('ielts.html')) {
  if (!pages[lang]) throw new Error(`No IELTS page for ${lang}`);
  const words = { ...JSON.parse(read(`i18n/${lang}.json`)).page, ...JSON.parse(read(`i18n/ielts-${lang}.json`)) };
  let html = clone(english, 'ielts', lang, words);
  const swap = (from, to, count) => {
    const found = html.split(from).length - 1;
    if (found !== count) throw new Error(`${lang}/ielts: expected ${count} of ${from}, found ${found}`);
    html = html.replaceAll(from, to);
  };
  // French and Vietnamese have no IELTS page: they open their Qualifications panel.
  for (const code of without) {
    swap(`  <link rel="alternate" hreflang="${code}" href="${origin}/${code}/ielts" />\n`, '', 1);
    swap(`href="/${code}/ielts"`, `href="/${code}/adults#qualifications"`, 2);
  }
  swap(`<link rel="canonical" href="${origin}/ielts" />`, `<link rel="canonical" href="${origin}/${lang}/ielts" />`, 1);
  swap(`<meta property="og:url" content="${origin}/ielts" />`, `<meta property="og:url" content="${origin}/${lang}/ielts" />`, 1);
  // Each language's enquiries are counted on their own.
  swap('id="campaign-source" value="ielts-landing"', `id="campaign-source" value="ielts-landing-${lang}"`, 1);
  html = html.replace(/\n\s*<script src="[^"]*sen-bands\.js[^"]*"><\/script>/, '');
  // Only the English page hands Spanish and Italian browsers over; its copies never do.
  const handover = /\n\s*<script src="[^"]*ielts-language\.js[^"]*"><\/script>/;
  if (!handover.test(html)) throw new Error(`${lang}/ielts: hand-over script not found`);
  html = html.replace(handover, '');
  const card = new RegExp(`\\s*<li class="maths-team-card" data-tutor="${pages[lang].first}">[\\s\\S]*?\\n          <\\/li>`);
  const first = html.match(card);
  if (!first) throw new Error(`${lang}/ielts: tutor card not found`);
  html = html.replace(card, '').replace('<ul class="maths-team-grid" role="list">', open => open + first[0]);
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const langs = args.filter(arg => pages[arg]);
  if (args.includes('--missing')) {
    for (const lang of langs.length ? langs : Object.keys(pages)) {
      const own = `i18n/ielts-${lang}.json`;
      const known = { ...JSON.parse(read(`i18n/${lang}.json`)).page, ...(fs.existsSync(path.join(root, own)) ? JSON.parse(read(own)) : {}) };
      const missing = new Set();
      const words = new Proxy(known, { get: (target, key) => (typeof key !== 'string' || key in target || key.startsWith('[') ? target[key] : (missing.add(key), key)) });
      clone(read('ielts.html'), 'ielts', lang, words);
      console.log(JSON.stringify(Object.fromEntries([...missing].map(key => [key, ''])), null, 1));
    }
  } else {
    for (const lang of langs.length ? langs : Object.keys(pages)) fs.writeFileSync(path.join(root, `${lang}/ielts.html`), build(lang));
  }
}
