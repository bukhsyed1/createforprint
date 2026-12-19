// Project info for the Bambu 3MF: the title, description, parts list and print + build steps that Bambu
// Studio shows on its Project tab, plus a PDF build guide (Auxiliaries/Assembly Guide) with pictures.
import { filamentSlots, pauseHeights } from './export.js';
import { PRINTERS, isBambu } from './printers.js';

// nearest everyday name for a filament colour
const NAMED = [
  ['White', '#ffffff'], ['Ivory', '#f3ecd6'], ['Black', '#111111'], ['Grey', '#8a8d91'], ['Light grey', '#c9ccd1'], ['Dark grey', '#45484c'],
  ['Red', '#d32f2f'], ['Dark red', '#8b1a1a'], ['Pink', '#f48fb1'], ['Magenta', '#d81b8c'], ['Orange', '#f57c00'], ['Yellow', '#fdd835'],
  ['Gold', '#c9a227'], ['Beige', '#d9c3a0'], ['Brown', '#6d4c41'], ['Light brown', '#a1785a'], ['Green', '#2e7d32'], ['Light green', '#8bc34a'],
  ['Dark green', '#1b4d2b'], ['Mint', '#a8e6cf'], ['Teal', '#00897b'], ['Cyan', '#26c6da'], ['Light blue', '#90caf9'], ['Blue', '#1e63c6'],
  ['Navy', '#1f2f5c'], ['Purple', '#7b3fa0'], ['Lilac', '#c5a3e0'], ['Silver', '#b8bcc2'],
];
const rgb = hx => { const n = parseInt(String(hx).replace('#', '').slice(0, 6).padEnd(6, '0'), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export function colorName(hex) {
  const [r, g, b] = rgb(hex);
  let best = NAMED[0][0], bd = Infinity;
  for (const [n, h] of NAMED) { const [R, G, B] = rgb(h); const d = 2 * (r - R) ** 2 + 4 * (g - G) ** 2 + 3 * (b - B) ** 2; if (d < bd) { bd = d; best = n; } }
  return best;
}
const colorText = hex => `${colorName(hex)} (${String(hex).toUpperCase()})`;

// size of a piece as it lies on the bed
function pieceSize(pc) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of pc.parts) {
    const v = p.positions; if (!v) continue;
    for (let i = 0; i < v.length; i += 3) for (let k = 0; k < 3; k++) { const x = v[i + k]; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; }
  }
  return lo[0] === Infinity ? null : hi.map((x, k) => x - lo[k]);
}
const mm = v => (v < 20 ? v.toFixed(1) : Math.round(v)) + '';
const sizeText = s => s ? `${mm(s[0])} × ${mm(s[1])} × ${mm(s[2])} mm` : '';
const inch = v => (v / 25.4).toFixed(v < 254 ? 2 : 1);

// Owner, licence and design ID, as written into the files and the guide.
const LICENCES = {
  personal: ['Personal use only', "For personal use only. Please don't sell, share or upload this file, or sell prints made from it, without the owner's permission."],
  prints: ['Prints may be sold', "You may sell prints made from this file. Please don't share, upload or sell the file itself."],
  ccbync: ['BY-NC', 'Creative Commons Attribution-NonCommercial 4.0 (CC BY-NC 4.0): you may share and change it with credit to the owner, but not sell it or prints made from it.'],
};
export function licenceInfo(state) {
  const mk = state.fit?.mark || {};
  const owner = (mk.owner || '').trim(); // no owner set: no copyright line
  const L = LICENCES[mk.licence];
  return {
    owner, id: state.markId || '', short: L ? L[0] : '', text: L ? L[1] : '',
    copyright: owner ? `© ${new Date().getFullYear()} ${owner}` : '',
    mark: String(mk.text || '').trim() || 'CreateForPrint',
  };
}

const PRODUCT = {
  keepsake: 'Keepsake capsule', secret: 'Secret message lamp', projector: 'Ceiling name projector', sprinkler: 'Bottle watering cap',
  sign: 'Name sign', lamp: 'LED table lamp', organizer: 'Desk organizer', magnet: 'Fridge magnet', pettag: 'Pet tag', plant: 'Plant label', gift: 'Gift tag', number: 'House number plaque', layered: 'Layered plaque', birth: 'Birth sign', rain: 'Rain cloud planter', shelf: 'Letter shelf', pot: 'Plant pot', bookend: 'Bookends', keychain: 'Keychain', party: 'Cake topper & party set',
};

