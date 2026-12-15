// Printers the user can pick. w × d is the usable bed, h the build height (mm).
// Bambu Lab printers get the Bambu Studio 3MF (with their printer profile); the others are pointed
// at the 3MF for their own slicer, which opens in PrusaSlicer, OrcaSlicer, Creality Print, Cura and so on.
//
// mc says how the printer does more than one colour in one print:
//   changer  one nozzle fed by a filament changer (AMS, CFS, ACE, MMU, CANVAS, IFS, QIDI Box): it swaps the
//            filament and purges the old colour into a waste tower, so every change costs time and plastic
//   tools    a tool changer or several nozzles (Prusa XL, INDX, Snapmaker U1): each colour has its own
//            nozzle, so there is little purge
//   idex     two independent heads: two colours
//   none     one head and no changer: other colours print as fit-together pieces or with a pause to swap
// n is how many colours it does in one print with one unit; opt means the changer is sold separately
// (or in a "Combo"), so the user says whether they have it.
const P = (brand, model, w, d, h, slicer, mc = NONE) => ({ brand, model, label: `${brand} ${model} (${w}×${d})`, w, d, h, slicer, mc });
const BAMBU = 'Bambu Studio', PRUSA = 'PrusaSlicer', ORCA = 'OrcaSlicer', CREALITY = 'Creality Print', ELEGOO = 'ElegooSlicer', SNAP = 'Snapmaker Orca';
const NONE = { type: 'none', n: 1 };
const ch = (sys, n = 4, opt = true) => ({ type: 'changer', sys, n, opt });

export const PRINTERS = {
  // Bambu Lab (these ids have a Bambu Studio profile in src/profiles)
  a2l:    P('Bambu Lab', 'A2L', 330, 320, 325, BAMBU, ch('AMS')),
  a1:     P('Bambu Lab', 'A1', 256, 256, 256, BAMBU, ch('AMS lite')),
  a1mini: P('Bambu Lab', 'A1 mini', 180, 180, 180, BAMBU, ch('AMS lite')),
  p1:     P('Bambu Lab', 'P1S / P2S / X1', 256, 256, 256, BAMBU, ch('AMS')),
  h2d:    P('Bambu Lab', 'H2D / H2S / H2C', 325, 320, 325, BAMBU, ch('AMS')),
  // Prusa Research
  mk4:      P('Prusa', 'MK4S / MK4 / MK3S+', 250, 210, 220, PRUSA, ch('MMU3', 5)),
  coreone:  P('Prusa', 'CORE One / One+', 250, 220, 270, PRUSA, ch('MMU3', 5)),
  coreindx: P('Prusa', 'CORE One+ INDX', 248, 205, 270, PRUSA, { type: 'tools', sys: 'INDX tool changer', n: 4, opt: false }),
  coreonel: P('Prusa', 'CORE One L', 300, 300, 330, PRUSA),
  prusaxl:  P('Prusa', 'XL', 360, 360, 360, PRUSA, { type: 'tools', sys: 'extra tool heads', n: 5, opt: true }),
  mini:     P('Prusa', 'MINI+', 180, 180, 180, PRUSA),
  // Snapmaker
  u1:       P('Snapmaker', 'U1', 270, 270, 270, SNAP, { type: 'tools', sys: 'four tool heads', n: 4, opt: false }),
  j1s:      P('Snapmaker', 'J1 / J1s', 300, 200, 200, SNAP, { type: 'idex', sys: 'two heads', n: 2, opt: false }),
  // Creality
  k2:       P('Creality', 'K2 / K2 Combo', 260, 260, 260, CREALITY, ch('CFS')),
  k2pro:    P('Creality', 'K2 Pro / K2 Pro Combo', 300, 300, 300, CREALITY, ch('CFS')),
  k2plus:   P('Creality', 'K2 Plus / K2 Plus Combo', 350, 350, 350, CREALITY, ch('CFS')),
  hi:       P('Creality', 'Hi / Hi Combo', 260, 260, 300, CREALITY, ch('CFS-C')),
  k1:       P('Creality', 'K1 / K1C / K1 SE', 220, 220, 250, CREALITY),
  k1max:    P('Creality', 'K1 Max', 300, 300, 300, CREALITY),
  ender3v3: P('Creality', 'Ender-3 V3 / V3 SE / V3 KE', 220, 220, 240, CREALITY),
  ender3:   P('Creality', 'Ender-3 / S1 / Pro / V2', 220, 220, 250, CREALITY),
  // Elegoo
  cc2:      P('Elegoo', 'Centauri Carbon 2', 256, 256, 256, ELEGOO, ch('CANVAS')),
  centauri: P('Elegoo', 'Centauri Carbon', 256, 256, 256, ELEGOO),
  neptune4: P('Elegoo', 'Neptune 4 / 4 Pro', 225, 225, 265, ORCA),
  neptune4max: P('Elegoo', 'Neptune 4 Max', 420, 420, 480, ORCA),
  // Anycubic
  kobra3:   P('Anycubic', 'Kobra 3 / Kobra 3 Combo', 250, 250, 260, ORCA, ch('ACE Pro')),
  kobras1:  P('Anycubic', 'Kobra S1 / S1 Combo', 250, 250, 250, ORCA, ch('ACE Pro')),
  kobras1max: P('Anycubic', 'Kobra S1 Max', 350, 350, 350, ORCA, ch('ACE Pro')),
  // QIDI
  q2:       P('QIDI', 'Q2 / Q2 Combo', 270, 270, 256, ORCA, ch('QIDI Box')),
  plus4:    P('QIDI', 'Plus4', 305, 305, 280, ORCA, ch('QIDI Box')),
  q1pro:    P('QIDI', 'Q1 Pro', 245, 245, 240, ORCA),
  // Flashforge
  ad5x:     P('Flashforge', 'AD5X', 220, 220, 220, ORCA, ch('IFS', 4, false)),
  ad5m:     P('Flashforge', 'Adventurer 5M / 5M Pro', 220, 220, 220, ORCA),
  // Sovol
  sv08max:  P('Sovol', 'SV08 Max', 500, 500, 500, ORCA),
  sv08:     P('Sovol', 'SV08', 350, 350, 345, ORCA),
  sv06:     P('Sovol', 'SV06 / SV06 ACE', 220, 220, 250, ORCA),
  // Voron (self-built)
  voron350: P('Voron', '2.4 350', 350, 350, 330, ORCA),
  voron300: P('Voron', '2.4 300', 300, 300, 280, ORCA),
  custom: { brand: 'Other', model: 'Custom size', label: 'Custom size', w: 250, d: 250, h: 250, slicer: ORCA, mc: { type: 'changer', sys: 'filament changer', n: 4, opt: true } },
};

