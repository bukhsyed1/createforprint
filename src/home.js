import { icon, PRODUCT_ICON } from './icons.js';
// Home page: shows the designs saved in this browser under "Continue where you left off".
// Light on purpose: no 3D engine here, so the page opens instantly.
import { PAGES, pageUrl, LS } from './pages.js';
import { PRODUCTS } from './items.js';

const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const ago = t => {
  const s = (Date.now() - t) / 1000;
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} minutes ago`;
  if (s < 86400 * 1.5) return `${Math.round(s / 3600)} hours ago`;
  return `${Math.round(s / 86400)} days ago`;
};

let recent = {};
try { recent = JSON.parse(read(LS.recent) || '{}'); } catch { /* none */ }
const items = Object.keys(PAGES).filter(p => read(LS.design(p))).map(p => ({ p, t: recent[p] || 0 }));
// a design made before the product pages existed: offer the product it was last open on
try {
  const old = JSON.parse(read(LS.legacy) || 'null'), p = old && (PAGES[old.product] ? old.product : 'sign');
  if (p && !items.some(i => i.p === p)) items.push({ p, t: 0 });
} catch { /* ignore */ }
items.sort((a, b) => b.t - a.t);

if (items.length) {
  const list = document.getElementById('continue-list');
  for (const { p, t } of items) {
    const a = document.createElement('a');
    a.className = 'ccard'; a.href = pageUrl(p);
    const thumb = read(LS.thumb(p));
    const art = document.createElement('div'); art.className = 'art';
    if (thumb) { const img = new Image(); img.src = thumb; img.alt = ''; art.append(img); } else art.append(icon(PRODUCT_ICON[p], 28));
    const txt = document.createElement('div');
    const b = document.createElement('b'); b.textContent = PAGES[p].label;
    const s = document.createElement('small'); s.textContent = t ? `Edited ${ago(t)}` : 'Your saved design';
    txt.append(b, s);
    a.append(art, txt);
    list.append(a);
  }
  document.getElementById('continue').classList.remove('hidden');
}
