// Slower devices get solid panels instead of live glass blur.
if ((navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)) document.documentElement.classList.add('lite');
import { FONTS, fontById, registerPreviewFonts } from './fonts.js';
import { defaultState, migrate, getPath, setPath, STYLES, SHAPES, PRINTERS, SWATCHES, themeDeco } from './state.js';
import { MOTIFS, THEMES, oneColor } from './geom/motifs.js';
import { LACE } from './geom/lace.js';
// lace first, then one-colour decorations: they print as one solid piece with no small separate parts
const PLAIN = Object.keys(MOTIFS).filter(t => !LACE[t]);
const MOTIF_ORDER = [...Object.keys(LACE), ...PLAIN.filter(oneColor), ...PLAIN.filter(t => !oneColor(t))];
const motifLabels = () => Object.fromEntries(MOTIF_ORDER.map(k => [k, MOTIFS[k].label]));
import { PATTERNS } from './geom/patterns.js';
import { TEMPLATES } from './presets.js';
import { Viewer } from './viewer.js';
import { bambu3MF, generic3MF, stlZip, download, filamentSlots } from './export.js';
import { colorName, projectGuide, guideHTML, profileHTML, guidePDF, guideCSV, licenceInfo } from './guide.js';
import { isBambu, slicerOf, multiColour, colourNote, coloursLoaded, changerName } from './printers.js';
import { swapPlans } from './swapplan.js';
import { LAMP_SHAPES } from './geom/lamp.js';
import { LAMP_PATTERNS } from './geom/lamppatterns.js';
import { LAMP_TEMPLATES } from './lamppresets.js';
import { PRODUCTS, ITEM_IDS, isItem, ITEM_SIZE, ITEM_TEMPLATES, itemTitle } from './items.js';
import { itemTabs, itemPanels } from './itemsui.js';
import { PAGES, pageUrl, LS } from './pages.js';
import { icon, iconHTML, ICON_FOR, PRODUCT_ICON } from './icons.js';

// ------------------------------------------------------------------ state + history
// Every product has its own page (name-sign/, pot/, …), and each page keeps its own design in the
// browser, so two pages open side by side never overwrite each other. The printer is shared.
const PAGE = PAGES[document.body.dataset.product] ? document.body.dataset.product : 'sign';
const LS_FONTS = 'signstudio.fonts.v1';
let state = (() => {
  let s;
  try {
    const own = localStorage.getItem(LS.design(PAGE)), old = localStorage.getItem(LS.legacy); // designs made before the product pages
    s = own || old ? migrate(JSON.parse(own || old)) : defaultState();
    const fit = localStorage.getItem(LS.fit);
    if (fit) s = migrate({ ...s, fit: JSON.parse(fit) });
    s.product = PAGE;
    // a design saved before design IDs existed keeps the ID it gets now
    if (own && !JSON.parse(own).markId) localStorage.setItem(LS.design(PAGE), JSON.stringify(s));
  } catch { s = defaultState(); }
  s.product = PAGE;
  return s;
})();
// A small picture of the design for "Continue where you left off" on the home page. Only once the
// design has been changed (or a template loaded) on this page, so an untouched default is not shown.
let thumbTimer = 0, touched = false;
function saveThumbSoon() {
  if (!touched) return;
  clearTimeout(thumbTimer);
  thumbTimer = setTimeout(() => {
    try {
      viewer.renderer.render(viewer.scene, viewer.camera);
      const src = viewer.renderer.domElement, k = Math.min(1, 360 / Math.max(src.width, src.height));
      const c = document.createElement('canvas'); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      localStorage.setItem(LS.thumb(PAGE), c.toDataURL('image/webp', 0.8));
    } catch { /* no picture */ }
  }, 1200);
}
function saveLocal(j) {
  touched = true;
  try {
    localStorage.setItem(LS.design(PAGE), j);
    localStorage.setItem(LS.fit, JSON.stringify(state.fit));
    const recent = JSON.parse(localStorage.getItem(LS.recent) || '{}');
    recent[PAGE] = Date.now(); localStorage.setItem(LS.recent, JSON.stringify(recent));
  } catch { /* storage full or blocked */ }
}
let history = [JSON.stringify(state)], hIdx = 0;
let exporting = false;
let tab = 'style', icons = {}, lampIcons = {}, result = null, selected = -1, buildId = 0;
let customFonts = [];
let legendOpen = innerWidth > 600; // on phones the colour list starts folded so the model stays visible

const $ = s => document.querySelector(s);
const get = p => getPath(state, p);
function set(path, val, commit = true) {
  setPath(state, path, val);
  requestBuild();
  if (commit) { pushHistory(); renderPanel(); }
}
function update(fn, commit = true) { fn(state); requestBuild(); if (commit) { pushHistory(); renderPanel(); } }
function pushHistory() {
  const j = JSON.stringify(state);
  if (j === history[hIdx]) return;
  history = history.slice(0, hIdx + 1); history.push(j);
  if (history.length > 150) history.shift();
  hIdx = history.length - 1;
  if (hIdx > 0) saveLocal(j); // the first entry is just the page opening: nothing to save yet
  updateUndo();
}
function restore(j) { state = migrate(JSON.parse(j)); state.product = PAGE; selected = -1; requestBuild(); syncProduct(); renderPanel(); updateUndo(); saveLocal(JSON.stringify(state)); }
function undo() { if (hIdx > 0) restore(history[--hIdx]); }
function redo() { if (hIdx < history.length - 1) restore(history[++hIdx]); }
function updateUndo() { $('#btn-undo').disabled = hIdx <= 0; $('#btn-redo').disabled = hIdx >= history.length - 1; }
function replaceDesign(s) { pushHistory(); state = migrate(s); selected = -1; viewer.firstFit = true; markLoaded(); pushHistory(); requestBuild(true); syncProduct(); renderPanel(); }
// Every product keeps its own design side by side in one state: state.lamp is the lamp, state.organizer
// the organizer and so on. Everything else (except product and printer) is the sign.
const SHARED = ['v', 'product', 'fit', 'markId', 'lamp', ...ITEM_IDS];
const signPart = s => JSON.stringify(Object.fromEntries(Object.entries(s).filter(([k]) => !SHARED.includes(k))));
const partOf = (s, product) => (product === 'sign' ? signPart(s) : JSON.stringify(s[product]));
const clone = o => JSON.parse(JSON.stringify(o));
const ALL_PRODUCTS = Object.keys(PRODUCTS);
const nameOf = p => (PRODUCTS[p]?.label || 'design').toLowerCase();
const productOf = r => (r && (r.product === 'lamp' || isItem(r.product)) ? r.product : 'sign');
let loaded = Object.fromEntries(ALL_PRODUCTS.map(p => [p, partOf(defaultState(), p)]));
function markLoaded() { loaded = Object.fromEntries(ALL_PRODUCTS.map(p => [p, partOf(state, p)])); }
// true when a product's design has edits made since it was started, loaded or opened
const edited = product => { const p = partOf(state, product); return p !== loaded[product] && p !== partOf(defaultState(), product); };
// Put a template (or a blank design) in place of ONE product only; the other designs are kept.
function withPart(src, product) {
  const n = migrate(src);
  // the design keeps its own ID (a template or a new design gets a fresh one)
  if (product === 'sign') return { ...n, ...Object.fromEntries(SHARED.filter(k => k !== 'v' && k !== 'product' && k !== 'markId').map(k => [k, clone(state[k])])), product: 'sign', markId: n.markId };
  return { ...clone(state), product, [product]: n[product], markId: n.markId };
}
async function loadPart(src, product, what) {
  if (product !== PAGE) { // another product's design: it opens on that product's own page
    if (!(await ask(`Open it in the ${nameOf(product)} designer?`,
      `${what} is a ${nameOf(product)} design. It opens on the ${nameOf(product)} page and replaces the ${nameOf(product)} design saved there.`, 'Open it', 'Cancel'))) return false;
    openOnPage(product, src);
    return false;
  }
  if (edited(product) && !(await ask(`Replace your ${nameOf(product)}?`,
    `${what} replaces your current ${nameOf(product)} design. Your other designs are kept. You can bring it back with Undo.`, 'Replace it', 'Cancel'))) return false;
  replaceDesign(withPart(src, product));
  return true;
}

