// Cone figure lamps: a gnome, Santa or snowman shaped like a cone, with a raised beard, a nose, a hat,
// star cut-outs and an arched door at the bottom, like the ceramic tea-light houses. A light filament
// glows through the thin wall. Printed upright in one piece: the outline never leans out more than 45°,
// so no supports are needed. Without an AMS the hat can be a second colour by swapping filament at the
// brim; with an AMS the hat, beard, nose and scarf print in their own colours.
import { I4 } from '../charlamp.js';

// Each figure is a radius-at-height profile (fractions of the height; radius in units of the base
// radius R0) plus its features.
export const CONES = {
  gnome: {
    prof: [[0, 1], [0.4, 0.86], [0.43, 0.86], [0.46, 0.99], [0.5, 0.95], [0.97, 0.05], [1, 0]],
    brim: 0.43, beard: { top: 0.43, bottom: 0.13, w: 1.25 }, nose: { z: 0.415, r: 0.2 }, door: { h: 0.2, w: 0.52 },
    hands: { z: 0.26, a: 0.95, r: 0.13, zone: 'nose' }, shoes: { zone: 'shoes' }, belt: [0.3, 0.345], holly: { z: 0.47, a: -0.55 },
    stars: [[0.6, 0], [0.72, -0.35], [0.82, 0.3], [0.58, 0.55], [0.7, 0.75], [0.62, -0.7], [0.88, -0.1], [0.25, 0.62], [0.3, -0.62], [0.2, 0.9], [0.22, -0.9]],
  },
  santaCone: {
    prof: [[0, 1], [0.48, 0.84], [0.62, 0.8], [0.64, 0.8], [0.67, 0.92], [0.71, 0.9], [0.95, 0.1], [0.97, 0]],
    brim: 0.71, fur: [0.63, 0.71], beard: { top: 0.55, bottom: 0.14, w: 1.2 }, nose: { z: 0.585, r: 0.16 }, eyes: 0.61, moustache: 0.555, pompom: { r: 0.22, lean: 0.12 },
    hands: { z: 0.3, a: 0.95, r: 0.12, zone: 'belt' }, shoes: { zone: 'belt' }, belt: [0.3, 0.35], holly: { z: 0.67, a: -0.6 },
    door: { h: 0.19, w: 0.5 },
    stars: [[0.3, 0.6], [0.36, -0.6], [0.2, 0.85], [0.22, -0.85], [0.45, 0.95], [0.48, -0.95], [0.78, 0.35], [0.82, -0.4], [0.3, 1.0]],
  },
  snowmanCone: {
    prof: [[0, 1], [0.12, 1.05], [0.3, 0.92], [0.42, 0.66], [0.47, 0.6], [0.56, 0.68], [0.66, 0.62], [0.74, 0.46], [0.76, 0.46], [0.78, 0.7], [0.8, 0.7], [0.82, 0.48], [1, 0.42], [1.001, 0]],
    brim: 0.76, scarf: [0.44, 0.5], nose: { z: 0.6, r: 0.14, carrot: true }, eyes: 0.645, buttons: [0.3, 0.2, 0.1], door: { h: 0.17, w: 0.5, back: true },
    smile: 0.565, arms: 0.42, band: [0.84, 0.885], holly: { z: 0.9, a: -0.5 }, berry: 'scarf',
    stars: [[0.88, 0], [0.9, 0.6], [0.9, -0.6], [0.55, 0.7], [0.57, -0.7], [0.32, 0.8], [0.3, -0.8], [0.18, 1.0]],
  },
};

