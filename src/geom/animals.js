// Sitting baby animals for the birth sign, drawn from circles and ellipses (our own simple artwork).
// Each returns regions as seen from the front, later ones on top: { role: 'main' | 'light' | 'dark', cs }.
// main = body colour, light = muzzle, belly, inner ears, pale = the card colour (a lamb's wool), dark = eyes and nose. About 1 unit tall, feet on y = 0.

export const ANIMALS = {
  teddy:    { label: 'Teddy bear' },
  bunny:    { label: 'Bunny' },
  elephant: { label: 'Elephant' },
  lamb:     { label: 'Lamb' },
  fox:      { label: 'Fox' },
  dolphin:  { label: 'Dolphin and wave' },
  none:     { label: 'None' },
};

export function makeAnimal(CS, type) {
  const circle = (x, y, r) => CS.circle(r, 64).translate([x, y]);
  const ellipse = (x, y, rx, ry, rot = 0) => CS.circle(1, 64).scale([rx, ry]).rotate(rot).translate([x, y]);
  const poly = pts => CS.nonZero([pts]);
  const U = a => CS.union(a);
  const both = f => [f(1), f(-1)];
  const eyes = (y, dx, r) => U([circle(-dx, y, r), circle(dx, y, r)]);
  let L;
  switch (type) {
    case 'bunny': {
      const ears = U(both(s => ellipse(0.085 * s, 0.86, 0.068, 0.2, 10 * s)));
      const main = U([ears, ellipse(0, 0.56, 0.21, 0.19), ellipse(0, 0.24, 0.21, 0.23),
        ...both(s => ellipse(0.2 * s, 0.3, 0.065, 0.12, 30 * s)), ...both(s => ellipse(0.13 * s, 0.045, 0.1, 0.058))]);
      const light = U([...both(s => ellipse(0.085 * s, 0.87, 0.032, 0.14, 10 * s)), ellipse(0, 0.22, 0.13, 0.15),
        ...both(s => circle(0.04 * s, 0.5, 0.048))]);
      const dark = U([eyes(0.6, 0.085, 0.03), poly([[-0.03, 0.545], [0.03, 0.545], [0, 0.515]]).offset(0.008, 'Round')]);
      L = [{ role: 'main', cs: main }, { role: 'light', cs: light }, { role: 'dark', cs: dark }];
      break;
    }
    case 'elephant': {
      const trunk = U([ellipse(0, 0.47, 0.06, 0.1), ellipse(0.015, 0.37, 0.05, 0.07, 10), ellipse(0.05, 0.31, 0.045, 0.045)]);
      const main = U([...both(s => ellipse(0.25 * s, 0.6, 0.17, 0.2, -10 * s)), circle(0, 0.6, 0.22), trunk,
        ellipse(0, 0.22, 0.24, 0.23), ...both(s => ellipse(0.24 * s, 0.3, 0.07, 0.12, 25 * s)),
        ...both(s => CS.square([0.13, 0.12], true).offset(0.025, 'Round').translate([0.13 * s, 0.07]))]);
      const light = U([...both(s => ellipse(0.27 * s, 0.6, 0.11, 0.14, -10 * s)).map(e => e.subtract(circle(0, 0.6, 0.235))),
        ellipse(0, 0.17, 0.13, 0.11), ...both(s => ellipse(0.13 * s, 0.03, 0.06, 0.022))]).subtract(trunk.offset(0.02, 'Round'));
      const dark = eyes(0.66, 0.09, 0.03);
      L = [{ role: 'main', cs: main }, { role: 'light', cs: light }, { role: 'dark', cs: dark }];
      break;
    }
    case 'lamb': {
      const wool = [];
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; wool.push(circle(0.24 * Math.cos(a), 0.27 + 0.22 * Math.sin(a), 0.085)); }
      const head = [];
      for (let i = 0; i < 9; i++) { const a = (0.1 + i / 8 * 0.8) * Math.PI; head.push(circle(0.17 * Math.cos(a), 0.62 + 0.15 * Math.sin(a), 0.07)); }
      const body = U([...wool, ellipse(0, 0.27, 0.26, 0.24), ...head, circle(0, 0.64, 0.16)]);
      const face = U([ellipse(0, 0.56, 0.13, 0.15), ...both(s => ellipse(0.2 * s, 0.6, 0.09, 0.04, -20 * s)),
        ...both(s => CS.square([0.08, 0.1], true).offset(0.02, 'Round').translate([0.12 * s, 0.05]))]);
      const dark = U([eyes(0.6, 0.06, 0.026), ellipse(0, 0.495, 0.035, 0.022)]);
      L = [{ role: 'pale', cs: body }, { role: 'main', cs: face }, { role: 'dark', cs: dark }];
      break;
    }
    case 'fox': {
      const head = U([poly([[-0.3, 0.68], [0.3, 0.68], [0, 0.38]]).offset(0.05, 'Round'), ellipse(0, 0.62, 0.22, 0.14),
        ...both(s => poly([[0.08 * s, 0.7], [0.28 * s, 0.7], [0.22 * s, 0.95]]).offset(0.03, 'Round'))]);
      const tail = U([ellipse(0.27, 0.15, 0.1, 0.2, -50), ellipse(0.36, 0.26, 0.07, 0.09, -50)]);
      const main = U([head, ellipse(0, 0.22, 0.2, 0.23), tail, ...both(s => ellipse(0.12 * s, 0.04, 0.085, 0.05))]);
      const light = U([...both(s => poly([[0.02 * s, 0.6], [0.27 * s, 0.66], [0.04 * s, 0.42]]).offset(0.03, 'Round')), ellipse(0, 0.2, 0.11, 0.16),
        ellipse(0.39, 0.29, 0.05, 0.06, -50), ...both(s => poly([[0.14 * s, 0.73], [0.23 * s, 0.73], [0.2 * s, 0.88]]).offset(0.01, 'Round'))]);
      const dark = U([eyes(0.6, 0.085, 0.028), circle(0, 0.4, 0.035)]);
      L = [{ role: 'main', cs: main }, { role: 'light', cs: light }, { role: 'dark', cs: dark }];
      break;
    }
    case 'dolphin': { // leaping up and to the right out of a curling wave
      const C = [0.95, 0.12], R = 0.78, a0 = 186, a1 = 98, N = 60;
      const at = t => { const a = (a0 + (a1 - a0) * t) * Math.PI / 180; return { p: [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)], n: [Math.cos(a), Math.sin(a)] }; }; // n points away from the centre: the back
      const half = t => (t > 0.9 ? 0.034 : Math.max(0.018, 0.15 * Math.sin(Math.PI * Math.min(1, Math.pow(t, 0.8) / 0.97))));
      const side = (k, f = 1, t0 = 0, t1 = 1) => { const pts = []; for (let i = 0; i <= N; i++) { const t = t0 + (t1 - t0) * i / N, { p, n } = at(t), w = half(t) * f; pts.push([p[0] + n[0] * w * k, p[1] + n[1] * w * k]); } return pts; };
      const body = poly([...side(1), ...side(-1).reverse()]).offset(0.01, 'Round');
      const onBack = (t, out) => { const { p, n } = at(t), w = half(t); return [p[0] + n[0] * (w + out), p[1] + n[1] * (w + out)]; };
      const fin = poly([onBack(0.4, -0.02), onBack(0.58, -0.02), (() => { const q = onBack(0.43, 0.13); return q; })()]).offset(0.012, 'Round');
      const flip = (t, out) => { const { p, n } = at(t), w = half(t); return [p[0] - n[0] * (w + out), p[1] - n[1] * (w + out)]; };
      const flipper = poly([flip(0.62, -0.03), flip(0.72, -0.03), flip(0.58, 0.1)]).offset(0.012, 'Round');
      const tail = at(0), tg = [-tail.n[1], tail.n[0]];
      const fluke = k => ellipse(tail.p[0] - tg[0] * 0.02 + tail.n[0] * 0.09 * k, tail.p[1] - tg[1] * 0.02 + tail.n[1] * 0.09 * k, 0.1, 0.035, Math.atan2(tail.n[1], tail.n[0]) * 180 / Math.PI + 18 * k);
      const dolphin = U([body, fin, flipper, fluke(1), fluke(-1)]);
      const belly = poly([...side(-1, 1, 0.3, 0.93), ...side(-0.2, 1, 0.3, 0.93).reverse()]).intersect(body);
      const eye = (() => { const { p, n } = at(0.85); return circle(p[0] + n[0] * 0.035, p[1] + n[1] * 0.035, 0.022); })();
      // a curling wave: a band with a wavy top and two hooked crests
      const wpts = []; for (let k = 0; k <= 60; k++) { const x = -0.2 + 1.3 * k / 60; wpts.push([x, 0.1 + 0.035 * Math.sin(x * 14)]); }
      const band = CS.nonZero([[...wpts, [1.1, -0.02], [-0.2, -0.02]]]);
      const curl = (x, y, r) => circle(x, y, r).subtract(circle(x + 0.42 * r, y + 0.22 * r, 0.72 * r)).intersect(CS.square([4, 4]).translate([-2, y - r * 0.2]));
      const wave = U([band, curl(0.66, 0.2, 0.2), curl(0.02, 0.15, 0.13), circle(0.66, 0.06, 0.14)]).intersect(CS.square([3, 3]).translate([-1.5, -0.02]));
      L = [{ role: 'dark', cs: dolphin }, { role: 'pale', cs: belly }, { role: 'light', cs: eye }, { role: 'pale', cs: wave }];
      break;
    }
    default: { // teddy
      const main = U([circle(0, 0.62, 0.25), ...both(s => circle(0.2 * s, 0.82, 0.1)), ellipse(0, 0.25, 0.24, 0.25),
        ...both(s => ellipse(0.23 * s, 0.33, 0.08, 0.14, 28 * s)), ...both(s => circle(0.15 * s, 0.08, 0.1))]);
      const light = U([...both(s => circle(0.2 * s, 0.82, 0.05)), ellipse(0, 0.52, 0.11, 0.08), ellipse(0, 0.22, 0.14, 0.15),
        ...both(s => circle(0.15 * s, 0.07, 0.052))]);
      const dark = U([eyes(0.66, 0.09, 0.03), ellipse(0, 0.555, 0.045, 0.03)]);
      L = [{ role: 'main', cs: main }, { role: 'light', cs: light }, { role: 'dark', cs: dark }];
    }
  }
  // regions as seen from the front: each later one covers the earlier ones
  const out = L.map((l, i) => ({ role: l.role, cs: i < L.length - 1 ? l.cs.subtract(CS.union(L.slice(i + 1).map(q => q.cs))) : l.cs }));
  const all = CS.union(L.map(l => l.cs)), b = all.bounds(), s = 1 / (b.max[1] - b.min[1]);
  return out.map(l => ({ role: l.role, cs: l.cs.translate([-(b.min[0] + b.max[0]) / 2, -b.min[1]]).scale(s) }));
}