// ------------------------------------------------------------------ in-app dialogs and messages
function ask(title, text, okLabel = 'OK', cancelLabel = 'Cancel') {
  return new Promise(res => {
    let done = false;
    const finish = v => { if (done) return; done = true; closeModal(); res(v); };
    openModal(h('div', { class: 'ask' }, h('h3', {}, title), h('p', {}, text),
      h('div', { class: 'btnrow' }, btn(okLabel, () => finish(true), 'primary'), cancelLabel ? btn(cancelLabel, () => finish(false)) : null)), () => finish(false));
  });
}
// Pick one of several answers: options are { value, title, text (string or nodes) }. null = cancelled.
function choose(title, text, options, okLabel, extra = null) {
  return new Promise(res => {
    let done = false, v = options[0].value;
    const finish = x => { if (done) return; done = true; closeModal(); res(x); };
    openModal(h('div', { class: 'ask' }, h('h3', {}, title), h('p', {}, text),
      h('div', { class: 'choices' }, ...options.map((o, i) => {
        const inp = h('input', { type: 'radio', name: 'choose', ...(i ? {} : { checked: '' }) });
        inp.addEventListener('change', () => { v = o.value; });
        return h('label', {}, inp, h('span', {}, h('b', {}, o.title), h('span', {}, o.text)));
      })),
      h('div', { class: 'btnrow' }, btn(okLabel, () => finish(v), 'primary'), extra ? btn(extra.label, () => finish(extra.value)) : null, btn('Cancel', () => finish(null)))), () => finish(null));
  });
}
let toastTimer = null;
function toast(msg) {
  let t = $('#toast');
  if (!t) { t = h('div', { id: 'toast', class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
// sign <-> lamp
function syncProduct() {
  const lamp = state.product === 'lamp';
  const pr = PRODUCTS[state.product] || PRODUCTS.sign, pb = $('#product');
  pb.innerHTML = ''; pb.append(icon(PRODUCT_ICON[state.product] || 'sign', 18), h('span', {}, pr.label), icon('chevron', 14, 'ico chev'));
  if (!tabsFor().some(t => t[0] === tab)) tab = tabsFor()[0][0];
  $('#scene').classList.toggle('hidden', !lamp);
  syncScene();
  renderTabs();
}
function syncScene() {
  const sc = state.lamp.scene;
  for (const b of $('#scene').children) b.classList.toggle('on', b.dataset.scene === sc.mode || (b.dataset.scene === 'power' && sc.on));
  viewer.setLampScene(sc);
}
function setScene(key, val, commit = true) {
  state.lamp.scene[key] = val; syncScene();
  if (commit) { pushHistory(); renderPanel(); }
}

// ------------------------------------------------------------------ worker
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
const fontUrls = Object.fromEntries(FONTS.map(f => [f.id, f.url]));
worker.postMessage({ type: 'init', fontUrls });
let busyTimer = null;
// While a new build runs the preview shows the previous design, so it is marked as updating
// and export is locked until the preview matches the current settings.
const exportLabel = t => { const b = $('#btn-export'); b.firstChild.textContent = t; b.querySelector('.long').hidden = t !== 'Export'; };
function setStale(on, now = false) {
  clearTimeout(busyTimer);
  $('#btn-export').disabled = on || exporting;
  $('#btn-export').title = on ? 'Wait for the preview to finish updating' : '';
  if (!on) { $('#busy').classList.add('hidden'); $('.stage').classList.remove('stale'); if (!exporting) exportLabel('Export'); return; }
  const show = () => { $('#busy').classList.remove('hidden'); $('.stage').classList.add('stale'); exportLabel('Preparing…'); };
  if (now) show(); else busyTimer = setTimeout(show, 150);
}
function requestBuild(big = false) {
  buildId++;
  worker.postMessage({ type: 'build', id: buildId, state: JSON.parse(JSON.stringify(state)) });
  setStale(true, big);
}
// After a font change, check whether fewer decorations fit; if so, ask instead of quietly dropping them.
let fontCheck = null;
function pickFont(path, id) {
  const before = state.product === 'sign' && !state.deco.manual ? result?.placements?.length || 0 : 0;
  set(path, id);
  fontCheck = before ? { before, id: buildId } : null;
}
async function checkFont() {
  if (!fontCheck) return;
  if (fontCheck.id !== buildId) { if (fontCheck.id < buildId) fontCheck = null; return; }
  const { before } = fontCheck; fontCheck = null;
  const after = result.placements?.length || 0;
  if (after >= before) return;
  const keep = await ask('Some decorations no longer fit',
    `With this font only ${after} of the ${before} decorations fit on the sign. Go back to the previous font to keep them all, or keep the new font with fewer decorations (you can also make the decorations smaller in the Decor tab).`,
    'Go back to previous font', 'Keep new font');
  if (keep) undo();
}
worker.onmessage = ev => {
  const m = ev.data;
  if (m.type === 'ready') {
    icons = m.icons; lampIcons = m.lampIcons || {};
    loadCustomFonts();
    renderPanel();
    requestBuild();
  } else if (m.type === 'result') {
    result = m.result; result.id = m.id;
    $('.stage').classList.remove('loading');
    if (m.id === buildId) setStale(false);
    const bed = bedSize();
    viewer.lampScene = { ...state.lamp.scene };
    viewer.setResult(result, bed);
    viewer.setSelected(selected);
    $('#status').textContent = `Updated in ${(result.ms / 1000).toFixed(1)} s`;
    const s = result.size;
    const nParts = result.pieces.reduce((a, p) => a + p.parts.length, 0);
    $('#dims').textContent = s ? `${s[0].toFixed(0)} × ${s[1].toFixed(0)} × ${s[2].toFixed(0)} mm · ${result.pieces.length} piece${result.pieces.length > 1 ? 's' : ''} · ${nParts} parts · ${result.plates} plate${result.plates > 1 ? 's' : ''}` : '';
    renderLegend();
    if (sizeSet && result.id >= sizeSet.id) sizeSet = null;
    const orng = $('#overall-rng'), onum = $('#overall-num');
    if (orng && document.activeElement !== orng && document.activeElement !== onum) { const hv = Math.round(overallNow()); orng.value = hv; onum.value = hv; }
    if ($('#overall-dims')) $('#overall-dims').textContent = overallDims();
    renderWarnings();
    checkFixing();
    if (tab === 'joints' || tab === 'printer' || tab === 'lcolors' || (tab === 'decor' && selected >= 0)) renderPanel();
    checkFont();
    checkAutoFit();
    if (m.id === buildId) saveThumbSoon();
  } else if (m.type === 'error') {
    if (m.id === buildId) { clearTimeout(busyTimer); $('#busy').classList.add('hidden'); $('.stage').classList.remove('stale'); } // export stays locked: the preview is not this design
    $('#status').textContent = 'Could not build this design';
    $('#warnings').innerHTML = `<div>${iconHTML('alert', 16)}<span>${m.message}. Try undo (Ctrl+Z).</span></div>`;
  } else if (m.type === 'fontok') {
    requestBuild(); renderPanel();
  } else if (m.type === 'fonterr') {
    notice('That font could not be used', `The file could not be read (${m.message}). Use a .ttf, .otf or .woff font file, or pick one of the fonts in the list.`);
  }
};
const bedSize = () => ({ w: state.fit.bedW, d: state.fit.bedD });

// ------------------------------------------------------------------ viewer
const viewer = new Viewer($('#viewport'), {
  onSelectMotif: i => { selected = i; viewer.setSelected(i); if (i >= 0 && tab !== 'decor') tab = 'decor'; renderTabs(); renderPanel(); },
  onMoveMotif: (i, dx, dy) => {
    ensureManual();
    const it = state.deco.items[i]; if (!it) return;
    it.x += dx; it.y += dy;
    requestBuild(); pushHistory(); renderPanel();
  },
});
function ensureManual() {
  if (!state.deco.manual && result) { state.deco.manual = true; state.deco.items = result.placements.map(p => ({ ...p })); }
}

// ------------------------------------------------------------------ small UI kit
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
  return el;
}
function sec(title, ...kids) {
  const el = h('div', { class: 'sec' }, title ? h('div', { class: 'sec-title' }, ...[].concat(title)) : null, ...kids);
  // a group of option cards straight under the title takes the section's name
  if (typeof title === 'string') for (const c of el.children) if (c.classList.contains('cards') && !c.getAttribute('aria-label')) c.setAttribute('aria-label', title);
  return el;
}
const hint = t => h('div', { class: 'hint' }, t);
let uidN = 0;
const uid = () => 'c' + (++uidN);
// A row's label names its control: inputs get for/id, groups of cards or buttons get aria-label.
function row(label, ctrl, right) {
  const lab = h('label', {}, h('span', {}, label), right || '');
  if (ctrl?.nodeType && typeof label === 'string') {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(ctrl.tagName)) { ctrl.id ||= uid(); lab.htmlFor = ctrl.id; }
    else if (!ctrl.getAttribute('aria-label')) ctrl.setAttribute('aria-label', label);
  }
  return h('div', { class: 'row' }, lab, ctrl);
}

function slider(label, path, min, max, step = 1, unit = 'mm', opts = {}) {
  const v = opts.value ?? get(path);
  const id = uid(), name = typeof label === 'string' ? label : '';
  const rng = h('input', { type: 'range', min, max, step, value: +(+v).toFixed(2), 'aria-label': name || null });
  // typed numbers may go past the slider only where the slider says so (hardMin / hardMax)
  const lo = opts.hardMin ?? min, hi = opts.hardMax ?? max;
  const num = h('input', { type: 'number', id, step, min: opts.clamp === false ? null : lo, max: opts.clamp === false ? null : hi, value: +(+v).toFixed(2) });
  const apply = (x, commit) => {
    let n = parseFloat(x); if (isNaN(n)) return;
    n = Math.round(n * 100) / 100; // no long float tails like 0.6000000238
    if (opts.clamp !== false) {
      const c = Math.min(hi, Math.max(lo, n));
      if (c !== n && commit) toast(`${name || 'That value'} goes from ${lo} to ${hi} ${unit}`.trim() + `, so it was set to ${c}.`);
      n = c;
    }
    rng.value = n; num.value = +n.toFixed(2);
    if (opts.onSet) opts.onSet(n, commit); else set(path, n, commit);
  };
  rng.addEventListener('input', () => apply(rng.value, false));
  rng.addEventListener('change', () => apply(rng.value, true));
  num.addEventListener('change', () => apply(num.value, true));
  return h('div', { class: 'row' }, h('label', { for: id }, label),
    h('div', { class: 'slider' }, rng, h('div', { class: 'num' }, num, h('span', {}, unit))),
    opts.hint ? hint(opts.hint) : null);
}
// ---- one slider that makes the whole sign (or lamp) bigger or smaller ----
// It scales every size setting together. Thickness, walls, fit gaps and the LED puck stay as they are,
// so the result still prints and fits together.
function sizeTargets() {
  const t = [], add = (o, k, min = -Infinity, max = Infinity) => { if (o && typeof o[k] === 'number') t.push({ o, k, min, max, v: o[k] }); };
  if (state.product === 'lamp') {
    const L = state.lamp;
    // never narrower than the twist-lock base needs
    const ms = resultMatches() && result.lamp?.minScale || 0;
    add(L, 'width', Math.max(70, Math.ceil(L.width * ms)), 220); add(L, 'depth', Math.max(70, Math.ceil(L.depth * ms)), 220); add(L, 'height', 60, 300); add(L, 'corner', 3, 40);
    add(L, 'marginTop', 0, 40); add(L, 'marginBottom', 0, 40); add(L, 'scale', 0.5, 2.5); add(L.text, 'size', 8, 100);
  } else if (isItem(state.product)) {
    const o = state[state.product];
    for (const [k, mn, mx] of ITEM_SIZE[state.product].keys) add(o, k, mn, mx);
  } else {
    add(state.letter, 'height', 40, 900); add(state.letter, 'backing', 1.5, 15);
    add(state.mount, 'spacing', 20, 400); add(state.mount, 'fromTop', 5, 200); add(state.styleOpts, 'cell', 4, 40);
    for (const n of state.names) { add(n, 'size', 8, 900); add(n, 'x'); add(n, 'y'); }
    for (const it of state.deco.items || []) { add(it, 'x'); add(it, 'y'); add(it, 'size'); }
  }
  return t;
}
const scaleTargets = (t, k) => { for (const e of t) e.o[e.k] = Math.round(Math.min(e.max, Math.max(e.min, e.v * k)) * 100) / 100; };
let sizeSet = null; // the height the user just asked for, shown until the new preview arrives
const resultMatches = () => !!result && productOf(result) === state.product;
function overallNow() {
  if (sizeSet && (!result || result.id < sizeSet.id)) return sizeSet.h;
  if (isItem(state.product)) {
    const d = ITEM_SIZE[state.product], o = state[state.product];
    return d.dim != null && resultMatches() && result.size ? result.size[d.dim] : o[d.keys[0][0]];
  }
  if (resultMatches() && result.size) return state.product === 'lamp' ? result.size[2] : result.size[1];
  return state.product === 'lamp' ? state.lamp.height + 11 : state.letter.height;
}
function overallDims() {
  if (!resultMatches() || !result.size) return '';
  const [w, d, z] = result.size;
  if (isItem(state.product)) return `${w.toFixed(0)} wide × ${d.toFixed(0)} deep × ${z.toFixed(0)} mm tall`;
  return state.product === 'lamp' ? `${w.toFixed(0)} × ${d.toFixed(0)} mm, ${z.toFixed(0)} mm tall` : `${w.toFixed(0)} × ${d.toFixed(0)} mm, ${z.toFixed(0)} mm thick`;
}
function overallSize() {
  const lamp = state.product === 'lamp';
  const item = isItem(state.product) ? ITEM_SIZE[state.product] : null;
  const [min, max] = item ? item.range : lamp ? [60, 330] : [40, 900];
  const v0 = Math.round(overallNow());
  const rng = h('input', { type: 'range', id: 'overall-rng', min, max, step: 1, value: v0 });
  const num = h('input', { type: 'number', id: 'overall-num', step: 1, value: v0 });
  let snap = null, h0 = v0;
  const apply = (x, commit) => {
    const n = Math.min(max, Math.max(min, Math.round(parseFloat(x)))); if (isNaN(n)) return;
    if (!snap) { snap = sizeTargets(); h0 = overallNow() || n; }
    scaleTargets(snap, n / h0);
    rng.value = n; num.value = n;
    requestBuild();
    sizeSet = { h: n, id: buildId };
    if (commit) { snap = null; pushHistory(); }
  };
  rng.addEventListener('input', () => apply(rng.value, false));
  rng.addEventListener('change', () => apply(rng.value, true));
  num.addEventListener('change', () => apply(num.value, true));
  return sec('Overall size',
    h('div', { class: 'row' }, h('label', {}, item ? item.label : lamp ? 'Height of the whole lamp' : 'Height of the whole sign'),
      h('div', { class: 'slider' }, rng, h('div', { class: 'num' }, num, h('span', {}, 'mm')))),
    hint(h('span', { id: 'overall-dims' }, overallDims())),
    hint(item ? 'Makes the whole design bigger or smaller. Walls, thickness and shelf spacing stay the same, so it still prints well.' : lamp ? 'Makes the whole lamp bigger or smaller: shape, pattern and text together. The walls, the fit between the parts and the LED puck stay the same.'
      : 'Makes the whole sign bigger or smaller: letter, names and decorations together. The thickness and the fit between the pieces stay the same.'),
    h('div', { class: 'btnrow' }, btn('Fit my printer', fitPrinter)));
}
// shrink the design so every piece fits the chosen printer (it never makes it bigger)
// ---- warnings with a Fix button ----
// The builders say how to fix each problem they can (see warnFix in build.js). A fix is applied, and if
// the same warning comes back (a first step was not enough), applied again, up to 4 times.
function renderWarnings() {
  const box = $('#warnings'); box.innerHTML = '';
  const fixes = result.fixes || [];
  for (const w of [...new Set(result.warnings)].slice(0, 4)) {
    const f = fixes.find(x => x.text === w);
    box.append(h('div', { class: f?.info ? 'note' : '' }, icon(f?.info ? 'info' : 'alert', 16), h('span', {}, w),
      f && !f.info ? h('button', { class: 'fixbtn', onclick: () => applyFix(f) }, 'Fix: ' + (f.label || 'fix it')) : null));
  }
}
const fixKey = text => text.replace(/[\d.,×]+/g, '#');
let fixing = null;
function doFix(f) {
  if (f.scale) { scaleTargets(sizeTargets(), f.scale); sizeSet = null; }
  if (f.set) for (const [p, v] of Object.entries(f.set)) setPath(state, p, v);
  requestBuild(); pushHistory(); renderPanel();
}
function applyFix(f) { fixing = { key: fixKey(f.text), tries: 1, label: f.label }; doFix(f); }
function checkFixing() {
  if (!fixing || result.id !== buildId) return;
  const f = (result.fixes || []).find(x => !x.info && fixKey(x.text) === fixing.key);
  if (!f) { toast('Fixed'); fixing = null; return; }
  if (fixing.tries >= 4) { fixing = null; toast('That could not be fixed completely. Try Undo, or change the setting by hand.'); return; }
  fixing.tries++; doFix(f);
}

// how much the current design must shrink to fit the printer (1 or more = it fits)
function fitFactor() {
  const P = PRINTERS[state.fit.printer] || PRINTERS.custom, bw = state.fit.bedW - 12, bd = state.fit.bedD - 12;
  const [w, d] = result.size;
  if (isItem(state.product)) return result.itemFit ?? 1;
  if (state.product === 'lamp') {
    const L = state.lamp, tall = L.height + (L.cap.type === 'sleeve' || L.cap.type === 'none' ? 0 : L.cap.thick);
    return Math.min(Math.min(bw, bd) / Math.max(w, d), ((state.fit.bedH || P.h) - 5) / tall);
  }
  return Math.max(Math.min(bw / w, bd / d), Math.min(bw / d, bd / w));
}
function shrinkToFit(k) {
  const P = PRINTERS[state.fit.printer] || PRINTERS.custom;
  scaleTargets(sizeTargets(), k * 0.98);
  sizeSet = null; requestBuild(); pushHistory(); renderPanel();
  toast(`Made ${Math.round((1 - k * 0.98) * 100)}% smaller so it fits the ${state.fit.printer === 'custom' ? 'printer' : P.brand + ' ' + P.model} without being cut into pieces`);
}
function fitPrinter() {
  if (!resultMatches() || !result.size) { toast('Wait for the preview to finish, then try again'); return; }
  const k = fitFactor();
  if (k >= 0.995) { toast(state.product === 'sign' ? 'It already fits on one plate' : 'It already fits your printer'); return; }
  shrinkToFit(k);
}
// After picking a printer, a template, a new design or the other product, the design is shrunk (never
// grown) until it fits the printer, so nothing gets cut into joined pieces unless the user makes it
// bigger on purpose. Checked on the next preview (and again, in case a first shrink was not quite enough).
let autoFit = 0;
const fitSoon = () => { autoFit = 3; };
function checkAutoFit() {
  if (!autoFit || result.id !== buildId || !resultMatches() || !result.size) return;
  autoFit--;
  const k = fitFactor();
  if (k < 0.995) shrinkToFit(k); else autoFit = 0;
}
function toggle(label, path, opts = {}) {
  const inp = h('input', { type: 'checkbox', 'aria-label': typeof label === 'string' ? label : null }); inp.checked = !!get(path);
  inp.addEventListener('change', () => (opts.onSet ? opts.onSet(inp.checked) : set(path, inp.checked)));
  return h('div', { class: 'row' }, h('label', {}, h('span', {}, label), h('span', { class: 'switch' }, inp, h('span'))), opts.hint ? hint(opts.hint) : null);
}
function segmented(path, options, opts = {}) {
  const cur = opts.value !== undefined ? opts.value : get(path);
  return h('div', { class: 'seg ' + (opts.full === false ? '' : 'full') },
    Object.entries(options).map(([val, lab]) => h('button', {
      class: String(cur) === String(val) ? 'on' : '', 'aria-pressed': String(String(cur) === String(val)),
      onclick: () => { const v = typeof cur === 'number' ? Number(val) : val; opts.onSet ? opts.onSet(v) : set(path, v); },
    }, lab)));
}
function selectBox(path, options, opts = {}) {
  const s = h('select', { class: 'sel' }, Object.entries(options).map(([v, l]) => h('option', { value: v }, l)));
  s.value = get(path);
  s.addEventListener('change', () => (opts.onSet ? opts.onSet(s.value) : set(path, s.value)));
  return s;
}
function textInput(path, opts = {}) {
  const i = h('input', { class: 'txt', value: get(path), maxlength: opts.max || 40, placeholder: opts.placeholder || '', 'aria-label': opts.label || null });
  let t = null;
  // save the typed text as an undo step (and to storage) once typing pauses, not only when the box loses focus
  i.addEventListener('input', () => { set(path, i.value, false); clearTimeout(t); t = setTimeout(pushHistory, 700); });
  i.addEventListener('change', () => { clearTimeout(t); set(path, i.value, true); });
  return i;
}
function colorPicker(path, opts = {}) {
  const cur = (get(path) || opts.value || '').toLowerCase();
  const put = opts.onSet || set;
  const custom = h('input', { type: 'color', class: 'sw-custom', value: cur || '#ffffff', title: 'Any colour…', 'aria-label': 'Pick any colour' });
  custom.addEventListener('input', () => put(path, custom.value, false));
  custom.addEventListener('change', () => put(path, custom.value, true));
  return h('div', { class: 'swatches' },
    opts.allowNone ? h('button', { class: 'sw-none' + (!cur ? ' on' : ''), 'aria-pressed': String(!cur), onclick: () => put(path, '') }, opts.noneLabel || 'Same') : null,
    (opts.swatches || SWATCHES).map(c => h('button', { class: 'sw' + (cur === c ? ' on' : ''), style: { background: c }, title: colorName(c), 'aria-label': colorName(c), 'aria-pressed': String(cur === c), onclick: () => put(path, c) })),
    custom);
}
// The font button shows the font's own name, written in that font.
function fontButton(path, sample, textPath) {
  const f = allFonts().find(x => x.id === get(path)) || FONTS[0];
  return h('button', { class: 'fontbtn', title: 'Change font', onclick: () => openFontPicker(path, textPath ? get(textPath) || sample : sample) },
    h('span', { style: { fontFamily: `pv-${f.id}` } }, f.label), h('small', {}, 'Change font ▾'));
}
function cards(path, options, iconFn, cls = '', onPick = null) {
  const cur = get(path);
  return h('div', { class: 'cards ' + cls, role: 'group' }, Object.entries(options).map(([id, label]) =>
    h('button', { class: 'card' + (cur === id ? ' on' : ''), 'aria-pressed': String(cur === id), onclick: () => (onPick ? onPick(id) : set(path, id)) }, iconFn ? iconFn(id) : null, typeof label === 'string' ? label : label.label)));
}
function stepper(val, onSet, min = 0, max = 40) {
  return h('span', { class: 'stepper' },
    h('button', { onclick: () => onSet(Math.max(min, val - 1)) }, '−'), h('span', {}, String(val)),
    h('button', { onclick: () => onSet(Math.min(max, val + 1)) }, '+'));
}
const btn = (label, onclick, cls = '') => h('button', { class: 'mini ' + cls, onclick }, label);

// ------------------------------------------------------------------ icons
const svgNS = 'http://www.w3.org/2000/svg';
function svg(viewBox, inner) { const s = document.createElementNS(svgNS, 'svg'); s.setAttribute('viewBox', viewBox); s.innerHTML = inner; return s; }
function motifIcon(type) {
  const layers = icons[type];
  if (!layers) return svg('0 0 10 10', '');
  const cols = state.deco.colors[type] || MOTIFS[type].colors;
  const paths = layers.map(l => {
    const d = l.polys.map(p => 'M' + p.map(([x, y]) => `${(x).toFixed(3)},${(-y).toFixed(3)}`).join('L') + 'Z').join('');
    const c = cols[l.role] || '#999';
    return `<path d="${d}" fill="${c}" fill-rule="evenodd" stroke="#0003" stroke-width="0.02"/>`;
  }).join('');
  return svg('-0.58 -0.58 1.16 1.16', paths);
}
function styleIcon(id) {
  const c = state.letter.color, c2 = state.styleOpts.secondColor;
  const t = (attrs) => `<text x="24" y="40" text-anchor="middle" font-size="42" font-family="pv-fredoka-700, sans-serif" ${attrs}>A</text>`;
  const map = {
    solid: t(`fill="${c}"`),
    layered: t(`fill="${c2}" stroke="${c2}" stroke-width="7" stroke-linejoin="round"`) + t(`fill="${c}" stroke="#0002"`),
    framed: t(`fill="${c2}" stroke="${c}" stroke-width="4" paint-order="stroke"`),
    bubble: `<defs><radialGradient id="g1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${c}"/></radialGradient></defs>` + t(`fill="url(#g1)" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"`),
    pattern: `<defs><pattern id="hx" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2" fill="#fff"/></pattern></defs>` + t(`fill="${c}"`) + t(`fill="url(#hx)"`),
    outline: t(`fill="${c2}" stroke="${c}" stroke-width="2"`),
    shadowbox: t(`fill="${c2}" stroke="${c}" stroke-width="3.5"`) + `<text x="24" y="33" text-anchor="middle" font-size="9" fill="#333" font-family="pv-pacifico">abc</text>`,
    led: `<defs><filter id="gl"><feGaussianBlur stdDeviation="2.4"/></filter></defs>` + t(`fill="#ffe680" filter="url(#gl)"`) + t(`fill="#fffbe6" stroke="${c}" stroke-width="1.5"`),
    giftbox: t(`fill="${c}"`) + `<rect x="21" y="8" width="6" height="34" fill="#f2c230"/><circle cx="20" cy="8" r="4" fill="none" stroke="#f2c230" stroke-width="2"/><circle cx="28" cy="8" r="4" fill="none" stroke="#f2c230" stroke-width="2"/>`,
  };
  return svg('0 0 48 48', map[id] || '');
}
function shapeIcon(id) {
  const c = state.letter.color;
  const map = {
    letter: `<text x="24" y="40" text-anchor="middle" font-size="40" font-family="pv-fredoka-700" fill="${c}">${(state.letter.char || 'A')[0]}</text>`,
    heart: `<path d="M24 41 C6 28 4 16 13 11 C19 8 23 12 24 15 C25 12 29 8 35 11 C44 16 42 28 24 41Z" fill="${c}"/>`,
    circle: `<circle cx="24" cy="24" r="17" fill="${c}"/>`,
    rect: `<rect x="5" y="11" width="38" height="26" rx="6" fill="${c}"/>`,
    star: `<path d="M24 5 L29 18 L43 18 L32 27 L36 41 L24 33 L12 41 L16 27 L5 18 L19 18Z" fill="${c}"/>`,
    cloud: `<path d="M12 36 A8 8 0 0 1 12 20 A11 11 0 0 1 33 16 A9 9 0 0 1 37 36Z" fill="${c}"/>`,
    hexagon: `<path d="M24 5 L40 14 L40 34 L24 43 L8 34 L8 14Z" fill="${c}"/>`,
    shield: `<path d="M9 7 H39 V22 C39 33 31 39 24 43 C17 39 9 33 9 22Z" fill="${c}"/>`,
    none: `<text x="24" y="32" text-anchor="middle" font-size="17" font-family="pv-pacifico" fill="${c}" stroke="#333" stroke-width="0.6">Ana</text>`,
  };
  return svg('0 0 48 48', map[id] || '');
}
function patternIcon(id) {
  if (id === 'none') return svg('0 0 48 48', '<rect x="6" y="6" width="36" height="36" rx="6" fill="#e6e9ef"/>');
  const p = {
    honeycomb: '<path d="M0 3 L3 0 L7 0 L10 3 L7 6 L3 6Z" fill="none" stroke="#555" stroke-width="1"/>',
    circles: '<circle cx="5" cy="5" r="3" fill="#555"/>', diamonds: '<path d="M5 1 L9 5 L5 9 L1 5Z" fill="#555"/>',
    squares: '<rect x="1.5" y="1.5" width="7" height="7" fill="#555"/>', stripes: '<rect x="0" y="0" width="4" height="10" fill="#555"/>',
    grid: '<path d="M5 1 L9 5 L5 9 L1 5Z" fill="#555"/>', waves: '<path d="M0 5 Q2.5 1 5 5 T10 5" fill="none" stroke="#555" stroke-width="2"/>',
    stars: '<path d="M5 1 L6 4 L9 4 L6.5 6 L7.5 9 L5 7 L2.5 9 L3.5 6 L1 4 L4 4Z" fill="#555"/>',
    hearts: '<path d="M5 8.5 C1 6 1 2.5 3 2 C4 1.8 4.8 2.5 5 3.3 C5.2 2.5 6 1.8 7 2 C9 2.5 9 6 5 8.5Z" fill="#555"/>',
    triangles: '<path d="M1 9 L5 1 L9 9Z" fill="#555"/>',
    halftone: '<circle cx="2.5" cy="2.5" r="1" fill="#555"/><circle cx="7.5" cy="7.5" r="2.2" fill="#555"/>',
    bolts: '<path d="M6 0.5 L2.5 5.5 H5 L4 9.5 L7.5 4.5 H5Z" fill="#555"/>', chevrons: '<path d="M0.5 7 L5 3 L9.5 7 L9.5 9 L5 5 L0.5 9Z" fill="#555"/>',
    scales: '<path d="M0 10 A5 5 0 0 1 10 10 Z" fill="none" stroke="#555" stroke-width="1.2"/><path d="M-5 5 A5 5 0 0 1 5 5 M5 5 A5 5 0 0 1 15 5" fill="none" stroke="#555" stroke-width="1.2"/>',
  }[id] || '';
  if (id === 'web') return svg('0 0 48 48', '<rect x="6" y="6" width="36" height="36" rx="6" fill="#e6e9ef"/><g stroke="#555" stroke-width="1.4" fill="none">' + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M24 24 L${(24 + 19 * Math.cos(a)).toFixed(1)} ${(24 + 19 * Math.sin(a)).toFixed(1)}"/>`; }).join('') + [6, 11, 16].map(r => '<path d="' + Array.from({ length: 9 }, (_, i) => { const a = i * Math.PI / 4; return `${i ? 'Q' + (24 + r * 0.8 * Math.cos(a - Math.PI / 8)).toFixed(1) + ' ' + (24 + r * 0.8 * Math.sin(a - Math.PI / 8)).toFixed(1) + ' ' : 'M'}${(24 + r * Math.cos(a)).toFixed(1)} ${(24 + r * Math.sin(a)).toFixed(1)}`; }).join(' ') + '"/>').join('') + '</g>');
  return svg('0 0 48 48', `<defs><pattern id="p-${id}" width="10" height="10" patternUnits="userSpaceOnUse">${p}</pattern></defs><rect x="6" y="6" width="36" height="36" rx="6" fill="#e6e9ef"/><rect x="6" y="6" width="36" height="36" rx="6" fill="url(#p-${id})"/>`);
}
function emojiIcon(e) { // option-card icons: one line set, no emoji
  if (!ICON_FOR[e] && import.meta.env?.DEV) console.warn('No icon for option emoji', e);
  return icon(ICON_FOR[e] || 'circle', 28, 'ico card-ico');
}

// ------------------------------------------------------------------ fonts
const allFonts = () => [...FONTS, ...customFonts];
function openFontPicker(path, sample) {
  const cur = get(path);
  const list = h('div', { class: 'fontlist' }, allFonts().map(f => h('button', {
    class: f.id === cur ? 'on' : '', style: { fontFamily: `pv-${f.id}` },
    onclick: () => { closeModal(); pickFont(path, f.id); },
  }, sample || 'Abc', h('small', {}, f.label + (f.kind === 'script' ? ' · script' : f.kind === 'custom' ? ' · your font' : '')))));
  openModal(h('div', {},
    h('h3', {}, 'Choose a font'),
    h('div', { class: 'hint' }, 'Script fonts join their letters and look great for names. Bold fonts are best for the big letter.'),
    h('div', { class: 'btnrow' }, btn('＋ Use my own font file (.ttf / .otf / .woff)', () => { fontTarget = path; closeModal(); $('#file-font').click(); }, 'primary'), btn('Close', closeModal)),
    list));
}
let fontTarget = null;
$('#file-font').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  const buf = await file.arrayBuffer();
  const id = 'custom-' + file.name.replace(/\W+/g, '-').toLowerCase();
  addCustomFont(id, file.name.replace(/\.\w+$/, ''), buf, true);
  if (fontTarget) set(fontTarget, id);
});
function addCustomFont(id, label, buf, persist) {
  if (!customFonts.find(f => f.id === id)) customFonts.push({ id, label, kind: 'custom' });
  const ff = new FontFace(`pv-${id}`, buf.slice(0));
  ff.load().then(x => document.fonts.add(x)).catch(() => {});
  worker.postMessage({ type: 'font', id, buffer: buf.slice(0) });
  if (persist) {
    try {
      const saved = JSON.parse(localStorage.getItem(LS_FONTS) || '[]').filter(f => f.id !== id);
      let bin = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode(...u.subarray(i, i + 8192));
      saved.push({ id, label, b64: btoa(bin) });
      localStorage.setItem(LS_FONTS, JSON.stringify(saved));
    } catch { /* storage full: font works for this session only */ }
  }
}
function loadCustomFonts() {
  try {
    for (const f of JSON.parse(localStorage.getItem(LS_FONTS) || '[]')) {
      const bin = atob(f.b64), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      addCustomFont(f.id, f.label, u.buffer, false);
    }
  } catch { /* ignore */ }
}

// ------------------------------------------------------------------ modal
let modalClose = null; // called when a dialog is dismissed without choosing (backdrop click or Escape)
let modalReturn = null;
function openModal(content, onDismiss = null) {
  const b = $('#modal-body'), wasOpen = !$('#modal').classList.contains('hidden');
  b.innerHTML = ''; b.append(content); modalClose = onDismiss;
  if (!wasOpen) modalReturn = document.activeElement;
  const t = b.querySelector('h3'); if (t) { t.id ||= 'modal-title'; $('.modal-box').setAttribute('aria-labelledby', t.id); }
  $('#modal').classList.remove('hidden');
  (b.querySelector('.btn.primary, button.primary, input, button') || $('#modal-x')).focus({ preventScroll: true });
}
function closeModal() {
  if ($('#modal').classList.contains('hidden')) return;
  $('#modal').classList.add('hidden'); const f = modalClose; modalClose = null;
  modalReturn?.focus?.({ preventScroll: true }); modalReturn = null;
  if (f) f();
}
$('#modal-x').addEventListener('click', closeModal);
// keep Tab inside the open dialog
$('#modal').addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const f = [...$('.modal-box').querySelectorAll('button, a[href], input, select, textarea')].filter(x => !x.disabled && x.offsetParent);
  if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
  else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
});
// A message with one button, in place of the browser's alert().
function notice(title, text) { return ask(title, text, 'OK', null); }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

