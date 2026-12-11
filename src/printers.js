// Printers the user can pick. w × d is the usable bed, h the build height (mm).
// Bambu Lab printers get the Bambu Studio 3MF (with their printer profile); the others are pointed
// at the 3MF for their own slicer, which opens in PrusaSlicer, OrcaSlicer, Creality Print, Cura and so on.
const P = (brand, model, w, d, h, slicer) => ({ brand, model, label: `${brand} ${model} (${w}×${d})`, w, d, h, slicer });
const BAMBU = 'Bambu Studio', PRUSA = 'PrusaSlicer', ORCA = 'OrcaSlicer', CREALITY = 'Creality Print', ELEGOO = 'ElegooSlicer';

export const PRINTERS = {
  // Bambu Lab (these ids have a Bambu Studio profile in src/profiles)
  a2l:    P('Bambu Lab', 'A2L', 330, 320, 325, BAMBU),
  a1:     P('Bambu Lab', 'A1', 256, 256, 256, BAMBU),
  a1mini: P('Bambu Lab', 'A1 mini', 180, 180, 180, BAMBU),
  p1:     P('Bambu Lab', 'P1S / P2S / X1', 256, 256, 256, BAMBU),
  h2d:    P('Bambu Lab', 'H2D / H2S', 325, 320, 325, BAMBU),
  // Prusa Research
  mk4:      P('Prusa', 'MK4S / MK4 / MK3S+', 250, 210, 220, PRUSA),
  coreone:  P('Prusa', 'CORE One', 250, 220, 270, PRUSA),
  prusaxl:  P('Prusa', 'XL', 360, 360, 360, PRUSA),
  mini:     P('Prusa', 'MINI+', 180, 180, 180, PRUSA),
  // Creality
  k1:       P('Creality', 'K1 / K1C / K1 SE', 220, 220, 250, CREALITY),
  k1max:    P('Creality', 'K1 Max', 300, 300, 300, CREALITY),
  k2plus:   P('Creality', 'K2 Plus', 350, 350, 350, CREALITY),
  hi:       P('Creality', 'Hi / Hi Combo', 260, 260, 300, CREALITY),
  ender3v3: P('Creality', 'Ender-3 V3 / V3 SE / V3 KE', 220, 220, 240, CREALITY),
  ender3:   P('Creality', 'Ender-3 / S1 / Pro / V2', 220, 220, 250, CREALITY),
  // Elegoo
  centauri: P('Elegoo', 'Centauri Carbon', 256, 256, 256, ELEGOO),
  neptune4: P('Elegoo', 'Neptune 4 / 4 Pro', 225, 225, 265, ORCA),
  neptune4max: P('Elegoo', 'Neptune 4 Max', 420, 420, 480, ORCA),
  // Anycubic
  kobra3:   P('Anycubic', 'Kobra 3 / Kobra 3 Combo', 250, 250, 260, ORCA),
  kobras1:  P('Anycubic', 'Kobra S1', 250, 250, 250, ORCA),
  // QIDI
  q1pro:    P('QIDI', 'Q1 Pro', 245, 245, 240, ORCA),
  plus4:    P('QIDI', 'Plus4', 305, 305, 280, ORCA),
  // Others
  sv06:     P('Sovol', 'SV06 / SV06 ACE', 220, 220, 250, ORCA),
  ad5m:     P('Flashforge', 'Adventurer 5M / 5M Pro', 220, 220, 220, ORCA),
  voron350: P('Voron', '2.4 350', 350, 350, 330, ORCA),
  voron300: P('Voron', '2.4 300', 300, 300, 280, ORCA),
  custom: { brand: 'Other', model: 'Custom size', label: 'Custom size', w: 250, d: 250, h: 250, slicer: ORCA },
};

export const isBambu = id => PRINTERS[id]?.brand === 'Bambu Lab';
// The slicer to name on the export buttons for this printer.
export const slicerOf = id => (PRINTERS[id] || PRINTERS.custom).slicer;
