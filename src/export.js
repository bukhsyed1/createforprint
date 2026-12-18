// Exporters: Bambu Studio 3MF (multi-color parts + plates + filament slots), generic 3MF, STL zip.
import { zipSync, strToU8 } from 'fflate';

import a2l from './profiles/a2l.json' with { type: 'json' };
import a1 from './profiles/a1.json' with { type: 'json' };
import a1mini from './profiles/a1mini.json' with { type: 'json' };
import p1 from './profiles/p1.json' with { type: 'json' };
import h2d from './profiles/h2d.json' with { type: 'json' };
const PROFILES = { a2l, a1, a1mini, p1, h2d };

// Bambu Studio project settings: official printer + process + "Bambu PLA Basic" in every slot, with our colors.
function projectSettings(printerId, colors, towers = []) {
  const pr = PROFILES[printerId] || PROFILES.a2l;
  const n = colors.length;
  const cfg = { ...pr.machine, ...pr.process };
  for (const [k, v] of Object.entries(pr.filament)) cfg[k] = Array.isArray(v) ? Array(n).fill(v[0] ?? '') : v;
  const up = colors.map(c => c.toUpperCase());
  Object.assign(cfg, {
    name: 'project_settings', from: 'project', version: pr.version,
    printer_settings_id: pr.names.machine, print_settings_id: pr.names.process,
    filament_settings_id: Array(n).fill(pr.names.filament),
    filament_ids: Array(n).fill(pr.names.filament_id || 'GFA00'),
    filament_colour: up, filament_multi_colour: up, default_filament_colour: Array(n).fill(''),
    filament_colour_type: Array(n).fill('1'), filament_map: Array(n).fill('1'), filament_self_index: colors.map((_, i) => String(i + 1)),
    filament_is_mixed: Array(n).fill('0'), filament_volume_map: Array(n).fill('0'), filament_nozzle_map: Array(n).fill('0'),
    flush_volumes_matrix: colors.flatMap((_, i) => colors.map((__, j) => (i === j ? '0' : '280'))),
    flush_volumes_vector: Array(2 * n).fill('140'),
    filament_map_mode: 'Auto For Flush', curr_bed_type: 'Textured PEI Plate',
    wipe_tower_x: towers.map(t => String(t ? t[0] : 15)), wipe_tower_y: towers.map(t => String(t ? t[1] : 220)),
  });
  delete cfg.compatible_printers; delete cfg.compatible_printers_condition; delete cfg.include;
  return JSON.stringify(cfg, null, 4);
}

// Unique colors in order of appearance -> filament slot numbers (1-based)
export function filamentSlots(result) {
  const slots = [];
  for (const pc of result.pieces) for (const p of pc.parts) {
    const c = p.color.toLowerCase();
    if (!slots.find(s => s.color === c)) slots.push({ color: c, uses: [] });
    const s = slots.find(s => s.color === c);
    if (!s.uses.includes(p.label.replace(/^Name \d: /, 'Name: '))) s.uses.push(p.label.replace(/^Name \d: /, 'Name: '));
  }
  return slots;
}
const slotOf = (slots, color) => slots.findIndex(s => s.color === color.toLowerCase()) + 1;
const esc = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
const f = n => (Math.abs(n) < 1e-9 ? 0 : +n.toFixed(5));
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16)));

function meshXML(part) {
  const v = part.positions, t = part.indices;
  const out = ['<mesh><vertices>'];
  for (let i = 0; i < v.length; i += 3) out.push(`<vertex x="${f(v[i])}" y="${f(v[i + 1])}" z="${f(v[i + 2])}"/>`);
  out.push('</vertices><triangles>');
  for (let i = 0; i < t.length; i += 3) out.push(`<triangle v1="${t[i]}" v2="${t[i + 1]}" v3="${t[i + 2]}"/>`);
  out.push('</triangles></mesh>');
  return out.join('');
}
// column-major 4x4 -> 3MF "m00 m01 m02 m10 m11 m12 m20 m21 m22 m30 m31 m32"
const tf = (m, dx = 0, dy = 0) => [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], m[12] + dx, m[13] + dy, m[14]].map(f).join(' ');
const ID = '1 0 0 0 1 0 0 0 1 0 0 0';

