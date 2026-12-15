// More colours than the filament changer holds: where can the printer pause so a finished spool is taken out
// and the next colour goes into its place? Only pieces whose colours change by themselves (AMS) are looked at.
// n is how many colours are loaded at once.

const cache = new WeakMap();
// [{ plate, colors: [{ color, z0, z1 }] }]: the heights each colour prints at, per plate
function colourHeights(result) {
  if (cache.has(result)) return cache.get(result);
  const plates = new Map();
  for (const pc of result.pieces) {
    if (pc.layers) continue;
    const m = pc.print;
    if (!plates.has(pc.plate)) plates.set(pc.plate, new Map());
    const cols = plates.get(pc.plate);
    for (const part of pc.parts) {
      const c = part.color.toLowerCase(), v = part.positions;
      let a = Infinity, b = -Infinity;
      for (let i = 0; i < v.length; i += 3) { const z = m[2] * v[i] + m[6] * v[i + 1] + m[10] * v[i + 2] + m[14]; if (z < a) a = z; if (z > b) b = z; }
      const e = cols.get(c);
      if (e) { e.z0 = Math.min(e.z0, a); e.z1 = Math.max(e.z1, b); } else cols.set(c, { color: c, z0: a, z1: b });
    }
  }
  const out = [...plates].map(([plate, cols]) => ({ plate, colors: [...cols.values()].sort((a, b) => a.z0 - b.z0) }));
  cache.set(result, out);
  return out;
}

// Follow the print with pauses at `stops`: which spools are loaded, and which are swapped at each pause.
// null when a colour would be needed that is not loaded. The spool still in the nozzle when the printer
// pauses (its colour prints right up to the pause) can't be taken out.
function follow(colors, stops, n) {
  const EPS = 0.05, loaded = [], steps = [];
  const missing = end => colors.filter(c => c.z0 < end - EPS && !loaded.includes(c));
  const ahead = () => colors.filter(c => !loaded.includes(c) && !steps.some(s => s.swaps.some(w => w.out === c.color)));
  for (const c of colors) if (loaded.length < n) loaded.push(c);
  const start = loaded.map(c => c.color);
  if (missing(stops[0] ?? Infinity).length) return null;
  for (let i = 0; i < stops.length; i++) {
    const z = stops[i], free = loaded.filter(c => c.z1 < z - EPS), swaps = [];
    for (const c of ahead().filter(x => x.z1 > z)) {
      const old = free.shift(); if (!old) break;
      loaded[loaded.indexOf(old)] = c; swaps.push({ out: old.color, in: c.color });
    }
    if (!swaps.length) return null; // a pause with nothing to swap
    steps.push({ z, swaps });
    if (colors.some(c => !loaded.includes(c) && c.z0 < (stops[i + 1] ?? Infinity) - EPS && c.z1 > z + EPS)) return null;
  }
  return { start, steps };
}

// For each plate with more colours than fit: { plate, colors, plans }, with the fewest pauses possible and the
// latest pause first. No plans = too many colours at the same height, so pauses can't help.
export function swapPlans(result, n) {
  return colourHeights(result).filter(p => p.colors.length > n).map(({ plate, colors }) => {
    const at = [...new Set(colors.filter(c => c.z0 > 0.1).map(c => +c.z0.toFixed(2)))].sort((a, b) => b - a).slice(0, 10);
    let plans = [];
    const pick = (k, from, chosen) => {
      if (!k) { const f = follow(colors, [...chosen].reverse(), n); if (f) plans.push(f); return; }
      for (let i = from; i <= at.length - k; i++) pick(k - 1, i + 1, [...chosen, at[i]]);
    };
    for (let k = 1; k <= at.length && !plans.length; k++) pick(k, 0, []);
    return { plate, colors: colors.map(c => c.color), plans: plans.slice(0, 6) };
  });
}
