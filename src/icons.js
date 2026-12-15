// One line-icon set for the whole interface (drawn in the style of lucide: 24 grid, 1.5 stroke, round caps).
// The option cards used to show emoji; ICON_FOR maps each of those emoji to one of these icons.
const P = {
  puzzle: 'M15.4 4.6a2 2 0 1 0-3.8 1.2H8a1 1 0 0 0-1 1v3.6a2 2 0 1 1 0 3.8V18a1 1 0 0 0 1 1h3.6a2 2 0 1 1 3.8 0H18a1 1 0 0 0 1-1v-3.8a2 2 0 1 0 0-3.4V6.8a1 1 0 0 0-1-1h-3.4',
  layers: 'M12 3 2.5 8 12 13l9.5-5L12 3Z M2.5 12.5 12 17.5l9.5-5 M2.5 16.5 12 21.5l9.5-5',
  repeat: 'M17 2l4 4-4 4 M3 11V9a3 3 0 0 1 3-3h15 M7 22l-4-4 4-4 M21 13v2a3 3 0 0 1-3 3H3',
  type: 'M4 7V5h16v2 M9 19h6 M12 5v14',
  letters: 'M3 18 7.5 6 12 18 M4.7 14h5.6 M15 18V8h3.2a2.5 2.5 0 0 1 0 5H15h3.6a2.5 2.5 0 0 1 0 5H15',
  car: 'M5 17h14 M3 13l2-5.5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5L21 13v4h-2 M5 17H3v-4h18 M7 17a2 2 0 1 0 4 0 M13 17a2 2 0 1 0 4 0',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 21a8 8 0 0 1 16 0',
  gem: 'M6 3h12l4 6-10 12L2 9l4-6Z M2 9h20 M12 21 8.5 9 11 3 M12 21l3.5-12L13 3',
  book: 'M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5 M4 19.5A2.5 2.5 0 0 1 6.5 17H20',
  circle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
  dot: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  disc: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  stripes: 'M4 8h16 M4 12h16 M4 16h16',
  grid: 'M4 4h16v16H4z M4 12h16 M12 4v16 M4 4h8v8H4z M12 12h8v8h-8z',
  pencil: 'M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z M15 5l4 4',
  sprout: 'M7 20h10 M12 20v-8 M12 12c0-4-3-6-7-6 0 4 3 6 7 6Z M12 10c0-3.5 2.5-6 7-6 0 4-2.5 6-7 6',
  smile: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M8 14s1.5 2 4 2 4-2 4-2 M9 9h.01 M15 9h.01',
  laugh: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M7.5 13h9a4.5 4.5 0 0 1-9 0Z M9 9h.01 M15 9h.01',
  sleepy: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M7.5 10h3 M13.5 10h3 M10 15h4',
  wink: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M8 14s1.5 2 4 2 4-2 4-2 M9 9h.01 M14 9h3',
  cat: 'M12 5c.7 0 1.3 0 2 .1 1.8-2 5-2.6 5-1.1v5.8c.8 1.2 1 2.4 1 3.7C20 18 16.4 21 12 21s-8-3-8-7.5c0-1.3.3-2.5 1-3.7V4c0-1.5 3.2-.9 5 1.1.7-.1 1.3-.1 2-.1Z M9 13h.01 M15 13h.01 M11 16h2',
  cloud: 'M17.5 19H8a6 6 0 1 1 5.7-7.9A4.5 4.5 0 1 1 17.5 19Z',
  palette: 'M12 22a10 10 0 1 1 10-10c0 3-2.5 4-4.5 4H15a2 2 0 0 0-1.5 3.3A1.7 1.7 0 0 1 12 22Z M7.5 10.5h.01 M10.5 7h.01 M15 7.5h.01 M17 11h.01',
  tag: 'M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4Z M7.5 7.5h.01',
  frame: 'M3 5h18v14H3z M7 9h10v6H7z',
  heart: 'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z',
  wave: 'M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0',
  none: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M5.6 18.4 18.4 5.6',
  halo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  flashlight: 'M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z M6 6h12 M12 12v.01',
  key: 'M15.5 7.5 19 4 M21 2l-2 2 3 3-3.5 3.5-3-3 M11.4 12.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8Z M11.4 12.6l4.1-4.1',
  hook: 'M12 3v9a4 4 0 1 1-8 0 M12 3a2 2 0 1 0 0 4',
  magnet: 'M6 15 2 11V8a10 10 0 0 1 20 0v3l-4 4-4-4V8a2 2 0 0 0-4 0v3Z M5 8l4 4 M15 12l4-4',
  pattern: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M8 9h.01 M12 7h.01 M16 9h.01 M9 13h.01 M15 13h.01 M12 16h.01',
  cake: 'M4 21h16 M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7 M5 16c1.5 1 2.5 1 3.5 0s2.5-1 3.5 0 2.5 1 3.5 0 2.5-1 3.5 0 M12 12V8 M12 6a1.2 1.2 0 0 0 1.2-1.2C13.2 3.8 12 2.5 12 2.5s-1.2 1.3-1.2 2.3A1.2 1.2 0 0 0 12 6Z',
  number: 'M4 9h16 M4 15h16 M10 3 8 21 M16 3l-2 18',
  chair: 'M7 3v18 M17 3v18 M7 12h10 M7 8h10',
  capClosed: 'M4 10h16v3H4z M6 13v6h12v-6',
  capVented: 'M4 10h16v3H4z M8 11.5h.01 M12 11.5h.01 M16 11.5h.01 M6 13v6h12v-6',
  capOpen: 'M4 10h5v3H4z M15 10h5v3h-5z M6 13v6h12v-6',
  glue: 'M4 6h7v12H4z M13 6h7v12h-7z',
  dovetail: 'M3 6h8l-2 4 2 4H3z M13 6h8v8h-8l2-4z M3 18h18',
  lamp: 'M8 2h8l3 9H5Z M12 11v7 M8 22h8 M10 18h4',
  dice: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M8 8h.01 M16 8h.01 M12 12h.01 M8 16h.01 M16 16h.01',
  alert: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z M12 9v4 M12 17h.01',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 16v-4 M12 8h.01',
  more: 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z M19 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z M5 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  undo: 'M9 14 4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  redo: 'M15 14l5-5-5-5 M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  chevron: 'M6 9l6 6 6-6',
  sign: 'M5 4h14v12H5z M12 16v4 M8 20h8 M8.5 8h7 M8.5 11.5h4',
  box: 'M3 8h18v12H3z M3 8l2-4h14l2 4 M9 12h6',
  shelf: 'M4 3v18 M20 3v18 M4 9h16 M4 15h16',
  pot: 'M5 9h14l-1.5 11h-11Z M4 6h16v3H4z',
  bookend: 'M4 20h16 M5 20V8l5-4v16 M14 20V9h5v11',
  keychain: 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M12 13v8 M12 17h3 M12 20h2',
  paw: 'M11 7a2 2 0 1 0 0.01 0Z M17 8a2 2 0 1 0 0.01 0Z M6 11a2 2 0 1 0 0.01 0Z M19 13a2 2 0 1 0 0.01 0Z M12 12c-3 0-6 4.5-6 7a2 2 0 0 0 2.5 2c1.2-.3 2.3-.7 3.5-.7s2.3.4 3.5.7A2 2 0 0 0 18 19c0-2.5-3-7-6-7Z',
  gift: 'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8C10.5 4.5 7 4 7 6.2 7 8 12 8 12 8Z M12 8c1.5-3.5 5-4 5-1.8C17 8 12 8 12 8Z',
  house: 'M3 10.5 12 3l9 7.5 M5 9v12h14V9 M10 21v-6h4v6',
  magnet: 'M6 4h4v8a2 2 0 0 0 4 0V4h4v8a6 6 0 0 1-12 0Z M6 8h4 M14 8h4',
};