const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
 <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
 <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
 <Default Extension="png" ContentType="image/png"/>
 <Default Extension="config" ContentType="text/xml"/>
 <Default Extension="jpg" ContentType="image/jpeg"/>
 <Default Extension="pdf" ContentType="application/pdf"/>
 <Default Extension="csv" ContentType="text/csv"/>
</Types>`;
const REL_TYPE = 'http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel';

// Bambu Studio plate grid: plates are laid out in columns with a 1/5 bed gap.
function plateOrigin(i, n, bed) {
  const cols = Math.max(1, Math.ceil(Math.sqrt(n)));
  const col = i % cols, row = Math.floor(i / cols);
  return [col * bed.w * 1.2, -row * bed.d * 1.2];
}

// info (optional): the Project tab in Bambu Studio. { description, profileTitle, profileDescription (HTML),
// cover (PNG bytes), pictures: [{ name, bytes }], guide: { name, bytes } (PDF), bom: { name, bytes } (CSV) }
export function bambu3MF(result, bed, title = 'Sign', thumbPng = null, printerId = 'a2l', info = null) {
  // a colour that is swapped in at a pause (more colours than the AMS holds) uses the slot of the spool it replaces
  const swap = swappedIn(result), slots = loadedSlots(result, swap);
  const files = {};
  files['[Content_Types].xml'] = strToU8(CONTENT_TYPES);
  files['_rels/.rels'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
 <Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="${REL_TYPE}"/>${thumbPng ? `
 <Relationship Target="/Metadata/plate_1.png" Id="rel-2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/thumbnail"/>` : ''}
</Relationships>`);

  let nextId = 1;
  const mainObjs = [], buildItems = [], subRels = [], cfgObjs = [], plateMap = {};
  result.pieces.forEach((pc, pi) => {
    const path = `/3D/Objects/object_${pi + 1}.model`;
    const sub = [];
    const comps = [];
    const cfgParts = [];
    // colours that change by height (no AMS): every part prints with the first colour's filament and the
    // printer pauses for a swap, so Bambu Studio must not switch filaments by itself
    const ext = part => slotOf(slots, pc.layers ? pc.layers[0].color : swap(pc.plate, part.color) || part.color);
    for (const part of pc.parts) {
      const id = nextId++;
      sub.push(`<object id="${id}" p:UUID="${uuid()}" type="model">${meshXML(part)}</object>`);
      comps.push(`<component p:path="${path}" objectid="${id}" p:UUID="${uuid()}" transform="${ID}"/>`);
      cfgParts.push(`  <part id="${id}" subtype="normal_part">
   <metadata key="name" value="${esc(part.label + (!pc.layers && swap(pc.plate, part.color) ? ` (${part.color.toUpperCase()}, swapped in at the pause)` : ''))}"/>
   <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>
   <metadata key="source_object_id" value="${pi}"/>
   <metadata key="source_volume_id" value="${cfgParts.length}"/>
   <metadata key="extruder" value="${ext(part)}"/>
  </part>`);
    }
    files[path.slice(1)] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p">
 <metadata name="BambuStudio:3mfVersion">1</metadata>
 <resources>${sub.join('')}</resources>
 <build/>
</model>`);
    subRels.push(`<Relationship Target="${path}" Id="rel-${pi + 1}" Type="${REL_TYPE}"/>`);
    const oid = nextId++;
    mainObjs.push(`<object id="${oid}" p:UUID="${uuid()}" type="model"><components>${comps.join('')}</components></object>`);
    const [ox, oy] = plateOrigin(pc.plate, result.plates, bed);
    buildItems.push(`<item objectid="${oid}" p:UUID="${uuid()}" transform="${tf(pc.print, ox, oy)}" printable="1"/>`);
    cfgObjs.push(` <object id="${oid}">
  <metadata key="name" value="${esc(pc.label)}"/>
  <metadata key="extruder" value="${ext(pc.parts[0])}"/>
${Object.entries(pc.settings || {}).map(([k, v]) => `  <metadata key="${esc(k)}" value="${esc(v)}"/>\n`).join('')}${cfgParts.join('\n')}
 </object>`);
    (plateMap[pc.plate] ||= []).push(oid);
  });

  files['3D/_rels/3dmodel.model.rels'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
 ${subRels.join('\n ')}
</Relationships>`);
  files['3D/3dmodel.model'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p">
 <metadata name="Application">BambuStudio-02.00.00.00</metadata>
 <metadata name="BambuStudio:3mfVersion">1</metadata>
 <metadata name="Title">${esc(title)}</metadata>
 <metadata name="Designer">${esc(info?.lic?.owner || 'CreateForPrint')}</metadata>${info ? projectMeta(info) : ''}
 <resources>
  ${mainObjs.join('\n  ')}
 </resources>
 <build p:UUID="${uuid()}">
  ${buildItems.join('\n  ')}
 </build>
</model>`);

  const plates = [];
  for (let i = 0; i < result.plates; i++) {
    plates.push(` <plate>
  <metadata key="plater_id" value="${i + 1}"/>
  <metadata key="plater_name" value=""/>
  <metadata key="locked" value="false"/>
  <metadata key="filament_map_mode" value="Auto For Flush"/>
  <metadata key="filament_maps" value="${slots.map(() => '1').join(' ')}"/>${i === 0 && thumbPng ? `
  <metadata key="thumbnail_file" value="Metadata/plate_1.png"/>` : ''}
${(plateMap[i] || []).map(oid => `  <model_instance>
   <metadata key="object_id" value="${oid}"/>
   <metadata key="instance_id" value="0"/>
   <metadata key="identify_id" value="${oid * 10}"/>
  </model_instance>`).join('\n')}
 </plate>`);
  }
  files['Metadata/model_settings.config'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<config>
${cfgObjs.join('\n')}
${plates.join('\n')}
</config>`);
  files['Metadata/project_settings.config'] = strToU8(projectSettings(PROFILES[printerId] ? printerId : 'a2l', slots.map(s => s.color), result.towers || []));
  const pauses = pauseXML(result, printerId);
  if (pauses) files['Metadata/custom_gcode_per_layer.xml'] = strToU8(pauses);
  if (thumbPng) files['Metadata/plate_1.png'] = thumbPng;
  if (info) {
    const cover = info.cover || thumbPng;
    if (cover) for (const n of ['thumbnail_3mf', 'thumbnail_middle', 'thumbnail_small']) files[`Auxiliaries/.thumbnails/${n}.png`] = cover;
    for (const p of info.pictures || []) files[`Auxiliaries/Model Pictures/${p.name}`] = p.bytes;
    if (info.guide) files[`Auxiliaries/Assembly Guide/${info.guide.name}`] = info.guide.bytes;
    if (info.bom) files[`Auxiliaries/Bill of Materials/${info.bom.name}`] = info.bom.bytes;
  }
  return { data: zipSync(files, { level: 6 }), slots };
}

