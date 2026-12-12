// Character lamp shades: each figure is a front-view outline (x right, y up, millimetres, standing on y = 0)
// plus the cut-outs the light shines through. With an AMS the front can also be painted in colour zones.
// All figures are original drawings of generic characters.
//
// draw(g) gets small 2D helpers (see shapes() below) and returns
//   { body: CS, cuts: CS, zones: [{ key, cs }] }   zones are painted in order, later ones on top.

export const CHARACTERS = {
  santa: {
    label: 'Santa', color: '#c8102e',
    zones: { face: { label: 'Face', color: '#f1c4a4' }, fur: { label: 'Beard & fur', color: '#ffffff' } },
    draw: g => {
      const hat = g.poly([[-36, 112], [36, 112], [24, 136], [40, 152], [34, 160], [10, 150], [-16, 140]]);
      const brim = g.cap(-40, 110, 40, 110, 16), pom = g.circle(37, 160, 10);
      const beard = g.U(g.ellipse(0, 66, 40, 36), g.poly([[-38, 64], [38, 64], [0, 18]]));
      const face = g.ellipse(0, 88, 29, 22), skin = g.ellipse(0, 93, 25, 14);
      const body = g.U(g.ellipse(0, 26, 58, 34), beard, face, hat, brim, pom);
      const curls = [[-24, 58], [-12, 50], [12, 50], [24, 58], [-6, 38], [6, 38], [0, 26], [-26, 70], [26, 70]].map(([x, y]) => g.circle(x, y, 2.6));
      const cuts = g.U(
        g.ellipse(-11, 92, 3.2, 4.4), g.ellipse(11, 92, 3.2, 4.4),          // eyes
        g.cap(-3, 77, -17, 81, 5), g.cap(3, 77, 17, 81, 5),                  // moustache
        g.ellipse(0, 68, 5, 3),                                              // mouth
        ...curls,
        ...[-30, -20, -10, 0, 10, 20, 30].map(x => g.circle(x, 110, 2.6)),  // dots on the hat band
        g.star(6, 128, 8, 3.6, 5),
        g.circle(0, 10, 3.2), g.circle(-30, 20, 3.2), g.circle(30, 20, 3.2));
      return { body, cuts, zones: [{ key: 'fur', cs: g.U(beard, brim, pom) }, { key: 'face', cs: skin }] };
    },
  },
  bunny: {
    label: 'Bunny', color: '#d8c7b4',
    zones: { belly: { label: 'Belly & cheeks', color: '#ffffff' }, ears: { label: 'Nose', color: '#f4a6b8' } },
    draw: g => {
      const belly = g.ellipse(0, 46, 29, 31), cheeks = g.U(g.ellipse(-15, 103, 15, 11), g.ellipse(15, 103, 15, 11));
      const body = g.U(g.ellipse(-26, 10, 24, 10), g.ellipse(26, 10, 24, 10), g.ellipse(0, 52, 46, 48), g.circle(0, 112, 31), cheeks,
        g.cap(-12, 132, -24, 182, 22), g.cap(12, 132, 27, 178, 22), g.ellipse(-36, 64, 11, 20), g.ellipse(36, 64, 11, 20));
      const nose = g.ellipse(0, 108, 6, 4.4);
      const cuts = g.U(
        g.ellipse(-12, 119, 3.4, 4.6), g.ellipse(12, 119, 3.4, 4.6),
        g.cap(0, 102, -5, 97, 2.2), g.cap(0, 102, 5, 97, 2.2),
        g.cap(-12, 104, -32, 109, 1.8), g.cap(-12, 100, -33, 99, 1.8), g.cap(12, 104, 32, 109, 1.8), g.cap(12, 100, 33, 99, 1.8),
        g.cap(-13, 142, -22, 172, 8), g.cap(13, 142, 25, 168, 8),
        g.heart(0, 48, 13));
      return { body, cuts, zones: [{ key: 'belly', cs: g.U(belly, cheeks) }, { key: 'ears', cs: nose }] };
    },
  },
  jester: {
    label: 'Jester', color: '#5b2a86',
    zones: { face: { label: 'Face & ruff', color: '#ffffff' }, hat: { label: 'Hat (one side)', color: '#1f9d55' }, bells: { label: 'Bells', color: '#f2c230' } },
    draw: g => {
      const ruff = g.star(0, 0, 46, 33, 12).scale([1, 0.42]).translate([0, 62]);
      const face = g.circle(0, 92, 29);
      const hatL = g.poly([[-30, 112], [-4, 118], [-30, 134], [-54, 146], [-44, 128]]);
      const hatM = g.poly([[-12, 116], [12, 116], [6, 146], [0, 156], [-6, 146]]);
      const band = g.cap(-30, 112, 30, 112, 12);
      const hatR = hatL.mirror([1, 0]);
      const bells = g.U(g.circle(-55, 145, 8), g.circle(55, 145, 8), g.circle(0, 158, 8));
      const body = g.U(g.ellipse(0, 26, 52, 32), ruff, face, hatL, hatM, hatR, band, bells);
      const diamond = (x, y, w, h) => g.poly([[x, y - h], [x + w, y], [x, y + h], [x - w, y]]);
      const cuts = g.U(
        diamond(-11, 98, 4.5, 7), diamond(11, 98, 4.5, 7),
        g.arc(0, 94, 16, 205, 335, 3.4), g.circle(-19, 86, 3.2), g.circle(19, 86, 3.2),
        diamond(-26, 28, 6, 9), diamond(0, 22, 6, 9), diamond(26, 28, 6, 9),
        ...[-34, -17, 0, 17, 34].map(x => g.circle(x, 62, 2.4)),
        g.circle(-55, 143, 2.2), g.circle(55, 143, 2.2), g.circle(0, 156, 2.2));
      return { body, cuts, zones: [{ key: 'face', cs: g.U(face, ruff) }, { key: 'hat', cs: g.U(hatL, g.D(band, g.rect(0, 90, 40, 140))) }, { key: 'bells', cs: bells }] };
    },
  },
  snowman: {
    label: 'Snowman', color: '#f4f6f8',
    zones: { hat: { label: 'Hat', color: '#22252b' }, scarf: { label: 'Scarf', color: '#c8102e' }, nose: { label: 'Nose', color: '#f28c28' } },
    draw: g => {
      const hat = g.U(g.cap(-26, 170, 26, 170, 6), g.rect(-16, 170, 16, 196, 3));
      const scarf = g.U(g.cap(-25, 128, 25, 128, 10), g.cap(14, 128, 22, 100, 10));
      const nose = g.poly([[-1, 148], [-1, 141], [16, 144]]);
      const body = g.U(g.circle(0, 42, 44), g.circle(0, 100, 31), g.circle(0, 148, 23), hat, scarf, nose,
        g.cap(-26, 106, -64, 130, 7), g.cap(-56, 125, -60, 142, 5), g.cap(26, 106, 64, 128, 7), g.cap(56, 123, 64, 140, 5));
      const cuts = g.U(
        g.circle(-8, 154, 3), g.circle(8, 154, 3),
        ...[-10, -5, 0, 5, 10].map(x => g.circle(x, 137 + Math.abs(x) * 0.25, 1.6)),
        g.circle(0, 108, 4), g.circle(0, 92, 4), g.circle(0, 58, 5), g.circle(0, 40, 5), g.circle(0, 22, 5),
        g.cap(-20, 124, -20, 132, 2), g.cap(-10, 124, -10, 132, 2), g.cap(0, 124, 0, 132, 2), g.cap(10, 124, 10, 132, 2),
        g.rect(-15, 176, 15, 179, 0));
      return { body, cuts, zones: [{ key: 'hat', cs: hat }, { key: 'scarf', cs: scarf }, { key: 'nose', cs: nose }] };
    },
  },
  bear: {
    label: 'Teddy bear', color: '#8a5a3c',
    zones: { muzzle: { label: 'Muzzle & belly', color: '#e2c29a' } },
    draw: g => {
      const muzzle = g.ellipse(0, 112, 15, 12), belly = g.ellipse(0, 48, 28, 30);
      const body = g.U(g.circle(-28, 148, 14), g.circle(28, 148, 14), g.circle(0, 122, 34), g.ellipse(0, 52, 48, 46),
        g.ellipse(-42, 62, 13, 25, -18), g.ellipse(42, 62, 13, 25, 18), g.ellipse(-26, 12, 21, 12), g.ellipse(26, 12, 21, 12));
      const cuts = g.U(
        g.circle(-12, 128, 3.6), g.circle(12, 128, 3.6),
        g.ellipse(0, 115, 6, 4.2), g.cap(0, 110, -5, 104, 2.2), g.cap(0, 110, 5, 104, 2.2),
        g.circle(-28, 149, 6), g.circle(28, 149, 6),
        g.heart(0, 46, 13), g.circle(-26, 10, 4), g.circle(26, 10, 4));
      return { body, cuts, zones: [{ key: 'muzzle', cs: g.U(muzzle, belly) }] };
    },
  },
  cat: {
    label: 'Cat', color: '#3a3f47',
    zones: { chest: { label: 'Chest', color: '#ffffff' }, nose: { label: 'Nose', color: '#f4a6b8' } },
    draw: g => {
      const chest = g.ellipse(0, 66, 17, 26), nose = g.poly([[-4, 114], [4, 114], [0, 109]]);
      const earL = g.poly([[-30, 124], [-8, 140], [-30, 166]]), earR = earL.mirror([1, 0]);
      const body = g.U(g.ellipse(0, 50, 40, 48), g.ellipse(0, 14, 48, 14), g.ellipse(0, 118, 33, 28), earL, earR,
        g.cap(38, 16, 62, 40, 11), g.cap(62, 40, 60, 78, 11), g.cap(60, 78, 50, 92, 11));
      const lens = (x, y) => g.I(g.circle(x, y - 6, 9), g.circle(x, y + 6, 9));
      const cuts = g.U(
        lens(-12, 122), lens(12, 122),
        g.cap(0, 108, -4, 103, 2), g.cap(0, 108, 4, 103, 2),
        g.cap(-10, 112, -34, 116, 1.8), g.cap(-10, 108, -34, 106, 1.8), g.cap(10, 112, 34, 116, 1.8), g.cap(10, 108, 34, 106, 1.8),
        g.poly([[-25, 134], [-13, 141], [-26, 156]]), g.poly([[25, 134], [13, 141], [26, 156]]),
        g.circle(-14, 8, 3), g.circle(14, 8, 3));
      return { body, cuts, zones: [{ key: 'chest', cs: chest }, { key: 'nose', cs: nose }] };
    },
  },
  owl: {
    label: 'Owl', color: '#7a5233',
    zones: { face: { label: 'Face & belly', color: '#f1e2c4' }, beak: { label: 'Beak & feet', color: '#f2a31b' } },
    draw: g => {
      const face = g.U(g.ellipse(-19, 118, 20, 19), g.ellipse(19, 118, 20, 19)), belly = g.ellipse(0, 60, 30, 36);
      const beak = g.poly([[-6, 108], [6, 108], [0, 94]]), feet = g.U(g.ellipse(-14, 8, 12, 7), g.ellipse(14, 8, 12, 7));
      const tuftL = g.poly([[-44, 130], [-18, 146], [-46, 168]]);
      const body = g.U(g.ellipse(0, 84, 48, 72), tuftL, tuftL.mirror([1, 0]), g.ellipse(-46, 74, 13, 38, 8), g.ellipse(46, 74, 13, 38, -8), feet, face);
      const vee = (x, y) => g.U(g.cap(x - 6, y + 4, x, y, 2.2), g.cap(x, y, x + 6, y + 4, 2.2));
      const cuts = g.U(g.circle(-19, 119, 10), g.circle(19, 119, 10),
        ...[[-12, 74], [12, 74], [0, 64], [-14, 54], [14, 54], [0, 44], [-8, 34], [8, 34]].map(([x, y]) => vee(x, y)));
      return { body, cuts, zones: [{ key: 'face', cs: g.U(face, belly) }, { key: 'beak', cs: g.U(beak, feet) }] };
    },
  },
  ghost: {
    label: 'Ghost', color: '#f4f4f4', zones: {},
    draw: g => {
      const body = g.U(g.circle(0, 122, 44), g.rect(-44, 24, 44, 122, 0), ...[-33, -11, 11, 33].map(x => g.circle(x, 24, 11.5)),
        g.ellipse(-48, 88, 10, 18, 20), g.ellipse(48, 88, 10, 18, -20));
      const cuts = g.U(g.ellipse(-15, 130, 7, 11), g.ellipse(15, 130, 7, 11), g.ellipse(0, 100, 9, 13), g.circle(-26, 112, 3), g.circle(26, 112, 3));
      return { body, cuts, zones: [] };
    },
  },
  pumpkin: {
    label: 'Pumpkin', color: '#ef7d1a',
    zones: { stem: { label: 'Stem & leaf', color: '#3f7d2c' } },
    draw: g => {
      const stem = g.U(g.cap(0, 108, 6, 130, 10), g.ellipse(18, 122, 12, 6, 25));
      const body = g.U(g.ellipse(0, 60, 34, 54), g.ellipse(-26, 58, 32, 50), g.ellipse(26, 58, 32, 50), g.ellipse(-46, 56, 22, 44), g.ellipse(46, 56, 22, 44), stem);
      const cuts = g.U(
        g.poly([[-32, 76], [-10, 76], [-21, 94]]), g.poly([[32, 76], [10, 76], [21, 94]]),
        g.poly([[-6, 60], [6, 60], [0, 70]]),
        g.poly([[-36, 48], [-27, 43], [-20, 49], [-12, 40], [-6, 46], [0, 38], [6, 46], [12, 40], [20, 49], [27, 43], [36, 48], [24, 30], [0, 24], [-24, 30]]));
      return { body, cuts, zones: [{ key: 'stem', cs: stem }] };
    },
  },
  tree: {
    label: 'Christmas tree', color: '#1f7a3a',
    zones: { star: { label: 'Star', color: '#f2c230' }, trunk: { label: 'Trunk', color: '#7a4a2a' } },
    draw: g => {
      const star = g.star(0, 156, 16, 7, 5), trunk = g.rect(-11, 0, 11, 22, 2);
      const body = g.U(trunk, g.poly([[-58, 18], [58, 18], [0, 82]]).offset(3, 'Round'), g.poly([[-47, 56], [47, 56], [0, 116]]).offset(3, 'Round'),
        g.poly([[-36, 92], [36, 92], [0, 146]]).offset(3, 'Round'), star);
      const cuts = g.U(
        ...[[-30, 30], [0, 36], [30, 30], [-16, 50], [16, 50], [-24, 70], [24, 70], [0, 80], [-14, 100], [14, 100], [0, 120]].map(([x, y]) => g.circle(x, y, 4)),
        g.cap(-40, 24, 40, 44, 2.4), g.cap(-30, 64, 30, 82, 2.4), g.cap(-22, 98, 22, 112, 2.4),
        g.star(0, 156, 7, 3, 5));
      return { body, cuts, zones: [{ key: 'trunk', cs: trunk }, { key: 'star', cs: star }] };
    },
  },

  gingerbread: {
    label: 'Gingerbread house', style: 'house', color: '#a0612f',
    zones: { roof: { label: 'Roof (snow)', color: '#f4f6f8' }, icing: { label: 'Icing', color: '#ffffff' }, candyA: { label: 'Candies & canes', color: '#d6263a' },
      candyB: { label: 'Candies, wreath & shutters', color: '#2f9e44' }, pop: { label: 'Lollipops', color: '#f49ac1' }, snow: { label: 'Base (snow)', color: '#f4f6f8' } },
    draw: g => { // only for the card icon: the front of the house
      const roof = g.poly([[-58, 50], [0, 108], [58, 50], [58, 56], [0, 114], [-58, 56]]);
      const body = g.U(g.poly([[-50, 0], [50, 0], [50, 56], [0, 106], [-50, 56]]), roof, g.rect(14, 70, 28, 112, 0));
      const cuts = g.U(g.rect(-38, 26, -22, 46, 3), g.rect(22, 26, 38, 46, 3), g.U(g.rect(-8, 0, 8, 24, 0), g.circle(0, 24, 8)), g.circle(0, 74, 8));
      return { body, cuts, zones: [], icon: [{ key: 'roof', cs: roof }] };
    },
  },

  gnome: {
    label: 'Gnome', style: 'cone', cone: 'gnome', color: '#5b6f8f',
    zones: { hat: { label: 'Hat & berries', color: '#c8102e' }, beard: { label: 'Beard', color: '#ffffff' }, nose: { label: 'Nose & hands', color: '#f1c4a4' },
      shoes: { label: 'Shoes', color: '#6b4226' }, belt: { label: 'Belt', color: '#3a2a20' }, holly: { label: 'Holly', color: '#2f9e44' } },
    draw: g => {
      const hat = g.poly([[-40, 78], [40, 78], [0, 180]]), body = g.U(g.poly([[-44, 0], [44, 0], [38, 80], [-38, 80]]), hat);
      const beard = g.U(g.ellipse(0, 52, 26, 30), g.poly([[-24, 60], [24, 60], [0, 22]]));
      return { body, cuts: g.U(g.U(g.rect(-11, 0, 11, 26, 0), g.circle(0, 26, 11)), g.star(-14, 120, 6, 2.6, 5), g.star(14, 140, 6, 2.6, 5), g.star(0, 104, 5, 2.2, 5)), icon: [{ key: 'hat', cs: hat }, { key: 'beard', cs: beard }, { key: 'nose', cs: g.circle(0, 76, 8) }] };
    },
  },
  santaCone: {
    label: 'Santa cone', style: 'cone', cone: 'santaCone', color: '#c8102e',
    zones: { hat: { label: 'Hat & berries', color: '#c8102e' }, beard: { label: 'Beard & fur', color: '#ffffff' }, nose: { label: 'Nose', color: '#f1c4a4' },
      belt: { label: 'Belt, mittens & boots', color: '#22252b' }, holly: { label: 'Holly', color: '#2f9e44' } },
    draw: g => {
      const hat = g.U(g.poly([[-38, 128], [38, 128], [0, 180]]), g.circle(0, 180, 9)), fur = g.cap(-40, 126, 40, 126, 12);
      const body = g.U(g.poly([[-44, 0], [44, 0], [38, 126], [-38, 126]]), hat, fur);
      const beard = g.U(g.ellipse(0, 70, 30, 38), g.poly([[-28, 76], [28, 76], [0, 24]]));
      return { body, cuts: g.U(g.U(g.rect(-11, 0, 11, 24, 0), g.circle(0, 24, 11)), g.circle(-8, 116, 2.6), g.circle(8, 116, 2.6)), icon: [{ key: 'hat', cs: hat }, { key: 'beard', cs: g.U(beard, fur) }, { key: 'nose', cs: g.circle(0, 110, 6) }] };
    },
  },
  snowmanCone: {
    label: 'Snowman cone', style: 'cone', cone: 'snowmanCone', color: '#f4f6f8',
    zones: { hat: { label: 'Hat', color: '#22252b' }, scarf: { label: 'Scarf, band & berries', color: '#c8102e' }, nose: { label: 'Carrot', color: '#f28c28' },
      coal: { label: 'Coal smile', color: '#22252b' }, arms: { label: 'Stick arms', color: '#7a4a2a' }, holly: { label: 'Holly', color: '#2f9e44' } },
    draw: g => {
      const hat = g.U(g.rect(-30, 142, 30, 150, 2), g.rect(-18, 148, 18, 182, 2));
      const body = g.U(g.ellipse(0, 40, 46, 42), g.circle(0, 110, 28), hat);
      const scarf = g.cap(-28, 86, 28, 86, 10);
      return { body, cuts: g.U(g.circle(-9, 118, 3), g.circle(9, 118, 3), g.circle(0, 56, 3.5), g.circle(0, 38, 3.5), g.circle(0, 20, 3.5)), icon: [{ key: 'hat', cs: hat }, { key: 'scarf', cs: scarf }, { key: 'nose', cs: g.poly([[-2, 112], [-2, 106], [16, 108]]) }] };
    },
  },

  santaRound: {
    label: 'Round Santa', style: 'round', round: 'santaRound', color: '#f4f1ea',
    zones: { hat: { label: 'Hat', color: '#c8102e' }, beard: { label: 'Beard', color: '#ffffff' }, fur: { label: 'Fur trim', color: '#ffffff' }, face: { label: 'Face', color: '#f1c4a4' }, belt: { label: 'Belt, mittens & boots', color: '#22252b' },
      buckle: { label: 'Buckle', color: '#e0b04a' }, cheeks: { label: 'Cheeks & berries', color: '#e8707a' }, holly: { label: 'Holly', color: '#2f9e44' } },
    draw: g => {
      const hat = g.poly([[-28, 134], [28, 134], [12, 174]]), beard = g.ellipse(0, 90, 30, 36), face = g.circle(0, 114, 26);
      const body = g.U(g.ellipse(0, 50, 48, 50), g.rect(-45, 0, 45, 18, 0), face, beard, hat, g.circle(12, 174, 9), g.cap(-31, 136, 31, 136, 10));
      return { body, cuts: g.U(g.circle(-10, 120, 2.6), g.circle(10, 120, 2.6)), icon: [{ key: 'hat', cs: hat }, { key: 'face', cs: face }, { key: 'beard', cs: beard }, { key: 'belt', cs: g.rect(-48, 48, 48, 58, 0) }] };
    },
  },
  snowmanRound: {
    label: 'Round snowman', style: 'round', round: 'snowmanRound', color: '#f4f6f8',
    zones: { hat: { label: 'Hat', color: '#22252b' }, scarf: { label: 'Scarf & hat band', color: '#c8102e' }, nose: { label: 'Carrot', color: '#f28c28' },
      coal: { label: 'Coal smile & buttons', color: '#22252b' }, arms: { label: 'Stick arms', color: '#7a4a2a' }, holly: { label: 'Holly', color: '#2f9e44' } },
    draw: g => {
      const hat = g.U(g.rect(-30, 148, 30, 154, 2), g.rect(-18, 150, 18, 178, 2)), scarf = g.cap(-26, 110, 26, 110, 9);
      const body = g.U(g.ellipse(0, 40, 48, 42), g.circle(0, 90, 34), g.circle(0, 128, 24), hat);
      return { body, cuts: g.U(g.circle(-8, 134, 2.6), g.circle(8, 134, 2.6), g.circle(0, 98, 3), g.circle(0, 84, 3)), icon: [{ key: 'hat', cs: hat }, { key: 'scarf', cs: scarf }, { key: 'nose', cs: g.poly([[-2, 129], [-2, 123], [16, 124]]) }] };
    },
  },
  bearRound: {
    label: 'Round teddy', style: 'round', round: 'bearRound', color: '#b07a4f',
    zones: { muzzle: { label: 'Muzzle, tummy & paws', color: '#ecd3b0' }, nose: { label: 'Nose & mouth', color: '#3a2a20' }, bow: { label: 'Bow tie', color: '#c8102e' } },
    draw: g => {
      const body = g.U(g.ellipse(0, 46, 46, 48), g.rect(-42, 0, 42, 14, 0), g.circle(0, 118, 36), g.circle(-27, 146, 13), g.circle(27, 146, 13));
      return { body, cuts: g.U(g.circle(-12, 126, 2.8), g.circle(12, 126, 2.8)), icon: [{ key: 'muzzle', cs: g.U(g.ellipse(0, 50, 26, 30), g.ellipse(0, 110, 14, 11)) }, { key: 'nose', cs: g.ellipse(0, 115, 5, 3.6) }] };
    },
  },

  santaLayered: {
    label: 'Cartoon Santa', style: 'layered', color: '#22252b', outline: '#22252b',
    zones: { red: { label: 'Coat & hat', color: '#d6263a' }, skin: { label: 'Face', color: '#f1c4a4' }, white: { label: 'Beard & fur', color: '#ffffff' },
      green: { label: 'Gift & holly', color: '#2f9e44' }, gold: { label: 'Buckle & ribbon', color: '#e0b04a' }, pink: { label: 'Nose & cheeks', color: '#f08f8f' } },
    draw: g => {
      const belt = g.rect(-44, 46, 44, 56, 0);
      const coat = g.U(g.ellipse(0, 62, 42, 46), g.cap(-30, 88, -58, 116, 22), g.cap(30, 84, 46, 64, 22), g.rect(-36, 20, 36, 60, 6));
      const hat = g.poly([[-27, 140], [27, 140], [16, 160], [-8, 172], [-34, 166], [-22, 152]]);
      const gift = g.rect(38, 34, 74, 70, 2.5);
      const mitten = g.U(g.ellipse(-67, 126, 9, 11.5, 45), g.ellipse(-58, 132, 3.6, 6, -25));
      const holly = g.U(g.ellipse(17, 146, 6.5, 3, 25), g.ellipse(25, 143, 6.5, 3, -20));
      const berries = g.U(g.circle(21, 150, 2.6), g.circle(26, 151, 2.6), g.circle(24, 147.5, 2.4));
      const face = g.circle(0, 122, 22);
      const beard = g.U(g.ellipse(0, 104, 29, 22), g.poly([[-28, 106], [28, 106], [0, 70]]), ...[-20, -10, 0, 10, 20].map(x => g.circle(x * 0.9, 84 + Math.abs(x) * 0.75, 6.5)));
      const moustache = g.U(g.ellipse(-11, 110, 11, 5.2, 12), g.ellipse(11, 110, 11, 5.2, -12));
      const white = g.U(beard, moustache, g.cap(-38, 22, 38, 22, 12), g.rect(-6, 22, 6, 46, 0), g.rect(-6, 56, 6, 96, 0), g.cap(-32, 140, 32, 140, 12), g.circle(-36, 166, 9),
        g.cap(-49, 124, -64, 108, 8), g.cap(-11, 132, -4, 134, 3.6), g.cap(4, 134, 11, 132, 3.6), g.ellipse(-20, 9, 2.6, 4.5), g.ellipse(14, 9, 2.6, 4.5)).subtract(berries);
      const ribbon = g.U(g.rect(53, 34, 59, 70, 0), g.rect(38, 49, 74, 55, 0), g.ellipse(48, 75, 7, 4.5, 20), g.ellipse(64, 75, 7, 4.5, -20), g.circle(56, 72, 3));
      const gold = g.U(g.rect(-11, 44, 11, 58, 1.5).subtract(g.rect(-6, 48, 6, 54, 0)), ribbon);
      const pink = g.U(g.circle(0, 116.5, 4.6), g.circle(-13, 115, 4), g.circle(13, 115, 4));
      const eyes = g.U(g.ellipse(-8, 125.5, 2.8, 3.8), g.ellipse(8, 125.5, 2.8, 3.8));
      const boots = g.U(g.rect(-30, 0, -4, 20, 4), g.rect(4, 0, 30, 20, 4));
      // ink: beard curls, mouth, coat folds, hat fold, the gift's edge
      const lines = g.U(g.arc(0, 103.5, 5, 215, 325, 1.4),
        ...[[-15, 93], [13, 92], [0, 85], [-22, 102], [21, 101], [-6, 77], [7, 78]].map(([x, y]) => g.arc(x, y, 4.2, 200, 340, 1.4)),
        g.cap(-25, 28, -21, 40, 1.4), g.cap(25, 28, 21, 40, 1.4), g.cap(-36, 76, -30, 66, 1.4), g.cap(-46, 104, -38, 96, 1.4),
        g.arc(-2, 150, 16, 120, 175, 1.4), gift.offset(0.7).subtract(gift.offset(-0.7)));
      const all = g.U(coat, hat, gift, face, white, gold, boots, mitten, belt.intersect(coat.offset(2)), holly, berries);
      return { body: all.offset(2.6, 'Round'), lines, zones: [{ key: 'red', cs: g.U(coat.subtract(belt), hat, berries), h: 1 }, { key: 'skin', cs: face.subtract(eyes), h: 2 }, { key: 'white', cs: white, h: 3 },
        { key: 'green', cs: g.U(gift, holly).subtract(berries), h: 4 }, { key: 'gold', cs: gold, h: 5 }, { key: 'pink', cs: pink, h: 6 }] };
    },
  },
  gingerLayered: {
    label: 'Cartoon gingerbread', style: 'layered', color: '#22252b', outline: '#3a2414',
    zones: { brown: { label: 'Gingerbread', color: '#a0612f' }, white: { label: 'Icing', color: '#ffffff' }, red: { label: 'Buttons & bow', color: '#d6263a' },
      green: { label: 'Gumdrops', color: '#2f9e44' }, pink: { label: 'Cheeks', color: '#f49ac1' } },
    draw: g => {
      const brown = g.U(g.circle(0, 140, 30), g.rect(-26, 50, 26, 118, 14), g.cap(-20, 104, -60, 118, 24), g.cap(20, 104, 60, 118, 24), g.cap(-14, 60, -26, 8, 26), g.cap(14, 60, 26, 8, 26));
      const wavy = (pts, w = 2.6) => g.U(...pts.slice(1).map((p, i) => g.cap(pts[i][0], pts[i][1], p[0], p[1], w)));
      const wave = (x0, y0, x1, y1, n = 3, amp = 2.2) => { const pts = []; for (let k = 0; k <= 8 * n; k++) { const f = k / (8 * n); pts.push([x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + amp * Math.sin(f * n * 2 * Math.PI)]); } return wavy(pts); };
      const zig = (x0, x1, y, n, amp) => wavy(Array.from({ length: 2 * n + 1 }, (_, k) => [x0 + (x1 - x0) * k / (2 * n), y + (k % 2 ? amp : -amp)]));
      const eyes = g.U(g.ellipse(-10, 146, 4, 4.8), g.ellipse(10, 146, 4, 4.8));
      const hair = g.U(...Array.from({ length: 9 }, (_, k) => { const a = (35 + k * 13.75) * Math.PI / 180; return g.circle(Math.cos(a) * 24, 140 + Math.sin(a) * 24, 2.2); }));
      const white = g.U(wave(-62, 118, -48, 114), wave(48, 114, 62, 118), wave(-31, 12, -20, 16), wave(20, 16, 31, 12), g.arc(0, 137, 12, 205, 335, 3), hair,
        g.cap(-15, 154, -6, 155.5, 2.6), g.cap(6, 155.5, 15, 154, 2.6), zig(-24, 24, 54, 6, 2.2),
        g.cap(-56, 126, -50, 108, 2.4), g.cap(56, 126, 50, 108, 2.4), g.cap(-27, 34, -15, 30, 2.4), g.cap(15, 30, 27, 34, 2.4));
      const btn = [98, 82, 66].map(y => g.circle(0, y, 5.2));
      const red = g.U(btn[0], btn[2], g.poly([[0, 116], [-15, 124], [-15, 108]]), g.poly([[0, 116], [15, 124], [15, 108]]), g.circle(0, 116, 4.2));
      const green = btn[1];
      const shine = g.U(...btn.map((c, i) => g.circle(-1.8, [98, 82, 66][i] + 1.8, 1.6)));
      const pink = g.U(g.circle(-18, 135, 4.6), g.circle(18, 135, 4.6));
      const lines = g.U(g.cap(-9, 116, -4, 118, 1.3), g.cap(9, 116, 4, 118, 1.3));
      return { body: g.U(brown, white).offset(2.6, 'Round'), lines, zones: [{ key: 'brown', cs: brown.subtract(eyes), h: 1 }, { key: 'pink', cs: pink, h: 2 }, { key: 'white', cs: white.add(shine), h: 3 },
        { key: 'red', cs: red.subtract(shine), h: 4 }, { key: 'green', cs: green.subtract(shine), h: 5 }] };
    },
  },
  snowLayered: {
    label: 'Cartoon snowman', style: 'layered', color: '#22252b', outline: '#22252b',
    zones: { white: { label: 'Snow', color: '#ffffff' }, red: { label: 'Scarf, band & mittens', color: '#d6263a' }, brown: { label: 'Arms', color: '#7a4a2a' },
      orange: { label: 'Carrot', color: '#f28c28' }, green: { label: 'Holly', color: '#2f9e44' } },
    draw: g => {
      const hat = g.U(g.rect(-30, 146, 30, 154, 2), g.rect(-19, 150, 19, 184, 3));
      const snow = g.U(g.circle(0, 42, 42), g.circle(0, 100, 30), g.circle(0, 138, 22));
      const coal = g.U(g.circle(-8, 142, 3.2), g.circle(8, 142, 3.2), g.circle(0, 104, 4), g.circle(0, 90, 4), g.circle(0, 54, 4.5), g.circle(0, 36, 4.5),
        ...[-10, -5, 0, 5, 10].map(x => g.circle(x, 127.5 + Math.abs(x) * 0.32, 1.9)));
      const arms = g.U(g.cap(-26, 104, -58, 125, 6), g.cap(-48, 118, -52, 134, 4.5), g.cap(-40, 113, -44, 104, 4), g.cap(26, 104, 58, 124, 6), g.cap(50, 119, 56, 134, 4.5), g.cap(40, 112, 46, 104, 4));
      const mittens = g.U(g.ellipse(-62, 128, 7, 8.5, 30), g.ellipse(-56, 133, 2.8, 4.5, -10), g.ellipse(62, 127, 7, 8.5, -30), g.ellipse(56, 132, 2.8, 4.5, 10));
      const tail = g.cap(12, 118, 20, 92, 11), fringe = g.U(...[15, 19, 23].map(x => g.cap(x, 88, x + 0.5, 82, 2.6)));
      const scarf = g.U(g.cap(-24, 118, 24, 118, 11), tail, fringe);
      const stripes = g.U(g.cap(-14, 112, -12, 124, 2.4), g.cap(-2, 112, 0, 124, 2.4), g.rect(10, 104, 26, 106.5, 0), g.rect(10, 97, 26, 99.5, 0));
      const band = g.rect(-19, 155, 19, 161, 0);
      const holly = g.U(g.ellipse(-12, 161.5, 5.6, 2.6, 25), g.ellipse(-4, 162.5, 5.6, 2.6, -25));
      const berries = g.U(g.circle(-8, 167, 2.3), g.circle(-3.5, 168, 2.3));
      const carrot = g.poly([[-1, 138], [-1, 131], [24, 133]]);
      const lines = g.U(g.arc(0, 100, 30, 215, 325, 1.4), g.arc(0, 138, 22, 225, 315, 1.4), g.cap(7, 131.5, 7, 137, 1.1), g.cap(13, 132, 13, 136, 1.1));
      return { body: g.U(snow, hat, arms, scarf, mittens, berries).offset(2.6, 'Round'), lines,
        zones: [{ key: 'white', cs: snow.subtract(coal), h: 1 }, { key: 'brown', cs: arms, h: 2 }, { key: 'red', cs: g.U(scarf.subtract(stripes), mittens, band, berries), h: 3 },
          { key: 'orange', cs: carrot, h: 4 }, { key: 'green', cs: holly, h: 5 }] };
    },
  },
};

