// Font catalog. Every font ships locally (from @fontsource), so the app works offline.
const urls = import.meta.glob('/node_modules/@fontsource/*/files/*-latin-{400,700}-normal.woff', {
  query: '?url', import: 'default', eager: true,
});

function url(pkg, weight = 400) {
  const key = `/node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff`;
  return urls[key];
}

// kind: script = cursive/handwriting (good for names), bold = chunky display (good for letters)
export const FONTS = [
  { id: 'fredoka-700', label: 'Fredoka Bold', pkg: 'fredoka', weight: 700, kind: 'bold' },
  { id: 'lilita-one', label: 'Lilita One', pkg: 'lilita-one', kind: 'bold' },
  { id: 'titan-one', label: 'Titan One', pkg: 'titan-one', kind: 'bold' },
  { id: 'luckiest-guy', label: 'Luckiest Guy', pkg: 'luckiest-guy', kind: 'bold' },
  { id: 'bowlby-one', label: 'Bowlby One', pkg: 'bowlby-one', kind: 'bold' },
  { id: 'baloo-2-700', label: 'Baloo Bold', pkg: 'baloo-2', weight: 700, kind: 'bold' },
  { id: 'poppins-700', label: 'Poppins Bold', pkg: 'poppins', weight: 700, kind: 'bold' },
  { id: 'anton', label: 'Anton (tall)', pkg: 'anton', kind: 'bold' },
  { id: 'bungee', label: 'Bungee', pkg: 'bungee', kind: 'bold' },
  { id: 'rubik-mono-one', label: 'Rubik Mono', pkg: 'rubik-mono-one', kind: 'bold' },
  { id: 'chewy', label: 'Chewy', pkg: 'chewy', kind: 'bold' },
  { id: 'abril-fatface', label: 'Abril Fatface (serif)', pkg: 'abril-fatface', kind: 'bold' },
  { id: 'playfair-display-700', label: 'Playfair Bold (serif)', pkg: 'playfair-display', weight: 700, kind: 'bold' },
  { id: 'cinzel-700', label: 'Cinzel (classic)', pkg: 'cinzel', weight: 700, kind: 'bold' },
  { id: 'mountains-of-christmas-700', label: 'Mountains of Christmas', pkg: 'mountains-of-christmas', weight: 700, kind: 'bold' },
  { id: 'pacifico', label: 'Pacifico', pkg: 'pacifico', kind: 'script' },
  { id: 'lobster', label: 'Lobster', pkg: 'lobster', kind: 'script' },
  { id: 'dancing-script-700', label: 'Dancing Script', pkg: 'dancing-script', weight: 700, kind: 'script' },
  { id: 'great-vibes', label: 'Great Vibes', pkg: 'great-vibes', kind: 'script' },
  { id: 'satisfy', label: 'Satisfy', pkg: 'satisfy', kind: 'script' },
  { id: 'kaushan-script', label: 'Kaushan Script', pkg: 'kaushan-script', kind: 'script' },
  { id: 'yellowtail', label: 'Yellowtail', pkg: 'yellowtail', kind: 'script' },
  { id: 'cookie', label: 'Cookie', pkg: 'cookie', kind: 'script' },
  { id: 'allura', label: 'Allura (fine)', pkg: 'allura', kind: 'script' },
  { id: 'sacramento', label: 'Sacramento (fine)', pkg: 'sacramento', kind: 'script' },
].map(f => ({ ...f, url: url(f.pkg, f.weight || 400) }));

export const fontById = id => FONTS.find(f => f.id === id);

// Register each font with the page so font pickers can show a live preview.
export function registerPreviewFonts() {
  for (const f of FONTS) {
    if (!f.url) continue;
    const face = new FontFace(`pv-${f.id}`, `url(${f.url})`);
    face.load().then(ff => document.fonts.add(ff)).catch(() => {});
  }
}
