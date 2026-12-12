// Rounded 3D figure lamps: a hollow figure made of smooth shapes (balls, eggs, cones, capsules) with a
// thin wall, so a white filament glows all over like a porcelain lamp. It is open at the bottom and sits
// on the base over the LED. Rounded shapes overhang, so the 3MF turns tree supports on for this piece.
// Each shape belongs to a colour group; with an AMS the groups print in their own colours.
import { I4 } from '../charlamp.js';

// Shapes in units of the figure height (z up, front -y):
//   e: ellipsoid [cx, cy, cz, rx, ry, rz]   c: capsule [x0, y0, z0, x1, y1, z1, r]   k: cone [cx, cy, z0, r0, tipX, tipY, z1, r1]
//   solid: true -> not hollowed (thin limbs)
export const ROUNDS = {
  santaRound: {
    hem: [0.25, 0.1],
    shapes: [
      { g: 'body', e: [0, 0, 0.28, 0.27, 0.24, 0.28] },
      { g: 'fur', e: [0, 0, 0.07, 0.265, 0.265, 0.05] },
      { g: 'belt', e: [0, 0, 0.3, 0.285, 0.255, 0.035] },
      { g: 'beard', e: [0, -0.09, 0.5, 0.17, 0.12, 0.2] },
      { g: 'face', e: [0, -0.02, 0.64, 0.155, 0.15, 0.15] },
      { g: 'fur', e: [0, -0.01, 0.75, 0.17, 0.17, 0.045] },
      { g: 'hat', k: [0, -0.01, 0.74, 0.155, 0.07, 0.03, 0.97, 0.02] },
      { g: 'fur', e: [0.07, 0.03, 0.97, 0.05, 0.05, 0.05] },
      { g: 'face', e: [0, -0.165, 0.625, 0.035, 0.03, 0.03], solid: true },
      { g: 'beard', c: [-0.02, -0.15, 0.585, -0.11, -0.12, 0.6, 0.03], solid: true },
      { g: 'beard', c: [0.02, -0.15, 0.585, 0.11, -0.12, 0.6, 0.03], solid: true },
      { g: 'body', c: [-0.24, 0, 0.44, -0.27, -0.11, 0.3, 0.065], solid: true },
      { g: 'body', c: [0.24, 0, 0.44, 0.27, -0.11, 0.3, 0.065], solid: true },
      { g: 'belt', e: [-0.27, -0.13, 0.28, 0.06, 0.055, 0.055], solid: true },
      { g: 'belt', e: [0.27, -0.13, 0.28, 0.06, 0.055, 0.055], solid: true },
    ],
    eyes: { z: 0.665, x: 0.055 },
  },
  snowmanRound: {
    hem: [0.25, 0.08],
    shapes: [
      { g: 'body', e: [0, 0, 0.2, 0.27, 0.27, 0.24] },
      { g: 'body', e: [0, 0, 0.5, 0.2, 0.2, 0.18] },
      { g: 'body', e: [0, 0, 0.72, 0.14, 0.14, 0.14] },
      { g: 'scarf', e: [0, 0, 0.62, 0.15, 0.15, 0.04] },
      { g: 'scarf', c: [0.07, -0.13, 0.6, 0.1, -0.16, 0.46, 0.035], solid: true },
      { g: 'hat', e: [0, 0, 0.84, 0.17, 0.17, 0.025] },
      { g: 'hat', k: [0, 0, 0.84, 0.1, 0, 0, 0.99, 0.1] },
      { g: 'nose', c: [0, -0.13, 0.72, 0, -0.22, 0.68, 0.02], solid: true },
      { g: 'body', c: [-0.17, 0, 0.53, -0.33, -0.02, 0.62, 0.02], solid: true },
      { g: 'body', c: [0.17, 0, 0.53, 0.33, -0.02, 0.62, 0.02], solid: true },
    ],
    eyes: { z: 0.75, x: 0.045 },
    buttons: [0.55, 0.47],
  },
  bearRound: {
    hem: [0.24, 0.08],
    shapes: [
      { g: 'body', e: [0, 0, 0.25, 0.26, 0.24, 0.27] },
      { g: 'muzzle', e: [0, -0.1, 0.28, 0.15, 0.14, 0.17] },
      { g: 'body', e: [0, 0, 0.66, 0.2, 0.18, 0.18] },
      { g: 'body', e: [-0.15, 0, 0.82, 0.07, 0.05, 0.07] },
      { g: 'body', e: [0.15, 0, 0.82, 0.07, 0.05, 0.07] },
      { g: 'muzzle', e: [0, -0.15, 0.62, 0.08, 0.06, 0.06] },
      { g: 'nose', e: [0, -0.205, 0.645, 0.03, 0.02, 0.022], solid: true },
      { g: 'body', c: [-0.22, 0, 0.42, -0.25, -0.12, 0.27, 0.06], solid: true },
      { g: 'body', c: [0.22, 0, 0.42, 0.25, -0.12, 0.27, 0.06], solid: true },
      { g: 'body', e: [-0.13, -0.17, 0.05, 0.08, 0.09, 0.05], solid: true },
      { g: 'body', e: [0.13, -0.17, 0.05, 0.08, 0.09, 0.05], solid: true },
    ],
    eyes: { z: 0.7, x: 0.07 },
  },
};
const ORDER = ['nose', 'face', 'beard', 'fur', 'belt', 'scarf', 'hat', 'muzzle', 'body'];

