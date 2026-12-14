// Turns an uploaded logo (PNG, JPG or SVG) into outlines the 3D builder can raise: the picture is drawn
// small on a canvas, each pixel is "ink" or not, and the edges between ink and paper are joined into
// closed loops and smoothed. Runs in the page, so the picture never leaves the computer.
// Returns { polys: [[x0, y0, x1, y1, …], …], w, h } in pixels, y pointing down, for an even-odd fill.

const MAX = 360; // the long side of the traced picture, in pixels

export async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    // SVGs without a size come in at 0 × 0 or tiny: draw them at a fixed size
    const w = img.naturalWidth || 512, h = img.naturalHeight || 512;
    const k = MAX / Math.max(w, h), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    const c = document.createElement('canvas');
    c.width = cw + 4; c.height = ch + 4; // a clear border so every loop closes
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 2, 2, cw, ch);
    return g.getImageData(0, 0, c.width, c.height);
  } finally { URL.revokeObjectURL(url); }
}

// ink: transparent pictures use their shape; others their dark parts (or light, with invert)
export function traceImage(data, { threshold = 0.5, invert = false, detail = 0.6 } = {}) {
  const { width: W, height: H, data: px } = data;
  let clear = 0; // the 2-pixel border added round the picture is always clear: do not count it
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) if (px[(y * W + x) * 4 + 3] < 128) clear++;
  const useAlpha = clear > W * H * 0.05;
  const ink = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, a = px[i + 3] / 255;
    const lum = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    const on = a > 0.5 && (useAlpha ? !invert || lum >= threshold : invert ? lum >= threshold : lum < threshold);
    ink[y * W + x] = on ? 1 : 0;
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : ink[y * W + x]);
  // edges between ink and paper, going round each ink area with the ink on the left
  const next = new Map(), key = (x, y) => y * (W + 1) + x;
  const add = (x0, y0, x1, y1) => { const k = key(x0, y0); if (!next.has(k)) next.set(k, []); next.get(k).push([x1, y1]); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!at(x, y)) continue;
    if (!at(x, y - 1)) add(x + 1, y, x, y);
    if (!at(x, y + 1)) add(x, y + 1, x + 1, y + 1);
    if (!at(x - 1, y)) add(x, y, x, y + 1);
    if (!at(x + 1, y)) add(x + 1, y + 1, x + 1, y);
  }
  const loops = [];
  for (const [k0, outs] of next) {
    while (outs.length) {
      const loop = [];
      let cx = k0 % (W + 1), cy = Math.floor(k0 / (W + 1)), [nx, ny] = outs.pop();
      loop.push([cx, cy]);
      let guard = 0;
      while (!(nx === k0 % (W + 1) && ny === Math.floor(k0 / (W + 1))) && guard++ < 1e6) {
        loop.push([nx, ny]);
        const list = next.get(key(nx, ny));
        if (!list || !list.length) break;
        // at a corner shared by two ink pixels, keep turning the same way so loops do not cross
        let pick = list.length - 1;
        if (list.length > 1) { const dx = nx - cx, dy = ny - cy; pick = list.findIndex(([qx, qy]) => (qx - nx) * dy - (qy - ny) * dx > 0); if (pick < 0) pick = list.length - 1; }
        [cx, cy] = [nx, ny];
        [nx, ny] = list.splice(pick, 1)[0];
      }
      if (loop.length > 3) loops.push(loop);
    }
  }
  // smooth the pixel steps, then simplify
  const eps = 0.3 + (1 - detail) * 1.4;
  const polys = [];
  for (const loop of loops) {
    const n = loop.length;
    const sm = loop.map((p, i) => { const a = loop[(i - 1 + n) % n], b = loop[(i + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
    const s = rdp(sm, eps);
    if (s.length < 3 || Math.abs(area(s)) < 4) continue; // specks
    polys.push(s.flatMap(p => [+p[0].toFixed(2), +p[1].toFixed(2)]));
  }
  return { polys, w: W, h: H };
}

function area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; }
function rdp(pts, eps) {
  if (pts.length < 4) return pts;
  // split a closed loop at its two farthest-apart points and simplify each half
  let far = 0, d0 = -1;
  for (let i = 1; i < pts.length; i++) { const d = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2; if (d > d0) { d0 = d; far = i; } }
  const a = simplify(pts.slice(0, far + 1), eps), b = simplify([...pts.slice(far), pts[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}
function simplify(pts, eps) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    const [ax, ay] = pts[s], [bx, by] = pts[e], L = Math.hypot(bx - ax, by - ay) || 1;
    let best = -1, dm = 0;
    for (let i = s + 1; i < e; i++) { const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / L; if (d > dm) { dm = d; best = i; } }
    if (dm > eps && best > 0) { keep[best] = 1; stack.push([s, best], [best, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}
