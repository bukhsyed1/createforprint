// Ready-made LED lamp designs. Each one is a full design state, fully editable afterwards.
import { defaultState } from './state.js';

const lamp = (over, glow, extra) => () => {
  const s = defaultState();
  s.product = 'lamp';
  Object.assign(s.lamp, over);
  Object.assign(s.lamp.glow, glow);
  if (extra) extra(s.lamp);
  return s;
};

export const LAMP_TEMPLATES = [
  { emo: '🏠', label: 'Gingerbread house', desc: 'Glowing windows, snowy roof, candies and a yard', make: lamp({ shape: 'character', sleeveColor: '#a0612f' }, {}, l => { Object.assign(l.char, { kind: 'gingerbread', style: 'house', ...{"height":140,"depth":100,"printMode":"ams"} }); }) },
  { emo: '🍪', label: 'Gingerbread house, one spool', desc: 'Swap to white at the eaves for a snowy roof', make: lamp({ shape: 'character', sleeveColor: '#a0612f' }, {}, l => { Object.assign(l.char, { kind: 'gingerbread', style: 'house', ...{"height":140,"depth":100} }); }) },
  { emo: '🧙', label: 'Gnome lamp', desc: 'Cone gnome · beard, nose and starry hat', make: lamp({ shape: 'character', sleeveColor: '#5b6f8f' }, {}, l => { Object.assign(l.char, { kind: 'gnome', style: 'cone', ...{"height":180,"printMode":"ams"} }); }) },
  { emo: '🎅', label: 'Santa cone lamp', desc: 'Cone Santa · beard, pom-pom and a glowing door', make: lamp({ shape: 'character', sleeveColor: '#c8102e' }, {}, l => { Object.assign(l.char, { kind: 'santaCone', style: 'cone', ...{"height":180,"printMode":"ams"} }); }) },
  { emo: '☃️', label: 'Snowman cone lamp', desc: 'Top hat, scarf and carrot nose', make: lamp({ shape: 'character', sleeveColor: '#f4f6f8' }, {}, l => { Object.assign(l.char, { kind: 'snowmanCone', style: 'cone', ...{"height":180,"printMode":"ams"} }); }) },
  { emo: '🤍', label: 'Porcelain Santa', desc: 'Rounded 3D Santa in white · glows all over', make: lamp({ shape: 'character', sleeveColor: '#f4f1ea' }, {}, l => { Object.assign(l.char, { kind: 'santaRound', style: 'round', ...{"height":180} }); }) },
  { emo: '⛄', label: 'Round snowman', desc: 'Rounded 3D snowman · hat, scarf and carrot', make: lamp({ shape: 'character', sleeveColor: '#f4f6f8' }, {}, l => { Object.assign(l.char, { kind: 'snowmanRound', style: 'round', ...{"height":180,"printMode":"ams"} }); }) },
  { emo: '🐻', label: 'Round teddy', desc: 'Rounded 3D teddy bear night light', make: lamp({ shape: 'character', sleeveColor: '#b07a4f' }, {}, l => { Object.assign(l.char, { kind: 'bearRound', style: 'round', ...{"height":170,"printMode":"ams"} }); }) },
  { emo: '🎁', label: 'Cartoon Santa', desc: 'Layered cartoon Santa with a gift · halo glow', make: lamp({ shape: 'character', sleeveColor: '#22252b' }, {}, l => { Object.assign(l.char, { kind: 'santaLayered', style: 'layered', ...{"height":180,"depth":72} }); }) },
  { emo: '🍭', label: 'Cartoon gingerbread', desc: 'Layered gingerbread person · stars on the wall', make: lamp({ shape: 'character', sleeveColor: '#22252b' }, {}, l => { Object.assign(l.char, { kind: 'gingerLayered', style: 'layered', ...{"height":180,"depth":72} }); }) },
  { emo: '❄️', label: 'Cartoon snowman', desc: 'Layered cartoon snowman · halo glow', make: lamp({ shape: 'character', sleeveColor: '#22252b' }, {}, l => { Object.assign(l.char, { kind: 'snowLayered', style: 'layered', ...{"height":180,"depth":72} }); }) },
  { emo: '🎅', label: 'Santa lamp', desc: 'Character lamp · beard and hat in colour with an AMS', make: lamp({ shape: 'character', sleeveColor: '#c8102e' }, {}, l => { Object.assign(l.char, { kind: 'santa', ...{"printMode":"ams"} }); }) },
  { emo: '🐰', label: 'Bunny night light', desc: 'Character lamp · glowing eyes, whiskers and heart', make: lamp({ shape: 'character', sleeveColor: '#d8c7b4' }, {}, l => { Object.assign(l.char, { kind: 'bunny', ...{} }); }) },
  { emo: '🃏', label: 'Jester lamp', desc: 'Character lamp · harlequin hat with bells', make: lamp({ shape: 'character', sleeveColor: '#5b2a86' }, {}, l => { Object.assign(l.char, { kind: 'jester', ...{"printMode":"ams"} }); }) },
  { emo: '⛄', label: 'Snowman lamp', desc: 'Character lamp · hat, scarf and carrot nose', make: lamp({ shape: 'character', sleeveColor: '#f4f6f8' }, {}, l => { Object.assign(l.char, { kind: 'snowman', ...{"printMode":"ams"} }); }) },
  { emo: '🧸', label: 'Teddy bear lamp', desc: 'Character lamp · a cosy nursery light', make: lamp({ shape: 'character', sleeveColor: '#8a5a3c' }, {}, l => { Object.assign(l.char, { kind: 'bear', ...{} }); }) },
  { emo: '🐱', label: 'Cat lamp', desc: 'Character lamp · glowing almond eyes', make: lamp({ shape: 'character', sleeveColor: '#3a3f47' }, {}, l => { Object.assign(l.char, { kind: 'cat', ...{} }); }) },
  { emo: '🦉', label: 'Owl lamp', desc: 'Character lamp · big glowing eyes', make: lamp({ shape: 'character', sleeveColor: '#7a5233' }, {}, l => { Object.assign(l.char, { kind: 'owl', ...{} }); }) },
  { emo: '👻', label: 'Ghost lamp', desc: 'Character lamp · Halloween', make: lamp({ shape: 'character', sleeveColor: '#f4f4f4' }, {}, l => { Object.assign(l.char, { kind: 'ghost', ...{} }); }) },
  { emo: '🎃', label: 'Jack-o-lantern', desc: 'Character lamp · carved pumpkin face', make: lamp({ shape: 'character', sleeveColor: '#ef7d1a' }, {}, l => { Object.assign(l.char, { kind: 'pumpkin', ...{"height":150} }); }) },
  { emo: '🎄', label: 'Christmas tree lamp', desc: 'Character lamp · ornaments and garland', make: lamp({ shape: 'character', sleeveColor: '#1f7a3a' }, {}, l => { Object.assign(l.char, { kind: 'tree', ...{} }); }) },
  { emo: '🏔️', label: 'Mountain night', desc: 'Ridges, pines and stars · warm glow', make: lamp({ pattern: 'mountains', sleeveColor: '#1f2a44', seed: 3 }, { color: '#ffffff' }) },
  { emo: '🌲', label: 'Pine forest', desc: 'Green forest light', make: lamp({ pattern: 'forest', sleeveColor: '#1b3a2a', seed: 3, height: 145 }, { color: '#7ec850' }) },
  { emo: '🌼', label: 'Wildflowers', desc: 'Daisies, dandelions and tulips', make: lamp({ pattern: 'wildflowers', sleeveColor: '#3b2340', seed: 2 }, { color: '#ffffff' }) },
  { emo: '🟡', label: 'Polka glow', desc: 'Dots with a yellow glow', make: lamp({ pattern: 'circles', sleeveColor: '#000000', scale: 1.1 }, { color: '#f2c230' }) },
  { emo: '🎆', label: 'Fireworks', desc: 'Bursts across a night sky', make: lamp({ pattern: 'fireworks', sleeveColor: '#1f4e79', seed: 5, density: 1.2 }, { color: '#ffe680' }) },
  { emo: '🔌', label: 'Circuit cube', desc: 'Square box with circuit traces', make: lamp({ shape: 'box', pattern: 'circuit', sleeveColor: '#000000', height: 110, width: 100, corner: 6 }, { color: '#00a5a8' }) },
  { emo: '💾', label: 'Datacore cube', desc: '100 mm cube · circuit traces · red glow', make: lamp({ shape: 'box', pattern: 'circuit', sleeveColor: '#000000', height: 97, width: 100, corner: 8, seed: 4 }, { color: '#9d2235' }) },
  { emo: '⬢', label: 'Hex cube', desc: '120 mm cube · honeycomb · mint glow', make: lamp({ shape: 'box', pattern: 'honeycomb', sleeveColor: '#000000', height: 117, width: 120, corner: 8, scale: 0.8 }, { color: '#5fe0b4' }) },
  { emo: '✨', label: 'Night sky cube', desc: 'Stars and a moon on a box', make: lamp({ shape: 'box', pattern: 'stars', sleeveColor: '#2a1f4a', height: 100, width: 100, corner: 8 }, { color: '#9b6dd6' }) },
  { emo: '🌧️', label: 'Rain tower', desc: 'Tall cylinder with falling rain', make: lamp({ pattern: 'rain', sleeveColor: '#000000', seed: 2, height: 160, width: 90 }, { color: '#4fa3e0' }) },
  { emo: '🐝', label: 'Honeycomb hex', desc: 'Hexagon lamp, honeycomb cells', make: lamp({ shape: 'hexagon', pattern: 'honeycomb', sleeveColor: '#000000', height: 140, scale: 1.2 }, { color: '#f2c230' }) },
  { emo: '🌌', label: 'Red aurora', desc: 'Curtains of light', make: lamp({ pattern: 'aurora', sleeveColor: '#000000', height: 150, line: 2 }, { color: '#e8505b' }) },
  { emo: '🌀', label: 'Twisted hexagon', desc: 'A twisted shape with a spiral', make: lamp({ shape: 'hexagon', pattern: 'spiral', sleeveColor: '#1d2330', twist: 60, height: 150, corner: 6 }, { color: '#ffffff' }) },
  { emo: '❄️', label: 'Snowfall', desc: 'Snowflakes and flurries', make: lamp({ pattern: 'snowfall', sleeveColor: '#1f4e79', seed: 5 }, { color: '#cfe3ff' }) },
  { emo: '🏙️', label: 'City skyline', desc: 'Lit windows all around', make: lamp({ shape: 'rect', pattern: 'skyline', sleeveColor: '#1d2330', width: 130, depth: 90, height: 140, corner: 6 }, { color: '#ffe680' }) },
  { emo: '🧸', label: 'Kid\'s name lamp', desc: 'Night sky with a glowing name', make: lamp({ pattern: 'stars', sleeveColor: '#3b2340', density: 0.7 }, { color: '#f49ac1' }, l => { Object.assign(l.text, { on: true, text: 'Jennifer', font: 'pacifico', size: 34, pos: 0.45 }); }) },
  { emo: '💞', label: 'Hearts lamp', desc: 'Scattered hearts · a lovely gift', make: lamp({ pattern: 'motifs', motif: 'heart', sleeveColor: '#c12e2e', density: 1.2 }, { color: '#ffffff' }) },
  { emo: '🌿', label: 'Bamboo', desc: 'Calm bamboo stems', make: lamp({ shape: 'octagon', pattern: 'bamboo', sleeveColor: '#2e3b2a', height: 150 }, { color: '#9dffb0' }) },
];
