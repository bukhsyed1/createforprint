// Hidden maker's mark: the maker's name and the design's ID sunk into the face of each piece that lies on
// the print bed, which is the back or underside of the finished object. A piece printed upside down (a sign
// printed face down, a lamp top) gets the mark on its top face instead, which is then its hidden side.
// The mark goes only where the piece is flat and thick enough, so it never weakens or shows through.

const DEPTH = 0.6;   // three 0.2 mm layers
const MARGIN = 1.2;  // from any edge or hole
const FLOOR = 0.8;   // solid plastic left above the mark

// does the axis-aligned box [x0,y0,x1,y1] lie inside the polygons (even-odd)? Corners inside and no edge crossing it.
function boxInside(polys, x0, y0, x1, y1) {
  const inside = (px, py) => { let c = false; for (const P of polys) for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c; } return c; };
  if (!inside(x0, y0) || !inside(x1, y0) || !inside(x1, y1) || !inside(x0, y1) || !inside((x0 + x1) / 2, (y0 + y1) / 2)) return false;
  for (const P of polys) for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[j], [bx, by] = P[i];
    if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(ay, by) < y0 || Math.min(ay, by) > y1) continue;
    if ((ax > x0 && ax < x1 && ay > y0 && ay < y1) || (bx > x0 && bx < x1 && by > y0 && by < y1)) return false; // a vertex inside the box
    // the edge crosses one of the box sides
    const hit = (cx, cy, dx, dy) => { const d = (bx - ax) * dy - (by - ay) * dx; if (Math.abs(d) < 1e-12) return false; const s = ((cx - ax) * dy - (cy - ay) * dx) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; return s > 0 && s < 1 && u > 0 && u < 1; };
    if (hit(x0, y0, x1 - x0, 0) || hit(x0, y1, x1 - x0, 0) || hit(x0, y0, 0, y1 - y0) || hit(x1, y0, 0, y1 - y0)) return false;
  }
  return true;
}

// col-major 4x4 -> apply to xyz
const apply = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
function invert(m) { // rotation (possibly with a flip) + translation
  const r = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]; // columns
  const t = [m[12], m[13], m[14]];
  // inverse rotation = transpose; inverse translation = -Rᵀ t
  const it = [-(r[0] * t[0] + r[1] * t[1] + r[2] * t[2]), -(r[3] * t[0] + r[4] * t[1] + r[5] * t[2]), -(r[6] * t[0] + r[7] * t[1] + r[8] * t[2])];
  return [r[0], r[3], r[6], 0, r[1], r[4], r[7], 0, r[2], r[5], r[8], 0, it[0], it[1], it[2], 1];
}
function moved(pos, m) {
  const out = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) { const p = apply(m, pos[i], pos[i + 1], pos[i + 2]); out[i] = p[0]; out[i + 1] = p[1]; out[i + 2] = p[2]; }
  return out;
}

// the two-line mark as a CrossSection, 1 unit tall, centred on the origin
function markShape(M, textCS, line1, line2) {
  const CS = M.CrossSection;
  const a = textCS('fredoka-700', line1), b = line2 ? textCS('fredoka-700', line2) : null;
  if (!a || a.isEmpty()) return null;
  const ba = a.bounds(), ha = ba.max[1] - ba.min[1];
  let top = a.translate([-(ba.min[0] + ba.max[0]) / 2, -ba.min[1]]).scale([1 / ha, 1 / ha]);
  if (b && !b.isEmpty()) {
    const bb = b.bounds(), k = 0.7 / (bb.max[1] - bb.min[1]); // second line a little smaller
    const low = b.translate([-(bb.min[0] + bb.max[0]) / 2, -bb.max[1]]).scale([k, k]);
    top = CS.union([top.translate([0, 0.18]), low.translate([0, -0.18])]);
  }
  const bt = top.bounds();
  return top.translate([-(bt.min[0] + bt.max[0]) / 2, -(bt.min[1] + bt.max[1]) / 2]);
}

// Put the mark on every piece it fits. Returns how many pieces were marked.
export function applyMark(M, textCS, result, { text, id }) {
  if (!text) return 0;
  const shape = markShape(M, textCS, text, id ? '#' + id : '');
  if (!shape) return 0;
  const sb = shape.bounds(), aspect = (sb.max[0] - sb.min[0]) / (sb.max[1] - sb.min[1]);
  // a wall sign or keychain lies flat in its own frame (face +z, up +y); everything else stands with +z up and its front at -y
  const wall = !result.lamp && result.view !== 'front';
  let marked = 0;
  for (const pc of result.pieces) {
    if (pc.noMark) continue; // a piece whose every side shows, or lets light through (a lamp's face)
    const P = pc.print || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const flipped = P[10] < 0;
    const solids = [];
    for (const part of pc.parts) {
      if (!part.positions?.length) continue;
      try {
        const mesh = new M.Mesh({ numProp: 3, vertProperties: moved(part.positions, P), triVerts: new Uint32Array(part.indices) });
        mesh.merge();
        solids.push({ part, s: new M.Manifold(mesh) });
      } catch { /* not a closed solid: leave this part alone */ }
    }
    if (!solids.length) continue;
    try { if (markPiece(M, pc, P, flipped, solids, shape, aspect, readAxes(P, flipped, wall))) marked++; }
    finally { for (const { s } of solids) try { s.delete(); } catch { /* already freed */ } } // made with "new", so not freed with the rest
  }
  result.marked = marked;
  return marked;
}