// Which starting spool's slot a swapped-in colour takes over; null for colours loaded from the start.
// result.swaps: { plate: [{ z, swaps: [{ out, in }] }] }, chosen by the user on export (see swapplan.js)
function swappedIn(result) {
  const map = {};
  for (const [plate, steps] of Object.entries(result.swaps || {})) {
    const m = map[plate] = {};
    for (const s of steps) for (const w of s.swaps) m[w.in] = m[w.out] || w.out;
  }
  return (plate, color) => map[plate]?.[color.toLowerCase()] || null;
}

const loadedSlots = (result, swap) => {
  const own = new Set(result.pieces.flatMap(pc => pc.parts.map(p => p.color.toLowerCase()).filter(c => !swap(pc.plate, c))));
  return filamentSlots(result).filter(s => own.has(s.color));
};

// owner, licence and design ID (lic from guide.js licenceInfo)
function owner(info) {
  const l = info.lic || {};
  return (l.copyright ? `
 <metadata name="Copyright">${esc(l.copyright)}</metadata>` : '') + (l.short ? `
 <metadata name="License">${esc(l.short)}</metadata>` : '') + (l.id ? `
 <metadata name="CreateForPrint:DesignID">${esc(l.id)}</metadata>` : '');
}
function licenceTxt(lic) {
  if (!lic || !(lic.id || lic.copyright || lic.text)) return '';
  return ['', 'Licence', '-------', lic.copyright, lic.text, lic.id ? `Design ID: ${lic.id}${lic.mark ? ` (also sunk into the hidden side of the pieces as "${lic.mark} #${lic.id}")` : ''}` : ''].filter(Boolean).join('\n') + '\n';
}