// ------------------------------------------------------------------ panels
const TABS = [
  ['style', '🎨', 'Style'], ['letter', '🔤', 'Letter'], ['names', '✍️', 'Names'], ['decor', '⭐', 'Decor'],
  ['texture', '▦', 'Texture'], ['light', '💡', 'Light'], ['mount', '📌', 'Mount'], ['stand', '🪧', 'Stand'],
  ['joints', '🧩', 'Joints'], ['printer', '🖨️', 'Printer'],
];
const LAMP_TABS = [
  ['lshape', '🏮', 'Shape'], ['lpattern', '✨', 'Pattern'], ['ltext', '✍️', 'Text'], ['lcolors', '🎨', 'Colors'],
  ['lkit', '💡', 'LED & base'], ['lcap', '🎩', 'Top'], ['printer', '🖨️', 'Printer'],
];
const tabsFor = () => (isItem(state.product) ? itemTabs(state.product) : state.product === 'lamp' ? LAMP_TABS : TABS);
function renderTabs() {
  const nav = $('#tabs'); nav.innerHTML = '';
  for (const [id, , label] of tabsFor()) nav.append(h('button', { class: tab === id ? 'on' : '', 'aria-pressed': tab === id ? 'true' : 'false', onclick: () => { tab = id; renderTabs(); renderPanel(); } }, label));
}