export const isBambu = id => PRINTERS[id]?.brand === 'Bambu Lab';
// The slicer to name on the export buttons for this printer.
export const slicerOf = id => (PRINTERS[id] || PRINTERS.custom).slicer;
// Can this printer, as the user has it, print several colours in one go?
export const multiColour = fit => {
  const mc = (PRINTERS[fit?.printer] || PRINTERS.custom).mc || NONE;
  return mc.type !== 'none' && (!mc.opt || fit.changer !== false);
};
// How many colours are loaded at once: one unit, unless the user has said they have more.
export const coloursLoaded = fit => {
  const mc = (PRINTERS[fit?.printer] || PRINTERS.custom).mc || NONE;
  return fit.maxColors >= 8 && mc.type === 'changer' ? fit.maxColors : mc.n;
};
export const changerName = fit => ((PRINTERS[fit?.printer] || PRINTERS.custom).mc || NONE).sys || 'printer';
// One line on how the printer does colour, for the Printer tab and the "How it prints" sections.
export function colourNote(fit) {
  const p = PRINTERS[fit?.printer] || PRINTERS.custom, mc = p.mc || NONE, name = fit?.printer === 'custom' ? 'Your printer' : `The ${p.model}`;
  if (mc.type === 'none') return `${name} has one nozzle and no filament changer, so it prints one colour at a time. Designs in more colours print as fit-together pieces, or the printer pauses so you can swap the spool.`;
  if (mc.type === 'tools') return `${name} has ${mc.sys === 'four tool heads' ? 'four tool heads' : `${mc.sys} (${mc.n} colours)`}: each colour prints from its own nozzle, so colour changes are quick and waste little plastic.`;
  if (mc.type === 'idex') return `${name} has two independent heads, so it prints two colours in one go with little waste.`;
  if (!multiColour(fit)) return `${name} has one nozzle. Without the ${mc.sys} it prints one colour at a time: designs in more colours print as fit-together pieces, or the printer pauses so you can swap the spool.`;
  return `${name} has one nozzle fed by the ${mc.sys} (${mc.n} colours per unit). Each colour change swaps the filament and purges the old colour into a small waste tower, so many changes add time and plastic.`;
}
