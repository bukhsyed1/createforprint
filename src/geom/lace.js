// Openwork ("cut lace") decorations for the layered plaque: outlines with pierced middles, so the colour
// below shows through. Drawn from formulas here; same shape of result as makeMotif, normalized to 1 unit.
// rib: the thinnest bar in the drawing, in units. The plaque thickens a motif whose bars would be under 0.9 mm.
export const LACE = {
  lflower:    { label: 'Lace flower',    roles: ['main', 'accent'], colors: { main: '#f49ac1', accent: '#f2c230' }, rib: 0.045 },
  ldaisy:     { label: 'Lace daisy',     roles: ['main', 'accent'], colors: { main: '#ffffff', accent: '#f2c230' }, rib: 0.035 },
  lrose:      { label: 'Lace rose',      roles: ['main'],           colors: { main: '#e8505b' }, rib: 0.045 },
  lbutterfly: { label: 'Lace butterfly', roles: ['main', 'accent'], colors: { main: '#4fa3e0', accent: '#2f3640' }, rib: 0.03 },
  ldragonfly: { label: 'Lace dragonfly', roles: ['main', 'accent'], colors: { main: '#7ed6a8', accent: '#2f3640' }, rib: 0.03 },
  lheart:     { label: 'Lace heart',     roles: ['main'],           colors: { main: '#e8505b' }, rib: 0.05 },
  lsprig:     { label: 'Lace sprig',     roles: ['main'],           colors: { main: '#2e8b57' }, rib: 0.032 },
  lmandala:   { label: 'Lace medallion', roles: ['main'],           colors: { main: '#9b6dd6' }, rib: 0.035 },
};

