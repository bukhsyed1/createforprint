// Decoration motifs, drawn procedurally as 2D cross-sections.
// Each motif returns layers [{ role: 'main'|'accent'|'accent2', cs }], normalized to ~1 unit tall/wide.
// role colors are chosen in the GUI per motif type.

import { LACE, makeLace } from './lace.js';

export const MOTIFS = {
  star:      { label: 'Star',       roles: ['main'],                       colors: { main: '#ffffff' } },
  sparkle:   { label: 'Sparkle',    roles: ['main'],                       colors: { main: '#f2c230' } },
  heart:     { label: 'Heart',      roles: ['main'],                       colors: { main: '#e8505b' } },
  cloud:     { label: 'Cloud',      roles: ['main'],                       colors: { main: '#ffffff' } },
  moon:      { label: 'Moon',       roles: ['main'],                       colors: { main: '#ffffff' } },
  crown:     { label: 'Crown',      roles: ['main', 'accent'],             colors: { main: '#f2c230', accent: '#ffffff' } },
  bear:      { label: 'Teddy bear', roles: ['main', 'accent'],             colors: { main: '#8a5a3c', accent: '#ffffff' } },
  rainbow:   { label: 'Rainbow',    roles: ['main', 'accent', 'accent2'],  colors: { main: '#e8505b', accent: '#f2c230', accent2: '#4fa3e0' } },
  snowflake: { label: 'Snowflake',  roles: ['main'],                       colors: { main: '#ffffff' } },
  tree:      { label: 'Xmas tree',  roles: ['main', 'accent', 'accent2'],  colors: { main: '#2e8b57', accent: '#8a5a3c', accent2: '#f2c230' } },
  ornament:  { label: 'Bauble',     roles: ['main', 'accent'],             colors: { main: '#e8505b', accent: '#f2c230' } },
  gift:      { label: 'Gift',       roles: ['main', 'accent'],             colors: { main: '#e8505b', accent: '#f2c230' } },
  flower:    { label: 'Flower',     roles: ['main', 'accent'],             colors: { main: '#f49ac1', accent: '#f2c230' } },
  leaf:      { label: 'Leaf',       roles: ['main'],                       colors: { main: '#2e8b57' } },
  butterfly: { label: 'Butterfly',  roles: ['main', 'accent'],             colors: { main: '#9b6dd6', accent: '#333333' } },
  paw:       { label: 'Paw',        roles: ['main'],                       colors: { main: '#333333' } },
  bone:      { label: 'Bone',       roles: ['main'],                       colors: { main: '#ffffff' } },
  balloon:   { label: 'Balloon',    roles: ['main'],                       colors: { main: '#e8505b' } },
  santahat:  { label: 'Santa hat',  roles: ['main', 'accent'],             colors: { main: '#d62828', accent: '#ffffff' } },
  hotair:    { label: 'Hot-air balloon', roles: ['main', 'accent'],        colors: { main: '#f4a7b9', accent: '#c9a27a' } },
  rose:      { label: 'Rose',       roles: ['main', 'accent'],             colors: { main: '#f4a7b9', accent: '#7fae5a' } },
  puffcloud: { label: 'Cloud cluster', roles: ['main'],                    colors: { main: '#ffffff' } },
  star3d:    { label: 'Faceted star', roles: ['main'],                     colors: { main: '#ffffff' } },
  dot:       { label: 'Confetti',   roles: ['main'],                       colors: { main: '#f2c230' } },
  planet:    { label: 'Planet',     roles: ['main', 'accent'],             colors: { main: '#f28c38', accent: '#ffffff' } },
  rocket:    { label: 'Rocket',     roles: ['main', 'accent'],             colors: { main: '#ffffff', accent: '#e8505b' } },
  note:      { label: 'Music note', roles: ['main'],                       colors: { main: '#333333' } },
  football:  { label: 'Soccer ball',       roles: ['main', 'accent'],             colors: { main: '#ffffff', accent: '#333333' } },
  anchor:    { label: 'Anchor',     roles: ['main'],                       colors: { main: '#1f4e79' } },
  // one-colour versions and chunky shapes: one solid piece each, no small separate parts
  ball1:      { label: 'Soccer ball',      roles: ['main'], colors: { main: '#ffffff' } },
  crown1:     { label: 'Crown (1 color)',     roles: ['main'], colors: { main: '#f2c230' } },
  bear1:      { label: 'Teddy (1 color)',     roles: ['main'], colors: { main: '#8a5a3c' } },
  rocket1:    { label: 'Rocket (1 color)',    roles: ['main'], colors: { main: '#ffffff' } },
  planet1:    { label: 'Planet (1 color)',    roles: ['main'], colors: { main: '#f28c38' } },
  tree1:      { label: 'Xmas tree (1 color)', roles: ['main'], colors: { main: '#2e8b57' } },
  ornament1:  { label: 'Bauble (1 color)',    roles: ['main'], colors: { main: '#e8505b' } },
  gift1:      { label: 'Gift (1 color)',      roles: ['main'], colors: { main: '#e8505b' } },
  flower1:    { label: 'Flower (1 color)',    roles: ['main'], colors: { main: '#f49ac1' } },
  butterfly1: { label: 'Butterfly (1 color)', roles: ['main'], colors: { main: '#9b6dd6' } },
  sun:        { label: 'Sun',                 roles: ['main'], colors: { main: '#f2c230' } },
  cat:        { label: 'Cat',                 roles: ['main'], colors: { main: '#f28c38' } },
  fish:       { label: 'Fish',                roles: ['main'], colors: { main: '#4fa3e0' } },
  house:      { label: 'House',               roles: ['main'], colors: { main: '#e8505b' } },
  car:        { label: 'Car',                 roles: ['main'], colors: { main: '#e8505b' } },
  trophy:     { label: 'Trophy',              roles: ['main'], colors: { main: '#f2c230' } },
  bolt:       { label: 'Lightning',           roles: ['main'], colors: { main: '#f2c230' } },
  tulip:      { label: 'Tulip',               roles: ['main'], colors: { main: '#e8505b' } },
  ...LACE, // openwork: light or the colour below shows through
};
export const oneColor = type => (MOTIFS[type]?.roles.length || 1) === 1;

