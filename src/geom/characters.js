// Character lamp shades: each figure is a front-view outline (x right, y up, millimetres, standing on y = 0)
// plus the cut-outs the light shines through. With an AMS the front can also be painted in colour zones.
// All figures are original drawings of generic characters.
//
// draw(g) gets small 2D helpers (see shapes() below) and returns
//   { body: CS, cuts: CS, zones: [{ key, cs }] }   zones are painted in order, later ones on top.

export const CHARACTERS = {
  santa: {
    label: 'Santa', color: '#c8102e',
    zones: { face: { label: 'Face', color: '#f1c4a4' }, fur: { label: 'Beard & fur', color: '#ffffff' } },
    draw: g => {
      const hat = g.poly([[-36, 112], [36, 112], [24, 136], [40, 152], [34, 160], [10, 150], [-16, 140]]);
      const brim = g.cap(-40, 110, 40, 110, 16), pom = g.circle(37, 160, 10);
      const beard = g.U(g.ellipse(0, 66, 40, 36), g.poly([[-38, 64], [38, 64], [0, 18]]));
      const face = g.ellipse(0, 88, 29, 22), skin = g.ellipse(0, 93, 25, 14);
      const body = g.U(g.ellipse(0, 26, 58, 34), beard, face, hat, brim, pom);
      const curls = [[-24, 58], [-12, 50], [12, 50], [24, 58], [-6, 38], [6, 38], [0, 26], [-26, 70], [26, 70]].map(([x, y]) => g.circle(x, y, 2.6));
      const cuts = g.U(
        g.ellipse(-11, 92, 3.2, 4.4), g.ellipse(11, 92, 3.2, 4.4),          // eyes
        g.cap(-3, 77, -17, 81, 5), g.cap(3, 77, 17, 81, 5),                  // moustache
        g.ellipse(0, 68, 5, 3),                                              // mouth
        ...curls,
        ...[-30, -20, -10, 0, 10, 20, 30].map(x => g.circle(x, 110, 2.6)),  // dots on the hat band
        g.star(6, 128, 8, 3.6, 5),
        g.circle(0, 10, 3.2), g.circle(-30, 20, 3.2), g.circle(30, 20, 3.2));
      return { body, cuts, zones: [{ key: 'fur', cs: g.U(beard, brim, pom) }, { key: 'face', cs: skin }] };
    },
  },
  bunny: {
    label: 'Bunny', color: '#d8c7b4',
    zones: { belly: { label: 'Belly & cheeks', color: '#ffffff' }, ears: { label: 'Nose', color: '#f4a6b8' } },
    draw: g => {
      const belly = g.ellipse(0, 46, 29, 31), cheeks = g.U(g.ellipse(-15, 103, 15, 11), g.ellipse(15, 103, 15, 11));
      const body = g.U(g.ellipse(-26, 10, 24, 10), g.ellipse(26, 10, 24, 10), g.ellipse(0, 52, 46, 48), g.circle(0, 112, 31), cheeks,
        g.cap(-12, 132, -24, 182, 22), g.cap(12, 132, 27, 178, 22), g.ellipse(-36, 64, 11, 20), g.ellipse(36, 64, 11, 20));
      const nose = g.ellipse(0, 108, 6, 4.4);
      const cuts = g.U(
        g.ellipse(-12, 119, 3.4, 4.6), g.ellipse(12, 119, 3.4, 4.6),
        g.cap(0, 102, -5, 97, 2.2), g.cap(0, 102, 5, 97, 2.2),
        g.cap(-12, 104, -32, 109, 1.8), g.cap(-12, 100, -33, 99, 1.8), g.cap(12, 104, 32, 109, 1.8), g.cap(12, 100, 33, 99, 1.8),
        g.cap(-13, 142, -22, 172, 8), g.cap(13, 142, 25, 168, 8),
        g.heart(0, 48, 13));
      return { body, cuts, zones: [{ key: 'belly', cs: g.U(belly, cheeks) }, { key: 'ears', cs: nose }] };
    },
  },
  jester: {
    label: 'Jester', color: '#5b2a86',
    zones: { face: { label: 'Face & ruff', color: '#ffffff' }, hat: { label: 'Hat (one side)', color: '#1f9d55' }, bells: { label: 'Bells', color: '#f2c230' } },
    draw: g => {
      const ruff = g.star(0, 0, 46, 33, 12).scale([1, 0.42]).translate([0, 62]);
      const face = g.circle(0, 92, 29);
      const hatL = g.poly([[-30, 112], [-4, 118], [-30, 134], [-54, 146], [-44, 128]]);
      const hatM = g.poly([[-12, 116], [12, 116], [6, 146], [0, 156], [-6, 146]]);
      const band = g.cap(-30, 112, 30, 112, 12);
      const hatR = hatL.mirror([1, 0]);
      const bells = g.U(g.circle(-55, 145, 8), g.circle(55, 145, 8), g.circle(0, 158, 8));
      const body = g.U(g.ellipse(0, 26, 52, 32), ruff, face, hatL, hatM, hatR, band, bells);
      const diamond = (x, y, w, h) => g.poly([[x, y - h], [x + w, y], [x, y + h], [x - w, y]]);
      const cuts = g.U(
        diamond(-11, 98, 4.5, 7), diamond(11, 98, 4.5, 7),
        g.arc(0, 94, 16, 205, 335, 3.4), g.circle(-19, 86, 3.2), g.circle(19, 86, 3.2),
        diamond(-26, 28, 6, 9), diamond(0, 22, 6, 9), diamond(26, 28, 6, 9),
        ...[-34, -17, 0, 17, 34].map(x => g.circle(x, 62, 2.4)),
        g.circle(-55, 143, 2.2), g.circle(55, 143, 2.2), g.circle(0, 156, 2.2));
      return { body, cuts, zones: [{ key: 'face', cs: g.U(face, ruff) }, { key: 'hat', cs: g.U(hatL, g.D(band, g.rect(0, 90, 40, 140))) }, { key: 'bells', cs: bells }] };
    },
  },
  snowman: {
    label: 'Snowman', color: '#f4f6f8',
    zones: { hat: { label: 'Hat', color: '#22252b' }, scarf: { label: 'Scarf', color: '#c8102e' }, nose: { label: 'Nose', color: '#f28c28' } },
    draw: g => {
      const hat = g.U(g.cap(-26, 170, 26, 170, 6), g.rect(-16, 170, 16, 196, 3));
      const scarf = g.U(g.cap(-25, 128, 25, 128, 10), g.cap(14, 128, 22, 100, 10));
      const nose = g.poly([[-1, 148], [-1, 141], [16, 144]]);
      const body = g.U(g.circle(0, 42, 44), g.circle(0, 100, 31), g.circle(0, 148, 23), hat, scarf, nose,
        g.cap(-26, 106, -64, 130, 7), g.cap(-56, 125, -60, 142, 5), g.cap(26, 106, 64, 128, 7), g.cap(56, 123, 64, 140, 5));
      const cuts = g.U(
        g.circle(-8, 154, 3), g.circle(8, 154, 3),
        ...[-10, -5, 0, 5, 10].map(x => g.circle(x, 137 + Math.abs(x) * 0.25, 1.6)),
        g.circle(0, 108, 4), g.circle(0, 92, 4), g.circle(0, 58, 5), g.circle(0, 40, 5), g.circle(0, 22, 5),
        g.cap(-20, 124, -20, 132, 2), g.cap(-10, 124, -10, 132, 2), g.cap(0, 124, 0, 132, 2), g.cap(10, 124, 10, 132, 2),
        g.rect(-15, 176, 15, 179, 0));
      return { body, cuts, zones: [{ key: 'hat', cs: hat }, { key: 'scarf', cs: scarf }, { key: 'nose', cs: nose }] };
    },
  },
  bear: {
    label: 'Teddy bear', color: '#8a5a3c',
    zones: { muzzle: { label: 'Muzzle & belly', color: '#e2c29a' } },
    draw: g => {
      const muzzle = g.ellipse(0, 112, 15, 12), belly = g.ellipse(0, 48, 28, 30);
      const body = g.U(g.circle(-28, 148, 14), g.circle(28, 148, 14), g.circle(0, 122, 34), g.ellipse(0, 52, 48, 46),
        g.ellipse(-42, 62, 13, 25, -18), g.ellipse(42, 62, 13, 25, 18), g.ellipse(-26, 12, 21, 12), g.ellipse(26, 12, 21, 12));
      const cuts = g.U(
        g.circle(-12, 128, 3.6), g.circle(12, 128, 3.6),
        g.ellipse(0, 115, 6, 4.2), g.cap(0, 110, -5, 104, 2.2), g.cap(0, 110, 5, 104, 2.2),
        g.circle(-28, 149, 6), g.circle(28, 149, 6),
        g.heart(0, 46, 13), g.circle(-26, 10, 4), g.circle(26, 10, 4));
      return { body, cuts, zones: [{ key: 'muzzle', cs: g.U(muzzle, belly) }] };
    },
  },
  cat: {
    label: 'Cat', color: '#3a3f47',
    zones: { chest: { label: 'Chest', color: '#ffffff' }, nose: { label: 'Nose', color: '#f4a6b8' } },
    draw: g => {
      const chest = g.ellipse(0, 66, 17, 26), nose = g.poly([[-4, 114], [4, 114], [0, 109]]);
      const earL = g.poly([[-30, 124], [-8, 140], [-30, 166]]), earR = earL.mirror([1, 0]);
      const body = g.U(g.ellipse(0, 50, 40, 48), g.ellipse(0, 14, 48, 14), g.ellipse(0, 118, 33, 28), earL, earR,
        g.cap(38, 16, 62, 40, 11), g.cap(62, 40, 60, 78, 11), g.cap(60, 78, 50, 92, 11));
      const lens = (x, y) => g.I(g.circle(x, y - 6, 9), g.circle(x, y + 6, 9));
      const cuts = g.U(
        lens(-12, 122), lens(12, 122),
        g.cap(0, 108, -4, 103, 2), g.cap(0, 108, 4, 103, 2),
        g.cap(-10, 112, -34, 116, 1.8), g.cap(-10, 108, -34, 106, 1.8), g.cap(10, 112, 34, 116, 1.8), g.cap(10, 108, 34, 106, 1.8),
        g.poly([[-25, 134], [-13, 141], [-26, 156]]), g.poly([[25, 134], [13, 141], [26, 156]]),
        g.circle(-14, 8, 3), g.circle(14, 8, 3));
      return { body, cuts, zones: [{ key: 'chest', cs: chest }, { key: 'nose', cs: nose }] };
    },
  },
  owl: {
    label: 'Owl', color: '#7a5233',
    zones: { face: { label: 'Face & belly', color: '#f1e2c4' }, beak: { label: 'Beak & feet', color: '#f2a31b' } },
    draw: g => {
      const face = g.U(g.ellipse(-19, 118, 20, 19), g.ellipse(19, 118, 20, 19)), belly = g.ellipse(0, 60, 30, 36);
      const beak = g.poly([[-6, 108], [6, 108], [0, 94]]), feet = g.U(g.ellipse(-14, 8, 12, 7), g.ellipse(14, 8, 12, 7));
      const tuftL = g.poly([[-44, 130], [-18, 146], [-46, 168]]);
      const body = g.U(g.ellipse(0, 84, 48, 72), tuftL, tuftL.mirror([1, 0]), g.ellipse(-46, 74, 13, 38, 8), g.ellipse(46, 74, 13, 38, -8), feet, face);
      const vee = (x, y) => g.U(g.cap(x - 6, y + 4, x, y, 2.2), g.cap(x, y, x + 6, y + 4, 2.2));
      const cuts = g.U(g.circle(-19, 119, 10), g.circle(19, 119, 10),
        ...[[-12, 74], [12, 74], [0, 64], [-14, 54], [14, 54], [0, 44], [-8, 34], [8, 34]].map(([x, y]) => vee(x, y)));
      return { body, cuts, zones: [{ key: 'face', cs: g.U(face, belly) }, { key: 'beak', cs: g.U(beak, feet) }] };
    },
  },
  ghost: {
    label: 'Ghost', color: '#f4f4f4', zones: {},
    draw: g => {
      const body = g.U(g.circle(0, 122, 44), g.rect(-44, 24, 44, 122, 0), ...[-33, -11, 11, 33].map(x => g.circle(x, 24, 11.5)),
        g.ellipse(-48, 88, 10, 18, 20), g.ellipse(48, 88, 10, 18, -20));
      const cuts = g.U(g.ellipse(-15, 130, 7, 11), g.ellipse(15, 130, 7, 11), g.ellipse(0, 100, 9, 13), g.circle(-26, 112, 3), g.circle(26, 112, 3));
      return { body, cuts, zones: [] };
    },
  },
  pumpkin: {
    label: 'Pumpkin', color: '#ef7d1a',
    zones: { stem: { label: 'Stem & leaf', color: '#3f7d2c' } },
    draw: g => {
      const stem = g.U(g.cap(0, 108, 6, 130, 10), g.ellipse(18, 122, 12, 6, 25));
      const body = g.U(g.ellipse(0, 60, 34, 54), g.ellipse(-26, 58, 32, 50), g.ellipse(26, 58, 32, 50), g.ellipse(-46, 56, 22, 44), g.ellipse(46, 56, 22, 44), stem);
      const cuts = g.U(
        g.poly([[-32, 76], [-10, 76], [-21, 94]]), g.poly([[32, 76], [10, 76], [21, 94]]),
        g.poly([[-6, 60], [6, 60], [0, 70]]),
        g.poly([[-36, 48], [-27, 43], [-20, 49], [-12, 40], [-6, 46], [0, 38], [6, 46], [12, 40], [20, 49], [27, 43], [36, 48], [24, 30], [0, 24], [-24, 30]]));
      return { body, cuts, zones: [{ key: 'stem', cs: stem }] };
    },
  },
  tree: {
    label: 'Christmas tree', color: '#1f7a3a',
    zones: { star: { label: 'Star', color: '#f2c230' }, trunk: { label: 'Trunk', color: '#7a4a2a' } },
    draw: g => {
      const star = g.star(0, 156, 16, 7, 5), trunk = g.rect(-11, 0, 11, 22, 2);
      const body = g.U(trunk, g.poly([[-58, 18], [58, 18], [0, 82]]).offset(3, 'Round'), g.poly([[-47, 56], [47, 56], [0, 116]]).offset(3, 'Round'),
        g.poly([[-36, 92], [36, 92], [0, 146]]).offset(3, 'Round'), star);
      const cuts = g.U(
        ...[[-30, 30], [0, 36], [30, 30], [-16, 50], [16, 50], [-24, 70], [24, 70], [0, 80], [-14, 100], [14, 100], [0, 120]].map(([x, y]) => g.circle(x, y, 4)),
        g.cap(-40, 24, 40, 44, 2.4), g.cap(-30, 64, 30, 82, 2.4), g.cap(-22, 98, 22, 112, 2.4),
        g.star(0, 156, 7, 3, 5));
      return { body, cuts, zones: [{ key: 'trunk', cs: trunk }, { key: 'star', cs: star }] };
    },
  },
};

