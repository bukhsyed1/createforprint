// Twenty more cut-lace decorations, in the style of lace.js (which lists them all in LACE and explains the fields).
export const MORE_LACE = {
  ltulip: { label: 'Lace tulip', roles: ['main'], colors: { main: '#e8505b' }, rib: 0.032, lamp: 66 },
  lsunflower: { label: 'Lace sunflower', roles: ['main', 'accent'], colors: { main: '#e0a010', accent: '#7a4a21' }, rib: 0.034, lamp: 62 },
  lblossom: { label: 'Lace cherry blossom', roles: ['main', 'accent'], colors: { main: '#f08bb0', accent: '#c2185b' }, rib: 0.034, lamp: 54 },
  llotus: { label: 'Lace lotus', roles: ['main'], colors: { main: '#d16ba5' }, rib: 0.034, lamp: 66 },
  lclover: { label: 'Lace clover', roles: ['main'], colors: { main: '#3c9d5a' }, rib: 0.036, lamp: 56 },
  lleaf: { label: 'Lace leaf', roles: ['main'], colors: { main: '#5a8f3c' }, rib: 0.034, lamp: 62 },
  lfeather: { label: 'Lace feather', roles: ['main'], colors: { main: '#3f8fa8' }, rib: 0.036, lamp: 72 },
  lwreath: { label: 'Lace wreath', roles: ['main', 'accent'], colors: { main: '#2e8b57', accent: '#e8505b' }, rib: 0.032, lamp: 66 },
  lhearts: { label: 'Lace double heart', roles: ['main'], colors: { main: '#d9486c' }, rib: 0.038, lamp: 68 },
  lkey: { label: 'Lace key', roles: ['main'], colors: { main: '#b8862b' }, rib: 0.038, lamp: 66 },
  lstar: { label: 'Lace star', roles: ['main'], colors: { main: '#e0a010' }, rib: 0.036, lamp: 58 },
  lmoon: { label: 'Lace moon', roles: ['main', 'accent'], colors: { main: '#5b6fc0', accent: '#e0a010' }, rib: 0.036, lamp: 60 },
  lsnow: { label: 'Lace snowflake', roles: ['main'], colors: { main: '#4fa3e0' }, rib: 0.034, lamp: 62 },
  lbow: { label: 'Lace bow', roles: ['main'], colors: { main: '#ee6f9a' }, rib: 0.036, lamp: 60 },
  lpaw: { label: 'Lace paw', roles: ['main'], colors: { main: '#8d5a3b' }, rib: 0.038, lamp: 56 },
  lbird: { label: 'Lace bird', roles: ['main'], colors: { main: '#3a7bbf' }, rib: 0.03, lamp: 72 },
  lturtle: { label: 'Lace turtle', roles: ['main'], colors: { main: '#2f9e7a' }, rib: 0.032, lamp: 64 },
  lcrown: { label: 'Lace crown', roles: ['main'], colors: { main: '#c9a227' }, rib: 0.034, lamp: 70 },
  lballoon: { label: 'Lace air balloon', roles: ['main', 'accent'], colors: { main: '#e8743b', accent: '#7a4a21' }, rib: 0.034, lamp: 64 },
  ltree: { label: 'Lace tree', roles: ['main', 'accent'], colors: { main: '#2e7d46', accent: '#e0a010' }, rib: 0.034, lamp: 66 },
  // charms: a chunky open frame of a simple shape, like a little pendant
  cstar: { label: 'Star charm', roles: ['main'], colors: { main: '#f2c230' }, rib: 0.12, lamp: 40, charm: true },
  cheart: { label: 'Heart charm', roles: ['main'], colors: { main: '#b5546a' }, rib: 0.12, lamp: 40, charm: true },
  ccloud: { label: 'Cloud charm', roles: ['main'], colors: { main: '#5fb8c4' }, rib: 0.11, lamp: 44, charm: true },
  cmoon: { label: 'Moon charm', roles: ['main'], colors: { main: '#7cb7e0' }, rib: 0.1, lamp: 44, charm: true },
  cflower: { label: 'Flower charm', roles: ['main'], colors: { main: '#f4a7b9' }, rib: 0.11, lamp: 42, charm: true },
  cbutterfly: { label: 'Butterfly charm', roles: ['main'], colors: { main: '#7fae5a' }, rib: 0.11, lamp: 46, charm: true },
  ccat: { label: 'Cat charm', roles: ['main'], colors: { main: '#a58fd6' }, rib: 0.11, lamp: 44, charm: true },
};
export const CHARMS = Object.keys(MORE_LACE).filter(k => MORE_LACE[k].charm);

