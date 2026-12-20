// Side-panel tabs for the desk organizer, letter shelf, pot, bookends and keychains.
// The app passes in its small UI kit (sliders, colour pickers…) so these look and behave like the rest.
import { MOTIFS, oneColor } from './geom/motifs.js';
import { LACE } from './geom/lace.js';
import { CHARMS } from './geom/lace2.js';
import { PATTERNS } from './geom/patterns.js';
import { SHELF_USES, PLAQUES } from './items.js';
import { pauseHeights } from './export.js';
import { isBambu, multiColour, colourNote, coloursLoaded, changerName } from './printers.js';
import { swapPlans } from './swapplan.js';
import { loadImage, traceImage } from './logotrace.js';
import { ANIMALS } from './geom/animals.js';
import { MONTHS } from './geom/birth.js';

const TABS = {
  organizer: [['o_box', '🗂️', 'Box'], ['o_name', '✍️', 'Name'], ['o_colors', '🎨', 'Colours & decor'], ['printer', '🖨️', 'Printer']],
  shelf:     [['s_letters', '🔤', 'Letters'], ['s_shelves', '🚗', 'Shelves'], ['s_colors', '🎨', 'Colours & hanging'], ['printer', '🖨️', 'Printer']],
  pot:       [['p_shape', '🪴', 'Pot'], ['p_name', '✍️', 'Name'], ['p_colors', '🎨', 'Colours & decor'], ['printer', '🖨️', 'Printer']],
  rain:      [['r_cloud', '🌧️', 'Cloud or frame'], ['r_pot', '🪴', 'Pot'], ['r_name', '✍️', 'Name'], ['r_colors', '🎨', 'Colours'], ['printer', '🖨️', 'Printer']],
  bookend:   [['b_shape', '📚', 'Bookends'], ['b_text', '✍️', 'Text'], ['b_colors', '🎨', 'Colours & decor'], ['printer', '🖨️', 'Printer']],
  magnet:    [['g_design', '✍️', 'Design'], ['g_shape', '🔷', 'Shape & edge'], ['g_magnet', '🧲', 'Magnet'], ['g_colors', '🎨', 'Colours'], ['printer', '🖨️', 'Printer']],
  pettag:    [['g_design', '✍️', 'Design'], ['g_shape', '🔷', 'Shape & edge'], ['g_mount', '🪝', 'Ring hole'], ['g_colors', '🎨', 'Colours'], ['printer', '🖨️', 'Printer']],
  plant:     [['g_design', '✍️', 'Design'], ['g_shape', '🔷', 'Shape & edge'], ['g_mount', '🌱', 'Stake'], ['g_colors', '🎨', 'Colours'], ['printer', '🖨️', 'Printer']],
  gift:      [['g_design', '✍️', 'Design'], ['g_shape', '🔷', 'Shape & edge'], ['g_mount', '🪝', 'Ribbon hole'], ['g_colors', '🎨', 'Colours'], ['printer', '🖨️', 'Printer']],
  layered:   [['y_text', '✍️', 'Words'], ['y_shape', '🔷', 'Shape & layers'], ['y_decor', '✨', 'Decorations'], ['y_colors', '🎨', 'Colours'], ['printer', '🖨️', 'Printer']],
  number:    [['g_design', '✍️', 'Design'], ['g_shape', '🔷', 'Shape & edge'], ['g_mount', '🔩', 'Mounting'], ['g_colors', '🎨', 'Colours'], ['printer', '🖨️', 'Printer']],
  keychain:  [['k_names', '✍️', 'Names'], ['k_style', '🔑', 'Style'], ['k_colors', '🎨', 'Colours & decor'], ['printer', '🖨️', 'Printer']],
  birth:     [['bs_baby', '🧸', 'Baby'], ['bs_letter', '🔤', 'Letter & layout'], ['bs_colors', '🎨', 'Colours & style'], ['printer', '🖨️', 'Printer']],
  keepsake:  [['g_design', '✍️', 'Design'], ['g_shape', '🔷', 'Shape & edge'], ['ks_pocket', '💎', 'Keepsake'], ['g_mount', '🪝', 'Ring hole'], ['g_colors', '🎨', 'Colours'], ['printer', '🖨️', 'Printer']],
  secret:    [['sl_words', '✍️', 'Message'], ['sl_deco', '✨', 'Decorations'], ['sl_shape', '🔷', 'Shape & light'], ['sl_colors', '🎨', 'Colours'], ['printer', '🖨️', 'Printer']],
  projector: [['pj_name', '✍️', 'Name'], ['pj_shape', '📽️', 'Projector'], ['pj_colors', '🎨', 'Colour'], ['printer', '🖨️', 'Printer']],
  sprinkler: [['sp_cap', '🚿', 'Cap'], ['sp_holes', '💧', 'Holes'], ['sp_colors', '🎨', 'Colour'], ['printer', '🖨️', 'Printer']],
  party:     [['e_topper', '🎂', 'Cake topper'], ['e_cards', '🪑', 'Cards & tables'], ['e_style', '🎨', 'Style & colours'], ['printer', '🖨️', 'Printer']],
};
export const itemTabs = product => TABS[product];

// lace first, then the one-colour decorations: each prints as one piece in one colour
const DECOS = [...Object.keys(LACE), ...Object.keys(MOTIFS).filter(k => oneColor(k) && !LACE[k])];
// every outline shape a plaque (magnet, tag, label, plaque) can take; the drawn ones have their own icon
const PLAQUE_SHAPES = [['cutout', 'Cut-out'], ['circle', 'Circle'], ['square', 'Rounded square'], ['oval', 'Oval'], ['pill', 'Pill'], ['hexagon', 'Hexagon'], ['octagon', 'Octagon'], ['pentagon', 'Pentagon'],
  ['diamond', 'Diamond'], ['triangle', 'Triangle'], ['heart', 'Heart'], ['star', 'Star'], ['burst', 'Starburst'], ['rosette', 'Rosette'], ['scallop', 'Scalloped oval'], ['flower', 'Flower'],
  ['cloud', 'Cloud'], ['sun', 'Sun'], ['drop', 'Drop'], ['egg', 'Egg'], ['leaf', 'Leaf'], ['apple', 'Apple'], ['house', 'House'], ['shield', 'Shield'], ['tag', 'Luggage tag'],
  ['ticket', 'Ticket'], ['stamp', 'Postage stamp'], ['banner', 'Banner'], ['plaque', 'Ornate plaque'], ['speech', 'Speech bubble'], ['arch', 'Arch'], ['bone', 'Bone'],
  ['cat', 'Cat'], ['bear', 'Bear'], ['paw', 'Paw'], ['fish', 'Fish'], ['butterfly', 'Butterfly'], ['tree', 'Tree'], ['ornament', 'Bauble'], ['gift', 'Gift'], ['balloon', 'Balloon'],
  ['crown', 'Crown'], ['trophy', 'Trophy'], ['car', 'Car'], ['rocket', 'Rocket'], ['moon', 'Moon'],
  ['bulb', 'Fairy-light bulb'], ['baublebow', 'Bauble with bow'], ['gingerman', 'Gingerbread man'], ['stocking', 'Stocking'], ['sack', 'Gift sack'], ['pudding', 'Pudding'], ['mitten', 'Mitten']];
const star = (n, r1, r2, cx = 24, cy = 24, rot = -90) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = (rot + i * 180 / n) * Math.PI / 180, r = i % 2 ? r2 : r1; return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' L') + 'Z';
const PLAQUE_ICONS = {
  bulb: '<path d="M24 14 C34 14 35 24 31 32 C29 37 27 41 24 41 C21 41 19 37 17 32 C13 24 14 14 24 14Z" fill="FILL"/><rect x="20" y="8" width="8" height="6" rx="1" fill="FILL"/><circle cx="24" cy="6" r="2.5" fill="none" stroke="FILL" stroke-width="1.5"/>',
  baublebow: '<circle cx="24" cy="28" r="14" fill="FILL"/><rect x="21" y="11" width="6" height="4" fill="FILL"/><ellipse cx="19" cy="9" rx="4" ry="2.5" fill="FILL"/><ellipse cx="29" cy="9" rx="4" ry="2.5" fill="FILL"/>',
  gingerman: '<circle cx="24" cy="10" r="5.5" fill="FILL"/><rect x="18" y="15" width="12" height="15" rx="5" fill="FILL"/><path d="M18 18 L9 22 M30 18 L39 22 M21 29 L18 41 M27 29 L30 41" stroke="FILL" stroke-width="5" stroke-linecap="round"/>',
  stocking: '<path d="M19 8 H32 V28 C32 33 30 38 24 39 H14 C9 39 8 32 13 30 L19 27Z" fill="FILL"/><rect x="17" y="5" width="17" height="6" rx="2" fill="FILL"/>',
  sack: '<path d="M12 40 C6 40 7 28 14 22 C17 19 20 18 21 17 H27 C28 18 31 19 34 22 C41 28 42 40 36 40Z" fill="FILL"/><path d="M21 15 L15 8 L23 12Z M27 15 L33 8 L25 12Z" fill="FILL"/>',
  pudding: '<circle cx="24" cy="27" r="14" fill="FILL"/><circle cx="22" cy="10" r="2.5" fill="FILL"/><circle cx="26" cy="11" r="2.5" fill="FILL"/><ellipse cx="18" cy="11" rx="4" ry="2" fill="FILL"/>',
  mitten: '<rect x="18" y="8" width="16" height="24" rx="8" fill="FILL"/><rect x="10" y="16" width="7" height="13" rx="3.5" transform="rotate(-35 13 22)" fill="FILL"/><rect x="16" y="32" width="20" height="7" rx="2" fill="FILL"/>',
  cutout: '<path d="M8 30 Q12 14 20 22 T32 18 T42 28 Q36 36 24 32 T8 30Z" fill="FILL"/>', circle: '<circle cx="24" cy="24" r="17" fill="FILL"/>',
  square: '<rect x="8" y="10" width="32" height="28" rx="6" fill="FILL"/>', oval: '<ellipse cx="24" cy="24" rx="19" ry="13" fill="FILL"/>', pill: '<rect x="5" y="15" width="38" height="18" rx="9" fill="FILL"/>',
  hexagon: '<path d="M24 6 L40 15 V33 L24 42 L8 33 V15Z" fill="FILL"/>', octagon: '<path d="M17 7 H31 L41 17 V31 L31 41 H17 L7 31 V17Z" fill="FILL"/>', pentagon: '<path d="M24 6 L41 19 L34 40 H14 L7 19Z" fill="FILL"/>',
  diamond: '<path d="M24 9 L44 24 L24 39 L4 24Z" fill="FILL"/>', triangle: '<path d="M24 7 L43 40 H5Z" fill="FILL" stroke="FILL" stroke-width="3" stroke-linejoin="round"/>',
  heart: '<path d="M24 40 C8 28 6 18 14 12 C19 9 23 12 24 15 C25 12 29 9 34 12 C42 18 40 28 24 40Z" fill="FILL"/>',
  star: `<path d="${star(5, 19, 9)}" fill="FILL" stroke="FILL" stroke-width="2" stroke-linejoin="round"/>`, burst: `<path d="${star(16, 19, 16)}" fill="FILL"/>`,
  rosette: '<circle cx="24" cy="24" r="15" fill="FILL"/>' + Array.from({ length: 16 }, (_, i) => `<circle cx="${(24 + 15 * Math.cos(i * Math.PI / 8)).toFixed(1)}" cy="${(24 + 15 * Math.sin(i * Math.PI / 8)).toFixed(1)}" r="3" fill="FILL"/>`).join(''),
  scallop: '<ellipse cx="24" cy="24" rx="16" ry="11" fill="FILL"/>' + Array.from({ length: 14 }, (_, i) => `<circle cx="${(24 + 16 * Math.cos(i * Math.PI / 7)).toFixed(1)}" cy="${(24 + 11 * Math.sin(i * Math.PI / 7)).toFixed(1)}" r="3.4" fill="FILL"/>`).join(''),
  flower: '<circle cx="24" cy="24" r="10" fill="FILL"/>' + Array.from({ length: 6 }, (_, i) => `<circle cx="${(24 + 10 * Math.cos(i * Math.PI / 3 - Math.PI / 2)).toFixed(1)}" cy="${(24 + 10 * Math.sin(i * Math.PI / 3 - Math.PI / 2)).toFixed(1)}" r="7" fill="FILL"/>`).join(''),
  cloud: '<path d="M10 34 a7 7 0 0 1 2 -13 a10 10 0 0 1 19 -4 a8 8 0 0 1 8 17Z" fill="FILL"/>',
  sun: `<circle cx="24" cy="24" r="11" fill="FILL"/><path d="${star(12, 19, 11)}" fill="FILL"/>`,
  drop: '<path d="M24 6 C30 16 37 23 37 30 a13 13 0 0 1 -26 0 C11 23 18 16 24 6Z" fill="FILL"/>', egg: '<path d="M24 6 C33 6 38 22 38 29 a14 13 0 0 1 -28 0 C10 22 15 6 24 6Z" fill="FILL"/>',
  leaf: '<path d="M8 38 C8 18 22 8 42 8 C42 28 30 40 8 38Z" fill="FILL"/>', apple: '<path d="M24 16 C18 11 8 13 9 25 C10 35 17 42 24 39 C31 42 38 35 39 25 C40 13 30 11 24 16Z M24 15 L26 6 L28 6 L26 15Z" fill="FILL"/>',
  house: '<path d="M6 22 L24 7 L42 22 H37 V41 H11 V22Z" fill="FILL"/>', shield: '<path d="M8 8 H40 V22 C40 32 32 39 24 43 C16 39 8 32 8 22Z" fill="FILL"/>',
  tag: '<path d="M6 24 L14 12 H42 V36 H14Z" fill="FILL"/>', ticket: '<path d="M5 13 H43 V20 a4 4 0 0 0 0 8 V35 H5 V28 a4 4 0 0 0 0 -8Z" fill="FILL"/>',
  stamp: '<rect x="8" y="11" width="32" height="26" fill="FILL"/>' + [12, 18, 24, 30, 36].flatMap(x => [`<circle cx="${x}" cy="11" r="1.8" fill="#fff"/>`, `<circle cx="${x}" cy="37" r="1.8" fill="#fff"/>`]).join(''),
  banner: '<path d="M10 16 H38 V30 H10Z M10 20 H3 L7 26 L3 32 H13Z M38 20 H45 L41 26 L45 32 H35Z" fill="FILL"/>', plaque: '<path d="M10 10 H38 a4 4 0 0 0 4 4 V34 a4 4 0 0 0 -4 4 H10 a4 4 0 0 0 -4 -4 V14 a4 4 0 0 0 4 -4Z" fill="FILL"/>',
  speech: '<path d="M6 10 H42 a4 4 0 0 1 4 4 V30 a4 4 0 0 1 -4 4 H20 L10 42 L13 34 H6 a4 4 0 0 1 -4 -4 V14 a4 4 0 0 1 4 -4Z" fill="FILL"/>',
  arch: '<path d="M10 40 V22 A14 14 0 0 1 38 22 V40Z" fill="FILL"/>',
  bone: '<path d="M12 14 a5 5 0 1 1 3 7 H33 a5 5 0 1 1 3 -7 a5 5 0 1 1 0 20 a5 5 0 1 1 -3 -7 H15 a5 5 0 1 1 -3 7 a5 5 0 1 1 0 -20Z" fill="FILL"/>',
};
const PLAQUE_WORDS = { magnet: 'magnet', pettag: 'tag', plant: 'label', gift: 'tag', number: 'plaque', keepsake: 'keepsake' };

