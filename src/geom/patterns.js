// Repeating 2D patterns used for cut-out styles (honeycomb etc.) and raised surface textures.
export const PATTERNS = {
  honeycomb: 'Honeycomb',
  circles: 'Circles',
  diamonds: 'Diamonds',
  squares: 'Squares',
  stripes: 'Stripes',
  grid: 'Grid / knurl',
  waves: 'Waves',
  stars: 'Stars',
  hearts: 'Hearts',
  triangles: 'Triangles',
  web: 'Hero web',
  halftone: 'Comic dots',
  bolts: 'Lightning',
  chevrons: 'Chevrons',
  scales: 'Armour scales',
};

// Returns a CrossSection of all "cells" of the pattern covering `bounds` (Rect {min,max}).
// cell = cell pitch (mm), gap = web thickness between cells (mm), angle = rotation (deg)
export function patternCells(CS, type, bounds, cell, gap, angle = 0) {
  const cx = (bounds.min[0] + bounds.max[0]) / 2, cy = (bounds.min[1] + bounds.max[1]) / 2;
  const R = Math.hypot(bounds.max[0] - bounds.min[0], bounds.max[1] - bounds.min[1]) / 2 + cell * 2;
  const items = [];
  const reg = (n, r, rot) => {
    const p = [];
    for (let i = 0; i < n; i++) { const a = (rot + i * 360 / n) * Math.PI / 180; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    return p;
  };
  const star = (ro, ri) => { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? ri : ro, a = (90 + i * 36) * Math.PI / 180; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
  const heart = s => { const p = []; for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; p.push([16 * Math.sin(t) ** 3 / 34 * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) / 34 * s]); } return p; };
  const n = Math.ceil(R / cell) + 1;
  const g = Math.min(gap, cell * 0.8);

  if (type === 'stripes' || type === 'grid') {
    if (type === 'stripes') {
      for (let i = -n; i <= n; i++) items.push(CS.square([cell - g, 2 * R], true).translate([i * cell, 0]));
    } else { // knurl = grid of square posts, turned 45 degrees
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) items.push(CS.square(cell - g, true).translate([i * cell, j * cell]).rotate(45));
    }
    return CS.union(items).rotate(angle).translate([cx, cy]);
  }
  if (type === 'waves') {
    for (let i = -n; i <= n; i++) {
      const pts = [], w = (cell - g) / 2;
      const top = [], bot = [];
      for (let x = -R; x <= R; x += cell / 6) {
        const y = i * cell + Math.sin(x / cell * Math.PI) * cell * 0.35;
        top.push([x, y + w]); bot.push([x, y - w]);
      }
      pts.push(...top, ...bot.reverse());
      items.push(CS.nonZero([pts]));
    }
    return CS.union(items).rotate(angle).translate([cx, cy]);
  }

  if (type === 'web') { // a spider's web from the middle: spokes and sagging rings; the cells are the gaps between the strands
    const spokes = 16, rings = Math.ceil(R / cell) + 1, poly = (r0, r1, a0, a1) => {
      const pts = [], m = 8, sag = (r, u) => r * (1 - 0.12 * Math.sin(Math.PI * u)); // each ring strand dips toward the middle
      for (let k = 0; k <= m; k++) { const u = k / m, a = a0 + (a1 - a0) * u, r = sag(r1, u); pts.push([r * Math.cos(a), r * Math.sin(a)]); }
      for (let k = m; k >= 0; k--) { const u = k / m, a = a0 + (a1 - a0) * u, r = sag(r0, u); pts.push([r * Math.cos(a), r * Math.sin(a)]); }
      return pts;
    };
    for (let k = 0; k < rings; k++) for (let i = 0; i < spokes; i++) {
      const a0 = i * 2 * Math.PI / spokes, a1 = (i + 1) * 2 * Math.PI / spokes, r0 = k ? k * cell * (1 + k * 0.08) : 0, r1 = (k + 1) * cell * (1 + (k + 1) * 0.08);
      const c = CS.nonZero([poly(Math.max(0, r0), r1, a0, a1)]); const c2 = c.area() > 0 ? c : CS.nonZero([poly(Math.max(0, r0), r1, a0, a1).reverse()]);
      const sh = c2.offset(-g / 2, 'Round'); if (sh.area() > 0.01) items.push(sh);
    }
    return CS.union(items).rotate(angle).translate([cx, cy]);
  }
  if (type === 'halftone') { // comic-book dots that grow from one corner to the other
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const x = i * cell + (j % 2 ? cell / 2 : 0), y = j * cell * 0.87, t = Math.min(1, Math.max(0, (x + y + R) / (2.2 * R)));
      const r = (cell - g) / 2 * (0.25 + 0.75 * t); if (r > 0.3) items.push(CS.circle(r, 20).translate([x, y]));
    }
    return CS.union(items).rotate(angle).translate([cx, cy]);
  }
  if (type === 'chevrons') {
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const x = i * cell, y = j * cell * 0.8, w = (cell - g) * 0.32, h = cell * 0.35;
      items.push(CS.nonZero([[[x - cell / 2 + g / 2, y - h], [x, y], [x + cell / 2 - g / 2, y - h], [x + cell / 2 - g / 2, y - h + w], [x, y + w], [x - cell / 2 + g / 2, y - h + w]]]));
    }
    return CS.union(items).rotate(angle).translate([cx, cy]);
  }
  if (type === 'scales') { // overlapping round scales, like armour: each one is tucked under the two in front of it
    const r = cell / 2;
    for (let j = -n * 2; j <= n * 2; j++) for (let i = -n; i <= n; i++) {
      const x = i * cell + (j % 2 ? cell / 2 : 0), y = j * cell * 0.5;
      const front = CS.union([CS.circle(r + g / 2, 32).translate([x - cell / 2, y - cell * 0.5]), CS.circle(r + g / 2, 32).translate([x + cell / 2, y - cell * 0.5])]);
      const c = CS.circle(r, 32).translate([x, y]).subtract(front).offset(-g / 2, 'Round'); if (c.area() > 0.05) items.push(c);
    }
    return CS.union(items).rotate(angle).translate([cx, cy]);
  }
  if (type === 'bolts') {
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const x = i * cell + (j % 2 ? cell / 2 : 0), y = j * cell, s = (cell - g) / 2;
      items.push(CS.nonZero([[[x + 0.15 * s, y + s], [x - 0.55 * s, y - 0.05 * s], [x - 0.05 * s, y - 0.05 * s], [x - 0.2 * s, y - s], [x + 0.55 * s, y + 0.15 * s], [x + 0.05 * s, y + 0.15 * s]]].map(p => p)).rotate(0));
    }
    return CS.union(items).rotate(angle).translate([cx, cy]);
  }
  const hexH = cell * Math.sqrt(3) / 2;
  for (let j = -n * 2; j <= n * 2; j++) {
    const ni = type === 'triangles' ? 2 * n : n; // triangles step half a cell sideways
    for (let i = -ni; i <= ni; i++) {
      let x, y, shape;
      switch (type) {
        case 'honeycomb': { // flat-top hexagons, vertical pitch = cell
          const r = cell / Math.sqrt(3);
          x = i * r * 1.5; y = j * cell + (i & 1 ? cell / 2 : 0);
          if (Math.abs(y) > R + cell) continue;
          shape = CS.nonZero([reg(6, r - g / Math.sqrt(3), 0)]);
          break;
        }
        case 'circles':
          x = i * cell + (j & 1 ? cell / 2 : 0); y = j * hexH;
          if (Math.abs(y) > R + cell) continue;
          shape = CS.circle((cell - g) / 2, 32); break;
        case 'diamonds':
          x = i * cell + (j & 1 ? cell / 2 : 0); y = j * cell / 2;
          if (Math.abs(y) > R + cell) continue;
          shape = CS.nonZero([reg(4, (cell - g * 1.414) / 2, 0)]); break;
        case 'squares':
          x = i * cell; y = j * cell; if (Math.abs(y) > R + cell) continue;
          shape = CS.square(cell - g, true); break;
        case 'stars':
          x = i * cell + (j & 1 ? cell / 2 : 0); y = j * hexH; if (Math.abs(y) > R + cell) continue;
          shape = CS.nonZero([star((cell - g) / 2, (cell - g) / 2 * 0.45)]); break;
        case 'hearts':
          x = i * cell + (j & 1 ? cell / 2 : 0); y = j * hexH; if (Math.abs(y) > R + cell) continue;
          shape = CS.nonZero([heart(cell - g)]); break;
        case 'triangles': {
          x = i * cell / 2; y = j * hexH; if (Math.abs(y) > R + cell) continue;
          const up = ((i + j) & 1) === 0;
          shape = CS.nonZero([reg(3, cell / Math.sqrt(3) - g, up ? 90 : -90)]);
          y += up ? -hexH / 6 : hexH / 6;
          break;
        }
        default: continue;
      }
      if (Math.hypot(x, y) > R + cell) continue;
      items.push(shape.translate([x, y]));
    }
  }
  return CS.union(items).rotate(angle).translate([cx, cy]);
}
