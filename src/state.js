// The full design is one plain JSON object. Everything in the GUI edits a path in it.
import { THEMES, MOTIFS } from './geom/motifs.js';
import { defaultItems } from './items.js';

import { PRINTERS } from './printers.js';
export { PRINTERS };

// Bambu basic PLA-like swatches
export const SWATCHES = [
  '#ffffff', '#f5f0e6', '#000000', '#7d7d7d', '#c9c9c9',
  '#e8505b', '#c12e2e', '#f49ac1', '#f28c38', '#f2c230',
  '#ffe680', '#2e8b57', '#7ec850', '#00a5a8', '#4fa3e0',
  '#6fa8dc', '#1f4e79', '#9b6dd6', '#8a5a3c', '#d4a373',
];

export const STYLES = {
  solid:     { label: 'Solid', hint: 'One solid letter. Names and motifs sit on top.' },
  layered:   { label: 'Layered', hint: 'Letter on top of a wider outline backing in a second color.' },
  framed:    { label: 'Two-tone', hint: 'Colored rim with a contrasting inner face, flush on top.' },
  bubble:    { label: 'Puffy', hint: 'Rounded, stepped "pillow" edges.' },
  pattern:   { label: 'Pattern', hint: 'Letter with a cut-out pattern (honeycomb, hearts, stars…).' },
  outline:   { label: 'Outline', hint: 'Only the letter walls, with an optional thin floor in a second color.' },
  shadowbox: { label: 'Shadow box', hint: 'Open box shaped like the letter; names stand inside it.' },
  led:       { label: 'LED light', hint: 'Hollow channel letter + separate diffuser face with names. Fit an LED strip/fairy lights inside.' },
  giftbox:   { label: 'Gift box', hint: 'Letter-shaped box with a separate lid. Names and decorations go on the lid.' },
};

export const SHAPES = {
  letter: 'Letter(s)', heart: 'Heart', circle: 'Circle / oval', rect: 'Rounded rectangle',
  star: 'Star', cloud: 'Cloud', hexagon: 'Hexagon', shield: 'Shield', none: 'No letter (name only)',
};

export function defaultName(i) {
  const texts = ['Jennifer', 'Marci', 'Liam'];
  return {
    text: texts[i] || 'Name', font: 'pacifico', size: 55, x: 0, y: i === 0 ? 0 : -45 * i, rot: i === 0 ? -15 : -10,
    curve: 0, spacing: 0, bold: 0, raise: 4, mount: 'bed', color: i === 0 ? '#ffffff' : ['#ffffff', '#f2c230', '#e8505b'][i],
    outline: { on: false, width: 2.5, color: '#1f4e79', raise: 2 },
  };
}

export function themeDeco(themeId, prev) {
  const t = THEMES[themeId] || THEMES.none;
  const colors = {};
  for (const [k, m] of Object.entries(MOTIFS)) colors[k] = { ...m.colors };
  return {
    theme: themeId,
    seed: prev?.seed ?? 1,
    size: prev?.size ?? 100,
    standOut: prev?.standOut ?? 3,
    press: prev?.press ?? 1,
    relief: prev?.relief ?? 'flat',
    counts: { ...t.counts },
    features: t.features.map(f => ({ ...f })),
    colors,
    keepOnLetter: true,
    manual: false,
    items: [],
  };
}

// short design ID, without look-alike characters (0/O, 1/I/L)
export function newMarkId() {
  const A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', r = new Uint32Array(6);
  (globalThis.crypto || { getRandomValues: a => a.map(() => Math.random() * 2 ** 32) }).getRandomValues(r);
  return [...r].map(x => A[x % A.length]).join('');
}
export function defaultState() {
  return {
    v: 1,
    style: 'solid',
    letter: {
      shape: 'letter', char: 'J', font: 'fredoka-700', height: 180, depth: 16, aspect: 1, bold: 0,
      round: 1, rotate: 0, color: '#6fa8dc', backing: 4,
    },
    styleOpts: {
      wall: 3, floor: 2, rim: 5, faceThick: 1.2, outlineW: 6, backThick: 4, secondColor: '#ffffff',
      bubbleSteps: 4, bubbleR: 4,
      pattern: 'honeycomb', cell: 12, gap: 2.4, border: 6, through: true, patternAngle: 0,
      lidThick: 3, lidTol: 0.3, lidColor: '#ffffff',
    },
    nameCount: 1,
    names: [defaultName(0), defaultName(1), defaultName(2)],
    texture: { type: 'none', cell: 6, gap: 2, height: 0.6, margin: 4, angle: 30, color: '', invert: false },
    deco: themeDeco('baby'),
    led: { mode: 'none', grooveW: 10, grooveD: 4, inset: 6, cableD: 6, puckD: 60, puckDepth: 9, standoff: 20, spacerInset: 8, spacerWall: 2.4, stripW: 8, spacerColor: '' },
    mount: { type: 'none', count: 2, spacing: 80, fromTop: 25, holeD: 5, magnetD: 10, magnetH: 3, magnetCount: 4 },
    base: { on: false, depth: 60, height: 12, slotDepth: 8, tol: 0.4, margin: 8, color: '#ffffff', text: '', textFont: 'fredoka-700', textSize: 9, textColor: '#1f4e79' },
    assembly: { mode: 'pieces', depth: 4, tol: 0.15, faceDown: false },
    joints: { mode: 'auto', cutsX: 0, cutsY: 0, type: 'dovetail', tol: 0.25 },
    fit: { printer: 'a2l', bedW: 330, bedD: 320, bedH: 325, maxColors: 4, changer: true, mark: { on: true, text: 'CreateForPrint', owner: '', licence: 'none' } },
    markId: newMarkId(), // this design's ID: in the hidden mark, the exported files and the build guide
    product: 'sign',
    lamp: defaultLamp(),
    ...defaultItems(),
  };
}