// emoji the option cards used, mapped to an icon (anything else falls back to a plain circle)
export const ICON_FOR = {
  '🧩': 'puzzle', '🌈': 'layers', '🔁': 'repeat', '🅰️': 'type', '🔠': 'letters', '🔤': 'type', '🚗': 'car', '🦸': 'user', '💎': 'gem',
  '📕': 'book', '⚪': 'circle', '🟰': 'stripes', '🏁': 'grid', '✏️': 'pencil', '🪴': 'sprout', '🙂': 'smile', '😊': 'laugh', '😴': 'sleepy',
  '😉': 'wink', '🐱': 'cat', '〰️': 'wave', '🫧': 'disc', '☁️': 'cloud', '🎨': 'palette', '🏷️': 'tag', '🖼️': 'frame', '🔘': 'dot',
  '💗': 'heart', '∅': 'none', '⭕': 'none', '✕': 'none', '🔦': 'flashlight', '🔑': 'key', '🪝': 'hook', '🧲': 'magnet', '✨': 'pattern',
  '🌟': 'halo', '🎂': 'cake', '🔢': 'number', '🪑': 'chair', '🫓': 'tag', '⌒': 'frame', '🍰': 'cake', '⬤': 'capClosed', '◯': 'capOpen', '▮▮': 'glue', '⧓': 'dovetail',
};
export const PRODUCT_ICON = { sign: 'sign', lamp: 'lamp', organizer: 'box', shelf: 'shelf', pot: 'pot', bookend: 'bookend', keychain: 'keychain', magnet: 'magnet', pettag: 'paw', plant: 'sprout', gift: 'gift', number: 'house', layered: 'layers', party: 'cake' };

const NS = 'http://www.w3.org/2000/svg';
export function icon(name, size = 18, cls = 'ico') {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.5');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  for (const d of (P[name] || P.circle).split(/ (?=M)/)) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); }
  return s;
}
// the same icon as markup, for places that build HTML strings
export const iconHTML = (name, size = 18) => icon(name, size).outerHTML;
