// Birth sign: a big letter with the baby's name across the bottom, a little animal, and cards with the
// date (a calendar page), the time (an alarm clock), the length (a ruler) and the weight (footprints).
// Built the way the layered plaque is: flat regions that each rise to their own level above the base.
//   level 1  the field inside the letter's rim
//   level 2  cards, clock face, stars, hearts, the name
//   level 3  the animal          level 4  its muzzle, belly, inner ears
//   level 5  ink: writing on the cards, clock hands, the name's outline, eyes and nose
// Three ways to print: one piece with colour swaps by height, one piece with an AMS, or fit-together
// pieces that press into pockets. The night light is a thin face on a hollow tray, with press-in pieces.
import { makeAnimal, ANIMALS } from './animals.js';
import { makeMotif } from './motifs.js';
import { warnFix } from './build.js';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// the words on the cards, from what was typed
export function birthTexts(G) {
  const v = x => String(x ?? '').trim();
  const us = G.units === 'us';
  const len = us ? (v(G.lenIn) ? `${v(G.lenIn)} in` : '') : (v(G.lenCm) ? `${v(G.lenCm)} cm` : '');
  const wt = us ? [v(G.lb) ? `${v(G.lb)} lb` : '', v(G.oz) ? `${v(G.oz)} oz` : ''].filter(Boolean).join(' ') : (v(G.weightG) ? `${v(G.weightG)} g` : '');
  const h = Math.max(0, Math.min(23, parseInt(G.hour, 10) || 0)), m = Math.max(0, Math.min(59, parseInt(G.minute, 10) || 0));
  const time = `${G.timeFmt === '12' ? (h % 12) || 12 : h}:${String(m).padStart(2, '0')}`;
  const mi = Math.max(1, Math.min(12, parseInt(G.month, 10) || 1)) - 1;
  return { len, wt, time, h, m, day: v(G.day), month: MONTHS[mi].toUpperCase(), year: v(G.year) };
}