export function drawMore(CS, type) {
  const TAU = Math.PI * 2, U = a => CS.union(a), R = Math.PI / 180;
  const circle = (x, y, r) => CS.circle(r, r < 0.06 ? 20 : 48).translate([x, y]);
  const line = (pts, w) => U(pts.slice(1).map((p, i) => CS.hull([circle(...pts[i], w / 2), circle(...p, w / 2)])));
  const ellipse = (x, y, rx, ry, rot = 0) => CS.circle(1, 64).scale([rx, ry]).rotate(rot).translate([x, y]);
  const petal = (y0, len, w, fat = 0.6) => { const p = []; for (let i = 0; i < 48; i++) { const t = i / 48 * TAU, f = (1 - Math.cos(t)) / 2; p.push([w / 2 * Math.sin(t) * (1 - fat + 2 * fat * f) / (1 + fat * 0.3), y0 + len * f]); } return CS.nonZero([p.reverse()]); };
  const ring = (n, f, off = 0) => U(Array.from({ length: n }, (_, i) => f(i).rotate(off + i * 360 / n)));
  const heart = s => { const p = []; for (let i = 0; i < 64; i++) { const t = i / 64 * TAU; p.push([16 * Math.sin(t) ** 3 / 34 * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) / 34 * s]); } return CS.nonZero([p.reverse()]); };
  const both = c => U([c, c.mirror([1, 0])]);
  const poly = pts => U([CS.nonZero([pts]), CS.nonZero([[...pts].reverse()])]);
  const soft = (c, r) => c.offset(-r, 'Round').offset(2 * r, 'Round').offset(-r, 'Round');
  // pointed leaf standing on (0, 0)
  const blade = (len, w) => { const a = [], n = 24; for (let i = 0; i <= n; i++) { const t = i / n; a.push([w / 2 * Math.sin(Math.PI * t ** 0.85) ** 0.9, len * t]); } return poly([...a, ...a.slice(1, -1).reverse().map(([x, y]) => [-x, y])]); };
  // a frame of width w, with the bars kept inside it
  const lace = (o, w, bars) => o.subtract(bars ? o.offset(-w, 'Round').subtract(bars) : o.offset(-w, 'Round'));
  const arc = (x, y, r, a0, a1, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * R; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
  const curve = (p0, p1, p2, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [s * s * p0[0] + 2 * s * t * p1[0] + t * t * p2[0], s * s * p0[1] + 2 * s * t * p1[1] + t * t * p2[1]]; });
  const M = cs => [{ role: 'main', cs }], MA = (cs, a) => [{ role: 'main', cs }, { role: 'accent', cs: a }];
  const solidOf = c => U(c.decompose().map(q => CS.nonZero(q.toPolygons().filter(p => p.reduce((a, v, i) => { const w = p[(i + 1) % p.length]; return a + v[0] * w[1] - w[0] * v[1]; }, 0) > 0))));
  const below = y => CS.square([4, 4]).translate([-2, y - 4]);
  // For lamp walls: cut = parts with no closed openings of their own, opened up whole; keep = never opened.
  // slots = a stencil version of the whole design, a list of openings with no wall hanging down into them:
  // on an upright wall anything that hangs needs a bar under it, and a few bars spoil a small shape.
  let L, cut = null, keep = null, slots = null;
  const gem = (x, y, w, h) => poly([[x - w / 2, y], [x, y - h / 2], [x + w / 2, y], [x, y + h / 2]]); // a star that prints upright
  switch (type) {
    case 'ltulip': {
      const side = petal(0, 0.46, 0.27, 0.35).rotate(-17).translate([0.055, 0.02]), mid = petal(0, 0.43, 0.25, 0.3).translate([0, 0.02]);
      const bloom = U([both(lace(side, 0.042)).subtract(mid.offset(-0.02, 'Round')), lace(mid, 0.042, line([[0, 0], [0, 0.27]], 0.04))]);
      const lf = r => { const b = blade(0.42, 0.15); return lace(b, 0.036, line([[0, 0], [0, 0.42]], 0.032)).rotate(r); };
      L = M(U([bloom, line([[0, 0.06], [0, -0.5]], 0.05), lf(-34).translate([0, -0.45]), lf(36).translate([0, -0.38])]));
      cut = U([line([[0, -0.06], [0, -0.5]], 0.055), blade(0.42, 0.13).rotate(-34).translate([0, -0.45]), blade(0.42, 0.13).rotate(36).translate([0, -0.38])]).intersect(below(-0.05)); break;
    }
    case 'lsunflower': {
      const p = blade(0.27, 0.135).translate([0, 0.23]), back = blade(0.25, 0.12).translate([0, 0.23]);
      const petals = U([ring(13, () => lace(p, 0.034)), ring(13, () => back, 360 / 26).subtract(ring(13, () => p))]);
      const seeds = U([ring(12, () => circle(0, 0.145, 0.02)), ring(7, () => circle(0, 0.08, 0.019)), circle(0, 0, 0.02)]);
      L = MA(U([petals, circle(0, 0, 0.262)]).subtract(seeds), circle(0, 0, 0.2).subtract(seeds));
      cut = U([ring(8, () => circle(0, 0.13, 0.03)), circle(0, 0, 0.045)]); keep = circle(0, 0, 0.22); break;
    }
    case 'lblossom': {
      const p = petal(0.03, 0.46, 0.4, 0.5).subtract(poly([[-0.075, 0.53], [0.075, 0.53], [0, 0.415]]));
      const cut = ring(5, () => petal(0.15, 0.22, 0.24, 0.5).subtract(line([[0, 0], [0, 0.265]], 0.04)).subtract(circle(0, 0.265, 0.042)));
      const acc = U([circle(0, 0, 0.075), ring(5, () => U([line([[0, 0], [0, 0.26]], 0.034), circle(0, 0.265, 0.034)]))]);
      L = MA(ring(5, () => p).subtract(cut).add(circle(0, 0, 0.13)), acc); break;
    }
    case 'llotus': {
      const pt = (len, w, rot, x) => lace(blade(len, w), 0.038, line([[0, 0], [0, len * 0.6]], 0.034)).rotate(rot).translate([x, 0]);
      const sol = (len, w, rot, x) => blade(len, w).offset(-0.015, 'Round').rotate(rot).translate([x, 0]);
      let c = both(pt(0.48, 0.17, -76, 0.02));
      for (const a of [[0.5, 0.2, -50, 0.015], [0.53, 0.21, -25, 0.01]]) c = c.subtract(both(sol(...a))).add(both(pt(...a)));
      c = c.subtract(sol(0.58, 0.23, 0, 0)).add(pt(0.58, 0.23, 0, 0));
      const wave = y => line(Array.from({ length: 33 }, (_, i) => [-0.34 + 0.68 * i / 32, y + 0.022 * Math.cos(i / 32 * TAU * 2.5)]), 0.042);
      L = M(U([c, circle(0, 0.015, 0.07), line([[0, 0.02], [0, -0.14]], 0.05), wave(-0.1), wave(-0.1).scale([0.6, 1]).translate([0, -0.085]), line([[0, -0.1], [0, -0.19]], 0.05)]));
      cut = U([-0.27, -0.09, 0.09, 0.27].map(x => ellipse(x, -0.11, 0.062, 0.02)).concat([-0.17, 0, 0.17].map(x => ellipse(x, -0.19, 0.058, 0.02)))); break;
    }
    case 'lclover': {
      const h = heart(0.46).scale([1.02, 0.95]).translate([0, 0.25]);
      L = M(U([ring(4, () => lace(h, 0.042, line([[0, 0], [0, 0.6]], 0.036)), 45), circle(0, 0, 0.095), line(curve([0, 0], [0.0, -0.3], [0.1, -0.52]), 0.055)]));
      cut = line(curve([0, 0], [0.0, -0.3], [0.1, -0.52]), 0.06).intersect(below(-0.17)); break;
    }
    case 'lleaf': {
      const b = blade(0.84, 0.56), v = [line([[0, -0.15], [0, 0.84]], 0.042)];
      for (let i = 0; i < 5; i++) { const y = 0.1 + i * 0.135; v.push(both(line(curve([0, y], [0.16, y + 0.06], [0.36, y + 0.23]), 0.034))); }
      L = M(U([lace(b, 0.042, U(v)), line(curve([0, 0.02], [0, -0.08], [0.045, -0.16]), 0.055)])); break;
    }
    case 'lfeather': {
      const b = blade(0.86, 0.34), v = [line([[0, 0], [0, 0.86]], 0.042)];
      for (let i = 0; i < 6; i++) { const y = 0.06 + i * 0.112; v.push(both(line([[0, y], [0.22, y + 0.17]], 0.036))); }
      const nick = U([poly([[0.24, 0.36], [0.24, 0.47], [0.075, 0.3]]), poly([[-0.24, 0.585], [-0.24, 0.695], [-0.075, 0.525]])]), cut = b.subtract(nick);
      L = M(U([lace(cut, 0.036, U(v)), line([[0, 0.02], [0, -0.14]], 0.05)]).rotate(-22)); break;
    }
    case 'lwreath': {
      const n = 16, lf = blade(0.2, 0.11), q = lace(lf, 0.032), pair = U([q.rotate(-125), q.rotate(-58)]).translate([0, 0.36]);
      const leaves = both(U([0, 1, 2, 3, 4, 5, 6].map(i => pair.mirror([1, 0]).rotate(11 + i * 22))));
      const bow = U([both(lace(petal(0, 0.23, 0.18, 0.6).rotate(-76), 0.038)), both(line(curve([0, 0], [0.06, -0.06], [0.12, -0.17]), 0.048)), circle(0, 0, 0.05)]).translate([0, -0.36]);
      L = MA(U([line(arc(0, 0, 0.36, 0, 360, 72), 0.042), leaves]), bow);
      const solid = U([lf.rotate(-125), lf.rotate(-58)]).translate([0, 0.36]);
      const ends = U([both(petal(0.03, 0.2, 0.15, 0.6).rotate(-80)), both(petal(0.05, 0.17, 0.07, 0.3).rotate(-150))]).translate([0, -0.36]);
      cut = U([ends, both(U([0, 1, 2, 3, 4, 5].map(i => solid.mirror([1, 0]).rotate(11 + i * 22)))).offset(-0.006, 'Round').subtract(circle(0, 0, 0.385).subtract(circle(0, 0, 0.335))).subtract(ends.offset(0.04, 'Round'))]); keep = circle(0, 0, 0.5); break;
    }
    case 'lhearts': {
      const o1 = heart(0.68).rotate(12).translate([-0.17, 0.08]), o2 = heart(0.56).rotate(-14).translate([0.22, -0.11]);
      const held = (k, rot, x, y, big) => U([lace(heart(k).rotate(rot).translate([x, y]), 0.038), U([[0, big], [0, -big], [big, big * 0.5], [-big, big * 0.5]].map(p => line([[0, k * Math.sign(p[1]) * (p[0] ? 0.2 : p[1] > 0 ? 0.22 : 0.4)].map((v, i) => v + (i ? 0 : Math.sign(p[0]) * k * 0.42)), p], 0.038))).rotate(rot).translate([x, y])]);
      L = M(U([lace(o1, 0.048, held(0.33, 12, -0.17, 0.08, 0.5)).subtract(o2.offset(-0.02, 'Round')), lace(o2, 0.046, held(0.26, -14, 0.22, -0.11, 0.42))])); break;
    }
    case 'lkey': {
      const h = heart(0.46).mirror([0, 1]).translate([0, 0.27]), hi = heart(0.17).mirror([0, 1]).translate([0, 0.29]);
      const top = U([lace(heart(0.48).translate([0, 0.27]), 0.048, U([lace(heart(0.22).translate([0, 0.28]), 0.038), line([[0, 0.32], [0, 0.5]], 0.038), line([[0, 0.19], [0, 0.0]], 0.038), both(line([[0.09, 0.31], [0.3, 0.36]], 0.038))]))]);
      const bit = soft(poly([[0, -0.47], [0.23, -0.47], [0.23, -0.4], [0.17, -0.4], [0.17, -0.34], [0.23, -0.34], [0.23, -0.24], [0, -0.24]]), 0.008).subtract(circle(0.1, -0.355, 0.045));
      L = M(U([top, line([[0, 0.11], [0, -0.49]], 0.066), line([[-0.07, 0.015], [0.07, 0.015]], 0.045), line([[-0.055, -0.055], [0.055, -0.055]], 0.04), bit]));
      const bow1 = heart(0.46).translate([0, 0.27]).subtract(line([[0, 0.5], [0, 0.0]], 0.045)).subtract(both(line([[0, 0.2], [0.3, 0.33]], 0.045)));
      slots = [bow1, line([[0, -0.02], [0, -0.46]], 0.07), ellipse(0.125, -0.28, 0.05, 0.035), ellipse(0.125, -0.42, 0.05, 0.035)]; break;
    }
    case 'lstar': {
      const st = (r, q) => poly(Array.from({ length: 10 }, (_, i) => { const a = (90 + i * 36) * R, k = i % 2 ? q : r; return [k * Math.cos(a), k * Math.sin(a)]; }));
      const o = soft(st(0.5, 0.23), 0.012), i = st(0.24, 0.11).rotate(36);
      L = M(lace(o, 0.044, U([lace(i, 0.038), ring(5, () => line([[0, 0.1], [0, 0.45]], 0.036)), ring(5, () => line([[0, 0.2], [0, 0.26]], 0.036), 36)]))); break;
    }
    case 'lmoon': {
      const o = circle(0, 0, 0.48).subtract(circle(0.2, 0.07, 0.35)), bars = [];
      for (let i = 0; i < 6; i++) { const a = (114 + i * 29.5) * R; bars.push(line([[0.08 * Math.cos(a), 0.08 * Math.sin(a)], [0.6 * Math.cos(a), 0.6 * Math.sin(a)]], 0.036)); }
      for (let i = 0; i < 5; i++) { const a = (143.5 + i * 29.5) * R, q = [0.37, 0.343, 0.337, 0.352, 0.4][i]; if (i < 4) bars.push(circle(q * Math.cos(a), q * Math.sin(a), 0.05)); }
      const sx = 0.2, sy = 0.07, star = poly(Array.from({ length: 10 }, (_, i) => { const a = (90 + i * 36) * R, k = i % 2 ? 0.095 : 0.205; return [sx + k * Math.cos(a), sy + k * Math.sin(a)]; }));
      L = MA(U([lace(o, 0.04, U(bars)), line([[-0.19, 0.13], [0.07, 0.125]], 0.042), line([[-0.1, -0.16], [0.12, -0.05]], 0.042)]), star.subtract(star.translate([-sx, -sy]).scale(0.45).translate([sx, sy])));
      slots = [circle(0, 0, 0.48).subtract(circle(0.2, 0.07, 0.35)).offset(-0.012, 'Round').subtract(U([0, 1, 2, 3].map(i => line([[0, 0], [0.7 * Math.cos((128 + i * 36) * R), 0.7 * Math.sin((128 + i * 36) * R)]], 0.04)))), gem(0.2, 0.07, 0.17, 0.26)]; break;
    }
    case 'lsnow': {
      const arm = U([line([[0, 0], [0, 0.46]], 0.042), both(line([[0, 0.27], [0.115, 0.385]], 0.038)), both(line([[0, 0.38], [0.065, 0.445]], 0.036)), circle(0, 0.465, 0.034)]);
      const hex = r => poly(Array.from({ length: 6 }, (_, i) => [r * Math.cos((30 + i * 60) * R), r * Math.sin((30 + i * 60) * R)]));
      L = M(U([ring(6, () => arm), hex(0.215).subtract(hex(0.165)), ring(6, () => lace(blade(0.17, 0.11).translate([0, 0.18]), 0.034), 30), circle(0, 0, 0.062)]));
      slots = [circle(0, 0, 0.05), ring(6, () => U([petal(0.1, 0.22, 0.09, 0.4), petal(0.37, 0.12, 0.075, 0.3)])), ring(6, () => both(petal(0.05, 0.13, 0.055, 0.2).rotate(-48).translate([0, 0.26])))]; break;
    }
    case 'lbow': {
      const loop = petal(0, 0.48, 0.44, 0.75).rotate(-80), bars = U([line([[0, 0], [0.6, 0.105]], 0.038), lace(petal(0.12, 0.25, 0.2, 0.7).rotate(-80), 0.036)]);
      const tail = poly([[0, 0], [0.13, 0.0], [0.36, -0.37], [0.22, -0.335], [0.14, -0.45]]);
      L = M(U([both(lace(tail, 0.042)).subtract(both(loop)), both(lace(loop, 0.044, bars)), soft(poly([[-0.075, 0.08], [0.075, 0.08], [0.075, -0.08], [-0.075, -0.08]]), 0.02)]));
      slots = [circle(0, 0, 0.06), both(petal(0.1, 0.39, 0.42, 0.75).rotate(-80)).subtract(both(line([[0, 0], [0.6, 0.105]], 0.045))), both(petal(0.1, 0.36, 0.13, 0.5).rotate(-148))]; break;
    }
    case 'lpaw': {
      const pad = soft(U([ellipse(0, -0.12, 0.21, 0.17), both(ellipse(0.12, -0.2, 0.14, 0.11))]), 0.03);
      const toe = (x, y, r, rx = 0.095, ry = 0.135) => lace(ellipse(x, y, rx, ry, r), 0.042);
      const h = heart(0.23).translate([0, -0.15]);
      L = M(U([lace(pad, 0.045, U([lace(h, 0.038), line([[0, -0.1], [0, 0.1]], 0.038), line([[0, -0.24], [0, -0.4]], 0.038), both(line([[0.1, -0.12], [0.35, -0.14]], 0.038))])), both(toe(0.1, 0.16, -8)), both(toe(0.262, 0.005, -32, 0.085, 0.125))])); break;
    }
    case 'lbird': { // gliding swallow
      const wing = (len, rot, x, y) => { const b = blade(len, 0.21); return lace(b, 0.036, U([line([[0, 0], [0, len]], 0.032), ...[0.3, 0.5, 0.68].map(f => line([[0, len * f], [-0.12, len * f + 0.1]], 0.03)), ...[0.3, 0.5, 0.68].map(f => line([[0, len * f], [0.12, len * f + 0.1]], 0.03))])).rotate(rot).translate([x, y]); };
      const body = U([ellipse(0.03, 0, 0.21, 0.085, 18), circle(0.23, 0.08, 0.078), poly([[0.285, 0.125], [0.385, 0.1], [0.285, 0.055]])]);
      const tail = U([line(curve([-0.12, -0.04], [-0.28, -0.08], [-0.45, -0.03]), 0.048), line(curve([-0.12, -0.05], [-0.26, -0.13], [-0.37, -0.25]), 0.048), line(curve([-0.12, -0.05], [-0.27, -0.1], [-0.36, -0.12]), 0.04)]);
      L = M(U([wing(0.52, 32, 0.07, 0.03), wing(0.45, -172, 0.08, -0.01), body, tail]).subtract(U([circle(0.25, 0.092, 0.02), petal(0.0, 0.24, 0.07, 0.3).rotate(108).translate([0.13, 0.03])])));
      // side view: round head with a beak, one raised wing, a tail in line with the body
      const up = blade(0.5, 0.26).subtract(U([line([[0, 0], [0, 0.5]], 0.036), ...[0.36, 0.62].map(q => both(line([[0, 0.5 * q], [0.18, 0.5 * q + 0.13]], 0.036)))])).rotate(28).translate([-0.02, 0.09]);
      slots = [U([ellipse(0.02, -0.04, 0.23, 0.1, 14), circle(0.24, 0.075, 0.088), poly([[0.28, 0.14], [0.43, 0.075], [0.28, 0.01]])]), up,
        petal(0, 0.3, 0.085, 0.6).rotate(94).translate([-0.23, -0.07]), petal(0, 0.27, 0.085, 0.6).rotate(116).translate([-0.2, -0.16])]; break;
    }
    case 'lturtle': {
      const hex = r => poly(Array.from({ length: 6 }, (_, i) => [r * Math.cos((30 + i * 60) * R), r * Math.sin((30 + i * 60) * R)]));
      const shell = ellipse(0, 0, 0.27, 0.31), bars = U([hex(0.145).subtract(hex(0.105)), ring(6, () => line([[0, 0.12], [0, 0.4]], 0.036), 30), circle(0, 0, 0.035), ring(3, () => line([[0, -0.11], [0, 0.11]], 0.032), 0)]);
      const flip = (len, w, rot, x, y) => lace(petal(0, len, w, 0.35), 0.036).rotate(rot).translate([x, y]);
      L = M(U([lace(shell, 0.042, bars), both(flip(0.35, 0.15, -62, 0.17, 0.18)), both(flip(0.24, 0.13, -135, 0.15, -0.2)), ellipse(0, 0.375, 0.075, 0.1).subtract(both(circle(0.033, 0.4, 0.016))), poly([[-0.04, -0.29], [0.04, -0.29], [0, -0.41]])]));
      cut = U([ellipse(0, 0.385, 0.075, 0.09), poly([[-0.04, -0.32], [0.04, -0.32], [0, -0.42]])]); break;
    }
    case 'lcrown': {
      const o = poly([[-0.4, -0.2], [0.4, -0.2], [0.47, 0.17], [0.235, 0.0], [0, 0.27], [-0.235, 0.0], [-0.47, 0.17]]);
      const balls = U([circle(0, 0.3, 0.06), both(circle(0.465, 0.2, 0.052))]);
      const inner = U([line([[-0.5, -0.085], [0.5, -0.085]], 0.04), ...[-0.3, -0.15, 0, 0.15, 0.3].map(x => line([[x, -0.2], [x, -0.085]], 0.036)), line([[0, -0.1], [0, -0.01]], 0.036), lace(heart(0.2).translate([0, 0.06]), 0.036), both(line([[0.235, -0.08], [0.235, 0.0]], 0.036)), both(line([[0.235, -0.07], [0.42, 0.09]], 0.034))]);
      L = M(U([lace(o, 0.044, inner), balls.subtract(U([circle(0, 0.3, 0.022), both(circle(0.465, 0.2, 0.018))])), line([[-0.39, -0.225], [0.39, -0.225]], 0.06)]));
      cut = circle(0, 0.3, 0.06); keep = both(circle(0.465, 0.2, 0.06)); break;
    }
    case 'lballoon': {
      const env = U([circle(0, 0.16, 0.335), poly([[-0.29, 0.0], [0.29, 0.0], [0.085, -0.265], [-0.085, -0.265]])]);
      const seam = k => line(Array.from({ length: 25 }, (_, i) => { const t = i / 24, y = 0.49 - t * 0.76, r = y > -0.02 ? Math.sqrt(Math.max(0, 0.335 ** 2 - (y - 0.16) ** 2)) : 0.28 - (0.02 + y) / -0.245 * 0.195; return [k * r, y]; }), 0.034);
      const band = U([line([[-0.4, 0.23], [0.4, 0.23]], 0.034), line([[-0.4, 0.08], [0.4, 0.08]], 0.034)]);
      const bask = soft(poly([[-0.085, -0.37], [0.085, -0.37], [0.068, -0.49], [-0.068, -0.49]]), 0.01);
      L = MA(U([lace(env, 0.042, U([seam(0.36), seam(-0.36), band])), both(line([[0.06, -0.26], [0.06, -0.39]], 0.042)), line([[-0.06, -0.375], [0.06, -0.375]], 0.03)]), bask.subtract(line([[-0.022, -0.43], [0.022, -0.43]], 0.042))); break;
    }
    // ---- charms: the outline of a soft, rounded shape, its middle open
    case 'cstar': case 'cheart': case 'ccloud': case 'cmoon': case 'cflower': case 'cbutterfly': case 'ccat': {
      const round = (c, r) => soft(c.offset(-r, 'Round').offset(r, 'Round'), r * 0.6); // rounds the points and the dips
      let o, w = 0.11;
      if (type === 'cstar') { o = round(poly(Array.from({ length: 10 }, (_, i) => { const a = (90 + i * 36) * R, k = i % 2 ? 0.26 : 0.52; return [k * Math.cos(a), k * Math.sin(a)]; })), 0.07); w = 0.12; }
      else if (type === 'cheart') { o = round(heart(1), 0.05); w = 0.12; }
      else if (type === 'ccloud') o = round(U([circle(-0.27, -0.06, 0.2), circle(-0.04, 0.07, 0.27), circle(0.25, -0.02, 0.22), poly([[-0.4, -0.26], [0.4, -0.26], [0.4, -0.06], [-0.4, -0.06]])]), 0.08);
      else if (type === 'cmoon') { o = round(circle(0, 0, 0.5).subtract(circle(0.24, 0.1, 0.4)), 0.05); w = 0.1; }
      else if (type === 'cflower') o = round(U([ring(5, () => circle(0, 0.27, 0.21)), circle(0, 0, 0.26)]), 0.05);
      else if (type === 'cbutterfly') o = round(both(U([ellipse(0.24, 0.13, 0.26, 0.2, 25), ellipse(0.2, -0.15, 0.19, 0.16, -30), ellipse(0.04, 0, 0.12, 0.2)])), 0.05);
      else o = round(U([ellipse(0, -0.04, 0.48, 0.34), both(poly([[0.06, 0.2], [0.45, 0.02], [0.4, 0.52]]))]), 0.06); // cat: a round face, two pointed ears
      const hole = o.offset(-w, 'Round'), sm = type === 'cbutterfly' || type === 'ccat' ? 0.05 : 0.012, open = hole.offset(-sm, 'Round').offset(sm, 'Round'); // the opening, smoothed
      L = M(U(o.subtract(open).decompose().filter(c => c.area() > 0.02))); break;
    }
    case 'ltree': {
      const tier = (y, w, h) => poly([[-w, y], [w, y], [0, y + h]]);
      const o = soft(U([tier(-0.33, 0.35, 0.4), tier(-0.11, 0.275, 0.35), tier(0.1, 0.2, 0.28)]), 0.012);
      const g = (y, w) => line(Array.from({ length: 21 }, (_, i) => { const t = -1 + i / 10; return [t * w, y + 0.055 * t * t + 0.02 * t]; }), 0.038);
      const bars = U([g(-0.2, 0.34), g(-0.015, 0.28), g(0.165, 0.2), line([[0, -0.4], [0, -0.2]], 0.036), both(line([[0.14, -0.4], [0.11, -0.19]], 0.034)), line([[0.06, -0.2], [0.04, 0.0]], 0.034), line([[-0.1, -0.2], [-0.07, 0.0]], 0.034), line([[0, 0], [0, 0.17]], 0.034)]);
      const star = poly(Array.from({ length: 10 }, (_, i) => { const a = (90 + i * 36) * R, k = i % 2 ? 0.055 : 0.12; return [k * Math.cos(a), 0.4 + k * Math.sin(a)]; }));
      L = MA(U([lace(o, 0.042, bars), poly([[-0.055, -0.32], [0.055, -0.32], [0.055, -0.46], [-0.055, -0.46]])]), star);
      const tri = (y, w, h) => poly([[-w, y], [w, y], [0, y + h]]), mid = line([[0, -0.4], [0, 0.35]], 0.04);
      slots = [gem(0, 0.43, 0.12, 0.17), tri(0.13, 0.18, 0.22), tri(-0.09, 0.26, 0.27).subtract(tri(0.13, 0.18, 0.22).offset(0.04)).subtract(mid), tri(-0.33, 0.34, 0.32).subtract(tri(-0.09, 0.26, 0.27).offset(0.04)).subtract(mid).subtract(both(line([[0.12, -0.4], [0.09, -0.1]], 0.04))), ellipse(0, -0.42, 0.04, 0.045)]; break;
    }
  }
  const all = U(L.map(l => l.cs)), area = p => p.reduce((a, v, i) => { const w = p[(i + 1) % p.length]; return a + v[0] * w[1] - w[0] * v[1]; }, 0) / 2;
  const specks = all.toPolygons().filter(p => area(p) < 0 && area(p) > -0.0009).map(p => CS.nonZero([[...p].reverse()]).offset(0.002));
  if (specks.length && type !== 'lturtle') L[0].cs = L[0].cs.add(U(specks));
  const b = U(L.map(l => l.cs)).bounds(), s = 1 / Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1]);
  const norm = c => c && c.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale(s);
  const layers = L.map(l => ({ role: l.role, cs: norm(l.cs) }));
  Object.assign(layers[0], { cut: norm(cut), keep: norm(keep), slots: slots && slots.map(norm) });
  return layers;
}
