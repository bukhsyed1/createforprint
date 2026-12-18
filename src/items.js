// The personalised products besides the sign and the lamp. Each keeps its own design in state[id],
// so switching between products never loses a design. Pure data: used by the app and the worker.

export const ITEM_IDS = ['organizer', 'shelf', 'pot', 'bookend', 'keychain', 'magnet', 'pettag', 'plant', 'gift', 'number', 'layered', 'party', 'birth', 'rain'];
// flat plaques built by one builder: they share every design, shape, edge, colour and print option
export const PLAQUES = ['magnet', 'pettag', 'plant', 'gift', 'number'];
export const isItem = p => ITEM_IDS.includes(p);

// Every product the app makes, in the order the product picker shows them.
export const PRODUCTS = {
  sign:      { label: 'Name sign',      short: 'Sign',      emo: '🔤', desc: 'A big letter or shape with names and decorations, for the wall, a desk or a door.' },
  lamp:      { label: 'LED lamp',       short: 'Lamp',      emo: '🏮', desc: 'A patterned table lamp for the Bambu Lab LED lamp kit, with your own text.' },
  organizer: { label: 'Desk organizer', short: 'Organizer', emo: '🗂️', desc: 'Big name letters in front of a box with compartments for pens, makeup or remotes.' },
  shelf:     { label: 'Letter shelf',   short: 'Shelf',     emo: '🚗', desc: 'Hollow wall letters with shelves for toy cars, figures or treasures. One letter per print.' },
  pot:       { label: 'Pen or plant pot', short: 'Pot',     emo: '🪴', desc: 'A round or angular cup with a name around it. Plant pots get a drain hole and a saucer.' },
  bookend:   { label: 'Bookends',       short: 'Bookends',  emo: '📚', desc: 'A pair of bookends shaped as letters, or panels with a name on the outside.' },
  magnet:    { label: 'Fridge magnets', short: 'Magnet', emo: '🧲', desc: 'A name, a monogram or an icon with words, with the magnet hidden inside.' },
  keychain:  { label: 'Keychains',      short: 'Keychain',  emo: '🔑', desc: 'Name keychains. Type a list of names to make a whole set on one plate.' },
  pettag:    { label: 'Pet tags',       short: 'Pet tag',   emo: '🐾', desc: 'A collar tag with your pet\'s name on the front and your phone number on the back.' },
  rain:      { label: 'Rain cloud planter', short: 'Rain planter', emo: '🌧️', desc: 'A plant pot under a little cloud: pour water into the cloud and it rains on the plant.' },
  plant:     { label: 'Plant labels',   short: 'Plant label', emo: '🌱', desc: 'Garden and pot markers on a stake. Type a list of plants to make a whole set.' },
  gift:      { label: 'Gift tags',      short: 'Gift tag',  emo: '🎁', desc: 'Name tags with a hole for ribbon. Type a list of names for every present.' },
  layered:   { label: 'Layered plaque', short: 'Layered', emo: '🧁', desc: 'Your words in a heart, circle or arch, built up in stacked colour layers with little motifs, like a papercut shadow box.' },
  number:    { label: 'House & shop numbers', short: 'Number', emo: '🏠', desc: 'A house number or shop sign with a street or business name, with screw holes, keyhole slots or a yard stake.' },
  birth:     { label: 'Birth sign', short: 'Birth sign', emo: '🧸', desc: 'A big first letter with the baby\'s name, a little animal, and the date, time, length and weight of the birth.' },
  party:     { label: 'Cake topper & party set', short: 'Party', emo: '🎂', desc: 'A cake topper, place cards and table numbers in one matching style, for birthdays and weddings.' },
};

// a short file name for the current item: "organizer_Karsyn"
export function itemTitle(st) {
  const o = st[st.product] || {};
  const words = st.product === 'bookend' ? `${o.left}_${o.right}` : st.product === 'keychain' ? (o.names || '').split(/[\n,]+/)[0] : st.product === 'party' ? o.topMain : st.product === 'birth' ? o.name : st.product === 'magnet' || st.product === 'layered' ? o.line1 : PLAQUES.includes(st.product) ? (o.names || '').split('\n')[0] : o.text;
  return (st.product + '_' + (words || '').trim()).replace(/\W+/g, '_').replace(/_+$/, '');
}

export const RAINBOW =['#e8505b', '#f2c230', '#4fa3e0', '#7ec850', '#9b6dd6', '#f28c38', '#f49ac1', '#00a5a8'];

// One-colour decoration for every item: off by default, and the same colour as the item unless changed.
const deco = (type = 'none', size = 1) => ({ type, size, color: '', where: 'end' });

