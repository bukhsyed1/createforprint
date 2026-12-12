// Gingerbread house lamp: walls with glowing windows and a door, a snowy gabled roof with candies, a
// chimney, icing trims, and a front yard on the base with lollipops and gingerbread people that plug in.
// The house prints upright in one go: every overhang (roof inside, eaves) is 45°, so no supports.
// Without an AMS it can swap to the roof colour at the eaves (one pause); with an AMS the icing, roof,
// candies and frames print in their own colours.
import { R_FACE_DOWN, I4 } from '../charlamp.js';

export function buildHouse(ctx) {
  const { CS, MF, g, L, C, ams, colorOf, bodyColor, slab } = ctx;
  const t = L.wall, H = C.height;
  const W = Math.round(H * 0.86), Dh = Math.max(72, C.depth), m = 1; // roof slope 45°
  const Hr = W / 2 * m, Hw = Math.max(40, H - Hr - 6), ov = 7, ovy = 6;
  const d = 3.2 * Math.SQRT2;                                       // vertical size of a 3.2 mm thick roof
  const zTop = Hw + Hr + d;
  const eaveZ = Hw - m * ov;
  const yF = -Dh / 2, yB = Dh / 2;

  // along X: a (y, z) outline -> solid between x0 and x1
  const slabX = (cs, x0, x1) => cs.extrude(x1 - x0).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, x0, 0, 0, 1]);
  const box = (x0, y0, z0, x1, y1, z1) => MF.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);

  // ---------- walls and gables ----------
  const prof = g.poly([[-W / 2, 0], [W / 2, 0], [W / 2, Hw], [0, Hw + Hr], [-W / 2, Hw]]);
  const inProf = prof.offset(-t, 'Miter', 4).add(CS.square([W - 2 * t, t + 2]).translate([-(W - 2 * t) / 2, -1]));
  let walls = slab(prof, yF, yB).subtract(slab(inProf, yF + t, yB - t));

  // ---------- roof: a 3.2 mm slab on both slopes, overhanging the walls ----------
  const a = W / 2 + ov;
  const roofCS = g.poly([[-a, Hw - m * ov], [0, Hw + Hr], [a, Hw - m * ov], [a, Hw - m * ov + d], [0, Hw + Hr + d], [-a, Hw - m * ov + d]]);
  let roof = slab(roofCS, yF - ovy, yB + ovy);

  // ---------- chimney on the right slope ----------
  const cx0 = W * 0.16, cx1 = cx0 + Math.max(12, W * 0.12), cy0 = -Dh * 0.05, cy1 = cy0 + Math.max(12, W * 0.12);
  const chTop = Hw + Hr * 0.95;
  const inside = slab(prof.offset(-t, 'Miter', 4), yF + t, yB - t);
  let chimney = box(cx0, cy0, Hw, cx1, cy1, chTop).subtract(inside);
  const chimneyCap = box(cx0 - 1.5, cy0 - 1.5, chTop, cx1 + 1.5, cy1 + 1.5, chTop + 3);

  // ---------- windows and door ----------
  const s = W / 120;                                      // detail scale
  const ww = 15 * s, wh = 19 * s, bar = 2;
  const pane = (cx, cz) => g.rect(cx - ww / 2, cz - wh / 2, cx + ww / 2, cz + wh / 2, 2.5);
  const cross = (cx, cz) => CS.union([CS.square([bar, wh + 2]).translate([cx - bar / 2, cz - wh / 2 - 1]), CS.square([ww + 2, bar]).translate([cx - ww / 2 - 1, cz - bar / 2])]);
  const dW = 17 * s, dH = Math.min(Hw * 0.5, 30 * s);
  const door = g.U(CS.square([dW, dH - dW / 2]).translate([-dW / 2, -1]), g.circle(0, dH - dW / 2, dW / 2));
  const wz = Math.max(dH * 0.62, Hw * 0.5);
  const frontWins = [[-W * 0.3, wz], [W * 0.3, wz]];
  const gableR = 8.5 * s, gableZ = Hw + Hr * 0.38;
  const frontHoles = g.U(...frontWins.map(([x, z]) => pane(x, z)), door, g.circle(0, gableZ, gableR)).subtract(g.U(...frontWins.map(([x, z]) => cross(x, z)), cross(0, gableZ).intersect(g.circle(0, gableZ, gableR + 1))));
  const backWins = [[-W * 0.22, wz], [W * 0.22, wz]];
  const backHoles = g.U(...backWins.map(([x, z]) => pane(x, z)), g.star(0, gableZ, 9 * s, 4 * s, 5)).subtract(g.U(...backWins.map(([x, z]) => cross(x, z))));
  const sideWins = [[-Dh * 0.2, wz], [Dh * 0.2, wz]].filter(() => Dh >= 80);
  const sideHoles = sideWins.length ? g.U(...sideWins.map(([y, z]) => pane(y, z))).subtract(g.U(...sideWins.map(([y, z]) => cross(y, z)))) : pane(0, wz).subtract(cross(0, wz));
  walls = walls.subtract(slab(frontHoles, yF - 1, yF + t + 1)).subtract(slab(backHoles.mirror([1, 0]), yB - t - 1, yB + 1))
    .subtract(slabX(sideHoles, -W / 2 - 1, -W / 2 + t + 1)).subtract(slabX(sideHoles, W / 2 - t - 1, W / 2 + 1));

  // ---------- icing: frames, scallops under the roof, a wavy trim ----------
  const R = 1.4;                                          // how far icing stands proud of the wall
  const frame = (shape, w = 2.6) => shape.offset(w, 'Round', 2, 32).subtract(shape);
  const winFrames = (wins) => g.U(...wins.map(([x, z]) => frame(pane(x, z))));
  const scallops = (x0, z0, x1, z1, r) => { // half-circles hanging below a line
    const L2 = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.floor(L2 / (2 * r)));
    const out = [];
    for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; out.push(g.circle(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, r)); }
    return g.U(...out, g.cap(x0, z0, x1, z1, r * 0.9));
  };
  const wave = (x0, x1, z, amp, wl) => { const pts = []; for (let x = x0; x <= x1 + 0.01; x += 1.5) pts.push([x, z + amp * Math.sin((x - x0) / wl * 2 * Math.PI)]); return CS.union(pts.slice(1).map((p, k) => g.cap(pts[k][0], pts[k][1], p[0], p[1], 2.4))); };
  const gableLine = scallops(-W / 2 + 3, Hw - 2, -1, Hw + Hr - 4, 2.6 * s + 0.6).add(scallops(1, Hw + Hr - 4, W / 2 - 3, Hw - 2, 2.6 * s + 0.6));
  const frontIcing = g.U(winFrames(frontWins), frame(door, 3), frame(g.circle(0, gableZ, gableR), 2.4), gableLine, wave(-W / 2 + 5, W / 2 - 5, Hw * 0.16, 1.8, 14 * s).subtract(door.offset(4))).intersect(prof.offset(-1.5));
  const backIcing = g.U(winFrames(backWins), gableLine, wave(-W / 2 + 5, W / 2 - 5, Hw * 0.16, 1.8, 14 * s)).intersect(prof.offset(-1.5));
  const sideIcing = g.U(...(sideWins.length ? sideWins : [[0, wz]]).map(([y, z]) => frame(pane(y, z))), scallops(-Dh / 2 + 3, Hw - 3, Dh / 2 - 3, Hw - 3, 2.6 * s + 0.6), wave(-Dh / 2 + 5, Dh / 2 - 5, Hw * 0.16, 1.8, 14 * s))
    .intersect(CS.square([Dh - 3, Hw - 1]).translate([-(Dh - 3) / 2, 0.5]));
  const icing = MF.union([
    slab(frontIcing, yF - R, yF + 0.01), slab(backIcing.mirror([1, 0]), yB - 0.01, yB + R),
    slabX(sideIcing, -W / 2 - R, -W / 2 + 0.01), slabX(sideIcing, W / 2 - 0.01, W / 2 + R),
    chimneyCap,
  ]);

  // ---------- candies on the roof and along the ridge ----------
  const candyA = [], candyB = [];
  const cr = 3.1 * s + 0.6, onRoof = (u, y) => { const x = u, z = Hw + Hr + d - m * Math.abs(u); return [x, y, z]; };
  let k = 0;
  for (const f of [0.3, 0.62]) for (const side of [-1, 1]) {
    const u = side * a * f;
    for (let y = yF - ovy + 9 + (f > 0.5 ? 7 : 0); y < yB + ovy - 6; y += 15 * s + 4) {
      const [x, yy, z] = onRoof(u, y);
      if (side > 0 && x > cx0 - cr - 2 && x < cx1 + cr + 2 && yy > cy0 - cr - 2 && yy < cy1 + cr + 2) continue; // not into the chimney
      (k++ % 2 ? candyA : candyB).push(MF.sphere(cr, 24).translate([x, yy, z - 0.6]));
    }
  }
  for (let y = yF - ovy + 6; y < yB + ovy - 4; y += 11 * s + 2) (k++ % 2 ? candyA : candyB).push(MF.sphere(cr * 1.05, 24).translate([0, y, zTop - 1.2]));
  const candiesA = MF.union(candyA), candiesB = MF.union(candyB);

  // ---------- colours ----------
  roof = roof.subtract(chimney).subtract(chimneyCap);
  const bodySolid = walls.add(chimney);
  const roofSolid = roof.subtract(candiesA).subtract(candiesB);
  const icingSolid = icing.subtract(bodySolid).subtract(roof);
  const houseParts = ams ? [
    { id: 'house', label: 'Walls', color: bodyColor, solid: bodySolid },
    { id: 'roof', label: 'Roof', color: colorOf('roof'), solid: roofSolid },
    { id: 'icing', label: 'Icing', color: colorOf('icing'), solid: icingSolid },
    { id: 'candyA', label: 'Candies', color: colorOf('candyA'), solid: candiesA },
    { id: 'candyB', label: 'Candies (2nd)', color: colorOf('candyB'), solid: candiesB },
  ] : [{ id: 'house', label: 'Gingerbread house', color: bodyColor, solid: MF.union([bodySolid, roof, icingSolid, candiesA, candiesB]) }];
  const swap = !ams && C.swapRoof !== false && colorOf('roof').toLowerCase() !== bodyColor.toLowerCase();
  const pieces = [{
    id: 'house', label: ams ? 'Gingerbread house (multi-colour)' : 'Gingerbread house', R: I4, parts: houseParts, explode: [0, 0, 0.4 * H],
    layers: swap ? [{ z: 0, color: bodyColor }, { z: eaveZ, color: colorOf('roof') }] : null,
  }];

  // ---------- yard: lollipops and gingerbread people that plug into the base ----------
  const yard = C.yard === false ? 0 : 34;
  const holes = [];
  if (yard) {
    const yY = yF - yard * 0.5, tab = [3, 4], sink = 5.5, tol = L.tol;
    const spots = [[-W / 2 + 10, 'pop'], [W / 2 - 10, 'pop'], [-W * 0.18 - 6, 'man'], [W * 0.18 + 6, 'man']];
    const popBody = (hgt) => g.U(g.circle(0, hgt, 9), CS.square([tab[0], hgt]).translate([-tab[0] / 2, 0]).translate([0, -sink]));
    const swirl = () => { const pts = []; for (let q = 0; q <= 60; q++) { const ang = q / 60 * 4 * Math.PI, r = 1 + q / 60 * 7; pts.push([Math.cos(ang) * r, Math.sin(ang) * r]); } return CS.union(pts.slice(1).map((p, i) => g.cap(pts[i][0], pts[i][1], p[0], p[1], 1.8))); };
    const man = () => g.U(g.circle(0, 24, 5.5), g.rect(-5, 9, 5, 20, 3), g.cap(-4, 17, -10, 12, 4.4), g.cap(4, 17, 10, 12, 4.4), g.cap(-2.6, 10, -5, 1, 4.6), g.cap(2.6, 10, 5, 1, 4.6), CS.square([tab[0], sink + 1]).translate([-tab[0] / 2, -sink]));
    const manIcing = () => g.U(g.circle(-1.9, 25, 0.9), g.circle(1.9, 25, 0.9), g.arc(0, 23.2, 2.2, 210, 330, 0.8), g.circle(0, 16, 1), g.circle(0, 12.5, 1), g.cap(-9, 12.6, -6, 14.6, 1), g.cap(9, 12.6, 6, 14.6, 1));
    for (const [x, kind] of spots) {
      holes.push(CS.square([tab[0] + 2 * tol + 0.2, tab[1] + 2 * tol + 0.2], true).translate([x, yY]));
      const th = tab[1];
      if (kind === 'pop') {
        const hgt = 26 + (x > 0 ? 6 : 0), disc = g.circle(0, hgt, 9), sw = swirl().translate([0, hgt]).intersect(disc.offset(-0.8));
        const shape = popBody(hgt);
        const solidOf = cs => slab(cs, yY - th / 2, yY + th / 2).translate([x, 0, -sink * 0]);
        const parts = ams
          ? [{ id: 'pop', label: 'Lollipop', color: colorOf('pop'), solid: solidOf(shape.subtract(sw)) }, { id: 'popSwirl', label: 'Lollipop swirl', color: colorOf('icing'), solid: solidOf(sw) }]
          : [{ id: 'pop', label: 'Lollipop', color: colorOf('pop'), solid: solidOf(shape) }];
        pieces.push({ id: 'pop' + x.toFixed(0), label: 'Lollipop', R: R_FACE_DOWN, parts: parts.map(p => ({ ...p, solid: p.solid.translate([0, 0, -sink + sink]) })), explode: [0, -0.4 * H, 0], sinkZ: -sink });
      } else {
        const shape = man(), ic = manIcing().intersect(shape);
        const solidOf = cs => slab(cs, yY - th / 2, yY + th / 2).translate([x, 0, 0]);
        const parts = ams
          ? [{ id: 'man', label: 'Gingerbread person', color: bodyColor, solid: solidOf(shape.subtract(ic)) }, { id: 'manIcing', label: 'Icing', color: colorOf('icing'), solid: solidOf(ic) }]
          : [{ id: 'man', label: 'Gingerbread person', color: bodyColor, solid: solidOf(shape.subtract(ic)) }];
        pieces.push({ id: 'man' + x.toFixed(0), label: 'Gingerbread person', R: R_FACE_DOWN, parts, explode: [0, -0.4 * H, 0] });
      }
    }
  }
  const open = CS.square([W - 2 * t, Dh - 2 * t], true);
  const foot = CS.square([W, Dh + yard]).translate([-W / 2, yF - yard]);
  return { pieces, open, foot, H: chTop + 3, baseExtra: { holes: holes.length ? CS.union(holes) : null }, baseColor: colorOf('snow') };
}
