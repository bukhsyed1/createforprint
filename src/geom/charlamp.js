// Character lamps: a figure that stands on a base holding the LED puck. Several styles share the base,
// the plate layout and the export:
//   cutout   - a hollow flat figure; light shines through cut-outs in its front (front shell + back lid)
//   layered  - a cartoon plaque built from stacked colour layers, on a smaller glowing box (a halo lamp)
//   house    - a gingerbread house with glowing windows, icing and candies   (./figures/house.js)
//   cone     - a gnome / Santa / snowman cone with a beard, stars and a door (./figures/cone.js)
//   round    - a hollow figure of smooth rounded shapes that glows through its wall (./figures/round.js)
// Every style returns its pieces standing on z = 0, the outline of its open bottom (the base's lip fits
// in it) and the footprint the base needs. Coordinates: X right, Y back, Z up; figures face -Y.
import { CHARACTERS, shapes } from './characters.js';
import { warnFix } from './build.js';
import { buildHouse } from './figures/house.js';
import { buildCone } from './figures/cone.js';
import { buildRound } from './figures/round.js';

export const R_FACE_DOWN = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]; // (x, y, z) -> (x, -z, y): the front (min y) on the bed
export const R_BACK_DOWN = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1]; // (x, y, z) -> (x, z, -y): the back (max y) on the bed
export const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(A, B) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += A[k * 4 + r] * B[c * 4 + k];
  return o;
}
const NO_SUP = { enable_support: '0' };

