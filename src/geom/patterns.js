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
