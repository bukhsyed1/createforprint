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
  { emo: '🏔️', label: 'Mountain night', desc: 'Ridges, pines and stars · warm glow', make: lamp({ pattern: 'mountains', sleeveColor: '#1f2a44', seed: 3 }, { color: '#ffffff' }) },
  { emo: '🌲', label: 'Pine forest', desc: 'Green forest light', make: lamp({ pattern: 'forest', sleeveColor: '#1b3a2a', seed: 3, height: 160 }, { color: '#7ec850' }) },
  { emo: '🌼', label: 'Wildflowers', desc: 'Daisies, dandelions and tulips', make: lamp({ pattern: 'wildflowers', sleeveColor: '#3b2340', seed: 2 }, { color: '#ffffff' }) },
  { emo: '🟡', label: 'Polka glow', desc: 'Dots with a yellow glow', make: lamp({ pattern: 'circles', sleeveColor: '#000000', scale: 1.1 }, { color: '#f2c230' }) },
  { emo: '🎆', label: 'Fireworks', desc: 'Bursts across a night sky', make: lamp({ pattern: 'fireworks', sleeveColor: '#1f4e79', seed: 5, density: 1.2 }, { color: '#ffe680' }) },
  { emo: '🔌', label: 'Circuit cube', desc: 'Square box with circuit traces', make: lamp({ shape: 'box', pattern: 'circuit', sleeveColor: '#000000', height: 110, width: 100, corner: 6 }, { color: '#00a5a8' }) },
  { emo: '💾', label: 'Datacore cube', desc: '100 mm cube · circuit traces · red glow', make: lamp({ shape: 'box', pattern: 'circuit', sleeveColor: '#000000', height: 97, width: 100, corner: 8, seed: 4 }, { color: '#9d2235' }) },
  { emo: '⬢', label: 'Hex cube', desc: '120 mm cube · honeycomb · mint glow', make: lamp({ shape: 'box', pattern: 'honeycomb', sleeveColor: '#000000', height: 117, width: 120, corner: 8, scale: 0.8 }, { color: '#5fe0b4' }) },
  { emo: '✨', label: 'Night sky cube', desc: 'Stars and a moon on a box', make: lamp({ shape: 'box', pattern: 'stars', sleeveColor: '#2a1f4a', height: 100, width: 100, corner: 8 }, { color: '#9b6dd6' }) },
  { emo: '🌧️', label: 'Rain tower', desc: 'Tall cylinder with falling rain', make: lamp({ pattern: 'rain', sleeveColor: '#000000', seed: 1, height: 190, width: 90 }, { color: '#4fa3e0' }) },
  { emo: '🐝', label: 'Honeycomb hex', desc: 'Hexagon lamp, honeycomb cells', make: lamp({ shape: 'hexagon', pattern: 'honeycomb', sleeveColor: '#000000', height: 140, scale: 1.2 }, { color: '#f2c230' }) },
  { emo: '🌌', label: 'Red aurora', desc: 'Curtains of light', make: lamp({ pattern: 'aurora', sleeveColor: '#000000', height: 170, line: 2 }, { color: '#e8505b' }) },
  { emo: '🌀', label: 'Twisted hexagon', desc: 'A twisted shape with a spiral', make: lamp({ shape: 'hexagon', pattern: 'spiral', sleeveColor: '#1d2330', twist: 60, height: 150, corner: 6 }, { color: '#ffffff' }) },
  { emo: '❄️', label: 'Snowfall', desc: 'Snowflakes and flurries', make: lamp({ pattern: 'snowfall', sleeveColor: '#1f4e79', seed: 5 }, { color: '#cfe3ff' }) },
  { emo: '🏙️', label: 'City skyline', desc: 'Lit windows all around', make: lamp({ shape: 'rect', pattern: 'skyline', sleeveColor: '#1d2330', width: 130, depth: 90, height: 140, corner: 6 }, { color: '#ffe680' }) },
  { emo: '🧸', label: 'Kid\'s name lamp', desc: 'Night sky with a glowing name', make: lamp({ pattern: 'stars', sleeveColor: '#3b2340', density: 0.7 }, { color: '#f49ac1' }, l => { Object.assign(l.text, { on: true, text: 'Jennifer', font: 'pacifico', size: 34, pos: 0.45 }); }) },
  { emo: '💞', label: 'Hearts lamp', desc: 'Scattered hearts · a lovely gift', make: lamp({ pattern: 'motifs', motif: 'heart', sleeveColor: '#c12e2e', density: 1.2 }, { color: '#ffffff' }) },
  { emo: '🌿', label: 'Bamboo', desc: 'Calm bamboo stems', make: lamp({ shape: 'octagon', pattern: 'bamboo', sleeveColor: '#2e3b2a', height: 170 }, { color: '#9dffb0' }) },
];
