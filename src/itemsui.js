// Side-panel tabs for the desk organizer, letter shelf, pot, bookends and keychains.
// The app passes in its small UI kit (sliders, colour pickers…) so these look and behave like the rest.
import { MOTIFS, oneColor } from './geom/motifs.js';
import { SHELF_USES } from './items.js';

const TABS = {
  organizer: [['o_box', '🗂️', 'Box'], ['o_name', '✍️', 'Name'], ['o_colors', '🎨', 'Colours & decor'], ['printer', '🖨️', 'Printer']],
  shelf:     [['s_letters', '🔤', 'Letters'], ['s_shelves', '🚗', 'Shelves'], ['s_colors', '🎨', 'Colours & hanging'], ['printer', '🖨️', 'Printer']],
  pot:       [['p_shape', '🪴', 'Pot'], ['p_name', '✍️', 'Name'], ['p_colors', '🎨', 'Colours & decor'], ['printer', '🖨️', 'Printer']],
  bookend:   [['b_shape', '📚', 'Bookends'], ['b_text', '✍️', 'Text'], ['b_colors', '🎨', 'Colours & decor'], ['printer', '🖨️', 'Printer']],
  keychain:  [['k_names', '✍️', 'Names'], ['k_style', '🔑', 'Style'], ['k_colors', '🎨', 'Colours & decor'], ['printer', '🖨️', 'Printer']],
};
export const itemTabs = product => TABS[product];

// one-colour decorations only: each prints as one solid shape
const DECOS = Object.keys(MOTIFS).filter(oneColor);