const P = {};
P.style = () => [
  h('h2', {}, 'Style'), h('p', { class: 'sub' }, 'Pick how the sign is built. Everything else can be changed in the other tabs.'),
  overallSize(),
  sec('Build style', cards('style', Object.fromEntries(Object.entries(STYLES).map(([k, v]) => [k, v.label])), styleIcon, '', pickStyle), hint(STYLES[state.style].hint)),
  sec('How it prints', cards('assembly.mode', { pieces: 'Fit-together pieces', multicolor: 'One multi-colour print' }, id => emojiIcon(id === 'pieces' ? '🧩' : '🌈')),
    state.assembly.mode === 'pieces'
      ? [hint('Each colour prints on its own plate (no AMS needed), then the names and decorations press into pockets in the letter.'),
        slider('Pocket depth', 'assembly.depth', 1, 10, 0.5), slider('Fit clearance', 'assembly.tol', 0.05, 0.4, 0.05),
        toggle('Print the letter face down (smooth front)', 'assembly.faceDown')]
      : [hint('Everything prints in one go with the AMS changing colours. Uses more filament for colour changes.'),
        multiColour(state.fit) ? null : h('div', { class: 'callout' }, colourNote(state.fit))]),
  sec('Base height', slider(state.letter.shape === 'none' ? 'Height of the backing' : 'Height of the letter / shape', 'letter.depth', 2, 80, 0.5, 'mm',
    { hint: `How tall the base stands under the names. Lower uses less filament and prints faster; 6–10 mm is plenty for a desk or shelf sign.${state.assembly.mode === 'pieces' ? ` Keep it at least ${(state.assembly.depth + 1.5).toFixed(1)} mm for the ${state.assembly.depth} mm pockets.` : ''}` })),
  sec('Background shape', cards('letter.shape', SHAPES, shapeIcon)),
  sec('Decoration theme', themeCards()),
  sec('Names', segmented('nameCount', { 1: 'One name', 2: 'Two names', 3: 'Three names' })),
  sec('Main colors',
    row(state.style === 'giftbox' ? 'Box' : 'Letter / shape', colorPicker('letter.color')),
    // the style's own second part (lid, diffuser, backing, face, floor or inside)
    ...secondColorRow(),
    ...[0, 1, 2].slice(0, state.nameCount).map(i => row(`Name ${i + 1}`, colorPicker(`names.${i}.color`)))),
];
function secondColorRow() {
  const st = state.style, so = state.styleOpts;
  const label = { giftbox: 'Lid', led: 'Diffuser', layered: 'Backing', framed: 'Face', shadowbox: 'Inside', pattern: 'Floor', outline: 'Floor' }[st];
  if (!label || (st === 'pattern' && so.through) || (st === 'outline' && !so.floor)) return [];
  return [row(label, colorPicker(st === 'giftbox' || st === 'led' ? 'styleOpts.lidColor' : 'styleOpts.secondColor'))];
}
// Two-tone: the inner face must contrast with the names on it, or they disappear into it
function pickStyle(id) {
  fitSoon();
  update(s => {
    s.style = id;
    if (id !== 'framed') return;
    const used = [s.letter.color, ...s.names.slice(0, s.nameCount).map(n => n.color)].map(c => c.toLowerCase());
    if (used.includes(s.styleOpts.secondColor.toLowerCase())) s.styleOpts.secondColor = ['#1f4e79', '#2e2a4f', '#f2c230', '#e8505b'].find(c => !used.includes(c)) || '#1f4e79';
  });
}
function themeCards() {
  return h('div', { class: 'cards four' }, Object.entries(THEMES).map(([id, t]) => {
    const f = t.features[0]?.type || Object.keys(t.counts)[0];
    return h('button', { class: 'card' + (state.deco.theme === id ? ' on' : ''), onclick: () => update(s => { s.deco = themeDeco(id, s.deco); selected = -1; }) },
      f ? motifIcon(f) : svg('0 0 48 48', '<circle cx="24" cy="24" r="14" fill="none" stroke="#bbb" stroke-width="2" stroke-dasharray="4 3"/>'), t.label);
  }));
}

P.letter = () => {
  const L = state.letter, so = state.styleOpts, st = state.style;
  const out = [h('h2', {}, L.shape === 'letter' ? 'Letter' : 'Shape'), h('p', { class: 'sub' }, 'Size, thickness, font and look of the big letter or background shape.')];
  if (L.shape === 'letter') {
    out.push(sec('Character', textInput('letter.char', { max: 4, placeholder: 'A' }), hint('Usually one letter. Up to 4 characters work too (e.g. "AB", "&", "21").'),
      row('Font', fontButton('letter.font', 'A', 'letter.char'))));
  } else if (L.shape === 'none') {
    out.push(sec('Name-only sign', hint('There is no letter: the names get an outline backing plate instead.'), slider('Backing border', 'letter.backing', 1.5, 15, 0.5)));
  } else {
    out.push(sec('Shape', cards('letter.shape', SHAPES, shapeIcon)));
  }
  out.push(sec('Size',
    L.shape !== 'none' ? slider('Height', 'letter.height', 40, 900, 1, 'mm', { hint: 'Bigger than your print bed? Joints split it automatically.' }) : null,
    L.shape !== 'none' ? slider('Width (stretch)', 'letter.aspect', 0.5, 2, 0.01, '×') : null,
    slider('Thickness', 'letter.depth', 2, 80, 0.5),
    L.shape !== 'none' ? slider('Boldness', 'letter.bold', -3, 12, 0.5, 'mm', { hint: 'Makes thin strokes fatter (or thinner) so names and decorations fit.' }) : null,
    L.shape !== 'none' ? slider('Round corners', 'letter.round', 0, 10, 0.5) : null,
    L.shape !== 'none' ? slider('Tilt', 'letter.rotate', -45, 45, 1, '°') : null,
  ));
  out.push(sec('Color', colorPicker('letter.color')));
  const sopt = [];
  if (st === 'layered') sopt.push(slider('Backing border', 'styleOpts.outlineW', 2, 25, 0.5), slider('Backing thickness', 'styleOpts.backThick', 1, 20, 0.5), row('Backing color', colorPicker('styleOpts.secondColor')));
  if (st === 'framed') sopt.push(slider('Rim width', 'styleOpts.rim', 1.5, 20, 0.5), slider('Face layer thickness', 'styleOpts.faceThick', 0.4, 5, 0.2), row('Face color', colorPicker('styleOpts.secondColor')));
  if (st === 'bubble') sopt.push(slider('Roundness', 'styleOpts.bubbleR', 1, 12, 0.5), slider('Smoothness (steps)', 'styleOpts.bubbleSteps', 2, 10, 1, ''));
  if (st === 'pattern') sopt.push(
    row('Pattern', cards('styleOpts.pattern', PATTERNS, patternIcon, 'four')),
    slider('Cell size', 'styleOpts.cell', 4, 40, 0.5), slider('Web thickness', 'styleOpts.gap', 1, 10, 0.2), slider('Solid border', 'styleOpts.border', 2, 25, 0.5),
    slider('Pattern angle', 'styleOpts.patternAngle', -90, 90, 1, '°'),
    toggle('Cut all the way through', 'styleOpts.through'),
    !so.through ? slider('Floor thickness', 'styleOpts.floor', 0.6, 10, 0.2) : null,
    !so.through ? row('Floor color', colorPicker('styleOpts.secondColor')) : null);
  if (st === 'outline') sopt.push(slider('Wall thickness', 'styleOpts.wall', 1.2, 15, 0.2), slider('Floor (0 = open)', 'styleOpts.floor', 0, 8, 0.2), row('Floor color', colorPicker('styleOpts.secondColor')));
  if (st === 'shadowbox') sopt.push(slider('Wall thickness', 'styleOpts.wall', 1.2, 15, 0.2), slider('Floor thickness', 'styleOpts.floor', 0.6, 8, 0.2), row('Inside color', colorPicker('styleOpts.secondColor')));
  if (st === 'led' || st === 'giftbox') sopt.push(
    slider('Wall thickness', 'styleOpts.wall', 1.2, 10, 0.2), slider('Back / bottom thickness', 'styleOpts.floor', 0.8, 8, 0.2),
    slider(st === 'led' ? 'Diffuser thickness' : 'Lid thickness', 'styleOpts.lidThick', 1.6, 6, 0.2, 'mm', { hint: st === 'led' ? '1.6–2.4 mm of white PLA lets light through nicely.' : '' }),
    slider('Lid fit (clearance)', 'styleOpts.lidTol', 0, 1, 0.05),
    row(st === 'led' ? 'Diffuser color' : 'Lid color', colorPicker('styleOpts.lidColor')));
  if (sopt.length) out.push(sec(`${STYLES[st].label} options`, ...sopt));
  return out;
};

P.names = () => {
  const H = state.letter.height, out = [h('h2', {}, 'Names'), h('p', { class: 'sub' }, 'Up to three names, each with its own font, color, size and position.'),
    sec('How many names', segmented('nameCount', { 1: 'One', 2: 'Two', 3: 'Three' }))];
  for (let i = 0; i < state.nameCount; i++) {
    const n = state.names[i], p = `names.${i}`;
    out.push(h('div', { class: 'namecard' },
      h('div', { class: 'head' }, h('span', {}, h('span', { class: 'dot', style: { background: n.color } }), ` Name ${i + 1}`),
        h('span', { class: 'btnrow', style: { margin: 0 } }, btn('Center', () => update(s => { s.names[i].x = 0; s.names[i].y = 0; })))),
      h('div', { class: 'row' }, textInput(`${p}.text`, { placeholder: 'Type a name' })),
      row('Font', fontButton(`${p}.font`, 'Name', `${p}.text`)),
      row('Color', colorPicker(`${p}.color`)),
      slider('Size (height)', `${p}.size`, 8, Math.max(300, H), 1),
      slider('Move left / right', `${p}.x`, -H, H, 0.5),
      slider('Move up / down', `${p}.y`, -H, H, 0.5),
      slider('Turn', `${p}.rot`, -90, 90, 1, '°'),
      slider('Arc / curve', `${p}.curve`, -180, 180, 1, '°', { hint: 'Bend the name along an arc (negative = smile).' }),
      slider('Letter spacing', `${p}.spacing`, -2, 6, 0.1, ''),
      slider('Boldness', `${p}.bold`, -0.5, 4, 0.1, 'mm', { hint: 'Thickens the name so separate letters join and thin script strokes print well.' }),
      slider('Height above letter', `${p}.raise`, -state.letter.depth + 0.6, 20, 0.2),
      row('Name sits', segmented(`${p}.mount`, { bed: 'Through (from bed)', top: 'On top only' })),
      hint(n.mount === 'bed' ? 'The name is printed from the bed up, so it can stick out past the letter edges.' : 'The name is only printed where it is on top of the letter (cut off at the edges).'),
      toggle('Outline around the name', `${p}.outline.on`),
      n.outline.on ? [slider('Outline width', `${p}.outline.width`, 0.6, 12, 0.2), slider('Outline height', `${p}.outline.raise`, -state.letter.depth + 0.6, 20, 0.2), row('Outline color', colorPicker(`${p}.outline.color`))] : null,
    ));
  }
  out.push(h('div', { class: 'btnrow' }, btn('Stack names neatly', () => update(s => {
    const n = s.nameCount, gap = s.letter.height * 0.24;
    for (let i = 0; i < n; i++) { s.names[i].x = 0; s.names[i].y = ((n - 1) / 2 - i) * gap; }
  }))));
  return out;
};

P.decor = () => {
  const d = state.deco;
  const out = [h('h2', {}, 'Decorations'), h('p', { class: 'sub' }, 'Little motifs pressed into the letter, each in its own color. Click one in the 3D view to select it, drag it to move it.')];
  out.push(sec('Theme', themeCards(), h('div', { class: 'btnrow' },
    btn('Shuffle positions', () => update(s => { s.deco.seed = (s.deco.seed || 1) + 1; s.deco.manual = false; s.deco.items = []; selected = -1; })),
    d.manual ? btn('↺ Back to automatic layout', () => update(s => { s.deco.manual = false; s.deco.items = []; selected = -1; })) : null)));
  // selected item editor
  if (selected >= 0 && (d.manual ? d.items[selected] : result?.placements[selected])) {
    const it = d.manual ? d.items[selected] : result.placements[selected];
    const edit = (fn) => { ensureManual(); fn(state.deco.items[selected]); requestBuild(); pushHistory(); renderPanel(); };
    const live = (fn) => { ensureManual(); fn(state.deco.items[selected]); requestBuild(); };
    const mk = (label, key, min, max, step, unit) => {
      const r = h('input', { type: 'range', min, max, step, value: it[key] });
      r.addEventListener('input', () => live(x => { x[key] = +r.value; }));
      r.addEventListener('change', () => edit(x => { x[key] = +r.value; }));
      return h('div', { class: 'row' }, h('label', {}, label, h('small', {}, `${(+it[key]).toFixed(0)} ${unit}`)), r);
    };
    out.push(sec(['Selected: ' + MOTIFS[it.type].label, h('span', {}, btn('✕', () => { selected = -1; viewer.setSelected(-1); renderPanel(); }))],
      h('div', { class: 'mrow' }, motifIcon(it.type), h('span', {}, 'Drag it in the 3D view to move it.'), '', ''),
      mk('Size', 'size', 3, Math.max(80, state.letter.height * 0.4), 0.5, 'mm'),
      mk('Turn', 'rot', -180, 180, 1, '°'),
      mk('Move left / right', 'x', -state.letter.height, state.letter.height, 0.5, 'mm'),
      mk('Move up / down', 'y', -state.letter.height, state.letter.height, 0.5, 'mm'),
      h('div', { class: 'lbl' }, 'Change motif'),
      h('div', { class: 'motifgrid' }, MOTIF_ORDER.map(t => h('button', { title: MOTIFS[t].label, onclick: () => edit(x => { x.type = t; }) }, motifIcon(t)))),
      h('div', { class: 'btnrow' },
        btn('Duplicate', () => edit(() => { const c = { ...state.deco.items[selected] }; c.x += c.size * 0.8; state.deco.items.push(c); selected = state.deco.items.length - 1; })),
        btn('Delete', () => { ensureManual(); state.deco.items.splice(selected, 1); selected = -1; requestBuild(); pushHistory(); renderPanel(); }, 'danger'))));
  }
  out.push(sec('Size & depth',
    slider('Motif size', 'deco.size', 30, 250, 1, '%'),
    slider('Stand out of the letter', 'deco.standOut', 0, 12, 0.2),
    slider('Pressed into the letter', 'deco.press', 0, 6, 0.2),
    row('Look', segmented('deco.relief', { flat: 'Flat', puffy: 'Puffy 3D' })),
    hint(state.deco.relief === 'puffy' ? 'Each motif is domed like a little sculpture, with soft rounded tops. The faceted star is always 3D.' : 'Flat motifs with straight sides. Try Puffy 3D for rounded, sculpted motifs.'),
    toggle('Keep motifs on the letter (trim edges)', 'deco.keepOnLetter')));
  // features
  out.push(sec(['Featured motifs', btn('＋ Add', () => update(s => { s.deco.features.push({ type: 'star', anchor: 'top', size: 1.5 }); s.deco.manual = false; }))],
    hint('Bigger motifs placed near a spot you choose (e.g. a crown on top).'),
    d.features.map((f, i) => h('div', { class: 'feat' },
      motifIcon(f.type),
      selectBox(`deco.features.${i}.type`, motifLabels(), { onSet: v => update(s => { s.deco.features[i].type = v; s.deco.manual = false; }) }),
      selectBox(`deco.features.${i}.anchor`, { top: 'Top', 'top-left': 'Top left', 'top-right': 'Top right', left: 'Left', center: 'Middle', right: 'Right', bottom: 'Bottom', 'bottom-left': 'Bottom left', 'bottom-right': 'Bottom right' }, { onSet: v => update(s => { s.deco.features[i].anchor = v; s.deco.manual = false; }) }),
      h('button', { class: 'mini danger', onclick: () => update(s => { s.deco.features.splice(i, 1); s.deco.manual = false; }) }, '✕'))),
    d.features.map((f, i) => slider(`${MOTIFS[f.type].label} ${i + 1} size`, `deco.features.${i}.size`, 0.5, 5, 0.1, '×', { onSet: (v, c) => { state.deco.features[i].size = v; state.deco.manual = false; requestBuild(); if (c) { pushHistory(); renderPanel(); } } }))));
  // scatter counts + colors
  const types = MOTIF_ORDER;
  const firstOne = PLAIN.find(oneColor), firstMulti = PLAIN.find(t => !oneColor(t));
  out.push(sec('Scattered motifs & colors', hint('How many of each motif to sprinkle around, and their colors. One-color motifs print as one solid piece, with no tiny parts.'),
    h('div', { class: 'lbl' }, h('b', {}, 'Cut lace'), h('small', {}, 'openwork, drawn larger')),
    types.map(t => {
      const head = t === firstOne ? h('div', { class: 'lbl', style: 'margin-top:12px' }, h('b', {}, 'One color')) : t === firstMulti ? h('div', { class: 'lbl', style: 'margin-top:12px' }, h('b', {}, 'Two or more colors'), h('small', {}, 'have small detail pieces')) : null;
      const cnt = d.counts[t] || 0, col = d.colors[t] || MOTIFS[t].colors;
      return [head, h('div', { class: 'mrow' }, motifIcon(t), h('span', {}, MOTIFS[t].label),
        h('span', { class: 'colordots' }, MOTIFS[t].roles.map(r => {
          const inp = h('input', { type: 'color', value: col[r] || '#ffffff', title: r === 'main' ? 'Main color' : 'Detail color' });
          inp.addEventListener('change', () => update(s => { s.deco.colors[t] = { ...(s.deco.colors[t] || MOTIFS[t].colors), [r]: inp.value }; }));
          return inp;
        })),
        stepper(cnt, v => update(s => { s.deco.counts[t] = v; s.deco.manual = false; s.deco.items = []; })))];
    })));
  out.push(sec('Add a motif by hand', hint('Adds the motif in the middle — then drag it where you want.'),
    h('div', { class: 'motifgrid' }, types.map(t => h('button', { title: MOTIFS[t].label, onclick: () => {
      ensureManual();
      state.deco.items.push({ type: t, x: 0, y: 0, rot: 0, size: Math.max(6, state.letter.height * 0.075) * state.deco.size / 100 * (LACE[t] ? 2 : 1.3) });
      selected = state.deco.items.length - 1; requestBuild(); pushHistory(); renderPanel();
    } }, motifIcon(t))))));
  return out;
};