// Project tab text. Bambu Studio keeps the HTML escaped once more inside the XML value.
function projectMeta(info) {
  const html = s => esc(String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
  const day = new Date().toISOString().slice(0, 10);
  return `
 <metadata name="CreationDate">${day}</metadata>
 <metadata name="ModificationDate">${day}</metadata>
 <metadata name="Origin">original</metadata>${owner(info)}${info.description ? `
 <metadata name="Description">${html(info.description)}</metadata>` : ''}${info.profileTitle ? `
 <metadata name="ProfileTitle">${esc(info.profileTitle)}</metadata>` : ''}${info.profileDescription ? `
 <metadata name="ProfileDescription">${html(info.profileDescription)}</metadata>` : ''}`;
}

// The height (top of the first layer in the new colour) where the printer pauses for each filament swap.
export function pauseHeights(result, printerId = 'a2l') {
  const pr = PROFILES[printerId] || PROFILES.a2l;
  const lh = +pr.process.layer_height || 0.2, first = +pr.process.initial_layer_print_height || lh;
  const out = [];
  for (const [plate, layers] of Object.entries(result.pauses || {})) for (const l of layers.slice(1)) {
    const n = Math.max(0, Math.ceil((l.z - first) / lh - 1e-6)) + 1;
    out.push({ plate: +plate, z: +(first + n * lh).toFixed(3), from: l.z, color: l.color });
  }
  // fridge magnets: stop just before the layer that covers the magnet holes, to drop the magnets in
  for (const [plate, m] of Object.entries(result.magnetPauses || {})) {
    const n = Math.max(0, Math.ceil((m.z - first) / lh - 1e-6)) + 1;
    out.push({ plate: +plate, z: +(first + n * lh).toFixed(3), from: m.z, color: m.color, magnet: true, n: m.n, note: m.note || '' });
  }
  // more colours than the AMS holds: stop to change spools in it
  for (const [plate, steps] of Object.entries(result.swaps || {})) for (const s of steps) {
    const n = Math.max(0, Math.ceil((s.z - first) / lh - 1e-6)) + 1;
    out.push({ plate: +plate, z: +(first + n * lh).toFixed(3), from: s.z, color: s.swaps[0].in, swaps: s.swaps });
  }
  return out.sort((a, b) => a.plate - b.plate || a.z - b.z);
}
// Bambu Studio "Add pause" at those layers (type 1 = pause; M400 U1 is the printer's pause command)
function pauseXML(result, printerId) {
  const list = pauseHeights(result, printerId);
  if (!list.length) return null;
  const byPlate = new Map();
  for (const p of list) { if (!byPlate.has(p.plate)) byPlate.set(p.plate, []); byPlate.get(p.plate).push(p); }
  const plates = [...byPlate.entries()].map(([pl, ps]) => `<plate>\n<plate_info id="${pl + 1}"/>\n${ps.map(p => `<layer top_z="${p.z}" type="1" extruder="1" color="${p.color.toUpperCase()}" extra="${p.magnet ? (p.note || 'Insert the magnets') : p.swaps ? p.swaps.map(w => `Swap ${w.out.toUpperCase()} for ${w.in.toUpperCase()}`).join(', ') : ''}" gcode="M400 U1"/>`).join('\n')}\n<mode value="${result.pauses?.[pl] || !result.ams ? 'SingleExtruder' : 'MultiAsSingle'}"/>\n</plate>`);
  return `<?xml version="1.0" encoding="utf-8"?>\n<custom_gcodes_per_layer>\n${plates.join('\n')}\n</custom_gcodes_per_layer>\n`;
}

// Generic 3MF: colored via basematerials (PrusaSlicer, Cura, Windows 3D viewer). The parts of a piece are tied
// together as one object, or OrcaSlicer and its relatives spread the colour layers over the bed; those slicers
// take each part's filament from Metadata/model_settings.config.
export function generic3MF(result, bed, title = '', lic = null) {
  const slots = filamentSlots(result), swap = swappedIn(result), loaded = loadedSlots(result, swap);
  const mats = slots.map((s, i) => `<base name="Filament ${i + 1}" displaycolor="${s.color.toUpperCase()}FF"/>`).join('');
  const objs = [], items = [], cfg = [];
  let id = 2;
  const stride = bed.w + 40;
  for (const pc of result.pieces) {
    // one spool with pauses: the whole piece is one filament (see bambu3MF)
    const ext = part => slotOf(loaded, pc.layers ? pc.layers[0].color : swap(pc.plate, part.color) || part.color);
    const ids = pc.parts.map(part => {
      objs.push(`<object id="${id}" name="${esc(pc.label + ' - ' + part.label)}" type="model" pid="1" pindex="${slotOf(slots, part.color) - 1}">${meshXML(part)}</object>`);
      return id++;
    });
    const top = ids.length > 1 ? id++ : ids[0];
    if (ids.length > 1) objs.push(`<object id="${top}" name="${esc(pc.label)}" type="model"><components>${ids.map(i => `<component objectid="${i}"/>`).join('')}</components></object>`);
    items.push(`<item objectid="${top}" transform="${tf(pc.print, pc.plate * stride, 0)}"/>`);
    cfg.push(` <object id="${top}">
  <metadata key="name" value="${esc(pc.label)}"/>
  <metadata key="extruder" value="${ext(pc.parts[0])}"/>
${pc.parts.map((part, k) => `  <part id="${ids[k]}" subtype="normal_part">
   <metadata key="name" value="${esc(part.label)}"/>
   <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>
   <metadata key="extruder" value="${ext(part)}"/>
  </part>`).join('\n')}
 </object>`);
  }
  const model = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
 <metadata name="Application">CreateForPrint</metadata>${title ? `
 <metadata name="Title">${esc(title)}</metadata>` : ''}${lic?.owner ? `
 <metadata name="Designer">${esc(lic.owner)}</metadata>` : ''}${lic?.copyright ? `
 <metadata name="Copyright">${esc(lic.copyright)}</metadata>` : ''}${lic?.text || lic?.id ? `
 <metadata name="LicenseTerms">${esc([lic.text, lic.id ? 'Design ID ' + lic.id : ''].filter(Boolean).join(' '))}</metadata>` : ''}
 <resources><basematerials id="1">${mats}</basematerials>${objs.join('')}</resources>
 <build>${items.join('')}</build>
</model>`;
  const files = {
    '[Content_Types].xml': strToU8(CONTENT_TYPES),
    '_rels/.rels': strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="${REL_TYPE}"/></Relationships>`),
    '3D/3dmodel.model': strToU8(model),
    'Metadata/model_settings.config': strToU8(`<?xml version="1.0" encoding="UTF-8"?>\n<config>\n${cfg.join('\n')}\n</config>`),
  };
  return { data: zipSync(files, { level: 6 }), slots };
}