// Themes = one-click decoration presets (all editable afterwards).
export const THEMES = {
  none:      { label: 'None',      counts: {}, features: [] },
  baby:      { label: 'Baby',      counts: { star: 9, cloud: 3 }, features: [{ type: 'crown1', anchor: 'top', size: 1.6 }, { type: 'bear1', anchor: 'bottom-right', size: 1.7 }, { type: 'moon', anchor: 'top-right', size: 1.1 }] },
  christmas: { label: 'Christmas', counts: { snowflake: 6, star: 3, ornament1: 3 }, features: [{ type: 'tree1', anchor: 'bottom-left', size: 1.8 }, { type: 'gift1', anchor: 'bottom-right', size: 1.3 }] },
  love:      { label: 'Love',      counts: { heart: 8, sparkle: 4 }, features: [{ type: 'heart', anchor: 'top-right', size: 1.6 }] },
  space:     { label: 'Space',     counts: { star: 10, dot: 4 }, features: [{ type: 'rocket1', anchor: 'bottom-right', size: 1.8 }, { type: 'planet1', anchor: 'top-left', size: 1.5 }, { type: 'moon', anchor: 'top-right', size: 1.1 }] },
  garden:    { label: 'Garden',    counts: { flower1: 6, leaf: 4 }, features: [{ type: 'butterfly1', anchor: 'top-right', size: 1.6 }] },
  pets:      { label: 'Pets',      counts: { paw: 7, bone: 2 }, features: [{ type: 'heart', anchor: 'top', size: 1.2 }] },
  birthday:  { label: 'Birthday',  counts: { dot: 12, star: 4 }, features: [{ type: 'balloon', anchor: 'top-left', size: 1.7 }, { type: 'balloon', anchor: 'top-right', size: 1.5 }, { type: 'gift1', anchor: 'bottom-right', size: 1.4 }] },
  rainbow:   { label: 'Rainbow',   counts: { cloud: 3, sparkle: 5, heart: 3 }, features: [] },
  sports:    { label: 'Sports',    counts: { star: 6 }, features: [{ type: 'ball1', anchor: 'bottom-right', size: 1.6 }, { type: 'ball1', anchor: 'top-left', size: 1.1 }] },
  music:     { label: 'Music',     counts: { note: 6, sparkle: 3 }, features: [] },
  lace:      { label: 'Lace garden', counts: { lflower: 4, lbutterfly: 2, heart: 4 }, features: [] },
  nursery3d: { label: 'Nursery 3D', counts: { star: 8, puffcloud: 3 }, features: [{ type: 'hotair', anchor: 'top', size: 2 }, { type: 'star3d', anchor: 'top-right', size: 1.5 }, { type: 'bear1', anchor: 'bottom-right', size: 1.7 }, { type: 'moon', anchor: 'top-left', size: 1.1 }] },
  roses:     { label: 'Roses & balloons', counts: { puffcloud: 3 }, features: [{ type: 'hotair', anchor: 'top-left', size: 1.9 }, { type: 'hotair', anchor: 'top-left', size: 1.6 }, { type: 'rose', anchor: 'bottom', size: 1.4 }, { type: 'rose', anchor: 'bottom', size: 1.2 }, { type: 'rose', anchor: 'bottom-left', size: 1.2 }] },
  nautical:  { label: 'Nautical',  counts: { star: 5 }, features: [{ type: 'anchor', anchor: 'bottom-right', size: 1.7 }] },
};