export function makeLace(CS, type) {
  const TAU = Math.PI * 2, U = a => CS.union(a);
  const circle = (x, y, r) => CS.circle(r, r < 0.06 ? 14 : 36).translate([x, y]);
  const line = (pts, w) => U(pts.slice(1).map((p, i) => CS.hull([circle(...pts[i], w / 2), circle(...p, w / 2)])));
  const ellipse = (x, y, rx, ry, rot = 0) => CS.circle(1, 48).scale([rx, ry]).rotate(rot).translate([x, y]);
  // a petal standing on (0, y0), widest near its tip when fat is high
  const petal = (y0, len, w, fat = 0.6) => {
    const p = [];
    for (let i = 0; i < 48; i++) { const t = i / 48 * TAU, f = (1 - Math.cos(t)) / 2; p.push([w / 2 * Math.sin(t) * (1 - fat + 2 * fat * f) / (1 + fat * 0.3), y0 + len * f]); }
    return CS.nonZero([p.reverse()]);
  };
  const ring = (n, f, off = 0) => U(Array.from({ length: n }, (_, i) => f(i).rotate(off + i * 360 / n)));
  const heart = s => { const p = []; for (let i = 0; i < 64; i++) { const t = i / 64 * TAU; p.push([16 * Math.sin(t) ** 3 / 34 * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) / 34 * s]); } return CS.nonZero([p.reverse()]); };
  const both = c => U([c, c.mirror([1, 0])]);
  let layers;
  switch (type) {
    case 'lflower': { // five broad petals, each window split by a short vein
      const petals = ring(5, () => petal(0.04, 0.46, 0.36, 0.55));
      const win = ring(5, () => petal(0.04, 0.46, 0.36, 0.55).offset(-0.05, 'Round').subtract(line([[0, 0], [0, 0.3]], 0.045)).subtract(circle(0, 0, 0.17)));
      const seeds = ring(5, () => circle(0, 0.07, 0.024), 36);
      layers = [{ role: 'main', cs: U([petals.subtract(win), circle(0, 0, 0.17)]).subtract(seeds) }, { role: 'accent', cs: circle(0, 0, 0.125).subtract(seeds) }];
      break;
    }
    case 'ldaisy': {
      const one = petal(0.1, 0.4, 0.2, 0.4);
      const win = ring(10, () => petal(0.1, 0.4, 0.2, 0.4).offset(-0.038, 'Round').subtract(circle(0, 0, 0.2)));
      const seeds = U([ring(6, () => circle(0, 0.085, 0.024)), circle(0, 0, 0.024)]);
      layers = [{ role: 'main', cs: U([ring(10, () => one).subtract(win), circle(0, 0, 0.2)]).subtract(seeds) }, { role: 'accent', cs: circle(0, 0, 0.15).subtract(seeds) }];
      break;
    }
    case 'lrose': { // a ruffled round bloom with curved slits, tighter towards the middle
      const slit = (r, w, a0, sweep) => line(Array.from({ length: 15 }, (_, i) => { const a = (a0 + sweep * i / 14) * Math.PI / 180, q = r * (1 + 0.1 * Math.sin(i / 14 * Math.PI)); return [Math.cos(a) * q, Math.sin(a) * q]; }), w);
      const bloom = U([circle(0, 0, 0.4), ring(7, () => circle(0, 0.33, 0.17))]);
      const cuts = [];
      for (let i = 0; i < 7; i++) cuts.push(slit(0.335, 0.07, 90 + i * 360 / 7 - 15, 30));
      for (let i = 0; i < 4; i++) cuts.push(slit(0.222, 0.06, 20 + i * 90, 54));
      for (let i = 0; i < 2; i++) cuts.push(slit(0.1, 0.05, 50 + i * 180, 95));
      layers = [{ role: 'main', cs: bloom.subtract(U(cuts)) }];
      break;
    }
    case 'lbutterfly': {
      const fore = petal(0, 0.6, 0.4, 0.7).rotate(-52).translate([0.02, 0.02]), hind = petal(0, 0.44, 0.36, 0.6).rotate(-142).translate([0.02, 0.03]);
      const cell = (len, w, rot, veins) => petal(0.1, len, w, 0.6).subtract(U(veins.map(a => line([[0, 0], [Math.sin(a) * 0.7, Math.cos(a) * 0.7]], 0.034)))).rotate(rot).translate([0.02, 0.025]);
      const dots = (d, rot, list) => U(list.map(([a, r]) => circle(Math.sin(a) * d, Math.cos(a) * d, r))).rotate(rot).translate([0.02, 0.025]);
      const wing = U([fore, hind]).subtract(U([
        cell(0.33, 0.29, -52, [0]), cell(0.2, 0.22, -142, [0]),
        dots(0.5, -52, [[-0.2, 0.03], [0, 0.04], [0.2, 0.03]]), dots(0.365, -142, [[-0.24, 0.024], [0, 0.03], [0.24, 0.024]]),
      ]));
      const feeler = line([[0.01, 0.2], [0.04, 0.3], [0.1, 0.375]], 0.032).add(circle(0.11, 0.385, 0.03));
      layers = [{ role: 'main', cs: both(wing) }, { role: 'accent', cs: U([ellipse(0, 0.02, 0.036, 0.2), circle(0, 0.21, 0.045), both(feeler)]) }];
      break;
    }
    case 'ldragonfly': {
      const w = (len, rot, y) => {
        const p = petal(0, len, 0.17, 0.5), veins = U([line([[0, 0], [0, len]], 0.03), ...[0.45, 0.7].map(f => line([[-0.1, len * f - 0.03], [0, len * f], [0.1, len * f - 0.03]], 0.03))]);
        return p.subtract(p.offset(-0.032, 'Round').subtract(veins).subtract(circle(0, 0, 0.1))).rotate(rot).translate([0, y]);
      };
      layers = [{ role: 'main', cs: both(U([w(0.5, -76, 0.2), w(0.44, -108, 0.13)])) },
        { role: 'accent', cs: U([ellipse(0, 0.17, 0.05, 0.11), circle(0, 0.31, 0.06), line([[0, 0.1], [0.015, -0.2], [0, -0.45]], 0.05), circle(0, -0.45, 0.033)]) }];
      break;
    }
    case 'lheart': { // a heart frame with a small heart held inside by three bars
      const o = heart(1), inner = heart(0.46).translate([0, 0.01]);
      const bars = U([line([[0, 0.5], [0, -0.5]], 0.055), both(line([[0.1, 0.1], [0.5, 0.26]], 0.055))]);
      layers = [{ role: 'main', cs: o.subtract(o.offset(-0.07, 'Round').subtract(inner).subtract(bars)) }];
      break;
    }
    case 'lsprig': {
      const at = t => [0.07 * Math.sin(t * 3), -0.5 + t * 0.72];
      const leaf = (t, rot, len) => { const p = petal(0, len, len * 0.5, 0.1); return p.subtract(p.offset(-0.034, 'Round').subtract(line([[0, 0], [0, len]], 0.032))).rotate(rot).translate(at(t)); };
      layers = [{ role: 'main', cs: U([line(Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.042),
        leaf(0.25, -58, 0.32), leaf(0.36, 58, 0.32), leaf(0.55, -50, 0.3), leaf(0.67, 50, 0.29), leaf(0.82, -40, 0.25), leaf(0.9, 42, 0.24), leaf(1, 0, 0.28)]) }];
      break;
    }
    default: { // lmandala
      const disc = U([circle(0, 0, 0.43), ring(12, () => circle(0, 0.42, 0.08))]);
      layers = [{ role: 'main', cs: disc.subtract(U([ring(12, () => circle(0, 0.42, 0.034)), ring(8, () => petal(0.17, 0.18, 0.13, 0.5)), ring(8, () => circle(0, 0.315, 0.028), 22.5), ring(8, () => circle(0, 0.115, 0.022)), circle(0, 0, 0.05)])) }];
    }
  }
  const b = U(layers.map(l => l.cs)).bounds(), s = 1 / Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1]);
  return layers.map(l => ({ role: l.role, cs: l.cs.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale(s) }));
}