function stlBinary(part, m) {
  const t = part.indices, v = part.positions, n = t.length / 3;
  const buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf);
  dv.setUint32(80, n, true);
  const P = i => { const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2]; return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; };
  let o = 84;
  for (let k = 0; k < n; k++) {
    const a = P(t[k * 3]), b = P(t[k * 3 + 1]), c = P(t[k * 3 + 2]);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1;
    for (const val of [nx / l, ny / l, nz / l, ...a, ...b, ...c]) { dv.setFloat32(o, val, true); o += 4; }
    o += 2;
  }
  return new Uint8Array(buf);
}

export function stlZip(result, lic = null) {
  const slots = filamentSlots(result);
  const files = {};
  for (const pc of result.pieces) for (const part of pc.parts) {
    const name = `plate${pc.plate + 1}/${pc.label}_${part.label}_filament${slotOf(slots, part.color)}`.replace(/[^\w/.-]+/g, '_');
    let k = name, i = 2; while (files[k + '.stl']) k = `${name}_${i++}`;
    files[k + '.stl'] = stlBinary(part, pc.print);
  }
  files['README.txt'] = strToU8('Each STL is one colored part, already positioned on its plate.\nImport all STLs of a plate together into your slicer and choose "load as single object with multiple parts".\n\nFilaments:\n' + slots.map((s, i) => `  ${i + 1}: ${s.color}  (${s.uses.join(', ')})`).join('\n') + '\n' + licenceTxt(lic));
  return { data: zipSync(files, { level: 6 }), slots };
}

export function download(data, filename, mime = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