P.texture = () => [
  h('h2', {}, 'Surface texture'), h('p', { class: 'sub' }, 'A raised pattern on the top of the letter, around the names and motifs.'),
  sec('Pattern', cards('texture.type', { none: 'None', ...PATTERNS }, patternIcon, 'four')),
  state.texture.type !== 'none' ? sec('Settings',
    slider('Cell size', 'texture.cell', 2, 30, 0.5), slider('Gap', 'texture.gap', 0.4, 10, 0.2), slider('Raised height', 'texture.height', 0.2, 3, 0.1),
    slider('Border', 'texture.margin', 0, 20, 0.5), slider('Angle', 'texture.angle', -90, 90, 1, '°'),
    toggle('Raise the lines between the shapes', 'texture.invert', { hint: 'For a web or a grid of lines: the strands stand up and the shapes between stay flat.' }),
    row('Color', colorPicker('texture.color', { allowNone: true, noneLabel: 'Same as letter' }))) : null,
];

P.light = () => {
  const led = state.style === 'led';
  return [
    h('h2', {}, 'Light'), h('p', { class: 'sub' }, 'Make the sign glow with an LED strip, fairy lights or a puck light.'),
    led ? sec('LED light box', hint('The "LED light" style is selected: the letter is a hollow box and the face is a separate diffuser. Put an LED strip or fairy lights inside.'),
      slider('Cable hole', 'led.cableD', 3, 15, 0.5)) :
      sec('Back lighting',
        cards('led.mode', { none: 'None', wall: 'Halo wall glow', halo: 'Strip groove', puck: 'Puck light pocket' }, id => emojiIcon({ none: '⭕', wall: '🌟', halo: '🌈', puck: '🔦' }[id])),
        state.led.mode === 'wall' ? [hint('The sign floats off the wall on a spacer printed as its own piece. Wrap a USB LED strip round the outside of the spacer: it hides behind the sign and lights up the wall all round its edge. The keyholes for hanging move to the spacer.'),
          slider('Distance from the wall', 'led.standoff', 12, 50, 1, 'mm', { hint: 'Further from the wall makes a wider, softer glow. 20 mm suits most signs.' }),
          slider('LED strip width', 'led.stripW', 3, 12, 0.5, 'mm', { hint: 'COB strips 5 or 8 mm wide give an even glow with no dots.' }),
          slider('Spacer inset from the edge', 'led.spacerInset', 4, 25, 0.5, 'mm', { hint: 'How far the spacer (and the strip) sits in from the sign\'s edge, so nothing shows from the front.' }),
          row('Spacer colour', colorPicker('led.spacerColor', { allowNone: true, noneLabel: 'Same as letter' })),
          result?.halo ? hint(`You need about ${result.halo.stripLen} mm of LED strip to go once round the spacer.`) : null] : null,
        state.led.mode === 'halo' ? [hint('A groove on the back for an LED strip, plus a channel for the cable. The sign sits flat on the wall, so the glow is only a thin line. For a real wall glow, pick "Halo wall glow".'),
          slider('Groove width', 'led.grooveW', 4, 20, 0.5), slider('Groove depth', 'led.grooveD', 1, 15, 0.5), slider('Distance from edge', 'led.inset', 2, 30, 0.5)] : null,
        state.led.mode === 'puck' ? [hint('A round pocket on the back for a puck light, with a cable channel. It starts sized for the Bambu Lab LED Lamp Kit 001 puck (59.5 mm across, 8.3 mm thick); measure your own light to use something else.'),
          slider('Pocket diameter', 'led.puckD', 15, 120, 1), slider('Pocket depth', 'led.puckDepth', 2, 40, 0.5)] : null),
    !led ? sec('Want a glowing face?', h('div', { class: 'btnrow' }, btn('Switch to LED light style', () => set('style', 'led'), 'primary'))) : null,
  ];
};

P.mount = () => {
  const m = state.mount;
  return [
    h('h2', {}, 'Wall mount'), h('p', { class: 'sub' }, 'How the sign hangs. All mounts are cut into the back.'),
    sec('Type', cards('mount.type', { none: 'None', keyhole: 'Keyhole slots', holes: 'Hanging holes', magnets: 'Magnets' }, id => emojiIcon({ none: '⭕', keyhole: '🔑', holes: '🪝', magnets: '🧲' }[id]), 'four')),
    m.type === 'keyhole' || m.type === 'holes' ? sec('Placement',
      segmented('mount.count', { 1: 'One', 2: 'Two' }),
      m.count === 2 ? slider('Spacing', 'mount.spacing', 20, 400, 1) : null,
      slider('Distance from top', 'mount.fromTop', 5, 200, 1),
      m.type === 'holes' ? slider('Hole diameter', 'mount.holeD', 2, 12, 0.5) : hint('Keyholes fit a screw head up to 9 mm (shank up to 4 mm).')) : null,
    m.type === 'magnets' ? sec('Magnets',
      slider('Magnet diameter', 'mount.magnetD', 3, 30, 0.5), slider('Magnet height', 'mount.magnetH', 1, 10, 0.5), slider('How many', 'mount.magnetCount', 1, 12, 1, ''),
      hint('Pockets are 0.25 mm wider than the magnet. Push or glue the magnets in from the back.')) : null,
  ];
};

P.stand = () => {
  const b = state.base;
  return [
    h('h2', {}, 'Stand'), h('p', { class: 'sub' }, 'A separate stand with a slot, so the sign stands on a shelf or desk.'),
    sec(null, toggle('Add a stand', 'base.on')),
    b.on ? sec('Stand size',
      slider('Depth (front to back)', 'base.depth', 20, 150, 1), slider('Height', 'base.height', 6, 40, 0.5), slider('Slot depth', 'base.slotDepth', 3, 30, 0.5),
      slider('Slot clearance', 'base.tol', 0, 1.5, 0.05), slider('Extra width each side', 'base.margin', 0, 40, 1), row('Color', colorPicker('base.color'))) : null,
    b.on ? sec('Text on the stand (optional)',
      textInput('base.text', { placeholder: 'e.g. a date or a quote', max: 60 }), row('Font', fontButton('base.textFont', 'Text', 'base.text')),
      slider('Text size', 'base.textSize', 4, 30, 0.5), row('Text color', colorPicker('base.textColor'))) : null,
  ];
};

P.joints = () => {
  const j = state.joints;
  const n = result ? result.pieces.filter(p => p.id.startsWith('sign') || p.id.startsWith('lid')).length : 0;
  return [
    h('h2', {}, 'Joints'), h('p', { class: 'sub' }, 'Split a sign that is bigger than the print bed into pieces that lock together.'),
    sec('When to split', segmented('joints.mode', { none: 'Never', auto: 'Automatic', manual: 'Manual' })),
    j.mode === 'auto' ? hint(`Splits only when the sign is bigger than your bed (${state.fit.bedW} × ${state.fit.bedD} mm).`) : null,
    j.mode === 'manual' ? sec('Cuts', slider('Vertical cuts', 'joints.cutsX', 0, 5, 1, ''), slider('Horizontal cuts', 'joints.cutsY', 0, 5, 1, '')) : null,
    j.mode !== 'none' ? sec('Joint type',
      cards('joints.type', { straight: 'Straight (glue)', dovetail: 'Dovetail', puzzle: 'Puzzle knob' }, id => emojiIcon({ straight: '▮▮', dovetail: '⧓', puzzle: '🧩' }[id])),
      slider('Fit clearance', 'joints.tol', 0, 0.8, 0.05, 'mm', { hint: '0.2–0.3 mm usually gives a snug fit. Use a little glue for a permanent sign.' })) : null,
    result ? h('div', { class: 'callout blue' }, `Right now: ${result.pieces.length} piece(s) on ${result.plates} plate(s). Use "Pull apart" and "Print plates" in the 3D view to inspect them.`) : null,
  ];
};

// printer list grouped by brand
function printerSelect() {
  const groups = {};
  for (const [k, v] of Object.entries(PRINTERS)) (groups[v.brand] ||= []).push(h('option', { value: k }, v.label));
  const s = h('select', { class: 'sel' }, Object.entries(groups).map(([b, opts]) => h('optgroup', { label: b }, opts)));
  s.value = state.fit.printer;
  s.addEventListener('change', () => update(st => {
    fitSoon(); st.fit.printer = s.value;
    if (s.value !== 'custom') Object.assign(st.fit, { bedW: PRINTERS[s.value].w, bedD: PRINTERS[s.value].d, bedH: PRINTERS[s.value].h });
    printerModes(st);
  }));
  return s;
}
// A printer that can't change colours by itself can't do "one multi-colour print": every product switches
// to its way without an AMS (fit-together pieces, or pauses to swap the spool). With one that can, the
// colour limit follows the printer.
function printerModes(st) {
  const mc = (PRINTERS[st.fit.printer] || PRINTERS.custom).mc;
  if (!multiColour(st.fit)) {
    if (st.assembly?.mode === 'multicolor') st.assembly.mode = 'pieces';
    for (const k of ['organizer', 'shelf', 'pot', 'bookend', 'keychain', 'party', 'magnet', 'pettag', 'plant', 'gift', 'number', 'layered', 'birth', 'rain']) if (st[k]?.printMode === 'ams') st[k].printMode = k === 'party' || k === 'birth' ? 'fit' : 'noams';
  } else if (mc?.n > 1 && st.fit.maxColors < mc.n) st.fit.maxColors = mc.n;
}
// export buttons: Bambu printers get the Bambu Studio 3MF first, the others the 3MF for their own slicer
// Hidden maker's mark, design ID and licence: they go into the print and into every exported file.
function protectSec() {
  const mk = state.fit.mark || {};
  return sec('Protect this design',
    h('div', { class: 'hint' }, 'Every piece gets a hidden maker\'s mark: the mark text and this design\'s ID, sunk 0.6 mm into the underside or back where it is flat and thick enough. It does not show from the front, and every print carries it, even prints from a copied file.'),
    row('Mark text', textInput('fit.mark.text', { max: 24, placeholder: 'CreateForPrint' })),
    row('Owner', textInput('fit.mark.owner', { max: 40, placeholder: 'Your name or shop' })),
    row('Licence', selectBox('fit.mark.licence', LICENCES_UI)),
    h('div', { class: 'hint' }, 'Design ID ', h('b', {}, state.markId), '. It is in the mark, the exported files and the build guide, so you can tell a copy came from this design. A 3MF or STL can always be opened and changed in a slicer: these marks trace a copy, they cannot lock the file.'));
}
const LICENCES_UI = { personal: 'Personal use only', prints: 'Prints may be sold, the file may not be shared', ccbync: 'Share with credit, no selling (CC BY-NC 4.0)', none: 'No licence note' };
function exportSec(bambuHint) {
  const slicer = slicerOf(state.fit.printer);
  if (isBambu(state.fit.printer)) return sec('Export', h('div', { class: 'btnrow' },
    btn('3MF for Bambu Studio', () => doExport('bambu'), 'primary'), btn('3MF (other slicers)', () => doExport('generic')), btn('STL zip', () => doExport('stl'))),
    hint(bambuHint),
    hint('Bambu Studio\'s Project tab shows a description, pictures, the parts list and a PDF build guide with the print and assembly steps, ready to share with a customer.'), protectSec());
  return sec('Export', h('div', { class: 'btnrow' },
    btn(`3MF for ${slicer}`, () => doExport('generic'), 'primary'), btn('STL zip', () => doExport('stl'))),
    hint(`Open the 3MF in ${slicer}${slicer === 'OrcaSlicer' ? '' : ', OrcaSlicer'} or Cura. Every coloured part is its own object with its colour: give each one its filament in the slicer. Pieces meant for different plates sit side by side, so move them to their own plates. Settings such as fuzzy skin are not in this file: turn them on in the slicer.`), protectSec());
}

