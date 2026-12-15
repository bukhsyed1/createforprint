// Geometry worker: keeps heavy CSG off the UI thread.
import Module from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import { parse } from 'opentype.js';
import { createBuilder, trackMemory } from './geom/build.js';
import { MOTIFS, makeMotif } from './geom/motifs.js';
import { LACE, makeLace } from './geom/lace.js';
import { createLampBuilder } from './geom/lamp.js';
import { lampHoles, LAMP_PATTERNS } from './geom/lamppatterns.js';
import { createItemBuilder } from './geom/items.js';
import { isItem } from './items.js';
import { applyMark } from './geom/mark.js';

let builder = null, lampBuilder = null, itemBuilder = null, mem = null, ready = null;
const fonts = new Map();
const fontLoads = new Map();
let fontUrls = {};
let latest = null, scheduled = false;

// (re)start the geometry engine; after a crash ("Aborted()") a fresh one replaces it
async function startEngine() {
  const M0 = await Module({ locateFile: () => wasmUrl });
  M0.setup();
  mem = trackMemory(M0);
  builder = createBuilder(mem.M, id => fonts.get(id) || fonts.get('fredoka-700'));
  lampBuilder = createLampBuilder(mem.M, builder.textCS);
  itemBuilder = createItemBuilder(mem.M, builder.textCS);
}
const crashed = e => e instanceof WebAssembly.RuntimeError || /Aborted|memory access out of bounds|unreachable/i.test(String(e && e.message || e));

async function init(urls) {
  fontUrls = urls;
  await startEngine();
  await loadFont('fredoka-700');
  // motif icons for the GUI (2D outlines)
  const icons = {};
  for (const type of Object.keys(MOTIFS)) {
    icons[type] = makeMotif(mem.M.CrossSection, type).map(l => ({ role: l.role, polys: l.cs.toPolygons() }));
  }
  for (const type of Object.keys(LACE)) icons[type] = makeLace(mem.M.CrossSection, type).map(l => ({ role: l.role, polys: l.cs.toPolygons() }));
  // lamp pattern previews: a 120 × 70 mm piece of unrolled sleeve
  const lampIcons = {};
  for (const type of Object.keys(LAMP_PATTERNS)) {
    try { lampIcons[type] = lampHoles(mem.M.CrossSection, type, { P: 120, v0: 0, v1: 70, seed: 3, density: 1, scale: 0.75, line: 1.5, motif: 'heart' }).toPolygons(); }
    catch { lampIcons[type] = []; }
    mem.free();
  }
  mem.free();
  postMessage({ type: 'ready', icons, lampIcons });
}

function loadFont(id) {
  if (fonts.has(id)) return Promise.resolve();
  if (fontLoads.has(id)) return fontLoads.get(id);
  const url = fontUrls[id];
  if (!url) return Promise.resolve();
  const p = fetch(url).then(r => r.arrayBuffer()).then(buf => { fonts.set(id, parse(buf)); }).catch(e => console.warn('font', id, e));
  fontLoads.set(id, p);
  return p;
}

async function runLatest() {
  scheduled = false;
  const job = latest; latest = null;
  if (!job) return;
  const st = job.state;
  const lamp = st.product === 'lamp', item = isItem(st.product);
  const need = new Set(item ? [st[st.product].font, 'fredoka-700'] : lamp ? [st.lamp.text.font] : [st.letter.font, st.base.textFont, ...st.names.slice(0, st.nameCount).map(n => n.font)]);
  await Promise.all([...need].map(loadFont));
  if (latest) { schedule(); return; } // a newer request arrived while fonts loaded
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { result, transfer } = (item ? itemBuilder : lamp ? lampBuilder : builder).build(st);
      const mk = st.fit?.mark;
      { // hidden maker's mark: always on for now (a blank text falls back to the site's name); never let it stop the build
        try { const t0 = performance.now(); applyMark(mem.M, builder.textCS, result, { text: (String(mk?.text || '').trim() || 'CreateForPrint').slice(0, 24), id: st.markId }); result.markMs = Math.round(performance.now() - t0); } catch (e) { console.warn('mark skipped', e); }
      }
      postMessage({ type: 'result', id: job.id, result }, transfer);
      try { mem.free(); } catch { /* ignore */ }
      return;
    } catch (e) {
      if (crashed(e) && attempt === 0) { await startEngine(); continue; } // engine died: restart it and try again
      try { mem.free(); } catch { /* engine is gone */ }
      postMessage({ type: 'error', id: job.id, message: String(e && e.message || e) });
      return;
    }
  }
}
function schedule() { if (!scheduled) { scheduled = true; setTimeout(runLatest, 0); } }

onmessage = async (ev) => {
  const m = ev.data;
  if (m.type === 'init') { ready = init(m.fontUrls); return; }
  await ready;
  if (m.type === 'font') {
    try { fonts.set(m.id, parse(m.buffer)); postMessage({ type: 'fontok', id: m.id }); }
    catch (e) { postMessage({ type: 'fonterr', id: m.id, message: String(e.message || e) }); }
  } else if (m.type === 'build') {
    latest = m; schedule();
  }
};