export function buildRound(ctx) {
  const { CS, MF, L, C, info, ams, colorOf, bodyColor, g, slab } = ctx;
  const F = ROUNDS[info.round] || ROUNDS.santaRound;
  const t = Math.max(1.2, Math.min(L.wall, 2.4)), tol = L.tol;
  const needR = L.kit.puckD / 2 + tol + 2.4 + t + 2;
  const H = Math.max(C.height, needR / F.hem[0] + 1);
  const seg = 64;
  const ell = ([cx, cy, cz, rx, ry, rz], d = 0) => MF.sphere(1, seg).scale([Math.max(0.3, rx * H - d), Math.max(0.3, ry * H - d), Math.max(0.3, rz * H - d)]).translate([cx * H, cy * H, cz * H]);
  const cap = ([x0, y0, z0, x1, y1, z1, r], d = 0) => MF.hull([MF.sphere(Math.max(0.3, r * H - d), 24).translate([x0 * H, y0 * H, z0 * H]), MF.sphere(Math.max(0.3, r * H - d), 24).translate([x1 * H, y1 * H, z1 * H])]);
  const cone = ([cx, cy, z0, r0, tx, ty, z1, r1], d = 0) => MF.hull([MF.cylinder(0.01, Math.max(0.3, r0 * H - d), Math.max(0.3, r0 * H - d), seg).translate([cx * H, cy * H, z0 * H]), MF.sphere(Math.max(0.3, r1 * H - d), 24).translate([tx * H, ty * H, z1 * H])]);
  const shapeOf = (s, d = 0) => s.e ? ell(s.e, d) : s.c ? cap(s.c, d) : cone(s.k, d);
  const hem = MF.cylinder(F.hem[1] * H, F.hem[0] * H, F.hem[0] * H * 0.97, seg);
  const ground = MF.cube([H * 4, H * 4, H * 2]).translate([-H * 2, -H * 2, 0]); // keep z >= 0
  const outer = MF.union([hem, ...F.shapes.map(s => shapeOf(s))]).intersect(ground);
  const inner = MF.union([MF.cylinder(F.hem[1] * H + 1, F.hem[0] * H - t, F.hem[0] * H * 0.97 - t, seg).translate([0, 0, -1]), ...F.shapes.filter(s => !s.solid).map(s => shapeOf(s, t))]);
  let shell = outer.subtract(inner);
  // eyes and buttons glow through small holes
  const holes = [];
  if (F.eyes) for (const sx of [-1, 1]) holes.push(MF.cylinder(H * 0.5, H * 0.014, H * 0.014, 16).rotate([90, 0, 0]).translate([sx * F.eyes.x * H, 0, F.eyes.z * H]));
  for (const z of F.buttons || []) holes.push(MF.cylinder(H * 0.5, H * 0.016, H * 0.016, 16).rotate([90, 0, 0]).translate([0, 0, z * H]));
  if (holes.length) shell = shell.subtract(MF.union(holes));

  const supports = { enable_support: '1', support_type: 'tree(auto)', support_threshold_angle: '35', wall_loops: '2', sparse_infill_density: '0%' };
  let parts;
  if (ams) {
    parts = [];
    let taken = null;
    for (const grp of ORDER) {
      const mine = F.shapes.filter(s => s.g === grp);
      if (grp === 'body' || mine.length) {
        let sol = grp === 'body' ? shell : shell.intersect(MF.union(mine.map(s => shapeOf(s, -0.01))));
        if (taken) sol = sol.subtract(taken);
        if (sol.volume() < 1) continue;
        taken = taken ? taken.add(sol) : sol;
        parts.push({ id: grp, label: info.zones?.[grp]?.label || info.label, color: grp === 'body' ? bodyColor : colorOf(grp), solid: sol });
      }
    }
    parts.sort((a, b) => (a.id === 'body' ? -1 : b.id === 'body' ? 1 : 0));
  } else parts = [{ id: 'body', label: info.label, color: bodyColor, solid: shell }];
  const pieces = [{ id: 'figure', label: ams ? `${info.label} (multi-colour)` : info.label, R: I4, parts, explode: [0, 0, 0.35 * H], settings: supports }];
  const r0 = F.hem[0] * H;
  return { pieces, open: CS.circle(r0 - t * 1.05, 96), foot: CS.circle(r0, 96), H: outer.boundingBox().max[2], note: 'supports' };
}
