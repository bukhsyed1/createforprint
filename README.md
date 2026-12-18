<p align="center"><img src="public/logo-light.png" alt="CreateForPrint" width="420"></p>

# CreateForPrint

**Live at https://createforprint.com**

A point-and-click designer, with a dark frosted-glass look, for multi-color 3D-printed letter & name signs, made for Bambu Lab printers (default: A2L, 330 × 320 mm, AMS Lite).

Source: https://github.com/bukhsyed1/createforprint · Licence: AGPL-3.0 (see LICENSE)

## Start it

Needs [Node.js](https://nodejs.org) (LTS). Double-click **`Start CreateForPrint.bat`**. Your browser opens at http://localhost:5178. Keep the black window open while you use it.

## What you can do (all with the mouse)

| Tab | Options |
|---|---|
| **Style** | 9 build styles: Solid, Layered (outline backing), Two-tone, Puffy, Pattern cut-out, Outline, Shadow box, LED light box, Gift box · 9 background shapes (letter, heart, circle, rounded rectangle, star, cloud, hexagon, shield, name-only) · decoration themes · 1–3 names |
| **Letter** | Any 1–4 characters, 15 bold fonts (or upload your own .ttf/.otf/.woff), height up to 90 cm, width stretch, thickness, boldness, round corners, tilt, plus options for the chosen style |
| **Names** | Up to 3 names, each with its own font (10 script fonts plus all the others), color, size, position, rotation, arc, spacing, boldness, height, "through" or "on top" mounting, and an optional colored outline |
| **Decor** | 12 themes, 24 motifs (crown, teddy, moon, clouds, stars, hearts, Christmas tree, snowflakes, rocket, planets, flowers, butterflies, paws, balloons…). Set counts and colors, place bigger "featured" motifs at an anchor, shuffle the layout, click a motif to edit it, drag it in 3D, add/duplicate/delete |
| **Texture** | Raised surface patterns: honeycomb, circles, diamonds, squares, stripes, knurl, waves, stars, hearts, triangles |
| **Light** | Halo wall glow (a wall spacer printed as its own piece holds the sign off the wall; a USB LED strip wraps round it and lights the wall round the sign's edge, and the keyholes move to the spacer), LED-strip groove with a cable channel, puck-light pocket, or the full LED light-box style with a separate diffuser face |
| **Mount** | Keyhole slots, hanging holes, or magnet pockets |
| **Stand** | Separate slotted stand with optional embossed text (e.g. a date) |
| **Joints** | Automatically splits signs bigger than the bed into pieces with straight, dovetail or puzzle joints |
| **Printer** | Bambu Lab, Prusa, Creality, Elegoo, Anycubic, QIDI, Sovol, Flashforge and Voron printers or a custom bed (width, depth, height), a color limit (AMS slots), fit-to-bed, export |

**How it prints (Style tab):**
* **Fit-together pieces** (default): every colour is its own piece on its own plate, so no AMS is needed. The letter prints face down for a smooth front and has pockets; the names and decorations press into them. Pocket depth, fit clearance and face-down are adjustable.
* **One multi-colour print**: everything prints at once with the AMS changing colours.

In the **Two-tone** style the inner face is its own piece set flush into the rim, and it gets a colour that contrasts with the names.

In the **Shadow box** style the names are never cut: the letter's holes are filled, and the box grows around any name that does not fit inside.

The filament list in the corner of the 3D view shows every color with its AMS slot number (or its plate, for fit-together pieces). Click a color to change it everywhere, or merge two colors into one.

## Name gifts (product button, top bar)

Twelve more products, each with its own tabs and templates. All print in one colour by default; a second colour for the name or a decoration is optional. Each product's Colours tab has **How it prints**: *Without AMS* (other colours print as flat glue-on pieces on their own plates, or, where colours change only with height, the Bambu 3MF pauses the printer for a filament swap) or *With AMS* (one multi-colour print). The desk organizer also has lipstick holes, palette slots and stepped lipstick tiers for makeup.

| Product | What it is |
| --- | --- |
| **Desk organizer** | Big name letters standing in front of a box with compartments, with an optional taller back row. Top edge: straight, scalloped, wavy, arched or stepped; walls smooth, ribbed or grooved; an optional sticker-style outline behind the letters. Compartments can be equal, wide in the middle, a note-pad well or two rows; the top can slope down to the front; the back row can be a box or a cluster of round or hexagon pen cups; optional fuzzy skin. Bambu Studio adds a few small snap-off supports under overhanging letter tips. |
| **Letter shelf** | Hollow wall letters with shelves for toy cars, figures, treasures or books. One letter per plate, capped to fit the printer, with keyholes for hanging. Shelves, cubbies or staggered shelves, a rounded front edge, and a raised pattern on the back (dots, stripes, checks, stars, hearts, flowers, paws). |
| **Pen or plant pot** | Round, hex or square cup with a raised or engraved name. Pen pots get dividers; plant pots get a drain hole and an optional saucer. Octagon shape too, and surfaces: ribbed, fluted, scalloped, spiral, wavy, diamonds, quilted, rings, lattice, knit, stones, honeycomb, bamboo, swirl, ripples or scales, plus a rim and foot. Silhouettes: straight, soft edges, barrel, round bowl, tulip or cauldron. Optional two-colour base band, a face (smile, happy, sleepy, wink, cat) and fuzzy skin. |
| **Bookends** | A pair shaped as letters, or arch, rainbow, cloud, mountain, wave, steps, scalloped, tag or house panels with a raised or engraved name. |
| **Keychains** | Type a list of names to print a whole set on one plate, with outline, bubble, cloud, layered, big-initial, tag, framed tag, round badge, heart or text-only backing. |
| **Fridge magnets** | A name (with an optional second line), a monogram, an icon with words, or your own logo (PNG, JPG or SVG, traced in the browser), cut out round the design or on a circle, rounded square, oval, hexagon, heart or luggage tag, with a raised line, double line or dotted edge. Round disc magnets hide inside (the Bambu 3MF pauses the printer just before the layer that covers them), sit in a pocket on the back, or the back stays flat for magnet tape. Prints as fit-together pieces (each colour presses into a pocket), swap by layer, or with an AMS. Copies share plates. |
| **Pet tags** | The same designs, shapes and print options as the magnets (plus bone and arch shapes), with a ring hole on a tab or inside the shape, and a phone number or address cut mirrored into the back. |
| **Plant labels** | A list of plants, one label each, on one or two pointed stakes; an optional note line such as a sowing date. |
| **Gift tags** | A list of names with a shared greeting, on a tag with a ribbon hole. |
| **House & shop numbers** | A number or name over a street, business name or opening hours, or your logo; countersunk screw holes, keyhole slots in the back, a yard stake, magnets or a flat back. |
| **Layered plaque** | Words in a heart, circle, rounded square, oval, hexagon or arch, built up in 2–6 stacked colour layers like a papercut shadow box: the frame and words rise through every layer, scattered motifs (up to four kinds, including 28 cut-lace ones such as flowers, butterflies, a moon and star or a snowflake, optionally tucked behind the frame, each rising through its own number of layers) step down. One spool with a swap per layer, or an AMS. Flat back, ribbon hole, keyhole slots, magnets or a separate leaning stand. |
| **Rain cloud planter** | A plant pot (every shape, texture and name option of the pot designer) in a base tray, under a cloud-shaped water box on a flat stand. Water poured into the cloud drips through small holes onto the plant: scattered, even, in a ring, a heart or a letter. Five cloud shapes (classic, puffy, long, round, or with a sun peeking out). Lightning bolt, wavy, S-curve or straight stand. Or a frame round the pot: two posts and a round, pointed, square or spiral top, or a padlock (the frame is the shackle, the rain box the lock body with a press-in keyhole). The posts stand in the base tray or in sockets built into the sides of the pot. Between the posts, with a rain dish (round, scalloped, flower, hexagon, square, heart, or a cloud in any of the five cloud shapes) or a lamp shade for a battery puck light (or both, to swap) hung between the posts. Every piece prints without supports, each in its own colour. |
| **Birth sign** | A big first letter (any of A–Z) with the baby's name across the bottom in an outline, a teddy, bunny, elephant, lamb, fox or a dolphin leaping from a wave, and cards for the date (a calendar page), the time (an alarm clock with its hands set), the length (a ruler) and the weight (footprints), in inches and pounds or cm and grams, plus the head size on a measuring tape. A sea theme swaps in a flag, a lifebuoy clock, an anchor and a lighthouse. Name arc, turn and capitals, letter tilt, your choice of little motifs and a big motif, and sliders to move every piece. Fit-together pieces, one spool with swaps by height, or an AMS. Also as a night light: a thin face with an optional honeycomb, dot or star glow pattern, on a hollow tray for LED lights with a cable hole, an open back or a removable cover. |
| **Cake topper & party set** | A cake topper (a small line over a main line, on 1–3 prongs) plus matching place cards from a guest list and table numbers, all in one font, backing (follows the letters, bubble, rounded tag or arch) and colour. Everything prints flat with no supports; lines and decorations that don't touch are joined by bars. Cards and numbers have a tongue that slides into a printed stand. |

All item templates and test variants slice in Bambu Studio without errors.
## LED lamps (🏮 LED lamp, top bar)

A table lamp for an LED puck light (made for the Bambu Lab LED Lamp Kit 001, round puck about 59 × 8 mm). It has four parts that slide together without glue or tools:

1. A **base** that holds the puck and leads the cable out underneath or out the side.
2. A **sleeve** with the cut-out pattern.
3. An inner **glow diffuser** tube.
4. A **top**. By default the pattern carries on across the top as part of the sleeve, and the sleeve prints upside down. Separate closed, holed and open-ring caps are also available.

Each print plate uses **one filament**, so no AMS is needed. Every part prints flat on the bed with no supports.

| Tab | Options |
|---|---|
| **Shape** | Cylinder, oval, square box, rectangle, hexagon, octagon, triangle, flower · width, depth, height, corner rounding · narrower/wider top · twist · wall thickness |
| **Pattern** | 25 seamless patterns: mountain ridge, pine forest, wildflowers, fireworks, circuit traces, rain, night sky, constellations, aurora, city skyline, bamboo, vines, snowfall, bubbles, organic cells, waves, spiral, halftone fade, honeycomb, diamonds, triangles, polka dots, hearts, any motif, or plain. 🎲 new variation · amount · size · line thickness · upside down · solid top/bottom edges |
| **Text** | A name cut into the sleeve (any font), size, height, position around the lamp, spacing, boldness |
| **Colors** | Sleeve, glow, base and top colors · the preview room (desk at night, bedside, shelf, daylight, studio), light color and brightness |
| **LED & base** | Puck size, base height, base flare, felt-pad pockets, cable exit, cable slot size, fit clearance |
| **Top** | Closed, with holes (dots, honeycomb, stars, hearts…), open ring or none |

The sleeve is made printable automatically:

* Wall strips too thin to print open up.
* Loose bits, like the centre of an "O", get thin bridges.
* Every lamp prints without supports. Any spot that would start in mid-air (including tiny downward points such as heart notches) or hang out flat on one side gets a thin post down to solid wall, checked layer by layer like a slicer, so Bambu Studio shows no "floating regions" notice. The hidden maker's mark is always on.
* The 3MF carries each part's own print settings: the glow diffuser prints as one thin wall with no infill, for an even glow. It is modelled as a real shell: open at the bottom (a flat rim that stands on the base) and closed only on top.
* The lamp always stands level on its flat base. If a tall, narrow, triangular or top-heavy lamp could tip over, the base widens into a stand automatically (a note says by how much).

All 18 pattern lamp templates and 17 sign templates slice in Bambu Studio without errors.

## Export

* **3MF for Bambu Studio**: one object per piece with every colored part already assigned to its filament slot, filament colors filled in, the printer profile set, pieces arranged on plates, and space kept free for the purge tower.
* **3MF (other slicers)**: one colored object per part.
* **STL zip**: one STL per colored part.

Undo/redo, templates, Save/Open of designs (`.createforprint.json`; older `.signstudio.json` files still open) and PNG pictures are in the top bar. Your last design is restored automatically.

## Put it on the web

CreateForPrint is a static website: everything (3D engine, fonts, export) runs in the visitor's browser, so there is no server, database or account to run. Hosting is free on any static host.

1. Double-click **`Build for hosting.bat`** (or run `npm run build`). It creates the **`dist`** folder (about 2.5 MB).
2. Upload the *contents* of `dist` to a static host, for example:
   * **Netlify Drop** (easiest): open https://app.netlify.com/drop and drag the `dist` folder onto the page.
   * **Cloudflare Pages**: Create project → Direct upload → choose the `dist` folder.
   * **GitHub Pages**: push `dist` to a repository's `gh-pages` branch (it works from a sub-folder such as `/createforprint/`).
   * Your own web space: copy the files into any folder.
3. Later changes: build again and upload again.

**Hostinger (automatic):** every push to `main` makes GitHub build the site and put the finished files on the `hostinger` branch (`.github/workflows/build-website.yml`). In hPanel → Websites → Manage → **Advanced → Git**, add repository `https://github.com/bukhsyed1/createforprint.git`, branch `hostinger`, an empty folder (e.g. `createforprint`), then turn on **Auto deployment** and paste its webhook URL into GitHub (repo Settings → Webhooks). The included `.htaccess` sets the right file types and caching, forces https and sends `www.createforprint.com` to `createforprint.com`.

The site needs https (all hosts above provide it). Designs are saved in each visitor's own browser. The only outside request is the Inter font from Google Fonts; without it the page uses the system font.

To check the built site locally: `npm run preview` and open http://localhost:4178.

**Licences:** the bundled fonts are under the SIL Open Font License; three.js, opentype.js and fflate are MIT; manifold-3d is Apache-2.0. The printer/filament profiles in `src/profiles` are generated from Bambu Studio's presets, which are AGPL-3.0, so if you publish the site, also publish this source code (for example in the same GitHub repository). CreateForPrint is not affiliated with or endorsed by Bambu Lab.

## Developer notes

* Pages: `index.html` is the home page (product cards and "Continue where you left off"; `src/home.js`, `src/home.css`, no 3D engine). Each product has its own designer page: `name-sign/`, `lamp/`, `desk-organizer/`, `letter-shelf/`, `pot/`, `bookends/`, `keychains/`. These HTML files are made by `npm run pages` (`scripts/pages.mjs`) from `scripts/home.html` and `scripts/studio.html`, using the titles in `src/pages.js`; `npm run build` runs it first. Edit the templates, not the generated files.
* Each designer page saves its own design in the browser (`signstudio.design.v1.<product>`), plus a small picture for the home page; the printer is shared (`signstudio.fit.v1`). Designs from before the product pages (`signstudio.design.v1`) still open on any page until it is changed.
* Card pictures: `public/products/<product>.webp` (640 × 480, transparent), captured from a template in the app.

* `src/geom/lamp.js` + `src/geom/lamppatterns.js`: the lamp engine and its patterns. `src/lamppresets.js`: lamp templates.
* `src/geom/build.js`: geometry engine (Manifold CSG in a Web Worker). `src/main.js`: the GUI. `src/export.js`: 3MF/STL.
* Brand: `public/favicon.svg` is the logo mark. `design/brand.html` lays out the wide logo, the social share image and the app icons; `powershell -File design\render-brand.ps1` renders them into `public/`.
* `node tools/make-profiles.mjs` regenerates `src/profiles/*.json` from the installed Bambu Studio's system presets (run it after a Bambu Studio update).