// Which way the text must run on the print bed so it reads the right way round when someone looks at the
// hidden face the natural way: a wall sign turned around, a lamp or pot tipped back to see underneath.
function readAxes(P, flipped, wall) {
  const R = v => [P[0] * v[0] + P[4] * v[1] + P[8] * v[2], P[1] * v[0] + P[5] * v[1] + P[9] * v[2], P[2] * v[0] + P[6] * v[1] + P[10] * v[2]];
  const RT = v => [P[0] * v[0] + P[1] * v[1] + P[2] * v[2], P[4] * v[0] + P[5] * v[1] + P[6] * v[2], P[8] * v[0] + P[9] * v[1] + P[10] * v[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const n = RT([0, 0, flipped ? 1 : -1]); // the face's outward normal, in the object's own frame
  const U = wall ? [0, 1, 0] : [0, 0, 1], F = wall ? [0, 0, 1] : [0, -1, 0];
  const nu = dot(n, U);
  const up = Math.abs(nu) < 0.7 ? U : nu < 0 ? F : F.map(x => -x); // a back face: up is up; underneath: the front is up
  const right = cross(n.map(x => -x), up);
  const ex = R(right), ey = R(up);
  return { ex: [ex[0], ex[1]], ey: [ey[0], ey[1]] };
}
// lay the text (x along ex, y along ey) onto the bed plane
function orient(s, ax) {
  const { ex, ey } = ax, det = ex[0] * ey[1] - ex[1] * ey[0];
  if (det < 0) return s.mirror([1, 0]).rotate(Math.atan2(-ex[1], -ex[0]) * 180 / Math.PI);
  return s.rotate(Math.atan2(ex[1], ex[0]) * 180 / Math.PI);
}

function markPiece(M, pc, P, flipped, solids, shape, aspect, ax) {
  {
    let zlo = Infinity, zhi = -Infinity;
    for (const { s } of solids) { const b = s.boundingBox(); zlo = Math.min(zlo, b.min[2]); zhi = Math.max(zhi, b.max[2]); }
    if (zhi - zlo < DEPTH + FLOOR + 0.2) return false; // too thin
    // the hidden face, and a level just above the mark that must be solid too
    const z0 = flipped ? zhi - 0.1 : zlo + 0.1, z1 = flipped ? zhi - DEPTH - FLOOR : zlo + DEPTH + FLOOR;
    const at = z => M.CrossSection.union(solids.map(({ s }) => s.slice(z)));
    let region = at(z0).intersect(at(z1)).offset(-MARGIN, 'Round');
    if (region.isEmpty() || region.area() < 30) return false;
    // largest size that fits, upright or turned, as near the middle as possible
    const polys = region.toPolygons(), rb = region.bounds(), cx = (rb.min[0] + rb.max[0]) / 2, cy = (rb.min[1] + rb.max[1]) / 2;
    const W = rb.max[0] - rb.min[0], H = rb.max[1] - rb.min[1];
    let place = null;
    for (const h of [6, 5, 4, 3.4, 2.8, 2.4]) {
      for (const rot of [0, 90]) {
        if (h * aspect > Math.max(W, H) + 1e-6) continue;
        const s = orient(rot ? shape.scale([h, h]).rotate(90) : shape.scale([h, h]), ax);
        const sbb = s.bounds(), fw = sbb.max[0] - sbb.min[0], fh = sbb.max[1] - sbb.min[1];
        if (fw > W || fh > H) continue;
        const step = Math.max(1.5, Math.min(W, H) / 10), cands = [];
        for (let x = rb.min[0] + fw / 2; x <= rb.max[0] - fw / 2 + 1e-6; x += step) for (let y = rb.min[1] + fh / 2; y <= rb.max[1] - fh / 2 + 1e-6; y += step) cands.push([x, y]);
        cands.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy));
        for (const [x, y] of cands) {
          if (!boxInside(polys, x - fw / 2 - 0.3, y - fh / 2 - 0.3, x + fw / 2 + 0.3, y + fh / 2 + 0.3)) continue;
          place = s.translate([x - (sbb.min[0] + sbb.max[0]) / 2, y - (sbb.min[1] + sbb.max[1]) / 2]);
          break;
        }
        if (place) break;
      }
      if (place) break;
    }
    if (!place) return false;
    const cut = place.extrude(DEPTH + 1).translate([0, 0, flipped ? zhi - DEPTH : zlo - 1]);
    const back = invert(P);
    for (const { part, s } of solids) {
      const r = s.subtract(cut);
      if (Math.abs(r.volume() - s.volume()) < 1e-4) continue; // the mark missed this colour
      const mesh = r.getMesh(), np = mesh.numProp, vp = mesh.vertProperties;
      const pos = new Float32Array(vp.length / np * 3);
      for (let k = 0, j = 0; k < vp.length; k += np, j += 3) { const p = apply(back, vp[k], vp[k + 1], vp[k + 2]); pos[j] = p[0]; pos[j + 1] = p[1]; pos[j + 2] = p[2]; }
      part.positions = pos; part.indices = new Uint32Array(mesh.triVerts);
      if (part.volume !== undefined) part.volume = r.volume();
    }
    pc.marked = true;
    return true;
  }
}