export function itemPanels(ui) {
  const { h, sec, hint, row, slider, toggle, segmented, textInput, colorPicker, fontButton, cards, btn, emojiIcon, motifIcon, svg, set } = ui;
  const S = () => ui.state();
  const P = {};
  const head = (title, sub) => [h('h2', {}, title), h('p', { class: 'sub' }, sub)];
  const AMS_HINT = '"Same" keeps it one colour, so it prints in one go on any printer. A different colour needs an AMS, or a filament swap by hand.';

  // name colour + one decoration, shared by every item
  function colours(p, bodyLabel, textLabel, extra = []) {
    const o = S()[p];
    return [
      sec('Colours',
        row(bodyLabel, colorPicker(`${p}.color`)),
        textLabel ? row(textLabel, colorPicker(`${p}.${p === 'organizer' ? 'nameColor' : 'textColor'}`, { allowNone: true, noneLabel: 'Same' })) : null,
        ...extra,
        textLabel ? hint(AMS_HINT) : null),
      sec('Decoration',
        cards(`${p}.deco.type`, { none: 'None', ...Object.fromEntries(DECOS.map(k => [k, MOTIFS[k].label.replace(' (1 color)', '')])) },
          id => (id === 'none' ? emojiIcon('∅') : motifIcon(id)), 'four'),
        o.deco.type !== 'none' ? [
          segmented(`${p}.deco.where`, { end: 'After the name', start: 'Before', both: 'Both sides' }),
          slider('Size', `${p}.deco.size`, 0.4, 1.8, 0.05, '×'),
          row('Colour', colorPicker(`${p}.deco.color`, { allowNone: true, noneLabel: 'Same' })),
        ] : hint('Off by default. A decoration takes the name\'s colour unless you pick another.')),
    ];
  }
  const shapeIcon = (paths, c) => svg('0 0 48 48', paths.replace(/FILL/g, c));
  function textArea(path, rows = 5) {
    const t = h('textarea', { class: 'txt', rows, spellcheck: 'false' }); t.value = ui.get(path);
    t.addEventListener('input', () => set(path, t.value, false));
    t.addEventListener('change', () => set(path, t.value, true));
    return t;
  }

  // ---------------- desk organizer
  P.o_box = () => {
    const O = S().organizer;
    return [
      ...head('Desk organizer', 'Big name letters in front of a box with compartments, for pens, makeup, remotes or craft supplies.'),
      ui.overallSize(),
      sec('Compartments',
        slider('How many', 'organizer.cells', 1, 6, 1, ''),
        slider('Box height', 'organizer.boxH', 20, 220, 1), slider('Box depth (front to back)', 'organizer.boxD', 30, 200, 1),
        slider('Extra width', 'organizer.extraW', 0, 160, 1, 'mm', { hint: 'The box is as wide as the name. Add width for more room.' })),
      sec('Back row', toggle('Add a taller row at the back', 'organizer.backRow', { hint: 'A second, taller row behind the first: pens at the back, small things at the front.' }),
        O.backRow ? [slider('Back row height', 'organizer.backH', 30, 260, 1), slider('Back row depth', 'organizer.backD', 20, 150, 1), slider('Back compartments', 'organizer.backCells', 1, 6, 1, '')] : null),
      sec('Build', slider('Walls', 'organizer.wall', 1.6, 4, 0.1), slider('Floor', 'organizer.floor', 1.6, 5, 0.1), slider('Corner rounding', 'organizer.corner', 0, 15, 0.5)),
    ];
  };
  P.o_name = () => {
    const O = S().organizer;
    return [
      ...head('Name', 'The name stands in front of the box as big letters, or is raised on the front of the box.'),
      sec('Name', textInput('organizer.text', { placeholder: 'Type a name', max: 24 }),
        row('Font', fontButton('organizer.font', 'Name', 'organizer.text')), toggle('ALL CAPITALS', 'organizer.caps')),
      sec('Style', cards('organizer.nameStyle', { front: 'Big letters in front', raised: 'Raised on the box', none: 'No name' },
        id => emojiIcon({ front: '🅰️', raised: '🔠', none: '∅' }[id]))),
      O.nameStyle === 'front' ? sec('Letters',
        slider('Letter height', 'organizer.letterH', 20, 260, 1, 'mm', { hint: 'Taller than the box looks great: the letters stand up above it. Letters print standing, so Bambu Studio adds tiny snap-off supports under overhangs such as the top of an S.' }),
        slider('Letter thickness', 'organizer.letterDepth', 4, 30, 0.5), slider('Letter spacing', 'organizer.spacing', -2, 6, 0.1, ''), slider('Boldness', 'organizer.bold', 0, 3, 0.1)) : null,
      O.nameStyle === 'raised' ? sec('Letters',
        slider('Letter height', 'organizer.letterH', 8, 150, 1), slider('Raised by', 'organizer.raise', 0.6, 4, 0.1),
        slider('Letter spacing', 'organizer.spacing', -2, 6, 0.1, ''), slider('Boldness', 'organizer.bold', 0, 2, 0.1)) : null,
    ];
  };
  P.o_colors = () => [...head('Colours & decor', 'One colour by default. Pick a second colour for the name only if you want it.'), ...colours('organizer', 'Box', 'Name')];

  // ---------------- letter shelf
  P.s_letters = () => [
    ...head('Letter shelf', 'Hollow wall letters with shelves inside, for toy cars, figures or little treasures. Each letter is its own print.'),
    ui.overallSize(),
    sec('Letters', textInput('shelf.text', { placeholder: 'Type a name', max: 12 }),
      row('Font', fontButton('shelf.font', 'LUCA', 'shelf.text')), toggle('ALL CAPITALS', 'shelf.caps'),
      slider('Thicker letters', 'shelf.bold', 0, 10, 0.5, 'mm', { hint: 'Fat letters leave more room for the shelves. Chunky fonts such as Titan One or Bowlby One work best.' }),
      slider('Space between letters', 'shelf.gap', 0, 80, 1, 'mm', { hint: 'Only for the preview. Hang them as close as you like.' })),
    hint('Letters are never bigger than your printer can print in one piece.'),
  ];
  P.s_shelves = () => [
    ...head('Shelves', 'How far apart the shelves are and how deep the letters are.'),
    sec('What goes on them', cards('shelf.use', Object.fromEntries(Object.entries(SHELF_USES).map(([k, v]) => [k, v.label])),
      id => emojiIcon({ cars: '🚗', figures: '🦸', treasure: '💎', books: '📕' }[id]), '',
      id => ui.update(s => { s.shelf.use = id; s.shelf.spacing = SHELF_USES[id].spacing; s.shelf.depth = SHELF_USES[id].depth; }))),
    sec('Sizes',
      slider('Space between shelves', 'shelf.spacing', 20, 160, 1, 'mm', { hint: '1:64 toy cars are about 30 mm tall, so 42 mm leaves room to lift them out.' }),
      slider('Depth', 'shelf.depth', 20, 120, 1), slider('Shelf thickness', 'shelf.shelfT', 2, 6, 0.2),
      slider('Outside wall', 'shelf.wall', 2, 6, 0.2), slider('Back panel', 'shelf.back', 2, 5, 0.2)),
  ];
  P.s_colors = () => {
    const Sh = S().shelf, n = Math.min(8, [...Sh.text.replace(/\s+/g, '')].length || 1);
    return [
      ...head('Colours & hanging', 'Every letter prints on its own plate, so a different colour per letter still needs no AMS.'),
      sec('Colours', toggle('A different colour for each letter', 'shelf.perLetter'),
        Sh.perLetter ? [...Array(n).keys()].map(i => row(`Letter ${i + 1} (${[...(Sh.caps ? Sh.text.toUpperCase() : Sh.text).replace(/\s+/g, '')][i] || ''})`, colorPicker(`shelf.colors.${i}`)))
          : row('Colour', colorPicker('shelf.color'))),
      sec('Hanging', toggle('Keyhole slots on the back', 'shelf.keyholes', { hint: 'For a screw with a head up to 9 mm wide. Bigger letters get two. Screws are not printed.' })),
    ];
  };

  // ---------------- pot
  P.p_shape = () => {
    const Pt = S().pot, plant = Pt.use === 'plant';
    const c = Pt.color;
    return [
      ...head('Pen or plant pot', 'A cup with a name on the front. Plant pots get a drain hole and a saucer.'),
      ui.overallSize(),
      sec('Use it as', cards('pot.use', { pen: 'Pen / brush holder', plant: 'Plant pot' }, id => emojiIcon(id === 'pen' ? '✏️' : '🪴'))),
      sec('Shape', cards('pot.shape', { round: 'Round', hex: 'Hexagon', square: 'Square' }, id => shapeIcon({
        round: '<circle cx="24" cy="24" r="17" fill="FILL"/>',
        hex: '<path d="M14 8 H34 L43 24 L34 40 H14 L5 24Z" fill="FILL"/>',
        square: '<rect x="7" y="7" width="34" height="34" rx="7" fill="FILL"/>',
      }[id], c))),
      sec('Size', slider('Width', 'pot.dia', 40, 200, 1), slider('Height', 'pot.height', 30, 250, 1),
        slider('Top width', 'pot.taper', 0.7, 1.4, 0.01, '×', { hint: 'Above 1 the pot gets wider towards the top, like a flower pot.' }),
        Pt.shape !== 'round' ? slider('Corner rounding', 'pot.corner', 0, 40, 0.5) : null,
        slider('Wall', 'pot.wall', 1.6, 4, 0.1), slider('Floor', 'pot.floor', 2, 6, 0.1)),
      !plant ? sec('Inside', segmented('pot.inside', { open: 'Open', half: '2 sections', cross: '4 sections' })) : null,
      plant ? sec('Plant pot', toggle('Drain hole', 'pot.drain'), toggle('Saucer underneath', 'pot.saucer', { hint: 'A separate dish. Little ribs keep the pot out of the water.' })) : null,
    ];
  };
  P.p_name = () => {
    const Pt = S().pot;
    return [
      ...head('Name', 'Raised or engraved on the front. On a round pot the name follows the curve.'),
      sec('Name', textInput('pot.text', { placeholder: 'Type a name', max: 24 }), row('Font', fontButton('pot.font', 'Name', 'pot.text'))),
      sec('Style', segmented('pot.style', { raised: 'Raised', engraved: 'Engraved' }),
        slider('Letter height', 'pot.textH', 6, 120, 0.5), slider('Height on the pot', 'pot.pos', 0, 1, 0.01, '', { hint: '0 = bottom, 1 = top' }),
        Pt.style === 'raised' ? slider('Raised by', 'pot.raise', 0.6, 3, 0.1) : null, slider('Boldness', 'pot.bold', 0, 2, 0.1)),
    ];
  };
  P.p_colors = () => {
    const Pt = S().pot;
    return [...head('Colours & decor', 'One colour by default.'),
      ...colours('pot', 'Pot', Pt.style === 'raised' ? 'Name' : null,
        Pt.use === 'plant' && Pt.saucer ? [row('Saucer', colorPicker('pot.saucerColor', { allowNone: true, noneLabel: 'Same' }))] : [])];
  };

  // ---------------- bookends
  P.b_shape = () => {
    const B = S().bookend, c = B.color;
    return [
      ...head('Bookends', 'A pair. The foot slides under the books and their weight holds the bookend up.'),
      ui.overallSize(),
      sec('Shape', cards('bookend.shape', { letter: 'Letter shapes', arch: 'Arch', tag: 'Rounded panel', house: 'House' }, id => shapeIcon({
        letter: `<text x="24" y="42" text-anchor="middle" font-size="40" font-family="pv-titan-one, sans-serif" fill="FILL">${(B.left || 'A')[0]}</text>`,
        arch: '<path d="M10 44 V22 A14 14 0 0 1 38 22 V44Z" fill="FILL"/>',
        tag: '<rect x="10" y="6" width="28" height="38" rx="7" fill="FILL"/>',
        house: '<path d="M10 44 V20 L24 6 L38 20 V44Z" fill="FILL"/>',
      }[id], c)), B.shape === 'letter' ? hint('The letters themselves hold the books. They print lying flat, with no supports.') : hint('The name is raised on the outside of each panel.')),
      sec('Size', slider('Height', 'bookend.height', 60, 300, 1), B.shape !== 'letter' ? slider('Panel width', 'bookend.panelW', 50, 250, 1) : null,
        B.shape === 'tag' || B.shape === 'house' ? slider('Corner rounding', 'bookend.corner', 0, 40, 0.5) : null,
        slider('Thickness', 'bookend.thick', 8, 30, 0.5), slider('Foot under the books', 'bookend.footLen', 50, 200, 1), slider('Foot thickness', 'bookend.footT', 2, 6, 0.1)),
    ];
  };
  P.b_text = () => {
    const B = S().bookend;
    return [
      ...head('Text', 'A letter, initials or a word for each bookend.'),
      sec('Text', row('Left bookend', textInput('bookend.left', { placeholder: 'A', max: 16 })), row('Right bookend', textInput('bookend.right', { placeholder: 'Z', max: 16 })),
        row('Font', fontButton('bookend.font', 'AZ', 'bookend.left')), toggle('ALL CAPITALS', 'bookend.caps')),
      B.shape === 'letter' ? sec('Letters', slider('Boldness', 'bookend.bold', 0, 6, 0.2, 'mm', { hint: 'Bolder letters are stronger.' }))
        : sec('Letters', slider('Letter height', 'bookend.textH', 10, 150, 0.5), slider('Raised by', 'bookend.raise', 0.6, 4, 0.1), slider('Boldness', 'bookend.bold', 0, 2, 0.1)),
    ];
  };
  P.b_colors = () => [...head('Colours & decor', 'One colour by default.'), ...colours('bookend', 'Bookends', S().bookend.shape === 'letter' ? null : 'Text')];

  // ---------------- keychains
  P.k_names = () => [
    ...head('Keychains', 'Each name becomes its own keychain. A list of names makes a whole set, laid out on as few plates as possible.'),
    sec('Names', textArea('keychain.names'), hint('One name per line, or separate them with commas. Up to 40 names.'),
      slider('Copies of each name', 'keychain.copies', 1, 10, 1, '')),
    sec('Font', row('Font', fontButton('keychain.font', 'Emma', null)), slider('Letter spacing', 'keychain.spacing', -2, 4, 0.1, ''), slider('Boldness', 'keychain.bold', 0, 2, 0.1, 'mm', { hint: 'Script fonts need a little boldness so the letters join.' })),
    ui.overallSize(),
  ];
  P.k_style = () => {
    const K = S().keychain;
    return [
      ...head('Style', 'The backing shape, thickness and the ring hole.'),
      sec('Backing', cards('keychain.style', { outline: 'Follows the name', tag: 'Rounded tag', text: 'Letters only' }, id => emojiIcon({ outline: '〰️', tag: '🏷️', text: '🔤' }[id])),
        K.style !== 'text' ? slider('Border', 'keychain.border', 1, 6, 0.1) : hint('Only for script names whose letters touch each other.'),
        slider('Backing thickness', 'keychain.thick', 1.6, 5, 0.1), K.style !== 'text' ? slider('Raised name', 'keychain.raise', 0.6, 3, 0.1) : null),
      sec('Ring hole', segmented('keychain.ring', { left: 'On the left', top: 'On top' }), slider('Hole size', 'keychain.ringD', 3, 8, 0.1)),
    ];
  };
  P.k_colors = () => [...head('Colours & decor', 'One colour by default. With a second colour for the name, you can also print it without an AMS: pause at the layer where the name starts and swap the filament.'),
    ...colours('keychain', 'Backing', S().keychain.style === 'text' ? null : 'Name')];

  // ---------------- printer & export (all items)
  const TIPS = {
    organizer: ['Prints in one piece, standing up. Bambu Studio adds a few small snap-off supports where a letter overhangs, such as the top of an S. The box itself needs none.', 'Stick felt pads underneath so it does not slide.'],
    shelf: ['Each letter prints lying on its back, with no supports.', 'Hang each letter on one or two screws through the keyholes, or use strong double-sided tape.', 'PLA is fine. For bigger letters, 3 walls and 15% infill keep them stiff.'],
    pot: ['Prints standing up with no supports.', 'For a real plant pot that gets watered, PETG is better than PLA.', 'The saucer prints on its own plate.'],
    bookend: ['Slide the foot under the first (or last) book; the books hold it in place.', 'A felt or rubber pad under the foot stops it sliding.', 'For heavy books, use 4 walls and 25% infill.'],
    keychain: ['Thread a split ring or ball chain through the hole.', 'Thin layers (0.12–0.16 mm) make script names crisp.'],
  };
  P.iprinter = printerSec => {
    const res = ui.result(), p = S().product;
    return [
      ...head('Printer & export', 'Every piece is already turned the best way up for printing.'),
      printerSec,
      res ? sec('Plates', ...ui.plateSummary(),
        hint(res.ams ? `Some pieces have ${res.ams} colours: print them with an AMS, or pause at the layer where the colour changes and swap filament.` : 'One filament per plate. Print plate by plate and change the spool in between.')) : null,
      sec('Good to know', h('ul', { class: 'hint', style: { paddingLeft: '18px', margin: 0 } }, TIPS[p].map(t => h('li', {}, t)))),
      sec('Export', h('div', { class: 'btnrow' },
        btn('3MF for Bambu Studio', () => ui.doExport('bambu'), 'primary'), btn('3MF (other slicers)', () => ui.doExport('generic')), btn('STL zip', () => ui.doExport('stl'))),
        hint('The Bambu 3MF includes the plates, the printer profile and each part\'s filament colour.')),
    ];
  };
  return P;
}
