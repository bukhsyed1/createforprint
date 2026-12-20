// Geometry engine: turns the design state into printable, non-overlapping colored parts.
// Runs inside a Web Worker. Coordinates: millimetres, X right, Y up/back, Z = print height (bed at 0).
import { MOTIFS, makeMotif, motifAt } from './motifs.js';
import { LACE, solidOutline } from './lace.js';
import { patternCells } from './patterns.js';

const LAYER = { body: 0, second: 0, texture: 1, outline: 2, name: 3, deco: 4 };

// A warning, plus (when the app can fix it) how: set: { path: value }, scale: k (the whole design), or info: true
// for a note about something already handled. The app shows a Fix button and repeats it until the warning is gone.
export function warnFix(W, text, fix) { W.push(text); if (fix) (W.fixes || (W.fixes = [])).push({ text, ...fix }); }

export function createBuilder(M, getFont) {
  const { CrossSection: CS, Manifold: MF } = M;
  const EMPTY = () => new CS([]);
  const isEmpty = cs => !cs || cs.area() < 1e-4;
  const ext = (cs, h, z0 = 0) => (isEmpty(cs) || h <= 0.01 ? null : cs.extrude(h).translate([0, 0, z0]));

  // ---------- text ----------
  function flatten(cmds) {
    const contours = []; let cur = null, px = 0, py = 0;
    const push = (x, y) => cur.push([x, -y]);
    for (const c of cmds) {
      if (c.type === 'M') { cur = []; contours.push(cur); px = c.x; py = c.y; push(px, py); }
      else if (c.type === 'L') {
        const len = Math.hypot(c.x - px, c.y - py), n = Math.max(1, Math.ceil(len / 3));
        for (let i = 1; i <= n; i++) push(px + (c.x - px) * i / n, py + (c.y - py) * i / n);
        px = c.x; py = c.y;
      } else if (c.type === 'Q') {
        for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; push(u * u * px + 2 * u * t * c.x1 + t * t * c.x, u * u * py + 2 * u * t * c.y1 + t * t * c.y); }
        px = c.x; py = c.y;
      } else if (c.type === 'C') {
        for (let i = 1; i <= 10; i++) {
          const t = i / 10, u = 1 - t;
          push(u * u * u * px + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x,
               u * u * u * py + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y);
        }
        px = c.x; py = c.y;
      }
    }
    return contours.filter(c => c.length >= 3);
  }

  // Text outline at nominal size 100 units, as a CrossSection (y up). Each glyph is unioned separately
  // so overlapping script letters merge into one solid name.
  function textCS(fontId, text, spacing = 0) {
    const font = getFont(fontId);
    if (!font || !text) return EMPTY();
    const size = 100, scale = size / font.unitsPerEm;
    let glyphs;
    try { glyphs = font.stringToGlyphs(text); } // full shaping (ligatures, contextual script forms)
    catch { glyphs = [...text].map(ch => font.charToGlyph(ch)); } // some fonts use features opentype.js can't apply
    let x = 0; const parts = [];
    for (let i = 0; i < glyphs.length; i++) {
      const g = glyphs[i];
      const contours = flatten(g.getPath(x, 0, size).commands);
      if (contours.length) parts.push(CS.nonZero(contours));
      x += (g.advanceWidth || 0) * scale + spacing * size * 0.05;
      if (i < glyphs.length - 1 && font.getKerningValue) x += font.getKerningValue(g, glyphs[i + 1]) * scale;
    }
    return parts.length ? CS.union(parts) : EMPTY();
  }
  const centerCS = cs => {
    const b = cs.bounds();
    return cs.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]);
  };
  const sizeTo = (cs, h) => {
    const b = cs.bounds(), hh = b.max[1] - b.min[1];
    return hh > 0 ? cs.scale(h / hh) : cs;
  };
  const bend = (cs, deg) => {
    if (!deg) return cs;
    const b = cs.bounds(), w = b.max[0] - b.min[0];
    const R = w / (deg * Math.PI / 180);
    return cs.warp(v => { const t = v[0] / R, r = R + v[1]; v[0] = r * Math.sin(t); v[1] = r * Math.cos(t) - R; });
  };

  // ---------- primitive shapes ----------
  function primitive(shape, H, aspect) {
    const W = H * aspect;
    let cs;
    switch (shape) {
      case 'heart': case 'cloud': case 'star': {
        const t = shape === 'star' ? 'star' : shape;
        cs = CS.union(makeMotif(CS, t).map(l => l.cs));
        break;
      }
      case 'circle': cs = CS.circle(0.5, 128); break;
      case 'rect': cs = CS.square([0.9, 0.9], true).offset(0.05, 'Round', 2, 64); break;
      case 'hexagon': { const p = []; for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * Math.PI / 180; p.push([Math.cos(a) * 0.5, Math.sin(a) * 0.5]); } cs = CS.nonZero([p]); break; }
      case 'shield': {
        const p = [[-0.42, 0.5], [0.42, 0.5], [0.42, 0.05]];
        for (let i = 0; i <= 20; i++) { const t = i / 20; p.push([0.42 * (1 - t) * Math.cos(t * Math.PI / 2) ** 0.4, 0.05 - 0.55 * Math.sin(t * Math.PI / 2)]); }
        for (let i = 20; i >= 0; i--) { const t = i / 20; p.push([-0.42 * (1 - t) * Math.cos(t * Math.PI / 2) ** 0.4, 0.05 - 0.55 * Math.sin(t * Math.PI / 2)]); }
        p.push([-0.42, 0.05]);
        cs = CS.nonZero([p]).offset(0.02, 'Round');
        break;
      }
      default: cs = CS.square(1, true);
    }
    cs = centerCS(cs);
    const b = cs.bounds();
    return cs.scale([W / (b.max[0] - b.min[0]), H / (b.max[1] - b.min[1])]);
  }

  // ---------- helpers ----------
  const inside = (cs, pts) => cs.windingNumber ? cs.windingNumber(pts).map(w => w !== 0) : pts.map(() => true);
  function gridPoints(cs, step) {
    const b = cs.bounds(), pts = [];
    for (let x = b.min[0] + step / 2; x < b.max[0]; x += step)
      for (let y = b.min[1] + step / 2; y < b.max[1]; y += step) pts.push([x, y]);
    const ok = inside(cs, pts);
    return pts.filter((_, i) => ok[i]);
  }
  function farthestPoints(region, n, step = 3) {
    const cand = gridPoints(region, step);
    if (!cand.length) return [];
    const out = [cand.reduce((a, p) => (p[1] > a[1] ? p : a), cand[0])];
    while (out.length < n) {
      let best = null, bd = -1;
      for (const p of cand) {
        const d = Math.min(...out.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])));
        if (d > bd) { bd = d; best = p; }
      }
      if (!best || bd < step) break;
      out.push(best);
    }
    return out;
  }
  function nearestInside(region, target, step = 2) {
    const pts = gridPoints(region, step);
    let best = null, bd = Infinity;
    for (const p of pts) { const d = Math.hypot(p[0] - target[0], p[1] - target[1]); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  function lowestPoint(cs) { // a point on the lowest part of a region
    const b = cs.bounds();
    const strip = cs.intersect(CS.square([b.max[0] - b.min[0] + 20, 3]).translate([b.min[0] - 10, b.min[1]]));
    const sb = strip.bounds();
    return isEmpty(strip) ? [(b.min[0] + b.max[0]) / 2, b.min[1]] : [(sb.min[0] + sb.max[0]) / 2, b.min[1]];
  }
  function deepestPoint(cs) {
    let lo = 0, hi = 200;
    for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (isEmpty(cs.offset(-m))) hi = m; else lo = m; }
    const core = cs.offset(-lo * 0.9).decompose().sort((a, b) => b.area() - a.area())[0] || cs;
    const b = core.bounds();
    const c = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2];
    return { p: inside(core, [c])[0] ? c : (nearestInside(core, c, 1) || c), r: lo };
  }
  function rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- decorations ----------
  function motifLayers(type, sizeMm, rot, x, y) {
    return motifAt(CS, type, sizeMm).map(l => ({ role: l.role, cs: l.cs.rotate(rot).translate([x, y]) }));
  }
  // the filled outline, for finding room: drawn once per kind, then moved around
  const outlines = new Map(), keep = M.keep || (o => o); // cached across builds, so kept out of the memory clean-up
  function motifOutline(type, sizeMm, rot, x, y) {
    if (!outlines.has(type)) { const u = CS.union(makeMotif(CS, type).map(l => l.cs)); outlines.set(type, keep(LACE[type] ? solidOutline(CS, u).simplify(0.008) : u)); }
    return outlines.get(type).scale(sizeMm).rotate(rot).translate([x, y]);
  }
  const openwork = type => (LACE[type] ? 1.6 : 1); // lace is drawn bigger, so its openings stay open
  function placeDeco(deco, region, baseMm, warnings) {
    const placed = [];
    if (isEmpty(region)) return placed;
    let occupied = EMPTY();
    const gap = Math.max(1.2, baseMm * 0.12);
    const fits = (shape, min = 0.985) => {
      const a = shape.area(); if (a <= 0) return false;
      const free = region.subtract(occupied);
      return shape.intersect(free).area() / a >= min;
    };
    const commit = (it) => {
      placed.push(it);
      const u = motifOutline(it.type, it.size, it.rot, it.x, it.y);
      occupied = occupied.add(u.offset(gap));
    };
    const b = region.bounds();
    const cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2;
    const anchors = {
      top: [cx, b.max[1]], bottom: [cx, b.min[1]], left: [b.min[0], cy], right: [b.max[0], cy], center: [cx, cy],
      'top-left': [b.min[0], b.max[1]], 'top-right': [b.max[0], b.max[1]], 'bottom-left': [b.min[0], b.min[1]], 'bottom-right': [b.max[0], b.min[1]],
    };
    // 1) featured motifs, pulled toward an anchor
    for (const [fi, f] of (deco.features || []).entries()) {
      if (!MOTIFS[f.type]) continue;
      const T = anchors[f.anchor] || anchors.center;
      let done = false;
      for (const shrink of [1, 0.85, 0.7, 0.55]) {
        const s = baseMm * (f.size || 1.5) * shrink * openwork(f.type);
        const cands = gridPoints(region, Math.max(1.5, s / 6)).sort((p, q) => Math.hypot(p[0] - T[0], p[1] - T[1]) - Math.hypot(q[0] - T[0], q[1] - T[1]));
        for (let i = 0; i < Math.min(cands.length, 400); i++) {
          const [x, y] = cands[i];
          const shape = motifOutline(f.type, s, f.rot || 0, x, y);
          if (fits(shape)) { commit({ type: f.type, x, y, rot: f.rot || 0, size: s, feature: true }); done = true; break; }
        }
        if (done) break;
      }
      if (!done) warnFix(warnings, `No room for the ${MOTIFS[f.type].label.toLowerCase()} decoration — try a smaller motif size or move the names.`, { label: 'Make it smaller', set: { [`deco.features.${fi}.size`]: Math.max(0.5, Math.round((f.size || 1.5) * 75) / 100) } });
    }
    // 2) scattered motifs
    const R = rng(deco.seed || 1);
    for (const [type, count] of Object.entries(deco.counts || {})) {
      if (!MOTIFS[type]) continue;
      let missed = 0;
      for (let k = 0; k < count; k++) {
        let ok = false;
        for (let a = 0; a < 80 && !ok; a++) {
          const x = b.min[0] + R() * (b.max[0] - b.min[0]), y = b.min[1] + R() * (b.max[1] - b.min[1]);
          // when space is tight (e.g. after a font change) try a slightly smaller size before giving up
          const s = baseMm * (0.75 + R() * 0.4) * (type === 'dot' ? 0.45 : openwork(type)) * (a < 40 ? 1 : a < 60 ? 0.85 : 0.7);
          const rot = (R() - 0.5) * 50;
          if (!inside(region, [[x, y]])[0]) continue;
          const shape = motifOutline(type, s, rot, x, y);
          if (fits(shape)) { commit({ type, x, y, rot, size: s }); ok = true; }
        }
        if (!ok) missed++;
      }
      if (missed) warnFix(warnings, `${missed} × ${MOTIFS[type].label.toLowerCase()} did not fit. Lower the count or motif size.`, { label: `Use ${Math.floor((count - missed) * 0.85)}`, set: { [`deco.counts.${type}`]: Math.floor((count - missed) * 0.85) } });
    }
    return placed;
  }

  // ---------- joints (splitting big signs) ----------
  function cutRegion(foot, axis, c, type, tabW, sign) {
    // region on the "low" side of a cut line (x < c for axis 'x', y < c for axis 'y'), with tabs
    const b = foot.bounds();
    const BIG = 5000;
    let low = axis === 'x' ? CS.square([BIG, BIG]).translate([c - BIG, -BIG / 2]) : CS.square([BIG, BIG]).translate([-BIG / 2, c - BIG]);
    if (type === 'straight') return low;
    // find where material crosses the cut line
    const strip = axis === 'x' ? foot.intersect(CS.square([1, BIG], true).translate([c, 0])) : foot.intersect(CS.square([BIG, 1], true).translate([0, c]));
    let flip = sign;
    for (const comp of strip.decompose()) {
      const cb = comp.bounds();
      const len = axis === 'x' ? cb.max[1] - cb.min[1] : cb.max[0] - cb.min[0];
      const w = Math.min(tabW, len * 0.55);
      if (w < 5) continue;
      const mid = axis === 'x' ? (cb.min[1] + cb.max[1]) / 2 : (cb.min[0] + cb.max[0]) / 2;
      const d = w * 0.75;
      let tab;
      if (type === 'dovetail') tab = CS.nonZero([[[-0.5, -w * 0.3], [d, -w / 2], [d, w / 2], [-0.5, w * 0.3]]]);
      else tab = CS.union([CS.square([d * 0.6, w * 0.45], true).translate([d * 0.3 - 0.3, 0]), CS.circle(w * 0.36, 48).translate([d * 0.6 + w * 0.15, 0])]);
      if (flip < 0) tab = tab.mirror([1, 0]);
      tab = axis === 'x' ? tab.translate([c, mid]) : tab.rotate(90).translate([mid, c]);
      low = flip > 0 ? low.add(tab) : low.subtract(tab);
      flip = -flip;
    }
    return low;
  }
  function splitCells(foot, cutsX, cutsY, type, tol) {
    const b = foot.bounds();
    const W = b.max[0] - b.min[0], H = b.max[1] - b.min[1];
    const tabW = Math.max(8, Math.min(20, Math.min(W, H) * 0.12));
    const cols = [], rows = [];
    let prev = null;
    for (let i = 1; i <= cutsX + 1; i++) {
      const low = i <= cutsX ? cutRegion(foot, 'x', b.min[0] + W * i / (cutsX + 1), type, tabW, i % 2 ? 1 : -1) : CS.square(10000, true);
      cols.push(prev ? low.subtract(prev) : low); prev = low;
    }
    prev = null;
    for (let i = 1; i <= cutsY + 1; i++) {
      const low = i <= cutsY ? cutRegion(foot, 'y', b.min[1] + H * i / (cutsY + 1), type, tabW, i % 2 ? 1 : -1) : CS.square(10000, true);
      rows.push(prev ? low.subtract(prev) : low); prev = low;
    }
    const cells = [];
    rows.forEach((r, ri) => cols.forEach((c, ci) => cells.push({ cs: c.intersect(r).offset(-tol / 2, 'Miter'), name: `${String.fromCharCode(65 + ri)}${ci + 1}` })));
    return cells;
  }

  // ---------- main build ----------
  function build(st) {
    const t0 = performance.now();
    const warnings = [];
    const L0 = st.letter, so = st.styleOpts, D = Math.max(2, L0.depth);
    const style = st.style;
    const hollow = style === 'led' || style === 'giftbox';
    let result_halo = null;

    // names (2D)
    // The outline around a name follows only its outside edge. The holes inside letters (e, a, o…)
    // and closed gaps between letters keep the colour underneath, and any strip of outline too thin to
    // print (or any tiny loose bit) is given to the name instead, so the outline is one clean band.
    const solidOf = cs => CS.union(cs.toPolygons().filter(p => p.reduce((a, q, k) => { const r = p[(k + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) > 0).map(p => CS.nonZero([p])));
    const nameOutline = (cs, w) => {
      const outer = solidOf(cs.offset(w, 'Round'));
      const ring = outer.subtract(solidOf(cs));
      const tol = Math.min(0.45, w * 0.35);
      let band = ring.offset(-tol, 'Round').offset(tol, 'Round').intersect(ring);
      band = CS.union(band.decompose().filter(c => c.area() >= 4));
      return { border: outer, ring: band, extra: ring.subtract(band) };
    };
    const names = [];
    for (let i = 0; i < Math.min(st.nameCount, 3); i++) {
      const n = st.names[i];
      if (!n || !n.text.trim()) continue;
      let cs = textCS(n.font, n.text, n.spacing);
      if (isEmpty(cs)) { warnFix(warnings, `Font for name ${i + 1} is missing characters.`, { label: 'Use a font that has them', set: { [`names.${i}.font`]: 'fredoka-700' } }); continue; }
      cs = centerCS(sizeTo(cs, n.size));
      if (n.bold) cs = cs.offset(n.bold, 'Round');
      cs = bend(cs, n.curve).rotate(n.rot).translate([n.x, n.y]);
      names.push({ i, n, cs, ...(n.outline.on ? nameOutline(cs, n.outline.width) : { border: null }) });
    }
    const namesAll = CS.union(names.map(x => x.border || x.cs));

    // letter / background shape (2D)
    let L;
    if (L0.shape === 'letter') {
      L = textCS(L0.font, (L0.char || 'A').slice(0, 4));
      if (isEmpty(L)) { L = textCS('fredoka-700', 'A'); warnFix(warnings, 'That character is not in the chosen font.', { label: 'Use a font that has it', set: { 'letter.font': 'fredoka-700' } }); }
      L = centerCS(sizeTo(L, L0.height));
      if (L0.aspect !== 1) L = L.scale([L0.aspect, 1]);
    } else if (L0.shape === 'none') {
      L = isEmpty(namesAll) ? CS.square(20, true) : namesAll.offset(Math.max(1.5, L0.backing), 'Round');
    } else {
      L = primitive(L0.shape, L0.height, L0.aspect);
    }
    if (L0.shape !== 'none') {
      if (L0.bold) L = L.offset(L0.bold, 'Round');
      if (L0.round > 0) L = L.offset(-L0.round, 'Round').offset(L0.round, 'Round');
      if (L0.rotate) L = L.rotate(L0.rotate);
    }

    // ---- pieces ----
    const pieces = [];
    const mkPiece = (id, label, foot) => { const p = { id, label, parts: [], foot, asm: 'flat' }; pieces.push(p); return p; };
    const addPart = (piece, id, label, solid, color, layer, priority, extra = {}) => {
      if (solid) piece.parts.push({ id, label, solid, color, layer, priority, ...extra });
    };

    let faceShape = L, faceTop = D, decoBottom = D - st.deco.press, faceInset = 0;
    const sign = mkPiece('sign', hollow ? (style === 'led' ? 'Light box' : 'Box') : 'Sign', L);
    let face = sign;

    switch (style) {
      case 'solid':
        addPart(sign, 'body', 'Letter', ext(L, D), L0.color, LAYER.body, 0);
        break;
      case 'layered': {
        const back = L.offset(so.outlineW, 'Round');
        sign.foot = back;
        addPart(sign, 'body', 'Letter', ext(L, D), L0.color, LAYER.body, 1);
        addPart(sign, 'back', 'Outline backing', ext(back, Math.min(so.backThick, D - 1)), so.secondColor, LAYER.body, 0);
        break;
      }
      case 'framed': {
        const inner = L.offset(-so.rim, 'Round');
        addPart(sign, 'body', 'Rim', ext(L, D), L0.color, LAYER.body, 0);
        addPart(sign, 'face', 'Inner face', ext(inner, so.faceThick, D - so.faceThick), so.secondColor, LAYER.body, 1);
        faceInset = so.rim; // decorations stay on the inner face, clear of the rim
        break;
      }
      case 'bubble': {
        const r = Math.min(so.bubbleR, D - 1, 12), n = Math.max(2, so.bubbleSteps | 0);
        const layers = [ext(L, D - r)];
        for (let i = 1; i <= n; i++) {
          const th = i / n * Math.PI / 2;
          layers.push(ext(L.offset(-r * (1 - Math.cos(th)), 'Round'), D - r + r * Math.sin(th)));
        }
        addPart(sign, 'body', 'Letter', MF.union(layers.filter(Boolean)), L0.color, LAYER.body, 0);
        faceInset = r; decoBottom = D - r;
        break;
      }
      case 'pattern': {
        const inner = L.offset(-so.border, 'Round');
        const cells = patternCells(CS, so.pattern, L.bounds(), so.cell, so.gap, so.patternAngle).intersect(inner);
        const body = ext(L, D);
        addPart(sign, 'body', 'Letter', ext(cells, D + 2, -1) ? body.subtract(ext(cells, D + 2, -1)) : body, L0.color, LAYER.body, 0);
        if (!so.through) addPart(sign, 'floor', 'Pattern floor', ext(cells, so.floor), so.secondColor, LAYER.body, 1);
        decoBottom = so.through ? 0 : so.floor;
        break;
      }
      case 'outline': {
        const inner = L.offset(-so.wall, 'Round');
        addPart(sign, 'body', 'Walls', ext(L.subtract(inner), D), L0.color, LAYER.body, 0);
        if (so.floor > 0) addPart(sign, 'floor', 'Floor', ext(inner, so.floor), so.secondColor, LAYER.body, 1);
        decoBottom = so.floor > 0 ? so.floor : 0; faceInset = so.wall;
        break;
      }
      case 'shadowbox': {
        // Names stand inside the box and must never be cut: the letter's holes are filled (a B becomes one
        // solid silhouette), and where a name still runs past the inside edge the box grows around it.
        const polyArea = p => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
        let box = CS.union(L.toPolygons().filter(p => polyArea(p) > 0).map(p => CS.nonZero([p])));
        if (!isEmpty(namesAll)) {
          const need = namesAll.offset(so.wall + 2, 'Round');
          if (need.subtract(box).area() > 1) {
            box = box.add(need).offset(6, 'Round').offset(-6, 'Round');
            warnFix(warnings, 'The box was made bigger so the names fit inside it.', { info: true });
          }
        }
        L = box; sign.foot = box;
        const inner = L.offset(-so.wall, 'Round');
        addPart(sign, 'body', 'Box', ext(L.subtract(inner), D), L0.color, LAYER.body, 0);
        addPart(sign, 'floor', 'Floor', ext(inner, so.floor), so.secondColor, LAYER.body, 0);
        faceShape = inner.offset(-0.4); faceTop = D; decoBottom = so.floor;
        break;
      }
      case 'led': case 'giftbox': {
        const inner = L.offset(-so.wall, 'Round');
        addPart(sign, 'body', style === 'led' ? 'Walls + back' : 'Box', MF.union([ext(L.subtract(inner), D), ext(L, so.floor)].filter(Boolean)), L0.color, LAYER.body, 0);
        if (style === 'led') {
          const cp = lowestPoint(inner.offset(-(st.led.cableD / 2 + 1.5)));
          sign.tools = [ext(CS.circle(st.led.cableD / 2, 32).translate([cp[0], cp[1] + 1]), so.floor + 2, -1)];
        }
        // lid
        const g = Math.min(1.2, so.lidThick - 1.2);
        const lidShape = L.offset(1.2, 'Round');
        const groove = L.offset(so.lidTol, 'Round').subtract(inner.offset(-so.lidTol, 'Round'));
        const lid = mkPiece('lid', style === 'led' ? 'Diffuser face' : 'Lid', lidShape);
        lid.asm = { lift: D - g };
        let lidSolid = ext(lidShape, so.lidThick);
        if (g > 0.2) lidSolid = lidSolid.subtract(ext(groove, g + 0.01, -0.01));
        addPart(lid, 'lid', lid.label, lidSolid, so.lidColor, LAYER.body, 0);
        face = lid; faceShape = lidShape; faceTop = so.lidThick; decoBottom = so.lidThick - 0.6;
        break;
      }
    }

    // ---- names ----
    const insideBox = style === 'shadowbox' ? faceShape : null;
    for (const { i, n, cs, ring, extra } of names) {
      let ncs = extra && !isEmpty(extra) ? cs.add(extra) : cs, bcs = ring && !isEmpty(ring) ? ring : null;
      if (insideBox) { ncs = ncs.intersect(insideBox); bcs = bcs && bcs.intersect(insideBox); }
      const top = n.mount === 'top' || insideBox ? faceTop : faceTop;
      let z0 = n.mount === 'top' ? faceTop - 0.6 : 0;
      if (n.mount === 'top') { ncs = ncs.intersect(faceShape); bcs = bcs && bcs.intersect(faceShape); }
      const h = top + n.raise - z0;
      if (h < 0.4) { warnFix(warnings, `Name ${i + 1} is sunk below the surface — increase its height.`, { label: 'Raise it', set: { [`names.${i}.raise`]: Math.round((n.raise + 1.6 - h) * 10) / 10 } }); continue; }
      addPart(face, `name${i}`, `Name ${i + 1}: ${n.text}`, ext(ncs, h, z0), n.color, LAYER.name, 10);
      if (bcs) addPart(face, `nameoutline${i}`, `Name ${i + 1} outline`, ext(bcs, Math.max(0.4, top + n.outline.raise - z0), z0), n.outline.color, LAYER.outline, 5);
      face.foot = face.foot.add(n.mount === 'top' ? EMPTY() : (bcs ? bcs.add(ncs) : ncs));
    }

    // ---- texture ----
    const tx = st.texture;
    if (tx.type !== 'none') {
      let region = faceShape.offset(-(tx.margin + faceInset), 'Round').subtract(namesAll.offset(1));
      const all = patternCells(CS, tx.type, region.bounds(), tx.cell, tx.gap, tx.angle);
      const cells = tx.invert ? region.subtract(all) : all.intersect(region); // invert: the lines between the shapes are raised (a web's strands)
      addPart(face, 'texture', 'Surface texture', ext(cells, tx.height + 0.3, faceTop - 0.3), tx.color || L0.color, LAYER.texture, 3);
    }

    // ---- decorations ----
    const dc = st.deco;
    const baseMm = Math.max(6, L0.height * 0.075) * dc.size / 100;
    let decoRegion = faceShape.offset(-(1.2 + faceInset), 'Round').subtract(namesAll.offset(1.5, 'Round'));
    let placements = dc.manual ? dc.items.filter(it => MOTIFS[it.type]) : placeDeco(dc, decoRegion, baseMm, warnings);
    const clipTo = dc.keepOnLetter ? faceShape.offset(-(0.6 + faceInset)).subtract(namesAll.offset(0.6)) : null;
    // A dome: straight sides up to h - r, then smaller and smaller outlines, so the top is rounded like a
    // sculpted relief. The steps are small enough to print without supports.
    const dome = (cs, h, z0, r) => {
      if (isEmpty(cs)) return null;
      r = Math.min(r, h * 0.85); if (r < 0.6) return ext(cs, h, z0);
      const n = 6, parts = [ext(cs, h - r, z0)];
      for (let i = 1; i <= n; i++) { const th = i / n * Math.PI / 2, c = cs.offset(-r * (1 - Math.cos(th)), 'Round'); if (!isEmpty(c)) parts.push(ext(c, h - r + r * Math.sin(th), z0)); }
      return MF.union(parts.filter(Boolean));
    };
    // a faceted star: each point rises to a ridge in the middle
    const facetStar = (it, h, z0) => {
      const pts = [], ro = it.size * 0.5, ri = ro * 0.48, a0 = (90 + it.rot) * Math.PI / 180;
      for (let i = 0; i < 10; i++) { const a = a0 + i * Math.PI / 5, r = i % 2 ? ri : ro; pts.push([it.x + r * Math.cos(a), it.y + r * Math.sin(a)]); }
      const top = [it.x, it.y, z0 + h], foot = Math.min(h * 0.3, 1.2);
      const hulls = [];
      for (let i = 0; i < 10; i += 2) {
        const a = pts[i], b = pts[(i + 9) % 10], c = pts[(i + 1) % 10];
        hulls.push(MF.hull([[a[0], a[1], z0], [b[0], b[1], z0], [c[0], c[1], z0], [it.x, it.y, z0], [a[0], a[1], z0 + foot], [b[0], b[1], z0 + foot], [c[0], c[1], z0 + foot], top]));
      }
      return MF.union(hulls);
    };
    const relief = dc.relief || 'flat';
    placements.forEach((it, idx) => {
      const c = dc.colors[it.type] || MOTIFS[it.type].colors;
      const z0 = dc.manual && !dc.keepOnLetter ? 0 : decoBottom, h = faceTop + dc.standOut - z0;
      if (it.type === 'star3d') { // always faceted, whatever the relief
        const ok = !clipTo || motifOutline('star3d', it.size, it.rot, it.x, it.y).subtract(clipTo).area() < 0.5;
        addPart(face, `deco${idx}main`, 'Faceted star', ok ? facetStar(it, Math.max(h, faceTop - z0 + it.size * 0.18), z0) : ext(motifOutline('star3d', it.size, it.rot, it.x, it.y).intersect(clipTo), h, z0), c.main || '#ffffff', LAYER.deco, 20, { motif: idx });
        return;
      }
      const layers = motifLayers(it.type, it.size, it.rot, it.x, it.y), puffy = relief === 'puffy';
      const r = it.size * 0.16;
      for (const l of layers) {
        const cs = clipTo ? l.cs.intersect(clipTo) : l.cs;
        const extra = l.role === 'main' ? 0 : 0.4;
        // puffy: the main shape is a dome, raised a little more than flat motifs; details stand on it
        const hh = puffy ? h + (l.role === 'main' ? Math.min(r * 0.8, 3) : Math.min(r * 0.8, 3) * 0.6 + 0.4) : h + extra;
        const solid = puffy ? dome(cs, hh, z0, l.role === 'main' ? r : r * 0.5) : ext(cs, hh, z0);
        addPart(face, `deco${idx}${l.role}`, `${MOTIFS[it.type].label}${l.role === 'main' ? '' : ' detail'}`,
          solid, c[l.role] || '#ffffff', LAYER.deco, l.role === 'main' ? 20 : 21, { motif: idx });
      }
    });

    // ---- LED (non-LED styles) & mounting: cut from the back (z = 0) of the sign ----
    const tools = sign.tools || [];
    const backShape = L;
    if (!hollow && st.led.mode === 'halo') {
      const outer = backShape.offset(-st.led.inset, 'Round');
      const groove = outer.subtract(outer.offset(-st.led.grooveW, 'Round'));
      const lp = lowestPoint(groove);
      const chan = CS.square([st.led.grooveW * 0.8, lp[1] - backShape.bounds().min[1] + 10]).translate([lp[0] - st.led.grooveW * 0.4, backShape.bounds().min[1] - 10]);
      const dd = Math.min(st.led.grooveD, D - 1.6);
      tools.push(ext(groove.add(chan.intersect(backShape.offset(2)).subtract(outer.offset(-st.led.grooveW))), dd + 1, -1));
    } else if (!hollow && st.led.mode === 'puck') {
      const { p } = deepestPoint(backShape);
      tools.push(ext(CS.circle(st.led.puckD / 2 + 0.3, 96).translate(p), Math.min(st.led.puckDepth, D - 1.6) + 1, -1));
      const lp = lowestPoint(backShape);
      tools.push(ext(CS.square([6, p[1] - lp[1] + 5]).translate([p[0] - 3, lp[1] - 5]), 4, -1));
    }
    const mt = st.mount;
    // a halo-lit wall sign hangs by its wall spacer, so the hanging cuts go there instead
    const onSpacer = !hollow && st.led.mode === 'wall';
    if (mt.type !== 'none' && !onSpacer) {
      const b = backShape.bounds();
      // no room: first use one mount in the middle, then make the letter's strokes fatter
      const noRoom = mt.count > 1 ? { label: 'Use one in the middle', set: { 'mount.count': 1 } } : { label: 'Make the letter bolder', set: { 'letter.bold': (L0.bold || 0) + 3 } };
      const targets = mt.count === 1 ? [[(b.min[0] + b.max[0]) / 2, b.max[1] - mt.fromTop]] : [[-mt.spacing / 2 + (b.min[0] + b.max[0]) / 2, b.max[1] - mt.fromTop], [mt.spacing / 2 + (b.min[0] + b.max[0]) / 2, b.max[1] - mt.fromTop]];
      if (mt.type === 'keyhole') {
        if (D < 7) warnFix(warnings, 'Keyholes need at least 7 mm thickness.', { label: 'Make it 7 mm thick', set: { 'letter.depth': 7 } });
        const deep = Math.min(5.5, D - 1.6), shank = Math.min(2.2, deep - 1.5);
        for (const t of targets) {
          const p = nearestInside(backShape.offset(-9), t); if (!p) { warnFix(warnings, 'No room for a keyhole.', noRoom); continue; }
          tools.push(ext(CS.circle(5, 48).translate(p), deep + 1, -1));
          tools.push(ext(CS.union([CS.square([4.5, 12]).translate([p[0] - 2.25, p[1]]), CS.circle(2.25, 32).translate([p[0], p[1] + 12])]), shank + 1, -1));
          tools.push(ext(CS.union([CS.square([10, 12]).translate([p[0] - 5, p[1]]), CS.circle(5, 48).translate([p[0], p[1] + 12])]), deep - shank, shank));
        }
      } else if (mt.type === 'holes') {
        for (const t of targets) {
          const p = nearestInside(backShape.offset(-(mt.holeD / 2 + 3)), t); if (!p) { warnFix(warnings, 'No room for a hanging hole.', noRoom); continue; }
          tools.push(ext(CS.circle(mt.holeD / 2, 32).translate(p), 400, -100));
        }
      } else if (mt.type === 'magnets') {
        const d = mt.magnetD + 0.25, h = Math.min(mt.magnetH + 0.2, D - 1.2);
        const pts = farthestPoints(backShape.offset(-(d / 2 + 2.5)), mt.magnetCount, 3);
        if (pts.length < mt.magnetCount) warnFix(warnings, 'Not all magnets fit — use smaller magnets.', pts.length ? { label: `Use ${pts.length}`, set: { 'mount.magnetCount': pts.length } } : { label: 'Use smaller magnets', set: { 'mount.magnetD': Math.max(3, mt.magnetD - 3) } });
        for (const p of pts) tools.push(ext(CS.circle(d / 2, 48).translate(p), h + 1, -1));
      }
    }

    // ---- base / stand (separate piece) ----
    const bs = st.base;

    // ---- fit-together pieces (the MakerWorld way): one colour per piece, no AMS ----
    // The letter gets pockets; every other colour (names, outlines, decorations) becomes its own piece
    // that sits in its pocket. Each colour prints on its own plate.
    const AS = st.assembly || {};
    const pieceMode = AS.mode === 'pieces';
    if (pieceMode) {
      const tol = Math.max(0.05, AS.tol ?? 0.15);
      let tiny = 0;
      for (const pc of [...pieces]) {
        if (pc.parts.length < 2) continue;
        const top = p => p.solid.boundingBox().max[2];
        const bodies = pc.parts.filter(p => p.layer === LAYER.body);
        if (!bodies.length) continue;
        // the base everything presses into: the highest body, unless that is only a thin frame (shadow box)
        const area = p => p.solid.project().area(), big = Math.max(...bodies.map(area));
        const solidish = bodies.filter(p => area(p) >= 0.6 * big);
        const host = solidish.reduce((a, b) => (top(b) > top(a) + 0.01 || (Math.abs(top(b) - top(a)) <= 0.01 && b.priority < a.priority) ? b : a));
        const hc = host.color.toLowerCase();
        // a raised part in the base's colour that sits on a face of another colour (a black web on a red
        // face) can't be part of the base: the face's pocket would cut it away. It becomes its own piece.
        const otherFoot = pc.parts.filter(p => p.color.toLowerCase() !== hc).map(p => p.solid.project());
        const onOther = p => p.layer !== LAYER.body && otherFoot.length && CS.union(otherFoot).intersect(p.solid.project()).area() > 0.3 * p.solid.project().area();
        const lifted = pc.parts.filter(p => p !== host && p.color.toLowerCase() === hc && onOther(p));
        const same = pc.parts.filter(p => p !== host && p.color.toLowerCase() === hc && !lifted.includes(p));
        // A body layer in another colour that wins over the base and is flush with its top (the face of
        // Two-tone) is set into a pocket like a name. Other bodies in another colour (an outline backing,
        // a shadow-box frame…) are separate pieces; where they overlap the base, the base gives way so
        // the two fit together instead of filling the same space.
        const flushFace = p => p.priority > host.priority && Math.abs(top(p) - top(host)) < 0.5;
        const otherBodies = bodies.filter(p => p !== host && p.color.toLowerCase() !== hc);
        const glued = otherBodies.filter(p => !flushFace(p));
        const inlays = pc.parts.filter(p => lifted.includes(p) || ((p.layer !== LAYER.body || flushFace(p)) && p.color.toLowerCase() !== hc)).sort((a, b) => b.priority - a.priority);
        const zTop = pc === face ? faceTop : top(host);
        const depth = Math.min(AS.depth ?? 4, zTop - 1.2);
        let hostSolid = same.length ? MF.union([host.solid, ...same.map(p => p.solid)]) : host.solid;
        if (glued.length) hostSolid = hostSolid.subtract(MF.union(glued.map(g => g.solid)));
        const newParts = [];
        if (inlays.length && depth >= 0.8) {
          // face down, pockets stay 1.2 mm inside the edge (closed all round, so the pocket floor bridges);
          // face up they may run out to the edge and the piece fills it flush
          const baseHost = hostSolid, hostFoot = baseHost.project(), inside = AS.faceDown ? hostFoot.offset(-1.2, 'Round') : hostFoot.offset(0.01);
          let taken = EMPTY();
          const pockets = [], groups = new Map();
          for (const p of inlays) {
            let F = p.solid.project().simplify(0.03).subtract(taken);
            if (F.area() < 4) { tiny++; continue; } // too small to handle: the piece below fills it
            F = F.offset(-0.05).offset(0.05); // drop slivers
            if (F.area() < 4) { tiny++; continue; }
            const zt = top(p);
            // the surface the piece sits on (the face, or the floor of a shadow box…)
            const under = baseHost.intersect(ext(F.offset(-0.3), 2000, -1000));
            const zs = under.isEmpty() ? zTop : Math.min(zTop, under.boundingBox().max[2]);
            const d = Math.min(AS.depth ?? 4, zs - 1.2);
            let key = F.intersect(inside);
            if (d < 0.8 || key.area() < 4) key = EMPTY();
            const zb = zs - (isEmpty(key) ? 0 : d);
            // the piece: its full shape from the surface up, plus a "key" that fits the pocket, with a
            // stepped 0.9 mm bevel at the bottom so it slides in (and has no elephant foot)
            // above the surface the piece keeps its real shape (a dome, a faceted star…), cut to its footprint
            const above = p.solid.intersect(ext(F, zt - zs + 1, zs));
            const layers = [above.isEmpty() ? ext(F, zt - zs, zs) : MF.union([above, ext(F, Math.min(0.4, zt - zs), zs)])];
            if (!isEmpty(key)) {
              const kh = zs - zb;
              layers.push(ext(key, kh - 0.9, zb + 0.9));
              // thin strokes (a script name's hairlines, a rope) would lose their bottom layers to the bevel and
              // start in mid-air: there the bevel is skipped and they go straight down to the bottom
              const keyO = key.offset(-0.7, 'Round').offset(0.7, 'Round'), thin = key.subtract(keyO.offset(-0.02));
              for (const [z, inset] of [[0, 0.45], [0.3, 0.3], [0.6, 0.15]]) layers.push(ext(keyO.offset(-inset, 'Round').add(thin).intersect(key), 0.3, zb + z));
              pockets.push(ext(key.offset(tol, 'Round').intersect(inside.offset(tol)), 1000, zb));
              // where it hangs past the letter's edge it reaches down to the same bottom (nothing in mid-air)
              const out = F.subtract(hostFoot.offset(tol, 'Round'));
              if (out.area() > 0.5) layers.push(ext(out, kh, zb));
            } else if (zs < zTop - 0.5 || zt - zs < 0.4) continue;
            const solid = MF.union(layers.filter(Boolean));
            const c = p.color.toLowerCase() + '|' + zb.toFixed(2); // one object per colour and bottom height
            if (!groups.has(c)) groups.set(c, []);
            groups.get(c).push({ ...p, solid, layer: p.layer, priority: 0 });
            taken = taken.add(F.offset(tol, 'Round'));
          }
          if (pockets.length) hostSolid = hostSolid.subtract(MF.union(pockets));
          let k = 0;
          for (const [c, parts] of groups) {
            const np = mkPiece(`${pc.id}-in${k++}`, parts.map(p => p.label.replace(/^Name \d: /, '')).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join(', '), EMPTY());
            np.asm = { lift: pc.asm?.lift ?? 0, up: pc.asm?.lift !== undefined ? 2 : 1, inlay: true };
            np.parts = parts;
            // print it upside down on its flat top (no overhangs, smooth face), like MakerWorld's name pieces
            const tops = parts.map(p => top(p)), zt = Math.max(...tops);
            const all = MF.union(parts.map(p => p.solid));
            np.faceDown = zt - Math.min(...tops) < 0.05 && all.slice(zt - 0.05).area() > 0.97 * all.project().area();
          }
        } else if (inlays.length) {
          warnFix(warnings, `${pc.label} is too thin for pockets, so its colours stay printed together.`, { label: 'Make it thicker', set: { 'letter.depth': Math.round(D + 3) } });
          newParts.push(...inlays);
        }
        // other colours of the body (an outline backing, a frame face…) become pieces to glue on
        for (const g of glued) {
          const np = mkPiece(`${pc.id}-${g.id}`, g.label, EMPTY());
          np.asm = pc.asm; np.parts = [{ ...g, priority: 0 }];
        }
        pc.parts = [{ ...host, solid: hostSolid }, ...newParts];
        // print the letter face down (smooth front, like MakerWorld) when its back is flat
        pc.faceDown = !!AS.faceDown && pc === sign && ['solid', 'layered', 'framed', 'pattern'].includes(style) && !newParts.length;
      }
      if (tiny) warnFix(warnings, `${tiny} tiny detail${tiny > 1 ? 's are' : ' is'} too small to print as a separate piece, so ${tiny > 1 ? 'they take' : 'it takes'} the colour of the piece under ${tiny > 1 ? 'them' : 'it'}.`, { info: true });
    }

    // ---- resolve overlaps: higher priority wins ----
    for (const pc of pieces) {
      const sorted = [...pc.parts].sort((a, b) => b.priority - a.priority);
      let acc = null;
      for (const p of sorted) {
        const orig = p.solid;
        if (acc) p.solid = p.solid.subtract(acc);
        acc = acc ? acc.add(orig) : orig;
      }
    }
    const toolU = tools.filter(Boolean);
    if (toolU.length) {
      const T = MF.union(toolU);
      for (const p of sign.parts) p.solid = p.solid.subtract(T);
    }

    if (bs.on) {
      const all = MF.union(sign.parts.map(p => p.solid));
      const bb = all.boundingBox();
      const W = bb.max[0] - bb.min[0] + 2 * bs.margin, T = bb.max[2] + bs.tol;
      const dep = Math.max(bs.depth, T + 16);
      const plate = CS.square([W, dep], true).offset(-4).offset(4, 'Round');
      const slotY = dep * 0.18;
      const slot = CS.square([bb.max[0] - bb.min[0] + 2 * bs.tol + 1, T], true).translate([0, slotY]);
      const base = mkPiece('base', 'Stand', plate);
      base.asm = { base: true, slotY, T: T - bs.tol, h: bs.height, slotDepth: bs.slotDepth, signCx: (bb.min[0] + bb.max[0]) / 2, signMinY: bb.min[1] };
      addPart(base, 'stand', 'Stand', ext(plate, bs.height).subtract(ext(slot, bs.slotDepth + 1, bs.height - bs.slotDepth)), bs.color, LAYER.body, 0);
      if (bs.text.trim()) {
        let tcs = textCS(bs.textFont, bs.text.trim());
        if (!isEmpty(tcs)) {
          tcs = centerCS(sizeTo(tcs, bs.textSize));
          const tb = tcs.bounds(), maxW = W - 12;
          if (tb.max[0] - tb.min[0] > maxW) tcs = tcs.scale(maxW / (tb.max[0] - tb.min[0]));
          const frontY = (-dep / 2 + (slotY - T / 2)) / 2;
          tcs = tcs.translate([0, frontY]);
          addPart(base, 'basetext', 'Stand text', ext(tcs, 1.0, bs.height - 0.4), pieceMode ? bs.color : bs.textColor, LAYER.name, 10); // pieces mode: raised, same colour
          base.parts[0].solid = base.parts[0].solid.subtract(ext(tcs, 1.0, bs.height - 0.4));
        }
      }
    }

    // ---- halo-lit wall sign: a spacer behind the sign holds it off the wall ----
    // An LED strip wraps round the outside of the spacer, hidden behind the sign, so the light
    // spills out round the edges onto the wall. The spacer prints back-down with straight walls: no supports.
    if (onSpacer) {
      const lw = st.led, S = Math.max(10, lw.standoff), wall = Math.max(1.6, lw.spacerWall), inset = Math.max(3, lw.spacerInset);
      const back = solidOf(L), r = Math.max(4, inset);
      const closed = back.offset(r, 'Round').offset(-r, 'Round');
      let foot = closed.offset(-inset, 'Round').intersect(back.offset(-2, 'Round'));
      foot = CS.union(foot.decompose().filter(c => c.area() > 60));
      if (isEmpty(foot)) warnFix(warnings, 'The sign is too thin for a wall spacer behind it.', { label: 'Make the letter bolder', set: { 'letter.bold': (L0.bold || 0) + 4 } });
      else {
        const plateT = 2.4, inner = foot.offset(-wall, 'Round');
        const ring = isEmpty(inner) ? foot : foot.subtract(inner);
        let solid = MF.union([ext(foot, plateT, -S), ext(ring, S - plateT, -S + plateT)]);
        const cutsS = [];
        if (mt.type !== 'none') {
          const b = foot.bounds(), cx = (b.min[0] + b.max[0]) / 2, ty = b.max[1] - Math.max(14, mt.fromTop * 0.6);
          const targets = mt.count === 1 ? [[cx, ty]] : [[cx - mt.spacing / 2, ty], [cx + mt.spacing / 2, ty]];
          const bosses = [];
          for (const t0 of targets) {
            const p = nearestInside(foot.offset(-7), t0);
            if (!p) { warnFix(warnings, 'No room for a keyhole in the wall spacer.', mt.count > 1 ? { label: 'Use one in the middle', set: { 'mount.count': 1 } } : { label: 'Make the letter bolder', set: { 'letter.bold': (L0.bold || 0) + 4 } }); continue; }
            if (mt.type === 'keyhole') {
              bosses.push(ext(CS.union([CS.circle(8, 48).translate(p), CS.square([16, 12]).translate([p[0] - 8, p[1]]), CS.circle(8, 48).translate([p[0], p[1] + 12])]).intersect(foot), 7, -S));
              cutsS.push(ext(CS.circle(5, 48).translate(p), 6.5, -S - 1));
              cutsS.push(ext(CS.union([CS.square([4.5, 12]).translate([p[0] - 2.25, p[1]]), CS.circle(2.25, 32).translate([p[0], p[1] + 12])]), 4, -S - 1));
              cutsS.push(ext(CS.union([CS.square([10, 12]).translate([p[0] - 5, p[1]]), CS.circle(5, 48).translate([p[0], p[1] + 12])]), 2.5, -S + 3));
            } else cutsS.push(ext(CS.circle((mt.holeD || 4) / 2, 32).translate(p), plateT + 2, -S - 1));
          }
          if (bosses.length) solid = MF.union([solid, ...bosses]);
          if (cutsS.length) solid = solid.subtract(MF.union(cutsS));
        }
        const spacer = mkPiece('spacer', 'Wall spacer', foot);
        spacer.asm = { lift: 0, up: -1 };
        addPart(spacer, 'spacer', 'Wall spacer', solid, lw.spacerColor || L0.color, LAYER.body, 0);
        let per = 0; for (const poly of foot.toPolygons()) for (let i = 0; i < poly.length; i++) { const q = poly[i], w = poly[(i + 1) % poly.length]; per += Math.hypot(w[0] - q[0], w[1] - q[1]); }
        result_halo = { stripLen: Math.round(per / 10) * 10, standoff: S };
        if (S - plateT < lw.stripW + 1) warnFix(warnings, 'The LED strip is wider than the spacer is deep.', { label: 'Make the spacer deeper', set: { 'led.standoff': Math.ceil(lw.stripW + plateT + 3) } });
        if (bs.on) warnFix(warnings, 'A halo-lit sign hangs on the wall, so the stand is not needed.', { label: 'Remove the stand', set: { 'base.on': false } });
      }
    }

    // ---- drop empties ----
    for (const pc of pieces) pc.parts = pc.parts.filter(p => p.solid && p.solid.volume() > 0.5);

    // ---- joints: split pieces that do not fit the bed ----
    const bedW = st.fit.bedW, bedD = st.fit.bedD, margin = 6;
    const out = [];
    for (const pc of pieces) {
      if (!pc.parts.length) continue;
      const bb = MF.union(pc.parts.map(p => p.solid)).boundingBox();
      const W = bb.max[0] - bb.min[0], H = bb.max[1] - bb.min[1];
      let cx = 0, cy = 0;
      const jm = st.joints;
      if (jm.mode === 'manual' && pc.id !== 'base') { cx = jm.cutsX; cy = jm.cutsY; }
      else if (jm.mode !== 'none') { // automatic (the stand is always split automatically when too big)
        const opt = (w, h) => [Math.max(0, Math.ceil(w / (bedW - 2 * margin)) - 1), Math.max(0, Math.ceil(h / (bedD - 2 * margin)) - 1)];
        const a = opt(W, H), r = opt(H, W);
        [cx, cy] = (a[0] + 1) * (a[1] + 1) <= (r[0] + 1) * (r[1] + 1) ? a : [r[1], r[0]];
      }
      if (cx + cy === 0) { out.push(pc); continue; }
      const foot = pc.foot.add(MF.union(pc.parts.map(p => p.solid)).project());
      const cells = splitCells(foot, cx, cy, jm.type, jm.tol);
      const fb = foot.bounds(), fcx = (fb.min[0] + fb.max[0]) / 2, fcy = (fb.min[1] + fb.max[1]) / 2;
      for (const cell of cells) {
        const cut = ext(cell.cs, 1000, -500);
        if (!cut) continue;
        const parts = pc.parts.map(p => ({ ...p, solid: p.solid.intersect(cut) })).filter(p => p.solid.volume() > 0.5);
        if (!parts.length) continue;
        const cb = cell.cs.intersect(foot).bounds();
        const dir = [(cb.min[0] + cb.max[0]) / 2 - fcx, (cb.min[1] + cb.max[1]) / 2 - fcy];
        const dl = Math.hypot(dir[0], dir[1]) || 1;
        out.push({ ...pc, id: `${pc.id}-${cell.name}`, label: `${pc.label} ${cell.name}`, parts, splitDir: [dir[0] / dl, dir[1] / dl] });
      }
    }

    // ---- plates: shelf-pack every piece onto beds ----
    const gapP = 8;
    const items = out.map(pc => {
      const bb = MF.union(pc.parts.map(p => p.solid)).boundingBox();
      let w = bb.max[0] - bb.min[0], h = bb.max[1] - bb.min[1], rot = 0;
      if ((w > bedW || h > bedD) && h <= bedW && w <= bedD) rot = 90;
      if (rot) [w, h] = [h, w];
      if (w > bedW + 0.1 || h > bedD + 0.1) warnFix(warnings, `${pc.label} (${w.toFixed(0)}×${h.toFixed(0)} mm) is larger than the print bed. Turn on Joints or make it smaller.`, { label: 'Make it fit', scale: Math.min((bedW - 12) / w, (bedD - 12) / h) * 0.98 });
      if (bb.max[2] > (st.fit.bedH || 999)) warnFix(warnings, `${pc.label} is too tall for the printer.`, { label: 'Make it thinner', set: { 'letter.depth': Math.max(2, Math.floor(st.fit.bedH - 5)) } });
      return { pc, bb, w, h, rot };
    }).sort((a, b) => b.h - a.h);
    // Each plate keeps room for the purge (wipe) tower whenever it prints more than one color.
    const EM = 6, TW = 42, TD = 58;
    const multiColor = list => new Set(list.flatMap(i => i.pc.parts.map(p => p.color.toLowerCase()))).size > 1;
    const findTower = (list, pos) => {
      const rects = list.map((it, k) => [pos[k][0] - 6, pos[k][1] - 6, pos[k][0] + it.w + 6, pos[k][1] + it.h + 6]);
      for (let ty = bedD - EM - TD; ty >= EM; ty -= 4) for (let tx = bedW - EM - TW; tx >= EM; tx -= 4) {
        if (!rects.some(r => tx < r[2] && tx + TW > r[0] && ty < r[3] && ty + TD > r[1])) return [tx, ty];
      }
      return null;
    };
    const layout = list => {
      const pos = []; let x = EM, y = EM, rowH = 0;
      for (const it of list) {
        if (x + it.w > bedW - EM + 0.01 && x > EM) { y += rowH + gapP; x = EM; rowH = 0; }
        if (list.length > 1 && (x + it.w > bedW - EM + 0.01 || y + it.h > bedD - EM + 0.01)) return null;
        pos.push([x, y]); x += it.w + gapP; rowH = Math.max(rowH, it.h);
      }
      let tower = null;
      if (multiColor(list)) {
        tower = findTower(list, pos);
        if (!tower && list.length > 1) return null;
      }
      return { pos, tower };
    };
    // Move a plate's pieces, as one group, to the middle of the bed. With a purge tower the group
    // goes only as far toward the middle as still leaves the tower room.
    const centre = (list, lay) => {
      const x0 = Math.min(...list.map((it, k) => lay.pos[k][0])), x1 = Math.max(...list.map((it, k) => lay.pos[k][0] + it.w));
      const y0 = Math.min(...list.map((it, k) => lay.pos[k][1])), y1 = Math.max(...list.map((it, k) => lay.pos[k][1] + it.h));
      const dx = Math.max(0, (bedW - (x1 - x0)) / 2 - x0), dy = Math.max(0, (bedD - (y1 - y0)) / 2 - y0);
      const need = multiColor(list);
      for (const f of [1, 0.75, 0.5, 0.25]) {
        const pos = lay.pos.map(([x, y]) => [x + dx * f, y + dy * f]);
        const tower = need ? findTower(list, pos) : null;
        if (!need || tower) return { pos, tower };
      }
      return lay;
    };
    const plateLists = [];
    // fit-together pieces: one colour per plate, so no AMS is needed
    const colorKey = it => [...new Set(it.pc.parts.map(p => p.color.toLowerCase()))].sort().join(',');
    for (const it of items) {
      let ok = false;
      for (const L of plateLists) {
        if (pieceMode && colorKey(L[0]) !== colorKey(it)) continue; const trial = [...L, it].sort((a, b) => b.h - a.h); if (layout(trial)) { L.push(it); L.sort((a, b) => b.h - a.h); ok = true; break; } }
      if (!ok) plateLists.push([it]);
    }
    const towers = [];
    plateLists.forEach((L, pi) => {
      const lay = centre(L, layout(L));
      L.forEach((it, k) => { it.plate = pi; it.px = lay.pos[k][0]; it.py = lay.pos[k][1]; });
      towers.push(lay.tower);
      if (!lay.tower && multiColor(L)) warnFix(warnings, `Plate ${pi + 1} is full, so there is no room for the color purge tower. Make the sign a little smaller or allow joints.`, { label: 'Make it a little smaller', scale: 0.92 });
    });
    const plates = plateLists;

    // ---- serialize ----
    const result = { pieces: [], plates: plates.length, towers, warnings, fixes: warnings.fixes || [], placements: placements.map(p => ({ type: p.type, x: p.x, y: p.y, rot: p.rot, size: p.size })) };
    const transfer = [];
    let gb = null;
    for (const it of items) {
      const pc = it.pc;
      // print transform: rotate about Z, then move min corner to (px, py) on plate
      // (face down: also turn it over about X)
      const rad = it.rot * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad), fl = pc.faceDown ? -1 : 1;
      const R = [[c, -s * fl, 0], [s, c * fl, 0], [0, 0, fl]]; // Rz(rot) · diag(1, fl, fl)
      const cs8 = [];
      for (const x of [it.bb.min[0], it.bb.max[0]]) for (const y of [it.bb.min[1], it.bb.max[1]]) for (const z of [it.bb.min[2], it.bb.max[2]]) cs8.push(R.map(r => r[0] * x + r[1] * y + r[2] * z));
      const mx = Math.min(...cs8.map(p => p[0])), my = Math.min(...cs8.map(p => p[1])), mz = Math.min(...cs8.map(p => p[2]));
      const print = [R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0, R[0][2], R[1][2], R[2][2], 0, it.px - mx, it.py - my, -mz, 1]; // column-major
      const parts = pc.parts.map(p => {
        const mesh = p.solid.getMesh();
        const np = mesh.numProp;
        let pos = mesh.vertProperties;
        if (np !== 3) { const q = new Float32Array(pos.length / np * 3); for (let k = 0, j = 0; k < pos.length; k += np, j += 3) { q[j] = pos[k]; q[j + 1] = pos[k + 1]; q[j + 2] = pos[k + 2]; } pos = q; }
        else pos = new Float32Array(pos);
        const idx = new Uint32Array(mesh.triVerts);
        transfer.push(pos.buffer, idx.buffer);
        const bb = p.solid.boundingBox();
        if (pc.asm === 'flat' || pc.asm?.lift !== undefined) {
          if (!gb) gb = { min: [...bb.min], max: [...bb.max] };
          for (let k = 0; k < 3; k++) { gb.min[k] = Math.min(gb.min[k], bb.min[k]); gb.max[k] = Math.max(gb.max[k], bb.max[k]); }
        }
        return { id: p.id, label: p.label, color: p.color, layer: p.layer, motif: p.motif, positions: pos, indices: idx, volume: p.solid.volume() };
      });
      result.pieces.push({ id: pc.id, label: pc.label, asm: pc.asm, splitDir: pc.splitDir || null, plate: it.plate, print, rot: it.rot, parts });
    }
    if (gb) result.size = [gb.max[0] - gb.min[0], gb.max[1] - gb.min[1], gb.max[2] - gb.min[2]];
    result.faceTop = faceTop; result.facePiece = face.id; result.depth = D;
    if (result_halo) result.halo = result_halo;
    result.ms = Math.round(performance.now() - t0);
    return { result, transfer };
  }

  return { build, textCS };
}

// Track every WASM object created during a build so it can be freed afterwards.
export function trackMemory(M) {
  const pool = new Set();
  const track = r => {
    if (!r || typeof r !== 'object') return;
    if (Array.isArray(r)) { r.forEach(track); return; }
    if (typeof r.delete === 'function') pool.add(r);
  };
  const wrapped = new WeakSet();
  const wrapMethods = (obj, skip) => {
    for (const name of Object.getOwnPropertyNames(obj)) {
      if (skip.includes(name)) continue;
      const d = Object.getOwnPropertyDescriptor(obj, name);
      if (!d || typeof d.value !== 'function' || wrapped.has(d.value)) continue;
      const fn = d.value;
      const w = function (...a) { const r = fn.apply(this, a); track(r); return r; };
      wrapped.add(w);
      try { Object.defineProperty(obj, name, { ...d, value: w }); } catch { /* read-only */ }
    }
  };
  // The methods live along the whole prototype chain (the engine defines most of them on a parent
  // class), so wrap every level, or most temporary objects are never freed and memory runs out.
  const chain = (start, stop) => { const out = []; for (let p = start; p && p !== stop; p = Object.getPrototypeOf(p)) out.push(p); return out; };
  for (const cls of [M.CrossSection, M.Manifold]) {
    for (const p of chain(cls.prototype, Object.prototype)) wrapMethods(p, ['constructor', 'delete', 'isDeleted', 'clone', 'deleteLater', 'isAliasOf']);
    for (const c of chain(cls, Function.prototype)) wrapMethods(c, ['prototype', 'length', 'name', 'arguments', 'caller']);
  }
  const CSorig = M.CrossSection;
  const CS = new Proxy(CSorig, { construct(t, args) { const r = new t(...args); pool.add(r); return r; } });
  return {
    // keep(o): a shape a builder caches between builds (free() would otherwise delete it under the cache)
    M: { ...M, CrossSection: CS, keep: o => { pool.delete(o); return o; } },
    free() {
      for (const o of pool) { try { if (!o.isDeleted || !o.isDeleted()) o.delete(); } catch { /* already gone */ } }
      pool.clear();
    },
  };
}