P.printer = () => {
  const slots = result ? filamentSlots(result) : [];
  const itemPrinter = isItem(state.product);
  const printerSec = sec('Printer', printerSelect(),
    state.fit.printer === 'custom'
      ? [slider('Bed width', 'fit.bedW', 100, 600, 1), slider('Bed depth', 'fit.bedD', 100, 600, 1), slider('Build height', 'fit.bedH', 100, 600, 1)]
      : hint(`Bed: ${state.fit.bedW} × ${state.fit.bedD} mm, ${state.fit.bedH} mm tall`),
    (() => { const mc = (PRINTERS[state.fit.printer] || PRINTERS.custom).mc; return mc?.opt ? toggle(`I have the ${mc.sys}`, 'fit.changer', { onSet: v => update(st => { st.fit.changer = v; printerModes(st); }) }) : null; })(),
    hint(colourNote(state.fit)),
    hint('Not listed? Pick "Custom size" and enter your bed.'));
  if (itemPrinter) return P.iprinter(printerSec);
  if (state.product === 'lamp') return [
    h('h2', {}, 'Printer & export'), h('p', { class: 'sub' }, 'Every part prints flat on the bed without supports. Each plate uses one filament.'),
    printerSec,
    result?.product === 'lamp' ? sec('Plates', ...plateSummary(), hint('Print plate by plate and change the spool in between. Bambu Studio already has each plate set to its filament.')) : null,
    sec('Put it together', h('ol', { class: 'hint', style: { paddingLeft: '18px', margin: 0 } },
      h('li', {}, 'Press the LED puck into the base, light side up, and lead the cable out.'),
      state.lamp.glow.on ? h('li', {}, 'Stand the glow diffuser on the base, around the ring.') : null,
      h('li', {}, 'Slide the patterned sleeve down over it.'),
      state.lamp.cap.type !== 'none' ? h('li', {}, 'Press the top on. No glue or tools needed.') : null)),
    exportSec('The Bambu 3MF includes the plates, the printer profile and each plate\'s filament color.'),
  ];
  return [
    h('h2', {}, 'Printer & export'), h('p', { class: 'sub' }, 'Your printer, how many filament colors you can use, and export.'),
    printerSec,
    sec('Colors (filament slots)',
      row('Max colors in one print', selectBox('fit.maxColors', { 1: '1 (single color)', 2: '2', 3: '3', 4: '4 (one AMS / AMS lite)', 8: '8 (two AMS)', 16: '16' }, { onSet: v => set('fit.maxColors', +v) })),
      hint('Recolor anything in one click from the filament list in the bottom-right corner of the 3D view.'),
      slots.length > state.fit.maxColors ? h('div', { class: 'callout' }, `This design uses ${slots.length} colors but you allow ${state.fit.maxColors}. Click a color in the filament list to merge it with another, or allow more colors.`) : null),
    sec('Fit to bed', h('div', { class: 'btnrow' },
      btn('Make it fit on one plate', () => fitToBed()),
      btn('Double size', () => scaleDesign(2)), btn('Half size', () => scaleDesign(0.5))),
      hint('Scales the letter, names and decorations together.')),
    exportSec(state.assembly?.mode === 'pieces'
      ? 'Bambu 3MF: open it in Bambu Studio → every plate is one colour. Print the plates one by one with that filament loaded, then press the pieces into the letter (a drop of glue if they are loose).'
      : 'Bambu 3MF: open it in Bambu Studio → each part already uses the filament slot shown in the filament list. Load your AMS in that order (or re-map in the Prepare tab).'),
  ];
};

// ------------------------------------------------------------------ organizer, shelf, pot, bookend and keychain panels
Object.assign(P, itemPanels({
  h, sec, hint, row, slider, toggle, segmented, selectBox, textInput, colorPicker, fontButton, cards, btn, emojiIcon, motifIcon, svg, patternIcon,
  set, update, get, state: () => state, result: () => (resultMatches() ? result : null), overallSize, plateSummary, doExport, filamentSlots, exportSec,
}));

// ------------------------------------------------------------------ lamp panels
function lampShapeIcon(id) {
  const c = state.lamp.sleeveColor, g = state.lamp.glow.color;
  const ngon = (n, r, rot = -90 + 180 / n) => Array.from({ length: n }, (_, k) => { const a = (rot + k * 360 / n) * Math.PI / 180; return `${24 + r * Math.cos(a)},${24 - r * Math.sin(a)}`; }).join(' ');
  const flower = Array.from({ length: 96 }, (_, k) => { const a = k * Math.PI / 48, r = 17 * (0.88 + 0.12 * Math.cos(8 * a)); return `${24 + r * Math.cos(a)},${24 + r * Math.sin(a)}`; }).join(' ');
  const map = {
    cylinder: `<circle cx="24" cy="24" r="17"/>`, oval: `<ellipse cx="24" cy="24" rx="19" ry="13"/>`,
    box: `<rect x="8" y="8" width="32" height="32" rx="5"/>`, rect: `<rect x="5" y="12" width="38" height="24" rx="5"/>`,
    hexagon: `<polygon points="${ngon(6, 19)}"/>`, octagon: `<polygon points="${ngon(8, 18)}"/>`,
    triangle: `<polygon points="${ngon(3, 21, 90)}" stroke-linejoin="round"/>`, flower: `<polygon points="${flower}"/>`,
  };
  return svg('0 0 48 48', `<g fill="${c}" stroke="${g}" stroke-width="2.5">${map[id] || ''}</g>`);
}
function lampPatternIcon(id) {
  const polys = lampIcons[id] || [];
  const d = polys.map(p => 'M' + p.map(([x, y]) => `${x.toFixed(1)},${(70 - y).toFixed(1)}`).join('L') + 'Z').join('');
  return svg('0 0 120 70', `<rect width="120" height="70" fill="${state.lamp.sleeveColor}"/><path d="${d}" fill="${state.lamp.glow.on ? state.lamp.glow.color : '#ffe9a8'}" fill-rule="nonzero"/>`);
}
const SCENES = { desk: 'Desk at night', bedside: 'Bedside', shelf: 'Shelf', day: 'Daylight', studio: 'Studio (plain)' };
const LIGHTS = ['#ffd9a0', '#fff1d6', '#ffffff', '#cfe3ff', '#ff9a8a', '#9dffb0', '#8ab8ff', '#e4a0ff'];

P.lshape = () => {
  const L = state.lamp, s = L.shape;
  return [
    h('h2', {}, 'Lamp shape'), h('p', { class: 'sub' }, 'A table lamp for an LED puck light. Pick a shape and size, then a pattern.'),
    overallSize(),
    sec('How it prints', h('div', { class: 'cards' }, h('button', { class: 'card on', 'aria-pressed': 'true' }, emojiIcon('🧩'), 'Fit-together pieces')),
      hint('Always: the sleeve, the diffuser, the base and the top are separate pieces, each printed on its own plate in one colour, then fitted together. Works with or without an AMS.')),
    sec('Shape', cards('lamp.shape', LAMP_SHAPES, lampShapeIcon, 'four')),
    sec('Size',
      slider(s === 'rect' || s === 'oval' ? 'Width' : 'Width (across)', 'lamp.width', 70, 220, 1, 'mm', { hint: 'The inside must fit the round LED puck (59 mm for the Bambu Lab kit).' }),
      s === 'rect' || s === 'oval' ? slider('Depth', 'lamp.depth', 70, 220, 1) : null,
      slider('Sleeve height', 'lamp.height', 60, 300, 1),
      ['box', 'rect', 'hexagon', 'octagon', 'triangle'].includes(s) ? slider('Corner rounding', 'lamp.corner', 3, 40, 0.5) : null,
      s === 'flower' ? slider('Petals', 'lamp.petals', 4, 14, 1, '') : null),
    sec('Form',
      slider('Top width', 'lamp.taper', 0.6, 1.4, 0.01, '×', { hint: 'Below 1 the lamp gets narrower towards the top, above 1 wider.' }),
      slider('Twist', 'lamp.twist', -120, 120, 1, '°', { hint: 'Twists the shape (and the pattern) from bottom to top. Looks great on boxes and hexagons.' })),
    sec('Wall', slider('Sleeve wall', 'lamp.wall', 2, 4, 0.1, 'mm', { hint: '2.4 mm is sturdy. 2 mm is the thinnest that prints reliably.' })),
  ];
};

P.lpattern = () => {
  const L = state.lamp;
  return [
    h('h2', {}, 'Pattern'), h('p', { class: 'sub' }, 'Light shines through the cut-outs. Every pattern wraps all the way around without a seam.'),
    sec('Pattern', h('div', { class: 'cards four lpat' }, Object.entries(LAMP_PATTERNS).map(([id, label]) =>
      h('button', { class: 'card' + (L.pattern === id ? ' on' : ''), onclick: () => set('lamp.pattern', id) }, lampPatternIcon(id), label)))),
    L.pattern === 'motifs' ? sec('Motif', h('div', { class: 'cards four' }, MOTIF_ORDER.map(id =>
      h('button', { class: 'card' + (L.motif === id ? ' on' : ''), onclick: () => set('lamp.motif', id) }, motifIcon(id), MOTIFS[id].label || id)))) : null,
    sec('Make it yours',
      h('div', { class: 'btnrow' }, btn('New variation', () => set('lamp.seed', (L.seed % 997) + 1), 'primary'), btn('◀ Previous', () => set('lamp.seed', Math.max(1, L.seed - 1)))),
      hint(`Variation #${L.seed}. Each number gives a different arrangement of the same pattern.`),
      slider('Amount', 'lamp.density', 0.3, 2.5, 0.05, '×'),
      slider('Size of shapes', 'lamp.scale', 0.5, 2.5, 0.05, '×'),
      slider('Line thickness', 'lamp.line', 2, 4, 0.1),
      toggle('Upside down', 'lamp.flip')),
    sec('Solid edges',
      slider('Top edge', 'lamp.marginTop', 0, 40, 0.5), slider('Bottom edge', 'lamp.marginBottom', 0, 40, 0.5),
      hint('Loose bits (like the middle of an "O") get thin bridges automatically so nothing falls out.'),
      hint('Every lamp prints without supports: any point of wall that would start in mid-air gets a thin bar under it.')),
  ];
};

P.ltext = () => {
  const T = state.lamp.text;
  return [
    h('h2', {}, 'Text'), h('p', { class: 'sub' }, 'A name or word cut into the sleeve. It glows like the pattern.'),
    sec('Text', toggle('Add text', 'lamp.text.on'),
      T.on ? [h('div', { class: 'row' }, textInput('lamp.text.text', { placeholder: 'Type a name', max: 30 })), row('Font', fontButton('lamp.text.font', 'Name', 'lamp.text.text'))] : null),
    T.on ? sec('Size & place',
      slider('Letter height', 'lamp.text.size', 8, 100, 0.5),
      slider('Height on the lamp', 'lamp.text.pos', 0, 1, 0.01, '', { hint: '0 = bottom, 1 = top' }),
      slider('Turn around the lamp', 'lamp.text.around', -180, 180, 1, '°', { hint: '0° = front' }),
      slider('Letter spacing', 'lamp.text.spacing', -2, 6, 0.1, ''),
      slider('Boldness', 'lamp.text.bold', 0, 3, 0.1),
      slider('Plain space around text', 'lamp.text.clear', 0, 10, 0.5)) : null,
  ];
};

P.lcolors = () => {
  const L = state.lamp, sc = L.scene;
  const plates = result?.product === 'lamp' ? plateSummary() : [];
  const roomSec = () => sec('Preview room', h('div', { class: 'seg full' }, Object.entries(SCENES).map(([k, v]) => h('button', { class: sc.mode === k ? 'on' : '', onclick: () => setScene('mode', k) }, v))),
      toggle('Lamp switched on', 'lamp.scene.on', { onSet: v => setScene('on', v) }),
      row('Light color', colorPicker('lamp.scene.light', { swatches: LIGHTS, onSet: (p, v, c) => setScene('light', v, c) })),
      slider('Brightness', 'lamp.scene.power', 0.2, 3, 0.05, '×', { onSet: (v, c) => setScene('power', v, c) }),
      hint('Preview only: the real light color comes from your LED kit.'));
  return [
    h('h2', {}, 'Colors'), h('p', { class: 'sub' }, 'One color for the sleeve and one for the glow. Each print plate uses a single filament, so no AMS is needed.'),
    sec('Sleeve', colorPicker('lamp.sleeveColor'), hint('Dark sleeves make the light pattern stand out the most.')),
    sec('Glow (inner diffuser)', toggle('Inner diffuser tube', 'lamp.glow.on'),
      L.glow.on ? [colorPicker('lamp.glow.color'), slider('Diffuser wall', 'lamp.glow.thick', 0.4, 2, 0.1, 'mm', { hint: 'White or translucent PLA. 0.8 mm (two lines) glows evenly. Colored filament colors the light.' })] : hint('Without a diffuser you see the LED directly through the pattern, with sharper light shapes on the wall.')),
    sec('Base & top', row('Base', colorPicker('lamp.baseColor', { allowNone: true, noneLabel: 'Sleeve' })), row('Top', colorPicker('lamp.capColor', { allowNone: true, noneLabel: 'Sleeve' }))),
    sec('Preview room', h('div', { class: 'seg full' }, Object.entries(SCENES).map(([k, v]) => h('button', { class: sc.mode === k ? 'on' : '', onclick: () => setScene('mode', k) }, v))),
      toggle('Lamp switched on', 'lamp.scene.on', { onSet: v => setScene('on', v) }),
      row('Light color', colorPicker('lamp.scene.light', { swatches: LIGHTS, onSet: (p, v, c) => setScene('light', v, c) })),
      slider('Brightness', 'lamp.scene.power', 0.2, 3, 0.05, '×', { onSet: (v, c) => setScene('power', v, c) }),
      hint('Preview only: the real light color comes from your LED kit.')),
    plates.length ? sec('Print plates', ...plates) : null,
  ];
};
function plateSummary() {
  const byPlate = new Map();
  for (const pc of result.pieces) { const k = pc.plate; if (!byPlate.has(k)) byPlate.set(k, { color: pc.parts[0].color, names: [] }); byPlate.get(k).names.push(pc.label); }
  return [...byPlate.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => h('div', { class: 'platecard' }, h('span', { class: 'dot', style: { background: v.color } }), h('b', {}, `Plate ${k + 1}`), v.names.join(', ')));
}