// 2D drawing helpers over a manifold CrossSection class.
export function shapes(CS) {
  const circle = (x, y, r) => CS.circle(r, Math.max(24, Math.round(r * 4))).translate([x, y]);
  const ellipse = (x, y, rx, ry, rot = 0) => CS.circle(1, 96).scale([rx, ry]).rotate(rot).translate([x, y]);
  const poly = pts => CS.nonZero([pts]);
  const U = (...l) => CS.union(l.filter(Boolean));
  const I = (a, b) => a.intersect(b);
  const D = (a, b) => a.subtract(b);
  const cap = (x1, y1, x2, y2, w) => CS.hull([circle(x1, y1, w / 2), circle(x2, y2, w / 2)]);
  const rect = (x0, y0, x1, y1, r = 0) => r > 0 ? CS.square([x1 - x0 - 2 * r, y1 - y0 - 2 * r]).translate([x0 + r, y0 + r]).offset(r, 'Round', 2, 32) : CS.square([x1 - x0, y1 - y0]).translate([x0, y0]);
  const star = (x, y, R, r, n) => poly(Array.from({ length: 2 * n }, (_, k) => { const a = Math.PI / 2 + k * Math.PI / n, q = k % 2 ? r : R; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
  const heart = (x, y, s) => U(circle(x - s * 0.5, y + s * 0.25, s * 0.55), circle(x + s * 0.5, y + s * 0.25, s * 0.55),
    poly([[x - s * 1.02, y + s * 0.1], [x + s * 1.02, y + s * 0.1], [x, y - s * 1.05]]));
  const arc = (x, y, r, a0, a1, w) => { // a thick arc between two angles (degrees), with round ends
    const n = 40, out = [], inn = [];
    for (let k = 0; k <= n; k++) { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; out.push([x + Math.cos(a) * (r + w / 2), y + Math.sin(a) * (r + w / 2)]); inn.push([x + Math.cos(a) * (r - w / 2), y + Math.sin(a) * (r - w / 2)]); }
    const end = a => circle(x + Math.cos(a * Math.PI / 180) * r, y + Math.sin(a * Math.PI / 180) * r, w / 2);
    return U(poly([...out, ...inn.reverse()]), end(a0), end(a1));
  };
  return { circle, ellipse, poly, U, I, D, cap, rect, star, heart, arc };
}
