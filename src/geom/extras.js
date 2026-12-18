// Three products with their own geometry: the secret message lamp, the ceiling name projector and the
// bottle watering cap. Pieces are modelled where they sit in use; R turns each one to how it prints.
import { warnFix } from './build.js';

const cs90 = a => { const r = a * Math.PI / 180; return [Math.cos(r), Math.sin(r)]; };
const Rx = a => { const [c, s] = cs90(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };

export function createExtras(ctx) {
  const { CS, MF, txt, txtCap, roundRect, fillHoles, onLayer, I4, EMPTY, isEmpty, bnd, motifCS, cloudShape, rainHoles } = ctx;
  const ToXZ = m => m.transform(Rx(90)); // (u, v, w) -> (x = u, y = -w, z = v): a flat piece stood up, facing -y

  // a shape of the given width and height, centred, for the lamp's face
  function outline(shape, W, H, corner) {
    let c;
    if (shape === 'circle') c = CS.circle(1, 160).scale([W / 2, H / 2]);
    else if (shape === 'heart') { c = motifCS('heart'); const b = bnd(c); c = c.translate([-b.cx, -b.cy]).scale([W / b.w, H / b.h]); }
    else if (shape === 'cloud') { c = cloudShape(W, 'classic'); const b = bnd(c); c = c.translate([0, -b.cy]).scale([1, H / b.h]); }
    else if (shape === 'arch') { const cap = Math.min(W / 2, H * 0.45); c = CS.union([roundRect(W, H - cap, Math.min(corner, W / 4)).translate([0, -cap / 2]), CS.circle(1, 160).scale([W / 2, cap]).translate([0, H / 2 - cap - 0.01])]); }
    else c = roundRect(W, H, corner);
    // it stands on its bottom edge: round shapes get a flat cut there
    const b = bnd(c);
    if (shape === 'circle' || shape === 'heart') c = c.intersect(CS.square([b.w + 2, b.h]).translate([b.min[0] - 1, b.min[1] + b.h * (shape === 'heart' ? 0.1 : 0.06)]));
    const b2 = bnd(c);
    return c.translate([-b2.cx, -b2.min[1]]); // sitting on y = 0
  }
  // the words (and an optional icon above them), centred on x = 0
  function wordsCS(o, H) {
    const a = txtCap(o.font, o.line1 || '', H, o.spacing || 0, o.bold || 0);
    const b = txtCap(o.font2 || o.font, o.line2 || '', H * (o.line2Ratio || 0.5), 0, o.bold || 0);
    let all = a;
    if (!isEmpty(b)) {
      if (isEmpty(all)) all = b;
      else { const ab = bnd(all), bb = bnd(b); all = all.add(b.translate([ab.cx - bb.cx, ab.min[1] - H * 0.35 - bb.max[1]])); }
    }
    if (o.icon && o.icon !== 'none') {
      let m = motifCS(o.icon);
      if (!isEmpty(m)) {
        const mb0 = bnd(m); m = m.translate([-mb0.cx, -mb0.cy]).scale(H * 1.4 * (o.iconSize || 1) / Math.max(mb0.w, mb0.h));
        const mb = bnd(m);
        if (isEmpty(all)) all = m;
        else { const ab = bnd(all); all = all.add(m.translate([ab.cx, ab.max[1] + H * 0.4 - mb.min[1]])); }
      }
    }
    if (isEmpty(all)) return all;
    const ab = bnd(all);
    return all.translate([-ab.cx, -ab.cy]);
  }

  // ---------------------------------------------------------------- secret message lamp
  // A thin face on a hollow tray with a light inside. The words are cut into the back of the face, so the
  // front is plain in daylight and the words glow when the light is on. The face prints front-down on the
  // bed (the smoothest side), the tray back-down; small pegs on the tray line the face up before gluing.
  function secret(S, W) {
    const Wd = Math.max(60, S.w || 150), Ht = Math.max(50, S.h || 110), wall = Math.max(1.6, S.wall || 2.4);
    const faceT = Math.max(1.2, onLayer(S.faceT || 2.4)), show = Math.min(faceT - 0.6, Math.max(0.4, onLayer(S.show || 0.6)));
    const depth = Math.max(20, S.depth || 40), floor = 2;
    const face2D = outline(S.shape || 'rect', Wd, Ht, S.corner ?? 10), fb = bnd(face2D);
    const room = face2D.offset(-(wall + Math.max(2, S.border ?? 8)), 'Round'), rb = bnd(room);
    let words = wordsCS(S, Math.max(4, S.textH || 18));
    if (isEmpty(words)) warnFix(W, 'Type a message.', null);
    else {
      const wb = bnd(words), k = Math.min(1, rb.w / wb.w, rb.h / wb.h);
      if (k < 0.98) { words = words.scale(k); warnFix(W, 'The message was made smaller to fit inside the frame.', { label: 'Make the lamp bigger', set: { 'secret.w': Math.ceil(Wd / k / 5) * 5, 'secret.h': Math.ceil(Ht / k / 5) * 5 } }); }
      words = words.translate([rb.cx, rb.cy + (S.textY || 0)]).intersect(room);
    }
    // pegs on the wall top: at the far left, right and top of the wall's middle line
    const mid = face2D.offset(-wall / 2, 'Round');
    const pts = [];
    for (const poly of mid.toPolygons()) for (const v of poly) pts.push(v);
    const pick = f => pts.reduce((a, b) => (f(b) > f(a) ? b : a));
    const pegAt = pts.length ? [pick(v => -v[0] - Math.abs(v[1] - fb.cy) * 0.3), pick(v => v[0] - Math.abs(v[1] - fb.cy) * 0.3), pick(v => v[1] - Math.abs(v[0]) * 0.3)] : [];
    const pegR = Math.min(0.9, wall * 0.38), pegH = Math.max(0.8, faceT - 1);
    // the face, modelled flat with its front on top (local z = faceT): words are pockets from the back
    let face = face2D.extrude(faceT);
    if (!isEmpty(words)) face = face.subtract(words.extrude(faceT - show).translate([0, 0, -0.01]));
    if (pegAt.length) face = face.subtract(MF.union(pegAt.map(p => MF.cylinder(pegH + 0.25, pegR + 0.2, pegR + 0.2, 20).translate([p[0], p[1], -0.01]))));
    // the tray behind it: back (floor) at local z = -depth, walls up to z = 0, pegs above
    const inner = face2D.offset(-wall, 'Round');
    let tray = face2D.extrude(depth).subtract(inner.extrude(depth).translate([0, 0, floor])).translate([0, 0, -depth]);
    if (pegAt.length) tray = tray.add(MF.union(pegAt.map(p => MF.cylinder(pegH, pegR, pegR, 20).translate([p[0], p[1], 0]))));
    const back = S.back || 'cable';
    if (back === 'cable') { const r = Math.max(2, (S.holeD || 8) / 2); tray = tray.subtract(CS.circle(r, 32).translate([0, Math.max(r + wall + 3, 12)]).extrude(floor + 2).translate([0, 0, -depth - 1])); }
    else if (back === 'puck') {
      const r = Math.max(15, (S.puckD || 70) / 2 + 0.3), ib = bnd(inner);
      if (2 * r > Math.min(ib.w, ib.h) - 4) warnFix(W, 'The puck light is wider than the inside of the lamp.', { label: 'Make the lamp bigger', set: { 'secret.w': Math.ceil((2 * r + 30) / 5) * 5, 'secret.h': Math.ceil(Math.max(Ht, 2 * r + 30) / 5) * 5 } });
      tray = tray.subtract(CS.circle(r, 96).translate([ib.cx, ib.cy]).intersect(inner).extrude(floor + 2).translate([0, 0, -depth - 1]));
    } else if (back === 'open') tray = tray.subtract(face2D.offset(-(wall + 6), 'Round').extrude(floor + 2).translate([0, 0, -depth - 1]));
    const faceCol = (S.color || '#ffffff').toLowerCase(), trayCol = (S.trayColor || S.color || '#ffffff').toLowerCase();
    return [
      // face: front faces -y; prints front-down
      { id: 'secret-face', label: 'Face', parts: [{ label: 'Face', color: faceCol, solid: ToXZ(face) }], R: Rx(90), explode: [0, -40, 0], noMark: true }, // anything cut into the face would glow
      // tray: back at +y; prints back-down
      { id: 'secret-tray', label: 'Tray', parts: [{ label: 'Tray', color: trayCol, solid: ToXZ(tray) }], R: Rx(-90), explode: [0, 0, 0] },
    ];
  }

  // ---------------------------------------------------------------- ceiling name projector
  // A tube that stands over a phone's torch. Its top is a disc with the name cut through it, back to front,
  // so the shadow on the ceiling reads the right way round. Islands (the middle of an O) hang on thin
  // bridges. Optional diamond holes in the wall throw stars on the walls. Prints top-down: no supports.
  function stencil(disc, holes) {
    let h = holes;
    for (let pass = 0; pass < 3; pass++) {
      const solid = disc.subtract(h), parts = solid.decompose();
      if (parts.length < 2) break;
      parts.sort((a, b) => b.area() - a.area());
      const top = bnd(disc).max[1];
      const bars = parts.slice(1).map(p => { const b = bnd(p); return CS.square([1.2, top - b.cy + 1]).translate([b.cx - 0.6, b.cy]); });
      h = h.subtract(CS.union(bars));
    }
    return h;
  }
  function projector(Pj, W) {
    const D = Math.max(40, Pj.dia || 70), Hh = Math.max(30, Pj.height || 80), wall = Math.max(1.6, Pj.wall || 2), T = Math.max(1.2, onLayer(Pj.topT || 1.6));
    const R = D / 2, room = CS.circle(R - wall - 2.5, 128);
    let pat = wordsCS({ font: Pj.font, font2: Pj.font2, line1: Pj.line1, line2: Pj.line2, line2Ratio: Pj.line2Ratio || 0.45, spacing: Pj.spacing || 0, bold: Pj.bold || 0, icon: Pj.icon, iconSize: Pj.iconSize }, 10);
    if (isEmpty(pat)) { warnFix(W, 'Type a name.', null); pat = EMPTY(); }
    else {
      const pb = bnd(pat), rr = R - wall - 3, k = Math.min(2 * rr * 0.92 / pb.w, 2 * rr * 0.7 / pb.h, (2 * rr) / Math.hypot(pb.w, pb.h) * 1.05) * (Pj.textScale || 1);
      pat = pat.scale([-k, k]).intersect(room); // back to front: it reads right on the ceiling
      if (bnd(pat).h < 6) warnFix(W, 'The name is very small on this disc, so its shadow will be blurry. A wider projector or a shorter name helps.', null);
    }
    // little stars round the name on the disc
    const extra = [];
    if ((Pj.stars | 0) > 0) {
      let sd = ((Pj.seed | 0) * 7919 + 17) % 2147483647 || 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const star = motifCS('star'), sb = bnd(star);
      const keep = pat.offset(2.4, 'Round');
      for (let t = 0; t < 400 && extra.length < (Pj.stars | 0); t++) {
        const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (R - wall - 5), s = 3 + rnd() * 2.5;
        const st = star.translate([-sb.cx, -sb.cy]).scale(s / Math.max(sb.w, sb.h)).rotate(rnd() * 72).translate([Math.cos(a) * r, Math.sin(a) * r]);
        if (!isEmpty(st.intersect(keep)) || extra.some(e => !isEmpty(e.offset(1.6).intersect(st)))) continue;
        extra.push(st);
      }
    }
    const disc = CS.circle(R, 160);
    let holes = CS.union([pat, ...extra].filter(c => !isEmpty(c))).intersect(room);
    holes = stencil(disc, holes);
    let top = disc.subtract(holes).extrude(T).translate([0, 0, Hh - T]);
    let tube = CS.circle(R, 160).subtract(CS.circle(R - wall, 160)).extrude(Hh - T);
    // diamond windows in the wall throw small lights round the room; diamonds have 45° tops, so they print
    if ((Pj.side | 0) > 0) {
      let sd = ((Pj.seed | 0) * 104729 + 7) % 2147483647 || 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const cuts = [], placed = [];
      const n = Pj.side | 0, s = Math.max(3, Pj.sideSize || 5);
      for (let t = 0; t < n * 40 && cuts.length < n; t++) {
        const a = rnd() * 360, z = 8 + s + rnd() * Math.max(1, Hh - T - 16 - 2 * s), sz = s * (0.6 + rnd() * 0.6);
        if (placed.some(p => Math.abs((p.a - a + 540) % 360 - 180) * Math.PI * R / 180 < (p.s + sz) * 0.75 + 3 && Math.abs(p.z - z) < (p.s + sz) * 0.75 + 3)) continue;
        placed.push({ a, z, s: sz });
        cuts.push(MF.cube([sz, wall * 4, sz], true).rotate([0, 45, 0]).translate([0, -R, 0]).rotate([0, 0, a]).translate([0, 0, z]));
      }
      if (cuts.length) tube = tube.subtract(MF.union(cuts));
    }
    const col = (Pj.color || '#2f3640').toLowerCase();
    return [{ id: 'projector', label: 'Projector', parts: [{ label: 'Projector', color: col, solid: MF.union([tube, top]) }], R: Rx(180), explode: [0, 0, 0] }];
  }

  // ---------------------------------------------------------------- bottle watering cap
  // A cap that screws onto an ordinary drinks bottle (PCO 1881 neck: 27.4 mm across the thread, 24.94 mm
  // under it, 2.7 mm pitch, one start, right-handed) and sprinkles through a rose of small holes.
  // Prints rose-down. The rose narrows to the cap at 45°, and the thread grooves are cut by sweeping the
  // bottle's thread (a twisted extrusion), so nothing needs supports.
  function threadCS(rTip, rGroove, pitch, hc, hr) {
    const n = 240, pts = [];
    for (let i = 0; i < n; i++) {
      const th = i / n * Math.PI * 2, u = (((-pitch * th / (2 * Math.PI)) % pitch) + pitch) % pitch, d = Math.min(u, pitch - u);
      const f = Math.max(0, Math.min(1, (hr - d) / (hr - hc)));
      const r = rTip + (rGroove - rTip) * f;
      pts.push([Math.cos(th) * r, Math.sin(th) * r]);
    }
    return CS.nonZero([pts]);
  }
  function sprinkler(Sp, W) {
    const T = 27.4, E = 24.94, pitch = 2.7, clr = Math.max(0, Sp.clr ?? 0.35);
    const rTip = E / 2 + clr, rGroove = T / 2 + clr, w = 2, Ro = rGroove + Math.max(1.6, Sp.capWall || 2);
    const F = Math.max(1.2, onLayer(Sp.faceT || 1.6)), Rin = 10.5, skirt = Math.max(8, Sp.skirt || 11.5);
    const Rr = Math.max(Ro, (Sp.rose || 44) / 2);
    const Zo = F + (Rr - Ro), Zi = F + (Rr - w - Rin), Ztop = Zi + skirt;
    const rev = pts => MF.revolve(CS.nonZero([pts]), 160);
    let body = rev([[0, 0], [Rr, 0], [Rr, F], [Ro, Zo], [Ro, Ztop], [0, Ztop]]);
    body = body.subtract(rev([[0, F], [Rr - w, F], [Rin, Zi + 0.01], [0, Zi + 0.01]]));
    const L = skirt + 1;
    body = body.subtract(threadCS(rTip, rGroove, pitch, 0.6, 1.0).extrude(L, Math.ceil(L / pitch * 48), 360 * L / pitch).translate([0, 0, Zi]));
    // grip ribs round the cap
    if (Sp.grip !== false) {
      const n = 24, ribs = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ribs.push(MF.cylinder(Ztop - Zo - 1, 0.8, 0.8, 12).translate([Math.cos(a) * Ro, Math.sin(a) * Ro, Zo + 1])); }
      body = body.add(MF.union(ribs));
    }
    // the rose's holes
    const area = CS.circle(Math.max(4, Rr - w - 1.6), 96);
    const d = Math.max(0.8, Sp.holeD || 1.2);
    const holes = rainHoles(Sp.holes || 'scatter', area, d, Math.max(3, Sp.holeN | 0 || 40), Sp.seed || 1, Sp.letter || 'A', Math.max(d * 2.3, 2.6));
    if (isEmpty(holes)) warnFix(W, 'No holes fit. Try smaller holes or a wider rose.', null);
    else body = body.subtract(holes.extrude(F + 0.2).translate([0, 0, -0.1]));
    const col = (Sp.color || '#4fa3e0').toLowerCase();
    return [{ id: 'sprinkler', label: 'Watering cap', parts: [{ label: 'Watering cap', color: col, solid: body }], R: I4, explode: [0, 0, 0] }];
  }

  return { secret, projector, sprinkler, fillHoles };
}
