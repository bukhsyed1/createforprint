// Cut-out patterns for lamp sleeves, drawn on the unrolled sleeve: u = distance around (0..P), v = height.
// Every pattern wraps seamlessly around the lamp. Holes are where light comes through.
import { makeMotif, MOTIFS } from './motifs.js';
import { LACE, laceOpenings } from './lace.js';
import { patternCells } from './patterns.js';

export const LAMP_PATTERNS = {
  mountains: 'Mountain ridge', forest: 'Pine forest', wildflowers: 'Wildflowers', fireworks: 'Fireworks',
  circuit: 'Circuit traces', rain: 'Rain', stars: 'Night sky', constellations: 'Constellations',
  aurora: 'Aurora curtains', skyline: 'City skyline', bamboo: 'Bamboo', vines: 'Vines & leaves',
  snowfall: 'Snowfall', bubbles: 'Bubbles', voronoi: 'Organic cells', waves: 'Waves', spiral: 'Spiral',
  halftone: 'Halftone fade', honeycomb: 'Honeycomb', diamonds: 'Diamonds', triangles: 'Triangles',
  circles: 'Polka dots', hearts: 'Hearts', motifs: 'Scattered motifs', none: 'Plain (text only)',
};

function rngOf(seed) {
  let a = ((seed + 1) * 2654435761) >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// o: { P, v0, v1, seed, density, scale, line, motif, angle }
export function lampHoles(CS, type, o) {
  const { P, v0, v1 } = o;
  const Hh = v1 - v0, A = P * Hh;
  const s = o.scale, d = o.density, lw = Math.max(2, o.line); // struts under 2 mm wobble and sag when printed upright
  const R = rngOf(o.seed);
  const rr = (a, b) => a + R() * (b - a);
  const out = [];
  const circle = (x, y, r) => CS.circle(Math.max(0.5, r), Math.max(10, Math.min(40, Math.round(r * 4)))).translate([x, y]);
  const poly = pts => CS.nonZero([pts]);
  const seg = (a, b, w) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6;
    const nx = -dy / L * w / 2, ny = dx / L * w / 2;
    return poly([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]);
  };
  const line = (pts, w, caps = true) => {
    const parts = [];
    for (let i = 0; i < pts.length - 1; i++) parts.push(seg(pts[i], pts[i + 1], w));
    // round joints so bends have no gaps; round ends only when asked
    pts.forEach((p, i) => { if (caps || (i > 0 && i < pts.length - 1)) parts.push(CS.circle(w / 2, 8).translate(p)); });
    return CS.union(parts);
  };
  const harmonic = (K, amp) => { // periodic function of u (wraps at P)
    const terms = [];
    for (let k = 1; k <= K; k++) terms.push([k, rr(0.3, 1) / Math.pow(k, 1.1), rr(0, Math.PI * 2)]);
    const norm = terms.reduce((a, t) => a + t[1], 0);
    return u => amp * terms.reduce((a, [k, w, ph]) => a + w * Math.sin(2 * Math.PI * k * u / P + ph), 0) / norm;
  };
  const tri = (cx, by, w, h) => poly([[cx - w / 2, by], [cx + w / 2, by], [cx, by + h]]);
  const vesica = (cx, cy, w, h, rot) => CS.circle(1, 24).scale([w / 2, h / 2]).rotate(rot).translate([cx, cy]);
  const star5 = (cx, cy, r) => { const p = []; for (let i = 0; i < 10; i++) { const rad = i % 2 ? r * 0.45 : r, a = (90 + i * 36) * Math.PI / 180; p.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } return poly(p); };
  const count = k => Math.max(1, Math.round(k * d));

  switch (type) {
    case 'mountains': {
      // jagged ridges with real peaks: random peaks joined by straight slopes, wrapping seamlessly
      const ridge = (base, amp, step) => {
        // an even number of peaks and valleys; each slope is steeper than about 50° so the wall above
        // the ridge grows without supports, then the whole ridge is stretched to go exactly once around
        const n = 2 * Math.max(2, Math.round(P / (step * s) / 2)), pk = [], hs = [];
        for (let k = 0; k < n; k++) hs.push(base + amp * (k % 2 ? rr(0.0, 0.25) : rr(0.55, 1)));
        const dx = hs.map((h, k) => Math.abs(h - hs[(k + 1) % n]) * rr(0.5, 0.75) + 1);
        const tot = dx.reduce((x, y) => x + y, 0);
        for (let k = 0, x = rr(0, P / n); k < n; k++) { pk.push([x, hs[k]]); x += dx[k] * P / tot; }
        const pts = [...pk.map(p => [p[0] - P, p[1]]), ...pk, ...pk.map(p => [p[0] + P, p[1]])].filter(p => p[0] > -P / n * 1.5 && p[0] < P + P / n * 1.5);
        const at = u => { for (let i = 0; i < pts.length - 1; i++) if (u <= pts[i + 1][0]) { const t = (u - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; } return pts[pts.length - 1][1]; };
        return { pts, at };
      };
      const back = ridge(v0 + Hh * 0.42, Hh * 0.3 * Math.min(1.3, s), 30);
      const front = ridge(v0 + Hh * 0.2, Hh * 0.26 * Math.min(1.3, s), 42);
      out.push(line(back.pts, lw, true), line(front.pts, lw * 1.2, true));
      // pine trees standing on the front slopes
      for (let i = 0; i < count(P / 22); i++) {
        const u = rr(0, P), h = rr(12, 24) * s, by = front.at(u) - h * 1.05 - rr(1, 6);
        if (by < v0 + 2) continue;
        out.push(CS.union([tri(u, by + h * 0.18, h * 0.62, h * 0.55), tri(u, by + h * 0.42, h * 0.48, h * 0.45), tri(u, by + h * 0.64, h * 0.34, h * 0.36), CS.square([Math.max(lw, h * 0.08), h * 0.2]).translate([u - Math.max(lw, h * 0.08) / 2, by])]));
      }
      // stars and a moon in the sky
      const sky = u => back.at(u) + 6;
      for (let i = 0; i < count(A / 300 / s); i++) {
        const u = rr(0, P), v = rr(v0, v1);
        if (v < sky(u) || v > v1 - 2) continue;
        out.push(R() < 0.15 ? star5(u, v, rr(2.5, 4.2) * s) : circle(u, v, rr(0.8, 1.7) * s));
      }
      { const mx = rr(0, P), r = 8 * s, my = Math.min(v1 - r - 2, Math.max(sky(mx) + r + 3, v1 - r - 6)); if (my - r > sky(mx)) out.push(circle(mx, my, r).subtract(circle(mx + r * 0.3, my - r * 0.4, r * 0.85))); } // crescent opens downward, so it needs no support
      break;
    }
    case 'forest':
      for (let i = 0; i < count(P / 9 / s); i++) {
        const h = rr(16, 44) * s, u = rr(0, P), by = v0 + rr(0, Hh * 0.3);
        if (by + h > v1) continue;
        out.push(CS.union([tri(u, by + h * 0.12, h * 0.55, h * 0.45), tri(u, by + h * 0.35, h * 0.42, h * 0.4), tri(u, by + h * 0.58, h * 0.3, h * 0.42), CS.square([Math.max(lw, h * 0.07), h * 0.14]).translate([u - Math.max(lw, h * 0.07) / 2, by])]));
      }
      for (let i = 0; i < count(A / 600); i++) out.push(circle(rr(0, P), rr(v0 + Hh * 0.65, v1), rr(0.8, 1.6) * s));
      break;
    case 'wildflowers':
      // evenly spread stems, tall and short in turn, so neighbouring flower heads never overlap
      for (let i = 0, nf = 2 * Math.max(2, Math.round(count(P / 20 / s) / 2)), slot = P / nf; i < nf; i++) {
        const u = (i + rr(0.3, 0.7)) * slot, h = Hh * (i % 2 ? rr(0.3, 0.48) : rr(0.66, 0.88)), sway = rr(-5, 5) * s, ph = rr(0, 3);
        const pts = []; for (let t = 0; t <= 1.0001; t += 0.1) pts.push([u + sway * Math.sin(t * 2.2 + ph) * t, v0 - 1 + h * t]);
        out.push(line(pts, lw));
        const [hx, hy] = pts[pts.length - 1], kind = R();
        if (kind < 0.4) { // daisy
          out.push(circle(hx, hy, 2 * s));
          const n = 6 + Math.floor(R() * 3);
          for (let k = 0; k < n; k++) { const a = k * 360 / n + rr(0, 20); out.push(vesica(hx + Math.cos(a * Math.PI / 180) * 5 * s, hy + Math.sin(a * Math.PI / 180) * 5 * s, 2.2 * s, 4.4 * s, a - 90)); }
        } else if (kind < 0.75) { // dandelion
          const n = 12 + Math.floor(R() * 6);
          for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n; out.push(seg([hx + Math.cos(a) * 2.5 * s, hy + Math.sin(a) * 2.5 * s], [hx + Math.cos(a) * 8 * s, hy + Math.sin(a) * 8 * s], lw * 0.9)); out.push(circle(hx + Math.cos(a) * 8.6 * s, hy + Math.sin(a) * 8.6 * s, lw * 0.75)); }
        } else { // tulip
          out.push(CS.union([circle(hx, hy + 2.5 * s, 3.6 * s), poly([[hx - 3.6 * s, hy + 3 * s], [hx - 2.2 * s, hy + 8.5 * s], [hx, hy + 5.5 * s], [hx + 2.2 * s, hy + 8.5 * s], [hx + 3.6 * s, hy + 3 * s]])]));
        }
        for (let k = 0; k < 2; k++) { const t = rr(0.2, 0.6); const p = pts[Math.round(t * 10)]; const side = k ? 1 : -1; out.push(vesica(p[0] + side * 3.2 * s, p[1] + 2 * s, 2.4 * s, 7 * s, side * 40)); }
      }
      break;
    case 'fireworks':
      for (let i = 0; i < count(A / 3800 / s / s); i++) {
        const R0 = rr(10, 22) * s, cx = rr(0, P), cy = rr(v0 + Hh * 0.35, v1 - R0 * 0.6), n = 12 + Math.floor(R() * 8);
        for (let k = 0; k < n; k++) {
          const a = k * 2 * Math.PI / n + rr(-0.05, 0.05), r1 = R0 * rr(0.8, 1.05);
          out.push(seg([cx + Math.cos(a) * R0 * 0.3, cy + Math.sin(a) * R0 * 0.3], [cx + Math.cos(a) * r1 * 0.85, cy + Math.sin(a) * r1 * 0.85], lw));
          out.push(circle(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, lw * 0.8));
        }
        for (let y = v0 + 3; y < cy - R0 * 0.45; y += 5 * s) out.push(circle(cx + Math.sin(y * 0.15) * 1.2, y, lw * 0.6));
      }
      break;
    case 'circuit': {
      const g0 = 6 * s, cols = Math.max(6, Math.round(P / g0)), g = P / cols, rows = Math.floor(Hh / g) - 1;
      const occ = new Set(), key = (i, j) => `${((i % cols) + cols) % cols},${j}`;
      // traces run up the lamp with 45° jogs, never sideways (like printed circuit lamps): every edge
      // of a cut-out is vertical or at 45°, so the wall above prints without supports
      for (let n = 0; n < count(cols * rows / 12); n++) {
        const len = 3 + Math.floor(R() * 12);
        let i = Math.floor(R() * cols), j = 1 + Math.floor(R() * Math.max(1, rows - len));
        if (occ.has(key(i, j))) continue;
        const pts = [[i * g, v0 + j * g]]; occ.add(key(i, j));
        let jog = 0, side = R() < 0.5 ? -1 : 1;
        for (let k = 0; k < len; k++) {
          if (!jog && k > 0 && R() < 0.22) { jog = 1 + Math.floor(R() * 3); side = R() < 0.5 ? -1 : 1; }
          const ni = i + (jog ? side : 0), nj = j + 1;
          if (jog) jog--;
          if (nj > rows || occ.has(key(ni, nj)) || occ.has(key(ni, nj + 1))) break;
          i = ni; j = nj; occ.add(key(i, j)); pts.push([i * g, v0 + j * g]);
        }
        if (pts.length < 2) continue;
        out.push(line(pts, lw));
        out.push(circle(pts[0][0], pts[0][1], lw * 1.35), circle(pts[pts.length - 1][0], pts[pts.length - 1][1], lw * 1.35));
      }
      break;
    }
    case 'rain':
      for (let i = 0; i < count(A / 70 / s / s); i++) {
        const x = rr(0, P), y = rr(v0, v1), L = rr(5, 12) * s, a = (255 + rr(-4, 4)) * Math.PI / 180;
        out.push(seg([x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L], lw));
      }
      break;
    case 'stars':
      for (let i = 0; i < count(A / 55 / s / s); i++) {
        const t = R();
        out.push(t < 0.08 ? star5(rr(0, P), rr(v0, v1), rr(3, 5.5) * s) : circle(rr(0, P), rr(v0, v1), (0.7 + 1.8 * t * t) * s));
      }
      { const mx = rr(0, P), my = rr(v0 + Hh * 0.55, v1 - 12 * s), r = 10 * s; out.push(circle(mx, my, r).subtract(circle(mx + r * 0.3, my - r * 0.4, r * 0.85))); }
      break;
    case 'constellations':
      for (let g = 0; g < count(A / 4200 / s / s); g++) {
        const cx = rr(0, P), cy = rr(v0 + 12, v1 - 12), n = 4 + Math.floor(R() * 4), pts = [[cx, cy]];
        for (let k = 1; k < n; k++) { const p = pts[pts.length - 1]; const a = rr(0, 2 * Math.PI), L = rr(8, 16) * s; const q = [p[0] + Math.cos(a) * L, Math.min(v1 - 3, Math.max(v0 + 3, p[1] + Math.sin(a) * L))]; pts.push(q); }
        out.push(line(pts, lw * 0.85, false));
        for (const p of pts) out.push(circle(p[0], p[1], rr(1.8, 2.8) * s));
      }
      for (let i = 0; i < count(A / 200); i++) out.push(circle(rr(0, P), rr(v0, v1), rr(0.6, 1.1)));
      break;
    case 'aurora': {
      const n = Math.max(8, Math.round(P / (3.6 * s * Math.max(lw / 1.5, 1)) * Math.min(d, 1.6)));
      const top = harmonic(4, 0.18), bot = harmonic(3, 0.12);
      for (let i = 0; i < n; i++) {
        const u = i * P / n, t = v0 + Hh * (0.62 + top(u)) + rr(-4, 4), b = v0 + Hh * (0.25 + bot(u)) + rr(-4, 4);
        if (t - b > 4) out.push(line([[u, b], [u, Math.min(v1, t)]], lw));
      }
      break;
    }
    case 'skyline': {
      let u = 0; const roof = [];
      while (u < P) {
        const w = rr(14, 30) * s, h = Hh * rr(0.25, 0.7);
        roof.push([u, v0 + h], [Math.min(P, u + w), v0 + h]);
        for (let x = u + 3.5; x + 2.4 < u + w - 3; x += 5 * s) for (let y = v0 + 4; y + 3.4 < v0 + h - 4; y += 7 * s) if (R() < 0.75 * Math.min(1, d)) out.push(CS.square([2.4 * s, 3.4 * s]).translate([x, y]));
        u += w;
      }
      roof.push([P + 2, roof[roof.length - 1][1]]);
      out.push(line(roof, lw, false));
      const maxRoof = Math.max(...roof.map(p => p[1]));
      for (let i = 0; i < count(A / 500); i++) { const x = rr(0, P), y = rr(maxRoof + 5, v1); if (y < v1) out.push(circle(x, y, rr(0.8, 1.5))); }
      break;
    }
    case 'bamboo':
      for (let i = 0; i < count(P / 14 / s); i++) {
        const u = rr(0, P), w = Math.max(lw, 2.2 * s); let y = v0 - 2;
        while (y < v1) {
          const segL = rr(16, 28) * s, y2 = Math.min(v1, y + segL);
          if (y2 - y > 4) out.push(CS.square([w, y2 - y - 2.2]).translate([u - w / 2, y]));
          if (R() < 0.35 && y2 < v1 - 8) out.push(vesica(u + (R() < 0.5 ? -5 : 5) * s, y2 + 3 * s, 2.4 * s, 10 * s, R() < 0.5 ? 50 : -50));
          y = y2;
        }
      }
      break;
    case 'vines':
      for (let i = 0; i < count(P / 40 / s); i++) {
        const u0 = rr(0, P), amp = rr(5, 10) * s, ph = rr(0, 6), pts = [];
        for (let v = v0 - 2; v <= v1 + 2; v += 3) pts.push([u0 + amp * Math.sin(v / (14 * s) + ph), v]);
        out.push(line(pts, lw, false));
        for (let k = 3; k < pts.length - 2; k += 4) { const side = (k / 4) % 2 ? 1 : -1; out.push(vesica(pts[k][0] + side * 4.5 * s, pts[k][1] + 2 * s, 3 * s, 8 * s, side * 45)); }
      }
      break;
    case 'snowfall':
    {
      // line snowflakes: six arms with V branches, no closed loops (closed loops would leave loose
      // bits of wall that fall out), spaced so flakes never touch
      const flakes = [], want = count(A / 900 / s / s);
      const dist = (x, y, px, py) => Math.min(Math.hypot(px - x, py - y), Math.hypot(px - x + P, py - y), Math.hypot(px - x - P, py - y));
      for (let t = 0; t < want * 8 && flakes.length < want; t++) {
        const r = rr(6, 11) * s, x = rr(0, P), y = rr(v0 + r + 1, v1 - r - 1);
        if (flakes.some(([px, py, pr]) => dist(x, y, px, py) < r + pr + 4)) continue;
        flakes.push([x, y, r]);
        const rot = rr(0, 60), w = Math.max(1.3, lw * 0.9);
        for (let k = 0; k < 6; k++) {
          const a = (rot + k * 60) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
          out.push(seg([x, y], [x + ca * r, y + sa * r], w));
          const bx = x + ca * r * 0.55, by = y + sa * r * 0.55;
          for (const sgn of [-1, 1]) { const b = a + sgn * Math.PI / 4; out.push(seg([bx, by], [bx + Math.cos(b) * r * 0.32, by + Math.sin(b) * r * 0.32], w)); }
        }
        out.push(circle(x, y, w * 1.1));
      }
      for (let i = 0; i < count(A / 220); i++) {
        const x = rr(0, P), y = rr(v0 + 2, v1 - 2);
        if (flakes.some(([px, py, pr]) => dist(x, y, px, py) < pr + 3)) continue;
        out.push(circle(x, y, rr(0.8, 1.6) * s));
      }
      break;
    }
    case 'bubbles': {
      const placed = [];
      for (let t = 0; t < count(A / 40); t++) {
        const r = rr(2, 9) * s, x = rr(0, P), y = rr(v0 + r, v1 - r);
        if (placed.some(([px, py, pr]) => Math.min(Math.hypot(px - x, py - y), Math.hypot(px - x + P, py - y), Math.hypot(px - x - P, py - y)) < pr + r + 1.8)) continue;
        placed.push([x, y, r]); out.push(circle(x, y, r));
      }
      break;
    }
    case 'voronoi': {
      const n = count(A / 160 / s / s), sites = [];
      for (let i = 0; i < n; i++) sites.push([rr(0, P), rr(v0 - 6, v1 + 6)]);
      const all = [...sites, ...sites.map(p => [p[0] - P, p[1]]), ...sites.map(p => [p[0] + P, p[1]])];
      const sp = Math.sqrt(A / n);
      for (const p of sites) {
        let cell = CS.square([sp * 4, sp * 4], true).translate(p);
        for (const q of all) {
          if (q === p) continue;
          const dx = q[0] - p[0], dy = q[1] - p[1], dist = Math.hypot(dx, dy);
          if (dist > sp * 2.6 || dist < 1e-6) continue;
          const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, ang = Math.atan2(dy, dx) * 180 / Math.PI;
          cell = cell.intersect(CS.square([sp * 8, sp * 8]).translate([-sp * 8, -sp * 4]).rotate(ang).translate([mx, my]));
        }
        out.push(cell.offset(-(lw * 0.9 + 1.5)).offset(1.5, 'Round'));
      }
      break;
    }
    case 'waves': {
      const rows = Math.max(2, Math.round(Hh / (7 * s) * Math.min(d, 1.6))), k = Math.max(1, Math.round(P / (45 * s)));
      for (let r = 0; r < rows; r++) {
        const base = v0 + (r + 0.5) * Hh / rows, ph = r * 0.9, amp = Hh / rows * 0.32, pts = [];
        for (let u = -3; u <= P + 3; u += 2) pts.push([u, base + amp * Math.sin(2 * Math.PI * k * u / P + ph)]);
        out.push(line(pts, lw, false));
      }
      break;
    }
    case 'spiral': {
      const n = count(P / 16 / s), slope = P / Hh * 0.6;
      for (let i = 0; i < n; i++) { const u0 = i * P / n; out.push(line([[u0, v0 - 2], [u0 + slope * (Hh + 4), v1 + 2]], lw, false)); }
      break;
    }
    case 'halftone': {
      const cell = P / Math.max(6, Math.round(P / (6 * s))), rowH = cell * 0.866, wave = harmonic(2, 0.2);
      for (let j = 0, y = v0 + rowH / 2; y < v1; j++, y += rowH) for (let u = (j % 2) * cell / 2; u < P; u += cell) {
        // big dots at the bottom fading to small ones at the top, but never gone: the texture keeps its
        // openings all the way up
        const t = (y - v0) / Hh, r = cell * 0.42 * Math.max(0.3, Math.min(1, 0.3 + (1 - t) * 0.8 + wave(u)));
        if (r > 0.7) out.push(circle(u, y, r));
      }
      break;
    }
    case 'honeycomb': case 'diamonds': case 'triangles': case 'circles': case 'hearts': {
      // honeycomb uses flat-top cells: each cell's roof is a short flat bridge and the struts lean only 30° from
      // upright. Pointy-top cells have long roof struts sloping 30° from flat, which sag and fail (seen in a real print).
      // Flat-top cells repeat every cell·√3 around the lamp, so the cell is chosen to wrap seamlessly.
      const c0 = 10 * s;
      if (type === 'honeycomb') { const m = Math.max(1, Math.round(P / (c0 * Math.sqrt(3)))); out.push(patternCells(CS, type, { min: [0, v0], max: [P, v1] }, P / (m * Math.sqrt(3)), Math.max(2.4, lw), 0)); break; }
      const n = Math.max(1, Math.round(P / c0));
      out.push(patternCells(CS, type, { min: [0, v0], max: [P, v1] }, P / n, Math.max(2.4, lw), 0));
      break;
    }
    case 'motifs': {
      const type2 = MOTIFS[o.motif] ? o.motif : 'heart', placed = [], lace = LACE[type2];
      if (lace) {
        // lace: the wall keeps the drawing and light comes through its openings. Big motifs in even, staggered rows.
        const big = lace.lamp * Math.max(0.75, s), pitch = big * Math.max(0.98, 1.08 / Math.sqrt(d));
        const thin = lace.narrow || 1, cols = Math.max(1, Math.round(P / pitch / thin)), rows = Math.max(1, Math.round(Hh / pitch + 0.1));
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const size = Math.min(big * rr(0.9, 1.05), P / cols / thin, Hh / rows * 1.06);
          const hole = laceOpenings(CS, type2, size, Math.max(2.3, lw)).rotate(rr(-18, 18) * thin);
          if (!(hole.area() > 0)) continue;
          const at = hole.translate([(c + (r % 2) / 2 + rr(0.46, 0.54)) * P / cols, v0 + (r + 0.5) * Hh / rows]);
          // keep a full bar of wall to the motifs already there, also across the seam
          const free = out.length ? at.subtract(CS.union([-P, 0, P].flatMap(x => out.map(q => q.translate([x, 0])))).offset(Math.max(2.3, lw), 'Round')) : at;
          const ok = free.offset(-0.4, 'Round').offset(0.4, 'Round').simplify(0.03).decompose().filter(q => q.area() > 3);
          if (ok.length) out.push(CS.union(ok));
        }
        break;
      }
      for (let t = 0; t < count(A / 300 / s / s) * 3 && placed.length < count(A / 300 / s / s); t++) {
        const size = rr(10, 18) * s, x = rr(0, P), y = rr(v0 + size / 2, v1 - size / 2);
        if (placed.some(([px, py, ps]) => Math.min(Math.hypot(px - x, py - y), Math.hypot(px - x + P, py - y), Math.hypot(px - x - P, py - y)) < (ps + size) * 0.62)) continue;
        placed.push([x, y, size]);
        out.push(CS.union(makeMotif(CS, type2).map(l => l.cs)).scale(size).rotate(rr(-25, 25)).translate([x, y]));
      }
      break;
    }
    default: break;
  }
  if (!out.length) return CS.nonZero([]);
  const holes = CS.union(out);
  // wrap around the seam and keep inside the patterned band
  const band = CS.square([P, Hh]).translate([0, v0]);
  return CS.union([holes, holes.translate([P, 0]), holes.translate([-P, 0])]).intersect(band);
}

