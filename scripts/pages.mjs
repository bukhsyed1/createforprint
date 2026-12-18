// Writes one designer page per product (name-sign/index.html, pot/index.html, …) from scripts/studio.html,
// each with its own title, description and address. Run by "npm run build"; run it by hand after
// changing studio.html or src/pages.js (npm run pages).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, SITE, pageUrl } from '../src/pages.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tpl = readFileSync(join(root, 'scripts/studio.html'), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

for (const [id, p] of Object.entries(PAGES)) {
  const url = SITE + pageUrl(id);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication', '@id': url + '#app', name: `CreateForPrint ${p.label} designer`, url,
        applicationCategory: 'DesignApplication', operatingSystem: 'Any (web browser)', isAccessibleForFree: true,
        description: p.description, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: { '@id': SITE + '/#org' }, isPartOf: { '@id': SITE + '/#site' },
      },
      {
        '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'CreateForPrint', item: SITE + '/' },
          { '@type': 'ListItem', position: 2, name: p.label, item: url },
        ],
      },
    ],
  };
  const html = tpl
    .replaceAll('{{TITLE}}', esc(p.title)).replaceAll('{{DESC}}', esc(p.description)).replaceAll('{{URL}}', url)
    .replaceAll('{{IMAGE}}', SITE + '/og-image.png').replaceAll('{{PRODUCT}}', id)
    .replaceAll('{{H1}}', esc(`free ${p.label.toLowerCase()} designer for 3D printing`))
    .replaceAll('{{LD}}', JSON.stringify(ld));
  mkdirSync(join(root, p.slug), { recursive: true });
  writeFileSync(join(root, p.slug, 'index.html'), html.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- Made by scripts/pages.mjs from scripts/studio.html: edit those, not this file. -->\n'));
}
// ---- the home page: a card per product
const { PRODUCTS } = await import('../src/items.js');
// the products in three headed groups, so the list reads in sets instead of one long grid
const GROUPS = [
  ['Signs and lights', ['sign', 'layered', 'birth', 'number', 'lamp', 'secret', 'projector']],
  ['For the home and desk', ['organizer', 'shelf', 'pot', 'rain', 'sprinkler', 'bookend']],
  ['Small gifts and tags', ['keepsake', 'keychain', 'magnet', 'pettag', 'plant', 'gift', 'party']],
];
const grouped = new Set(GROUPS.flatMap(g => g[1]));
const rest = Object.keys(PAGES).filter(id => !grouped.has(id));
if (rest.length) GROUPS[GROUPS.length - 1][1].push(...rest);
const card = id => { const p = PAGES[id]; return `        <a class="pcard" href="${pageUrl(id)}" data-product="${id}">
          <div class="art"><img src="/products/${id}.webp" alt="" width="320" height="240" loading="lazy" onerror="this.remove()" /></div>
          <h4>${esc(p.label)}</h4><p>${esc(p.blurb)}</p><span class="go">Start designing<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </a>`; };
const cards = GROUPS.map(([title, ids]) => `      <div class="pgroup">
        <h3>${esc(title)}</h3>
        <div class="pgrid">
${ids.filter(id => PAGES[id]).map(card).join('\n')}
        </div>
      </div>`).join('\n');
const homeLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': SITE + '/#org', name: 'CreateForPrint', url: SITE + '/', logo: SITE + '/logo.png', sameAs: ['https://github.com/bukhsyed1/createforprint'], contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', url: 'https://github.com/bukhsyed1/createforprint/issues', availableLanguage: 'en' } },
    { '@type': 'WebSite', '@id': SITE + '/#site', name: 'CreateForPrint', url: SITE + '/', publisher: { '@id': SITE + '/#org' } },
    { '@type': 'ItemList', name: 'What you can design with CreateForPrint', itemListElement: Object.entries(PAGES).map(([id, p], i) => ({ '@type': 'ListItem', position: i + 1, name: p.label, description: p.blurb, url: SITE + pageUrl(id) })) },
  ],
};
writeFileSync(join(root, 'index.html'), readFileSync(join(root, 'scripts/home.html'), 'utf8')
  .replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- Made by scripts/pages.mjs from scripts/home.html: edit those, not this file. -->\n')
  .replace('{{CARDS}}', cards).replace('{{COUNT}}', String(Object.keys(PAGES).length)).replace('{{LD}}', JSON.stringify(homeLd)));

console.log('product pages:', Object.values(PAGES).map(p => p.slug + '/').join(' '));