// Everything the Project tab and the PDF need, as plain data.
export function projectGuide(state, result, { title, overall, flat = false }) {
  const lic = licenceInfo(state);
  const dims = flat ? 'width × height × thickness' : 'width × depth × height';
  const product = state.product || 'sign';
  const printer = PRINTERS[state.fit?.printer] || PRINTERS.custom;
  const printerName = printer ? `${printer.brand && printer.brand !== 'Custom' ? printer.brand + ' ' : ''}${printer.model || 'printer'}` : 'your printer';
  const slots = filamentSlots(result);
  const pieces = result.pieces.map(pc => ({
    name: pc.label, plate: (pc.plate ?? 0) + 1, size: pieceSize(pc),
    colors: [...new Set((pc.layers ? pc.layers.map(l => l.color) : pc.parts.map(p => p.color)).map(c => String(c).toLowerCase()))],
    supports: pc.settings?.enable_support === '1', glued: !!pc.glued,
  }));
  // the same piece printed more than once is listed once with a count
  const rows = [];
  for (const p of pieces) {
    const key = p.name + '|' + sizeText(p.size) + '|' + p.colors.join();
    const r = rows.find(x => x.key === key);
    if (r) { r.count++; if (!r.plates.includes(p.plate)) r.plates.push(p.plate); } else rows.push({ ...p, key, count: 1, plates: [p.plate] });
  }
  const plates = [...new Set(pieces.map(p => p.plate))].sort((a, b) => a - b);
  const allPauses = pauseHeights(result, state.fit?.printer), pauses = allPauses.filter(p => !p.magnet && !p.swaps), swapStops = allPauses.filter(p => p.swaps), magnetStops = allPauses.filter(p => p.magnet);
  const ams = !!result.ams || (!pauses.length && result.pieces.some(pc => !pc.layers && new Set(pc.parts.map(p => String(p.color).toLowerCase())).size > 1));
  const supports = pieces.some(p => p.supports);

  // ---- extra things to buy
  const extras = [];
  const L = state.lamp;
  if (product === 'lamp') {
    extras.push(`LED puck light, about ${mm(L.kit.puckD)} mm across and ${mm(L.kit.puckH)} mm tall (made for the Bambu Lab LED Lamp Kit 001)`);
    if (L.base.style === 'block' && L.base.feet) extras.push('4 small felt pads for the feet pockets');
  } else if (product === 'sign') {
    if (state.style === 'led') extras.push('LED strip or battery fairy lights to go inside the letter');
    if (state.led?.mode === 'wall') extras.push(`USB LED strip (COB, ${mm(state.led.stripW)} mm wide or narrower), ${result.halo?.stripLen ? `about ${mm(result.halo.stripLen)} mm long, ` : ''}enough to go once round the wall spacer, and a USB power adapter`);
    if (state.led?.mode === 'halo') extras.push(`LED strip up to ${mm(state.led.grooveW)} mm wide for the groove on the back`);
    if (state.led?.mode === 'puck') extras.push(`Tap / puck light up to ${mm(state.led.puckD)} mm across`);
    const mt = state.mount || {};
    if (mt.type === 'magnets') extras.push(`${mt.magnetCount} round magnets, ${mm(mt.magnetD)} × ${mm(mt.magnetH)} mm`);
    if (mt.type === 'keyhole') extras.push(`${mt.count} screw${mt.count > 1 ? 's' : ''} with a head up to 9 mm across, for the keyholes`);
    if (mt.type === 'holes') extras.push(`${mt.count} screw${mt.count > 1 ? 's' : ''} or nail${mt.count > 1 ? 's' : ''}, up to ${mm(mt.holeD)} mm thick`);
    if (pieces.some(p => /\b[A-Z]\d+$/.test(p.name)) && state.joints?.type === 'straight') extras.push('Super glue for the joints');
  } else if (product === 'organizer' || product === 'bookend') {
    extras.push(product === 'organizer' ? 'Felt pads for the bottom (optional)' : 'A felt or rubber pad for the foot (optional)');
  } else if (product === 'shelf') {
    extras.push('Screws for the keyholes, or strong double-sided tape');
  } else if (product === 'keychain') {
    extras.push('A split ring or ball chain');
  } else if (product === 'magnet') {
    const G = state.magnet || {}, n = result.pieces.reduce((s, pc) => s + (pc.magnets || 0), 0);
    extras.push(G.magnet === 'tape' ? 'Magnet tape or sheet for the back' : `${n} round neodymium magnet${n > 1 ? 's' : ''}, ${G.magD} × ${G.magT} mm`);
  } else if (['pettag', 'plant', 'gift', 'number'].includes(product)) {
    const G = state[product] || {}, n = result.pieces.reduce((s, pc) => s + (pc.magnets || 0), 0), k = result.pieces.filter(pc => !pc.glued).length;
    if (G.mount === 'hole') extras.push(product === 'gift' ? 'Ribbon or string' : product === 'pettag' ? `${k > 1 ? `${k} split rings` : 'A split ring'} or S-hook, ${G.holeD} mm or thinner` : 'A split ring, hook or string');
    if (G.mount === 'screws') extras.push(`${2 * k} countersunk (flat-head) screws, ${G.screwD} mm, and wall plugs`);
    if (G.mount === 'keyhole') extras.push(`Screws with a head about ${G.headD} mm across, and wall plugs`);
    if (G.mount === 'magnet' && n) extras.push(`${n} round neodymium magnet${n > 1 ? 's' : ''}, ${G.magD} × ${G.magT} mm`);
  } else if (product === 'layered') {
    const L = state.layered || {}, n = result.pieces.reduce((s, pc) => s + (pc.magnets || 0), 0);
    if (L.mount === 'hole') extras.push('Ribbon, string or a nail');
    if (L.mount === 'keyhole') extras.push(`Screws with a head about ${L.headD || 8} mm across, and wall plugs`);
    if (L.mount === 'magnet' && n) extras.push(`${n} round neodymium magnet${n > 1 ? 's' : ''}, ${L.magD} × ${L.magT} mm, and a little super glue`);
  } else if (product === 'birth') {
    const B = state.birth || {};
    if (B.style === 'light') extras.push(`LED lights for inside the tray: a USB LED strip or fairy lights${B.back === 'open' ? '' : ` (the cable goes through the ${B.holeD || 10} mm hole in the back)`}, or a battery puck light`);
    else if (B.mount === 'keyhole') extras.push(`Screws with a head about ${B.headD || 8} mm across, and wall plugs`);
  } else if (product === 'keepsake') {
    const K = state.keepsake || {};
    extras.push('The keepsake to seal inside: ' + ({ us1c: 'a US penny', us5c: 'a US nickel', us10c: 'a US dime', us25c: 'a US quarter', us50c: 'a US half dollar', uk1p: 'a UK 1p', uk2p: 'a UK 2p', gbp1: 'a UK £1 coin', eu1c: 'a 1 euro cent coin', eu1: 'a 1 euro coin', eu2: 'a 2 euro coin', tooth: 'a baby tooth' }[K.treasure] || `something up to ${K.treasure === 'round' ? `${K.tD} mm across` : `${K.tW} mm wide`} and ${K.tT} mm thick`));
    if (K.mount === 'hole') extras.push('A split ring, ball chain or cord');
  } else if (product === 'secret') {
    const L = state.secret || {};
    extras.push(L.stand === 'lightbase' ? `A battery puck light about ${L.puckD} mm across and up to ${L.puckH} mm tall (one with a remote is easiest)` : L.back === 'puck' ? `A battery puck light about ${L.puckD} mm across (one with a remote is easiest)` : L.back === 'cable' ? `A USB LED strip or battery fairy lights (the cable goes through the ${L.holeD} mm hole)` : L.back === 'closed' ? 'Battery fairy lights, put inside before the face goes on' : 'A light to stand it in front of: an LED strip or puck light');
    extras.push('A little super glue for the face');
  } else if (product === 'projector') {
    extras.push('A phone with a torch, or one small bright LED');
  } else if (product === 'sprinkler') {
    extras.push('A drinks bottle with the short modern neck (PCO 1881): most soda and water bottles');
  } else if (product === 'party' && state.party?.topper) {
    extras.push('Cling film or drinking straws for the cake topper prongs (PLA is not food-safe)');
  }
  if (pieces.some(p => p.glued)) extras.push('A little super glue for the press-in / glue-on pieces');

  // ---- printing
  const print = [];
  print.push(`Open this file in Bambu Studio. It is set up for the ${printerName}${printer?.brand === 'Bambu Lab' ? ', with the printer profile already chosen' : ''}.`);
  if (plates.length > 1 && !ams) print.push(`There ${plates.length === 1 ? 'is 1 plate' : `are ${plates.length} plates`}. Print them one at a time, loading the filament listed for each plate first.`);
  else if (plates.length > 1) print.push(`There are ${plates.length} plates. Slice all plates and print them one after another.`);
  if (ams) print.push('Some pieces use several colours. Load the colours into the AMS in the order of the filament list in Bambu Studio (or re-map them on the Prepare tab).');
  for (const p of swapStops) print.push(`Plate ${p.plate + 1}: this design has more colours than the AMS holds, so the printer pauses at ${p.z.toFixed(2)} mm. ${p.swaps.map(w => `Take out the ${colorText(w.out)} spool and put ${colorText(w.in)} in the same slot`).join('. ')}. Then press Resume. Bambu Studio shows that part in the old spool's colour; it prints in the new one.`);
  if (pauses.length) print.push(`The printer pauses ${pauses.length === 1 ? 'once' : pauses.length + ' times'} for a filament change (see the list below). When it stops, unload the filament, load the next colour and press Resume.`);
  for (const m of magnetStops) print.push(`Plate ${m.plate + 1}: the printer pauses at ${m.z.toFixed(2)} mm, just before the layer that closes the magnet holes. Drop a magnet into each hole (${m.n} per magnet; all facing the same way, so they stick to the fridge), then press Resume.`);
  print.push(supports ? 'Supports are already switched on only for the pieces that need them. Everything else prints without supports.' : 'Every piece is already turned the best way up and prints without supports.');
  print.push('PLA is fine for everything. 0.2 mm layers and the default 15% infill work well.');

  // ---- putting it together
  const build = [];
  const names = rows.map(r => r.name.toLowerCase());
  if (product === 'lamp') {
    if (L.base.style === 'block') build.push('Press the LED puck into the pocket on top of the base, light side up, and lead the cable out through the slot.');
    else {
      build.push('Drop the LED puck into the puck ring, light side up, with the cable in the slot.');
      build.push('Push the ring up into the base plate from below and turn it to lock. The ring is the foot.');
    }
    if (names.some(n => n.includes('glow'))) build.push('Stand the glow diffuser on the base, around the light.');
    build.push('Slide the patterned sleeve down over it until it sits on the base.');
    if (names.some(n => /^(top|cap|lid)\b/.test(n))) build.push('Press the top onto the sleeve. No glue or tools needed.');
    build.push('Switch on and enjoy. If a fit is too tight or loose, change "Clearance between parts" and print that part again.');
  } else if (product === 'sign') {
    if (pieces.some(p => /\b[A-Z]\d+$/.test(p.name))) build.push(`The sign is split into pieces to fit the bed (named by row letter and column number, like A1, A2). Lay them out in order and ${state.joints?.type === 'straight' ? 'glue the edges together' : 'slide the joints together'}.`);
    if (state.assembly?.mode === 'pieces' && pieces.length > 1) build.push('Press each name and decoration into its matching pocket in the letter. The pockets are shaped like the pieces, so each one only fits in its own place. Add a drop of super glue if a piece is loose.');
    if (state.style === 'led') build.push('Fit the LED strip or fairy lights inside the hollow letter, then press the diffuser face on.');
    if (state.led?.mode === 'wall') build.push('Glue the wall spacer centred on the back of the sign (super glue or strong double-sided tape). Peel the backing off the LED strip and wrap it once round the outside of the spacer, LEDs facing outwards, starting and ending at the bottom so the cable drops straight down. Hang the sign on the screws through the keyholes in the spacer.');
    if (state.led?.mode === 'halo') build.push('Stick the LED strip into the groove on the back and lead the cable through the channel.');
    if (state.led?.mode === 'puck') build.push('Press the puck light into the round pocket on the back.');
    if (result.pieces.some(pc => pc.asm?.base)) build.push('Slide the sign into the slot in the stand.');
    const mt = state.mount || {};
    if (mt.type === 'magnets') build.push('Push (or glue) the magnets into the pockets on the back.');
    if (mt.type === 'keyhole') build.push('Put the screws in the wall at the same spacing as the keyholes, leaving the heads out about 4 mm, and hang the sign on them.');
    if (mt.type === 'holes') build.push('Hang the sign on screws or nails through the holes.');
    if (!build.length) build.push('Nothing to assemble: it comes off the bed ready to use.');
  } else {
    const ITEM_STEPS = {
      organizer: ['Glue on or press in any separate letters (pieces marked "glue on" or "press in").', 'Stick felt pads underneath so it does not slide.'],
      shelf: ['Hang each letter on one or two screws through the keyholes, or use strong double-sided tape.', 'Put the letters up in order and check they are level before you load the shelves.'],
      rain: [state.rain?.frame === 'arch' ? (state.rain?.postsIn === 'pot' ? 'Set the pot in the base tray and push the pillars into the sockets on the sides of the pot.' : 'Set the pot in the base tray and push the pillars into the sockets either side.') + ' Slide the ears of the dish (or shade) onto the pillars\' narrow tops, then push the ends of the frame top into the ears from above.' : 'Set the pot in the base tray. Push the stand\'s bottom end into the slot behind the pot, then push the cloud\'s sleeve down onto its top end.', 'Pour water into the cloud: it rains onto the plant. Extra water runs through the pot into the tray.'],
      pot: ['If there is a saucer, set the pot in it.', 'For a real plant that gets watered, print in PETG.'],
      bookend: ['Slide the foot under the first (or last) book; the books hold it in place.', 'Add a felt pad under the foot so it does not slide.'],
      keychain: ['Thread a split ring or ball chain through the hole.', ...(state.keychain?.charm && state.keychain.charm !== 'none' ? ['Open a small jump ring with two pliers, hook it through the hole at the end of the name and the hole in the charm, and twist it shut.'] : [])],
      magnet: [state.magnet?.magnet === 'pocket' ? 'Glue a magnet into each pocket on the back with a drop of super glue.' : state.magnet?.magnet === 'tape' ? 'Stick magnet tape across the back.' : 'Nothing to put together: the magnets are sealed inside.'],
      pettag: [state.pettag?.mount === 'hole' ? 'Open the split ring and thread it through the hole, then onto the collar ring.' : 'Fix the tag to the collar.'],
      plant: [state.plant?.mount === 'stake' ? 'Push each stake into the soil by the label, not the tip; water hard soil first.' : 'Set each label in place.'],
      gift: ['Thread ribbon or string through the hole and tie it round the present.'],
      number: [state.number?.mount === 'screws' ? 'Hold it level on the wall, mark through the holes, drill and plug, then screw it on with flat-head screws.' : state.number?.mount === 'keyhole' ? 'Mark the slot centres on the wall, put in two screws leaving about 4 mm sticking out, and hang it on them; slide it down to lock.' : state.number?.mount === 'stake' ? 'Push the stakes into the lawn or bed; water hard soil first.' : 'Fix it with outdoor double-sided tape or glue.'],
      layered: [state.layered?.mount === 'stand' ? 'Slide the flat bottom edge of the plaque into the slot of the stand; it leans back a little.' : state.layered?.mount === 'keyhole' ? 'Put two screws in the wall at the slots\' spacing, leaving about 4 mm sticking out, and hang it on them.' : state.layered?.mount === 'magnet' ? 'Glue a magnet into each pocket on the back, all facing the same way.' : state.layered?.mount === 'hole' ? 'Thread a ribbon through the hole, or hang it on a nail.' : 'Nothing to put together: lean it on a plate stand or stick it up with tape.'],
      birth: [state.birth?.style === 'light' ? 'Press each piece into its pocket on the face, then put the lights in the tray and glue the face onto the tray\'s rim.' : 'Press each piece into its pocket (pieces marked "press in"), the cards first and the name and animal last.', state.birth?.style === 'light' ? 'Use warm white LEDs: the face glows and the pieces show as shapes in front of it.' : 'It stands on its flat bottom on a shelf or dresser.'],
      keepsake: ['Nothing to put together: the keepsake is sealed inside while it prints.', state.keepsake?.mount === 'hole' ? 'Thread a split ring, ball chain or cord through the hole.' : 'Stand it on a shelf or set it in a frame.'],
      secret: [state.secret?.stand === 'lightbase' ? 'Switch the puck light on, stand it on the table and set the light base over it.' : 'Put the lights in the tray' + (state.secret?.back === 'cable' ? ' and run the cable out through the hole.' : state.secret?.back === 'puck' ? ': push the puck light into the hole low in the back.' : '.'),
        'Set the face on the tray so the pegs go into the holes in its back, then glue it on round the rim.',
        ...(state.secret?.stand === 'lightbase' ? ['Stand the lamp in the recess on top of the base, over the opening.'] : state.secret?.stand === 'foot' ? ['Stand the lamp in the recess of the foot; a drop of glue makes it permanent.'] : []),
        'Switch the light on in a dark room to see the message.'],
      projector: ['Turn the room light off and put your phone on its back with the torch on.', 'Stand the projector over the torch, with the torch near the middle. The name appears on the ceiling.'],
      sprinkler: ['Fill the bottle, screw the cap on, and turn the bottle over to water.', 'If it is tight or leaks, print it again with a different thread clearance.'],
      party: ['Press each text piece into the pocket in its backing (pieces marked "press in"); a small drop of super glue makes it permanent.', 'Slide the tongue under each place card and table number into the slot of its stand.', 'Wrap the cake topper prongs in cling film or slide them into straws, then push the topper into the cake.'],
    };
    if (product !== 'party' && pieces.some(p => p.glued)) build.push('Press or glue the separate pieces onto the front. A small drop of super glue makes them permanent.');
    build.push(...(ITEM_STEPS[product] || []).filter(s => pieces.some(p => p.glued) || !/glue on|press in/.test(s)));
  }

  const set = ['keychain', 'party', 'magnet', 'pettag', 'plant', 'gift', 'number', 'keepsake'].includes(product) && pieces.length > 1; // a set of separate keychains has no single finished size
  if (set) overall = null;
  const [W, D, H] = overall || [0, 0, 0];
  const summary = `${set ? (product === 'party' ? `Party set of ${pieces.length} pieces` : product === 'magnet' ? `${pieces.length} fridge magnets` : ['pettag', 'plant', 'gift', 'number', 'keepsake'].includes(product) ? `${pieces.filter(p => !p.glued).length} ${PRODUCT[product].toLowerCase()}s` : `${pieces.length} keychains`) : PRODUCT[product] || 'Design'} made with CreateForPrint. ${pieces.length} printed piece${pieces.length > 1 ? 's' : ''} on ${plates.length} plate${plates.length > 1 ? 's' : ''}, ${slots.length} filament colour${slots.length > 1 ? 's' : ''}.` +
    (W ? ` Finished size about ${mm(W)} × ${mm(D)} × ${mm(H)} mm (${inch(W)} × ${inch(D)} × ${inch(H)} in, ${dims}).` : '');
  const plateList = plates.map(n => ({
    plate: n,
    pieces: rows.filter(r => r.plates.includes(n)).map(r => r.name + (r.count > 1 ? ` ×${r.count}` : '')),
    colors: [...new Set(rows.filter(r => r.plates.includes(n)).flatMap(r => r.colors))],
  }));
  const profileTitle = `${printerName} · 0.2 mm layers · ${supports ? 'supports where needed' : 'no supports'}${ams ? ' · AMS' : pauses.length ? ' · filament-change pauses' : ''}`;
  return {
    title, product: PRODUCT[product] || 'Design', summary, dims, printerName, overall, rows, plates: plateList,
    colors: slots.map(s => ({ hex: s.color, name: colorName(s.color) })),
    pauses: pauses.map(p => ({ plate: p.plate + 1, z: p.z, color: p.color })), extras, print, build, profileTitle, lic,
    marked: result.pieces.filter(pc => pc.marked).map(pc => pc.label),
  };
}