export function buildCone(ctx) {
  const { CS, MF, g, L, C, info, ams, colorOf, bodyColor, slab } = ctx;
  const F = CONES[info.cone] || CONES.gnome;
  const t = L.wall, tol = L.tol, H = C.height;
  const R0 = Math.max(L.kit.puckD / 2 + tol + 2.4 + t + 3, H * (C.girth ?? 0.3));
  const dz = 0.8, N = Math.ceil(H / dz);
  // outer radius at each height, kept printable: it never grows faster than it rises (45°)
  const rAt = (() => {
    const pts = F.prof.map(([f, r]) => [f * H, r * R0]);
    const raw = z => { for (let i = 1; i < pts.length; i++) if (z <= pts[i][0] + 1e-9) { const [z0, r0] = pts[i - 1], [z1, r1] = pts[i]; return r0 + (r1 - r0) * (z - z0) / ((z1 - z0) || 1); } return 0; };
    const r = []; for (let i = 0; i <= N; i++) r.push(raw(i * dz));
    for (let i = 1; i <= N; i++) r[i] = Math.min(r[i], r[i - 1] + dz * 0.98);
    return z => { const f = Math.min(N, Math.max(0, z / dz)), i = Math.floor(f), j = Math.min(N, i + 1); return r[i] + (r[j] - r[i]) * (f - i); };
  })();
  const top = H;
  const revolveR = (fn, z0 = 0, z1 = top, open = false) => {
    const pts = [[0, z0]];
    for (let z = z0; z <= z1 + 1e-6; z += dz) pts.push([Math.max(0.01, fn(z)), z]);
    pts.push([0, z1]);
    return CS.nonZero([pts]).revolve(96);
  };
  const outer = revolveR(rAt);
  // the inside: the wall measured across the slope, closed where it gets too thin at the tip
  const inR = z => { const s = Math.abs(rAt(z + dz) - rAt(z - dz)) / (2 * dz); return rAt(z) - t * Math.sqrt(1 + s * s); };
  let zIn = 0; for (let z = 0; z < top; z += dz) if (inR(z) > 1.2) zIn = z;
  const inner = revolveR(z => Math.max(0.6, inR(z)), -1, zIn);
  let shell = outer.subtract(inner);
  const raise = (cs, depth) => slab(cs, -R0 * 2, 0).intersect(revolveR(z => rAt(z) + depth)).subtract(outer); // a relief on the front
  const frontAt = (z, off = 0) => -(rAt(z) + off);

  // ---------- cut-outs: stars all round, a door, eyes and buttons that glow ----------
  const cutsAt = [];
  const radial = (cs2d, ang) => slab(cs2d, -R0 * 2, 0).rotate([0, 0, ang]); // cut through the wall on the side facing ang
  const st = Math.max(5, H * 0.032);
  for (const [fz, a] of F.stars) {
    const z = fz * H; if (rAt(z) < st * 1.6) continue;
    cutsAt.push(radial(g.star(0, z, st, st * 0.45, 5), a * 180 / Math.PI));
  }
  if (F.door) {
    const dw = F.door.w * R0, dh = F.door.h * H;
    const door = g.U(CS.square([dw, dh - dw / 2 + 1]).translate([-dw / 2, -1]), g.circle(0, dh - dw / 2, dw / 2));
    cutsAt.push(F.door.back ? radial(door, 180) : radial(door, 0));
  }
  if (F.eyes) { const z = F.eyes * H, e = R0 * 0.07; cutsAt.push(radial(g.U(g.ellipse(-R0 * 0.2, z, e, e * 1.3), g.ellipse(R0 * 0.2, z, e, e * 1.3)), 0)); }
  if (F.buttons) cutsAt.push(radial(g.U(...F.buttons.map(f => g.circle(0, f * H + (F.door && !F.door.back ? F.door.h * H : 0), R0 * 0.08))), 0));
  if (cutsAt.length) shell = shell.subtract(MF.union(cutsAt));

  // ---------- reliefs: beard, moustache, nose, scarf, hat brim fur ----------
  const decor = { beard: [], nose: [], hat: [], scarf: [] };
  if (F.beard) {
    const bt = F.beard.top * H, bb = F.beard.bottom * H, bw = F.beard.w * R0 / 2;
    const locks = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const f = (i / (n - 1)) * 2 - 1, x0 = f * bw * 0.55, x1 = f * bw * 0.95, yb = bb + (1 - Math.cos(f * Math.PI / 2)) * (bt - bb) * 0.35;
      locks.push({ cs: g.cap(x0, bt - 2, x1 * 0.9, yb, bw * 0.42), d: [4.2, 5.6, 4.8][i % 3] });
      // a short curl on top of every other lock, for depth
      if (i % 2 === 0) locks.push({ cs: g.cap(x0 * 1.02, bt - (bt - bb) * 0.25, x1 * 0.88, yb + (bt - bb) * 0.3, bw * 0.26), d: 6.6 });
    }
    const outline = g.U(...locks.map(l => l.cs)).intersect(CS.square([bw * 2.4, bt - bb + 6]).translate([-bw * 1.2, bb - 3]));
    const doorCut = F.door ? g.U(CS.square([F.door.w * R0 + 6, F.door.h * H - F.door.w * R0 / 2 + 3]).translate([-(F.door.w * R0 + 6) / 2, -1]), g.circle(0, F.door.h * H - F.door.w * R0 / 2, F.door.w * R0 / 2 + 3)) : CS.union([]);
    for (const l of locks) decor.beard.push(raise(l.cs.intersect(outline).subtract(doorCut), l.d * H / 190));
    if (F.moustache) { const z = F.moustache * H, w = R0 * 0.16; decor.beard.push(raise(g.U(g.cap(-2, z + 2, -R0 * 0.38, z + 5, w), g.cap(2, z + 2, R0 * 0.38, z + 5, w)), 6.5 * H / 190)); }
  }
  if (F.nose) {
    const z = F.nose.z * H, r = F.nose.r * R0;
    if (F.nose.carrot) { // a carrot pointing forward and down (45°), so it prints
      const y0 = frontAt(z) + r * 0.6;
      decor.nose.push(MF.hull([MF.sphere(r, 24).translate([0, y0, z]), MF.sphere(0.8, 8).translate([0, y0 - r * 2.6, z - r * 2.6])]).subtract(outer));
    } else { const y = frontAt(z) + r * 0.25; decor.nose.push(MF.hull([MF.sphere(r, 32).translate([0, y, z]), MF.sphere(0.5, 8).translate([0, y + r, z - r * 1.45])]).subtract(outer)); }
  }
  if (F.scarf) {
    const z0 = F.scarf[0] * H, z1 = F.scarf[1] * H;
    decor.scarf.push(revolveR(z => (z < z0 ? rAt(z) : rAt(z) + Math.min(4, (z - z0) * 0.98 + 0.01)), z0, z1).subtract(outer));
    decor.scarf.push(raise(g.U(g.cap(R0 * 0.25, z0, R0 * 0.38, z0 - H * 0.13, R0 * 0.2)), 4).subtract(revolveR(z => rAt(z) + 0.01)));
  }
  if (F.pompom) { // Santa: a pom-pom on the hat tip
    const r = F.pompom.r * R0, z = top - r * 0.6;
    decor.hat.push(MF.hull([MF.sphere(r, 32).translate([0, 0, z]), MF.sphere(0.5, 8).translate([0, 0, z - r * 1.42])]));
  }
  // a ring that stands out from the wall; its lower edge rises at 45° so it prints without supports
  const ring = (z0, z1, h) => revolveR(z => (z < z0 ? rAt(z) : rAt(z) + Math.min(h, (z - z0) * 0.98 + 0.01)), z0, z1).subtract(outer);
  const onSurface = (z, ang, out = 0) => { const rr = rAt(z) + out; return [Math.sin(ang) * rr, -Math.cos(ang) * rr, z]; };
  const nub = (c, r, ang) => { // a ball on the wall with a cone below it, so it prints
    const [x, y, z] = c, nx = Math.sin(ang), ny = -Math.cos(ang);
    return MF.hull([MF.sphere(r, 24).translate([x, y, z]), MF.sphere(0.5, 8).translate([x - nx * r, y - ny * r, z - r * 1.45])]).subtract(outer);
  };
  const extra = {};
  const push = (k, s) => (extra[k] = extra[k] || []).push(s);
  if (F.belt) push('belt', ring(F.belt[0] * H, F.belt[1] * H, 2.2));
  if (F.band) push('scarf', ring(F.band[0] * H, F.band[1] * H, 1.8));
  if (F.hands) for (const sx of [-1, 1]) {
    const z = F.hands.z * H, ang = sx * F.hands.a, r = F.hands.r * R0;
    push(F.hands.zone, nub(onSurface(z, ang, r * 0.35), r, ang));
  }
  if (F.shoes) for (const sx of [-1, 1]) { // the toes of two shoes peek out at the bottom
    const r0b = rAt(0), x = sx * R0 * 0.42, rx = R0 * 0.17, ry = R0 * 0.3, rz = R0 * 0.13;
    push(F.shoes.zone, MF.sphere(1, 32).scale([rx, ry, rz]).translate([x, -Math.sqrt(Math.max(0, r0b * r0b - x * x)) - ry * 0.25, 0])
      .intersect(MF.cube([R0 * 4, R0 * 4, rz + 1]).translate([-R0 * 2, -R0 * 2, 0])).subtract(outer));
  }
  if (F.holly) { // two holly leaves and three berries
    const z = F.holly.z * H, k = R0 / 30, a = F.holly.a * 180 / Math.PI;
    push('holly', raise(g.U(g.ellipse(-5 * k, z, 6.5 * k, 2.8 * k, 25), g.ellipse(5 * k, z, 6.5 * k, 2.8 * k, -25)), 1.6).rotate([0, 0, a]));
    push('berry', raise(g.U(g.circle(-1.6 * k, z + 2.6 * k, 1.9 * k), g.circle(1.6 * k, z + 2.6 * k, 1.9 * k), g.circle(0, z + 0.2 * k, 1.9 * k)), 2.6).rotate([0, 0, a]));
  }
  if (F.smile) { // a coal smile
    for (let i = -2; i <= 2; i++) { const ang = i * 0.13, z = F.smile * H + Math.abs(i) * Math.abs(i) * R0 * 0.012; push('coal', nub(onSurface(z, ang, R0 * 0.01), R0 * 0.045, ang)); }
  }
  if (F.arms) for (const sx of [-1, 1]) { // stick arms with twigs, carved on the sides
    const z = F.arms * H, k = R0 / 30;
    const stick = g.U(g.cap(-4 * k, z, 9 * k, z + 18 * k, 3.4 * k), g.cap(5 * k, z + 12 * k, 1 * k, z + 22 * k, 2.4 * k), g.cap(7 * k, z + 15 * k, 14 * k, z + 21 * k, 2.4 * k));
    push('arms', raise(sx > 0 ? stick : stick.mirror([1, 0]), 3).rotate([0, 0, sx * 80]));
  }
  const brimZ = F.brim * H;

  // ---------- colours ----------
  const decoSolids = k => decor[k].length ? MF.union(decor[k]).subtract(shell) : null;
  const beard = decoSolids('beard'), nose = decoSolids('nose'), scarf = decoSolids('scarf'), hatX = decoSolids('hat');
  const above = MF.cube([R0 * 6, R0 * 6, top + 20]).translate([-R0 * 3, -R0 * 3, brimZ]);
  let hatShell = shell.intersect(above), bodyShell = shell.subtract(above), fur = null;
  if (F.fur) { const band = MF.cube([R0 * 6, R0 * 6, (F.fur[1] - F.fur[0]) * H]).translate([-R0 * 3, -R0 * 3, F.fur[0] * H]); fur = bodyShell.intersect(band); bodyShell = bodyShell.subtract(band); }
  let parts;
  if (ams) {
    parts = [
      { id: 'body', label: info.label, color: bodyColor, solid: bodyShell },
      { id: 'hat', label: 'Hat', color: colorOf('hat'), solid: hatX ? hatShell.add(hatX.subtract(hatShell)) : hatShell },
    ];
    if (beard) parts.push({ id: 'beard', label: 'Beard', color: colorOf('beard'), solid: beard });
    if (fur) parts.push({ id: 'fur', label: 'Hat fur', color: colorOf('beard'), solid: fur });
    if (nose) parts.push({ id: 'nose', label: 'Nose', color: colorOf('nose'), solid: nose.subtract(beard || MF.union([])) });
    if (scarf) parts.push({ id: 'scarf', label: 'Scarf', color: colorOf('scarf'), solid: scarf });
    if (hatX && F.pompom) { parts[1].solid = hatShell; parts.push({ id: 'pompom', label: 'Pom-pom', color: colorOf('beard'), solid: hatX.subtract(hatShell) }); }
    // the small details, each in its own colour (berries in the hat colour)
    let taken = MF.union(parts.map(p => p.solid));
    for (const [k, list] of Object.entries(extra)) {
      const sol = MF.union(list).subtract(taken);
      if (sol.volume() < 0.5) continue;
      taken = taken.add(sol);
      const same = parts.find(p => p.id === k);
      if (same) same.solid = same.solid.add(sol);
      else parts.push({ id: k, label: info.zones?.[k]?.label || (k === 'berry' ? 'Berries' : k), color: colorOf(k === 'berry' ? (F.berry || 'hat') : k), solid: sol });
    }
  } else parts = [{ id: 'body', label: info.label, color: bodyColor, solid: MF.union([shell, ...[beard, nose, scarf, hatX].filter(Boolean), ...Object.values(extra).flat()]) }];
  const swap = !ams && C.swapRoof !== false && colorOf('hat').toLowerCase() !== bodyColor.toLowerCase();
  const pieces = [{ id: 'figure', label: ams ? `${info.label} (multi-colour)` : info.label, R: I4, parts, explode: [0, 0, 0.35 * H],
    layers: swap ? [{ z: 0, color: bodyColor }, { z: brimZ, color: colorOf('hat') }] : null,
    settings: { enable_support: '0', wall_loops: '2', sparse_infill_density: '0%' } }];
  const r0 = rAt(0);
  const open = CS.circle(r0 - t * 1.1, 96);
  const foot = CS.circle(r0, 96);
  return { pieces, open, foot, H: top };
}
