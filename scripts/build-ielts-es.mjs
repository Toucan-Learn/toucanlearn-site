// Builds /es/ielts from ielts.html: the IELTS ad landing exists in English and Spanish only.
// Shared words (menu, footer, form, reviews) come from i18n/es.json; the page's own words from i18n/ielts-es.json.
//   node scripts/build-ielts-es.mjs             write es/ielts.html (fails on any missing words)
//   node scripts/build-ielts-es.mjs --missing   list the English text that still needs Spanish words
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { clone } from './build-language-pages.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const origin = 'https://toucanlearn.co.uk';

export function build(english = read('ielts.html')) {
  const words = { ...JSON.parse(read('i18n/es.json')).page, ...JSON.parse(read('i18n/ielts-es.json')) };
  let html = clone(english, 'ielts', 'es', words);
  const swap = (from, to, count) => {
    const found = html.split(from).length - 1;
    if (found !== count) throw new Error(`es/ielts: expected ${count} of ${from}, found ${found}`);
    html = html.replaceAll(from, to);
  };
  // Only English and Spanish have this page: the other languages open their Qualifications panel.
  for (const code of ['vi', 'fr', 'it']) {
    swap(`  <link rel="alternate" hreflang="${code}" href="${origin}/${code}/ielts" />\n`, '', 1);
    swap(`href="/${code}/ielts"`, `href="/${code}/adults#qualifications"`, 2);
  }
  swap(`<link rel="canonical" href="${origin}/ielts" />`, `<link rel="canonical" href="${origin}/es/ielts" />`, 1);
  swap(`<meta property="og:url" content="${origin}/ielts" />`, `<meta property="og:url" content="${origin}/es/ielts" />`, 1);
  // Spanish enquiries are counted on their own.
  swap('id="campaign-source" value="ielts-landing"', 'id="campaign-source" value="ielts-landing-es"', 1);
  // The price cards jump to the form; the English note they add is left out.
  html = html.replace(/\n\s*<script src="[^"]*sen-bands\.js[^"]*"><\/script>/, '');
  // The Spanish-speaking tutor comes first.
  const card = /\s*<li class="maths-team-card" data-tutor="joan">[\s\S]*?\n          <\/li>/;
  const joan = html.match(card);
  if (!joan) throw new Error('es/ielts: tutor card not found');
  html = html.replace(card, '').replace('<ul class="maths-team-grid" role="list">', open => open + joan[0]);
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--missing')) {
    const known = { ...JSON.parse(read('i18n/es.json')).page, ...(fs.existsSync(path.join(root, 'i18n/ielts-es.json')) ? JSON.parse(read('i18n/ielts-es.json')) : {}) };
    const missing = new Set();
    const words = new Proxy(known, { get: (target, key) => (typeof key !== 'string' || key in target || key.startsWith('[') ? target[key] : (missing.add(key), key)) });
    clone(read('ielts.html'), 'ielts', 'es', words);
    console.log(JSON.stringify(Object.fromEntries([...missing].map(key => [key, ''])), null, 1));
  } else {
    fs.writeFileSync(path.join(root, 'es/ielts.html'), build());
  }
}