P.lkit = () => {
  const L = state.lamp;
  return [
    h('h2', {}, 'LED & base'), h('p', { class: 'sub' }, 'The base holds the LED puck and leads its cable out.'),
    sec('LED puck', hint('Starts at the Bambu Lab LED Lamp Kit 001 puck: 59.5 mm across and 8.3 mm thick, with a 1.5 m USB cable. Measure your own light to use something else.'),
      slider('Puck diameter', 'lamp.kit.puckD', 30, 110, 0.1), slider('Puck height', 'lamp.kit.puckH', 3, 25, 0.1)),
    sec('Base', segmented('lamp.base.style', { twist: 'Twist-lock ring', block: 'Solid block' }),
      L.base.style === 'block'
        ? [hint('One solid block: the puck sits in a pocket on top and the sleeve stands on it.'),
          slider('Base height', 'lamp.base.height', Math.ceil(L.kit.puckH + 4), 60, 0.5), slider('Base wider than sleeve', 'lamp.base.flare', 0, 15, 0.5),
          toggle('Pockets for felt pads underneath', 'lamp.base.feet')]
        : [hint('A thin plate the sleeve stands on, and a ring that holds the puck. Drop the puck into the ring, push the ring up into the plate from below and turn it to lock. The ring is the foot, and the cable leaves through a slot at the bottom.'),
          slider('Plate wider than sleeve', 'lamp.base.flare', 0, 15, 0.5)]),
    L.base.style === 'block'
      ? sec('Cable', segmented('lamp.base.cable', { bottom: 'Under the base', side: 'Out the side', none: 'No cable' }),
        L.base.cable !== 'none' ? slider('Cable slot width', 'lamp.base.cableW', 4, 16, 0.5, 'mm', { hint: 'Wide enough for the plug if it has to pass through.' }) : null,
        L.base.cable === 'bottom' ? slider('Cable slot height', 'lamp.base.cableH', 3, 10, 0.5) : null)
      : sec('Cable', slider('Cable slot width', 'lamp.base.cableW', 3, 16, 0.5, 'mm', { hint: 'The slot at the bottom of the ring. Make it wide enough for the plug if it has to pass through.' }),
        slider('Cable slot height', 'lamp.base.cableH', 4, 10, 0.5)),
    sec('Fit', slider('Clearance between parts', 'lamp.tol', 0.1, 0.8, 0.05, 'mm', { hint: 'Parts slide together without glue. Raise it if they are too tight, lower it if they wobble.' })),
  ];
};

P.lcap = () => {
  const C = state.lamp.cap;
  return [
    h('h2', {}, 'Top'), h('p', { class: 'sub' }, 'The top keeps the sleeve and diffuser in place. Every top prints upside down, flat on the bed.'),
    sec('Top', cards('lamp.cap.type', { sleeve: 'Patterned top', closed: 'Closed cap', vented: 'Cap with holes', open: 'Open ring', none: 'No top' }, id => emojiIcon({ sleeve: '✨', closed: '⬤', vented: '⚪', open: '◯', none: '✕' }[id]), 'four'),
      C.type === 'sleeve' ? hint('The pattern carries on across the top, as part of the sleeve (picture patterns get a starry top). The sleeve prints upside down and the glow diffuser gets a closed top, so the top glows too.') : null),
    C.type !== 'none' ? sec('Size', slider('Thickness', 'lamp.cap.thick', 1.6, 8, 0.2)) : null,
    C.type === 'vented' ? sec('Holes', cards('lamp.cap.vent', { circles: 'Dots', honeycomb: 'Honeycomb', stars: 'Stars', hearts: 'Hearts', diamonds: 'Diamonds', triangles: 'Triangles' }, patternIcon, 'four'),
      slider('Hole size', 'lamp.cap.cell', 5, 20, 0.5)) : null,
  ];
};

function renderPanel() {
  const panel = $('#panel');
  const ids = tabsFor().map(t => t[0]).join();
  if (ids !== renderPanel.tabs) { renderPanel.tabs = ids; if (!tabsFor().some(t => t[0] === tab)) tab = tabsFor()[0][0]; renderTabs(); }
  const top = panel.scrollTop;
  panel.innerHTML = '';
  const content = P[tab]();
  for (const c of [].concat(content).flat()) if (c) panel.append(c);
  panel.scrollTop = top;
}

// ------------------------------------------------------------------ legend (filaments)
function renderLegend() {
  const el = $('#legend');
  if (!result) { el.innerHTML = ''; return; }
  const slots = filamentSlots(result);
  el.innerHTML = '';
  el.append(h('h2', { class: 'legend-h', style: { cursor: 'pointer' }, title: 'Show / hide', onclick: () => { legendOpen = !legendOpen; renderLegend(); } }, `${legendOpen ? '▾' : '▸'} Filaments (${slots.length})`));
  const itemRes = isItem(result.product);
  if (result.product === 'lamp' || (itemRes && !result.ams) || (!itemRes && state.assembly?.mode === 'pieces')) {
    if (!legendOpen) return;
    slots.forEach((s, i) => {
      const inp = h('input', { type: 'color', value: s.color, title: 'Change this color' });
      inp.addEventListener('change', () => recolor(s.color, inp.value));
      const plates = [...new Set(result.pieces.filter(p => p.parts[0].color.toLowerCase() === s.color).map(p => p.plate + 1))];
      el.append(h('div', { class: 'li' }, h('span', { class: 'slot' }, String(i + 1)), inp, h('span', { class: 'uses', title: s.uses.join(', ') }, `Plate ${plates.join(', ')}: ${s.uses.join(', ')}`)));
    });
    el.append(h('div', { class: 'hint', style: { marginTop: '4px' } }, result.product === 'lamp' || itemRes ? 'One filament per plate · no AMS needed' : 'One colour per plate · press the pieces into the letter · no AMS needed'));
    return;
  }
  if (!legendOpen) { if (slots.length > state.fit.maxColors) el.append(h('div', { class: 'over' }, `More than ${state.fit.maxColors} colors`)); return; }
  slots.forEach((s, i) => {
    const inp = h('input', { type: 'color', value: s.color, title: 'Change this color everywhere' });
    inp.addEventListener('change', () => recolor(s.color, inp.value));
    const merge = slots.length > 1 ? h('select', { class: 'sel', style: { width: '62px', padding: '1px', fontSize: '11px' }, title: 'Merge into another filament' },
      h('option', { value: '' }, 'merge'), slots.filter(o => o !== s).map(o => h('option', { value: o.color, style: { background: o.color } }, `→ ${slots.indexOf(o) + 1}`))) : '';
    if (merge) merge.addEventListener('change', () => merge.value && recolor(s.color, merge.value));
    el.append(h('div', { class: 'li' }, h('span', { class: 'slot' }, String(i + 1)), inp, h('span', { class: 'uses', title: s.uses.join(', ') }, s.uses.join(', ')), merge));
  });
  if (slots.length > state.fit.maxColors) el.append(h('div', { class: 'over' }, itemRes && swapPlans(result, coloursLoaded(state.fit)).every(p => p.plans.length) ? `${slots.length} colors: choose a pause on export.` : `More than ${state.fit.maxColors} colors — merge some.`));
}
function recolor(from, to) {
  from = from.toLowerCase();
  const walk = o => { for (const k of Object.keys(o)) { if (typeof o[k] === 'string' && o[k].toLowerCase() === from) o[k] = to; else if (o[k] && typeof o[k] === 'object') walk(o[k]); } };
  update(s => walk(s));
}

// ------------------------------------------------------------------ scaling
function scaleDesign(k) {
  update(s => {
    s.letter.height *= k; s.names.forEach(n => { n.size *= k; n.x *= k; n.y *= k; });
    s.deco.items.forEach(it => { it.x *= k; it.y *= k; it.size *= k; });
    s.mount.spacing *= k; s.mount.fromTop *= k;
  });
}
function fitToBed() {
  if (!result?.size) return;
  const [w, hgt] = result.size, B = Math.min(state.fit.bedW, state.fit.bedD) - 12, Bm = Math.max(state.fit.bedW, state.fit.bedD) - 12;
  const k = Math.min(Bm / Math.max(w, hgt), B / Math.min(w, hgt));
  scaleDesign(Math.floor(k * 100) / 100);
}

