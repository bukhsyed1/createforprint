// Geometry for the personalised items: desk organizer, letter shelf, pen/plant pot, bookends, keychains.
// Each piece is built where it stands in real life (Z up, front towards -Y) and carries the rotation
// that lays it on the print bed, so every item prints without supports.
import { warnFix } from './build.js';
import { MOTIFS, makeMotif } from './motifs.js';

const PRINTER_H = { a2l: 325, a1: 256, a1mini: 180, p1: 256, h2d: 325, custom: 250 };

// column-major 4×4 rotations (exact for multiples of 90°)
const cs90 = deg => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [Math.abs(c) < 1e-12 ? 0 : c, Math.abs(s) < 1e-12 ? 0 : s]; };
const Rx = a => { const [c, s] = cs90(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const Ry = a => { const [c, s] = cs90(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const Rz = a => { const [c, s] = cs90(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(A, B) { // A·B, column-major
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += A[k * 4 + r] * B[c * 4 + k];
  return o;
}
// Stand a flat outline up: (u, v) on the outline -> (x = u, z = v); the thickness goes towards the front (-Y).
const STAND = Rx(90);
// Bookend face: (u, v, w) -> (x = -w, y = -u, z = v), so it reads correctly from the left end of the row.
const SIDE = [0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1];

export function createItemBuilder(M, textCS) {
  const { CrossSection: CS, Manifold: MF } = M;
  const EMPTY = () => new CS([]);
  const isEmpty = cs => !cs || cs.area() < 1e-3;
  const vol = s => (s ? s.volume() : 0);

  // ---------- 2D helpers ----------
  // text at a font size where a capital H is h tall, so every name in a set has the same letter size
  function txtCap(font, str, h, spacing = 0, bold = 0) {
    if (!str || !str.trim()) return EMPTY();
    let f = font, cs = textCS(f, str, spacing);
    if (isEmpty(cs)) { f = 'fredoka-700'; cs = textCS(f, str, spacing); }
    if (isEmpty(cs)) return EMPTY();
    const H = textCS(f, 'H').bounds(), capH = (H.max[1] - H.min[1]) || 70;
    cs = cs.scale(h / capH);
    if (bold) cs = cs.offset(bold, 'Round');
    const c = cs.bounds();
    return cs.translate([-(c.min[0] + c.max[0]) / 2, 0]);
  }  // text whose outline is h tall, centred on x, sitting on y = 0
  function txt(font, str, h, spacing = 0, bold = 0) {
    if (!str || !str.trim()) return EMPTY();
    let cs = textCS(font, str, spacing);
    if (isEmpty(cs)) cs = textCS('fredoka-700', str, spacing);
    if (isEmpty(cs)) return EMPTY();
    const b = cs.bounds(), hh = b.max[1] - b.min[1];
    cs = cs.scale(h / hh);
    if (bold) cs = cs.offset(bold, 'Round');
    const c = cs.bounds();
    return cs.translate([-(c.min[0] + c.max[0]) / 2, -c.min[1]]);
  }
  // Text that stands on the bed. Every letter must start on the bed, or it would begin in mid-air:
  // round letters dip a little below the line (O, S), so that dip is trimmed flat. Names with
  // descenders (g, j, y…) stand on a thin base strip instead, which joins every letter to the bed.
  function standingText(font, str, h, spacing = 0, bold = 0) {
    if (!str || !str.trim()) return EMPTY();
    let cs = textCS(font, str, spacing);
    if (isEmpty(cs)) cs = textCS('fredoka-700', str, spacing);
    if (isEmpty(cs)) return EMPTY();
    const b0 = cs.bounds();
    cs = cs.scale(h / (b0.max[1] - b0.min[1]));
    if (bold) cs = cs.offset(bold, 'Round');
    const b = cs.bounds(), cx = (b.min[0] + b.max[0]) / 2;
    if (b.min[1] > -0.08 * h) cs = cs.intersect(CS.square([b.max[0] - b.min[0] + 20, b.max[1] + 10]).translate([b.min[0] - 10, 0]));
    else { cs = cs.translate([0, -b.min[1]]).add(CS.square([b.max[0] - b.min[0], Math.min(-b.min[1] + 0.8, h * 0.35)]).translate([b.min[0], 0])); }
    return cs.translate([-cx, 0]);
  }
  const roundRect = (w, h, r) => {
    const rr = Math.max(0.01, Math.min(r, w / 2 - 0.01, h / 2 - 0.01));
    return CS.square([w, h], true).offset(-rr, 'Miter').offset(rr, 'Round', 2, 48);
  };
  const rounded = (cs, r) => (r > 0.05 ? cs.offset(-r, 'Round').offset(r, 'Round', 2, 48) : cs);
  // only the outside edge: letter holes (the inside of an "e" or "o") are filled
  function fillHoles(cs) {
    const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
    const outs = cs.toPolygons().filter(p => area(p) > 0);
    return outs.length ? CS.union(outs.map(p => new CS([p]))) : cs;
  }
  function densify(cs, maxLen) {
    const polys = cs.toPolygons().map(poly => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / maxLen));
        for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
      }
      return out;
    });
    return CS.nonZero(polys);
  }
  function motifCS(type) {
    if (!MOTIFS[type]) return EMPTY();
    return CS.union(makeMotif(CS, type).map(l => l.cs));
  }
  // A one-colour decoration beside the text. Returns it as its own outline so it can take its own colour.
  // standing: sit it on y = 0 like a letter; otherwise centre it on the text.
  function decoBeside(name, d, h, standing) {
    if (!d || d.type === 'none' || !MOTIFS[d.type]) return EMPTY();
    let m = motifCS(d.type);
    if (isEmpty(m)) return EMPTY();
    const mb = m.bounds(), mh = Math.max(mb.max[0] - mb.min[0], mb.max[1] - mb.min[1]);
    m = m.scale(h * 0.85 * (d.size || 1) / mh);
    const b = m.bounds(), w = b.max[0] - b.min[0], gap = Math.max(2, h * 0.12);
    const nb = isEmpty(name) ? { min: [0, 0], max: [0, h] } : name.bounds();
    const y = standing ? -b.min[1] : (nb.min[1] + nb.max[1]) / 2 - (b.min[1] + b.max[1]) / 2;
    const out = [];
    if (d.where !== 'start') out.push(m.translate([nb.max[0] + gap - b.min[0], y]));
    if (d.where === 'start' || d.where === 'both') out.push(m.translate([nb.min[0] - gap - b.max[0], y]));
    if (!out.length) return EMPTY();
    return CS.union(out);
  }
  // centre a name + decoration group on x = 0
  function centre(...list) {
    const all = CS.union(list.filter(c => !isEmpty(c)));
    if (isEmpty(all)) return list;
    const b = all.bounds(), dx = -(b.min[0] + b.max[0]) / 2;
    return list.map(c => (isEmpty(c) ? c : c.translate([dx, 0])));
  }

  // One part per colour. Parts of other colours are carved out of the first (the body), so no two overlap.
  function colourParts(items) {
    const by = new Map();
    for (const it of items) {
      if (!it.solid || vol(it.solid) < 1e-3) continue;
      const c = it.color.toLowerCase();
      if (!by.has(c)) by.set(c, { color: c, labels: [], solids: [] });
      const g = by.get(c); if (!g.labels.includes(it.label)) g.labels.push(it.label); g.solids.push(it.solid);
    }
    const groups = [...by.values()].map(g => ({ color: g.color, label: g.labels.join(' + '), solid: g.solids.length > 1 ? MF.union(g.solids) : g.solids[0] }));
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) groups[i].solid = groups[i].solid.subtract(groups[j].solid);
    return groups.filter(g => vol(g.solid) > 1e-3);
  }

  // ---------------------------------------------------------------- desk organizer
  function organizer(O, W) {
    const str = (O.caps ? O.text.toUpperCase() : O.text).trim();
    const nameCol = O.nameColor || O.color, decoCol = O.deco.color || nameCol;
    const wall = O.wall, raised = O.nameStyle === 'raised', front = O.nameStyle === 'front';
    let h = O.letterH;
    if (raised && h > O.boxH - 10) { h = O.boxH - 10; warnFix(W, 'The name is taller than the front of the box, so it was made smaller.', { label: 'Use that size', set: { 'organizer.letterH': Math.max(10, Math.floor(h)) } }); }
    let name = O.nameStyle !== 'none' ? (front ? standingText(O.font, str, h, O.spacing, O.bold) : txt(O.font, str, h, O.spacing, O.bold)) : EMPTY();
    let deco = O.nameStyle !== 'none' ? decoBeside(name, O.deco, h, front) : EMPTY();
    [name, deco] = centre(name, deco);
    const group = CS.union([name, deco].filter(c => !isEmpty(c)));
    const gw = isEmpty(group) ? 0 : group.bounds().max[0] - group.bounds().min[0];
    const minW = O.cells * 24 + 2 * wall;
    const BW = Math.max(minW, (front ? gw + 2 : gw + 24) + O.extraW);
    if (front && gw + 2 < minW) warnFix(W, 'The name is shorter than the compartments, so the box is wider than the name.', { info: true });

    // the box: cells side by side, divided by thin walls
    const box = (w, d, y0, H, n) => {
      const outer = roundRect(w, d, O.corner).translate([0, y0 + d / 2]);
      let solid = outer.extrude(H);
      const iw = w - 2 * wall, cw = (iw - (n - 1) * wall) / n;
      const cells = [];
      for (let i = 0; i < n; i++) cells.push(roundRect(cw, d - 2 * wall, Math.max(0.5, O.corner - wall)).translate([-iw / 2 + cw / 2 + i * (cw + wall), y0 + d / 2]));
      return { solid, cut: CS.union(cells).extrude(H).translate([0, 0, O.floor]) };
    };
    const fb = box(BW, O.boxD, 0, O.boxH, O.cells);
    let body = fb.solid; const cuts = [fb.cut];
    if (O.backRow) {
      const bb = box(BW, O.backD + wall, O.boxD - wall, Math.max(O.backH, O.boxH + 10), O.backCells);
      body = body.add(bb.solid); cuts.push(bb.cut);
    }
    body = body.subtract(MF.union(cuts));

    // name: standing in front of the box (fused to its front) or raised on the front wall
    const sink = front ? Math.min(wall, 1.2) : 0.4;
    const depth = front ? O.letterDepth : O.raise;
    const place = cs => {
      if (isEmpty(cs)) return null;
      let s = cs.extrude(depth + sink).transform(STAND).translate([0, sink, 0]);
      if (raised) s = s.translate([0, 0, (O.boxH - h) / 2]);
      return s;
    };
    const parts = colourParts([
      { label: 'Box', color: O.color, solid: body },
      { label: 'Name', color: nameCol, solid: place(name) },
      { label: 'Decoration', color: decoCol, solid: place(deco) },
    ]);
    // Letters stand upright, so a few spots can overhang: the top of an S, the bottom of an O, where two
    // letters touch. Bambu Studio adds small snap-off supports under just those spots (none under the
    // crossbars of A and H, which bridge fine). Nothing else on the organizer needs support.
    return [{ id: 'organizer', label: 'Organizer', parts, R: I4, explode: [0, 0, 0], settings: front && !isEmpty(group) ? { enable_support: '1', support_type: 'normal(auto)', bridge_no_support: '1' } : null }];
  }
  // ---------------------------------------------------------------- letter shelf
  function shelf(S, st, W) {
    const chars = [...(S.caps ? S.text.toUpperCase() : S.text).replace(/\s+/g, '')].slice(0, 12);
    if (!chars.length) chars.push('A');
    const capRef = textCS(S.font, 'H'), cb = capRef.bounds(), capH = cb.max[1] - cb.min[1] || 70;
    const bw = st.fit.bedW - 12, bd = st.fit.bedD - 12;
    const glyphs = k => chars.map(ch => {
      let g = textCS(S.font, ch);
      if (isEmpty(g)) g = textCS('fredoka-700', ch);
      g = g.scale(k);
      if (S.bold) g = g.offset(S.bold, 'Round');
      const b = g.bounds();
      return { ch, cs: g.translate([-b.min[0], -b.min[1]]), w: b.max[0] - b.min[0], h: b.max[1] - b.min[1] };
    });
    let k = S.letterH / capH, G = glyphs(k);
    // Cap the size: every letter prints in one piece on the chosen printer
    const fitK = Math.min(...G.map(g => Math.max(Math.min(bw / g.w, bd / g.h), Math.min(bw / g.h, bd / g.w))));
    if (fitK < 1) {
      k *= fitK * 0.99; G = glyphs(k);
      W.capFit = fitK * 0.99;
      warnFix(W, `Letters are capped at about ${Math.floor(S.letterH * fitK * 0.99)} mm tall so each one prints in one piece on your printer.`, { label: 'Use that size', scale: fitK * 0.99 });
    }
    const D = S.depth, pieces = [];
    let cursor = 0;
    const totalW = G.reduce((a, g) => a + g.w, 0) + S.gap * (G.length - 1);
    G.forEach((g, i) => {
      const outer = g.cs, inner = outer.offset(-S.wall, 'Round');
      if (isEmpty(inner)) warnFix(W, `The letter ${g.ch} is too thin to be hollow. Make the letters bigger or bolder.`, { label: 'Make bolder', set: { 'shelf.bold': Math.min(8, S.bold + 2) } });
      // shelves: bars across the inside, spaced for what goes on them
      // gaps: where a keyhole can go, a little above the floor of each compartment
      const bars = [], gaps = [];
      let floorY = S.wall;
      for (let y = S.wall + S.spacing; y < g.h - S.wall - S.spacing * 0.45; y += S.spacing + S.shelfT) {
        bars.push(CS.square([g.w + 2, S.shelfT]).translate([-1, y]));
        if (y - floorY >= 24) gaps.push(floorY + 7);
        floorY = y + S.shelfT;
      }
      if (g.h - S.wall - floorY >= 24) gaps.push(floorY + 7);
      let shelves = bars.length ? CS.union(bars).intersect(inner) : EMPTY();
      if (!isEmpty(shelves)) shelves = CS.union(shelves.decompose().filter(c => c.area() > S.shelfT * 10));
      const front = outer.subtract(inner).add(shelves);
      // built lying on its back (as it prints), then stood up against the wall
      let body = outer.extrude(S.back).add(front.extrude(D));
      if (S.keyholes) {
        const spots = keyholeSpots(inner, gaps, g.w);
        if (!spots.length) warnFix(W, `The letter ${g.ch} has no room for a keyhole. Hang it with strong double-sided tape.`, { info: true });
        for (const [x, y] of spots) {
          body = body.add(CS.circle(10.5, 40).translate([x, y + 5]).intersect(outer).extrude(8.5));
          const cut = MF.union([
            CS.circle(4.9, 32).translate([x, y]).extrude(7.2).translate([0, 0, -1]),                    // the screw head goes in here
            CS.square([4.6, 11]).translate([x - 2.3, y]).extrude(4).translate([0, 0, -1]),                 // the slot it slides up
            CS.square([9.8, 11]).translate([x - 4.9, y]).extrude(3.4).translate([0, 0, 2.6]),               // behind the slot: room for the head
          ]);
          body = body.subtract(cut);
        }
      }
      const display = body.transform(Rx(90)).translate([cursor - totalW / 2, D, 0]);
      cursor += g.w + S.gap;
      const color = S.perLetter ? (S.colors[i % S.colors.length] || S.color) : S.color;
      pieces.push({ id: 'letter' + i, label: `Letter ${g.ch}`, parts: [{ label: `Letter ${g.ch}`, color, solid: display }], R: Rx(-90), explode: [0, 0, 0] });
    });
    return pieces;
  }
  // One or two keyholes in the highest compartment that has room for them.
  function keyholeSpots(inner, gaps, w) {
    const room = inner.offset(-11, 'Round');
    if (isEmpty(room)) return [];
    for (const y of [...gaps].sort((a, b) => b - a)) {
      const strip = CS.square([w + 40, 1]).translate([-20, y + 4.5]).intersect(room);
      if (isEmpty(strip)) continue;
      const comps = strip.decompose().map(c => { const b = c.bounds(); return [(b.min[0] + b.max[0]) / 2, b.max[0] - b.min[0]]; }).sort((a, b) => a[0] - b[0]);
      if (!comps.length) continue;
      if (comps.length >= 2 && comps[comps.length - 1][0] - comps[0][0] > 60) return [[comps[0][0], y], [comps[comps.length - 1][0], y]];
      const best = comps.sort((a, b) => b[1] - a[1])[0];
      if (best[1] > 70 && w > 140) return [[best[0] - best[1] / 3, y], [best[0] + best[1] / 3, y]];
      return [[best[0], y]];
    }
    return [];
  }

  // ---------------------------------------------------------------- pen / plant pot
  function pot(P, W) {
    const R = P.dia / 2, H = P.height, t = P.taper, plant = P.use === 'plant';
    let shape, face; // face: distance from the centre to the front, where the name goes
    if (P.shape === 'hex') { shape = rounded(CS.circle(R, 6), Math.min(P.corner, R * 0.3)); face = R * Math.cos(Math.PI / 6); }
    else if (P.shape === 'square') { shape = roundRect(2 * R, 2 * R, Math.min(P.corner, R * 0.6)); face = R; }
    else { shape = CS.circle(R, 128); face = R; }
    const at = z => 1 + (t - 1) * z / H; // how much wider (or narrower) the pot is at height z
    let body = shape.extrude(H, 0, 0, [t, t]);
    // hollow inside, same slope as the outside
    const iz0 = P.floor, s0 = at(iz0), s1 = at(H + 1);
    const inCS = shape.offset(-P.wall / Math.max(0.5, s0), 'Round');
    const hollow = inCS.scale([s0, s0]).extrude(H + 1 - iz0, 0, 0, [s1 / s0, s1 / s0]).translate([0, 0, iz0]);
    body = body.subtract(hollow);
    if (P.inside !== 'open' && !plant) {
      const dh = Math.max(10, H * 0.6), bars = [CS.square([2 * R * 1.2, P.wall], true)];
      if (P.inside === 'cross') bars.push(CS.square([P.wall, 2 * R * 1.2], true));
      body = body.add(CS.union(bars).extrude(dh).translate([0, 0, iz0 - 0.2]).intersect(shape.extrude(H)));
    }
    if (plant && P.drain) body = body.subtract(CS.circle(5, 32).extrude(P.floor + 2).translate([0, 0, -1]));

    // the name, on the front
    let name = txt(P.font, P.text, P.textH, 0, P.bold), deco = decoBeside(name, P.deco, P.textH, false);
    [name, deco] = centre(name, deco);
    const grp = CS.union([name, deco].filter(c => !isEmpty(c)));
    if (!isEmpty(grp)) {
      const b = grp.bounds(), gw = b.max[0] - b.min[0], gh = b.max[1] - b.min[1];
      const room = P.shape === 'round' ? Math.PI * R * Math.min(1, t) * 0.9 : P.shape === 'hex' ? R - 1.2 * Math.min(P.corner, R * 0.3) - 4 : 2 * R - 2 * Math.min(P.corner, R * 0.6) - 6;
      let k = 1;
      if (gw > room) { k = room / gw; warnFix(W, 'The name is wider than the front of the pot, so it was made smaller.', { label: 'Use that size', set: { 'pot.textH': Math.max(5, Math.floor(P.textH * k)) } }); }
      const lo = P.floor + 4, hi = H - 4 - gh * k;
      const zc = lo + Math.max(0, hi - lo) * P.pos;
      const engr = P.style === 'engraved';
      const sinkIn = engr ? 1 : 0.6, out = engr ? 1 : P.raise;
      const wrap = cs => {
        if (isEmpty(cs)) return null;
        const c = densify(cs.scale([k, k]).translate([0, -b.min[1] * k]), 1.2);
        const R0 = face * at(zc + gh * k / 2);
        return c.extrude(sinkIn + out).warp(v => {
          const u = v[0], z = zc + v[1], w = v[2] - sinkIn;
          const r = face * at(z) + w;
          if (P.shape === 'round') { const th = u / R0; v[0] = r * Math.sin(th); v[1] = -r * Math.cos(th); }
          else { v[0] = u; v[1] = -r; }
          v[2] = z;
        });
      };
      const n = wrap(name), d = wrap(deco);
      if (engr) { body = body.subtract(MF.union([n, d].filter(Boolean))); }
      else {
        const parts = colourParts([
          { label: 'Pot', color: P.color, solid: body },
          { label: 'Name', color: P.textColor || P.color, solid: n },
          { label: 'Decoration', color: P.deco.color || P.textColor || P.color, solid: d },
        ]);
        return potPieces(P, shape, parts);
      }
    }
    return potPieces(P, shape, [{ label: 'Pot', color: P.color, solid: body }]);
  }
  function potPieces(P, shape, parts) {
    const plant = P.use === 'plant', lift = plant && P.saucer ? 3.6 : 0;
    const pieces = [{ id: 'pot', label: plant ? 'Plant pot' : 'Pen pot', parts: parts.map(p => ({ ...p, solid: lift ? p.solid.translate([0, 0, lift]) : p.solid })), R: I4, explode: [0, 0, lift ? 60 : 0] }];
    if (plant && P.saucer) {
      const sc = shape.offset(6, 'Round');
      let s = sc.extrude(12).subtract(sc.offset(-2, 'Round').extrude(20).translate([0, 0, 2]));
      const rib = CS.union([0, 60, 120].map(a => CS.square([P.dia * 1.2, 2.4], true).rotate(a))).intersect(sc.offset(-2.5));
      s = s.add(rib.extrude(1.6).translate([0, 0, 2]));
      pieces.push({ id: 'saucer', label: 'Saucer', parts: [{ label: 'Saucer', color: P.saucerColor || P.color, solid: s }], R: I4, explode: [0, 0, 0] });
    }
    return pieces;
  }

  // ---------------------------------------------------------------- bookends
  function bookend(B, W) {
    const pieces = [], S = B.footLen + 70;
    for (const side of ['left', 'right']) {
      const str = ((B.caps ? B[side].toUpperCase() : B[side]) || '').trim();
      const textCol = B.textColor || B.color, decoCol = B.deco.color || textCol;
      let upright, text = null, decoSolid = null, FW, flat = false;
      if (B.shape === 'letter') {
        // the letters themselves hold up the books; printed lying down
        flat = true;
        let cs = txt(B.font, str || '?', B.height, 0, B.bold);
        let d = decoBeside(cs, B.deco, B.height * 0.45, true);
        [cs, d] = centre(cs, d);
        let all = CS.union([cs, d].filter(c => !isEmpty(c)));
        const b = all.bounds();
        all = all.add(CS.square([b.max[0] - b.min[0], B.footT + 6]).translate([b.min[0], 0])); // flat bottom edge
        FW = Math.max(60, b.max[0] - b.min[0]);
        upright = all.extrude(B.thick).transform(SIDE);
        if (B.deco.color && B.deco.color !== B.color && !isEmpty(d)) { decoSolid = d.extrude(B.thick).transform(SIDE); }
      } else {
        const PW = B.panelW, H = B.height;
        let panel;
        if (B.shape === 'arch') panel = CS.square([PW, H - PW / 2]).translate([-PW / 2, 0]).add(CS.circle(PW / 2, 96).translate([0, H - PW / 2]));
        else if (B.shape === 'house') { const eave = H - PW * 0.42; panel = rounded(CS.square([PW, eave]).translate([-PW / 2, 0]).add(CS.nonZero([[[-PW / 2 - 4, eave - 0.5], [PW / 2 + 4, eave - 0.5], [0, H]]])).intersect(CS.square([PW, H]).translate([-PW / 2, 0])), Math.min(B.corner, 8)); }
        else panel = roundRect(PW, H, B.corner).translate([0, H / 2]);
        FW = PW;
        upright = panel.extrude(B.thick).transform(SIDE);
        let cs = txt(B.font, str, B.textH, 0, B.bold), d = decoBeside(cs, B.deco, B.textH, false);
        [cs, d] = centre(cs, d);
        const grp = CS.union([cs, d].filter(c => !isEmpty(c)));
        if (!isEmpty(grp)) {
          const g = grp.bounds(), gw = g.max[0] - g.min[0], gh = g.max[1] - g.min[1];
          let k = 1;
          if (gw > PW - 16) { k = (PW - 16) / gw; warnFix(W, 'The text is wider than the bookend, so it was made smaller.', { label: 'Use that size', set: { 'bookend.textH': Math.max(8, Math.floor(B.textH * k)) } }); }
          const vc = B.shape === 'arch' ? (H - PW / 2) * 0.62 : B.shape === 'house' ? (H - PW * 0.42) * 0.5 : H / 2;
          const put = c => (isEmpty(c) ? null : c.translate([0, -g.min[1] - gh / 2]).scale([k, k]).translate([0, vc]).extrude(B.raise + 0.5).transform(SIDE).translate([-(B.thick - 0.5), 0, 0]));
          text = put(cs); decoSolid = put(d);
        }
      }
      const foot = roundRect(B.footLen + B.thick, FW, 6).translate([(B.footLen - B.thick) / 2, 0]).extrude(B.footT);
      const body = upright.add(foot);
      const parts = colourParts([
        { label: 'Bookend', color: B.color, solid: body },
        { label: 'Text', color: textCol, solid: text },
        { label: 'Decoration', color: decoCol, solid: decoSolid },
      ]);
      const left = side === 'left';
      const toShow = s => (left ? s.translate([-S, 0, 0]) : s.transform(Rz(180)).translate([S, 0, 0]));
      const lay = flat ? Ry(-90) : I4; // letter bookends print lying flat; panels print standing on the foot
      pieces.push({ id: 'bookend-' + side, label: `${left ? 'Left' : 'Right'} bookend`, parts: parts.map(p => ({ ...p, solid: toShow(p.solid) })), R: left ? lay : mul(lay, Rz(180)), explode: [left ? -30 : 30, 0, 0] });
    }
    return pieces;
  }

  // ---------------------------------------------------------------- keychains
  function keychain(K, W) {
    const list = K.names.split(/[\n,]+/).map(s => s.trim()).filter(Boolean).slice(0, 40);
    if (!list.length) list.push('Name');
    const names = [];
    for (const n of list) for (let c = 0; c < Math.max(1, K.copies); c++) names.push(n);
    if (names.length > 60) names.length = 60;
    const pieces = [], textOnly = K.style === 'text';
    const textCol = K.textColor || K.color, decoCol = K.deco.color || textCol;
    let y = 0, broken = false;
    names.forEach((n, i) => {
      let t = txtCap(K.font, n, K.textH, K.spacing, K.bold), d = decoBeside(t, K.deco, K.textH, false);
      [t, d] = centre(t, d);
      const top = CS.union([t, d].filter(c => !isEmpty(c)));
      if (isEmpty(top)) return;
      const tb = top.bounds();
      let base;
      if (K.style === 'tag') {
        const w = tb.max[0] - tb.min[0] + 2 * (K.border + 2.5), hh = tb.max[1] - tb.min[1] + 2 * (K.border + 1.5);
        base = roundRect(w, hh, hh * 0.3).translate([(tb.min[0] + tb.max[0]) / 2, (tb.min[1] + tb.max[1]) / 2]);
      } else if (textOnly) base = top.offset(0.4, 'Round');
      else base = fillHoles(top.offset(K.border, 'Round'));
      if (textOnly && base.decompose().length > 1) broken = true;
      // the ring tab
      const b = base.bounds(), rt = K.ringD / 2 + 2.6;
      let cx, cy, tab;
      if (K.ring === 'top') {
        cx = b.min[0] + rt + 3; cy = b.max[1] + rt - 3;
        tab = CS.hull([CS.circle(rt, 40).translate([cx, cy]), CS.circle(rt, 40).translate([cx, cy - rt - 4])]);
      } else {
        cx = b.min[0] - rt + 3; cy = (b.min[1] + b.max[1]) / 2;
        tab = CS.hull([CS.circle(rt, 40).translate([cx, cy]), CS.circle(rt, 40).translate([cx + rt + 5, cy])]);
      }
      const plate = base.add(tab).subtract(CS.circle(K.ringD / 2, 32).translate([cx, cy]));
      const tz = textOnly ? 0 : K.thick;
      let body = plate.extrude(textOnly ? K.thick + K.raise : K.thick);
      const raise = cs => (isEmpty(cs) || textOnly ? null : cs.extrude(K.raise + 0.2).translate([0, 0, tz - 0.2]));
      const parts = colourParts([
        { label: 'Keychain', color: K.color, solid: body },
        { label: 'Name', color: textCol, solid: raise(t) },
        { label: 'Decoration', color: decoCol, solid: raise(d) },
      ]).map(p => ({ ...p, solid: p.solid.translate([0, y - b.max[1], 0]) }));
      y -= b.max[1] - b.min[1] + 8;
      pieces.push({ id: 'key' + i, label: `Keychain ${n}`, parts, R: I4, explode: [0, 0, 0] });
    });
    if (broken) warnFix(W, 'Some letters do not touch each other, so they would fall apart without a backing.', { label: 'Add an outline', set: { 'keychain.style': 'outline' } });
    return pieces;
  }

  // ---------------------------------------------------------------- build + lay out on plates
  function build(st) {
    const t0 = performance.now();
    const W = [], product = st.product, it = st[product];
    let pieces;
    if (product === 'organizer') pieces = organizer(it, W);
    else if (product === 'shelf') pieces = shelf(it, st, W);
    else if (product === 'pot') pieces = pot(it, W);
    else if (product === 'bookend') pieces = bookend(it, W);
    else pieces = keychain(it, W);
    pieces = pieces.filter(p => p.parts.length);

    const bedW = st.fit.bedW, bedD = st.fit.bedD, EM = 6, gap = product === 'keychain' ? 4 : 8;
    const printH = PRINTER_H[st.fit.printer] || 250;
    let fit = Infinity;
    const items = pieces.map(pc => {
      const whole = pc.parts.length > 1 ? MF.union(pc.parts.map(p => p.solid)) : pc.parts[0].solid;
      let R = pc.R, bb = whole.transform(R).boundingBox();
      let w = bb.max[0] - bb.min[0], h = bb.max[1] - bb.min[1];
      if ((w > bedW - 2 * EM || h > bedD - 2 * EM) && h <= bedW - 2 * EM && w <= bedD - 2 * EM) { // turn it on the bed if that makes it fit
        R = mul(Rz(90), R); bb = whole.transform(R).boundingBox(); w = bb.max[0] - bb.min[0]; h = bb.max[1] - bb.min[1];
      }
      const z = bb.max[2] - bb.min[2];
      fit = Math.min(fit, Math.max(Math.min((bedW - 2 * EM) / w, (bedD - 2 * EM) / h), Math.min((bedW - 2 * EM) / h, (bedD - 2 * EM) / w)), (printH - 3) / z);
      return { pc, R, bb, w, h, whole };
    });
    if (W.capFit) fit = Math.min(fit, W.capFit);
    else if (fit < 1) warnFix(W, `The ${product === 'organizer' ? 'organizer' : product === 'pot' ? 'pot' : product === 'bookend' ? 'bookend' : 'design'} is bigger than your printer can print in one piece.`, { label: 'Make it fit', scale: fit * 0.98 });

    // plates: pieces of one colour share plates; a multi-colour piece goes on its own colour mix
    const groups = new Map();
    for (const x of items) { const k = x.pc.parts.map(p => p.color.toLowerCase()).sort().join('+'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
    // Two-colour pieces keep a strip on the right free for the purge (wipe) tower.
    const TW = 42, TD = 58;
    let plateNo = 0;
    for (const [key, list] of groups) {
      const multi = key.includes('+');
      const right = multi ? bedW - EM - TW - 6 : bedW - EM;
      list.sort((a, b) => b.h - a.h);
      let x = EM, y = EM, rowH = 0;
      for (const it2 of list) {
        const lim = it2.w > right - EM ? bedW - EM : right;
        if (x + it2.w > lim && x > EM) { y += rowH + gap; x = EM; rowH = 0; }
        if (y + it2.h > bedD - EM && y > EM) { plateNo++; x = EM; y = EM; rowH = 0; }
        it2.plate = plateNo; it2.px = x; it2.py = y; it2.multi = multi;
        x += it2.w + gap; rowH = Math.max(rowH, it2.h);
      }
      plateNo++;
    }
    const towers = Array(plateNo).fill(null);
    const findTower = on => {
      const rects = on.map(x => [x.px - 6, x.py - 6, x.px + x.w + 6, x.py + x.h + 6]);
      for (let ty = bedD - EM - TD; ty >= EM; ty -= 4) for (let tx = bedW - EM - TW; tx >= EM; tx -= 4)
        if (!rects.some(r => tx < r[2] && tx + TW > r[0] && ty < r[3] && ty + TD > r[1])) return [tx, ty];
      return null;
    };
    for (let p = 0; p < plateNo; p++) {
      const on = items.filter(x => x.plate === p); if (!on.length) continue;
      const multi = on.some(x => x.multi);
      const x0 = Math.min(...on.map(x => x.px)), x1 = Math.max(...on.map(x => x.px + x.w));
      const y0 = Math.min(...on.map(x => x.py)), y1 = Math.max(...on.map(x => x.py + x.h));
      const dx = Math.max(0, (bedW - (x1 - x0)) / 2 - x0), dy = Math.max(0, (bedD - (y1 - y0)) / 2 - y0);
      const start = on.map(x => [x.px, x.py]);
      for (const f of multi ? [1, 0.75, 0.5, 0.25, 0] : [1]) {
        on.forEach((x, k) => { x.px = start[k][0] + dx * f; x.py = start[k][1] + dy * f; });
        if (!multi) break;
        towers[p] = findTower(on);
        if (towers[p]) break;
      }
      if (multi && !towers[p]) warnFix(W, `Plate ${p + 1} is full, so there is no room for the colour purge tower.`, { label: 'Make it a little smaller', scale: 0.9 });
    }
    const result = { pieces: [], plates: plateNo, towers, warnings: W, fixes: W.fixes || [], placements: [], product, view: product === 'keychain' ? 'flat' : 'front' };
    const transfer = [];
    let ams = 0;
    for (const x of items) {
      const pc = x.pc, bb = x.bb;
      const T = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x.px - bb.min[0], x.py - bb.min[1], -bb.min[2], 1];
      const print = mul(T, x.R);
      if (pc.parts.length > 1) ams = Math.max(ams, pc.parts.length);
      result.pieces.push({
        id: pc.id, label: pc.label, asm: { lamp: pc.explode }, splitDir: null, plate: x.plate, print, rot: 0, settings: pc.settings || null,
        parts: pc.parts.map((p, k) => {
          const mesh = p.solid.getMesh(), np = mesh.numProp;
          let pos = mesh.vertProperties;
          if (np !== 3) { const q = new Float32Array(pos.length / np * 3); for (let a = 0, j = 0; a < pos.length; a += np, j += 3) { q[j] = pos[a]; q[j + 1] = pos[a + 1]; q[j + 2] = pos[a + 2]; } pos = q; }
          else pos = new Float32Array(pos);
          const idx = new Uint32Array(mesh.triVerts);
          transfer.push(pos.buffer, idx.buffer);
          return { id: pc.id + '-' + k, label: p.label, color: p.color, layer: 0, positions: pos, indices: idx, volume: p.solid.volume() };
        }),
      });
    }
    const all = items.length ? MF.union(items.map(x => x.whole)).boundingBox() : { min: [0, 0, 0], max: [0, 0, 0] };
    result.size = [all.max[0] - all.min[0], all.max[1] - all.min[1], all.max[2] - all.min[2]];
    result.itemFit = fit === Infinity ? 1 : fit;
    result.ams = ams; // the most colours in one piece (2+ needs an AMS, or a filament swap)
    result.depth = 10;
    result.ms = Math.round(performance.now() - t0);
    return { result, transfer };
  }
  return { build };
}