// 2D drawing helpers over a manifold CrossSection class.
export function shapes(CS) {
  const circle = (x, y, r) => CS.circle(r, Math.max(24, Math.round(r * 4))).translate([x, y]);
  const ellipse = (x, y, rx, ry, rot = 0) => CS.circle(1, 96).scale([rx, ry]).rotate(rot).translate([x, y]);
  const poly = pts => CS.nonZero([pts]);
  const U = (...l) => CS.union(l.filter(Boolean));
  const I = (a, b) => a.intersect(b);
  const D = (a, b) => a.subtract(b);
  const cap = (x1, y1, x2, y2, w) => CS.hull([circle(x1, y1, w / 2), circle(x2, y2, w / 2)]);
  const rect = (x0, y0, x1, y1, r = 0) => r > 0 ? CS.square([x1 - x0 - 2 * r, y1 - y0 - 2 * r]).translate([x0 + r, y0 + r]).offset(r, 'Round', 2, 32) : CS.square([x1 - x0, y1 - y0]).translate([x0, y0]);
  const star = (x, y, R, r, n) => poly(Array.from({ length: 2 * n }, (_, k) => { const a = Math.PI / 2 + k * Math.PI / n, q = k % 2 ? r : R; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
  const heart = (x, y, s) => U(circle(x - s * 0.5, y + s * 0.25, s * 0.55), circle(x + s * 0.5, y + s * 0.25, s * 0.55),
    poly([[x - s * 1.02, y + s * 0.1], [x + s * 1.02, y + s * 0.1], [x, y - s * 1.05]]));
  const arc = (x, y, r, a0, a1, w) => { // a thick arc between two angles (degrees), with round ends
    const n = 40, out = [], inn = [];
    for (let k = 0; k <= n; k++) { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; out.push([x + Math.cos(a) * (r + w / 2), y + Math.sin(a) * (r + w / 2)]); inn.push([x + Math.cos(a) * (r - w / 2), y + Math.sin(a) * (r - w / 2)]); }
    const end = a => circle(x + Math.cos(a * Math.PI / 180) * r, y + Math.sin(a * Math.PI / 180) * r, w / 2);
    return U(poly([...out, ...inn.reverse()]), end(a0), end(a1));
  };
  return { circle, ellipse, poly, U, I, D, cap, rect, star, heart, arc };
}