// Everything a plaque can do: what it shows, its shape and edge, how it hangs, and its colours.
const plaque = patch => ({
  kind: 'text', names: '', line2: '', icon: 'heart', iconSize: 1, iconAt: 'top', font: 'fredoka-700', font2: '', textH: 10, line2Ratio: 0.45, spacing: 0, bold: 0, bold2: null,
  shape: 'cutout', border: 3, corner: 6, edge: 'none', edgeW: 1.2, thick: 3, raise: 1, copies: 1,
  mount: 'none', holeAt: 'top', holeD: 4.5, holeRim: 2.4, holeIn: false, stakeL: 80, stakeW: 8, stakes: 0, screwD: 4, headD: 8, shankD: 4,
  magnet: 'inside', magD: 10, magT: 2, magN: 0, seal: 2, tol: 0.15,
  back: '', backH: 4, backFont: 'fredoka-700', backDepth: 0.6,
  logo: null, logoW: 30, logoOpt: { threshold: 0.5, invert: false, detail: 0.6 }, pocket: 1.2, pocketTol: 0.1,
  color: '#ffffff', textColor: '', iconColor: '', edgeColor: '', printMode: 'noams',
  ...patch,
});
export function defaultItems() {
  return {
    organizer: {
      text: 'Karsyn', caps: true, font: 'anton', letterH: 82, spacing: 0.6, bold: 0, letterDepth: 14,
      nameStyle: 'front', raise: 2,
      boxH: 66, boxD: 78, cells: 3, wall: 2.4, floor: 2.4, corner: 3, extraW: 0,
      backRow: false, backH: 100, backD: 42, backCells: 2,
      top: 'flat', surface: 'plain', outline: 0, outlineColor: '', cellPlan: 'equal', backStyle: 'box', fuzzy: false,
      holeD: 24, holeDepth: 40, slotW: 20, pocket: 1.6, tol: 0.15,
      color: '#f49ac1', nameColor: '', deco: deco(), printMode: 'noams',
    },
    shelf: {
      text: 'Luca', caps: true, font: 'titan-one', letterH: 300, bold: 0, gap: 8,
      use: 'cars', depth: 45, spacing: 42, shelfT: 3, wall: 3, back: 3,
      layout: 'shelves', cubbyW: 80, bevel: 0, pattern: 'none', patternColor: '',
      keyholes: true, color: '#e8505b', perLetter: true, colors: [...RAINBOW], printMode: 'noams',
    },
    pot: {
      use: 'pen', shape: 'round', dia: 80, height: 100, taper: 1, wall: 2.4, floor: 3, corner: 10, inside: 'open',
      text: 'Ava', font: 'pacifico', textH: 30, style: 'raised', raise: 1.6, pos: 0.5, bold: 0,
      texture: 'smooth', texN: 24, texDepth: 1.6, bands: 'none', profile: 'straight', baseH: 0, baseColor: '',
      face: 'none', faceSize: 1, fuzzy: false,
      drain: true, saucer: true, color: '#7ec850', textColor: '', saucerColor: '', deco: deco(), printMode: 'noams',
    },
    rain: {
      use: 'plant', shape: 'round', dia: 100, height: 90, taper: 1.1, wall: 2.4, floor: 3, corner: 10, inside: 'open',
      text: 'Fern', font: 'pacifico', textH: 24, style: 'raised', raise: 1.6, pos: 0.5, bold: 0,
      texture: 'stones', texN: 26, texDepth: 1.4, bands: 'none', profile: 'straight', baseH: 0, baseColor: '',
      face: 'none', faceSize: 1, fuzzy: false,
      drain: true, saucer: true, color: '#ece7de', textColor: '', saucerColor: '', deco: deco(), printMode: 'noams',
      cloudStyle: 'classic', cloudW: 160, cloudD: 0, cloudGap: 60, cloudText: '', cloudFont: 'fredoka-700', cloudRaise: 1.4, cloudColor: '#ffffff',
      holes: 'scatter', holeD: 1.4, holeN: 24, holeLetter: '', seed: 1, frame: 'cloud', archTop: 'rain', archGap: 110, puckD: 70, dishStyle: 'round', archShape: 'round', postsIn: 'tray',
      stand: 'bolt', standAmp: 22, standW: 16, standT: 10, standTol: 0.25, standColor: '#f2c230', trayH: 14, trayColor: '',
    },
    bookend: {
      shape: 'letter', left: 'A', right: 'Z', caps: true, font: 'titan-one', height: 160, thick: 16,
      footLen: 110, footT: 3.2, panelW: 120, corner: 14, textH: 60, raise: 2, bold: 0, textStyle: 'raised',
      color: '#4fa3e0', textColor: '', deco: deco(), printMode: 'noams', pocket: 3, tol: 0.15,
    },
    keychain: {
      names: 'Emma\nLiam\nNoah', font: 'lobster', textH: 11, spacing: 0, bold: 0, style: 'outline',
      border: 2.6, thick: 2.4, raise: 1.4, ring: 'left', ringD: 4.5, copies: 1,
      color: '#ffffff', textColor: '', midColor: '', deco: deco(), printMode: 'noams',
    },
    magnet: {
      kind: 'text', line1: 'Jessica', line2: '', icon: 'heart', iconSize: 1, iconAt: 'top', font: 'pacifico', font2: '', textH: 16, line2Ratio: 0.45, spacing: 0, bold: 0, bold2: null,
      shape: 'cutout', border: 3, corner: 8, edge: 'none', edgeW: 1.2, thick: 3.6, raise: 1.2, copies: 1,
      magnet: 'inside', magD: 10, magT: 2, magN: 0, seal: 2, tol: 0.15,
      logo: null, logoW: 40, logoOpt: { threshold: 0.5, invert: false, detail: 0.6 }, pocket: 1.2, pocketTol: 0.1,
      color: '#e8505b', textColor: '#ffffff', iconColor: '', edgeColor: '', printMode: 'noams',
    },
    pettag: plaque({ names: 'Buddy', back: '555 0142', font: 'titan-one', textH: 9, shape: 'bone', border: 2, thick: 3.2, raise: 0.8, mount: 'hole', holeAt: 'left', holeD: 4.5, color: '#1f4e79', textColor: '#f2c230', edge: 'line', edgeW: 1 }),
    plant: plaque({ names: 'Basil\nMint\nRosemary\nThyme', font: 'fredoka-700', textH: 9, shape: 'square', corner: 4, border: 2.5, thick: 2.6, raise: 0.8, mount: 'stake', stakeL: 80, stakeW: 8, color: '#5a8f3c', textColor: '#ffffff', iconSize: 0.8 }),
    gift: plaque({ names: 'Emma\nLiam\nNoah', line2: 'Merry Christmas', font: 'pacifico', font2: 'fredoka-700', textH: 10, line2Ratio: 0.4, shape: 'tag', border: 2.5, thick: 2, raise: 0.8, mount: 'hole', holeAt: 'left', holeD: 4, color: '#c0392b', textColor: '#ffffff' }),
    number: plaque({ names: '42', line2: 'Maple Street', font: 'bowlby-one', font2: 'fredoka-700', textH: 60, line2Ratio: 0.22, shape: 'square', corner: 6, border: 8, edge: 'line', edgeW: 2, thick: 5, raise: 2, mount: 'screws', screwD: 4, color: '#2f3640', textColor: '#ffffff' }),
    layered: {
      line1: 'My Wife', line2: 'forever & always', line2At: 'below', line2Shift: 0, font: 'great-vibes', font2: 'dancing-script-700', textH: 19.8, line2Ratio: 0.42, spacing: 0, bold: 0.5, bold2: null,
      shape: 'scallop', corner: 10, frameW: 5, room: 12, layers: 4, baseT: 2.4, layerT: 1.6, textLayers: 0, frameLayers: 0,
      decos: [{ type: 'lflower', layers: 1, size: 2 }, { type: 'heart', layers: 2, size: 0.75 }, { type: 'lbutterfly', layers: 3, size: 2.1 }, { type: 'none', layers: 1, size: 1 }], count: 20, decoSize: 13, tuck: true, gap: 1.4, halo: 1, tilt: 25, seed: 1,
      decoColors: 'layer', decoColor: '', pocket: 1.2, pocketTol: 0.1,
      mount: 'none', holeD: 4, headD: 8, magD: 10, magT: 2, tol: 0.25, standColor: '',
      colors: ['#f7efe8', '#ee8fa6', '#d9486c', '#8e1f3f', '#c9a227', '#f2c230', '#4fa3e0'], printMode: 'noams',
    },
    birth: {
      theme: 'nursery', letter: 'J', font: 'fredoka-700', height: 220, letterTilt: 0, letterBold: 0.06, stretch: 1, autoWide: true, corner: 4, rim: 9,
      name: 'Jasmine', nameFont: 'pacifico', nameCase: 'as', nameCurve: 0, nameTurn: 0, nameScale: 1, nameBold: 0.6, nameSpacing: 0, nameX: 0, nameY: 0, outlineW: 3.5,
      animal: 'teddy', animalSize: 1, animalX: 0, animalY: 0,
      day: 17, month: 11, year: 2026, hour: 11, minute: 41, timeFmt: '12', timeText: 'auto',
      units: 'us', lenCm: 50, weightG: 3135, lenIn: 19.5, lb: 6, oz: 15, headIn: 0, headCm: 0, dateFmt: 'mdy',
      cardSize: 1, gap: 3, swapSides: false, sprinkles: 8, sprinkleSize: 1, seed: 1, sprinkleA: '', sprinkleB: '',
      feature: 'none', featureSize: 1, lighthouse: true,
      moves: { date: [0, 0], time: [0, 0], len: [0, 0], wt: [0, 0], head: [0, 0], deco: [0, 0], feature: [0, 0] },
      glow: 'none', glowCell: 9, glowWeb: 1.8,
      style: 'sign', thick: 14, layerT: 1, mount: 'stand', headD: 8,
      faceT: 2, depth: 30, wall: 2.4, back: 'hole', holeD: 10, trayColor: '',
      colors: ['#c6dff3', '#f7c6d3', '#8db8e0', '#4a6a96'], cardColor: '#fdf7f9',
      printMode: 'fit', pocket: 1.2, pocketTol: 0.1,
    },
    party: {
      topper: true, topSmall: 'Happy Birthday', topMain: 'Emma', topW: 150, prongs: 2, prongLen: 60,
      cards: false, names: 'Olivia\nNoah\nAva\nLiam', cardH: 12,
      tables: false, tableLabel: 'Table', tableFrom: 1, tableTo: 8, tableH: 46,
      stands: true, style: 'cutout', font: 'great-vibes', font2: '', smallRatio: 0.5, spacing: 0, bold: 0, border: 2.6, thick: 3, raise: 1.2,
      color: '#f5f0e6', textColor: '#c9a227', standColor: '', deco: deco(), printMode: 'fit', tol: 0.2, pocket: 1.6, pocketTol: 0.1,
    },
  };
}