// ------------------------------------------------------------------ HTML for the Project tab
const he = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function guideHTML(g) {
  const li = a => `<ul>${a.map(x => `<li>${he(x)}</li>`).join('')}</ul>`;
  const ol = a => `<ol>${a.map(x => `<li>${he(x)}</li>`).join('')}</ol>`;
  const parts = g.rows.map(r => `<li><strong>${he(r.name)}${r.count > 1 ? ` ×${r.count}` : ''}</strong>: ${he(sizeText(r.size))}, ${he(r.colors.map(colorText).join(' + '))}, plate ${r.plates.join(', ')}${r.supports ? ', with supports' : ''}</li>`).join('');
  return [
    `<p>${he(g.summary)}</p>`,
    `<h3>What you need</h3>`,
    li([...g.colors.map(c => `${c.name} filament (${c.hex.toUpperCase()})`), ...g.extras]),
    `<h3>Printed parts</h3><ul>${parts}</ul>`,
    `<h3>How to print</h3>`, ol(g.print),
    g.pauses.length ? `<p><strong>Filament changes:</strong></p>` + li(g.pauses.map(p => `Plate ${p.plate}: at ${p.z.toFixed(2)} mm, load ${colorText(p.color)}`)) : '',
    `<h3>Putting it together</h3>`, ol(g.build),
    `<p>The full build guide with pictures is under Assembly Guide on this page.</p>`,
    licHTML(g),
  ].join('');
}
function licLines(g) {
  const l = g.lic, out = [];
  if (l.copyright) out.push(`${l.copyright}. All rights reserved unless stated below.`);
  if (l.text) out.push(l.text);
  if (l.id) out.push(`Design ID: ${l.id}${g.marked.length && l.mark ? `. The pieces carry a small "${l.mark} #${l.id}" mark on their hidden side (${g.marked.join(', ')}).` : '.'}`);
  return out;
}
function licHTML(g) { const a = licLines(g); return a.length ? `<h3>${g.lic.text || g.lic.copyright ? 'Licence' : 'Design ID'}</h3>${a.map(x => `<p>${he(x)}</p>`).join('')}` : ''; }
export function profileHTML(g) {
  return `<ul>${[
    `Set up for the ${g.printerName}`,
    ...g.plates.map(p => `Plate ${p.plate}: ${p.pieces.join(', ')} (${p.colors.map(colorName).join(' + ')})`),
    ...g.pauses.map(p => `Pause on plate ${p.plate} at ${p.z.toFixed(2)} mm for ${colorName(p.color)}`),
  ].map(x => `<li>${he(x)}</li>`).join('')}</ul>`;
}

