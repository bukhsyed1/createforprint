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
    // an outline layer behind the letters, like a sticker: it stands on the bed too
    const ol = front && !isEmpty(group) ? O.outline || 0 : 0;
    let outline = EMPTY();
    if (ol > 0) {
      const g0 = group.bounds();
      outline = fillHoles(group.offset(ol, 'Round')).intersect(CS.square([g0.max[0] - g0.min[0] + 4 * ol + 20, g0.max[1] + 4 * ol + 20]).translate([g0.min[0] - 2 * ol - 10, 0]));
    }
    const gAll = ol > 0 ? outline : group;
    const gw = isEmpty(gAll) ? 0 : gAll.bounds().max[0] - gAll.bounds().min[0];
    const minW = O.cells * 24 + 2 * wall;
    const BW = Math.max(minW, (front ? gw + 2 : gw + 24) + O.extraW);
    if (front && gw + 2 < minW) warnFix(W, 'The name is shorter than the compartments, so the box is wider than the name.', { info: true });

    // the box: cells side by side, divided by thin walls
    const surface = O.surface || 'plain';
    const pointsAlong = (cs, step) => { // evenly spaced points round an outline
      const pts = [];
      for (const poly of cs.toPolygons()) {
        let carry = 0;
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          let s = carry;
          for (; s < L; s += step) pts.push([a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]);
          carry = s - L;
        }
      }
      return pts;
    };
    // the top edge of a row of compartments, as an outline in (x, height); every shape only rises, so no overhangs
    const topEdge = (w, H, n) => {
      const kind = O.top || 'flat', x0 = -w / 2 - 5, x1 = w / 2 + 5;
      if (kind === 'scallop') {
        const m = Math.max(2, Math.round(w / 20)), r = w / (2 * m);
        const c = [CS.square([x1 - x0, H - r]).translate([x0, 0])];
        for (let i = 0; i < m; i++) c.push(CS.circle(r, 48).translate([-w / 2 + r + 2 * i * r, H - r]));
        return CS.union(c);
      }
      if (kind === 'wave' || kind === 'arch') {
        const pts = [[x1, 0], [x0, 0]], A = Math.min(H * 0.18, 12);
        for (let x = x0; x <= x1 + 0.01; x += 2) {
          const z = kind === 'wave' ? H - A / 2 + (A / 2) * Math.cos(2 * Math.PI * x / Math.max(30, w / Math.max(2, Math.round(w / 55)))) : H - A * Math.min(1, (2 * x / w) ** 2);
          pts.push([x, z]);
        }
        return CS.nonZero([pts]);
      }
      if (kind === 'steps' && n > 1) {
        const iw = w - 2 * wall, cw = (iw - (n - 1) * wall) / n, c = [];
        for (let i = 0; i < n; i++) {
          const lv = 1 - Math.abs(i - (n - 1) / 2) / ((n - 1) / 2) * 0.32;
          const xa = i === 0 ? x0 : -iw / 2 + i * (cw + wall) - wall / 2, xb = i === n - 1 ? x1 : -iw / 2 + (i + 1) * (cw + wall) - wall / 2;
          c.push(CS.square([xb - xa + 0.02, H * lv]).translate([xa - 0.01, 0]));
        }
        return CS.union(c);
      }
      return null;
    };
    const box = (w, d, y0, H, n) => {
      let outer = roundRect(w, d, O.corner).translate([0, y0 + d / 2]);
      if (surface !== 'plain') { // ribs stand out from the walls; grooves are cut into them
        const pts = pointsAlong(outer, surface === 'ribs' ? 6 : 6.5);
        const circ = r => CS.union(pts.map(p => CS.circle(r, 20).translate(p)));
        outer = surface === 'ribs' ? outer.add(circ(1.6)) : outer.subtract(circ(Math.min(1.3, wall - 1)));
      }
      let solid = outer.extrude(H);
      const iw = w - 2 * wall, cw = (iw - (n - 1) * wall) / n;
      const cells = [];
      for (let i = 0; i < n; i++) cells.push(roundRect(cw, d - 2 * wall, Math.max(0.5, O.corner - wall)).translate([-iw / 2 + cw / 2 + i * (cw + wall), y0 + d / 2]));
      solid = solid.subtract(CS.union(cells).extrude(H).translate([0, 0, O.floor]));
      const edge = topEdge(w, H, n);
      if (edge) solid = solid.intersect(edge.extrude(d + 20).transform(STAND).translate([0, y0 + d + 10, 0]));
      return solid;
    };
    let body = box(BW, O.boxD, 0, O.boxH, O.cells);
    if (O.backRow) body = body.add(box(BW, O.backD + wall, O.boxD - wall, Math.max(O.backH, O.boxH + 10), O.backCells));

    // name: standing in front of the box (fused to its front) or raised on the front wall
    const sink = front ? Math.min(wall, 1.2) : 0.4;
    const olD = ol > 0 ? Math.max(3, O.letterDepth * 0.35) : 0; // the outline layer sits between the box and the letters
    const depth = (front ? O.letterDepth : O.raise) + olD;
    const place = (cs, dd = depth) => {
      if (isEmpty(cs)) return null;
      let s = cs.extrude(dd + sink).transform(STAND).translate([0, sink, 0]);
      if (raised) s = s.translate([0, 0, (O.boxH - h) / 2]);
      return s;
    };
    const parts = colourParts([
      { label: 'Box', color: O.color, solid: body },
      { label: 'Outline', color: O.outlineColor || O.color, solid: ol > 0 ? place(outline, olD) : null },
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
      const bars = [], gaps = [], layout = S.layout || 'shelves';
      let floorY = S.wall, row = 0;
      for (let y = S.wall + S.spacing; y < g.h - S.wall - S.spacing * 0.45; y += S.spacing + S.shelfT) {
        if (layout === 'stagger') { // shelves that reach in from alternate sides
          const w = g.w * 0.68;
          bars.push(CS.square([w, S.shelfT]).translate([row % 2 ? g.w - w + 1 : -1, y]));
        } else bars.push(CS.square([g.w + 2, S.shelfT]).translate([-1, y]));
        if (y - floorY >= 24) gaps.push(floorY + 7);
        floorY = y + S.shelfT; row++;
      }
      if (g.h - S.wall - floorY >= 24) gaps.push(floorY + 7);
      if (layout === 'cubbies') { // upright dividers too, so every car gets its own box
        const cw = S.cubbyW || 80;
        for (let x = S.wall + cw; x < g.w - S.wall - cw * 0.5; x += cw + S.shelfT) bars.push(CS.square([S.shelfT, g.h + 2]).translate([x, -1]));
      }
      let shelves = bars.length ? CS.union(bars).intersect(inner) : EMPTY();
      if (!isEmpty(shelves)) shelves = CS.union(shelves.decompose().filter(c => c.area() > S.shelfT * 10));
      const front = outer.subtract(inner).add(shelves);
      // built lying on its back (as it prints), then stood up against the wall
      const bev = Math.min(S.bevel || 0, S.wall * 0.45, S.shelfT * 0.45);
      let body = outer.extrude(S.back).add(front.extrude(D - bev));
      if (bev > 0.05) { // a rounded front edge, built up in thin steps that each get a little narrower
        const steps = 4, lay = [];
        for (let q = 1; q <= steps; q++) {
          const a0 = (q - 1) / steps * Math.PI / 2, a1 = q / steps * Math.PI / 2;
          const inset = bev * (1 - Math.cos(a1)), z0 = D - bev + bev * Math.sin(a0), z1 = D - bev + bev * Math.sin(a1);
          const f = front.offset(-inset, 'Round');
          if (!isEmpty(f)) lay.push(f.extrude(z1 - z0 + 0.01).translate([0, 0, z0 - 0.005]));
        }
        if (lay.length) body = body.add(MF.union(lay));
      }
      let spots = [];
      if (S.keyholes) spots = keyholeSpots(inner, gaps, g.w);
      // a raised pattern on the back, inside the letter
      let pattern = null;
      if (S.pattern && S.pattern !== 'none' && !isEmpty(inner)) {
        let room = inner.offset(-1.5, 'Round');
        if (!isEmpty(shelves)) room = room.subtract(shelves.offset(1.5, 'Round'));
        for (const [x, y] of spots) room = room.subtract(CS.circle(14, 32).translate([x, y + 5]));
        const pc = shelfPattern(S.pattern, g.w, g.h);
        const p2 = isEmpty(pc) || isEmpty(room) ? EMPTY() : pc.intersect(room);
        if (!isEmpty(p2)) pattern = p2.extrude(1.0).translate([0, 0, S.back - 0.2]);
      }
      if (S.keyholes) {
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
      const x0 = cursor - totalW / 2, show = s => s.transform(Rx(90)).translate([x0, D, 0]);
      cursor += g.w + S.gap;
      const color = S.perLetter ? (S.colors[i % S.colors.length] || S.color) : S.color;
      const parts = colourParts([
        { label: `Letter ${g.ch}`, color, solid: body },
        { label: 'Pattern', color: S.patternColor || color, solid: pattern },
      ]).map(p => ({ ...p, solid: show(p.solid) }));
      pieces.push({ id: 'letter' + i, label: `Letter ${g.ch}`, parts, R: Rx(-90), explode: [0, 0, 0] });
    });
    return pieces;
  }
  // Patterns for the back of a letter shelf, tiled over a w × h area
  function shelfPattern(kind, w, h) {
    const out = [];
    if (kind === 'stripes') {
      for (let x = -h; x < w + h; x += 12) out.push(CS.square([4, (w + h) * 2]).rotate(-35).translate([x, -h * 0.5]));
      return CS.union(out).intersect(CS.square([w, h]));
    }
    if (kind === 'checks') {
      for (let y = 0, r = 0; y < h; y += 10, r++) for (let x = (r % 2) * 10; x < w; x += 20) out.push(CS.square([10, 10]).translate([x, y]));
      return CS.union(out);
    }
    const motif = { hearts: 'heart', stars: 'star', flowers: 'flower1', paws: 'paw' }[kind];
    let m = kind === 'dots' ? CS.circle(2.4, 24) : motifCS(motif);
    if (isEmpty(m)) return EMPTY();
    if (kind !== 'dots') { const b = m.bounds(); m = m.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale(9 / Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1])); }
    const step = kind === 'dots' ? 11 : 17;
    for (let y = step / 2, r = 0; y < h; y += step * 0.87, r++) for (let x = (r % 2) * step / 2; x < w + step; x += step) out.push(m.translate([x, y]));
    return CS.union(out);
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
  // Surface textures for pots. f(a, z) is 0…1: how far the outside stands out at angle a (0 = front) and
  // height z. Every texture only bulges outwards and slopes gently, so the wall never gets thinner and
  // nothing overhangs.
  const fract = x => x - Math.floor(x);
  const POT_TEX = {
    ribs:     (a, z, N) => Math.abs(Math.cos(N * a / 2)),
    flutes:   (a, z, N) => 1 - Math.abs(Math.cos(N * a / 2)),
    scallop:  (a, z, N) => Math.sqrt(Math.abs(Math.cos(N * a / 2))),
    twist:    (a, z, N, H) => Math.abs(Math.cos(N * (a + (Math.PI / 3) * z / H) / 2)),
    waves:    (a, z, N) => 0.5 + 0.5 * Math.cos(N * a + 2.2 * Math.sin(2 * Math.PI * z / 46)),
    diamonds: (a, z, N, H, pitch) => 1 - (Math.abs(fract(N * a / (2 * Math.PI)) - 0.5) + Math.abs(fract(z / pitch) - 0.5)),
    quilted:  (a, z, N, H, pitch) => 0.5 + 0.5 * Math.cos(N * a) * Math.cos(2 * Math.PI * z / pitch),
    rings:    (a, z) => 0.5 + 0.5 * Math.cos(2 * Math.PI * z / 7),
  };
  function pot(P, W) {
    const R = P.dia / 2, H = P.height, t = P.taper, plant = P.use === 'plant';
    const tex = POT_TEX[P.texture] ? P.texture : 'smooth', A = tex === 'smooth' ? 0 : P.texDepth ?? 1.6, N = Math.round(P.texN || 24);
    const bands = P.bands || 'none', rim = bands === 'rim' || bands === 'both', foot = bands === 'foot' || bands === 'both';
    let shape, face; // face: distance from the centre to the front, where the name goes
    if (P.shape === 'hex') { shape = rounded(CS.circle(R, 6), Math.min(P.corner, R * 0.3)); face = R * Math.cos(Math.PI / 6); }
    else if (P.shape === 'octagon') { shape = rounded(CS.circle(R, 8).rotate(22.5), Math.min(P.corner, R * 0.2)); face = R * Math.cos(Math.PI / 8); }
    else if (P.shape === 'square') { shape = roundRect(2 * R, 2 * R, Math.min(P.corner, R * 0.6)); face = R; }
    else { shape = CS.circle(R, A || rim || foot ? 360 : 128); face = R; }
    const at = z => 1 + (t - 1) * z / H; // how much wider (or narrower) the pot is at height z
    const warpOuter = A > 0 || rim || foot;
    let body = warpOuter ? (P.shape === 'round' ? shape : densify(shape, 1.2)).extrude(H, Math.max(1, Math.ceil(H / 1.2)), 0, [t, t]) : shape.extrude(H, 0, 0, [t, t]);
    let label = null; // where the name sits, kept smooth: [half width (mm along the surface), bottom, top]
    // the name: its size and height on the pot are worked out first, so the texture can leave room for it
    let name = txt(P.font, P.text, P.textH, 0, P.bold), deco = decoBeside(name, P.deco, P.textH, false);
    [name, deco] = centre(name, deco);
    const grp = CS.union([name, deco].filter(c => !isEmpty(c)));
    let nb = null, k = 1, zc = 0, gh = 0;
    if (!isEmpty(grp)) {
      nb = grp.bounds(); const gw = nb.max[0] - nb.min[0]; gh = nb.max[1] - nb.min[1];
      const room = P.shape === 'round' ? Math.PI * R * Math.min(1, t) * 0.9
        : P.shape === 'hex' ? R - 1.2 * Math.min(P.corner, R * 0.3) - 4
        : P.shape === 'octagon' ? 2 * R * Math.sin(Math.PI / 8) - 0.8 * Math.min(P.corner, R * 0.2) - 4
        : 2 * R - 2 * Math.min(P.corner, R * 0.6) - 6;
      if (gw > room) { k = room / gw; warnFix(W, 'The name is wider than the front of the pot, so it was made smaller.', { label: 'Use that size', set: { 'pot.textH': Math.max(5, Math.floor(P.textH * k)) } }); }
      const lo = P.floor + 4 + (foot ? 7 : 0), hi = H - 4 - (rim ? 8 : 0) - gh * k;
      zc = lo + Math.max(0, hi - lo) * P.pos;
      label = [gw * k / 2 + 4, zc - 3, zc + gh * k + 3];
    }
    if (warpOuter) {
      const R0 = face * at(zc + gh * k / 2), pitch = 2 * Math.PI * R / Math.max(3, N), RA = Math.max(1.2, A * 0.9);
      const fn = POT_TEX[tex];
      body = body.warp(v => {
        const r = Math.hypot(v[0], v[1]); if (r < 1e-6) return;
        const a = Math.atan2(v[0], -v[1]), z = v[2];
        let d = 0;
        if (fn) {
          let m = 1;
          if (label) { // fade the texture out around the name, so it sits on a smooth patch
            const dx = Math.max(Math.abs(a) * R0 - label[0], 0), dz = Math.max(label[1] - z, z - label[2], 0), dd = Math.hypot(dx, dz);
            m = Math.min(1, dd / 3); m = m * m * (3 - 2 * m);
          }
          d = A * fn(a, z, N, H, pitch) * m;
        }
        // a rim round the top and a foot round the bottom; the rim's underside is a 45° slope
        if (rim) d = Math.max(d, z > H - 6 ? A + RA : z > H - 6 - (A + RA) ? z - (H - 6 - (A + RA)) : 0);
        if (foot) d = Math.max(d, z < 5 ? A + RA : z < 5 + (A + RA) ? 5 + (A + RA) - z : 0);
        const s = (r + d) / r; v[0] *= s; v[1] *= s;
      });
    }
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
    if (nb) {
      const b = nb;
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
      const bands = P.bands || 'none', A = P.texture && P.texture !== 'smooth' ? P.texDepth ?? 1.6 : 0;
      const sc = shape.offset(6 + A + (bands !== 'none' ? Math.max(1.2, A * 0.9) : 0), 'Round');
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
        let panel, grooves = null;
        const capsule = (x, r, cz) => CS.circle(r, 64).translate([x, cz]).add(CS.square([2 * r, cz]).translate([x - r, 0]));
        if (B.shape === 'arch' || B.shape === 'rainbow') {
          panel = CS.square([PW, H - PW / 2]).translate([-PW / 2, 0]).add(CS.circle(PW / 2, 96).translate([0, H - PW / 2]));
          if (B.shape === 'rainbow') { // rainbow bands as fine grooves round the top of the arch
            const g = [], step = Math.max(6, PW * 0.07);
            for (let r = PW / 2 - step; r > PW * 0.2; r -= step) g.push(CS.circle(r + 0.8, 96).subtract(CS.circle(r - 0.8, 96)));
            if (g.length) grooves = CS.union(g).intersect(CS.square([PW, PW / 2]).translate([-PW / 2, 0])).translate([0, H - PW / 2]);
          }
        }
        else if (B.shape === 'cloud') {
          // puffs with straight sides below their middle, so the cloud prints standing with no overhangs
          panel = CS.union([CS.square([PW, H * 0.5]).translate([-PW / 2, 0]),
            capsule(-PW / 2 + PW * 0.22, PW * 0.22, H * 0.62), capsule(PW * 0.06, PW * 0.28, H - PW * 0.28), capsule(PW / 2 - PW * 0.19, PW * 0.19, H * 0.58)]);
          panel = panel.offset(4, 'Round').offset(-4, 'Round');
        }
        else if (B.shape === 'mountain') {
          panel = rounded(CS.nonZero([[[-PW / 2, 0], [PW / 2, 0], [PW / 2, H * 0.52], [PW * 0.28, H * 0.82], [PW * 0.1, H * 0.64], [-PW * 0.16, H], [-PW / 2, H * 0.6]]]), 3);
        }
        else if (B.shape === 'wave') {
          const pts = [[PW / 2, 0], [-PW / 2, 0]];
          for (let x = -PW / 2; x <= PW / 2 + 0.01; x += 2) pts.push([x, H * 0.86 + H * 0.14 * Math.sin(2 * Math.PI * (x / PW) * 1.25 + 0.6)]);
          panel = rounded(CS.nonZero([pts]), 2);
        }
        else if (B.shape === 'steps') {
          panel = rounded(CS.union([0, 1, 2].map(i => CS.square([PW / 3 + 0.02, H * (0.6 + 0.2 * i)]).translate([-PW / 2 + i * PW / 3 - 0.01, 0]))), Math.min(B.corner, 6));
        }
        else if (B.shape === 'scallop') {
          const m = 3, r = PW / (2 * m);
          panel = CS.union([CS.square([PW, H - r]).translate([-PW / 2, 0]), ...[...Array(m).keys()].map(i => CS.circle(r, 64).translate([-PW / 2 + r + 2 * r * i, H - r]))]);
        }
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
          const vc = { arch: (H - PW / 2) * 0.62, rainbow: (H - PW / 2) * 0.55, house: (H - PW * 0.42) * 0.5, cloud: H * 0.36, mountain: H * 0.3, wave: H * 0.42, steps: H * 0.3, scallop: (H - PW / 6) * 0.5 }[B.shape] ?? H / 2;
          const room = { rainbow: (H - PW / 2) * 1.1 - 6, mountain: H * 0.5, steps: H * 0.55, cloud: H * 0.6 }[B.shape];
          if (room && gh * k > room) k = Math.min(k, room / gh);
          const engr = B.textStyle === 'engraved', dep = engr ? 1.2 : B.raise;
          const put = c => (isEmpty(c) ? null : c.translate([0, -g.min[1] - gh / 2]).scale([k, k]).translate([0, vc]).extrude(dep + 0.5).transform(SIDE).translate([-(B.thick - (engr ? dep : 0.5)), 0, 0]));
          text = put(cs); decoSolid = put(d);
          if (engr) { upright = upright.subtract(MF.union([text, decoSolid].filter(Boolean))); text = decoSolid = null; }
        }
        if (grooves) upright = upright.subtract(grooves.extrude(2).transform(SIDE).translate([-(B.thick - 1), 0, 0]));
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
    const midCol = K.midColor || K.color;
    names.forEach((n, i) => {
      let t = txtCap(K.font, n, K.textH, K.spacing, K.bold), d = decoBeside(t, K.deco, K.textH, false);
      [t, d] = centre(t, d);
      let top = CS.union([t, d].filter(c => !isEmpty(c)));
      if (isEmpty(top)) return;
      let tb = top.bounds();
      const cx0 = (tb.min[0] + tb.max[0]) / 2, cy0 = (tb.min[1] + tb.max[1]) / 2, tw = tb.max[0] - tb.min[0], th = tb.max[1] - tb.min[1];
      let base, mid = null, frame = null;
      const closing = (cs, r) => cs.offset(r, 'Round').offset(-r, 'Round');
      if (K.style === 'tag' || K.style === 'frame') {
        const w = tw + 2 * (K.border + 2.5) + (K.style === 'frame' ? 3 : 0), hh = th + 2 * (K.border + 1.5) + (K.style === 'frame' ? 3 : 0);
        base = roundRect(w, hh, hh * 0.3).translate([cx0, cy0]);
        if (K.style === 'frame') frame = base.subtract(base.offset(-1.6, 'Round'));
      } else if (K.style === 'bubble') {
        base = fillHoles(closing(top.offset(K.border + 1.2, 'Round'), K.textH * 0.35));
      } else if (K.style === 'cloud') {
        const r = th * 0.42 + K.border, puffs = [], n0 = Math.max(2, Math.round(tw / (r * 1.3)));
        for (let q = 0; q <= n0; q++) {
          const x = tb.min[0] + tw * q / n0;
          puffs.push(CS.circle(r * (q % 2 ? 0.85 : 1), 48).translate([x, tb.max[1] - r * 0.25]));
          puffs.push(CS.circle(r * (q % 2 ? 1 : 0.8), 48).translate([x, tb.min[1] + r * 0.3]));
        }
        base = fillHoles(closing(CS.union([top.offset(K.border, 'Round'), ...puffs]), 2));
      } else if (K.style === 'layered') {
        mid = fillHoles(top.offset(K.border, 'Round'));
        base = fillHoles(top.offset(K.border * 2 + 0.6, 'Round'));
      } else if (K.style === 'circle') {
        base = CS.circle(Math.max(tw, th * 2.2) / 2 + K.border + 3, 96).translate([cx0, cy0]);
      } else if (K.style === 'heart') {
        let hm = motifCS('heart'); const hb = hm.bounds(), hw = hb.max[0] - hb.min[0];
        hm = hm.scale((tw / 0.62 + 2 * K.border) / hw); const h2 = hm.bounds();
        base = hm.translate([cx0 - (h2.min[0] + h2.max[0]) / 2, cy0 - (h2.min[1] + (h2.max[1] - h2.min[1]) * 0.58)]);
      } else if (K.style === 'initial') {
        // a big first letter behind the name
        let L = txtCap(K.font, [...n][0].toUpperCase(), K.textH * 3.2, 0, K.bold + 0.4); const lb = L.bounds();
        L = L.translate([cx0 - (lb.min[0] + lb.max[0]) / 2, cy0 - (lb.min[1] + lb.max[1]) / 2]);
        base = CS.union([fillHoles(L), fillHoles(top.offset(K.border, 'Round'))]);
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
      const midH = mid ? Math.max(0.8, K.raise * 0.8) : 0;
      const tz = textOnly ? 0 : K.thick + midH;
      let body = plate.extrude(textOnly ? K.thick + K.raise : K.thick);
      const raise = cs => (isEmpty(cs) || textOnly ? null : cs.extrude(K.raise + 0.2).translate([0, 0, tz - 0.2]));
      const parts = colourParts([
        { label: 'Keychain', color: K.color, solid: body },
        { label: 'Layer', color: midCol, solid: mid ? mid.extrude(midH + 0.2).translate([0, 0, K.thick - 0.2]) : null },
        { label: 'Frame', color: textCol, solid: frame ? frame.extrude(K.raise + 0.2).translate([0, 0, K.thick - 0.2]) : null },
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