// ------------------------------------------------------------------ export / save / open
// Colours, before a 3MF is made. A design set to one spool has a single filament in the file, so on a printer
// with an AMS ask which way is meant. With more colours than the AMS holds, ask where to pause for a swap.
let byHand = null; // the product whose one-spool choice was already confirmed
async function colourStep(kind) {
  result.swaps = null;
  if (!isItem(state.product) || !multiColour(state.fit)) return true;
  const p = state.product, sys = changerName(state.fit), dot = c => h('span', { class: 'dot', style: { background: c } });
  if (state[p].printMode === 'noams' && byHand !== p && result.pieces.some(pc => pc.layers?.length > 1)) {
    const how = await choose('How will the colours change?', 'This design is set to print with one spool.', [
      { value: 'ams', title: `The ${sys} changes them`, text: 'The file opens in full colour, with every layer on its own filament.' },
      { value: 'hand', title: 'I swap the spool by hand', text: 'The printer pauses at each new colour. The slicer shows the whole piece in the first colour.' },
    ], 'Export');
    if (!how) return false;
    if (how === 'hand') byHand = p;
    else {
      update(s => { s[p].printMode = 'ams'; });
      const id = buildId;
      for (let i = 0; i < 600 && result.id < id; i++) await new Promise(r => setTimeout(r, 100));
      if (result.id !== buildId) { toast('The preview is still updating. Export again in a moment.'); return false; }
    }
  }
  if (!result.ams) return true;
  const n = coloursLoaded(state.fit), two = (PRINTERS[state.fit.printer] || PRINTERS.custom).mc?.type === 'changer' && n < 8;
  const swaps = {};
  for (const { plate, colors, plans } of swapPlans(result, n)) {
    const more = two ? { label: `I have two (8 colours)`, value: 'two' } : null;
    const v = plans.length
      ? await choose('When should the printer pause?',
        `This design has ${colors.length} colours and the ${sys} holds ${n}. The printer pauses, you put the next spool in place of one that is finished, and press Resume.${kind === 'generic' ? ` This file can't hold the pause: add it in ${slicerOf(state.fit.printer)} at the height you pick.` : ''}`,
        plans.map((f, i) => ({
          value: f, title: `${f.steps.map(s => `At ${(s.z + 0.2).toFixed(1)} mm`).join(', then ')}${i ? '' : ' (latest)'}`,
          text: f.steps.flatMap(s => s.swaps).flatMap((w, k) => [k ? h('br') : '', 'Take out ', dot(w.out), ` ${colorName(w.out)}, put in `, dot(w.in), ` ${colorName(w.in)}`]),
        })), 'Export', more)
      : await choose('Too many colours at once',
        `This design has ${colors.length} colours and the ${sys} holds ${n}. Too many of them print at the same height for a pause to help. Use fewer colours or fit-together pieces, or export it as it is.`,
        [{ value: 'asis', title: 'Export with every colour', text: 'You choose the spools in the slicer.' }], 'Export', more);
    if (!v) return false;
    if (v === 'two') { update(s => { s.fit.maxColors = 8; }); const id = buildId; for (let i = 0; i < 600 && result.id < id; i++) await new Promise(r => setTimeout(r, 100)); return colourStep(kind); }
    if (v !== 'asis') swaps[plate] = v.steps;
  }
  if (Object.keys(swaps).length) result.swaps = swaps;
  return true;
}
async function doExport(kind) {
  $('#export-menu').classList.add('hidden');
  if (exporting) return;
  if (!result || result.id !== buildId) { toast('The preview is still updating. Export again in a moment.'); return; }
  if (kind !== 'stl' && !(await colourStep(kind))) return;
  exporting = true; $('#btn-export').disabled = true; exportLabel('Preparing your file…');
  try { const file = await makeExport(kind); if (file) exportDone(kind, file); }
  catch (err) { console.error(err); notice('The file could not be made', `Something went wrong while making the file (${err.message || err}). Try Export again; if it keeps failing, try STL files or a smaller design.`); }
  finally { exporting = false; setStale(result?.id !== buildId); }
}
// After a download: what was saved and what to do next.
function exportDone(kind, file) {
  const p = state.product, slicer = kind === 'bambu' ? 'Bambu Studio' : kind === 'generic' ? slicerOf(state.fit.printer) : 'your slicer';
  const tips = isItem(p) && P.tips ? P.tips(p) : [];
  openModal(h('div', { class: 'ask done' }, h('h3', {}, 'Your file is ready'),
    h('p', {}, 'Saved to your downloads as ', h('b', { class: 'fname' }, file), '.'),
    h('ol', { class: 'how' },
      h('li', {}, h('span', { class: 'n' }, '1'), h('div', {}, h('b', {}, `Open it in ${slicer}`), h('small', {}, kind === 'stl' ? 'Unzip it first: there is one STL for each coloured part.' : 'The pieces are already laid out on their plates, turned the right way up.'))),
      h('li', {}, h('span', { class: 'n' }, '2'), h('div', {}, h('b', {}, 'Check the colours'), h('small', {}, result.ams ? 'Load the filaments in the order shown in the filament list.' : 'Each plate is one colour: load that filament before printing the plate.'))),
      h('li', {}, h('span', { class: 'n' }, '3'), h('div', {}, h('b', {}, 'Slice and print'), h('small', {}, result.plates > 1 ? `Print the ${result.plates} plates one after another.` : 'No supports needed.')))),
    tips.length ? h('div', { class: 'tips' }, h('b', {}, 'Good to know'), h('ul', {}, tips.slice(0, 3).map(t => h('li', {}, t)))) : null,
    h('div', { class: 'btnrow' }, btn('Done', closeModal, 'primary'))));
}
async function makeExport(kind) {
  const base = isItem(state.product) ? itemTitle(state) : state.product === 'lamp'
    ? 'lamp_' + state.lamp.pattern + (state.lamp.text.on && state.lamp.text.text ? '_' + state.lamp.text.text.replace(/\W+/g, '_') : '')
    : (state.names[0]?.text || 'sign').replace(/\W+/g, '_') + '_' + (state.letter.shape === 'letter' ? state.letter.char : state.letter.shape);
  if (kind === 'bambu') {
    let png = null;
    try { const url = viewer.snapshot(); png = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0)); } catch { /* no thumbnail */ }
    let info = null;
    try { info = await projectInfo(base); } catch (err) { console.warn('Project info skipped', err); }
    const { data } = bambu3MF(result, bedSize(), base, png, state.fit.printer, info);
    download(data, base + '.3mf', 'model/3mf');
    if (!isBambu(state.fit.printer)) toast(`That file is set up for a Bambu Lab printer. For your printer, use "3MF for ${slicerOf(state.fit.printer)}" in the Printer tab.`);
    return base + '.3mf';
  } else if (kind === 'generic') {
    download(generic3MF(result, bedSize(), base, licenceInfo(state)).data, base + '_generic.3mf', 'model/3mf');
    return base + '_generic.3mf';
  }
  download(stlZip(result, licenceInfo(state)).data, base + '_stl.zip', 'application/zip');
  return base + '_stl.zip';
}
// The Project tab in Bambu Studio: description, pictures, parts list and a PDF build guide.
const dataBytes = url => Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0));
function smallPNG(url, w = 640, h = 480) {
  return new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); res(dataBytes(c.toDataURL('image/png'))); }; im.onerror = () => res(null); im.src = url; });
}
async function projectInfo(base) {
  const nice = base.replace(/_+/g, ' ').trim();
  const title = nice.charAt(0).toUpperCase() + nice.slice(1);
  const multi = result.pieces.length > 1;
  // a wall sign lies flat in the preview: its face is seen from the top
  const flat = !result.lamp && result.view !== 'front' && !result.pieces.some(p => p.asm?.base);
  const shots = viewer.captureViews([
    { kind: 'cover', view: 'fit', caption: title, png: true },
    multi ? { kind: 'exploded', view: 'fit', explode: 30, caption: 'How the pieces go together' } : null,
    { kind: 'view', view: 'iso', caption: '3D view' },
    ...(flat ? [{ kind: 'view', view: 'top', caption: 'Face' }] : [{ kind: 'view', view: 'front', caption: 'Front' }, { kind: 'view', view: 'top', caption: 'Top' }]),
    { kind: 'plates', plates: true, caption: 'Print plates' },
  ].filter(Boolean));
  const g = projectGuide(state, result, { title, overall: shots.size, flat });
  const pdf = await guidePDF(g, shots);
  const cover = shots[0]?.png ? await smallPNG(shots[0].png) : null;
  const slug = s => s.replace(/[\\/:*?"<>|]+/g, '').trim();
  return {
    lic: g.lic, description: guideHTML(g), profileTitle: g.profileTitle, profileDescription: profileHTML(g), cover,
    pictures: shots.filter(s => s.kind !== 'plates').map((s, i) => ({ name: `${i + 1} ${slug(s.caption)}.jpg`, bytes: dataBytes(s.jpeg) })),
    guide: { name: `${slug(title)} build guide.pdf`, bytes: pdf },
    bom: { name: `${slug(title)} parts list.csv`, bytes: new TextEncoder().encode(guideCSV(g)) },
  };
}
function orderExportMenu() {
  const m = $('#export-menu'), bambu = isBambu(state.fit.printer), pr = PRINTERS[state.fit.printer];
  const first = m.querySelector(`[data-export="${bambu ? 'bambu' : 'generic'}"]`);
  m.querySelectorAll('.rec').forEach(x => x.remove());
  m.prepend(first);
  first.querySelector('b').append(h('span', { class: 'rec' }, `Recommended${pr?.model ? ` for ${pr.brand} ${pr.model}` : ''}`));
  m.querySelector('[data-export="generic"] b').firstChild.textContent = `3MF for ${bambu ? 'other slicers' : slicerOf(state.fit.printer)}`;
}
$('#btn-export').addEventListener('click', e => { e.stopPropagation(); orderExportMenu(); $('#export-menu').classList.toggle('hidden'); });
document.addEventListener('click', () => $('#export-menu').classList.add('hidden'));
$('#export-menu').addEventListener('click', e => { const b = e.target.closest('button[data-export]'); if (b) doExport(b.dataset.export); });
$('#btn-save').addEventListener('click', () => download(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }), (isItem(state.product) ? itemTitle(state) : state.product === 'lamp' ? 'lamp_' + state.lamp.pattern : state.names[0]?.text || 'design') + '.createforprint.json'));
$('#btn-open').addEventListener('click', () => $('#file-open').click());
{
  const fb = $('#btn-file'), fm = $('#file-menu');
  const setFile = open => { fm.classList.toggle('open', open); fb.setAttribute('aria-expanded', String(open)); };
  fb.addEventListener('click', e => { e.stopPropagation(); setFile(!fm.classList.contains('open')); });
  fm.addEventListener('click', () => setFile(false));
  document.addEventListener('click', e => { if (!e.target.closest('.file-wrap')) setFile(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setFile(false); });
}
$('#file-open').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch { notice('That file could not be opened', `"${f.name}" is not a CreateForPrint design. Open a file that ends in .createforprint.json, saved with File → Save design.`); return; }
  const product = productOf(d);
  if (await loadPart(d, product, `Opening "${f.name}"`)) toast(`Opened ${f.name}`);
});
// Picture: save the current preview as a PNG on a light background.
$('#btn-png').addEventListener('click', () => {
  if (!result) { toast('Wait for the preview to load first.'); return; }
  viewer.renderer.render(viewer.scene, viewer.camera);
  const src = viewer.renderer.domElement, c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  if (!viewer.lit) { const gr = g.createRadialGradient(c.width / 2, c.height * 0.45, 0, c.width / 2, c.height * 0.45, Math.max(c.width, c.height) * 0.7); gr.addColorStop(0, '#fbfbfc'); gr.addColorStop(0.6, '#eceef1'); gr.addColorStop(1, '#dcdfe4'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); }
  g.drawImage(src, 0, 0);
  const name = (isItem(state.product) ? itemTitle(state) : state.product === 'lamp' ? 'lamp_' + state.lamp.pattern : (state.names[0]?.text || 'sign')).replace(/\W+/g, '_') + '.png';
  c.toBlob(b => { if (!b) { toast('Could not make a picture.'); return; } download(b, name); toast(`Picture saved: ${name}`); }, 'image/png');
});
// New: start this product (sign or lamp) again from scratch, after asking. The other design is kept.
$('#btn-new').addEventListener('click', async () => {
  const what = nameOf(state.product);
  if (!(await ask('Start a new design?', `Your current ${what} design will be lost. (Undo can still bring it back.)`, 'Start new', 'Cancel'))) return;
  replaceDesign(withPart({ ...defaultState(), product: state.product }, state.product)); fitSoon();
  toast(`Started a new ${what}`);
});
// Welcome / About: what this is, that it is free, what it makes and how to use it.
const CONTACT = 'https://github.com/bukhsyed1/createforprint/issues';
function openAbout() {
  try { localStorage.setItem('signstudio.welcomed', '1'); } catch { /* ignore */ }
  const step = (n, t, d) => h('li', {}, h('span', { class: 'n' }, n), h('div', {}, h('b', {}, t), h('small', {}, d)));
  openModal(h('div', { class: 'about' },
    h('div', { class: 'kicker' }, 'CreateForPrint · createforprint.com'),
    h('h3', {}, 'Design personalised 3D prints'),
    h('p', { class: 'lead' }, `CreateForPrint is a free design tool that runs in your browser. Make any of ${Object.keys(PRODUCTS).length} kinds of print, from ${Object.values(PRODUCTS).slice(0, 3).map(p => p.label.toLowerCase()).join(', ')} to ${Object.values(PRODUCTS).slice(-2).map(p => p.label.toLowerCase()).join(' and ')}, then download print-ready STL or 3MF files for Bambu Studio and other slicers.`),
    h('div', { class: 'facts' },
      h('span', {}, 'Free, no account, no sign-up'), h('span', {}, 'Your designs stay on your computer'),
      h('span', {}, 'No AMS needed: one colour per plate'), h('span', {}, `${TEMPLATES.length + LAMP_TEMPLATES.length + ITEM_TEMPLATES.length} templates for ${ALL_PRODUCTS.length} kinds of print`)),
    h('div', { class: 'makes' },
      Object.entries(PRODUCTS).map(([k, p]) => h('div', {}, icon(PRODUCT_ICON[k], 20), h('b', {}, p.label), h('small', {}, p.desc)))),
    h('h4', {}, 'How to use it'),
    h('ol', { class: 'how' },
      step('1', 'Start', 'Pick a template, or choose what to make with the button at the top, and type a name.'),
      step('2', 'Make it yours', 'Use the tabs on the right to change the style, fonts, decorations and colours. The 3D preview updates as you go.'),
      step('3', 'Print it', 'Choose Export for printing, open the file in Bambu Studio, and print each plate in its own colour.')),
    h('h4', {}, 'About and contact'),
    h('p', {}, 'CreateForPrint is made for people who print at home. It is free to use, and there is nothing to buy. Questions, problems or ideas? ',
      h('a', { href: CONTACT, target: '_blank', rel: 'noopener' }, 'Contact us on GitHub'), '. ',
      h('a', { href: '/about.html' }, 'About'), ' · ', h('a', { href: '/terms.html' }, 'Terms'), ' · ', h('a', { href: '/privacy.html' }, 'Privacy')),
    h('div', { class: 'btnrow' }, btn('Start designing', closeModal, 'primary'), btn('Browse templates', () => { closeModal(); openTemplates(); }))));
}
$('#btn-about').addEventListener('click', openAbout);
// phones: the secondary actions live behind the More button; any choice (or a tap elsewhere) closes it
{
  const bar = $('.topbar'), more = $('#btn-more');
  const setMore = open => { bar.classList.toggle('tools-open', open); more.setAttribute('aria-expanded', open ? 'true' : 'false'); };
  more.addEventListener('click', e => { e.stopPropagation(); setMore(!bar.classList.contains('tools-open')); });
  $('#tools').addEventListener('click', e => { if (e.target.closest('button')) setMore(false); });
  document.addEventListener('click', e => { if (!e.target.closest('#tools')) setMore(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMore(false); });
}
$('#btn-templates').addEventListener('click', openTemplates);
function openTemplates() {
  const grid = (list, product) => h('div', { class: 'tpl-grid' }, list.map(t => h('button', {
    class: 'tpl', onclick: async () => { closeModal(); if (await loadPart(t.make(), product, `The "${t.label}" template`)) fitSoon(), toast(`Loaded the ${t.label} template`); },
  }, h('b', {}, t.label), h('small', {}, t.desc))));
  const lists = { sign: TEMPLATES, lamp: LAMP_TEMPLATES, ...Object.fromEntries(ITEM_IDS.map(p => [p, ITEM_TEMPLATES.filter(t => t.product === p)])) };
  const list = lists[PAGE];
  openModal(h('div', {},
    h('h3', {}, `${PRODUCTS[PAGE].label} templates`),
    h('div', { class: 'hint' }, `${list.length} templates, all fully editable. A template replaces your current ${nameOf(PAGE)} design; Undo brings it back.`),
    grid(list, PAGE),
    h('div', { class: 'hint', style: { marginTop: '14px' } }, 'Looking for something else? ', h('a', { href: '/' }, 'See all products'), ', each with its own templates.')));
}
// Each product has its own page; switching goes there. This page's design is already saved.
function switchProduct(p) {
  if (p === PAGE || !PAGES[p]) return;
  pushHistory();
  location.href = pageUrl(p);
}
// put a design (a template or an opened file) in another product's place, then go to its page
function openOnPage(product, src) {
  try {
    const n = migrate(src); n.product = product;
    localStorage.setItem(LS.design(product), JSON.stringify(n));
    localStorage.removeItem(LS.thumb(product));
    const recent = JSON.parse(localStorage.getItem(LS.recent) || '{}');
    recent[product] = Date.now(); localStorage.setItem(LS.recent, JSON.stringify(recent));
    sessionStorage.setItem('cfp.fitOnOpen', '1'); // that page shrinks it to fit the printer, as a template here would
  } catch { /* storage blocked: the page opens with its own design */ }
  pushHistory();
  location.href = pageUrl(product);
}
function openProducts() {
  openModal(h('div', {},
    h('h3', {}, 'What do you want to make?'),
    h('div', { class: 'hint' }, 'Every kind has its own page and keeps its own design, so nothing is lost when you switch.'),
    h('div', { class: 'tpl-grid' }, Object.entries(PRODUCTS).map(([id, p]) => h('a', {
      class: 'tpl' + (id === PAGE ? ' on' : ''), href: pageUrl(id), onclick: e => { if (id === PAGE) { e.preventDefault(); closeModal(); } else pushHistory(); },
    }, icon(PRODUCT_ICON[id], 20), h('b', {}, p.label), h('small', {}, p.desc)))),
    h('div', { class: 'btnrow' }, h('a', { class: 'btn ghost', href: '/' }, '← All products'))));
}
$('#product').addEventListener('click', openProducts);
$('#scene').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.scene === 'power') setScene('on', !state.lamp.scene.on); else setScene('mode', b.dataset.scene);
});
function openShortcuts() {
  const k = (keys, what) => h('div', { class: 'kb' }, h('span', {}, keys.map(x => h('kbd', {}, x))), h('span', {}, what));
  openModal(h('div', { class: 'ask' }, h('h3', {}, 'Keyboard shortcuts'),
    h('div', { class: 'kbs' }, k(['Ctrl', 'Z'], 'Undo'), k(['Ctrl', 'Y'], 'Redo'), k(['1', '–', String(tabsFor().length)], 'Go to a tab'),
      k(['Delete'], 'Remove the selected decoration'), k(['Esc'], 'Close a dialog or menu'), k(['?'], 'Show this list')),
    h('div', { class: 'btnrow' }, btn('Done', closeModal, 'primary'))));
}
$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); redo(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && selected >= 0) {
    ensureManual(); state.deco.items.splice(selected, 1); selected = -1; requestBuild(); pushHistory(); renderPanel();
  } else if (e.key === '?' && !typing && $('#modal').classList.contains('hidden')) { e.preventDefault(); openShortcuts(); }
  else if (/^[1-9]$/.test(e.key) && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && $('#modal').classList.contains('hidden')) {
    const t = tabsFor()[+e.key - 1]; if (t) { tab = t[0]; renderTabs(); renderPanel(); }
  } else if (e.key === 'Escape') { closeModal(); $('#export-menu').classList.add('hidden'); selected = -1; viewer.setSelected(-1); renderPanel(); }
});

// view controls
$('#view-mode').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  for (const x of $('#view-mode').children) x.classList.toggle('on', x === b);
  viewer.setMode(b.dataset.mode);
});
$('#views').addEventListener('click', e => { const b = e.target.closest('button'); if (b) viewer.view(b.dataset.view); });
$('#explode').addEventListener('input', e => viewer.setExplode(+e.target.value));
$('#measure').addEventListener('click', e => { const on = !viewer.measureOn; viewer.setMeasure(on); e.currentTarget.classList.toggle('on', on); $('.stage').classList.toggle('measuring', on); e.currentTarget.setAttribute('aria-pressed', on); });

// ------------------------------------------------------------------ go
// Used by the WebMCP tools (agent.js) and handy in the console. Changes go through the same paths as the
// panels, so they can be undone.
const allTemplates = () => [
  ...TEMPLATES.map(t => ({ ...t, product: 'sign' })), ...LAMP_TEMPLATES.map(t => ({ ...t, product: 'lamp' })), ...ITEM_TEMPLATES,
];
window.createForPrint = window.signStudio = {
  viewer, switchProduct, get state() { return state; }, get result() { return result; },
  templates: () => allTemplates().map(t => ({ product: t.product, label: t.label, description: t.desc })),
  loadTemplate(label) {
    const t = allTemplates().find(x => x.label.toLowerCase() === String(label).toLowerCase());
    if (!t) return false;
    if (t.product !== PAGE) { openOnPage(t.product, withPart(t.make(), t.product)); return 'navigating'; }
    replaceDesign(withPart(t.make(), t.product)); fitSoon(); toast(`Loaded the ${t.label} template`);
    return true;
  },
  set: (path, val) => { set(path, val); renderPanel(); },
  update: fn => update(fn),
  ready: () => !!result && result.id === buildId,
  exportDesign: kind => doExport(kind),
};
registerPreviewFonts();
syncProduct();
renderPanel();
updateUndo();
document.fonts.ready.then(() => renderPanel());
try { if (sessionStorage.getItem('cfp.fitOnOpen')) { sessionStorage.removeItem('cfp.fitOnOpen'); touched = true; fitSoon(); } } catch { /* ignore */ }
