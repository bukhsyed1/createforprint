// WebMCP: tools an in-browser agent can call to design with CreateForPrint (navigator.modelContext).
// They are registered as soon as the page loads, before the 3D engine starts, and call into the app
// through window.createForPrint once it is ready. Every change can be undone like a change in the panels.
import { PRODUCTS, ITEM_IDS } from './items.js';
import { pageUrl } from './pages.js';

// the product this page designs (none on the home page)
const PAGE_PRODUCT = document.body?.dataset.product || null;

const PRODUCT_IDS = Object.keys(PRODUCTS);
const app = () => window.createForPrint;
const reply = obj => ({ content: [{ type: 'text', text: typeof obj === 'string' ? obj : JSON.stringify(obj, null, 1) }] });
const notReady = () => reply({ error: PAGE_PRODUCT ? 'The designer is still loading. Try again in a moment.' : 'This is the home page. Open a product first with choose_product.' });
const wait = ms => new Promise(r => setTimeout(r, ms));
// wait (up to ~8 s) until the preview has caught up with the last change
async function settled() {
  for (let i = 0; i < 40; i++) { await wait(200); if (app()?.ready()) return true; }
  return false;
}
const getAt = (o, path) => path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
// the part of the design state that belongs to a product, as a path prefix ('' = the sign, which is the root)
const scope = p => (p === 'sign' ? '' : p + '.');
const SIGN_SKIP = ['v', 'product', 'fit', 'lamp', ...ITEM_IDS];

function summary() {
  const a = app(), st = a.state, p = st.product, r = a.result;
  const part = p === 'sign' ? Object.fromEntries(Object.entries(st).filter(([k]) => !SIGN_SKIP.includes(k))) : st[p];
  return {
    product: p, productLabel: PRODUCTS[p].label, printer: st.fit?.printer,
    design: part,
    preview: r ? { sizeMm: r.size?.map(x => Math.round(x)), plates: r.plates, pieces: r.pieces?.length, coloursInOnePiece: r.ams || 1, warnings: r.warnings || [] } : null,
  };
}

