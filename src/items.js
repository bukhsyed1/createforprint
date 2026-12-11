// The personalised products besides the sign and the lamp. Each keeps its own design in state[id],
// so switching between products never loses a design. Pure data: used by the app and the worker.

export const ITEM_IDS = ['organizer', 'shelf', 'pot', 'bookend', 'keychain'];
export const isItem = p => ITEM_IDS.includes(p);

// Every product the app makes, in the order the product picker shows them.
export const PRODUCTS = {
  sign:      { label: 'Name sign',      short: 'Sign',      emo: '🔤', desc: 'A big letter or shape with names and decorations, for the wall, a desk or a door.' },
  lamp:      { label: 'LED lamp',       short: 'Lamp',      emo: '🏮', desc: 'A patterned table lamp for the Bambu Lab LED lamp kit, with your own text.' },
  organizer: { label: 'Desk organizer', short: 'Organizer', emo: '🗂️', desc: 'Big name letters in front of a box with compartments for pens, makeup or remotes.' },
  shelf:     { label: 'Letter shelf',   short: 'Shelf',     emo: '🚗', desc: 'Hollow wall letters with shelves for toy cars, figures or treasures. One letter per print.' },
  pot:       { label: 'Pen or plant pot', short: 'Pot',     emo: '🪴', desc: 'A round or angular cup with a name around it. Plant pots get a drain hole and a saucer.' },
  bookend:   { label: 'Bookends',       short: 'Bookends',  emo: '📚', desc: 'A pair of bookends shaped as letters, or panels with a name on the outside.' },
  keychain:  { label: 'Keychains',      short: 'Keychain',  emo: '🔑', desc: 'Name keychains. Type a list of names to make a whole set on one plate.' },
};

// a short file name for the current item: "organizer_Karsyn"
export function itemTitle(st) {
  const o = st[st.product] || {};
  const words = st.product === 'bookend' ? `${o.left}_${o.right}` : st.product === 'keychain' ? (o.names || '').split(/[\n,]+/)[0] : o.text;
  return (st.product + '_' + (words || '').trim()).replace(/\W+/g, '_').replace(/_+$/, '');
}

export const RAINBOW =['#e8505b', '#f2c230', '#4fa3e0', '#7ec850', '#9b6dd6', '#f28c38', '#f49ac1', '#00a5a8'];

// One-colour decoration for every item: off by default, and the same colour as the item unless changed.
const deco = (type = 'none', size = 1) => ({ type, size, color: '', where: 'end' });

export function defaultItems() {
  return {
    organizer: {
      text: 'Karsyn', caps: true, font: 'anton', letterH: 82, spacing: 0.6, bold: 0, letterDepth: 14,
      nameStyle: 'front', raise: 2,
      boxH: 66, boxD: 78, cells: 3, wall: 2.4, floor: 2.4, corner: 3, extraW: 0,
      backRow: false, backH: 100, backD: 42, backCells: 2,
      color: '#f49ac1', nameColor: '', deco: deco(),
    },
    shelf: {
      text: 'Luca', caps: true, font: 'titan-one', letterH: 300, bold: 2, gap: 8,
      use: 'cars', depth: 45, spacing: 42, shelfT: 3, wall: 3, back: 3,
      keyholes: true, color: '#e8505b', perLetter: true, colors: [...RAINBOW],
    },
    pot: {
      use: 'pen', shape: 'round', dia: 80, height: 100, taper: 1, wall: 2.4, floor: 3, corner: 10, inside: 'open',
      text: 'Ava', font: 'pacifico', textH: 30, style: 'raised', raise: 1.6, pos: 0.5, bold: 0.4,
      drain: true, saucer: true, color: '#7ec850', textColor: '', saucerColor: '', deco: deco(),
    },
    bookend: {
      shape: 'letter', left: 'A', right: 'Z', caps: true, font: 'titan-one', height: 160, thick: 16,
      footLen: 110, footT: 3.2, panelW: 120, corner: 14, textH: 60, raise: 2, bold: 0,
      color: '#4fa3e0', textColor: '', deco: deco(),
    },
    keychain: {
      names: 'Emma\nLiam\nNoah', font: 'lobster', textH: 11, spacing: 0, bold: 0.6, style: 'outline',
      border: 2.6, thick: 2.4, raise: 1.4, ring: 'left', ringD: 4.5, copies: 1,
      color: '#ffffff', textColor: '', deco: deco(),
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
  T('organizer', 'Vanity organizer', '💄', 'Tall name letters in front of three compartments.', {}),
  T('organizer', 'Two-tier desk caddy', '🖊️', 'A taller back row for pens, a low front row for clips.', { text: 'Noah', font: 'bowlby-one', color: '#1f4e79', backRow: true, letterH: 60, boxH: 52, cells: 4 }),
  T('organizer', 'Teacher desk tidy', '🍎', 'Raised name on the front of a four-part box.', { text: 'Ms Lopez', caps: false, font: 'fredoka-700', nameStyle: 'raised', boxH: 80, cells: 4, color: '#e8505b', letterH: 34, deco: { type: 'heart', size: 1, color: '', where: 'both' } }),
  T('shelf', 'Toy car letters', '🏎️', 'One colour per letter, with shelves for 1:64 cars.', {}),
  T('shelf', 'Figure shelf', '🦸', 'Deeper shelves spaced for small figures.', { text: 'Max', use: 'figures', spacing: 78, depth: 55, perLetter: false, color: '#1f4e79' }),
  T('pot', 'Name pen cup', '✏️', 'A round pen cup with a script name.', {}),
  T('pot', 'Hexagon plant pot', '🌵', 'Six-sided pot with a drain hole and a saucer.', { use: 'plant', shape: 'hex', text: 'Mia', font: 'fredoka-700', color: '#f5f0e6', dia: 110, height: 95, textH: 20 }),
  T('bookend', 'Initial bookends', '🔠', 'Two big letters that hold up the books.', {}),
  T('bookend', 'Arch bookends', '🌈', 'Arch panels with a raised name on the outside.', { shape: 'arch', left: 'Olivia', right: 'Books', caps: false, font: 'pacifico', textH: 26, color: '#9b6dd6', deco: { type: 'star', size: 1, color: '', where: 'end' } }),
  T('keychain', 'Party favour set', '🎉', 'A list of names, each on its own keychain.', {}),
  T('keychain', 'Heart tag', '💖', 'A rounded tag with a name and a heart.', { names: 'Sophia', style: 'tag', font: 'fredoka-700', color: '#f49ac1', deco: { type: 'heart', size: 1, color: '', where: 'end' } }),
];