export function createCharacterLamp(M) {
  const { CrossSection: CS, Manifold: MF } = M;
  const g = shapes(CS);
  const drawn = new Map(); // figure id -> its drawing (polygons), cached

  function drawing(id) {
    if (!drawn.has(id)) {
      const c = CHARACTERS[id] || CHARACTERS.santa, d = c.draw(g);
      drawn.set(id, {
        body: d.body.toPolygons(), cuts: (d.cuts || CS.union([])).toPolygons(), top: d.body.bounds().max[1],
        zones: (d.zones || []).map(z => ({ key: z.key, polys: z.cs.toPolygons(), h: z.h })),
        icon: (d.icon || []).map(z => ({ key: z.key, polys: z.cs.toPolygons() })),
        lines: d.lines ? d.lines.toPolygons() : null, // drawn ink lines: grooves in the colour layers that show the outline colour
      });
    }
    return drawn.get(id);
  }
  // Outlines for the GUI's figure cards: the silhouette, the lit cut-outs and a few colour patches.
  function icons() {
    const out = {};
    for (const id of Object.keys(CHARACTERS)) {
      try { const d = drawing(id); out[id] = { body: d.body, cuts: d.cuts, top: d.top, zones: [...d.zones, ...d.icon].map(z => ({ key: z.key, polys: z.polys })) }; }
      catch (e) { console.warn('icon', id, e); }
    }
    return out;
  }

  // X-Y outline (y = up) -> X-Z solid between y0 and y1 (Y back)
  const slab = (cs, y0, y1) => cs.extrude(y1 - y0).rotate([90, 0, 0]).translate([0, y1, 0]);

  // ---------------------------------------------------------------- cutout and layered figures
  function flatFigure(ctx) {
    const { L, C, info, warnings, ams } = ctx;
    const d = drawing(C.kind), s = C.height / d.top, t = L.wall, tol = L.tol, D = C.depth, lipH = 5;
    const sc = polys => CS.nonZero(polys).scale([s, s]);
    const Wb = L.kit.puckD + 2 * (t + tol + 2.4) + 3; // the plinth: the lip and the puck fit inside it
    const layered = info.style === 'layered';
    const art = sc(d.body).subtract(CS.square([4000, 100]).translate([-2000, -100]));
    // A layered figure is a plaque in front of a smaller box, so light spills out around it as a halo.
    const halo = layered ? Math.max(4, C.halo ?? 7) : 0;
    let body = (layered ? art.offset(-halo, 'Round', 2, 48) : art).add(CS.square([Wb, 14]).translate([-Wb / 2, 0])).subtract(CS.square([4000, 100]).translate([-2000, -100]));
    const parts = body.decompose(); // keep the biggest piece if a thin bit fell off when shrinking
    if (parts.length > 1) { parts.sort((a, b) => b.area() - a.area()); body = parts[0]; }
    const inner = body.offset(-t, 'Round', 2, 48);
    if (inner.area() < 1) throw new Error('figure too small');
    const floor = CS.square([Wb - 2 * t, t + 0.02]).translate([-(Wb - 2 * t) / 2, -0.01]);
    let cuts = sc(d.cuts).intersect(body.offset(-(t + 1.6), 'Round'));
    if (s < 0.75) warnFix(warnings, 'This figure is small, so its finest details are tiny. Make it taller for crisper details.', { label: 'Make it taller', set: { 'lamp.char.height': Math.ceil(d.top * 0.85) } });
    const pieces = [];
    const ring = body.subtract(inner).subtract(floor);

    if (!layered) {
      let front = body.subtract(cuts);
      const fp = front.decompose();
      if (fp.length > 1) { fp.sort((a, b) => b.area() - a.area()); front = fp[0]; warnFix(warnings, 'Some cut-outs met and left a loose bit, which was filled in.', { info: true }); }
      const wall = slab(ring, -D / 2 + t, D / 2 - t);
      const zones = d.zones.map(z => ({ key: z.key, cs: sc(z.polys) }));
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
        shellParts.push({ id: 'shell', label: info.label, color: ctx.bodyColor, solid: slab(rest, -D / 2, -D / 2 + t).add(wall) });
        for (const p of painted) shellParts.push({ id: 'zone-' + p.key, label: info.zones[p.key]?.label || p.key, color: ctx.colorOf(p.key), solid: slab(p.cs, -D / 2, -D / 2 + t) });
      } else shellParts.push({ id: 'shell', label: info.label, color: ctx.bodyColor, solid: slab(front, -D / 2, -D / 2 + t).add(wall) });
      pieces.push({ id: 'shell', label: shellParts.length > 1 ? `${info.label} (front, multi-colour)` : `${info.label} (front)`, R: R_FACE_DOWN, parts: shellParts, explode: [0, -1.1 * D, 0] });
    } else {
      // the box: front and side wall in one, printed face down; the plaque presses onto its front
      const pegs = [];
      const pb = inner.offset(-6, 'Round').bounds();
      for (const [fx, fy] of [[0.25, 0.3], [0.75, 0.3], [0.5, 0.75]]) {
        const x = pb.min[0] + (pb.max[0] - pb.min[0]) * fx, y = pb.min[1] + (pb.max[1] - pb.min[1]) * fy;
        if (inner.offset(-5).intersect(CS.circle(0.5, 8).translate([x, y])).area() > 0.1) pegs.push([x, y]);
      }
      const holes = CS.union(pegs.map(([x, y]) => CS.circle(2 + tol, 32).translate([x, y])));
      const front = body.subtract(holes).subtract(cuts);
      const wall = slab(ring, -D / 2 + t, D / 2 - t);
      pieces.push({ id: 'shell', label: `${info.label} (glow box)`, R: R_FACE_DOWN, parts: [{ id: 'shell', label: 'Glow box', color: C.boxColor || '#ffffff', solid: slab(front, -D / 2, -D / 2 + t).add(wall) }], explode: [0, -0.3 * D, 0] });
      // the plaque: stacked colour layers, printed face up; each colour's top sits at its own height
      const ink = d.lines ? sc(d.lines) : CS.union([]);
      const base = C.plaque ?? 3, zones = d.zones.map(z => ({ key: z.key, cs: sc(z.polys).offset(-0.8, 'Round').subtract(ink).intersect(art), h: z.h }));
      const stack = [{ key: 'outline', cs: art, h: 0 }, ...zones].sort((a, b) => a.h - b.h);
      const layerH = C.layerStep ?? 1.2;
      const plaqueParts = [], layers = [];
      let covered = CS.union([]);
      // the plaque is solid from its back up to each zone's own top; work from the highest zone down
      const tops = stack.map((z, i) => ({ ...z, top: base + i * layerH }));
      for (let i = tops.length - 1; i >= 0; i--) {
        const z = tops[i], area = z.cs.subtract(covered);
        covered = covered.add(z.cs);
        if (area.area() < 0.5) continue;
        const col = z.key === 'outline' ? (C.colors?.outline || info.outline || '#22252b') : ctx.colorOf(z.key);
        plaqueParts.push({ id: 'layer-' + z.key, label: z.key === 'outline' ? 'Outline' : info.zones[z.key]?.label || z.key, color: col, solid: area.extrude(z.top), top: z.top });
      }
      // printed face up: the plaque's back on the bed, front towards +z; assembled it stands at the box front
      // blind holes in the plaque's back for the pins that hold it on the box
      const pinHoles = pegs.length ? CS.union(pegs.map(([x, y]) => CS.circle(2 + tol / 2, 32).translate([x, y]))).extrude(3.2).translate([0, 0, -0.01]) : null;
      const flat = plaqueParts.map(p => ({ ...p, solid: pinHoles ? p.solid.subtract(pinHoles) : p.solid }));
      const stand = s => s.rotate([90, 0, 0]).translate([0, -D / 2, 0]); // z (out of the plaque) -> -y
      const sorted = [...tops].filter(z => plaqueParts.some(p => p.id === 'layer-' + z.key)).sort((a, b) => a.top - b.top);
      for (const z of sorted) {
        const col = plaqueParts.find(p => p.id === 'layer-' + z.key).color;
        if (!layers.length || layers[layers.length - 1].color !== col) layers.push({ z: layers.length ? z.top - layerH : 0, color: col });
      }
      const swap = !ams && layers.length > 1;
      pieces.push({
        id: 'plaque', label: `${info.label} (layered front${ams ? ', multi-colour' : ''})`, R: R_BACK_DOWN, explode: [0, -1.3 * D, 0],
        parts: swap ? [{ id: 'plaque', label: info.label, color: layers[0].color, solid: MF.union(flat.map(p => p.solid)) }].map(p => ({ ...p, solid: stand(p.solid) }))
          : flat.map(p => ({ id: p.id, label: p.label, color: p.color, solid: stand(p.solid) })),
        layers: swap ? layers : null,
      });
      // pins: printed standing, pushed through the box front into the plaque
      if (pegs.length) pieces.push({ id: 'pins', label: 'Pins', R: I4, explode: [0, -0.6 * D, 0],
        parts: [{ id: 'pins', label: 'Pins', color: C.boxColor || '#ffffff', solid: MF.union(pegs.map(([x, y], k) => CS.circle(2, 32).extrude(3 + t + 0.6).translate([x, -D / 2 + t + 0.6, y]).rotate([0, 0, 0]))) }],
        pinsFlat: true });
    }
    // the back lid with its plug ring
    const plugO = body.offset(-(t + tol), 'Round', 2, 48), plugI = plugO.offset(-2, 'Round', 2, 48);
    const plug = plugO.subtract(plugI).subtract(CS.square([4000, t + lipH + 1.5]).translate([-2000, -1]));
    const backCuts = C.backCuts || layered ? cuts.add(layered ? starField(inner.offset(-4, 'Round'), 14 * s) : CS.union([])).mirror([1, 0]).intersect(body.offset(-(t + 4), 'Round')) : CS.union([]);
    let back = slab(body.subtract(backCuts), D / 2 - t, D / 2);
    if (plug.area() > 1) back = back.add(slab(plug, D / 2 - t - 5, D / 2 - t));
    pieces.push({ id: 'back', label: 'Back lid', R: R_BACK_DOWN, parts: [{ id: 'back', label: 'Back lid', color: layered ? (C.boxColor || '#ffffff') : ctx.bodyColor, solid: back }], explode: [0, 1.1 * D, 0] });
    const open = CS.square([Wb - 2 * t, D - 2 * t], true);
    const foot = CS.square([Wb, D], true);
    return { pieces, open, foot, H: art.bounds().max[1], depth: D };
  }
  // small stars spread over an area, for light to shine through the back of the halo lamp
  function starField(area, step) {
    const b = area.bounds(), out = [];
    for (let y = b.min[1] + step / 2, r = 0; y < b.max[1]; y += step * 0.87, r++)
      for (let x = b.min[0] + (r % 2 ? step / 2 : 0); x < b.max[0]; x += step) out.push(g.star(x, y, step * 0.28, step * 0.12, 5));
    return CS.union(out).intersect(area.offset(-step * 0.3));
  }

  // ---------------------------------------------------------------- the base
  // A block with the puck pocket and a lip that fits in the figure's open bottom.
  function makeBase(ctx, open, foot, extra) {
    const { L, C, warnings } = ctx, tol = L.tol, lipH = 5;
    const flare = L.base.flare, hb = Math.max(L.kit.puckH + 4, Math.min(L.base.height, 30));
    const footBig = foot.offset(flare + (extra?.yard || 0), 'Round', 2, 48).offset(-4, 'Round').offset(4, 'Round', 2, 48);
    const lipO = open.offset(-tol, 'Round', 2, 64), lipI = lipO.offset(-2.4, 'Round', 2, 64);
    let base = footBig.extrude(hb).add(lipO.subtract(lipI).extrude(lipH).translate([0, 0, hb]));
    const pocketZ = hb - L.kit.puckH - 0.4;
    const ib = lipI.bounds();
    if (Math.min(ib.max[0] - ib.min[0], ib.max[1] - ib.min[1]) < L.kit.puckD + 2 * tol)
      warnFix(warnings, `The inside of the figure is too small for the LED puck (${L.kit.puckD} mm). Make it bigger.`, { label: 'Make it bigger', set: { 'lamp.char.height': Math.round(C.height * 1.15) } });
    base = base.subtract(CS.circle(L.kit.puckD / 2 + tol, 128).extrude(lipH + L.kit.puckH + 2).translate([0, 0, pocketZ]));
    const fb = footBig.bounds(), reach = Math.max(fb.max[1], -fb.min[1]) + 5, cw = L.base.cableW;
    if (L.base.cable === 'side') base = base.subtract(CS.square([cw, reach]).translate([-cw / 2, 0]).extrude(hb + lipH).translate([0, 0, pocketZ]));
    else if (L.base.cable !== 'none') {
      const ch = Math.min(L.base.cableH, pocketZ - 1.2);
      base = base.subtract(CS.square([cw, reach]).translate([-cw / 2, 0]).extrude(ch + 0.01).translate([0, 0, -0.01]));
      base = base.subtract(CS.circle(Math.max(cw / 2 + 1, 5), 48).extrude(pocketZ + 1).translate([0, 0, -0.5]));
    }
    if (extra?.holes) base = base.subtract(extra.holes.extrude(hb).translate([0, 0, hb - Math.min(6, hb - 2)]));
    return { base, hb, footBig };
  }

  // ---------------------------------------------------------------- build
  function build(st) {
    const t0 = performance.now();
    const L = st.lamp, C = L.char, warnings = [];
    const info = CHARACTERS[C.kind] || CHARACTERS.santa;
    const ams = C.printMode === 'ams';
    const bodyColor = L.sleeveColor;
    const colorOf = k => (C.colors && C.colors[k]) || info.zones?.[k]?.color || bodyColor;
    const ctx = { M, CS, MF, g, L, C, info, warnings, ams, bodyColor, colorOf, slab, drawing, st };
    const style = info.style || 'cutout';
    const fig = style === 'house' ? buildHouse(ctx) : style === 'cone' ? buildCone(ctx) : style === 'round' ? buildRound(ctx) : flatFigure(ctx);
    const { base, hb, footBig } = makeBase(ctx, fig.open, fig.foot, fig.baseExtra);
    const baseColor = L.baseColor || (fig.baseColor ?? bodyColor);
    const H = fig.H;
    const fb = footBig.bounds(), haveR = Math.min(fb.max[0] - fb.min[0], fb.max[1] - fb.min[1]) / 2;
    const needR = 0.31 * (hb + H * 0.45);
    if (haveR < needR) warnFix(warnings, 'This figure is tall for its base and could tip over. Make the base wider.', { label: 'Widen the base', set: { 'lamp.base.flare': Math.min(30, Math.ceil(L.base.flare + needR - haveR)) } });

    const up = s => s.translate([0, 0, hb]);
    const pieces = [
      { id: 'base', label: 'Base', R: I4, parts: [{ id: 'base', label: 'Base', color: baseColor, solid: base }], explode: [0, 0, -0.3 * H], settings: NO_SUP },
      ...fig.pieces.map(pc => ({ settings: NO_SUP, ...pc, parts: pc.parts.map(p => ({ ...p, solid: pc.loose ? p.solid : up(p.solid) })) })),
    ];
    return finish(st, pieces, warnings, { H, hb, t0 });
  }

  // ---------------------------------------------------------------- plates and serialisation
  function finish(st, pieces, warnings, { H, hb, t0 }) {
    const C = st.lamp.char;
    const bedW = st.fit.bedW, bedD = st.fit.bedD, bedH = st.fit.bedH || 250, EM = 6, gap = 8, TW = 42, TD = 58;
    // A piece that changes colour by layer (filament swaps) is shown as the bands it really prints in.
    for (const pc of pieces) {
      if (!pc.layers || pc.layers.length < 2) continue;
      const R = pc.R, Rt = [R[0], R[4], R[8], 0, R[1], R[5], R[9], 0, R[2], R[6], R[10], 0, 0, 0, 0, 1];
      const rot = MF.union(pc.parts.map(p => p.solid)).transform(R), bb = rot.boundingBox(), z0 = bb.min[2];
      const big = 4 * Math.max(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1]) + 100;
      pc.parts = pc.layers.map((l, i) => {
        const lo = z0 + l.z, hi = i + 1 < pc.layers.length ? z0 + pc.layers[i + 1].z : bb.max[2] + 1;
        const band = MF.cube([big, big, hi - lo]).translate([(bb.min[0] + bb.max[0]) / 2 - big / 2, (bb.min[1] + bb.max[1]) / 2 - big / 2, lo]);
        return { id: 'band' + i, label: i ? `Colour ${i + 1} (from ${l.z.toFixed(1)} mm)` : 'Colour 1', color: l.color, solid: rot.intersect(band).transform(Rt) };
      }).filter(p => p.solid.volume() > 0.5);
    }
    const items = pieces.map(pc => {
      const rot = MF.union(pc.parts.map(p => p.solid)).transform(pc.R);
      const bb = rot.boundingBox();
      return { pc, bb, w: bb.max[0] - bb.min[0], h: bb.max[1] - bb.min[1], z: bb.max[2] - bb.min[2], multi: pc.parts.length > 1 && !pc.layers };
    });
    for (const it of items) {
      const room = (it.multi ? bedW - TW - 6 : bedW) - 2 * EM;
      if (it.w > room || it.h > bedD - 2 * EM) warnFix(warnings, `The ${it.pc.label.toLowerCase()} (${it.w.toFixed(0)} × ${it.h.toFixed(0)} mm) is bigger than the print bed.`, { label: 'Make it fit', set: { 'lamp.char.height': Math.floor(C.height * Math.min(room / it.w, (bedD - 2 * EM) / it.h) * 0.97) } });
      if (it.z > bedH) warnFix(warnings, `The ${it.pc.label.toLowerCase()} is ${it.z.toFixed(0)} mm tall, more than your printer can print (${bedH} mm).`, { label: 'Make it fit', set: { 'lamp.char.height': Math.floor(C.height * (bedH - 5) / it.z) } });
    }
    const groups = new Map();
    for (const it of items) {
      const k = it.pc.settings?.enable_support === '1' ? 'supports:' + it.pc.id : it.multi ? 'multi:' + [...new Set(it.pc.parts.map(p => p.color.toLowerCase()))].sort().join() : it.pc.layers ? 'layers:' + it.pc.id : it.pc.parts[0].color.toLowerCase();
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(it);
    }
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
    const result = { pieces: [], plates: plateNo, towers, warnings, fixes: warnings.fixes || [], placements: [], product: 'lamp', pauses: {} };
    const transfer = [];
    for (const it of items) {
      const pc = it.pc, bb = it.bb;
      const print = mul([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, it.px - bb.min[0], it.py - bb.min[1], -bb.min[2], 1], pc.R);
      if (pc.layers) result.pauses[it.plate] = pc.layers;
      result.pieces.push({
        id: pc.id, label: pc.label, asm: { lamp: pc.explode }, splitDir: null, plate: it.plate, print, rot: 0, settings: pc.settings || NO_SUP, layers: pc.layers || null,
        parts: pc.parts.map(p => {
          const mesh = p.solid.getMesh(), np = mesh.numProp;
          let pos = mesh.vertProperties;
          if (np !== 3) { const q = new Float32Array(pos.length / np * 3); for (let k = 0, j = 0; k < pos.length; k += np, j += 3) { q[j] = pos[k]; q[j + 1] = pos[k + 1]; q[j + 2] = pos[k + 2]; } pos = q; }
          else pos = new Float32Array(pos);
          const idx = new Uint32Array(mesh.triVerts);
          transfer.push(pos.buffer, idx.buffer);
          return { id: p.id, label: p.label, color: p.color, layer: 0, glow: !!p.glow, positions: pos, indices: idx, volume: p.solid.volume() };
        }),
      });
    }
    const all = MF.union(pieces.filter(p => !p.loose).flatMap(p => p.parts.map(q => q.solid))).boundingBox();
    result.size = [all.max[0] - all.min[0], all.max[1] - all.min[1], all.max[2] - all.min[2]];
    result.lamp = { minScale: 0, baseTop: hb, height: H, glow: null, width: result.size[0], depth: result.size[1], character: true };
    result.depth = 10;
    result.ms = Math.round(performance.now() - t0);
    return { result, transfer };
  }

  return { build, icons };
}