const TOOLS = [
  {
    name: 'list_products',
    description: 'List the kinds of 3D print CreateForPrint can design (name sign, LED lamp, desk organizer, letter shelf, pen or plant pot, bookends, keychains), with the one currently open.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    execute: async () => reply({ current: PAGE_PRODUCT, pages: Object.fromEntries(PRODUCT_IDS.map(id => [id, pageUrl(id)])), products: PRODUCT_IDS.map(id => ({ id, label: PRODUCTS[id].label, description: PRODUCTS[id].desc })) }),
  },
  {
    name: 'list_templates',
    description: 'List the ready-made design templates, optionally for one product. Load one with load_template. Only available on a product page (not the home page).',
    inputSchema: { type: 'object', properties: { product: { type: 'string', enum: PRODUCT_IDS, description: 'Only templates for this product' } } },
    annotations: { readOnlyHint: true },
    execute: async ({ product } = {}) => { if (!app()) return notReady(); return reply(app().templates().filter(t => !product || t.product === product)); },
  },
  {
    name: 'choose_product',
    description: 'Open the designer for a kind of print. Every product has its own page and keeps its own design, so nothing is lost. This loads a new page: call the tools again once it has loaded.',
    inputSchema: { type: 'object', properties: { product: { type: 'string', enum: PRODUCT_IDS } }, required: ['product'] },
    execute: async ({ product }) => {
      if (!PRODUCTS[product]) return reply({ error: `Unknown product. Use one of: ${PRODUCT_IDS.join(', ')}` });
      if (product === PAGE_PRODUCT) return app() ? reply(summary()) : notReady();
      setTimeout(() => (app() ? app().switchProduct(product) : (location.href = pageUrl(product))), 50);
      return reply({ opening: pageUrl(product), note: 'A new page is loading. Call get_design once it has loaded.' });
    },
  },
  {
    name: 'load_template',
    description: 'Load a template by its label (from list_templates). It replaces the current design of that product only; Undo brings the old one back.',
    inputSchema: { type: 'object', properties: { label: { type: 'string', description: 'The template label, e.g. "Fluted pen cup"' } }, required: ['label'] },
    execute: async ({ label }) => {
      if (!app()) return notReady();
      const ok = app().loadTemplate(label);
      if (!ok) return reply({ error: `No template called "${label}". Call list_templates to see them.` });
      if (ok === 'navigating') return reply({ note: 'That template is for another product, so its page is loading. Call get_design once it has loaded.' });
      await settled(); return reply(summary());
    },
  },
  {
    name: 'set_name',
    description: 'Set the name or text on the current design. For bookends, "text" is the left bookend and "right" the right one. For keychains, give several names separated by new lines or commas to make a set.',
    inputSchema: { type: 'object', properties: { text: { type: 'string' }, right: { type: 'string', description: 'Bookends only: text for the right bookend' } }, required: ['text'] },
    execute: async ({ text, right }) => {
      const a = app(); if (!a) return notReady();
      const p = a.state.product, t = String(text).slice(0, 400);
      a.update(s => {
        if (p === 'sign') { if (s.names?.[0]) s.names[0].text = t; }
        else if (p === 'lamp') { s.lamp.text.text = t; s.lamp.text.on = !!t; }
        else if (p === 'bookend') { s.bookend.left = t; if (right != null) s.bookend.right = String(right); }
        else if (p === 'keychain') s.keychain.names = t;
        else s[p].text = t;
      });
      await settled(); return reply(summary());
    },
  },
  {
    name: 'get_design',
    description: 'Read the current design: the product, all of its settings (the names usable with set_option), its size, plates and any warnings.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    execute: async () => (app() ? reply(summary()) : notReady()),
  },
  {
    name: 'set_option',
    description: 'Change one setting of the current design, using a setting name from get_design. Examples for a pot: "texture" = "flutes", "texN" = 20, "color" = "#f49ac1". Use dots for nested settings, e.g. "deco.type".',
    inputSchema: { type: 'object', properties: { option: { type: 'string' }, value: { description: 'A number, text, true/false or #rrggbb colour of the same kind as the current value' } }, required: ['option', 'value'] },
    execute: async ({ option, value }) => {
      const a = app(); if (!a) return notReady();
      const p = a.state.product, path = scope(p) + String(option).replace(/^\.+/, '');
      if (p === 'sign' && SIGN_SKIP.includes(path.split('.')[0])) return reply({ error: 'That setting does not belong to the sign.' });
      const cur = getAt(a.state, path);
      if (cur === undefined || (cur !== null && typeof cur === 'object')) return reply({ error: `"${option}" is not a setting of the ${PRODUCTS[p].label.toLowerCase()}. Call get_design to see them.` });
      let v = value;
      if (typeof cur === 'number') { v = Number(value); if (!Number.isFinite(v)) return reply({ error: `"${option}" needs a number.` }); }
      else if (typeof cur === 'boolean') v = value === true || value === 'true';
      else v = String(value);
      a.set(path, v); await settled(); return reply(summary());
    },
  },
  {
    name: 'export_design',
    description: 'Download the current design as a print file: "bambu" (3MF for Bambu Studio, with plates and filament colours), "generic" (3MF for other slicers) or "stl" (zip of STL files). The file goes to the user\'s downloads.',
    inputSchema: { type: 'object', properties: { format: { type: 'string', enum: ['bambu', 'generic', 'stl'] } }, required: ['format'] },
    execute: async ({ format }) => {
      const a = app(); if (!a) return notReady();
      if (!(await settled())) return reply({ error: 'The preview is still updating. Try again in a moment.' });
      await a.exportDesign(format); return reply({ ok: true, format });
    },
  },
];

const mc = typeof navigator !== 'undefined' ? navigator.modelContext : null;
if (mc) {
  try {
    if (typeof mc.registerTool === 'function') for (const t of TOOLS) mc.registerTool(t);
    else if (typeof mc.provideContext === 'function') mc.provideContext({ tools: TOOLS });
  } catch (e) { console.warn('WebMCP tools could not be registered', e); }
}
export { TOOLS as webmcpTools };
