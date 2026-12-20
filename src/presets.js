// One-click starting designs. Each one tweaks the default design.
import { defaultState, themeDeco } from './state.js';

const T = (emo, label, desc, fn) => ({ emo, label, desc, make: () => { const s = defaultState(); fn(s); return s; } });

export const TEMPLATES = [
  // ---- halo-lit wall signs: the sign floats on a spacer, an LED strip behind lights the wall round it
  T('🌟', 'Halo-lit name', 'A script name that floats off the wall, glowing round its edge', s => {
    s.letter.shape = 'none'; s.letter.depth = 6; s.letter.backing = 7; s.letter.color = '#2f3640';
    Object.assign(s.names[0], { text: 'Jennifer', font: 'pacifico', size: 110, x: 0, y: 0, rot: 0, bold: 0, raise: 2, color: '#f5f0e6', mount: 'top' });
    s.nameCount = 1; s.deco.features = []; s.deco.counts = {}; s.texture.type = 'none';
    s.led.mode = 'wall'; s.led.standoff = 20; s.led.spacerInset = 6; s.mount.type = 'keyhole'; s.mount.count = 2; s.mount.spacing = 120;
  }),
  T('🌟', 'Halo-lit initial', 'A big letter with a name, glowing on the wall behind', s => {
    s.letter.char = 'M'; s.letter.font = 'titan-one'; s.letter.height = 240; s.letter.depth = 10; s.letter.color = '#f5f0e6';
    Object.assign(s.names[0], { text: 'Maya', font: 'great-vibes', size: 80, rot: -10, bold: 0, color: '#c9a227' });
    s.nameCount = 1; s.deco.features = []; s.deco.counts = {}; s.texture.type = 'none';
    s.led.mode = 'wall'; s.led.standoff = 22; s.mount.type = 'keyhole'; s.mount.count = 2; s.mount.spacing = 90;
  }),
  T('🌟', 'Halo-lit family plaque', 'A round plaque with the family name, lit from behind', s => {
    s.letter.shape = 'circle'; s.letter.height = 220; s.letter.depth = 8; s.letter.color = '#3b3f46'; s.nameCount = 2;
    Object.assign(s.names[0], { text: 'The Parkers', font: 'great-vibes', size: 54, x: 0, y: 12, rot: 0, bold: 0, color: '#f5f0e6' });
    Object.assign(s.names[1], { text: 'EST. 2026', font: 'anton', size: 18, x: 0, y: -40, rot: 0, bold: 0, color: '#c9a227' });
    s.deco.features = []; s.deco.counts = {}; s.texture.type = 'none';
    s.led.mode = 'wall'; s.led.standoff = 20; s.mount.type = 'keyhole'; s.mount.count = 2; s.mount.spacing = 80;
  }),
  T('👶', 'Nursery initial', 'Letter + script name, crown, teddy, stars and clouds', () => {}),
  T('🎈', 'Nursery letter in 3D', 'A soft blue A with puffy clouds, a ribbed hot-air balloon, a faceted star and a teddy', s => {
    s.letter.char = 'A'; s.letter.font = 'titan-one'; s.letter.color = '#8fbbe0';
    Object.assign(s.names[0], { text: 'Oliver', font: 'great-vibes', color: '#ffffff' });
    s.deco = themeDeco('nursery3d'); s.deco.relief = 'puffy'; s.deco.size = 150;
    Object.assign(s.deco.colors, { hotair: { main: '#ffffff', accent: '#e6d3b3' }, star3d: { main: '#ffffff' }, puffcloud: { main: '#ffffff' }, star: { main: '#ffffff' }, moon: { main: '#ffffff' } });
    s.texture.type = 'none';
  }),
  T('🌹', 'Roses and balloons letter', 'A white letter with pink roses, hot-air balloons and cloud clusters, all puffy 3D', s => {
    s.letter.char = 'P'; s.letter.font = 'titan-one'; s.letter.color = '#f7f3ef';
    Object.assign(s.names[0], { text: 'Sophia', font: 'great-vibes', color: '#e48aa6' });
    s.deco = themeDeco('roses'); s.deco.relief = 'puffy'; s.deco.size = 160;
    Object.assign(s.deco.colors, { hotair: { main: '#f4a7b9', accent: '#f4a7b9' }, rose: { main: '#f4a7b9', accent: '#f4a7b9' }, puffcloud: { main: '#f4a7b9' } });
    s.texture.type = 'none';
  }),
  T('🕸️', 'Hero web letter', 'A dark framed letter with a red face crossed by a web, and a white script name', s => {
    s.letter.char = 'A'; s.letter.font = 'anton'; s.letter.color = '#1d1d22'; s.style = 'framed';
    Object.assign(s.styleOpts, { rim: 6, faceThick: 1.6, secondColor: '#d62828' });
    Object.assign(s.names[0], { text: 'Arthur', font: 'pacifico', color: '#ffffff' });
    s.deco = themeDeco('none'); Object.assign(s.texture, { type: 'web', cell: 18, gap: 1.6, height: 1, margin: 0, angle: 0, color: '#1d1d22', invert: true });
  }),
  T('⚡', 'Comic hero letter', 'A navy letter with yellow lightning bolts showing through, and a comic-dot name panel', s => {
    s.letter.char = 'L'; s.letter.font = 'anton'; s.letter.color = '#1f3a6b'; s.style = 'framed';
    Object.assign(s.styleOpts, { rim: 6, faceThick: 1.6, secondColor: '#2b5cad' });
    Object.assign(s.names[0], { text: 'Leo', font: 'titan-one', color: '#e63946', outline: { on: true, width: 2.5, color: '#ffffff', raise: 2 } });
    s.deco = themeDeco('none'); Object.assign(s.texture, { type: 'bolts', cell: 20, gap: 3, height: 1, margin: 2, angle: 0, color: '#f2c230' });
  }),
  T('🎄', 'Christmas', 'Red letter, gold name, tree, gifts and snowflakes', s => {
    s.letter.color = '#c12e2e'; s.names[0].color = '#f2c230'; s.names[0].font = 'lobster'; s.deco = themeDeco('christmas');
    Object.assign(s.deco.colors, { gift1: { main: '#ffffff' }, ornament1: { main: '#2e8b57' }, tree1: { main: '#2e8b57' } });
    s.texture.type = 'none';
  }),
  T('💞', 'Two-name heart', 'Heart shape with two names — weddings & couples', s => {
    s.letter.shape = 'heart'; s.letter.height = 170; s.letter.aspect = 1.12; s.letter.color = '#f49ac1'; s.nameCount = 2;
    Object.assign(s.names[0], { text: 'Anna', font: 'great-vibes', size: 50, x: 0, y: 28, rot: -8, color: '#ffffff', bold: 0 });
    Object.assign(s.names[1], { text: 'James', font: 'great-vibes', size: 50, x: 0, y: -22, rot: -8, color: '#ffffff', bold: 0 });
    s.deco = themeDeco('love'); s.deco.features = []; s.deco.counts = { heart: 5, sparkle: 4 };
    s.style = 'layered'; s.styleOpts.secondColor = '#ffffff';
  }),
  T('👨‍👩‍👧', 'Family (3 names)', 'Rounded plaque with three names', s => {
    s.letter.shape = 'rect'; s.letter.height = 150; s.letter.aspect = 1.6; s.letter.color = '#d4a373'; s.nameCount = 3;
    Object.assign(s.names[0], { text: 'Jennifer', font: 'dancing-script-700', size: 36, x: 0, y: 40, rot: 0, color: '#2e8b57' });
    Object.assign(s.names[1], { text: 'Marci', font: 'dancing-script-700', size: 36, x: 0, y: 0, rot: 0, color: '#2e8b57' });
    Object.assign(s.names[2], { text: 'Olivia', font: 'dancing-script-700', size: 36, x: 0, y: -40, rot: 0, color: '#2e8b57' });
    s.deco = themeDeco('garden'); s.deco.features = []; s.deco.counts = { leaf: 6, flower1: 4 };
    s.deco.colors.flower1 = { main: '#d4a373' };
    s.style = 'framed'; s.styleOpts.secondColor = '#f5f0e6'; s.styleOpts.rim = 6;
  }),
  T('💡', 'LED night light', 'Hollow letter with a white diffuser face', s => {
    s.style = 'led'; s.letter.depth = 30; s.letter.color = '#1f4e79'; s.styleOpts.lidColor = '#ffffff';
    s.names[0].color = '#1f4e79'; s.names[0].raise = 1.5; s.deco = themeDeco('space');
    Object.assign(s.deco.colors, { rocket1: { main: '#ffffff' }, planet1: { main: '#f2c230' } });
  }),
  T('🎁', 'Gift box', 'Letter-shaped box with a decorated lid', s => {
    s.style = 'giftbox'; s.letter.depth = 45; s.letter.color = '#e8505b'; s.styleOpts.lidColor = '#ffffff';
    s.names[0].color = '#e8505b'; s.deco = themeDeco('birthday');
  }),
  T('🐝', 'Honeycomb modern', 'Cut-out honeycomb letter with a bold name', s => {
    s.style = 'pattern'; s.letter.color = '#f2c230'; s.letter.font = 'bowlby-one'; s.styleOpts.through = false; s.styleOpts.secondColor = '#333333';
    s.names[0].font = 'yellowtail'; s.names[0].color = '#333333'; s.names[0].outline.on = true; s.names[0].outline.color = '#ffffff';
    s.deco = themeDeco('none');
  }),
  T('🚀', 'Space explorer', 'Navy letter with rocket, planet and stars', s => {
    s.letter.char = 'L'; s.letter.color = '#1f4e79'; s.names[0].text = 'Leo'; s.names[0].font = 'luckiest-guy'; s.names[0].rot = 0;
    s.names[0].color = '#f2c230'; s.names[0].outline.on = true; s.names[0].outline.color = '#ffffff'; s.deco = themeDeco('space');
    Object.assign(s.deco.colors, { rocket1: { main: '#ffffff' }, planet1: { main: '#f2c230' } });
    s.style = 'bubble';
  }),
  T('🐾', 'Pet sign', 'Paw prints, bone and a pet name', s => {
    s.letter.shape = 'circle'; s.letter.height = 150; s.letter.color = '#7ec850'; s.names[0].text = 'Buddy';
    s.names[0].font = 'chewy'; s.names[0].color = '#333333'; s.names[0].rot = 0; s.deco = themeDeco('pets');
    s.mount.type = 'holes'; s.mount.count = 2;
  }),
  T('✍️', 'Name only', 'Just a name with an outline backing — no letter', s => {
    s.letter.shape = 'none'; s.letter.depth = 4; s.letter.backing = 4; s.letter.color = '#ffffff';
    s.names[0].mount = 'top'; s.names[0].size = 70; s.names[0].rot = 0; s.names[0].color = '#e8505b'; s.names[0].raise = 3;
    s.deco = themeDeco('none');
  }),
  T('🖼️', 'Shadow box', 'Open letter box with the name inside', s => {
    s.style = 'shadowbox'; s.letter.depth = 22; s.letter.font = 'titan-one'; s.letter.color = '#ffffff';
    s.styleOpts.secondColor = '#6fa8dc'; s.names[0].color = '#e8505b'; s.names[0].raise = -4; s.deco = themeDeco('rainbow');
    s.deco.counts = { cloud: 3, sparkle: 4 };
  }),
  T('🏠', 'Big wall initial', '45 cm letter split into puzzle pieces + keyholes', s => {
    s.letter.height = 450; s.letter.depth = 20; s.names[0].size = 140; s.joints.type = 'puzzle'; s.mount.type = 'keyhole';
    s.deco.size = 100;
  }),
  T('🪧', 'Desk stand', 'Standing sign with a stand and date', s => {
    s.letter.height = 140; s.names[0].size = 45; s.base.on = true; s.base.text = 'Born 12 · 03 · 2026'; s.base.textColor = '#6fa8dc';
  }),
  // popular sellers: desk nameplates, kids' door signs, wedding "est." signs, light-up name boxes
  T('🗂️', 'Desk nameplate', 'Office name bar on a stand', s => {
    s.letter.shape = 'rect'; s.letter.height = 55; s.letter.aspect = 3.6; s.letter.depth = 6; s.letter.round = 3; s.letter.color = '#1d2330';
    Object.assign(s.names[0], { text: 'Sarah Miller', font: 'fredoka-700', size: 24, x: 0, y: 0, rot: 0, color: '#ffffff', raise: 1.5 });
    s.deco = themeDeco('none'); s.base.on = true; s.base.color = '#1d2330'; s.base.depth = 45;
  }),
  T('🚪', 'Kids door sign', 'Cloud sign with stars and hanging holes', s => {
    s.letter.shape = 'cloud'; s.letter.height = 150; s.letter.aspect = 1.6; s.letter.depth = 6; s.letter.color = '#6fa8dc';
    Object.assign(s.names[0], { text: 'Jennifer', font: 'luckiest-guy', size: 60, x: 0, y: -5, rot: 0, color: '#ffffff', raise: 3 });
    s.names[0].outline.on = true; s.names[0].outline.color = '#1f4e79';
    s.deco = themeDeco('none'); s.deco.counts = { star: 4 }; s.deco.colors.star = { main: '#f2c230' };
    s.mount.type = 'holes'; s.mount.count = 2;
  }),
  T('💍', 'Wedding "est." sign', 'Two names joined by "&" and a year', s => {
    s.letter.shape = 'rect'; s.letter.height = 130; s.letter.aspect = 2; s.letter.depth = 6; s.letter.round = 6; s.letter.color = '#f5f0e6';
    s.nameCount = 2; s.style = 'layered'; s.styleOpts.secondColor = '#000000'; s.styleOpts.outlineW = 4;
    Object.assign(s.names[0], { text: 'Anna & James', font: 'great-vibes', size: 46, x: 0, y: 14, rot: 0, color: '#000000', bold: 0 });
    Object.assign(s.names[1], { text: 'EST. 2026', font: 'fredoka-700', size: 16, x: 0, y: -34, rot: 0, color: '#000000' });
    s.deco = themeDeco('none'); s.deco.counts = { heart: 2 }; s.deco.colors.heart = { main: '#000000' };
  }),
  T('🔆', 'Light-up name box', 'Hollow box with a glowing name face', s => {
    s.style = 'led'; s.letter.shape = 'rect'; s.letter.height = 100; s.letter.aspect = 2.4; s.letter.depth = 32; s.letter.round = 6;
    s.letter.color = '#000000'; s.styleOpts.lidColor = '#ffffff';
    Object.assign(s.names[0], { text: 'Mia', font: 'pacifico', size: 55, x: 0, y: 0, rot: -6, color: '#000000', raise: 1.2 });
    s.deco = themeDeco('none'); s.deco.counts = { star: 3 }; s.deco.colors.star = { main: '#000000' };
  }),
];
