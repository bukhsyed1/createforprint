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
    else if (shape === 'house') { const roof = Math.min(H * 0.32, W * 0.45); c = CS.union([roundRect(W, H - roof, Math.min(corner, W / 6)).translate([0, -roof / 2]), new CS([[[-W / 2 - 3, H / 2 - roof - 0.5], [W / 2 + 3, H / 2 - roof - 0.5], [0, H / 2]]])]); }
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

  // 5×7 pixel letters for the lit-windows style: each 1 is a window that lights up
  const PIX = {
    A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
    D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
    G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110',
    J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
    M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 10001 11001 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
    P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
    S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
    V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 10101 01010', X: '10001 10001 01010 00100 01010 10001 10001',
    Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
    0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00010 00100 01000 11111',
    3: '11111 00010 00100 00010 00001 10001 01110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
    6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
    9: '01110 10001 10001 01111 00001 00010 01100', '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00010 00100 00000 00100',
    '&': '01100 10010 10100 01000 10101 10010 01101', '-': '00000 00000 00000 11111 00000 00000 00000', '.': '00000 00000 00000 00000 00000 00000 00100',
    "'": '00100 00100 00000 00000 00000 00000 00000', '♥': '00000 01010 11111 11111 01110 00100 00000', '*': '00000 01010 11111 11111 01110 00100 00000',
    ' ': '00000 00000 00000 00000 00000 00000 00000',
  };
  // the pixels of one or two lines: [{ x, y }] in a grid that is cols wide and rows tall (y counts down)
  function pixelText(lines) {
    const ls = lines.map(t => [...String(t || '').toUpperCase()].filter(ch => PIX[ch]));
    const cols = Math.max(0, ...ls.map(l => l.length * 6 - 1)), rows = ls.length * 8 - 1, on = new Set();
    ls.forEach((l, li) => {
      const x0 = Math.floor((cols - (l.length * 6 - 1)) / 2);
      l.forEach((ch, ci) => PIX[ch].split(' ').forEach((r, ry) => [...r].forEach((b, rx) => { if (b === '1') on.add(`${x0 + ci * 6 + rx},${li * 8 + ry}`); })));
    });
    return { cols, rows, on };
  }
  function rnd(seed) { let sd = ((seed | 0) * 7919 + 17) % 2147483647 || 1; return () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; }
  // a polygon from points in either order (CrossSection wants them counter-clockwise)
  const poly = pts => { let a = 0; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; a += x0 * y1 - x1 * y0; } return new CS([a < 0 ? [...pts].reverse() : pts]); };

  // ---------------------------------------------------------------- secret message lamp
  // A thin face on a hollow tray with a light inside. What glows is cut into the back of the face, leaving a
  // thin skin in front, so it only shows when the light is on. Five styles:
  //   plain    - a plain white front, the words glow
  //   question - a question raised on the front in a second colour, the answer glows under it
  //   windows  - a building with a grid of window frames on the front; at night the lit windows spell a word
  //   glow     - a coloured layer inside the face: by day a soft tint, at night the words glow in that colour
  //   scene    - a raised night scene (hills, city or sea) and a moon outline by day; at night the moon,
  //              stars, windows and the message light up
  // A face with anything raised prints front-up (the pockets open onto the bed and are bridged over); a
  // plain or glow face prints front-down. Small pegs on the tray line the face up before gluing.
  function secret(S, W) {
    const style = S.style || 'question';
    const Wd = Math.max(60, S.w || 150), Ht = Math.max(50, S.h || 110), wall = Math.max(1.6, S.wall || 2.4);
    const skin = Math.max(0.4, onLayer(S.show || 0.6)), glowT = Math.max(0.2, onLayer(S.glowT || 0.4));
    const faceT = Math.max(1.2, onLayer(S.faceT || 2.4), style === 'glow' ? onLayer(skin + glowT + 1.4) : 0);
    const show = style === 'glow' ? skin + glowT : Math.min(faceT - 0.6, skin); // what is left in front of a pocket
    const depth = Math.max(20, S.depth || 40), floor = 2;
    const face2D = outline(S.shape || 'rect', Wd, Ht, S.corner ?? 10), fb = bnd(face2D);
    const room = face2D.offset(-(wall + Math.max(2, S.border ?? 8)), 'Round'), rb = bnd(room);
    const glows = [], raised = []; // pockets from the back, and shapes raised on the front
    const bigger = k => ({ label: 'Make the lamp bigger', set: { 'secret.w': Math.ceil(Wd / k / 5) * 5, 'secret.h': Math.ceil(Ht / k / 5) * 5 } });

    if (style === 'windows') {
      const { cols, rows, on } = pixelText([S.win1, S.win2].filter(t => String(t || '').trim()));
      if (!on.size) warnFix(W, 'Type a word for the windows to spell.', null);
      else {
        const m = Math.max(0, Math.round(S.winMargin ?? 1)), C = cols + 2 * m, R = rows + 2 * m;
        let cell = Math.min(rb.w / C, rb.h / R);
        const at = (i, j, c, s) => roundRect(s, s * (S.winTall || 1.25), Math.min(s * 0.12, 0.8)).translate([rb.cx + (i - (C - 1) / 2) * c, rb.cy + ((R - 1) / 2 - j) * c * (S.winTall || 1.25) * 0.8 + (S.textY || 0)]);
        // the grid is stretched upright a little; shrink it until every window fits inside the face
        let wins = [];
        for (let t = 0; t < 14; t++) {
          const vs = Math.min(1, rb.h / (R * cell * (S.winTall || 1.25) * 0.8));
          const c = cell * vs, s = c * (S.winFill || 0.62);
          wins = [];
          let ok = true;
          for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
            const lit = on.has(`${i - m},${j - m}`), w = at(i, j, c, s);
            if (!isEmpty(w.subtract(room))) { if (lit) ok = false; continue; }
            wins.push({ w, lit });
          }
          if (ok) { cell = c; break; }
          cell *= 0.93;
        }
        if (cell * (S.winFill || 0.62) < 3) warnFix(W, 'The windows are very small: a shorter word or a bigger lamp makes them clearer.', bigger(cell * (S.winFill || 0.62) / 3.5));
        // the building front: a coloured wall round all the windows (white by day, every one the same)
        const fw = Math.max(1, S.frame ?? 3), all = CS.union(wins.map(x => x.w)), ab = bnd(all);
        raised.push(CS.square([ab.w + 2 * fw, ab.h + 2 * fw]).translate([ab.min[0] - fw, ab.min[1] - fw]).intersect(room).subtract(all));
        glows.push(CS.union(wins.filter(x => x.lit).map(x => x.w)));
        if (S.door !== false && S.shape === 'house') { // a front door, raised, under the grid
          const lowest = Math.min(...wins.map(x => bnd(x.w).min[1]));
          const dh = Math.min(lowest - fb.min[1] - wall - 2, Ht * 0.18), dw = dh * 0.55;
          if (dh > 8) raised.push(roundRect(dw, dh, dw * 0.45).translate([rb.cx, fb.min[1] + wall + 1 + dh / 2]).subtract(roundRect(dw - 2.4, dh - 2.4, dw * 0.4).translate([rb.cx, fb.min[1] + wall + 1 + dh / 2])));
        }
      }
    } else if (style === 'scene') {
      const r = rnd(S.seed), clip = face2D.offset(-1.5, 'Round'), H = fb.h, X0 = fb.min[0], X1 = fb.max[0], y0 = fb.min[1];
      const kind = S.scene || 'hills', cut = [], lit = [];
      let sil;
      if (kind === 'city') {
        const parts = [];
        for (let x = X0 - 2; x < X1;) {
          const bw = Wd * (0.07 + r() * 0.08), bh = H * (0.14 + r() * 0.24);
          parts.push(CS.square([bw + 0.4, bh + 2]).translate([x, y0 - 2]));
          if (r() < 0.25) parts.push(CS.square([Math.max(1.2, bw * 0.08), H * 0.06]).translate([x + bw * 0.45, y0 + bh - 0.5])); // an aerial
          const s = Math.min(3.2, bw * 0.2), gx = s * 1.9, gy = s * 2.1, nx = Math.floor((bw - s) / gx), ny = Math.floor((bh - wall - 6) / gy);
          for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
            const w = CS.square([s, s * 1.2]).translate([x + (bw - (nx - 1) * gx - s) / 2 + i * gx, y0 + wall + 5 + j * gy]);
            cut.push(w); if (r() < (S.litShare ?? 0.45)) lit.push(w);
          }
          x += bw;
        }
        sil = CS.union(parts);
      } else if (kind === 'sea') {
        const pts = [], A = H * 0.022, lam = Wd / 4.5, base = y0 + H * 0.17;
        for (let x = X0 - 2; x <= X1 + 2; x += 1) pts.push([x, base + A * Math.sin((x - X0) * 2 * Math.PI / lam)]);
        pts.push([X1 + 2, y0 - 2], [X0 - 2, y0 - 2]);
        const bx = fb.cx + Wd * 0.18, by = base, hw = H * 0.17, hh = H * 0.07;
        const hull = poly([[bx - hw, by + hh], [bx + hw, by + hh], [bx + hw * 0.72, by - hh * 0.4], [bx - hw * 0.72, by - hh * 0.4]]);
        const mast = CS.square([1.6, H * 0.26]).translate([bx - 0.8, by + hh - 0.5]);
        const sail = poly([[bx + 1.4, by + hh + 2], [bx + hw * 0.85, by + hh + 2], [bx + 1.4, by + hh + H * 0.23]]);
        const jib = poly([[bx - 1.4, by + hh + 2], [bx - hw * 0.6, by + hh + 2], [bx - 1.4, by + hh + H * 0.17]]);
        sil = CS.union([poly(pts), hull, mast, sail, jib]);
        for (let i = 0; i < 3; i++) { const p = CS.circle(Math.max(1.4, hh * 0.18), 24).translate([bx - hw * 0.4 + i * hw * 0.4, by + hh * 0.35]); cut.push(p); lit.push(p); }
      } else { // hills with a little house
        const c1 = CS.circle(Wd * 0.55, 160).translate([fb.cx - Wd * 0.22, y0 + H * 0.3 - Wd * 0.55]);
        const c2 = CS.circle(Wd * 0.45, 160).translate([fb.cx + Wd * 0.28, y0 + H * 0.2 - Wd * 0.45]);
        const hx = fb.cx + Wd * 0.26, hy = y0 + H * 0.2 - 1.5, bw = H * 0.13, bh = H * 0.1;
        const house = CS.union([CS.square([bw, bh]).translate([hx - bw / 2, hy]), poly([[hx - bw * 0.66, hy + bh - 0.2], [hx + bw * 0.66, hy + bh - 0.2], [hx, hy + bh + H * 0.065]]), CS.square([bw * 0.16, H * 0.05]).translate([hx + bw * 0.2, hy + bh])]);
        const tree = x => CS.union([CS.square([1.6, H * 0.05]).translate([x - 0.8, y0 + H * 0.27 - 1]), poly([[x - H * 0.04, y0 + H * 0.27 + H * 0.03], [x + H * 0.04, y0 + H * 0.27 + H * 0.03], [x, y0 + H * 0.27 + H * 0.13]])]);
        sil = CS.union([c1, c2, house, tree(fb.cx - Wd * 0.3), tree(fb.cx - Wd * 0.22)]);
        const win = CS.square([bw * 0.3, bw * 0.3]).translate([hx - bw * 0.32, hy + bh * 0.4]), win2 = CS.square([bw * 0.3, bw * 0.3]).translate([hx + bw * 0.04, hy + bh * 0.4]);
        cut.push(win, win2); lit.push(win, win2);
      }
      sil = sil.intersect(clip);
      raised.push(cut.length ? sil.subtract(CS.union(cut)) : sil);
      if (lit.length) glows.push(CS.union(lit).intersect(sil));
      // the sky: everything above the scene, inside the frame
      const top = bnd(sil).max[1], sky = room.intersect(CS.square([Wd + 10, rb.max[1] - top - 4]).translate([X0 - 5, top + 4])), sb = bnd(sky);
      let moon = null;
      if (S.moon !== false && sb.h > 20) {
        let mm = motifCS('moon'); const mb = bnd(mm), ms = Math.min(sb.h * 0.42, Wd * 0.17);
        mm = mm.translate([-mb.cx, -mb.cy]).scale(ms / Math.max(mb.w, mb.h)).translate([sb.min[0] + ms * 0.62, sb.max[1] - ms * 0.62]);
        moon = mm; raised.push(mm.subtract(mm.offset(-1.2, 'Round'))); glows.push(mm.offset(-1.2, 'Round'));
      }
      let words = wordsCS(S, Math.max(4, S.textH || 18));
      if (!isEmpty(words) && sb.h > 10) {
        const mw = moon ? bnd(moon).w + 6 : 0, bw2 = sb.w - 2 * mw, wb = bnd(words), k = Math.min(1, bw2 / wb.w, sb.h * 0.6 / wb.h);
        if (k < 0.75) warnFix(W, 'The message was made smaller to fit in the sky.', bigger(k));
        words = words.scale(k).translate([sb.cx, sb.cy - sb.h * 0.06 + (S.textY || 0)]).intersect(sky);
        glows.push(words);
      }
      // stars that only come out at night
      const keep = CS.union([sil.offset(3, 'Round'), ...(moon ? [moon.offset(3, 'Round')] : []), ...(isEmpty(words) ? [] : [words.offset(3, 'Round')])]);
      const star = motifCS('star'), stb = bnd(star), stars = [];
      for (let t = 0; t < 600 && stars.length < (S.stars ?? 12); t++) {
        const s = 3 + r() * 3.5, st = star.translate([-stb.cx, -stb.cy]).scale(s / Math.max(stb.w, stb.h)).rotate(r() * 72).translate([sb.min[0] + r() * sb.w, sb.min[1] + r() * sb.h]);
        if (!isEmpty(st.subtract(sky)) || !isEmpty(st.intersect(keep)) || stars.some(e => !isEmpty(e.offset(4).intersect(st)))) continue;
        stars.push(st);
      }
      if (stars.length) glows.push(CS.union(stars));
    } else { // plain, question and glow: words (and a question) in the frame
      let words = wordsCS(S, Math.max(4, S.textH || 18));
      let ask = style === 'question' && (String(S.q1 || '').trim() || String(S.q2 || '').trim())
        ? wordsCS({ font: S.qFont || 'fredoka-700', line1: S.q1 || '', line2: S.q2 || '', line2Ratio: S.q2Ratio || 1, bold: S.qBold || 0, spacing: 0 }, Math.max(4, S.qH || 9))
        : EMPTY();
      const hasAsk = !isEmpty(ask);
      if (isEmpty(words)) warnFix(W, hasAsk ? 'Type the answer that glows.' : 'Type a message.', null);
      if (!isEmpty(words) || hasAsk) {
        const gap = hasAsk && !isEmpty(words) ? Math.max(4, S.qGap ?? 8) : 0;
        const ab = hasAsk ? bnd(ask) : { w: 0, h: 0 }, wb = isEmpty(words) ? { w: 0, h: 0 } : bnd(words);
        const th = ab.h + gap + wb.h, tw = Math.max(ab.w, wb.w);
        // the largest size, and a spot near the middle, where the whole block sits inside the frame (a heart or circle cuts its corners)
        let k = Math.min(1, rb.w / tw, rb.h / th), cy = rb.cy;
        const fits = (kk, y) => isEmpty(CS.square([tw * kk, th * kk]).translate([rb.cx - tw * kk / 2, y - th * kk / 2]).subtract(room));
        for (let t = 0; t < 30; t++) {
          const y = [0, -0.06, -0.12, 0.06, -0.18].map(d => rb.cy + d * rb.h).find(yy => fits(k, yy));
          if (y !== undefined) { cy = y; break; }
          k *= 0.95;
        }
        if (k < 0.85) warnFix(W, hasAsk ? 'The question and answer were made smaller to fit inside the frame.' : 'The message was made smaller to fit inside the frame.', bigger(k));
        const top = cy + (S.textY || 0) + th * k / 2;
        if (hasAsk) raised.push(ask.scale(k).translate([rb.cx, top - ab.h * k / 2]).intersect(room));
        if (!isEmpty(words)) glows.push(words.scale(k).translate([rb.cx, top - th * k + wb.h * k / 2]).intersect(room));
      }
    }

    // decorations in the space that is left: raised in colour by day, or hidden ones that only glow with the light on
    const dr = rnd((S.decoSeed | 0) + 101);
    const scatter = (id, n, size, avoid) => {
      if (!id || id === 'none' || !(n > 0)) return [];
      let m = motifCS(id); if (isEmpty(m)) return [];
      const mb = bnd(m); m = m.translate([-mb.cx, -mb.cy]);
      const out = [];
      for (let t = 0; t < 900 && out.length < n; t++) {
        const sz = size * (0.75 + dr() * 0.5);
        const q = m.scale(sz / Math.max(mb.w, mb.h)).rotate((dr() - 0.5) * 50).translate([rb.min[0] + dr() * rb.w, rb.min[1] + dr() * rb.h]);
        if (!isEmpty(q.subtract(room)) || (avoid && !isEmpty(q.intersect(avoid))) || out.some(e => !isEmpty(e.offset(3, 'Round').intersect(q)))) continue;
        out.push(q);
      }
      if (out.length < n) warnFix(W, `Only ${out.length} of the ${n} ${n === 1 ? 'decoration' : 'decorations'} fit in the free space.`, null);
      return out;
    };
    const taken = () => { const a = [...raised, ...glows].filter(x => !isEmpty(x)); return a.length ? CS.union(a).offset(3, 'Round') : null; };
    raised.push(...scatter(S.dayDeco, S.dayN | 0, S.daySize || 8, taken()));
    glows.push(...scatter(S.nightDeco, S.nightN | 0, S.nightSize || 7, taken()));

    // pegs on the wall top: at the far left, right and top of the wall's middle line
    const mid = face2D.offset(-wall / 2, 'Round');
    const pts = [];
    for (const p of mid.toPolygons()) for (const v of p) pts.push(v);
    const pick = f => pts.reduce((a, b) => (f(b) > f(a) ? b : a));
    const pegAt = pts.length ? [pick(v => -v[0] - Math.abs(v[1] - fb.cy) * 0.3), pick(v => v[0] - Math.abs(v[1] - fb.cy) * 0.3), pick(v => v[1] - Math.abs(v[0]) * 0.3)] : [];
    const pegR = Math.min(0.9, wall * 0.38), pegH = Math.max(0.6, Math.min(faceT - 1, faceT - show - 0.45));
    // the face, modelled flat with its front on top (local z = faceT): what glows is a pocket from the back
    let face = face2D.extrude(faceT);
    const glowCS = glows.length ? CS.union(glows.filter(g => !isEmpty(g))) : EMPTY();
    if (!isEmpty(glowCS)) face = face.subtract(glowCS.extrude(faceT - show + 0.01).translate([0, 0, -0.01]));
    if (pegAt.length) face = face.subtract(MF.union(pegAt.map(p => MF.cylinder(pegH + 0.25, pegR + 0.2, pegR + 0.2, 20).translate([p[0], p[1], -0.01]))));
    // the tray behind it: back (floor) at local z = -depth, walls up to z = 0, pegs above
    const inner = face2D.offset(-wall, 'Round');
    let tray = face2D.extrude(depth).subtract(inner.extrude(depth).translate([0, 0, floor])).translate([0, 0, -depth]);
    if (pegAt.length) tray = tray.add(MF.union(pegAt.map(p => MF.cylinder(pegH, pegR, pegR, 20).translate([p[0], p[1], 0]))));
    const stand = S.stand || 'none';
    const back = stand === 'lightbase' && S.back === 'puck' ? 'closed' : S.back || 'cable';
    // where the lamp stands: the flat of its bottom edge, from the front of the face to the back of the tray
    const span = bnd(face2D.intersect(CS.square([fb.w + 20, 0.6]).translate([fb.min[0] - 10, fb.min[1]])));
    const ib0 = bnd(inner);
    if (stand === 'lightbase') { // an opening in the bottom wall, over the light in the base
      const L = Math.max(10, Math.min((S.puckD || 70) - 4, span.w - 2 * wall - 6, ib0.w - 6));
      tray = tray.subtract(MF.cube([L, wall + 2, depth - floor + 0.01]).translate([span.cx - L / 2, fb.min[1] - 1, -depth + floor]));
    }
    if (back === 'cable') { const r = Math.max(2, (S.holeD || 8) / 2); tray = tray.subtract(CS.circle(r, 32).translate([fb.cx, Math.max(r + wall + 3, 12)]).extrude(floor + 2).translate([0, 0, -depth - 1])); }
    else if (back === 'puck') {
      // as low as it goes, so the light's weight keeps the lamp from tipping back
      const r = Math.max(15, (S.puckD || 70) / 2 + 0.3), ib = ib0;
      if (2 * r > Math.min(ib.w, ib.h) - 4) warnFix(W, 'The puck light is wider than the inside of the lamp.', { label: 'Put the light in a base', set: { 'secret.stand': 'lightbase' } });
      tray = tray.subtract(CS.circle(r, 96).translate([ib.cx, ib.min[1] + r + 2]).intersect(inner).extrude(floor + 2).translate([0, 0, -depth - 1]));
    } else if (back === 'open') tray = tray.subtract(face2D.offset(-(wall + 6), 'Round').extrude(floor + 2).translate([0, 0, -depth - 1]));

    const faceCol = (S.color || '#ffffff').toLowerCase(), trayCol = (S.trayColor || S.color || '#ffffff').toLowerCase();
    const facePc = { id: 'secret-face', label: 'Face', parts: [], R: Rx(90), explode: [0, -40, 0], noMark: true }; // anything cut into the face would glow
    const rais = raised.filter(x => !isEmpty(x));
    const qCol = (S.qColor || '#d9779a').toLowerCase(), raise = Math.max(0.4, onLayer(S.qRaise || 0.8));
    const extra = [];
    // fit-together: the raised design prints flat on its own and presses into shallow pockets in the front, so the
    // face can still print front-down. A glow face always does this: its colour layer is inside it.
    if (rais.length && (S.printMode === 'fit' || style === 'glow')) {
      const rU = CS.union(rais).intersect(face2D), tol = Math.max(0.05, S.pocketTol ?? 0.15), pd = Math.min(faceT - 0.8, Math.max(0.4, onLayer(S.pocket ?? 0.6)));
      face = face.subtract(rU.offset(tol / 2, 'Round').extrude(pd + 0.01).translate([0, 0, faceT - pd]));
      extra.push({ id: 'secret-front', label: { question: 'Question', windows: 'Building front', scene: 'Scene' }[style] ? `${{ question: 'Question', windows: 'Building front', scene: 'Scene' }[style]} (press in)` : 'Decorations (press in)',
        parts: [{ label: 'Front pieces', color: qCol, solid: ToXZ(rU.offset(-tol / 2, 'Round').extrude(pd + raise).translate([0, 0, faceT - pd])) }], R: Rx(-90), explode: [0, -75, 0], glued: true, noMark: true });
      rais.length = 0;
    }
    if (stand !== 'none') { // a foot, or a base with the puck light inside it, that the lamp's bottom edge sits in
      const tol = 0.5, rec = 3, fx0 = span.min[0], fx1 = span.max[0], fy0 = -faceT, fy1 = depth;
      const foot2D = CS.square([fx1 - fx0 + tol, fy1 - fy0 + tol]).translate([fx0 - tol / 2, fy0 - tol / 2]);
      const cx = (fx0 + fx1) / 2, cy = (fy0 + fy1) / 2;
      if (stand === 'foot') {
        const pw = fx1 - fx0 + 2 * (S.footM ?? 12), pdp = Math.max(fy1 - fy0 + 2 * (S.footM ?? 12), Ht * 0.4), bt = rec + 3;
        let ft = roundRect(pw, pdp, 8).translate([cx, cy]).extrude(bt).translate([0, 0, rec - bt]).subtract(foot2D.extrude(rec + 1));
        extra.push({ id: 'secret-stand', label: 'Stand', parts: [{ label: 'Stand', color: trayCol, solid: ft }], R: I4, explode: [0, 0, -30] });
      } else {
        // a hollow block that goes over the light. Printed upright: the light's round space narrows at a safe
        // angle up to the opening under the lamp, so nothing overhangs and no light leaks round the lamp
        const pD = Math.max(30, S.puckD || 70) + 1.2, pH = Math.max(10, S.puckH || 25);
        const L = Math.max(10, Math.min(pD - 6, span.w - 2 * wall - 6, ib0.w - 6));
        const hole = CS.circle(pD / 2, 96).translate([span.cx, cy]);
        const target = CS.square([L, Math.max(4, depth - floor - 1)]).translate([span.cx - L / 2, 0.5]).intersect(hole);
        const slices = [];
        let tz = 0;
        for (let i = 0; i < 80; i++) { const sh = hole.offset(-i * 0.8, 'Round'); if (isEmpty(sh) || isEmpty(sh.subtract(target))) break; slices.push(sh.add(target)); tz += 1; }
        const bh = pH + tz;
        const pw = Math.max(fx1 - fx0, pD) + 2 * (S.footM ?? 8), pdp = Math.max(fy1 - fy0, pD) + 2 * (S.footM ?? 8);
        let base = roundRect(pw, pdp, 8).translate([cx, cy]).extrude(bh + rec).translate([0, 0, -bh]);
        base = base.subtract(foot2D.extrude(rec + 1));
        base = base.subtract(hole.extrude(pH + 1).translate([0, 0, -bh - 1]));
        slices.forEach((sh, i) => { base = base.subtract(sh.extrude(1.02).translate([0, 0, -tz + i - 0.01])); });
        base = base.subtract(target.extrude(rec + 2).translate([0, 0, -1]));
        base = base.subtract(CS.square([26, 10]).translate([span.cx - 13, cy + pdp / 2 - 6]).extrude(9).translate([0, 0, -bh - 1])); // a notch at the back to slide the light out
        extra.push({ id: 'secret-stand', label: 'Light base', parts: [{ label: 'Light base', color: trayCol, solid: base }], R: I4, explode: [0, 0, -45] });
      }
    }
    if (style === 'glow') {
      // a coloured layer inside the face, just behind the front skin: printed front-down, the colour is a few layers in
      const gCol = (S.glowColor || '#ff8fb1').toLowerCase(), big = Math.max(fb.w, fb.h) * 2 + 20;
      const slab = (z0, z1) => MF.cube([big, big, z1 - z0]).translate([fb.cx - big / 2, fb.cy - big / 2, z0]);
      const zb = faceT - skin - glowT;
      facePc.parts.push({ label: 'Face', color: faceCol, solid: ToXZ(face.subtract(slab(zb, faceT - skin))) });
      facePc.parts.push({ label: 'Glow layer', color: gCol, solid: ToXZ(face.intersect(slab(zb, faceT - skin))) });
      if (S.printMode !== 'ams' && gCol !== faceCol) facePc.layers = [{ z: 0, color: faceCol }, { z: skin, color: gCol }, { z: skin + glowT, color: faceCol }];
    } else {
      facePc.parts.push({ label: 'Face', color: faceCol, solid: ToXZ(face) });
      if (rais.length) {
        facePc.parts.push({ label: style === 'question' ? 'Question' : style === 'windows' ? 'Window frames' : 'Scene', color: qCol, solid: ToXZ(CS.union(rais).intersect(face2D).extrude(raise + 0.01).translate([0, 0, faceT - 0.01])) });
        facePc.R = Rx(-90); // front-up
        if (S.printMode !== 'ams' && qCol !== faceCol) facePc.layers = [{ z: 0, color: faceCol }, { z: faceT, color: qCol }];
      }
    }
    return [
      facePc,
      // tray: back at +y; prints back-down
      { id: 'secret-tray', label: 'Tray', parts: [{ label: 'Tray', color: trayCol, solid: ToXZ(tray) }], R: Rx(-90), explode: [0, 0, 0] },
      ...extra,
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
