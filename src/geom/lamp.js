// Lamp engine: a table lamp made of a base (holds the LED puck), a patterned sleeve, an inner glow
// diffuser and a top cap. Every piece prints flat without supports, and each plate uses one filament.
// Coordinates: millimetres, X right, Y back, Z up. The assembled lamp stands on Z = 0.
import { lampHoles, lampTopHoles, TOP_DESIGNS } from './lamppatterns.js';
import { patternCells } from './patterns.js';
import { warnFix } from './build.js';

export const LAMP_SHAPES = {
  cylinder: 'Cylinder', oval: 'Oval', box: 'Square box', rect: 'Rectangle',
  hexagon: 'Hexagon', octagon: 'Octagon', triangle: 'Triangle', flower: 'Flower',
};

export function createLampBuilder(M, textCS) {
  const { CrossSection: CS, Manifold: MF } = M;
  const isEmpty = cs => !cs || cs.area() < 1e-3;

  // ---------- outline of the lamp body, as a CCW CrossSection centred on the origin ----------
  function shapeCS(L) {
    const W = L.width, D = (L.shape === 'rect' || L.shape === 'oval') ? L.depth : L.width;
    const r = Math.max(L.corner, L.wall + 2);
    const ngon = (n, Rc) => {
      const pts = [];
      for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + Math.PI / n + 2 * Math.PI * k / n; pts.push([Math.cos(a) * Rc, Math.sin(a) * Rc]); }
      const p = CS.nonZero([pts]);
      return p.offset(-r, 'Miter', 4).offset(r, 'Round', 2, 72);
    };
    switch (L.shape) {
      case 'oval': return CS.circle(1, 240).scale([W / 2, D / 2]);
      case 'box': case 'rect': return CS.square([Math.max(1, W - 2 * r), Math.max(1, D - 2 * r)], true).offset(r, 'Round', 2, 72);
      case 'hexagon': return ngon(6, W / 2 / Math.cos(Math.PI / 6));
      case 'octagon': return ngon(8, W / 2 / Math.cos(Math.PI / 8));
      case 'triangle': return ngon(3, W / Math.sqrt(3));
      case 'flower': {
        const pts = [], k = Math.max(4, Math.round(L.petals || 8));
        for (let i = 0; i < 480; i++) { const a = 2 * Math.PI * i / 480; const rr = W / 2 * (0.9 + 0.1 * Math.cos(k * a)); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
        return CS.nonZero([pts]);
      }
      default: return CS.circle(W / 2, 240);
    }
  }

  // Resample the outline evenly so u (distance around the lamp) maps to a point + outward normal.
  function perimeter(cs) {
    const polys = cs.toPolygons();
    let poly = polys.reduce((a, p) => (Math.abs(area(p)) > Math.abs(area(a)) ? p : a), polys[0]);
    if (area(poly) < 0) poly = [...poly].reverse();
    const n = poly.length, cum = [0];
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const P = cum[n];
    const N = Math.max(200, Math.ceil(P / 0.7));
    const pts = []; let j = 0;
    for (let k = 0; k < N; k++) {
      const s = k * P / N;
      while (cum[j + 1] < s) j++;
      const a = poly[j], b = poly[(j + 1) % n], t = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    const nor = pts.map((_, k) => { // outward normal of a CCW loop: tangent rotated -90°
      const a = pts[(k - 2 + N) % N], b = pts[(k + 2) % N];
      const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
      return [ty / l, -tx / l];
    });
    // u where the outline faces the viewer (-Y)
    let front = 0, best = Infinity;
    pts.forEach((p, k) => { const d = Math.abs(Math.atan2(p[1], p[0]) + Math.PI / 2); if (d < best) { best = d; front = k; } });
    const at = u => {
      const f = ((u / P) % 1 + 1) % 1 * N, i = Math.floor(f) % N, i2 = (i + 1) % N, t = f - Math.floor(f);
      const p = [pts[i][0] + (pts[i2][0] - pts[i][0]) * t, pts[i][1] + (pts[i2][1] - pts[i][1]) * t];
      let nx = nor[i][0] + (nor[i2][0] - nor[i][0]) * t, ny = nor[i][1] + (nor[i2][1] - nor[i][1]) * t; const l = Math.hypot(nx, ny) || 1;
      return [p[0], p[1], nx / l, ny / l];
    };
    return { P, pts, at, uFront: front * P / N };
  }
  function area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; }

  // Split long edges so a curved warp follows the surface.
  function densify(cs, maxLen) {
    const polys = cs.toPolygons().map(poly => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / maxLen);
        for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
      }
      return out;
    });
    return CS.nonZero(polys);
  }

  function build(st) {
    const t0 = performance.now();
    const L = st.lamp, warnings = [];
    const twoDims = L.shape === 'rect' || L.shape === 'oval';
    const widen = s => ({ width: Math.min(220, Math.ceil(L.width * s + 1)), depth: twoDims ? Math.min(220, Math.ceil(L.depth * s + 1)) : L.depth });
    const setW = (s, label) => { const w = widen(s); return { label, set: { 'lamp.width': w.width, 'lamp.depth': w.depth } }; };
    const t = Math.max(2, L.wall), tol = L.tol, H = L.height; // thinner sleeves flex and fail on tall prints
    const glowOn = L.glow.on, td = L.glow.thick;
    const sleeveColor = L.sleeveColor, baseColor = L.baseColor || sleeveColor, capColor = L.capColor || sleeveColor, glowColor = L.glow.color;

    // ---------- outlines ----------
    const per = perimeter(shapeCS(L));
    const P = per.P;
    const outer = CS.nonZero([per.pts]);
    const sleeveInner = outer.offset(-t, 'Round', 2, 64);
    const diffOuter = sleeveInner.offset(-tol, 'Round', 2, 64);
    const diffInner = diffOuter.offset(-td, 'Round', 2, 64);
    const innerRef = glowOn ? diffInner : sleeveInner;
    const lipOuter = innerRef.offset(-tol, 'Round', 2, 64);
    const lipInner = lipOuter.offset(-2.4, 'Round', 2, 64);

    // the puck has to fit inside the lamp
    const ib = innerRef.bounds();
    const inW = Math.min(ib.max[0] - ib.min[0], ib.max[1] - ib.min[1]);
    const puckTight = inW < L.kit.puckD + 2 * tol + 1, puckScale = (L.width + (L.kit.puckD + 2 * tol + 3 - inW)) / L.width; // warned after the base, which may need more

    // ---------- sleeve pattern (unrolled: u around, v up) ----------
    const v0 = Math.min(L.marginBottom, H / 2 - 5), v1 = Math.max(H - L.marginTop, v0 + 10);
    warnings.seedFix = { label: 'Try another variation', set: { 'lamp.seed': (L.seed % 997) + 1 } };
    let holes = lampHoles(CS, L.pattern, { P, v0, v1, seed: L.seed, density: L.density, scale: L.scale, line: L.line, motif: L.motif });
    if (L.flip && !isEmpty(holes)) holes = holes.mirror([0, 1]).translate([0, v0 + v1]);
    const wrap = h => CS.union([h, h.translate([P, 0]), h.translate([-P, 0])]);
    const band = CS.square([P, v1 - v0]).translate([0, v0]);

    // personal text, cut through so it glows
    const tx = L.text;
    if (tx.on && tx.text && tx.text.trim()) {
      let tcs = textCS(tx.font, tx.text, tx.spacing);
      if (!isEmpty(tcs)) {
        if (tx.bold) tcs = tcs.offset(tx.bold * 100 / Math.max(1, tx.size) * 0.5, 'Round');
        const b = tcs.bounds(), hh = b.max[1] - b.min[1] || 1;
        tcs = tcs.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale(tx.size / hh);
        const wb = tcs.bounds(), ww = wb.max[0] - wb.min[0];
        if (ww > P * 0.95) { tcs = tcs.scale(P * 0.95 / ww); warnFix(warnings, 'The text is longer than the way around the lamp, so it was made smaller.', { label: 'Use that size', set: { 'lamp.text.size': Math.max(8, Math.floor(tx.size * P * 0.95 / ww * 0.97 * 2) / 2) } }); }
        const uC = (((per.uFront + tx.around / 360 * P) % P) + P) % P;
        const vC = v0 + (v1 - v0) * tx.pos;
        tcs = tcs.translate([uC, vC]);
        const clear = tcs.offset(tx.clear, 'Round');
        holes = isEmpty(holes) ? tcs : holes.subtract(wrap(clear)).add(tcs);
        holes = wrap(holes).intersect(CS.square([P, H]));
      }
    }

    // A sleeve with its own patterned top is printed upside down (the top lies on the bed), like the
    // MakerWorld cube lamps. Then "up" while printing is down on the lamp, so the print fixes below
    // work on the pattern turned over.
    const topSleeve = L.cap.type === 'sleeve';
    const capT = Math.max(1.6, L.cap.thick);
    const turn = h => h.mirror([0, 1]).translate([0, H]);

    // keep every bit of the sleeve connected: bridge "islands" (letter centres, a ring cut off by a ridge line…)
    if (!isEmpty(holes)) {
      // minimum web: wall strips thinner than 2 mm between two cut-outs wobble and sag on a tall print, so they open up
      const web = 1;
      holes = wrap(holes).offset(web, 'Miter', 2).offset(-web, 'Miter', 2).simplify(0.02).intersect(CS.square([P, H]));
      const tw = Math.max(1.6, t * 0.8);
      if (topSleeve) holes = turn(holes);
      holes = bridgeIslands(holes, P, H, tw, wrap, warnings);
      holes = supportLowPoints(holes, P, H, tw, wrap, true); // strict always: nothing may start in mid-air, so no lamp needs supports
      if (topSleeve) holes = turn(holes);
    }

    // ---------- patterned top (part of the sleeve) ----------
    // Abstract patterns carry on across the top; picture patterns (mountains, a skyline…) get the same idea seen
    // from above (lampTopHoles): contour lines, pines, flowers, bursts, raindrops, lit windows…
    // Halftone carries on across the top: the same dot grid as the sleeve, small dots at the rim (like the
    // top of the sleeve) growing a little towards the middle. Returned relative to the area's corner.
    function halftoneTop(b, w, d) {
      const s = L.scale, cell = P / Math.max(6, Math.round(P / (6 * s))), rowH = cell * 0.866;
      const cx = w / 2, cy = d / 2, rin = Math.min(w, d) / 2, dots = [];
      const nj = Math.ceil(d / rowH / 2) + 1, ni = Math.ceil(w / cell / 2) + 1;
      for (let j = -nj; j <= nj; j++) for (let i = -ni; i <= ni; i++) {
        const x = cx + (i + (j & 1 ? 0.5 : 0)) * cell, y = cy + j * rowH;
        const f = Math.min(1, Math.hypot(x - cx, y - cy) / rin), r = cell * 0.42 * (0.75 - 0.42 * f);
        if (r > 0.7) dots.push(CS.circle(r, 24).translate([x, y]));
      }
      return CS.union(dots);
    }
    function topPlate() {
      const area = sleeveInner.offset(-1.6, 'Round', 2, 64);
      const b = area.bounds(), w = b.max[0] - b.min[0], d = b.max[1] - b.min[1];
      const type = L.pattern;
      let th = type === 'none' ? null : type === 'halftone' ? halftoneTop(b, w, d)
        : TOP_DESIGNS.has(type) ? lampTopHoles(CS, type, { w, d, seed: L.seed + 7, density: L.density, scale: L.scale, line: L.line })
        : lampHoles(CS, type, { P: w, v0: 0, v1: d, seed: L.seed + 7, density: L.density, scale: L.scale, line: L.line, motif: L.motif });
      let plate = outer;
      if (th && !isEmpty(th)) {
        th = th.translate([b.min[0], b.min[1]]).intersect(area);
        // keep solid spaces between the openings: the top is seen face-on and prints lying on the bed, so a
        // web thinner than minWeb between two openings grows to about minWeb instead of almost vanishing
        // Wide openings (circles, cells, stars) shrink evenly so they keep their shape; narrow line
        // openings (circuit traces, rain) keep their width.
        const shrink = type === 'halftone' ? 0 : 0.45; // the halftone top is already spaced out
        const lines = th.subtract(th.offset(-0.8, 'Miter', 2).offset(0.8, 'Round', 2, 32)).decompose().filter(p => p.area() > 1.2);
        if (shrink) th = th.offset(-shrink, 'Miter', 2);
        if (lines.length) th = th.add(CS.union(lines));
        // the top lies on the bed, so any piece of it not joined to the rim would fall out: join each
        // one to the rim with a thin bar pointing away from the middle, or drop it if it is a crumb
        for (let pass = 0; pass < 4; pass++) {
          const parts = outer.subtract(th).decompose();
          if (parts.length <= 1) break;
          parts.sort((p, q) => q.area() - p.area());
          const bars = [];
          for (const isl of parts.slice(1)) {
            if (isl.area() < 6) { th = th.add(isl); continue; }
            const ib = isl.bounds(), cx = (ib.min[0] + ib.max[0]) / 2, cy = (ib.min[1] + ib.max[1]) / 2;
            const a = Math.atan2(cy, cx) * 180 / Math.PI, len = Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1]);
            bars.push(CS.square([len, 1.6]).translate([0, -0.8]).rotate(a).translate([cx, cy]));
          }
          if (bars.length) th = th.subtract(CS.union(bars));
        }
        plate = outer.subtract(th);
      }
      return plate;
    }

    // ---------- sleeve ----------
    const nDiv = L.twist ? Math.max(8, Math.ceil(H / 2)) : 0;
    // Taper / twist. Each part is bent on its own BEFORE they are joined or cut: a boolean merges flat
    // faces into long triangles, and bending those afterwards pinches thin walls.
    const shapeWarp = solid => {
      if (L.taper === 1 && !L.twist) return solid;
      return solid.warp(v => {
        const f = Math.max(0, Math.min(1, v[2] / H)), s = 1 + (L.taper - 1) * f, a = (L.twist * f) * Math.PI / 180;
        const c = Math.cos(a) * s, sn = Math.sin(a) * s, x = v[0], y = v[1];
        v[0] = c * x - sn * y; v[1] = sn * x + c * y;
      });
    };
    const topCS = cs => (L.taper === 1 && !L.twist ? cs : cs.scale([L.taper, L.taper]).rotate(L.twist));
    let sleeve = shapeWarp(outer.subtract(sleeveInner).extrude(H, nDiv));
    if (!isEmpty(holes)) {
      const wide = wrap(holes);
      const cutters = [];
      for (const [a, b] of [[-0.6, P / 2 + 0.6], [P / 2 - 0.6, P + 0.6]]) {
        const chunk = wide.intersect(CS.square([b - a, H + 2]).translate([a, -1]));
        if (isEmpty(chunk)) continue;
        const cut = densify(chunk, 1.6).extrude(t + 2).warp(v => {
          const [px, py, nx, ny] = per.at(v[0]); const s = v[2] - (t + 1), z = v[1];
          v[0] = px + nx * s; v[1] = py + ny * s; v[2] = z;
        });
        cutters.push(cut);
      }
      if (cutters.length) sleeve = sleeve.subtract(shapeWarp(MF.union(cutters)));
    }
    if (topSleeve) sleeve = sleeve.add(shapeWarp(topPlate().extrude(capT).translate([0, 0, H - capT])));

    // ---------- diffuser (glow) ----------
    // One thin wall (printed as a single line, like MakerWorld's lamps) for an even, seam-free glow.
    // Modelled as a real shell: always open at the bottom, with a flat rim that stands on the base.
    // Under a patterned top it is closed on top so the top glows too (printed upside down on that top);
    // otherwise it is an open tube.
    let diffuser = null;
    const glowClosed = glowOn && (topSleeve || L.cap.type === 'none');
    const glowH = topSleeve ? H - capT - 0.3 : H - 0.2;
    const glowLine = Math.max(0.42, Math.min(0.8, td));
    if (glowOn) {
      const roofT = 0.6; // 3 layers
      // a hair over one line: Bambu prints it as one clean wall
      const hollow = diffOuter.offset(-(glowLine + 0.1), 'Round', 2, 64);
      const wallH = glowClosed ? glowH - roofT : glowH;
      diffuser = shapeWarp(diffOuter.subtract(hollow).extrude(wallH, nDiv ? Math.max(4, Math.ceil(wallH / 2)) : 0));
      if (glowClosed) diffuser = diffuser.add(shapeWarp(diffOuter.extrude(roofT).translate([0, 0, wallH])));

    }

    // ---------- base ----------
    const twistBase = (L.base.style || 'twist') === 'twist';
    const inR = cs => { let lo = 0, hi = 400; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (cs.offset(-m).area() > 1) lo = m; else hi = m; } return lo; };
    const lipH = 5;
    let base, ring = null, hb, plateZ = 0, minScale = 0;
    if (twistBase) ({ base, ring, hb, plateZ } = twistLockBase());
    else ({ base, hb } = blockBase());

    // Twist-lock base: a thin plate the sleeve stands on, and a separate ring that holds the LED puck.
    // The ring is also the foot: it goes in under the plate, its three lugs pass up through notches
    // in the plate's collar and a twist locks them. The puck sits on a ledge inside the ring and its
    // cable leaves through a slot at table level.
    function twistLockBase() {
      const PT = 2.4, CT = 7;                       // plate thickness; collar top (above the plate's underside)
      const rI = L.kit.puckD / 2 + 0.35 + tol;      // inside of the ring (the puck drops in)
      const rT = rI + 1.6;                          // ring tube, outside
      const rH = rT + Math.max(0.25, tol);          // hole through the plate and collar
      const rL = rT + 1.5;                          // lug tips
      const rC = rL + 0.35 + 1.2;                   // collar, outside
      const seatZ = 3, rS = rI - 2.4;               // ledge the puck rests on
      const hF = Math.max(6, seatZ + L.kit.puckH - PT); // ring height below the plate: the puck top ends level with the plate top
      const hb = hF + PT;
      // standing steady: the ring is the foot, so a tall or top-heavy lamp gets a wider ring
      const comZ = hb + H * (L.taper > 1 ? 0.55 : 0.45), needR = 0.31 * comZ;
      let rF = rT + 2.9;
      if (rF < needR) { warnFix(warnings, `The foot ring is ${(2 * (needR - rF)).toFixed(0)} mm wider than usual so this lamp stands steady.`, { info: true }); rF = needR; }
      const fb = outer.bounds(), maxR = Math.min(fb.max[0], fb.max[1], -fb.min[0], -fb.min[1]) + L.base.flare;
      if (rF > maxR) rF = Math.max(rT + 2.9, maxR);

      const poly = pts => CS.nonZero([pts]);
      const revolve = (pts, deg) => MF.revolve(poly(pts), 128, deg);
      // ring (z = 0 on the table)
      let rg = revolve([[rI - 0.4, 0], [rF, 0], [rF, hF], [rT, hF], [rT, hF + CT], [rI, hF + CT], [rI, seatZ], [rS, seatZ], [rS, seatZ - 0.6], [rI - 0.4, seatZ - 0.6 - 2]]);
      const lugDeg = 8 / rL * 180 / Math.PI, turn = 30, cDeg = 0.6 / rL * 180 / Math.PI;
      const zb = hF + PT + 0.2, zt = zb + 3;        // the lug's underside slopes (45°) so it prints without support
      const lug = revolve([[rT - 0.3, zb], [rL, zb + 1.8], [rL, zt], [rT - 0.3, zt]], lugDeg);
      const lugs = [0, 1, 2].map(k => lug.rotate([0, 0, 30 + 120 * k - lugDeg / 2 + turn]));
      rg = rg.add(MF.union(lugs));
      const cw = Math.max(3, L.base.cableW), ch = Math.max(seatZ + 1, Math.min(L.base.cableH, hF - 1));
      rg = rg.subtract(CS.square([cw, rF + 2]).translate([-cw / 2, -rF - 2]).extrude(ch + 1).translate([0, 0, -1]));

      // plate (z = 0 on its underside), with a small chamfer so the first layer does not flare
      const foot = outer.offset(L.base.flare, 'Round', 2, 64);
      let pl = MF.union([
        foot.offset(-0.8, 'Round', 2, 64).extrude(0.4), foot.offset(-0.4, 'Round', 2, 64).extrude(0.4).translate([0, 0, 0.4]),
        foot.extrude(PT - 0.8).translate([0, 0, 0.8]),
        lipOuter.subtract(lipInner).extrude(lipH).translate([0, 0, PT]),
        CS.circle(rC, 128).extrude(CT - PT).translate([0, 0, PT]),
      ]);
      pl = pl.subtract(CS.circle(rH, 128).extrude(CT + 2).translate([0, 0, -1]));
      // per lug: a notch it slides up through, then a groove it turns into (same 45° underside as the lug)
      const gTop = zt - hF + 0.35, gb = zb - hF;
      const cut = [];
      for (let k = 0; k < 3; k++) {
        const a = 30 + 120 * k - lugDeg / 2 - cDeg;
        cut.push(revolve([[rH - 0.5, -1], [rL + 0.35, -1], [rL + 0.35, gTop], [rH - 0.5, gTop]], lugDeg + 2 * cDeg).rotate([0, 0, a]));
        cut.push(revolve([[rH - 0.5, gb - 0.35], [rL + 0.35, gb + 1.8 - 0.35], [rL + 0.35, gTop], [rH - 0.5, gTop]], lugDeg + turn + 2 * cDeg).rotate([0, 0, a]));
      }
      pl = pl.subtract(MF.union(cut));
      const rOut = inR(outer), rLip = inR(lipInner);
      minScale = (rC + 0.3 + (rOut - rLip)) / rOut;
      if (rLip < rC + 0.2) warnFix(warnings, 'The lamp is narrow for the twist-lock base, so the collar touches the inner rim. Make the lamp wider or pick the solid base.', setW(minScale, 'Make it wider'));
      return { base: pl.translate([0, 0, hF]), ring: rg, hb, plateZ: hF };
    }

    // Solid block base: the puck sits in a pocket in a block the sleeve stands on.
    function blockBase() {
    const hb = Math.max(L.kit.puckH + 4, L.base.height);
    // It has to stand steady: if a tall, narrow or top-heavy lamp could tip over, the base widens into a
    // stand (it may tilt about 17° before it tips, about as steady as a normal table lamp).
    const comZ = hb + H * (L.taper > 1 ? 0.55 : 0.45), needR = 0.31 * comZ;
    let flare = L.base.flare;
    const r0 = inR(outer.offset(flare, 'Round', 2, 64));
    if (r0 < needR) {
      flare += needR - r0;
      warnFix(warnings, `The base is ${(flare - L.base.flare).toFixed(0)} mm wider than set so this lamp stands steady.`, { info: true });
    }
    const foot = outer.offset(flare, 'Round', 2, 64);
    let base = foot.extrude(hb).add(lipOuter.subtract(lipInner).extrude(lipH).translate([0, 0, hb]));
    const pocketZ = hb - L.kit.puckH - 0.4;
    base = base.subtract(CS.circle(L.kit.puckD / 2 + tol, 128).extrude(lipH + L.kit.puckH + 2).translate([0, 0, pocketZ]));
    const fb = foot.bounds(), reach = Math.max(fb.max[0], fb.max[1], -fb.min[0], -fb.min[1]) + 5;
    const cw = L.base.cableW;
    if (L.base.cable === 'bottom') {
      const ch = Math.min(L.base.cableH, pocketZ - 1.2);
      base = base.subtract(CS.square([cw, reach]).translate([-cw / 2, 0]).extrude(ch + 0.01).translate([0, 0, -0.01]));
      base = base.subtract(CS.circle(Math.max(cw / 2 + 1, 5), 48).extrude(pocketZ + 1).translate([0, 0, -0.5]));
      if (pocketZ - ch < 1.2) warnFix(warnings, 'The base is thin above the cable channel. Make the base taller.', { label: 'Make it taller', set: { 'lamp.base.height': Math.ceil((hb + 1.4 - (pocketZ - ch)) * 2) / 2 } });
    } else if (L.base.cable === 'side') {
      base = base.subtract(CS.square([cw, reach]).translate([-cw / 2, 0]).extrude(hb + lipH).translate([0, 0, pocketZ]));
    }
    if (L.base.feet) { // three small felt-pad recesses underneath
      for (let k = 0; k < 3; k++) {
        const a = -Math.PI / 2 + k * 2 * Math.PI / 3, r = L.kit.puckD / 2 + 9;
        base = base.subtract(CS.circle(5.3, 32).extrude(1.2).translate([Math.cos(a) * r, Math.sin(a) * r, -0.01]));
      }
    }
    return { base, hb };
    }

    // ---------- top cap ----------
    let cap = null;
    const plugH = 5;
    if (L.cap.type !== 'none' && !topSleeve) {
      const oTop = topCS(outer), plugO = topCS(lipOuter), plugI = topCS(lipInner);
      let plate;
      if (L.cap.type === 'open') plate = oTop.subtract(topCS(innerRef).offset(-3, 'Round'));
      else {
        plate = oTop;
        if (L.cap.type === 'vented') {
          const area0 = topCS(lipInner).offset(-2, 'Round');
          const vb = area0.bounds();
          const cells = patternCells(CS, L.cap.vent || 'circles', vb, Math.max(6, L.cap.cell || 9), 1.8, 0).intersect(area0);
          plate = plate.subtract(cells);
        }
      }
      cap = plate.extrude(capT).translate([0, 0, hb + H]);
      const plug = plugO.subtract(plugI).extrude(plugH).translate([0, 0, hb + H - plugH]);
      cap = cap.add(plug);
    }

    if (puckTight) warnFix(warnings, `The inside of the lamp (${inW.toFixed(0)} mm) is too small for the LED puck (${L.kit.puckD} mm). Make the lamp wider.`, setW(Math.max(puckScale, minScale), 'Make it wider'));

    // ---------- pieces in assembled position ----------
    // Each piece also carries its own Bambu Studio print settings (as in MakerWorld's lamp files).
    const noSup = { enable_support: '0' };
    const lw = glowLine.toFixed(2);
    const pieces = [
      { id: 'base', label: twistBase ? 'Base plate' : 'Base', solid: base, color: baseColor, flip: false, explode: [0, 0, -0.25 * H], settings: noSup },
      ...(ring ? [{ id: 'ring', label: 'Puck ring', solid: ring, color: baseColor, flip: false, explode: [0, 0, -0.5 * H], settings: noSup }] : []),
      { id: 'sleeve', label: topSleeve ? 'Sleeve with top' : 'Sleeve', solid: sleeve.translate([0, 0, hb]), color: sleeveColor, flip: topSleeve, explode: [0, 0, 1.15 * H],
        settings: { ...noSup, wall_loops: '3', wall_generator: 'arachne' } },
    ];
    if (diffuser) pieces.push({ id: 'glow', label: 'Glow diffuser', solid: diffuser.translate([0, 0, hb]), color: glowColor, flip: glowClosed, explode: [0, 0, 0], glow: true,
      settings: { ...noSup, wall_loops: '1', sparse_infill_density: '0%', top_shell_layers: '0', bottom_shell_layers: glowClosed ? '3' : '0',
        line_width: lw, outer_wall_line_width: lw, inner_wall_line_width: lw, wall_generator: 'arachne' } });
    if (cap) pieces.push({ id: 'cap', label: L.cap.type === 'open' ? 'Top ring' : 'Top cap', solid: cap, color: capColor, flip: true, explode: [0, 0, 1.75 * H], settings: noSup });

    const printH = st.fit.bedH || 250;
    if (hb - plateZ + lipH > printH || H > printH) warnFix(warnings, `The sleeve is taller than your printer can print (${printH} mm).`, { label: 'Make it fit', scale: (printH - 5) / H });

    // ---------- plates: one filament per plate ----------
    const bedW = st.fit.bedW, bedD = st.fit.bedD, EM = 6, gap = 8;
    const items = pieces.map(pc => {
      const bb = pc.solid.boundingBox();
      return { pc, bb, w: bb.max[0] - bb.min[0], h: bb.max[1] - bb.min[1] };
    });
    for (const it of items) if (it.w > bedW - 2 * EM || it.h > bedD - 2 * EM) warnFix(warnings, `The ${it.pc.label.toLowerCase()} (${it.w.toFixed(0)} mm) is wider than the print bed.`, { label: 'Make it fit', scale: Math.min((bedW - 2 * EM) / it.w, (bedD - 2 * EM) / it.h) * 0.98 });
    const groups = new Map();
    for (const it of items) { const c = it.pc.color.toLowerCase(); if (!groups.has(c)) groups.set(c, []); groups.get(c).push(it); }
    let plateNo = 0;
    for (const list of groups.values()) {
      list.sort((a, b) => b.h - a.h);
      let x = EM, y = EM, rowH = 0;
      for (const it of list) {
        if (x + it.w > bedW - EM && x > EM) { y += rowH + gap; x = EM; rowH = 0; }
        if (y + it.h > bedD - EM && y > EM) { plateNo++; x = EM; y = EM; rowH = 0; }
        it.plate = plateNo; it.px = x; it.py = y;
        x += it.w + gap; rowH = Math.max(rowH, it.h);
      }
      plateNo++;
    }
    // move each plate's pieces, as one group, to the middle of the bed
    for (let p = 0; p < plateNo; p++) {
      const on = items.filter(it => it.plate === p); if (!on.length) continue;
      const x0 = Math.min(...on.map(it => it.px)), x1 = Math.max(...on.map(it => it.px + it.w));
      const y0 = Math.min(...on.map(it => it.py)), y1 = Math.max(...on.map(it => it.py + it.h));
      const dx = Math.max(0, (bedW - (x1 - x0)) / 2 - x0), dy = Math.max(0, (bedD - (y1 - y0)) / 2 - y0);
      for (const it of on) { it.px += dx; it.py += dy; }
    }

    // ---------- serialize ----------
    const result = { pieces: [], plates: plateNo, towers: Array(plateNo).fill(null), warnings, fixes: warnings.fixes || [], placements: [], product: 'lamp' };
    const transfer = [];
    for (const it of items) {
      const pc = it.pc, bb = it.bb;
      const print = pc.flip
        ? [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0, it.px - bb.min[0], it.py + bb.max[1], bb.max[2], 1]
        : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, it.px - bb.min[0], it.py - bb.min[1], -bb.min[2], 1];
      const mesh = pc.solid.getMesh(), np = mesh.numProp;
      let pos = mesh.vertProperties;
      if (np !== 3) { const q = new Float32Array(pos.length / np * 3); for (let k = 0, j = 0; k < pos.length; k += np, j += 3) { q[j] = pos[k]; q[j + 1] = pos[k + 1]; q[j + 2] = pos[k + 2]; } pos = q; }
      else pos = new Float32Array(pos);
      const idx = new Uint32Array(mesh.triVerts);
      transfer.push(pos.buffer, idx.buffer);
      result.pieces.push({
        id: pc.id, label: pc.label, asm: { lamp: pc.explode }, splitDir: null, plate: it.plate, print, rot: 0, settings: pc.settings || null,
        parts: [{ id: pc.id, label: pc.label, color: pc.color, layer: 0, glow: !!pc.glow, positions: pos, indices: idx, volume: pc.solid.volume() }],
      });
    }
    const all = MF.union(pieces.map(p => p.solid)).boundingBox();
    result.size = [all.max[0] - all.min[0], all.max[1] - all.min[1], all.max[2] - all.min[2]];
    result.lamp = { minScale, baseTop: hb, height: H, glow: glowOn ? glowColor : null, width: all.max[0] - all.min[0], depth: all.max[1] - all.min[1] };
    result.depth = 10;
    result.ms = Math.round(performance.now() - t0);
    return { result, transfer };
  }

  // Printed upright, every bit of wall must grow from the layer below. A "low point" is a spot on the
  // wall's edge with wall above and a cut-out below whose edge rises on both sides (the inside of a "U",
  // a trace that turns up at both ends…). It would start in mid-air, so we drop a thin post under it.
  // Overhang edges (wall above, cut-out below, flatter than 45°) are fine as short bridges held at both
  // ends. A cantilever held at one end only, or a long bridge, also gets posts.
  // A second check that works like the slicer: step up the unrolled wall one layer at a time and find wall
  // that has nothing under it (within a 50° overhang): a start in mid-air, a flat ledge held on one side
  // for more than 2 mm, or a bridge longer than SPAN. Returns the points that need a post under them.
  function layerGaps(solid, H, SPAN, tw) {
    const edges = [];
    for (const c of solid.toPolygons()) for (let i = 0; i < c.length; i++) {
      const a = c[i], b = c[(i + 1) % c.length];
      if (a[1] !== b[1]) edges.push(a[1] < b[1] ? [a[0], a[1], b[0], b[1]] : [b[0], b[1], a[0], a[1]]);
    }
    edges.sort((p, q) => p[1] - q[1]);
    const DZ = 0.2, ALLOW = DZ * Math.tan(50 * Math.PI / 180), CANT_L = 2, out = [];
    let prev = null, first = 0;
    for (let v = 0.1; v < H; v += DZ) {
      while (first < edges.length && edges[first][3] < v) first++;
      const xs = [];
      for (let i = first; i < edges.length && edges[i][1] <= v; i++) {
        const [x0, y0, x1, y1] = edges[i];
        if (y1 >= v) xs.push(x0 + (x1 - x0) * (v - y0) / (y1 - y0));
      }
      xs.sort((p, q) => p - q);
      const cur = []; for (let i = 0; i + 1 < xs.length; i += 2) cur.push([xs[i], xs[i + 1]]);
      if (prev) {
        const sup = prev.map(([a, b]) => [a - ALLOW, b + ALLOW]);
        for (const [a, b] of cur) {
          // no direct overlap with the layer below at all: Bambu Studio calls this floating, even on a slant
          if (b - a > 0.3 && !prev.some(([s0, s1]) => s1 > a + 0.05 && s0 < b - 0.05)) { out.push([(a + b) / 2, v - DZ / 2]); continue; }
          // the parts of [a, b] not over the (widened) layer below
          let x = a; const gaps = [];
          for (const [s0, s1] of sup) { if (s1 <= x) continue; if (s0 >= b) break; if (s0 > x) gaps.push([x, Math.min(s0, b)]); x = Math.max(x, s1); if (x >= b) break; }
          if (x < b) gaps.push([x, b]);
          for (const [g0, g1] of gaps) {
            const L = g1 - g0; if (L < 0.3) continue;
            const heldL = g0 > a + 1e-6, heldR = g1 < b - 1e-6, inS = Math.min(L / 2, tw * 0.6);
            if (!heldL && !heldR) out.push([(g0 + g1) / 2, v - DZ / 2]);
            else if (heldL && heldR) { if (L > SPAN) out.push([(g0 + g1) / 2, v - DZ / 2]); }
            else if (L > CANT_L) out.push([heldL ? g1 - inS : g0 + inS, v - DZ / 2]);
          }
        }
      }
      prev = cur;
    }
    return out;
  }

  function supportLowPoints(holes, P, H, tw, wrap, tips = false) {
    // bridges up to 35 mm and one-sided overhangs up to 6 mm print fine in a thin wall; with tip supports on,
    // use the strict limits Bambu Studio checks for (no "floating" notices)
    const SPAN = tips ? 16 : 35, CANT = tips ? 2.5 : 6, FLAT = tips ? 1 : 0.58;
    const SPIKE = tips ? 0 : 3; // a downward point of wall narrower than this is left alone (unless the user wants a bar under every tip)
    for (let pass = 0; pass < 4; pass++) {
      const wideAll = wrap(holes);
      const solid = CS.square([3 * P, H]).translate([-P, 0]).subtract(wideAll);
      const mins = [];
      for (const c of solid.toPolygons()) { // solid is always on the left of the contour direction
        const n = c.length; if (n < 3) continue;
        const E = i => { const a = c[((i % n) + n) % n], b = c[(((i + 1) % n) + n) % n]; return { a, b, du: b[0] - a[0], dv: b[1] - a[1] }; };
        // moving right = wall above. In a 2 mm wall, slopes down to 30° print fine (the cut-out below a
        // slanted slot is short), so only flatter edges count as overhangs
        const over = e => e.du > 1e-6 && Math.abs(e.dv) <= FLAT * e.du;
        for (let i = 0; i < n; i++) {
          if (!over(E(i)) || over(E(i - 1))) continue; // start of an overhang run
          const pts = [E(i).a]; let j = i, k = 0;
          while (over(E(j)) && k < n) { pts.push(E(j).b); j++; k++; }
          const prev = E(i - 1), next = E(j);
          const holdS = prev.dv > 0.5 * Math.abs(prev.du), holdE = next.dv < -0.5 * Math.abs(next.du);
          const u0 = pts[0][0], u1 = pts[pts.length - 1][0], L = u1 - u0;
          const vAt = u => {
            for (let q = 0; q < pts.length - 1; q++) if (u <= pts[q + 1][0]) { const f = (u - pts[q][0]) / ((pts[q + 1][0] - pts[q][0]) || 1); return pts[q][1] + (pts[q + 1][1] - pts[q][1]) * f; }
            return pts[pts.length - 1][1];
          };
          const at = u => mins.push([u, vAt(u)]);
          const spread = (a, b) => { const m = Math.ceil((b - a) / SPAN) - 1; for (let q = 1; q <= m; q++) at(a + q * (b - a) / (m + 1)); };
          const inS = Math.min(L / 2, tw * 0.6);
          if (holdS && holdE) { if (L > SPAN) spread(u0, u1); }
          else if (holdS) { if (L > CANT) { at(u1 - inS); spread(u0, u1 - inS); } }
          else if (holdE) { if (L > CANT) { at(u0 + inS); spread(u0 + inS, u1); } }
          else if (L > SPIKE) { at(u0 + inS); if (L > tw * 1.5) at(u1 - inS); spread(u0 + inS, u1 - inS); }
        }
        for (let i = 0; i < n; i++) {
          const a = c[i], prev = c[(i - 1 + n) % n];
          if (!(prev[1] > a[1] + 0.02)) continue; // start of a low run
          let j = i, k = 0;
          while (k < n && Math.abs(c[(j + 1) % n][1] - a[1]) <= 0.02) { j = (j + 1) % n; k++; }
          const b = c[j], next = c[(j + 1) % n];
          if (!(next[1] > a[1] + 0.02)) continue;
          const dir = i === j ? next[0] - prev[0] : b[0] - a[0];
          if (dir <= 0) continue; // moving right with solid on the left = solid above
          // a sharp downward point of wall (between heart lobes, petals, snowflake arms) grows out from its
          // steep sides and prints fine; only flat-ish bottoms need a post
          // (a tip or dip only a few mm wide just droops a little; a flatter, wider start needs the post)
          if (!tips && Math.abs(b[0] - a[0]) <= SPIKE) continue;
          mins.push([(a[0] + b[0]) / 2, a[1]]);
        }
      }
      if (tips) mins.push(...layerGaps(solid, H, SPAN, tw));
      for (let q = mins.length - 1; q >= 0; q--) if (mins[q][1] < 0.3 || mins[q][0] < 0 || mins[q][0] >= P) mins.splice(q, 1);
      if (!mins.length) return holes;
      const BW = 20, bins = new Map();
      const wideBin = u => {
        const kk = Math.floor(u / BW);
        if (!bins.has(kk)) bins.set(kk, wideAll.intersect(CS.square([BW + 2, H + 4]).translate([kk * BW - 1, -2])));
        return bins.get(kk);
      };
      const ties = [];
      for (const [u, v] of mins) {
        if (ties.some(t => Math.abs(t[0] - u) < tw && Math.abs(t[1] - v) < 1)) continue;
        const probe = CS.square([0.3, H + 2]).translate([u - 0.15, -1]);
        // the cut-out directly below: it reaches up to (about) this point
        const below = wideBin(u).intersect(probe).decompose().map(s => s.bounds())
          .filter(bb => bb.min[1] <= v + 0.05 && bb.max[1] >= v - 0.4)
          .sort((p, q) => Math.abs(p.max[1] - v) - Math.abs(q.max[1] - v));
        if (!below.length) continue;
        ties.push([u, v, below[0].min[1]]);
      }
      if (!ties.length) return holes;
      holes = holes.subtract(wrap(CS.union(ties.map(([u, v, lo]) => CS.square([tw, v - lo + 1.2]).translate([u - tw / 2, lo - 0.6])))));
    }
    return holes;
  }

  // Islands are solid bits not connected to the bottom of the sleeve. Printed upright they would start
  // in mid-air, so we add thin bridges ("stencil ties") down to solid material, or drop them.
  function bridgeIslands(holes, P, H, tw, wrap, warnings) {
    const band = CS.square([P, H]);
    const find = hl => {
      const solid = CS.square([3 * P, H]).translate([-P, 0]).subtract(wrap(hl));
      const isl = solid.decompose().filter(c => {
        const b = c.bounds(), cu = (b.min[0] + b.max[0]) / 2;
        return b.min[1] > 0.05 && cu >= 0 && cu < P;
      });
      // crumbs (where pattern shapes overlap) would only fall out: open them up
      const crumbs = isl.filter(c => c.area() < 12);
      return { big: isl.filter(c => c.area() >= 12), crumbs };
    };
    for (let pass = 0; pass < 3; pass++) {
      const { big: islands, crumbs } = find(holes);
      if (crumbs.length) holes = holes.add(wrap(CS.union(crumbs)).intersect(band));
      if (!islands.length) return holes;
      const wideAll = wrap(holes), ties = [];
      // vertical bins so each probe only clips a small piece of the pattern
      const BW = 20, bins = new Map();
      const wideBin = u => {
        const k = Math.floor(u / BW);
        if (!bins.has(k)) bins.set(k, wideAll.intersect(CS.square([BW + 2, H + 4]).translate([k * BW - 1, -2])));
        return bins.get(k);
      };
      for (const isl of islands) {
        const b = isl.bounds(), w = b.max[0] - b.min[0];
        const around = w > P * 1.2;
        // put the bridges at the island's lowest points first (the valleys of a ridge line, the bottom
        // of a ring…): one bridge then also holds up the spot that would start in mid-air
        const lows = [];
        for (const c of isl.toPolygons()) {
          const n = c.length;
          for (let i = 0; i < n; i++) {
            const a = c[i], p = c[(i - 1 + n) % n], q = c[(i + 1) % n];
            if (a[1] <= p[1] && a[1] < q[1] && a[1] < b.min[1] + (b.max[1] - b.min[1]) * 0.6) lows.push(a);
          }
        }
        lows.sort((p, q) => p[1] - q[1]);
        const GAP = 60, us = [];
        const near = (u, list) => list.some(x => Math.abs(x - u) < 12 || (around && Math.abs(Math.abs(x - u) - P) < 12));
        for (const [u] of lows) {
          const uu = around ? ((u % P) + P) % P : u;
          if (!near(uu, us)) us.push(uu);
        }
        // then fill any long stretch without a bridge
        const span = around ? [0, P] : [b.min[0], b.max[0]];
        const fill = () => {
          const s = [...us].sort((x, y) => x - y), gaps = [];
          if (!s.length) { gaps.push([span[0], span[1] + (around ? 0 : 0), true]); }
          else {
            for (let k = 0; k < s.length - 1; k++) gaps.push([s[k], s[k + 1]]);
            if (around) gaps.push([s[s.length - 1], s[0] + P]);
            else { gaps.push([span[0] - (s[0] - span[0]), s[0]]); gaps.push([s[s.length - 1], span[1] + (span[1] - s[s.length - 1])]); }
          }
          for (const [g0, g1, empty] of gaps) {
            const L = g1 - g0, m = empty ? Math.max(1, Math.round(L / GAP)) : Math.ceil(L / GAP) - 1;
            for (let k = 1; k <= m; k++) {
              const u = empty ? g0 + (k - 0.5) * L / m : g0 + k * L / (m + 1);
              us.push(around ? ((u % P) + P) % P : u);
            }
          }
        };
        fill();
        let made = 0;
        const tryU = u => {
          const probe = CS.square([0.3, H + 2]).translate([u - 0.15, -1]);
          const ic = isl.intersect(probe).decompose();
          if (!ic.length) return false;
          const a = Math.min(...ic.map(c => c.bounds().min[1]));
          const below = wideBin(u).intersect(probe).decompose().map(c => c.bounds()).filter(bb => Math.abs(bb.max[1] - a) < 0.35);
          if (!below.length) return false;
          const lo = below[0].min[1];
          ties.push(CS.square([tw, a - lo + 1.2]).translate([u - tw / 2, lo - 0.6]));
          return true;
        };
        for (const u of us) {
          if (tryU(u)) { made++; continue; }
          for (const d of [2, -2, 4, -4, 7, -7]) if (tryU(u + d)) { made++; break; }
        }
      }
      if (!ties.length) break;
      holes = holes.subtract(wrap(CS.union(ties)));
    }
    const { big: left, crumbs } = find(holes);
    if (left.length || crumbs.length) holes = holes.add(wrap(CS.union([...left, ...crumbs])).intersect(band));
    if (left.length) warnFix(warnings, `${left.length} loose piece${left.length > 1 ? 's' : ''} of the pattern could not be bridged, so ${left.length > 1 ? 'they are' : 'it is'} left open.`, warnings.seedFix);
    return holes;
  }

  return { build };
}