export function itemPanels(ui) {
  const { h, sec, hint, row, slider, toggle, segmented, selectBox, textInput, colorPicker, fontButton, cards, btn, emojiIcon, motifIcon, svg, set, patternIcon: patIcon } = ui;
  const S = () => ui.state();
  const P = {};
  const head = (title, sub) => [h('h2', {}, title), h('p', { class: 'sub' }, sub)];
  const AMS_HINT = '"Same" keeps it all one colour.';
  const amsOn = p => S()[p].printMode === 'ams';
  // With or without an AMS, as in the name sign: what each choice means for this product
  const HOW = {
    organizer: () => ({ noams: 'Each colour prints on its own plate (no AMS needed). A name in its own colour prints lying flat, then presses into shallow pockets in the front of the box; a drop of glue holds it.', ams: 'Box and name print together in one go, and the AMS changes colours. The letters stand up, so Bambu Studio adds a few small snap-off supports.' }),
    shelf: () => ({ noams: 'Each letter prints in one colour on its own plate. A pattern on the back takes the letter\'s colour.', ams: 'The pattern on the back can have its own colour: the AMS changes to it and back.' }),
    rain: () => ({ noams: 'The pot, the frame or stand, the top and the tray each print on their own plate, in their own colour: no AMS needed. A name on the pot is raised in the pot\'s colour.', ams: 'The pot\'s name can have its own colour. The other pieces each print on their own plate.' }),
    pot: () => ({ noams: 'The name is raised in the pot\'s colour: a name on the side can\'t change colour without an AMS. A two-colour base still works: the printer pauses where the base ends, you swap the spool and press Resume.', ams: 'Pot, name and base each get their own colour in one print.' }),
    bookend: () => ({ noams: S().bookend.shape === 'letter' ? 'Letter bookends print in one colour each; a decoration takes the bookend\'s colour.' : 'Each colour prints on its own plate (no AMS needed). Text in its own colour prints flat, then presses into pockets in the panel.', ams: 'Bookend and text print together in one go, and the AMS changes colours.' }),
    party: () => ({ fit: 'Text in a second colour prints as its own flat pieces on their own plate (no AMS needed), then presses into matching pockets in the backing. A drop of glue makes it permanent.', noams: 'Every piece prints flat with one spool. Text in a second colour is its own band of layers: the Bambu Studio file pauses the printer where it starts, you swap the spool and press Resume. Stands print in the backing colour.', ams: 'The AMS changes to the text colour by itself, and a decoration can have its own colour.' }),
    ...Object.fromEntries(PLAQUES.map(q => [q, () => ({ fit: `The raised design in other colours prints as its own flat pieces on their own plate (no AMS needed), then presses into matching pockets in the ${PLAQUE_WORDS[q]}. The edge, icon and text can each have their own colour.`, noams: 'Prints in one go with one spool. Raised text and edges in a second colour are their own band of layers: the printer pauses where they start, you swap the spool and press Resume. The edge and icon take the text\'s colour.', ams: 'The AMS changes colours by itself, so the edge and the icon can each have their own colour.' })])),
    layered: () => ({ fit: 'The words, the frame and each decoration print flat as their own pieces, one plate per colour (no AMS needed), then press into matching pockets in the base. Each takes the colour of its top layer, unless the decorations have their own colours. A drop of glue makes it permanent.', noams: 'Each layer is one colour, so it prints in one go with one spool: the Bambu Studio file pauses where each layer starts, you swap the spool and press Resume. Using the same colour for two layers in a row saves a swap.', ams: 'The AMS changes colour at each layer by itself. Expect more purge waste than swapping by layer, since every layer change is a colour change.' }),
    birth: () => (S().birth.style === 'light' ? { fit: 'A night light always prints as pieces: the thin face and the tray each print on their own, and the cards, name and animal press into pockets in the face.' } : {
      fit: 'The letter prints on its own. The cards, the clock, the name and the animal print flat as their own pieces, then press into pockets in the letter. Each piece changes colour by height: the printer pauses for a spool swap, or the AMS changes it.',
      noams: 'The whole sign prints in one go with one spool. Each colour is its own band of layers: the Bambu Studio file pauses the printer where the next colour starts, you swap the spool and press Resume. About five swaps.',
      ams: 'The whole sign prints in one go and the AMS changes the colours by itself.' }),
    secret: () => ({ fit: 'The face and the tray each print on their own plate, in their own colour.', noams: 'The face and the tray each print on their own plate. A raised question is the face\'s last layers: the printer pauses for its colour.', ams: 'The face and the tray each print on their own plate; the AMS adds the question\'s colour.' }),
    projector: () => ({ fit: 'One piece in one colour.', noams: 'One piece in one colour.' }),
    sprinkler: () => ({ fit: 'One piece in one colour.', noams: 'One piece in one colour.' }),
    keychain: () => ({ noams: 'Each colour is its own layer, so every keychain prints in one go with one spool: the Bambu Studio file pauses the printer where the next colour starts, you swap the spool and press Resume. A decoration takes the name\'s colour.', ams: 'The AMS changes colours by itself, and a decoration can have its own colour.' }),
  };
  // the same choice as the name sign's "How it prints"; keychains and pots change colour by layer instead of pieces
  const BY_LAYER = { layered: true, keychain: true, pot: true, rain: true, party: true, magnet: true, pettag: true, plant: true, gift: true, number: true };
  const howItPrints = p => {
    const o = S()[p], pockets = !amsOn(p) && (p === 'organizer' || (p === 'bookend' && o.shape !== 'letter'));
    if (p === 'birth' && S().birth.style === 'light') return sec('How it prints', hint(HOW.birth().fit));
    if (p === 'party' || p === 'layered' || p === 'birth' || PLAQUES.includes(p)) { // three ways: fit-together pieces, swap by layer, or AMS
      const fit = o.printMode === 'fit';
      return sec('How it prints',
        cards(`${p}.printMode`, { fit: 'Fit-together pieces', noams: 'One spool, swap by layer', ams: 'One multi-colour print' }, id => emojiIcon(id === 'ams' ? '🌈' : id === 'fit' ? '🧩' : '🔁')),
        hint(HOW[p]()[o.printMode] || HOW[p]().noams),
        o.printMode === 'ams' && !multiColour(S().fit) ? h('div', { class: 'callout' }, colourNote(S().fit)) : null,
        fit ? [slider('Pocket depth', `${p}.pocket`, 0, PLAQUES.includes(p) ? 3 : p === 'layered' ? Math.max(0.4, o.baseT - 0.8) : p === 'birth' ? 3 : Math.max(0.4, o.thick - 0.8), 0.2, 'mm', { hint: p === 'layered' ? '0 = no pocket: glue the pieces on flat. The base thickness limits how deep it can go.' : PLAQUES.includes(p) ? `0 = no pocket: glue the pieces on flat. A deeper pocket makes the ${PLAQUE_WORDS[p]} a little thicker.` : '0 = no pocket: glue the text on flat. The backing\'s thickness limits how deep it can go.' }),
          slider('Fit clearance', `${p}.pocketTol`, 0.05, 0.4, 0.05)] : null);
    }
    return sec('How it prints',
      cards(`${p}.printMode`, { noams: BY_LAYER[p] ? 'One spool, swap by layer' : 'Fit-together pieces', ams: 'One multi-colour print' }, id => emojiIcon(id === 'ams' ? '🌈' : BY_LAYER[p] ? '🔁' : '🧩')),
      hint(HOW[p]()[amsOn(p) ? 'ams' : 'noams']),
      amsOn(p) && !multiColour(S().fit) ? h('div', { class: 'callout' }, colourNote(S().fit)) : null,
      pockets ? [slider('Pocket depth', `${p}.pocket`, 0, p === 'organizer' ? 3 : 8, 0.2, 'mm', { hint: p === 'organizer' ? '0 = no pocket: glue the pieces on flat. The box wall limits how deep it can go.' : '0 = no pocket: glue the text on flat.' }),
        slider('Fit clearance', `${p}.tol`, 0.05, 0.4, 0.05)] : null);
  };

  // Each line of text has its own size and boldness. The second line is stored as a share of the first, so
  // the overall size slider scales both; here it is shown in mm, and changing one line leaves the other alone.
  function lineSizes(p, min, max, maxBold, boldHint) {
    const o = S()[p], mono = o.kind === 'monogram', two = mono || !!o.line2;
    const set1 = (x, commit) => ui.update(s => { const t = s[p]; if (two && !mono && x > 0) t.line2Ratio *= t.textH / x; t.textH = x; }, commit);
    const bold1 = (x, commit) => ui.update(s => { const t = s[p]; if (two && t.bold2 == null) t.bold2 = t.bold; t.bold = x; }, commit);
    return [
      sec(mono ? 'Big letter' : two ? 'First line' : 'Size',
        slider(mono ? 'Size' : 'Letter height', `${p}.textH`, min, max, 0.5, 'mm', { hardMin: 2, onSet: set1, hint: mono ? 'The name underneath grows with it.' : 'The height of a capital letter.' }),
        slider('Boldness', `${p}.bold`, 0, maxBold, 0.1, 'mm', { hint: boldHint, onSet: bold1 })),
      two ? sec(mono ? 'Name' : 'Second line',
        mono ? null : slider('Letter height', `${p}.line2Ratio`, Math.min(3, min), max, 0.5, 'mm', { hardMin: 1, value: o.textH * o.line2Ratio, onSet: (x, commit) => ui.update(s => { s[p].line2Ratio = x / s[p].textH; }, commit) }),
        slider('Boldness', `${p}.bold2`, 0, maxBold, 0.1, 'mm', { value: o.bold2 ?? o.bold })) : null,
    ];
  }

  // name colour + one decoration, shared by every item
  function colours(p, bodyLabel, textLabel, extra = [], { decoColour = true } = {}) {
    const o = S()[p];
    return [
      sec('Colours',
        row(bodyLabel, colorPicker(`${p}.color`)),
        textLabel ? row(textLabel, colorPicker(`${p}.${p === 'organizer' ? 'nameColor' : 'textColor'}`, { allowNone: true, noneLabel: 'Same' })) : null,
        ...extra,
        textLabel ? hint(p === 'organizer' || p === 'bookend'
          ? (amsOn(p) ? '"Same" keeps it all one colour. Another colour prints in the same go, with the AMS.' : '"Same" keeps the name part of the box. Pick another colour and the name becomes its own piece on its own plate, to glue on: no AMS needed.')
          : AMS_HINT) : null),
      sec('Decoration',
        cards(`${p}.deco.type`, { none: 'None', ...Object.fromEntries(DECOS.map(k => [k, MOTIFS[k].label.replace(' (1 color)', '')])) },
          id => (id === 'none' ? emojiIcon('∅') : motifIcon(id)), 'four'),
        o.deco.type !== 'none' ? [
          segmented(`${p}.deco.where`, p === 'keychain' ? { end: 'After the name', start: 'Before', both: 'Both sides', hat: 'On the first letter' } : { end: 'After the name', start: 'Before', both: 'Both sides' }),
          slider('Size', `${p}.deco.size`, 0.4, 1.8, 0.05, '×'),
          decoColour ? row('Colour', colorPicker(`${p}.deco.color`, { allowNone: true, noneLabel: 'Same' })) : null,
        ] : hint('Off by default. A decoration takes the name\'s colour unless you pick another.')),
    ];
  }
  const shapeIcon = (paths, c) => svg('0 0 48 48', paths.replace(/FILL/g, c));
  // little pictures of each pot texture: a cup with its pattern drawn in darker lines
  function texIcon(id, c) {
    const L = (d, w = 2) => `<path d="${d}" stroke="#0006" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    const cols = n => [...Array(n).keys()].map(i => 13 + i * 22 / (n - 1));
    const lines = {
      smooth: '',
      ribs: cols(5).map(x => L(`M${x} 12 V40`, 3)).join(''),
      flutes: cols(5).map(x => L(`M${x} 12 V40`, 1.4)).join(''),
      scallop: '<path d="M10 12 Q13 26 10 40 M17 12 Q20 26 17 40 M24 12 Q27 26 24 40 M31 12 Q34 26 31 40 M38 12 Q41 26 38 40" stroke="#0006" stroke-width="1.6" fill="none"/>',
      twist: cols(5).map(x => L(`M${x - 4} 40 L${x + 4} 12`)).join(''),
      waves: cols(4).map(x => L(`M${x} 12 Q${x + 4} 19 ${x} 26 T${x} 40`)).join(''),
      diamonds: L('M10 19 L17 12 L31 26 L38 19 M10 33 L31 12 M17 40 L38 19 M10 19 L31 40 M24 40 L38 26', 1.4),
      quilted: L('M10 12 L38 40 M10 26 L24 40 M24 12 L38 26 M38 12 L10 40 M24 12 L10 26 M38 26 L24 40', 1.4),
      rings: [16, 22, 28, 34].map(y => L(`M10 ${y} H38`)).join(''),
      lattice: L('M10 16 L24 40 M17 12 L31 40 M24 12 L38 36 M38 16 L24 40 M31 12 L17 40 M24 12 L10 36', 1.6),
      knit: [12, 20, 28].map(x => [16, 24, 32].map(y => L(`M${x} ${y} L${x + 4} ${y + 6} L${x + 8} ${y}`, 1.5)).join('')).join(''),
      stones: L('M10 22 L18 20 L22 12 M18 20 L20 30 L10 32 M20 30 L30 28 L38 30 M30 28 L28 19 L38 18 M28 19 L22 12 M20 30 L24 42', 1.4),
      honeycomb: [[16, 18], [32, 18], [24, 30], [16, 42], [32, 42], [40, 30], [8, 30]].map(([x, y]) => L(`M${x - 5} ${y - 3} L${x} ${y - 6} L${x + 5} ${y - 3} L${x + 5} ${y + 3} L${x} ${y + 6} L${x - 5} ${y + 3}Z`, 1.3)).join(''),
      bamboo: cols(4).map(x => L(`M${x} 12 V40`, 4)).join('') + [20, 33].map(y => L(`M10 ${y} H38`, 1.2)).join(''),
      swirl: cols(5).map(x => L(`M${x - 8} 40 Q${x} 26 ${x + 8} 12`, 2.4)).join(''),
      ripples: [16, 23, 30, 37].map(y => L(`M10 ${y} Q17 ${y - 3} 24 ${y} T38 ${y}`, 1.6)).join(''),
      scales: [14, 22, 30].map((y, r) => [0, 1, 2, 3].map(i => L(`M${10 + i * 8 + (r % 2) * 4 - 4} ${y} A4 4 0 0 0 ${10 + i * 8 + (r % 2) * 4 + 4} ${y}`, 1.3)).join('')).join(''),
    }[id];
    return svg('0 0 48 48', `<rect x="9" y="10" width="30" height="32" rx="4" fill="${c}"/>${lines}`);
  }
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
      howItPrints('organizer'),
      sec('Compartments',
        cards('organizer.cellPlan', { equal: 'All the same', wide: 'Wide middle', notes: 'Note-pad well', grid: 'Two rows', slots: 'Palette slots', lipstick: 'Lipstick holes' }, id => shapeIcon({
          slots: '<path d="M6 12 H42 V38 H6Z M9 15 V35 H12 V15Z M14.5 15 V35 H17.5 V15Z M20 15 V35 H23 V15Z M25.5 15 V35 H28.5 V15Z M31 15 V35 H34 V15Z M36.5 15 V35 H39 V15Z" fill="FILL" fill-rule="evenodd"/>',
          lipstick: '<path d="M6 12 H42 V38 H6Z" fill="FILL"/><g fill="#0005"><circle cx="13" cy="19" r="3.4"/><circle cx="24" cy="19" r="3.4"/><circle cx="35" cy="19" r="3.4"/><circle cx="13" cy="31" r="3.4"/><circle cx="24" cy="31" r="3.4"/><circle cx="35" cy="31" r="3.4"/></g>',
          equal: '<path d="M6 12 H42 V38 H6Z M9 15 V35 H17 V15Z M20 15 V35 H28 V15Z M31 15 V35 H39 V15Z" fill="FILL" fill-rule="evenodd"/>',
          wide: '<path d="M6 12 H42 V38 H6Z M9 15 V35 H14 V15Z M17 15 V35 H31 V15Z M34 15 V35 H39 V15Z" fill="FILL" fill-rule="evenodd"/>',
          notes: '<path d="M6 12 H42 V38 H6Z M9 15 V35 H14 V15Z M17 15 V35 H22 V15Z M25 15 V35 H39 V15Z" fill="FILL" fill-rule="evenodd"/>',
          grid: '<path d="M6 12 H42 V38 H6Z M9 15 V23.5 H17 V15Z M20 15 V23.5 H28 V15Z M31 15 V23.5 H39 V15Z M9 26.5 V35 H17 V26.5Z M20 26.5 V35 H28 V26.5Z M31 26.5 V35 H39 V26.5Z" fill="FILL" fill-rule="evenodd"/>',
        }[id], O.color)),
        O.cellPlan === 'slots' ? slider('Slot width', 'organizer.slotW', 10, 60, 1, 'mm', { hint: 'For eyeshadow palettes standing on edge. Most palettes are 10–20 mm thick; 20 mm leaves room to lift them out.' }) : null,
        O.cellPlan === 'lipstick' || O.backStyle === 'tiers' || O.backStyle === 'block' ? slider('Hole size', 'organizer.holeD', 12, 60, 0.5, 'mm', { hint: 'Lipsticks: 24 mm. Mascara and eyeliner: 18 mm. Nail polish: about 40 mm.' }) : null,
        O.cellPlan !== 'lipstick' && O.cellPlan !== 'slots' ? slider('How many', 'organizer.cells', 1, 6, 1, '') : null,
        O.cellPlan === 'notes' ? hint('Sticky notes are 76 mm square: make the box at least 90 mm deep and add width until the end compartment is 80 mm wide.') : null,
        slider('Box height', 'organizer.boxH', 20, 220, 1), slider('Box depth (front to back)', 'organizer.boxD', 30, 200, 1),
        slider('Extra width', 'organizer.extraW', 0, 160, 1, 'mm', { hint: 'The box is as wide as the name. Add width for more room.' })),
      sec('Top edge', cards('organizer.top', { flat: 'Straight', scallop: 'Scalloped', wave: 'Wavy', arch: 'Arched', steps: 'Stepped', slant: 'Sloped (side view)' }, id => shapeIcon({
        slant: '<path d="M6 40 V26 L42 10 V40Z" fill="FILL"/>',
        flat: '<path d="M6 14 H42 V40 H6Z" fill="FILL"/>',
        scallop: '<path d="M6 40 V18 A6 6 0 0 1 18 18 A6 6 0 0 1 30 18 A6 6 0 0 1 42 18 V40Z" fill="FILL"/>',
        wave: '<path d="M6 40 V18 Q15 10 24 18 T42 18 V40Z" fill="FILL"/>',
        arch: '<path d="M6 40 V20 Q24 6 42 20 V40Z" fill="FILL"/>',
        steps: '<path d="M6 40 V24 H18 V14 H30 V24 H42 V40Z" fill="FILL"/>',
      }[id], O.color))),
      sec('Walls', segmented('organizer.surface', { plain: 'Smooth', ribs: 'Ribbed', grooves: 'Grooved' }), hint('Ribs stand out from the walls; grooves are cut in, like fluted pottery.')),
      sec('Back row', toggle('Add a taller row at the back', 'organizer.backRow', { hint: 'A second, taller row behind the first: pens at the back, small things at the front.' }),
        O.backRow ? [
          cards('organizer.backStyle', { box: 'Box', cups: 'Round pen cups', hex: 'Hexagon cups', tiers: 'Lipstick tiers', block: 'Lipstick block' }, id => shapeIcon({
            tiers: '<path d="M6 40 V30 H18 V22 H30 V14 H42 V40Z" fill="FILL"/><g fill="#0005"><circle cx="12" cy="33" r="2.4"/><circle cx="24" cy="25" r="2.4"/><circle cx="36" cy="17" r="2.4"/></g>',
            block: '<path d="M6 12 H42 V40 H6Z" fill="FILL"/><g fill="#0005"><circle cx="13" cy="20" r="3"/><circle cx="24" cy="20" r="3"/><circle cx="35" cy="20" r="3"/><circle cx="13" cy="31" r="3"/><circle cx="24" cy="31" r="3"/><circle cx="35" cy="31" r="3"/></g>',
            box: '<path d="M6 10 H42 V38 H6Z M9 13 V35 H22.5 V13Z M25.5 13 V35 H39 V13Z" fill="FILL" fill-rule="evenodd"/>',
            cups: '<circle cx="12" cy="24" r="7" fill="FILL"/><circle cx="24" cy="24" r="7" fill="FILL"/><circle cx="36" cy="24" r="7" fill="FILL"/>',
            hex: '<path d="M6 20 L12 16 L18 20 V28 L12 32 L6 28Z M18 20 L24 16 L30 20 V28 L24 32 L18 28Z M30 20 L36 16 L42 20 V28 L36 32 L30 28Z" fill="FILL"/>',
          }[id], O.color)),
          slider('Back row height', 'organizer.backH', 30, 260, 1), slider('Back row depth', 'organizer.backD', 20, 150, 1),
          O.backStyle === 'tiers' || O.backStyle === 'block' ? [
            slider('Hole depth', 'organizer.holeDepth', 15, 80, 1, 'mm', { hint: 'About 40 mm holds a lipstick upright. The block is solid below the holes.' }),
            hint(O.backStyle === 'tiers' ? 'Rows of holes that step up towards the back, so every lipstick shows. Add depth for more rows.' : 'A block full of holes, as many as fit.')]
          : slider(O.backStyle === 'box' || !O.backStyle ? 'Back compartments' : 'How many cups', 'organizer.backCells', 1, 6, 1, ''),
          O.backStyle === 'cups' || O.backStyle === 'hex' ? hint('The middle cups are tallest. Their width follows the depth, and they shrink to fit behind the box.') : null] : null),
      sec('Build', slider('Walls', 'organizer.wall', 1.6, 4, 0.1), slider('Floor', 'organizer.floor', 1.6, 5, 0.1), slider('Corner rounding', 'organizer.corner', 0, 15, 0.5),
        toggle('Fuzzy skin (matte, stone-like)', 'organizer.fuzzy', { hint: 'Bambu Studio roughens the outside walls slightly, which hides layer lines.' })),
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
      O.nameStyle === 'front' ? sec('Outline', slider('Outline round the letters', 'organizer.outline', 0, 8, 0.5, 'mm', { hint: '0 = no outline. A layer behind the letters, like a sticker. Give it its own colour in Colours & decor.' })) : null,
      O.nameStyle === 'raised' ? sec('Letters',
        slider('Letter height', 'organizer.letterH', 8, 150, 1), slider('Raised by', 'organizer.raise', 0.6, 4, 0.1),
        slider('Letter spacing', 'organizer.spacing', -2, 6, 0.1, ''), slider('Boldness', 'organizer.bold', 0, 2, 0.1)) : null,
    ];
  };
  P.o_colors = () => [...head('Colours & decor', 'One colour by default. Pick a second colour for the name only if you want it.'), ...colours('organizer', 'Box', 'Name', S().organizer.outline > 0 && S().organizer.nameStyle === 'front' ? [row('Outline', colorPicker('organizer.outlineColor', { allowNone: true, noneLabel: 'Same' }))] : [])];

  // ---------------- letter shelf
  P.s_letters = () => [
    ...head('Letter shelf', 'Hollow wall letters with shelves inside, for toy cars, figures or little treasures. Each letter is its own print.'),
    ui.overallSize(),
    howItPrints('shelf'),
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
    sec('Layout', cards('shelf.layout', { shelves: 'Shelves', cubbies: 'Cubbies', stagger: 'Staggered' }, id => shapeIcon({
      shelves: '<path d="M8 6 H40 V42 H8Z M12 18 H36 V21 H12Z M12 30 H36 V33 H12Z" fill="FILL" fill-rule="evenodd"/>',
      cubbies: '<path d="M8 6 H40 V42 H8Z M12 18 H36 V21 H12Z M12 30 H36 V33 H12Z M22.5 10 H25.5 V38 H22.5Z" fill="FILL" fill-rule="evenodd"/>',
      stagger: '<path d="M8 6 H40 V42 H8Z M12 18 H30 V21 H12Z M18 30 H36 V33 H18Z" fill="FILL" fill-rule="evenodd"/>',
    }[id], S().shelf.color)),
      S().shelf.layout === 'cubbies' ? slider('Cubby width', 'shelf.cubbyW', 40, 160, 1, 'mm', { hint: '1:64 cars are about 70 mm long, so 78 mm fits one with room to spare.' }) : null),
    sec('Sizes',
      slider('Space between shelves', 'shelf.spacing', 20, 160, 1, 'mm', { hint: '1:64 toy cars are about 30 mm tall, so 42 mm leaves room to lift them out.' }),
      slider('Depth', 'shelf.depth', 20, 120, 1), slider('Shelf thickness', 'shelf.shelfT', 2, 6, 0.2),
      slider('Outside wall', 'shelf.wall', 2, 6, 0.2), slider('Back panel', 'shelf.back', 2, 5, 0.2),
      slider('Rounded front edge', 'shelf.bevel', 0, 2.5, 0.1, 'mm', { hint: 'Softens the front edges of the walls and shelves.' })),
  ];
  P.s_colors = () => {
    const Sh = S().shelf, n = Math.min(8, [...Sh.text.replace(/\s+/g, '')].length || 1);
    return [
      ...head('Colours & hanging', 'Every letter prints on its own plate, so a different colour per letter still needs no AMS.'),
      sec('Colours', toggle('A different colour for each letter', 'shelf.perLetter'),
        Sh.perLetter ? [...Array(n).keys()].map(i => row(`Letter ${i + 1} (${[...(Sh.caps ? Sh.text.toUpperCase() : Sh.text).replace(/\s+/g, '')][i] || ''})`, colorPicker(`shelf.colors.${i}`)))
          : row('Colour', colorPicker('shelf.color'))),
      sec('Pattern on the back', cards('shelf.pattern', { none: 'None', dots: 'Dots', stripes: 'Stripes', checks: 'Checks', stars: 'Stars', hearts: 'Hearts', flowers: 'Flowers', paws: 'Paws', laceflowers: 'Lace flowers', lacebutterflies: 'Lace butterflies', lacemedallions: 'Lace medallions' },
        id => (id === 'none' ? emojiIcon('∅') : id === 'dots' ? emojiIcon('⚪') : id === 'stripes' ? emojiIcon('🟰') : id === 'checks' ? emojiIcon('🏁') : motifIcon({ stars: 'star', hearts: 'heart', flowers: 'flower1', paws: 'paw', laceflowers: 'lflower', lacebutterflies: 'lbutterfly', lacemedallions: 'lmandala' }[id])), 'four'),
        Sh.pattern && Sh.pattern !== 'none' && amsOn('shelf') ? row('Pattern colour', colorPicker('shelf.patternColor', { allowNone: true, noneLabel: 'Same' })) : hint('A raised pattern inside each letter, between the shelves.')),
      sec('Hanging', toggle('Keyhole slots on the back', 'shelf.keyholes', { hint: 'For a screw with a head up to 9 mm wide. Bigger letters get two. Screws are not printed.' })),
    ];
  };

  // ---------------- pot
  const potShape = K => () => {
    const Pt = S()[K], plant = Pt.use === 'plant';
    const c = Pt.color;
    return [
      ...(K === 'pot' ? head('Pen or plant pot', 'A cup with a name on the front. Plant pots get a drain hole and a saucer.') : head('Pot', 'The pot under the cloud: shape, texture and size. It sits in a base tray that catches the water.')),
      ui.overallSize(),
      howItPrints(K),
      K === 'pot' && sec('Use it as', cards(`${K}.use`, { pen: 'Pen / brush holder', plant: 'Plant pot' }, id => emojiIcon(id === 'pen' ? '✏️' : '🪴'))),
      sec('Shape', cards(`${K}.shape`, { round: 'Round', hex: 'Hexagon', octagon: 'Octagon', square: 'Square' }, id => shapeIcon({
        octagon: '<path d="M17 6 H31 L42 17 V31 L31 42 H17 L6 31 V17Z" fill="FILL"/>',
        round: '<circle cx="24" cy="24" r="17" fill="FILL"/>',
        hex: '<path d="M14 8 H34 L43 24 L34 40 H14 L5 24Z" fill="FILL"/>',
        square: '<rect x="7" y="7" width="34" height="34" rx="7" fill="FILL"/>',
      }[id], c))),
      sec('Silhouette', cards(`${K}.profile`, { straight: 'Straight', rounded: 'Soft edges', barrel: 'Barrel', bowl: 'Round bowl', tulip: 'Tulip', cauldron: 'Cauldron' }, id => shapeIcon({
        straight: '<path d="M12 8 H36 V42 H12Z" fill="FILL"/>',
        rounded: '<path d="M18 8 H30 Q38 8 38 16 V34 Q38 42 30 42 H18 Q10 42 10 34 V16 Q10 8 18 8Z" fill="FILL"/>',
        barrel: '<path d="M14 8 H34 Q42 25 34 42 H14 Q6 25 14 8Z" fill="FILL"/>',
        bowl: '<path d="M15 8 H33 Q46 22 33 42 H15 Q2 22 15 8Z" fill="FILL"/>',
        tulip: '<path d="M8 8 H40 Q34 30 32 42 H16 Q14 30 8 8Z" fill="FILL"/>',
        cauldron: '<path d="M15 8 H33 Q44 26 34 42 H14 Q4 26 15 8Z" fill="FILL"/>',
      }[id], c)), hint('Curves are kept gentle enough to print without supports.')),
      sec('Surface', cards(`${K}.texture`, { smooth: 'Smooth', ribs: 'Ribbed', flutes: 'Fluted', scallop: 'Scalloped', twist: 'Spiral', swirl: 'Swirl', waves: 'Wavy', ripples: 'Ripples', diamonds: 'Diamonds', quilted: 'Quilted', lattice: 'Lattice', knit: 'Knit', stones: 'Stones', honeycomb: 'Honeycomb', bamboo: 'Bamboo', scales: 'Scales', rings: 'Rings' }, id => texIcon(id, c), 'four'),
        Pt.texture && Pt.texture !== 'smooth' ? [
          Pt.texture !== 'rings' ? slider(Pt.texture === 'ripples' ? 'Ripples' : 'How many', `${K}.texN`, 6, 90, 1, '') : null,
          slider('Depth', `${K}.texDepth`, 0.6, 3.5, 0.1, 'mm'),
          hint('The texture stays clear of the name, so the name sits on a smooth patch.')] : null),
      sec('Bands', segmented(`${K}.bands`, { none: 'None', rim: 'Rim on top', foot: 'Foot', both: 'Both' }),
        slider('Two-colour base', `${K}.baseH`, 0, 60, 1, 'mm', { hint: '0 = off. A smooth band round the bottom. Give it its own colour in Colours & decor.' })),
      sec('Finish', toggle('Fuzzy skin (matte, stone-like)', `${K}.fuzzy`, { hint: 'Bambu Studio roughens the outside wall slightly, which hides layer lines. Set in the file, nothing to change by hand.' })),
      sec('Size', slider('Width', `${K}.dia`, 40, 200, 1), slider('Height', `${K}.height`, 30, 250, 1),
        slider('Top width', `${K}.taper`, 0.7, 1.4, 0.01, '×', { hint: 'Above 1 the pot gets wider towards the top, like a flower pot.' }),
        Pt.shape !== 'round' ? slider('Corner rounding', `${K}.corner`, 0, 40, 0.5) : null,
        slider('Wall', `${K}.wall`, 1.6, 4, 0.1), slider('Floor', `${K}.floor`, 2, 6, 0.1)),
      !plant ? sec('Inside', segmented(`${K}.inside`, { open: 'Open', half: '2 sections', cross: '4 sections' })) : null,
      K === 'pot' && plant ? sec('Plant pot', toggle('Drain hole', `${K}.drain`), toggle('Saucer underneath', `${K}.saucer`, { hint: 'A separate dish. Little ribs keep the pot out of the water.' })) : null,
    ];
  };
  const potName = K => () => {
    const Pt = S()[K];
    return [
      ...head('Name', 'Raised or engraved on the front. On a round pot the name follows the curve.'),
      sec('Name', textInput(`${K}.text`, { placeholder: 'Type a name', max: 24 }), row('Font', fontButton(`${K}.font`, 'Name', `${K}.text`))),
      sec('Style', segmented(`${K}.style`, { raised: 'Raised', engraved: 'Engraved' }),
        slider('Letter height', `${K}.textH`, 6, 120, 0.5), slider('Height on the pot', `${K}.pos`, 0, 1, 0.01, '', { hint: '0 = bottom, 1 = top' }),
        Pt.style === 'raised' ? slider('Raised by', `${K}.raise`, 0.6, 3, 0.1) : null, slider('Boldness', `${K}.bold`, 0, 2, 0.1)),
      sec('Face', cards(`${K}.face`, { none: 'None', smile: 'Smile', happy: 'Happy', sleepy: 'Sleepy', wink: 'Wink', cat: 'Cat' },
        id => emojiIcon({ none: '∅', smile: '🙂', happy: '😊', sleepy: '😴', wink: '😉', cat: '🐱' }[id]), 'four'),
        Pt.face && Pt.face !== 'none' ? slider('Face size', `${K}.faceSize`, 0.5, 1.8, 0.05, '×', { hint: 'The face sits above the name, in the name\'s colour. Clear the name for a face on its own.' }) : null),
    ];
  };
  const potColors = K => () => {
    const Pt = S()[K];
    return [...head('Colours & decor', 'One colour by default.'),
      ...colours(K, 'Pot', Pt.style === 'raised' && amsOn(K) ? 'Name' : null, [
        Pt.baseH > 0 ? row('Base band', colorPicker(`${K}.baseColor`, { allowNone: true, noneLabel: 'Same' })) : null,
        K === 'pot' && Pt.use === 'plant' && Pt.saucer ? row('Saucer', colorPicker(`${K}.saucerColor`, { allowNone: true, noneLabel: 'Same' })) : null], { decoColour: amsOn(K) })];
  };

  P.p_shape = potShape('pot'); P.p_name = potName('pot'); P.p_colors = potColors('pot');
  P.r_pot = potShape('rain'); P.r_name = potName('rain');
  P.r_cloud = () => {
    const Rn = S().rain;
    const arch = Rn.frame === 'arch', lock = arch && Rn.archShape === 'lock', rainTop = !arch || Rn.archTop !== 'lamp';
    const CLOUDS = { classic: 'Classic', puffy: 'Puffy', long: 'Long', round: 'Round', sunny: 'Sun behind' };
    const cloudIco = id => emojiIcon({ classic: '☁️', puffy: '🌥️', long: '🌫️', round: '⛅', sunny: '🌤️' }[id]);
    return [...head(arch ? 'Frame & top' : 'Cloud & stand', arch ? 'A frame over the pot. Its top holds a rain dish, a lamp shade, or both to swap.' : 'Pour water into the cloud: it rains through small holes onto the plant.'),
      sec('Style', cards('rain.frame', { cloud: 'Cloud on a stand', arch: 'Frame over the pot' }, id => emojiIcon(id === 'arch' ? '🌂' : '☁️'))),
      arch ? sec('Frame',
        row('Shape', cards('rain.archShape', { round: 'Round arch', pointed: 'Pointed', square: 'Square', spiral: 'Spiral', lock: 'Padlock' }, id => emojiIcon({ round: '🌂', pointed: '⛪', square: '⊓', spiral: '🌀', lock: '🔒' }[id]), 'four')),
        lock ? hint('The frame is the shackle and the rain box hangs as the lock body, with a keyhole on its front.') : null,
        row('Pillars stand in', cards('rain.postsIn', { tray: 'The base tray', pot: 'Built into the pot' }, id => emojiIcon(id === 'pot' ? '⫿' : '⊔'))),
        hint(Rn.postsIn === 'pot' ? 'The pot gets a socket on each side, joined to its wall. The pillars push into them, and the pot holds the whole frame.' : 'The pillars stand in sockets in the base tray, beside the pot. Any pot shape fits.')) : null,
      arch ? sec('Top', row('What hangs from it', cards('rain.archTop', { rain: 'Rain dish', lamp: 'Lamp shade', both: 'Both, to swap' }, id => emojiIcon({ rain: '🌧️', lamp: '💡', both: '🔁' }[id]))),
        Rn.archTop !== 'lamp' && !lock ? row('Dish shape', cards('rain.dishStyle', { round: 'Round', scallop: 'Scalloped', flower: 'Flower', hex: 'Hexagon', square: 'Square', heart: 'Heart', cloud: 'Cloud' }, id => emojiIcon({ round: '⚪', scallop: '🌼', flower: '🌸', hex: '⬡', square: '⬜', heart: '💗', cloud: '☁️' }[id]), 'four')) : null,
        Rn.archTop !== 'lamp' && !lock && Rn.dishStyle === 'cloud' ? row('Cloud shape', cards('rain.cloudStyle', CLOUDS, cloudIco, 'four')) : null,
        slider('Height above the pot', 'rain.archGap', 30, 250, 1, 'mm'),
        Rn.archTop !== 'rain' ? slider('Battery puck light width', 'rain.puckD', 40, 120, 1, 'mm', { hint: 'Measure across your round battery LED light. It pushes into a ring inside the shade.' }) : null) : null,
      arch ? null : sec('Cloud', row('Shape', cards('rain.cloudStyle', CLOUDS, cloudIco, 'four')), slider('Width', 'rain.cloudW', 80, 300, 1, 'mm'),
        toggle('Depth: match the pot', 'rain.cloudD', { onSet: on => set('rain.cloudD', on ? 0 : Math.round((S().rain.dia || 100) * 0.9)) }),
        Rn.cloudD ? slider('Depth', 'rain.cloudD', 40, 200, 1, 'mm') : null,
        slider('Height above the pot', 'rain.cloudGap', 20, 200, 1, 'mm'),
        row('Words on the cloud', textInput('rain.cloudText', { placeholder: 'e.g. rain', max: 16 })),
        String(Rn.cloudText || '').trim() ? row('Font', fontButton('rain.cloudFont', 'Aa', 'rain.cloudText')) : null),
      !rainTop ? null : sec('Rain', row('Hole pattern', cards('rain.holes', { scatter: 'Scattered', grid: 'Even', ring: 'Ring', heart: 'Heart', letter: 'A letter' }, id => emojiIcon({ scatter: '🌧️', grid: '⠿', ring: '◌', heart: '💗', letter: '🔤' }[id]), 'four')),
        Rn.holes === 'letter' ? row('Letter', textInput('rain.holeLetter', { placeholder: (Rn.text || 'A').slice(0, 1), max: 1 })) : null,
        Rn.holes === 'scatter' || Rn.holes === 'grid' || Rn.holes === 'ring' ? slider('How many holes', 'rain.holeN', 4, 80, 1, '') : null,
        slider('Hole size', 'rain.holeD', 0.8, 2.5, 0.1, 'mm', { hint: 'Smaller holes rain more slowly. 1.2–1.6 mm gives a gentle shower.' }),
        Rn.holes === 'scatter' ? h('div', { class: 'btnrow' }, btn('Shuffle', () => set('rain.seed', (Rn.seed | 0) + 1))) : null,
        hint('To hold water, print the top in PETG with 3 or more walls. If a hole comes out closed, clear it with a needle.')),
      sec(arch ? 'Pillars' : 'Stand', arch ? null : row('Shape', cards('rain.stand', { bolt: 'Lightning', wave: 'Wavy', scurve: 'S-curve', straight: 'Straight' }, id => emojiIcon({ bolt: '⚡', wave: '〰️', scurve: '🪝', straight: '▮' }[id]), 'four')),
        !arch && Rn.stand !== 'straight' ? slider('How wavy', 'rain.standAmp', 5, 60, 1, 'mm') : null,
        slider('Width', 'rain.standW', 10, 30, 0.5, 'mm'), slider('Thickness', 'rain.standT', 6, 16, 0.5, 'mm'),
        slider('Fit in the sockets', 'rain.standTol', 0.1, 0.6, 0.05, 'mm', { hint: 'The gap round each end. Lower is tighter: 0.25 mm holds without glue on most printers.' })),
      sec('Base tray', slider('Tray height', 'rain.trayH', 8, 30, 0.5, 'mm', { hint: 'Catches water that runs through the pot.' })),
    ];
  };
  P.r_colors = () => {
    const Rn = S().rain;
    return [...head('Colours', 'Each piece prints on its own, so each can have its own colour without an AMS.'),
      sec('Colours', row('Pot', colorPicker('rain.color')), Rn.style === 'raised' && amsOn('rain') ? row('Name', colorPicker('rain.textColor', { allowNone: true, noneLabel: 'Same' })) : null,
        row(Rn.frame !== 'arch' ? 'Cloud' : Rn.archTop === 'lamp' ? 'Lamp shade' : Rn.archTop === 'both' ? 'Dish & shade' : 'Rain dish', colorPicker('rain.cloudColor')), row(Rn.frame === 'arch' ? 'Frame' : 'Stand', colorPicker('rain.standColor', { allowNone: true, noneLabel: 'Same as pot' })),
        row('Base tray', colorPicker('rain.trayColor', { allowNone: true, noneLabel: 'Same as pot' })),
        Rn.baseH > 0 ? row('Base band', colorPicker('rain.baseColor', { allowNone: true, noneLabel: 'Same' })) : null)];
  };

  // ---------------- bookends
  P.b_shape = () => {
    const B = S().bookend, c = B.color;
    return [
      ...head('Bookends', 'A pair. The foot slides under the books and their weight holds the bookend up.'),
      ui.overallSize(),
      howItPrints('bookend'),
      sec('Shape', cards('bookend.shape', { letter: 'Letter shapes', arch: 'Arch', rainbow: 'Rainbow', cloud: 'Cloud', mountain: 'Mountains', wave: 'Wave', steps: 'Steps', scallop: 'Scalloped', tag: 'Rounded panel', house: 'House' }, id => shapeIcon({
        rainbow: '<path d="M6 44 V24 A18 18 0 0 1 42 24 V44Z" fill="FILL"/><path d="M12 26 A12 12 0 0 1 36 26 M17 27 A7 7 0 0 1 31 27" stroke="#0005" stroke-width="1.6" fill="none"/>',
        cloud: '<path d="M6 44 V30 A8 8 0 0 1 14 22 A11 11 0 0 1 34 20 A8 8 0 0 1 42 28 V44Z" fill="FILL"/>',
        mountain: '<path d="M5 44 V30 L17 8 L26 24 L32 16 L43 30 V44Z" fill="FILL"/>',
        wave: '<path d="M6 44 V14 Q16 6 24 14 T42 14 V44Z" fill="FILL"/>',
        steps: '<path d="M6 44 V24 H18 V16 H30 V8 H42 V44Z" fill="FILL"/>',
        scallop: '<path d="M6 44 V16 A6 6 0 0 1 18 16 A6 6 0 0 1 30 16 A6 6 0 0 1 42 16 V44Z" fill="FILL"/>',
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
        : sec('Letters', segmented('bookend.textStyle', { raised: 'Raised', engraved: 'Engraved' }), slider('Letter height', 'bookend.textH', 10, 150, 0.5), B.textStyle !== 'engraved' ? slider('Raised by', 'bookend.raise', 0.6, 4, 0.1) : null, slider('Boldness', 'bookend.bold', 0, 2, 0.1)),
    ];
  };
  P.b_colors = () => [...head('Colours & decor', 'One colour by default.'), ...colours('bookend', 'Bookends', S().bookend.shape === 'letter' || S().bookend.textStyle === 'engraved' ? null : 'Text', [], { decoColour: S().bookend.shape !== 'letter' || amsOn('bookend') })];

  // ---------------- keychains
  P.k_names = () => [
    ...head('Keychains', 'Each name becomes its own keychain. A list of names makes a whole set, laid out on as few plates as possible.'),
    howItPrints('keychain'),
    sec('Names', textArea('keychain.names'), hint('One name per line, or separate them with commas. Up to 40 names. Two names on one keychain: put a / between them, like Olivia / James.'),
      slider('Copies of each name', 'keychain.copies', 1, 10, 1, '')),
    sec('Font', row('Font', fontButton('keychain.font', 'Emma', null)), slider('Letter spacing', 'keychain.spacing', -2, 4, 0.1, ''), slider('Boldness', 'keychain.bold', 0, 2, 0.1, 'mm', { hint: 'Script fonts need a little boldness so the letters join.' })),
    ui.overallSize(),
  ];
  P.k_style = () => {
    const K = S().keychain;
    return [
      ...head('Style', 'The backing shape, thickness and the ring hole.'),
      sec('Backing', cards('keychain.style', { outline: 'Follows the name', bubble: 'Bubble', cloud: 'Cloud', layered: 'Layered', initial: 'Big initial', tag: 'Rounded tag', frame: 'Framed tag', circle: 'Round badge', heart: 'Heart', text: 'Letters only', flexi: 'Bendy letters' }, id => emojiIcon({ outline: '〰️', bubble: '🫧', cloud: '☁️', layered: '🎨', initial: '🅰️', tag: '🏷️', frame: '🖼️', circle: '🔘', heart: '💗', text: '🔤', flexi: '🐛' }[id]), 'four'),
        K.style === 'initial' ? slider('Size of the big letter', 'keychain.initScale', 2, 9, 0.1, '×') : null,
        K.style === 'flexi' ? hint('Each letter is its own tile, joined to the next by a hinge that prints already assembled. The name bends from side to side like a toy snake. Spaces are left out.') : null,
        K.style !== 'text' ? slider('Border', 'keychain.border', 1, 6, 0.1) : hint('Only for script names whose letters touch each other.'),
        slider('Backing thickness', 'keychain.thick', 1.6, 5, 0.1), K.style !== 'text' ? slider('Raised name', 'keychain.raise', 0.6, 3, 0.1) : null,
        K.style !== 'text' && K.style !== 'flexi' ? toggle('Puffy letters', 'keychain.puffy', { hint: 'The raised name is rounded on top like a balloon.' }) : null),
      sec('Ring hole', K.style === 'flexi' ? hint('On the first letter.') : segmented('keychain.ring', { left: 'On the left', top: 'Top left', topc: 'Top middle' }), slider('Hole size', 'keychain.ringD', 3, 8, 0.1)),
      sec('Charm', cards('keychain.charm', { none: 'None', mix: 'A different one each', ...Object.fromEntries(CHARMS.map(k => [k, MOTIFS[k].label.replace(' charm', '')])) }, id => (id === 'none' ? emojiIcon('∅') : id === 'mix' ? emojiIcon('🔀') : motifIcon(id)), 'four'),
        K.charm && K.charm !== 'none' ? [
          slider('Charm size', 'keychain.charmSize', 12, 35, 0.5, 'mm'),
          slider('Charm hole', 'keychain.charmHole', 1.8, 4, 0.1, 'mm', { hint: 'A small hole at the end of the name and one on the charm. Join them with a 6–8 mm jump ring.' }),
          row('Charm colour', colorPicker('keychain.charmColor', { allowNone: true, noneLabel: 'Same as the name' })),
          hint('The charm prints flat next to its keychain as its own piece, so it can be any colour without an AMS: print it in a second go, or with the AMS.'),
        ] : hint('A little open charm hangs from the other end of each name.')),
    ];
  };

  // ---------------- layered plaques

  const LAYER_DECOS = ['flower', 'heart', 'butterfly', 'star', 'sparkle', 'leaf', 'tulip', 'paw', 'bone', 'balloon', 'gift', 'snowflake', 'tree', 'moon', 'cloud', 'sun', 'note', 'crown', 'trophy', 'cat', 'fish', 'anchor', 'rocket', 'planet'].filter(k => MOTIFS[k]);
  let decoSlot = 0;
  P.y_text = () => {
    const L = S().layered;
    return [...head('Words', 'A big first line and a smaller second line. They rise through every layer, so they stand out most.'),
      howItPrints('layered'),
      sec('Words', row('First line', textInput('layered.line1', { max: 24 })), row('Second line', textInput('layered.line2', { max: 30, placeholder: 'Optional' })),
        L.line2 ? [segmented('layered.line2At', { above: 'Above', below: 'Below' }), slider('Second line sideways', 'layered.line2Shift', -1, 1, 0.05, '', { hint: 'Slide it left or right, so a script line tucks under the first.' })] : null),
      sec('Font', row('First line', fontButton('layered.font', 'Aa', 'layered.line1')), row('Second line', fontButton('layered.font2', 'Aa', 'layered.line2')),
        slider('Letter spacing', 'layered.spacing', -2, 4, 0.1, '')),
      ...lineSizes('layered', 10, 80, 1.5, 'Thin script strokes print better a little bolder.'),
    ];
  };
  P.y_shape = () => {
    const L = S().layered;
    return [...head('Shape & layers', 'The outline, the frame round it, and how the layers stack.'),
      sec('Shape', cards('layered.shape', { scallop: 'Lace oval', heart: 'Heart', circle: 'Circle', square: 'Rounded square', oval: 'Oval', hexagon: 'Hexagon', arch: 'Arch' }, id => shapeIcon({
        scallop: '<ellipse cx="24" cy="24" rx="15" ry="12" fill="FILL"/>' + Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283; return `<circle cx="${(24 + Math.cos(a) * 15).toFixed(1)}" cy="${(24 + Math.sin(a) * 12).toFixed(1)}" r="3.4" fill="FILL"/>`; }).join(''),
        heart: '<path d="M24 40 C8 28 6 18 14 12 C19 9 23 12 24 15 C25 12 29 9 34 12 C42 18 40 28 24 40Z" fill="FILL"/>', circle: '<circle cx="24" cy="24" r="17" fill="FILL"/>',
        square: '<rect x="8" y="10" width="32" height="28" rx="6" fill="FILL"/>', oval: '<ellipse cx="24" cy="24" rx="19" ry="13" fill="FILL"/>',
        hexagon: '<path d="M24 6 L40 15 V33 L24 42 L8 33 V15Z" fill="FILL"/>', arch: '<path d="M10 40 V22 A14 14 0 0 1 38 22 V40Z" fill="FILL"/>',
      }[id], 'currentColor')),
        slider('Room round the words', 'layered.room', 4, 60, 1, 'mm', { hint: 'Space for the decorations between the words and the frame.' }),
        L.shape === 'square' || L.shape === 'arch' ? slider('Corner rounding', 'layered.corner', 0, 30, 0.5) : null,
        slider('Frame width', 'layered.frameW', 2, 16, 0.5, 'mm')),
      sec('Layers', slider('Layers on the base', 'layered.layers', 2, 6, 1, '', { hint: 'Each layer can be its own colour.' }),
        slider('Base thickness', 'layered.baseT', 1.2, 6, 0.2, 'mm'), slider('Layer thickness', 'layered.layerT', 0.6, 4, 0.2, 'mm'),
        segmented('layered.textLayers', { 0: 'Words: all layers', ...Object.fromEntries([1, 2, 3, 4, 5].filter(n => n < L.layers).map(n => [n, `${n}`])) }),
        segmented('layered.frameLayers', { 0: 'Frame: all layers', ...Object.fromEntries([1, 2, 3, 4, 5].filter(n => n < L.layers).map(n => [n, `${n}`])) })),
      sec('Hanging', cards('layered.mount', { none: 'Flat back', hole: 'Ribbon hole', keyhole: 'Keyhole slots', stand: 'Stand', magnet: 'Magnets' }, id => emojiIcon({ none: '∅', hole: '🪝', keyhole: '🔑', stand: '🖼️', magnet: '🧲' }[id])),
        hint({ none: 'A flat back for a plate stand, a frame or tape.', hole: 'A tab with a hole at the top for ribbon or a nail.', keyhole: 'Slots in the back that hang on screw heads. The base grows to at least 6 mm to hold them.', stand: 'A separate foot with a slot leaning back 12°. The bottom of the shape is cut flat so it stands.', magnet: 'Pockets in the back to glue disc magnets into, for the fridge.' }[L.mount]),
        L.mount === 'hole' ? slider('Hole size', 'layered.holeD', 2, 8, 0.5, 'mm') : null,
        L.mount === 'magnet' ? [segmented('layered.magD', { 6: '6 mm', 8: '8 mm', 10: '10 mm', 12: '12 mm', 15: '15 mm' }), segmented('layered.magT', { 1: '1 mm', 2: '2 mm', 3: '3 mm' })] : null,
        L.mount === 'stand' ? slider('Slot clearance', 'layered.tol', 0.1, 0.6, 0.05) : null),
    ];
  };
  P.y_decor = () => {
    const L = S().layered, d = (L.decos || [])[decoSlot] || { type: 'none', layers: 1, size: 1 };
    const label = i => { const k = (L.decos || [])[i]?.type; return k && k !== 'none' && MOTIFS[k] ? MOTIFS[k].label.replace(' (1 color)', '') : 'None'; };
    const pick = i => { decoSlot = i; ui.update(s => { s.layered.decos = [0, 1, 2, 3].map(j => s.layered.decos?.[j] || { type: 'none', layers: 1, size: 1 }); }); };
    return [...head('Decorations', 'Little motifs scattered round the words. Each kind rises through its own number of layers, which gives the stepped, papercut look.'),
      sec('Kinds', h('div', { class: 'btnrow' }, ...[0, 1, 2, 3].map(i => btn(`${i + 1}. ${label(i)}`, () => pick(i), i === decoSlot ? 'primary' : ''))), hint('Pick a kind to change it. Up to four kinds.')),
      sec(`Kind ${decoSlot + 1}`, cards(`layered.decos.${decoSlot}.type`, { none: 'None', ...Object.fromEntries([...Object.keys(LACE), ...LAYER_DECOS].map(k => [k, MOTIFS[k].label.replace(' (1 color)', '')])) }, id => (id === 'none' ? emojiIcon('∅') : motifIcon(id)), 'four'),
        d.type !== 'none' ? [slider('Rises through', `layered.decos.${decoSlot}.layers`, 1, L.layers, 1, 'layers'), slider('Size', `layered.decos.${decoSlot}.size`, 0.4, 2, 0.05, '×')] : null,
        d.type !== 'none' && L.decoColors && L.decoColors !== 'layer' ? (() => {
          const roles = MOTIFS[d.type]?.roles || ['main'], style = d.style || (roles.length > 1 ? 'multi' : 'one');
          const put = fn => ui.update(s => fn(s.layered.decos[decoSlot]));
          return [
            roles.length > 1 ? segmented(`layered.decos.${decoSlot}.style`, { one: 'One colour', multi: 'Multi-colour' }, { value: style }) : hint('This decoration has one colour.'),
            style === 'one' || roles.length < 2 ? row('Colour', colorPicker(`layered.decos.${decoSlot}.color`, { value: d.color || MOTIFS[d.type].colors.main, onSet: (p, v, commit) => { if (commit !== false) put(k => { k.color = v; }); } })) : null,
          ];
        })() : null,
        d.type !== 'none' && L.decoColors && L.decoColors !== 'layer' && (d.style || ((MOTIFS[d.type]?.roles.length || 1) > 1 ? 'multi' : 'one')) === 'multi' && (MOTIFS[d.type]?.roles.length || 1) > 1 ? (MOTIFS[d.type]?.roles || ['main']).map(role => row(role === 'main' ? 'Colour' : role === 'accent' ? 'Second colour' : 'Third colour', colorPicker(`layered.decos.${decoSlot}.colors.${role}`, {
          value: d.colors?.[role] || MOTIFS[d.type].colors[role],
          onSet: (path, v, commit) => { if (commit !== false) ui.update(s => { const k = s.layered.decos[decoSlot]; k.colors = { ...(k.colors || {}), [role]: v }; }); },
        }))) : null),
      sec('Decoration colours', segmented('layered.decoColors', { layer: 'Layer colours', own: 'Choose per kind' }, { value: L.decoColors === 'one' ? 'own' : L.decoColors || 'layer' }),
        hint(L.decoColors && L.decoColors !== 'layer' ? 'Pick a kind above, then give it one colour or several (a flower with a yellow middle). With fit-together pieces each kind, and each of its colours, prints on its own plate. Needs fit-together pieces or an AMS.' : 'Each decoration takes the colour of the layer it reaches up to. Works with one spool.'),
        L.decoColors && L.decoColors !== 'layer' && L.printMode === 'noams' ? h('div', { class: 'btnrow' }, btn('Use fit-together pieces', () => set('layered.printMode', 'fit'), 'primary')) : null),
      sec('Scatter', slider('How many', 'layered.count', 0, 60, 1, ''), slider('Size', 'layered.decoSize', 5, 50, 0.5, 'mm'),
        slider('Space between', 'layered.gap', 0.8, 6, 0.2, 'mm'), slider('Space round the words', 'layered.halo', 0, 8, 0.5, 'mm'), slider('Tilt', 'layered.tilt', 0, 60, 1, '°'),
        toggle('Tuck behind the frame', 'layered.tuck', { hint: 'Decorations near the edge run on under the frame. Off = every decoration stays whole.' }),
        h('div', { class: 'btnrow' }, btn('Shuffle', () => set('layered.seed', (L.seed | 0) + 1))), hint('Shuffle scatters them again.')),
    ];
  };
  P.y_colors = () => {
    const L = S().layered, n = L.layers;
    return [...head('Colours', 'One colour per layer, from the base up.'),
      sec('Layer colours', row('Base', colorPicker('layered.colors.0')), ...Array.from({ length: n }, (_, k) => row(`Layer ${k + 1}`, colorPicker(`layered.colors.${k + 1}`))),
        L.mount === 'stand' ? row('Stand', colorPicker('layered.standColor', { allowNone: true, noneLabel: 'Base' })) : null,
        hint('The same colour on two layers in a row saves a filament swap.')),
    ];
  };
  P.k_colors = () => [...head('Colours & decor', 'One colour by default. A second colour for the name works with or without an AMS.'),
    ...colours('keychain', 'Backing', S().keychain.style === 'text' ? null : 'Name', S().keychain.style === 'layered' ? [row('Middle layer', colorPicker('keychain.midColor', { allowNone: true, noneLabel: 'Same' }))] : [], { decoColour: amsOn('keychain') })];

  // ---------------- fridge magnets
  const ICONS = DECOS.filter(k => k !== 'dot');
  // the uploaded picture stays in memory (not in the saved design), so the tracing can be redone
  let logoPic = null;
  const retrace = () => { const p = S().product; if (!logoPic) return; const o = S()[p].logoOpt; const tr = traceImage(logoPic, o); ui.update(s => { s[p].logo = { ...tr, name: s[p].logo?.name || 'logo' }; }); };
  function logoSec(G) {
    const p = S().product;
    const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/svg+xml,image/webp', style: { display: 'none' } });
    file.addEventListener('change', async () => {
      const f = file.files[0]; if (!f) return;
      try { logoPic = await loadImage(f); } catch { alert('That picture could not be opened. Try a PNG, JPG or SVG.'); return; }
      const tr = traceImage(logoPic, S()[p].logoOpt);
      ui.update(s => { s[p].logo = { ...tr, name: f.name.slice(0, 60) }; s[p].kind = 'logo'; });
    });
    const has = G.logo?.polys?.length;
    const opt = (label, key, min, max, step) => slider(label, `${p}.logoOpt.${key}`, min, max, step, '', { onSet: (v, commit) => { set(`${p}.logoOpt.${key}`, v, commit); if (commit !== false) retrace(); } });
    return sec('Your logo', file, h('div', { class: 'btnrow' }, btn(has ? 'Upload another picture' : 'Upload a picture', () => file.click(), has ? '' : 'primary')),
      hint(has ? `${G.logo.name}: ${G.logo.polys.length} outline${G.logo.polys.length === 1 ? '' : 's'}.` : 'PNG, JPG or SVG. A simple one-colour logo or drawing works best. The picture stays on your computer.'),
      has ? [slider('Logo width', `${p}.logoW`, 10, 150, 1), segmented(`${p}.iconAt`, { top: 'Above the text', left: 'Left of the text' }),
        logoPic ? [opt('Light or dark cut-off', 'threshold', 0.1, 0.9, 0.01), toggle('Use the light parts instead', `${p}.logoOpt.invert`, { onSet: v => { set(`${p}.logoOpt.invert`, v); retrace(); } }), opt('Detail', 'detail', 0, 1, 0.05)]
          : hint('Upload the picture again to change how it is traced.'),
        hint('Transparent pictures use their shape; others use their dark parts. Leave the text lines empty for the logo alone.')] : null);
  }
  P.g_design = () => {
    const p = S().product, WORD = PLAQUE_WORDS[p];
    const G = S()[p];
    return [
      ...head('Design', p === 'keepsake' ? 'A name and a date on the lid. The thing you seal inside goes in the Keepsake tab.' : p === 'magnet' ? 'A name, a monogram or an icon with words. Everything is raised on the front.' : p === 'number' ? 'A number or a name, with an optional line under it: a street, opening hours or a phone number.' : 'A name, a monogram, an icon or your logo, raised on the front. Type a list to make a whole set.'),
      howItPrints(p),
      sec('What it shows', cards(`${p}.kind`, { text: 'Name or text', monogram: 'Monogram', icon: 'Icon + text', logo: 'Your logo' }, id => emojiIcon({ text: '✍️', monogram: '🔠', icon: '⭐', logo: '🖼️' }[id])),
        p !== 'magnet' ? [row(p === 'number' ? 'Numbers or names' : 'Names', textArea(`${p}.names`, 4)),
          hint(`One per line: each makes its own ${PLAQUE_WORDS[p]}. Up to 40.${G.kind === 'monogram' ? ' Each one\'s first letter is the big monogram.' : ''}`),
          row(G.kind === 'monogram' ? 'Line under the letter' : 'Second line', textInput(`${p}.line2`, { max: 40, placeholder: G.kind === 'monogram' ? 'Same as the name' : { pettag: 'A short word (optional)', plant: 'A note, e.g. Sown May (optional)', gift: 'A greeting (optional)', number: 'Street or business name (optional)' }[p] })),
          hint('The second line is the same on every one.')]
        : G.kind === 'monogram'
          ? [row('Name', textInput(`${p}.line1`, { max: 30 })), hint('Its first letter is the big monogram. The name goes underneath, or type another line below.'), row('Line under the letter', textInput(`${p}.line2`, { max: 30, placeholder: 'Same as the name' }))]
          : [row('First line', textInput(`${p}.line1`, { max: 30 })), row('Second line', textInput(`${p}.line2`, { max: 30, placeholder: 'A year, a place… (optional)' }))]),
      G.kind === 'logo' ? logoSec(G) : null,
      G.kind === 'icon' ? sec('Icon', cards(`${p}.icon`, Object.fromEntries(ICONS.map(k => [k, MOTIFS[k].label.replace(' (1 color)', '')])), id => motifIcon(id), 'four'),
        segmented(`${p}.iconAt`, { top: 'Above the text', left: 'Left of the text' }), slider('Icon size', `${p}.iconSize`, 0.5, 2, 0.05, '×')) : null,
      sec('Font', row(G.kind === 'monogram' ? 'Letter' : 'First line', fontButton(`${p}.font`, 'Aa', `${p}.line1`)),
        G.font2 ? row(G.kind === 'monogram' ? 'Name' : 'Second line', fontButton(`${p}.font2`, 'Aa', `${p}.line2`)) : btn(G.kind === 'monogram' ? 'Another font for the name' : 'Another font for the second line', () => set(`${p}.font2`, G.kind === 'monogram' ? 'pacifico' : 'anton')),
        G.font2 ? btn('Same font for both', () => set(`${p}.font2`, '')) : null,
        slider('Letter spacing', `${p}.spacing`, -2, 4, 0.1, '')),
      ...lineSizes(p, 6, 60, 2, 'Off by default. Thin script fonts at small sizes print better a little bolder.'),
      p !== 'magnet' ? sec('On the back', textArea(`${p}.back`, 2), hint(p === 'pettag' ? 'Your phone number, an address or "If found, please call": cut into the back, up to 3 lines. It reads the right way round when the tag is turned over.' : 'Optional words cut into the back, up to 3 lines: a date, a message or your shop name.'),
        G.back ? [row('Font', fontButton(`${p}.backFont`, 'Aa', `${p}.back`)), slider('Letter height', `${p}.backH`, 2.5, 12, 0.5, 'mm'), slider('Depth', `${p}.backDepth`, 0.4, 1.2, 0.2, 'mm')] : null) : null,
      p === 'number' ? sec('Braille', toggle('Add a line of braille', `${p}.braille`, { hint: 'Raised dots under the words at the standard sign size, so the sign can be read by touch.' }),
        G.braille ? [row('Braille says', textInput(`${p}.brailleText`, { max: 40, placeholder: 'The same as the sign' })), toggle('Mark capital letters', `${p}.brailleCaps`),
          hint('Letter-by-letter braille (Grade 1). Public signs in the US and UK usually use contracted braille (Grade 2): for those, type the contracted text here or check it with a braille reader. Print the dots with thin layers (0.12 mm) so they come out round.')] : null) : null,
      sec('Copies', slider(p === 'magnet' ? 'How many' : 'Copies of each', `${p}.copies`, 1, 30, 1, '', { hint: 'Copies share plates, as many as fit.' })),
    ];
  };
  P.g_shape = () => {
    const p = S().product, WORD = PLAQUE_WORDS[p];
    const G = S()[p];
    return [
      ...head('Shape & edge', 'Cut out round the design, or on a shape.'),
      sec('Shape', cards(`${p}.shape`, Object.fromEntries(PLAQUE_SHAPES.map(([k, l]) => [k, l])), id => (PLAQUE_ICONS[id] ? shapeIcon(PLAQUE_ICONS[id], 'currentColor') : motifIcon(id)), 'four'),
        slider('Border round the design', `${p}.border`, 1, 12, 0.5), G.shape === 'square' || G.shape === 'arch' ? slider('Corner rounding', `${p}.corner`, 0, 20, 0.5) : null),
      sec('Edge', cards(`${p}.edge`, { none: 'None', line: 'Line', double: 'Double line', dots: 'Dots' }, id => shapeIcon({
        none: '<rect x="8" y="10" width="32" height="28" rx="6" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".4"/>',
        line: '<rect x="8" y="10" width="32" height="28" rx="6" fill="none" stroke="currentColor" stroke-width="3"/>',
        double: '<rect x="7" y="9" width="34" height="30" rx="7" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="13" y="15" width="22" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/>',
        dots: '<g fill="currentColor">' + [[10, 12], [18, 12], [26, 12], [34, 12], [38, 20], [38, 28], [34, 36], [26, 36], [18, 36], [10, 36], [10, 28], [10, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2"/>`).join('') + '</g>',
      }[id], '')),
        G.edge !== 'none' ? slider('Edge width', `${p}.edgeW`, 0.8, 3, 0.1) : null),
      sec('Style', cards(`${p}.style`, { flat: 'Flat', puffy: 'Puffy edge', layered: 'Layered backing', sticker: 'Sticker border', open: 'Open ornament' }, id => shapeIcon({
        open: '<circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-width="3"/><path d="M10 24 H38" stroke="currentColor" stroke-width="4"/>',
        flat: '<rect x="8" y="16" width="32" height="16" rx="3" fill="currentColor"/>',
        puffy: '<rect x="8" y="16" width="32" height="16" rx="8" fill="currentColor"/>',
        layered: '<rect x="5" y="13" width="38" height="22" rx="5" fill="currentColor" opacity=".35"/><rect x="10" y="17" width="28" height="14" rx="3" fill="currentColor"/>',
        sticker: '<rect x="6" y="14" width="36" height="20" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><rect x="11" y="19" width="26" height="10" rx="2" fill="currentColor"/>',
      }[id], '')),
        hint({ flat: 'A flat slab.', puffy: 'The top edge is rounded off in small steps, soft like a cookie. It prints without supports.', layered: 'The shape sits on a bigger backing in a second colour, like a cut-paper layer.', sticker: 'A border in a second colour round a raised face, like a die-cut sticker.', open: 'Only the rim, the words and the icon are kept; everything else is cut away, like a cut-paper bauble. A bar holds each loose word to the rim.' }[G.style || 'flat']),
        G.style === 'layered' || G.style === 'sticker' || G.style === 'open' ? slider(G.style === 'layered' ? 'Backing border' : G.style === 'open' ? 'Rim width' : 'Border width', `${p}.styleW`, 1.2, 8, 0.2, 'mm') : null),
      sec('Background pattern', cards(`${p}.texture`, { none: 'None', ...PATTERNS }, id => (id === 'none' ? emojiIcon('∅') : patIcon(id)), 'four'),
        G.texture && G.texture !== 'none' ? [slider('Pattern size', `${p}.texCell`, 3, 16, 0.5, 'mm'), slider('Turn', `${p}.texAngle`, 0, 90, 5, '°')]
          : hint('Low raised dots, hearts, stripes and more on the face, kept clear of the words.')),
      sec('Thickness', slider(p === 'magnet' ? 'Magnet thickness' : 'Thickness', `${p}.thick`, 1.6, 12, 0.2, 'mm', { hint: 'It grows by itself if a magnet, keyhole slot or pocket needs more room.' }), slider('Raised by', `${p}.raise`, 0.6, 3, 0.1)),
    ];
  };
  P.g_magnet = () => {
    const p = S().product, WORD = PLAQUE_WORDS[p];
    const G = S()[p], res = ui.result(), n = res?.pieces?.[0]?.magnets ?? 0;
    return [
      ...head('Magnet', 'Round neodymium disc magnets, hidden inside or in a pocket, or magnet tape on a flat back.'),
      sec('Where the magnet goes', cards(`${p}.magnet`, { inside: 'Hidden inside', pocket: 'Pocket on the back', tape: 'Flat back (tape)' }, id => emojiIcon({ inside: '🧲', pocket: '⭕', tape: '🎞️' }[id])),
        hint({ inside: 'The printer pauses just before the layer that covers the holes: drop a magnet into each and press Resume. The Bambu Studio file already has the pause. All magnets should face the same way.', pocket: 'An open pocket on the back. Press or glue a magnet in after printing. No pause.', tape: 'A flat back for magnet tape or sheet. Thinner and quicker, with no pause.' }[G.magnet])),
      G.magnet !== 'tape' ? sec('Magnet size',
        segmented(`${p}.magD`, { 6: '6 mm', 8: '8 mm', 10: '10 mm', 12: '12 mm', 15: '15 mm', 20: '20 mm' }),
        segmented(`${p}.magT`, { 1: '1 mm', 1.5: '1.5', 2: '2 mm', 3: '3 mm', 5: '5 mm' }),
        hint('Diameter × thickness of your magnets. 10 × 2 mm discs are a common, cheap size.'),
        segmented(`${p}.magN`, { 0: 'Auto', 1: '1', 2: '2', 3: '3' }), hint(`${n} magnet${n === 1 ? '' : 's'} in each.`),
        G.magnet === 'inside' ? slider('Layers behind the magnet', `${p}.seal`, 1, 4, 1, '', { hint: 'Fewer layers hold the fridge more strongly; 2 layers (0.4 mm) is a good balance.' }) : null,
        slider('Hole clearance', `${p}.tol`, 0.05, 0.4, 0.05)) : null,
    ];
  };
  P.g_mount = () => {
    const p = S().product, G = S()[p], W = PLAQUE_WORDS[p], m = G.mount;
    const opts = p === 'keepsake' ? { hole: 'Ring hole', none: 'No hole' } : { hole: 'Ring hole', stake: 'Stake', screws: 'Screw holes', keyhole: 'Keyhole slots', magnet: 'Magnet', none: 'Nothing (glue or tape)' };
    const res = ui.result(), nm = res?.pieces?.[0]?.magnets ?? 0;
    return [
      ...head({ pettag: 'Ring hole', plant: 'Stake', gift: 'Ribbon hole', number: 'Mounting', keepsake: 'Ring hole' }[p], `How the ${W} hangs, stands or fixes in place.`),
      sec('How it hangs', cards(`${p}.mount`, opts, id => emojiIcon({ hole: '🪝', stake: '🌱', screws: '🔩', keyhole: '🔑', magnet: '🧲', none: '∅' }[id])),
        hint({ hole: 'A hole for a split ring, S-hook, ribbon or string.', stake: 'A pointed stake under it, to push into soil, a pot or a lawn.', screws: 'Two countersunk holes either side of the design: the screw heads sit flush with the front.', keyhole: 'Slots in the back that hang on screw heads, so nothing shows on the front.', magnet: 'Disc magnets hidden inside or in a pocket on the back.', none: 'A flat back for glue, double-sided tape or a frame.' }[m])),
      m === 'hole' ? sec('Ring hole', segmented(`${p}.holeAt`, { top: 'Top', left: 'Left', right: 'Right' }),
        toggle('Inside the shape (no tab)', `${p}.holeIn`), slider('Hole size', `${p}.holeD`, 2, 10, 0.5, 'mm', { hint: '4–5 mm fits most split rings; 3 mm is enough for ribbon or string.' }),
        !G.holeIn ? slider('Rim round the hole', `${p}.holeRim`, 1.6, 5, 0.2, 'mm') : null) : null,
      m === 'stake' ? sec('Stake', slider('Length', `${p}.stakeL`, 20, 250, 5, 'mm', { hint: 'How far it goes into the soil, plus the point. Your printer\'s bed limits a long stake.' }),
        slider('Width', `${p}.stakeW`, 4, 20, 0.5, 'mm'), segmented(`${p}.stakes`, { 0: 'Auto', 1: 'One', 2: 'Two' }), hint('Auto uses two stakes under anything wider than 14 cm, so it stands straight.')) : null,
      m === 'screws' ? sec('Screws', segmented(`${p}.screwD`, { 3: '3 mm', 3.5: '3.5 mm', 4: '4 mm', 5: '5 mm' }), hint('The screw\'s thread size. The head sits in a countersink, so use flat (countersunk) head screws.')) : null,
      m === 'keyhole' ? sec('Keyhole slots', segmented(`${p}.headD`, { 6: '6 mm', 7: '7 mm', 8: '8 mm', 10: '10 mm' }), hint('Across the screw head. The slot is cut for a screw with a shank up to 4 mm; leave about 4 mm of the screw sticking out of the wall.'),
        hint('It grows to at least 6 mm thick to hold the slot.')) : null,
      m === 'magnet' ? sec('Magnet', cards(`${p}.magnet`, { inside: 'Hidden inside', pocket: 'Pocket on the back' }, id => emojiIcon({ inside: '🧲', pocket: '⭕' }[id])),
        segmented(`${p}.magD`, { 6: '6 mm', 8: '8 mm', 10: '10 mm', 12: '12 mm', 15: '15 mm', 20: '20 mm' }), segmented(`${p}.magT`, { 1: '1 mm', 1.5: '1.5', 2: '2 mm', 3: '3 mm', 5: '5 mm' }),
        segmented(`${p}.magN`, { 0: 'Auto', 1: '1', 2: '2', 3: '3' }), hint(`${nm} magnet${nm === 1 ? '' : 's'} in each. ${G.magnet === 'inside' ? 'The printer pauses so you can drop them in.' : 'Press or glue them in after printing.'}`),
        slider('Hole clearance', `${p}.tol`, 0.05, 0.4, 0.05)) : null,
    ];
  };
  P.g_colors = () => {
    const p = S().product, WORD = PLAQUE_WORDS[p];
    const G = S()[p], ams = amsOn(p) || G.printMode === 'fit';
    return [...head('Colours', `The ${PLAQUE_WORDS[p]} in one colour, the raised design in another.`),
      sec('Colours', row(p === 'magnet' ? 'Magnet' : p === 'number' ? 'Plaque' : p === 'plant' ? 'Label' : p === 'keepsake' ? 'Keepsake' : 'Tag', colorPicker(`${p}.color`)), row('Text', colorPicker(`${p}.textColor`, { allowNone: true, noneLabel: 'Same' })),
        G.kind !== 'text' ? row(G.kind === 'monogram' ? 'Big letter' : G.kind === 'logo' ? 'Logo' : 'Icon', colorPicker(`${p}.iconColor`, { allowNone: true, noneLabel: 'Same as text' })) : null,
        G.edge !== 'none' ? row('Edge', colorPicker(`${p}.edgeColor`, { allowNone: true, noneLabel: 'Same as text' })) : null,
        G.texture && G.texture !== 'none' ? row('Pattern', colorPicker(`${p}.texColor`, { allowNone: true, noneLabel: 'Same as edge' })) : null,
        G.style === 'layered' || G.style === 'sticker' ? row(G.style === 'layered' ? 'Backing' : 'Border', colorPicker(`${p}.styleColor`)) : null,
        hint(G.printMode === 'fit' ? `Each colour that differs from the ${PLAQUE_WORDS[p]} prints as its own piece and presses into a pocket.` : ams ? AMS_HINT : 'With one spool, every colour is its own step in height: the pattern lowest, then the edge, the icon and the text on top. The printer pauses at each step for the next spool.')),
    ];
  };

  // ---------------- cake topper + event set
  P.e_topper = () => {
    const E = S().party;
    return [
      ...head('Cake topper', 'A name or a few words on prongs that push into the cake. The place cards and table numbers use the same style.'),
      howItPrints('party'),
      sec('Cake topper', toggle('Make a cake topper', 'party.topper'),
        E.topper ? [row('Small line on top', textInput('party.topSmall')), row('Main line', textInput('party.topMain')),
          hint('Leave the small line empty for one line only. Short words read best from across the room.'),
          ui.overallSize(),
          slider('Prongs', 'party.prongs', 1, 3, 1, ''), slider('Prong length', 'party.prongLen', 30, 110, 1, 'mm', { hint: 'How far the prongs go into the cake: 50–70 mm suits most cakes.' })] : null),
      sec('Font', row('Font', fontButton('party.font', 'Emma', 'party.topMain')), row('Small line font', E.font2 ? fontButton('party.font2', 'Happy', 'party.topSmall') : btn('Same as main line: change', () => set('party.font2', E.font))),
        slider('Small line size', 'party.smallRatio', 0.25, 0.9, 0.01, '×'), slider('Letter spacing', 'party.spacing', -2, 4, 0.1, ''),
        slider('Boldness', 'party.bold', 0, 2.5, 0.1, 'mm', { hint: 'Script fonts need some boldness so thin strokes are strong enough.' })),
    ];
  };
  P.e_cards = () => {
    const E = S().party;
    return [
      ...head('Place cards & table numbers', 'In the same font, backing and colours as the cake topper. Each one slides into its own little stand.'),
      sec('Place cards', toggle('Make place cards', 'party.cards'),
        E.cards ? [textArea('party.names', 6), hint('One guest per line, or separate them with commas. Up to 60 names.'),
          slider('Letter height', 'party.cardH', 6, 30, 0.5)] : null),
      sec('Table numbers', toggle('Make table numbers', 'party.tables'),
        E.tables ? [row('Word above the number', textInput('party.tableLabel')), slider('From', 'party.tableFrom', 0, 99, 1, ''), slider('To', 'party.tableTo', 0, 99, 1, '', { hint: 'Up to 40 numbers at once.' }),
          slider('Number height', 'party.tableH', 20, 120, 1)] : null),
      sec('Stands', toggle('Print a stand for each card and number', 'party.stands'),
        hint('A small block with a slot on top. The tongue under each card or number slides in.'), slider('Slot clearance', 'party.tol', 0.05, 0.5, 0.05)),
    ];
  };
  P.e_style = () => {
    const E = S().party;
    return [
      ...head('Style & colours', 'One look for the whole set.'),
      sec('Backing', cards('party.style', { cutout: 'Follows the letters', bubble: 'Bubble', tag: 'Rounded tag', arch: 'Arch' }, id => emojiIcon({ cutout: '〰️', bubble: '🫧', tag: '🏷️', arch: '🖼️' }[id]), 'four'),
        slider('Border', 'party.border', 1, 8, 0.1), slider('Backing thickness', 'party.thick', 2, 5, 0.1), slider('Raised text', 'party.raise', 0.6, 3, 0.1)),
      ...colours('party', 'Backing', 'Text', [row('Stands', colorPicker('party.standColor', { allowNone: true, noneLabel: 'Same' }))], { decoColour: amsOn('party') }),
    ];
  };

  // ---------------- birth sign
  const LETTERS = Object.fromEntries('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c => [c, c]));
  P.bs_baby = () => {
    const B = S().birth, us = B.units === 'us';
    return [...head('Baby', 'The name, the animal, and the birth details on the cards.'),
      sec('Name', row('Name', textInput('birth.name', { max: 16 })), row('Font', fontButton('birth.nameFont', 'Aa', 'birth.name')),
        slider('Size', 'birth.nameScale', 0.5, 1.6, 0.05, '×', { hint: 'It is sized to fit across the letter. Bigger lets it run past the edges.' }),
        row('Letters', segmented('birth.nameCase', { as: 'As typed', upper: 'CAPITALS' })),
        slider('Boldness', 'birth.nameBold', 0, 2, 0.1, 'mm'), slider('Outline', 'birth.outlineW', 1.5, 8, 0.25, 'mm'),
        slider('Letter spacing', 'birth.nameSpacing', -2, 6, 0.1, ''),
        slider('Arc', 'birth.nameCurve', -120, 120, 1, '°', { hint: 'Bends the name along an arc: up like a rainbow, or below zero for a smile.' }),
        slider('Turn', 'birth.nameTurn', -30, 30, 1, '°'),
        slider('Move sideways', 'birth.nameX', -80, 80, 1, 'mm', { hint: 'A short name next to the animal reads better a little to one side.' }), slider('Move up or down', 'birth.nameY', -40, 80, 1, 'mm')),
      sec('Animal', cards('birth.animal', Object.fromEntries(Object.entries(ANIMALS).map(([k, a]) => [k, a.label])), id => emojiIcon({ teddy: '🧸', bunny: '🐰', elephant: '🐘', lamb: '🐑', fox: '🦊', dolphin: '🐬', none: '∅' }[id])),
        B.animal !== 'none' ? [hint('It finds a spot by itself: in the notch of an M or W, the hole of an O, the corner of an L. Move it from there if you like.'), slider('Size', 'birth.animalSize', 0.5, 1.6, 0.05, '×'), slider('Move sideways', 'birth.animalX', -80, 80, 1, 'mm'), slider('Move up or down', 'birth.animalY', -40, 120, 1, 'mm')] : null),
      sec('Date of birth', slider('Day', 'birth.day', 1, 31, 1, ''), row('Month', selectBox('birth.month', Object.fromEntries(MONTHS.map((m, i) => [i + 1, m])), { onSet: v => set('birth.month', +v) })),
        slider('Year', 'birth.year', 2000, 2040, 1, ''),
        B.theme === 'sea' ? row('On the flag', segmented('birth.dateFmt', { mdy: '11/17/2026', dmy: '17.11.2026', ymd: '2026-11-17', long: 'Nov 17, 2026' }, { full: false })) : null),
      sec('Time of birth', slider('Hour', 'birth.hour', 0, 23, 1, '', { hint: 'In 24-hour time: 13 is 1 pm. The clock hands follow.' }), slider('Minute', 'birth.minute', 0, 59, 1, ''),
        segmented('birth.timeFmt', { 12: '12-hour digits', 24: '24-hour digits' }),
        row('Digits on the clock', segmented('birth.timeText', { auto: 'Auto', bottom: 'Low', top: 'High', off: 'None' }, { full: false })),
        hint('Auto moves the digits up when a hand points down, so they stay clear.')),
      sec('Length & weight', segmented('birth.units', { us: 'Inches, lb & oz', metric: 'cm & grams' }),
        us ? [slider('Length', 'birth.lenIn', 10, 26, 0.25, 'in'), slider('Pounds', 'birth.lb', 0, 14, 1, 'lb'), slider('Ounces', 'birth.oz', 0, 15, 1, 'oz')]
          : [slider('Length', 'birth.lenCm', 25, 65, 0.5, 'cm'), slider('Weight', 'birth.weightG', 400, 6500, 5, 'g')],
        us ? slider('Head size', 'birth.headIn', 0, 18, 0.25, 'in', { hint: 'Round the head, on a measuring tape. 0 leaves the tape off.' })
          : slider('Head size', 'birth.headCm', 0, 45, 0.5, 'cm', { hint: 'Round the head, on a measuring tape. 0 leaves the tape off.' })),
    ];
  };
  P.bs_letter = () => {
    const B = S().birth;
    const sea = B.theme === 'sea';
    const names = sea ? { date: 'Flag (date)', time: 'Lifebuoy clock', len: 'Ruler', wt: 'Anchor (weight)', head: 'Measuring tape', deco: 'Lighthouse' }
      : { date: 'Calendar', time: 'Clock', len: 'Ruler', wt: 'Footprints', head: 'Measuring tape' };
    if (B.feature && B.feature !== 'none') names.feature = 'Big motif';
    const which = names[B.moveWhich] ? B.moveWhich : 'date';
    const SPR = { '': 'Theme default', bubble: 'Bubble', ...Object.fromEntries(Object.keys(MOTIFS).filter(k => oneColor(k) && (!LACE[k] || LACE[k].charm)).map(k => [k, MOTIFS[k].label])) };
    return [...head('Letter & layout', 'The big letter, and where the cards go on it.'),
      sec('Theme', cards('birth.theme', { nursery: 'Nursery', sea: 'Sea' }, id => emojiIcon(id === 'sea' ? '⚓' : '🧸')),
        hint(sea ? 'A flag for the date, a lifebuoy clock, a ruler, an anchor with the weight, a measuring tape for the head, and a lighthouse. Try the dolphin.' : 'A calendar, an alarm clock, a ruler and a footprint card.')),
      sec('Letter', row('Letter', selectBox('birth.letter', LETTERS)), row('Font', fontButton('birth.font', 'M', 'birth.letter')),
        slider('Height', 'birth.height', 120, 400, 1, 'mm'), slider('Width', 'birth.stretch', 0.7, 1.8, 0.05, '×'),
        toggle('Widen narrow letters', 'birth.autoWide', { hint: 'I, J and other narrow letters get wide enough to hold the cards.' }),
        slider('Boldness', 'birth.letterBold', 0, 0.15, 0.005, '', { hint: 'Bolder strokes leave more room for the cards.' }),
        slider('Tilt', 'birth.letterTilt', -20, 20, 1, '°'),
        slider('Corner rounding', 'birth.corner', 0, 15, 0.5, 'mm'), slider('Rim', 'birth.rim', 3, 20, 0.5, 'mm', { hint: 'The plain edge round the coloured field.' })),
      sec('Cards', slider('Card size', 'birth.cardSize', 0.5, 1.4, 0.05, '×', { hint: 'Each card shrinks a little by itself if it does not fit.' }),
        toggle('Swap sides', 'birth.swapSides', { hint: 'Date and ruler on the right, clock and footprints on the left.' }),
        slider('Space between', 'birth.gap', 1.5, 8, 0.5, 'mm')),
      sec('Move a piece', row('Piece', selectBox('birth.moveWhich', names, { onSet: v => set('birth.moveWhich', v) })),
        slider('Left or right', `birth.moves.${which}.0`, -80, 80, 1, 'mm'), slider('Up or down', `birth.moves.${which}.1`, -80, 80, 1, 'mm'),
        h('div', { class: 'btnrow' }, btn('Put it back', () => set(`birth.moves.${which}`, [0, 0])),
          btn('Put all back', () => set('birth.moves', Object.fromEntries(Object.keys(B.moves || {}).map(k => [k, [0, 0]]))))),
        hint('Every piece finds its own spot. Nudge it from there; the others make room.')),
      sec('Decorations', row('First motif', selectBox('birth.sprinkleA', SPR)), row('Second motif', selectBox('birth.sprinkleB', SPR)),
        slider('How many', 'birth.sprinkles', 0, 30, 1, ''), slider('Size', 'birth.sprinkleSize', 0.5, 2, 0.05, '×'),
        h('div', { class: 'btnrow' }, btn('Shuffle', () => set('birth.seed', (B.seed | 0) + 1))),
        row('Big motif', selectBox('birth.feature', { none: 'None', ...Object.fromEntries(Object.keys(MOTIFS).filter(k => oneColor(k) && (!LACE[k] || LACE[k].charm)).map(k => [k, MOTIFS[k].label])) })),
        B.feature && B.feature !== 'none' ? slider('Big motif size', 'birth.featureSize', 0.5, 2, 0.05, '×', { hint: 'In the animal colour, near the top. Move it with "Move a piece".' }) : null,
        sea ? toggle('Lighthouse', 'birth.lighthouse') : null),
    ];
  };
  P.bs_colors = () => {
    const B = S().birth, light = B.style === 'light';
    return [...head('Colours & style', 'A standing sign, or a night light.'),
      sec('Style', cards('birth.style', { sign: 'Standing sign', light: 'Night light' }, id => emojiIcon(id === 'light' ? '🌙' : '🖼️')),
        light ? [hint('The face is thin so the light shines through it. It is glued onto a hollow tray that holds a USB LED strip, fairy lights or a puck light.'),
          slider('Face thickness', 'birth.faceT', 1.2, 3, 0.2, 'mm', { hint: 'Thinner glows brighter. White or cream filament glows best.' }),
          row('Glow pattern', cards('birth.glow', { none: 'Plain', honeycomb: 'Honeycomb', dots: 'Dots', stars: 'Stars' }, id => emojiIcon({ none: '⬜', honeycomb: '🐝', dots: '⚪', stars: '⭐' }[id]), 'four')),
          B.glow && B.glow !== 'none' ? [hint('Thinner cells in the back of the face. Hidden in daylight, they glow when the light is on.'), slider('Cell size', 'birth.glowCell', 5, 20, 0.5, 'mm'), slider('Lines between', 'birth.glowWeb', 1.2, 4, 0.1, 'mm')] : null,
          slider('Tray depth', 'birth.depth', 15, 60, 1, 'mm'), slider('Wall', 'birth.wall', 1.6, 4, 0.2, 'mm'),
          segmented('birth.back', { hole: 'Back with a cable hole', cover: 'Removable cover', open: 'Open back' }),
          B.back === 'cover' ? hint('The cover presses into the back and comes out again for the batteries or switch. The notch at the bottom lets a cable out.') : null,
          B.back !== 'open' ? slider(B.back === 'cover' ? 'Cable notch' : 'Cable hole', 'birth.holeD', 6, 20, 0.5, 'mm', { hint: 'Big enough for the plug of your lights, or just the cable.' }) : hint('Open at the back: the lights also glow onto the wall behind.')]
          : [slider('Thickness', 'birth.thick', 4, 30, 0.5, 'mm', { hint: 'Thicker stands steadier on a shelf.' }), slider('Layer step', 'birth.layerT', 0.6, 2, 0.2, 'mm', { hint: 'How far each level stands above the one below.' }),
            segmented('birth.mount', { stand: 'Stands up', keyhole: 'Keyhole slots' })]),
      howItPrints('birth'),
      sec('Colours', row(light ? 'Face' : 'Letter', colorPicker('birth.colors.0')), row(light ? 'Muzzle & belly' : 'Field', colorPicker('birth.colors.1')),
        row('Cards & name', colorPicker('birth.cardColor', { allowNone: true, noneLabel: 'Same' })),
        row('Animal', colorPicker('birth.colors.2')), light ? null : hint('The muzzle and belly take the field colour.'), row('Writing & outline', colorPicker('birth.colors.3')),
        light ? row('Tray', colorPicker('birth.trayColor', { allowNone: true, noneLabel: 'Same' })) : null),
    ];
  };

  // ---------------- keepsake capsule
  const KEEPS = { us1c: 'US penny', us5c: 'US nickel', us10c: 'US dime', us25c: 'US quarter', us50c: 'US half dollar', uk1p: 'UK 1p', uk2p: 'UK 2p', gbp1: 'UK £1', eu1c: '1 euro cent', eu1: '1 euro', eu2: '2 euros', tooth: 'Baby tooth', round: 'Round, my size', rect: 'Flat rectangle', heart: 'Heart' };
  P.ks_pocket = () => {
    const G = S().keepsake, k = G.treasure, coin = !['round', 'rect', 'heart', 'tooth'].includes(k);
    return [...head('Keepsake', 'The pocket inside. The printer stops just before the layer that closes it: put your keepsake in and press Resume.'),
      sec('What goes inside', cards('keepsake.treasure', KEEPS, id => emojiIcon(id === 'tooth' ? '🦷' : id === 'rect' ? '⬜' : id === 'heart' ? '💗' : id === 'round' ? '⚪' : '🪙'), 'four'),
        coin ? hint('The pocket is cut for that coin, 0.3 mm wider all round. Old and worn coins vary: measure yours if it looks thick.') : null,
        k === 'round' ? [slider('Width', 'keepsake.tD', 4, 60, 0.5, 'mm'), slider('Thickness', 'keepsake.tT', 0.4, 8, 0.1, 'mm')] : null,
        k === 'rect' || k === 'heart' ? [slider('Width', 'keepsake.tW', 6, 80, 0.5, 'mm'), k === 'rect' ? slider('Height', 'keepsake.tH', 6, 80, 0.5, 'mm') : null, slider('Thickness', 'keepsake.tT', 0.4, 8, 0.1, 'mm', { hint: 'A pressed flower or a lock of hair: about 1 mm.' })] : null,
        k === 'tooth' ? hint('A pocket 10 mm wide and 6 mm deep. Wrap the tooth in a scrap of tissue so it does not rattle.') : null,
        slider('Room round it', 'keepsake.tTol', 0.1, 1, 0.05, 'mm')),
      sec('Window', toggle('Window on the back', 'keepsake.window', { hint: 'A hole in the bottom layers, smaller than the keepsake, so you can see it from the back. The edge holds it in.' }),
        G.window ? slider('Edge round the window', 'keepsake.lip', 1.2, 5, 0.1, 'mm') : null),
      sec('Layers', slider('Layers under it', 'keepsake.floorL', 2, 8, 1, ''), slider('Lid over it', 'keepsake.roof', 0.8, 3, 0.2, 'mm', { hint: 'The first lid layer bridges over the keepsake. 1.2 mm or more keeps the name on top crisp.' })),
    ];
  };

  // ---------------- secret message lamp
  P.sl_words = () => {
    const L = S().secret, st = L.style || 'question';
    const STY = { question: 'Question and answer', windows: 'Lit windows', glow: 'Coloured glow', scene: 'Day and night scene', plain: 'Plain white' };
    const INTRO = {
      question: 'A question raised on the front, readable all day. The answer is cut into the back and only glows when the light is on.',
      windows: 'A building with rows of windows on the front. At night only some light up, and the lit ones spell your word.',
      glow: 'A coloured layer printed inside the face. By day the front has a soft tint; at night the words glow in that colour.',
      scene: 'A raised picture by day. At night the moon, stars, windows and your message light up around it.',
      plain: 'A plain white front by day. With the light on, the words glow through.',
    };
    const words = (title, iconTitle) => [
      sec(title, row('First line', textInput('secret.line1', { max: 30 })), row('Second line', textInput('secret.line2', { max: 40, placeholder: 'Optional' })),
        row('Font', fontButton('secret.font', 'Aa', 'secret.line1')), L.line2 ? row('Second line font', fontButton('secret.font2', 'Aa', 'secret.line2')) : null,
        slider('Letter height', 'secret.textH', 6, 60, 0.5, 'mm'), L.line2 ? slider('Second line size', 'secret.line2Ratio', 0.25, 1, 0.01, '×') : null,
        slider('Boldness', 'secret.bold', 0, 2, 0.1, 'mm', { hint: 'Bolder strokes let more light through.' }), slider('Up or down', 'secret.textY', -40, 40, 1, 'mm')),
      iconTitle ? sec(iconTitle, cards('secret.icon', { none: 'None', moon: 'Moon', star: 'Star', heart: 'Heart', cloud: 'Cloud', sun: 'Sun', flower: 'Flower', paw: 'Paw' }, id => (id === 'none' ? emojiIcon('∅') : motifIcon(id)), 'four'),
        L.icon !== 'none' ? slider('Icon size', 'secret.iconSize', 0.4, 2.5, 0.05, '×') : null) : null];
    const hidden = sec('How hidden', slider('Face thickness', 'secret.faceT', 1.6, 4, 0.2, 'mm'),
      slider(st === 'glow' ? 'White in front of the colour' : 'Left over the glowing parts', 'secret.show', 0.4, 1.2, 0.2, 'mm', { hint: st === 'glow' ? 'Thinner gives a stronger tint by day and brighter colour at night.' : 'Thinner glows brighter at night, but shows a little more by day. 0.6 mm (3 layers) in white PLA is nearly invisible in daylight.' }),
      st === 'glow' ? slider('Colour layer', 'secret.glowT', 0.2, 1, 0.2, 'mm', { hint: 'Thicker gives a deeper colour.' }) : null);
    const raised = st === 'question' || st === 'windows' || st === 'scene' ? slider('Raised by', 'secret.qRaise', 0.4, 2, 0.2, 'mm') : null;
    let body;
    if (st === 'question') {
      body = [sec('Question on the front', row('First line', textInput('secret.q1', { max: 30 })), row('Second line', textInput('secret.q2', { max: 40, placeholder: 'Optional' })),
        row('Font', fontButton('secret.qFont', 'Aa', 'secret.q1')), slider('Letter height', 'secret.qH', 4, 30, 0.5, 'mm'),
        L.q2 ? slider('Second line size', 'secret.q2Ratio', 0.4, 1.5, 0.01, '×') : null, slider('Boldness', 'secret.qBold', 0, 1.5, 0.1, 'mm'), raised,
        slider('Space above the answer', 'secret.qGap', 4, 40, 1, 'mm'),
        hint('At night the question goes dark against the glow, and the answer lights up under it.')),
        ...words('Answer that glows', 'Icon above the answer')];
    } else if (st === 'windows') {
      body = [sec('The word the windows spell', row('First line', textInput('secret.win1', { max: 10 })), row('Second line', textInput('secret.win2', { max: 10, placeholder: 'Optional' })),
        hint('Capital letters, numbers and ! ? & - . are drawn in blocky window letters. Short words make bigger windows.')),
        sec('Windows', slider('Window size', 'secret.winFill', 0.4, 0.8, 0.02, '×', { hint: 'How much of each space the window fills.' }), slider('Window height', 'secret.winTall', 1, 1.8, 0.05, '×'),
          slider('Spare windows round the word', 'secret.winMargin', 0, 3, 1, ''), slider('Wall round the windows', 'secret.frame', 1, 15, 0.5, 'mm'), raised, slider('Up or down', 'secret.textY', -40, 40, 1, 'mm'),
          L.shape === 'house' ? toggle('Front door', 'secret.door') : null,
          hint('By day every window looks the same: white squares in a coloured wall.'))];
    } else if (st === 'scene') {
      body = [sec('Scene', cards('secret.scene', { hills: 'Hills and a house', city: 'City skyline', sea: 'Boat on the sea' }, id => emojiIcon({ hills: '⛰️', city: '🌃', sea: '⛵' }[id])), raised,
        toggle('Moon (an outline by day, full at night)', 'secret.moon'), slider('Stars', 'secret.stars', 0, 30, 1, ''),
        L.scene === 'city' ? slider('Windows that light up', 'secret.litShare', 0, 1, 0.05, '×') : null,
        h('div', { class: 'btnrow' }, btn('Shuffle', () => set('secret.seed', (L.seed | 0) + 1))), hint('Shuffle moves the stars' + (L.scene === 'city' ? ' and builds a new skyline.' : '.'))),
        ...words('Message in the sky', null)];
    } else body = words(st === 'glow' ? 'Words that glow' : 'Words', 'Icon above the words');
    return [...head('Message', INTRO[st]),
      sec('Style', cards('secret.style', STY, id => emojiIcon({ question: '❓', windows: '🏠', glow: '🌸', scene: '🌙', plain: '⬜' }[id]))),
      ...body, hidden];
  };
  P.sl_deco = () => {
    const L = S().secret;
    const MOT = { none: 'None', star: 'Star', sparkle: 'Sparkle', heart: 'Heart', moon: 'Moon', cloud: 'Cloud', sun: 'Sun', flower: 'Flower', tulip: 'Tulip', leaf: 'Leaf', butterfly: 'Butterfly', snowflake: 'Snowflake', note: 'Music note', paw: 'Paw', fish: 'Fish', dot: 'Dot', ...Object.fromEntries(CHARMS.map(k => [k, MOTIFS[k].label])) };
    const pickM = key => cards(key, MOT, id => (id === 'none' ? emojiIcon('∅') : motifIcon(id)), 'four');
    return [...head('Decorations', 'Little motifs in the free space round the message. Some show by day; others are hidden and only come out with the light on.'),
      sec('By day', pickM('secret.dayDeco'), L.dayDeco !== 'none' ? [slider('How many', 'secret.dayN', 1, 30, 1, ''), slider('Size', 'secret.daySize', 3, 30, 0.5, 'mm'),
        hint('Raised on the front in the front colour. At night they go dark against the glow.')] : null),
      sec('With the light on', pickM('secret.nightDeco'), L.nightDeco !== 'none' ? [slider('How many', 'secret.nightN', 1, 40, 1, ''), slider('Size', 'secret.nightSize', 3, 30, 0.5, 'mm'),
        hint('Cut into the back like the message: invisible by day, glowing at night.')] : null),
      sec('Placement', h('div', { class: 'btnrow' }, btn('Shuffle', () => set('secret.decoSeed', (L.decoSeed | 0) + 1))), hint('Shuffle scatters them again. They keep clear of the message and of each other.'))];
  };
  P.sl_shape = () => {
    const L = S().secret;
    return [...head('Shape & light', 'The face and the tray behind it, and what lights it.'),
      sec('Shape', cards('secret.shape', { rect: 'Rounded rectangle', arch: 'Arch', house: 'House', cloud: 'Cloud', circle: 'Circle', heart: 'Heart' }, id => emojiIcon({ rect: '⬜', arch: '⛪', house: '🏠', cloud: '☁️', circle: '⚪', heart: '💗' }[id])),
        slider('Width', 'secret.w', 60, 300, 1, 'mm'), slider('Height', 'secret.h', 50, 300, 1, 'mm'),
        L.shape === 'rect' || L.shape === 'arch' ? slider('Corner rounding', 'secret.corner', 0, 40, 0.5, 'mm') : null,
        slider('Border', 'secret.border', 2, 30, 0.5, 'mm', { hint: 'Plain space round the message.' }), hint('Round shapes are cut flat at the bottom so the lamp stands up.')),
      sec('Tray', slider('Depth', 'secret.depth', 20, 100, 1, 'mm', { hint: 'Deeper spreads the light more evenly.' }), slider('Wall', 'secret.wall', 1.6, 4, 0.2, 'mm'),
        cards('secret.back', L.stand === 'lightbase' ? { cable: 'Cable hole', closed: 'Closed back', open: 'Open back' } : { cable: 'Cable hole', puck: 'Puck light', closed: 'Closed back', open: 'Open back' }, id => emojiIcon({ cable: '🔌', puck: '🔆', closed: '⬜', open: '🪟' }[id])),
        hint({ cable: 'A hole low in the back for a USB LED strip or battery fairy lights inside.', puck: 'A round hole as low in the back as it fits: a battery puck light pushes in from behind. Low down, its weight keeps the lamp from tipping. A remote-control puck is easiest to switch.', closed: 'A solid back. Use it with the light base, or battery fairy lights put in before you glue the face on.', open: 'No back: stand it in front of a light, or hang it over one.' }[L.stand === 'lightbase' && L.back === 'puck' ? 'closed' : L.back]),
        L.back === 'cable' ? slider('Hole size', 'secret.holeD', 4, 16, 0.5, 'mm') : null,
        L.back === 'puck' && L.stand !== 'lightbase' ? slider('Puck light width', 'secret.puckD', 40, 120, 0.5, 'mm', { hint: 'Measure across your light; the hole is 0.6 mm wider.' }) : null),
      sec('Stand', cards('secret.stand', { none: 'No stand', foot: 'Foot', lightbase: 'Light base' }, id => emojiIcon({ none: '∅', foot: '🪑', lightbase: '🔆' }[id])),
        hint({ none: 'The lamp stands on its own flat bottom edge.', foot: 'A wide foot that the lamp\'s bottom edge sits in, so it can\'t tip.', lightbase: 'A heavy base that goes over a battery puck light. The light shines up through an opening in the lamp\'s bottom, and its weight sits low.' }[L.stand || 'none']),
        L.stand === 'lightbase' ? [slider('Puck light width', 'secret.puckD', 40, 120, 0.5, 'mm', { hint: 'Measure across your light.' }), slider('Puck light height', 'secret.puckH', 10, 50, 0.5, 'mm', { hint: 'Measure it standing on the table, switch included.' })] : null),
    ];
  };
  P.sl_colors = () => {
    const L = S().secret, st = L.style || 'question', front = st === 'question' || st === 'windows' || st === 'scene';
    return [...head('Colours', 'The face should be white or natural, so the light shows through. The tray can be any colour.'),
      sec('Colours', row('Face', colorPicker('secret.color')),
        front ? row({ question: 'Question', windows: 'Window frames', scene: 'Scene' }[st], colorPicker('secret.qColor')) : null,
        st === 'glow' ? row('Glow colour', colorPicker('secret.glowColor')) : null,
        row('Tray', colorPicker('secret.trayColor', { allowNone: true, noneLabel: 'Same' })),
        hint('Coloured or dark filament stops the light. White PLA works best for the face.' + (front ? ' A strong front colour reads best by day and goes dark at night.' : st === 'glow' ? ' A bright, light glow colour works best: pastel pink, sky blue, lemon.' : ''))),
      st !== 'plain' || (L.dayDeco !== 'none' && L.dayN > 0) ? sec('How it prints',
        cards('secret.printMode', st === 'glow' ? { noams: 'One spool, swap by layer', ams: 'One multi-colour print' } : { fit: 'Fit-together pieces', noams: 'One spool, swap by layer', ams: 'One multi-colour print' }, id => emojiIcon(id === 'ams' ? '🌈' : id === 'fit' ? '🧩' : '🔁')),
        hint(st === 'glow' ? (L.printMode === 'ams' ? 'The AMS prints the colour layer inside the face.' : 'The face prints front-down. The Bambu Studio file pauses twice: swap to the glow colour for its layers, then back to white.') + (L.dayDeco !== 'none' && L.dayN > 0 ? ' Day decorations print as their own piece and press into pockets on the front.' : '')
          : L.printMode === 'fit' ? 'The raised design prints flat as its own piece, in its own colour, and presses into shallow pockets on the front. The face prints front-down for the smoothest finish.'
          : L.printMode === 'ams' ? 'The AMS prints the raised design in its colour on top of the face.' : 'The face prints in white, then the Bambu Studio file pauses where the raised design starts: swap to its colour and press Resume.'),
        L.printMode === 'fit' || st === 'glow' ? [slider('Pocket depth', 'secret.pocket', 0.4, 1.4, 0.2, 'mm'), slider('Fit clearance', 'secret.pocketTol', 0.05, 0.4, 0.05, 'mm')] : null) : null];
  };

  // ---------------- ceiling name projector
  P.pj_name = () => {
    const J = S().projector;
    return [...head('Name', 'Cut through the top of the tube, back to front, so its shadow reads the right way round on the ceiling.'),
      sec('Words', row('Name', textInput('projector.line1', { max: 16 })), row('Second line', textInput('projector.line2', { max: 24, placeholder: 'Optional' })),
        row('Font', fontButton('projector.font', 'Aa', 'projector.line1')), slider('Letter spacing', 'projector.spacing', -1, 4, 0.1, ''), slider('Size', 'projector.textScale', 0.5, 1.2, 0.01, '×'),
        hint('Thick, rounded fonts work best. Letters with holes (A, O, B) keep their middles on thin bridges, like a stencil.')),
      sec('Icon', cards('projector.icon', { none: 'None', moon: 'Moon', star: 'Star', heart: 'Heart', cloud: 'Cloud', paw: 'Paw', crown: 'Crown' }, id => (id === 'none' ? emojiIcon('∅') : motifIcon(id)), 'four'),
        J.icon !== 'none' ? slider('Icon size', 'projector.iconSize', 0.4, 2, 0.05, '×') : null),
      sec('Stars', slider('Stars round the name', 'projector.stars', 0, 20, 1, ''), slider('Lights round the walls', 'projector.side', 0, 40, 1, '', { hint: 'Diamond holes in the side throw small lights round the room.' }),
        J.side > 0 ? slider('Their size', 'projector.sideSize', 3, 10, 0.5, 'mm') : null,
        h('div', { class: 'btnrow' }, btn('Shuffle', () => set('projector.seed', (J.seed | 0) + 1)))),
    ];
  };
  P.pj_shape = () => {
    const J = S().projector, big = Math.round((2000 + J.height) / J.height * 10) / 10;
    return [...head('Projector', 'A tube that stands over your phone\'s torch, open at the bottom.'),
      sec('Size', slider('Width', 'projector.dia', 40, 120, 1, 'mm'), slider('Height', 'projector.height', 30, 200, 1, 'mm', { hint: `A taller tube makes a smaller, sharper image. On a ceiling 2 m up, the name is about ${big} times its size on the disc.` }),
        slider('Wall', 'projector.wall', 1.2, 4, 0.2, 'mm'), slider('Top thickness', 'projector.topT', 0.8, 3, 0.2, 'mm')),
      sec('How to use it', hint('Switch off the room light, put your phone on its back with the torch on, and stand the tube over the torch. The torch is a small, bright point, so the letters come out sharp. A wide light such as a lamp or puck light blurs them.')),
    ];
  };
  P.pj_colors = () => [...head('Colour', 'Dark filament blocks the light best; light colours glow a little.'), sec('Colour', row('Projector', colorPicker('projector.color')))];

  // ---------------- bottle watering cap
  P.sp_cap = () => {
    const C = S().sprinkler;
    return [...head('Cap', 'Screws onto an ordinary drinks bottle with the short modern neck (PCO 1881): most soda and water bottles. Turn the bottle over and it sprinkles.'),
      sec('Rose', slider('Width of the rose', 'sprinkler.rose', 32, 90, 1, 'mm', { hint: '32 mm is a flat cap. Wider spreads the water further; the rose narrows to the cap at 45°, so it prints without supports.' }),
        slider('Rose thickness', 'sprinkler.faceT', 1.2, 3, 0.2, 'mm')),
      sec('Fit', slider('Thread clearance', 'sprinkler.clr', 0.1, 0.7, 0.05, 'mm', { hint: 'Too tight? Raise it. Too loose or leaking? Lower it. 0.35 mm suits most PLA and PETG prints.' }),
        slider('Cap height', 'sprinkler.skirt', 8, 16, 0.5, 'mm'), toggle('Grip ribs', 'sprinkler.grip')),
    ];
  };
  P.sp_holes = () => {
    const C = S().sprinkler;
    return [...head('Holes', 'How the water comes out.'),
      sec('Pattern', cards('sprinkler.holes', { scatter: 'Rain', grid: 'Even', ring: 'Ring', heart: 'Heart', letter: 'Letter' }, id => emojiIcon({ scatter: '🌧️', grid: '⠿', ring: '◌', heart: '💗', letter: '🅰️' }[id])),
        C.holes === 'letter' ? row('Letter', textInput('sprinkler.letter', { max: 1 })) : null,
        slider('Hole size', 'sprinkler.holeD', 0.6, 3, 0.05, 'mm', { hint: 'About 1 mm gives a gentle shower. Clear a blocked hole with a needle.' }),
        C.holes !== 'heart' && C.holes !== 'letter' ? slider('How many', 'sprinkler.holeN', 4, 150, 1, '') : null,
        C.holes === 'scatter' ? h('div', { class: 'btnrow' }, btn('Shuffle', () => set('sprinkler.seed', (C.seed | 0) + 1))) : null),
    ];
  };
  P.sp_colors = () => [...head('Colour', 'One piece in one colour.'), sec('Colour', row('Cap', colorPicker('sprinkler.color')))];

  // ---------------- printer & export (all items)
  const TIPS = {
    organizer: ['The box needs no supports. Letters that stand up (with an AMS, or one colour) get a few small snap-off supports where they overhang, such as the top of an S; glue-on letters print flat and need none.',
      'Lipstick holes are 24 mm by default; measure one of yours, as tubes vary from about 16 to 24 mm.', 'Stick felt pads underneath so it does not slide.'],
    shelf: ['Each letter prints lying on its back, with no supports.', 'Hang each letter on one or two screws through the keyholes, or use strong double-sided tape.', 'PLA is fine. For bigger letters, 3 walls and 15% infill keep them stiff.'],
    rain: ['Every piece prints without supports: the stand, pillars and frame top lie flat, the cloud and rain dish stand on their flat bottoms, and the lamp shade prints upside down.', 'The lamp shade takes a battery puck light: measure across it and set the size, and it pushes into the ring inside.', 'For a cloud that holds water, use 3 or more walls and solid floors. PETG holds water better than PLA; a coat of clear epoxy inside makes either watertight.', 'If the holes come out closed, clear them with a needle or a 1.5 mm drill. Pour slowly: the cloud holds the amount shown in its name.'],
    pot: ['Prints standing up with no supports.', 'For a real plant pot that gets watered, PETG is better than PLA.', 'The saucer prints on its own plate.'],
    bookend: ['Slide the foot under the first (or last) book; the books hold it in place.', 'A felt or rubber pad under the foot stops it sliding.', 'For heavy books, use 4 walls and 25% infill.'],
    keychain: ['Thread a split ring or ball chain through the hole.', 'Thin layers (0.12–0.16 mm) make script names crisp.'],
    magnet: ['Prints face up with no supports.', 'Use round neodymium disc magnets; measure yours, the hole is 0.15 mm wider by default. All magnets should face the same way.', 'A hidden magnet holds best under 2 layers (0.4 mm). Thicker covers are stronger but hold less.'],
    pettag: ['Prints face up with no supports; the words on the back are cut into the side that lies on the bed.', 'PETG is tougher than PLA for a tag that gets wet and chewed. Use 100% infill or 5 walls so it does not snap at the ring.', 'A 4.5 mm hole fits most split rings and S-hooks.'],
    plant: ['Prints flat with no supports, stake and all.', 'PETG or ASA last longer outdoors than PLA, which softens in hot sun.', 'Push the stake in by the label, not the tip: water the soil first if it is hard.'],
    gift: ['Prints flat with no supports.', 'Thread ribbon, string or a split ring through the hole.', 'Thin layers (0.12–0.16 mm) make script names crisp.'],
    number: ['Prints face up with no supports; the screw holes are countersunk from the front and keyhole slots are cut into the back.', 'For outdoors use PETG or ASA: PLA fades and softens in direct sun. 4 walls and 25% infill make it stiff.', 'Use stainless steel screws so they do not rust onto the plaque.'],
    layered: ['Prints flat with no supports: every layer stands on the one below.', 'Thin script strokes print better a little bolder: try Boldness 0.3–0.6 mm.', 'Hang it on the keyhole slots or a ribbon, stand it in its stand, or lean it on a plate stand.'],
    birth: ['Prints flat with no supports. Fine writing on the cards comes out crisper with thin layers (0.12–0.16 mm) for the pieces.', 'With fit-together pieces, press the cards in first and the name and animal last; a drop of super glue makes them permanent.', 'A big solid letter takes a lot of filament: 2–3 walls and 10–15% infill are plenty.'],
    keepsake: ['Prints face up with no supports. The first lid layer bridges over the keepsake, so keep it flat in the pocket.', 'When the printer pauses, put the keepsake in, check nothing sticks up, and press Resume. Do not move the plate.', 'A coin heats up under the nozzle: that is fine for PLA. Paper, hair and flowers should lie flat and dry.'],
    secret: [['question', 'windows', 'scene'].includes(S().secret?.style || 'question') ? 'With a raised design on the front, the face prints front-up: the glowing pockets are bridged over on the first layers. Turn on ironing (top surfaces) in Bambu Studio for a smoother front.' : 'The face prints front-down on the bed, which gives the smoothest front. Use white PLA, and a smooth (not textured) plate for a plain front.', 'The tray prints back-down with no supports. Glue the face onto the tray; the small pegs line it up.', 'Use cool LEDs only: an LED strip, battery fairy lights or a puck light, never a bulb.'],
    projector: ['Prints top-down, so the cut-out name lies on the bed: no supports, and the edges come out clean.', 'Dark, matte filament blocks stray light best.', 'Works best in a dark room, with the torch right under the middle of the tube.'],
    sprinkler: ['Prints rose-down with no supports. The thread is cut for the short PCO 1881 neck found on most soda and water bottles; older bottles with a taller neck may not fit.', 'PETG suits a cap that stays wet. Use 3 or more walls so it does not leak through the sides.', 'Print one first to check the fit, then change the thread clearance if needed.'],
    party: ['Everything prints flat with no supports. Thin layers (0.12–0.16 mm) make script letters crisp.', 'PLA is not food-safe: wrap the prongs in a little cling film, or slide them into drinking straws, before they go into the cake.', 'Glitter or silk filament makes a topper look shop-bought.'],
  };
  // where the printer pauses for a filament swap (colours that change by height, without an AMS)
  function pauseList(res) {
    const n = coloursLoaded(S().fit), over = res.ams ? swapPlans(res, n) : [];
    const list = pauseHeights(res, S().fit.printer).filter(p => !p.swaps);
    const many = over.length ? [h('div', { class: 'callout' }, over.some(p => !p.plans.length)
      ? `This design needs ${over[0].colors.length} colours and the ${changerName(S().fit)} holds ${n}. Too many of them print at the same height for a pause to help: use fewer colours, or fit-together pieces.`
      : `This design has ${over[0].colors.length} colours and the ${changerName(S().fit)} holds ${n}. When you export, you choose where the printer pauses so you can swap a spool.`)] : [];
    if (!list.length) return many;
    const bambu = isBambu(S().fit.printer);
    return [...many, h('div', { class: 'hint' }, h('b', {}, list.some(p => p.magnet) ? 'Pauses' : 'Filament swaps'), h('ul', { style: { paddingLeft: '18px', margin: '4px 0' } }, ...list.map(p => p.magnet ? h('li', {}, p.note ? `Plate ${p.plate + 1}: at ${p.z.toFixed(2)} mm, put your keepsake into the pocket and press Resume` : `Plate ${p.plate + 1}: at ${p.z.toFixed(2)} mm, drop a magnet into each hole (all facing the same way)`) : h('li', {},
      `Plate ${p.plate + 1}: at ${p.z.toFixed(2)} mm, load `, h('span', { class: 'dot', style: { background: p.color, display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', verticalAlign: 'middle', border: '1px solid #0004' } }), ` ${p.color}`))),
      bambu ? 'The Bambu Studio file already has these pauses. When the printer stops, unload the filament, load the next colour and press Resume.'
        : 'In your slicer, add a pause (or "colour change") at these heights in the layer preview, assuming 0.2 mm layers.')];
  }
  P.iprinter = printerSec => {
    const res = ui.result(), p = S().product;
    return [
      ...head('Printer & export', 'Every piece is already turned the best way up for printing.'),
      printerSec,
      res ? sec('Plates', ...ui.plateSummary(),
        hint(res.ams ? `Some pieces have ${res.ams} colours: the AMS changes them by itself.` : 'One filament per plate. Print plate by plate and change the spool in between.'),
        res.pieces.some(pc => pc.glued) ? hint(res.pieces.some(pc => / \(press in\)/.test(pc.label)) ? 'Pieces marked "press in" print flat on their own plate, then press into the pockets on the front. A drop of super glue makes them permanent.' : 'Pieces marked "glue on" print flat. Glue them to the front with a little super glue: line their bottom edge up with the bottom of the item.') : null,
        ...pauseList(res)) : null,
      sec('Good to know', h('ul', { class: 'hint', style: { paddingLeft: '18px', margin: 0 } }, TIPS[p].map(t => h('li', {}, t)))),
      ui.exportSec('The Bambu 3MF includes the plates, the printer profile and each part\'s filament colour.'),
    ];
  };
  P.tips = p => TIPS[p] || [];
  return P;
}