// A motif at a size in mm. Lace bars are thickened to at least `bar` mm, and slits too narrow to print close up.
export function motifAt(CS, type, size, bar = 0.9) {
  const layers = makeMotif(CS, type).map(l => ({ role: l.role, cs: l.cs.scale(size) }));
  if (!LACE[type]) return layers;
  const grow = Math.max(0, (bar - size * LACE[type].rib) / 2);
  return layers.map(l => ({ role: l.role, cs: l.cs.offset(grow + 0.2, 'Round').offset(-0.2, 'Round').simplify(0.03) }));
}

export function makeMotif(CS, type) {
  if (LACE[type]) return makeLace(CS, type);
  const circle = (x, y, r) => CS.circle(r, 48).translate([x, y]);
  const poly = pts => CS.nonZero([pts]);
  const ellipse = (x, y, rx, ry, rot = 0) => CS.circle(1, 48).scale([rx, ry]).rotate(rot).translate([x, y]);
  const rect = (x, y, w, h, rot = 0) => CS.square([w, h], true).rotate(rot).translate([x, y]);
  const U = arr => CS.union(arr);
  const starPts = (n, ro, ri, rot = 90) => {
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? ri : ro, a = (rot + i * 180 / n) * Math.PI / 180;
      p.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return p;
  };
  const heartPts = (s = 1, ox = 0, oy = 0) => {
    const p = [];
    for (let i = 0; i < 64; i++) {
      const t = i / 64 * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      p.push([ox + x / 34 * s, oy + (y + 2) / 34 * s]);
    }
    return p;
  };

  let layers;
  switch (type) {
    case 'star': layers = [{ role: 'main', cs: poly(starPts(5, 0.5, 0.21)).offset(0.03, 'Round') }]; break;
    case 'sparkle': layers = [{ role: 'main', cs: poly(starPts(4, 0.5, 0.12)) }]; break;
    case 'heart': layers = [{ role: 'main', cs: poly(heartPts()) }]; break;
    case 'cloud':
      layers = [{ role: 'main', cs: U([circle(-0.27, -0.02, 0.2), circle(0.02, 0.08, 0.28), circle(0.3, -0.03, 0.18), rect(0.01, -0.12, 0.62, 0.2).offset(0.04, 'Round')]) }];
      break;
    case 'moon': layers = [{ role: 'main', cs: circle(0, 0, 0.5).subtract(circle(0.22, 0.14, 0.42)) }]; break;
    case 'crown': {
      const band = poly([[-0.5, -0.32], [0.5, -0.32], [0.5, -0.12], [-0.5, -0.12]]);
      const body = poly([[-0.5, -0.15], [-0.5, 0.25], [-0.25, 0.02], [0, 0.32], [0.25, 0.02], [0.5, 0.25], [0.5, -0.15]]);
      const tips = U([circle(-0.5, 0.29, 0.07), circle(0, 0.37, 0.07), circle(0.5, 0.29, 0.07)]);
      const gems = U([circle(-0.27, -0.22, 0.05), circle(0, -0.22, 0.05), circle(0.27, -0.22, 0.05)]);
      layers = [{ role: 'main', cs: U([band, body, tips]) }, { role: 'accent', cs: gems }];
      break;
    }
    case 'bear': {
      const body = U([
        circle(0, 0.2, 0.27), circle(-0.21, 0.42, 0.1), circle(0.21, 0.42, 0.1),
        circle(0, -0.2, 0.28), circle(-0.27, -0.05, 0.1), circle(0.27, -0.05, 0.1),
        circle(-0.17, -0.44, 0.11), circle(0.17, -0.44, 0.11),
      ]);
      layers = [{ role: 'main', cs: body }, { role: 'accent', cs: poly(heartPts(0.32, 0, -0.22)) }];
      break;
    }
    case 'rainbow': {
      const band = (ro, ri) => circle(0, -0.25, ro).subtract(circle(0, -0.25, ri)).intersect(rect(0, 0.25, 1.2, 1));
      layers = [{ role: 'main', cs: band(0.5, 0.4) }, { role: 'accent', cs: band(0.4, 0.3) }, { role: 'accent2', cs: band(0.3, 0.2) }];
      break;
    }
    case 'snowflake': {
      const arms = [];
      for (let i = 0; i < 6; i++) {
        const a = i * 60;
        arms.push(rect(0, 0.25, 0.1, 0.5).rotate(a));
        arms.push(rect(0, 0, 0.09, 0.2).rotate(40).translate([0.07, 0.3]).rotate(a));
        arms.push(rect(0, 0, 0.09, 0.2).rotate(-40).translate([-0.07, 0.3]).rotate(a));
      }
      layers = [{ role: 'main', cs: U([...arms, circle(0, 0, 0.1)]) }];
      break;
    }
    case 'tree': {
      const t = (y, w, h) => poly([[-w / 2, y], [w / 2, y], [0, y + h]]);
      layers = [
        { role: 'main', cs: U([t(-0.3, 0.8, 0.35), t(-0.1, 0.62, 0.32), t(0.1, 0.44, 0.28)]).offset(0.02, 'Round') },
        { role: 'accent', cs: rect(0, -0.38, 0.14, 0.16) },
        { role: 'accent2', cs: poly(starPts(5, 0.11, 0.05)).translate([0, 0.4]) },
      ];
      break;
    }
    case 'ornament':
      layers = [{ role: 'main', cs: circle(0, -0.08, 0.4) }, { role: 'accent', cs: U([rect(0, 0.36, 0.2, 0.1), circle(0, 0.45, 0.06).subtract(circle(0, 0.45, 0.03))]) }];
      break;
    case 'gift': {
      const box = rect(0, -0.12, 0.8, 0.62);
      const ribbon = U([rect(0, -0.12, 0.14, 0.62), rect(0, -0.12, 0.8, 0.12), ellipse(-0.13, 0.27, 0.15, 0.09, 20), ellipse(0.13, 0.27, 0.15, 0.09, -20)]);
      layers = [{ role: 'main', cs: box }, { role: 'accent', cs: ribbon }];
      break;
    }
    case 'flower': {
      const petals = [];
      for (let i = 0; i < 6; i++) petals.push(circle(0, 0.28, 0.2).rotate(i * 60));
      layers = [{ role: 'main', cs: U(petals) }, { role: 'accent', cs: circle(0, 0, 0.15) }];
      break;
    }
    case 'leaf': layers = [{ role: 'main', cs: circle(-0.22, 0, 0.5).intersect(circle(0.22, 0, 0.5)).rotate(35) }]; break;
    case 'butterfly':
      layers = [
        { role: 'main', cs: U([ellipse(-0.24, 0.14, 0.22, 0.27, 25), ellipse(0.24, 0.14, 0.22, 0.27, -25), ellipse(-0.2, -0.2, 0.16, 0.18, -20), ellipse(0.2, -0.2, 0.16, 0.18, 20)]) },
        { role: 'accent', cs: ellipse(0, 0, 0.06, 0.38) },
      ];
      break;
    case 'paw':
      layers = [{ role: 'main', cs: U([ellipse(0, -0.17, 0.27, 0.22), ellipse(-0.31, 0.12, 0.115, 0.145, 20), ellipse(-0.115, 0.32, 0.115, 0.145, 5), ellipse(0.115, 0.32, 0.115, 0.145, -5), ellipse(0.31, 0.12, 0.115, 0.145, -20)]) }];
      break;
    case 'bone':
      layers = [{ role: 'main', cs: U([rect(0, 0, 0.7, 0.16), circle(-0.36, 0.08, 0.1), circle(-0.36, -0.08, 0.1), circle(0.36, 0.08, 0.1), circle(0.36, -0.08, 0.1)]).rotate(30) }];
      break;
    case 'balloon':
      layers = [{ role: 'main', cs: U([ellipse(0, 0.08, 0.3, 0.38), poly([[-0.06, -0.34], [0.06, -0.34], [0, -0.27]]).offset(0.02, 'Round'), rect(0.01, -0.42, 0.07, 0.16, 8)]) }];
      break;
    case 'dot': layers = [{ role: 'main', cs: circle(0, 0, 0.5) }]; break;
    case 'santahat': { // a floppy hat: a cone flopping over to the right, a furry brim and a pompom
      const cone = [[-0.42, -0.16], [0.42, -0.16], [0.4, 0.02], [0.44, 0.2], [0.5, 0.3], [0.4, 0.3], [0.2, 0.36], [0.0, 0.34], [-0.2, 0.24], [-0.34, 0.06]];
      layers = [{ role: 'main', cs: poly(cone).offset(0.03, 'Round') }, { role: 'accent', cs: U([rect(0, -0.2, 0.96, 0.18).offset(0.05, 'Round'), circle(0.5, 0.26, 0.12)]) }];
      break;
    }
    case 'hotair': { // a ribbed balloon envelope, ropes and a basket
      const env = [], n = 40;
      for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, y = Math.cos(t); env.push([0.3 * Math.sin(t) * (y < 0 ? 1 + y * 0.55 : 1), 0.16 + 0.32 * y]); }
      let e = poly(env.reverse()); if (e.area() < 0) e = poly([...env].reverse());
      const gore = k => { const pts = []; for (let i = 1; i <= 12; i++) { const t = i / 16 * Math.PI, y = Math.cos(t); pts.push([k * 0.3 * Math.sin(t) * (y < 0 ? 1 + y * 0.55 : 1), 0.16 + 0.32 * y]); } return pts; };
      const line = (pts, w) => U(pts.slice(1).map((q, i) => CS.hull([circle(pts[i][0], pts[i][1], w / 2), circle(q[0], q[1], w / 2)])));
      e = e.subtract(U([line(gore(0.38), 0.03), line(gore(-0.38), 0.03), line([[0, 0.44], [0, -0.04]], 0.03)]));
      const ropes = U([line([[-0.1, -0.06], [-0.08, -0.34]], 0.05), line([[0.1, -0.06], [0.08, -0.34]], 0.05)]);
      layers = [{ role: 'main', cs: U([e, ropes]) }, { role: 'accent', cs: rect(0, -0.4, 0.18, 0.14).offset(0.015, 'Round') }];
      break;
    }
    case 'rose': { // a rolled rose seen from above: a spiral of petals, two leaves
      const bloom = U([circle(0, 0.06, 0.34), ...[0, 72, 144, 216, 288].map(a => circle(0.27 * Math.cos(a * Math.PI / 180 + 0.3), 0.06 + 0.27 * Math.sin(a * Math.PI / 180 + 0.3), 0.16))]);
      const sp = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * 4.4 * Math.PI, r = 0.03 + 0.07 * t / Math.PI; sp.push([r * Math.cos(t), 0.06 + r * Math.sin(t)]); }
      const groove = U(sp.slice(1).map((q, i) => CS.hull([circle(sp[i][0], sp[i][1], 0.017), circle(q[0], q[1], 0.017)])));
      const leaf = (x, rot) => ellipse(0, 0, 0.18, 0.085).translate([0.15, 0]).rotate(rot).translate([x, -0.18]);
      layers = [{ role: 'main', cs: bloom.subtract(groove) }, { role: 'accent', cs: U([leaf(0.05, -35), leaf(-0.05, 215)]).subtract(bloom.offset(0.01)) }];
      break;
    }
    case 'puffcloud': { // three puffs, the seams between them left as grooves
      const puffs = [circle(-0.26, -0.06, 0.2), circle(0.03, 0.06, 0.27), circle(0.29, -0.06, 0.19)];
      const all = U([...puffs, rect(0.01, -0.17, 0.7, 0.16).offset(0.04, 'Round')]);
      const seams = U([puffs[0].subtract(puffs[0].offset(-0.025)).intersect(puffs[1]), puffs[2].subtract(puffs[2].offset(-0.025)).intersect(puffs[1])]);
      layers = [{ role: 'main', cs: all.subtract(seams) }];
      break;
    }
    case 'star3d': layers = [{ role: 'main', cs: poly(starPts(5, 0.5, 0.24)) }]; break;
    case 'planet':
      layers = [
        { role: 'main', cs: circle(0, 0, 0.3) },
        { role: 'accent', cs: ellipse(0, 0, 0.55, 0.14).subtract(ellipse(0, 0, 0.42, 0.08)).subtract(circle(0, 0.02, 0.31).intersect(rect(0, 0.2, 1.2, 0.4))).rotate(-20) },
      ];
      break;
    case 'rocket':
      layers = [
        { role: 'main', cs: U([ellipse(0, 0.05, 0.15, 0.4), rect(0, -0.2, 0.3, 0.2)]) },
        { role: 'accent', cs: U([poly([[-0.15, -0.05], [-0.32, -0.38], [-0.12, -0.3]]), poly([[0.15, -0.05], [0.12, -0.3], [0.32, -0.38]]), circle(0, 0.12, 0.07)]) },
      ];
      layers[0].cs = layers[0].cs.subtract(circle(0, 0.12, 0.07));
      break;
    case 'note':
      layers = [{ role: 'main', cs: U([ellipse(-0.12, -0.3, 0.16, 0.12, 20), rect(0.02, 0.05, 0.09, 0.7), poly([[-0.02, 0.4], [0.3, 0.2], [0.3, 0.06], [-0.02, 0.25]])]) }];
      break;
    case 'football': {
      const pent = poly(starPts(5, 0.14, 0.14 * 0.809, 90));
      const outer = [];
      for (let i = 0; i < 5; i++) outer.push(poly(starPts(5, 0.1, 0.081, 90)).rotate(36).translate([0, 0.38]).rotate(i * 72));
      layers = [{ role: 'main', cs: circle(0, 0, 0.5) }, { role: 'accent', cs: U([pent, ...outer]).intersect(circle(0, 0, 0.47)) }];
      break;
    }
    case 'anchor':
      layers = [{ role: 'main', cs: U([
        rect(0, -0.02, 0.12, 0.8), rect(0, 0.2, 0.46, 0.1).offset(0.02, 'Round'),
        circle(0, 0.44, 0.13).subtract(circle(0, 0.44, 0.05)),
        circle(0, -0.08, 0.4).subtract(circle(0, -0.08, 0.29)).intersect(rect(0, -0.35, 1, 0.55)),
        poly([[-0.48, -0.02], [-0.26, -0.12], [-0.3, 0.06]]).offset(0.02, 'Round'), poly([[0.48, -0.02], [0.26, -0.12], [0.3, 0.06]]).offset(0.02, 'Round'),
      ]) }];
      break;
    // ---- one-colour shapes: each one solid piece; holes and gaps stay at least ~1/8 of the motif ----
    case 'ball1': {
      const pent = (r, rot = 90) => poly(starPts(5, r, r * 0.809, rot));
      const bites = []; for (let i = 0; i < 5; i++) bites.push(pent(0.13, 270).translate([0, 0.47]).rotate(i * 72));
      layers = [{ role: 'main', cs: circle(0, 0, 0.5).subtract(pent(0.15)).subtract(U(bites)) }];
      break;
    }
    case 'crown1':
      layers = [{ role: 'main', cs: U([
        poly([[-0.5, -0.32], [0.5, -0.32], [0.5, 0.25], [0.25, 0.02], [0, 0.32], [-0.25, 0.02], [-0.5, 0.25]]),
        circle(-0.5, 0.29, 0.08), circle(0, 0.37, 0.08), circle(0.5, 0.29, 0.08),
      ]).subtract(rect(0, -0.12, 0.76, 0.05)) }];
      break;
    case 'bear1':
      layers = [{ role: 'main', cs: U([
        circle(0, 0.2, 0.27), circle(-0.21, 0.42, 0.11), circle(0.21, 0.42, 0.11),
        circle(0, -0.2, 0.28), circle(-0.27, -0.05, 0.11), circle(0.27, -0.05, 0.11),
        circle(-0.17, -0.44, 0.12), circle(0.17, -0.44, 0.12),
      ]).subtract(poly(heartPts(0.3, 0, -0.22))) }];
      break;
    case 'rocket1':
      layers = [{ role: 'main', cs: U([ellipse(0, 0.05, 0.16, 0.42), rect(0, -0.2, 0.32, 0.2),
        poly([[-0.14, 0.02], [-0.34, -0.4], [-0.1, -0.3]]).offset(0.02, 'Round'), poly([[0.14, 0.02], [0.1, -0.3], [0.34, -0.4]]).offset(0.02, 'Round')]).subtract(circle(0, 0.12, 0.07)) }];
      break;
    case 'planet1':
      layers = [{ role: 'main', cs: U([circle(0, 0, 0.32), ellipse(0, 0, 0.58, 0.12)]).rotate(-20) }];
      break;
    case 'tree1': {
      const t = (y, w, h) => poly([[-w / 2, y], [w / 2, y], [0, y + h]]);
      layers = [{ role: 'main', cs: U([t(-0.3, 0.8, 0.35), t(-0.1, 0.62, 0.32), t(0.1, 0.44, 0.28), rect(0, -0.38, 0.16, 0.18),
        poly(starPts(5, 0.13, 0.065)).translate([0, 0.4])]).offset(0.02, 'Round') }];
      break;
    }
    case 'ornament1':
      layers = [{ role: 'main', cs: U([circle(0, -0.08, 0.4), rect(0, 0.36, 0.22, 0.12), circle(0, 0.44, 0.08)]) }];
      break;
    case 'gift1':
      layers = [{ role: 'main', cs: U([rect(0, -0.12, 0.8, 0.62), ellipse(-0.14, 0.27, 0.17, 0.11, 20), ellipse(0.14, 0.27, 0.17, 0.11, -20)])
        .subtract(rect(-0.1, -0.14, 0.05, 0.46)).subtract(rect(0.1, -0.14, 0.05, 0.46)) }];
      break;
    case 'flower1': {
      const petals = []; for (let i = 0; i < 6; i++) petals.push(circle(0, 0.28, 0.2).rotate(i * 60));
      layers = [{ role: 'main', cs: U([...petals, circle(0, 0, 0.22)]).subtract(circle(0, 0, 0.09)) }];
      break;
    }
    case 'butterfly1':
      layers = [{ role: 'main', cs: U([ellipse(-0.24, 0.14, 0.22, 0.27, 25), ellipse(0.24, 0.14, 0.22, 0.27, -25), ellipse(-0.2, -0.2, 0.16, 0.18, -20), ellipse(0.2, -0.2, 0.16, 0.18, 20), ellipse(0, 0, 0.08, 0.38)]) }];
      break;
    case 'sun': {
      const rays = []; for (let i = 0; i < 8; i++) rays.push(poly([[-0.08, 0.2], [0.08, 0.2], [0, 0.5]]).offset(0.02, 'Round').rotate(i * 45));
      layers = [{ role: 'main', cs: U([circle(0, 0, 0.29), ...rays]) }];
      break;
    }
    case 'cat': {
      const ear = s => poly([[0.06 * s, 0.25], [0.36 * s, 0.46], [0.38 * s, 0.05]]).offset(0.03, 'Round');
      layers = [{ role: 'main', cs: U([ellipse(0, -0.05, 0.42, 0.36), ear(1), ear(-1)]).subtract(U([ellipse(-0.15, 0.0, 0.06, 0.09), ellipse(0.15, 0.0, 0.06, 0.09)])) }];
      break;
    }
    case 'fish':
      layers = [{ role: 'main', cs: U([ellipse(-0.08, 0, 0.36, 0.24), poly([[0.18, 0], [0.5, 0.24], [0.5, -0.24]]).offset(0.02, 'Round')]).subtract(circle(-0.26, 0.05, 0.055)) }];
      break;
    case 'house':
      layers = [{ role: 'main', cs: U([rect(0, -0.18, 0.7, 0.5), poly([[-0.5, 0.04], [0.5, 0.04], [0, 0.45]]), rect(0.24, 0.28, 0.11, 0.2)])
        .subtract(rect(0.12, -0.31, 0.16, 0.26)).subtract(rect(-0.17, -0.1, 0.15, 0.15)) }];
      break;
    case 'car':
      layers = [{ role: 'main', cs: U([rect(0, -0.05, 0.92, 0.22).offset(0.05, 'Round'), poly([[-0.28, 0.1], [0.22, 0.1], [0.12, 0.32], [-0.16, 0.32]]).offset(0.03, 'Round'),
        circle(-0.27, -0.2, 0.14), circle(0.27, -0.2, 0.14)]) }];
      break;
    case 'trophy':
      layers = [{ role: 'main', cs: U([poly([[-0.28, 0.42], [0.28, 0.42], [0.18, 0.04], [-0.18, 0.04]]).offset(0.04, 'Round'),
        circle(-0.3, 0.26, 0.15).subtract(circle(-0.3, 0.26, 0.06)), circle(0.3, 0.26, 0.15).subtract(circle(0.3, 0.26, 0.06)),
        rect(0, -0.12, 0.12, 0.3), rect(0, -0.34, 0.44, 0.12).offset(0.02, 'Round')]) }];
      break;
    case 'bolt':
      layers = [{ role: 'main', cs: poly([[0.12, 0.5], [-0.3, -0.04], [-0.02, -0.04], [-0.16, -0.5], [0.32, 0.08], [0.03, 0.08]]).offset(0.02, 'Round') }];
      break;
    case 'tulip':
      layers = [{ role: 'main', cs: U([
        poly([[-0.24, 0.12], [0.24, 0.12], [0.24, 0.48], [0.1, 0.32], [0, 0.48], [-0.1, 0.32], [-0.24, 0.48]]).offset(0.02, 'Round'),
        ellipse(0, 0.16, 0.24, 0.22), rect(0, -0.2, 0.08, 0.6),
        ellipse(-0.15, -0.24, 0.16, 0.07, 35), ellipse(0.15, -0.3, 0.16, 0.07, -35),
      ]) }];
      break;
    default: layers = [{ role: 'main', cs: circle(0, 0, 0.5) }];
  }
  // normalize to unit size, centered
  const all = CS.union(layers.map(l => l.cs));
  const b = all.bounds();
  const w = b.max[0] - b.min[0], h = b.max[1] - b.min[1];
  const s = 1 / Math.max(w, h);
  const cx = (b.max[0] + b.min[0]) / 2, cy = (b.max[1] + b.min[1]) / 2;
  return layers.map(l => ({ role: l.role, cs: l.cs.translate([-cx, -cy]).scale(s) }));
}