// Table lamp for the LED puck kit (Bambu Lab LED Lamp Kit 001: puck Ø59 × 8 mm).
export function defaultLamp() {
  return {
    shape: 'cylinder', width: 90, depth: 90, height: 130, corner: 10, petals: 8, wall: 2.4, taper: 1, twist: 0,
    pattern: 'mountains', seed: 3, density: 1, scale: 1, line: 2.2, motif: 'heart', marginTop: 8, marginBottom: 8, flip: false, tipSupports: false,
    text: { on: false, text: 'Jennifer', font: 'pacifico', size: 24, pos: 0.5, around: 0, spacing: 0, bold: 0, clear: 2.5 },
    sleeveColor: '#1f2a44', baseColor: '', capColor: '',
    glow: { on: true, color: '#ffffff', thick: 0.8 },
    base: { style: 'twist', height: 20, flare: 2, cable: 'bottom', cableW: 8, cableH: 5, feet: false },
    cap: { type: 'sleeve', thick: 3, vent: 'circles', cell: 9 },
    kit: { puckD: 59.5, puckH: 8.3 },
    tol: 0.3,
    scene: { mode: 'desk', light: '#ffd9a0', power: 1, on: true },
  };
}

// deep get/set by dotted path
export function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}
export function setPath(obj, path, val) {
  const ks = path.split('.');
  let o = obj;
  for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]];
  o[ks[ks.length - 1]] = val;
}

// Bring an older/partial saved design up to the current schema.
export function migrate(s) {
  const d = defaultState();
  const merge = (a, b) => {
    if (Array.isArray(a)) return Array.isArray(b) ? b.map((x, i) => (a[i] !== undefined && typeof a[i] === 'object' ? merge(a[i], x) : x)) : a;
    if (a && typeof a === 'object') {
      const out = { ...a };
      if (b && typeof b === 'object') for (const k of Object.keys(b)) out[k] = k in a ? merge(a[k], b[k]) : b[k];
      return out;
    }
    return b === undefined ? a : b;
  };
  const m = merge(d, s);
  if (s?.layered && s.layered.tuck === undefined) m.layered.tuck = false; // older plaques keep their decorations whole
  if (s?.deco?.counts) m.deco.counts = { ...s.deco.counts }; // a design's own decoration counts replace the defaults
  while (m.names.length < 3) m.names.push(defaultName(m.names.length));
  // drop decorations that no longer exist (e.g. the one-colour rainbow)
  m.deco.features = (m.deco.features || []).filter(f => MOTIFS[f.type]);
  m.deco.items = (m.deco.items || []).filter(f => MOTIFS[f.type]);
  for (const k of Object.keys(m.deco.counts || {})) if (!MOTIFS[k]) delete m.deco.counts[k];
  // a listed printer always uses its own bed; older saves had no build height
  const pr = PRINTERS[m.fit.printer];
  if (!pr) m.fit.printer = 'custom';
  else if (m.fit.printer !== 'custom') Object.assign(m.fit, { bedW: pr.w, bedD: pr.d, bedH: pr.h });
  if (m.fit.printer === 'custom' && !s?.fit?.bedH) m.fit.bedH = PRINTERS.custom.h;
  // visitors' designs are theirs (see the Terms): the early default of '© CreateForPrint, personal use only' becomes no licence note
  const mk = m.fit.mark = { ...d.fit.mark, ...(m.fit.mark || {}) };
  mk.on = true; // the hidden mark can't be switched off for now
  if (mk && mk.owner === 'CreateForPrint' && mk.licence === 'personal') Object.assign(mk, { owner: '', licence: 'none' });
  if (!s?.markId) m.markId = newMarkId(); // older saves and templates get their own ID
  // character lamps were removed: a design saved with one falls back to the round lamp
  if (m.lamp.shape === 'character') m.lamp.shape = defaultLamp().shape;
  delete m.lamp.char;
  return m;
}
