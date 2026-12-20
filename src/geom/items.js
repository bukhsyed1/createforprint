// Geometry for the personalised items: desk organizer, letter shelf, pen/plant pot, bookends, keychains, cake topper + event set.
// Each piece is built where it stands in real life (Z up, front towards -Y) and carries the rotation
// that lays it on the print bed, so every item prints without supports.
import { warnFix } from './build.js';
import { MOTIFS, makeMotif, motifAt } from './motifs.js';
import { LACE, makeLace } from './lace.js';
import { CHARMS } from './lace2.js';
import { patternCells } from './patterns.js';
import { createBirth } from './birth.js';
import { createExtras } from './extras.js';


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
// Lay a side profile along X: (u, v, w) -> (x = w, y = u, z = v).
const ALONG_X = [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1];
// Bookend face: (u, v, w) -> (x = -w, y = -u, z = v), so it reads correctly from the left end of the row.
const SIDE = [0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1];

const PLAQUES = ['magnet', 'pettag', 'plant', 'gift', 'number', 'keepsake'];
export function createItemBuilder(M, textCS) {
  const { CrossSection: CS, Manifold: MF } = M;
  const EMPTY = () => new CS([]);
  const isEmpty = cs => !cs || cs.area() < 1e-3;
  const vol = s => (s ? s.volume() : 0);

  // ---------- 2D helpers ----------
  // Script fonts have hairlines thinner than a 0.4 mm nozzle, and the slicer drops them (a G with no
  // top loop). Find the strokes narrower than w and fatten just those, so thick strokes keep their shape.
  function minStroke(cs, w = 0.5) {
    if (isEmpty(cs)) return cs;
    const open = cs.offset(-w / 2, 'Round').offset(w / 2, 'Round'), thin = cs.subtract(open);
    return thin.area() < 1e-3 ? cs : cs.add(thin.offset(w * 0.32, 'Round'));
  }
  // text at a font size where a capital H is h tall, so every name in a set has the same letter size
  function txtCap(font, str, h, spacing = 0, bold = 0) {
    if (!str || !str.trim()) return EMPTY();
    let f = font, cs = textCS(f, str, spacing);
    if (isEmpty(cs)) { f = 'fredoka-700'; cs = textCS(f, str, spacing); }
    if (isEmpty(cs)) return EMPTY();
    const H = textCS(f, 'H').bounds(), capH = (H.max[1] - H.min[1]) || 70;
    cs = cs.scale(h / capH);
    cs = bold ? cs.offset(bold, 'Round') : minStroke(cs);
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
    cs = bold ? cs.offset(bold, 'Round') : minStroke(cs);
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
    cs = bold ? cs.offset(bold, 'Round') : minStroke(cs);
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
  // the same at a size in mm (its longest side), with lace bars thick enough to print
  const motifMm = (type, size, bar) => CS.union(motifAt(CS, type, size, bar).map(l => l.cs));
  // A one-colour decoration beside the text. Returns it as its own outline so it can take its own colour.
  // standing: sit it on y = 0 like a letter; otherwise centre it on the text.
  function decoBeside(name, d, h, standing, sturdy, role) {
    if (!d || d.type === 'none' || !MOTIFS[d.type]) return EMPTY();
    // lace is drawn a little bigger so its openings stay open; free-standing lace gets sturdier bars
    const sz = h * 0.85 * (d.size || 1) * (LACE[d.type] ? 1.3 : 1), bar = standing || sturdy ? 1.6 : 0.9;
    const m = motifMm(d.type, sz, bar);
    if (isEmpty(m)) return EMPTY();
    if (role) { // only one colour of the motif, placed exactly where the whole motif would go
      const part = CS.union(motifAt(CS, d.type, sz, bar).filter(l => l.role === role).map(l => l.cs));
      const whole = decoBeside(name, d, h, standing, sturdy);
      const wb = whole.bounds(), mb = (d.where === 'hat' ? m.rotate(14) : m).bounds();
      const p2 = d.where === 'hat' ? part.rotate(14) : part;
      if (isEmpty(part)) return EMPTY();
      return p2.translate([wb.min[0] - mb.min[0], wb.min[1] - mb.min[1]]);
    }
    const b = m.bounds(), w = b.max[0] - b.min[0], gap = Math.max(2, h * 0.12);
    const nb = isEmpty(name) ? { min: [0, 0], max: [0, h] } : name.bounds();
    const y = standing ? -b.min[1] : (nb.min[1] + nb.max[1]) / 2 - (b.min[1] + b.max[1]) / 2;
    const out = [];
    if (d.where === 'hat') { // perched on the first letter, tipped to one side
      const hm = m.rotate(14), hb = hm.bounds();
      return hm.translate([nb.min[0] + h * 0.35 - (hb.min[0] + hb.max[0]) / 2, nb.max[1] - h * 0.18 - hb.min[1]]);
    }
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
  // Without an AMS: parts in other colours that sit on a flat face print as their own flat pieces and are
  // glued on. Each colour gets its own piece (so its own plate). `cut` is everything behind the face; each
  // part is trimmed by it and by the parts before it, so its back is flat. R lays that back on the bed.
  // Returns null when nothing has another colour (then the item prints as one piece anyway).
  // fit: { depth, tol } turns glue-on pieces into fit-together pieces, as on the name sign: each piece gets
  // a key on its back (its own outline, depth deep) that presses into a pocket in the body, tol wider.
  const ccw = p => p.reduce((a, v, i) => { const w = p[(i + 1) % p.length]; return a + v[0] * w[1] - w[0] * v[1]; }, 0) > 0; // an outer outline, not a hole
  function glueOn(body, front, cut, R, id, explode, fit = null) {
    front = front.filter(f => f.solid && vol(f.solid) > 1e-3);
    const bc = body.color.toLowerCase();
    if (!front.some(f => f.color.toLowerCase() !== bc)) return null;
    const pieces = glueOnPieces(body, front, cut, R, id, explode);
    if (fit && fit.depth > 0.2) {
      const Rt = [R[0], R[4], R[8], 0, R[1], R[5], R[9], 0, R[2], R[6], R[10], 0, 0, 0, 0, 1]; // the inverse of a rotation
      const pockets = [];
      for (const pc of pieces.slice(1)) {
        const s = pc.parts[0].solid.transform(R), z0 = s.boundingBox().min[2];
        const foot = s.slice(z0 + 0.05); // the piece's back, where it meets the body
        if (isEmpty(foot)) continue;
        pc.parts[0].solid = s.add(foot.extrude(fit.depth + 0.05).translate([0, 0, z0 - fit.depth])).transform(Rt);
        const hole = pc.fillPocket ? CS.nonZero(foot.toPolygons().filter(ccw)) : foot;
        pockets.push(hole.offset(fit.tol, 'Round').extrude(fit.depth + 0.15).translate([0, 0, z0 - fit.depth - 0.15]).transform(Rt));
        pc.label = pc.label.replace('(glue on)', '(press in)'); pc.pressIn = true;
      }
      if (pockets.length) pieces[0].parts[0].solid = pieces[0].parts[0].solid.subtract(MF.union(pockets));
    }
    return pieces;
  }
  function glueOnPieces(body, front, cut, R, id, explode) {
    const bc = body.color.toLowerCase();
    const groups = new Map();
    let used = cut;
    for (const f of front) {
      const s = f.solid.subtract(used); used = used.add(f.solid);
      if (vol(s) < 1e-3) continue;
      const c = f.color.toLowerCase(), key = f.group ? `${f.group}|${c}` : c; // a group keeps its own piece, even in a shared colour
      if (!groups.has(key)) groups.set(key, { color: c, labels: [], solids: [], fill: f.fill });
      const g = groups.get(key); if (!g.labels.includes(f.label)) g.labels.push(f.label); g.solids.push(s);
    }
    const pieces = [{ id, parts: [{ label: body.label, color: bc, solid: body.solid }], R: I4, explode: [0, 0, 0] }];
    let i = 0;
    for (const g of groups.values()) {
      const lab = g.labels.join(' + ');
      pieces.push({ id: `${id}-glue${i++}`, label: `${lab} (glue on)`, parts: [{ label: lab, color: g.color, solid: g.solids.length > 1 ? MF.union(g.solids) : g.solids[0] }], R, explode, glued: true, fillPocket: g.fill });
    }
    return pieces;
  }
  const halfSpace = (axis, from) => { // everything with coordinate[axis] >= from
    const o = [-2000, -2000, -2000]; o[axis] = from;
    return MF.cube([4000, 4000, 4000]).translate(o);
  };
  // Without an AMS, colours that change only with height print in one go: the printer pauses where the
  // next colour starts, and you swap the filament. Heights are kept on whole 0.2 mm layers.
  const LAYER = 0.2;
  const onLayer = v => Math.max(LAYER, Math.round(v / LAYER) * LAYER);
  const noAMS = it => it.printMode !== 'ams';

  // ---------------------------------------------------------------- desk organizer
  function organizer(O, W) {
    const str = (O.caps ? O.text.toUpperCase() : O.text).trim();
    const nameCol = O.nameColor || O.color, decoCol = O.deco.color || nameCol;
    const wall = O.wall, raised = O.nameStyle === 'raised', front = O.nameStyle === 'front';
    const frontH = O.top === 'slant' ? O.boxH * 0.55 : O.boxH; // how tall the front wall is
    let h = O.letterH;
    if (raised && h > frontH - 10) { h = frontH - 10; warnFix(W, 'The name is taller than the front of the box, so it was made smaller.', { label: 'Use that size', set: { 'organizer.letterH': Math.max(10, Math.floor(h)) } }); }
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
    const topEdge = (w, H, n, spans) => {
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
        const c = [];
        for (let i = 0; i < n; i++) {
          const lv = 1 - Math.abs(i - (n - 1) / 2) / ((n - 1) / 2) * 0.32;
          const xa = i === 0 ? x0 : spans[i][0] - wall / 2, xb = i === n - 1 ? x1 : spans[i][1] + wall / 2;
          c.push(CS.square([xb - xa + 0.02, H * lv]).translate([xa - 0.01, 0]));
        }
        return CS.union(c);
      }
      return null;
    };
    // round holes in a grid for lipsticks, mascaras or nail polish: w × d, starting at y0 (front), centred on x = 0
    const holeGrid = (w, d, y0) => {
      const hd = Math.max(6, Math.min(O.holeD || 24, w - 2, d - 2)), p = hd + wall;
      const nx = Math.max(1, Math.floor((w + wall) / p)), ny = Math.max(1, Math.floor((d + wall) / p)), c = [];
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) c.push(CS.circle(hd / 2, 48).translate([(i - (nx - 1) / 2) * p, y0 + d / 2 + (j - (ny - 1) / 2) * p]));
      return CS.union(c);
    };
    const box = (w, d, y0, H, n, isFront) => {
      let outer = roundRect(w, d, O.corner).translate([0, y0 + d / 2]);
      if (surface !== 'plain') { // ribs stand out from the walls; grooves are cut into them
        const pts = pointsAlong(outer, surface === 'ribs' ? 6 : 6.5);
        const circ = r => CS.union(pts.map(p => CS.circle(r, 20).translate(p)));
        outer = surface === 'ribs' ? outer.add(circ(1.6)) : outer.subtract(circ(Math.min(1.3, wall - 1)));
      }
      let solid = outer.extrude(H);
      // compartment widths: all the same, a wide one in the middle, or a wide one at the end for a note pad
      const iw = w - 2 * wall, plan = isFront ? O.cellPlan || 'equal' : 'equal';
      // palette slots: as many narrow slots as fit, for eyeshadow palettes standing on edge
      if (plan === 'slots') n = Math.max(1, Math.floor((iw + wall) / ((O.slotW || 20) + wall)));
      const wt = [...Array(n).keys()].map(i => plan === 'wide' && n >= 3 && (n % 2 ? i === (n - 1) / 2 : i === n / 2 - 1 || i === n / 2) ? (n % 2 ? 2 : 1.5)
        : plan === 'notes' && n > 1 && i === n - 1 ? 2.2 : 1);
      const sum = wt.reduce((a, b) => a + b, 0), avail = iw - (n - 1) * wall, spans = [];
      let x = -iw / 2;
      for (const k of wt) { const cw = avail * k / sum; spans.push([x, x + cw]); x += cw + wall; }
      const cells = [], rr = Math.max(0.5, O.corner - wall), dd = d - 2 * wall;
      const rows = plan === 'grid' && dd > 2 * 18 + wall ? 2 : 1, rd = (dd - (rows - 1) * wall) / rows;
      if (plan === 'lipstick') solid = solid.subtract(holeGrid(iw, dd, y0 + wall).extrude(H).translate([0, 0, O.floor]));
      else {
        for (const [a, b] of spans) for (let j = 0; j < rows; j++) cells.push(roundRect(b - a, rd, rr).translate([(a + b) / 2, y0 + wall + rd / 2 + j * (rd + wall)]));
        solid = solid.subtract(CS.union(cells).extrude(H).translate([0, 0, O.floor]));
      }
      const edge = topEdge(w, H, n, spans);
      if (edge) solid = solid.intersect(edge.extrude(d + 20).transform(STAND).translate([0, y0 + d + 10, 0]));
      if (isFront && O.top === 'slant') { // lower at the front, rising to the back
        const fh = H * 0.55, prof = CS.nonZero([[[y0 - 10, -1], [y0 + d + 10, -1], [y0 + d + 10, H + 1], [y0 + d, H], [y0, fh]]]);
        solid = solid.intersect(prof.extrude(w + 40).transform(ALONG_X).translate([-w / 2 - 20, 0, 0]));
      }
      return solid;
    };
    let body = box(BW, O.boxD, 0, O.boxH, O.cells, true);
    if (O.backRow) {
      const bH = Math.max(O.backH, O.boxH + 10), bs = O.backStyle || 'box';
      if (bs === 'box') body = body.add(box(BW, O.backD + wall, O.boxD - wall, bH, O.backCells));
      else if (bs === 'tiers' || bs === 'block') {
        // a solid block with lipstick holes; "tiers" steps up towards the back, like a little stadium,
        // so every row can be seen. Holes are about 40 mm deep, enough to hold a lipstick upright.
        const d = O.backD + wall, y0 = O.boxD - wall, p = Math.min(O.holeD || 24, d) + wall;
        const rows = bs === 'tiers' ? Math.max(1, Math.floor((d - wall) / p)) : 1, rd = d / rows, lo = O.boxH + 12;
        const blocks = [], holes = [];
        for (let r = 0; r < rows; r++) {
          const Hr = rows > 1 ? lo + (bH - lo) * r / (rows - 1) : bH, ya = y0 + r * rd;
          blocks.push(roundRect(BW, d - r * rd, O.corner).translate([0, ya + (d - r * rd) / 2]).extrude(Hr));
          const dep = Math.min(Hr - O.floor, O.holeDepth || 40);
          const g = bs === 'tiers' ? holeGrid(BW - 2 * wall, rd - wall, ya + (r ? wall / 2 : wall)) : holeGrid(BW - 2 * wall, d - 2 * wall, ya + wall);
          holes.push(g.extrude(dep + 1).translate([0, 0, Hr - dep]));
        }
        body = body.add(MF.union(blocks).subtract(MF.union(holes)));
      } else { // a row of pen cups behind the box, the middle ones tallest; neighbours share a wall
        const n = Math.max(1, O.backCells), hex = bs === 'hex';
        let r = Math.min(45, Math.max(14, (O.backD + wall) / 2 + 6));
        const step = c => (hex ? c * Math.sqrt(3) : 2 * c) - wall;
        if (n * step(r) + wall > BW) r = Math.max(12, (BW - wall) / n + wall) / (hex ? Math.sqrt(3) : 2);
        const sp = step(r), cups = [], holes = [];
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * sp, y = O.boxD - wall + r, hh = Math.max(O.boxH + 8, bH * (n > 1 ? 1 - 0.2 * Math.abs(i - (n - 1) / 2) / ((n - 1) / 2) : 1));
          const out = hex ? CS.circle(r, 6).rotate(30) : CS.circle(r, 96), inn = out.offset(-wall, 'Round');
          cups.push(out.translate([x, y]).extrude(hh)); holes.push(inn.translate([x, y]).extrude(hh).translate([0, 0, O.floor]));
        }
        body = body.add(MF.union(cups).subtract(MF.union(holes)));
      }
    }

    // name: standing in front of the box (fused to its front) or raised on the front wall
    const sink = front ? Math.min(wall, 1.2) : 0.4;
    const olD = ol > 0 ? Math.max(3, O.letterDepth * 0.35) : 0; // the outline layer sits between the box and the letters
    const depth = (front ? O.letterDepth : O.raise) + olD;
    const place = (cs, dd = depth) => {
      if (isEmpty(cs)) return null;
      let s = cs.extrude(dd + sink).transform(STAND).translate([0, sink, 0]);
      if (raised) s = s.translate([0, 0, (frontH - h) / 2]);
      return s;
    };
    const onFront = [
      { label: 'Outline', color: O.outlineColor || O.color, solid: ol > 0 ? place(outline, olD) : null },
      { label: 'Name', color: nameCol, solid: place(name) },
      { label: 'Decoration', color: decoCol, solid: place(deco) },
    ];
    if (noAMS(O)) { // the name and outline print lying flat, each colour on its own plate, and are glued to the front
      const glued = glueOn({ label: 'Box', color: O.color, solid: body }, onFront, halfSpace(1, body.boundingBox().min[1]), Rx(-90), 'organizer', [0, -30, 0], { depth: Math.min(O.pocket ?? 1.6, wall - 1), tol: O.tol ?? 0.15 });
      if (glued) { Object.assign(glued[0], { label: 'Organizer', settings: O.fuzzy ? FUZZY : null }); return glued; }
    }
    const parts = colourParts([{ label: 'Box', color: O.color, solid: body }, ...onFront]);
    // Letters stand upright, so a few spots can overhang: the top of an S, the bottom of an O, where two
    // letters touch. Bambu Studio adds small snap-off supports under just those spots (none under the
    // crossbars of A and H, which bridge fine). Nothing else on the organizer needs support.
    return [{ id: 'organizer', label: 'Organizer', parts, R: I4, explode: [0, 0, 0], settings: front && !isEmpty(group) ? { enable_support: '1', support_type: 'normal(auto)', bridge_no_support: '1', ...(O.fuzzy ? FUZZY : {}) } : O.fuzzy ? FUZZY : null }];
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
        { label: 'Pattern', color: (!noAMS(S) && S.patternColor) || color, solid: pattern },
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
    const motif = { hearts: 'heart', stars: 'star', flowers: 'flower1', paws: 'paw', laceflowers: 'lflower', lacebutterflies: 'lbutterfly', lacemedallions: 'lmandala' }[kind], lace = !!LACE[motif];
    let m = kind === 'dots' ? CS.circle(2.4, 24) : lace ? motifMm(motif, 24) : motifCS(motif);
    if (isEmpty(m)) return EMPTY();
    if (kind !== 'dots' && !lace) { const b = m.bounds(); m = m.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale(9 / Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1])); }
    const step = kind === 'dots' ? 11 : lace ? 28 : 17;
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
    // a raised criss-cross mesh, like a woven basket
    lattice:  (a, z, N, H, pitch) => { const u = N * a / (2 * Math.PI); return Math.max(line(u + z / pitch, 0.24), line(u - z / pitch, 0.24)); },
    // columns of knitted V stitches
    knit:     (a, z, N, H, pitch) => { const c = fract(N * a / (2 * Math.PI)); return Math.pow(Math.sin(Math.PI * c), 0.6) * (0.45 + 0.55 * (0.5 + 0.5 * Math.cos(2 * Math.PI * (z / (pitch * 0.9) + 1.1 * Math.abs(c - 0.5))))); },
    // irregular raised stones with grooves between them
    stones:   (a, z, N, H, pitch) => stoneCells(a, z, Math.max(4, Math.round(N / 1.6)), pitch * N / Math.max(4, Math.round(N / 1.6))),
    // raised hexagons with grooves between them
    honeycomb:(a, z, N, H, pitch) => hexCells(N * a / (2 * Math.PI), z / pitch),
    // rounded canes with a node every few centimetres
    bamboo:   (a, z, N) => { const u = N * a / (2 * Math.PI), c = fract(u + 0.5) - 0.5, i = ((Math.round(u) % N) + N) % N, col = Math.sqrt(Math.max(0, 1 - 4 * c * c)); const zz = (fract(z / 42 + hash2(i, 7)) - 0.5) * 42; return Math.min(1, 0.85 * col + 0.3 * Math.exp(-((zz / 1.1) ** 2)) * Math.sqrt(col)); },
    // soft rounded ribs that sweep round the pot
    swirl:    (a, z, N, H) => Math.sqrt(Math.abs(Math.cos(N * (a + 2.2 * z / H * Math.min(1, 50 / Math.max(20, H)) ) / 2))),
    // uneven horizontal ripples, like thrown pottery
    ripples:  (a, z, N, H) => { const p = H / Math.max(4, Math.round(N / 2)); return 0.5 + 0.5 * Math.cos(2 * Math.PI * (z + 2.2 * Math.sin(3 * a) + 1.4 * Math.sin(5 * a + 1.3) + Math.sin(2 * a + z / 23)) / p); },
    // overlapping scales, rows offset like a fish or a pine cone
    scales:   (a, z, N, H, pitch) => { const ps = pitch * 0.85, row = Math.floor(z / ps), cx = fract(N * a / (2 * Math.PI) + (row % 2 ? 0.5 : 0)) - 0.5, cz = fract(z / ps); const r = Math.hypot(2 * cx, 1 - cz); return 0.25 + 0.75 * smooth01((1 - r) / 0.35); },
  };
  // pot silhouettes: how wide the pot is at height z, as a share of its width (before the top-width taper)
  const POT_PROFILE = {
    straight: () => 1,
    rounded:  (u, R, H) => { const c = Math.min(R * 0.14, 9), h = Math.min(2.4 * c, H / 3), z = u * H; const g = z < h ? (1 - z / h) ** 2 : z > H - h ? ((z - (H - h)) / h) ** 2 : 0; return 1 - c * g / R; },
    barrel:   u => 1 - 0.13 * (2 * u - 1) ** 2,
    bowl:     u => 1 - 0.3 * ((u - 0.48) / 0.52) ** 2,
    tulip:    u => 0.8 + 0.2 * smooth01(u * 1.15),
    cauldron: u => 1 - 0.26 * ((u - 0.38) / 0.62) ** 2,
  };
  function smooth01(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function line(x, w) { return smooth01(1 - Math.abs(fract(x + 0.5) - 0.5) / w); }
  const hash2 = (i, j) => fract(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
  function stoneCells(a, z, nx, cell) { // Voronoi cells on the unrolled pot; nx cells round it, wrapping
    const x = (a / (2 * Math.PI) + 0.5) * nx, y = z / cell, i0 = Math.floor(x), j0 = Math.floor(y);
    let d1 = 9, d2 = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const i = i0 + di, j = j0 + dj, iw = ((i % nx) + nx) % nx;
      const px = i + 0.15 + 0.7 * hash2(iw, j), py = j + 0.15 + 0.7 * hash2(iw + 57, j + 13);
      const d = Math.hypot(x - px, y - py);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return smooth01((d2 - d1) / 0.22) * (0.88 + 0.12 * (1 - Math.min(1, d1)));
  }
  function hexCells(x, y) { // pointy-top hexagons, flat-to-flat 1, edge grooves
    const rx = 1, ry = Math.sqrt(3), m = (v, p) => v - p * Math.floor(v / p);
    const ax = m(x, rx) - 0.5, ay = m(y, ry) - ry / 2, bx = m(x - 0.5, rx) - 0.5, by = m(y - ry / 2, ry) - ry / 2;
    const [gx, gy] = ax * ax + ay * ay < bx * bx + by * by ? [ax, ay] : [bx, by];
    const hd = Math.max(Math.abs(gx), (Math.abs(gx) * 0.5 + Math.abs(gy) * Math.sqrt(3) / 2));
    return smooth01((0.5 - hd) / 0.1);
  }
  // Little faces for pots: eyes and a mouth, as one outline about h tall, centred on x, sitting on y = 0.
  function faceCS(kind, h) {
    const sw = Math.max(1.4, h * 0.075), ex = 0.27 * h, out = [];
    const dot = (x, y) => CS.circle(Math.max(1.6, h * 0.085), 32).translate([x, y]);
    const arc = (x, y, r, up) => { // half a ring, with round ends
      const ring = CS.circle(r + sw / 2, 48).subtract(CS.circle(r - sw / 2, 48)).intersect(CS.square([2 * r + 2 * sw, r + sw]).translate([-r - sw, up ? 0 : -r - sw]));
      return ring.add(CS.circle(sw / 2, 16).translate([-r, 0])).add(CS.circle(sw / 2, 16).translate([r, 0])).translate([x, y]);
    };
    if (kind === 'happy') out.push(arc(-ex, 0.6 * h, 0.1 * h, true), arc(ex, 0.6 * h, 0.1 * h, true));
    else if (kind === 'sleepy') out.push(arc(-ex, 0.66 * h, 0.1 * h, false), arc(ex, 0.66 * h, 0.1 * h, false));
    else if (kind === 'wink') out.push(dot(-ex, 0.64 * h), arc(ex, 0.6 * h, 0.1 * h, true));
    else out.push(dot(-ex, 0.64 * h), dot(ex, 0.64 * h));
    if (kind === 'cat') {
      out.push(CS.nonZero([[[-0.07 * h, 0.47 * h], [0, 0.39 * h], [0.07 * h, 0.47 * h]]]));
      out.push(arc(-0.065 * h, 0.36 * h, 0.065 * h, false), arc(0.065 * h, 0.36 * h, 0.065 * h, false));
      for (const s of [-1, 1]) for (const ang of [-12, 0, 12]) out.push(roundRect(0.26 * h, sw * 0.8, sw * 0.4).rotate(s * ang).translate([s * 0.42 * h, 0.4 * h + ang * 0.004 * h * s * s]));
    } else out.push(arc(0, 0.38 * h, kind === 'sleepy' ? 0.1 * h : 0.17 * h, false));
    const cs = CS.union(out), b = cs.bounds();
    return cs.translate([-(b.min[0] + b.max[0]) / 2, -b.min[1]]);
  }
  function pot(P, W) {
    const R = P.dia / 2, H = P.height, t = P.taper, plant = P.use === 'plant';
    const tex = POT_TEX[P.texture] ? P.texture : 'smooth', A = tex === 'smooth' ? 0 : P.texDepth ?? 1.6, N = Math.round(P.texN || 24);
    const bands = P.bands || 'none', rim = bands === 'rim' || bands === 'both', foot = bands === 'foot' || bands === 'both';
    let baseH = Math.max(0, Math.min(P.baseH || 0, H * 0.6)), Ab = A + 1.2; // the two-tone band round the bottom
    if (baseH && noAMS(P)) baseH = onLayer(baseH); // the printer pauses where the band ends
    // the silhouette, softened if it would make walls slope more than about 40°
    const profFn = POT_PROFILE[P.profile] || POT_PROFILE.straight;
    let amt = 1;
    if (P.profile && P.profile !== 'straight') {
      let worst = 0;
      for (let i = 0; i < 100; i++) worst = Math.max(worst, Math.abs(profFn((i + 1) / 100, R, H) - profFn(i / 100, R, H)) * R / (H / 100));
      if (worst > 0.85) amt = 0.85 / worst;
    }
    const prof = z => 1 + (profFn(Math.max(0, Math.min(1, z / H)), R, H) - 1) * amt;
    const curved = P.profile && P.profile !== 'straight';
    let shape, face; // face: distance from the centre to the front, where the name goes
    if (P.shape === 'hex') { shape = rounded(CS.circle(R, 6), Math.min(P.corner, R * 0.3)); face = R * Math.cos(Math.PI / 6); }
    else if (P.shape === 'octagon') { shape = rounded(CS.circle(R, 8).rotate(22.5), Math.min(P.corner, R * 0.2)); face = R * Math.cos(Math.PI / 8); }
    else if (P.shape === 'square') { shape = roundRect(2 * R, 2 * R, Math.min(P.corner, R * 0.6)); face = R; }
    else { shape = CS.circle(R, A || rim || foot || baseH || curved ? 360 : 128); face = R; }
    const at = z => (1 + (t - 1) * z / H) * prof(z); // how much wider (or narrower) the pot is at height z
    const warpOuter = A > 0 || rim || foot || baseH > 0 || curved;
    let body = warpOuter ? (P.shape === 'round' ? shape : densify(shape, 1.2)).extrude(H, Math.max(1, Math.ceil(H / 1.2))) : shape.extrude(H, 0, 0, [t, t]);
    let label = null; // where the name sits, kept smooth: [half width (mm along the surface), bottom, top]
    // the name (and a face above it): its size and height on the pot are worked out first, so the texture can leave room
    let name = txt(P.font, P.text, P.textH, 0, P.bold), deco = decoBeside(name, P.deco, P.textH, false);
    if (P.face && P.face !== 'none') {
      const f = faceCS(P.face, Math.min(H, 2 * R) * 0.6 * (P.faceSize || 1));
      if (isEmpty(name)) name = f;
      else { const top = CS.union([name, deco].filter(c => !isEmpty(c))).bounds().max[1]; name = name.add(f.translate([0, top + Math.max(3, P.textH * 0.25)])); }
    }
    [name, deco] = centre(name, deco);
    const grp = CS.union([name, deco].filter(c => !isEmpty(c)));
    let nb = null, k = 1, zc = 0, gh = 0;
    if (!isEmpty(grp)) {
      nb = grp.bounds(); const gw = nb.max[0] - nb.min[0]; gh = nb.max[1] - nb.min[1];
      const tMin = Math.min(at(0), at(H / 2), at(H));
      const room = P.shape === 'round' ? Math.PI * R * tMin * 0.9
        : P.shape === 'hex' ? R - 1.2 * Math.min(P.corner, R * 0.3) - 4
        : P.shape === 'octagon' ? 2 * R * Math.sin(Math.PI / 8) - 0.8 * Math.min(P.corner, R * 0.2) - 4
        : 2 * R - 2 * Math.min(P.corner, R * 0.6) - 6;
      const lo = P.floor + 4 + (foot ? 7 : 0) + (baseH ? baseH + Ab : 0), top = H - 4 - (rim ? 8 : 0);
      if (gw > room) k = room / gw;
      if (gh * k > top - lo) k = Math.max(0.05, (top - lo) / gh);
      if (k < 1) warnFix(W, 'The name is too big for the front of the pot, so it was made smaller.', { label: 'Use that size', set: { 'pot.textH': Math.max(5, Math.floor(P.textH * k)) } });
      zc = lo + Math.max(0, top - gh * k - lo) * P.pos;
      label = [gw * k / 2 + 4, zc - 3, zc + gh * k + 3];
    }
    const RA = Math.max(1.2, A * 0.9);
    if (warpOuter) {
      const R0 = face * at(zc + gh * k / 2), pitch = 2 * Math.PI * R / Math.max(3, N);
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
        // a smooth band round the bottom, for a second colour
        if (baseH) d = Math.max(d, z < baseH ? Ab : z < baseH + Ab ? baseH + Ab - z : 0);
        const s = (r * at(z) + d) / r; v[0] *= s; v[1] *= s;
      });
    }
    const outer = body;
    // hollow inside, following the outside
    const iz0 = P.floor;
    let hollow;
    if (!curved) {
      const s0 = at(iz0), s1 = at(H + 1);
      hollow = shape.offset(-P.wall / Math.max(0.5, s0), 'Round').scale([s0, s0]).extrude(H + 1 - iz0, 0, 0, [s1 / s0, s1 / s0]).translate([0, 0, iz0]);
    } else {
      const inCS = shape.offset(-P.wall, 'Round');
      hollow = (P.shape === 'round' ? inCS : densify(inCS, 1.5)).extrude(H + 1 - iz0, Math.max(1, Math.ceil((H + 1 - iz0) / 1.2))).translate([0, 0, iz0]).warp(v => {
        const r = Math.hypot(v[0], v[1]); if (r < 1e-6) return;
        const s = at(Math.min(H, v[2])), f = (r * s + P.wall * (s - 1)) / r; v[0] *= f; v[1] *= f;
      });
    }
    body = body.subtract(hollow);
    if (P.inside !== 'open' && !plant) {
      const dh = Math.max(10, H * 0.6), bars = [CS.square([2 * R * 1.4, P.wall], true)];
      if (P.inside === 'cross') bars.push(CS.square([P.wall, 2 * R * 1.4], true));
      body = body.add(CS.union(bars).extrude(dh).translate([0, 0, iz0 - 0.2]).intersect(outer));
    }
    if (plant && P.drain) body = body.subtract(CS.circle(5, 32).extrude(P.floor + 2).translate([0, 0, -1]));

    // the name, on the front
    let n = null, d = null;
    const engr = P.style === 'engraved';
    if (nb) {
      const b = nb;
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
      n = wrap(name); d = wrap(deco);
      if (engr) { body = body.subtract(MF.union([n, d].filter(Boolean))); n = d = null; }
    }
    const baseCol = P.baseColor || P.color, twoTone = baseH && baseCol.toLowerCase() !== P.color.toLowerCase();
    // Without an AMS a name on the side can't change colour by height, so it is raised in the pot's colour
    const textCol = noAMS(P) ? P.color : P.textColor || P.color;
    const parts = colourParts([
      { label: 'Pot', color: P.color, solid: body },
      { label: 'Base', color: baseCol, solid: twoTone ? body.intersect(CS.square([4 * R + 40, 4 * R + 40], true).extrude(baseH)) : null },
      { label: 'Name', color: textCol, solid: n },
      { label: 'Decoration', color: noAMS(P) ? textCol : P.deco.color || textCol, solid: d },
    ]);
    // the saucer goes round the foot of the pot, past anything that stands out there
    const ext = Math.max(A + (bands !== 'none' ? RA : 0), baseH ? Ab : 0), s0 = at(0);
    const pieces = potPieces(P, (s0 === 1 ? shape : shape.scale([s0, s0])).offset(6 + ext, 'Round'), parts);
    if (twoTone && noAMS(P)) pieces[0].layers = [{ z: 0, color: baseCol.toLowerCase() }, { z: baseH, color: P.color.toLowerCase() }];
    return pieces;
  }
  // Bambu Studio's fuzzy skin: a matte, slightly rough outside wall that hides layer lines
  const FUZZY = { fuzzy_skin: 'external', fuzzy_skin_thickness: '0.2', fuzzy_skin_point_distance: '0.5' };
  function potPieces(P, sc, parts) {
    const plant = P.use === 'plant', lift = plant && P.saucer ? 3.6 : 0;
    const pieces = [{ id: 'pot', label: plant ? 'Plant pot' : 'Pen pot', parts: parts.map(p => ({ ...p, solid: lift ? p.solid.translate([0, 0, lift]) : p.solid })), R: I4, explode: [0, 0, lift ? 60 : 0], settings: P.fuzzy ? FUZZY : null }];
    if (plant && P.saucer) {
      let s = sc.extrude(12).subtract(sc.offset(-2, 'Round').extrude(20).translate([0, 0, 2]));
      const rib = CS.union([0, 60, 120].map(a => CS.square([P.dia * 1.4, 2.4], true).rotate(a))).intersect(sc.offset(-2.5));
      s = s.add(rib.extrude(1.6).translate([0, 0, 2]));
      pieces.push({ id: 'saucer', label: 'Saucer', parts: [{ label: 'Saucer', color: P.saucerColor || P.color, solid: s }], R: I4, explode: [0, 0, 0], settings: P.fuzzy ? FUZZY : null });
    }
    return pieces;
  }

  // ---------------------------------------------------------------- bookends
  function bookend(B, W) {
    const pieces = [], S = B.footLen + 70;
    for (const side of ['left', 'right']) {
      const str = ((B.caps ? B[side].toUpperCase() : B[side]) || '').trim();
      // letter bookends print lying flat, so a decoration in another colour needs an AMS
      const textCol = B.textColor || B.color, decoCol = (B.shape === 'letter' && noAMS(B) ? B.color : B.deco.color) || textCol;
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
        if (decoCol !== B.color && B.deco.color && !isEmpty(d)) { decoSolid = d.extrude(B.thick).transform(SIDE); }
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
      const left = side === 'left';
      const toShow = s => (left ? s.translate([-S, 0, 0]) : s.transform(Rz(180)).translate([S, 0, 0]));
      const unturn = m => (left ? m : mul(m, Rz(180)));
      const front = [{ label: 'Text', color: textCol, solid: text }, { label: 'Decoration', color: decoCol, solid: decoSolid }];
      // without an AMS, the text on a panel prints flat on its own plate and is glued on
      const glued = !flat && noAMS(B) ? glueOn({ label: 'Bookend', color: B.color, solid: body }, front, halfSpace(0, -B.thick), Ry(90), 'bookend-' + side, [left ? -25 : 25, 0, 0], { depth: Math.min(B.pocket ?? 3, B.thick - 1.2), tol: B.tol ?? 0.15 }) : null;
      if (glued) {
        glued[0].label = `${left ? 'Left' : 'Right'} bookend`; glued[0].explode = [left ? -30 : 30, 0, 0];
        for (const g of glued) { g.parts = g.parts.map(p => ({ ...p, solid: toShow(p.solid) })); g.R = unturn(g.R); if (g.glued) g.label = `${left ? 'Left' : 'Right'}: ${g.label}`; }
        pieces.push(...glued);
        continue;
      }
      const parts = colourParts([{ label: 'Bookend', color: B.color, solid: body }, ...front]);
      const lay = flat ? Ry(-90) : I4; // letter bookends print lying flat; panels print standing on the foot
      pieces.push({ id: 'bookend-' + side, label: `${left ? 'Left' : 'Right'} bookend`, parts: parts.map(p => ({ ...p, solid: toShow(p.solid) })), R: left ? lay : mul(lay, Rz(180)), explode: [left ? -30 : 30, 0, 0] });
    }
    return pieces;
  }

  // ---------------------------------------------------------------- keychains
  // ---- articulated (flexi) name: one tile per letter, joined by print-in-place hinges that bend sideways.
  // Each hinge is a pin on the left tile with a bead in its middle, inside a ring on the right tile whose
  // lips are narrower than the bead, so the two can turn but not come apart. Every slope is 45 degrees and
  // the arm over the ring is a short bridge, so it all prints in one go with no supports.
  function flexiKey(K, n, i, y0) {
    const chars = [...n.replace(/\s+/g, '')].slice(0, 14);
    if (!chars.length) return null;
    const c = 0.35, rp = 1.5, rb = 2.2, ro = rb + c + 1.3, armT = 1.0;
    const lip = 0.8, slope = rb - rp, flat = 0.8;
    const Hr = lip + slope + flat + slope + lip, H = Math.max(Hr + c + armT, onLayer(K.thick + 1)), tileH = H;
    const pinProf = CS.nonZero([[[0, 0], [rp, 0], [rp, lip], [rb, lip + slope], [rb, lip + slope + flat], [rp, lip + 2 * slope + flat], [rp, H], [0, H]]]);
    const pin = MF.revolve(pinProf, 48);
    const ringProf = CS.square([ro, Hr]).subtract(pinProf.offset(c, 'Round'));
    const ring = MF.revolve(ringProf, 48);
    const letters = chars.map(ch => { const t = txtCap(K.font, ch, K.textH, 0, K.bold); const b = t.bounds(); return t.translate([-(b.min[0] + b.max[0]) / 2, 0]); });
    const th = Math.max(...letters.map(t => t.bounds().max[1])), tb0 = Math.min(...letters.map(t => t.bounds().min[1]));
    const tileHt = th - tb0 + 2 * K.border + 2, cyT = (th + tb0) / 2;
    const parts = [], tops = [];
    let x = 0, prevRight = null;
    const bodyCol = K.color, textCol = K.textColor || K.color;
    letters.forEach((t, k) => {
      const lb = t.bounds(), w = Math.max(lb.max[0] - lb.min[0] + 2 * K.border + 1, tileHt * 0.62);
      // the tile starts right where the previous joint's ring sits
      const left = k === 0 ? 0 : prevRight + 2 * ro + 1.0;
      let tile = roundRect(w, tileHt, Math.min(3, tileHt * 0.2)).translate([left + w / 2, cyT]);
      const solids = [];
      if (k > 0) {
        const px = prevRight + ro + 0.5; // the joint between the previous tile and this one
        // this tile carries the ring, the previous one the pin and its arm
        tile = tile.add(CS.hull([CS.circle(ro, 48).translate([px, cyT]), CS.square([0.1, ro * 2], true).translate([left + 0.5, cyT])]));
        tile = tile.subtract(CS.circle(rb + c, 48).translate([px, cyT]));
        solids.push({ k: k - 1, solid: pin.translate([px, cyT, 0]) });
        solids.push({ k: k - 1, solid: CS.hull([CS.circle(rp, 32).translate([px, cyT]), CS.square([0.1, rp * 2], true).translate([prevRight - 0.6, cyT])]).extrude(armT).translate([0, 0, H - armT]) });
        solids.push({ k, solid: ring.translate([px, cyT, 0]) });
      }
      parts[k] = { tile, extra: [] };
      solids.forEach(s2 => { if (!parts[s2.k]) parts[s2.k] = { tile: null, extra: [] }; parts[s2.k].extra.push(s2.solid); });
      tops.push(t.translate([left + w / 2, 0]));
      prevRight = left + w;
    });
    // the key ring on the first tile
    const rt = K.ringD / 2 + 2.6, rcx = -rt + 2, tab = CS.hull([CS.circle(rt, 40).translate([rcx, cyT]), CS.circle(rt, 40).translate([rcx + rt + 4, cyT])]);
    parts[0].tile = parts[0].tile.add(tab).subtract(CS.circle(K.ringD / 2, 32).translate([rcx, cyT]));
    // tiles: their own height except where the ring of the next joint and the arm need room
    const bodies = parts.map((p, k) => {
      let sol = p.tile.extrude(tileH);
      // clear the space round the next joint's ring (owned by the next tile) and the pin's arm
      const nxt = parts[k + 1];
      if (nxt) {
        const px = (p.tile.bounds().max[0]) + ro + 0.5;
        sol = sol.subtract(CS.circle(ro + c, 48).translate([px, cyT]).extrude(H + 1).translate([0, 0, -0.5]));
      }
      if (k > 0) { // the previous tile's arm crosses over this tile's ring: keep clear above the ring
        const px = parts[k - 1].tile.bounds().max[0] + ro + 0.5;
        // a fan the arm can swing through, so the name bends up to about 40 degrees each way
        const L = ro + 1.5, fan = CS.hull([CS.circle(rp + c, 32).translate([px, cyT]), ...[-42, -21, 0, 21, 42].map(a => CS.circle(rp + c, 24).translate([px - L * Math.cos(a * Math.PI / 180), cyT + L * Math.sin(a * Math.PI / 180)]))]);
        sol = sol.subtract(fan.extrude(armT + c + 0.1).translate([0, 0, H - armT - c]));
        sol = sol.subtract(CS.circle(rb + c, 48).translate([px, cyT]).extrude(H + 1).translate([0, 0, -0.5])); // the pin's hole
      }
      return MF.union([sol, ...p.extra]);
    });
    const tz = tileH, two = textCol.toLowerCase() !== bodyCol.toLowerCase();
    const allTop = CS.union(tops);
    const pcs = [];
    bodies.forEach((b, k) => pcs.push({ label: k ? 'Letter ' + chars[k] : 'Letter ' + chars[0] + ' with ring', color: bodyCol, solid: b }));
    const nameSolid = allTop.extrude(K.raise + 0.2).translate([0, 0, tz - 0.2]);
    let parts2 = colourParts([...pcs, { label: 'Name', color: textCol, solid: nameSolid }]);
    const bb = MF.union(parts2.map(p => p.solid)).boundingBox();
    parts2 = parts2.map(p => ({ ...p, solid: p.solid.translate([0, y0 - bb.max[1], 0]) }));
    const pc = { id: 'key' + i, label: `Flexi keychain ${n}`, parts: parts2, R: I4, explode: [0, 0, 0], bottom: y0 - (bb.max[1] - bb.min[1]) };
    if (noAMS(K) && two) pc.layers = [{ z: 0, color: bodyCol.toLowerCase() }, { z: tz, color: textCol.toLowerCase() }];
    return pc;
  }

  function keychain(K, W) {
    const list = K.names.split(/[\n,]+/).map(s => s.trim()).filter(Boolean).slice(0, 40);
    if (!list.length) list.push('Name');
    const names = [];
    for (const n of list) for (let c = 0; c < Math.max(1, K.copies); c++) names.push(n);
    if (names.length > 60) names.length = 60;
    const pieces = [], textOnly = K.style === 'text';
    const textCol = K.textColor || K.color, decoCol = noAMS(K) ? textCol : K.deco.color || textCol;
    // without an AMS each colour is its own band of layers, so heights are kept on whole layers
    const thick = noAMS(K) ? onLayer(K.thick) : K.thick;
    let y = 0, broken = false;
    const midCol = K.midColor || K.color;
    names.forEach((n, i) => {
      if (K.style === 'flexi') { const pc = flexiKey(K, n, i, y); if (pc) { pieces.push(pc); y = pc.bottom - 8; delete pc.bottom; } return; }
      // "Olivia / James": two names stacked on one tag
      const lines = n.split('/').map(s => s.trim()).filter(Boolean).slice(0, 2);
      let t = lines.length > 1 ? (() => {
        const a = txtCap(K.font, lines[0], K.textH, K.spacing, K.bold), b2 = txtCap(K.font, lines[1], K.textH, K.spacing, K.bold);
        const ab = a.bounds(), bb = b2.bounds(), gap = K.textH * 0.12;
        return CS.union([a.translate([-(ab.min[0] + ab.max[0]) / 2, -ab.min[1] + gap / 2]), b2.translate([-(bb.min[0] + bb.max[0]) / 2 + K.textH * 0.4, -bb.max[1] - gap / 2])]);
      })() : txtCap(K.font, n, K.textH, K.spacing, K.bold);
      const d = decoBeside(t, K.deco, K.textH, false);
      // a two-colour motif on the first letter (a Santa hat): its main colour joins the backing, the trim stands up
      const twoTone = K.deco.where === 'hat' && (MOTIFS[K.deco.type]?.roles || []).includes('accent');
      const dAcc0 = twoTone ? decoBeside(t, K.deco, K.textH, false, false, 'accent') || EMPTY() : EMPTY();
      let d2, dAcc; [t, d2, dAcc] = centre(t, d, dAcc0);
      const hatMain = twoTone && !isEmpty(d2) ? d2.subtract(dAcc || EMPTY()) : null;
      const dd = twoTone ? (noAMS(K) ? dAcc : d2) : d2; let top = CS.union([t, d2].filter(c => !isEmpty(c)));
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
        let L = txtCap(K.font, [...n][0].toUpperCase(), K.textH * (K.initScale || 3.2), 0, K.bold + 0.4); const lb = L.bounds();
        L = L.translate([cx0 - (lb.min[0] + lb.max[0]) / 2, cy0 - (lb.min[1] + lb.max[1]) / 2]);
        base = CS.union([fillHoles(L), fillHoles(top.offset(K.border, 'Round'))]);
      } else if (textOnly) base = top.offset(0.4, 'Round');
      else base = fillHoles(top.offset(K.border, 'Round'));
      if (textOnly && base.decompose().length > 1) broken = true;
      // the ring tab
      const b = base.bounds(), rt = K.ringD / 2 + 2.6;
      let cx, cy, tab;
      if (K.ring === 'topc') { // a ring in the middle of the top edge
        cx = (b.min[0] + b.max[0]) / 2; cy = b.max[1] + rt - 3;
        tab = CS.hull([CS.circle(rt, 40).translate([cx, cy]), CS.circle(rt, 40).translate([cx, cy - rt - 4])]);
      } else if (K.ring === 'top') {
        cx = b.min[0] + rt + 3; cy = b.max[1] + rt - 3;
        tab = CS.hull([CS.circle(rt, 40).translate([cx, cy]), CS.circle(rt, 40).translate([cx, cy - rt - 4])]);
      } else {
        cx = b.min[0] - rt + 3; cy = (b.min[1] + b.max[1]) / 2;
        tab = CS.hull([CS.circle(rt, 40).translate([cx, cy]), CS.circle(rt, 40).translate([cx + rt + 5, cy])]);
      }
      let plate = base.add(tab).subtract(CS.circle(K.ringD / 2, 32).translate([cx, cy]));
      // a charm: a small hole at the far end, and the charm itself (an open frame with its own little hole) to hang there on a jump ring
      const charmT = !K.charm || K.charm === 'none' ? null : K.charm === 'mix' ? CHARMS[i % CHARMS.length] : MOTIFS[K.charm] ? K.charm : null;
      let charmPc = null;
      if (charmT) {
        const hd = Math.max(1.8, K.charmHole || 2.6), r2 = hd / 2 + 1.8, b0 = plate.bounds();
        const ex = b0.max[0] + r2 - 2.5, ey = (b.min[1] + b.max[1]) / 2;
        plate = plate.add(CS.hull([CS.circle(r2, 32).translate([ex, ey]), CS.circle(r2, 32).translate([ex - r2 - 3, ey])])).subtract(CS.circle(hd / 2, 24).translate([ex, ey]));
        const cs = Math.max(10, K.charmSize || 20);
        let ch = motifMm(charmT, cs, 1.6); const cb = ch.bounds();
        ch = ch.translate([-(cb.min[0] + cb.max[0]) / 2, -(cb.min[1] + cb.max[1]) / 2]);
        const top = ch.bounds().max[1];
        const loop = CS.circle(r2, 32).translate([0, top + r2 - 1.6]);
        ch = ch.add(CS.hull([loop, CS.circle(r2 * 0.9, 32).translate([0, top - 1])])).subtract(CS.circle(hd / 2, 24).translate([0, top + r2 - 1.6]));
        const lb = ch.bounds(), chx = ex + r2 + 4 + (lb.max[0] - lb.min[0]) / 2, chy = ey - (lb.max[1] - lb.min[1]) * 0.15;
        const ccol = K.charmColor || textCol;
        charmPc = { id: 'charm' + i, label: `${MOTIFS[charmT].label} for ${n}`, parts: [{ label: 'Charm', color: ccol, solid: ch.translate([chx, chy]).extrude(Math.max(2, Math.min(thick + 0.8, 4))) }], R: I4, explode: [6, 0, 0] };
      }
      const midH = mid ? (noAMS(K) ? onLayer(Math.max(0.8, K.raise * 0.8)) : Math.max(0.8, K.raise * 0.8)) : 0;
      const tz = textOnly ? 0 : thick + midH;
      let body = plate.extrude(textOnly ? thick + K.raise : thick);
      const raise = cs => {
        if (isEmpty(cs) || textOnly) return null;
        if (!K.puffy) return cs.extrude(K.raise + 0.2).translate([0, 0, tz - 0.2]);
        // puffy letters: rounded like a balloon, in thin steps (each one smaller than the one below, so no supports)
        const h = Math.max(K.raise, 1.6), r = Math.min(h * 0.8, K.textH * 0.09, 1.6), n = 6, parts = [cs.extrude(h - r + 0.2).translate([0, 0, tz - 0.2])];
        for (let q = 1; q <= n; q++) { const th = q / n * Math.PI / 2, c = cs.offset(-r * (1 - Math.cos(th)), 'Round'); if (!isEmpty(c)) parts.push(c.extrude(h - r + r * Math.sin(th) + 0.2).translate([0, 0, tz - 0.2])); }
        return MF.union(parts);
      };
      const parts = colourParts([
        { label: 'Keychain', color: K.color, solid: body },
        { label: 'Layer', color: midCol, solid: mid ? mid.extrude(midH + 0.2).translate([0, 0, thick - 0.2]) : null },
        { label: 'Frame', color: textCol, solid: frame ? frame.extrude(K.raise + 0.2).translate([0, 0, thick - 0.2]) : null },
        { label: 'Name', color: textCol, solid: raise(t) },
        { label: twoTone ? 'Trim' : 'Decoration', color: twoTone ? textCol : decoCol, solid: raise(twoTone ? dAcc : dd) },
        { label: 'Hat', color: K.deco.color && !noAMS(K) ? K.deco.color : K.color, solid: twoTone && !noAMS(K) && hatMain ? raise(hatMain) : null },
      ]).map(p => ({ ...p, solid: p.solid.translate([0, y - b.max[1], 0]) }));
      const dy = y - b.max[1];
      if (charmPc) charmPc.parts = charmPc.parts.map(p => ({ ...p, solid: p.solid.translate([0, dy, 0]) }));
      const cbn = charmPc ? charmPc.parts[0].solid.boundingBox() : null;
      y = Math.min(y - (b.max[1] - b.min[1]) - 8, cbn ? cbn.min[1] - 6 : Infinity);
      const pc = { id: 'key' + i, label: `Keychain ${n}`, parts, R: I4, explode: [0, 0, 0] };
      if (noAMS(K) && parts.length > 1) { // the printer pauses where each new colour starts
        const bands = [{ z: 0, color: K.color }, mid ? { z: thick, color: midCol } : null, { z: thick + midH, color: textCol }].filter(Boolean).map(b => ({ ...b, color: b.color.toLowerCase() }));
        pc.layers = bands.filter((b, j) => !j || b.color !== bands[j - 1].color);
      }
      pieces.push(pc);
      if (charmPc) pieces.push(charmPc);
    });
    if (broken) warnFix(W, 'Some letters do not touch each other, so they would fall apart without a backing.', { label: 'Add an outline', set: { 'keychain.style': 'outline' } });
    return pieces;
  }

  // ---------------------------------------------------------------- cake topper + event set
  // One style for the whole set: a cake topper, place cards and table numbers share the font, backing and
  // colours. Everything prints flat with no supports. Cards and numbers slide into little stands
  // (printed upright, the slot open at the top), so they stand on the table.
  function party(E, W) {
    const pieces = [];
    const tcol = E.textColor || E.color, scol = E.standColor || E.color;
    const thick = noAMS(E) ? onLayer(E.thick) : E.thick, raise = Math.max(0.6, E.raise);
    const closing = (cs, r) => cs.offset(r, 'Round').offset(-r, 'Round');
    const bounds = cs => { const b = cs.bounds(); return { ...b, w: b.max[0] - b.min[0], h: b.max[1] - b.min[1], cx: (b.min[0] + b.max[0]) / 2, cy: (b.min[1] + b.max[1]) / 2 }; };
    // the backing behind the text, in the set's style
    function backing(top, h) {
      const b = bounds(top), bd = E.border;
      if (E.style === 'tag') return roundRect(b.w + 2 * (bd + 4), b.h + 2 * (bd + 3), Math.min(b.w, b.h) * 0.3 + 4).translate([b.cx, b.cy]);
      if (E.style === 'arch') {
        const w = b.w + 2 * (bd + 5), hh = b.h + 2 * (bd + 3) + w * 0.18, r = w / 2;
        const body = CS.square([w, Math.max(1, hh - r)]).translate([-w / 2, 0]).add(CS.circle(r, 96).translate([0, hh - r]));
        return body.translate([b.cx, b.min[1] - bd - 3]);
      }
      if (E.style === 'bubble') return fillHoles(closing(top.offset(bd + 1.5, 'Round'), h * 0.35));
      return fillHoles(closing(top.offset(bd, 'Round'), 1.5)); // follows the letters
    }
    // text block: an optional small line above a main line, both centred
    function block(small, main, mainH, smallFont) {
      const m = txtCap(E.font, main, mainH, E.spacing, 0);
      const s = small && small.trim() ? txtCap(smallFont || E.font2 || E.font, small, mainH * E.smallRatio, 0, 0) : EMPTY();
      if (isEmpty(s)) return m;
      if (isEmpty(m)) return s;
      const mb = m.bounds(), sb = s.bounds();
      return CS.union([m, s.translate([0, mb.max[1] + mainH * 0.04 - sb.min[1]])]);
    }
    // a flat piece: backing + raised text; with a second colour the text is its own band of layers.
    // Fit-together: text in another colour prints as its own flat piece with a key under it that presses
    // into a pocket in the backing (the pocket is the text's outline, tol wider).
    const fitMode = E.printMode === 'fit';
    function flatPiece(id, label, text, base) {
      if (fitMode && !isEmpty(text) && tcol.toLowerCase() !== E.color.toLowerCase()) {
        const dp = Math.max(0, Math.min(E.pocket, thick - 0.8)), tol = Math.max(0.05, E.pocketTol);
        let body = base.extrude(thick);
        if (dp > 0.2) body = body.subtract(text.offset(tol, 'Round').extrude(dp + 0.2).translate([0, 0, thick - dp]));
        const key = text.extrude(dp + raise).translate([0, 0, thick - dp]);
        const b = { id, label, parts: [{ label, color: E.color, solid: body }], R: I4, explode: [0, 0, 0] };
        const t = { id: id + '-text', label: `${label} text (${dp > 0.2 ? 'press in' : 'glue on'})`, parts: [{ label: 'Text', color: tcol, solid: key }], R: I4, explode: [0, 0, 12], glued: true, pressIn: dp > 0.2, follows: b };
        return [b, t];
      }
      const body = base.extrude(thick);
      const parts = colourParts([
        { label, color: E.color, solid: body },
        { label: 'Text', color: tcol, solid: isEmpty(text) ? null : text.extrude(raise + 0.2).translate([0, 0, thick - 0.2]) },
      ]);
      const pc = { id, label, parts, R: I4, explode: [0, 0, 0] };
      if (noAMS(E) && parts.length > 1) pc.layers = [{ z: 0, color: E.color.toLowerCase() }, { z: thick, color: tcol.toLowerCase() }];
      return pc;
    }
    // a tongue under a card or number that slides into its stand
    const TONGUE = 7;
    function withTongue(base, minW, maxW) {
      const b = bounds(base), w = Math.min(Math.max(minW, b.w * 0.5), maxW, b.w);
      return { cs: base.add(CS.square([w, TONGUE + 1.5]).translate([b.cx - w / 2, b.min[1] - TONGUE])), w };
    }
    function stand(id, label, tongueW, big) {
      const tol = Math.max(0.1, E.tol), h = big ? 16 : 11, d = big ? 26 : 18, w = tongueW + 2 * (big ? 7 : 5);
      const slot = CS.square([tongueW + 2 * tol, thick + 2 * tol], true);
      let s = roundRect(w, d, Math.min(6, d / 2 - 0.5)).extrude(h);
      s = s.subtract(slot.extrude(TONGUE + 0.6).translate([0, 0, h - TONGUE - 0.6]));
      return { id, label, parts: [{ label: 'Stand', color: scol, solid: s }], R: I4, explode: [0, 0, 0] };
    }
    const bold = cs => (E.bold ? cs.offset(E.bold, 'Round') : cs);
    // Lines that do not touch (a small line above the main one) are joined to the biggest part by two
    // short bars, so the piece comes off the bed in one.
    const atX = (cs, x, w) => { const s = cs.intersect(CS.square([w, 4000]).translate([x - w / 2, -2000])); return isEmpty(s) ? null : s.bounds(); };
    function joinUp(base) {
      const parts = base.decompose().sort((a, b) => b.area() - a.area());
      if (parts.length < 2) return base;
      let main = parts[0];
      const bars = [];
      for (const isl of parts.slice(1)) {
        if (isl.area() < 4) continue;
        const ib = bounds(isl), mb = bounds(main), above = ib.cy > mb.cy, bw = Math.max(3.5, E.border * 1.6);
        if (ib.max[0] < mb.min[0] + 2 || ib.min[0] > mb.max[0] - 2) { // beside the main part: one bar to its nearest point
          const p = [ib.cx, ib.cy];
          let q = null, dq = Infinity;
          for (const poly of main.toPolygons()) for (const v of poly) { const dd = (v[0] - p[0]) ** 2 + (v[1] - p[1]) ** 2; if (dd < dq) { dq = dd; q = v; } }
          if (q) bars.push(CS.hull([CS.circle(bw / 2, 24).translate(p), CS.circle(bw / 2, 24).translate([q[0] + (p[0] < q[0] ? 1.5 : -1.5), q[1]])]));
          main = main.add(isl);
          continue;
        }
        for (const f of ib.w > 30 ? [0.3, 0.7] : [0.5]) {
          const x = ib.min[0] + ib.w * f, a = atX(isl, x, bw), m = atX(main, x, bw);
          if (!a) continue;
          const y0 = above ? (m ? m.max[1] : mb.max[1]) - 1 : a.max[1] - 1, y1 = above ? a.min[1] + 1 : (m ? m.min[1] : mb.min[1]) + 1;
          if (y1 > y0) bars.push(CS.square([bw, y1 - y0]).translate([x - bw / 2, y0]));
        }
        main = main.add(isl);
      }
      return bars.length ? base.add(CS.union(bars)) : base;
    }

    // ---- cake topper
    if (E.topper) {
      let g = block(E.topSmall, E.topMain || 'Name', 30);
      if (!isEmpty(g)) {
        const gb = bounds(g), target = Math.max(30, E.topW - 2 * (E.border + 2));
        g = bold(g.scale(target / gb.w).translate([0, 0]));
        let d = decoBeside(g, E.deco, Math.min(bounds(g).h * 0.6, 40), false, true);
        [g, d] = centre(g, d);
        let top = CS.union([g, d].filter(c => !isEmpty(c)));
        const k = target / bounds(top).w; // the width setting covers the decoration too
        if (k < 0.999) { g = g.scale(k); d = isEmpty(d) ? d : d.scale(k); top = top.scale(k); }
        let base = joinUp(backing(top, bounds(g).h));
        // prongs: start under the lowest part of the topper at each spot, so they join it
        const bb = bounds(base), n = Math.max(1, Math.min(3, E.prongs | 0)), pw = 6, L = Math.max(20, E.prongLen);
        const xs = n === 1 ? [bb.cx] : n === 2 ? [bb.min[0] + bb.w * 0.28, bb.max[0] - bb.w * 0.28] : [bb.min[0] + bb.w * 0.2, bb.cx, bb.max[0] - bb.w * 0.2];
        const prongs = [];
        for (const x of xs) {
          const strip = base.intersect(CS.square([pw, 4000]).translate([x - pw / 2, -2000]));
          const y0 = isEmpty(strip) ? bb.min[1] : strip.bounds().min[1];
          const stem = CS.square([pw, L + 6]).translate([x - pw / 2, y0 - L]);
          const tip = CS.hull([CS.square([pw, 1]).translate([x - pw / 2, y0 - L]), CS.circle(0.8, 16).translate([x, y0 - L - pw * 1.4])]);
          prongs.push(stem, tip);
        }
        base = base.add(CS.union(prongs));
        pieces.push(...[flatPiece('topper', 'Cake topper', top, base)].flat());
      }
    }

    // ---- place cards
    const names = E.cards ? E.names.split(/[\n,]+/).map(s => s.trim()).filter(Boolean).slice(0, 60) : [];
    names.forEach((nm, i) => {
      let t = bold(txtCap(E.font, nm, E.cardH, E.spacing, 0));
      if (isEmpty(t)) return;
      let d = decoBeside(t, E.deco, E.cardH, false);
      [t, d] = centre(t, d);
      const top = CS.union([t, d].filter(c => !isEmpty(c)));
      const tg = withTongue(joinUp(backing(top, bounds(t).h)), 22, 60);
      pieces.push(...[flatPiece('card' + i, `Place card ${nm}`, top, tg.cs)].flat());
      if (E.stands) pieces.push(stand('cardstand' + i, `Stand for ${nm}`, tg.w, false));
    });

    // ---- table numbers
    if (E.tables) {
      const from = Math.max(0, Math.min(E.tableFrom | 0, 99)), to = Math.max(from, Math.min(E.tableTo | 0, from + 39));
      for (let n = from; n <= to; n++) {
        const t = bold(block(E.tableLabel, String(n), E.tableH));
        if (isEmpty(t)) continue;
        const tg = withTongue(joinUp(backing(t, bounds(t).h)), 30, 80);
        pieces.push(...[flatPiece('table' + n, `Table ${n}`, t, tg.cs)].flat());
        if (E.stands) pieces.push(stand('tablestand' + n, `Stand for table ${n}`, tg.w, true));
      }
    }
    if (!pieces.length) warnFix(W, 'Nothing to make yet: switch on the cake topper, place cards or table numbers.', { label: 'Make a cake topper', set: { 'party.topper': true } });

    // lay the set out flat in rows for the preview
    let x = 0, y = 0, rowH = 0;
    const ROW = 340;
    for (const pc of pieces) {
      if (pc.follows) { const o = pc.follows.offset; pc.parts = pc.parts.map(p => ({ ...p, solid: p.solid.translate(o) })); delete pc.follows; continue; } // text sits in its backing
      const all = pc.parts.length > 1 ? MF.union(pc.parts.map(p => p.solid)) : pc.parts[0].solid, b = all.boundingBox();
      pc.offset = [x - b.min[0], y - b.max[1], 0];
      const w = b.max[0] - b.min[0], h = b.max[1] - b.min[1];
      if (x > 0 && x + w > ROW) { x = 0; y -= rowH + 10; rowH = 0; }
      pc.parts = pc.parts.map(p => ({ ...p, solid: p.solid.translate([x - b.min[0], y - b.max[1], 0]) }));
      x += w + 10; rowH = Math.max(rowH, h);
    }
    return pieces;
  }

  // ---------------------------------------------------------------- fridge magnets
  // A flat magnet with raised text, a monogram or an icon. The magnet hides inside (the printer pauses
  // just before the layer that covers it, you drop the magnets in and press Resume), sits in a pocket on
  // the back, or the back stays flat for magnet tape. Prints face up, no supports.
  // An uploaded logo, traced in the browser: pixel outlines (y down), even-odd, so holes stay holes.
  function logoCS(L) {
    if (!L || !L.polys || !L.polys.length) return null;
    const polys = L.polys.map(f => { const o = []; for (let i = 0; i + 1 < f.length; i += 2) o.push([f[i], -f[i + 1]]); return o; }).filter(p => p.length > 2);
    const cs = CS.evenOdd(polys);
    return isEmpty(cs) ? null : cs;
  }
  // Fridge magnets, pet tags, plant labels, gift tags and house or shop numbers share one builder: a flat
  // plaque with raised text, a monogram, an icon or a logo, and a way to hang or fix it (a magnet, a ring
  // hole, a stake, screw holes or keyhole slots). The new products take a list of names, one plaque each.
  const PLAQUE_WORD = { magnet: 'Magnet', pettag: 'Pet tag', plant: 'Plant label', gift: 'Gift tag', number: 'Number plaque', keepsake: 'Keepsake' };
  // Braille (uncontracted): dots 1-2-3 down the left of a cell, 4-5-6 down the right
  const BRAILLE = { a: [1], b: [1, 2], c: [1, 4], d: [1, 4, 5], e: [1, 5], f: [1, 2, 4], g: [1, 2, 4, 5], h: [1, 2, 5], i: [2, 4], j: [2, 4, 5], k: [1, 3], l: [1, 2, 3], m: [1, 3, 4], n: [1, 3, 4, 5], o: [1, 3, 5], p: [1, 2, 3, 4], q: [1, 2, 3, 4, 5], r: [1, 2, 3, 5], s: [2, 3, 4], t: [2, 3, 4, 5], u: [1, 3, 6], v: [1, 2, 3, 6], w: [2, 4, 5, 6], x: [1, 3, 4, 6], y: [1, 3, 4, 5, 6], z: [1, 3, 5, 6], '.': [2, 5, 6], ',': [2], '-': [3, 6], "'": [3], '!': [2, 3, 5], '?': [2, 3, 6], ':': [2, 5], ';': [2, 3], '/': [3, 4], '&': [1, 2, 3, 4, 6] };
  const DIGIT = '1234567890';
  // dot centres (mm) of a line of braille, top-left cell at (0, 0); standard sign spacing
  function brailleDots(str, caps) {
    const cells = []; let num = false;
    for (const ch of String(str || '')) {
      if (ch === ' ' || ch === '\n') { cells.push([]); num = false; continue; }
      const di = DIGIT.indexOf(ch);
      if (di >= 0) { if (!num) cells.push([3, 4, 5, 6]); num = true; cells.push(BRAILLE['abcdefghij'[di]]); continue; }
      const lo = ch.toLowerCase();
      if (!BRAILLE[lo]) continue;
      if (num && 'abcdefghij'.includes(lo)) cells.push([5, 6]); // letter sign: this is a letter, not a digit
      num = false;
      if (caps && ch !== lo) cells.push([6]);
      cells.push(BRAILLE[lo]);
    }
    const dots = [];
    cells.forEach((c, i) => { for (const d of c) dots.push([i * 6.2 + (d > 3 ? 2.5 : 0), -((d - 1) % 3) * 2.5]); });
    return { dots, w: cells.length ? (cells.length - 1) * 6.2 + 2.5 : 0 };
  }
  // the keepsake's pocket, round coins first; the size is the object's, the pocket a little bigger
  const COINS = { us1c: [19.05, 1.52], us5c: [21.21, 1.95], us10c: [17.91, 1.35], us25c: [24.26, 1.75], us50c: [30.61, 2.15], uk1p: [20.3, 1.65], uk2p: [25.9, 2.03], gbp1: [23.43, 2.8], eu1c: [16.25, 1.67], eu1: [23.25, 2.33], eu2: [25.75, 2.2], tooth: [10, 6] };
  function keepPocket(G) {
    const tol = Math.max(0.1, G.tTol ?? 0.3), k = G.treasure || 'us1c';
    let cs, t;
    if (COINS[k]) { cs = CS.circle(COINS[k][0] / 2 + tol, 96); t = COINS[k][1]; }
    else if (k === 'rect') { cs = roundRect(Math.max(4, G.tW || 30) + 2 * tol, Math.max(4, G.tH || 20) + 2 * tol, 1.5); t = G.tT || 1.5; }
    else if (k === 'heart') { let h = motifCS('heart'); const hb = bnd(h); h = h.translate([-hb.cx, -hb.cy]).scale(Math.max(6, G.tW || 26) / hb.w); cs = h.offset(tol, 'Round'); t = G.tT || 1.5; }
    else { cs = CS.circle(Math.max(3, G.tD || 20) / 2 + tol, 96); t = G.tT || 2; }
    return { cs, t: Math.max(0.4, t) };
  }
  const closing = (cs, r) => cs.offset(r, 'Round').offset(-r, 'Round');
  const bnd = cs => { const b = cs.bounds(); return { ...b, w: b.max[0] - b.min[0], h: b.max[1] - b.min[1], cx: (b.min[0] + b.max[0]) / 2, cy: (b.min[1] + b.max[1]) / 2 }; };
  // ---------------------------------------------------------------- rain cloud planter
  // A pot in a base tray; a flat stand slots into the tray behind the pot and carries a cloud-shaped
  // water box above it. Water poured into the cloud drips through small holes in its floor onto the plant.
  // Every piece prints without supports: the stand lies flat, the cloud stands on its flat bottom.
  const CLOUD_LOBES = [[-0.33, 0.12, 0.17], [-0.13, 0.27, 0.24], [0.13, 0.31, 0.26], [0.34, 0.12, 0.165], [0.33, 0.25, 0.1]];
  // other cloud shapes: [x, y, r] lobes on a flat base (base half-width, base height)
  const CLOUD_STYLES = {
    classic: { lobes: CLOUD_LOBES, bw: 0.3, bh: 0.14 },
    puffy: { lobes: [[-0.36, 0.1, 0.13], [-0.22, 0.2, 0.16], [-0.04, 0.26, 0.18], [0.15, 0.25, 0.17], [0.31, 0.17, 0.14], [0.4, 0.09, 0.1], [0.06, 0.1, 0.16]], bw: 0.36, bh: 0.12 },
    long: { lobes: [[-0.42, 0.07, 0.1], [-0.24, 0.13, 0.15], [0.0, 0.17, 0.18], [0.24, 0.13, 0.15], [0.43, 0.07, 0.1]], bw: 0.44, bh: 0.1 },
    round: { lobes: [[0, 0.3, 0.3], [-0.3, 0.1, 0.13], [0.3, 0.1, 0.13]], bw: 0.3, bh: 0.14 },
    sunny: { lobes: [[-0.2, 0.12, 0.15], [-0.02, 0.24, 0.21], [0.2, 0.22, 0.17], [0.36, 0.1, 0.12]], bw: 0.32, bh: 0.12, sun: [-0.2, 0.38, 0.17] },
  };
  function cloudShape(w, style = 'classic') { // the cloud as seen from the front, flat on the bottom, w wide
    const S = CLOUD_STYLES[style] || CLOUD_STYLES.classic;
    const base = CS.square([2 * S.bw, S.bh]).translate([-S.bw, 0]);
    const extra = [];
    if (S.sun) { // a sun peeking out behind the cloud, with short rays pointing up and out
      const [sx, sy, sr] = S.sun;
      extra.push(CS.circle(sr, 96).translate([sx, sy]));
      for (let i = 0; i < 7; i++) { const a = Math.PI * (0.3 + i * 0.12), p = (r, da) => [sx + Math.cos(a + da) * r, sy + Math.sin(a + da) * r];
        extra.push(CS.nonZero([[p(sr * 0.9, -0.13), p(sr * 1.45, 0), p(sr * 0.9, 0.13)]])); }
    }
    let c = CS.union([base, ...S.lobes.map(([x, y, r]) => CS.circle(r, 96).translate([x, y])), ...extra]).intersect(CS.square([2, 2]).translate([-1, 0]));
    const b = bnd(c); return c.translate([-b.cx, 0]).scale(w / b.w);
  }
  function rainHoles(kind, area, d, n, seed, letter, pitch) {
    const b = bnd(area), dot = CS.circle(d / 2, 16), out = [];
    if (isEmpty(area)) return EMPTY();
    if (kind === 'grid' || kind === 'ring') {
      const step = Math.max(d * 3, Math.sqrt(b.w * b.h / Math.max(4, n)));
      for (let y = b.min[1] + step / 2; y < b.max[1]; y += step) for (let x = b.min[0] + step / 2; x < b.max[0]; x += step) {
        if (kind === 'ring') { const r = Math.hypot(x - b.cx, y - b.cy), R = Math.min(b.w, b.h) / 2; if (r < R * 0.45) continue; }
        out.push([x, y]);
      }
    } else if (kind === 'heart' || kind === 'letter') {
      let sh = kind === 'heart' ? CS.union(makeMotif(CS, 'heart').map(l => l.cs)) : txtCap('fredoka-700', (letter || 'A').slice(0, 1).toUpperCase(), 10);
      if (isEmpty(sh)) sh = CS.circle(5, 32);
      const sb = bnd(sh), k = Math.min(b.w, b.h) * 0.8 / Math.max(sb.w, sb.h); sh = sh.translate([-sb.cx, -sb.cy]).scale(k).translate([b.cx, b.cy]);
      const step = pitch || Math.max(d * 2.6, 4.5);
      for (let y = b.min[1]; y < b.max[1]; y += step) for (let x = b.min[0]; x < b.max[0]; x += step) if (!isEmpty(sh.offset(-d * 0.3).intersect(CS.circle(0.2, 6).translate([x, y])))) out.push([x, y]);
    } else { // scattered like rain: random, kept apart
      let sd = ((seed | 0) * 7919 + 13) % 2147483647 || 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const apart = Math.max(d * 3, Math.sqrt(b.w * b.h / Math.max(4, n)) * 0.6);
      for (let t = 0; t < n * 60 && out.length < n; t++) {
        const p = [b.min[0] + rnd() * b.w, b.min[1] + rnd() * b.h];
        if (out.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < apart)) continue;
        out.push(p);
      }
    }
    const inside = area.offset(-d, 'Round');
    const pts = out.filter(p => !isEmpty(inside.intersect(CS.circle(0.2, 6).translate(p))));
    return pts.length ? CS.union(pts.map(p => dot.translate(p))) : EMPTY();
  }
  function standPath(kind, x0, z0, z1, a) { // the stand's centre line, seen from the front: (x, z) points
    const h = z1 - z0, at = (fx, fz) => [x0 + fx * a, z0 + fz * h];
    if (kind === 'bolt') return [at(0, 0), at(0, 0.08), at(1, 0.48), at(-0.35, 0.56), at(0.45, 0.94), at(0, 1)];
    if (kind === 'wave' || kind === 'scurve') {
      const pts = [];
      for (let i = 0; i <= 60; i++) { const t = i / 60, f = kind === 'wave' ? Math.sin(t * Math.PI * 3) * 0.7 : Math.sin(t * Math.PI * 2) * (0.5 - 0.5 * Math.cos(t * Math.PI * 2)); pts.push(at(f, t)); }
      return pts;
    }
    return [at(0, 0), at(0, 1)];
  }
  const strip = (pts, w, join) => CS.union(pts.slice(1).map((p, i) => {
    const q = pts[i], dx = p[0] - q[0], dy = p[1] - q[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
    return CS.nonZero([[[q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny]]]);
  }).concat(join === 'Round' ? pts.map(p => CS.circle(w / 2, 24).translate(p)) : []));

  function rain(Rp, W) {
    const potPcs = pot({ ...Rp, use: 'plant', saucer: false }, W);
    if (!potPcs.length) return [];
    const potSolid = MF.union(potPcs[0].parts.map(p => p.solid));
    const pb = potSolid.boundingBox(), Hpot = pb.max[2];
    const foot = potSolid.slice(0.3).hull(), topR = Math.min(pb.max[0] - pb.min[0], pb.max[1] - pb.min[1]) / 2;
    if (Rp.frame === 'arch') return rainArch(Rp, W, potPcs, pb, Hpot, foot, topR);
    const tol = Math.max(0.1, Rp.standTol ?? 0.25), T = Math.max(6, Rp.standT || 10), Wd = Math.max(8, Rp.standW || 16);
    const trayCol = (Rp.trayColor || Rp.color).toLowerCase(), standCol = (Rp.standColor || Rp.color).toLowerCase(), cloudCol = (Rp.cloudColor || '#ffffff').toLowerCase();
    // ---- the base tray: catches what drains from the pot, and holds the stand behind the pot
    const tw = 2.4, tf = 2.4, trayH = Math.max(8, Rp.trayH || 14), ribH = 1.6;
    const inner = foot.offset(1.5, 'Round'), ib = bnd(inner);
    const sw = Wd + tol, st = T + tol, Yb = Math.max(ib.max[1] + tw + st / 2 + 0.5, pb.max[1] + 2 + st / 2), bossH = Math.max(trayH, 32);
    const bossCS = roundRect(sw + 7, st + 7, 3).translate([0, Yb]);
    const outer = CS.union([inner.offset(tw, 'Round'), bossCS, CS.square([sw + 7, Yb], true).translate([0, Yb / 2])]);
    let tray = outer.extrude(trayH).subtract(inner.extrude(trayH).translate([0, 0, tf]));
    const rib = CS.union([0, 60, 120].map(a => CS.square([ib.w * 2, 2.4], true).rotate(a))).intersect(inner.offset(-2.5)).translate([0, 0]);
    tray = MF.union([tray, rib.extrude(ribH).translate([0, 0, tf]), bossCS.extrude(bossH)]);
    const slot = CS.square([sw, st], true).translate([0, Yb]);
    tray = tray.subtract(slot.extrude(bossH).translate([0, 0, 3]));
    const lift = tf + ribH;
    // ---- the cloud: a box with cloud-shaped front and back, open at the top, holes in its floor
    const CW = Math.max(80, Rp.cloudW || 160), wall = 2.4;
    const sil = cloudShape(CW, Rp.cloudStyle), sb = bnd(sil), D = Math.max(40, Rp.cloudD || Math.round(topR * 1.8));
    const zcut = Math.min(sb.h * 0.42, 0.24 * CW); // the side walls stop here: the water line (and no walls leaning in)
    const sil2 = sil.offset(-wall, 'Round');
    const side = sil.subtract(sil2).intersect(CS.square([CW * 2, zcut]).translate([-CW, 0]));
    const ToXZ = m => m.transform(Rx(90)); // (u, v, w) -> (x = u, y = -w, z = v)
    const plate = sil.extrude(wall);
    let cloud = MF.union([ToXZ(plate).translate([0, wall - D / 2, 0]), ToXZ(plate).translate([0, D / 2, 0]), ToXZ(side.extrude(D - 2 * wall)).translate([0, D / 2 - wall, 0])]);
    // the floor's holes, over the pot (the cloud sits centred over the pot)
    const floorIn = CS.square([bnd(sil2.intersect(CS.square([CW * 2, wall + 1]).translate([-CW, 0]))).w || CW * 0.5, D - 2 * wall], true);
    const sleeveY = D / 2 + st / 2 + 1.6;
    const cy = Yb - sleeveY; // cloud centre, so the stand's sleeve on its back lines up with the slot in the tray
    const dripArea = floorIn.intersect(CS.circle(Math.max(10, topR * 0.8 - 4), 64).translate([0, -cy])).subtract(CS.square([sw + 8, 8], true).translate([0, D / 2 - wall - 4]));
    const holes = rainHoles(Rp.holes || 'scatter', dripArea, Math.max(0.8, Rp.holeD || 1.4), Math.max(3, Rp.holeN | 0 || 24), Rp.seed || 1, Rp.holeLetter || (Rp.text || 'A'));
    if (!isEmpty(holes)) cloud = cloud.subtract(holes.extrude(wall + 2).translate([0, 0, -1]));
    // the sleeve on the back: the stand pushes up into it from below
    const sleeveH = Math.min(30, sb.h * 0.7);
    const sleeve = roundRect(sw + 6, st + 3.2, 2).extrude(sleeveH).translate([0, sleeveY, 0]).subtract(CS.square([sw, st], true).extrude(sleeveH - 3).translate([0, sleeveY, -0.01]));
    cloud = cloud.add(sleeve);
    // words on the front of the cloud
    if (String(Rp.cloudText || '').trim()) {
      let t = txt(Rp.cloudFont || Rp.font || 'fredoka-700', String(Rp.cloudText).trim(), 30), tb = bnd(t);
      const k = Math.min(CW * 0.62 / tb.w, sb.h * 0.32 / tb.h); t = t.scale(k); tb = bnd(t);
      t = t.translate([-tb.cx, sb.h * 0.42 - tb.cy]);
      cloud = cloud.add(ToXZ(t.intersect(sil2).extrude(Rp.cloudRaise || 1.4)).translate([0, -D / 2, 0]));
    }
    const vol = Math.round(sil2.intersect(CS.square([CW * 2, zcut - wall]).translate([-CW, wall])).area() * (D - 2 * wall) / 1000);
    // ---- the stand: from the bottom of the tray slot up into the sleeve; its shape shows between pot and cloud
    const gap = Math.max(20, Rp.cloudGap ?? 60), zCloud = lift + Hpot + gap;
    const zBot = 3, zTop = zCloud + sleeveH - 3 - 0.4;
    const z0 = Math.min(Math.max(bossH + 4, lift + Hpot - 10), zCloud - 20), z1 = zCloud - 6;
    const kind = Rp.stand || 'bolt', amp = Math.min(Rp.standAmp ?? 22, CW * 0.35);
    const mid = standPath(kind, 0, z0, z1, amp);
    const path = [[0, zBot], ...mid, [0, zTop]];
    let prof;
    if (kind === 'bolt') { // sharp corners: a hairline outline of the path, grown with mitred joins
      const e = 0.05, side = k => path.map((p, i) => { const q = path[Math.max(0, i - 1)], r = path[Math.min(path.length - 1, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], L = Math.hypot(dx, dy) || 1; return [p[0] - dy / L * e * k, p[1] + dx / L * e * k]; });
      prof = CS.nonZero([[...side(1), ...side(-1).reverse()]]).offset(Wd / 2 - e, 'Miter', 3);
    } else prof = strip(path, Wd, 'Round');
    // the ends square, sized to the slots
    prof = CS.union([prof.intersect(CS.square([CW * 2, zTop - zBot]).translate([-CW, zBot])), CS.square([Wd, 14], true).translate([0, zBot + 7]), CS.square([Wd, 14], true).translate([0, zTop - 7])]);
    const standShow = ToXZ(prof.extrude(T)).translate([0, Yb + T / 2, 0]);
    const pieces = [
      { id: 'pot', label: 'Plant pot', parts: potPcs[0].parts.map(p => ({ ...p, solid: p.solid.translate([0, 0, lift]) })), R: I4, explode: [0, 0, 40], settings: potPcs[0].settings, layers: potPcs[0].layers },
      { id: 'tray', label: 'Base tray', parts: [{ label: 'Tray', color: trayCol, solid: tray }], R: I4, explode: [0, 0, 0] },
      { id: 'stand', label: 'Stand (lies flat)', parts: [{ label: 'Stand', color: standCol, solid: standShow }], R: Rx(-90), explode: [0, 30, 0] },
      { id: 'cloud', label: `Cloud (holds about ${vol} ml)`, parts: [{ label: 'Cloud', color: cloudCol, solid: cloud.translate([0, cy, zCloud]) }], R: I4, explode: [0, 0, 40] },
    ];
    if (vol < 60) warnFix(W, `The cloud only holds about ${vol} ml. A wider or deeper cloud holds more.`, { label: 'Bigger cloud', set: { 'rain.cloudW': Math.min(260, Math.round(CW * 1.2)) } });
    return pieces;
  }
  // The arch version: two posts and a round arch over the pot. A rain dish (or a lamp shade for a puck
  // light) hangs between the posts on two "ears" that join each post to the arch. Every frame piece
  // prints lying flat; posts stand in sockets in the base tray, outside the pot, so any pot shape works.
  function rainArch(Rp, W, potPcs, pb, Hpot, foot, topR) {
    const tol = Math.max(0.1, Rp.standTol ?? 0.25), T = Math.max(6, Rp.standT || 10), Wd = Math.max(8, Rp.standW || 16);
    const trayCol = (Rp.trayColor || Rp.color).toLowerCase(), frameCol = (Rp.standColor || Rp.color).toLowerCase(), topCol = (Rp.cloudColor || '#ffffff').toLowerCase();
    const ToXZ = m => m.transform(Rx(90));
    const inPot = Rp.postsIn === 'pot';
    const halfW = Math.max(-pb.min[0], pb.max[0]), X = halfW + (inPot ? 3 : 5) + Wd / 2; // post centre lines, clear of the pot's widest point
    const sw = Wd + tol, st = T + tol;
    // ---- posts built into the pot: a socket each side, joined to the wall by a fin the full height of the pot
    let potParts = potPcs[0].parts, sockDepth = 0;
    if (inPot) {
      const potSolid = MF.union(potParts.map(p => p.solid)), cavity = potSolid.hull().subtract(potSolid);
      sockDepth = Math.min(45, Hpot - 6);
      const col = CS.union([1, -1].map(sx => roundRect(sw + 6, st + 6, 3).translate([sx * X, 0])));
      let soc = MF.union([col.extrude(Hpot), CS.square([2 * X, st + 6], true).extrude(Hpot).subtract(cavity)]);
      soc = soc.subtract(CS.union([1, -1].map(sx => CS.square([sw, st], true).translate([sx * X, 0]))).extrude(sockDepth + 1).translate([0, 0, Hpot - sockDepth]));
      const bi = Math.max(0, potParts.findIndex(p => /pot/i.test(p.label)));
      potParts = potParts.map((p, i) => i === bi ? { ...p, solid: p.solid.add(soc) } : p);
      foot = MF.union(potParts.map(p => p.solid)).slice(0.3).hull();
    }
    // ---- base tray: the pot sits on ribs; a socket each side holds a post
    const tw = 2.4, tf = 2.4, trayH = Math.max(8, Rp.trayH || 14), ribH = 1.6, sockH = 36;
    const inner = foot.offset(1.5, 'Round'), ib = bnd(inner);
    const boss = sx => roundRect(sw + 7, st + 7, 3).translate([sx * X, 0]);
    const outer = inPot ? inner.offset(tw, 'Round') : CS.union([inner.offset(tw, 'Round'), boss(1), boss(-1), CS.square([2 * X, st + 7], true)]);
    let tray = outer.extrude(trayH).subtract(inner.extrude(trayH).translate([0, 0, tf]));
    const rib = CS.union([0, 60, 120].map(a => CS.square([ib.w * 2, 2.4], true).rotate(a))).intersect(inner.offset(-2.5));
    tray = MF.union([tray, rib.extrude(ribH).translate([0, 0, tf]), ...(inPot ? [] : [boss(1).extrude(sockH), boss(-1).extrude(sockH)])]);
    if (!inPot) for (const sx of [1, -1]) tray = tray.subtract(CS.square([sw, st], true).translate([sx * X, 0]).extrude(sockH).translate([0, 0, 3]));
    const lift = tf + ribH;
    // ---- the top: a rain dish or a lamp shade, with an ear each side that the posts and arch plug into
    const top = Rp.archTop || 'rain', gap = Math.max(30, Rp.archGap ?? 110), zD = lift + Hpot + gap;
    const earH = 24, tenW = Math.max(4, Wd - 5), tenL = 10, rd = X - Wd / 2 - 1.5; // dish radius: its wall meets the ears
    const ear = CS.union([roundRect(Wd + 6, T + 6, 2.5).translate([X, 0]), roundRect(Wd + 6, T + 6, 2.5).translate([-X, 0])]);
    const earHole = CS.union([1, -1].map(sx => CS.square([tenW + tol, T + tol], true).translate([sx * X, 0])));
    const wall = 2.4;
    // the rain dish as seen from above; arms join any shape to the ears
    const shape = Rp.archShape || 'round', dishStyle = shape === 'lock' ? 'lock' : (Rp.dishStyle || 'round');
    const dishOutline = () => {
      if (dishStyle === 'scallop') return CS.union([CS.circle(rd * 0.84, 128), ...Array.from({ length: 12 }, (_, i) => CS.circle(rd * 0.2, 48).translate([Math.cos(i * Math.PI / 6) * rd * 0.8, Math.sin(i * Math.PI / 6) * rd * 0.8]))]);
      if (dishStyle === 'flower') return CS.union([CS.circle(rd * 0.5, 96), ...Array.from({ length: 6 }, (_, i) => CS.circle(rd * 0.42, 96).translate([Math.cos(i * Math.PI / 3) * rd * 0.56, Math.sin(i * Math.PI / 3) * rd * 0.56]))]).offset(-2, 'Round').offset(2, 'Round');
      if (dishStyle === 'hex') return CS.circle(rd, 6).offset(-4, 'Round').offset(4, 'Round');
      if (dishStyle === 'square') return roundRect(rd * 1.7, rd * 1.7, rd * 0.28);
      if (dishStyle === 'heart') { let hm = motifCS('heart'); const hb = bnd(hm); hm = hm.scale(rd * 2 / hb.w); const h2 = bnd(hm); return hm.translate([-h2.cx, -h2.cy]); }
      return CS.circle(rd, 128);
    };
    const armsTo = (shape, h) => CS.union([1, -1].map(sx => CS.square([X, T + 2], true).translate([sx * X / 2, 0]))).subtract(shape.offset(-wall, 'Round')).extrude(h);
    const dish = () => {
      const dishH = earH;
      let keySolid = null;
      if (dishStyle === 'cloud' || dishStyle === 'lock') { // a box seen from the front (a cloud, or a padlock's body), open at the top
        const lock = dishStyle === 'lock', CW = lock ? rd * 1.84 : rd * 2, lh = CW * 0.78, lr = CW * 0.13;
        const sil = lock ? roundRect(CW, lh, lr).translate([0, lh / 2]) : cloudShape(CW, Rp.cloudStyle), sb = bnd(sil), D = Math.max(40, Math.round(rd * (lock ? 0.9 : 1.1)));
        const zcut = lock ? lh - lr : Math.min(sb.h * 0.42, 0.24 * CW), sil2 = sil.offset(-wall, 'Round');
        const side = sil.subtract(sil2).intersect(CS.square([CW * 2, zcut]).translate([-CW, 0]));
        const plate = sil.extrude(wall);
        const ToXZ2 = m => m.transform(Rx(90));
        let c = MF.union([ToXZ2(plate).translate([0, wall - D / 2, 0]), ToXZ2(plate).translate([0, D / 2, 0]), ToXZ2(side.extrude(D - 2 * wall)).translate([0, D / 2 - wall, 0])]);
        const cavity = ToXZ2(sil2.intersect(CS.square([CW * 2, sb.h]).translate([-CW, wall])).extrude(D - 2 * wall)).translate([0, D / 2 - wall, 0]);
        const arm = CS.union([1, -1].map(sx => CS.square([X, T + 2], true).translate([sx * X / 2, 0]))).extrude(earH);
        c = MF.union([c, arm.subtract(cavity), ear.extrude(earH)]).subtract(earHole.extrude(earH + 2).translate([0, 0, -1]));
        if (lock) { // a raised keyhole on the front
          const kr = CW * 0.085, ky = lh * 0.56;
          const key = CS.union([CS.circle(kr, 64).translate([0, ky]), CS.nonZero([[[-kr * 0.45, ky], [kr * 0.45, ky], [kr * 0.8, ky - kr * 2.6], [-kr * 0.8, ky - kr * 2.6]]])]);
          // a pocket in the front, and a keyhole in the frame's colour that presses into it
          c = c.subtract(ToXZ2(key.offset(0.15, 'Round').extrude(1.2)).translate([0, -D / 2 + 1.2, 0]));
          keySolid = ToXZ2(key.extrude(2.8)).translate([0, -D / 2 + 1.2, 0]);
        }
        const floorW = bnd(sil2.intersect(CS.square([CW * 2, wall + 1]).translate([-CW, 0]))).w || CW * 0.5;
        const area = CS.square([floorW, D - 2 * wall], true).intersect(CS.circle(Math.max(8, topR * 0.85), 96)).offset(-2);
        const holes = rainHoles(Rp.holes || 'scatter', area, Math.max(0.8, Rp.holeD || 1.4), Math.max(3, Rp.holeN | 0 || 24), Rp.seed || 1, Rp.holeLetter || (Rp.text || 'A'));
        if (!isEmpty(holes)) c = c.subtract(holes.extrude(wall + 2).translate([0, 0, -1]));
        return { solid: c, key: keySolid, h: sb.h, vol: Math.round(sil2.intersect(CS.square([CW * 2, zcut - wall]).translate([-CW, wall])).area() * (D - 2 * wall) / 1000) };
      }
      const shape = dishOutline(), inner = shape.offset(-wall, 'Round');
      let d = MF.union([shape.extrude(dishH).subtract(inner.extrude(dishH).translate([0, 0, wall])), ear.extrude(dishH), armsTo(shape, dishH)]);
      d = d.subtract(earHole.extrude(dishH + 2).translate([0, 0, -1]));
      const area = inner.offset(-3).intersect(CS.circle(Math.max(8, topR * 0.85), 96));
      const holes = rainHoles(Rp.holes || 'scatter', area, Math.max(0.8, Rp.holeD || 1.4), Math.max(3, Rp.holeN | 0 || 24), Rp.seed || 1, Rp.holeLetter || (Rp.text || 'A'));
      if (!isEmpty(holes)) d = d.subtract(holes.extrude(wall + 2).translate([0, 0, -1]));
      return { solid: d, h: dishH, vol: Math.round(inner.area() * (dishH - wall - 2) / 1000) };
    };
    const dishBuilt = top === 'rain' || top === 'both' ? dish() : null;
    const shade = () => { // a flat-topped shade with 45° sides, so it prints upside down with no supports
      const pr = Math.max(20, (Rp.puckD || 70) / 2), r0 = Math.min(rd - 6, pr + 2.4 + 3), skirt = 6, hCone = rd - r0, H = skirt + hCone + wall;
      const outerP = [[0, 0], [rd, 0], [rd, skirt], [r0, skirt + hCone], [r0, H], [0, H]];
      const innerP = [[0, -1], [rd - wall, -1], [rd - wall, skirt], [r0 - wall * 0.6, skirt + hCone - wall * 0.4], [r0 - wall * 0.6, H - wall], [0, H - wall]];
      const rev = pts => MF.revolve(CS.nonZero([pts]), 128);
      let sh = rev(outerP).subtract(rev(innerP));
      // a ring that holds the puck light, hanging from the inside of the top
      const ringD = 8, ring = CS.circle(pr + 0.3 + 2, 128).subtract(CS.circle(pr + 0.3, 128));
      if (pr + 2.3 < r0 - wall * 0.6) sh = sh.add(ring.extrude(ringD).translate([0, 0, H - wall - ringD]));
      // the ears, and an arm from each ear to the flat top: their tops all line up, so upside down they all sit on the bed
      sh = sh.translate([0, 0, earH - H]);
      sh = MF.union([sh, ear.extrude(earH), CS.square([2 * X, Wd * 0.8], true).subtract(CS.circle(r0 - wall, 128)).extrude(4).translate([0, 0, earH - 4])]).subtract(earHole.extrude(earH + 2).translate([0, 0, -1]));
      return { solid: sh, H, small: pr + 2.3 >= r0 - wall * 0.6 };
    };
    // ---- the frame: two posts and the arch, each with a narrower tenon that plugs into an ear
    const tenon = (z0, z1) => CS.square([tenW, z1 - z0]).translate([-tenW / 2, z0]);
    const zBot = inPot ? lift + Hpot - sockDepth + 0.3 : 3, zEar = zD, topH = dishBuilt ? dishBuilt.h : earH;
    let legL = Math.max(12, topH + 4 - earH); // the arch clears a tall cloud
    if (shape === 'lock') legL = Math.max(legL, X * 0.9); // a tall shackle
    if (shape === 'spiral') legL = Math.max(legL, topH - earH + 0.42 * X + Wd / 2 + 4); // the curls hang down inside
    const post = CS.union([CS.square([Wd, zEar - zBot]).translate([-Wd / 2, zBot]), tenon(zEar - 0.01, zEar + tenL)]);
    const zA = zEar + earH + legL; // centre of the arch's half circle
    const n = 48, arc = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [X * Math.cos(a), zA + X * Math.sin(a)]; });
    let top2;
    if (shape === 'pointed') { // two arcs meeting in a point
      const R = 1.6 * X, th0 = Math.acos((X - R) / R), half = Array.from({ length: 33 }, (_, i) => { const a = Math.PI - (Math.PI - th0) * i / 32; return [-X + R + R * Math.cos(a), zA + R * Math.sin(a)]; });
      top2 = CS.union([strip(half, Wd, 'Round'), strip(half.map(([x, z]) => [-x, z]), Wd, 'Round')]);
    } else if (shape === 'square') {
      const zt = zA + X * 0.75;
      top2 = strip([[-X, zA - 1], [-X, zt], [X, zt], [X, zA - 1]], Wd, 'Round');
    } else if (shape === 'spiral') { // each post rises into a half circle that meets the other at the top, then curls into a spiral
      const r0 = X / 2, rEnd = Math.max(X * 0.13, Wd * 0.9), cx = -X / 2, pts = [];
      for (let i = 0; i <= 40; i++) { const a = Math.PI - Math.PI * i / 40; pts.push([cx + r0 * Math.cos(a), zA + r0 * Math.sin(a)]); }
      for (let i = 1; i <= 60; i++) { const t = i / 60, a = -1.5 * Math.PI * t, r = r0 - (r0 - rEnd) * t; pts.push([cx + r * Math.cos(a), zA + r * Math.sin(a)]); }
      top2 = CS.union([strip(pts, Wd, 'Round'), strip(pts.map(([x, z]) => [-x, z]), Wd, 'Round')]);
    } else top2 = strip(arc, Wd, 'Round').intersect(CS.square([4 * X, 4 * X]).translate([-2 * X, zA]));
    let archCS = CS.union([top2,
      ...[1, -1].map(sx => CS.square([Wd, legL + 0.02]).translate([sx * X - Wd / 2, zEar + earH - 0.01])),
      ...[1, -1].map(sx => tenon(zEar + earH - tenL, zEar + earH + 0.01).translate([sx * X, 0]))]);
    const flat = (cs, y) => ToXZ(cs.extrude(T)).translate([0, y + T / 2, 0]);
    const pieces = [
      { id: 'pot', label: inPot ? 'Plant pot (with post sockets)' : 'Plant pot', parts: potParts.map(p => ({ ...p, solid: p.solid.translate([0, 0, lift]) })), R: I4, explode: [0, 0, 40], settings: potPcs[0].settings, layers: potPcs[0].layers },
      { id: 'tray', label: 'Base tray', parts: [{ label: 'Tray', color: trayCol, solid: tray }], R: I4, explode: [0, 0, 0] },
      { id: 'postL', label: 'Left pillar (lies flat)', parts: [{ label: 'Pillar', color: frameCol, solid: flat(post, 0).translate([-X, 0, 0]) }], R: Rx(-90), explode: [-30, 0, 0] },
      { id: 'postR', label: 'Right pillar (lies flat)', parts: [{ label: 'Pillar', color: frameCol, solid: flat(post, 0).translate([X, 0, 0]) }], R: Rx(-90), explode: [30, 0, 0] },
      { id: 'arch', label: `${{ spiral: 'Spiral frame top', lock: 'Shackle', square: 'Frame top', pointed: 'Pointed frame top' }[shape] || 'Frame top'} (lies flat)`, parts: [{ label: 'Frame top', color: frameCol, solid: flat(archCS, 0) }], R: Rx(-90), explode: [0, 0, 60] },
    ];
    let vol = 0;
    if (dishBuilt) { const d = dishBuilt; vol = d.vol; pieces.push({ id: 'dish', label: `${dishStyle === 'cloud' ? 'Rain cloud' : dishStyle === 'lock' ? 'Padlock body' : 'Rain dish'} (holds about ${vol} ml)`, parts: [{ label: 'Rain dish', color: topCol, solid: d.solid.translate([0, 0, zD]) }], R: I4, explode: [0, 0, 30] });
      if (d.key) pieces.push({ id: 'keyhole', label: 'Keyhole (press in)', parts: [{ label: 'Keyhole', color: frameCol, solid: d.key.translate([0, 0, zD]) }], R: Rx(-90), explode: [0, -20, 0], glued: true, pressIn: true }); }
    if (top === 'lamp' || top === 'both') {
      const s = shade();
      // printed upside down: flat top on the bed. Shown in place only when it is the chosen top.
      const shown = top === 'lamp' ? s.solid.translate([0, 0, zD]) : s.solid.translate([2 * X + 40, 0, 0]);
      pieces.push({ id: 'shade', label: 'Lamp shade (prints upside down)', parts: [{ label: 'Lamp shade', color: topCol, solid: shown }], R: Rx(180), explode: [0, 0, 30] });
      if (s.small) warnFix(W, 'The puck light is too big for the shade. A wider pot makes a wider shade.', { label: 'Smaller light', set: { 'rain.puckD': Math.max(40, Math.round((rd - 14) * 2)) } });
    }
    if (vol && vol < 60) warnFix(W, `The rain dish only holds about ${vol} ml. A wider pot makes a wider dish.`, null);
    return pieces;
  }
  // points inside an area, moved to its nearest corner when the wanted spot is outside
  function spotsIn(area, want, apart) {
    const out = [];
    for (const p of want) {
      if (!isEmpty(area.intersect(CS.circle(0.3, 8).translate(p)))) { if (!out.some(s => Math.hypot(s[0] - p[0], s[1] - p[1]) < apart)) out.push(p); continue; }
      let q = null, dq = Infinity;
      for (const poly of area.toPolygons()) for (const v of poly) { const d = (v[0] - p[0]) ** 2 + (v[1] - p[1]) ** 2; if (d < dq) { dq = d; q = v; } }
      if (q && !out.some(s => Math.hypot(s[0] - q[0], s[1] - q[1]) < apart)) out.push(q);
    }
    return out;
  }
  function plaque(G, W, P) {
    const word = PLAQUE_WORD[P];
    const names = P === 'magnet' ? [G.line1] : (G.names || '').split(/\n/).map(s => s.trim()).filter(Boolean).slice(0, 40);
    if (P !== 'magnet' && !names.length && G.kind !== 'logo' && G.kind !== 'icon') { warnFix(W, 'Type a name or a number.', null); return []; }
    const list = names.length ? names : [''];
    const copies = Math.max(1, Math.min(30, G.copies | 0));
    const pieces = [];
    let x = 0, y = 0, rowH = 0, n = 0;
    const ROW = 300;
    for (let i = 0; i < list.length; i++) {
      const d = plaqueOne({ ...G, line1: list[i] }, i ? [] : W, P);
      if (!d) continue;
      for (let c = 0; c < copies; c++, n++) {
        const many = list.length * copies > 1;
        const name = !many ? word : list.length > 1 ? `${word} ${list[i] || i + 1}${copies > 1 ? ` (${c + 1})` : ''}` : `${word} ${c + 1}`;
        if (x > 0 && x + d.w > ROW) { x = 0; y -= rowH + 8; rowH = 0; }
        const off = [x - d.b.min[0], y - d.b.max[1], 0];
        x += d.w + 8; rowH = Math.max(rowH, d.h);
        const mv = parts => parts.map(p => ({ ...p, solid: p.solid.translate(off) }));
        const pc = { id: P + n, label: name, parts: mv(d.parts), R: I4, explode: [0, 0, 0] };
        if (d.layers) pc.layers = d.layers;
        if (d.magnetZ) pc.magnetZ = d.magnetZ;
        if (d.pauseNote) pc.pauseNote = d.pauseNote;
        pc.magnets = d.magnets;
        pieces.push(pc);
        d.keys.forEach((k, j) => pieces.push({ id: `${P}${n}-key${j}`, label: `${name} ${k.label}`, parts: mv([{ label: k.label.replace(/ \(.*/, ''), color: k.color, solid: k.solid }]), R: I4, explode: [0, 0, 10], glued: true, pressIn: k.pressIn }));
      }
    }
    return pieces;
  }
  // the outline round a design: a shape sized to the design's bounds tb, with pad all round
  // More outline shapes, each drawn about 1 unit wide; outlineAround scales it round the design and
  // the fit loop in plaqueOne grows (and nudges) it until the design clears the edge.
  const unitCache = new Map();
  const polyCS = pts => { const c = CS.nonZero([pts]); return c.area() > 0 ? c : CS.nonZero([[...pts].reverse()]); };
  const ring = (n, r, f) => Array.from({ length: n }, (_, i) => f(i * 2 * Math.PI / n, r));
  const silhouette = t => { const m = motifCS(t); const b = bnd(m); return fillHoles(m.offset(b.w * 0.03, 'Round').offset(-b.w * 0.015, 'Round')); };
  const UNIT_SHAPES = {
    star: () => rounded(polyCS(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.26 : 0.52; return [r * Math.cos(a), r * Math.sin(a)]; })), 0.04),
    burst: () => polyCS(Array.from({ length: 32 }, (_, i) => { const a = i * Math.PI / 16, r = i % 2 ? 0.44 : 0.5; return [r * Math.cos(a), r * Math.sin(a)]; })),
    rosette: () => CS.union([CS.circle(0.44, 96), ...ring(22, 0.44, a => CS.circle(0.065, 24).translate([0.44 * Math.cos(a), 0.44 * Math.sin(a)]))]),
    octagon: () => rounded(CS.circle(0.5, 8).rotate(22.5), 0.02),
    pentagon: () => rounded(CS.circle(0.5, 5).rotate(90), 0.03),
    diamond: () => rounded(polyCS([[0, 0.4], [0.55, 0], [0, -0.4], [-0.55, 0]]), 0.03),
    triangle: () => rounded(polyCS([[0, 0.48], [0.55, -0.42], [-0.55, -0.42]]), 0.06),
    shield: () => { const side = Array.from({ length: 16 }, (_, i) => { const t = i / 15; return [0.45 * (1 - t * t), 0.05 - 0.55 * t]; }); return rounded(polyCS([[-0.45, 0.42], [0.45, 0.42], ...side, ...side.slice(0, -1).reverse().map(([x, y]) => [-x, y])]), 0.03); },
    ticket: () => roundRect(1, 0.55, 0.05).subtract(CS.union([CS.circle(0.08, 32).translate([-0.5, 0]), CS.circle(0.08, 32).translate([0.5, 0])])),
    stamp: () => { const w = 1, h = 0.75, n = 14, m = Math.round(n * h / w), r = w / n * 0.32; return roundRect(w, h, 0.005).subtract(CS.union([...Array.from({ length: n + 1 }, (_, i) => [-w / 2 + i * w / n]).flatMap(([x]) => [CS.circle(r, 16).translate([x, h / 2]), CS.circle(r, 16).translate([x, -h / 2])]), ...Array.from({ length: m + 1 }, (_, i) => -h / 2 + i * h / m).flatMap(y => [CS.circle(r, 16).translate([w / 2, y]), CS.circle(r, 16).translate([-w / 2, y])])])); },
    banner: () => CS.union([roundRect(0.8, 0.32, 0.03), polyCS([[-0.36, 0.08], [-0.5, 0.08], [-0.42, -0.06], [-0.5, -0.2], [-0.3, -0.2]]), polyCS([[0.36, 0.08], [0.3, -0.2], [0.5, -0.2], [0.42, -0.06], [0.5, 0.08]])]),
    plaque: () => roundRect(1, 0.66, 0.02).subtract(CS.union([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => CS.circle(0.1, 32).translate([x * 0.5, y * 0.33])))),
    speech: () => CS.union([roundRect(1, 0.62, 0.16), polyCS([[-0.3, -0.2], [-0.08, -0.2], [-0.36, -0.46]])]),
    cloud: () => fillHoles(CS.union([CS.circle(0.2, 48).translate([-0.28, -0.04]), CS.circle(0.27, 48).translate([-0.04, 0.08]), CS.circle(0.22, 48).translate([0.26, 0]), roundRect(0.86, 0.3, 0.12).translate([0, -0.12])])),
    flower: () => CS.union([...ring(6, 0.3, a => CS.circle(0.2, 48).translate([0.3 * Math.cos(a + Math.PI / 2), 0.3 * Math.sin(a + Math.PI / 2)])), CS.circle(0.33, 64)]),
    sun: () => CS.union([CS.circle(0.34, 64), ...ring(12, 0.5, a => polyCS([[0.3 * Math.cos(a - 0.16), 0.3 * Math.sin(a - 0.16)], [0.5 * Math.cos(a), 0.5 * Math.sin(a)], [0.3 * Math.cos(a + 0.16), 0.3 * Math.sin(a + 0.16)]]))]),
    drop: () => polyCS(Array.from({ length: 64 }, (_, i) => { const t = i / 64 * 2 * Math.PI; return [0.36 * Math.sin(t) * (1 - Math.cos(t)) / 1.3, 0.5 * Math.cos(t)]; })),
    egg: () => polyCS(Array.from({ length: 64 }, (_, i) => { const t = i / 64 * 2 * Math.PI, y = Math.sin(t); return [0.37 * Math.cos(t) * (1 - 0.13 * y), 0.5 * y]; })),
    leaf: () => polyCS(Array.from({ length: 64 }, (_, i) => { const t = i / 64 * 2 * Math.PI; return [0.5 * Math.cos(t), 0.3 * Math.sin(t) * Math.abs(Math.sin(t)) ** 0.2 * (1 - 0.15 * Math.cos(t))]; })).rotate(20),
    apple: () => CS.union([CS.circle(0.27, 48).translate([-0.15, -0.05]), CS.circle(0.27, 48).translate([0.15, -0.05]), CS.circle(0.25, 48).translate([0, -0.2]), polyCS([[0.02, 0.18], [0.05, 0.18], [0.07, 0.36], [0.03, 0.36]]), CS.circle(1, 32).scale([0.11, 0.05]).rotate(30).translate([0.16, 0.32])]),
    house: () => CS.union([roundRect(0.76, 0.5, 0.03).translate([0, -0.2]), rounded(polyCS([[-0.5, 0.02], [0, 0.42], [0.5, 0.02]]), 0.02), polyCS([[0.2, 0.15], [0.32, 0.15], [0.32, 0.38], [0.2, 0.38]])]),
    pill: () => roundRect(1, 0.46, 0.23),
    ornament: () => silhouette('ornament'), tree: () => silhouette('tree'), butterfly: () => silhouette('butterfly'), cat: () => silhouette('cat'),
    bear: () => silhouette('bear'), fish: () => silhouette('fish'), paw: () => silhouette('paw'), car: () => silhouette('car'), crown: () => silhouette('crown'),
    gift: () => silhouette('gift'), balloon: () => silhouette('balloon'), rocket: () => silhouette('rocket'), trophy: () => silhouette('trophy'), moon: () => silhouette('moon'),
    // ---- festive shapes
    bulb: () => { // a fairy-light bulb: a rounded glass, a ribbed cap and a little loop on top
      const glass = polyCS(Array.from({ length: 72 }, (_, i) => { const t = i / 72 * 2 * Math.PI, y = Math.cos(t); return [0.34 * Math.sin(t) * (y > 0 ? 1 - 0.42 * y * y : 1 - 0.05 * y * y), -0.12 + 0.42 * y]; }));
      return CS.union([glass, roundRect(0.3, 0.16, 0.03).translate([0, 0.33]), CS.circle(0.1, 32).translate([0, 0.44])]);
    },
    gingerman: () => CS.union([CS.circle(0.17, 48).translate([0, 0.33]), roundRect(0.36, 0.4, 0.14).translate([0, 0]),
      roundRect(0.26, 0.17, 0.085).rotate(-25).translate([-0.22, 0.08]), roundRect(0.26, 0.17, 0.085).rotate(25).translate([0.22, 0.08]),
      roundRect(0.18, 0.32, 0.09).rotate(-12).translate([-0.11, -0.28]), roundRect(0.18, 0.32, 0.09).rotate(12).translate([0.11, -0.28])]),
    stocking: () => CS.union([roundRect(0.34, 0.6, 0.06).translate([0.04, 0.1]), roundRect(0.56, 0.3, 0.15).translate([-0.07, -0.25]), roundRect(0.44, 0.15, 0.05).translate([0.04, 0.42])]),
    sack: () => CS.union([polyCS(Array.from({ length: 64 }, (_, i) => { const t = i / 64 * 2 * Math.PI, y = Math.sin(t); return [0.42 * Math.cos(t) * (y > 0 ? 1 - 0.55 * y : 1), -0.12 + 0.36 * y]; })),
      roundRect(0.16, 0.12, 0.03).translate([0, 0.27]), CS.circle(0.1, 32).scale([1.1, 0.75]).rotate(30).translate([-0.1, 0.36]), CS.circle(0.1, 32).scale([1.1, 0.75]).rotate(-30).translate([0.1, 0.36])]),
    pudding: () => CS.union([CS.circle(0.42, 96).translate([0, -0.06]), CS.circle(0.07, 24).translate([0, 0.42]), CS.circle(0.07, 24).translate([0.09, 0.38]),
      polyCS(Array.from({ length: 24 }, (_, i) => { const t = i / 24 * 2 * Math.PI; return [-0.12 + 0.12 * Math.cos(t), 0.4 + 0.05 * Math.sin(t)]; })).rotate(25, [0, 0])]),
    baublebow: () => CS.union([CS.circle(0.42, 96).translate([0, -0.08]), roundRect(0.18, 0.1, 0.02).translate([0, 0.36]),
      CS.circle(0.1, 32).scale([1.2, 0.7]).translate([-0.13, 0.45]), CS.circle(0.1, 32).scale([1.2, 0.7]).translate([0.13, 0.45])]),
    mitten: () => CS.union([roundRect(0.46, 0.62, 0.22).translate([0.04, 0.02]), roundRect(0.16, 0.32, 0.08).rotate(35).translate([-0.22, 0.04]), roundRect(0.5, 0.16, 0.04).translate([0.04, -0.33])]),
  };
  const unitShape = id => {
    if (!unitCache.has(id)) { let u = UNIT_SHAPES[id](); const b = bnd(u); u = u.translate([-b.cx, -b.cy]).scale(1 / b.w); unitCache.set(id, M.keep ? M.keep(u) : u); }
    return unitCache.get(id);
  };
  function outlineAround(G, tb, pad, shapeOf, H) {
    let base;
    if (UNIT_SHAPES[G.shape]) return unitShape(G.shape).scale(Math.max(tb.w, tb.h) + 2 * pad);
    if (G.shape === 'circle') base = CS.circle(Math.hypot(tb.w, tb.h) / 2 + pad * 0.6 + 1, 128);
    else if (G.shape === 'scallop') { // a lace-edged oval, like a doily or a locket: round bumps all the way round
      const rx = tb.w / 2 * 1.2 + pad, ry = Math.max(tb.h / 2 * 1.9, rx * 0.62) + pad; // hugs the words, never flatter than about 5:3
      const ell = CS.circle(1, 128).scale([rx, ry]), n = Math.max(16, Math.round(Math.PI * (rx + ry) / 14)), br = Math.PI * (rx + ry) / n * 0.62;
      const bumps = Array.from({ length: n }, (_, i) => { const a2 = (i / n) * Math.PI * 2; return CS.circle(br, 32).translate([Math.cos(a2) * rx, Math.sin(a2) * ry]); });
      base = CS.union([ell, ...bumps]);
    }
    else if (G.shape === 'square') base = roundRect(tb.w + 2 * pad + 4, tb.h + 2 * pad + 4, G.corner);
    else if (G.shape === 'oval') { const rx = tb.w / 2 / Math.SQRT1_2 + pad, ry = tb.h / 2 / Math.SQRT1_2 + pad; base = CS.circle(1, 128).scale([rx, ry]); }
    else if (G.shape === 'hexagon') base = CS.circle(Math.max(tb.w, tb.h * 1.15) / 2 / 0.866 + pad, 6).rotate(30);
    else if (G.shape === 'heart') {
      let hm = motifCS('heart'); const hb = bnd(hm);
      hm = hm.scale((tb.w / 0.6 + 2 * pad) / hb.w); const h2 = bnd(hm);
      base = hm.translate([-h2.cx, -(h2.min[1] + h2.h * 0.58)]);
    } else if (G.shape === 'tag') {
      const w = tb.w + 2 * pad + 4, hh = tb.h + 2 * pad + 4, notch = hh * 0.5;
      base = CS.hull([roundRect(w, hh, 3).translate([notch * 0.3, 0]), CS.circle(hh * 0.18, 32).translate([-w / 2 - notch * 0.2, 0])]);
    } else if (G.shape === 'bone') { // a dog bone: a bar with two round knobs at each end
      const w = tb.w + 2 * pad + 2, hh = tb.h + 2 * pad, r = hh * 0.4; // the bar itself is tall enough for the design
      base = CS.union([roundRect(w, hh, hh * 0.2), ...[-1, 1].flatMap(sx2 => [-1, 1].map(sy => CS.circle(r, 48).translate([sx2 * w / 2, sy * hh * 0.36])))]);
    } else if (G.shape === 'arch') { // a door-shaped arch: a rounded top over straight sides
      const w = tb.w + 2 * pad + 4, hh = tb.h + 2 * pad + 4, cap = Math.min(w / 2, hh * 0.45);
      base = CS.union([roundRect(w, hh, Math.min(G.corner, w / 4)), CS.circle(1, 128).scale([w / 2, cap]).translate([0, hh / 2 - 0.01])]).translate([0, -cap * 0.4]);
    } else { // cut-out: follows the letters, every part joined into one
      base = fillHoles(closing(shapeOf.offset(pad, 'Round'), Math.max(3, H * 0.3)));
      if (base.decompose().length > 1) base = fillHoles(closing(shapeOf.offset(pad, 'Round'), H * 0.9));
    }
    return base;
  }
  function plaqueOne(G, W, P) {
    const word = PLAQUE_WORD[P];
    const thick0 = onLayer(G.thick), raise = Math.max(0.6, G.raise), lh = LAYER;
    const fitMode = G.printMode === 'fit';
    // every part of the design can have its own colour: as its own piece, on the AMS, or with one spool as a step in height
    const tcol = G.textColor || G.color, icol = G.iconColor || tcol, ecol = G.edgeColor || tcol, xcol = G.texColor || ecol;
    const pstyle = G.style || 'flat', scol = G.styleColor || '#ffffff';
    const mount = P === 'magnet' ? 'magnet' : G.mount || 'none';
    const magMode = P === 'magnet' ? G.magnet : mount === 'magnet' ? (G.magnet === 'tape' ? 'tape' : G.magnet || 'inside') : 'tape';
    // the second line sits under the first
    function under(a, b, gap) {
      if (isEmpty(b)) return a; if (isEmpty(a)) return b;
      const ab = a.bounds(), bb = b.bounds();
      return CS.union([a, b.translate([-(bb.min[0] + bb.max[0]) / 2 + (ab.min[0] + ab.max[0]) / 2, ab.min[1] - gap - bb.max[1]])]);
    }
    const H = G.textH, l2 = () => txtCap(G.font2 || G.font, G.line2, H * G.line2Ratio, 0, G.bold2 ?? G.bold);
    let text = EMPTY(), icon = EMPTY();
    if (G.kind === 'monogram') {
      const ch = [...(G.line1 || 'A').trim()][0] || 'A';
      icon = txtCap(G.font, ch.toUpperCase(), H * 2.4, 0, G.bold);
      const nm = txtCap(G.font2 || G.font, G.line2 || G.line1, H * 0.75, G.spacing, G.bold2 ?? G.bold);
      const ib = icon.bounds(), nb = isEmpty(nm) ? null : nm.bounds();
      if (nb) text = nm.translate([(ib.min[0] + ib.max[0]) / 2 - (nb.min[0] + nb.max[0]) / 2, ib.min[1] - H * 0.15 - nb.max[1]]);
    } else {
      text = under(txtCap(G.font, G.line1, H, G.spacing, G.bold), l2(), H * 0.25);
      const logo = G.kind === 'logo' ? logoCS(G.logo) : null;
      if (logo || (G.kind === 'icon' && MOTIFS[G.icon])) {
        const m = logo ? logo.scale(G.logoW / bnd(logo).w) : motifMm(G.icon, H * 1.6 * G.iconSize * (LACE[G.icon] ? 1.4 : 1)), m2 = bnd(m);
        const tb = isEmpty(text) ? { min: [0, 0], max: [0, 0] } : text.bounds();
        icon = G.iconAt === 'left'
          ? m.translate([tb.min[0] - H * 0.4 - m2.max[0], (tb.min[1] + tb.max[1]) / 2 - m2.cy])
          : m.translate([(tb.min[0] + tb.max[0]) / 2 - m2.cx, tb.max[1] + H * 0.35 - m2.min[1]]);
      }
    }
    [text, icon] = centre(text, icon);
    let top = CS.union([text, icon].filter(c => !isEmpty(c)));
    // a line of braille under the design, at the standard size, the same words as the sign unless typed
    let dots = [];
    if (G.braille && P !== 'magnet') {
      const br = brailleDots(String(G.brailleText || '').trim() || [G.line1, G.line2].filter(Boolean).join(' '), G.brailleCaps);
      if (br.dots.length) {
        const tb = isEmpty(top) ? { min: [0, 0], max: [0, 0], cx: 0 } : bnd(top);
        dots = br.dots.map(([x, y]) => [x - br.w / 2 + tb.cx, y + tb.min[1] - 9]);
        top = top.add(CS.union(dots.map(p => CS.circle(0.8, 16).translate(p))));
      }
    }
    if (G.kind === 'logo' && !logoCS(G.logo)) warnFix(W, 'Upload your logo on the Design tab (PNG, JPG or SVG).', null);
    if (isEmpty(top)) { warnFix(W, P === 'magnet' ? 'Type a name or pick an icon.' : 'Type a name or a number.', null); return null; }
    { const b = bnd(top); top = top.translate([-b.cx, -b.cy]); text = isEmpty(text) ? text : text.translate([-b.cx, -b.cy]); icon = isEmpty(icon) ? icon : icon.translate([-b.cx, -b.cy]); dots = dots.map(p => [p[0] - b.cx, p[1] - b.cy]); }
    const keep = P === 'keepsake' ? keepPocket(G) : null, keepNeed = keep ? keep.cs.offset(2.4, 'Round') : null;
    // a sticker's border and a puffy rounded rim are lower than the face: the edge and the design stay in from them
    const faceIn = pstyle === 'sticker' ? Math.max(1.2, G.styleW || 3) : 0, rimIn = pstyle === 'puffy' ? Math.min(onLayer(G.thick) * 0.5, 2.2) : faceIn;
    const tb0 = bnd(top), bd = G.border + rimIn, edgeRoom = G.edge === 'none' ? 0 : G.edge === 'line' ? G.edgeW + 1.2 : G.edgeW * 2.4 + 2;
    const pad = bd + edgeRoom;
    // screw holes sit either side of the design, so the shape grows sideways to hold them
    const sr = (G.screwD || 4) / 2 + 0.2, sx = mount === 'screws' ? tb0.w / 2 + sr + Math.max(3, bd) : 0;
    const tb = mount === 'screws' ? { ...tb0, w: tb0.w + 4 * sr + 2 * Math.max(3, bd) } : tb0;
    const shapeOf = mount === 'screws' ? CS.union([top, CS.circle(sr + 1, 32).translate([-sx, 0]), CS.circle(sr + 1, 32).translate([sx, 0])]) : top;
    const kb = keepNeed ? bnd(keepNeed) : null;
    let base = outlineAround(G, kb ? { ...tb, w: Math.max(tb.w, kb.w - 2 * pad + 2), h: Math.max(tb.h, kb.h - 2 * pad + 2) } : tb, pad, shapeOf, H);
    if (keepNeed && G.shape === 'cutout') base = fillHoles(closing(base.add(keepNeed), 3));
    if (G.shape !== 'cutout') { // a curved or pointed shape can still cut a corner of the design: grow it until everything clears the edge line
      const need = keepNeed ? top.offset(edgeRoom + rimIn + 0.8, 'Round').add(keepNeed) : top.offset(edgeRoom + rimIn + 0.8, 'Round');
      const bb0 = bnd(base), nb = bnd(need), free = !!UNIT_SHAPES[G.shape];
      // a heart (or a free-form shape) can also sit higher or lower, or a little sideways, so the design clears its notches and points
      const dys = G.shape === 'heart' || free ? [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, 8, 9, 10, 11, 12].map(k => k * 0.025) : [0];
      const dxs = free ? [0, 0.04, -0.04, 0.08, -0.08, 0.13, -0.13] : [0];
      const steps = free ? 70 : 40;
      for (let i = 0; i < steps; i++) {
        const k = 1.03 ** i, b1 = i ? base.scale(k) : base, bw = bb0.w * k, bh = bb0.h * k;
        if (nb.w > bw || nb.h > bh) { if (i < steps - 1) continue; }
        let hit = null;
        for (const dx of dxs) { for (const dy of dys) { const off = [dx * bw, dy * bh]; if (need.subtract(b1.translate(off)).area() <= 0.05) { hit = off; break; } } if (hit) break; }
        if (!hit && i < steps - 1) continue;
        base = b1.translate(hit || [0, 0]); break;
      }
    }
    const shapeBase = base; // the face, before rings, stakes and ears are added
    // the edge: a raised line round the outside, two lines, or dots
    let edge = EMPTY();
    if (G.edge !== 'none') {
      const ew = G.edgeW, in1 = 1.2;
      const ring = (o, w) => base.offset(-o - rimIn, 'Round').subtract(base.offset(-o - rimIn - w, 'Round'));
      if (G.edge === 'line') edge = ring(in1, ew);
      else if (G.edge === 'double') edge = ring(in1, ew).add(ring(in1 + ew * 2.2, ew * 0.6));
      else if (G.edge === 'dots') {
        const path = base.offset(-(in1 + rimIn + ew * 1.1), 'Round'), dots = [], step = ew * 3.2;
        for (const poly of path.toPolygons()) {
          let acc = 0;
          for (let i = 0; i < poly.length; i++) {
            const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
            while (acc <= L) { const t = acc / L; dots.push(CS.circle(ew * 1.1, 16).translate([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])); acc += step; }
            acc -= L;
          }
        }
        edge = dots.length ? CS.union(dots) : EMPTY();
      }
      edge = edge.subtract(top.offset(0.8, 'Round'));
    }
    // a raised background pattern on the face, kept clear of the design and the edge
    let tex = EMPTY();
    if (G.texture && G.texture !== 'none') {
      const room = base.offset(-(rimIn + (G.edge === 'none' ? 1.6 : edgeRoom + 1.2)), 'Round').subtract(top.offset(1.4, 'Round'));
      if (!isEmpty(room)) { const cell = Math.max(3, G.texCell || 7); tex = patternCells(CS, G.texture, room.bounds(), cell, cell * 0.3, G.texAngle || 0).intersect(room); }
    }
    // ---- mounting
    const sb = bnd(shapeBase);
    let holes2D = EMPTY(); // cut right through
    let holeC = null;
    if (mount === 'hole') { // a ring hole on a small tab, for a split ring, ribbon or string
      const hr = (G.holeD || 4.5) / 2 + 0.1, rim = Math.max(1.6, G.holeRim ?? 2.4), at = G.holeAt || 'top';
      const dir = at === 'left' ? [-1, 0] : at === 'right' ? [1, 0] : [0, 1];
      // the outermost point of the outline that way, nearest the middle
      let best = null, bv = -Infinity;
      for (const poly of shapeBase.toPolygons()) for (const v of poly) { const s = v[0] * dir[0] + v[1] * dir[1]; if (s > bv + 0.4 || (Math.abs(s - bv) <= 0.4 && Math.abs(v[0] * dir[1] + v[1] * dir[0] - (dir[1] ? sb.cx : sb.cy)) < Math.abs(best[0] * dir[1] + best[1] * dir[0] - (dir[1] ? sb.cx : sb.cy)))) { if (s > bv + 0.4) bv = s; best = v; } }
      const out = G.holeIn ? -(hr + rim) : hr * 1.35; // inside the shape, or on a tab just outside it
      holeC = [best[0] + dir[0] * out, best[1] + dir[1] * out];
      if (G.holeIn) { // inside the shape: no tab
        holes2D = CS.circle(hr, 40).translate(holeC);
      } else {
        base = closing(CS.union([base, CS.circle(hr + rim, 48).translate(holeC)]), Math.min(3, rim + 1));
        holes2D = CS.circle(hr, 40).translate(holeC);
      }
      edge = edge.subtract(CS.circle(hr + rim + 0.8, 40).translate(holeC));
      if (!isEmpty(top.intersect(CS.circle(hr + 0.6, 32).translate(holeC)))) warnFix(W, 'The ring hole runs into the design.', { label: 'Put the hole on a tab', set: { [`${P}.holeIn`]: false } });
    }
    if (mount === 'stake') { // one or two pointed stakes under the label, to push into soil or a lawn
      const sw = Math.max(4, G.stakeW || 8), L = Math.max(20, G.stakeL || 80), two = G.stakes === 2 || (G.stakes !== 1 && sb.w > 140);
      const xs = two ? [sb.min[0] + sb.w * 0.25, sb.max[0] - sb.w * 0.25] : [sb.cx];
      const yTop = sb.min[1] + Math.min(sb.h * 0.45, 10), yEnd = sb.min[1] - L;
      const st = xs.map(x0 => CS.nonZero([[[x0 - sw / 2, yTop], [x0 - sw / 2, yEnd + sw * 1.4], [x0, yEnd], [x0 + sw / 2, yEnd + sw * 1.4], [x0 + sw / 2, yTop]]]));
      base = closing(CS.union([base, ...st]), 2);
    }
    let screwAt = [];
    if (mount === 'screws') {
      screwAt = [[-sx, 0], [sx, 0]];
      holes2D = CS.union(screwAt.map(p => CS.circle(sr, 32).translate(p)));
      edge = edge.subtract(CS.union(screwAt.map(p => CS.circle(sr * 2 + 1.4, 32).translate(p))));
    }
    let keyAt = [];
    const hr2 = (G.headD || 8) / 2 + 0.3, sh = (G.shankD || 4) / 2 + 0.25;
    if (mount === 'keyhole') {
      const inner = shapeBase.offset(-(hr2 + 2.4), 'Round').translate([0, -hr2 * 2]).intersect(shapeBase.offset(-(hr2 + 2.4), 'Round'));
      const yk = sb.cy + sb.h * 0.12;
      const want = sb.w > 70 ? [[sb.cx - sb.w * 0.28, yk], [sb.cx + sb.w * 0.28, yk]] : [[sb.cx, yk]];
      keyAt = isEmpty(inner) ? [] : spotsIn(inner, want, hr2 * 3);
      if (!keyAt.length) warnFix(W, `There is no room for a keyhole slot behind a ${word.toLowerCase()} this small.`, { label: 'Use screw holes', set: { [`${P}.mount`]: 'screws' } });
    }
    // open ornament: only the rim, the words and the icon are left, joined by bars, like a cut-paper bauble
    if (pstyle === 'open') {
      const rimW = Math.max(1.6, G.styleW || 3), inner = shapeBase.offset(-rimW, 'Round');
      const rimRing = base.subtract(inner);
      let lace = top.offset(Math.max(1.2, G.border * 0.5), 'Round').intersect(inner.offset(0.6));
      const bh = Math.max(1.6, H * 0.16), bars = [];
      for (const c of lace.decompose()) {
        if (!isEmpty(c.intersect(rimRing))) continue;
        const cb = bnd(c), wide = bnd(inner);
        // a bar across at the middle of each loose piece, out to the rim both ways
        bars.push(CS.square([wide.w + 4, bh], true).translate([wide.cx, cb.cy]).intersect(inner.offset(0.6)));
      }
      base = CS.union([rimRing, lace, ...bars]);
      edge = edge.intersect(rimRing.offset(-0.4, 'Round')); tex = EMPTY();
    }
    // magnets: as far from the edge as they can be
    const mr = G.magD / 2 + G.tol;
    let spots = [];
    if (magMode !== 'tape' && pstyle !== 'open') {
      const inner = shapeBase.offset(-(mr + 1.6), 'Round');
      if (isEmpty(inner)) warnFix(W, `The ${word.toLowerCase()} is too small to hold a ${G.magD} mm magnet.`, { label: 'Make it bigger', set: { [`${P}.textH`]: Math.round(H * 1.4) } });
      else {
        const ib = bnd(inner), big = sb;
        const nm = G.magN || (big.w > 6 * G.magD + 20 && big.w > big.h * 1.6 ? 2 : 1);
        const want = nm === 1 ? [[ib.cx, ib.cy]] : nm === 2 ? [[ib.min[0] + ib.w * 0.22, ib.cy], [ib.max[0] - ib.w * 0.22, ib.cy]] : [[ib.min[0] + ib.w * 0.18, ib.cy], [ib.cx, ib.cy], [ib.max[0] - ib.w * 0.18, ib.cy]];
        spots = spotsIn(inner, want, 2 * mr + 2);
      }
    }
    // heights: the magnet sits seal layers above the bed, under at least 4 layers
    const z0 = magMode === 'inside' ? Math.max(1, G.seal | 0) * lh : 0;
    const cavH = onLayer(G.magT + 0.2);
    // fit-together: the raised design in other colours prints as its own pieces that press into pockets
    const front = [{ id: 'tex', label: 'Pattern', color: xcol, cs: tex }, { id: 'edge', label: 'Edge', color: ecol, cs: edge }, { id: 'icon', label: G.kind === 'monogram' ? 'Letter' : G.kind === 'logo' ? 'Logo' : 'Icon', color: icol, cs: icon }, { id: 'text', label: 'Text', color: tcol, cs: text }].filter(f => !isEmpty(f.cs));
    const loose = fitMode ? front.filter(f => f.color.toLowerCase() !== G.color.toLowerCase()) : [];
    const dp = loose.length ? Math.max(0, G.pocket) : 0, ptol = Math.max(0.05, G.pocketTol);
    const kA = onLayer(1.6), kB = onLayer(3.4); // keyhole: narrow slot at the wall, room for the screw head above
    let need = (magMode === 'tape' || !spots.length ? 0.8 : z0 + cavH + 0.8) + (dp > 0.2 ? dp : 0);
    if (keyAt.length) need = Math.max(need, kA + kB + 1.2 + (dp > 0.2 ? dp : 0));
    if (mount === 'screws') need = Math.max(need, sr * 1.2 + 1.6);
    const kz0 = keep ? Math.max(2, G.floorL | 0 || 3) * lh : 0, kcav = keep ? onLayer(keep.t + 0.2) : 0;
    if (keep) need = Math.max(need, kz0 + kcav + Math.max(0.8, onLayer(G.roof || 1.2)) + (dp > 0.2 ? dp : 0));
    const thick = Math.max(thick0, onLayer(need));
    const faceT = pstyle === 'sticker' ? onLayer(0.6) : 0; // the sticker's face stands above its border
    let body;
    if (pstyle === 'puffy') { // a soft rounded top edge, in steps that print without supports
      const r = Math.min(rimIn, thick * 0.5), n = 5, sl = [base.extrude(thick - r)];
      for (let i = 1; i <= n; i++) { const th = i / n * Math.PI / 2, c = base.offset(-r * (1 - Math.cos(th)), 'Round'); if (!isEmpty(c)) sl.push(c.extrude(thick - r + r * Math.sin(th))); }
      body = MF.union(sl).subtract(holes2D.extrude(thick + 2).translate([0, 0, -1]));
    } else body = base.subtract(holes2D).extrude(thick);
    let backPart = null, facePart = null;
    if (pstyle === 'sticker') { const fc = base.offset(-faceIn, 'Round').subtract(holes2D); if (!isEmpty(fc)) facePart = { label: 'Face', color: G.color, solid: fc.extrude(faceT + 0.2).translate([0, 0, thick - 0.2]) }; }
    if (pstyle === 'layered') { // a bigger backing layer under the shape, in its own colour
      const bt = Math.max(onLayer(1.2), Math.min(thick - onLayer(1), onLayer(thick * 0.45)));
      const back = closing(base.offset(Math.max(1, G.styleW || 3), 'Round'), 2).subtract(base).subtract(holes2D);
      if (!isEmpty(back)) backPart = { label: 'Backing', color: scol, solid: back.extrude(bt), z: bt };
    }
    if (spots.length) body = body.subtract(MF.union(spots.map(p => MF.cylinder(cavH + (magMode === 'inside' ? 0 : 0.01), mr, mr, 48).translate([p[0], p[1], z0 - (magMode === 'inside' ? 0 : 0.01)]))));
    if (keep) { // the keepsake's pocket: the printer pauses before the layer that closes it
      body = body.subtract(keep.cs.extrude(kcav).translate([0, 0, kz0]));
      if (G.window) { const win = keep.cs.offset(-Math.max(1.2, G.lip || 2), 'Round'); if (!isEmpty(win)) body = body.subtract(win.extrude(kz0 + 0.02).translate([0, 0, -0.01])); }
    }
    if (dots.length) body = body.add(MF.union(dots.map(p => MF.sphere(0.75, 20).scale([1, 1, 0.9]).translate([p[0], p[1], thick]))));
    if (screwAt.length) { // countersunk from the front: it widens upwards, so it prints without supports
      const cs = Math.min(sr * 1.1, thick - 1);
      body = body.subtract(MF.union(screwAt.map(p => MF.cylinder(cs + 0.02, sr, sr * 2.1, 40).translate([p[0], p[1], thick - cs]))));
    }
    if (keyAt.length) {
      const slotL = hr2 * 2.2;
      const cut = keyAt.map(p => {
        const a = CS.union([CS.circle(hr2, 40), CS.nonZero([[[-sh, 0], [sh, 0], [sh, slotL], [-sh, slotL]]]), CS.circle(sh, 24).translate([0, slotL])]).translate(p);
        const b = CS.union([CS.circle(hr2, 40), CS.nonZero([[[-hr2, 0], [hr2, 0], [hr2, slotL], [-hr2, slotL]]]), CS.circle(hr2, 40).translate([0, slotL])]).translate(p);
        return MF.union([a.extrude(kA + 0.01).translate([0, 0, -0.01]), b.extrude(kB).translate([0, 0, kA])]);
      });
      body = body.subtract(MF.union(cut));
    }
    // words on the back (a phone number on a pet tag), cut in mirrored so they read when it is turned over
    const backLines = (G.back || '').split(/\n/).map(s => s.trim()).filter(Boolean).slice(0, 3);
    if (backLines.length) {
      let bt = EMPTY();
      for (const ln of backLines) bt = under(bt, txtCap(G.backFont || 'fredoka-700', ln, G.backH || 4, 0.2, 0), (G.backH || 4) * 0.45);
      if (!isEmpty(bt)) {
        const room = shapeBase.offset(-1.6, 'Round'), rb = bnd(room); let b2 = bnd(bt);
        const k = Math.min(1, (rb.w * 0.9) / b2.w, (rb.h * 0.9) / b2.h);
        if (k < 0.98) warnFix(W, 'The words on the back were made smaller to fit.', null);
        bt = bt.scale([-k, k]); b2 = bnd(bt);
        bt = bt.translate([sb.cx - b2.cx, sb.cy - b2.cy]).intersect(room);
        const depth = Math.min(onLayer(G.backDepth || 0.6), thick - 1);
        body = body.subtract(bt.extrude(depth + 0.01).translate([0, 0, -0.01]));
      }
    }
    const top0 = thick + faceT; // where the raised design starts
    // heights: the pattern is low, then edge, icon and text. With one spool, each new colour is a step of its own
    const feats = [['tex', xcol, tex], ['edge', ecol, edge], ['icon', icol, icon], ['text', tcol, text]].filter(f => !isEmpty(f[2]));
    const tops = {}, bandsUp = [];
    if (noAMS(G) && !fitMode) {
      const groups2 = []; for (const f of feats) { const g = groups2[groups2.length - 1]; if (g && g.color.toLowerCase() === f[1].toLowerCase()) g.ids.push(f[0]); else groups2.push({ color: f[1], ids: [f[0]] }); }
      const total = Math.max(raise, groups2.length * onLayer(0.4)), step = total / Math.max(1, groups2.length);
      groups2.forEach((g, k) => { const z = onLayer(step * k); bandsUp.push({ z: top0 + z, color: g.color.toLowerCase() }); for (const id of g.ids) tops[id] = onLayer(step * (k + 1)); });
      if (groups2.length === 1 && tops.tex) tops.tex = Math.min(tops.tex, onLayer(0.4));
    } else { for (const f of feats) tops[f[0]] = f[0] === 'tex' ? onLayer(Math.min(0.4, raise)) : raise; }
    const upTo = (cs, id) => (isEmpty(cs) ? null : cs.extrude((tops[id] ?? raise) + 0.2).translate([0, 0, top0 - 0.2]));
    const up = cs => upTo(cs, 'text');
    const groups = new Map(); // loose parts, one piece per colour
    for (const f of loose) { const k = f.color.toLowerCase(); if (!groups.has(k)) groups.set(k, { color: k, labels: [], cs: [] }); const g = groups.get(k); g.labels.push(f.label); g.cs.push(f.cs); }
    const keys = [];
    for (const g of groups.values()) {
      const cs = CS.union(g.cs);
      if (dp > 0.2) body = body.subtract(cs.offset(ptol, 'Round').extrude(dp + 0.2).translate([0, 0, thick - dp]));
      keys.push({ label: `${g.labels.join(' + ')} (${dp > 0.2 ? 'press in' : 'glue on'})`, color: g.color, solid: dp > 0.2 ? cs.extrude(dp + raise).translate([0, 0, thick - dp]) : cs.extrude(raise).translate([0, 0, thick]), pressIn: dp > 0.2 });
    }
    const bodyCol = pstyle === 'sticker' ? scol : G.color;
    const parts = colourParts([{ label: pstyle === 'sticker' ? 'Border' : word, color: bodyCol, solid: body }, backPart, facePart, ...front.filter(f => !loose.includes(f)).map(f => ({ label: f.label, color: f.color, solid: upTo(f.cs, f.id) }))].filter(Boolean));
    const out = { parts, keys, magnets: magMode === 'tape' ? 0 : spots.length };
    if (noAMS(G) && !fitMode && parts.length > 1) {
      const bands = [{ z: 0, color: (backPart ? scol : bodyCol).toLowerCase() }];
      if (backPart) bands.push({ z: backPart.z, color: G.color.toLowerCase() });
      if (facePart) bands.push({ z: thick, color: G.color.toLowerCase() });
      bands.push(...bandsUp);
      out.layers = bands.filter((b, j) => !j || b.color !== bands[j - 1].color);
    } else if (noAMS(G) && parts.length > 1) {
      const bands = [{ z: 0, color: G.color.toLowerCase() }, { z: thick, color: tcol.toLowerCase() }];
      out.layers = bands.filter((b, j) => !j || b.color !== bands[j - 1].color);
    }
    if (magMode === 'inside' && spots.length) out.magnetZ = +(z0 + cavH).toFixed(3);
    if (keep) { out.magnetZ = +(kz0 + kcav).toFixed(3); out.magnets = 1; out.pauseNote = 'Put your keepsake in'; }
    const fb = backPart ? bnd(closing(base.offset(Math.max(1, G.styleW || 3), 'Round'), 2)) : bnd(base);
    out.b = fb; out.w = fb.w; out.h = fb.h;
    return out;
  }


  // ---------------------------------------------------------------- layered plaques
  // A shape built up in stacked colour layers, like a papercut shadow box: a solid base, then layers that
  // each repeat the frame and the words, while little motifs drop out on the way up (some reach one layer,
  // some two or three). Every layer stands on the one below, so it prints flat with no supports, and each
  // layer is one colour: one spool and a swap per layer, or an AMS.
  function layered(G, W) {
    const N = Math.max(2, Math.min(6, G.layers | 0)), bt0 = onLayer(G.baseT), lt = onLayer(G.layerT);
    const H = G.textH, gap = Math.max(0.8, G.gap);
    // the words: a big first line, a smaller second line above or below it
    let l1 = txtCap(G.font, G.line1, H, G.spacing, G.bold), l2 = txtCap(G.font2 || G.font, G.line2, H * G.line2Ratio, 0, G.bold2 ?? G.bold);
    let text = EMPTY();
    if (isEmpty(l2)) text = l1;
    else if (isEmpty(l1)) text = l2;
    else {
      const a = bnd(l1), b = bnd(l2), dy = G.line2At === 'above' ? a.max[1] + H * 0.12 - b.min[1] : a.min[1] - H * 0.12 - b.max[1];
      text = CS.union([l1, l2.translate([a.cx - b.cx + (G.line2Shift || 0) * a.w / 2, dy])]);
    }
    if (isEmpty(text)) { warnFix(W, 'Type some words for the plaque.', null); return []; }
    { const b = bnd(text); text = text.translate([-b.cx, -b.cy]); }
    const tb = bnd(text), fw = Math.max(1.2, G.frameW);
    let base = outlineAround({ ...G, shape: G.shape === 'scallop' || G.shape === 'heart' || G.shape === 'circle' || G.shape === 'square' || G.shape === 'oval' || G.shape === 'hexagon' || G.shape === 'arch' ? G.shape : 'square' }, tb, G.room + fw, text, H);
    // standing in a stand, or on a shelf: a flat bottom edge wide enough to stand on
    if (G.mount === 'stand') {
      const b = bnd(base); let cut = b.min[1];
      for (let y = b.min[1]; y < b.cy; y += 1) {
        const s = base.intersect(CS.square([b.w + 20, 0.6]).translate([b.min[0] - 10, y]));
        if (!isEmpty(s) && bnd(s).w >= Math.min(b.w * 0.42, 70)) { cut = y; break; }
      }
      if (cut > b.min[1]) base = base.intersect(CS.square([b.w + 20, b.h + 20]).translate([b.min[0] - 10, cut]));
    }
    const bb = bnd(base);
    const frame = base.subtract(base.offset(-fw, 'Round'));
    const inner = base.offset(-fw, 'Round');
    // motifs scattered round the words, each kind rising through its own number of layers
    const kinds = (G.decos || []).filter(d => d && d.type && d.type !== 'none' && MOTIFS[d.type]).slice(0, 4);
    const decos = [];
    if (kinds.length && G.count > 0) {
      // tucked: decorations may run past the frame's inner edge, where the frame covers them
      const words = text.offset(gap + G.halo, 'Round');
      const free = (G.tuck ? inner.offset(-1, 'Round') : inner.offset(-gap, 'Round')).subtract(words);
      const fb = bnd(free);
      let seed = (G.seed | 0) * 7919 + 17; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const shapes = new Map();
      const unit = k => {
        if (!shapes.has(k)) {
          const ls = LACE[k] ? makeLace(CS, k) : makeMotif(CS, k), m = CS.union(ls.map(l => l.cs)), b = bnd(m), f = c => c.translate([-b.cx, -b.cy]).scale(1 / Math.max(b.w, b.h));
          // each colour region as you see it from above: later regions sit on top of earlier ones
          const regions = ls.map((l, i) => ({ role: l.role || 'main', cs: f(i < ls.length - 1 ? l.cs.subtract(CS.union(ls.slice(i + 1).map(q => q.cs))) : l.cs) })).filter(r => !isEmpty(r.cs));
          const all = f(m);
          // lace is placed by its plain outline (quick); the pierced shape is only cut once a spot is found
          const sil = LACE[k] ? CS.nonZero(all.toPolygons().filter(ccw)).simplify(0.008) : all;
          shapes.set(k, { all, sil, regions });
        }
        return shapes.get(k);
      };
      // thickened regions may overlap: the later one keeps the shared strip
      const cutRegions = rs => rs.map((r, i) => i < rs.length - 1 ? { ...r, cs: r.cs.subtract(CS.union(rs.slice(i + 1).map(q => q.cs))) } : r).filter(r => !isEmpty(r.cs));
      const want = Math.min(80, G.count | 0);
      // quick tests first: a circle round each motif keeps them apart; the exact outline is checked last
      const polys = free.toPolygons();
      const inside = (x, y) => { let c = 0; for (const P of polys) for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], q = P[j]; if ((a[1] > y) !== (q[1] > y) && x < (q[0] - a[0]) * (y - a[1]) / (q[1] - a[1]) + a[0]) c++; } return c % 2 === 1; };
      const placed = [];
      let turn = 0, miss = 0; // a kind that finds no room after many tries gives way to the next
      for (let tries = 0; decos.length < want && tries < want * 60; tries++) {
        if (++miss > 150) { turn++; miss = 0; }
        const kd = kinds[(decos.length + turn) % kinds.length];
        const s = G.decoSize * (kd.size || 1) * (0.75 + 0.5 * rnd()), r = s * 0.5;
        const x = fb.min[0] + rnd() * fb.w, y = fb.min[1] + rnd() * fb.h;
        if (!inside(x, y) || placed.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + r) * 0.82 + gap)) continue;
        const u = unit(kd.type), rot = (rnd() - 0.5) * 2 * (G.tilt ?? 25), lace = LACE[kd.type];
        const grow = lace ? Math.max(0, (0.9 - s * lace.rib) / 2) : 0; // bars of at least 0.9 mm, about two lines of plastic
        const place = c => { let q = c.scale(s); if (grow > 0.01) q = q.offset(grow, 'Round'); q = q.rotate(rot).translate([x, y]); return G.tuck ? q.intersect(inner) : q; };
        
        const m = place(u.sil);
        if (G.tuck ? m.area() < u.sil.area() * s * s * 0.6 || !isEmpty(m.intersect(words)) : !isEmpty(m.subtract(free))) continue;
        const near = decos.filter((d, i) => Math.hypot(placed[i][0] - x, placed[i][1] - y) < placed[i][2] + r + gap);
        if (near.length && !isEmpty(m.offset(gap, 'Round').intersect(CS.union(near.map(d => d.sil))))) continue;
        decos.push({ cs: lace ? place(u.all).simplify(0.04) : m, sil: m, h: Math.max(1, Math.min(N, kd.layers | 0 || 1)), kind: kd, ki: kinds.indexOf(kd), regions: cutRegions(u.regions.map(r => ({ role: r.role, cs: lace ? place(r.cs).simplify(0.04) : place(r.cs) }))) });
        placed.push([x, y, r]); miss = 0;
      }
      if (decos.length < want * 0.6) warnFix(W, `Only ${decos.length} of ${want} decorations fit. Leave more room round the words, or make them smaller.`, { label: 'More room', set: { 'layered.room': Math.round(G.room * 1.3) } });
    }
    // fixing: a ring hole at the top, keyhole slots or magnets in the base, or a separate stand
    let holes = EMPTY(), holeTab = null;
    if (G.mount === 'hole') {
      const hr = (G.holeD || 4) / 2 + 0.1, rim = 2.6;
      let best = null; for (const poly of base.toPolygons()) for (const v of poly) if (!best || v[1] > best[1] + 0.4 || (Math.abs(v[1] - best[1]) <= 0.4 && Math.abs(v[0] - bb.cx) < Math.abs(best[0] - bb.cx))) best = v;
      if (G.shape === 'heart') best = [bb.cx, bnd(base.intersect(CS.square([2, bb.h + 20]).translate([bb.cx - 1, bb.min[1] - 10]))).max[1]]; // the dip at the top of a heart
      const c = [best[0], best[1] + hr * 1.2];
      holeTab = CS.circle(hr + rim, 48).translate(c);
      base = closing(base.add(holeTab), 2.5);
      holes = CS.circle(hr, 40).translate(c);
    }
    const kA = onLayer(1.6), kB = onLayer(3.4), hr2 = (G.headD || 8) / 2 + 0.3, sh = 2.25;
    let keyAt = [], spots = [];
    if (G.mount === 'keyhole') keyAt = spotsIn(inner.offset(-(hr2 + 2), 'Round'), bb.w > 90 ? [[bb.cx - bb.w * 0.25, bb.cy + bb.h * 0.15], [bb.cx + bb.w * 0.25, bb.cy + bb.h * 0.15]] : [[bb.cx, bb.cy + bb.h * 0.15]], hr2 * 3);
    const mr = (G.magD || 10) / 2 + 0.15;
    if (G.mount === 'magnet') spots = spotsIn(inner.offset(-(mr + 1.6), 'Round'), bb.w > 90 ? [[bb.cx - bb.w * 0.25, bb.cy], [bb.cx + bb.w * 0.25, bb.cy]] : [[bb.cx, bb.cy]], 2 * mr + 2);
    const bt = Math.max(bt0, keyAt.length ? onLayer(kA + kB + 1) : 0, spots.length ? onLayer((G.magT || 2) + 0.2 + 0.6) : 0);
    let baseS = base.subtract(holes).extrude(bt);
    if (keyAt.length) {
      const slotL = hr2 * 2.2;
      baseS = baseS.subtract(MF.union(keyAt.map(p => {
        const a = CS.union([CS.circle(hr2, 40), CS.nonZero([[[-sh, 0], [sh, 0], [sh, slotL], [-sh, slotL]]]), CS.circle(sh, 24).translate([0, slotL])]).translate(p);
        const b = CS.union([CS.circle(hr2, 40), CS.nonZero([[[-hr2, 0], [hr2, 0], [hr2, slotL], [-hr2, slotL]]]), CS.circle(hr2, 40).translate([0, slotL])]).translate(p);
        return MF.union([a.extrude(kA + 0.01).translate([0, 0, -0.01]), b.extrude(kB).translate([0, 0, kA])]);
      })));
    }
    if (spots.length) baseS = baseS.subtract(MF.union(spots.map(p => MF.cylinder(onLayer((G.magT || 2) + 0.2) + 0.01, mr, mr, 48).translate([p[0], p[1], -0.01]))));
    // the layers
    const cols = G.colors || [];
    const col = i => (cols[i] || cols[cols.length - 1] || '#ffffff').toLowerCase();
    const tH = Math.max(1, Math.min(N, G.textLayers || N)), fH = Math.max(1, Math.min(N, G.frameLayers || N));
    const fit = G.printMode === 'fit', ams = G.printMode === 'ams';
    // decorations: in the layer colours (works everywhere), all in one colour, or each in its own colours
    let dc = G.decoColors === 'one' ? 'own' : G.decoColors || 'layer'; // 'one' was an earlier all-one-colour choice
    if (dc !== 'layer' && !fit && !ams && decos.length) {
      warnFix(W, 'Decorations in their own colours need fit-together pieces or an AMS: with one spool they take the layer colours.', { label: 'Use fit-together pieces', set: { 'layered.printMode': 'fit' } });
      dc = 'layer';
    }
    // each kind of decoration: in one colour, or in its own several colours (a flower with a yellow middle)
    const kindName = d => (MOTIFS[d.kind.type]?.label || 'Decoration').replace(' (1 color)', '');
    const decoBits = d => {
      const M = MOTIFS[d.kind.type], name = kindName(d);
      if (dc === 'layer') return [{ color: col(d.h), cs: d.cs, label: name, group: `k${d.ki}` }];
      const multi = (d.kind.style || ((M?.roles.length || 1) > 1 ? 'multi' : 'one')) === 'multi' && d.regions.length > 1;
      if (!multi) return [{ color: (d.kind.color || (G.decoColors === 'one' && G.decoColor) || M?.colors?.main || col(d.h)).toLowerCase(), cs: d.cs, label: name, group: `k${d.ki}` }];
      return d.regions.map(r => ({ color: (d.kind.colors?.[r.role] || M?.colors?.[r.role] || col(d.h)).toLowerCase(), cs: r.cs, label: r.role === 'main' ? name : `${name} detail`, group: `k${d.ki}${r.role}` }));
    };
    const textCS = text.intersect(inner.offset(0.01));
    const pc = { id: 'layered', label: 'Layered plaque', parts: null, R: I4, explode: [0, 0, 0], magnets: spots.length };
    let extra = [];
    if (fit) {
      // fit-together: each raised element prints flat in the colour of its top layer, and presses into a pocket
      // in the base. Elements in the base's colour print with the base.
      const els = [{ label: 'Frame', color: col(fH), cs: frame, h: fH }, { label: 'Words', color: col(tH), cs: textCS, h: tH }];
      for (const d of decos) for (const bit of decoBits(d)) els.push({ label: bit.label, group: bit.group, color: bit.color, cs: bit.cs, h: d.h, fill: !!LACE[d.kind.type] });
      const same = els.filter(e => e.color === col(0)), other = els.filter(e => e.color !== col(0));
      let body = baseS;
      if (same.length) body = MF.union([body, ...same.map(e => e.cs.subtract(holes).extrude(e.h * lt).translate([0, 0, bt]))]);
      // openwork sits in one open pocket of its whole outline, not round dozens of tiny posts
      const fillOk = !same.some(e => e.fill);
      const front = other.map(e => ({ label: e.label, group: e.group, fill: e.fill && fillOk, color: e.color, solid: e.cs.subtract(holes).extrude(e.h * lt).translate([0, 0, bt]) }));
      const depth = Math.min(Math.max(0, G.pocket ?? 1.2), Math.max(0, bt - 0.8));
      const got = glueOn({ label: 'Base', color: col(0), solid: body }, front, MF.cube([1, 1, 1]).translate([0, 0, -500]), I4, 'layered', [0, 0, 6], depth > 0.2 ? { depth: onLayer(depth), tol: Math.max(0.05, G.pocketTol ?? 0.1) } : null);
      if (got) { pc.parts = got[0].parts; extra = got.slice(1); for (const e of extra) if (!/^(Frame|Words)/.test(e.label)) e.ownPlate = true; } // each kind of decoration, and each of its colours, on its own plate
      else pc.parts = [{ label: 'Base', color: col(0), solid: body }];
    } else {
      const items = [{ label: 'Base', color: col(0), solid: baseS }];
      for (let k = 1; k <= N; k++) {
        const on = [];
        if (fH >= k) on.push(frame);
        if (tH >= k) on.push(textCS);
        if (dc === 'layer') for (const d of decos) if (d.h >= k) on.push(d.cs);
        if (!on.length) continue;
        const cs = CS.union(on).subtract(holes);
        items.push({ label: `Layer ${k}`, color: col(k), solid: cs.extrude(lt).translate([0, 0, bt + (k - 1) * lt]) });
      }
      if (dc !== 'layer') for (const d of decos) for (const bit of decoBits(d)) items.push({ label: bit.label, color: bit.color, solid: bit.cs.subtract(holes).extrude(d.h * lt).translate([0, 0, bt]) });
      pc.parts = colourParts(items);
      if (!ams && pc.parts.length > 1) {
        const bands = [{ z: 0, color: col(0) }];
        for (let k = 1; k <= N; k++) bands.push({ z: bt + (k - 1) * lt, color: col(k) });
        pc.layers = bands.filter((b, j) => !j || b.color !== bands[j - 1].color);
      }
    }
    const pieces = [pc, ...extra];
    if (G.mount === 'stand') { // a foot with a slot leaning back 12°, so the plaque stands on a shelf
      const total = bt + N * lt, tol = Math.max(0.15, G.tol || 0.25), flat = bnd(base.intersect(CS.square([bb.w + 20, 1]).translate([bb.min[0] - 10, bb.min[1]])));
      const L = Math.max(40, Math.min(flat.w * 0.9, 120)), D = Math.max(36, total * 3 + 16), Hs = 12, sd = 9;
      let foot = roundRect(L, D, 6).extrude(Hs);
      const slot = MF.cube([L + 2, total + 2 * tol, 40], true).rotate([-12, 0, 0]).translate([0, 0, Hs - sd + 20 * Math.cos(12 * Math.PI / 180)]);
      foot = foot.subtract(slot);
      pieces.push({ id: 'layeredstand', label: 'Stand', parts: [{ label: 'Stand', color: (G.standColor || col(0)).toLowerCase(), solid: foot.translate([bb.cx, bb.min[1] - D / 2 - 12, 0]) }], R: I4, explode: [0, 0, 0] });
    }
    return pieces;
  }

  // ---------------------------------------------------------------- build + lay out on plates
  let birthB = null, extrasB = null;
  function build(st) {
    const t0 = performance.now();
    const W = [], product = st.product, it = st[product];
    let pieces;
    if (product === 'organizer') pieces = organizer(it, W);
    else if (product === 'shelf') pieces = shelf(it, st, W);
    else if (product === 'pot') pieces = pot(it, W);
    else if (product === 'rain') pieces = rain(it, W);
    else if (product === 'bookend') pieces = bookend(it, W);
    else if (product === 'party') pieces = party(it, W);
    else if (PLAQUES.includes(product)) pieces = plaque(it, W, product);
    else if (product === 'layered') pieces = layered(it, W);
    else if (product === 'secret' || product === 'projector' || product === 'sprinkler') pieces = (extrasB ||= createExtras({ CS, MF, txt, txtCap, roundRect, fillHoles, onLayer, I4, EMPTY, isEmpty, bnd, motifCS, cloudShape, rainHoles }))[product](it, W);
    else if (product === 'birth') pieces = (birthB ||= createBirth({ CS, MF, txt, txtCap, roundRect, fillHoles, colourParts, onLayer, I4, EMPTY, isEmpty, bnd, spotsIn })).birth(it, W, st);
    else pieces = keychain(it, W);
    pieces = pieces.filter(p => p.parts.length);

    const bedW = st.fit.bedW, bedD = st.fit.bedD, EM = 6, gap = product === 'keychain' || product === 'party' || product === 'layered' || product === 'birth' || PLAQUES.includes(product) ? 4 : 8;
    const printH = st.fit.bedH || 250;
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
    // Pieces whose colours change by height print with one filament and pauses: no purge tower.
    for (const x of items) { const k = x.pc.ownPlate ? 'own:' + x.pc.id : x.pc.layers ? 'layers:' + x.pc.layers.map(l => `${l.color}@${l.z.toFixed(2)}`).join('>') : x.pc.parts.map(p => p.color.toLowerCase()).sort().join('+'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
    // Two-colour pieces keep a strip on the right free for the purge (wipe) tower.
    const TW = 42, TD = 58;
    let plateNo = 0;
    for (const [key, list] of groups) {
      const multi = !key.startsWith('layers:') && key.includes('+');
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
    const result = { pieces: [], plates: plateNo, towers, warnings: W, fixes: W.fixes || [], placements: [], product, view: product === 'keychain' || product === 'party' || product === 'layered' || product === 'birth' || PLAQUES.includes(product) ? 'flat' : 'front', pauses: {}, noAMS: noAMS(it) };
    const transfer = [];
    let ams = 0;
    for (const x of items) {
      const pc = x.pc, bb = x.bb;
      const T = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x.px - bb.min[0], x.py - bb.min[1], -bb.min[2], 1];
      const print = mul(T, x.R);
      if (pc.parts.length > 1 && !pc.layers) ams = Math.max(ams, pc.parts.length);
      if (pc.layers) result.pauses[x.plate] = pc.layers; // pieces on one plate share their layer colours
      if (pc.magnetZ) (result.magnetPauses ||= {})[x.plate] = { z: pc.magnetZ, color: (pc.layers ? pc.layers.filter(l => l.z < pc.magnetZ).pop().color : pc.parts[0].color).toLowerCase(), n: pc.magnets, note: pc.pauseNote || '' };
      result.pieces.push({
        id: pc.id, label: pc.label, asm: { lamp: pc.explode }, splitDir: null, plate: x.plate, print, rot: 0, settings: pc.settings || null, layers: pc.layers || null, glued: !!pc.glued, magnets: pc.magnets || 0, noMark: !!pc.noMark,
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