// ------------------------------------------------------------------ PDF build guide
// pictures: [{ caption, jpeg: dataURL, w, h }]
export async function guidePDF(g, pictures) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const PW = 210, PH = 297, M = 16, TW = PW - 2 * M;
  let y = M;
  const ink = () => doc.setTextColor(30, 34, 40);
  const soft = () => doc.setTextColor(95, 102, 112);
  const room = need => { if (y + need > PH - M) { doc.addPage(); y = M; } };
  const para = (t, size = 10.5, gap = 1.6) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(size); ink();
    const lines = doc.splitTextToSize(t, TW);
    for (const l of lines) { room(size * 0.45); doc.text(l, M, y + size * 0.35); y += size * 0.45; }
    y += gap;
  };
  const heading = (t, keep = 0) => { room(16 + keep); y += 3; doc.setFont('helvetica', 'bold'); doc.setFontSize(14); ink(); doc.text(t, M, y + 5); y += 8; doc.setDrawColor(56, 189, 248); doc.setLineWidth(0.6); doc.line(M, y, M + 24, y); y += 4; };
  const list = (items, numbered) => {
    doc.setFontSize(10.5);
    items.forEach((t, i) => {
      const lab = numbered ? `${i + 1}.` : '•';
      const lines = doc.splitTextToSize(t, TW - 8);
      room(lines.length * 4.8 + 1);
      doc.setFont('helvetica', 'bold'); ink(); doc.text(lab, M + 1, y + 3.7);
      doc.setFont('helvetica', 'normal');
      lines.forEach((l, k) => doc.text(l, M + 8, y + 3.7 + k * 4.8));
      y += lines.length * 4.8 + 1.6;
    });
    y += 1;
  };
  const swatch = (hex, x, yy) => { const [r, gg, b] = rgb(hex); doc.setFillColor(r, gg, b); doc.setDrawColor(150, 150, 150); doc.setLineWidth(0.2); doc.circle(x, yy, 1.8, 'FD'); };
  const picture = (p, maxH) => {
    const ar = p.h / p.w; let w = TW, h = w * ar;
    if (h > maxH) { h = maxH; w = h / ar; }
    room(h + 8);
    doc.addImage(p.jpeg, 'JPEG', M + (TW - w) / 2, y, w, h);
    y += h + 1.5;
    if (p.caption) { doc.setFont('helvetica', 'italic'); doc.setFontSize(9); soft(); doc.text(p.caption, PW / 2, y + 3, { align: 'center' }); y += 5; }
    y += 2;
  };

  // cover
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(56, 140, 200); doc.text('BUILD GUIDE', M, y + 3); y += 6;
  doc.setFontSize(22); ink(); doc.splitTextToSize(g.title, TW).forEach(l => { doc.text(l, M, y + 8); y += 9; }); y += 2;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); soft(); doc.text(g.product, M, y + 4); y += 9;
  const cover = pictures.find(p => p.kind === 'cover');
  if (cover) picture({ ...cover, caption: '' }, 120);
  para(g.summary);

  heading('What you need');
  doc.setFontSize(10.5);
  for (const c of g.colors) { room(6); swatch(c.hex, M + 2.5, y + 2.4); doc.setFont('helvetica', 'normal'); ink(); doc.text(`${c.name} filament  (${c.hex.toUpperCase()})`, M + 8, y + 3.7); y += 6.4; }
  if (g.extras.length) list(g.extras, false);

  heading('Printed parts');
  // table
  const cols = [['Part', 62], ['Size as printed', 50], ['Colour', 46], ['Plate', 20]];
  room(10);
  doc.setFillColor(240, 244, 248); doc.rect(M, y, TW, 7, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); ink();
  let x = M + 2; for (const [t, w] of cols) { doc.text(t, x, y + 4.8); x += w; }
  y += 8;
  doc.setFont('helvetica', 'normal');
  for (const r of g.rows) {
    const name = doc.splitTextToSize(r.name + (r.count > 1 ? `  ×${r.count}` : '') + (r.supports ? '  (supports)' : ''), cols[0][1] - 3);
    const colNames = r.colors.map(colorName).join(' + ');
    const cl = doc.splitTextToSize(colNames, cols[2][1] - 9);
    const hgt = Math.max(name.length, cl.length) * 4.4 + 2.4;
    room(hgt);
    x = M + 2; ink();
    name.forEach((l, k) => doc.text(l, x, y + 3.8 + k * 4.4)); x += cols[0][1];
    doc.text(sizeText(r.size), x, y + 3.8); x += cols[1][1];
    r.colors.slice(0, 3).forEach((c, k) => swatch(c, x + 1.8 + k * 2.4, y + 2.6));
    cl.forEach((l, k) => doc.text(l, x + 3 + Math.min(3, r.colors.length) * 2.4, y + 3.8 + k * 4.4)); x += cols[2][1];
    doc.text(r.plates.join(', '), x, y + 3.8);
    y += hgt; doc.setDrawColor(225, 229, 234); doc.setLineWidth(0.2); doc.line(M, y - 0.8, M + TW, y - 0.8);
  }
  y += 3;
  if (g.overall) para(`Finished size: ${mm(g.overall[0])} × ${mm(g.overall[1])} × ${mm(g.overall[2])} mm  (${inch(g.overall[0])} × ${inch(g.overall[1])} × ${inch(g.overall[2])} in), ${g.dims}.`, 10);

  heading('How to print');
  list(g.print, true);
  if (g.plates.length) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); ink(); room(7); doc.text('Plates', M, y + 3.7); y += 6;
    list(g.plates.map(p => `Plate ${p.plate} (${p.colors.map(colorName).join(' + ')}): ${p.pieces.join(', ')}`), false);
  }
  if (g.pauses.length) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); ink(); room(7); doc.text('Filament changes', M, y + 3.7); y += 6;
    list(g.pauses.map(p => `Plate ${p.plate}: at ${p.z.toFixed(2)} mm, load ${colorName(p.color)} (${p.color.toUpperCase()})`), false);
  }
  const plateShot = pictures.find(p => p.kind === 'plates');
  if (plateShot) picture(plateShot, 85);

  const exploded = pictures.find(p => p.kind === 'exploded');
  heading('Putting it together', exploded ? Math.min(TW * exploded.h / exploded.w, 105) + 10 : 30); // keep the heading with its picture
  if (exploded) picture(exploded, 105);
  list(g.build, true);

  const views = pictures.filter(p => p.kind === 'view');
  if (views.length) {
    const per = 3, w = (TW - 4 * (per - 1)) / per;
    const h = Math.min(60, Math.max(...views.map(p => w * p.h / p.w)));
    heading('Views', h + 8);
    for (let i = 0; i < views.length; i += per) {
      const row = views.slice(i, i + per);
      room(h + 8);
      row.forEach((p, k) => {
        let pw = w, ph = w * p.h / p.w; if (ph > h) { ph = h; pw = ph * p.w / p.h; }
        const px = M + k * (w + 4) + (w - pw) / 2;
        doc.addImage(p.jpeg, 'JPEG', px, y + (h - ph) / 2, pw, ph);
        doc.setFont('helvetica', 'italic'); doc.setFontSize(9); soft(); doc.text(p.caption, M + k * (w + 4) + w / 2, y + h + 4, { align: 'center' });
      });
      y += h + 8;
    }
  }

  const ll = licLines(g);
  if (ll.length) { heading(g.lic.text || g.lic.copyright ? 'Licence' : 'Design ID', 20); for (const x of ll) para(x, 9.5); }

  // footer on every page
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); soft();
    doc.text(`${g.title}${g.lic.id ? ` · Design ID ${g.lic.id}` : ''}${g.lic.copyright ? ` · ${g.lic.copyright}` : ''} · made with CreateForPrint`, M, PH - 8);
    doc.text(`${i} / ${n}`, PW - M, PH - 8, { align: 'right' });
  }
  return new Uint8Array(doc.output('arraybuffer'));
}

// ------------------------------------------------------------------ parts list (opens in Excel / Sheets)
export function guideCSV(g) {
  const q = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  const lines = [['Item', 'Qty', 'Size as printed (mm)', 'Colour', 'Plate', 'Notes']];
  for (const r of g.rows) lines.push([r.name, r.count, r.size ? r.size.map(mm).join(' x ') : '', r.colors.map(colorText).join(' + '), r.plates.join(' '), r.supports ? 'Prints with supports' : r.glued ? 'Press in / glue on' : '']);
  for (const c of g.colors) lines.push([`${c.name} filament`, '', '', c.hex.toUpperCase(), '', 'PLA']);
  for (const e of g.extras) lines.push([e, '', '', '', '', 'Not printed']);
  if (g.lic.id) lines.push([], ['Design ID', g.lic.id], ...(g.lic.copyright ? [['Owner', g.lic.copyright]] : []), ...(g.lic.text ? [['Licence', g.lic.text]] : []));
  return '\ufeff' + lines.map(l => l.map(q).join(',')).join('\r\n') + '\r\n';
}
