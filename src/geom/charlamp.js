// Character lamp: a hollow figure (Santa, a bunny, …) that stands on a base holding the LED puck.
// Light shines out through cut-outs in its front. Three pieces, each printed flat without supports:
//   shell  - the front with the cut-outs and the side wall, printed face down (the wall grows straight up)
//   back   - a flat lid with a plug ring that presses into the back of the shell
//   base   - a block with the puck pocket, a cable slot and a lip the open bottom of the shell sits on
// With "One multi-colour print" (AMS) the front is painted in the figure's colour zones.
// Coordinates: X right, Y back, Z up; the figure is drawn in X-Z and faces -Y.
import { CHARACTERS, shapes } from './characters.js';
import { warnFix } from './build.js';

const R_FACE_DOWN = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]; // (x, y, z) -> (x, -z, y): the front (min y) on the bed
const R_BACK_DOWN = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1]; // (x, y, z) -> (x, z, -y): the back (max y) on the bed
const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(A, B) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += A[k * 4 + r] * B[c * 4 + k];
  return o;
}

export function createCharacterLamp(M) {
  const { CrossSection: CS, Manifold: MF } = M;
  const g = shapes(CS);
  const drawn = new Map(); // figure id -> drawing at its own scale (polygons), cached

  function drawing(id) {
    if (!drawn.has(id)) {
      const c = CHARACTERS[id] || CHARACTERS.santa, d = c.draw(g);
      drawn.set(id, { body: d.body.toPolygons(), cuts: d.cuts.toPolygons(), zones: d.zones.map(z => ({ key: z.key, polys: z.cs.toPolygons() })), top: d.body.bounds().max[1] });
    }
    return drawn.get(id);
  }
  // Outlines for the GUI's figure cards.
  function icons() {
    const out = {};
    for (const id of Object.keys(CHARACTERS)) { const d = drawing(id); out[id] = { body: d.body, cuts: d.cuts, top: d.top }; }
    return out;
  }

  // Figure outline in X-Y (y = up), scaled to its height, on a plinth wide enough for the base.
  function figure(L, warnings) {
    const C = L.char, d = drawing(C.kind), s = C.height / d.top;
    const sc = polys => CS.nonZero(polys).scale([s, s]);
    const t = L.wall, tol = L.tol;
    const Wb = Math.max(C.plinth || 0, L.kit.puckD + 2 * (t + tol + 2.4) + 3);   // the plinth: the lip and the puck fit inside it
    const plinthH = 14;
    const body = sc(d.body).add(CS.square([Wb, plinthH]).translate([-Wb / 2, 0])).subtract(CS.square([4000, 100]).translate([-2000, -100]));
    // cut-outs stay clear of the edge, so the front stays in one piece
    let cuts = sc(d.cuts).intersect(body.offset(-(t + 1.6), 'Round'));
    const zones = d.zones.map(z => ({ key: z.key, cs: sc(z.polys) }));
    if (s < 0.75) warnFix(warnings, 'This figure is small, so its finest cut-outs are tiny. Make it taller for crisper details.', { label: 'Make it taller', set: { 'lamp.char.height': Math.ceil(d.top * 0.85) } });
    return { body, cuts, zones, Wb, plinthH, s };
  }

  function build(st) {
    const t0 = performance.now();
    const L = st.lamp, C = L.char, warnings = [];
    const t = L.wall, tol = L.tol, D = C.depth, lipH = 5;
    const { body, cuts, zones, Wb } = figure(L, warnings);
    const ams = C.printMode === 'ams';
    const bodyColor = L.sleeveColor, baseColor = L.baseColor || bodyColor;
    const info = CHARACTERS[C.kind] || CHARACTERS.santa;
    const zoneColor = k => (C.colors && C.colors[k]) || info.zones[k]?.color || bodyColor;

    // X-Y outline -> X-Z solid between y0 and y1 (Y back)
    const slab = (cs, y0, y1) => cs.extrude(y1 - y0).rotate([90, 0, 0]).translate([0, y1, 0]);
    const inner = body.offset(-t, 'Round', 2, 48);
    const floor = CS.square([Wb - 2 * t, t + 0.02]).translate([-(Wb - 2 * t) / 2, -0.01]); // the open bottom
    if (inner.area() < 1) throw new Error('figure too small');

    // ---------- the shell: front panel + side wall ----------
    let front = body.subtract(cuts);
    const partsOf = front.decompose();
    if (partsOf.length > 1) { // a loose island would fall out: keep the main piece
      partsOf.sort((a, b) => b.area() - a.area());
      front = partsOf[0];
      warnFix(warnings, 'Some cut-outs met and left a loose bit, which was filled in.', { info: true });
    }
    const ring = body.subtract(inner).subtract(floor);
    const wall = slab(ring, -D / 2 + t, D / 2 - t);
    const shellParts = [];
    if (ams && zones.length) {
      let rest = front, later = CS.union([]);
      const painted = [];
      for (let k = zones.length - 1; k >= 0; k--) { // later zones lie on top
        const z = zones[k].cs.intersect(front).subtract(later);
        later = later.add(zones[k].cs);
        if (z.area() > 1) painted.unshift({ key: zones[k].key, cs: z });
      }
      for (const p of painted) rest = rest.subtract(p.cs);
      shellParts.push({ id: 'shell', label: info.label, color: bodyColor, solid: slab(rest, -D / 2, -D / 2 + t).add(wall) });
      for (const p of painted) shellParts.push({ id: 'zone-' + p.key, label: info.zones[p.key]?.label || p.key, color: zoneColor(p.key), solid: slab(p.cs, -D / 2, -D / 2 + t) });
    } else shellParts.push({ id: 'shell', label: info.label, color: bodyColor, solid: slab(front, -D / 2, -D / 2 + t).add(wall) });

    // ---------- the back lid with its plug ring ----------
    const plugO = body.offset(-(t + tol), 'Round', 2, 48), plugI = plugO.offset(-2, 'Round', 2, 48);
    let plug = plugO.subtract(plugI).subtract(CS.square([4000, t + lipH + 1.5]).translate([-2000, -1]));
    let back = slab(body.subtract(C.backCuts ? cuts.mirror([1, 0]).intersect(body.offset(-(t + 4), 'Round')) : CS.union([])), D / 2 - t, D / 2);
    if (plug.area() > 1) back = back.add(slab(plug, D / 2 - t - 5, D / 2 - t));

    // ---------- the base ----------
    const flare = L.base.flare, hb = Math.max(L.kit.puckH + 4, Math.min(L.base.height, 30));
    const round = r => CS.square([Wb + 2 * flare - 2 * r, D + 2 * flare - 2 * r], true).offset(r, 'Round', 2, 32);
    const open = CS.square([Wb - 2 * t, D - 2 * t], true);
    const lipO = open.offset(-tol), lipI = lipO.offset(-2.4);
    let base = round(Math.min(8, flare + 4)).extrude(hb).add(lipO.subtract(lipI).extrude(lipH).translate([0, 0, hb]));
    const pocketZ = hb - L.kit.puckH - 0.4;
    base = base.subtract(CS.circle(L.kit.puckD / 2 + tol, 128).extrude(lipH + L.kit.puckH + 2).translate([0, 0, pocketZ]));
    const cw = L.base.cableW, reach = D / 2 + flare + 5;
    if (L.base.cable !== 'none') {
      if (L.base.cable === 'side') base = base.subtract(CS.square([cw, reach]).translate([-cw / 2, 0]).extrude(hb + lipH).translate([0, 0, pocketZ]));
      else {
        const ch = Math.min(L.base.cableH, pocketZ - 1.2);
        base = base.subtract(CS.square([cw, reach]).translate([-cw / 2, 0]).extrude(ch + 0.01).translate([0, 0, -0.01]));
        base = base.subtract(CS.circle(Math.max(cw / 2 + 1, 5), 48).extrude(pocketZ + 1).translate([0, 0, -0.5]));
      }
    }
    const H = C.height;
    const comZ = hb + H * 0.45, needR = 0.31 * comZ, haveR = Math.min(Wb, D) / 2 + flare;
    if (haveR < needR) warnFix(warnings, 'This figure is tall for its base and could tip over. Make the base wider or the figure deeper.', { label: 'Widen the base', set: { 'lamp.base.flare': Math.min(30, Math.ceil(needR - Math.min(Wb, D) / 2)) } });

    // ---------- pieces in assembled position ----------
    const noSup = { enable_support: '0' };
    const up = s => s.translate([0, 0, hb]);
    const pieces = [
      { id: 'base', label: 'Base', R: I4, parts: [{ id: 'base', label: 'Base', color: baseColor, solid: base }], explode: [0, 0, -0.3 * H], settings: noSup },
      { id: 'shell', label: ams && shellParts.length > 1 ? `${info.label} (front, multi-colour)` : `${info.label} (front)`, R: R_FACE_DOWN, parts: shellParts.map(p => ({ ...p, solid: up(p.solid) })), explode: [0, -1.1 * D, 0], settings: noSup },
      { id: 'back', label: 'Back lid', R: R_BACK_DOWN, parts: [{ id: 'back', label: 'Back lid', color: bodyColor, solid: up(back) }], explode: [0, 1.1 * D, 0], settings: noSup },
    ];
    const printH = st.fit.bedH || 250;
    if (D > printH) warnFix(warnings, `The figure is deeper than your printer can print (${printH} mm).`, { label: 'Make it fit', set: { 'lamp.char.depth': printH - 5 } });

    // ---------- plates: pieces of one colour share a plate; a multi-colour piece gets its own ----------
    const bedW = st.fit.bedW, bedD = st.fit.bedD, EM = 6, gap = 8, TW = 42, TD = 58;
    const items = pieces.map(pc => {
      const rot = MF.union(pc.parts.map(p => p.solid)).transform(pc.R);
      const bb = rot.boundingBox();
      return { pc, bb, w: bb.max[0] - bb.min[0], h: bb.max[1] - bb.min[1], multi: pc.parts.length > 1 };
    });
    for (const it of items) {
      const room = (it.multi ? bedW - TW - 6 : bedW) - 2 * EM;
      if (it.w > room || it.h > bedD - 2 * EM) warnFix(warnings, `The ${it.pc.label.toLowerCase()} (${it.w.toFixed(0)} × ${it.h.toFixed(0)} mm) is bigger than the print bed.`, { label: 'Make it fit', set: { 'lamp.char.height': Math.floor(C.height * Math.min(room / it.w, (bedD - 2 * EM) / it.h) * 0.97) } });
    }
    const groups = new Map();
    for (const it of items) { const k = it.multi ? 'multi:' + it.pc.id : it.pc.parts[0].color.toLowerCase(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); }
    let plateNo = 0;
    for (const list of groups.values()) {
      list.sort((a, b) => b.h - a.h);
      let x = EM, y = EM, rowH = 0;
      for (const it of list) {
        if (x + it.w > bedW - EM && x > EM) { y += rowH + gap; x = EM; rowH = 0; }
        if (y + it.h > bedD - EM && y > EM) { plateNo++; x = EM; y = EM; rowH = 0; }
        it.plate = plateNo; it.px = x; it.py = y;
        x += it.w + gap; rowH = Math.max(rowH, it.h);
      }
      plateNo++;
    }
    const towers = Array(plateNo).fill(null);
    for (let p = 0; p < plateNo; p++) {
      const on = items.filter(it => it.plate === p); if (!on.length) continue;
      const multi = on.some(it => it.multi);
      const x1 = Math.max(...on.map(it => it.px + it.w)), y1 = Math.max(...on.map(it => it.py + it.h));
      const dx = Math.max(0, ((multi ? bedW - TW - 12 : bedW) - x1 - EM) / 2), dy = Math.max(0, (bedD - y1 - EM) / 2);
      for (const it of on) { it.px += dx; it.py += dy; }
      if (multi) towers[p] = [bedW - EM - TW, Math.max(EM, (bedD - TD) / 2)];
    }

    // ---------- serialize ----------
    const result = { pieces: [], plates: plateNo, towers, warnings, fixes: warnings.fixes || [], placements: [], product: 'lamp' };
    const transfer = [];
    for (const it of items) {
      const pc = it.pc, bb = it.bb;
      const print = mul([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, it.px - bb.min[0], it.py - bb.min[1], -bb.min[2], 1], pc.R);
      result.pieces.push({
        id: pc.id, label: pc.label, asm: { lamp: pc.explode }, splitDir: null, plate: it.plate, print, rot: 0, settings: pc.settings,
        parts: pc.parts.map(p => {
          const mesh = p.solid.getMesh(), np = mesh.numProp;
          let pos = mesh.vertProperties;
          if (np !== 3) { const q = new Float32Array(pos.length / np * 3); for (let k = 0, j = 0; k < pos.length; k += np, j += 3) { q[j] = pos[k]; q[j + 1] = pos[k + 1]; q[j + 2] = pos[k + 2]; } pos = q; }
          else pos = new Float32Array(pos);
          const idx = new Uint32Array(mesh.triVerts);
          transfer.push(pos.buffer, idx.buffer);
          return { id: p.id, label: p.label, color: p.color, layer: 0, glow: false, positions: pos, indices: idx, volume: p.solid.volume() };
        }),
      });
    }
    const all = MF.union(pieces.flatMap(p => p.parts.map(q => q.solid))).boundingBox();
    result.size = [all.max[0] - all.min[0], all.max[1] - all.min[1], all.max[2] - all.min[2]];
    result.lamp = { minScale: 0, baseTop: hb, height: H, glow: null, width: result.size[0], depth: result.size[1], character: true };
    result.depth = 10;
    result.ms = Math.round(performance.now() - t0);
    return { result, transfer };
  }

  return { build, icons };
}
