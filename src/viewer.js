// three.js viewport: assembled 3D preview, print-plate view, explode, and drag-to-move decorations.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// print frame (X right, Y back, Z up) -> three frame (Y up)
const P2T = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

const fmt = mm => `${mm.toFixed(mm < 20 ? 1 : 0)} mm · ${(mm / 25.4).toFixed(mm < 254 ? 2 : 1)}"`;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Viewer {
  constructor(el, { onSelectMotif, onMoveMotif }) {
    this.el = el;
    this.onSelectMotif = onSelectMotif;
    this.onMoveMotif = onMoveMotif;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setClearColor(0x000000, 0); // see-through: the page's coloured glow shows behind the model
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = null;
    this.camera = new THREE.PerspectiveCamera(35, 1, 1, 20000);
    this.camera.position.set(0, 380, 380);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;

    this.hemi = new THREE.HemisphereLight('#ffffff', '#9aa4b5', 1.6); this.scene.add(this.hemi);
    const key = new THREE.DirectionalLight('#ffffff', 1.9); key.position.set(-200, 400, 300); this.scene.add(key);
    const rim = new THREE.DirectionalLight('#ffffff', 0.7); rim.position.set(300, 150, -250); this.scene.add(rim);
    this.dirLights = [[key, 1.9], [rim, 0.7]];
    this.lampScene = { mode: 'desk', light: '#ffd9a0', power: 1, on: true };

    this.root = new THREE.Group(); this.scene.add(this.root);
    this.envGroup = new THREE.Group(); this.scene.add(this.envGroup);
    this.mode = 'assembled';
    this.explode = 0;
    this.result = null;
    this.bed = { w: 330, d: 320 };
    this.selected = -1;
    this.firstFit = true;

    this.ray = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.drag = null;
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', e => this._down(e));
    dom.addEventListener('pointermove', e => this._move(e));
    window.addEventListener('pointerup', e => this._up(e));

    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    this.measureOn = false;
    this.mLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.mLayer.setAttribute('class', 'measure-layer');
    el.appendChild(this.mLayer);
    this.mCard = document.createElement('div');
    this.mCard.className = 'measure-card hidden';
    el.appendChild(this.mCard);
    const loop = () => { requestAnimationFrame(loop); this.controls.update(); this.renderer.render(this.scene, this.camera); this._drawMeasure(); };
    loop();
  }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // the plate grid is shaped to the window, so lay it out and frame it again
    if (this.mode === 'plates' && this.result) { clearTimeout(this._rt); this._rt = setTimeout(() => { this.firstFit = true; this.rebuild(); }, 120); }
  }

  setResult(result, bed) {
    const standing = result.pieces.some(p => p.asm && p.asm.base);
    if (standing !== this.standing) { this.standing = standing; this.firstFit = true; }
    if (this.mode === 'plates' && (result?.plates !== this.result?.plates || bed.w !== this.bed?.w)) this.firstFit = true; // plate grid changed
    this.result = result;
    this.bed = bed;
    this.rebuild();
  }
  setMode(mode) { this.mode = mode; this.firstFit = true; this.rebuild(); }
  setLampScene(sc) {
    const same = JSON.stringify(sc) === JSON.stringify(this.lampScene);
    this.lampScene = { ...sc };
    if (!same && this.result?.lamp) this.rebuild(false);
  }
  get lit() { return !!(this.result?.lamp && this.mode !== 'plates' && this.lampScene.mode !== 'studio'); }
  setExplode(v) { this.explode = v; this.rebuild(false); }
  setSelected(i) { this.selected = i; this._highlight(); }

  _material(color) {
    return new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.55, metalness: 0.02, flatShading: true });
  }

  // assembly matrix of a piece in print frame
  _asmMatrix(pc) {
    const m = new THREE.Matrix4();
    const res = this.result;
    const base = res.pieces.find(p => p.asm && p.asm.base);
    const ex = this.explode;
    if (pc.asm && pc.asm.lamp) { // lamp pieces lift apart
      const v = pc.asm.lamp;
      return m.makeTranslation(v[0] * ex / 30, v[1] * ex / 30, v[2] * ex / 30);
    }
    if (pc.asm && pc.asm.base) { // stand
      m.makeTranslation(0, 0, -ex * 0.6);
      return m;
    }
    const local = new THREE.Matrix4();
    if (pc.asm && pc.asm.lift !== undefined) local.makeTranslation(0, 0, pc.asm.lift + ex * 1.6 * (pc.asm.up || 1));
    if (pc.splitDir) local.premultiply(new THREE.Matrix4().makeTranslation(pc.splitDir[0] * ex * 0.5, pc.splitDir[1] * ex * 0.5, 0));
    if (base) {
      const a = base.asm;
      const up = new THREE.Matrix4().set( // (x,y,z) -> (x, -z, y)
        1, 0, 0, 0,
        0, 0, -1, 0,
        0, 1, 0, 0,
        0, 0, 0, 1);
      const t = new THREE.Matrix4().makeTranslation(-a.signCx, a.slotY + a.T / 2, -a.signMinY + a.h - a.slotDepth);
      return t.multiply(up).multiply(local);
    }
    return local;
  }

  rebuild(refit = true) {
    for (const c of [...this.root.children]) { this.root.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    for (const c of [...this.envGroup.children]) { this.envGroup.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    const res = this.result;
    if (!res) return;
    this.meshes = [];
    const plates = this.mode === 'plates';
    const depth = res.depth || 10;
    for (const pc of res.pieces) {
      const g = new THREE.Group();
      g.matrixAutoUpdate = false;
      const M = plates
        ? new THREE.Matrix4().makeTranslation(this._platePos(pc.plate)[0] - this.bed.w / 2, -this._platePos(pc.plate)[1] - this.bed.d / 2, 0).multiply(new THREE.Matrix4().fromArray(pc.print))
        : this._asmMatrix(pc);
      g.matrix.copy(P2T).multiply(M);
      g.userData.piece = pc;
      for (const part of pc.parts) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(part.positions, 3));
        geo.setIndex(new THREE.BufferAttribute(part.indices, 1));
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, part.glow && !plates ? this._glowMaterial(part.color) : this._material(part.color));
        if (this.lit) { mesh.castShadow = !part.glow; mesh.receiveShadow = true; }
        if (!plates && this.explode) mesh.position.z = part.layer * this.explode * Math.max(0.4, depth / 25);
        mesh.userData = { part, piece: pc };
        g.add(mesh);
        this.meshes.push(mesh);
      }
      this.root.add(g);
    }
    this.root.updateMatrixWorld(true);
    this._env(res);
    this._highlight();
    if (refit && this.firstFit) { this.fit(); this.firstFit = false; }
    this._buildMeasure();
  }

  // ---- measurements: dimension lines round the model and a card listing every piece's size ----
  setMeasure(on) { this.measureOn = on; this._buildMeasure(); if (this.mode !== 'plates') this.fit(); } // step back so the lines fit
  _buildMeasure() {
    this.mDims = [];
    const show = this.measureOn && this.mode !== 'plates' && this.meshes?.length;
    this.mCard.classList.toggle('hidden', !show);
    if (!show) { this.mLayer.innerHTML = ''; return; }
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const box = new THREE.Box3(), pieces = new Map();
    for (const m of this.meshes) {
      box.expandByObject(m);
      const pc = m.userData.piece; if (!pieces.has(pc)) pieces.set(pc, new THREE.Box3());
      pieces.get(pc).expandByObject(m);
    }
    const { min: a, max: b } = box, s = box.getSize(V()), off = Math.max(8, Math.max(s.x, s.y, s.z) * 0.09);
    // a dimension: from p to q, drawn shifted by 'push' away from the model, with extension lines back to it
    const dim = (p, q, push, text, cls = '') => this.mDims.push({ p, q, push, text, cls });
    dim(V(a.x, a.y, b.z), V(b.x, a.y, b.z), V(0, 0, off), fmt(s.x), 'w');
    dim(V(b.x, a.y, a.z), V(b.x, a.y, b.z), V(off, 0, 0), fmt(s.z), 'd');
    dim(V(a.x, a.y, b.z), V(a.x, b.y, b.z), V(-off, 0, 0), fmt(s.y), 'h');
    // height of each stacked piece (a lamp's base and shade, a sign and its stand…) up the other side
    let cuts = [];
    for (const pb of pieces.values()) cuts.push(pb.min.y, pb.max.y);
    cuts.sort((x, y) => x - y);
    cuts = cuts.filter((c, i) => i === 0 || c - cuts[i - 1] > Math.max(1.5, s.y * 0.04));
    if (cuts.length > 2) for (let i = 0; i < cuts.length - 1; i++) dim(V(b.x, cuts[i], b.z), V(b.x, cuts[i + 1], b.z), V(off, 0, 0), fmt(cuts[i + 1] - cuts[i]), 'h part');
    // the card: overall size, then every piece (pieces with the same name and size counted once)
    const rows = new Map();
    for (const [pc, pb] of pieces) {
      const ps = pb.getSize(V()), name = pc.label || 'Piece', key = name + '|' + [ps.x, ps.z, ps.y].map(x => x.toFixed(0)).join('x');
      const row = rows.get(key) || { name, ps, n: 0 }; row.n++; rows.set(key, row);
    }
    const tri = q => `${q.x.toFixed(0)} × ${q.z.toFixed(0)} × ${q.y.toFixed(0)} mm`;
    const inch = q => `${(q.x / 25.4).toFixed(1)} × ${(q.z / 25.4).toFixed(1)} × ${(q.y / 25.4).toFixed(1)} in`;
    const list = [...rows.values()];
    this.mCard.innerHTML = `<h4>Measurements</h4><div class="mrow total"><span>Overall<small>width × depth × height</small></span><b>${tri(s)}<small>${inch(s)}</small></b></div>`
      + (list.length > 1 ? list.slice(0, 10).map(r => `<div class="mrow"><span>${esc(r.name)}${r.n > 1 ? ' ×' + r.n : ''}</span><b>${tri(r.ps)}</b></div>`).join('') + (list.length > 10 ? `<div class="mrow more">+${list.length - 10} more pieces</div>` : '') : '');
  }
  _drawMeasure() {
    if (!this.mDims?.length) return;
    const W = this.el.clientWidth, H = this.el.clientHeight, cam = this.camera;
    const scr = p => { const q = p.clone().project(cam); return q.z > 1 ? null : [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
    let out = '';
    for (const d of this.mDims) {
      const p0 = scr(d.p), q0 = scr(d.q), p1 = scr(d.p.clone().add(d.push)), q1 = scr(d.q.clone().add(d.push));
      if (!p0 || !q0 || !p1 || !q1) continue;
      const len = Math.hypot(q1[0] - p1[0], q1[1] - p1[1]);
      if (len < 14) continue; // seen end-on: nothing to show
      const ux = (q1[0] - p1[0]) / len, uy = (q1[1] - p1[1]) / len, A = Math.min(9, len / 3), w = A * 0.45;
      const arrow = (x, y, sx) => `M${x},${y}L${x + sx * (ux * A - uy * w)},${y + sx * (uy * A + ux * w)}L${x + sx * (ux * A + uy * w)},${y + sx * (uy * A - ux * w)}Z`;
      // extension lines run from the model a little past the dimension line
      const ext = (m, n) => { const ex = n[0] - m[0], ey = n[1] - m[1], el = Math.hypot(ex, ey) || 1; return `M${m[0] + ex / el * 3},${m[1] + ey / el * 3}L${n[0] + ex / el * 5},${n[1] + ey / el * 5}`; };
      out += `<g class="dim ${d.cls}"><path class="ext" d="${ext(p0, p1)}${ext(q0, q1)}"/><path class="line" d="M${p1[0]},${p1[1]}L${q1[0]},${q1[1]}"/><path class="arr" d="${arrow(...p1, 1)}${arrow(...q1, -1)}"/>`;
      const mx = (p1[0] + q1[0]) / 2, my = (p1[1] + q1[1]) / 2, tw = d.text.length * 7.2 + 16;
      out += `<rect x="${mx - tw / 2}" y="${my - 11}" width="${tw}" height="22" rx="11"/><text x="${mx}" y="${my + 4.5}">${d.text}</text></g>`;
    }
    this.mLayer.innerHTML = out;
  }

  _glowMaterial(color) {
    const sc = this.lampScene, on = sc.on && !!this.result?.lamp;
    const light = new THREE.Color(sc.light).multiply(new THREE.Color(color));
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(color), roughness: 0.9, metalness: 0, flatShading: false,
      emissive: on ? light : new THREE.Color('#000'), emissiveIntensity: on ? 1.6 * sc.power : 0,
    });
  }

  // Lamp scenes: a table and a wall in a dark room, lit by the lamp itself.
  _lampEnv(res) {
    const sc = this.lampScene, L = res.lamp;
    const night = sc.mode !== 'day';
    const P = {
      desk: { bg: '#0b0d12', table: '#7a5538', wall: '#3a404c', amb: 0.45 },
      bedside: { bg: '#0f0c0b', table: '#cdbfae', wall: '#6a5348', amb: 0.4 },
      shelf: { bg: '#07080b', table: '#4a3426', wall: '#2c303a', amb: 0.35 },
      day: { bg: '#dfe4ea', table: '#b08a64', wall: '#ece7df', amb: 1.2 },
    }[sc.mode] || {};
    this.scene.background = new THREE.Color(P.bg);
    this.hemi.intensity = P.amb;
    for (const [l, i] of this.dirLights) l.intensity = night ? i * 0.12 : i * 0.8;
    const span = Math.max(L.width, L.depth);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(span * 9, span * 6), new THREE.MeshStandardMaterial({ color: P.table, roughness: 0.75 }));
    table.rotation.x = -Math.PI / 2; table.position.set(0, -0.2, span * 1.2); table.receiveShadow = true;
    this.envGroup.add(table);
    const wallH = (L.baseTop + L.height) * 3;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(span * 9, wallH), new THREE.MeshStandardMaterial({ color: P.wall, roughness: 0.95 }));
    wall.position.set(0, wallH / 2 - 0.2, -(L.depth / 2 + Math.max(45, span * 0.55))); wall.receiveShadow = true;
    this.envGroup.add(wall);
    if (sc.on) {
      const col = new THREE.Color(sc.light);
      if (L.glow) col.multiply(new THREE.Color(L.glow));
      const pl = new THREE.PointLight(col, (night ? 110000 : 30000) * sc.power, 0, 2);
      pl.position.set(0, L.baseTop + L.height * 0.42, 0);
      pl.castShadow = true;
      pl.shadow.mapSize.set(1024, 1024);
      pl.shadow.camera.near = 2; pl.shadow.camera.far = span * 12;
      pl.shadow.bias = -0.002; pl.shadow.radius = 2;
      this.envGroup.add(pl);
    }
  }
  _resetLights() {
    this.scene.background = null;
    this.hemi.intensity = 1.6;
    for (const [l, i] of this.dirLights) l.intensity = i;
  }

  _env(res) {
    this._resetLights();
    if (this.lit) { this._lampEnv(res); return; }
    const mkBed = (x0, z0, label) => {
      const geo = new THREE.PlaneGeometry(this.bed.w, this.bed.d);
      const mat = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.9 });
      const plane = new THREE.Mesh(geo, mat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(x0, -0.3, z0);
      this.envGroup.add(plane);
      const grid = new THREE.GridHelper(Math.max(this.bed.w, this.bed.d), Math.round(Math.max(this.bed.w, this.bed.d) / 20), '#4a515c', '#3a4049');
      grid.scale.set(this.bed.w / Math.max(this.bed.w, this.bed.d), 1, this.bed.d / Math.max(this.bed.w, this.bed.d));
      grid.position.set(x0, -0.2, z0);
      this.envGroup.add(grid);
      if (label) this.envGroup.add(this._label(label, x0 - this.bed.w / 2, z0 - this.bed.d / 2 - 8));
    };
    if (this.mode === 'plates') {
      for (let i = 0; i < res.plates; i++) {
        const [px, pz] = this._platePos(i);
        const what = [...new Set(res.pieces.filter(p => p.plate === i).map(p => p.label).filter(Boolean))].join(', ');
        mkBed(px, pz, `Plate ${i + 1}${what ? ' · ' + (what.length > 34 ? what.slice(0, 32) + '…' : what) : ''}`);
        const t = res.towers && res.towers[i];
        if (t) { // purge tower placeholder
          const m = new THREE.Mesh(new THREE.BoxGeometry(35, 30, 50), new THREE.MeshStandardMaterial({ color: '#9aa3b2', transparent: true, opacity: 0.45 }));
          m.position.set(px - this.bed.w / 2 + t[0] + 21, 15, pz + this.bed.d / 2 - (t[1] + 29));
          this.envGroup.add(m);
        }
      }
    } else {
      const grid = new THREE.GridHelper(1200, 60, '#8b919c', '#a9aeb7');
      grid.material.transparent = true; grid.material.opacity = 0.45; grid.material.depthWrite = false;
      const box = new THREE.Box3();
      for (const m of this.meshes) box.expandByObject(m);
      grid.position.y = box.isEmpty() ? 0 : box.min.y - 0.5;
      this.envGroup.add(grid);
    }
  }

  // Plates are laid out in a grid shaped to the window, so each one stays large and readable.
  _plateCols() {
    const n = this.result?.plates || 1, w = this.bed.w + 40, d = this.bed.d + 70;
    const a = this.camera.aspect || 1.5;
    let best = 1, score = Infinity;
    for (let c = 1; c <= n; c++) {
      const r = Math.ceil(n / c), s = Math.max((c * w) / a, r * d * 0.8); // the camera looks down at an angle, so depth shows shorter
      if (s < score - 1e-6) { score = s; best = c; }
    }
    return best;
  }
  _platePos(i) {
    const cols = this._plateCols();
    return [(i % cols) * (this.bed.w + 40), Math.floor(i / cols) * (this.bed.d + 70)];
  }
  // label sits just behind the plate's back-left corner (x, z = its left edge, back edge)
  _label(text, x, z) {
    const font = 'bold 84px system-ui, sans-serif', c = document.createElement('canvas');
    let ctx = c.getContext('2d'); ctx.font = font;
    const H = Math.max(22, Math.min(36, this.bed.d * 0.1)), W = Math.min(this.bed.w, H * (ctx.measureText(text).width + 12) / 128);
    c.width = Math.ceil(128 * W / H); c.height = 128;
    ctx = c.getContext('2d'); ctx.fillStyle = '#374151'; ctx.font = font; ctx.textBaseline = 'middle'; ctx.fillText(text, 6, 66);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x + W / 2, 0.1, z - H / 2);
    return m;
  }

  _highlight() {
    if (!this.meshes) return;
    for (const m of this.meshes) {
      if (m.userData.part.glow) continue;
      const on = m.userData.part.motif !== undefined && m.userData.part.motif === this.selected && this.mode !== 'plates';
      m.material.emissive = new THREE.Color(on ? '#3a6df0' : '#000000');
      m.material.emissiveIntensity = on ? 0.45 : 0;
    }
  }

  fit() {
    const box = new THREE.Box3();
    for (const m of this.meshes || []) box.expandByObject(m);
    if (this.mode === 'plates') box.expandByObject(this.envGroup);
    if (box.isEmpty()) return;
    if (this.mode === 'plates') { this._fitPlates(box); return; }
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const r = s.length() * 0.5;
    const vf = this.camera.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * this.camera.aspect);
    const dist = r / Math.sin(Math.min(vf, hf)) * (this.result?.lamp && this.mode !== 'plates' ? 1.4 : 1.05) * (this.measureOn && this.mode !== 'plates' ? 1.4 : 1);
    const standing = this.result?.pieces.some(p => p.asm && p.asm.base) || this.result?.view === 'front';
    const lamp = !!this.result?.lamp;
    const dir = this.mode === 'plates' ? new THREE.Vector3(0, 1.2, 0.8) : lamp ? new THREE.Vector3(0.25, 0.32, 1) : this.result?.view === 'front' ? new THREE.Vector3(0.5, 0.8, 1) : standing ? new THREE.Vector3(0.35, 0.35, 1) : new THREE.Vector3(0.15, 1.1, 0.75);
    this.controls.target.copy(c);
    this.camera.position.copy(c).add(dir.normalize().multiplyScalar(dist));
    if (this.measureOn) { // sit the model a little higher, clear of the controls along the bottom
      this.camera.lookAt(c); this.camera.updateMatrixWorld(true);
      const down = new THREE.Vector3(0, -1, 0).applyQuaternion(this.camera.quaternion).multiplyScalar(dist * Math.tan(vf) * 0.14);
      this.controls.target.add(down); this.camera.position.add(down);
    }
    this.camera.near = dist / 100; this.camera.far = dist * 20; this.camera.updateProjectionMatrix();
  }

  // Frame every plate: find the closest camera distance at which all plate corners are on screen,
  // leaving room at the bottom for the controls that float over the view.
  _fitPlates(box) {
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const dir = new THREE.Vector3(0, 1.7, 0.75).normalize();
    const corners = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    const cam = this.camera, v = new THREE.Vector3();
    const fits = d => {
      cam.position.copy(c).addScaledVector(dir, d); cam.lookAt(c);
      cam.near = d / 100; cam.far = d * 20; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      let lo = Infinity, hi = -Infinity, ok = true;
      for (const p of corners) { v.copy(p).project(cam); if (Math.abs(v.x) > 0.94) ok = false; lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
      return ok && hi - lo < 1.5; // vertical span that leaves room for the controls above and below
    };
    let a = 1, b = Math.max(s.x, s.z) * 6;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (fits(m)) b = m; else a = m; }
    // shift the view so the plates sit in the upper part, above the floating controls
    cam.position.copy(c).addScaledVector(dir, b); cam.lookAt(c); cam.updateMatrixWorld(true);
    let lo = Infinity, hi = -Infinity;
    for (const p of corners) { v.copy(p).project(cam); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
    const shift = ((lo + hi) / 2 - 0.03) * Math.tan(cam.fov * Math.PI / 360) * b; // world units along the screen's up direction
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    c.addScaledVector(up, shift);
    this.controls.target.copy(c);
    cam.position.copy(c).addScaledVector(dir, b);
    cam.near = b / 100; cam.far = b * 20; cam.updateProjectionMatrix();
  }

  view(kind) {
    const box = new THREE.Box3();
    for (const m of this.meshes || []) box.expandByObject(m);
    if (box.isEmpty()) return;
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const dist = Math.max(s.x, s.y, s.z) / Math.tan(this.camera.fov * Math.PI / 360) * (this.measureOn ? 1.05 : 0.7);
    const dirs = { top: [0, 1, 0.0001], front: [0, 0.0001, 1], iso: [0.6, 0.8, 0.9], back: [0, -1, 0.0001] };
    const d = new THREE.Vector3(...dirs[kind]).normalize();
    this.controls.target.copy(c);
    this.camera.position.copy(c).add(d.multiplyScalar(dist));
    if (this.measureOn) { // as in fit(): the model a little higher, clear of the controls along the bottom
      this.camera.lookAt(c); this.camera.updateMatrixWorld(true);
      const down = new THREE.Vector3(0, -1, 0).applyQuaternion(this.camera.quaternion).multiplyScalar(dist * Math.tan(this.camera.fov * Math.PI / 360) * 0.16);
      this.controls.target.add(down); this.camera.position.add(down);
    }
  }

  snapshot() { return this.renderer.domElement.toDataURL('image/png'); }

  // Still pictures for the build guide, at a fixed size whatever the window: each shot is
  // { kind, caption, view: 'fit'|'iso'|'front'|'top'|'back', explode, plates }. The view is put back afterwards.
  captureViews(shots, W = 1400, H = 1050) {
    if (!this.result) return [];
    const r = this.renderer, cam = this.camera;
    const keep = { pos: cam.position.clone(), target: this.controls.target.clone(), explode: this.explode, mode: this.mode, measure: this.measureOn, ratio: r.getPixelRatio(), aspect: cam.aspect };
    this.measureOn = false;
    r.setPixelRatio(1); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    const out = [];
    try {
      for (const s of shots) {
        const mode = s.plates ? 'plates' : 'assembled';
        const ex = s.explode || 0;
        if (mode !== this.mode || ex !== this.explode) { this.mode = mode; this.explode = ex; this.firstFit = false; this.rebuild(false); }
        if (s.plates || s.view === 'fit') this.fit(); else this.view(s.view);
        this.controls.update();
        r.render(this.scene, cam);
        if (!s.plates && !ex && !out.size) { const bx = new THREE.Box3(); for (const m of this.meshes || []) bx.expandByObject(m); if (!bx.isEmpty()) { const z = bx.getSize(new THREE.Vector3()); out.size = [z.x, z.z, z.y]; } }
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d');
        const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#f4f7fa'); bg.addColorStop(1, '#dfe5ec');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
        g.drawImage(r.domElement, 0, 0, W, H);
        out.push({ kind: s.kind, caption: s.caption, w: W, h: H, jpeg: c.toDataURL('image/jpeg', 0.88), png: s.png ? c.toDataURL('image/png') : null });
      }
    } finally {
      this.measureOn = keep.measure;
      if (this.mode !== keep.mode || this.explode !== keep.explode) { this.mode = keep.mode; this.explode = keep.explode; this.firstFit = false; this.rebuild(false); }
      r.setPixelRatio(keep.ratio);
      this.resize();
      cam.position.copy(keep.pos); this.controls.target.copy(keep.target); this.controls.update();
    }
    return out;
  }

  // ---- drag decorations ----
  _hit(e) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera);
  }
  _down(e) {
    if (this.mode === 'plates' || !this.meshes || e.button !== 0) return;
    this._hit(e);
    const hits = this.ray.intersectObjects(this.meshes, false);
    const h = hits.find(x => x.object.userData.part.motif !== undefined);
    if (!h) { if (hits.length === 0) this.onSelectMotif(-1); return; }
    const idx = h.object.userData.part.motif;
    const group = h.object.parent;
    const inv = group.matrixWorld.clone().invert();
    const local = h.point.clone().applyMatrix4(inv);
    // drag plane = plane parallel to the sign face, through the hit point
    const n = new THREE.Vector3(0, 0, 1).transformDirection(group.matrixWorld);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, h.point);
    this.drag = { idx, group, inv, plane, start: local, meshes: this.meshes.filter(m => m.userData.part.motif === idx && m.parent === group), moved: false };
    this.controls.enabled = false;
    this.onSelectMotif(idx);
  }
  _move(e) {
    if (!this.drag) return;
    this._hit(e);
    const p = new THREE.Vector3();
    if (!this.ray.ray.intersectPlane(this.drag.plane, p)) return;
    const local = p.applyMatrix4(this.drag.inv);
    const dx = local.x - this.drag.start.x, dy = local.y - this.drag.start.y;
    this.drag.d = [dx, dy];
    if (Math.hypot(dx, dy) > 0.5) this.drag.moved = true;
    for (const m of this.drag.meshes) { m.position.x = dx; m.position.y = dy; }
  }
  _up() {
    if (!this.drag) return;
    const d = this.drag; this.drag = null;
    this.controls.enabled = true;
    if (d.moved && d.d) this.onMoveMotif(d.idx, d.d[0], d.d[1]);
  }
}