// The "Overall size" slider: which number it shows, and the settings it scales together.
// Thickness, walls, fits and shelf spacing for toy cars stay as they are.
export const ITEM_SIZE = {
  organizer: { label: 'Height of the whole organizer', dim: 2, range: [30, 320], keys: [['letterH', 20, 320], ['boxH', 20, 320], ['boxD', 30, 300], ['backH', 20, 320], ['backD', 20, 200]] },
  shelf:     { label: 'Height of each letter', dim: null, range: [80, 600], keys: [['letterH', 80, 600]] },
  pot:       { label: 'Height of the pot', dim: 2, range: [30, 320], keys: [['dia', 30, 300], ['height', 30, 320], ['textH', 5, 200], ['corner', 2, 80]] },
  bookend:   { label: 'Height of the bookends', dim: 2, range: [60, 320], keys: [['height', 60, 320], ['footLen', 40, 250], ['panelW', 40, 300], ['textH', 10, 300], ['corner', 2, 80]] },
  keychain:  { label: 'Height of a capital letter', dim: null, range: [5, 30], keys: [['textH', 5, 30]] },
  magnet:    { label: 'Height of a capital letter', dim: null, range: [6, 60], keys: [['textH', 6, 60]] },
  pettag:    { label: 'Height of a capital letter', dim: null, range: [4, 30], keys: [['textH', 4, 30]] },
  plant:     { label: 'Height of a capital letter', dim: null, range: [4, 40], keys: [['textH', 4, 40]] },
  gift:      { label: 'Height of a capital letter', dim: null, range: [4, 40], keys: [['textH', 4, 40]] },
  layered:   { label: 'Height of the first line', dim: null, range: [10, 80], keys: [['textH', 10, 80], ['decoSize', 5, 50], ['room', 4, 60]] },
  number:    { label: 'Height of the numbers', dim: null, range: [20, 200], keys: [['textH', 20, 200]] },
  rain:      { label: 'Height of the pot', dim: null, range: [40, 250], keys: [['height', 40, 250], ['dia', 40, 220], ['textH', 5, 120], ['cloudW', 80, 300], ['cloudGap', 20, 200], ['corner', 2, 80]] },
  birth:     { label: 'Height of the letter', dim: null, range: [120, 400], keys: [['height', 120, 400]] },
  party:     { label: 'Width of the cake topper', dim: null, range: [60, 260], keys: [['topW', 60, 260], ['cardH', 6, 30], ['tableH', 20, 120]] },
};

export const SHELF_USES = {
  cars:     { label: 'Toy cars (1:64)', spacing: 42, depth: 45 },
  figures:  { label: 'Figures', spacing: 78, depth: 55 },
  treasure: { label: 'Small treasures', spacing: 34, depth: 35 },
  books:    { label: 'Little books', spacing: 120, depth: 90 },
};

