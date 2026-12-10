// Builds src/profiles/*.json from the Bambu Studio installation's system presets.
// Each output holds flattened (inheritance-resolved) printer, process and PLA filament settings,
// which the exporter turns into Metadata/project_settings.config so Bambu Studio opens the 3MF
// with the right printer and one filament slot per color.
//
// Usage: node tools/make-profiles.mjs ["C:/Program Files/Bambu Studio/resources/profiles/BBL"]
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const ROOT = process.argv[2] || 'C:/Program Files/Bambu Studio/resources/profiles/BBL';
const TARGETS = {
  a2l: { machine: 'Bambu Lab A2L 0.4 nozzle', process: '0.20mm Standard @BBL A2L', filament: 'Bambu PLA Basic @BBL A2L 0.4 nozzle' },
  a1: { machine: 'Bambu Lab A1 0.4 nozzle', process: '0.20mm Standard @BBL A1', filament: 'Bambu PLA Basic @BBL A1' },
  a1mini: { machine: 'Bambu Lab A1 mini 0.4 nozzle', process: '0.20mm Standard @BBL A1M', filament: 'Bambu PLA Basic @BBL A1M' },
  p1: { machine: 'Bambu Lab P1S 0.4 nozzle', process: '0.20mm Standard @BBL X1C', filament: 'Bambu PLA Basic @BBL X1C' },
  h2d: { machine: 'Bambu Lab H2D 0.4 nozzle', process: '0.20mm Standard @BBL H2D', filament: 'Bambu PLA Basic @BBL H2D' },
};

function indexDir(dir) {
  const map = new Map();
  const walk = d => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.json')) {
        try { const j = JSON.parse(readFileSync(p, 'utf8')); if (j.name) map.set(j.name, j); } catch { /* skip */ }
      }
    }
  };
  walk(dir);
  return map;
}
const idx = { machine: indexDir(join(ROOT, 'machine')), process: indexDir(join(ROOT, 'process')), filament: indexDir(join(ROOT, 'filament')) };

function flatten(kind, name) {
  const j = idx[kind].get(name);
  if (!j) throw new Error(`${kind} preset not found: ${name}`);
  const base = j.inherits ? flatten(kind, j.inherits) : {};
  const out = { ...base, ...j };
  return out;
}
const META = ['type', 'instantiation', 'inherits', 'setting_id', 'from', 'description', 'filament_id', 'base_id'];

mkdirSync('src/profiles', { recursive: true });
const done = [];
for (const [id, t] of Object.entries(TARGETS)) {
  try {
    const m = flatten('machine', t.machine), p = flatten('process', t.process), f = flatten('filament', t.filament);
    const strip = o => Object.fromEntries(Object.entries(o).filter(([k]) => !META.includes(k)));
    const ver = JSON.parse(readFileSync(join(ROOT, '..', 'BBL.json'), 'utf8')).version;
    writeFileSync(`src/profiles/${id}.json`, JSON.stringify({
      version: ver, machine: strip(m), process: strip(p), filament: strip(f),
      names: { machine: t.machine, process: t.process, filament: t.filament, filament_id: f.filament_id || '' },
    }));
    done.push(id);
  } catch (e) { console.warn(id, e.message); }
}
console.log('profiles written:', done.join(', '));