export function createBirth(E) {
  const { CS, MF, txt, txtCap, roundRect, fillHoles, colourParts, onLayer, I4, EMPTY, isEmpty, bnd } = E;
  const F = 'fredoka-700';
  const U = a => { a = a.filter(c => c && !isEmpty(c)); return a.length ? CS.union(a) : EMPTY(); };
  const D2R = Math.PI / 180;
  // words centred on (x, y), capitals h tall, squeezed to at most w wide
  const label = (str, h, w, x, y) => {
    let t = txtCap(F, str, h); if (isEmpty(t)) return EMPTY();
    let b = bnd(t); if (w && b.w > w) { t = t.scale([w / b.w, 1]); b = bnd(t); }
    return t.translate([x - b.cx, y - b.cy]);
  };
  const ink = w => Math.max(1, w); // thin lines no thinner than about two lines of plastic

  // ---- the cards, centred on (0, 0). Each is { foot, regions: [{ cs, top }] }, regions seen from the front.
  const card = (paper, inkCs) => {
    const foot = U([paper, inkCs]);
    return { foot, regions: [{ cs: foot.subtract(inkCs), top: 2 }, { cs: inkCs.intersect(foot), top: 5 }].filter(r => !isEmpty(r.cs)) };
  };
  function calendar(s, T) {
    const w = 50 * s, h = 56 * s, body = roundRect(w, h, 5 * s), sh = 14 * s;
    const strip = body.intersect(CS.square([w + 2, sh]).translate([-w / 2 - 1, h / 2 - sh]));
    const month = label(T.month, 5 * s, w - 8 * s, 0, h / 2 - sh / 2);
    const rings = U([-1, 1].map(k => roundRect(4.6 * s, 10 * s, 2.2 * s).translate([k * 12 * s, h / 2])));
    const big = T.day ? label(T.day, 20 * s, w - 12 * s, 0, (T.year ? 2 : -3) * s - 4 * s) : EMPTY();
    const year = T.year ? label(T.year, 6.5 * s, w - 14 * s, 0, -h / 2 + 7.5 * s) : EMPTY();
    return card(body, U([strip.subtract(month.offset(0.25, 'Round')), rings, big, year]));
  }
  function clock(s, T, G) {
    const r = 21 * s, ri = r - 3 * s, face = CS.circle(r, 96);
    const parts = [face.subtract(CS.circle(ri, 96))];
    for (const k of [-1, 1]) { // bells, a knob on top, little feet
      const a = (90 + k * 42) * D2R;
      parts.push(CS.circle(7.5 * s, 48).translate([Math.cos(a) * (r + 1.2 * s), Math.sin(a) * (r + 1.2 * s)]).subtract(face));
      const f = (270 + k * 38) * D2R;
      parts.push(roundRect(3.4 * s, 7 * s, 1.4 * s).rotate(k * 38).translate([Math.cos(f) * (r + 2 * s), Math.sin(f) * (r + 2 * s)]).subtract(face));
    }
    parts.push(CS.circle(2.4 * s, 32).translate([0, r + 6.6 * s]), CS.square([ink(1.6 * s), 7.5 * s], true).translate([0, r + 2.6 * s]));
    for (let i = 0; i < 12; i++) { const big = i % 3 === 0, L = (big ? 4.2 : 2.8) * s; parts.push(CS.square([ink((big ? 1.5 : 1.1) * s), L + 0.5 * s], true).translate([0, ri - L / 2 + 0.25 * s]).rotate(i * 30)); } // ticks run into the rim: no loose specks
    const ah = 90 - 30 * ((T.h % 12) + T.m / 60), am = 90 - 6 * T.m;
    const hand = (a, L, wd) => roundRect(wd, L + 2.5 * s, wd / 2).translate([0, (L + 2.5 * s) / 2 - 2.5 * s]).rotate(a - 90);
    parts.push(hand(ah, ri * 0.5, ink(2.2 * s)), hand(am, ri * 0.78, ink(1.5 * s)), CS.circle(2.4 * s, 32));
    const down = a => { const d = ((a % 360) + 360) % 360; return Math.abs(d - 270) < 48; };
    const where = G.timeText || 'auto';
    if (where !== 'off') {
      const top = where === 'top' || (where === 'auto' && (down(ah) || down(am)));
      parts.push(label(T.time, 4.6 * s, ri * 1.1, 0, (top ? 1 : -1) * ri * 0.46));
    }
    return card(face, U(parts));
  }
  function ruler(s, T) {
    const w = 20 * s, h = 66 * s, body = roundRect(w, h, 3 * s), parts = [];
    for (let y = -h / 2 + 5 * s, i = 0; y <= h / 2 - 5 * s; y += 4 * s, i++) { const L = (i % 2 ? 4 : 7) * s; parts.push(CS.square([L, ink(1.0 * s)], true).translate([-w / 2 + L / 2, y])); }
    if (T.len) parts.push(label(T.len, 6.5 * s, h - 16 * s, 0, 0).rotate(90).translate([3.4 * s, 0]));
    return card(body, U(parts));
  }
  function footPrint(sz) {
    const sole = U([CS.circle(1, 48).scale([0.2, 0.3]).translate([0.02, 0.25]), CS.circle(1, 48).scale([0.15, 0.3]).translate([0, -0.12])]);
    const toes = U([[-0.11, 0.69, 0.1], [0.05, 0.72, 0.075], [0.16, 0.67, 0.064], [0.25, 0.59, 0.055], [0.3, 0.48, 0.048]].map(([x, y, r]) => CS.circle(r, 32).translate([x, y])));
    return U([sole, toes]).scale(sz / 1.25);
  }
  function feet(s, T) {
    const w = 46 * s, h = 50 * s, body = roundRect(w, h, 4 * s);
    const sz = 27 * s, fy = T.wt ? 5 * s : 0;
    const right = footPrint(sz).rotate(-8).translate([9 * s, fy + 1 * s]);
    const left = footPrint(sz).mirror([1, 0]).rotate(8).translate([-9 * s, fy - 1 * s]);
    return card(body, U([left, right, T.wt ? label(T.wt, 6.2 * s, w - 8 * s, 0, -h / 2 + 7 * s) : null]));
  }

  // filled raster of an outline, on a grid of res-mm cells (scanlines, even-odd so holes stay open)
  function raster(cs, g) {
    const out = new Uint8Array(g.nx * g.ny), polys = cs.toPolygons();
    for (let j = 0; j < g.ny; j++) {
      const y = g.y0 + (j + 0.5) * g.res, xs = [];
      for (const P of polys) for (let i = 0, k = P.length - 1; i < P.length; k = i++) {
        const a = P[i], b = P[k];
        if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      xs.sort((p, q) => p - q);
      for (let t = 0; t + 1 < xs.length; t += 2) {
        const i0 = Math.max(0, Math.ceil((xs[t] - g.x0) / g.res - 0.5)), i1 = Math.min(g.nx - 1, Math.floor((xs[t + 1] - g.x0) / g.res - 0.5));
        for (let i = i0; i <= i1; i++) out[j * g.nx + i] = 1;
      }
    }
    return out;
  }
  // where a w × h box fits in the free cells, closest to a wanted point; marks it (plus a margin) taken
  function makeRoom(free, g) {
    const blocked = new Uint8Array(free.length); for (let i = 0; i < free.length; i++) blocked[i] = free[i] ? 0 : 1;
    let sat;
    const build = () => {
      sat = new Int32Array((g.nx + 1) * (g.ny + 1));
      for (let j = 0; j < g.ny; j++) { let row = 0; for (let i = 0; i < g.nx; i++) { row += blocked[j * g.nx + i]; sat[(j + 1) * (g.nx + 1) + i + 1] = sat[j * (g.nx + 1) + i + 1] + row; } }
    };
    build();
    const sum = (i0, j0, i1, j1) => sat[j1 * (g.nx + 1) + i1] - sat[j0 * (g.nx + 1) + i1] - sat[j1 * (g.nx + 1) + i0] + sat[j0 * (g.nx + 1) + i0];
    const fits = (cx, cy, w, h) => {
      const i0 = Math.floor((cx - w / 2 - g.x0) / g.res), i1 = Math.ceil((cx + w / 2 - g.x0) / g.res);
      const j0 = Math.floor((cy - h / 2 - g.y0) / g.res), j1 = Math.ceil((cy + h / 2 - g.y0) / g.res);
      if (i0 < 0 || j0 < 0 || i1 > g.nx || j1 > g.ny) return false;
      return sum(i0, j0, i1, j1) === 0;
    };
    const take = (cx, cy, w, h) => {
      const i0 = Math.max(0, Math.floor((cx - w / 2 - g.x0) / g.res)), i1 = Math.min(g.nx, Math.ceil((cx + w / 2 - g.x0) / g.res));
      const j0 = Math.max(0, Math.floor((cy - h / 2 - g.y0) / g.res)), j1 = Math.min(g.ny, Math.ceil((cy + h / 2 - g.y0) / g.res));
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) blocked[j * g.nx + i] = 1;
      build();
    };
    const best = (w, h, ax, ay) => {
      let got = null, dq = Infinity;
      for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
        const cx = g.x0 + (i + 0.5) * g.res, cy = g.y0 + (j + 0.5) * g.res, d = (cx - ax) ** 2 + (cy - ay) ** 2;
        if (d < dq && fits(cx, cy, w, h)) { dq = d; got = [cx, cy]; }
      }
      return got;
    };
    const any = (w, h, rnd, tries) => {
      for (let t = 0; t < tries; t++) { const cx = g.x0 + rnd() * g.nx * g.res, cy = g.y0 + rnd() * g.ny * g.res; if (fits(cx, cy, w, h)) return [cx, cy]; }
      return null;
    };
    return { best, take, any };
  }

  // Where the animal sits: it should rest on the letter or the name (its feet on something), stay inside
  // the letter's box, and fill space the letter leaves empty (the notch of an M or W, the hole of an O,
  // the corner of an L), so the strokes stay free for the cards. Checked on a grid of cells.
  function seatAnimal(sil, letter, nameOut, lb) {
    const ab = bnd(sil), r = Math.max(1, lb.h / 200);
    const gx = { res: r, x0: lb.min[0] - ab.w, y0: lb.min[1] - ab.h, nx: Math.ceil((lb.w + 2 * ab.w) / r), ny: Math.ceil((lb.h + 2 * ab.h) / r) };
    const Lm = raster(letter, gx), Nm = isEmpty(nameOut) ? new Uint8Array(Lm.length) : raster(nameOut, gx);
    const ga = { res: r, x0: ab.min[0], y0: ab.min[1], nx: Math.ceil(ab.w / r), ny: Math.ceil(ab.h / r) };
    const Am = raster(sil, ga), cells = [], feet = [];
    for (let j = 0; j < ga.ny; j++) for (let i = 0; i < ga.nx; i++) if (Am[j * ga.nx + i]) cells.push(i, j);
    for (let i = 0; i < ga.nx; i++) for (let j = 0; j < ga.ny; j++) if (Am[j * ga.nx + i]) { feet.push(i, j); break; }
    const n = cells.length / 2, nf = feet.length / 2;
    const bi0 = Math.round((lb.min[0] - gx.x0) / r), bi1 = Math.round((lb.max[0] - gx.x0) / r), bj0 = Math.round((lb.min[1] - gx.y0) / r), bj1 = Math.round((lb.max[1] - gx.y0) / r);
    const yLow = isEmpty(nameOut) ? lb.min[1] : bnd(nameOut).cy;
    let best = [lb.cx, isEmpty(nameOut) ? lb.min[1] + lb.h * 0.08 : bnd(nameOut).max[1] - lb.h * 0.07], bs = -Infinity;
    for (let Y = yLow; Y <= lb.max[1] - ab.h * 0.6; Y += 2 * r) for (let X = lb.min[0] + ab.w * 0.3; X <= lb.max[0] - ab.w * 0.3; X += 2 * r) {
      const oi = Math.round((X + ab.min[0] - gx.x0) / r), oj = Math.round((Y + ab.min[1] - gx.y0) / r);
      let gap = 0, out = 0, onN = 0, solid = 0;
      for (let k = 0; k < cells.length; k += 2) {
        const I = oi + cells[k], J = oj + cells[k + 1];
        if (I < bi0 || I >= bi1 || J < bj0 || J >= bj1) { out++; continue; }
        const id = J * gx.nx + I;
        if (Lm[id]) solid++; else if (Nm[id]) { onN++; solid++; } else gap++;
      }
      if (solid < 0.3 * n) continue;
      let sup = 0;
      for (let k = 0; k < feet.length; k += 2) { const id = (oj + feet[k + 1] - 1) * gx.nx + oi + feet[k]; if (Lm[id] || Nm[id]) sup++; }
      if (sup < 0.5 * nf) continue;
      const sc = gap - 4 * out - 0.25 * onN - 0.15 * Math.abs(X - lb.cx) / r - 0.1 * (Y - yLow) / r;
      if (sc > bs) { bs = sc; best = [X, Y]; }
    }
    return best;
  }

  // a flat bottom to stand on: cut where the outline is first wide enough
  function flatBottom(cs) {
    const b = bnd(cs);
    for (let y = b.min[1]; y < b.cy; y += 1) {
      const sl = cs.intersect(CS.square([b.w + 20, 0.6]).translate([b.min[0] - 10, y]));
      if (!isEmpty(sl) && bnd(sl).w >= Math.min(b.w * 0.4, 80)) return y > b.min[1] + 0.3 ? cs.intersect(CS.square([b.w + 20, b.h + 20]).translate([b.min[0] - 10, y])) : cs;
    }
    return cs;
  }

  function birth(G, W, st) {
    const T = birthTexts(G), light = G.style === 'light';
    const w0 = W.length, f0 = W.fixes?.length || 0;
    // ---- the letter: bolder than the font, with rounded corners
    const ch = String(G.letter || '').trim().slice(0, 1) || 'M';
    const bf = Math.max(0, G.letterBold || 0), H0 = G.height / (1 + 2 * bf);
    let letter = txtCap(G.font, ch, H0);
    if (isEmpty(letter)) { warnFix(W, 'Type a letter for the sign.', null); return []; }
    if (bf > 0) letter = letter.offset(bf * H0, 'Round', 2, 64);
    if (G.stretch && G.stretch !== 1) letter = letter.scale([G.stretch, 1]);
    const cr = Math.max(0, G.corner || 0);
    if (cr > 0.2) letter = letter.offset(cr, 'Round').offset(-2 * cr, 'Round').offset(cr, 'Round', 2, 64);
    // narrow letters (I, J, l…) are widened so the cards fit side by side
    { const b = bnd(letter); if (G.autoWide !== false && b.w < b.h * 0.72) letter = letter.scale([b.h * 0.72 / b.w, 1]); }
    { const b = bnd(letter); letter = letter.scale(G.height / b.h); } // exactly as tall as asked, a J's tail included
    let lb = bnd(letter); letter = letter.translate([-lb.cx, -lb.min[1]]); lb = bnd(letter);
    const Hh = lb.h, s = Hh / 240 * (G.cardSize || 1), gap = Math.max(1, G.gap ?? 3);
    const rim = Math.max(2, G.rim ?? 9);
    const field = letter.offset(-rim, 'Round');

    // ---- the name across the bottom, with an outline round it
    let name = EMPTY(), nameOut = EMPTY();
    if (String(G.name || '').trim()) {
      name = txt(G.nameFont || 'pacifico', String(G.name).trim(), 100, G.nameSpacing || 0);
      const nb = bnd(name), k = Math.min(lb.w * 0.94 / nb.w, Hh * 0.34 / nb.h) * (G.nameScale || 1);
      name = name.scale(k);
      if (G.nameBold > 0) name = name.offset(G.nameBold, 'Round');
      const ow = Math.max(1.2, G.outlineW ?? 3.5), b = bnd(name);
      // the outline's bottom sits just above the bottom of the letter
      name = name.translate([lb.cx + (G.nameX || 0) - b.cx, Hh * 0.03 + ow + (G.nameY || 0) - b.min[1]]);
      nameOut = fillHoles(name.offset(ow, 'Round'));
      if (b.h < Hh * 0.13) warnFix(W, 'A long name comes out small. Make the letter wider, or the name a little bigger and let it run past the letter.', { label: 'Wider letter', set: { 'birth.stretch': Math.min(1.6, Math.round(((G.stretch || 1) * 1.2) * 20) / 20) } });
    }
    // ---- the animal, sitting on the name
    let animal = [];
    if (G.animal && G.animal !== 'none' && ANIMALS[G.animal]) {
      const A = Hh * 0.38 * (G.animalSize || 1);
      const parts = makeAnimal(CS, G.animal).map(r => ({ role: r.role, cs: r.cs.scale(A) })); // feet on y = 0, centred on x = 0
      const [X, Y] = seatAnimal(U(parts.map(p => p.cs)), letter, nameOut, lb);
      animal = parts.map(r => ({ role: r.role, cs: r.cs.translate([X + (G.animalX || 0), Y + (G.animalY || 0)]) }));
    }
    const animalAll = U(animal.map(r => r.cs));

    // ---- the cards: each where it fits best, near its usual spot (date top left, time top right…)
    const res = Math.max(1, Hh / 260);
    const g = { res, x0: lb.min[0], y0: lb.min[1], nx: Math.ceil(lb.w / res), ny: Math.ceil(lb.h / res) };
    const freeCS = field.offset(-gap * 0.5, 'Round').subtract(U([nameOut, animalAll]).offset(gap, 'Round'));
    const room = makeRoom(raster(freeCS, g), g);
    const flip = G.swapSides ? -1 : 1, AX = f => lb.cx + flip * (f - 0.5) * lb.w, AY = f => lb.min[1] + f * lb.h;
    const wants = [
      { key: 'date', label: 'Calendar', word: 'calendar', make: k => calendar(s * k, T), on: !!(T.day || T.year), at: [AX(0.2), AY(0.82)] },
      { key: 'time', label: 'Clock', word: 'clock', make: k => clock(s * k, T, G), on: true, at: [AX(0.8), AY(0.82)] },
      { key: 'len', label: 'Ruler', word: 'ruler', make: k => ruler(s * k, T), on: !!T.len, at: [AX(0.18), AY(0.5)] },
      { key: 'wt', label: 'Footprints', word: 'footprint card', make: k => feet(s * k, T), on: true, at: [AX(0.82), AY(0.5)] },
    ];
    const els = [];
    const missed = [];
    for (const c of wants) {
      if (!c.on || G.show?.[c.key] === false) continue;
      let done = false;
      for (const k of [1, 0.9, 0.8, 0.7, 0.6, 0.5]) {
        const made = c.make(k), b = bnd(made.foot);
        const spot = room.best(b.w + gap, b.h + gap, c.at[0], c.at[1]);
        if (!spot) continue;
        const dx = spot[0] - b.cx, dy = spot[1] - b.cy;
        els.push({ label: c.label, regions: made.regions.map(r => ({ ...r, cs: r.cs.translate([dx, dy]) })), foot: made.foot.translate([dx, dy]) });
        room.take(spot[0], spot[1], b.w + 2 * gap, b.h + 2 * gap);
        done = true; break;
      }
      if (!done) missed.push(c.word);
    }
    // letters too narrow for every card grow a little wider, up to three times, before giving up
    if (missed.length && G.autoWide !== false && (G._grow || 0) < 3 && lb.w < lb.h * 1.15) {
      W.length = w0; if (W.fixes) W.fixes.length = f0;
      return birth({ ...G, stretch: (G.stretch || 1) * 1.15, _grow: (G._grow || 0) + 1 }, W, st);
    }
    if (missed.length) warnFix(W, `No room on the letter for the ${missed.join(' and the ')}. A bolder or bigger letter, or smaller cards, makes room.`, { label: 'Smaller cards', set: { 'birth.cardSize': Math.max(0.5, Math.round((G.cardSize || 1) * 0.85 * 20) / 20) } });
    // ---- stars and hearts in the space that is left
    const sprinkle = [];
    let seed = ((G.seed | 0) * 7919 + 17) % 2147483647 || 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const STAR = makeMotif(CS, 'star')[0].cs, HEART = makeMotif(CS, 'heart')[0].cs;
    for (let i = 0; i < Math.min(30, G.sprinkles | 0); i++) {
      const sz = Hh * 0.05 * (G.sprinkleSize || 1) * (0.75 + 0.5 * rnd());
      const spot = room.any(sz + gap, sz + gap, rnd, 300);
      if (!spot) break;
      sprinkle.push((i % 2 ? HEART : STAR).scale(sz).rotate((rnd() - 0.5) * 30).translate(spot));
      room.take(spot[0], spot[1], sz + 2 * gap, sz + 2 * gap);
    }
    if (sprinkle.length) { const cs = U(sprinkle); els.push({ label: 'Stars and hearts', regions: [{ cs, top: 2 }], foot: cs }); }
    // the name and the animal: the animal sits in front
    if (!isEmpty(nameOut)) {
      const ring = nameOut.subtract(name).subtract(animalAll), fill = name.subtract(animalAll);
      els.push({ label: 'Name', regions: [{ cs: fill, top: 2 }, { cs: ring, top: 5 }].filter(r => !isEmpty(r.cs)), foot: nameOut.subtract(animalAll) });
    }
    if (animal.length) els.push({ label: ANIMALS[G.animal].label, regions: animal.map(r => ({ cs: r.cs, top: r.role === 'dark' ? 5 : r.role === 'light' ? 4 : r.role === 'pale' ? 2 : 3 })).filter(r => !isEmpty(r.cs)), foot: animalAll });

    // ---- colours by level
    const C = G.colors || [];
    const c0 = (C[0] || '#f3e9d8').toLowerCase(), c1 = (C[1] || '#d9b48a').toLowerCase(), c3 = (C[2] || '#9a5b2e').toLowerCase(), c5 = (C[3] || '#3b2418').toLowerCase();
    const cc = (G.cardColor || (light ? c1 : c0)).toLowerCase(); // on a night light the face is the background
    const col = k => [c0, c1, cc, c3, c1, c5][k];
    const lt = onLayer(Math.max(0.4, G.layerT || 1));
    const ams = G.printMode === 'ams', canChange = (st.fit?.maxColors || 1) > 1;
    const bandsOf = (list, z0) => list.filter((b, j) => !j || b.color !== list[j - 1].color).map(b => ({ ...b, z: Math.max(0, b.z - z0) }));

    let silhouette = U([letter, nameOut, animalAll, ...els.map(e => e.foot)]);
    if (G.mount === 'stand' || light) silhouette = flatBottom(silhouette);
    const sb = bnd(silhouette);
    if (sb.w > 600 || sb.h > 600) { warnFix(W, 'The sign is far too big.', null); return []; }

    // fit-together: each element prints flat, its colours changing by height, and presses into a pocket
    const pieceOf = (e, zb, i) => {
      const tops = [...new Set(e.regions.map(r => r.top))].sort((a, b) => a - b);
      const items = [], bands = [];
      let zlow = zb;
      for (const t of tops) {
        const z = seat0 + (t - 1) * lt, cs = U(e.regions.filter(r => r.top >= t).map(r => r.cs));
        if (z - zlow > 0.05 && !isEmpty(cs)) { items.push({ label: e.label, color: col(t), solid: (zlow === zb ? U([cs, e.foot]) : cs).extrude(z - zlow).translate([0, 0, zlow]) }); bands.push({ z: zlow, color: col(t) }); }
        zlow = z;
      }
      const parts = colourParts(items);
      const pc = { id: `birth-p${i}`, label: `${e.label} (press in)`, parts, R: I4, explode: [0, 0, 6], glued: true };
      if (parts.length > 1 && !canChange) pc.layers = bandsOf(bands, zb);
      return pc;
    };
    let seat0; // the top of level 1, where the fit-together pieces sit
    const pockets = (seat, d, tol) => MF.union(els.map(e => fillHoles(e.foot.offset(tol, 'Round')).extrude(d + 0.05).translate([0, 0, seat - d])));

    if (light) {
      // night light: a thin face (light shines through it) glued on a hollow tray that holds the LEDs
      const faceT = onLayer(Math.max(1.2, G.faceT || 2)), d = onLayer(Math.min(Math.max(0.4, G.pocket ?? 0.8), faceT - 0.8)), tol = Math.max(0.05, G.pocketTol ?? 0.1);
      seat0 = faceT; // the face is level 1
      const L = flatBottom(letter), wall = Math.max(1.6, G.wall || 2.4), depth = Math.max(15, G.depth || 30), backT = 2;
      // pegs on top of the tray wall fit blind holes in the back of the face, so it goes on straight
      const pegR = Math.max(0.6, (wall - 0.8) / 2), keep = U(els.map(e => e.foot)).offset(pegR + 1.5, 'Round');
      const line = L.offset(-wall / 2, 'Round').toPolygons().filter(p => p.length > 2).sort((a, b) => b.length - a.length)[0] || [];
      const pegs = [];
      if (line.length) {
        let per = 0; for (let i = 0; i < line.length; i++) { const a = line[i], b = line[(i + 1) % line.length]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); }
        const step = per / 10; let run = step / 2;
        for (let i = 0; i < line.length && pegs.length < 10; i++) {
          const a = line[i], b = line[(i + 1) % line.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          while (run <= len) { const t = run / len, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (isEmpty(keep.intersect(CS.circle(0.3, 8).translate(p)))) pegs.push(p); run += step; }
          run -= len;
        }
      }
      const pegH = Math.min(1.2, faceT - 0.6);
      let face = silhouette.extrude(faceT).subtract(pockets(faceT, d, tol));
      if (pegs.length) face = face.subtract(MF.union(pegs.map(p => MF.cylinder(pegH + 0.2, pegR + 0.15, pegR + 0.15, 24).translate([p[0], p[1], -0.01]))));
      const pieces = [{ id: 'birth-face', label: 'Face (glue onto the tray)', parts: [{ label: 'Face', color: c0, solid: face }], R: I4, explode: [0, 0, 0] }];
      els.forEach((e, i) => pieces.push(pieceOf(e, faceT - d, i)));
      const inner = L.offset(-wall, 'Round');
      let tray = L.subtract(inner).extrude(depth);
      if (pegs.length) tray = tray.add(MF.union(pegs.map(p => MF.cylinder(pegH + 0.01, pegR, pegR, 24).translate([p[0], p[1], depth - 0.01]))));
      if (G.back !== 'open') {
        let back = L.extrude(backT);
        const hr = Math.max(3, (G.holeD || 10) / 2), ib = bnd(inner);
        const spot = E.spotsIn(inner.offset(-(hr + 2), 'Round'), [[ib.cx, ib.min[1] + Math.min(25, ib.h * 0.12)]], 1)[0];
        if (spot) back = back.subtract(CS.circle(hr, 48).translate(spot).extrude(backT + 0.1).translate([0, 0, -0.05]));
        tray = tray.add(back);
      }
      pieces.push({ id: 'birth-tray', label: 'Tray for the lights', parts: [{ label: 'Tray', color: (G.trayColor || c0).toLowerCase(), solid: tray }], R: I4, explode: [0, 0, 0] });
      return pieces;
    }

    const bt = onLayer(Math.max(2, G.thick || 14));
    // keyhole slots in the back
    const kA = onLayer(1.6), kB = onLayer(3.4), hr2 = (G.headD || 8) / 2 + 0.3, sh = 2.25;
    const keyAt = G.mount === 'keyhole' ? E.spotsIn(field.offset(-(hr2 + 3), 'Round'), [[lb.cx - lb.w * 0.28, Hh * 0.72], [lb.cx + lb.w * 0.28, Hh * 0.72]], hr2 * 3) : [];
    let baseS = silhouette.extrude(bt);
    if (keyAt.length) {
      const slotL = hr2 * 2.2;
      baseS = baseS.subtract(MF.union(keyAt.map(p => {
        const a = CS.union([CS.circle(hr2, 40), CS.nonZero([[[-sh, 0], [sh, 0], [sh, slotL], [-sh, slotL]]]), CS.circle(sh, 24).translate([0, slotL])]).translate(p);
        const b = CS.union([CS.circle(hr2, 40), CS.nonZero([[[-hr2, 0], [hr2, 0], [hr2, slotL], [-hr2, slotL]]]), CS.circle(hr2, 40).translate([0, slotL])]).translate(p);
        return MF.union([a.extrude(kA + 0.01).translate([0, 0, -0.01]), b.extrude(kB).translate([0, 0, kA])]);
      })));
    }
    const pc = { id: 'birth', label: 'Birth sign', parts: null, R: I4, explode: [0, 0, 0] };
    if (G.printMode === 'fit') {
      seat0 = bt + lt;
      const d = onLayer(Math.min(Math.max(0, G.pocket ?? 1.2), seat0 - 1)), tol = Math.max(0.05, G.pocketTol ?? 0.1);
      const seatArea = U([field, ...els.map(e => e.foot.offset(1, 'Round'))]).intersect(silhouette);
      let body = MF.union([baseS, seatArea.extrude(lt).translate([0, 0, bt])]);
      if (d > 0.2) body = body.subtract(pockets(seat0, d, tol));
      const parts = colourParts([{ label: 'Letter', color: c0, solid: baseS }, { label: 'Field', color: c1, solid: body.subtract(baseS) }]);
      pc.parts = parts; pc.label = 'Letter';
      if (parts.length > 1 && !canChange) pc.layers = bandsOf([{ z: 0, color: c0 }, { z: bt, color: c1 }], 0);
      return [pc, ...els.map((e, i) => pieceOf(e, seat0 - d, i))];
    }
    // one piece: each level is a band of layers; without an AMS the printer pauses where the colour changes
    const regions = [{ cs: field, top: 1 }, ...els.flatMap(e => e.regions)];
    const items = [{ label: 'Letter', color: c0, solid: baseS }], bands = [{ z: 0, color: c0 }];
    for (let k = 1; k <= 5; k++) {
      const cs = U(regions.filter(r => r.top >= k).map(r => r.cs)).intersect(silhouette);
      if (isEmpty(cs)) continue;
      const z = bt + (k - 1) * lt;
      items.push({ label: ['', 'Field', 'Cards', 'Animal', 'Animal details', 'Writing'][k], color: col(k), solid: cs.extrude(lt).translate([0, 0, z]) });
      bands.push({ z, color: col(k) });
    }
    pc.parts = colourParts(items);
    if (!ams && pc.parts.length > 1) pc.layers = bandsOf(bands, 0);
    return [pc];
  }
  return { birth };
}