// Templates for the new products, shown in the Templates window next to the signs and lamps.
const T = (product, label, emo, desc, patch) => ({ product, label, emo, desc, make: () => ({ product, [product]: { ...defaultItems()[product], ...patch } }) });
export const ITEM_TEMPLATES = [
  T('organizer', 'Vanity organizer', '💄', 'Tall name letters in front of three compartments.', { nameColor: '#ffffff' }),
  T('organizer', 'Two-tier desk caddy', '🖊️', 'A taller back row for pens, a low front row for clips.', { text: 'Noah', font: 'bowlby-one', color: '#1f4e79', nameColor: '#f2c230', backRow: true, letterH: 60, boxH: 52, cells: 4 }),
  T('organizer', 'Teacher desk tidy', '🍎', 'Raised name on the front of a four-part box.', { text: 'Ms Lopez', caps: false, font: 'fredoka-700', nameStyle: 'raised', boxH: 80, cells: 4, color: '#e8505b', nameColor: '#ffffff', letterH: 34, deco: { type: 'heart', size: 1, color: '', where: 'both' } }),
  T('shelf', 'Toy car letters', '🏎️', 'One colour per letter, with shelves for 1:64 cars.', {}),
  T('shelf', 'Figure shelf', '🦸', 'Deeper shelves spaced for small figures.', { text: 'Max', use: 'figures', spacing: 78, depth: 55, perLetter: false, color: '#1f4e79' }),
  T('pot', 'Name pen cup', '✏️', 'A round pen cup with a script name.', {}),
  T('pot', 'Hexagon plant pot', '🌵', 'Six-sided pot with a drain hole and a saucer.', { use: 'plant', shape: 'hex', text: 'Mia', font: 'fredoka-700', color: '#f5f0e6', dia: 110, height: 95, textH: 16 }),
  T('bookend', 'Initial bookends', '🔠', 'Two big letters that hold up the books.', {}),
  T('bookend', 'Arch bookends', '🌈', 'Arch panels with a raised name on the outside.', { shape: 'arch', left: 'Olivia', right: 'Books', caps: false, font: 'pacifico', textH: 26, color: '#9b6dd6', deco: { type: 'star', size: 1, color: '', where: 'end' } }),
  T('magnet', 'Name magnet', '🧲', 'A script name cut out round its letters, the magnet sealed inside.', {}),
  T('magnet', 'Year magnet', '📅', 'A name with a year under it on a rounded square with a raised edge.', { line1: 'The Parkers', line2: 'EST. 2026', font: 'great-vibes', font2: 'anton', textH: 14, line2Ratio: 0.5, shape: 'square', edge: 'line', color: '#2f3640', textColor: '#f5f0e6' }),
  T('magnet', 'Monogram magnet', '🔠', 'A big first letter with the name under it, on a circle with a double edge.', { kind: 'monogram', line1: 'Amelia', font: 'titan-one', font2: 'pacifico', textH: 14, shape: 'circle', edge: 'double', color: '#f5f0e6', textColor: '#e8505b' }),
  T('magnet', 'Heart magnet', '💗', 'A name on a heart with a dotted edge.', { line1: 'Mia', font: 'pacifico', textH: 14, shape: 'heart', edge: 'dots', color: '#f49ac1', textColor: '#ffffff' }),
  T('magnet', 'Travel souvenir', '✈️', 'An icon over a place and a year, on a luggage tag.', { kind: 'icon', icon: 'sun', line1: 'Maldives', line2: '2026', font: 'lobster', font2: 'anton', textH: 10, shape: 'tag', edge: 'line', color: '#4fa3e0', textColor: '#ffffff' }),
  T('magnet', 'Pet magnet', '🐾', 'A paw beside your pet\'s name, cut out round both.', { kind: 'icon', icon: 'paw', iconAt: 'left', line1: 'Biscuit', font: 'fredoka-700', textH: 14, color: '#8a5a3b', textColor: '#f5f0e6' }),
  T('magnet', 'Christmas magnet set', '🎄', 'A tree over the year, a set of six for gifts.', { kind: 'icon', icon: 'tree', line1: 'Merry Christmas', line2: '2026', font: 'great-vibes', font2: 'anton', textH: 9, shape: 'oval', edge: 'dots', copies: 6, color: '#2e7d4f', textColor: '#ffffff' }),
  T('magnet', 'Tape-back magnet', '🎞️', 'A flat back for magnet tape: thinner and quicker, no pause.', { magnet: 'tape', thick: 2.4, shape: 'square', edge: 'line', line1: 'Home', font: 'titan-one', color: '#f2c230', textColor: '#2f3640' }),
  T('keychain', 'Party favour set', '🎉', 'A list of names, each on its own keychain.', {}),
  T('keychain', 'Heart tag', '💖', 'A rounded tag with a name and a heart.', { names: 'Sophia', style: 'tag', font: 'fredoka-700', color: '#f49ac1', deco: { type: 'heart', size: 1, color: '', where: 'end' } }),
  T('party', 'Birthday cake topper', '🎂', 'A script name under "Happy Birthday", on two prongs.', {}),
  T('party', 'Wedding cake topper', '💍', '"Mr & Mrs" over the couple\'s name, with a heart.', { topSmall: 'Mr & Mrs', topMain: 'Parker', topW: 160, color: '#f5f0e6', deco: { type: 'heart', size: 0.8, color: '', where: 'end' } }),
  T('party', 'Milestone age topper', '🥳', 'A big age with a word above it, in bold letters.', { topSmall: 'Happy', topMain: '30th', font: 'titan-one', bold: 0, smallRatio: 0.42, topW: 140, color: '#e8505b', style: 'bubble', deco: { type: 'star', size: 0.8, color: '', where: 'both' } }),
  T('party', 'Wedding set', '💐', 'Cake topper, place cards and table numbers in one matching style.', { topSmall: 'Mr & Mrs', topMain: 'Parker', topW: 160, cards: true, names: 'Olivia\nNoah\nAva\nLiam\nSophia\nJames', tables: true, tableTo: 6, color: '#f5f0e6', textColor: '#c9a227', deco: { type: 'heart', size: 0.7, color: '', where: 'end' } }),
  T('party', 'Birthday party set', '🎈', 'Topper and name cards for the guests, in bright bold letters.', { topSmall: 'Happy Birthday', topMain: 'Leo', font: 'titan-one', bold: 0, smallRatio: 0.38, style: 'bubble', color: '#4fa3e0', textColor: '#ffffff', cards: true, names: 'Mia\nNoah\nZoe\nEli', cardH: 11 }),
  T('party', 'Table numbers', '🔢', 'Arched table numbers on stands, without the topper.', { topper: false, tables: true, tableTo: 12, style: 'arch', font: 'great-vibes', color: '#2f3640', textColor: '#f5f0e6' }),

  // ---- styled designs
  T('organizer', 'Scalloped vanity caddy', '🐚', 'Scalloped top, a white outline round tall letters.', { text: 'Bella', font: 'titan-one', top: 'scallop', outline: 3, outlineColor: '#ffffff', color: '#f49ac1', letterH: 60, boxH: 50, boxD: 70, cells: 3 }),
  T('organizer', 'Ribbed makeup organizer', '💅', 'Ribbed walls and a gentle arch, like a store-bought caddy.', { text: 'Chloe', caps: false, font: 'pacifico', surface: 'ribs', top: 'arch', color: '#f5f0e6', nameColor: '#c9a227', letterH: 70, boxH: 70, cells: 3, bold: 0 }),
  T('organizer', 'Wavy craft caddy', '🌊', 'A wavy top edge and grooved walls.', { text: 'Leo', font: 'bowlby-one', top: 'wave', surface: 'grooves', color: '#4fa3e0', nameColor: '#ffffff', letterH: 70, boxH: 60, cells: 3, wall: 2.6 }),
  T('organizer', 'Stepped desk tidy', '📐', 'Compartments that step up in the middle, with a back row.', { text: 'Ethan', font: 'anton', top: 'steps', cells: 5, backRow: true, backCells: 3, color: '#2f3640', nameColor: '#f28c38', letterH: 64, boxH: 56 }),
  T('organizer', 'Sticker-style name caddy', '🏷️', 'Letters with a thick contrasting outline, like a sticker.', { text: 'Zoe', font: 'titan-one', outline: 4.5, outlineColor: '#9b6dd6', color: '#ffffff', letterH: 64, boxH: 50, cells: 2, deco: { type: 'star', size: 0.7, color: '', where: 'both' } }),
  T('shelf', 'Cubby letters', '🧱', 'Shelves and upright dividers: one box per toy car.', { text: 'Sam', layout: 'cubbies', cubbyW: 78, bevel: 1.2, letterH: 250 }),
  T('shelf', 'Polka-dot letters', '⚪', 'Pastel letters with raised dots on the back.', { text: 'Ivy', pattern: 'dots', perLetter: false, color: '#f49ac1', bevel: 1.2 }),
  T('shelf', 'Starry night letters', '🌟', 'Navy letters with little stars on the back.', { text: 'Noah', pattern: 'stars', perLetter: false, color: '#1f4e79', patternColor: '#f2c230', use: 'figures', spacing: 78, depth: 55, letterH: 220 }),
  T('shelf', 'Staggered shelves', '🪜', 'Shelves that reach in from alternate sides.', { text: 'Kai', layout: 'stagger', use: 'treasure', spacing: 34, depth: 35, pattern: 'stripes', bevel: 1.2 }),
  T('pot', 'Fluted pen cup', '🏛️', 'Classic fluted column with a rim, like a little pillar.', { texture: 'flutes', texN: 20, texDepth: 1.8, bands: 'rim', text: 'Grace', font: 'great-vibes', color: '#f5f0e6', textH: 26, bold: 0 }),
  T('pot', 'Ribbed planter', '🌿', 'Soft vertical ribs, a foot and a saucer.', { use: 'plant', texture: 'ribs', texN: 30, texDepth: 1.4, bands: 'foot', text: 'Olive', font: 'fredoka-700', color: '#7ec850', dia: 100, height: 90, taper: 1.12, textH: 18 }),
  T('pot', 'Spiral planter', '🌀', 'Ribs that twist as they rise.', { use: 'plant', texture: 'twist', texN: 16, texDepth: 2, text: 'Fern', font: 'lobster', color: '#00a5a8', dia: 100, height: 95, textH: 22 }),
  T('pot', 'Scalloped flower pot', '🌸', 'Deep scallops round the outside, like a flower.', { use: 'plant', texture: 'scallop', texN: 12, texDepth: 3, text: 'Rose', font: 'pacifico', color: '#f49ac1', dia: 105, height: 90, taper: 1.15, textH: 22 }),
  T('pot', 'Diamond pen pot', '💎', 'A faceted, low-poly diamond surface.', { texture: 'diamonds', texN: 14, texDepth: 1.8, text: 'Max', font: 'bowlby-one', color: '#2f3640', textColor: '#f2c230', textH: 20 }),
  T('pot', 'Quilted cup', '🧵', 'A soft quilted pattern all round.', { texture: 'quilted', texN: 16, texDepth: 1.5, text: 'Lily', font: 'pacifico', color: '#9b6dd6', textH: 24 }),
  T('pot', 'Wavy planter', '〰️', 'Ribs that ripple up the pot.', { use: 'plant', texture: 'waves', texN: 18, texDepth: 1.8, bands: 'rim', text: 'Sage', font: 'fredoka-700', color: '#4fa3e0', dia: 100, height: 95, textH: 18 }),
  T('pot', 'Ringed octagon pot', '🛑', 'Eight sides with fine horizontal rings.', { shape: 'octagon', texture: 'rings', texDepth: 1, text: 'Jack', font: 'anton', color: '#e8505b', dia: 100, textH: 13, corner: 4 }),
  T('bookend', 'Cloud bookends', '☁️', 'Puffy cloud panels for a nursery shelf.', { shape: 'cloud', left: 'Sweet', right: 'Dreams', caps: false, font: 'pacifico', textH: 22, color: '#ffffff', textColor: '#4fa3e0', height: 150, panelW: 140 }),
  T('bookend', 'Mountain bookends', '🏔️', 'Mountain peaks with an engraved name.', { shape: 'mountain', left: 'Adventure', right: 'Awaits', caps: true, font: 'anton', textH: 16, textStyle: 'engraved', color: '#2e8b57', height: 160, panelW: 140 }),
  T('bookend', 'Rainbow arch bookends', '🌈', 'An arch with rainbow bands and a name.', { shape: 'rainbow', left: 'Mia', right: 'Reads', caps: false, font: 'fredoka-700', textH: 24, color: '#f28c38', height: 170, panelW: 130 }),
  T('bookend', 'Wave bookends', '🌊', 'A rolling wave top edge.', { shape: 'wave', left: 'Ocean', right: 'Tales', caps: false, font: 'lobster', textH: 22, color: '#00a5a8', panelW: 130 }),
  T('bookend', 'Stepped bookends', '🪜', 'Three steps, modern and simple.', { shape: 'steps', left: 'Read', right: 'More', caps: true, font: 'bowlby-one', textH: 18, color: '#2f3640', textColor: '#f2c230', panelW: 130 }),
  T('bookend', 'Scalloped bookends', '🐚', 'A soft scalloped top.', { shape: 'scallop', left: 'Emma', right: 'Books', caps: false, font: 'great-vibes', textH: 24, color: '#f49ac1', panelW: 130, bold: 0 }),
  T('keychain', 'Bubble names', '🫧', 'A soft, puffy backing round each name.', { names: 'Ava\nMila\nLuna', style: 'bubble', font: 'titan-one', color: '#9b6dd6', textColor: '#ffffff', textH: 10 }),
  T('keychain', 'Cloud keychains', '☁️', 'Every name sits on a little cloud.', { names: 'Ella\nNoah', style: 'cloud', font: 'fredoka-700', color: '#ffffff', textColor: '#4fa3e0', textH: 10 }),
  T('keychain', 'Layered names', '🎨', 'Three layers: backing, a coloured layer, then the name.', { names: 'Harper\nLogan', style: 'layered', font: 'lobster', color: '#ffffff', midColor: '#f49ac1', textColor: '#ffffff', border: 1.8 }),
  T('keychain', 'Initial + name', '🔤', 'A big first letter with the name across it.', { names: 'Ruby\nOwen', style: 'initial', font: 'titan-one', color: '#e8505b', textColor: '#ffffff', textH: 8, bold: 0 }),
  T('keychain', 'Heart badges', '💗', 'Each name on a heart.', { names: 'Amelia\nEva', style: 'heart', font: 'pacifico', color: '#e8505b', textColor: '#ffffff', textH: 8 }),
  T('keychain', 'Round badges', '🔘', 'A round badge with the name across it.', { names: 'Leo\nMia', style: 'circle', font: 'bowlby-one', color: '#f2c230', textColor: '#2f3640', textH: 9 }),
  T('keychain', 'Framed tags', '🖼️', 'A rounded tag with a raised frame.', { names: 'Oliver', style: 'frame', font: 'fredoka-700', color: '#2f3640', textColor: '#ffffff', textH: 10 }),

  // ---- modern planters and pen cups
  T('pot', 'Pleated planter', '🤍', 'Soft rounded edges and fine pleats all round.', { use: 'plant', profile: 'rounded', texture: 'ribs', texN: 72, texDepth: 1.2, text: 'Ivy', font: 'great-vibes', color: '#f5f0e6', dia: 120, height: 85, textH: 24, bold: 0 }),
  T('pot', 'Lattice planter on a base', '🕸️', 'A woven lattice above a smooth base in a second colour.', { use: 'plant', profile: 'barrel', texture: 'lattice', texN: 30, texDepth: 1.4, baseH: 24, baseColor: '#8a8f98', text: 'Monty', font: 'fredoka-700', color: '#3b3f46', textColor: '#8a8f98', dia: 120, height: 100, textH: 16 }),
  T('pot', 'Swirl planter on a base', '🌪️', 'Rounded ribs that sweep round, on a contrasting base.', { use: 'plant', texture: 'swirl', texN: 22, texDepth: 2, baseH: 26, baseColor: '#8a8f98', text: 'Basil', font: 'pacifico', color: '#ffffff', dia: 115, height: 100, textH: 20 }),
  T('pot', 'Knit pot', '🧶', 'Looks like a chunky knitted sweater.', { use: 'plant', texture: 'knit', texN: 16, texDepth: 2.2, text: 'Cosy', font: 'pacifico', color: '#e8505b', textColor: '#ffffff', dia: 110, height: 100, textH: 20 }),
  T('pot', 'Stone planter', '🪨', 'Cracked-stone cells, like a pot made of pebbles.', { use: 'plant', texture: 'stones', texN: 26, texDepth: 1.6, text: 'Terra', font: 'anton', color: '#d9d4c7', dia: 115, height: 95, taper: 1.12, textH: 14, fuzzy: true }),
  T('pot', 'Honeycomb pen cup', '🐝', 'Raised hexagons all round, honey yellow.', { texture: 'honeycomb', texN: 22, texDepth: 1.4, text: 'Honey', font: 'lobster', color: '#f2c230', textColor: '#2f3640', textH: 18 }),
  T('pot', 'Bamboo planter', '🎋', 'Rounded canes with nodes, like a bundle of bamboo.', { use: 'plant', texture: 'bamboo', texN: 20, texDepth: 3, text: 'Zen', font: 'bowlby-one', color: '#a3b18a', dia: 105, height: 115, textH: 14 }),
  T('pot', 'Wabi-sabi bowl', '🍵', 'A round bowl with uneven ripples, like thrown pottery.', { use: 'plant', profile: 'bowl', texture: 'ripples', texN: 22, texDepth: 1.6, text: 'Moss', font: 'great-vibes', color: '#3b3f46', textColor: '#d9d4c7', dia: 125, height: 90, textH: 22, bold: 0, fuzzy: true }),
  T('pot', 'Mesh sphere planter', '🔮', 'A round pot covered in a fine mesh.', { use: 'plant', profile: 'bowl', texture: 'lattice', texN: 40, texDepth: 1.2, text: 'Luna', font: 'fredoka-700', color: '#2f3640', textColor: '#ffffff', dia: 120, height: 100, textH: 14 }),
  T('pot', 'Happy face planter', '😊', 'A smiling cauldron pot with a name under the smile.', { use: 'plant', profile: 'cauldron', face: 'happy', text: 'Sunny', font: 'fredoka-700', color: '#e9dcc7', textColor: '#5b4636', dia: 110, height: 95, textH: 12 }),
  T('pot', 'Sleepy cat pot', '🐱', 'A cat face that dozes on your desk.', { profile: 'rounded', face: 'cat', text: 'Miso', font: 'fredoka-700', color: '#8a8f98', textColor: '#ffffff', dia: 85, height: 90, textH: 12 }),
  T('pot', 'Winking succulent pot', '😉', 'A little barrel pot with a wink.', { use: 'plant', profile: 'barrel', face: 'wink', texture: 'flutes', texN: 28, texDepth: 1.2, text: '', color: '#f49ac1', textColor: '#ffffff', dia: 80, height: 70, textH: 14, faceSize: 1.2, pos: 0.6 }),
  T('pot', 'Ribbed barrel planter', '🛢️', 'A wide barrel with crisp ribs.', { use: 'plant', profile: 'barrel', texture: 'ribs', texN: 44, texDepth: 1.5, text: 'Olive', font: 'anton', color: '#6b8f71', dia: 125, height: 105, textH: 13 }),
  T('pot', 'Fish-scale pot', '🐟', 'Overlapping scales from top to bottom.', { texture: 'scales', texN: 18, texDepth: 1.4, text: 'Finn', font: 'lobster', color: '#00a5a8', textColor: '#ffffff', textH: 20 }),
  T('pot', 'Tulip vase cup', '🌷', 'Narrow at the foot, opening out like a tulip.', { profile: 'tulip', texture: 'flutes', texN: 24, texDepth: 1.4, bands: 'rim', text: 'Rose', font: 'great-vibes', color: '#f49ac1', dia: 85, height: 110, textH: 24, bold: 0 }),

  // ---- desk organizers with mixed compartments
  T('organizer', 'Pen cup trio', '🖊️', 'Three tall round pen cups behind a low front tray.', { text: 'Mia', font: 'titan-one', backRow: true, backStyle: 'cups', backCells: 3, backH: 105, backD: 46, cells: 2, cellPlan: 'equal', letterH: 60, boxH: 45, color: '#a3b18a', nameColor: '#ffffff', outline: 0 }),
  T('organizer', 'Honeycomb desk tidy', '🐝', 'Hexagon pen cups and a front tray, like a honeycomb.', { text: 'Leo', font: 'bowlby-one', backRow: true, backStyle: 'hex', backCells: 4, backH: 110, backD: 40, cells: 3, letterH: 62, boxH: 48, color: '#f2c230', nameColor: '#2f3640' }),
  T('organizer', 'Sticky-note caddy', '🗒️', 'A wide well for sticky notes beside the pen slots.', { text: 'Ava', font: 'fredoka-700', cellPlan: 'notes', cells: 3, boxD: 86, boxH: 55, extraW: 60, letterH: 70, color: '#ffffff', nameColor: '#4fa3e0' }),
  T('organizer', 'Angled office caddy', '📎', 'A sloped top, ribbed walls and two rows of compartments.', { text: 'Office', font: 'anton', top: 'slant', surface: 'ribs', cellPlan: 'grid', cells: 3, boxD: 96, boxH: 80, letterH: 56, color: '#2f3640', nameColor: '#f28c38' }),
  T('organizer', 'Makeup station', '💄', 'A wide middle for palettes, with brush cups behind.', { text: 'Bella', caps: false, font: 'pacifico', cellPlan: 'wide', cells: 3, backRow: true, backStyle: 'cups', backCells: 3, backH: 120, backD: 44, letterH: 70, boxH: 52, extraW: 40, color: '#f5d5dc', nameColor: '#c9a227', bold: 0 }),
  T('organizer', 'Matte stone caddy', '🪨', 'Fuzzy-skin finish that hides layer lines, with two rows.', { text: 'Noah', font: 'titan-one', cellPlan: 'grid', cells: 2, boxD: 90, boxH: 60, letterH: 70, fuzzy: true, color: '#b8b4ab', nameColor: '#3b3f46' }),
  T('organizer', 'Japandi caddy', '🍃', 'Calm sage green, grooved walls and a sloped top.', { text: 'Kai', font: 'bowlby-one', top: 'slant', surface: 'grooves', cells: 4, letterH: 70, boxH: 66, color: '#a3b18a', nameColor: '#f5f0e6', wall: 2.8, deco: { type: 'leaf', size: 0.8, color: '', where: 'end' } }),

  // ---- makeup: lipstick holes, palette slots, tiers and brush cups
  T('organizer', 'Lipstick stadium', '💋', 'Rows of lipstick holes stepping up behind a wide front tray.', { text: 'Sofia', caps: false, font: 'pacifico', bold: 0, cellPlan: 'wide', cells: 3, boxH: 45, letterH: 60, backRow: true, backStyle: 'tiers', backD: 84, backH: 95, holeD: 24, extraW: 30, color: '#f5d5dc', nameColor: '#b76e79' }),
  T('organizer', 'Palette & brush stand', '🎨', 'Upright slots for eyeshadow palettes, with tall brush cups behind.', { text: 'Maya', font: 'titan-one', cellPlan: 'slots', slotW: 20, boxD: 80, boxH: 70, letterH: 72, extraW: 50, backRow: true, backStyle: 'cups', backCells: 3, backH: 140, backD: 44, color: '#ffffff', nameColor: '#e8505b' }),
  T('organizer', 'Lipstick block', '💄', 'A solid block full of lipstick holes, with the name in front.', { text: 'Ruby', font: 'bowlby-one', cellPlan: 'lipstick', holeD: 24, boxD: 84, boxH: 50, letterH: 64, extraW: 20, color: '#2f3640', nameColor: '#e8505b' }),
  T('organizer', 'Nail polish tiers', '💅', 'Big holes on three steps, sized for nail polish bottles.', { text: 'Nails', caps: false, font: 'lobster', bold: 0, cells: 2, boxH: 40, letterH: 56, backRow: true, backStyle: 'tiers', holeD: 40, holeDepth: 25, backD: 130, backH: 80, extraW: 60, color: '#f49ac1', nameColor: '#ffffff' }),
  T('organizer', 'Mascara & liner cup', '👁️', 'Deep narrow holes that keep mascara and eyeliner upright.', { text: 'Lash', font: 'anton', cellPlan: 'lipstick', holeD: 18, boxD: 64, boxH: 90, letterH: 56, extraW: 30, color: '#9b6dd6', nameColor: '#ffffff' }),
  T('organizer', 'Skincare caddy', '🧴', 'Tall, deep compartments for bottles and jars, with ribbed walls.', { text: 'Glow', font: 'bowlby-one', cellPlan: 'wide', cells: 3, boxH: 95, boxD: 110, top: 'arch', surface: 'ribs', letterH: 70, extraW: 90, color: '#e9dcc7', nameColor: '#a3b18a' }),
  T('organizer', 'Glam station', '✨', 'Palette slots in front and lipstick tiers behind: a whole vanity in one.', { text: 'Glam', caps: false, font: 'great-vibes', bold: 0, cellPlan: 'slots', slotW: 22, boxH: 60, boxD: 76, letterH: 70, extraW: 70, backRow: true, backStyle: 'tiers', backD: 84, backH: 100, holeD: 24, color: '#e9c46a', nameColor: '#2f3640' }),

  // ---- more desk organizers
  T('organizer', 'Remote control caddy', '📺', 'Four deep slots for the remotes, next to the sofa.', { text: 'TV', font: 'anton', cells: 4, boxH: 100, boxD: 70, letterH: 60, extraW: 140, surface: 'grooves', color: '#3b3f46', nameColor: '#f5f0e6' }),
  T('organizer', 'Crayon & marker caddy', '🖍️', 'A block of crayon holes with hexagon marker cups behind.', { text: 'Art', font: 'titan-one', cellPlan: 'lipstick', holeD: 14, boxH: 50, boxD: 70, letterH: 64, extraW: 40, backRow: true, backStyle: 'hex', backCells: 5, backH: 110, backD: 40, color: '#4fa3e0', nameColor: '#f2c230' }),
  T('pettag', 'Bone tag', '🦴', 'A bone with the name on the front and your number on the back.', {}),
  T('pettag', 'Round paw tag', '🐾', 'A round tag with a paw over the name.', { kind: 'icon', icon: 'paw', names: 'Luna', shape: 'circle', holeAt: 'top', textH: 7, color: '#e8505b', textColor: '#ffffff', edge: 'dots', edgeW: 0.8, back: 'Call 555 0142' }),
  T('pettag', 'Heart cat tag', '🐱', 'A heart with a cat over the name.', { kind: 'icon', icon: 'cat', names: 'Milo', shape: 'heart', holeAt: 'top', font: 'pacifico', textH: 7, color: '#f49ac1', textColor: '#ffffff', edge: 'none', back: 'Milo\n555 0142' }),
  T('pettag', 'Bold name tag', '🏷️', 'A big rounded tag with a bold name.', { names: 'MAX', shape: 'square', corner: 5, holeAt: 'top', font: 'bowlby-one', textH: 10, color: '#2f3640', textColor: '#ffffff', edge: 'none' }),
  T('plant', 'Herb garden set', '🌿', 'Four herb labels on stakes.', {}),
  T('plant', 'Vegetable labels', '🥕', 'A leaf over each vegetable, with a sowing note.', { kind: 'icon', icon: 'leaf', names: 'Tomato\nCarrot\nLettuce', line2: 'Sown May 2026', font: 'lilita-one', textH: 10, line2Ratio: 0.4, iconAt: 'left', color: '#f5f0e6', textColor: '#3f6b2a', edge: 'line', edgeW: 1 }),
  T('plant', 'Houseplant tags', '🪴', 'Small rounded tags on short stakes for pots.', { names: 'Monstera\nPothos\nFern', font: 'pacifico', textH: 8, shape: 'cutout', stakeL: 50, stakeW: 6, color: '#ffffff', textColor: '#5a8f3c' }),
  T('plant', 'Flower bed markers', '🌷', 'A tulip over each name on a big stake.', { kind: 'icon', icon: 'tulip', names: 'Tulips\nDaffodils', font: 'fredoka-700', textH: 12, shape: 'arch', stakeL: 90, stakeW: 10, color: '#f49ac1', textColor: '#ffffff' }),
  T('gift', 'Christmas gift tags', '🎄', 'A name and a greeting on a luggage tag.', {}),
  T('gift', 'Birthday gift tags', '🎈', 'A balloon over each name.', { kind: 'icon', icon: 'balloon', names: 'Ava\nMila', line2: 'Happy Birthday', shape: 'circle', holeAt: 'top', font: 'fredoka-700', textH: 8, color: '#4fa3e0', textColor: '#ffffff' }),
  T('gift', 'Star gift tags', '⭐', 'A star with the name across it.', { kind: 'icon', icon: 'star', names: 'Leo\nIvy', line2: '', shape: 'cutout', holeAt: 'top', font: 'titan-one', textH: 9, color: '#f2c230', textColor: '#c0392b' }),
  T('gift', 'Wedding favour tags', '💍', 'A script name and date on an oval.', { names: 'Thank you', line2: 'Sarah & James · 2026', shape: 'oval', holeAt: 'top', font: 'great-vibes', font2: 'playfair-display-700', textH: 11, line2Ratio: 0.32, color: '#f5f0e6', textColor: '#c9a227', edge: 'line', edgeW: 0.8 }),
  T('number', 'House number', '🏠', 'A big number over the street name, with countersunk screw holes.', {}),
  T('number', 'Arched number', '🚪', 'A number on an arch with a double edge, hung on keyhole slots.', { names: '17', line2: '', shape: 'arch', textH: 70, font: 'playfair-display-700', mount: 'keyhole', edge: 'double', color: '#f5f0e6', textColor: '#1f4e79', thick: 6 }),
  T('number', 'Yard number stake', '🪧', 'A number on two stakes for a lawn or flower bed.', { names: '128', line2: 'Oak Lane', mount: 'stake', stakeL: 70, stakeW: 12, textH: 36, color: '#2f3640', textColor: '#ffffff' }),
  T('number', 'Shop sign', '🏪', 'Your logo or name over the opening hours.', { names: 'Corner Bakery', line2: 'Open 7am – 4pm', font: 'lobster', font2: 'fredoka-700', textH: 20, line2Ratio: 0.38, shape: 'square', corner: 10, border: 4, edgeW: 1.4, mount: 'keyhole', thick: 6, color: '#ffffff', textColor: '#c0392b', edge: 'line' }),
  T('number', 'Cut-out number', '🔢', 'Just the digits, cut out round their outline, with screw ears.', { names: '9', line2: '', shape: 'cutout', textH: 120, font: 'anton', border: 4, edge: 'none', color: '#2f3640', textColor: '' }),
  T('rain', 'Rain cloud planter', '🌧️', 'A stone-textured pot under a white cloud on a yellow lightning bolt. Pour water in the cloud and it rains.', {}),
  T('rain', 'Rainbow heart rain', '💗', 'A pink pot and a cloud that rains in the shape of a heart.', { color: '#f6c6d3', texture: 'ribs', texN: 30, texDepth: 1.2, text: 'Rosie', holes: 'heart', holeN: 40, cloudStyle: 'puffy', stand: 'wave', standColor: '#a7cbe8', cloudText: 'love', font: 'pacifico', cloudFont: 'pacifico' }),
  T('rain', 'Calm grey rain', '☁️', 'A smooth grey pot under a cloud on a gentle S-curve, rain falling in a ring.', { color: '#9aa3ab', texture: 'smooth', profile: 'rounded', text: 'Moss', font: 'fredoka-700', holes: 'ring', cloudStyle: 'long', stand: 'scurve', standColor: '#ffffff', fuzzy: true }),
  T('rain', 'Arch rain planter', '🌂', 'A tall arch over a rounded pot, with a rain dish under the top of the arch. Swap the dish for a lamp shade with a puck light.', { frame: 'arch', archTop: 'both', postsIn: 'pot', color: '#ece3d6', texture: 'smooth', profile: 'rounded', taper: 1, dia: 110, height: 110, text: '', holes: 'scatter', holeN: 30, standW: 12, standT: 8, standColor: '#b9c2cc', cloudColor: '#e8693e', trayColor: '#ece3d6' }),
  T('rain', 'Spiral rain planter', '🌀', 'Two posts that rise and curl into spirals over the pot, with a scalloped rain dish between them.', { frame: 'arch', archShape: 'spiral', archTop: 'rain', dishStyle: 'scallop', color: '#f2ede4', texture: 'flutes', texN: 24, texDepth: 1.2, profile: 'rounded', taper: 1, dia: 110, height: 100, text: '', standW: 12, standT: 8, standColor: '#2f5d50', cloudColor: '#f2c230' }),
  T('rain', 'Padlock rain planter', '🔒', 'A padlock over the pot: the frame is the shackle and the rain box is the lock body, with a keyhole on the front.', { frame: 'arch', archShape: 'lock', archTop: 'rain', color: '#e9e4dc', texture: 'smooth', profile: 'rounded', taper: 1, dia: 110, height: 100, text: 'Love', font: 'pacifico', standW: 14, standT: 9, standColor: '#b9c2cc', cloudColor: '#d9a441' }),
  T('rain', 'Arch night light', '💡', 'The arch planter with a lamp shade on top: a battery puck light pushes into the shade and lights the plant from above.', { frame: 'arch', archTop: 'lamp', color: '#f3efe8', texture: 'ribs', texN: 36, texDepth: 1, profile: 'rounded', taper: 1, dia: 110, height: 100, text: '', standW: 12, standT: 8, standColor: '#3c4148', cloudColor: '#f2c230' }),
  T('rain', 'Initial rain planter', '🅰️', 'The rain writes a letter on the soil: the drip holes are laid out as an initial.', { color: '#d9825b', texture: 'flutes', texN: 22, texDepth: 1.6, text: 'Ava', holes: 'letter', holeLetter: 'A', holeN: 60, cloudStyle: 'sunny', stand: 'straight', standColor: '#ece7de' }),
  T('birth', 'Teddy birth sign', '🧸', 'A big J in pastel pink and blue with a teddy, the name across the bottom, and cards for the date, time, length and weight.', {}),
  T('birth', 'Dolphin night light', '🐬', 'A sea-themed D lamp: a dolphin leaping from a wave, a flag with the date, a lifebuoy clock, a measuring tape, an anchor and a lighthouse.', {
    theme: 'sea', letter: 'D', name: 'Noah', nameFont: 'fredoka-700', nameCase: 'upper', animal: 'dolphin', animalSize: 1, style: 'light', back: 'cover', glow: 'honeycomb',
    headIn: 13.75, headCm: 35, sprinkles: 6, colors: ['#f4f1ea', '#6fa8d6', '#e8735f', '#24406e'], cardColor: '#f4f1ea' }),
  T('birth', 'Teddy M in cream', '🧸', 'A big M with a teddy in cream, beige and brown.', { letter: 'M', name: 'Mila', colors: ['#f3e9d8', '#d9b48a', '#9a5b2e', '#3b2418'], cardColor: '' }),
  T('birth', 'Bunny birth sign', '🐰', 'A rounded letter with a bunny, in soft pink and grey.', { letter: 'A', name: 'Ava', animal: 'bunny', colors: ['#fbf3f1', '#f4c9cf', '#b9b2b7', '#5b4a55'], cardColor: '' }),
  T('birth', 'Elephant birth sign', '🐘', 'A letter in sage and grey with a little elephant.', { letter: 'L', name: 'Leo', animal: 'elephant', colors: ['#f4f1ea', '#c9d6c0', '#9aa3ab', '#38423d'], stretch: 1.25, cardColor: '' }),
  T('birth', 'Birth night light', '🌙', 'The letter as a night light: a thin face that glows, on a hollow tray for LED lights.', { style: 'light', letter: 'N', name: 'Noah', animal: 'lamb', colors: ['#fbf7ee', '#d9c4a5', '#d0c2ae', '#4a3a2c'], cardColor: '' }),
  T('layered', 'My wife, forever', '💍', 'Script words in a lace-edged oval, with cut-lace flowers and butterflies and little hearts in four layers.', {}),
  T('layered', 'Best Dad circle', '🏅', 'Bold words in a circle with stars and trophies.', { tuck: false, line1: 'DAD', line2: 'the best', line2At: 'above', line2Shift: 0, font: 'bowlby-one', font2: 'pacifico', textH: 30, line2Ratio: 0.45, bold: 0, shape: 'circle', decos: [{ type: 'star', layers: 1, size: 0.9 }, { type: 'trophy', layers: 2, size: 1 }, { type: 'sparkle', layers: 3, size: 0.6 }], count: 18, colors: ['#f5f0e6', '#4fa3e0', '#2f3640', '#f2c230', '#e8505b'] }),
  T('layered', 'Happy birthday circle', '🎈', 'A name in a circle with balloons, stars and gifts.', { tuck: false, line1: 'Emma', line2: 'Happy Birthday', line2At: 'above', line2Shift: 0, font: 'titan-one', font2: 'pacifico', textH: 28, line2Ratio: 0.4, bold: 0, shape: 'circle', decos: [{ type: 'balloon', layers: 1, size: 1.1 }, { type: 'star', layers: 2, size: 0.7 }, { type: 'gift', layers: 3, size: 0.9 }], count: 18, colors: ['#ffffff', '#f2c230', '#4fa3e0', '#e8505b', '#9b6dd6'] }),
  T('layered', 'Family name arch', '🏡', 'A family name under an arch with cut-lace sprigs and daisies, hung on keyhole slots.', { line1: 'The Parkers', line2: 'est. 2026', line2Shift: 0, font: 'great-vibes', font2: 'playfair-display-700', textH: 24, line2Ratio: 0.35, shape: 'arch', layers: 3, mount: 'keyhole', decos: [{ type: 'lsprig', layers: 1, size: 1.6 }, { type: 'ldaisy', layers: 2, size: 1.5 }], count: 20, colors: ['#f5f0e6', '#7ec850', '#3f6b2a', '#c9a227'] }),
  T('layered', 'Pet memorial heart', '🐾', 'A pet\'s name in a heart with paws and hearts, on a stand.', { tuck: false, line1: 'Biscuit', line2: 'forever loved', line2Shift: 0, font: 'fredoka-700', font2: 'great-vibes', textH: 20, line2Ratio: 0.7, bold: 0, shape: 'heart', layers: 3, mount: 'stand', decos: [{ type: 'paw', layers: 1, size: 0.9 }, { type: 'heart', layers: 2, size: 0.7 }, { type: 'bone', layers: 3, size: 0.8 }], count: 16, colors: ['#ffffff', '#c8a27a', '#8a5a3b', '#e8505b'] }),
  T('layered', 'Christmas snow globe', '❄️', 'Merry Christmas in a circle with snowflakes, trees and stars.', { tuck: false, line1: 'Merry', line2: 'Christmas', line2Shift: 0, font: 'mountains-of-christmas-700', font2: 'pacifico', textH: 26, line2Ratio: 0.6, bold: 0, shape: 'circle', mount: 'hole', decos: [{ type: 'snowflake', layers: 1, size: 0.9 }, { type: 'tree', layers: 2, size: 1 }, { type: 'star', layers: 3, size: 0.6 }], count: 20, colors: ['#ffffff', '#4fa3e0', '#2e8b57', '#c0392b', '#f2c230'] }),
  T('layered', 'Teacher thank you', '🍎', 'Thank you words on a rounded square with stars and hearts.', { tuck: false, line1: 'Thank you', line2: 'Ms Lopez', line2Shift: 0, font: 'pacifico', font2: 'fredoka-700', textH: 22, line2Ratio: 0.5, bold: 0.3, shape: 'square', corner: 14, decos: [{ type: 'star', layers: 1, size: 0.8 }, { type: 'heart', layers: 2, size: 0.7 }, { type: 'note', layers: 3, size: 0.8 }], count: 18, colors: ['#f5f0e6', '#f2c230', '#e8505b', '#4fa3e0', '#2f3640'] }),
  T('layered', 'Baby nursery hexagon', '🧸', 'A baby name in a hexagon with moons, clouds and stars.', { tuck: false, line1: 'Olivia', line2: '', font: 'fredoka-700', textH: 28, bold: 0, shape: 'hexagon', layers: 3, mount: 'hole', decos: [{ type: 'cloud', layers: 1, size: 1.2 }, { type: 'star', layers: 2, size: 0.7 }, { type: 'moon', layers: 3, size: 0.9 }], count: 16, colors: ['#ffffff', '#cfe3f7', '#f49ac1', '#f2c230'] }),
];