// ---------------------------------------------------------------------------------------------------
// Tops for the picture patterns. The sleeve shows a scene from the side (ground at the bottom), so the
// top shows the same idea seen from above, in the same scale and line width, with solid spaces between
// the openings: contour lines for mountains, pines for the forest, flowers, bursts, raindrops…
// Coordinates: the top's bounding box from (0, 0) to (w, d).
export const TOP_DESIGNS = new Set(['mountains', 'forest', 'wildflowers', 'fireworks', 'rain', 'aurora', 'skyline', 'bamboo', 'vines', 'spiral', 'waves']);
export function lampTopHoles(CS, type, o) {
  const { w, d } = o, s = o.scale || 1, lw = Math.max(1.2, o.line || 1.6), dens = o.density || 1;
  const R = rngOf(o.seed), rr = (a, b) => a + R() * (b - a);
  const cx = w / 2, cy = d / 2, rin = Math.min(w, d) / 2, rout = Math.hypot(w, d) / 2;
  const out = [];
  const circle = (x, y, r) => CS.circle(Math.max(0.5, r), Math.max(12, Math.min(48, Math.round(r * 5)))).translate([x, y]);
  const poly = pts => CS.nonZero([pts]);
  const line = (pts, wd, closed = false) => {
    const q = closed ? [...pts, pts[0]] : pts, parts = [];
    for (let i = 0; i < q.length - 1; i++) {
      const a = q[i], b = q[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6, nx = -dy / L * wd / 2, ny = dx / L * wd / 2;
      parts.push(poly([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]));
    }
    q.forEach(p => parts.push(CS.circle(wd / 2, 10).translate(p)));
    return CS.union(parts);
  };
  const ell = (x, y, a, b, rotDeg) => CS.circle(1, 28).scale([a, b]).rotate(rotDeg).translate([x, y]);
  const howMany = k => Math.max(1, Math.round(k * dens * (w * d) / (6400 * s * s)));
  // points spread over the top, apart from each other and clear of the rim
  const scatter = (n, minD, margin) => {
    const pts = [];
    for (let t = 0; t < n * 60 && pts.length < n; t++) {
      const x = rr(margin, w - margin), y = rr(margin, d - margin);
      if (Math.hypot(x - cx, y - cy) > rin - margin) continue;
      if (pts.some(p => Math.hypot(p[0] - x, p[1] - y) < minD)) continue;
      pts.push([x, y]);
    }
    return pts;
  };
  const ring = (r, wob) => Array.from({ length: 120 }, (_, i) => { const a = i / 120 * 2 * Math.PI, q = r + wob(a, r); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });

  switch (type) {
    case 'mountains': { // contour lines of a hill seen from above, round its peak
      const step = 8 * s, terms = [1, 2, 3].map(n => [n, rr(0.3, 1) / n, rr(0, 2 * Math.PI)]), norm = terms.reduce((a, t) => a + t[1], 0);
      const shape = a => terms.reduce((acc, [n, am, ph]) => acc + am * Math.sin(n * a + ph), 0) / norm;
      for (let r = step * 1.1; r < rout; r += step) out.push(line(ring(r, (a, q) => shape(a) * 0.22 * q), lw, true));
      out.push(poly([[cx, cy + 3 * s], [cx - 2.6 * s, cy - 1.6 * s], [cx + 2.6 * s, cy - 1.6 * s]])); // the peak
      break;
    }
    case 'waves': { // ripples spreading out
      const step = 7.5 * s;
      for (let r = step; r < rout; r += step) out.push(line(ring(r, (a, q) => Math.sin(8 * a + q * 0.25) * step * 0.16), lw, true));
      out.push(circle(cx, cy, 1.8 * s));
      break;
    }
    case 'forest': { // pine trees seen from above, tips pointing out
      for (const [x, y] of scatter(howMany(13), 15 * s, 7 * s)) {
        const a = Math.atan2(y - cy, x - cx) + rr(-0.3, 0.3), h = rr(12, 16) * s, ca = Math.cos(a), sa = Math.sin(a);
        const T = (u0, u1, hw) => poly([[u0, -hw], [u0, hw], [u1, 0]].map(([u, v]) => [x + ca * u - sa * v, y + sa * u + ca * v]));
        out.push(T(-h / 2, h * 0.1, h * 0.34), T(-h * 0.2, h * 0.32, h * 0.26), T(h * 0.08, h / 2, h * 0.17));
      }
      break;
    }
    case 'wildflowers': { // flowers: petals with spaces between them round a solid middle
      for (const [x, y] of scatter(howMany(11), 17 * s, 8 * s)) {
        const r = rr(6, 8.5) * s, n = R() < 0.5 ? 5 : 6, rot = rr(0, 360);
        for (let i = 0; i < n; i++) { const ad = rot + i * 360 / n, a = ad * Math.PI / 180; out.push(ell(x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64, r * 0.4, r * 0.19, ad)); }
      }
      break;
    }
    case 'fireworks': { // bursts: rays round a spark, with a dot at each tip
      for (const [x, y] of scatter(howMany(5), 25 * s, 11 * s)) {
        const R0 = rr(8, 11) * s, n = 9 + Math.floor(R() * 3), a0 = rr(0, 1);
        out.push(circle(x, y, 1.6 * s));
        for (let i = 0; i < n; i++) {
          const a = a0 + i / n * 2 * Math.PI;
          out.push(line([[x + Math.cos(a) * R0 * 0.45, y + Math.sin(a) * R0 * 0.45], [x + Math.cos(a) * R0, y + Math.sin(a) * R0]], lw));
          out.push(circle(x + Math.cos(a) * (R0 + 2.6 * s), y + Math.sin(a) * (R0 + 2.6 * s), Math.max(0.9, lw * 0.6)));
        }
      }
      break;
    }
    case 'rain': { // raindrops, and a few ripples where they land
      scatter(howMany(16), 11 * s, 5 * s).forEach(([x, y], i) => {
        const r = rr(2.2, 3) * s;
        if (i % 4 === 3) { out.push(line(Array.from({ length: 40 }, (_, k) => [x + Math.cos(k / 40 * 2 * Math.PI) * r * 1.7, y + Math.sin(k / 40 * 2 * Math.PI) * r * 1.7]), lw * 0.85, true)); out.push(circle(x, y, r * 0.5)); }
        else out.push(CS.hull([circle(x, y, r), circle(x, y + r * 2.3, 0.4)]));
      });
      break;
    }
    case 'aurora': { // flowing curtains across the top
      const n = Math.max(3, Math.round(d / (13 * s)));
      for (let i = 0; i < n; i++) {
        const y0 = (i + 0.5) * d / n, ph = rr(0, 2 * Math.PI), amp = rr(1.4, 2.2) * s, wd = Math.max(lw * 1.5, rr(2.6, 3.6) * s), pts = [];
        for (let x = -2; x <= w + 2; x += 2) pts.push([x, y0 + amp * Math.sin(x / (13 * s) + ph) + amp * 0.35 * Math.sin(x / (5 * s) + 2 * ph)]);
        out.push(line(pts, wd));
      }
      break;
    }
    case 'skyline': { // the city from above: blocks of lit windows between streets
      const blk = 18 * s, street = 5 * s, win = 3.6 * s, gap = 2.6 * s;
      const nb = v => Math.max(1, Math.floor((v + street) / (blk + street))), ox = (w - (nb(w) * (blk + street) - street)) / 2, oy = (d - (nb(d) * (blk + street) - street)) / 2;
      const per = Math.max(1, Math.floor((blk + gap) / (win + gap))), off = (blk - (per * (win + gap) - gap)) / 2;
      for (let i = 0; i < nb(w); i++) for (let j = 0; j < nb(d); j++) {
        if (R() < 0.12) continue;
        const bx = ox + i * (blk + street) + off, by = oy + j * (blk + street) + off;
        for (let a = 0; a < per; a++) for (let b = 0; b < per; b++) if (R() < 0.82) out.push(CS.square([win, win]).translate([bx + a * (win + gap), by + b * (win + gap)]));
      }
      break;
    }
    case 'bamboo': { // stalks lying across, with nodes and a few leaves
      const sp = 14 * s, sw = 3.4 * s, seg = 15 * s, node = 2.2 * s, ang = 0.42, ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(rout / sp) + 1;
      const at = (u, v) => [cx + ca * u - sa * v, cy + sa * u + ca * v];
      for (let k = -n; k <= n; k++) {
        const v = k * sp, shift = rr(0, seg);
        for (let u = -rout - shift; u < rout; u += seg + node) {
          out.push(line([at(u, v), at(u + seg, v)], sw));
          if (R() < 0.3) { const [lx, ly] = at(u + seg + node / 2, v + (R() < 0.5 ? 1 : -1) * 4.5 * s); out.push(ell(lx, ly, 4 * s, 1.5 * s, ang * 180 / Math.PI + 35)); }
        }
      }
      break;
    }
    case 'vines': { // a vine curling out from the middle, with leaves on both sides
      const turn = 17 * s, pts = [];
      for (let th = 0; ; th += 0.08) { const r = 4 * s + turn * th / (2 * Math.PI); if (r > rout) break; pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]); }
      out.push(line(pts, lw));
      let run = 0, side = 1;
      for (let i = 1; i < pts.length; i++) {
        run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (run < 11 * s) continue;
        run = 0; side = -side;
        const tx = pts[i][0] - pts[i - 1][0], ty = pts[i][1] - pts[i - 1][1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl * side, ny = tx / tl * side;
        const ad = Math.atan2(ny + ty / tl * 0.6, nx + tx / tl * 0.6) * 180 / Math.PI;
        out.push(ell(pts[i][0] + nx * 4.6 * s, pts[i][1] + ny * 4.6 * s, 3.8 * s, 1.6 * s, ad));
      }
      break;
    }
    case 'spiral': { // curved arms turning out from a solid middle
      const n = Math.max(5, Math.round(8 * dens));
      for (let i = 0; i < n; i++) {
        const a0 = i / n * 2 * Math.PI, pts = [];
        for (let r = 5 * s; r <= rout; r += 1.5) { const a = a0 + r / rin * 1.7; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
        out.push(line(pts, lw));
      }
      break;
    }
  }
  return out.length ? CS.union(out) : CS.union([]);
}
