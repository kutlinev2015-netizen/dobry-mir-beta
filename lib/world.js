// Общий 3D-мир «Добрая карта · Город» (сайт и ролики). Дом жителя строится от его id, поэтому выглядит одинаково везде и не меняется между сериями.
// createWorld(THREE, data, {shadows, quality}) → {scene, sun, residents:[{r,g,p,top,door,front}], centers, update(t), R}
export function createWorld(THREE, data, opts = {}) {
  const seeded = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  let rnd = seeded(20251106); const pick = a => a[Math.floor(rnd() * a.length)];
  const scene = new THREE.Scene();
  const WN = !!data.winter;  // зимняя палитра: холодное небо, светлый снежный отскок света
  { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, WN ? '#4E7ED8' : '#3E7BE0'); gr.addColorStop(.55, WN ? '#A9CFF0' : '#8EC9F5'); gr.addColorStop(1, WN ? '#EEF4FB' : '#FCE7C8'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.fog = new THREE.Fog(WN ? '#D6E8F8' : '#BFE0F7', 220, 520);
  scene.add(new THREE.HemisphereLight(WN ? '#E8F2FF' : '#DDEEFF', WN ? '#D9E4F0' : '#6B8E4E', WN ? 1.3 : 1.15));
  const sun = new THREE.DirectionalLight(WN ? '#FFF5E4' : '#FFF1D6', WN ? 2.45 : 2.6); sun.position.set(70, 120, 80); scene.add(sun);
  { const fill = new THREE.DirectionalLight('#FFE2C0', 2.0); fill.position.set(-40, -100, -30); scene.add(fill); }  // подсветка снизу: остров видно и с нижней стороны
  if (opts.shadows !== false) { sun.castShadow = true; const m = opts.quality === 'low' ? 1024 : 2048; sun.shadow.mapSize.set(m, m); sun.shadow.bias = -0.0006; }

  const M = {}; const mat = (col, o = {}) => M[col + JSON.stringify(o)] ??= new THREE.MeshStandardMaterial({ color: col, roughness: .85, flatShading: true, ...o });
  function mesh(geo, col, o, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, typeof col === 'string' ? mat(col, o) : col); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent && parent.add(m); return m; }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  const RES = data.residents, centers = data.centers;
  const R = Math.max(50, ...RES.map(r => Math.hypot(r.x, r.z) + 14)) + 40;  // земля шире домов: есть место по краям
  const world = new THREE.Group(); scene.add(world);
  Object.assign(sun.shadow.camera, { left: -R - 10, right: R + 10, top: R + 10, bottom: -R - 10, near: 10, far: 400 });

  // ---------- остров ----------
  mesh(new THREE.CylinderGeometry(R, R - 1.5, 3, 56, 1), data.winter ? '#F5F9FE' : '#7BC47F', {}, world, 0, -1.5, 0);
  { const under = new THREE.ConeGeometry(R - 1.5, R * .85, 22, 4); const p = under.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < R * .4) { p.setX(i, p.getX(i) * (0.9 + rnd() * .25)); p.setZ(i, p.getZ(i) * (0.9 + rnd() * .25)); p.setY(i, y + (rnd() - .5) * 3); } }
    under.computeVertexNormals(); const u = mesh(under, '#8B6B4A', {}, world, 0, -R * .43 - 3, 0); u.rotation.x = Math.PI; }
  mesh(new THREE.CylinderGeometry(R - 1.4, R - 2.2, 2.2, 56), '#6D4C41', {}, world, 0, -3.8, 0);
  for (let i = 0; i < 10; i++) { const a = rnd() * 6.28, r = 12 + rnd() * R * .6; mesh(new THREE.DodecahedronGeometry(2 + rnd() * 4, 0), '#7A5C3E', {}, world, Math.cos(a) * r, -18 - rnd() * 24, Math.sin(a) * r); }
  const wfA = .78, wfX = Math.cos(wfA) * (R - .3), wfZ = Math.sin(wfA) * (R - .3);
  const wfTex = canvasTex(64, 256, (g, w, h) => { for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? '#8FD9FF' : '#BDEBFF'; g.fillRect(0, y, w, 8); } });
  wfTex.wrapS = wfTex.wrapT = THREE.RepeatWrapping;
  const wf = new THREE.Mesh(new THREE.PlaneGeometry(7, 50), new THREE.MeshStandardMaterial({ map: wfTex, transparent: true, opacity: .85, emissive: '#2a7fb0', emissiveIntensity: .25, side: THREE.DoubleSide }));
  wf.position.set(wfX, -26, wfZ); wf.lookAt(wfX * 2, -26, wfZ * 2); world.add(wf);
  mesh(new THREE.CylinderGeometry(4.5, 4.5, .3, 20), '#5DA9E9', { emissive: '#1d5e8c', emissiveIntensity: .25 }, world, wfX * .86, .05, wfZ * .86);
  const clouds = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.4 + .4, r = R * 2.6 + rnd() * 30, g = new THREE.Group(); g.position.set(Math.cos(a) * r, -30 + rnd() * 12, Math.sin(a) * r);
    mesh(new THREE.CylinderGeometry(8, 7, 2, 10), '#7BC47F', {}, g); const c = mesh(new THREE.ConeGeometry(7, 14, 8), '#8B6B4A', {}, g, 0, -8, 0); c.rotation.x = Math.PI;
    mesh(new THREE.ConeGeometry(2, 6, 6), '#2E7D32', {}, g, 1, 4, 0); scene.add(g); }
  for (let i = 0; i < 30; i++) { const g = new THREE.Group(), n = 3 + Math.floor(rnd() * 4);
    for (let k = 0; k < n; k++) { const m = mesh(new THREE.IcosahedronGeometry(4 + rnd() * 6, 1), '#FFFFFF', { roughness: 1 }, g, k * 6 - n * 3, rnd() * 3, rnd() * 4); m.castShadow = false; }
    const a = rnd() * 6.28, r = R * 1.4 + rnd() * 160; g.position.set(Math.cos(a) * r, -50 - rnd() * 40 + (i % 3 === 0 ? 70 : 0), Math.sin(a) * r); g.userData = { a, r, v: .004 + rnd() * .006 }; scene.add(g); clouds.push(g); }

  // ---------- текстуры ----------
  const winTex = (cols, rows, base, lit = '#FFE7A0', r = rnd) => canvasTex(128, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
    const cw = w / cols, rh = h / rows; for (let y = 0; y < rows; y++) for (let c = 0; c < cols; c++) { g.fillStyle = r() < .55 ? lit : '#5C7A99'; g.fillRect(c * cw + cw * .2, y * rh + rh * .22, cw * .6, rh * .56); } });

  // ---------- постройки ----------
  const WALL = ['#F7E3C3', '#FBD3B7', '#E9F1F7', '#FFF4D6', '#DDEBD2', '#F6D6DE', '#D9E7F5'], ROOF = ['#C8553D', '#7A4E9A', '#2F6FB2', '#B5462C', '#3D8361', '#D07A2A'];
  function roofPrism(w, d, h, col) { const s = new THREE.Shape(); s.moveTo(-w / 2 - .25, 0); s.lineTo(w / 2 + .25, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d + .5, bevelEnabled: false }); g.translate(0, 0, -(d + .5) / 2); const m = new THREE.Mesh(g, mat(col)); m.castShadow = m.receiveShadow = true; return m; }
  function win(p, x, y, z) { mesh(box(.7, .7, .08), '#FFE7A0', { emissive: '#FFC94D', emissiveIntensity: .35 }, p, x, y, z); mesh(box(.85, .1, .14), '#FFFFFF', {}, p, x, y - .4, z); }
  function door(p, x, y, z, w = .9, h = 1.5, col = '#6D4C41') { const d = mesh(box(w, h, .1), col, {}, p, x, y, z); p.userData.door = d; p.userData.doorZ = z; mesh(new THREE.SphereGeometry(.07, 6, 6), '#FFD21F', {}, d, w * .3, 0, .07); return d; }
  const COLORS = { 'стеклянный': '#9EDCF5', 'белый': '#FAFAFA', 'чёрный': '#3E4147', 'черный': '#3E4147', 'красный': '#E57373', 'синий': '#90CAF9', 'зелёный': '#A5D6A7' };
  function extras(g, det, w, d) { for (const e of (det.extras || [])) {  // как у настоящего дома: бассейн во дворе, гараж с подъездом, баня
      if (e === 'бассейн') { const z = -d / 2 - 2.3;  // за домом: каменный бортик, вода, лесенка, шезлонги, зонт
        mesh(box(3.8, .3, 2.6), '#ECEFF1', {}, g, 0, .15, z); mesh(box(3.2, .06, 2.0), '#29B6F6', { emissive: '#0288D1', emissiveIntensity: .35, roughness: .1 }, g, 0, .29, z);
        for (const x of [1.25, 1.55]) mesh(cyl(.03, .03, .7, 6), '#B0BEC5', { metalness: .8 }, g, x, .55, z + 1);
        for (const x of [-1, .1]) { mesh(box(.55, .1, 1.3), '#FFFFFF', {}, g, x, .35, z - 1.95); mesh(box(.55, .35, .1), '#FFFFFF', {}, g, x, .5, z - 2.55).rotation.x = -.5; }
        mesh(cyl(.04, .04, 2, 6), '#ECEFF1', {}, g, 1.4, 1, z - 1.9); mesh(new THREE.ConeGeometry(1, .45, 8), '#FF7043', {}, g, 1.4, 2.1, z - 1.9); }
      if (e === 'баня') { const x = -w / 2 - 1.4, z = -d / 2 - 1.2;  // сруб: брёвна полосами, крыша, труба с дымком
        for (let k = 0; k < 5; k++) mesh(box(2, .28, 1.8), k % 2 ? '#A1887F' : '#8D6E63', {}, g, x, .14 + k * .28, z);
        const rf = roofPrism(2.3, 2.1, .7, '#5D4037'); rf.position.set(x, 1.4, z); g.add(rf); mesh(box(.28, .8, .28), '#6D4C41', {}, g, x + .5, 2, z - .4); door(g, x, .7, z + .91, .6, 1.1, '#4E342E'); }
      if (e === 'машина') { const x = w / 2 + 1.35;  // гараж сбоку: стены, плоская крыша, подъёмные ворота, подъезд к улице, машина у ворот
        mesh(box(2.4, 2.1, 3.4), '#CFD8DC', {}, g, x, 1.05, -.2); mesh(box(2.6, .14, 3.6), '#78909C', {}, g, x, 2.17, -.2);
        mesh(box(2, 1.6, .06), '#90A4AE', { metalness: .4 }, g, x, .85, 1.52); for (let k = 0; k < 5; k++) mesh(box(2, .03, .08), '#607D8B', {}, g, x, .2 + k * .32, 1.56);
        mesh(box(2.2, .04, 3.2), '#9E9E9E', {}, g, x, .02, 3.15); carBody(g, pick(['#D62839', '#3A57C4', '#212121', '#FAFAFA', '#FFC107']), x, 3.1, Math.PI / 2, .78); } } }
  // карта v2 (?v2): готовая CC0-модель вместо здания из кубиков; нет моделей — возвращает 0 и строится прежнее здание
  function model(g, kind, S) { const L = opts.models && opts.models[kind]; if (!L || !L.length) return 0;
    const src = L[Math.floor(rnd() * L.length)], m = src.clone(), TX = kind === 'house' && opts.models.houseTex, v = TX ? Math.floor(rnd() * (TX.length + 1)) : 0;  // v>0: другая раскраска того же дома
    m.scale.setScalar(S); m.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
      if (v) { const c = src.userData.mats || (src.userData.mats = {}); o.material = c[v] || (c[v] = Object.assign(o.material.clone(), { map: TX[v - 1] })); } }); g.add(m); return src.userData.h * S + .3; }
  function house(g, forge, r) {
    const det = (r && r.details) || {}, fl = det.floors || 1;
    if (!forge && fl === 1 && !det.big && !det.color) { const mh = model(g, 'house', 5.6); if (mh) { extras(g, det, 5, 4); return mh; } }  // дома по личному заказу остаются своими
    const w = (det.big ? 5.4 : 3.4) + rnd() * .6, d = 3, h = (2.4 + rnd() * .5) * (fl > 1 ? fl * .85 : 1), wall = COLORS[det.color] || pick(WALL), roof = pick(ROOF);
    mesh(box(w + .3, .3, d + .3), '#9E9E9E', {}, g, 0, .15, 0); mesh(box(w, h, d), wall, {}, g, 0, .3 + h / 2, 0);
    const rf = roofPrism(w, d, 1.7, roof); rf.position.y = .3 + h; rf.rotation.y = Math.PI / 2; rf.scale.x = d / w * 1.05; g.add(rf);
    door(g, 0, 1.05, d / 2 + .02); for (let f = 0; f < fl; f++) { win(g, -w / 3.2, 1.75 + f * 2.05, d / 2 + .03); win(g, w / 3.2, 1.75 + f * 2.05, d / 2 + .03); } extras(g, det, w, d);
    mesh(box(.5, 1.4, .5), '#8D6E63', {}, g, w / 3.5, .3 + h + 1.1, -.4);
    for (let i = 0; i < 2; i++) mesh(new THREE.IcosahedronGeometry(.45, 0), '#4CAF50', {}, g, (i ? 1 : -1) * (w / 2 + .5), .45, d / 2 + .4);
    if (forge) { mesh(box(2, 1.6, 2.2), '#8D6E63', {}, g, w / 2 + 1.1, 1.1, 0); mesh(box(2.4, .25, 2.6), '#5D4037', {}, g, w / 2 + 1.1, 2, 0);
      mesh(box(.7, .45, .4), '#37474F', { metalness: .6 }, g, w / 2 + 1.1, .9, 1.5); mesh(box(1.2, .9, 1.2), '#FF7043', { emissive: '#FF5722', emissiveIntensity: .9 }, g, w / 2 + 1.1, .75, -.3);
      g.userData.smoke = new THREE.Vector3(w / 3.5, .3 + h + 1.9, -.4); }
    return .3 + h + 1.7;
  }
  function apartment(g) { const mh = model(g, 'apt', 8); if (mh) return mh; const fl = 5 + Math.floor(rnd() * 2), h = fl * 1.4, base = pick(['#E9E3D5', '#F2D7B6', '#DCE4EC']);
    mesh(box(5, h, 4.2), new THREE.MeshStandardMaterial({ map: winTex(4, fl, base), roughness: .8 }), {}, g, 0, h / 2, 0);
    mesh(box(5.3, .35, 4.5), '#B0A79A', {}, g, 0, h + .17, 0); door(g, 0, .8, 2.12, 1.2, 1.6, '#5D4037');
    for (let f = 1; f < fl; f++) mesh(box(1.4, .12, .6), '#FFFFFF', {}, g, 1.5, f * 1.4, 2.35); return h + .4; }
  function tower(g) { const mh = model(g, 'tower', 8.5); if (mh) return mh; const h = 13 + rnd() * 9, col = pick(['#5DA9E9', '#4F8FCB', '#6FB7D9']);
    mesh(box(4, h, 4), new THREE.MeshStandardMaterial({ map: winTex(3, Math.round(h / 1.6), col, '#E8F6FF'), roughness: .3, metalness: .2 }), {}, g, 0, h / 2, 0);
    door(g, 0, .9, 2.03, 1.3, 1.8, '#263238'); mesh(box(3, 1.4, 3), '#ECEFF1', {}, g, 0, h + .7, 0); mesh(new THREE.ConeGeometry(.25, 3.5, 6), '#ECEFF1', {}, g, 0, h + 3.1, 0); return h + 4.8; }
  function yurt(g) { mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.8, 18), '#FAF6EE', {}, g, 0, .9, 0); mesh(new THREE.CylinderGeometry(2.42, 2.42, .35, 18), '#C62828', {}, g, 0, 1.45, 0);
    mesh(new THREE.ConeGeometry(2.8, 1.6, 18), '#F2EBDD', {}, g, 0, 2.6, 0); mesh(new THREE.CylinderGeometry(.5, .5, .3, 12), '#C62828', {}, g, 0, 3.45, 0); door(g, 0, .65, 2.35, .9, 1.3, '#C62828'); return 3.8; }
  function castle(g) { const wc = '#CFC6B4'; mesh(box(7, 3.4, 7), wc, {}, g, 0, 1.7, 0); for (const [x, z] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) {
      mesh(new THREE.CylinderGeometry(1.1, 1.2, 6, 10), wc, {}, g, x, 3, z); mesh(new THREE.ConeGeometry(1.5, 2.2, 10), '#3A57C4', {}, g, x, 7.1, z); }
    mesh(box(3, 7.5, 3), '#D8D0BE', {}, g, 0, 3.75, 0); mesh(new THREE.ConeGeometry(2.3, 3, 4), '#D62839', {}, g, 0, 9, 0).rotation.y = Math.PI / 4;
    for (let i = -3; i <= 3; i += 1.5) mesh(box(.6, .6, .6), wc, {}, g, i, 3.7, 3.5); door(g, 0, 1.1, 3.55, 1.6, 2.2, '#5D4037');
    mesh(new THREE.CylinderGeometry(.06, .06, 3), '#555', {}, g, 0, 11.3, 0); mesh(box(1.4, .8, .05), '#FFD21F', {}, g, .7, 12.3, 0); return 13; }
  function mosque(g, r) { const two = r && r.details && r.details.minarets === 2; if (two) { mesh(new THREE.CylinderGeometry(.45, .55, 8, 10), '#F5F5F0', {}, g, -3, 4, -2); mesh(new THREE.ConeGeometry(.6, 1.6, 10), '#26A69A', {}, g, -3, 8.8, -2); }  // два минарета, без лишних украшений
    mesh(box(5, 3, 5), '#F5F5F0', {}, g, 0, 1.5, 0); mesh(new THREE.SphereGeometry(2, 16, 10, 0, 6.3, 0, 1.6), '#26A69A', {}, g, 0, 3, 0);
    mesh(new THREE.CylinderGeometry(.45, .55, 8, 10), '#F5F5F0', {}, g, 3, 4, -2); mesh(new THREE.ConeGeometry(.6, 1.6, 10), '#26A69A', {}, g, 3, 8.8, -2); door(g, 0, 1, 2.55, 1.4, 2, '#26A69A'); return 9.8; }
  function shop(g) { const mh = model(g, 'shop', 6.5); if (mh) return mh; mesh(box(4.5, 3, 3.6), '#FFE0B2', {}, g, 0, 1.5, 0); mesh(box(4.9, .3, 4), '#8D6E63', {}, g, 0, 3.15, 0);
    const aw = new THREE.Mesh(box(4.6, .15, 1.4), new THREE.MeshStandardMaterial({ map: canvasTex(256, 32, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff' : '#E53935'; c.fillRect(i * 32, 0, 32, h); } }) }));
    aw.position.set(0, 2.5, 2.4); aw.rotation.x = .35; aw.castShadow = true; g.add(aw); door(g, -1.5, .9, 1.82, .9, 1.6, '#5D4037'); mesh(box(2, 1.4, .1), '#B3E5FC', { emissive: '#4FC3F7', emissiveIntensity: .2 }, g, .7, 1.2, 1.82);
    for (let i = 0; i < 3; i++) mesh(box(.6, .6, .6), pick(['#FFB300', '#7CB342', '#E53935']), {}, g, -1 + i, .3, 2.9); return 3.6; }
  function townhall(g) { mesh(box(9, .6, 6), '#BDBDBD', {}, g, 0, .3, 0); mesh(box(8, 4.4, 5), '#F3E9D2', {}, g, 0, 2.8, 0);
    for (let i = -3; i <= 3; i += 1.5) if (Math.abs(i) > .1) mesh(new THREE.CylinderGeometry(.3, .3, 4.4, 8), '#FFFFFF', {}, g, i, 2.8, 2.7);
    door(g, 0, 1.6, 2.55, 1.4, 2.2, '#5D4037'); const r = roofPrism(8.4, 5.2, 1.8, '#3A57C4'); r.position.y = 5; g.add(r); mesh(box(2, 2.4, 2), '#F3E9D2', {}, g, 0, 7.4, 0);
    mesh(new THREE.ConeGeometry(1.5, 2, 4), '#3A57C4', {}, g, 0, 9.6, 0).rotation.y = .785; mesh(new THREE.CylinderGeometry(.06, .06, 3), '#555', {}, g, 0, 11.8, 0); mesh(box(1.4, .8, .05), '#D62839', {}, g, .7, 12.8, 0); return 13.4; }
  function school(g) { mesh(box(6, 3.2, 3.6), '#F3E0B5', {}, g, 0, 1.6, 0); mesh(box(6.4, .3, 4), '#8D6E63', {}, g, 0, 3.35, 0);
    const r = roofPrism(6.4, 4, 1.4, '#3A57C4'); r.position.y = 3.5; g.add(r); door(g, 0, .85, 1.85, 1.2, 1.7, '#5D4037');
    for (let i = -2; i <= 2; i += 2) win(g, i, 2.1, 1.85); mesh(new THREE.CylinderGeometry(.05, .05, 4), '#555', {}, g, 2.5, 5.5, 0); mesh(box(1.4, .9, .05), '#2E7D32', {}, g, 2.5 + .7, 6.6, 0); return 5.2; }
  function hospital(g) { mesh(box(6, 4.4, 4.4), '#FAFAFA', {}, g, 0, 2.2, 0); mesh(box(6.3, .3, 4.7), '#B0BEC5', {}, g, 0, 4.55, 0);
    mesh(box(1.6, .35, .15), '#E53935', {}, g, 0, 3.4, 2.3); mesh(box(.35, 1.6, .15), '#E53935', {}, g, 0, 3.4, 2.3); door(g, 0, .9, 2.22, 1.4, 1.8, '#90A4AE');
    for (let i = -2; i <= 2; i += 2) win(g, i, 2.7, 2.22); return 5.6; }
  function animal(kind) { const g = new THREE.Group();
    if (kind === 'овца') { mesh(new THREE.SphereGeometry(.55, 10, 8), '#F5F5F0', { roughness: 1 }, g, 0, .7, 0); mesh(new THREE.SphereGeometry(.22, 8, 6), '#3E2723', {}, g, .5, .9, 0);
      for (const [x, z] of [[-.25, -.2], [.25, -.2], [-.25, .2], [.25, .2]]) mesh(box(.12, .5, .12), '#3E2723', {}, g, x, .25, z); }
    if (kind === 'лошадь') { mesh(box(1.8, .8, .7), '#8D5524', {}, g, 0, 1.4, 0); mesh(box(.55, 1.1, .45), '#8D5524', {}, g, .95, 1.9, 0).rotation.z = -.4; mesh(box(.5, .45, .4), '#6D4C41', {}, g, 1.25, 2.4, 0);
      mesh(box(.4, .7, .14), '#3E2723', {}, g, -.7, 1.3, .25); for (const [x, z] of [[-.6, -.22], [.6, -.22], [-.6, .22], [.6, .22]]) mesh(box(.16, 1, .16), '#5D4037', {}, g, x, .5, z); }
    if (kind === 'коза') { mesh(box(.9, .5, .4), '#FAFAFA', {}, g, 0, .8, 0); mesh(box(.35, .4, .3), '#FAFAFA', {}, g, .55, 1.1, 0); mesh(box(.08, .25, .08), '#BDBDBD', {}, g, .5, 1.4, .08);
      for (const [x, z] of [[-.3, -.12], [.3, -.12], [-.3, .12], [.3, .12]]) mesh(box(.1, .45, .1), '#9E9E9E', {}, g, x, .22, z); }
    if (kind === 'свинья') { mesh(new THREE.SphereGeometry(.5, 10, 8), '#F48FB1', {}, g, 0, .6, 0).scale.set(1.3, .9, 1); mesh(new THREE.SphereGeometry(.22, 8, 6), '#F06292', {}, g, .6, .7, 0);
      for (const [x, z] of [[-.3, -.15], [.3, -.15], [-.3, .15], [.3, .15]]) mesh(box(.12, .3, .12), '#EC407A', {}, g, x, .15, z); }
    if (kind === 'собака') { mesh(box(.5, .3, .22), pick(['#A1887F', '#6D4C41', '#FFFFFF']), {}, g, 0, .32, 0); mesh(new THREE.SphereGeometry(.16, 8, 6), '#8D6E63', {}, g, .32, .4, 0);
      mesh(box(.04, .16, .1), '#5D4037', {}, g, .4, .5, .1).rotation.z = .6; for (const [x, z] of [[-.16, -.08], [.16, -.08], [-.16, .08], [.16, .08]]) mesh(box(.08, .28, .08), '#5D4037', {}, g, x, .14, z);
      mesh(box(.04, .22, .04), '#8D6E63', {}, g, -.3, .35, 0).rotation.z = -.3; }
    if (kind === 'кошка') { mesh(box(.32, .2, .16), pick(['#424242', '#FAFAFA', '#FF8A65']), {}, g, 0, .22, 0); mesh(new THREE.SphereGeometry(.1, 8, 6), '#616161', {}, g, .2, .28, 0);
      mesh(new THREE.ConeGeometry(.05, .1, 4), '#616161', {}, g, .25, .36, .04); for (const [x, z] of [[-.1, -.06], [.1, -.06], [-.1, .06], [.1, .06]]) mesh(box(.05, .18, .05), '#616161', {}, g, x, .1, z);
      mesh(box(.03, .18, .03), '#616161', {}, g, -.2, .3, 0).rotation.z = -.8; }
    if (kind === 'корова') { mesh(box(1.5, .75, .7), '#FAFAFA', {}, g, 0, 1, 0); for (const [x, z, w] of [[-.3, .36, .45], [.35, -.36, .4]]) mesh(box(w, .45, .02), '#212121', {}, g, x, 1.05, z);
      mesh(box(.5, .5, .5), '#FAFAFA', {}, g, .9, 1.2, 0); mesh(box(.2, .22, .44), '#F8BBD0', {}, g, 1.18, 1.08, 0); for (const z of [-.2, .2]) mesh(box(.08, .2, .08), '#E0E0E0', {}, g, .85, 1.52, z);
      for (const [x, z] of [[-.55, -.25], [.55, -.25], [-.55, .25], [.55, .25]]) mesh(box(.16, .65, .16), '#424242', {}, g, x, .32, z); }
    g.userData.kind = kind; return g; }
  function farmBuild(g) { mesh(box(5, .25, 4), '#8D6E63', {}, g, 0, .12, 0); mesh(box(4.4, 2.8, 3.4), '#C62828', {}, g, 0, 1.4 + .25, 0);
    const r = roofPrism(4.8, 3.6, 1.6, '#5D4037'); r.position.y = 3.05; r.rotation.y = Math.PI / 2; r.scale.x = 3.6 / 4.8 * 1.05; g.add(r); door(g, 0, 1.2, 1.72, 1.4, 2, '#4E342E');
    mesh(new THREE.CylinderGeometry(.4, .4, 1.2, 10), '#90A4AE', {}, g, -3.2, .6, -2.6); return 3.6; }
  function mansion(g, r) { const det = (r && r.details) || {}, fl = det.floors || 2, w = 7, d = 4.6, h = fl * 2.3, wall = COLORS[det.color] || pick(['#FFF8E1', '#F5F5F5', '#EFEBE9']);
    mesh(box(w + .6, .4, d + .6), '#BDBDBD', {}, g, 0, .2, 0); mesh(box(w, h, d), wall, {}, g, 0, .4 + h / 2, 0);
    const rf = roofPrism(w, d, 1.6, pick(['#5D4037', '#37474F', '#8D6E63'])); rf.position.y = .4 + h; rf.rotation.y = Math.PI / 2; rf.scale.x = d / w * 1.05; g.add(rf);
    for (let i = -2; i <= 2; i += 2) mesh(new THREE.CylinderGeometry(.22, .22, h, 10), '#FFFFFF', {}, g, i, .4 + h / 2, d / 2 + .5);
    mesh(box(5, .25, 1.2), '#ECEFF1', {}, g, 0, .4 + h, d / 2 + .5); door(g, 0, 1.3, d / 2 + .02, 1.3, 2.1, '#4E342E');
    for (let f = 0; f < fl; f++) for (const x of [-2.6, -1.3, 1.3, 2.6]) win(g, x, 1.6 + f * 2.2, d / 2 + .03);
    mesh(box(3.2, .2, 2), '#4FC3F7', { emissive: '#0288D1', emissiveIntensity: .2 }, g, w / 2 + 2.4, .12, 0); extras(g, det, w, d); return .4 + h + 1.6; }
  function plots(g) { for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 7, z = (Math.floor(i / 3) - .5) * 7;
      mesh(box(5.6, .12, 5.6), '#C5E1A5', {}, g, x, .07, z); for (const [dx, dz, w, d] of [[0, -2.8, 5.6, .12], [0, 2.8, 5.6, .12], [-2.8, 0, .12, 5.6], [2.8, 0, .12, 5.6]]) mesh(box(w, .5, d), '#A1887F', {}, g, x + dx, .25, z + dz); }
    return 2.4; }
  function stage(g) { mesh(box(10, 1, 6), '#37474F', {}, g, 0, .5, 0); mesh(box(9, .3, 5), '#263238', {}, g, 0, 1.15, 0);
    mesh(box(.3, 5, .3), '#90A4AE', {}, g, -4.2, 3.5, -2.2); mesh(box(.3, 5, .3), '#90A4AE', {}, g, 4.2, 3.5, -2.2); mesh(box(9, .4, .4), '#90A4AE', {}, g, 0, 6, -2.2);
    for (const [x, c] of [[-3, '#FF4081'], [0, '#40C4FF'], [3, '#FFD740']]) { const l = mesh(new THREE.ConeGeometry(.6, 2, 8), c, { emissive: c, emissiveIntensity: 1 }, g, x, 5.2, -2.2); l.castShadow = false; }
    mesh(box(4, .6, .3), '#FFD21F', { emissive: '#FFC107', emissiveIntensity: .3 }, g, 0, 2.2, 3.1); return 6.4; }
  function restaurant(g) { const W = '#FFF3E0', RED = '#D32F2F', DK = '#5D4037', GL = '#9EDCF5';
    mesh(box(11, 4.2, 8), W, {}, g, 0, 2.1, 0); mesh(box(11.6, .35, 8.6), DK, {}, g, 0, 4.3, 0);          // зал
    mesh(box(7.5, 3, 6), W, {}, g, -1.2, 5.8, 0); mesh(box(8, .3, 6.5), DK, {}, g, -1.2, 7.4, 0);         // второй этаж
    mesh(box(9.5, 2.3, .15), GL, { emissive: '#FFD27A', emissiveIntensity: .35 }, g, 0, 1.6, 4.08);        // витрина
    mesh(box(1.2, 2.2, .2), DK, {}, g, 3.4, 1.1, 4.12);                                                    // дверь
    for (let i = 0; i < 6; i++) mesh(box(1.5, .5, 1.6), i % 2 ? '#FFFFFF' : RED, {}, g, -4.5 + i * 1.8, 3.6, 4.7);  // тент
    for (let i = 0; i < 3; i++) { const x = -3 + i * 3; mesh(new THREE.CylinderGeometry(.06, .06, 1.6, 6), '#795548', {}, g, x, .8, 7.6);
      mesh(new THREE.ConeGeometry(1.2, .6, 8), i % 2 ? RED : '#1976D2', {}, g, x, 1.9, 7.6); }                 // зонтики на террасе
    mesh(box(1, 1.3, .8), '#FFB300', {}, g, -6.6, .65, 2.6); mesh(box(1, 1.3, .8), '#FFB300', {}, g, -6.6, .65, 3.7); // ящики овощей
    for (let i = 0; i < 2; i++) mesh(new THREE.CylinderGeometry(.5, .5, 1.2, 10), '#42A5F5', {}, g, -6.6, .6, 5.2 + i * 1.2); // бочки с водой
    mesh(box(2.6, 2.4, 5), '#FFFFFF', {}, g, -9.8, 1.2, -1); mesh(box(2.6, 1.7, 1.8), '#FFFFFF', {}, g, -9.8, 1, -4.2);  // фургон доставки
    for (const z of [-3, 1]) mesh(new THREE.CylinderGeometry(.45, .45, .3, 10), '#263238', {}, g, -9.8 - 1.5, .45, z).rotation.z = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(.22, .22, 2.2, 8), '#616161', {}, g, 4.5, 6.4, -2.6);                  // вытяжка кухни
    return 7.8; }
  function kebab(g) { const W = '#FFF8E1', RED = '#C62828', YEL = '#FDD835', DK = '#4E342E', GL = '#9EDCF5';
    mesh(box(5.4, 3.2, 4.2), W, {}, g, 0, 1.6, 0); mesh(box(5.8, .3, 4.6), DK, {}, g, 0, 3.3, 0);               // киоск
    mesh(box(5.2, 1.6, .15), GL, { emissive: '#FFD27A', emissiveIntensity: .35 }, g, 0, 1.4, 2.16);             // витрина
    mesh(box(1, 2, .15), DK, {}, g, 1.9, 1.1, 2.19);                                                            // дверь
    for (let i = 0; i < 4; i++) mesh(box(1.5, .4, 1.4), i % 2 ? YEL : RED, {}, g, -2.2 + i * 1.5, 3.55, 2.65);  // навес-полоски
    mesh(new THREE.CylinderGeometry(.5, .45, 1.1, 10), '#9E9E9E', {}, g, 1.6, 1.8, 0);                         // шампур-гриль у окна
    mesh(new THREE.CylinderGeometry(.18, .18, .9, 8), '#FFCA28', { emissive: '#FFB300', emissiveIntensity: .25 }, g, 1.6, 2.4, 0); // мясо на шампуре
    return 5.0; }
  const BUILD = { 'дом': (g, r) => house(g, false, r), 'особняк': (g, r) => mansion(g, r), 'кузница': (g, r) => house(g, true, r), 'квартира': apartment, 'башня': tower, 'юрта': yurt, 'замок': castle, 'храм': mosque, 'магазин': shop, 'ресторан': restaurant, 'шаурмечная': kebab, 'мэрия': townhall, 'парк': g => house(g, false), 'школа': school, 'больница': hospital, 'ферма': farmBuild, 'участки': plots, 'сцена': stage };
  const FRONT = { 'замок': 5.6, 'мэрия': 5.2, 'храм': 4.4, 'квартира': 4, 'башня': 3.8 };

  // ---------- серия 4: флаги и здания по пожеланиям (арена, лётное поле, НЛО, торговый центр, кафе, салон, заправка, клуб, музей) ----------
  const FLAG_DRAW = {  // флаг рисуется только по стране, которую сам подписчик назвал
    'Саха': (c, w, h) => { c.fillStyle = '#4AA3DF'; c.fillRect(0, 0, w, h * .75); c.fillStyle = '#FFFFFF'; c.fillRect(0, h * .75, w, h / 12); c.fillStyle = '#D52B1E'; c.fillRect(0, h * .75 + h / 12, w, h / 12); c.fillStyle = '#2E9A3B'; c.fillRect(0, h * .75 + h / 6, w, h / 12);
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w / 2, h * .375, h * .27, 0, 6.283); c.fill(); },  // флаг Республики Саха (Якутия): голубое поле с белым солнцем, белая, красная, зелёная полосы
    'Россия': (c, w, h) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h / 3); c.fillStyle = '#0039A6'; c.fillRect(0, h / 3, w, h / 3); c.fillStyle = '#D52B1E'; c.fillRect(0, 2 * h / 3, w, h / 3); },
    'Кыргызстан': (c, w, h) => { c.fillStyle = '#E8112D'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFEF00'; c.beginPath(); c.arc(w / 2, h / 2, h * .3, 0, 6.283); c.fill(); c.fillStyle = '#E8112D'; c.beginPath(); c.arc(w / 2, h / 2, h * .17, 0, 6.283); c.fill(); },
    'Казахстан': (c, w, h) => { c.fillStyle = '#00AFCA'; c.fillRect(0, 0, w, h); const gold = '#FEC50C'; c.fillStyle = gold; c.strokeStyle = gold; c.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) { const y = h * (.06 + i * .15); c.beginPath(); c.moveTo(w * .02, y); c.quadraticCurveTo(w * .12, y + h * .03, w * .06, y + h * .06); c.quadraticCurveTo(w * .02, y + h * .09, w * .1, y + h * .12); c.stroke(); }  // орнамент у древка
      const cx = w * .55, cy = h * .36, r = h * .13; c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.fill();  // солнце с лучами
      for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; c.beginPath(); c.moveTo(cx + Math.cos(a - .09) * r * 1.1, cy + Math.sin(a - .09) * r * 1.1); c.lineTo(cx + Math.cos(a) * r * 1.65, cy + Math.sin(a) * r * 1.65); c.lineTo(cx + Math.cos(a + .09) * r * 1.1, cy + Math.sin(a + .09) * r * 1.1); c.fill(); }
      const ey = h * .76, ew = w * .2; c.beginPath(); c.moveTo(cx - ew, ey - h * .02); c.quadraticCurveTo(cx - ew * .5, ey - h * .12, cx, ey - h * .03); c.quadraticCurveTo(cx + ew * .5, ey - h * .12, cx + ew, ey - h * .02); c.quadraticCurveTo(cx + ew * .5, ey + h * .09, cx, ey + h * .07); c.quadraticCurveTo(cx - ew * .5, ey + h * .09, cx - ew, ey - h * .02); c.fill(); c.beginPath(); c.arc(cx, ey - h * .06, h * .03, 0, 6.283); c.fill(); },  // беркут под солнцем
    'Таджикистан': (c, w, h) => { c.fillStyle = '#CC0000'; c.fillRect(0, 0, w, h * .29); c.fillStyle = '#FFFFFF'; c.fillRect(0, h * .29, w, h * .42); c.fillStyle = '#006600'; c.fillRect(0, h * .71, w, h * .29); c.fillStyle = '#F8C300'; c.beginPath(); c.arc(w / 2, h / 2, h * .12, 0, 6.283); c.fill(); },
  };
  function flagAt(p, country, x, z, hgt = 4.5, y0 = 0) {  // y0 — высота основания (флагшток на крыше)
    const fn = FLAG_DRAW[country]; if (!fn) return;
    mesh(box(.12, hgt, .12), '#CFD8DC', {}, p, x, y0 + hgt / 2, z);
    const tex = canvasTex(128, 84, fn), cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.25), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .9 }));
    cloth.position.set(x + 1.0, y0 + hgt - .7, z); cloth.castShadow = true; p.add(cloth); mesh(new THREE.SphereGeometry(.12, 8, 6), '#FFD21F', {}, p, x, y0 + hgt + .05, z); }
  function arena(g) {
    mesh(box(14, .2, 9), '#4CAF50', {}, g, 0, .12, 0); mesh(box(.15, .05, 9), '#FFFFFF', {}, g, 0, .25, 0);
    for (const z of [-5.8, 5.8]) { mesh(box(17, 2.6, 2.6), '#CFD8DC', {}, g, 0, 1.3, z); mesh(box(17, .3, 2.8), '#E53935', {}, g, 0, 2.75, z); }
    for (const x of [-8.6, 8.6]) { mesh(box(2.4, 2.4, 9), '#CFD8DC', {}, g, x, 1.2, 0); mesh(box(2.6, .3, 9), '#E53935', {}, g, x, 2.55, 0); }
    for (const [x, z] of [[-8.8, -6.5], [8.8, -6.5], [-8.8, 6.5], [8.8, 6.5]]) { mesh(box(.2, 5.5, .2), '#90A4AE', {}, g, x, 2.75, z); mesh(box(1.1, .5, .3), '#FFF59D', { emissive: '#FFF176', emissiveIntensity: .8 }, g, x, 5.6, z); }
    return 6.2; }
  function airfield(g) {
    mesh(box(24, .1, 4.4), '#455A64', {}, g, 0, .06, 0); for (let i = -5; i <= 5; i++) mesh(box(1.3, .02, .22), '#FFFFFF', {}, g, i * 2, .13, 0);
    mesh(box(5, 2.4, 3.2), '#90A4AE', {}, g, -7, 1.2, -4.2); mesh(box(5.4, .3, 3.6), '#546E7A', {}, g, -7, 2.55, -4.2);
    const plane = new THREE.Group(); plane.position.set(2, .5, 0); g.add(plane);
    const body = mesh(new THREE.CapsuleGeometry(.4, 2.6, 4, 8), '#ECEFF1', {}, plane); body.rotation.z = Math.PI / 2;
    mesh(box(.8, .08, 3.6), '#E53935', {}, plane, .2, 0, 0); mesh(box(.5, .06, 1.3), '#E53935', {}, plane, -1.5, .1, 0); mesh(box(.5, .8, .08), '#E53935', {}, plane, -1.5, .5, 0);
    mesh(box(.08, 3, .08), '#B0BEC5', {}, g, 8, 1.5, 3.4); mesh(new THREE.ConeGeometry(.35, 1.3, 8), '#FF7043', {}, g, 8.6, 2.7, 3.4).rotation.z = -Math.PI / 2;
    return 3.2; }
  function ufoHome(g) {
    mesh(new THREE.CylinderGeometry(3.4, 3.6, .2, 24), '#78909C', {}, g, 0, .1, 0);
    for (const a of [0, 2.1, 4.2]) mesh(box(.2, 2.4, .2), '#607D8B', {}, g, Math.cos(a) * 1.6, 1.3, Math.sin(a) * 1.6);
    const s = mesh(new THREE.SphereGeometry(3, 24, 12), '#B0BEC5', { metalness: .6, roughness: .3 }, g, 0, 3.1, 0); s.scale.y = .28;
    mesh(new THREE.TorusGeometry(3, .12, 8, 28), '#76FF03', { emissive: '#76FF03', emissiveIntensity: .9 }, g, 0, 3.1, 0).rotation.x = Math.PI / 2;
    mesh(new THREE.SphereGeometry(1.3, 16, 10, 0, 6.283, 0, 1.6), '#80DEEA', { transparent: true, opacity: .55 }, g, 0, 3.45, 0);
    const d = person(''); d.scale.setScalar(.32); d.position.set(0, 3.35, .3); g.add(d); return 5.6; }
  function mall(g) {
    mesh(box(10, 3.8, 5), '#ECEFF1', {}, g, 0, 1.9, 0); mesh(box(10.4, .3, 5.4), '#E53935', {}, g, 0, 3.95, 0);
    mesh(box(8.4, 1.6, .12), '#80DEEA', { emissive: '#4DD0E1', emissiveIntensity: .35 }, g, 0, 1.5, 2.55); door(g, 0, .8, 2.56, 1.4, 1.6, '#455A64'); return 4.4; }
  function cafeB(g, wall = '#FFE0B2', awn = '#E53935') {
    mesh(box(4.4, 2.5, 3.4), wall, {}, g, 0, 1.25, 0); mesh(box(4.8, .2, 1.6), awn, {}, g, 0, 2.2, 2.3).rotation.x = .25; win(g, -1.3, 1.5, 1.72); win(g, 1.3, 1.5, 1.72); door(g, 0, .75, 1.72);
    for (const x of [-2.4, 2.4]) { mesh(new THREE.CylinderGeometry(.5, .5, .06, 10), '#FFFFFF', {}, g, x, .75, 3.4); mesh(box(.08, .75, .08), '#8D6E63', {}, g, x, .38, 3.4); } return 2.9; }
  function burger(g) {
    mesh(box(4.4, 2.3, 3.4), '#FFE0B2', {}, g, 0, 1.15, 0); mesh(new THREE.CylinderGeometry(2.5, 2.5, .35, 20), '#5D4037', {}, g, 0, 2.5, 0); mesh(new THREE.CylinderGeometry(2.6, 2.6, .18, 20), '#7CB342', {}, g, 0, 2.75, 0);
    mesh(new THREE.SphereGeometry(2.5, 20, 10, 0, 6.283, 0, 1.5708), '#E0A040', {}, g, 0, 2.85, 0); door(g, 0, .75, 1.72); win(g, -1.3, 1.4, 1.72); win(g, 1.3, 1.4, 1.72); return 5.4; }
  function iceShop(g) { const t = cafeB(g, '#F8BBD0', '#F06292');
    mesh(new THREE.ConeGeometry(.9, 2, 12), '#E0A060', {}, g, 0, 3.6, 0).rotation.x = Math.PI; mesh(new THREE.SphereGeometry(.85, 12, 10), '#F48FB1', {}, g, 0, 4.9, 0); mesh(new THREE.SphereGeometry(.6, 12, 10), '#FFFFFF', {}, g, 0, 5.7, 0); return 6.6; }
  function salon(g) {
    mesh(box(4, 2.6, 3.2), '#F8BBD0', {}, g, 0, 1.3, 0); mesh(box(4.3, .25, 3.5), '#AD1457', {}, g, 0, 2.7, 0); win(g, -1.2, 1.5, 1.62); door(g, 1, .75, 1.62);
    mesh(new THREE.CylinderGeometry(.18, .18, 1.3, 10), '#E53935', {}, g, -2.5, 1, 1.4); mesh(new THREE.CylinderGeometry(.19, .19, .3, 10), '#FFFFFF', {}, g, -2.5, 1.3, 1.4); return 3.2; }
  function gasStation(g) {
    mesh(box(6.4, .3, 3.8), '#E53935', {}, g, 0, 3.4, 0); for (const [x, z] of [[-2.8, -1.5], [2.8, -1.5], [-2.8, 1.5], [2.8, 1.5]]) mesh(box(.2, 3.3, .2), '#ECEFF1', {}, g, x, 1.65, z);
    for (const x of [-1, 1]) mesh(box(.5, 1.3, .5), '#FFC107', {}, g, x, .65, 0); mesh(box(2.6, 2, 2), '#ECEFF1', {}, g, -4.6, 1, -1.2); win(g, -4.6, 1.2, -.18); return 4.2; }
  function gameClub(g) {
    mesh(box(5, 2.8, 3.6), '#37474F', {}, g, 0, 1.4, 0); mesh(box(5.1, .14, 3.7), '#7C4DFF', { emissive: '#7C4DFF', emissiveIntensity: .9 }, g, 0, 2.85, 0);
    for (const x of [-1.5, 0, 1.5]) mesh(box(1, .7, .08), '#00E5FF', { emissive: '#00E5FF', emissiveIntensity: .8 }, g, x, 1.5, 1.85); door(g, 0, .7, 1.85, 1, 1.3, '#263238'); return 3.4; }
  function museum(g) {
    mesh(box(7, .4, 4.2), '#CFD8DC', {}, g, 0, .2, 0); mesh(box(6.2, 2.6, 3.4), '#FAFAFA', {}, g, 0, 1.7, 0);
    for (const x of [-2.5, -.8, .8, 2.5]) mesh(new THREE.CylinderGeometry(.28, .28, 2.6, 10), '#FFFFFF', {}, g, x, 1.7, 1.9);
    const r = roofPrism(6.8, 3.6, 1.4, '#A1887F'); r.rotation.y = Math.PI / 2; r.position.set(0, 3, 0); g.add(r); door(g, 0, 1.2, 1.72, 1.2, 1.7, '#5D4037'); return 5; }
  function arenaYurt(g) {  // большая арена в виде юрты: круглая стена с орнаментом, купол с тюндюком, красный/синий пояс
    mesh(new THREE.CylinderGeometry(10.5, 10.5, .2, 32), '#4CAF50', {}, g, 0, .1, 0);
    mesh(new THREE.CylinderGeometry(8, 8.2, 3.6, 32), '#F5F0E1', {}, g, 0, 1.9, 0);
    mesh(new THREE.CylinderGeometry(8.25, 8.25, .5, 32), '#E8112D', {}, g, 0, 2.7, 0); mesh(new THREE.CylinderGeometry(8.28, 8.28, .22, 32), '#1E5AA8', {}, g, 0, 2.05, 0);
    mesh(new THREE.ConeGeometry(8.6, 4.4, 32), '#FFFFFF', {}, g, 0, 5.9, 0);
    mesh(new THREE.TorusGeometry(1.6, .22, 8, 24), '#8D6E63', {}, g, 0, 8.05, 0).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(1.3, 1.3, .1, 20), '#B3E5FC', {}, g, 0, 8.05, 0);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .78; mesh(box(.2, 6.5, .2), '#90A4AE', {}, g, Math.cos(a) * 10, 3.25, Math.sin(a) * 10); mesh(box(1.1, .5, .3), '#FFF59D', { emissive: '#FFF176', emissiveIntensity: .8 }, g, Math.cos(a) * 10, 6.6, Math.sin(a) * 10); }
    door(g, 0, 1.3, 8.2, 2.2, 2.4, '#5D4037'); return 9.6; }
  function prokuratura(g) {  // здание закона: колонны, строгая крыша
    mesh(box(8, .4, 4.6), '#B0A89A', {}, g, 0, .2, 0); mesh(box(7, 3, 3.8), '#D7CFC0', {}, g, 0, 1.9, 0);
    for (const x of [-3, -1.8, -.6, .6, 1.8, 3]) mesh(new THREE.CylinderGeometry(.3, .3, 3, 10), '#F5F0E6', {}, g, x, 1.9, 2.15);
    const r = roofPrism(7.6, 4.2, 1.5, '#37474F'); r.rotation.y = Math.PI / 2; r.position.set(0, 3.4, 0); g.add(r); door(g, 0, 1.3, 1.95, 1.3, 1.8, '#3E2723'); return 5.4; }
  function publicCouncil(g) {  // круглый зал общественного совета с куполом
    mesh(new THREE.CylinderGeometry(4.2, 4.4, .3, 24), '#CFD8DC', {}, g, 0, .15, 0); mesh(new THREE.CylinderGeometry(3.6, 3.6, 3, 24), '#ECEFF1', {}, g, 0, 1.8, 0);
    mesh(new THREE.SphereGeometry(3.7, 24, 12, 0, 6.283, 0, 1.5708), '#4FC3F7', { transparent: true, opacity: .75 }, g, 0, 3.3, 0);
    for (let i = 0; i < 8; i++) { const a = i * .7854; mesh(new THREE.CylinderGeometry(.22, .22, 3, 8), '#FFFFFF', {}, g, Math.cos(a) * 3.9, 1.8, Math.sin(a) * 3.9); }
    door(g, 0, 1.2, 3.65, 1.4, 1.8, '#5D4037'); return 7; }
  Object.assign(BUILD, { 'прокуратура': prokuratura, 'совет': publicCouncil });
  function police(g) {  // полицейский участок: синий корпус, мигалка
    mesh(box(5.6, 3, 3.6), '#2F5FA8', {}, g, 0, 1.5, 0); mesh(box(5.8, .35, 3.8), '#ECEFF1', {}, g, 0, 3.15, 0); mesh(box(5.7, .3, 3.7), '#E53935', {}, g, 0, 2.2, 0);
    mesh(new THREE.SphereGeometry(.28, 10, 8), '#2979FF', { emissive: '#2979FF', emissiveIntensity: 1 }, g, -.5, 3.6, 0); mesh(new THREE.SphereGeometry(.28, 10, 8), '#FF1744', { emissive: '#FF1744', emissiveIntensity: 1 }, g, .5, 3.6, 0);
    win(g, -1.8, 1.2, 1.82); win(g, 1.8, 1.2, 1.82); door(g, 0, .8, 1.82, 1.1, 1.6, '#263238'); return 4.2; }
  function theatre(g) {  // большой театр: колоннада, арочная крыша, красный занавес в дверях
    mesh(box(10, .5, 5.6), '#CFD8DC', {}, g, 0, .25, 0); mesh(box(9, 4, 4.4), '#F3E3C8', {}, g, 0, 2.5, 0);
    for (const x of [-4, -2.4, -.8, .8, 2.4, 4]) mesh(new THREE.CylinderGeometry(.32, .32, 4, 10), '#FFFFFF', {}, g, x, 2.5, 2.5);
    const arch = mesh(new THREE.CylinderGeometry(2.6, 2.6, 9.4, 18, 1, false, 0, Math.PI), '#B71C1C', {}, g, 0, 4.5, 0); arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.scale.set(1, 1, 1.5);
    mesh(box(2.2, 2.6, .12), '#B71C1C', {}, g, 0, 1.8, 2.3); mesh(box(2.4, .2, .16), '#FFC107', {}, g, 0, 3.2, 2.32); return 8; }
  Object.assign(BUILD, { 'полиция': police, 'театр': theatre });
  function sakhaTheatre(g) {  // Саха театр «Олонхо»: бревенчатый зал-урасы с конической крышей и двумя сэргэ (резные коновязные столбы)
    mesh(new THREE.CylinderGeometry(5, 5.2, .3, 24), '#CFD8DC', {}, g, 0, .15, 0);
    mesh(new THREE.CylinderGeometry(4.3, 4.4, 3.4, 24), '#8D6E63', {}, g, 0, 2, 0); mesh(new THREE.CylinderGeometry(4.45, 4.45, .35, 24), '#4E342E', {}, g, 0, 2.9, 0); mesh(new THREE.CylinderGeometry(4.45, 4.45, .35, 24), '#D7CCC8', {}, g, 0, 1.2, 0);
    mesh(new THREE.ConeGeometry(5.2, 3.8, 24), '#6D4C41', {}, g, 0, 5.6, 0); mesh(new THREE.CylinderGeometry(.9, .9, .18, 16), '#FFFFFF', {}, g, 0, 7.6, 0); mesh(new THREE.CylinderGeometry(.18, .18, 1, 8), '#FFC107', {}, g, 0, 8, 0);
    for (const x of [-2.4, 2.4]) { mesh(new THREE.CylinderGeometry(.22, .26, 4.6, 8), '#5D4037', {}, g, x, 2.3, 5.4); for (const y of [1.2, 2.4, 3.6]) mesh(new THREE.TorusGeometry(.3, .07, 6, 12), '#FFC107', {}, g, x, y, 5.4).rotation.x = Math.PI / 2; mesh(box(.9, .22, .22), '#5D4037', {}, g, x, 4.7, 5.4); }
    door(g, 0, 1.3, 4.35, 1.8, 2.4, '#3E2723'); return 9; }
  Object.assign(BUILD, { 'театр-саха': sakhaTheatre });
  Object.assign(BUILD, { 'арена-юрта': arenaYurt });
  // серия 5: башни и общественные здания по пожеланиям добриков (простые формы, подпись даёт вывеска ориентира)
  const frust = (g, r1, r2, h, y, col) => { const m = mesh(new THREE.CylinderGeometry(r2, r1, h, 4), col, {}, g, 0, y + h / 2, 0); m.rotation.y = Math.PI / 4; return m; };
  function eiffel(g) { const c = '#5A4A3A'; frust(g, 3.2, 2, 4, 0, c); frust(g, 2, 1, 4, 4, c); frust(g, 1, .25, 5, 8, c); mesh(box(3.4, .3, 3.4), '#7A6A58', {}, g, 0, 4, 0); mesh(box(2.2, .3, 2.2), '#7A6A58', {}, g, 0, 8, 0); mesh(new THREE.CylinderGeometry(.05, .05, 2, 5), '#888', {}, g, 0, 14, 0); return 15; }
  function baiterek(g) { const gold = '#D9A520'; for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) { const m = mesh(new THREE.CylinderGeometry(.12, .2, 8, 6), '#E8E1CF', {}, g, x * .6, 4, z * .6); m.rotation.z = -x * .06; m.rotation.x = z * .06; }
    mesh(new THREE.CylinderGeometry(.35, .5, 10, 10), '#F3EEE0', {}, g, 0, 5, 0); mesh(new THREE.SphereGeometry(2, 18, 14), gold, { metalness: .6, roughness: .35 }, g, 0, 11, 0); mesh(new THREE.CylinderGeometry(.08, .08, 3, 6), gold, {}, g, 0, 14, 0); return 15.5; }
  function station(g) { mesh(box(9, 3, 4), '#EADBB8', {}, g, 0, 1.5, 0); const rf = mesh(new THREE.CylinderGeometry(2.4, 2.4, 9.2, 14, 1, false, 0, Math.PI), '#7B5E57', {}, g, 0, 3, 0); rf.rotation.z = Math.PI / 2; rf.rotation.y = Math.PI / 2; rf.scale.set(1, 1, .55);
    mesh(new THREE.CylinderGeometry(.7, .7, .15, 16), '#FFFFFF', {}, g, 0, 3.6, 2.05).rotation.x = Math.PI / 2; mesh(box(9, .15, 3), '#9E9E9E', {}, g, 0, .08, 3.8);
    for (const x of [-.7, .7]) mesh(box(.12, .1, 12), '#37474F', {}, g, x * 3, .15, 6); door(g, 0, 1, 2.02, 1.6, 2, '#5D4037'); return 5.2; }
  function botgarden(g) { mesh(new THREE.CylinderGeometry(4, 4.2, .5, 20), '#CFC6B4', {}, g, 0, .25, 0); mesh(new THREE.SphereGeometry(3.6, 20, 12, 0, 6.3, 0, 1.57), '#B7E6F2', { transparent: true, opacity: .55 }, g, 0, .5, 0);
    for (let i = 0; i < 5; i++) mesh(new THREE.IcosahedronGeometry(.8, 0), ['#43A047', '#66BB6A', '#2E7D32'][i % 3], {}, g, Math.cos(i * 1.26) * 1.8, 1.2, Math.sin(i * 1.26) * 1.8);
    for (let i = 0; i < 6; i++) mesh(new THREE.IcosahedronGeometry(.3, 0), ['#F48FB1', '#FFD54F', '#E57373'][i % 3], {}, g, Math.cos(i * 1.05 + .3) * 2.9, .75, Math.sin(i * 1.05 + .3) * 2.9); return 4.6; }
  // серия 6: новые здания по просьбам; формы не повторяют прежние (гимназия с портиком, школа буквой П, круглый зал, кекс на крыше, колоннада с монетой, вышка, серый дом в три этажа)
  const cyl = (rt, rb, h, n = 12) => new THREE.CylinderGeometry(rt, rb, h, n);
  function hotel(g) {  // Гранд-отель: высокий корпус со стеклом, подиум с бассейнами у реки, пальмы, вход с колоннами
    const glass = () => new THREE.MeshStandardMaterial({ map: winTex(6, 14, '#7FC8EA', '#FFF6D8'), roughness: .35, metalness: 0, emissive: '#5B8FA8', emissiveIntensity: .3 });  // без металлика: без env-карты он темнел до черного
    mesh(box(22, 1.2, 16), '#E8D9B8', {}, g, 0, .6, 0);  // подиум
    mesh(box(20, 4, 14), '#F6EBD2', {}, g, 0, 3.2, 0); mesh(box(20.4, .3, 14.4), '#B89B72', {}, g, 0, 5.4, 0);
    mesh(box(12, 26, 9), glass(), {}, g, 0, 18.4, -3);  // главный корпус
    mesh(box(7, 18, 7), glass(), {}, g, -8, 12.4, -2); mesh(box(7, 14, 7), glass(), {}, g, 8, 10.4, -2);  // крылья
    mesh(box(12.6, .5, 9.6), '#ECEFF1', {}, g, 0, 31.6, -3); mesh(box(7.6, .5, 7.6), '#ECEFF1', {}, g, -8, 22, -2); mesh(box(7.6, .5, 7.6), '#ECEFF1', {}, g, 8, 17.7, -2);
    const pool = (x, y, z, w, d, lit) => { mesh(box(w + .6, .25, d + .6), '#F5F1E8', {}, g, x, y, z); mesh(box(w, .3, d), new THREE.MeshStandardMaterial({ color: '#2AB7E0', emissive: '#0E6F96', emissiveIntensity: lit ? .5 : .25, roughness: .05, metalness: .1 }), {}, g, x, y + .05, z); };
    pool(0, 31.95, -3, 8.4, 4.6, true); for (const sz of [-1, 1]) mesh(box(11.6, .7, .1), '#CFE8F2', { transparent: true, opacity: .55 }, g, 0, 32.4, -3 + sz * 4.5); for (const sx of [-1, 1]) mesh(box(.1, .7, 9), '#CFE8F2', { transparent: true, opacity: .55 }, g, sx * 5.8, 32.4, -3);  // бассейн на крыше со стеклянным ограждением
    for (const x of [-3, -1, 1, 3]) mesh(box(.8, .18, 1.6), '#FFFFFF', {}, g, x, 32.2, -6.8); for (const x of [-4.8, 4.8]) { mesh(cyl(.35, .4, .5, 8), '#8D6E63', {}, g, x, 32.3, -6.9); mesh(new THREE.IcosahedronGeometry(.55, 1), '#7CC243', {}, g, x, 33, -6.9); }  // шезлонги и кадки
    mesh(box(20, .15, 6), '#C9A374', {}, g, 0, .1, 9.5);  // терраса у реки
    pool(-5, .2, 9.8, 7, 3.6); pool(5, .2, 9.8, 7, 3.6); mesh(box(3, .14, 6.4), '#E8DCC8', {}, g, 0, .14, 9.8);  // два бассейна и дорожка к входу
    for (const x of [-5, 5]) for (const dx of [-2, 0, 2]) mesh(new THREE.ConeGeometry(.14, .9, 6), '#CFF3FF', { transparent: true, opacity: .75, emissive: '#7FD8FF', emissiveIntensity: .4 }, g, x + dx, .8, 9.8);  // фонтанчики
    mesh(box(14, 3, .12), '#FFD58A', { emissive: '#FFB648', emissiveIntensity: .7 }, g, 0, 2.7, 7.08); for (let x = -6; x <= 6; x += 2) mesh(box(.14, 3, .18), '#EDE6D6', {}, g, x, 2.7, 7.12);  // стеклянное лобби
    for (const sx of [-1, 1]) { mesh(box(7, .7, .8), '#4E8F3A', {}, g, sx * 5.5, .45, 12.4); for (let i = 0; i < 6; i++) mesh(new THREE.IcosahedronGeometry(.22, 0), i % 2 ? '#F48FB1' : '#FFFFFF', {}, g, sx * (2.8 + i * 1.05), .9, 12.4);  // изгородь с цветами
      mesh(cyl(.07, .09, 2.6, 6), '#2F3437', {}, g, sx * 2.4, 1.3, 12.5); mesh(new THREE.SphereGeometry(.22, 8, 6), '#FFE2A0', { emissive: '#FFC14D', emissiveIntensity: 1.2 }, g, sx * 2.4, 2.7, 12.5); }  // фонари у дорожки
    for (const [x, z] of [[-10.6, 7], [10.6, 7], [-10.6, 11.4], [10.6, 11.4]]) { mesh(cyl(.2, .25, 2, 6), '#8D6E63', {}, g, x, 1, z); mesh(new THREE.IcosahedronGeometry(1.4, 1), '#7CC243', {}, g, x, 2.9, z); }  // круглые деревья
    const sign = new THREE.Mesh(box(9, 1.6, .2), new THREE.MeshStandardMaterial({ map: canvasTex(1024, 180, (c, w, h) => { c.fillStyle = '#1d2340'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFD21F'; c.textAlign = 'center'; c.font = '900 118px "Arial Black",Arial'; c.fillText('ГРАНД-ОТЕЛЬ', w / 2, 138); }) }));
    sign.position.set(0, 4.6, 7.2); g.add(sign);
    door(g, 0, .9, 7.06, 3, 1.8, '#37474F'); for (const x of [-6, 6]) mesh(cyl(.4, .4, 4, 10), '#FFFFFF', {}, g, x, 2, 8);
    for (let i = -4; i <= 4; i++) for (const y of [8, 11, 14, 17, 20, 23, 26]) win(g, i * 1.1, y, 4.6 + 0 * i);  // окна фасада
    return 32; }
  function parking(g) {  // VIP-парковка Гранд-отеля: 5 открытых ярусов по 40 мест = 200 машин; машины, разметка — инстансами
    const LV = 5, H = 3, xs = [...Array(10)].map((_, i) => -10.35 + i * 2.3), zs = [-9.2, -4.6, 4.6, 9.2], cars = [], marks = [];
    for (let lv = 0; lv < LV; lv++) { const y = lv * H; mesh(box(23, .35, 24.4), '#C9C5BC', {}, g, 0, y + .18, 0);
      if (lv) { for (const sz of [-1, 1]) mesh(box(23, .9, .2), '#E6E1D6', {}, g, 0, y + .8, sz * 12.1); for (const sx of [-1, 1]) mesh(box(.2, .9, 24.4), '#E6E1D6', {}, g, sx * 11.4, y + .8, 0); }
      for (const z of zs) { for (const x of xs) cars.push([x, y + .35, z, z > 0 ? Math.PI : 0]); for (let i = 0; i <= 10; i++) marks.push([-11.5 + i * 2.3, y + .37, z]); } }
    for (const x of [-11.3, 0, 11.3]) for (const z of [-12, 0, 12]) if (x || z) mesh(box(.5, LV * H, .5), '#B8B2A6', {}, g, x, LV * H / 2, z);
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const inst = (geo, m, list, f) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((c, i) => { f(c, i); im.setMatrixAt(i, M4.compose(V, Q, S3)); }); im.castShadow = im.receiveShadow = true; g.add(im); return im; };
    inst(box(.12, .02, 4.4), mat('#F5F5F5'), marks, ([x, y, z]) => { V.set(x, y, z); Q.identity(); S3.set(1, 1, 1); });
    const VIPC = ['#26282E', '#C9CDD3', '#F4F4F2', '#5A6070', '#1F3D78', '#8E1B2A', '#E8E4DA', '#2E5E4E'];
    if (opts.cars) {  // настоящие машины: 3 модели, каждая часть (кузов, стёкла, колёса, фары) — одним InstancedMesh на все места
      const groups = { sedan: [], suv: [], coupe: [] }; cars.forEach(([x, y, z, r], i) => groups[i % 3 === 0 ? 'suv' : i % 7 === 0 ? 'coupe' : 'sedan'].push([x, y, z, r, new THREE.Color(VIPC[(i * 7 + (i >> 3)) % VIPC.length])]));
      for (const k in groups) { const list = groups[k]; if (!list.length) continue; opts.cars[k].updateMatrixWorld(true);
        opts.cars[k].traverse(me => { if (!me.isMesh) return; const geo = me.geometry.clone().applyMatrix4(me.matrixWorld), isBody = me.material.name === 'Body', mt = isBody ? new THREE.MeshStandardMaterial({ color: '#FFFFFF', metalness: .55, roughness: .22 }) : me.material;
          const im = new THREE.InstancedMesh(geo, mt, list.length); list.forEach(([x, y, z, r, c], i) => { M4.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, Math.PI / 2 + r), S3.set(1, 1, 1)); im.setMatrixAt(i, M4); if (isBody) im.setColorAt(i, c); }); im.castShadow = true; g.add(im); }); }
      g.userData.cars = cars; return (LV - 1) * H + 3.5; }
    const VIP = ['#26282E', '#C9CDD3', '#F4F4F2', '#5A6070', '#1F3D78', '#8E1B2A', '#E8E4DA', '#2E5E4E'], suv = i => i % 3 === 0;
    const body = inst(box(2, .62, 4.4), new THREE.MeshStandardMaterial({ color: '#FFFFFF', metalness: .15, roughness: .3 }), cars, ([x, y, z, r], i) => { V.set(x, y + (suv(i) ? .38 : .32), z); Q.setFromAxisAngle(Y, r); S3.set(1, suv(i) ? 1.25 : 1, 1); });
    const up = i => suv(i) ? 1.36 : 1.08, col = i => new THREE.Color(VIP[(i * 7 + (i >> 3)) % VIP.length]);  // машина: кузов, стёкла по кругу, крыша цвета кузова, колёса
    cars.forEach((_, i) => body.setColorAt(i, col(i)));
    inst(box(1.66, .34, suv(0) ? 2.3 : 2.1), new THREE.MeshStandardMaterial({ color: '#22303F', metalness: .3, roughness: .1 }), cars, ([x, y, z, r], i) => { V.set(x, y + up(i) - .02, z + (suv(i) ? 0 : (r ? .2 : -.2))); Q.setFromAxisAngle(Y, r); S3.set(1, 1, suv(i) ? 1.3 : 1); });
    const roof = inst(box(1.56, .12, 1.95), new THREE.MeshStandardMaterial({ color: '#FFFFFF', metalness: .15, roughness: .3 }), cars, ([x, y, z, r], i) => { V.set(x, y + up(i) + .2, z + (suv(i) ? 0 : (r ? .2 : -.2))); Q.setFromAxisAngle(Y, r); S3.set(1, 1, suv(i) ? 1.3 : 1); });
    cars.forEach((_, i) => roof.setColorAt(i, col(i)));
    inst(box(2.08, .5, .72), mat('#1A1A1A'), cars.flatMap(c => [[...c, 1.4], [...c, -1.4]]), ([x, y, z, r, a]) => { V.set(x, y + .25, z + a); Q.setFromAxisAngle(Y, r); S3.set(1, 1, 1); });
    for (const [x, z] of [[-10.8, -11.5], [10.8, -11.5], [-10.8, 11.5], [10.8, 11.5]]) { mesh(cyl(.07, .09, 2.4, 6), '#2F3437', {}, g, x, (LV - 1) * H + 1.55, z); mesh(new THREE.SphereGeometry(.24, 8, 6), '#FFE2A0', { emissive: '#FFC14D', emissiveIntensity: 1.2 }, g, x, (LV - 1) * H + 2.6, z); }
    g.userData.cars = cars;  // для роликов: ники на VIP-машинах
    return (LV - 1) * H + 3.5; }
  function gymnasium(g) { mesh(box(10, 4.2, 4), '#F4D58D', {}, g, 0, 2.1, 0); mesh(box(10.4, .3, 4.4), '#8D6E63', {}, g, 0, 4.35, 0); mesh(box(3.6, 5.4, 4.8), '#F8E3A8', {}, g, 0, 2.7, 0);
    mesh(new THREE.ConeGeometry(2.9, 1.6, 4), '#B5543C', {}, g, 0, 6.2, 0).rotation.y = Math.PI / 4; for (const x of [-1.3, -.45, .45, 1.3]) mesh(cyl(.16, .18, 4), '#FFFFFF', {}, g, x, 2, 2.55);
    mesh(cyl(.55, .55, .08, 20), '#FFFFFF', {}, g, 0, 4.7, 2.42).rotation.x = Math.PI / 2; for (const x of [-4, -2.8, 2.8, 4]) for (const y of [1.4, 3.1]) win(g, x, y, 2.03); door(g, 0, 1, 2.42, 1.2, 2, '#5D4037'); return 7.2; }
  function school67(g) { mesh(box(8, 3.4, 3.4), '#C8553D', {}, g, 0, 1.7, -.6); for (const x of [-3.4, 3.4]) mesh(box(2.4, 3.4, 5.4), '#D2664B', {}, g, x, 1.7, .4); mesh(box(8.6, .3, 4), '#3A57C4', {}, g, 0, 3.55, -.6); for (const x of [-3.4, 3.4]) mesh(box(2.8, .3, 5.8), '#3A57C4', {}, g, x, 3.55, .4);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshStandardMaterial({ map: canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h); c.fillStyle = '#3A57C4'; c.textAlign = 'center'; c.font = '900 120px "Arial Black",Arial'; c.fillText('67', w / 2, 122); }) })); pl.position.set(0, 2.4, 1.12); g.add(pl);
    door(g, 0, .9, 1.12, 1.2, 1.8, '#5D4037'); for (const x of [-3.4, 3.4]) for (const y of [1.3, 2.6]) win(g, x, y, 3.12); return 4; }
  function danceHall(g) { mesh(cyl(3.4, 3.6, 3, 16), '#F6E7C8', {}, g, 0, 1.5, 0); mesh(new THREE.ConeGeometry(4.1, 2.6, 16), '#C62828', {}, g, 0, 4.3, 0); mesh(new THREE.SphereGeometry(.35, 10, 8), '#FFD21F', { metalness: .6 }, g, 0, 5.8, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; if (Math.abs(Math.sin(a)) < .3 && Math.cos(a) > 0) continue; const m = mesh(box(.9, 1.7, .12), '#5D4037', {}, g, Math.sin(a) * 3.5, 1.5, Math.cos(a) * 3.5); m.rotation.y = a; }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; mesh(box(.5, .5, .1), i % 2 ? '#FFFFFF' : '#2E7D32', {}, g, Math.sin(a) * 3.55, 2.85, Math.cos(a) * 3.55).rotation.y = a; } door(g, 0, .9, 3.56, 1.3, 1.8, '#C62828'); return 6.2; }
  function bakery(g) { mesh(box(4.6, 2.8, 3.6), '#F8BBD0', {}, g, 0, 1.4, 0); mesh(box(5, .25, 4), '#FFFFFF', {}, g, 0, 2.92, 0); mesh(box(4.8, .15, 1.3), '#FFFFFF', {}, g, 0, 2.2, 2.3).rotation.x = .3;
    mesh(cyl(1.25, .9, 1, 14), '#D7A86E', {}, g, 0, 3.55, 0); const cr = mesh(new THREE.SphereGeometry(1.3, 14, 10), '#FFF6F0', {}, g, 0, 4.25, 0); cr.scale.y = .7; mesh(new THREE.SphereGeometry(.28, 10, 8), '#D62839', {}, g, 0, 5.25, 0);
    for (let i = 0; i < 6; i++) mesh(box(.12, .12, .3), ['#FFD21F', '#4FC3F7', '#66BB6A'][i % 3], {}, g, Math.cos(i * 1.05) * .8, 4.75, Math.sin(i * 1.05) * .8); door(g, -1.2, .8, 1.82, .9, 1.6, '#AD5D7D'); win(g, 1, 1.4, 1.82); return 5.6; }
  // ---- здания серии 9 по просьбам добриков ----
  const flagTex = fn => new THREE.MeshBasicMaterial({ map: canvasTex(192, 120, (c, w, h) => fn(c, w, h)), side: THREE.DoubleSide });
  const flagKZ = () => flagTex((c, w, h) => { c.fillStyle = '#00AFCA'; c.fillRect(0, 0, w, h); c.fillStyle = '#FEC50C'; c.beginPath(); c.arc(w / 2, h / 2, 26, 0, 6.3); c.fill(); });
  const flagUZ = () => flagTex((c, w, h) => { c.fillStyle = '#1EB53A'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFFFFF'; c.fillRect(0, h * .3, w, h * .4); c.fillStyle = '#0099B5'; c.fillRect(0, 0, w, h * .3); c.fillStyle = '#CE1126'; c.fillRect(0, h * .3, w, 4); c.fillRect(0, h * .7 - 4, w, 4); });
  function villa(g, wall, roof, fl = 2, wd = 5.6) { const h = fl * 2.1; mesh(box(wd + 1, .3, 5.4), '#B8B2A6', {}, g, 0, .15, 0); mesh(box(wd, h, 4), wall, {}, g, 0, .3 + h / 2, 0);
    const rf = mesh(new THREE.ConeGeometry(wd * .78, 1.8, 4), roof, {}, g, 0, .3 + h + .9, 0); rf.rotation.y = Math.PI / 4; rf.scale.z = .75;
    for (let f = 0; f < fl; f++) for (const x of [-1.8, 1.8]) win(g, x, 1.4 + f * 2.1, 2.03); door(g, 0, 1.1, 2.03, .95, 1.6, '#6D4C41'); return h + 2.1; }
  function pool(g, x, z, w = 3.6, d = 2.2) { mesh(box(w + .5, .12, d + .5), '#FFFFFF', {}, g, x, .06, z); mesh(box(w, .14, d), '#3EC8F2', { emissive: '#1B9FD4', emissiveIntensity: .7 }, g, x, .1, z); }
  function critter(g, col, x, z, s = 1, ry = 0) { const a = new THREE.Group(); a.position.set(x, 0, z); a.rotation.y = ry; a.scale.setScalar(s); g.add(a); mesh(box(1.1, .6, .55), col, {}, a, 0, .55, 0); mesh(box(.42, .4, .4), col, {}, a, .6, .78, 0); for (const [lx, lz] of [[-.4, -.2], [-.4, .2], [.4, -.2], [.4, .2]]) mesh(box(.14, .3, .14), col, {}, a, lx, .15, lz); return a; }
  function samolet(g) { const W = '#F5F7FA', R = '#D62839'; mesh(box(9.6, .3, 6), '#9AA3AD', {}, g, 0, .15, 0);
    mesh(cyl(1.7, 1.7, 8, 18), W, {}, g, 0, 2.1, 0).rotation.z = Math.PI / 2; mesh(new THREE.ConeGeometry(1.7, 2.2, 18), W, {}, g, 5.1, 2.1, 0).rotation.z = -Math.PI / 2;
    mesh(new THREE.SphereGeometry(.75, 10, 8, 0, 6.3, 0, 1.5), '#5DA9E9', { metalness: .3, roughness: .2 }, g, 4.1, 3.0, 0);
    mesh(box(2.2, .15, 7.4), R, {}, g, .4, 1.7, 0); mesh(box(1.5, 2.2, .2), R, {}, g, -4, 3.9, 0); mesh(box(1.1, .12, 3.2), R, {}, g, -4, 2.9, 0);
    for (const z of [-2.4, 2.4]) mesh(cyl(.42, .42, 1.5, 10), '#B0B7C0', {}, g, .9, 1.25, z).rotation.z = Math.PI / 2;
    for (let i = -3; i <= 3; i++) mesh(box(.5, .5, .06), '#FFE7A0', { emissive: '#FFC94D', emissiveIntensity: .55 }, g, i * 1.05 + .3, 2.55, 1.68);
    mesh(box(8, .35, .05), '#3A57C4', {}, g, 0, 1.85, 1.69); door(g, -.6, 1.25, 1.5, .95, 1.5, '#3A57C4'); return 5.1; }
  function ananas(g) { const tex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#F6C90E'; c.fillRect(0, 0, w, h); c.strokeStyle = '#B98900'; c.lineWidth = 3; for (let i = -h; i < w + h; i += 22) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } });
    mesh(box(6.2, .3, 6.2), '#B8B2A6', {}, g, 0, .15, 0); const b = mesh(new THREE.SphereGeometry(2.6, 20, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: .7 }), {}, g, 0, 3.7, 0); b.scale.y = 1.45;
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, c = mesh(new THREE.ConeGeometry(.5, i ? 2.4 : 3, 5), i % 2 ? '#2E8B3E' : '#3FA24A', {}, g, Math.cos(a) * .7 * (i ? 1 : 0), 8.3 + (i ? 0 : .4), Math.sin(a) * .7 * (i ? 1 : 0)); if (i) { c.rotation.z = Math.cos(a) * .6; c.rotation.x = -Math.sin(a) * .6; } }
    win(g, -.9, 3.9, 2.45); win(g, .9, 3.9, 2.45); win(g, -.9, 5.4, 2.2); win(g, .9, 5.4, 2.2); door(g, 0, 1.0, 1.9, .95, 1.5, '#6D4C41'); return 9.8; }
  function airport(g) { mesh(box(12, .25, 7.5), '#9AA3AD', {}, g, 0, .12, .6); mesh(box(11, 2.2, 3.4), '#ECEFF1', {}, g, 0, 1.35, -1.6); mesh(box(11, 1.5, .1), '#7FC8EA', { emissive: '#3FA7D6', emissiveIntensity: .4 }, g, 0, 1.3, .12); mesh(box(11.6, .3, 4.2), '#3A57C4', {}, g, 0, 2.6, -1.4);
    mesh(cyl(.5, .7, 5, 10), '#F5F5F5', {}, g, 4.8, 2.7, -3); mesh(cyl(1, .75, .9, 10), '#9FE8FF', { emissive: '#3fd0ff', emissiveIntensity: .5 }, g, 4.8, 5.6, -3); mesh(new THREE.ConeGeometry(1.1, .8, 10), '#D62839', {}, g, 4.8, 6.5, -3);
    mesh(new THREE.PlaneGeometry(4.4, .8), new THREE.MeshBasicMaterial({ map: canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#3A57C4'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFFFFF'; c.font = '900 64px Arial'; c.textAlign = 'center'; c.fillText('АЭРОПОРТ', w / 2, 70); }) }), {}, g, 0, 3.3, .72);
    mesh(box(11.2, .08, 2.6), '#3A3F47', {}, g, 0, .27, 3.4); for (let i = 0; i < 6; i++) mesh(box(1, .02, .12), '#FFFFFF', {}, g, -4.6 + i * 1.85, .33, 3.4);
    const pl = airplane('#3A57C4'); pl.scale.setScalar(.55); pl.position.set(-2.8, .75, 3.4); pl.rotation.y = Math.PI / 2; g.add(pl);
    for (const [x, fm] of [[-5.4, flagKZ()], [5.4, flagUZ()]]) { mesh(cyl(.05, .05, 4.2, 6), '#CFD8DC', {}, g, x, 2.1, 2.2); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.05), fm); f.position.set(x + .85, 3.6, 2.2); g.add(f); }
    door(g, 0, .85, .25, 1.4, 1.5, '#3A57C4'); return 7.2; }
  function pigHouse(g) { const h = villa(g, '#FFF3E0', '#F48FB1', 2, 5); mesh(box(4.4, .08, 2.6), '#8D6E63', {}, g, 5.6, .06, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; if (i % 2) continue; } for (const [x, z, w, d] of [[5.6, -1.3, 4.4, .12], [5.6, 1.3, 4.4, .12], [7.8, 0, .12, 2.6], [3.4, 0, .12, 2.6]]) mesh(box(w, .7, d), '#A1887F', {}, g, x, .5, z);
    [[4.8, -.4], [6, .5], [5.4, .1]].forEach(([x, z], i) => { const p = critter(g, '#F8BBD0', x, z, .8, i); mesh(box(.2, .15, .25), '#EC8CAE', {}, p, .9, .72, 0); }); return h; }
  function capyHouse(g) { const h = villa(g, '#FFF8E1', '#FF8A1F', 2, 5); pool(g, 0, 4.4, 4.2, 2.4);
    const cp = critter(g, '#8B5A2B', 0, 4.4, 1.2, 1.5); cp.position.y = .22; mesh(new THREE.SphereGeometry(.2, 10, 8), '#FF8A1F', {}, cp, .62, 1.15, 0); mesh(new THREE.TorusGeometry(.9, .22, 8, 20), '#FF8A1F', {}, g, 0, .28, 4.4).rotation.x = Math.PI / 2; return h; }
  function whiteHouse(g) { const h = villa(g, '#FFFFFF', '#CFD8DC', 3, 6); pool(g, -4.6, 1.4, 2.6, 4); for (let i = 0; i < 4; i++) { mesh(box(1.2, .3, 3.2), '#6D4C2A', {}, g, 4.6 + (i % 2) * 1.4, .15, -.6 + (i >> 1) * 0); }
    for (let i = 0; i < 2; i++) { mesh(box(1.2, .3, 3.4), '#6D4C2A', {}, g, 4.4 + i * 1.5, .17, .2); for (let k = 0; k < 4; k++) mesh(new THREE.SphereGeometry(.2, 6, 5), ['#E53935', '#43A047', '#FDD835', '#FB8C00'][k], {}, g, 4.4 + i * 1.5, .5, -.9 + k * .75); } return h; }
  function blackMansion(g) { const h = 4.6; mesh(box(6.6, .3, 5.6), '#2B2B30', {}, g, 0, .15, 0); mesh(box(5.6, h, 4), '#1B1B1F', {}, g, 0, .3 + h / 2, 0); mesh(box(6, .3, 4.4), '#111114', {}, g, 0, .3 + h + .15, 0);
    for (const y of [1.5, 3.4]) for (const x of [-1.8, 1.8]) mesh(box(1.1, .9, .08), '#6FA8DC', { emissive: '#4B84B8', emissiveIntensity: .5 }, g, x, y, 2.03); door(g, 0, 1.1, 2.03, 1, 1.7, '#C9A227'); pool(g, 5.2, 0, 2.2, 4.2);
    mesh(box(1.8, .6, 3.6), '#101012', {}, g, -4.4, .6, 2.8); mesh(box(1.5, .45, 1.8), '#1B2430', { metalness: .3 }, g, -4.4, 1.1, 2.7); const d = critter(g, '#241A12', -3.2, -2.2, 1, 2.6); mesh(box(.5, .2, .3), '#B8742D', {}, d, .65, .62, 0); return h + 1; }
  function catHouse(g) { const O = '#F08A24', Wh = '#FFF3E0'; mesh(box(7, .3, 5.6), '#B8B2A6', {}, g, 0, .15, 0); mesh(box(5.2, 3.4, 3.8), O, {}, g, 0, 2, 0); mesh(box(5.4, 2.4, 3.6), O, {}, g, 0, 5.2, -.1); const hd = new THREE.Group(); hd.position.set(0, 6.3, .4); g.add(hd);
    mesh(box(4.4, 2.4, 3.2), O, {}, hd, 0, 0, 0); for (const x of [-1.6, 1.6]) { mesh(new THREE.ConeGeometry(.8, 1.4, 4), O, {}, hd, x, 1.9, 0).rotation.y = Math.PI / 4; mesh(new THREE.ConeGeometry(.4, .8, 4), '#F8BBD0', {}, hd, x, 1.8, .45).rotation.y = Math.PI / 4; }
    for (const x of [-1.1, 1.1]) { mesh(new THREE.SphereGeometry(.4, 10, 8), '#9FE870', {}, hd, x, .3, 1.55); mesh(box(.12, .5, .05), '#111', {}, hd, x, .3, 1.9); } mesh(new THREE.SphereGeometry(.22, 8, 6), '#F48FB1', {}, hd, 0, -.2, 1.65);
    for (const s of [-1, 1]) for (const k of [0, .35]) mesh(box(1.4, .04, .04), '#FFFFFF', {}, hd, s * 1.2, -.3 - k, 1.6).rotation.z = s * (.12 + k * .2); mesh(box(1.9, 1.4, .1), Wh, {}, g, 0, 2.1, 1.98); win(g, -1.9, 3.4, 1.98); win(g, 1.9, 3.4, 1.98);
    const t = mesh(box(.5, 3.4, .5), O, {}, g, -3.2, 2.4, -1.4); t.rotation.z = .35; mesh(box(.5, .9, .5), '#6D4C2A', {}, g, -4, 4.4, -1.4); door(g, 0, .95, 2.05, 1.1, 1.6, '#6D4C41'); return 9; }
  function bank(g) { mesh(box(8.4, .5, 5.4), '#BDBDBD', {}, g, 0, .25, 0); mesh(box(7, 4.2, 3.6), '#ECEFF1', {}, g, 0, 2.6, -.3); for (let i = 0; i < 6; i++) mesh(cyl(.26, .3, 4.2), '#FFFFFF', {}, g, -3 + i * 1.2, 2.6, 2);
    mesh(box(7.8, .6, 5), '#CFD8DC', {}, g, 0, 5, 0); mesh(box(6.6, .5, 4.2), '#B0BEC5', {}, g, 0, 5.5, 0); const coin = mesh(cyl(1, 1, .18, 24), '#FFC928', { metalness: .7, roughness: .3 }, g, 0, 6.7, 0); coin.rotation.x = Math.PI / 2; mesh(cyl(.72, .72, .2, 24), '#E0A800', { metalness: .7 }, g, 0, 6.7, 0).rotation.x = Math.PI / 2;
    door(g, 0, 1.4, 1.52, 1.4, 2.2, '#455A64'); return 7.8; }
  function radioStudio(g) { mesh(box(4.2, 2.6, 3.4), '#37474F', {}, g, 0, 1.3, 0); mesh(box(4.5, .2, 3.7), '#263238', {}, g, 0, 2.7, 0); mesh(box(2.4, 1.3, .1), '#4FC3F7', { emissive: '#4FC3F7', emissiveIntensity: .5 }, g, .6, 1.4, 1.72); door(g, -1.4, .8, 1.72, .9, 1.6, '#B71C1C');
    mesh(box(1.5, .45, .1), '#D50000', { emissive: '#FF1744', emissiveIntensity: .9 }, g, -1.4, 2.25, 1.74);
    for (let k = 0; k < 3; k++) mesh(cyl(.1 + (2 - k) * .12, .22 + (2 - k) * .14, 3, 4), '#B0BEC5', {}, g, 1.3, 4.3 + k * 3, -.9); mesh(new THREE.SphereGeometry(.25, 10, 8), '#FF1744', { emissive: '#FF1744', emissiveIntensity: 1.2 }, g, 1.3, 11.9, -.9);
    for (const r of [.9, 1.5, 2.1]) { const t = mesh(new THREE.TorusGeometry(r, .05, 6, 28, Math.PI * .6), '#FFD21F', { emissive: '#FFD21F', emissiveIntensity: .8 }, g, 1.3, 11.9, -.9); t.rotation.z = Math.PI * .2; }
    const dish = mesh(new THREE.SphereGeometry(.8, 14, 8, 0, 6.3, 0, 1.1), '#ECEFF1', { side: THREE.DoubleSide }, g, -1.2, 3.4, -.6); dish.rotation.x = -2.2; return 12.4; }
  function govHouse(g) { mesh(box(6.4, .4, 4.6), '#757575', {}, g, 0, .2, 0); mesh(box(6, 6.3, 4), '#9E9E9E', {}, g, 0, 3.5, 0); for (const y of [2.5, 4.6]) mesh(box(6.2, .14, 4.2), '#757575', {}, g, 0, y, 0); mesh(box(6.4, .35, 4.4), '#616161', {}, g, 0, 6.8, 0);
    for (const x of [-2, 0, 2]) for (const y of [1.6, 3.6, 5.6]) if (!(x === 0 && y === 1.6)) win(g, x, y, 2.03); for (const x of [-.9, .9]) mesh(cyl(.18, .2, 2.2), '#E0E0E0', {}, g, x, 1.5, 2.3); mesh(box(2.4, .25, .8), '#E0E0E0', {}, g, 0, 2.7, 2.3);
    door(g, 0, 1.3, 2.03, 1.1, 1.9, '#3E2723'); mesh(cyl(.05, .05, 2.4, 6), '#CFD8DC', {}, g, 0, 8.1, 0); return 7.4; }
  // ---- здания серии 10: самые смелые просьбы ----
  Object.assign(FLAG_DRAW, {
    'Чечня': (c, w, h) => { c.fillStyle = '#0B8F3A'; c.fillRect(0, 0, w, h * .62); c.fillStyle = '#FFFFFF'; c.fillRect(0, h * .62, w, h * .1); c.fillStyle = '#D52B1E'; c.fillRect(0, h * .72, w, h * .28); },
    'Дагестан': (c, w, h) => { c.fillStyle = '#1E9E4A'; c.fillRect(0, 0, w, h / 3); c.fillStyle = '#1F5FBF'; c.fillRect(0, h / 3, w, h / 3); c.fillStyle = '#D52B1E'; c.fillRect(0, 2 * h / 3, w, h / 3); },
    'Узбекистан': (c, w, h) => { c.fillStyle = '#1EB53A'; c.fillRect(0, 0, w, h); c.fillStyle = '#0099B5'; c.fillRect(0, 0, w, h * .3); c.fillStyle = '#FFFFFF'; c.fillRect(0, h * .3, w, h * .4); c.fillStyle = '#CE1126'; c.fillRect(0, h * .3, w, 3); c.fillRect(0, h * .7 - 3, w, 3); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * .2, h * .13, h * .08, 0, 6.3); c.fill(); },
    'Китай': (c, w, h) => { c.fillStyle = '#DE2910'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFDE00'; c.beginPath(); c.arc(w * .2, h * .27, h * .14, 0, 6.3); c.fill(); for (const [x, y] of [[.4, .12], [.46, .24], [.46, .38], [.4, .5]]) { c.beginPath(); c.arc(w * x, h * y, h * .04, 0, 6.3); c.fill(); } },
    'Польша': (c, w, h) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#DC143C'; c.fillRect(0, h / 2, w, h / 2); },
    'Беларусь': (c, w, h) => { c.fillStyle = '#CF101A'; c.fillRect(0, 0, w, h * .67); c.fillStyle = '#007C30'; c.fillRect(0, h * .67, w, h * .33); c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w * .1, h); },
    'Украина': (c, w, h) => { c.fillStyle = '#0057B7'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#FFD700'; c.fillRect(0, h / 2, w, h / 2); },
    'Азербайджан': (c, w, h) => { c.fillStyle = '#00B5E2'; c.fillRect(0, 0, w, h / 3); c.fillStyle = '#EF3340'; c.fillRect(0, h / 3, w, h / 3); c.fillStyle = '#509E2F'; c.fillRect(0, 2 * h / 3, w, h / 3); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * .46, h / 2, h * .1, 0, 6.3); c.fill(); c.fillStyle = '#EF3340'; c.beginPath(); c.arc(w * .49, h / 2, h * .085, 0, 6.3); c.fill(); },
    'Армения': (c, w, h) => { c.fillStyle = '#D90012'; c.fillRect(0, 0, w, h / 3); c.fillStyle = '#0033A0'; c.fillRect(0, h / 3, w, h / 3); c.fillStyle = '#F2A800'; c.fillRect(0, 2 * h / 3, w, h / 3); },
    'Грузия': (c, w, h) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h); c.fillStyle = '#FF0000'; c.fillRect(w * .44, 0, w * .12, h); c.fillRect(0, h * .44, w, h * .12); },
    'Турция': (c, w, h) => { c.fillStyle = '#E30A17'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * .4, h / 2, h * .22, 0, 6.3); c.fill(); c.fillStyle = '#E30A17'; c.beginPath(); c.arc(w * .45, h / 2, h * .18, 0, 6.3); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * .62, h / 2, h * .07, 0, 6.3); c.fill(); },
    'Великобритания': (c, w, h) => { c.fillStyle = '#012169'; c.fillRect(0, 0, w, h); c.strokeStyle = '#FFFFFF'; c.lineWidth = h * .2; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); c.strokeStyle = '#C8102E'; c.lineWidth = h * .08; c.stroke(); c.fillStyle = '#FFFFFF'; c.fillRect(w * .4, 0, w * .2, h); c.fillRect(0, h * .38, w, h * .24); c.fillStyle = '#C8102E'; c.fillRect(w * .44, 0, w * .12, h); c.fillRect(0, h * .43, w, h * .14); },
    'Португалия': (c, w, h) => { c.fillStyle = '#046A38'; c.fillRect(0, 0, w * .4, h); c.fillStyle = '#DA291C'; c.fillRect(w * .4, 0, w * .6, h); c.fillStyle = '#FFE000'; c.beginPath(); c.arc(w * .4, h / 2, h * .17, 0, 6.3); c.fill(); },
  });
  const matG = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, flatShading: false, ...o });
  const glassM = (op = .35) => new THREE.MeshStandardMaterial({ color: '#BFE6FF', transparent: true, opacity: op, metalness: .4, roughness: .1, side: THREE.DoubleSide });
  const paving = (g, w, d, col = '#B8B2A6') => mesh(box(w, .3, d), col, {}, g, 0, .15, 0);
  const sign = (g, text, x, y, z, w = 3.4, bg = '#FFD21F', fg = '#1d2340', ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .26), new THREE.MeshBasicMaterial({ map: canvasTex(512, 134, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; let fs = Math.min(80, 470 / (text.length * .62)); c.font = '900 ' + fs + 'px "Arial Black",Arial'; const mw = c.measureText(text).width; if (mw > W - 36) { fs *= (W - 36) / mw; c.font = '900 ' + fs + 'px "Arial Black",Arial'; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 4); }) })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  function carBody(g, col, x, z, ry = 0, s = 1, kind = 'sedan') {  // легковая машина: профиль с фаской, стёкла, колёса, фары
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; c.scale.setScalar(s); g.add(c);
    if (opts.cars) { const m = (opts.cars[kind] || opts.cars[kind === 'suv' ? 'suv' : kind === 'coupe' ? 'coupe' : 'sedan']).clone(true); m.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.material.name === 'Body' && !o.material.userData.keep) { o.material = o.material.clone(); o.material.color.set(col); } } }); c.add(m); return c; }
    const prof = new THREE.Shape(); const L = 2.3, H = .62, T = kind === 'suv' ? 1.25 : 1.08;
    prof.moveTo(-L, .22); prof.lineTo(-L, H - .04); prof.quadraticCurveTo(-L + .02, H + .04, -L + .2, H + .05); prof.lineTo(-.95, H + .08); prof.lineTo(-.55, T); prof.lineTo(.8, T); prof.lineTo(1.35, H + .06); prof.lineTo(L - .2, H + .02); prof.quadraticCurveTo(L, H, L, H - .12); prof.lineTo(L, .22); prof.closePath();
    const bg = new THREE.ExtrudeGeometry(prof, { depth: 1.5, bevelEnabled: true, bevelThickness: .12, bevelSize: .12, bevelSegments: 3 }); bg.translate(0, 0, -.75);
    const body = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: col, metalness: .55, roughness: .22 })); body.castShadow = true; c.add(body);
    const gp = new THREE.Shape(); gp.moveTo(-.9, H + .1); gp.lineTo(-.54, T - .06); gp.lineTo(.78, T - .06); gp.lineTo(1.28, H + .1); gp.closePath();
    const gg = new THREE.ExtrudeGeometry(gp, { depth: 1.66, bevelEnabled: false }); gg.translate(0, 0, -.83); c.add(new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: '#1E2A36', metalness: .8, roughness: .08 })));
    for (const [wx, wz] of [[-1.35, .78], [-1.35, -.78], [1.3, .78], [1.3, -.78]]) { const w = mesh(cyl(.36, .36, .26, 18), '#15171A', {}, c, wx, .36, wz); w.rotation.x = Math.PI / 2; mesh(cyl(.2, .2, .28, 12), '#C9CED6', { metalness: .8, roughness: .2 }, w, 0, 0, 0); }
    for (const z2 of [-.5, .5]) { mesh(box(.08, .16, .3), '#FFF6C9', { emissive: '#FFF0A0', emissiveIntensity: .9 }, c, L + .12, .56, z2); mesh(box(.08, .14, .32), '#E53935', { emissive: '#E53935', emissiveIntensity: .6 }, c, -L - .12, .6, z2); }
    return c; }
  function burj(g) { paving(g, 11, 11); const gl = matG('#9CC9E8', { metalness: .7, roughness: .12 }), wh = matG('#E8EEF2', { metalness: .3, roughness: .3 });
    const tiers = [[3.2, 9], [2.8, 8], [2.4, 7], [2.0, 6], [1.6, 5], [1.2, 4], [.85, 3]]; let y = .3;
    tiers.forEach(([r, hh], i) => { for (let k = 0; k < 3; k++) { const a = k * 2.094 + i * .35; const w = mesh(cyl(r * .52, r * .55, hh, 18), gl, {}, g, Math.cos(a) * r * .55, y + hh / 2, Math.sin(a) * r * .55); w.material = gl; }
      mesh(cyl(r * .72, r * .75, hh, 18), wh, {}, g, 0, y + hh / 2, 0); for (let k = 0; k < hh; k += 2) mesh(cyl(r * .76, r * .76, .08, 20), '#FFFFFF', {}, g, 0, y + k + .5, 0); y += hh; });
    mesh(cyl(.07, .3, 12, 8), '#E8EEF2', { metalness: .6 }, g, 0, y + 6, 0); mesh(new THREE.SphereGeometry(.2, 8, 6), '#FF4444', { emissive: '#FF2222', emissiveIntensity: 1.4 }, g, 0, y + 12.1, 0);
    door(g, 0, 1.2, 3.5, 1.6, 2.2, '#455A64'); sign(g, 'BURJ KHALIFA', 0, 3.9, 3.6, 4.6, '#0F2A4A', '#FFD21F'); return y + 12; }
  function hogwarts(g) { const st = '#8C8F96', rf = '#2B3B6B'; paving(g, 11, 7.5, '#6E7A55'); mesh(box(8.4, 3.4, 3.4), st, {}, g, 0, 1.9, -.4); mesh(box(8.8, .4, 3.8), '#6D6F76', {}, g, 0, 3.8, -.4);
    const tw = (x, z, r, h, c) => { mesh(cyl(r, r * 1.08, h, 12), st, {}, g, x, h / 2 + .2, z); const cn = mesh(new THREE.ConeGeometry(r * 1.3, h * .45, 12), c, {}, g, x, h + .2 + h * .22, z); mesh(cyl(.03, .03, 1.1, 5), '#CFD8DC', {}, g, x, h + .2 + h * .45 + .5, z); const f = new THREE.Mesh(new THREE.PlaneGeometry(.7, .45), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); f.position.set(x + .38, h + .2 + h * .45 + .9, z); g.add(f); return h * 1.45 + 1.5; };
    const HT = [tw(-4.4, -1.6, .95, 7, '#B71C1C'), tw(4.4, -1.6, .95, 6, '#1B5E20'), tw(-2.4, -2.6, .75, 9.5, '#F9A825'), tw(2.4, -2.6, .75, 8, '#1565C0'), tw(0, -.4, 1.1, 10.5, rf)];
    for (const x of [-3, -1.2, 1.2, 3]) for (const y of [1.6, 3]) mesh(box(.5, .8, .08), '#FFD65C', { emissive: '#FFB300', emissiveIntensity: .8 }, g, x, y, 1.33); mesh(box(1.6, 2.2, .3), '#4E342E', {}, g, 0, 1.3, 1.36); g.userData.door = g.children[g.children.length - 1]; g.userData.doorZ = 1.5;
    mesh(box(3.6, .2, .5), '#8C8F96', {}, g, 0, 4.1, -2.4); sign(g, 'HOGWARTS', 0, 5.2, 1.5, 4.4, '#1B1E3A', '#E8C547'); return Math.max(...HT); }
  function iphoneHome(g) { paving(g, 7, 4.4); const bd = '#7A1F3D', body = new THREE.Mesh(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(), w = 2.2, h = 4.6, r = .7; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; })(), { depth: .9, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 3 }), matG(bd, { metalness: .5, roughness: .25 })); body.position.set(0, 4.9, -.5); body.castShadow = true; g.add(body);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 8.6), new THREE.MeshBasicMaterial({ map: canvasTex(256, 560, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#FF8A65'); gr.addColorStop(.5, '#C2185B'); gr.addColorStop(1, '#4A148C'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; c.beginPath(); c.roundRect(w / 2 - 38, 14, 76, 22, 11); c.fill(); c.fillStyle = '#FFF'; c.font = '700 54px Arial'; c.textAlign = 'center'; c.fillText('9:41', w / 2, 120);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { c.fillStyle = ['#4FC3F7', '#66BB6A', '#FFCA28', '#EF5350', '#AB47BC'][(r + k) % 5]; c.beginPath(); c.roundRect(14 + k * 60, 180 + r * 72, 48, 48, 12); c.fill(); } c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.roundRect(24, 480, w - 48, 56, 22); c.fill(); }) })); scr.position.set(0, 4.9, .62); g.add(scr);
    for (const [x, y] of [[-1.1, 8.6], [-.4, 8.2], [-1.1, 7.8]]) { mesh(cyl(.28, .28, .16, 14), '#1B1B1F', {}, g, x, y, -1.04).rotation.x = Math.PI / 2; } door(g, 0, 1.0, .7, 1.2, 1.7, '#1B1B1F'); mesh(box(1.3, .04, .04), '#FFFFFF', {}, g, 0, .4, .58); return 9.6; }
  function pyramid(g) { const sand = '#E3C16F'; paving(g, 12, 12, '#D8C58E'); const p = mesh(new THREE.ConeGeometry(7.2, 8.2, 4), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#E3C16F'; c.fillRect(0, 0, w, h); c.strokeStyle = '#B9954A'; c.lineWidth = 2; for (let y = 0; y < h; y += 9) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (y / 9 % 2) * 9; x < w; x += 18) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 9); c.stroke(); } } }), flatShading: true }), g, 0, 4.4, 0); p.rotation.y = Math.PI / 4;
    mesh(new THREE.ConeGeometry(.35, .8, 4), '#FFD21F', { metalness: .8, emissive: '#B8860B', emissiveIntensity: .6 }, g, 0, 8.7, 0).rotation.y = Math.PI / 4;
    mesh(box(1.3, 1.9, .5), '#2B1B10', {}, g, 0, 1.2, 4.6); g.userData.door = g.children[g.children.length - 1]; g.userData.doorZ = 4.85;
    for (const [x, z, s] of [[-7, 4, .5], [7.2, 4.4, .38]]) { const q = mesh(new THREE.ConeGeometry(7.2, 8.2, 4), '#D9B964', {}, g, x, 4.4 * s + .2, z); q.rotation.y = Math.PI / 4; q.scale.setScalar(s); }
    const cm = new THREE.Group(); cm.position.set(5.4, 0, 6); g.add(cm); mesh(box(1.5, .9, .7), '#D2A35C', {}, cm, 0, 1, 0); mesh(box(.3, 1, .3), '#D2A35C', {}, cm, .8, 1.5, 0); for (const x of [-.5, .5]) for (const z of [-.2, .2]) mesh(box(.14, .6, .14), '#C4934A', {}, cm, x, .3, z);
    sign(g, 'ПИРАМИДА ХЕОПСА', 0, 1.0 + 3.2, 5.2, 5.2, '#2B1B10', '#FFD21F'); return 9.4; }
  function camryHome(g) { paving(g, 9, 6); const c = carBody(g, '#C9CED6', 0, 0, 0, 2.15); c.position.y = .4; c.userData.big = true;
    for (let k = 0; k < 2; k++) for (const x of [-1.4, 1.2]) mesh(box(.8, .8, .08), '#FFE7A0', { emissive: '#FFC94D', emissiveIntensity: .6 }, g, x, 3.3 + k * 0, 1.95);
    door(g, 0, 1.3, 1.99, 1.0, 1.9, '#6D4C41'); sign(g, 'TOYOTA CAMRY', -3.5, 1.8, 2.0, 2.0, '#C9CED6', '#222'); return 4.9; }
  function dollarHouse(g) { const t = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#8DBF7A'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3F7A3A'; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#3F7A3A'; c.font = '900 44px Arial'; c.textAlign = 'center'; c.fillText('100', 56, 76); c.fillText('100', w - 56, 76); c.beginPath(); c.arc(w / 2, h / 2, 34, 0, 6.3); c.fillStyle = '#B7D9A4'; c.fill(); c.fillStyle = '#3F7A3A'; c.font = '900 40px Arial'; c.fillText('$', w / 2, h / 2 + 14); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); const m = new THREE.MeshStandardMaterial({ map: t, roughness: .8 }); paving(g, 8, 5.4); const b = mesh(box(4.8, 6.3, 4), m, {}, g, 0, 3.45, 0); mesh(box(5.2, .3, 4.4), '#2F6B34', {}, g, 0, 6.75, 0);
    for (const y of [1.5, 3.6, 5.4]) for (const x of [-1.5, 1.5]) if (!(y === 1.5 && x === 0)) win(g, x, y, 2.03); door(g, 0, 1.1, 2.03, 1.0, 1.6, '#3F2B14'); const cr = carBody(g, '#E8E8E8', 3.4, 1.6, 1.2, .8); sign(g, 'CAMRY 80', 3.4, .3, 1.6, 0, '#000', '#FFF'); g.children.pop(); return 8; }
  function dentist(g) { paving(g, 7.5, 6); const W = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .35 }); const tb = mesh(new THREE.SphereGeometry(2.7, 22, 16), W, {}, g, 0, 4.5, 0); tb.scale.set(1, 1.05, .85);
    for (const x of [-1.25, 1.25]) { const rt = mesh(new THREE.ConeGeometry(1.15, 3.2, 12), '#F5F5F0', {}, g, x, 1.8, 0); rt.rotation.x = Math.PI; }
    for (const [x, y] of [[-.9, 4.6], [.9, 4.6]]) { mesh(new THREE.SphereGeometry(.18, 8, 6), '#2B3A55', { flatShading: false }, g, x, y, 2.3); } const sm = mesh(new THREE.TorusGeometry(.7, .09, 6, 14, Math.PI), '#E57399', {}, g, 0, 3.9, 2.33); sm.rotation.z = Math.PI;
    for (const s of [-1, 1]) { const wg = mesh(new THREE.SphereGeometry(1.5, 12, 8), '#BFE8FF', { transparent: true, opacity: .75 }, g, s * 3.6, 5.2, -.6); wg.scale.set(1, 1.5, .12); wg.rotation.z = -s * .5; }
    mesh(cyl(.06, .06, 2.8, 6), '#FFD21F', {}, g, 3.4, 2.2, 1.6); mesh(new THREE.OctahedronGeometry(.5, 0), '#FFD21F', { emissive: '#FFC928', emissiveIntensity: 1 }, g, 3.4, 3.8, 1.6);
    door(g, 0, .95, 1.9, 1.1, 1.6, '#4FC3F7'); sign(g, 'ЗУБНАЯ ФЕЯ', 0, 7.9, 0, 4.6, '#FFFFFF', '#E57399'); return 8.2; }
  function jungle(g) { paving(g, 14, 14, '#4B7B3A'); const dome = mesh(new THREE.SphereGeometry(7, 28, 18, 0, 6.283, 0, Math.PI / 2), glassM(.22), {}, g, 0, .3, 0);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 1.5 + (i % 5) * 1.05; const px = Math.cos(a) * r, pz = Math.sin(a) * r, h = 3.2 + (i % 4) * 1.3; mesh(cyl(.14, .22, h, 6), '#6B4A2B', {}, g, px, h / 2, pz); for (let k = 0; k < 6; k++) { const l = mesh(box(.2, .05, 2), '#2E8B3E', {}, g, px, h, pz); l.rotation.y = k * 1.05; l.rotation.x = -.5; l.position.x += Math.cos(k * 1.05) * .7; l.position.z -= Math.sin(k * 1.05) * .7; } }
    mesh(cyl(1.6, 1.6, .5, 18), '#3FC1E8', { emissive: '#1b88b0', emissiveIntensity: .4 }, g, 2.2, .45, 2.2); const fl = mesh(box(.5, 3, .5), '#8AD8F5', { transparent: true, opacity: .7 }, g, 3.2, 1.7, -1.8); for (const [x, z, c] of [[-2.5, 1.2, '#E53935'], [1.5, -2, '#FFB300'], [-.8, 3, '#8E24AA']]) mesh(new THREE.SphereGeometry(.3, 8, 6), c, {}, g, x, .7, z);
    const tc = new THREE.Group(); tc.position.set(-1.5, 3.2, 1.5); g.add(tc); mesh(box(.5, .5, .4), '#111', {}, tc); mesh(box(.5, .22, .35), '#FFB300', {}, tc, .45, -.05, 0); mesh(box(.8, .3, .3), '#1E88E5', {}, tc, -.5, -.2, 0);
    door(g, 0, 1.0, 6.6, 1.8, 2.0, '#A5D6A7'); sign(g, 'ДЖУНГЛИ', 0, 7.6, 6.2, 3.6, '#2E7D32', '#FFFFFF'); return 8; }
  function stadium(g) { paving(g, 22, 15, '#9AA3AD'); mesh(box(15, .3, 9.2), '#2E9E43', {}, g, 0, .4, 0); for (let i = -3; i <= 3; i++) mesh(box(1.2, .02, 9.2), i % 2 ? '#35B04C' : '#2E9E43', {}, g, i * 2.1, .56, 0); mesh(box(.12, .02, 9.2), '#FFFFFF', {}, g, 0, .6, 0); mesh(cyl(1.2, 1.2, .02, 24), '#FFFFFF', { transparent: true, opacity: .6 }, g, 0, .6, 0);
    for (let t = 0; t < 4; t++) for (const s of [-1, 1]) { const z = s * (5.6 + t * 1.2); mesh(box(18 + t * 1.6, .9 + t * .9, 1.4), t % 2 ? '#C9CED6' : '#E53935', {}, g, 0, (.9 + t * .9) / 2 + .2, z); }
    for (let t = 0; t < 4; t++) for (const s of [-1, 1]) { const x = s * (8.6 + t * 1.2); mesh(box(1.4, .9 + t * .9, 12 + t * 1.6), t % 2 ? '#C9CED6' : '#E53935', {}, g, x, (.9 + t * .9) / 2 + .2, 0); }
    for (const [x, z] of [[-10.5, -8], [10.5, -8], [-10.5, 8], [10.5, 8]]) { mesh(cyl(.18, .24, 9, 6), '#90A4AE', {}, g, x, 4.7, z); mesh(box(1.8, .8, .3), '#FFF59D', { emissive: '#FFF176', emissiveIntensity: 1 }, g, x, 9.3, z); }
    for (const x of [-7.7, 7.7]) { mesh(box(.12, 1.6, 2.4), '#FFFFFF', {}, g, x, 1.3, 0); } sign(g, 'СТАДИОН', 0, 5.5, 8.8, 6, '#1d2340', '#FFD21F'); return 9.5; }
  function busStop(g) { paving(g, 7, 4, '#A4A9B0'); mesh(box(5, .2, 2), '#2F6FB2', {}, g, 0, 2.9, 0); for (const x of [-2.3, 2.3]) mesh(box(.15, 2.8, .15), '#455A64', {}, g, x, 1.5, -.8); mesh(box(5, 2.5, .08), glassM(.4), {}, g, 0, 1.7, -.95); mesh(box(3.4, .12, .7), '#8D6E63', {}, g, 0, .85, -.5); for (const x of [-1.3, 1.3]) mesh(box(.1, .6, .6), '#455A64', {}, g, x, .5, -.5);
    sign(g, 'АВТОБУС 24', 2.7, 3.7, 1.4, 1.8, '#2F6FB2', '#FFFFFF'); mesh(box(.12, 3.8, .12), '#455A64', {}, g, 2.7, 1.9, 1.4);
    const bus = new THREE.Group(); bus.position.set(0, 0, 4.4); g.add(bus); mesh(box(6, 2.2, 2.2), '#FFB300', {}, bus, 0, 1.5, 0); mesh(box(5.6, .8, 2.24), '#1E2A36', {}, bus, 0, 1.9, 0); for (const x of [-2, 2]) for (const z of [-1, 1]) mesh(cyl(.45, .45, .3, 14), '#15171A', {}, bus, x, .45, z * 1.05).rotation.x = Math.PI / 2; mesh(box(.1, .3, 1.6), '#FFF6C9', { emissive: '#FFF0A0', emissiveIntensity: .8 }, bus, 3.02, .9, 0);
    door(g, 0, 1, -.95, .1, .1, '#455A64'); return 4; }
  function ronaldo(g) { paving(g, 7, 6); const R_ = '#B3202A', GR_ = '#0B6B3A', SK = '#E0AC83';
    for (const x of [-.8, .8]) { mesh(box(1.2, 1.6, 1.2), '#FFFFFF', {}, g, x, 1.1, 0); mesh(box(1.2, 1.6, 1.2), R_, {}, g, x, 2.7, 0); mesh(box(1.4, 2.0, 1.4), GR_, {}, g, x, 4.5, 0); }
    mesh(box(3.6, 3.4, 1.8), R_, {}, g, 0, 7.2, 0); mesh(new THREE.SphereGeometry(1.15, 14, 12), SK, {}, g, 0, 10.1, 0); mesh(new THREE.SphereGeometry(1.2, 14, 8, 0, 6.3, 0, 1.4), '#1A120B', {}, g, 0, 10.35, -.1);
    for (const x of [-.4, .4]) { mesh(new THREE.SphereGeometry(.14, 8, 6), '#111', {}, g, x, 10.2, 1.05); } mesh(box(.5, .08, .05), '#fff', {}, g, 0, 9.65, 1.1);
    mesh(box(1.1, 3.0, 1.1), R_, {}, g, -2.4, 6.8, 0).rotation.z = .12; mesh(box(1.1, 3.0, 1.1), R_, {}, g, 2.4, 7.2, 0).rotation.z = -.55; mesh(cyl(.07, .07, 8, 6), '#CFD8DC', {}, g, 3.6, 10.2, .2);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.9), new THREE.MeshBasicMaterial({ map: canvasTex(192, 120, (c, w, h) => FLAG_DRAW['Узбекистан'](c, w, h)), side: THREE.DoubleSide })); fl.position.set(5.1, 13.2, .2); g.add(fl);
    sign(g, '7', 0, 7.4, -.95, 1.4, R_, '#FFFFFF', Math.PI); door(g, 0, 1.0, .75, 1.0, 1.8, '#3E2723'); return 14; }
  function houseInHouse(g) { paving(g, 9, 9); mesh(box(7.6, 8, 7.6), glassM(.28), {}, g, 0, 4.3, 0); mesh(box(7.9, .3, 7.9), '#5D6B78', {}, g, 0, 8.45, 0);
    mesh(box(5.2, 5.2, 5.2), '#F4D58D', {}, g, 0, 2.9, 0); mesh(box(5.5, .3, 5.5), '#B5543C', {}, g, 0, 5.65, 0); mesh(box(2.8, 2.8, 2.8), '#9ADBC0', {}, g, 0, 1.7, 0); mesh(box(3, .3, 3), '#2F6FB2', {}, g, 0, 3.25, 0);
    for (const [s, y, z] of [[2.1, 3.6, 2.63], [1.0, 1.8, 1.43]]) win(g, -s * .6, y, z); door(g, 0, 1.2, 3.83, 1.1, 2, '#5D4037'); win(g, -2.7, 3.2, 3.83); win(g, 2.7, 3.2, 3.83); sign(g, 'ДОМ В ДОМЕ В ДОМЕ', 0, 9.2, 3.8, 5.4, '#1d2340', '#FFD21F'); return 9.4; }
  function bunker(g) { paving(g, 11, 11, '#6B6F73'); const d = mesh(new THREE.SphereGeometry(5, 20, 12, 0, 6.283, 0, 1.2), '#7E8186', {}, g, 0, 0, 0); d.scale.y = .55; mesh(cyl(1.3, 1.5, 1.4, 12), '#5F6368', {}, g, 0, 2.5, 0); const h = mesh(cyl(1.0, 1.0, .25, 16), '#3E4247', { metalness: .6 }, g, 0, 3.3, 0); mesh(cyl(.16, .16, 1.0, 8), '#FFC107', {}, g, 0, 3.55, 0).rotation.z = 1.57;
    mesh(box(2.4, 2.2, 1.2), '#4B4F54', {}, g, 0, 1.1, 4.4); mesh(box(1.6, 1.8, .2), '#2B2E32', {}, g, 0, 1.0, 5.05); g.userData.door = g.children[g.children.length - 1]; g.userData.doorZ = 5.15; for (let i = 0; i < 6; i++) { mesh(box(.9, .5, .5), '#B79B6B', {}, g, -3.6 + i * 1.05, .5, 5.6); }
    mesh(cyl(.05, .05, 4, 6), '#CFD8DC', {}, g, 3.4, 2.2, -2); mesh(box(.5, .5, .1), '#E53935', { emissive: '#E53935', emissiveIntensity: .9 }, g, 3.4, 4.1, -2);
    sign(g, '☢ БУНКЕР', 0, 3.2, 5.2, 3, '#FFC107', '#111'); return 5; }
  function miami(g) { paving(g, 11, 8, '#E8E1D3'); mesh(box(8, 2.4, 4.2), '#FFFFFF', {}, g, 0, 1.5, -.6); mesh(box(6.4, 2.2, 3.8), '#F4F6F8', {}, g, -.6, 3.8, -.6); mesh(box(8.4, .22, 4.6), '#C9CED6', {}, g, 0, 2.8, -.6); mesh(box(6.8, .22, 4.2), '#C9CED6', {}, g, -.6, 5, -.6);
    mesh(box(5.6, 1.6, .08), glassM(.55), {}, g, -.6, 3.8, 1.34); mesh(box(6.6, 1.5, .08), glassM(.55), {}, g, 0, 1.5, 1.5); mesh(box(3, .1, 2.6), '#3EC8F2', { emissive: '#1B9FD4', emissiveIntensity: .6 }, g, 3.2, .35, 2.5);
    for (const x of [-4.6, 4.8, -2.4]) { const z = x < 0 ? 2.8 : -2.6; mesh(cyl(.12, .18, 3.6, 6), '#8B5A2B', {}, g, x, 1.9, z); for (let k = 0; k < 6; k++) { const l = mesh(box(.15, .05, 1.8), '#2E8B3E', {}, g, x + Math.cos(k * 1.05) * .5, 3.7, z + Math.sin(k * 1.05) * .5); l.rotation.y = -k * 1.05; l.rotation.x = -.45; } }
    const bl = carBody(g, '#F4511E', -2.5, 3.6, .3, .7); door(g, 0, 1.2, 1.55, 1.2, 1.9, '#37474F'); sign(g, 'MIAMI', 0, 6, 1.5, 3, '#00C2D1', '#FFFFFF'); return 6.5; }
  function gta(g) { paving(g, 9, 7, '#3A3A44'); mesh(box(6, 6.6, 3.8), '#2D2A4A', {}, g, 0, 3.6, -.4); mesh(box(6.3, .3, 4.1), '#1B1930', {}, g, 0, 7, -.4); const neon = (c, w2, h2, x, y, z) => mesh(box(w2, h2, .08), c, { emissive: c, emissiveIntensity: 1.6 }, g, x, y, z);
    for (const y of [1.5, 3.2, 4.9]) { neon('#FF2E93', 5.2, .12, 0, y + .9, 1.52); neon('#18E6FF', 5.2, .12, 0, y + .3, 1.52); } for (const x of [-1.8, 0, 1.8]) for (const y of [2.3, 4.0, 5.7]) mesh(box(.9, .9, .08), ['#FFD65C', '#7FE9FF', '#FF9BD0'][(x + y | 0) % 3 + 0] || '#FFD65C', { emissive: '#FFB300', emissiveIntensity: .7 }, g, x, y, 1.52);
    sign(g, 'GTA 6', 0, 8.2, 1.5, 4.2, '#18022E', '#FF2E93'); for (const x of [-3.8, 3.8]) { mesh(cyl(.12, .18, 3.2, 6), '#8B5A2B', {}, g, x, 1.6, 2.6); for (let k = 0; k < 6; k++) { const l = mesh(box(.15, .05, 1.6), '#2E8B3E', {}, g, x + Math.cos(k * 1.05) * .5, 3.3, 2.6 + Math.sin(k * 1.05) * .5); l.rotation.y = -k * 1.05; l.rotation.x = -.45; } }
    carBody(g, '#F32F9B', 0, 3.7, 0, .9, 'sedan').rotation.y = Math.PI / 2; door(g, 0, 1.0, 1.5, 1.1, 1.8, '#18E6FF'); return 9; }
  function paintCan(g) { paving(g, 8, 8); const L = '#18C5B5', can = mesh(cyl(3.2, 3.2, 5.6, 28), L, {}, g, 0, 3.1, 0); mesh(cyl(3.4, 3.4, .35, 28), '#C9CED6', { metalness: .7 }, g, 0, .5, 0); mesh(cyl(3.4, 3.4, .35, 28), '#C9CED6', { metalness: .7 }, g, 0, 5.7, 0);
    for (let k = 0; k < 9; k++) { const a = k * .7; mesh(cyl(.35, .45, 1 + (k % 3) * .9, 8), '#13A89A', {}, g, Math.cos(a) * 3.15, 5.2 - (k % 3) * .4, Math.sin(a) * 3.15); } mesh(cyl(3.1, 3.1, .5, 28), '#2EE0CC', { emissive: '#18C5B5', emissiveIntensity: .35 }, g, 0, 6.1, 0);
    mesh(cyl(.1, .1, 4, 6), '#8B5A2B', {}, g, 3.4, 6.4, 0).rotation.z = .4; mesh(box(.9, .5, .3), '#E8D3A6', {}, g, 4, 8.3, 0).rotation.z = .4; win(g, -1.5, 3.2, 3.2); win(g, 1.5, 3.2, 3.2); door(g, 0, 1.2, 3.2, 1.2, 2, '#FFFFFF'); sign(g, 'ЛАГУНА', 0, 4.9, 3.25, 3, '#FFFFFF', '#18C5B5'); return 8.4; }
  function blimpHome(g) { paving(g, 7, 7); mesh(cyl(.4, .5, 5, 8), '#CFD8DC', {}, g, 0, 2.5, 0); mesh(box(2.6, 1.9, 2.6), '#F4D58D', {}, g, 0, 1.3, 2.6); mesh(box(2.9, .3, 2.9), '#B5543C', {}, g, 0, 2.4, 2.6); door(g, 0, .9, 3.93, 1, 1.5, '#5D4037'); win(g, -.9, 1.5, 3.93); win(g, .9, 1.5, 3.93);
    g.userData.blimp = blimpAt(g, 12.5); return 12; }
  function blimpAt(g, yy) { const b = new THREE.Group(); b.position.set(0, yy, 0); g.add(b); const hull = mesh(new THREE.SphereGeometry(2.4, 24, 16), matG('#1E5BC6', { metalness: .3, roughness: .35 }), {}, b); hull.scale.set(3.2, 1, 1); mesh(box(2, .6, 1.2), '#FFFFFF', {}, b, 0, -2.5, 0); mesh(cyl(.05, .05, 1.8, 4), '#444', {}, b, -.7, -1.7, 0); mesh(cyl(.05, .05, 1.8, 4), '#444', {}, b, .7, -1.7, 0);
    for (const [x, y, z, rz] of [[-7, 0, 0, 0], [-7, 0, 0, Math.PI / 2]]) mesh(box(2.2, 1.7, .12), '#FFFFFF', {}, b, x, y, z).rotation.x = rz; mesh(new THREE.ConeGeometry(.6, 1.8, 8), '#FFFFFF', {}, b, 7.6, 0, 0).rotation.z = -Math.PI / 2; sign(b, 'ДОБРЫЙ МИР', 0, .2, 2.46, 6.4, '#1E5BC6', '#FFFFFF');
    return b; }
  function vought(g) { paving(g, 8, 8); const gl = matG('#1F2A3A', { metalness: .8, roughness: .1 }); mesh(box(5, 17, 5), gl, {}, g, 0, 9, 0); for (let y = 1.4; y < 17; y += 1.6) mesh(box(5.06, .1, 5.06), '#9FB3C8', {}, g, 0, y, 0);
    mesh(box(5.4, .5, 5.4), '#0F1722', {}, g, 0, 17.6, 0); const V = sign(g, 'V', 0, 15, 2.55, 3, '#B71C1C', '#FFFFFF'); sign(g, 'VOUGHT', 0, 11.6, 2.55, 4.4, '#0F1722', '#FFD21F');
    const eg = new THREE.Group(); eg.position.set(0, 19.2, 0); g.add(eg); mesh(new THREE.OctahedronGeometry(1.3, 0), '#FFD21F', { metalness: .8, emissive: '#B8860B', emissiveIntensity: .5 }, eg).scale.set(2, .6, .5); door(g, 0, 1.3, 2.52, 1.6, 2.3, '#0F1722'); return 21; }
  function townhouse(g) { paving(g, 12, 7); const cols = ['#F6E3C4', '#E7C9A5', '#F6E3C4'];
    for (let i = 0; i < 3; i++) { mesh(box(3.2, 5.6, 4), cols[i], {}, g, -3.4 + i * 3.4, 3.1, -.3); mesh(box(3.4, .3, 4.2), ['#7A4E9A', '#C8553D', '#7A4E9A'][i], {}, g, -3.4 + i * 3.4, 6.05, -.3); for (const y of [2.2, 4.4]) win(g, -3.4 + i * 3.4 + (i == 1 ? 0 : 0), y, 1.73); door(g, -3.4 + i * 3.4, 1.0, 1.72, .9, 1.5, '#6D4C41'); }
    mesh(box(5.6, 2.2, 2.6), '#C9CED6', {}, g, -2.4, 1.4, 3.4); for (const x of [-3.8, -1]) { mesh(box(2.4, 2, .1), '#8D99A5', {}, g, x, 1.3, 4.72); carBody(g, ['#212121', '#B71C1C'][x < -2 ? 0 : 1], x, 3.5, Math.PI / 2, .8).position.y = .2; }
    pool(g, 3.8, 3.4, 4.2, 2.4); sign(g, 'ТАУНХАУС', 0, 7, 1.8, 4, '#1d2340', '#FFD21F'); return 7.2; }
  function footShop(g) { paving(g, 7, 5); mesh(box(5.6, 3, 3.6), '#2E9E43', {}, g, 0, 1.8, 0); mesh(box(5.9, .3, 3.9), '#FFFFFF', {}, g, 0, 3.45, 0); const bl = mesh(new THREE.IcosahedronGeometry(1.5, 1), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .4 }), {}, g, 0, 5.2, 0); for (let k = 0; k < 6; k++) mesh(new THREE.CircleGeometry(.45, 5), '#111', {}, g, Math.cos(k) * 1.1, 5.2 + Math.sin(k * 1.7) * .9, Math.sin(k) * 1.1).lookAt(0, 5.2, 0);
    door(g, 0, 1, 1.82, 1.3, 1.9, '#37474F'); mesh(box(2, 1.1, .1), '#E3F2FD', {}, g, -1.8, 1.9, 1.82); sign(g, 'SHABAEW', 0, 3.0, 1.84, 3.6, '#FFFFFF', '#1B5E20'); return 7; }
  Object.assign(BUILD, { 'бурдж': burj, 'хогвартс': hogwarts, 'айфон': iphoneHome, 'пирамида': pyramid, 'камри': camryHome, 'доллары': dollarHouse, 'зубфея': dentist, 'джунгли': jungle, 'стадион': stadium, 'остановка': busStop, 'роналду': ronaldo, 'домвдоме': houseInHouse, 'бункер': bunker, 'майами': miami, 'гта': gta, 'краска': paintCan, 'дирижабль': blimpHome, 'воут': vought, 'таунхаус': townhouse, 'футмаг': footShop });
  // ---- здания серии 11 ----
  function dragon(g) { paving(g, 11, 11, '#5B5048'); const rk = '#6B6258';  // скала-гнездо, на ней чёрный дракон с всадником
    for (const [x, z, r, h] of [[0, 0, 3.2, 6], [-2.2, 1.5, 1.8, 3.5], [2.4, -1.2, 1.6, 4]]) mesh(new THREE.CylinderGeometry(r * .6, r, h, 7), rk, {}, g, x, h / 2, z);
    const D = new THREE.Group(); D.position.set(0, 6, 0); D.scale.setScalar(1.6); g.add(D); const B_ = '#1A1A1F', R_ = '#7A1010';
    const body = mesh(new THREE.SphereGeometry(1.4, 14, 10), B_, {}, D, 0, 1.2, 0); body.scale.set(1.9, .9, 1);
    const neck = mesh(cyl(.35, .55, 2.6, 8), B_, {}, D, 2.2, 2.4, 0); neck.rotation.z = -.8; const hd = mesh(box(1.4, .7, .7), B_, {}, D, 3.3, 3.4, 0); mesh(box(.7, .2, .6), R_, {}, D, 4.1, 3.2, 0);
    for (const z of [-.25, .25]) { mesh(new THREE.SphereGeometry(.1, 6, 5), '#FF3B1F', { emissive: '#FF3B1F', emissiveIntensity: 2 }, D, 3.75, 3.6, z); mesh(new THREE.ConeGeometry(.12, .6, 5), '#3A3A3A', {}, D, 3.0, 3.95, z).rotation.z = .6; }
    const tail = mesh(new THREE.ConeGeometry(.5, 4.5, 8), B_, {}, D, -3.6, .9, 0); tail.rotation.z = 1.75;
    for (const s of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(0, 0); w.lineTo(1.2, 4.6); w.lineTo(3.2, 3.4); w.lineTo(4.4, 1.2); w.lineTo(3.4, .2); w.closePath();
      const wm = new THREE.Mesh(new THREE.ShapeGeometry(w), new THREE.MeshStandardMaterial({ color: '#2B1B1B', side: THREE.DoubleSide, roughness: .7 })); wm.position.set(-.6, 1.8, s * .5); wm.rotation.set(s * 1.1, s > 0 ? Math.PI : 0, 0); wm.castShadow = true; D.add(wm); }
    for (const [x, z] of [[1, .7], [1, -.7], [-1, .7], [-1, -.7]]) mesh(box(.35, 1.1, .35), B_, {}, D, x, .2, z);
    const rd = new THREE.Group(); rd.position.set(.6, 2.2, 0); D.add(rd); mesh(box(.5, .8, .45), '#2B2B2B', {}, rd, 0, .4, 0); mesh(new THREE.SphereGeometry(.24, 8, 6), '#E0AC83', {}, rd, 0, 1.0, 0); mesh(box(.55, .7, .1), '#111', {}, rd, -.25, .5, 0);  // всадник в чёрном плаще
    mesh(box(.06, .9, .06), '#C9CED6', { metalness: .8 }, rd, .3, .8, 0).rotation.z = -.5;
    mesh(box(1.2, 1.6, .3), '#3E2723', {}, g, 0, .9, 3.25); g.userData.door = g.children[g.children.length - 1]; g.userData.doorZ = 3.4; sign(g, 'ДРАКОН', 0, 2.5, 3.45, 2.6, '#1A1A1F', '#FF3B1F'); return 14; }
  function airportNY(g) { const h = airport(g); const bd = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.5), new THREE.MeshBasicMaterial({ map: canvasTex(512, 180, (c, w, hh) => { c.fillStyle = '#0B0F1A'; c.fillRect(0, 0, w, hh); c.fillStyle = '#FFC928'; c.font = '700 46px "Courier New",monospace'; c.fillText('РЕЙС DM-001', 22, 60); c.fillText('→ НЬЮ-ЙОРК', 22, 112); c.fillStyle = '#4BE37A'; c.fillText('РЕГИСТРАЦИЯ', 22, 162); }) }));
    bd.position.set(0, 4.6, .74); g.add(bd); mesh(box(4.4, 1.7, .1), '#222', {}, g, 0, 4.6, .68); mesh(cyl(.05, .05, 4.2, 6), '#CFD8DC', {}, g, -3.6, 2.1, 2.2); flagAt(g, 'США', -3.6, 2.2, 4.4); return h; }
  function audiHome(g) { paving(g, 9, 6); carBody(g, '#B0B6BE', 0, 0, 0, 2.2, 'coupe').position.y = .3; for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(.42, .08, 8, 20), '#E8EAED', { metalness: .9, roughness: .15 }, g, -3.6 + i * .62, 3.6, 2.2);
    door(g, 0, 1.2, 2.05, 1, 1.8, '#2B2B2B'); return 4.6; }
  function patrick(g) { paving(g, 7, 7, '#E8D6A8'); const r = mesh(new THREE.SphereGeometry(3, 18, 12, 0, 6.283, 0, Math.PI / 2), '#8A6A4A', {}, g, 0, .3, 0); r.scale.set(1, .7, 1);
    mesh(cyl(.05, .05, 1.4, 5), '#555', {}, g, 0, 2.6, 0).rotation.z = .5; mesh(box(.5, .14, .14), '#555', {}, g, -.35, 3.2, 0); door(g, 0, .8, 2.75, 1, 1.2, '#6D4C2A');
    const st = new THREE.Group(); st.position.set(3.4, 0, 2.2); g.add(st); const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 1.5708, rr = i % 2 ? .45 : 1.1; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const s3 = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .4, bevelEnabled: true, bevelSize: .1, bevelThickness: .1 }), new THREE.MeshStandardMaterial({ color: '#FF8FA3' })); s3.position.y = 1.2; st.add(s3); mesh(box(.9, .5, .45), '#7CD992', {}, st, 0, .35, .2); return 3.4; }
  function carShowroom(g) { paving(g, 11, 8); mesh(box(9, .2, 6), '#F4F6F8', {}, g, 0, .4, 0); mesh(box(9, 3.6, 6), glassM(.3), {}, g, 0, 2.3, 0); mesh(box(9.4, .4, 6.4), '#263238', {}, g, 0, 4.3, 0);
    ['#E53935', '#1E88E5', '#FDD835'].forEach((col, i) => carBody(g, col, -3 + i * 3, 0, .6, .9, i === 1 ? 'suv' : 'sedan').position.y = .5); sign(g, 'АВТОСАЛОН', 0, 5.1, 3.25, 5, '#263238', '#FFD21F');
    door(g, 0, 1.4, 3.05, 1.6, 2.2, '#90A4AE'); return 5.5; }
  function drivingSchool(g) {  // автошкола: учебный класс, знак «У» и учебная машина
    paving(g, 10, 7, '#E3F2FD'); mesh(box(8, 3.6, 5), '#F1F8FF', {}, g, 0, 1.9, 0); mesh(box(8.4, .35, 5.4), '#1565C0', {}, g, 0, 3.85, 0);
    win(g, -2.3, 2.3, 2.53); win(g, 2.3, 2.3, 2.53); door(g, 0, 1.2, 2.55, 1.4, 2.1, '#0D47A1');
    sign(g, 'АВТОШКОЛА', 0, 4.55, 2.7, 4.8, '#1565C0', '#FFD21F');
    const u = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#FFD21F'; c.fillRect(0, 0, w, h); c.fillStyle = '#C62828'; c.font = '900 96px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('У', w / 2, h / 2 + 6); }) }));
    u.position.set(0, 5.8, 2.75); g.add(u);
    carBody(g, '#FFFFFF', 3.2, 3.1, .8, .8, 'sedan');  // учебная машина у входа
    return 5.4; }
  function brawl(g) { paving(g, 8, 7, '#7E57C2'); mesh(box(5, 3.6, 4), '#FFD54F', {}, g, 0, 2.1, 0); const rf = mesh(new THREE.ConeGeometry(3.8, 2, 4), '#7E57C2', {}, g, 0, 4.9, 0); rf.rotation.y = Math.PI / 4;
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 1.5708, rr = i % 2 ? .6 : 1.4; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const s = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: true, bevelSize: .08, bevelThickness: .08 }), new THREE.MeshStandardMaterial({ color: '#FFEB3B', emissive: '#FFC107', emissiveIntensity: .6 })); s.position.set(0, 7, 0); s.castShadow = true; g.add(s);
    for (const x of [-1.4, 1.4]) mesh(new THREE.CircleGeometry(.5, 14), '#FFFFFF', {}, g, x, 2.6, 2.02); mesh(box(.12, .5, .05), '#111', {}, g, -1.4, 2.6, 2.05); mesh(box(.12, .5, .05), '#111', {}, g, 1.4, 2.6, 2.05);
    door(g, 0, 1.1, 2.03, 1.2, 1.7, '#5E35B1'); sign(g, 'BRAWL', 0, 4.3, 2.1, 3, '#1A0B3B', '#FFD54F'); return 8.2; }
  function energyStation(g) { paving(g, 10, 7, '#37474F'); mesh(box(8, .3, 5), '#1E2A36', {}, g, 0, 4.4, 0); for (const x of [-3.6, 3.6]) mesh(box(.3, 4.2, .3), '#90A4AE', {}, g, x, 2.3, 0);
    mesh(box(8.1, .12, 5.1), '#00E5FF', { emissive: '#00E5FF', emissiveIntensity: 1.6 }, g, 0, 4.25, 0);
    for (const x of [-1.8, 1.8]) { mesh(box(.9, 2, .7), '#ECEFF1', {}, g, x, 1.3, 0); mesh(box(.6, .6, .05), '#00E5FF', { emissive: '#00E5FF', emissiveIntensity: 1.4 }, g, x, 1.8, .37); }
    const bolt = new THREE.Shape(); bolt.moveTo(.2, 1.4); bolt.lineTo(-.6, -.1); bolt.lineTo(0, -.1); bolt.lineTo(-.3, -1.4); bolt.lineTo(.7, .3); bolt.lineTo(.1, .3); bolt.closePath();
    const bm = new THREE.Mesh(new THREE.ExtrudeGeometry(bolt, { depth: .3, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#FFEB3B', emissive: '#FFD600', emissiveIntensity: 1.5 })); bm.position.set(0, 6.2, 0); bm.scale.setScalar(1.3); g.add(bm);
    sign(g, 'ЭНЕРГИЯ', 0, 4.9, 2.6, 3.4, '#1E2A36', '#00E5FF'); door(g, 0, .8, 2.5, .1, .1, '#37474F'); return 8; }
  function giantHouse(g) { const h = villa(g, '#FFF3E0', '#C9A227', 5, 8); for (const x of [-3.6, 3.6]) { mesh(cyl(.5, .5, h, 10), '#FFFFFF', {}, g, x, h / 2, 2.3); }
    const sp = new THREE.SpotLight('#FFF3C4', 60, 60, .35, .5); sp.position.set(0, h + 14, 6); sp.target = g; g.add(sp); sign(g, 'САМЫЙ БОЛЬШОЙ ДОМ', 0, h + 2.6, 0, 5.4, '#C9A227', '#FFFFFF'); return h + 2; }
  function balloonHouse(g) { paving(g, 6, 6); const hs = new THREE.Group(); hs.position.y = 4.5; g.add(hs); const h = villa(hs, '#F6E3C4', '#4FA3D9', 1, 4.2);
    const cols = ['#E53935', '#FDD835', '#1E88E5', '#43A047', '#8E24AA', '#FB8C00', '#EC407A']; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = (i % 6) * .35, y = h + 4.5 + 3 + (i % 5) * .7;
      mesh(new THREE.SphereGeometry(.55, 10, 8), cols[i % cols.length], { roughness: .3 }, g, Math.cos(a) * r, y, Math.sin(a) * r).scale.y = 1.2; } mesh(cyl(.02, .02, 3, 4), '#EEE', {}, g, 0, h + 4.5 + 1.5, 0);
    for (const x of [-1.6, 1.6]) mesh(cyl(.04, .04, 4.5, 4), '#BDBDBD', {}, g, x, 2.25, 1.5); return h + 4.5 + 7; }
  function anzhi(g) { const h = stadium(g); g.children.forEach(o => { if (o.geometry && o.geometry.type === 'PlaneGeometry') o.visible = false; }); g.traverse(o => { if (o.isMesh && o.material.color && o.material.color.getHexString() === 'e53935') o.material = mat('#F2C230'); }); sign(g, 'АНЖИ АРЕНА', 0, 7, 8.9, 6, '#0F6B3A', '#F2C230'); return h; }
  function musicSchool(g) { paving(g, 9, 6); mesh(box(7, 4.4, 4), '#F5F0E6', {}, g, 0, 2.5, 0); mesh(box(7.4, .3, 4.4), '#3E2723', {}, g, 0, 4.85, 0);
    for (let i = 0; i < 14; i++) mesh(box(.46, 1.1, .1), '#FFFFFF', {}, g, -3.2 + i * .49, 1.1, 2.05); for (const i of [0, 1, 3, 4, 5, 7, 8, 10, 11, 12]) mesh(box(.28, .7, .12), '#111', {}, g, -3 + i * .49, 1.35, 2.08);
    for (const [x, y] of [[-2.2, 3.4], [0, 3.6], [2.2, 3.3]]) { mesh(new THREE.SphereGeometry(.35, 10, 8), '#111', {}, g, x, y, 2.1).scale.set(1.3, 1, .4); mesh(box(.08, 1.2, .08), '#111', {}, g, x + .4, y + .6, 2.1); }
    door(g, 3, 1.1, 2.03, .9, 1.6, '#3E2723'); sign(g, 'МУЗЫКАЛЬНОЕ УЧИЛИЩЕ', 0, 5.6, 2.1, 5.6, '#3E2723', '#F5F0E6'); return 6.3; }
  function pyramidMosque(g) { paving(g, 10, 10, '#E8E6E0'); const p = mesh(new THREE.ConeGeometry(5, 6, 4), '#FAFAFA', {}, g, 0, 3.3, 0); p.rotation.y = Math.PI / 4;
    mesh(new THREE.SphereGeometry(1.3, 16, 10, 0, 6.283, 0, Math.PI / 2), '#2E9E6A', {}, g, 0, 5.9, 0); mesh(new THREE.ConeGeometry(.15, .7, 6), '#FFD21F', {}, g, 0, 7.5, 0);
    for (const [x, z] of [[-4.4, 4.4], [4.4, 4.4]]) { mesh(cyl(.35, .4, 8, 10), '#FAFAFA', {}, g, x, 4.3, z); mesh(new THREE.ConeGeometry(.5, 1.3, 10), '#2E9E6A', {}, g, x, 8.9, z); }
    mesh(box(1.6, 2.2, .4), '#2E9E6A', {}, g, 0, 1.4, 3.5); g.userData.door = g.children[g.children.length - 1]; g.userData.doorZ = 3.75; return 9.6; }
  function school96(g) { paving(g, 10, 6); mesh(box(8.4, 4.6, 4), '#FAFAFA', {}, g, 0, 2.6, 0); mesh(box(8.8, .3, 4.4), '#90A4AE', {}, g, 0, 5.05, 0); for (const x of [-3, -1.5, 1.5, 3]) for (const y of [1.6, 3.6]) win(g, x, y, 2.03);
    door(g, 0, 1.2, 2.03, 1.3, 2, '#455A64'); sign(g, 'ШКОЛА №96', 0, 3.9, 2.05, 3.2, '#1E88E5', '#FFFFFF');
    const m = new THREE.Group(); m.position.set(0, 5.2, 0); g.add(m); for (const x of [-.25, .25]) mesh(box(.32, 1, .32), '#FFFFFF', {}, m, x, .5, 0); mesh(box(.9, 1.1, .5), '#D52B1E', {}, m, 0, 1.55, 0);
    for (let i = 0; i < 4; i++) mesh(box(.23, .27, .52), i % 2 ? '#FFFFFF' : '#D52B1E', {}, m, -.34 + i * .23, 1.55, 0); mesh(new THREE.SphereGeometry(.32, 10, 8), '#E0AC83', {}, m, 0, 2.35, 0); mesh(new THREE.SphereGeometry(.34, 10, 6, 0, 6.3, 0, 1.4), '#C9A66B', {}, m, 0, 2.45, -.04);
    mesh(box(.25, 1, .25), '#D52B1E', {}, m, .62, 2.1, 0).rotation.z = -.4; flagAt(m, 'Казахстан', .85, 0, 3.2, 1.6); return 9; }
  function aliTower(g) { paving(g, 8, 8); const gl = matG('#5D7FA3', { metalness: .7, roughness: .15 }); mesh(box(5.2, 22, 5.2), gl, {}, g, 0, 11.3, 0); for (let y = 1.6; y < 22; y += 1.8) mesh(box(5.26, .1, 5.26), '#CFD8DC', {}, g, 0, y, 0);
    const L = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), new THREE.MeshBasicMaterial({ map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#C9A227'; c.font = '900 210px "Arial Black",Arial'; c.textAlign = 'center'; c.fillText('АЛИ', w / 2, 210); }), transparent: true })); L.position.set(0, 19.5, 2.66); g.add(L);
    door(g, 0, 1.3, 2.62, 1.6, 2.3, '#263238'); flagAt(g, 'Казахстан', 1.6, -1.6, 4.4, 22.3); return 27; }
  function princessCastle(g) { const P = '#F8BBD0', V = '#AB47BC'; paving(g, 10, 8, '#F3E5F5'); mesh(box(6, 4, 3.6), P, {}, g, 0, 2.3, -.4);
    for (const [x, z, h] of [[-3.2, 1.4, 6], [3.2, 1.4, 6], [-3.2, -2.2, 7.5], [3.2, -2.2, 7.5], [0, -1, 9]]) { mesh(cyl(.9, .95, h, 12), '#FCE4EC', {}, g, x, h / 2 + .3, z); mesh(new THREE.ConeGeometry(1.2, 2.6, 12), V, {}, g, x, h + 1.6, z); mesh(new THREE.SphereGeometry(.18, 8, 6), '#FFD21F', { emissive: '#FFC107', emissiveIntensity: .8 }, g, x, h + 3, z); }
    for (const x of [-1.6, 1.6]) mesh(box(.6, .9, .08), '#FFF3C4', { emissive: '#FFE082', emissiveIntensity: .7 }, g, x, 3, 1.43); const cr = mesh(new THREE.TorusGeometry(.6, .12, 6, 12), '#FFD21F', { metalness: .8 }, g, 0, 5.1, 1.5); cr.rotation.x = Math.PI / 2;
    door(g, 0, 1.2, 1.43, 1.3, 2, '#7B1FA2'); return 12.6; }
  function martial(g) { paving(g, 9, 6); mesh(box(7, 3.4, 4.2), '#ECEFF1', {}, g, 0, 2, 0); const rf = mesh(box(7.4, .5, 4.6), '#1E5BC6', {}, g, 0, 3.95, 0);
    const gl = new THREE.Group(); gl.position.set(0, 5.2, 0); g.add(gl); const fist = mesh(new THREE.SphereGeometry(.9, 14, 10), '#D62839', { roughness: .35 }, gl); fist.scale.set(1.1, 1, 1.3); mesh(cyl(.55, .6, .9, 12), '#FFFFFF', {}, gl, 0, -.9, 0); mesh(new THREE.SphereGeometry(.38, 10, 8), '#D62839', {}, gl, .75, .15, .4);
    door(g, 0, 1.1, 2.13, 1.3, 1.8, '#1E5BC6'); sign(g, 'ЕДИНОБОРСТВА', 0, 3.1, 2.14, 4.2, '#1E5BC6', '#FFFFFF'); for (const x of [-2.6, 2.6]) win(g, x, 1.8, 2.13); return 7; }
  // ---- здания серии 13 (по комментариям под сериями 11–12; марки машин без логотипов) ----
  function superCar(col) { return g => { paving(g, 9, 6, '#2B2F36'); const c = carBody(g, col, 0, 0, 0, 2.2, 'coupe'); c.position.y = .3;
    mesh(box(4.2, .12, .5), '#111', {}, g, 0, 3.05, -1.9); for (const x of [-1.7, 1.7]) mesh(box(.12, .7, .12), '#111', {}, g, x, 2.7, -1.9);  // спойлер
    door(g, 0, 1.2, 2.05, 1, 1.8, '#1A1A1A'); return 4.4; }; }
  function camper(g) { paving(g, 9, 6, '#8D9AA6'); const t = new THREE.Group(); t.position.y = 1.1; g.add(t); const h = villa(t, '#FFF8E1', '#E57373', 1, 4.6);
    mesh(box(6.4, .35, 4.2), '#455A64', {}, g, 0, .95, 0); for (const [x, z] of [[-2, 2], [2, 2], [-2, -2], [2, -2]]) { const w = mesh(cyl(.75, .75, .5, 18), '#1A1A1A', {}, g, x, .75, z); w.rotation.x = Math.PI / 2; mesh(cyl(.35, .35, .52, 12), '#B0BEC5', {}, g, x, .75, z).rotation.x = Math.PI / 2; }
    mesh(box(1.6, .2, .2), '#455A64', {}, g, 3.9, .9, 0); sign(g, 'ДОМ НА КОЛЁСАХ', 0, h + 2, 2.3, 4, '#E57373', '#FFFFFF'); return h + 2.6; }
  function expoSphere(g) { paving(g, 10, 10, '#DDE3EA'); mesh(cyl(3.2, 4.2, 1.6, 24), '#B0BEC5', { metalness: .5 }, g, 0, .8, 0);
    const sp = mesh(new THREE.SphereGeometry(4.6, 32, 24), glassM(.35), {}, g, 0, 6, 0); for (let i = 0; i < 6; i++) { const r = mesh(new THREE.TorusGeometry(4.62, .06, 6, 48), '#CFD8DC', { metalness: .9 }, g, 0, 6, 0); r.rotation.y = i / 6 * Math.PI; }
    mesh(new THREE.TorusGeometry(4.62, .06, 6, 48), '#CFD8DC', { metalness: .9 }, g, 0, 6, 0).rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(1.1, 16, 12), '#7FD8FF', { emissive: '#3FB0FF', emissiveIntensity: 1.6 }, g, 0, 6, 0);
    door(g, 0, 1, 4.1, 1.4, 1.6, '#455A64'); sign(g, 'ЭКСПО', 0, 1.2, 4.3, 2.6, '#1E5BC6', '#FFFFFF'); flagAt(g, 'Казахстан', 3.6, 3.6, 3.4); return 11; }
  function hillHouse(g) { paving(g, 10, 10, '#7C8B5A'); const m = mesh(new THREE.ConeGeometry(5, 6.5, 9), '#8D7B68', { roughness: 1 }, g, 0, 3.25, 0); m.scale.set(1, 1, .9);
    mesh(new THREE.ConeGeometry(2.2, 1.2, 9), '#6FA35A', {}, g, 0, 6.2, 0); const t = new THREE.Group(); t.position.y = 6.3; t.scale.setScalar(.55); g.add(t); const h = villa(t, '#FFF3E0', '#8D4F2C', 1, 4);
    for (let i = 0; i < 8; i++) { const a = i * .8, r = 4.4 - i * .45; mesh(box(1.1, .2, .7), '#BCAAA4', {}, g, Math.cos(a) * r, .4 + i * .75, Math.sin(a) * r).rotation.y = -a; }  // тропинка-лестница вокруг горы
    door(g, 0, .8, 4.4, .1, .1, '#8D7B68'); return 6.3 + h * .55 + 1; }
  function luzhniki(g) { const h = stadium(g); g.children.forEach(o => { if (o.geometry && o.geometry.type === 'PlaneGeometry') o.visible = false; }); sign(g, 'ЛУЖНИКИ', 0, h + .8, 7.6, 6, '#C62828', '#FFFFFF'); return h + 1.6; }
  function school78(g) { paving(g, 10, 6); mesh(box(8.4, 4.6, 4), '#FFF3E0', {}, g, 0, 2.6, 0); mesh(box(8.8, .3, 4.4), '#E57373', {}, g, 0, 5.05, 0); for (const x of [-3, -1.5, 1.5, 3]) for (const y of [1.6, 3.6]) win(g, x, y, 2.03);
    door(g, 0, 1.2, 2.03, 1.3, 2, '#5D4037'); sign(g, 'ШКОЛА №78', 0, 3.9, 2.05, 3.2, '#E57373', '#FFFFFF'); mesh(cyl(.05, .05, 3, 6), '#CFD8DC', {}, g, 3.6, 6.6, 0); mesh(box(1.2, .8, .05), '#FFD21F', {}, g, 4.2, 7.7, 0); return 8.2; }
  Object.assign(BUILD, { 'суперкар': superCar('#D50000'), 'суперкар2': superCar('#FFC400'), 'домнаколёсах': camper, 'экспо': expoSphere, 'домнагоре': hillHouse, 'лужники': luzhniki, 'школа78': school78 });
  Object.assign(FLAG_DRAW, { 'США': (c, w, h) => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#FFFFFF' : '#B22234'; c.fillRect(0, i * h / 13, w, h / 13 + 1); } c.fillStyle = '#3C3B6E'; c.fillRect(0, 0, w * .4, h * 7 / 13); } });
  Object.assign(BUILD, { 'дракон': dragon, 'аэропортny': airportNY, 'аудидом': audiHome, 'патрик': patrick, 'автосалон': carShowroom, 'автошкола': drivingSchool, 'бравл': brawl, 'энергозаправка': energyStation, 'гигант': giantHouse, 'шарики': balloonHouse, 'анжи': anzhi, 'училище': musicSchool, 'мечетьпирамида': pyramidMosque, 'школа96': school96, 'али': aliTower, 'принцесса': princessCastle, 'единоборства': martial });
  Object.assign(BUILD, { 'отель': hotel, 'парковка': parking, 'гимназия': gymnasium, 'школа67': school67, 'танцы': danceHall, 'кондитерская': bakery, 'банк': bank, 'радио': radioStudio, 'госдом': govHouse });
  // ---------- идеи помощника мэра Владимира (27.11): профессии, отдых, достопримечательности ----------
  const spinners = [];  // крутятся в update(): колесо обозрения, карусель, телескоп
  const glassV = (c = '#8FD3FF') => mat(c, { transparent: true, opacity: .45, metalness: .3, roughness: .1 });
  function market(g) { mesh(box(11, .2, 9), '#BCAAA4', {}, g, 0, .1, 0);  // фермерский рынок: прилавки под тентами, ящики с урожаем деревни
    const C_ = ['#E53935', '#43A047', '#FB8C00', '#1E88E5', '#FDD835', '#8E24AA'];
    for (let i = 0; i < 6; i++) { const x = -3.6 + (i % 3) * 3.6, z = i < 3 ? -2 : 2.4; mesh(box(2.8, .9, 1.2), '#8D6E63', {}, g, x, .55, z);
      for (const xx of [-1.3, 1.3]) mesh(box(.1, 2.4, .1), '#5D4037', {}, g, x + xx, 1.3, z - .5); const aw = mesh(box(3.1, .12, 1.8), C_[i], {}, g, x, 2.5, z); aw.rotation.x = -.18;
      for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(.17, 6, 5), C_[(i + k) % 6], {}, g, x - 1 + k * .5, 1.12, z + .15); }
    sign(g, 'ФЕРМЕРСКИЙ РЫНОК', 0, 4.2, 4.3, 7); mesh(box(.15, 4, .15), '#5D4037', {}, g, -3.4, 2, 4.2); mesh(box(.15, 4, .15), '#5D4037', {}, g, 3.4, 2, 4.2); return 5; }
  function vet(g) { mesh(box(8, 3.4, 6), '#FAFAFA', {}, g, 0, 1.7, 0); mesh(box(8.4, .3, 6.4), '#43A047', {}, g, 0, 3.55, 0); door(g, 0, 1, 3.05, 1.6, 2, '#2E7D32');
    mesh(box(1.8, .5, .15), '#43A047', {}, g, -2.6, 2.4, 3.1); mesh(box(.5, 1.8, .15), '#43A047', {}, g, -2.6, 2.4, 3.1);  // крест
    for (const x of [2.2, 3.2]) mesh(new THREE.SphereGeometry(.28, 8, 6), '#6D4C41', {}, g, x, 2.6, 3.1); mesh(new THREE.SphereGeometry(.42, 8, 6), '#6D4C41', {}, g, 2.7, 2, 3.1);  // лапка
    sign(g, 'ВЕТКЛИНИКА', 0, 4.4, 3.2, 5, '#43A047', '#FFFFFF'); for (let i = 0; i < 8; i++) mesh(box(.1, .8, .1), '#A1887F', {}, g, -4 + i * 1.15, .4, 5);
    const d = animal('собака'); d.position.set(2, 0, 4.3); g.add(d); const c = animal('кошка'); c.position.set(-2, 0, 4.2); g.add(c); return 4.6; }
  function fireStation(g) { mesh(box(10, 4.4, 7), '#C62828', {}, g, 0, 2.2, 0); mesh(box(10.4, .35, 7.4), '#ECEFF1', {}, g, 0, 4.55, 0);
    for (const x of [-3.2, 0, 3.2]) { mesh(box(2.6, 3, .15), '#ECEFF1', {}, g, x, 1.5, 3.55); for (let k = 0; k < 4; k++) mesh(box(2.5, .06, .17), '#B0BEC5', {}, g, x, .4 + k * .7, 3.56); }
    mesh(box(2.2, 9, 2.2), '#B71C1C', {}, g, 4, 4.5, -2.2); mesh(box(2.6, .4, 2.6), '#ECEFF1', {}, g, 4, 9.2, -2.2); mesh(new THREE.SphereGeometry(.35, 10, 8), '#FF1744', { emissive: '#FF1744', emissiveIntensity: 1.2 }, g, 4, 9.7, -2.2);
    const tr = new THREE.Group(); tr.position.set(-1.2, 0, 5.6); g.add(tr); mesh(box(5, 1.8, 2), '#D32F2F', {}, tr, 0, 1.2, 0); mesh(box(1.6, 1.4, 2), '#D32F2F', {}, tr, 2.6, 1.4, 0); mesh(box(1.3, .7, 2.02), '#BBDEFB', {}, tr, 2.7, 1.8, 0);
    mesh(box(4.4, .15, .5), '#ECEFF1', {}, tr, -.3, 2.3, 0).rotation.z = .12; for (const x of [-1.7, 1, 2.6]) for (const z of [-1, 1]) mesh(cyl(.42, .42, .3, 12), '#212121', {}, tr, x, .42, z).rotation.x = Math.PI / 2;
    mesh(box(.5, .25, .5), '#2196F3', { emissive: '#2196F3', emissiveIntensity: 1 }, tr, 2.6, 2.2, 0); sign(g, 'ПОЖАРНАЯ ЧАСТЬ', -1.6, 4, 3.75, 5.5, '#ECEFF1', '#C62828'); return 9.6; }
  function technopark(g) { mesh(box(9, 14, 7), glassV('#4FC3F7'), {}, g, 0, 7, 0); for (let y = 1; y < 14; y += 2.3) mesh(box(9.1, .15, 7.1), '#ECEFF1', {}, g, 0, y, 0);
    for (let k = 0; k < 4; k++) { mesh(box(.9, 2.4, .9), '#263238', {}, g, -3 + k * 2, 1.3, -1.5); for (let l = 0; l < 4; l++) mesh(box(.12, .12, .02), l % 2 ? '#00E676' : '#2979FF', { emissive: l % 2 ? '#00E676' : '#2979FF', emissiveIntensity: 1.5 }, g, -3 + k * 2, .6 + l * .5, -1.04); }
    mesh(cyl(.08, .08, 4, 6), '#B0BEC5', {}, g, 2.5, 16, -1); mesh(new THREE.SphereGeometry(.8, 12, 8, 0, 6.3, 0, 1.4), '#ECEFF1', {}, g, -2.5, 14.3, -1).rotation.x = -.6;
    door(g, 0, 1, 3.55, 1.8, 2, '#263238'); sign(g, 'IT-ТЕХНОПАРК', 0, 15, 3.6, 6, '#263238', '#4FC3F7'); return 16; }
  function tvTower(g) { mesh(box(5, 1, 5), '#B0BEC5', {}, g, 0, .5, 0); for (let k = 0; k < 6; k++) mesh(cyl(1.2 - k * .14, 1.4 - k * .14, 6, 10), k % 2 ? '#FFFFFF' : '#E53935', {}, g, 0, 3.5 + k * 6, 0);
    mesh(cyl(3.2, 2.2, 2.2, 16), glassV('#B3E5FC'), {}, g, 0, 26, 0); mesh(cyl(3.4, 3.4, .3, 16), '#ECEFF1', {}, g, 0, 27.2, 0); mesh(cyl(3.4, 3.4, .3, 16), '#ECEFF1', {}, g, 0, 24.8, 0);
    mesh(cyl(.15, .35, 12, 6), '#E53935', {}, g, 0, 40, 0); mesh(new THREE.SphereGeometry(.4, 10, 8), '#FF1744', { emissive: '#FF1744', emissiveIntensity: 1.5 }, g, 0, 46.2, 0);
    sign(g, 'ТЕЛЕБАШНЯ «ДОБРЫЙ МИР»', 0, 2.6, 2.6, 5.2, '#1d2340', '#FFD21F'); return 46; }
  function greenhouse(g) { mesh(cyl(7, 7, .3, 24), '#8D6E63', {}, g, 0, .15, 0); mesh(new THREE.SphereGeometry(6.5, 20, 12, 0, 6.3, 0, Math.PI / 2), glassV('#C8F7DC'), {}, g, 0, .3, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = Math.cos(a) * 3, z = Math.sin(a) * 3; mesh(cyl(.18, .25, 3.5, 6), '#795548', {}, g, x, 2, z); for (let k = 0; k < 5; k++) { const l = mesh(box(2, .08, .5), '#2E7D32', {}, g, x + Math.cos(k * 1.26) * .9, 3.8, z + Math.sin(k * 1.26) * .9); l.rotation.y = -k * 1.26; l.rotation.z = -.4; } }
    mesh(new THREE.SphereGeometry(1.2, 12, 8), '#E91E63', {}, g, 0, 1, 0); for (const r of [6.5]) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; const rib = mesh(new THREE.TorusGeometry(r, .06, 4, 24, Math.PI), '#ECEFF1', {}, g, 0, .3, 0); rib.rotation.y = a; }
    door(g, 0, 1, 6.4, 1.6, 2, '#2E7D32'); sign(g, 'ОРАНЖЕРЕЯ · ТРОПИКИ', 0, 8, 0, 6, '#2E7D32', '#FFFFFF'); return 8; }
  function cinema(g) { mesh(box(24, .15, 24), '#6D8B5E', {}, g, 0, .08, 0);  // кинотеатр под открытым небом: экран с кадром из серий, ряды скамеек и машин
    const scr = canvasTex(1024, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d2340'); gr.addColorStop(1, '#3A57C4'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = '#7CC36E'; c.beginPath(); c.ellipse(512, 470, 420, 120, 0, 0, 6.3); c.fill(); for (let i = 0; i < 14; i++) { c.fillStyle = ['#E53935', '#FDD835', '#1E88E5', '#FFFFFF'][i % 4]; c.fillRect(160 + i * 50, 360 - (i % 4) * 30, 34, 60 + (i % 4) * 30); }
      c.fillStyle = '#FFD21F'; c.textAlign = 'center'; c.font = '900 76px "Arial Black",Arial'; c.fillText('ДОБРЫЙ МИР', w / 2, 110); c.font = '700 44px Arial'; c.fillStyle = '#FFFFFF'; c.fillText('🗝 Золотой ключик · новые серии', w / 2, 180); });
    mesh(box(16, 9, .5), '#263238', {}, g, 0, 6, -9); const sc = new THREE.Mesh(new THREE.PlaneGeometry(15, 8), new THREE.MeshBasicMaterial({ map: scr })); sc.position.set(0, 6, -8.7); g.add(sc);
    for (const x of [-6, 6]) mesh(box(.6, 10.5, .6), '#37474F', {}, g, x, 5.2, -9.2);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) mesh(box(2.4, .5, .6), '#8D6E63', {}, g, -6 + k * 3, .5, -2 + r * 2.2);
    [['#E53935', -6], ['#FDD835', -2], ['#1E88E5', 2], ['#43A047', 6]].forEach(([c, x]) => { mesh(box(2, 1, 3.6), c, {}, g, x, .7, 7.5); mesh(box(1.8, .7, 1.8), c, {}, g, x, 1.5, 7.9); });
    mesh(box(2.4, 2.4, 2), '#5D4037', {}, g, 0, 1.2, 10.5); const beam = mesh(new THREE.ConeGeometry(4, 19, 12, 1, true), '#FFF8E1', { transparent: true, opacity: .12, side: THREE.DoubleSide, emissive: '#FFF8E1', emissiveIntensity: .6 }, g, 0, 4, 1); beam.rotation.x = Math.PI / 2 - .12;
    sign(g, 'КИНОТЕАТР «ДОБРЫЙ МИР»', 0, 3.2, 11.6, 7); return 11; }
  function funPark(g) { mesh(box(25, .15, 25), '#A5D6A7', {}, g, 0, .08, 0);  // парк аттракционов: колесо обозрения, горки, карусель, мороженое
    const wheel = new THREE.Group(); wheel.position.set(-5, 11, -6); g.add(wheel); spinners.push([wheel, 'z', .25]);
    for (const z of [-1.2, 1.2]) { const L1 = mesh(box(.4, 12, .4), '#ECEFF1', {}, g, -8, 5.5, -6 + z); L1.rotation.z = -.5; const L2 = mesh(box(.4, 12, .4), '#ECEFF1', {}, g, -2, 5.5, -6 + z); L2.rotation.z = .5; }
    mesh(new THREE.TorusGeometry(8, .2, 6, 40), '#E91E63', {}, wheel, 0, 0, 0); mesh(new THREE.TorusGeometry(8, .2, 6, 40), '#E91E63', {}, wheel, 0, 0, -.8);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const sp = mesh(box(.12, 8, .12), '#FFFFFF', {}, wheel, Math.cos(a) * 4, Math.sin(a) * 4, -.4); sp.rotation.z = a - Math.PI / 2;
      const cab = mesh(box(1.1, 1.1, 1.1), ['#FDD835', '#29B6F6', '#66BB6A', '#FF7043'][i % 4], {}, wheel, Math.cos(a) * 8, Math.sin(a) * 8 - .7, -.4); cab.userData.keepUp = true; }
    const pts = []; for (let i = 0; i <= 80; i++) { const u = i / 80 * 6.283; pts.push(new THREE.Vector3(5 + Math.cos(u) * 6, 2.2 + 3 * Math.sin(u * 2) ** 2 + (u > 3 && u < 4.2 ? 3 : 0), 3 + Math.sin(u) * 5)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, .22, 6, true), '#E53935', {}, g); for (let i = 0; i < 80; i += 5) mesh(box(.2, pts[i].y, .2), '#ECEFF1', {}, g, pts[i].x, pts[i].y / 2, pts[i].z);
    const car = new THREE.Group(); mesh(box(1.4, .6, .8), '#FDD835', {}, car); g.add(car); car.userData.path = pts; spinners.push([car, 'path', .12]);
    const car_ = new THREE.Group(); car_.position.set(6, 0, -6); g.add(car_); spinners.push([car_, 'y', .6]); mesh(cyl(3.2, 3.2, .4, 20), '#FFF59D', {}, car_, 0, .4, 0); mesh(new THREE.ConeGeometry(3.6, 1.8, 20), '#E91E63', {}, car_, 0, 4.5, 0); mesh(cyl(.25, .25, 4, 8), '#FFD21F', {}, car_, 0, 2.2, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; mesh(cyl(.05, .05, 3, 4), '#FFD21F', {}, car_, Math.cos(a) * 2.6, 2.1, Math.sin(a) * 2.6); const hrs = mesh(box(.9, .6, .3), ['#FFFFFF', '#8D6E63', '#FFB74D'][i % 3], {}, car_, Math.cos(a) * 2.6, 1.4, Math.sin(a) * 2.6); hrs.rotation.y = -a; }
    for (let i = 0; i < 3; i++) { const x = -10 + i * 4; mesh(box(2.2, 1.6, 1.6), '#FFFFFF', {}, g, x, .8, 10); mesh(new THREE.ConeGeometry(1.7, 1.2, 4), ['#F48FB1', '#81D4FA', '#FFE082'][i], {}, g, x, 2.2, 10).rotation.y = .785; mesh(new THREE.ConeGeometry(.25, .6, 8), '#D7A86E', {}, g, x, 3.2, 10).rotation.x = Math.PI; mesh(new THREE.SphereGeometry(.28, 8, 6), '#F48FB1', {}, g, x, 3.55, 10); }
    sign(g, 'ПАРК АТТРАКЦИОНОВ', 6, 2.4, 11.8, 7); return 20; }
  function zooPark(g) { mesh(box(25, .15, 25), '#9CCC65', {}, g, 0, .08, 0);  // зоопарк: редкие звери, которых нет в деревне
    const pen = (x, z, w, d, col) => { mesh(box(w, .1, d), col, {}, g, x, .18, z); for (const [px, pz, ww, dd] of [[x, z - d / 2, w, .12], [x, z + d / 2, w, .12], [x - w / 2, z, .12, d], [x + w / 2, z, .12, d]]) mesh(box(ww, 1.1, dd), '#8D6E63', {}, g, px, .55, pz); };
    pen(-6, -6, 9, 8, '#E6C35C'); pen(6, -6, 9, 8, '#A5D6A7'); pen(-6, 5, 9, 8, '#D7CCC8'); pen(6, 5, 9, 8, '#81D4FA');
    const gir = new THREE.Group(); gir.position.set(-6, 0, -6); g.add(gir); mesh(box(1.6, 1, .8), '#F9A825', {}, gir, 0, 2, 0); mesh(box(.4, 2.6, .4), '#F9A825', {}, gir, .8, 3.6, 0).rotation.z = -.2; mesh(box(.7, .5, .45), '#F9A825', {}, gir, 1.2, 4.9, 0); for (const [x, z] of [[-.6, -.3], [.6, -.3], [-.6, .3], [.6, .3]]) mesh(box(.18, 1.6, .18), '#F9A825', {}, gir, x, .8, z);
    for (let k = 0; k < 6; k++) mesh(box(.3, .3, .05), '#6D4C41', {}, gir, -.5 + (k % 3) * .5, 2.1 + (k > 2 ? .2 : -.2), .42);
    const el = new THREE.Group(); el.position.set(6, 0, -6); g.add(el); mesh(box(2.6, 1.8, 1.6), '#9E9E9E', {}, el, 0, 2, 0); mesh(box(1.2, 1.2, 1.2), '#9E9E9E', {}, el, 1.8, 2.4, 0); mesh(box(.3, 1.6, .3), '#9E9E9E', {}, el, 2.5, 1.3, 0); for (const z of [-.8, .8]) mesh(box(.1, 1, .8), '#BDBDBD', {}, el, 1.5, 2.4, z); for (const [x, z] of [[-.9, -.5], [.9, -.5], [-.9, .5], [.9, .5]]) mesh(box(.45, 1.2, .45), '#9E9E9E', {}, el, x, .6, z);
    const li = new THREE.Group(); li.position.set(-6, 0, 5); g.add(li); mesh(box(1.6, .7, .7), '#FFB300', {}, li, 0, .9, 0); mesh(new THREE.SphereGeometry(.6, 10, 8), '#8D4B2B', {}, li, .9, 1.2, 0); mesh(box(.45, .45, .45), '#FFB300', {}, li, 1.2, 1.2, 0); for (const [x, z] of [[-.6, -.25], [.6, -.25], [-.6, .25], [.6, .25]]) mesh(box(.18, .6, .18), '#FFB300', {}, li, x, .3, z);
    const zb = new THREE.Group(); zb.position.set(-3.5, 0, 7); g.add(zb); for (let k = 0; k < 5; k++) mesh(box(.28, .75, .72), k % 2 ? '#212121' : '#FAFAFA', {}, zb, -.6 + k * .28, 1.1, 0); mesh(box(.5, .5, .4), '#FAFAFA', {}, zb, .9, 1.5, 0); for (const [x, z] of [[-.5, -.25], [.5, -.25], [-.5, .25], [.5, .25]]) mesh(box(.14, .8, .14), '#212121', {}, zb, x, .4, z);
    mesh(cyl(3, 3, .12, 20), '#4FC3F7', {}, g, 6, .25, 5); for (let k = 0; k < 5; k++) { const pg = new THREE.Group(); pg.position.set(4 + k * .9, 0, 7.5); g.add(pg); mesh(box(.4, .7, .35), '#212121', {}, pg, 0, .45, 0); mesh(box(.3, .5, .05), '#FAFAFA', {}, pg, 0, .45, .18); mesh(box(.15, .08, .1), '#FFA000', {}, pg, 0, .7, .22); }
    mesh(box(4, 3, .4), '#5D4037', {}, g, 0, 1.5, 12); sign(g, 'ЗООПАРК', 0, 3.6, 12.25, 4.2, '#2E7D32', '#FFFFFF'); return 6; }
  function beach(g) { mesh(box(25, .12, 25), '#F3D9A4', {}, g, 0, .07, 0); mesh(box(25, .1, 13), '#29B6F6', { roughness: .15 }, g, 0, .16, -6);  // пляж и аквапарк с пирсом
    mesh(box(2.4, .3, 11), '#8D6E63', {}, g, -7, .5, -6.5); for (let k = 0; k < 6; k++) for (const x of [-8, -6]) mesh(cyl(.12, .12, 1.4, 6), '#5D4037', {}, g, x, .1, -11 + k * 2);
    const bt = new THREE.Group(); bt.position.set(-4.2, .3, -10); g.add(bt); mesh(box(3, .6, 1.3), '#FFFFFF', {}, bt, 0, 0, 0); mesh(box(3.2, .2, 1.4), '#1E88E5', {}, bt, 0, -.25, 0);
    mesh(box(2.2, 6, 2.2), '#FFCA28', {}, g, 7, 3, -1); const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push(new THREE.Vector3(7 + Math.sin(u * 7) * 3 * u, 6 - u * 5.6, -1 - u * 9)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .6, 10), '#E91E63', {}, g); const pts2 = pts.map(p => new THREE.Vector3(14 - p.x + 0, p.y, p.z)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 60, .6, 10), '#00BCD4', {}, g);
    for (let i = 0; i < 4; i++) { const x = -8 + i * 4.5; mesh(cyl(.06, .06, 2.6, 6), '#ECEFF1', {}, g, x, 1.3, 6); mesh(new THREE.ConeGeometry(1.6, .8, 10), ['#E53935', '#FDD835', '#1E88E5', '#43A047'][i], {}, g, x, 2.7, 6); mesh(box(.8, .2, 2), '#FFFFFF', {}, g, x + 1.2, .3, 8); }
    sign(g, 'ПЛЯЖ · АКВАПАРК', 0, 2.6, 11.8, 6.5, '#29B6F6', '#FFFFFF'); return 7; }
  function hq(g) {  // штаб хелперов и админов (идея @mynameiskoven): белый корпус, синие пилоны, стеклянный пояс, светящийся щит с деревом
    mesh(box(15, .15, 13), '#C9B58E', {}, g, 0, .08, 0); mesh(box(9, .3, 7.5), '#E0E0E0', {}, g, 0, .15, 0);
    mesh(box(8, 3.4, 6.5), '#F5F5F5', {}, g, 0, 2, 0); mesh(box(8.3, 1.8, 6.8), glassV('#90CAF9'), {}, g, 0, 4.6, 0); mesh(box(8.6, .5, 7.1), '#ECEFF1', {}, g, 0, 5.75, 0);
    for (const y of [3.75, 5.5]) mesh(box(8.5, .08, 7), '#4FC3F7', { emissive: '#4FC3F7', emissiveIntensity: 1.4 }, g, 0, y, 0);
    for (const x of [-3.4, -1.4, 1.4, 3.4]) { mesh(box(.55, 3.4, .2), '#1A237E', {}, g, x, 2, 3.3); mesh(box(.06, 3, .22), '#4FC3F7', { emissive: '#4FC3F7', emissiveIntensity: 1.2 }, g, x + .35, 2, 3.3); }
    door(g, 0, 1.2, 3.3, 1.5, 2.2, '#263238'); sign(g, 'ШТАБ ДК', 0, 2.75, 3.45, 2.4, '#263238', '#FFFFFF');
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 296, (c, w, h) => { c.strokeStyle = '#80D8FF'; c.lineWidth = 14; c.fillStyle = 'rgba(41,121,255,.45)';
      c.beginPath(); c.moveTo(w / 2, 10); c.lineTo(w - 14, 50); c.lineTo(w - 26, 170); c.quadraticCurveTo(w / 2, 280, w / 2, 286); c.quadraticCurveTo(w / 2, 280, 26, 170); c.lineTo(14, 50); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#E1F5FE'; c.beginPath(); c.arc(w / 2, 120, 50, 0, 6.3); c.fill(); c.fillRect(w / 2 - 8, 150, 16, 70); }) }));
    sh.position.set(0, 4.7, 3.5); g.add(sh); mesh(box(.3, .3, .3), '#80D8FF', { emissive: '#80D8FF', emissiveIntensity: 2 }, g, 0, 6.2, 0);
    for (const [x, z] of [[-6, 5], [6, 5], [-6.5, -4], [6.5, -4], [-3, 6], [3, 6]]) { mesh(cyl(.12, .15, 1.2, 6), '#6D4C41', {}, g, x, .6, z); mesh(new THREE.SphereGeometry(.95, 10, 8), '#689F38', {}, g, x, 1.7, z); }
    for (const [x, z] of [[-4.5, 5.6], [4.5, 5.6], [-7, 0], [7, 0]]) { mesh(cyl(.06, .06, 2, 6), '#37474F', {}, g, x, 1, z); mesh(new THREE.SphereGeometry(.18, 8, 6), '#FFF8E1', { emissive: '#FFE082', emissiveIntensity: 1.2 }, g, x, 2.1, z); }
    sign(g, 'ШТАБ ДК', 0, 7.4, .02, 7.5, '#1A237E', '#FFFFFF'); sign(g, 'ШТАБ ДК', 0, 7.4, -.02, 7.5, '#1A237E', '#FFFFFF', Math.PI); mesh(box(7.6, 2, .02), '#1A237E', {}, g, 0, 7.4, 0); return 8.5; }
  Object.assign(BUILD, { 'штаб': hq });
  function videoFactory(g) {  // фабрика наших видео (просьба @mariiam72884): кирпичный цех, крыша-пила, бобины на фасаде, из трубы вылетают кассеты, экран с серией
    mesh(box(14, .15, 12), '#9E9E9E', {}, g, 0, .08, 0); mesh(box(10, 4.4, 6.5), '#B5523B', {}, g, 0, 2.2, -.5);
    for (let i = 0; i < 4; i++) { const t = mesh(box(2.5, 1.6, 6.5), '#8D3A2B', {}, g, -3.75 + i * 2.5, 5.1, -.5); t.rotation.z = .55; mesh(box(.1, 1.2, 6.3), glassV('#90CAF9'), {}, g, -3.1 + i * 2.5, 5.1, -.5); }
    for (const x of [-3.5, -1.2, 1.2, 3.5]) win(g, x, 3.1, 2.8);
    door(g, 0, 1.2, 2.78, 2.6, 2.4, '#37474F'); mesh(box(3, .3, .3), '#FFD21F', {}, g, 0, 2.55, 2.85);
    for (const x of [-3.6, 3.6]) { const reel = new THREE.Group(); reel.position.set(x, 1.6, 2.9); g.add(reel); spinners.push([reel, 'z', 1.6]);
      mesh(cyl(1.1, 1.1, .2, 20), '#212121', {}, reel, 0, 0, 0).rotation.x = Math.PI / 2; for (let k = 0; k < 5; k++) mesh(cyl(.25, .25, .25, 10), '#E0E0E0', {}, reel, Math.cos(k * 1.257) * .6, Math.sin(k * 1.257) * .6, .05).rotation.x = Math.PI / 2; }
    mesh(cyl(.8, 1, 5, 14), '#795548', {}, g, 3.6, 6.9, -2.4); for (const y of [5.6, 7.6]) mesh(cyl(1.02, 1.02, .3, 14), '#FFD21F', {}, g, 3.6, y, -2.4);
    const P = []; for (let i = 0; i <= 60; i++) { const u = i / 60; P.push(new THREE.Vector3(3.6 + Math.sin(u * 3.14) * 4.2, 9.4 + Math.sin(u * 3.14) * 5 - u * 9.6, -2.4 + u * 9.4)); }  // дуга из трубы к лотку у входа
    for (let k = 0; k < 6; k++) { const c = new THREE.Group(); mesh(box(1.3, .8, .25), ['#1d2340', '#E53935', '#1E88E5'][k % 3], {}, c); mesh(box(.9, .3, .27), '#FFD21F', {}, c, 0, .1, 0);
      c.userData.path = P.slice(k * 10).concat(P.slice(0, k * 10)); g.add(c); spinners.push([c, 'path', .18]); }
    mesh(box(3.2, .8, 2), '#455A64', {}, g, 3.6, .4, 6.6);  // лоток с готовыми видео
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.9), new THREE.MeshBasicMaterial({ map: canvasTex(512, 288, (c, w, h) => { c.fillStyle = '#1d2340'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#7CC36E'; c.fillRect(0, 200, w, 88); for (let i = 0; i < 8; i++) { c.fillStyle = ['#E53935', '#FDD835', '#1E88E5', '#FFFFFF'][i % 4]; c.fillRect(40 + i * 58, 150 - (i % 3) * 25, 40, 50 + (i % 3) * 25); }
      c.fillStyle = '#FFD21F'; c.textAlign = 'center'; c.font = '900 52px "Arial Black",Arial'; c.fillText('▶ НОВАЯ СЕРИЯ', w / 2, 70); }) }));
    scr.position.set(-2, 7.6, 2.4); g.add(scr); mesh(box(5.5, 3.2, .2), '#263238', {}, g, -2, 7.6, 2.25); mesh(box(.25, 2.6, .25), '#263238', {}, g, -2, 5.3, 2.25);
    return 9.5; }
  Object.assign(BUILD, { 'фабрика': videoFactory });
  Object.assign(BUILD, { 'рынок': market, 'ветклиника': vet, 'пожарная': fireStation, 'технопарк': technopark, 'телебашня': tvTower, 'оранжерея': greenhouse, 'кино': cinema, 'аттракционы': funPark, 'зоопарк': zooPark, 'пляж': beach });
  Object.assign(BUILD, { 'эйфелева': eiffel, 'байтерек': baiterek, 'вокзал': station, 'ботсад': botgarden });
  function nyTree(g) {   // нарядная ёлка-здание (новогодний квартал @kydysov_zharashanyli): ярусы, снег, огни, шары, звезда, подарки
    mesh(new THREE.CylinderGeometry(.35, .45, 1.4, 8), '#6D4C41', {}, g, 0, .7, 0); mesh(new THREE.CylinderGeometry(1.2, 1.4, .5, 14), '#C62828', {}, g, 0, .4, 0);
    for (let k = 0; k < 5; k++) { const r = 3.4 - k * .6; mesh(new THREE.ConeGeometry(r, 2.6, 14), k % 2 ? '#246B3E' : '#1C5A33', {}, g, 0, 2 + k * 1.55, 0);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + k, c = ['#FF5252', '#FFD740', '#69F0AE', '#40C4FF', '#FF80AB'][(i + k) % 5];
        mesh(new THREE.SphereGeometry(.16, 8, 6), new THREE.MeshBasicMaterial({ color: c }), {}, g, Math.cos(a) * (r - .25), 1 + k * 1.55, Math.sin(a) * (r - .25)); }
      mesh(new THREE.ConeGeometry(r * .55, .5, 14), '#FFFFFF', { emissive: '#DCE6F0', emissiveIntensity: .3 }, g, 0, 3 + k * 1.55, 0); }
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? .3 : .75, a = i / 10 * 6.283 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const st = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#FFD54F', emissive: '#FFB300', emissiveIntensity: 1.4 })); st.geometry.center(); st.position.y = 10.4; g.add(st);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, s = .5 + (i % 3) * .15; mesh(box(s * 1.3, s, s * 1.3), ['#E53935', '#1E88E5', '#43A047', '#8E24AA', '#FB8C00', '#FDD835'][i], {}, g, Math.cos(a) * 2.6, s / 2, Math.sin(a) * 2.6); }
    return 10.8; }
  BUILD['ёлка'] = nyTree;
  Object.assign(BUILD, { 'самолёт': samolet, 'ананас': ananas, 'аэропорт': airport, 'поросята': pigHouse, 'капибара': capyHouse, 'белый3': whiteHouse, 'чёрный': blackMansion, 'кошка': catHouse });
  // ---------- серия 16: дома по пожеланиям из комментариев ----------
  function everest(g) {  // дом-гора «Эверест»: скалы, снежная шапка, домик-шале у подножия
    mesh(new THREE.ConeGeometry(5.6, 9.5, 7), '#7E848D', { roughness: 1 }, g, 0, 4.75, -.6); mesh(new THREE.ConeGeometry(2.4, 3.2, 7), '#FFFFFF', { roughness: .8 }, g, 0, 7.95, -.6);
    mesh(new THREE.ConeGeometry(3.4, 5.5, 6), '#6E747D', { roughness: 1 }, g, -3.6, 2.75, -1.4); mesh(new THREE.ConeGeometry(1.2, 1.6, 6), '#FFFFFF', {}, g, -3.6, 5, -1.4);
    mesh(box(3.2, 2.2, 2), '#8D6E63', {}, g, 0, 1.1, 3.2); mesh(new THREE.ConeGeometry(2.4, 1.3, 4), '#5D4037', {}, g, 0, 2.85, 3.2).rotation.y = Math.PI / 4;
    door(g, 0, .75, 4.22); win(g, -1.05, 1.3, 4.22); win(g, 1.05, 1.3, 4.22); return 9.7; }
  function heartHouse(g) {  // дом-сердце, розовый
    const sh = new THREE.Shape(); sh.moveTo(0, -2.6); sh.bezierCurveTo(-1.2, -1.4, -3.4, -.4, -3.4, 1.4); sh.bezierCurveTo(-3.4, 3.1, -1.4, 3.6, 0, 2.1); sh.bezierCurveTo(1.4, 3.6, 3.4, 3.1, 3.4, 1.4); sh.bezierCurveTo(3.4, -.4, 1.2, -1.4, 0, -2.6);
    const ge = new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: true, bevelThickness: .25, bevelSize: .25, bevelSegments: 3 }); ge.translate(0, 2.8, -1.5);
    mesh(ge, '#F06292', { flatShading: false }, g); door(g, 0, .9, 1.78, 1, 1.6, '#AD1457'); win(g, -1.6, 2.7, 1.78); win(g, 1.6, 2.7, 1.78); return 6.6; }
  function pirateShip(g) {  // пиратский корабль на суше: корпус, палуба, мачты, паруса, чёрный флаг
    const sh = new THREE.Shape(); sh.moveTo(-5, 1.6); sh.lineTo(5.4, 1.6); sh.lineTo(4.2, 0); sh.lineTo(-4.2, 0); sh.closePath();
    const hull = new THREE.ExtrudeGeometry(sh, { depth: 3.4, bevelEnabled: false }); hull.translate(0, .2, -1.7); mesh(hull, '#5D4037', {}, g); mesh(box(10, .2, 3.2), '#A1887F', {}, g, .2, 1.9, 0);
    mesh(box(2.4, 1.3, 3.2), '#4E342E', {}, g, -3.6, 2.6, 0); for (const x of [-2.6, 0, 2.6]) mesh(new THREE.CylinderGeometry(.22, .22, .7, 10), '#212121', {}, g, x, 1.1, 1.75).rotation.x = Math.PI / 2;  // пушки
    for (const [x, h] of [[-1.2, 7.5], [2.4, 6.4]]) { mesh(cyl(.13, .16, h, 8), '#3E2723', {}, g, x, 1.9 + h / 2, 0); mesh(box(.12, h * .45, 2.8), '#F3EDE0', {}, g, x + .14, 2.3 + h * .45, 0); }
    const fl = mesh(box(.05, .8, 1.2), '#111', {}, g, -1.2, 9.6, .6); mesh(new THREE.SphereGeometry(.16, 8, 6), '#FFFFFF', {}, g, -1.17, 9.65, .6); door(g, -3.6, 2.45, 1.62, .7, 1); return 9.9; }
  function shawarma(g) {  // дом-шаурма: огромный рулет в лаваше, начинка сверху, бумажная обёртка
    mesh(cyl(2.1, 1.9, 6.6, 20), '#E8C9A0', { roughness: .9 }, g, 0, 3.3, 0); mesh(cyl(2.12, 2.12, 2.2, 20), '#F5F5F5', {}, g, 0, 1.1, 0);
    mesh(cyl(1.85, 1.85, .4, 20), '#B5651D', {}, g, 0, 6.6, 0); for (const [x, z, c] of [[.6, .3, '#4CAF50'], [-.5, .5, '#E53935'], [.1, -.7, '#FFFFFF'], [-.7, -.3, '#4CAF50']]) mesh(new THREE.SphereGeometry(.45, 8, 6), c, {}, g, x, 6.9, z);
    door(g, 0, .8, 2.13); win(g, -1, 3.8, 1.72); win(g, 1, 3.8, 1.72); return 7.4; }
  function rocketHouse(g) {  // дом-ракета: корпус с полосами, нос, крылья, иллюминаторы
    mesh(cyl(1.7, 1.7, 8, 20), '#F5F7FA', { metalness: .3, roughness: .35 }, g, 0, 4.4, 0); for (const y of [2.2, 6.6]) mesh(cyl(1.72, 1.72, .5, 20), '#D62839', {}, g, 0, y, 0);
    mesh(new THREE.ConeGeometry(1.7, 3.2, 20), '#D62839', {}, g, 0, 10, 0);
    for (let i = 0; i < 4; i++) { const f = mesh(box(.2, 2.6, 1.8), '#D62839', {}, g, Math.sin(i * 1.571) * 1.8, 1.5, Math.cos(i * 1.571) * 1.8); f.rotation.y = i * 1.571; }
    for (const y of [4.2, 5.8]) mesh(new THREE.CylinderGeometry(.42, .42, .1, 16), '#5DA9E9', { emissive: '#3FA0E0', emissiveIntensity: .3 }, g, 0, y, 1.72).rotation.x = Math.PI / 2;
    door(g, 0, 1.2, 1.72, 1, 1.6); return 11.6; }
  function poodleHouse(g) {  // дом-пудель: пушистые шары
    const W = '#FBE3EE', D = '#F48FB1';
    mesh(new THREE.SphereGeometry(2.6, 16, 12), W, { flatShading: false }, g, 0, 2.9, 0); mesh(new THREE.SphereGeometry(1.5, 14, 10), W, { flatShading: false }, g, 0, 5.6, 1.4);
    for (const x of [-1.4, 1.4]) mesh(new THREE.SphereGeometry(.8, 10, 8), D, {}, g, x, 5.3, 1.2);  // уши
    mesh(new THREE.SphereGeometry(.9, 12, 10), W, {}, g, 0, 7.1, 1.2); mesh(new THREE.SphereGeometry(.3, 8, 6), '#222', {}, g, 0, 5.4, 2.85);
    for (const [x, z] of [[-1.6, 1.4], [1.6, 1.4], [-1.6, -1.4], [1.6, -1.4]]) { mesh(cyl(.35, .35, 1.2, 10), W, {}, g, x, .6, z); mesh(new THREE.SphereGeometry(.55, 10, 8), D, {}, g, x, .35, z); }
    mesh(new THREE.SphereGeometry(.7, 10, 8), D, {}, g, 0, 3.8, -2.6); door(g, 0, 1.4, 2.55, 1, 1.6, '#C2185B'); return 8; }
  function zooHouse(g) {  // дом-зоопарк: домик смотрителя, вольер, звери
    mesh(box(3.4, 2.6, 3), '#A1887F', {}, g, -2.6, 1.3, -1.8); mesh(new THREE.ConeGeometry(2.7, 1.5, 4), '#6D4C41', {}, g, -2.6, 3.35, -1.8).rotation.y = Math.PI / 4; door(g, -2.6, .75, -.28);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; mesh(cyl(.07, .07, 1.2, 5), '#8D6E63', {}, g, 2 + Math.cos(a) * 3.4, .6, 1 + Math.sin(a) * 3.4); }
    for (const [k, x, z, r] of [['лошадь', 1.4, 0, .5], ['овца', 3.2, 2, 2.1], ['овца', 2.4, 2.6, 1.1]]) { const a = animal(k); a.position.set(x, 0, z); a.rotation.y = r; g.add(a); }
    const sg = sign(g, 'ЗООПАРК', 2, 2.4, 4.5, 3.2); return 3.8; }
  function blockHotel(g) {  // отель из ярких блоков в игровом стиле
    const C = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#B983FF'];
    for (let i = 0; i < 5; i++) { const w = 6 - (i % 2) * .8, x = (i % 2 ? .5 : -.3); mesh(box(w, 2.2, 5), C[i], {}, g, x, 1.1 + i * 2.2, 0); for (const wx of [-1.6, 0, 1.6]) win(g, x + wx, 1.2 + i * 2.2, 2.55); }
    door(g, -.3, .85, 2.55, 1.4, 1.7, '#333'); sign(g, 'ОТЕЛЬ', -.3, 11.7, 2.6, 3.6); return 12; }
  function consoleHouse(g) {  // дом-игровая приставка (без логотипов): белые боковины, чёрная середина, голубая подсветка
    mesh(box(5.6, .3, 4.6), '#9E9E9E', {}, g, 0, .15, 0); mesh(box(1.6, 8.4, 3.8), '#111418', {}, g, 0, 4.4, 0);
    for (const x of [-1.6, 1.6]) { const w = mesh(box(1.4, 9, 4.2), '#F5F7FA', { roughness: .4 }, g, x, 4.6, 0); w.rotation.z = x > 0 ? -.05 : .05; }
    mesh(box(.12, 7.6, .1), '#3FB4FF', { emissive: '#3FB4FF', emissiveIntensity: 1.6 }, g, -.82, 4.6, 2.15); mesh(box(.12, 7.6, .1), '#3FB4FF', { emissive: '#3FB4FF', emissiveIntensity: 1.6 }, g, .82, 4.6, 2.15);
    door(g, 0, .95, 1.95, 1.1, 1.6, '#263238'); for (const y of [3.4, 5.4, 7.2]) win(g, 0, y, 1.95); return 9.3; }
  function watchHouse(g) {  // дом-часы героя: ремешок, круглый циферблат с зелёным экраном (без логотипов)
    mesh(box(2.4, 9.5, .9), '#263238', {}, g, 0, 4.75, -1.4); mesh(cyl(3, 3, 1.4, 32), '#37474F', { metalness: .5, roughness: .35 }, g, 0, 5.2, -.4).rotation.x = Math.PI / 2;
    mesh(cyl(2.3, 2.3, .3, 32), '#76FF03', { emissive: '#64DD17', emissiveIntensity: .9 }, g, 0, 5.2, .35).rotation.x = Math.PI / 2;
    const sh = new THREE.Shape(); sh.moveTo(-1.2, 1.6); sh.lineTo(1.2, 1.6); sh.lineTo(.25, 0); sh.lineTo(1.2, -1.6); sh.lineTo(-1.2, -1.6); sh.lineTo(-.25, 0); sh.closePath();  // «песочные часы» на экране
    const hg = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: '#1B1B1B' })); hg.position.set(0, 5.2, .52); g.add(hg);
    for (const a of [0, 1.57, 3.14, 4.71]) mesh(box(.5, .5, .5), '#B0BEC5', {}, g, Math.cos(a) * 2.75, 5.2 + Math.sin(a) * 2.75, .1);
    door(g, 0, .85, -.9, 1, 1.5, '#455A64'); return 9.6; }
  Object.assign(BUILD, { 'пс5': consoleHouse, 'часы': watchHouse, 'эверест': everest, 'сердце': heartHouse, 'корабль': pirateShip, 'шаурма': shawarma, 'ракета': rocketHouse, 'пудель': poodleHouse, 'зоодом': zooHouse, 'блокотель': blockHotel });
  // ---------- ролик 06.12 «Написали — построили»: дома по комментариям ----------
  function herringHouse(g) {  // дом «селёдка под шубой» (@konovalova_zhvezdochka): слои салата, майонезная сетка, селёдка на крыше
    const L = [['#F3E3B5', 1.2], ['#F2A541', 1], ['#FFF8E1', .35], ['#6A1B4D', 1.4]]; let y = .3;  // картошка, морковь, майонез, свёкла
    mesh(cyl(4.4, 4.4, .3, 28), '#ECEFF1', {}, g, 0, .15, 0);
    for (const [c, h] of L) { mesh(cyl(3.4, 3.4, h, 28), c, { flatShading: false }, g, 0, y + h / 2, 0); y += h; }
    for (let i = 0; i < 8; i++) mesh(box(.12, .1, 6.6), '#FFFDF5', {}, g, 0, y + .04, 0).rotation.y = i / 8 * 6.283;  // майонезная сетка
    const fish = new THREE.Group(); fish.position.set(0, y + .7, 0); g.add(fish); spinners.push([fish, 'y', .25]);
    mesh(new THREE.SphereGeometry(1, 16, 10), '#90A4AE', { metalness: .5, roughness: .3 }, fish).scale.set(2.2, .7, .55);
    mesh(new THREE.ConeGeometry(.7, 1.1, 4), '#78909C', {}, fish, -2.6, 0, 0).rotation.z = Math.PI / 2;
    for (const z of [-.4, .4]) mesh(new THREE.SphereGeometry(.14, 8, 6), '#111', {}, fish, 1.7, .2, z);
    for (const x of [-.9, .9]) mesh(new THREE.SphereGeometry(.28, 8, 6), '#7CB342', {}, g, x, y + .2, 1.6);  // укроп
    door(g, 0, 1.05, 3.42, 1, 1.5, '#5D4037'); win(g, -1.8, 2.6, 2.95); win(g, 1.8, 2.6, 2.95); return y + 1.6; }
  function bagHouse(g) {  // дом-сумка (@aimgullll85): кожаная сумка, ручки, золотая застёжка
    const sh = new THREE.Shape(); sh.moveTo(-3.6, 0); sh.lineTo(3.6, 0); sh.lineTo(2.8, 5.2); sh.lineTo(-2.8, 5.2); sh.closePath();
    const ge = new THREE.ExtrudeGeometry(sh, { depth: 3.2, bevelEnabled: true, bevelThickness: .3, bevelSize: .3, bevelSegments: 3 }); ge.translate(0, .3, -1.6);
    mesh(ge, '#C2185B', { flatShading: false, roughness: .45 }, g); mesh(box(5.8, .5, 3.9), '#8E1047', {}, g, 0, 5.6, 0);
    for (const x of [-1.6, 1.6]) mesh(new THREE.TorusGeometry(1.5, .18, 8, 24, Math.PI), '#5D0F2E', {}, g, x, 5.8, 0);
    mesh(box(1.2, .9, .2), '#FFD21F', { metalness: .8, roughness: .25 }, g, 0, 4.6, 1.95);
    door(g, 0, 1.15, 1.95, 1.2, 1.9, '#8E1047'); win(g, -2, 2.8, 1.95); win(g, 2, 2.8, 1.95); return 8.6; }
  function petShelter(g) {  // 7-этажный дом для уличных животных (@aruu59170): балконы с котами и собаками, миски, будка
    const C = ['#FFCC80', '#FFAB91', '#C5E1A5', '#90CAF9', '#CE93D8', '#FFF59D', '#80CBC4'];
    const pet = (x, y, z, dog, k) => { const c = dog ? '#A1887F' : ['#F08A24', '#424242', '#FFFFFF'][k % 3];
      mesh(new THREE.SphereGeometry(.32, 10, 8), c, {}, g, x, y + .3, z).scale.set(1.3, 1, 1); mesh(new THREE.SphereGeometry(.24, 10, 8), c, {}, g, x + .35, y + .62, z);
      for (const s_ of [-.1, .1]) mesh(new THREE.ConeGeometry(.08, dog ? .14 : .2, 4), dog ? '#6D4C41' : c, {}, g, x + .35, y + .88, z + s_); };
    for (let i = 0; i < 7; i++) { const y = i * 2; mesh(box(6, 2, 4.4), C[i], {}, g, 0, y + 1, 0); mesh(box(6.4, .15, 1.1), '#FFFFFF', {}, g, 0, y + .08, 2.6);
      for (const x of [-1.9, 1.9]) win(g, x, y + 1.15, 2.22); pet(-1 + (i % 3) * .9, y + .15, 2.65, i % 2 === 0, i); }
    mesh(box(6.6, .4, 4.8), '#6D4C41', {}, g, 0, 14.2, 0); sign(g, 'ДОМ ДЛЯ ЗВЕРЕЙ', 0, 15.4, .3, 5.5);
    mesh(box(1.6, 1.3, 1.6), '#8D6E63', {}, g, 3.9, .65, 2.4); mesh(new THREE.ConeGeometry(1.25, .8, 4), '#5D4037', {}, g, 3.9, 1.7, 2.4).rotation.y = Math.PI / 4; pet(3.4, 0, 3.6, true, 0);
    for (const x of [-2.6, -1.8]) mesh(cyl(.3, .22, .18, 12), '#E53935', {}, g, x, .1, 3.4); door(g, 0, 1, 2.23, 1.2, 1.7, '#5D4037'); return 16.4; }
  function rainbowTower(g) {  // небоскрёб с разноцветным светом (@abievvv_01): светящиеся пояса радуги, шпиль
    const R = ['#FF1744', '#FF9100', '#FFEA00', '#00E676', '#00B0FF', '#2979FF', '#D500F9'];
    mesh(box(7, .4, 7), '#9E9E9E', {}, g, 0, .2, 0); for (let i = 0; i < 3; i++) { const w = 5.6 - i * 1.3, h = [20, 14, 10][i], y0 = [0, 20, 34][i];
      mesh(box(w * .9, h, w * .9), '#263238', { metalness: .4, roughness: .3 }, g, 0, y0 + h / 2, 0);
      for (let k = 0; k < h / 2; k++) mesh(box(w, .35, w), R[(k + i * 3) % 7], { emissive: R[(k + i * 3) % 7], emissiveIntensity: 1.4 }, g, 0, y0 + 1 + k * 2, 0); }
    mesh(cyl(.08, .2, 7, 8), '#ECEFF1', { metalness: .8 }, g, 0, 47.5, 0); mesh(new THREE.SphereGeometry(.45, 12, 8), '#FF1744', { emissive: '#FF1744', emissiveIntensity: 2 }, g, 0, 51, 0);
    mesh(box(4.2, 3, 4.2), '#9FD3F0', { metalness: .6, roughness: .08, transparent: true, opacity: .8 }, g, 0, 45.5, 0); mesh(box(4.6, .3, 4.6), '#FFD21F', { metalness: .7, roughness: .3 }, g, 0, 47.1, 0);  // стеклянный кабинет мэра на крыше
    for (const ry of [0, Math.PI]) sign(g, 'КАБИНЕТ МЭРА', 0, 44.2, 0, 4, '#FFD21F', '#1d2340', ry).translateZ(2.15);
    door(g, 0, 1.1, 2.55, 1.6, 2, '#37474F'); return 51.5; }
  function tower2000(g) {  // «2000 этажей, все могут поселиться» (@grozzny.x): тонкая башня уходит в облака
    mesh(box(6.4, .4, 6.4), '#9E9E9E', {}, g, 0, .2, 0); const H = 95;
    mesh(box(4.4, H, 4.4), '#ECEFF1', {}, g, 0, H / 2, 0); for (let k = 0; k < H / 2.4; k++) for (const [x, z, r] of [[0, 2.23, 0], [2.23, 0, 1.571], [-2.23, 0, 1.571], [0, -2.23, 0]]) mesh(box(3.6, .9, .06), '#90CAF9', { emissive: '#64B5F6', emissiveIntensity: .25 }, g, x, 1.6 + k * 2.4, z).rotation.y = r;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; mesh(new THREE.SphereGeometry(3 + (i % 3), 10, 8), '#FFFFFF', { transparent: true, opacity: .85, flatShading: false }, g, Math.cos(a) * 4.5, H - 6 + (i % 4) * 2.5, Math.sin(a) * 4.5).scale.y = .55; }
    sign(g, '2000 ЭТАЖЕЙ', 0, 4.6, 2.5, 5); door(g, 0, 1.1, 2.23, 1.6, 2, '#37474F'); return 22; }
  Object.assign(BUILD, { 'селёдка': herringHouse, 'сумка': bagHouse, 'приют': petShelter, 'радуга': rainbowTower, '2000': tower2000 });
  // ---------- серия итогов 12.12: дома по комментариям 03–08.12 ----------
  function class8(g) {  // 10 этажей с надписью «8 КЛАСС» (@madin.ii1)
    const C = ['#FFCDD2', '#FFE0B2', '#FFF9C4', '#C8E6C9', '#B3E5FC'];
    mesh(box(6.8, .4, 5.4), '#9E9E9E', {}, g, 0, .2, 0); for (let i = 0; i < 10; i++) { mesh(box(6, 2, 4.6), C[i % 5], {}, g, 0, 1.4 + i * 2, 0); for (const x of [-1.9, 0, 1.9]) win(g, x, 1.5 + i * 2, 2.32); }
    mesh(box(6.4, .4, 5), '#546E7A', {}, g, 0, 20.6, 0); sign(g, '8 КЛАСС', 0, 22.2, 0, 6, '#1d2340', '#FFD21F'); sign(g, '8 КЛАСС', 0, 22.2, 0, 6, '#1d2340', '#FFD21F', Math.PI);
    door(g, 0, 1.2, 2.32, 1.4, 1.9, '#455A64'); return 23.2; }
  function baizak100(g) {  // «100 этажей с надписью БАЙЗАК» (@cpm_baizak_13): высокая башня, надпись по вертикали и на крыше
    const H = 78; mesh(box(7, .4, 7), '#9E9E9E', {}, g, 0, .2, 0); mesh(box(5, H, 5), '#1E3A5F', { metalness: .35, roughness: .35 }, g, 0, H / 2, 0);
    for (let k = 0; k < H / 2.6; k++) for (const [x, z, r] of [[0, 2.53, 0], [2.53, 0, 1.571], [-2.53, 0, 1.571], [0, -2.53, 0]]) mesh(box(4, .8, .06), '#FFE082', { emissive: '#FFC107', emissiveIntensity: .35 }, g, x, 2 + k * 2.6, z).rotation.y = r;
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const m = sign(g, 'БАЙЗАК', 0, H + 2, 0, 7, '#FFD21F', '#B71C1C', ry); m.translateZ(2.7); }
    sign(g, '100 ЭТАЖЕЙ', 0, 4.4, 2.56, 4.6); mesh(cyl(.1, .25, 8, 8), '#ECEFF1', { metalness: .8 }, g, 0, H + 7, 0); mesh(new THREE.SphereGeometry(.5, 12, 8), '#FF1744', { emissive: '#FF1744', emissiveIntensity: 2 }, g, 0, H + 11.2, 0);
    door(g, 0, 1.1, 2.53, 1.6, 2, '#263238'); return 26; }
  function elfTower(g) {  // эльфийская башня (@hadiz_a969): белый камень, зелёные шпили, лианы, светлячки
    const St = '#F1F3EE', Gr = '#2E7D32'; mesh(cyl(4, 4.4, .6, 20), '#A5D6A7', {}, g, 0, .3, 0);
    mesh(cyl(2.2, 2.8, 16, 16), St, { flatShading: false }, g, 0, 8.6, 0); mesh(new THREE.ConeGeometry(3.2, 7, 16), Gr, {}, g, 0, 20, 0);
    for (const [x, z, h] of [[2.9, .6, 9], [-2.7, -.9, 7]]) { mesh(cyl(1, 1.2, h, 12), St, { flatShading: false }, g, x, h / 2 + .5, z); mesh(new THREE.ConeGeometry(1.5, 3.6, 12), Gr, {}, g, x, h + 2.3, z); }
    for (let i = 0; i < 26; i++) { const a = i * .9, y = 1 + i * .55; mesh(new THREE.SphereGeometry(.35, 6, 5), '#66BB6A', {}, g, Math.cos(a) * 2.5, y, Math.sin(a) * 2.5); }  // лиана по спирали
    for (let i = 0; i < 4; i++) win(g, 0, 5 + i * 3.4, 2.45); mesh(new THREE.SphereGeometry(.6, 12, 8), '#B2FF59', { emissive: '#B2FF59', emissiveIntensity: 2 }, g, 0, 24, 0);
    for (let i = 0; i < 10; i++) { const a = i * 2.4; mesh(new THREE.SphereGeometry(.12, 6, 5), '#FFF59D', { emissive: '#FFEB3B', emissiveIntensity: 2.5 }, g, Math.cos(a) * 4.5, 3 + (i % 5) * 3, Math.sin(a) * 4.5); }
    sign(g, 'ДИЗАЙНЕР', 0, 3.4, 2.82, 3.2, '#2E7D32', '#FFFFFF'); door(g, 0, 1.2, 2.75, 1.2, 2, '#5D4037'); return 24; }
  function raceGarage(g) {  // гоночный гараж в стиле автосимулятора (@nazar74859), без логотипов: клетчатый флаг, машина на крыше
    mesh(box(8, .3, 6), '#424242', {}, g, 0, .15, 0); mesh(box(7.4, 4, 5), '#ECEFF1', {}, g, 0, 2.3, 0); mesh(box(7.6, .4, 5.2), '#D32F2F', {}, g, 0, 4.5, 0);
    for (const x of [-2.4, 0, 2.4]) mesh(box(2, 2.6, .1), '#37474F', {}, g, x, 1.6, 2.52);  // ворота боксов
    const ck = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#FFF'; c.fillRect(i * 16, j * 16, 16, 16); } });
    const band = new THREE.Mesh(box(7.42, .7, 5.02), new THREE.MeshStandardMaterial({ map: ck })); band.position.y = 3.6; g.add(band);
    const car = new THREE.Group(); car.position.set(0, 4.7, 0); g.add(car); spinners.push([car, 'y', .4]);
    mesh(box(3.6, .6, 1.6), '#1565C0', { metalness: .5, roughness: .3 }, car, 0, .55, 0); mesh(box(1.6, .5, 1.3), '#0D47A1', {}, car, -.2, 1.05, 0); mesh(box(.3, .5, 1.7), '#1565C0', {}, car, -1.75, 1, 0);
    for (const [x, z] of [[-1.2, .8], [1.2, .8], [-1.2, -.8], [1.2, -.8]]) mesh(cyl(.38, .38, .3, 12), '#111', {}, car, x, .38, z).rotation.x = Math.PI / 2;
    mesh(cyl(.06, .06, 5, 6), '#B0BEC5', {}, g, 3.4, 7, -2); const fl = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.3), new THREE.MeshBasicMaterial({ map: ck, side: THREE.DoubleSide })); fl.position.set(4.4, 8.8, -2); g.add(fl);
    sign(g, 'ГОНОЧНЫЙ ГАРАЖ', 0, 3.6, 2.53, 5.5); return 7; }
  Object.assign(BUILD, { 'класс8': class8, 'байзак': baizak100, 'эльфы': elfTower, 'гонки': raceGarage });
  // ---------- серия «Ёлка добриков» (12.12): дома по комментариям ----------
  function treeHouse(g) {  // дом на дереве (@k_sardor_25): толстый ствол, крона, домик на ветвях, лесенка; флаг страны ставит общий код по residents.country
    mesh(cyl(1.1, 1.5, 7, 12), '#6D4C2A', {}, g, 0, 3.5, 0); for (const [x, z, r] of [[1.6, .4, -.7], [-1.5, -.3, .7]]) mesh(cyl(.35, .5, 3.2, 8), '#6D4C2A', {}, g, x, 6, z).rotation.z = r;
    mesh(box(6.2, .35, 5), '#8D6E63', {}, g, 0, 6.6, 0); mesh(box(4.4, 2.6, 3.4), '#D7A86E', {}, g, 0, 8.1, 0); const rf = mesh(new THREE.ConeGeometry(3.6, 1.8, 4), '#A1452B', {}, g, 0, 10.3, 0); rf.rotation.y = Math.PI / 4;
    for (const x of [-1.2, 1.2]) win(g, x, 8.3, 1.72); door(g, 0, 7.7, 1.72, .9, 1.4, '#5D4037');
    for (let i = 0; i < 9; i++) mesh(box(.12, .12, 2.6), '#795548', {}, g, -2.9, .5 + i * .7, .9).rotation.x = Math.PI / 2;  // перекладины лестницы
    for (const x of [-3.15, -2.65]) mesh(box(.12, 6.6, .12), '#5D4037', {}, g, x, 3.3, .9);
    for (const [x, y, z, r] of [[-2.6, 11.3, -1, 2.4], [2.4, 11, -.6, 2.2], [0, 12.4, -1.6, 2.6], [1.4, 9.4, -2.2, 1.8], [-1.8, 9.6, -2, 1.9]]) mesh(new THREE.IcosahedronGeometry(r, 1), '#2E7D32', {}, g, x, y, z);
    for (const x of [-3, -1, 1, 3]) mesh(box(.12, .9, .12), '#5D4037', {}, g, x, 7.2, 2.4); mesh(box(6.2, .1, .1), '#5D4037', {}, g, 0, 7.6, 2.4); return 11.2; }
  function penthouseGarage(g) {  // гараж с белым седаном + башня со стеклянным пентхаусом (@kalbaev.7v)
    mesh(box(9, .3, 7), '#9E9E9E', {}, g, 0, .15, 0); mesh(box(4.4, 3, 5), '#ECEFF1', {}, g, 2.4, 1.5, 0); mesh(box(4.6, .3, 5.2), '#455A64', {}, g, 2.4, 3.1, 0);
    mesh(box(3.6, 2.4, .08), '#263238', {}, g, 2.4, 1.3, 2.52); sign(g, 'ГАРАЖ', 2.4, 2.75, 2.56, 2.6);
    const car = new THREE.Group(); car.position.set(2.4, 0, 3.9); car.rotation.y = Math.PI / 2; g.add(car); const Wt = '#F7F7F5';  // белый седан без логотипа: низ, салон, стёкла, колёса, фары
    mesh(box(4.4, .7, 1.8), Wt, { metalness: .3, roughness: .25 }, car, 0, .6, 0); mesh(box(2.4, .6, 1.6), Wt, { metalness: .3, roughness: .25 }, car, -.2, 1.25, 0); mesh(box(2.2, .48, 1.62), '#2B3A4A', { metalness: .6, roughness: .1 }, car, -.2, 1.27, 0);
    for (const [x, z] of [[-1.4, .9], [1.4, .9], [-1.4, -.9], [1.4, -.9]]) mesh(cyl(.38, .38, .28, 14), '#111', {}, car, x, .38, z).rotation.x = Math.PI / 2;
    for (const z of [-.6, .6]) mesh(box(.06, .16, .4), '#FFF8E1', { emissive: '#FFF3C4', emissiveIntensity: 1.2 }, car, 2.21, .7, z);
    mesh(box(4.2, 18, 4.6), '#CFD8DC', {}, g, -2.2, 9, -.4); for (let i = 0; i < 6; i++) for (const x of [-3.3, -1.1]) win(g, x, 2.2 + i * 2.6, 1.92);
    mesh(box(4.8, .35, 5.2), '#ECEFF1', {}, g, -2.2, 18.2, -.4); mesh(box(4.2, 2.6, 4.4), '#9FD3F0', { metalness: .6, roughness: .08, transparent: true, opacity: .75 }, g, -2.2, 19.7, -.6);  // стеклянный пентхаус
    mesh(box(4.6, .3, 4.8), '#37474F', {}, g, -2.2, 21.1, -.6); mesh(box(1.4, .5, 1.2), '#4FC3F7', { emissive: '#29B6F6', emissiveIntensity: .6 }, g, -.3, 18.6, 1.6);  // бассейн на террасе
    sign(g, 'ПЕНТХАУС', -2.2, 22.1, -.6, 4.2); door(g, -2.2, 1.1, 1.92, 1.3, 2, '#37474F'); g.traverse(m => { m.userData.nosnow = 1; }); return 22.5; }  // снег-пятна закрывали стекло пентхауса и седан
  Object.assign(BUILD, { 'дерево': treeHouse, 'пентхаус': penthouseGarage });
  // ---------- серия «Звезда победила» (15.12): дома по комментариям ----------
  function bigMuseum(g) {  // большой дом-музей (@qalbayevbeksultan): ступени, 8 колонн, фронтон, купол, вывеска
    mesh(box(15, .5, 10), '#BDBDBD', {}, g, 0, .25, 0); for (let i = 0; i < 3; i++) mesh(box(9 - i * .4, .3, 1), '#E0E0E0', {}, g, 0, .65 + i * .3, 5.4 - i * .5);
    mesh(box(13, 6, 7.5), '#F5F0E6', {}, g, 0, 3.5, -.6); for (let i = 0; i < 8; i++) mesh(cyl(.35, .4, 5.6, 14), '#FFFFFF', { flatShading: false }, g, -5.6 + i * 1.6, 3.3, 3.6);
    mesh(box(13.6, .6, 9), '#E8E0D0', {}, g, 0, 6.8, 0); const pd = roofPrism(13.6, 2, 1.8, '#E8E0D0'); pd.rotation.y = Math.PI / 2; pd.position.set(0, 7.1, 3.6); g.add(pd);
    mesh(cyl(3, 3.2, 1.6, 24), '#F5F0E6', {}, g, 0, 7.9, -1.5); mesh(new THREE.SphereGeometry(3, 24, 12, 0, 6.3, 0, 1.57), '#4FA3A5', { metalness: .4, roughness: .4, flatShading: false }, g, 0, 8.7, -1.5);
    mesh(new THREE.SphereGeometry(.4, 12, 8), '#FFD54F', { metalness: .8, roughness: .25 }, g, 0, 11.9, -1.5);
    sign(g, 'МУЗЕЙ', 0, 7.9, 4.62, 5, '#F5F0E6', '#5D4037'); for (const x of [-4.5, 4.5]) win(g, x, 3.2, 3.16); door(g, 0, 1.9, 3.16, 1.8, 2.6, '#6D4C41'); return 12.4; }
  function billionOffice(g) {  // «офис на 1 млрд этажей с флагом Казахстана» (@kydysov_zharashanyli): башня уходит за облака, флаг на самом верху
    const H = 230; mesh(box(8, .4, 8), '#9E9E9E', {}, g, 0, .2, 0); mesh(box(5.6, H, 5.6), '#24425E', { metalness: .45, roughness: .25 }, g, 0, H / 2, 0);
    for (let k = 0; k < H / 3; k++) for (const [x, z, r] of [[0, 2.83, 0], [2.83, 0, 1.571], [-2.83, 0, 1.571], [0, -2.83, 0]]) mesh(box(4.6, 1, .06), '#9ED8FF', { emissive: '#4FC3F7', emissiveIntensity: .3 }, g, x, 2 + k * 3, z).rotation.y = r;
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 * 2, y = 70 + (i % 10) * 9; mesh(new THREE.SphereGeometry(4 + (i % 3) * 1.5, 10, 8), '#FFFFFF', { transparent: true, opacity: .9, flatShading: false }, g, Math.cos(a) * 6, y, Math.sin(a) * 6).scale.y = .5; }  // облака: конца не видно
    mesh(cyl(.12, .2, 10, 8), '#ECEFF1', { metalness: .8 }, g, 0, H + 5, 0);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), new THREE.MeshBasicMaterial({ map: canvasTex(192, 108, (c, w, h) => FLAG_DRAW['Казахстан'](c, w, h)), side: THREE.DoubleSide })); fl.position.set(3.1, H + 8, 0); g.add(fl);
    sign(g, '1 000 000 000 ЭТАЖЕЙ', 0, 4.6, 2.86, 5.4); door(g, 0, 1.1, 2.83, 1.6, 2, '#263238'); return 26; }
  Object.assign(BUILD, { 'домузей': bigMuseum, 'офисмлрд': billionOffice });
  // ---------- ролик «Что если исполнится желание каждого» (18.12) ----------
  function kettleHouse(g) {  // дом-чайник (@emir30746): пузатый корпус, носик, ручка, крышка с шариком, пар
    mesh(cyl(4.2, 4.2, .3, 24), '#9E9E9E', {}, g, 0, .15, 0); const body = mesh(new THREE.SphereGeometry(4, 28, 20), '#E53935', { metalness: .5, roughness: .25, flatShading: false }, g, 0, 4.2, 0); body.scale.y = .95;
    mesh(cyl(2.6, 3.4, .5, 24), '#ECEFF1', { metalness: .7, roughness: .2 }, g, 0, 7.9, 0); const lid = mesh(new THREE.SphereGeometry(.6, 14, 10), '#ECEFF1', { metalness: .7 }, g, 0, 8.6, 0);
    const sp = mesh(cyl(.45, .9, 4, 12), '#E53935', { metalness: .5, roughness: .25 }, g, 4.6, 5.4, 0); sp.rotation.z = -.9;
    const hd = mesh(new THREE.TorusGeometry(2.2, .35, 10, 24, Math.PI), '#37474F', {}, g, -3.6, 5, 0); hd.rotation.z = Math.PI / 2;
    const steam = []; for (let i = 0; i < 6; i++) { const m = mesh(new THREE.SphereGeometry(.7 + i * .15, 10, 8), '#FFFFFF', { transparent: true, opacity: .7, flatShading: false }, g, 6.6, 7.4, 0); steam.push(m); }
    spinners.push([lid, 'y', 2]); spinners.push([g, t => steam.forEach((m, i) => { const f = (t * .6 + i / 6) % 1; m.position.set(6.4 + f * 2.5, 7.2 + f * 6, Math.sin(t + i) * .5); m.material.opacity = .75 * (1 - f); m.scale.setScalar(1 + f * 1.5); }), 0]);  // пар из носика
    door(g, 0, 1.6, 3.95, 1.4, 2.2, '#8E1B1B'); win(g, -1.8, 4.6, 3.6); win(g, 1.8, 4.6, 3.6); sign(g, 'ДОМ-ЧАЙНИК', 0, 9.8, 0, 4.4); return 10.5; }
  function galaxyPort(g) {  // аэродром для полётов по галактике (@yeskendir64): полоса с огнями, вышка, ракета на старте
    mesh(box(26, .2, 7), '#37474F', {}, g, 0, .1, 0); for (let i = 0; i < 12; i++) mesh(box(1.4, .05, .3), '#FFFFFF', {}, g, -11 + i * 2, .22, 0);
    for (let i = 0; i < 14; i++) for (const z of [-3.3, 3.3]) mesh(new THREE.SphereGeometry(.18, 8, 6), '#40C4FF', { emissive: '#40C4FF', emissiveIntensity: 2 }, g, -12.5 + i * 1.9, .35, z);
    mesh(cyl(.6, .8, 9, 10), '#ECEFF1', {}, g, 9, 4.5, -6); mesh(cyl(2, 1.6, 1.8, 10), '#4FC3F7', { metalness: .5, roughness: .1, transparent: true, opacity: .8 }, g, 9, 9.6, -6);
    const r = new THREE.Group(); r.position.set(-7, 0, -6); g.add(r); mesh(cyl(1.1, 1.1, 8, 16), '#FAFAFA', { flatShading: false }, r, 0, 5, 0); mesh(new THREE.ConeGeometry(1.1, 2.6, 16), '#E53935', {}, r, 0, 10.3, 0);
    for (let i = 0; i < 3; i++) { const f = mesh(box(.2, 2.4, 1.6), '#E53935', {}, r, Math.cos(i * 2.09) * 1.1, 1.8, Math.sin(i * 2.09) * 1.1); f.rotation.y = -i * 2.09; }
    mesh(new THREE.ConeGeometry(.9, 2.2, 12), '#FFB300', { emissive: '#FF6D00', emissiveIntensity: 2.5 }, r, 0, .2, 0).rotation.x = Math.PI;
    win(r, 0, 6.5, 1.12); g.userData.rocket = r; sign(g, 'ГАЛАКТОДРОМ', 0, 3, 3.6, 7); return 12; }
  function mercuryGate(g) {  // ворота «МЕРКУРИЙ» (@renatuly_n): светящееся кольцо-портал на постаменте, вихрь внутри
    mesh(box(12, .5, 4), '#546E7A', {}, g, 0, .25, 0); const ring = mesh(new THREE.TorusGeometry(5, .6, 14, 40), '#FFB74D', { emissive: '#FF9800', emissiveIntensity: 1.6, metalness: .6 }, g, 0, 5.8, 0);
    const vx = mesh(new THREE.CircleGeometry(4.5, 40), '#B388FF', { emissive: '#7C4DFF', emissiveIntensity: 1.8, transparent: true, opacity: .75, side: THREE.DoubleSide }, g, 0, 5.8, 0);
    spinners.push([vx, 'z', 1.5]); spinners.push([ring, 'z', -.3]); sign(g, 'МЕРКУРИЙ →', 0, 12, 0, 6, '#1d2340', '#FFB74D'); sign(g, 'МЕРКУРИЙ →', 0, 12, -.05, 6, '#1d2340', '#FFB74D', Math.PI); return 12.5; }
  Object.assign(BUILD, { 'чайник': kettleHouse, 'галактодром': galaxyPort, 'ворота': mercuryGate });
  // дома из мультика 20.12 (просьбы в комментариях)
  function beshHouse(g) {  // @kausar06.06.13: тарелка, купол-тесто, мясо, лук, пар
    mesh(cyl(6.2, 5.6, .5, 32), '#FFFFFF', { flatShading: false }, g, 0, .25, 0); mesh(new THREE.TorusGeometry(6, .18, 8, 40), '#1E88E5', {}, g, 0, .52, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 16; i++) { const a = i * .39, r = 4.6 + (i % 3) * .4; mesh(box(1.4, .12, 1.4), '#F3E2B8', {}, g, Math.cos(a) * r, .6 + (i % 2) * .1, Math.sin(a) * r).rotation.y = a; }
    const dome = mesh(new THREE.SphereGeometry(3.6, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), '#F0D9A8', { flatShading: false, roughness: .8 }, g, 0, .5, 0); dome.scale.y = 1.1;
    for (let i = 0; i < 7; i++) { const a = i * .9; mesh(new THREE.SphereGeometry(.75, 10, 8), '#8D4B2A', {}, g, Math.cos(a) * 2.2, 3.9 + (i % 2) * .3, Math.sin(a) * 2.2).scale.set(1.2, .6, 1); }
    for (let i = 0; i < 5; i++) mesh(new THREE.TorusGeometry(.45, .1, 6, 16), '#F8F8F0', {}, g, -1.2 + i * .6, 4.5, (i % 2) * .6 - .3).rotation.x = Math.PI / 2;
    const steam = []; for (let i = 0; i < 5; i++) steam.push(mesh(new THREE.SphereGeometry(.8, 10, 8), '#FFFFFF', { transparent: true, opacity: .6, flatShading: false }, g, 0, 5, 0));
    spinners.push([g, t => steam.forEach((m, i) => { const f = (t * .4 + i / 5) % 1; m.position.set(Math.sin(i * 2) * 1.2, 4.8 + f * 5, Math.cos(i * 2) * 1.2); m.material.opacity = .6 * (1 - f); m.scale.setScalar(1 + f); }), 0]);
    door(g, 0, 1.3, 3.55, 1.2, 1.9, '#A1662F'); win(g, -2, 2.4, 2.9); win(g, 2, 2.4, 2.9); sign(g, 'ДОМ-БЕШБАРМАК', 0, 7, 0, 5); return 8.5; }
  function mojitoHouse(g) {  // @sabrinaliyaskina: стакан, мохито, лёд-комнаты, лайм-крыша, трубочка
    mesh(new THREE.CylinderGeometry(3.6, 3.2, 8.4, 28, 1, true), '#E0F7FA', { transparent: true, opacity: .35, side: THREE.DoubleSide, flatShading: false, roughness: .05 }, g, 0, 4.2, 0);
    mesh(cyl(3.25, 3.05, 6.6, 28), '#AEEA00', { transparent: true, opacity: .55, flatShading: false }, g, 0, 3.4, 0);
    for (let i = 0; i < 6; i++) { const a = i * 1.05, c = mesh(box(1.5, 1.5, 1.5), '#FFFFFF', { transparent: true, opacity: .7 }, g, Math.cos(a) * 1.6, 2 + (i % 3) * 1.7, Math.sin(a) * 1.6); c.rotation.set(i, i * .7, 0); }
    const lime = mesh(cyl(3.2, 3.2, .45, 24), '#C6FF00', { flatShading: false }, g, .4, 8.9, 0); lime.rotation.z = .25; mesh(new THREE.TorusGeometry(3.2, .22, 8, 32), '#33691E', {}, lime).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(.7, 8, 6), '#2E7D32', {}, g, -1.6 + i * .5, 9.4, (i % 2) - .5).scale.set(1.3, .25, .7);
    const st = mesh(cyl(.25, .25, 9, 10), '#E91E63', {}, g, 1.6, 9, .6); st.rotation.z = -.35;
    spinners.push([lime, 'y', .4]); door(g, 0, 1.2, 3.35, 1.2, 1.9, '#00897B'); sign(g, 'ДОМ-МОХИТО', 0, 11.6, 0, 4.4); return 12.5; }
  function ballHouse(g) {  // @maksim17166: баскетбольный мяч прыгает на пружинке
    mesh(cyl(3.2, 3.6, .4, 24), '#455A64', {}, g, 0, .2, 0); const b = new THREE.Group(); g.add(b);
    mesh(new THREE.SphereGeometry(4, 32, 22), '#F57C00', { flatShading: false, roughness: .7 }, b, 0, 4.4, 0);
    for (const r of [0, Math.PI / 2]) { const s = mesh(new THREE.TorusGeometry(4.02, .09, 6, 48), '#1a1a1a', {}, b, 0, 4.4, 0); s.rotation.y = r; }
    mesh(new THREE.TorusGeometry(4.02, .09, 6, 48), '#1a1a1a', {}, b, 0, 4.4, 0).rotation.x = Math.PI / 2;
    door(b, 0, 2.2, 3.55, 1.2, 1.9, '#5D4037'); win(b, -2.2, 4.6, 3.3); win(b, 2.2, 4.6, 3.3);
    spinners.push([b, t => { const f = Math.abs(Math.sin(t * 2.2)); b.position.y = f * 1.4; b.scale.set(1 + (1 - f) * .06, 1 - (1 - f) * .08, 1 + (1 - f) * .06); }, 0]);
    sign(g, 'ДОМ-МЯЧ', 0, 10.6, 0, 3.6); return 11.4; }
  function wrestleHall(g) {  // @raikanov_18 (+ гость @varser_1_67): зал борьбы, ковёр с кругом у входа
    mesh(box(11, 5, 8), '#ECEFF1', {}, g, 0, 2.5, -1); const roof = mesh(new THREE.CylinderGeometry(4, 4, 11, 20, 1, false, 0, Math.PI), '#C62828', {}, g, 0, 5, -1); roof.rotation.z = Math.PI / 2;
    mesh(box(9, .15, 5), '#1565C0', {}, g, 0, .08, 5.2); mesh(cyl(2, 2, .17, 32), '#FBC02D', { flatShading: false }, g, 0, .1, 5.2); mesh(cyl(1.6, 1.6, .19, 32), '#1565C0', { flatShading: false }, g, 0, .11, 5.2);
    for (const x of [-4.3, -2.2, 2.2, 4.3]) win(g, x, 3, 3.05); door(g, 0, 1.3, 3.05, 1.8, 2.4, '#5D4037');
    for (let i = 0; i < 5; i++) { const s = mesh(new THREE.OctahedronGeometry(.45), '#FFD21F', { emissive: '#FFB300', emissiveIntensity: .8 }, g, -3 + i * 1.5, 9.8, -1); spinners.push([s, 'y', 1 + i * .2]); }
    sign(g, 'БОРЬБА', 0, 4.4, 3.1, 4.6, '#1d2340', '#FFD21F'); return 9.5; }
  function sixSeven(g) {  // @rom_a22800: дом с огромными цифрами 6 и 7, цифры подпрыгивают по очереди
    mesh(box(7, 4.5, 6), '#7E57C2', {}, g, 0, 2.25, 0); mesh(box(7.6, .4, 6.6), '#4527A0', {}, g, 0, 4.7, 0);
    door(g, 0, 1.2, 3.05, 1.2, 1.9, '#311B92'); win(g, -2.3, 2.8, 3.05); win(g, 2.3, 2.8, 3.05);
    const seg = (p, on, col) => [[0, 2, 1.6, .5], [-.8, 1, .5, 1.6], [.8, 1, .5, 1.6], [0, 0, 1.6, .5], [-.8, -1, .5, 1.6], [.8, -1, .5, 1.6], [0, -2, 1.6, .5]].forEach((s, i) => on[i] && mesh(box(s[2], s[3], .6), col, { emissive: col, emissiveIntensity: .5 }, p, s[0], s[1], 0));
    const d6 = new THREE.Group(), d7 = new THREE.Group(); d6.position.set(-1.4, 7.4, 0); d7.position.set(1.4, 7.4, 0); g.add(d6, d7);
    seg(d6, [1, 1, 0, 1, 1, 1, 1], '#FFD21F'); seg(d7, [1, 0, 1, 0, 0, 1, 0], '#FF4081');
    spinners.push([g, t => { d6.position.y = 7.4 + Math.max(0, Math.sin(t * 3)) * 1.2; d7.position.y = 7.4 + Math.max(0, -Math.sin(t * 3)) * 1.2; }, 0]);
    sign(g, 'ДОМ 67', 0, 4.9, 3.31, 3.2); return 10.5; }
  function numTower(g, r) {  // небоскрёб «по числу этажей» из комментария (серия 28): высота растёт с порядком числа, табличка с числом — details.plate
    const d = (r && r.details) || {}, col = d.color || '#4FC3F7', lg = +d.lg || 9, H = Math.min(14 + lg * 2.6, 140);
    const tex = canvasTex(64, 64, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#E3F2FD'; for (const x of [6, 26, 46]) for (const y of [8, 40]) c.fillRect(x, y, 12, 16); });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, Math.round(H / 4));
    const tiers = [[7, H * .55], [5.6, H * .3], [4.2, H * .15]]; let y = 0;
    for (const [w, h] of tiers) { mesh(box(w, h, w), new THREE.MeshStandardMaterial({ map: tex, roughness: .35, metalness: .3, emissive: '#FFF3C4', emissiveMap: tex, emissiveIntensity: .15 }), null, g, 0, y + h / 2, 0); mesh(box(w + .4, .4, w + .4), '#ECEFF1', {}, g, 0, y + h, 0); y += h; }
    mesh(cyl(.15, .25, 6, 8), '#B0BEC5', {}, g, 0, y + 3, 0); const tip = mesh(new THREE.SphereGeometry(.45, 10, 8), '#FF1744', { emissive: '#FF1744', emissiveIntensity: 2 }, g, 0, y + 6.2, 0);
    spinners.push([g, t => { tip.material.emissiveIntensity = 1 + Math.sin(t * 4) * 1; }, 0]);
    if (lg >= 30) for (let i = 0; i < 10; i++) { const a = i * .63; mesh(new THREE.SphereGeometry(4 + (i % 3), 10, 8), '#FFFFFF', { transparent: true, opacity: .75, flatShading: false }, g, Math.cos(a) * 8, H * .7 + (i % 2) * 3, Math.sin(a) * 8).scale.y = .45; }  // выше облаков
    if (d.topflag) flagAt(g, d.topflag, 1.5, 1.5, 4.5, y);  // флаг на самой крыше (@osmonov5410)
    if (d.banner) { mesh(box(.14, 5, .14), '#CFD8DC', {}, g, -1.5, y + 2.5, -1.5); sign(g, d.banner, -.1, y + 4.2, -1.5, 2.8, '#00843D', '#FFFFFF'); sign(g, d.banner, -.1, y + 4.2, -1.52, 2.8, '#00843D', '#FFFFFF', Math.PI); }  // флаг команды (@mira.ital_)
    if (d.dive) { mesh(box(9.2, .35, 9.2), '#4FC3F7', { transparent: true, opacity: .8, emissive: '#0288D1', emissiveIntensity: .25 }, g, 0, .18, 0);  // вода вокруг башни
      for (let i = 0, n = Math.floor(H / 3.2); i < n; i++) { const a = i * Math.PI / 2, w = i * 3.2 < H * .55 ? 3.5 : i * 3.2 < H * .85 ? 2.8 : 2.1, bd = mesh(box(2.4, .22, .7), '#FF6D00', {}, g, 0, 2.5 + i * 3.2, 0); bd.rotation.y = a; bd.translateX(w + 1.2); bd.userData.nosnow = 1; } }  // доска для прыжков на каждом ярусе по кругу (@josephinnka)
    door(g, 0, 1.3, 3.55, 1.4, 2.2, '#263238'); return y + 7; }
  function tennisCenter(g) {  // @tennis.dany: корт с сеткой и разметкой, трибуны, мяч летает через сетку
    mesh(box(12, .2, 7.4), '#1E88E5', {}, g, 0, .1, 0); mesh(box(10.4, .22, 5.6), '#43A047', {}, g, 0, .11, 0);
    for (const z of [-2.8, 2.8]) mesh(box(10.4, .24, .08), '#FFFFFF', {}, g, 0, .12, z); for (const x of [-5.2, 5.2, -2.6, 2.6]) mesh(box(.08, .24, 5.6), '#FFFFFF', {}, g, x, .12, 0); mesh(box(5.2, .24, .08), '#FFFFFF', {}, g, 0, .12, 0);
    mesh(box(.1, 1, 6), '#FAFAFA', { transparent: true, opacity: .7 }, g, 0, .6, 0); for (const z of [-3.1, 3.1]) mesh(box(.12, 1.2, .12), '#424242', {}, g, 0, .6, z);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) mesh(box(10, .5, .9), ['#E53935', '#FFFFFF', '#E53935'][k], {}, g, 0, .25 + k * .5, s * (4.3 + k * .9));
    const ball = mesh(new THREE.SphereGeometry(.18, 10, 8), '#DCE775', { emissive: '#C0CA33', emissiveIntensity: .6 }, g, 0, 1, 0);
    spinners.push([ball, t => { const u = Math.sin(t * 2.2); ball.position.set(u * 4.5, .4 + (1 - u * u) * 2.2, Math.cos(t * 1.3) * 1.5); }, 0]);
    sign(g, 'ТЕННИСНЫЙ ЦЕНТР', 0, 4.4, 0, 6, '#1d2340', '#DCE775'); sign(g, 'ТЕННИСНЫЙ ЦЕНТР', 0, 4.4, -.02, 6, '#1d2340', '#DCE775', Math.PI); return 5.5; }
  function aquarium(g) {  // @kanchibator: аквариум размером с футбольное поле, акулы и киты плавают по кругу
    mesh(box(24, .6, 17), '#90A4AE', {}, g, 0, .3, 0); mesh(box(23, .3, 16), '#F4E3B5', {}, g, 0, .75, 0);
    mesh(box(23, 7, 16), '#29B6F6', { transparent: true, opacity: .38, roughness: .05, metalness: .2, depthWrite: false }, g, 0, 4.4, 0);
    for (const [x, z] of [[-11.5, -8], [11.5, -8], [-11.5, 8], [11.5, 8]]) mesh(box(.3, 7.4, .3), '#ECEFF1', {}, g, x, 4.4, z);
    for (let i = 0; i < 14; i++) mesh(new THREE.ConeGeometry(.35, 1.6 + (i % 3), 5), ['#66BB6A', '#26A69A', '#EF5350'][i % 3], {}, g, -10 + (i * 7.3) % 20, 1.6, -6 + (i * 4.1) % 12);
    const fish = (col, L, R, Y, sp, ph) => { const f = new THREE.Group(); g.add(f); const b = mesh(new THREE.SphereGeometry(1, 14, 10), col, { flatShading: false }, f); b.scale.set(L, L * .32, L * .36);
      mesh(new THREE.ConeGeometry(L * .28, L * .5, 4), col, {}, f, -L * 1.05, 0, 0).rotation.z = Math.PI / 2; mesh(new THREE.ConeGeometry(L * .14, L * .4, 4), col, {}, f, 0, L * .4, 0);
      for (const z of [-1, 1]) mesh(new THREE.SphereGeometry(L * .05, 6, 5), '#111', {}, f, L * .78, L * .08, z * L * .2);
      spinners.push([f, t => { const a = t * sp + ph; f.position.set(Math.cos(a) * R, Y + Math.sin(t * 1.7 + ph) * .4, Math.sin(a) * R * .55); f.rotation.y = -a - Math.PI / 2 * Math.sign(sp); }, 0]); };
    fish('#1565C0', 3.2, 6.5, 4.6, .25, 0); fish('#78909C', 1.4, 8.5, 3, .6, 1); fish('#78909C', 1.2, 4.5, 5.6, -.7, 2.5); fish('#607D8B', 1.3, 9, 2.4, .5, 4);
    sign(g, 'АКВАРИУМ', 0, 9.6, 8.1, 8, '#0D47A1', '#FFFFFF'); sign(g, 'АКВАРИУМ', 0, 9.6, -8.1, 8, '#0D47A1', '#FFFFFF', Math.PI); return 10; }
  function tvMountain(g) {  // @nxvii_qwerty: телебашня на вершине горы, огонь на шпиле мигает
    mesh(new THREE.ConeGeometry(6, 8, 9), '#6D8B5A', {}, g, 0, 4, 0); mesh(new THREE.ConeGeometry(2.4, 3.2, 9), '#FAFAFA', {}, g, 0, 6.4, 0);
    mesh(cyl(.35, .7, 14, 10), '#ECEFF1', {}, g, 0, 15, 0); mesh(new THREE.SphereGeometry(1.4, 16, 12), '#E53935', { flatShading: false }, g, 0, 17.5, 0); mesh(cyl(1.6, 1.6, .3, 16), '#ECEFF1', {}, g, 0, 17.5, 0);
    for (const y of [11, 13.5]) mesh(cyl(.9, .9, .25, 12), '#E53935', {}, g, 0, y, 0); mesh(cyl(.08, .12, 5, 6), '#B0BEC5', {}, g, 0, 21.5, 0);
    const tip = mesh(new THREE.SphereGeometry(.3, 8, 6), '#FF1744', { emissive: '#FF1744', emissiveIntensity: 2 }, g, 0, 24.2, 0); spinners.push([tip, t => { tip.material.emissiveIntensity = 1 + Math.sin(t * 5); }, 0]);
    sign(g, 'ТЕЛЕБАШНЯ', 0, 1.3, 6.4, 3.6, '#1d2340', '#FFD21F'); return 25; }
  function pcHouse(g) {  // @ramazan15amir: дом-компьютер — системный блок с цветной подсветкой, монитор и клавиатура
    mesh(box(3.6, 7, 6), '#212121', { metalness: .4, roughness: .4 }, g, -2.2, 3.5, -.4); mesh(box(.1, 6, 5), '#4FC3F7', { transparent: true, opacity: .4 }, g, -.38, 3.5, -.4);
    const rgb = []; for (let i = 0; i < 4; i++) rgb.push(mesh(box(.12, .25, 5.4), '#FF00FF', { emissive: '#FF00FF', emissiveIntensity: 1.5 }, g, -.35, 1 + i * 1.7, -.4));
    for (const y of [5.6, 3.6]) mesh(cyl(.9, .9, .1, 16), '#37474F', {}, g, -.33, y, -.4).rotation.z = Math.PI / 2;
    spinners.push([g, t => rgb.forEach((m, i) => m.material.emissive.setHSL((t * .15 + i * .1) % 1, 1, .5)), 0]);
    mesh(box(5.4, 3.4, .3), '#111', {}, g, 2.6, 4.6, -1); mesh(box(5, 3, .05), '#1E88E5', { emissive: '#42A5F5', emissiveIntensity: .7 }, g, 2.6, 4.6, -.83); mesh(box(.5, 2.6, .5), '#111', {}, g, 2.6, 1.6, -1.2); mesh(box(2.4, .2, 1.6), '#111', {}, g, 2.6, .3, -1.2);
    mesh(box(4.4, .3, 1.5), '#263238', {}, g, 2.4, .3, 1.8); for (let i = 0; i < 10; i++) mesh(box(.32, .1, .32), '#ECEFF1', {}, g, .7 + i * .38, .5, 1.6 + (i % 2) * .4);
    door(g, -2.2, 1.2, 2.62, 1.2, 2, '#FFD21F'); sign(g, 'ДОМ-ПК', 2.6, 7, -1, 3); return 8; }
  function kzFlagHouse(g) {  // @coolera777: дом в виде флага Казахстана — голубые стены, золотое солнце и орнамент
    const tex = canvasTex(256, 128, FLAG_DRAW['Казахстан']); mesh(box(8, 5, 6), new THREE.MeshStandardMaterial({ map: tex, roughness: .7 }), null, g, 0, 2.5, 0);
    mesh(box(8.4, .4, 6.4), '#FFC72C', {}, g, 0, 5.2, 0); const sun = mesh(cyl(1.4, 1.4, .3, 24), '#FFC72C', { emissive: '#FFB300', emissiveIntensity: .7 }, g, 0, 7.4, 0); sun.rotation.x = Math.PI / 2;
    for (let i = 0; i < 16; i++) { const r = mesh(box(.18, .9, .2), '#FFC72C', { emissive: '#FFB300', emissiveIntensity: .5 }, g, 0, 7.4, 0); r.rotation.z = i * Math.PI / 8; r.translateY(2); }
    spinners.push([sun, 'y', .6]); door(g, 0, 1.2, 3.05, 1.2, 2, '#FFC72C'); win(g, -2.4, 3, 3.05); win(g, 2.4, 3, 3.05); return 10; }
  function schools5(g) {  // @antonred230: «5 школ» — пять маленьких школ полукругом вокруг двора, у каждой свой номер
    mesh(box(13, .2, 8.6), '#B0BEC5', {}, g, 0, .1, 0); const cols = ['#EF5350', '#FFA726', '#66BB6A', '#42A5F5', '#AB47BC'];
    for (let i = 0; i < 5; i++) { const s = new THREE.Group(), a = -1.1 + i * .55; s.position.set(Math.sin(a) * 5, 0, -Math.cos(a) * 2.6 + .4); s.rotation.y = -a; g.add(s);
      mesh(box(2.4, 2.8, 2), cols[i], {}, s, 0, 1.4, 0); mesh(box(2.7, .3, 2.3), '#ECEFF1', {}, s, 0, 2.95, 0); door(s, 0, .8, 1.02, .7, 1.3, '#5D4037'); sign(s, 'ШКОЛА ' + (i + 1), 0, 3.6, 0, 2.2); }
    mesh(cyl(.08, .08, 5, 6), '#CFD8DC', {}, g, 0, 2.5, 2.6); return 5; }
  function gymHall(g) {  // спортзал (@varser_1_67): стеклянный фасад, беговые дорожки внутри, гантель на крыше
    mesh(box(11, 5.5, 7), '#455A64', {}, g, 0, 2.75, -.5); mesh(box(9.4, 3.6, .15), '#81D4FA', { transparent: true, opacity: .55, metalness: .4, roughness: .1 }, g, 0, 2.6, 3.05);
    for (let i = 0; i < 4; i++) { mesh(box(1.1, .5, 2.2), '#212121', {}, g, -3.3 + i * 2.2, .6, 1.4); mesh(box(.12, 1.3, .12), '#9E9E9E', {}, g, -3.3 + i * 2.2, 1.2, 2.4); }
    const db = new THREE.Group(); db.position.set(0, 7.2, -.5); g.add(db); mesh(cyl(.35, .35, 7, 12), '#B0BEC5', {}, db).rotation.z = Math.PI / 2;
    for (const x of [-3.2, -2.5, 2.5, 3.2]) mesh(cyl(1.6, 1.6, .5, 20), '#E53935', { flatShading: false }, db, x, 0, 0).rotation.z = Math.PI / 2;
    spinners.push([db, t => { db.position.y = 7.2 + Math.abs(Math.sin(t * 1.6)) * 1.2; }, 0]);  // гантель «качается»
    door(g, 4.4, 1.2, 3.06, 1.3, 2.2, '#FFD21F'); sign(g, 'СПОРТЗАЛ', 0, 4.9, 3.12, 5, '#E53935', '#FFFFFF'); return 9.5; }
  BUILD['небоскрёб'] = numTower;
  const noSnowL = f => (g, r) => { const h = f(g, r); g.traverse(m => { m.userData.nosnow = 1; }); return h; };
  Object.assign(BUILD, { 'теннис': noSnowL(tennisCenter), 'аквариум': noSnowL(aquarium), 'телегора': tvMountain, 'пк': noSnowL(pcHouse), 'флагкз': noSnowL(kzFlagHouse), 'школы5': schools5 });
  const noSnow = f => (g, r) => { const h = f(g, r); g.traverse(m => { m.userData.nosnow = 1; }); return h; };  // снег-пятна закрывали лайм, мяч и цифры
  Object.assign(BUILD, { 'бешбармак': noSnow(beshHouse), 'мохито': noSnow(mojitoHouse), 'мяч': noSnow(ballHouse), 'борьба': noSnow(wrestleHall), '67': noSnow(sixSeven), 'спортзал': noSnow(gymHall) });
  /* Желания добриков: серия 31. Без марок, адреса задаются базой. */
  function ep31Steam(g, x, y, z, col) {
    const p=[];for(let i=0;i<5;i++)p.push(mesh(new THREE.SphereGeometry(.35+i*.08,8,6),col||'#FFFFFF',{transparent:true,opacity:.55,flatShading:false},g,x,y,z));
    spinners.push([g,t=>p.forEach((m,i)=>{const f=(t*.33+i/5)%1;m.position.set(x+Math.sin(i+t)*f*.7,y+f*4,z+Math.cos(i+t)*f*.4);m.material.opacity=.5*(1-f);m.scale.setScalar(1+f*1.5);}),0]);
  }
  function ironHome(g){
    const s=new THREE.Shape();s.moveTo(-3,-3);s.lineTo(3,-3);s.quadraticCurveTo(4,0,0,5);s.quadraticCurveTo(-4,0,-3,-3);
    const geom=new THREE.ExtrudeGeometry(s,{depth:2.8,bevelEnabled:true,bevelThickness:.18,bevelSize:.18,bevelSegments:2,steps:1}).rotateX(Math.PI/2);
    mesh(geom,'#26C6DA',{metalness:.25,roughness:.35},g,0,3.2,0);const sole=mesh(geom.clone(),'#CFD8DC',{metalness:.65,roughness:.3},g,0,.65,0);sole.scale.y=.1;
    mesh(new THREE.TorusGeometry(2,.36,10,24,Math.PI),'#263238',{},g,0,3.5,-.3);
    for(const x of [-2,2])mesh(box(.55,1.2,.7),'#263238',{},g,x,3.6,-.3);
    mesh(cyl(.5,.5,.22,12),'#EF5350',{},g,0,3.5,2.2);
    door(g,0,1.6,4.15,1.05,1.9,'#37474F');win(g,-1.8,1.9,2);win(g,1.8,1.9,2);
    ep31Steam(g,0,3.4,3.5);sign(g,'ДОМ-УТЮГ',0,7,0,4.5);return 7.5;
  }
  function pianoHome(g){
    mesh(box(6.8,4,4.8),'#20222A',{metalness:.25,roughness:.35},g,0,2.2,0);
    const lid=mesh(box(7.1,.24,5.2),'#12151D',{metalness:.4,roughness:.25},g,0,4.45,-.25);lid.rotation.x=-.13;
    for(let row=0;row<3;row++)for(let k=0;k<10;k++){const x=-3+k*.67,z=4.8-row*.8,y=.18+row*.35;mesh(box(.62,.28,.8),'#FFFDF3',{},g,x,y,z);if(![2,6,9].includes(k))mesh(box(.32,.16,.44),'#171921',{},g,x+.3,y+.2,z-.18);}
    door(g,0,1.55,2.45,1.4,2.3,'#F4E4BD');win(g,-2,2.6,2.45);win(g,2,2.6,2.45);
    sign(g,'ДОМ-ПИАНИНО',0,5.8,0,5);return 6.5;
  }
  function burgerHome31(g){
    mesh(cyl(3.6,3.4,1.2,24),'#E2A04A',{},g,0,.7,0);
    mesh(cyl(3.45,3.45,1.8,24),'#824323',{},g,0,2.2,0);
    mesh(box(6.5,.23,6.5),'#FFCA28',{},g,0,3.2,0).rotation.y=.2;
    for(let i=0;i<12;i++){const a=i*Math.PI/6;mesh(new THREE.SphereGeometry(.85,8,6),'#66A83E',{},g,Math.cos(a)*2.9,3.65,Math.sin(a)*2.9).scale.set(1,.3,1);}
    mesh(cyl(3.45,3.45,.45,24),'#E84538',{},g,0,4,0);
    mesh(new THREE.SphereGeometry(3.6,24,14,0,Math.PI*2,0,Math.PI/2),'#E9AD59',{flatShading:false},g,0,4.25,0).scale.y=.65;
    for(let i=0;i<12;i++){const a=i*2.4,r=1+(i%3)*.6;const seed=mesh(new THREE.SphereGeometry(.16,6,4),'#FFF4C7',{},g,Math.sin(a)*r,6.48-r*.15,Math.cos(a)*r);seed.scale.set(1.8,.5,.7);seed.rotation.y=a;}
    door(g,0,1.45,3.5,1.25,2,'#5D3420');win(g,-1.8,2.2,2.95);win(g,1.8,2.2,2.95);sign(g,'ДОМ-БУРГЕР',0,8,0,5);return 8.5;
  }
  function giraffeHome(g){
    for(const x of [-1.5,1.5])for(const z of [-1.2,1.2]){mesh(box(.7,3,.7),'#EAB54F',{},g,x,1.5,z);mesh(box(.8,.4,.8),'#5D3A22',{},g,x,.2,z);}
    mesh(box(4.5,2.7,4),'#EAB54F',{},g,0,4.1,0);mesh(box(1.5,8,1.6),'#EAB54F',{},g,.75,9.3,.4);
    mesh(box(2.6,1.8,2.7),'#EAB54F',{},g,.75,14.1,.65);mesh(box(2.1,.9,1.1),'#D69B40',{},g,.75,13.8,2.1);
    for(const x of [-.45,1.95]){const ear=mesh(new THREE.SphereGeometry(.55,8,6),'#EAB54F',{},g,x,14.8,.5);ear.scale.set(1.4,.45,.7);}
    for(const x of [.15,1.35]){mesh(cyl(.12,.14,.8,8),'#A86C31',{},g,x,15.3,.3);mesh(new THREE.SphereGeometry(.22,8,6),'#5D3A22',{},g,x,15.8,.3);mesh(new THREE.SphereGeometry(.17,8,6),'#202020',{},g,x,14.4,2.03);}
    for(let i=0;i<7;i++){mesh(box(.55,.55,.1),'#9F682A',{},g,.3+(i%2)*.7,6.2+i*.9,1.23);if(i%2===0)win(g,.75,6.4+i*.85,1.25);}
    for(let i=0;i<6;i++)mesh(box(.8,.7,.1),'#9F682A',{},g,-1.65+(i%3)*1.6,3.4+Math.floor(i/3)*1.3,2.04);
    door(g,0,3.7,2.08,1,1.6,'#70451F');for(let i=0;i<4;i++)mesh(box(1.6,.35+i*.6,.7),'#C99954',{},g,0,(.35+i*.6)/2,4.8-i*.7);
    sign(g,'ДОМ-ЖИРАФ',.75,17,0,4.7);return 17.5;
  }
  function dumplingHome(g){
    mesh(cyl(5.7,5.7,.3,28),'#E3F2FD',{},g,0,.15,0);
    mesh(new THREE.SphereGeometry(4.7,24,14,0,Math.PI*2,0,Math.PI/2),'#F3E1B7',{flatShading:false},g,0,.3,0).scale.y=.7;
    for(let i=0;i<=14;i++){const a=i*Math.PI/14;const m=mesh(new THREE.SphereGeometry(.42,8,6),'#E8D19B',{},g,Math.cos(a)*4.5,.4+Math.sin(a)*3.2,0);m.scale.set(.65,1.25,.7);m.rotation.z=a-Math.PI/2;}
    door(g,0,1.2,4.42,1.25,1.8,'#B18D53');win(g,-2,1.5,3.95);win(g,2,1.5,3.95);sign(g,'ДОМ-ПЕЛЬМЕНЬ',0,5.3,0,5.2);return 6;
  }
  function grillHome(g){
    for(const x of [-2.8,2.8])for(const z of [-1.6,1.6])mesh(box(.45,2,.45),'#424A50',{},g,x,1,z);
    mesh(box(7,3,4.4),'#37474F',{metalness:.55,roughness:.5},g,0,3.3,0);
    mesh(box(7.4,.3,4.8),'#9AA7AC',{metalness:.7},g,0,4.9,0);
    for(let i=0;i<6;i++){const x=-2.7+i*1.08;const sk=mesh(cyl(.05,.05,5.7,6),'#CFD8DC',{metalness:.8},g,x,5.2,.3);sk.rotation.x=Math.PI/2;for(let j=0;j<4;j++)mesh(box(.65,.65,.7),j%2?'#A95C30':'#864023',{},g,x,5.35,-1.35+j*.85).rotation.y=.2*j;}
    for(let i=0;i<5;i++)mesh(new THREE.SphereGeometry(.32,8,6),'#EF572B',{emissive:'#E84817',emissiveIntensity:1},g,-2.4+i*1.2,4.6,2.18);
    door(g,0,3.1,2.25,1.15,1.9,'#D17C3C');win(g,-2,3.2,2.25);win(g,2,3.2,2.25);
    ep31Steam(g,0,6,0,'#D1D7DC');sign(g,'ДОМ-МАНГАЛ',0,10.5,0,5);return 11;
  }
  Object.assign(BUILD,{'утюг':noSnow(ironHome),'пианино':noSnow(pianoHome),'бургердом':noSnow(burgerHome31),'жираф':noSnow(giraffeHome),'пельмень':noSnow(dumplingHome),'мангал':noSnow(grillHome)});

  BUILD['банан']=noSnow(g=>{const pts=[];for(let i=0;i<=24;i++){const a=-1.15+i/24*2.3;pts.push(new THREE.Vector3(Math.sin(a)*6,1.3+(1-Math.cos(a))*8,0));}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),32,1.6,8,false),'#FFD42A',{roughness:.65},g);for(const x of [-5.5,5.5]){const stem=mesh(cyl(.35,.5,1.2,8),'#67512A',{},g,x,6.6,0);stem.rotation.z=x>0?-.5:.5;}door(g,0,1.2,1.6,1.2,2,'#7A4F22');for(const x of [-2.8,2.8])win(g,x,2,1.45);sign(g,'ДОМ-БАНАН',0,8.5,0,5);return 9;});
  /* Новые желания добриков. */
  const home32=(g,col)=>{mesh(box(5,4,4),col,{},g,0,2,0);door(g,0,1.2,2.04,1.1,2);win(g,-1.6,2.5,2.05);win(g,1.6,2.5,2.05);};
  BUILD['водопаддом']=noSnow(g=>{home32(g,'#526C68');for(let x of [-4,4])for(let i=0;i<4;i++)mesh(box(2.3,2.2,4),'#748780',{},g,x,1+i*1.8,-1);mesh(box(9,1.3,3),'#647973',{},g,0,8,-1);const w=mesh(box(3.3,7.7,.3),'#73DDF5',{transparent:true,opacity:.7,emissive:'#176580',emissiveIntensity:.3},g,0,4.5,2.45);mesh(cyl(4.5,4.5,.25,32),'#56C8E9',{},g,0,.2,1);for(let i=0;i<8;i++)mesh(new THREE.SphereGeometry(.4,10,8),'#E3FCFF',{},g,-3+i*.85,.55,2.5);sign(g,'ДОМ-ВОДОПАД',0,10,0,6);return 10;});
  BUILD['сушидом']=noSnow(g=>{mesh(cyl(4,4,4.4,32),'#183C30',{},g,0,2.2,0);mesh(cyl(3.9,3.9,.4,32),'#FFFBE8',{},g,0,4.5,0);for(let i=0;i<7;i++){let a=i*6.28/7;mesh(box(1.3,.4,1.1),i%2?'#F29271':'#A7D65C',{},g,Math.sin(a)*1.8,4.8,Math.cos(a)*1.8);}door(g,0,1.3,4,1.3,2.1);win(g,-2.3,2.6,3.25);win(g,2.3,2.6,3.25);sign(g,'ДОМ-СУШИ',0,7,0,5);return 7;});
  BUILD['гитарадом']=noSnow(g=>{for(let [y,r] of [[2.8,3.1],[6.2,2.3]])mesh(new THREE.SphereGeometry(r,24,16),'#E69B43',{},g,0,y,0).scale.z=.48;mesh(box(1.1,6,.8),'#875526',{},g,0,10,0);mesh(box(1.6,1.8,1),'#C08339',{},g,0,13,0);mesh(cyl(1,1,.15,32),'#332B25',{},g,0,5.4,1.12).rotation.x=Math.PI/2;for(let i=0;i<6;i++)mesh(box(.024,9,.02),'#FFF1CF',{},g,-.35+i*.14,8.1,1.2);door(g,0,1.1,1.45,1,1.8);win(g,-1.6,2.7,1.3);win(g,1.6,2.7,1.3);sign(g,'ДОМ-ГИТАРА',0,15,0,5);return 15;});
  BUILD['коровадом']=noSnow(g=>{home32(g,'#FFFCF0');mesh(box(5.4,.4,4.4),'#FFF9E3',{},g,0,4.2,0);for(let x of [-2,2]){mesh(new THREE.SphereGeometry(.9,16,10),'#303337',{},g,x,3.3,1.4);mesh(new THREE.ConeGeometry(.3,1.5,12),'#F3CF83',{},g,x,5.2,0);mesh(new THREE.SphereGeometry(.7,16,10),'#FFBEAA',{},g,x*1.5,4,0).scale.y=.5;}mesh(box(2.6,.9,.7),'#FFB8AD',{},g,0,3.1,2.3);for(let x of [-.7,.7]){mesh(new THREE.SphereGeometry(.11,12,8),'#4C3838',{},g,x,3.15,2.68);mesh(new THREE.SphereGeometry(.18,12,8),'#222B32',{},g,x*1.8,4.1,2.22);}sign(g,'ДОМ-КОРОВА',0,7,0,5);return 7;});
  BUILD['гирляндадом']=noSnow(g=>{home32(g,'#293A60');for(let row=0;row<3;row++){const pts=[];for(let i=0;i<9;i++){let x=-4+i;let y=6+row*1.7+Math.pow(x/4,2)*1.1;pts.push(new THREE.Vector3(x,y,2.5));mesh(new THREE.SphereGeometry(.42,12,8),['#FF638A','#FFE663','#6DF0B2','#70B9FF'][i%4],{emissive:['#FF638A','#FFE663','#6DF0B2','#70B9FF'][i%4],emissiveIntensity:.7},g,x,y-.45,2.5);}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.07,6,false),'#313C44',{},g);}sign(g,'ДОМ-ГИРЛЯНДА',0,12,0,6);return 12;});
  BUILD['ёлкадом32']=noSnow(g=>{home32(g,'#426C43');for(let i=0;i<4;i++){let r=5-i;mesh(new THREE.ConeGeometry(r,4,24),'#277E53',{},g,0,4+i*2,0);for(let k=0;k<8;k++){let a=k*.785;mesh(new THREE.SphereGeometry(.32,12,8),k%2?'#FFD25C':'#EF6C7A',{},g,Math.sin(a)*(r-.6),3.5+i*2,Math.cos(a)*(r-.6));}}mesh(new THREE.OctahedronGeometry(.8),'#FFD456',{emissive:'#FFC52D',emissiveIntensity:.6},g,0,13,0);sign(g,'ДОМ-ЁЛКА',0,15,0,5);return 15;});

  /* Следующая очередь просьб. */
  BUILD['мандариндом']=noSnow(g=>{mesh(new THREE.SphereGeometry(4,32,24),'#FF9D24',{roughness:.9},g,0,4,0).scale.y=.85;mesh(cyl(.23,.3,.8,10),'#695434',{},g,0,7.6,0);const leaf=mesh(new THREE.SphereGeometry(1,16,10),'#479853',{},g,1.1,7.7,0);leaf.scale.set(1.5,.12,.6);door(g,0,2,3.6,1.3,2.4);for(let x of [-2.3,2.3])win(g,x,4,3.1);sign(g,'ДОМ-МАНДАРИН',0,10,0,6);return 10;});
  BUILD['печеньедом']=noSnow(g=>{mesh(cyl(4,4,1.8,40),'#CF9755',{},g,0,4,0).rotation.x=Math.PI/2;for(let i=0;i<16;i++){let a=i*2.4,r=1+(i%3)*1.1;mesh(new THREE.SphereGeometry(.3,10,8),'#5F3825',{},g,Math.cos(a)*r,4+Math.sin(a)*r,1);}door(g,0,1.2,1.03,1.25,2);win(g,-2,4,1.08);win(g,2,4,1.08);sign(g,'ДОМ-ПЕЧЕНЬЕ',0,10,0,6);return 10;});
  BUILD['пчёлыдом']=noSnow(g=>{for(let i=0;i<6;i++)mesh(cyl(3.5-Math.abs(i-2)*.3,3.6-Math.abs(i-2)*.3,.9,32),'#DDAE49',{},g,0,.5+i*.88,0);door(g,0,1.5,3.15,1.3,2.2);for(let x of [-2,2])win(g,x,3,2.6);for(let i=0;i<4;i++){let x=-3+i*2;const b=new THREE.Group();g.add(b);b.position.set(x,6+i%2,1);mesh(new THREE.SphereGeometry(.45,16,10),'#FFD54A',{},b,0,0,0).scale.z=1.3;mesh(cyl(.46,.46,.19,16),'#3E3431',{},b,0,0,0).rotation.x=Math.PI/2;for(let s of [-1,1])mesh(new THREE.SphereGeometry(.4,12,8),'#CCF5FF',{transparent:true,opacity:.75},b,s*.35,.35,0).scale.set(.7,.2,1);spinners.push([b,t=>b.position.y=6+i%2+Math.sin(t*2+i)*.3,0]);}sign(g,'ДОМ ДЛЯ ПЧЁЛ',0,9,0,6);return 9;});
  BUILD['маршруткодом']=noSnow(g=>{mesh(box(6,3.7,9),'#FFE09A',{},g,0,2.5,0);mesh(box(5.5,1.6,.1),'#87C7DF',{},g,0,3.25,4.55);for(let s of [-1,1]){for(let z of [-2.8,0,2.8])mesh(box(.1,1.25,2),'#8BC4D9',{},g,s*3.03,3.4,z);for(let z of [-2.8,2.8])mesh(cyl(.9,.9,.45,24),'#27313A',{},g,s*2.9,.9,z).rotation.z=Math.PI/2;mesh(box(.7,.5,.15),'#FFF7C5',{emissive:'#FFE597',emissiveIntensity:.4},g,s*2.15,1.5,4.6);}door(g,0,1.5,4.6,1.2,2.1);sign(g,'ДОМ-МАРШРУТКА',0,6.5,0,6);return 7;});
  BUILD['кружкадом']=noSnow(g=>{mesh(cyl(3.5,3.3,5,32),'#70BDD0',{},g,0,2.5,0);mesh(cyl(3.3,3.3,.15,32),'#784A32',{},g,0,5.05,0);mesh(new THREE.TorusGeometry(1.6,.38,12,32),'#70BDD0',{},g,4.5,2.9,0);door(g,0,1.3,3.4,1.3,2.2);win(g,-2.3,3,2.5);win(g,2.3,3,2.5);ep31Steam(g,0,5.3,0);sign(g,'ДОМ-КРУЖКА',0,9.5,0,6);return 10;});
  BUILD['капибарадом32']=noSnow(g=>{mesh(box(7,4.6,5),'#B88454',{},g,0,2.6,0);mesh(box(5.5,3,3.6),'#BF9162',{},g,0,5.4,1.4);for(let x of [-2,2]){mesh(new THREE.SphereGeometry(.55,16,12),'#9A7048',{},g,x,7,1.4);mesh(new THREE.SphereGeometry(.18,16,12),'#252C2A',{},g,x*.65,5.9,3.25);}mesh(box(3.2,1,1),'#9D7048',{},g,0,4.7,3.5);door(g,0,1.5,2.55,1.2,2.3);for(let x of [-2.4,2.4])win(g,x,2.5,2.55);mesh(cyl(1.5,1.6,.3,24),'#8A654A',{},g,-4.7,.15,2.3);for(let i=0;i<9;i++){let a=i*2.4,r=(i%3)*.5;mesh(new THREE.SphereGeometry(.25,10,8),i%2?'#FFE58A':'#EC8BC2',{},g,-4.7+Math.cos(a)*r,.5,2.3+Math.sin(a)*r);}sign(g,'ДОМ-КАПИБАРА',0,9,0,6);return 9;});

  /* Новые просьбы. Собственные игровые модели без логотипов. */
  BUILD['шлемдом33']=noSnow(g=>{mesh(box(5.8,6.8,4.4),'#B83836',{metalness:.4,roughness:.4},g,0,3.4,0);mesh(box(4.8,4.4,.4),'#F4CD57',{metalness:.35,roughness:.35},g,0,4.5,2.3);for(let x of [-1.3,1.3]){mesh(box(1.6,.35,.12),'#B7F8FF',{emissive:'#70DCF0',emissiveIntensity:.8},g,x,5.5,2.55);const bow=mesh(new THREE.ConeGeometry(.9,1.8,3),'#E888C5',{},g,x*.65,7.5,0);bow.rotation.z=x<0?-Math.PI/2:Math.PI/2;}mesh(new THREE.SphereGeometry(.4,16,12),'#EF9BD0',{},g,0,7.5,0);door(g,0,1.2,2.3,1.2,2);sign(g,'ДОМ-ШЛЕМ С БАНТИКОМ',0,10,0,7);return 10;});
  BUILD['клубникадом33']=noSnow(g=>{mesh(new THREE.SphereGeometry(4,32,24),'#E84B62',{roughness:.8},g,0,4,0).scale.set(1,1.15,.9);for(let y of [2,3.5,5,6.5])for(let j=0;j<9;j++){let a=j*6.28/9,r=Math.sqrt(Math.max(.1,16-Math.pow((y-4)/1.15,2)));mesh(new THREE.SphereGeometry(.12,8,6),'#FFE29A',{},g,Math.sin(a)*r,y,Math.cos(a)*r*.91);}for(let i=0;i<6;i++){let a=i*1.047;const leaf=mesh(new THREE.SphereGeometry(1,16,10),'#51A457',{},g,Math.sin(a)*1.5,8,Math.cos(a)*1.5);leaf.scale.set(1.8,.12,.7);leaf.rotation.y=-a;}door(g,0,1.8,3.3,1.3,2.1);win(g,-2,4,3.1);win(g,2,4,3.1);sign(g,'ДОМ-КЛУБНИКА',0,10.5,0,6);return 11;});
  BUILD['книгадом33']=noSnow(g=>{mesh(box(7,7,3.5),'#FFF2CE',{},g,0,3.5,0);for(let x of [-3.7,3.7])mesh(box(.35,7.5,4),'#477CB5',{},g,x,3.6,0);mesh(box(7.5,.35,4),'#477CB5',{},g,0,.15,0);mesh(box(7.5,.35,4),'#477CB5',{},g,0,7.1,0);for(let y=1;y<7;y+=.35)mesh(box(7,.025,.03),'#C3AF84',{},g,0,y,1.77);mesh(box(1.5,1.3,.06),'#E26A72',{},g,1.8,6.5,2.03);door(g,0,1.3,1.85,1.2,2.2);win(g,-2,4.5,1.85);win(g,2,4.5,1.85);sign(g,'ДОМ-КНИГА',0,9,0,6);return 9;});
  BUILD['самсадом33']=noSnow(g=>{const sh=new THREE.Shape();sh.moveTo(-4,0);sh.lineTo(4,0);sh.lineTo(0,6.7);sh.closePath();mesh(new THREE.ExtrudeGeometry(sh,{depth:4,bevelEnabled:true,bevelThickness:.3,bevelSize:.35,bevelSegments:3,steps:1}),'#D89C52',{roughness:.8},g,0,.4,-2);for(let i=0;i<18;i++){let y=1+(i%6)*.7,x=Math.sin(i*5)*(3-y*.35);const seed=mesh(new THREE.SphereGeometry(.12,8,6),'#FFF1C0',{},g,x,y,2.4);seed.scale.y=1.8;}door(g,0,1.5,2.4,1.2,2.2);win(g,-1.7,3,2.4);win(g,1.7,3,2.4);sign(g,'ДОМ-САМСА',0,9,0,6);return 9;});
  BUILD['сгущёнкадом33']=noSnow(g=>{mesh(cyl(3.8,3.8,5.5,40),'#8ED1E4',{},g,0,2.8,0);for(let y of [.15,5.6])mesh(new THREE.TorusGeometry(3.8,.15,8,48),'#CCD8DF',{metalness:.7,roughness:.3},g,0,y,0).rotation.x=Math.PI/2;mesh(cyl(3.7,3.7,.14,40),'#FFF2C5',{},g,0,5.58,0);const lid=mesh(cyl(3.7,3.7,.12,40),'#C7D4DB',{metalness:.6},g,0,8,-2);lid.rotation.x=.85;const ring=mesh(new THREE.TorusGeometry(1.1,.28,12,32),'#ED634F',{},g,0,5.85,.4);ring.rotation.x=Math.PI/2;for(let i=0;i<4;i++)mesh(box(.5,.2,.5),'#FFF7E8',{},g,Math.sin(i*1.57)*1.1,5.86,.4+Math.cos(i*1.57)*1.1);door(g,0,1.5,3.8,1.2,2.3);sign(g,'СГУЩЁНКА',0,4.3,3.85,4);sign(g,'ДОМ-БАНКА',0,12,0,6);return 12;});
  BUILD['палаткадом33']=noSnow(g=>{mesh(box(8,.3,7),'#D6BFA8',{},g,0,.15,0);const colors=['#E8A1CF','#AF9EDC','#95D6E4'];for(let i=0;i<3;i++){let a=roofPrism(7.4,2.2,5.6,colors[i]);a.position.set(0,.35,-2.2+i*2.2);g.add(a);}door(g,0,1.7,3.4,1.4,2.7,'#5A5C85');for(let x of [-3,3])mesh(new THREE.SphereGeometry(.25,12,8),'#FFE9A1',{emissive:'#FFDC8A',emissiveIntensity:.5},g,x,1,3.5);sign(g,'ДОМ-ПАЛАТКА',0,8,0,6);return 8;});
  /* Пожелания из проверки 27.12.2026 (пробная версия): число 77 + флаг Кыргызстана, барабанная установка, дом-тюлень */
  BUILD['дом77']=noSnow(g=>{mesh(box(5,4.4,4),'#FFF1BF',{},g,0,2.2,0);mesh(box(5.6,.4,4.6),'#E8112D',{},g,0,4.6,0);mesh(box(4,.9,3.2),'#FFD54F',{},g,0,5.15,0);door(g,0,1.05,2.05,1.1,2.1);win(g,-1.75,2.5,2.05);win(g,1.75,2.5,2.05);const ntx=canvasTex(512,340,(c,w,h)=>{c.clearRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';c.font='900 300px "Arial Black",Arial';c.lineWidth=16;c.strokeStyle='#FFF6D8';c.strokeText('77',w/2,h/2+8);c.fillStyle='#E8112D';c.fillText('77',w/2,h/2+8);});const nm=new THREE.Mesh(new THREE.PlaneGeometry(2.5,1.66),new THREE.MeshBasicMaterial({map:ntx,transparent:true}));nm.position.set(0,3.3,2.07);g.add(nm);const nm2=nm.clone();nm2.position.set(0,3.3,-2.07);nm2.rotation.y=Math.PI;g.add(nm2);sign(g,'ДОМ С ЧИСЛОМ 77',0,6.9,0,6);return 7.5;});
  BUILD['барабаны']=noSnow(g=>{home32(g,'#FFE0B2');const bd=mesh(cyl(1.15,1.15,.75,28),'#C62828',{roughness:.5},g,0,5.15,-.15);bd.rotation.x=Math.PI/2;mesh(cyl(1.02,1.02,.05,28),'#FFF8E1',{},g,0,5.15,.25).rotation.x=Math.PI/2;mesh(new THREE.TorusGeometry(1.12,.09,8,28),'#ECEFF1',{metalness:.7,roughness:.3},g,0,5.15,.28);for(const x of [-.72,.72]){const tm=mesh(cyl(.46,.5,.62,20),'#C62828',{},g,x,6.6,-.3);tm.rotation.x=.3;}mesh(cyl(.05,.05,1.25,8),'#B0BEC5',{},g,-2,4.6,.15);mesh(cyl(.55,.55,.4,20),'#ECEFF1',{metalness:.5},g,-2,5.4,.15);mesh(cyl(.045,.045,1.8,8),'#B0BEC5',{},g,-2.95,4.9,.1);mesh(cyl(.55,.55,.05,20),'#F9A825',{metalness:.8,roughness:.25},g,-2.95,5.85,.1);mesh(cyl(.55,.55,.05,20),'#F9A825',{metalness:.8,roughness:.25},g,-2.95,5.99,.1);mesh(cyl(.05,.05,2.7,8),'#B0BEC5',{},g,2.45,5.35,-.35);const cr=mesh(cyl(.95,.95,.05,24),'#FBC02D',{metalness:.8,roughness:.25},g,2.45,6.85,-.35);cr.rotation.x=.25;mesh(box(.05,.05,1.4),'#F5DEB3',{},g,-.5,6.5,.15).rotation.y=.45;mesh(box(.05,.05,1.4),'#F5DEB3',{},g,.5,6.5,.15).rotation.y=-.45;sign(g,'ДОМ С БАРАБАННОЙ УСТАНОВКОЙ',0,8.8,0,7);return 8.8;});
  BUILD['тюленьдом']=noSnow(g=>{const gr='#9AABBE',lt='#E8EEF4',dk='#26303C';const body=mesh(new THREE.SphereGeometry(3,26,18),gr,{roughness:.9},g,0,2.5,-.5);body.scale.set(1.12,.86,1.42);const belly=mesh(new THREE.SphereGeometry(2.45,24,16),lt,{roughness:.95},g,0,2.2,.95);belly.scale.set(.88,.8,.82);mesh(new THREE.SphereGeometry(1.6,24,18),gr,{},g,0,5.15,2.55);mesh(new THREE.SphereGeometry(.9,18,12),lt,{},g,0,5,3.75);for(const x of [-.6,.6]){mesh(new THREE.SphereGeometry(.2,12,10),dk,{},g,x,5.6,3.9);mesh(new THREE.SphereGeometry(.07,8,6),'#FFFFFF',{},g,x+.05,5.68,4.05);}mesh(new THREE.SphereGeometry(.22,12,10),dk,{},g,0,5,4.56).scale.set(1.2,.8,.8);for(const s of [-1,1])for(let i=0;i<3;i++){const w=mesh(box(.95,.03,.03),dk,{},g,s*1.25,4.86+i*.14,4.3);w.rotation.z=s*(i-1)*.18;w.rotation.y=s*.3;}for(const s of [-1,1]){const fl=mesh(new THREE.SphereGeometry(1.05,16,10),gr,{},g,s*3.1,.35,1.6);fl.scale.set(1,.25,.6);fl.rotation.z=-s*.3;}const tl=mesh(new THREE.ConeGeometry(.8,1.7,4),gr,{},g,0,.5,-4.1);tl.rotation.x=-Math.PI/2;tl.rotation.y=Math.PI/4;door(g,0,1.05,3.15,1.25,2.1,'#5D4037');win(g,-2.2,2.6,2.78);win(g,2.2,2.6,2.78);sign(g,'ДОМ-ТЮЛЕНЬ',0,8.2,0,6);return 8.2;});
  /* Дом на окраине (просьба Владимира): стоит у самого края города; при входе камера поднимается и показывает весь город сверху */
  BUILD['окраина']=noSnow(g=>{mesh(box(6.4,.5,5.4),'#9E9E9E',{},g,0,.25,0);mesh(box(6,4.6,5),'#F4E7CC',{},g,0,2.8,0);mesh(box(6.5,.35,5.5),'#3E5C76',{},g,0,5.28,0);mesh(box(3.7,2.5,.12),'#9ADCF0',{emissive:'#3E7FB0',emissiveIntensity:.35,roughness:.2,metalness:.1},g,.75,3,2.53);mesh(box(.16,2.7,.2),'#FFFFFF',{},g,-1.1,3,2.56);mesh(box(.16,2.7,.2),'#FFFFFF',{},g,2.6,3,2.56);door(g,-1.8,1.55,2.56,1.1,2.1,'#2E7D32');for(const [x,z] of [[-3.1,-2.6],[-3.1,-.87],[-3.1,.87],[-3.1,2.6],[3.1,-2.6],[3.1,-.87],[3.1,.87],[3.1,2.6],[-1.55,-2.6],[0,-2.6],[1.55,-2.6],[-1.55,2.6],[0,2.6],[1.55,2.6]])mesh(box(.09,.95,.09),'#FFFFFF',{},g,x,5.93,z);for(const [w,d,x,z] of [[6.3,.1,0,-2.6],[6.3,.1,0,2.6],[.1,5.3,-3.1,0],[.1,5.3,3.1,0]])mesh(box(w,.1,d),'#FFFFFF',{},g,x,6.42,z);mesh(cyl(.09,.11,1.15,10),'#455A64',{},g,1.9,6.03,-1.4);mesh(cyl(.16,.24,1.5,14),'#FFD54F',{metalness:.6,roughness:.3},g,1.9,6.55,-1.4).rotation.x=1.05;mesh(cyl(.05,.05,1.0,8),'#455A64',{},g,-2.2,5.95,-2.1);mesh(new THREE.SphereGeometry(.17,10,8),'#FFE082',{emissive:'#FFC107',emissiveIntensity:1.5},g,-2.2,6.55,-2.1);sign(g,'ДОМ НА ОКРАИНЕ',.75,4.67,2.56,3);return 6.6;});
  /* Школа для @mansur2016.095: отдельное здание (особняк не трогали), в карточке — роль директора школы */
  BUILD['школадир']=noSnow(g=>{mesh(box(8,4.4,5.4),'#F7E7BE',{},g,0,2.2,0);mesh(box(8.4,.3,5.8),'#8D6E63',{},g,0,4.4,0);const rf=roofPrism(8.4,5.4,1.7,'#3A57C4');rf.position.y=4.55;g.add(rf);door(g,0,1.0,2.72,1.3,1.9,'#5D4037');for(const x of [-2.9,-1.45,1.45,2.9])win(g,x,2.7,2.73);mesh(new THREE.CylinderGeometry(.06,.06,5.6,8),'#607D8B',{},g,3.6,7.35,0);mesh(box(1.5,1,.06),'#2E7D32',{},g,4.35,9.3,0);return 9.6;});
  /* Зимние аттракционы «Зимнего Доброго мира»: каток, колесо обозрения, снежная горка */
  BUILD['каток']=noSnow(g=>{mesh(new THREE.CylinderGeometry(10,10,.3,40),'#BFE7FF',{roughness:.15,metalness:.2,emissive:'#8FD4FF',emissiveIntensity:.25},g,0,.15,0);mesh(new THREE.TorusGeometry(10,.3,10,52),'#FFFFFF',{roughness:.6},g,0,.45,0).rotation.x=Math.PI/2;mesh(new THREE.TorusGeometry(3,.12,8,32),'#E53935',{},g,0,.33,0).rotation.x=Math.PI/2;mesh(new THREE.TorusGeometry(7,.08,8,40),'#90CAF9',{},g,0,.31,0).rotation.x=Math.PI/2;for(let i=0;i<8;i++){const a=(i+.5)/8*6.283,x=Math.cos(a)*11.3,z=Math.sin(a)*11.3;mesh(cyl(.12,.14,4.2,8),'#607D8B',{},g,x,2.1,z);mesh(new THREE.SphereGeometry(.32,10,8),'#FFF59D',{emissive:'#FFEB3B',emissiveIntensity:1.2},g,x,4.35,z);}for(const x of [-2.4,2.4])mesh(cyl(.08,.08,5,6),'#607D8B',{},g,x,2.5,11.6);sign(g,'КАТОК',0,5.2,11.6,4.6,'#1E88E5','#FFFFFF');return 5.6;});
  BUILD['колесо']=noSnow(g=>{mesh(box(10,.5,6.5),'#90A4AE',{},g,0,.25,0);for(const sx of [-1,1]){const leg=mesh(box(.45,10.4,.5),'#546E7A',{},g,sx*1.9,4.9,0);leg.rotation.z=sx*.361;}mesh(box(3.8,.3,.3),'#607D8B',{},g,0,3.6,1.25);mesh(box(3.8,.3,.3),'#607D8B',{},g,0,3.6,-1.25);mesh(cyl(.55,.55,3.4,16),'#37474F',{},g,0,9.4,0).rotation.x=Math.PI/2;const wh=new THREE.Group();wh.position.set(0,9.4,0);g.add(wh);mesh(new THREE.TorusGeometry(8,.22,10,44),'#FFD54F',{metalness:.4,roughness:.35},wh);for(const z of [-.55,.55])mesh(new THREE.TorusGeometry(8,.09,8,40),'#ECEFF1',{},wh,0,0,z);for(let k=0;k<4;k++){const sp=mesh(cyl(.07,.07,15.6,6),'#ECEFF1',{},wh);sp.rotation.z=k*Math.PI/4;}const CB=['#E53935','#1E88E5','#43A047','#FDD835','#8E24AA','#FB8C00'];for(let k=0;k<8;k++){const a=k*Math.PI/4+Math.PI/8,cb=new THREE.Group();cb.position.set(Math.cos(a)*8,Math.sin(a)*8,0);wh.add(cb);mesh(box(1.7,1.5,1.6),CB[k%6],{},cb);mesh(box(1.9,.25,1.8),'#FFFFFF',{},cb,0,.85,0);mesh(box(.9,.5,1.7),'#CFE8FF',{emissive:'#8FC9FF',emissiveIntensity:.35},cb,0,.1,0);}spinners.push([wh,'z',.22]);for(const x of [-2.7,2.7])mesh(cyl(.08,.08,5.4,6),'#546E7A',{},g,x,2.7,3.6);sign(g,'КОЛЕСО ОБОЗРЕНИЯ',0,5.6,3.6,6,'#FFD21F','#1d2340');return 18.6;});
  BUILD['горка']=noSnow(g=>{mesh(new THREE.ConeGeometry(6.5,7.5,16),'#F5F9FE',{roughness:1},g,-2.5,3.75,0);for(const z of [-1.7,1.7]){const r=mesh(box(13.5,.5,.45),'#9AD0FF',{roughness:.25,metalness:.1,emissive:'#7CC2FF',emissiveIntensity:.25},g,4,3.3,z);r.rotation.z=-.44;}for(const z of [-1.2,1.2]){const r=mesh(box(13.5,.16,1.7),'#E3F3FF',{roughness:.3},g,4,3.3,z);r.rotation.z=-.44;}mesh(box(1.8,.3,1.05),'#E53935',{},g,11.6,.55,1.3);mesh(box(1.8,.7,.15),'#C62828',{},g,11.6,.95,1.9);for(const [x,z] of [[-8,-4.5],[-8,4.5],[11.8,-4.6]]){mesh(cyl(.06,.06,3.2,6),'#607D8B',{},g,x,1.6,z);mesh(box(1.2,.8,.05),'#E53935',{},g,x+.65,2.75,z);}for(const x of [-2.6,2.6])mesh(cyl(.08,.08,6.8,6),'#607D8B',{},g,x,3.4,8);sign(g,'СНЕЖНАЯ ГОРКА',0,6.9,8,5.4,'#1E88E5','#FFFFFF');mesh(new THREE.SphereGeometry(1.1,16,12),'#FFFFFF',{roughness:1},g,7.8,.9,-4.6);mesh(new THREE.SphereGeometry(.82,16,12),'#FFFFFF',{roughness:1},g,7.8,2.2,-4.6);mesh(new THREE.SphereGeometry(.62,16,12),'#FFFFFF',{roughness:1},g,7.8,3.3,-4.6);mesh(new THREE.ConeGeometry(.2,.8,8),'#F4511E',{},g,7.8,3.85,-4.6);for(const x of [7.55,8.05])mesh(new THREE.SphereGeometry(.09,8,6),'#222',{},g,x,3.38,-4.05);mesh(new THREE.ConeGeometry(.13,.5,6),'#F4511E',{},g,7.8,3.3,-4.02).rotation.x=Math.PI/2;return 7.6;});
  function privateJet33(){const g=new THREE.Group();const body=mesh(cyl(.8,.8,8.6,32),'#F3F6F7',{metalness:.3,roughness:.3},g,0,0,0);body.rotation.x=Math.PI/2;const nose=mesh(new THREE.ConeGeometry(.8,2,32),'#E4EEF4',{},g,0,0,5.2);nose.rotation.x=Math.PI/2;const tail=mesh(new THREE.ConeGeometry(.8,1.7,32),'#ECF2F6',{},g,0,0,-5);tail.rotation.x=-Math.PI/2;for(let s of [-1,1]){const wing=mesh(box(5,.12,2.5),'#F5F8FA',{metalness:.3},g,s*2.5,-.2,-.3);wing.rotation.y=s*.28;mesh(box(2.4,.12,1.3),'#324F70',{},g,s*1.1,.15,-4);const engine=mesh(cyl(.5,.5,1.7,20),'#D8E3EC',{metalness:.5},g,s*1.1,.2,-3);engine.rotation.x=Math.PI/2;for(let z of [-1.8,-.5,.8,2.1])mesh(new THREE.SphereGeometry(.22,16,12),'#82BCD6',{metalness:.4,roughness:.2},g,s*.75,.25,z).scale.set(.3,1,1.5);}mesh(box(.15,1.9,1.6),'#324F70',{},g,0,1.1,-4.2);mesh(new THREE.SphereGeometry(.65,24,16),'#7CBAD7',{transparent:true,opacity:.75},g,0,.35,3.7).scale.set(1,.8,1.5);return g;}

  const planetAt = (g, y, col = '#7E57C2') => {  // «личная планета» над домом (@ali5603751): шар с кольцом, медленно вращается
    const p = new THREE.Group(); p.position.set(0, y, 0); g.add(p); spinners.push([p, 'y', .3]);
    mesh(new THREE.SphereGeometry(3.2, 24, 16), col, { flatShading: false, emissive: '#311B92', emissiveIntensity: .4 }, p);
    for (let i = 0; i < 6; i++) { const a = i * 1.1; mesh(new THREE.SphereGeometry(.9, 10, 8), '#B39DDB', { flatShading: false }, p, Math.cos(a) * 2.6, Math.sin(i) * 1.6, Math.sin(a) * 2.6).scale.set(1, .4, 1); }
    const rg = mesh(new THREE.TorusGeometry(5, .35, 8, 48), '#FFD54F', { emissive: '#FFB300', emissiveIntensity: .8 }, p); rg.rotation.x = 1.25; };
  Object.assign(BUILD, { 'арена': arena, 'лётное поле': airfield, 'НЛО': ufoHome, 'торговый центр': mall, 'кафе': cafeB, 'бургер': burger, 'мороженое': iceShop, 'салон': salon, 'заправка': gasStation, 'клуб': gameClub, 'музей': museum });

  // ---------- жители ----------
  const SKIN = ['#F1C9A5', '#E0AC83', '#C68B5E', '#8D5A3B', '#F5D6BA'], HAIR = ['#2B1B10', '#5A3A1E', '#111', '#A0522D', '#D9B26F', '#3B2F2F'];
  const OUTFIT = { 'мэр': ['#1E3A5F', '#1E3A5F'], 'помощник': ['#6B7280', '#374151'], 'врач': ['#F7F9FA', '#5DA9E9'], 'футболист': ['#2E7D32', '#FFFFFF'], 'кузнец': ['#6D4C41', '#37474F'], 'пилот': ['#1E3A5F', '#1E3A5F'], 'повар': ['#FAFAFA', '#424242'],
    'строитель': ['#EF6C00', '#455A64'], 'программист': ['#455A64', '#263238'], 'певец/певица': ['#8E24AA', '#311B92'], 'электрик': ['#F9A825', '#37474F'] };
  const rbox = box;  /* бруски тела; shortcut: рёбра прямые — скруглить, если будет нужно ближе к игровым аватарам */
  const FACE_M = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 104, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#1a1a1a';
    for (const x of [40, 88]) { c.beginPath(); c.ellipse(x, 42, 7, 10, 0, 0, 7); c.fill(); c.fillRect(x - 11, 22, 22, 4); }  // глаза-овалы и брови
    c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = '#1a1a1a'; c.beginPath(); c.arc(64, 64, 18, .25, Math.PI - .25); c.stroke(); }) });  // улыбка
  const PS = opts.models ? .6 : 1.25;
  function kfig(name) {  // добрик в выбранном виде («ВИД: девочка 2», agents/look.py): модель Kenney с анимацией ходьбы; нет модели — null
    const src = name && opts.clone && [...(opts.people || []), ...((opts.models && opts.models.looks) || [])].find(m => m.userData.name === name);
    const clip = src && src.userData.anims && src.userData.anims.find(c => c.name === 'walk'); if (!clip) return null;
    const g = opts.clone(src), mx = new THREE.AnimationMixer(g); mx.clipAction(clip).play(); g.scale.setScalar(1.75 / (src.userData.h || 1));
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); g.userData = { mx, dur: clip.duration, ph: rnd() * 6.28 }; return g; }  // рост фигурок на улице: с моделями Kenney — как настоящий человек (~1,75 м), без них — крупнее
  function person(prof) {
    const g = new THREE.Group(), skin = pick(SKIN), [top, legs] = OUTFIT[prof] || [pick(['#E57373', '#64B5F6', '#81C784', '#FFB74D', '#BA68C8', '#4DB6AC', '#F06292']), pick(['#37474F', '#3E2723', '#1A237E', '#4E342E'])];
    // игровой блочный стиль: голова-цилиндр с нарисованным лицом, тело и конечности — бруски, причёска из объёмных блоков (пол не задаём)
    const shoe = '#2B2B30', L1 = new THREE.Group(), L2 = new THREE.Group(); L1.position.set(-.24, .92, 0); L2.position.set(.24, .92, 0); g.add(L1, L2);  // ноги качаются от бедра
    for (const L of [L1, L2]) { mesh(rbox(.42, .78, .46), legs, {}, L, 0, -.39, 0).userData.part = 'legs'; mesh(rbox(.44, .16, .54), shoe, {}, L, 0, -.84, .04).userData.part = 'shoe'; }
    mesh(rbox(1.02, .98, .56), top, {}, g, 0, 1.42, 0).userData.part = 'top'; mesh(rbox(1.04, .12, .58), legs, {}, g, 0, .97, 0).userData.part = 'legs';  // туловище и пояс
    const A1 = new THREE.Group(), A2 = new THREE.Group(); A1.position.set(-.7, 1.84, 0); A2.position.set(.7, 1.84, 0); g.add(A1, A2);
    for (const A of [A1, A2]) { mesh(rbox(.34, .72, .36), top, {}, A, 0, -.34, 0).userData.part = 'top'; mesh(rbox(.3, .24, .32), skin, {}, A, 0, -.82, 0).userData.part = 'skin'; }
    const head = new THREE.Group(); head.position.y = 2.24; g.add(head);
    mesh(new THREE.CylinderGeometry(.4, .4, .66, 28), skin, { flatShading: false }, head).userData.part = 'skin';
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.62, .5), FACE_M); face.position.set(0, -.02, .405); head.add(face);
    const hc = pick(HAIR); mesh(rbox(.86, .2, .86), hc, {}, head, 0, .38, 0).userData.part = 'hair'; mesh(rbox(.84, .44, .22), hc, {}, head, 0, .18, -.33).userData.part = 'hair'; mesh(rbox(.2, .3, .7), hc, {}, head, -.36, .2, -.06).userData.part = 'hair'; mesh(rbox(.2, .3, .7), hc, {}, head, .36, .2, -.06).userData.part = 'hair';
    if (prof === 'мэр') { mesh(box(.18, .8, .06), '#D62839', {}, g, 0, 1.55, .33); mesh(new THREE.TorusGeometry(.32, .05, 6, 14), '#FFD21F', {}, g, 0, 1.95, .28).rotation.x = Math.PI / 2.4; mesh(new THREE.CylinderGeometry(.5, .46, .22, 14), '#212121', {}, head, 0, .5, 0); }
    if (prof === 'врач') { mesh(box(.3, .08, .05), '#E53935', {}, g, .18, 1.65, .33); mesh(box(.08, .3, .05), '#E53935', {}, g, .18, 1.65, .33); }
    if (prof === 'футболист') mesh(new THREE.IcosahedronGeometry(.28, 1), '#FFFFFF', {}, g, .55, .28, .55);
    if (prof === 'кузнец') { mesh(box(.12, .9, .12), '#6D4C41', {}, A2, 0, -.9, .3).rotation.x = 1.2; mesh(box(.45, .28, .28), '#455A64', { metalness: .7 }, A2, 0, -1.0, .75); }
    if (prof === 'пилот') { mesh(new THREE.CylinderGeometry(.5, .46, .22, 14), '#1E3A5F', {}, head, 0, .5, 0); mesh(box(.6, .05, .35), '#111', {}, head, 0, .42, .42); }
    if (prof === 'повар') mesh(new THREE.CylinderGeometry(.34, .3, .6, 12), '#FFFFFF', {}, head, 0, .75, 0);
    if (prof === 'строитель' || prof === 'электрик') mesh(new THREE.SphereGeometry(.5, 12, 8, 0, 6.3, 0, 1.5), '#FDD835', {}, head, 0, .3, 0);
    g.traverse(o => { o.castShadow = false; }); g.scale.setScalar(1.25); g.userData = { A1, A2, head, L1, L2, ph: rnd() * 6.28 }; return g;
  }
  function dog() { const g = new THREE.Group(), o = '#C98B4B', d = '#7A4A22';  // собачка на крыше по просьбе добрика
    mesh(box(.9, .5, .45), o, {}, g, 0, .45, 0); mesh(box(.42, .4, .4), o, {}, g, .6, .8, 0); mesh(box(.22, .16, .24), d, {}, g, .88, .72, 0);
    mesh(box(.1, .28, .12), d, {}, g, .5, .98, .22); mesh(box(.1, .28, .12), d, {}, g, .5, .98, -.22);
    for (const [x, z] of [[-.3, -.15], [-.3, .15], [.3, -.15], [.3, .15]]) mesh(box(.14, .35, .14), o, {}, g, x, .18, z);
    const t = mesh(box(.1, .1, .5), o, {}, g, -.55, .8, 0); t.rotation.y = 1.57; t.rotation.z = .7; g.scale.setScalar(1.6); return g; }
  function cat() { const g = new THREE.Group(), o = '#F08A24';
    mesh(box(.9, .5, .45), o, {}, g, 0, .45, 0); mesh(new THREE.SphereGeometry(.3, 10, 8), o, {}, g, .55, .75, 0);
    mesh(new THREE.ConeGeometry(.1, .2, 4), o, {}, g, .55, 1.05, .14); mesh(new THREE.ConeGeometry(.1, .2, 4), o, {}, g, .55, 1.05, -.14);
    for (const [x, z] of [[-.3, -.15], [-.3, .15], [.3, -.15], [.3, .15]]) mesh(box(.14, .35, .14), o, {}, g, x, .18, z);
    const t = mesh(box(.1, .1, .6), o, {}, g, -.55, .75, 0); t.rotation.y = 1.57; t.rotation.z = .9; g.scale.setScalar(1.3); return g; }

  { const n = 36, Rm = R + 120, rk = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), mat('#9DB1CF'), n), sn = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), mat('#FFFFFF'), n), o3 = new THREE.Object3D(), r0 = seeded(4242);  // горы вдали: гряда как вид на Алатау, 2 вызова отрисовки, дымка от тумана
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (r0() - .5) * .1, d = Rm + r0() * 90, H = 70 + r0() * 90, Rb = H * (.7 + r0() * .4);
      o3.position.set(Math.cos(a) * d, -25 + H / 2, Math.sin(a) * d); o3.rotation.set(0, r0() * 3, 0); o3.scale.set(Rb, H, Rb); o3.updateMatrix(); rk.setMatrixAt(i, o3.matrix);
      o3.position.y = -25 + H * .74; o3.scale.set(Rb * .4, H * .52, Rb * .4); o3.updateMatrix(); sn.setMatrixAt(i, o3.matrix); }
    rk.frustumCulled = sn.frustumCulled = false; scene.add(rk, sn); }
  // серия 15 (идея Владимира): от вокзала эстакада на запад, в горе тоннель в «Добрую деревню»; поезд уходит в тоннель и возвращается
  let train = null;
  { const st = (data.landmarks || []).find(l => l.kind === 'вокзал');
    if (st) { const z0 = st.z, x0 = st.x - 4, Y = 7.5, mx = -(R + 78), px = mx + 47 * (1 - (Y + 25) / 125) + 1.5, L = x0 - px, rail = new THREE.Group(); rail.position.set(0, 0, z0); world.add(rail);
      mesh(box(L, .6, 4), '#9E9E9E', {}, rail, (x0 + px) / 2, Y - .3, 0); for (const zz of [-.75, .75]) mesh(box(L, .15, .12), '#5D4037', {}, rail, (x0 + px) / 2, Y + .07, zz);
      for (const zz of [-1.95, 1.95]) mesh(box(L, .7, .15), '#BDBDBD', {}, rail, (x0 + px) / 2, Y + .35, zz);
      for (let x = x0 - 4; x > -R + 4; x -= 16) if (!RES.some(r => Math.hypot(r.x - x, r.z - z0) < 6.5)) mesh(box(1.4, Y - .6, 1.4), '#B0BEC5', {}, rail, x, (Y - .6) / 2, 0);  // опоры только между домами
      mesh(box(3, Y, 3), '#B0BEC5', {}, rail, x0 + 1, Y / 2, 0);
      const mt = mesh(new THREE.ConeGeometry(47, 125, 7), '#8FA3BF', {}, world, mx, -25 + 62.5, z0); mt.rotation.y = .3; mesh(new THREE.ConeGeometry(17, 40, 7), '#FFFFFF', {}, world, mx, -25 + 106, z0).rotation.y = .3;
      const arch = new THREE.Group(); arch.position.set(px, Y, z0); arch.rotation.y = Math.PI / 2; world.add(arch);
      mesh(new THREE.CylinderGeometry(3.2, 3.2, 3, 20, 1, false, -Math.PI / 2, Math.PI), '#111316', {}, arch, 0, 0, -.2).rotation.x = Math.PI / 2; mesh(box(6.4, 3.2, 3), '#111316', {}, arch, 0, -1.6, -.2);
      const stone = mat('#7B6F63'); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; mesh(box(1.3, 1, 1.4), stone, {}, arch, Math.cos(a) * 3.8, Math.sin(a) * 3.8, 1).rotation.z = a; }
      for (const xx of [-3.8, 3.8]) mesh(box(1.3, 3.4, 1.4), stone, {}, arch, xx, -1.7, 1);
      mesh(box(7, 1.3, .3), '#FFD21F', {}, arch, 0, 5.4, 1.3); { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#FFD21F'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#1d2340'; x.font = '900 52px Arial'; x.textAlign = 'center'; x.fillText('ДОБРАЯ ДЕРЕВНЯ →', 256, 66); const tx = new THREE.CanvasTexture(x.canvas); tx.colorSpace = THREE.SRGBColorSpace; const pl = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 1.25), new THREE.MeshBasicMaterial({ map: tx })); pl.position.set(0, 5.4, 1.46); arch.add(pl); }
      const tr = new THREE.Group(); [['#C62828', 0], ['#1565C0', -5.4], ['#2E7D32', -10.8]].forEach(([c, x], i) => { mesh(box(5, 2.2, 2.4), c, {}, tr, x, 1.5, 0); mesh(box(5.1, .5, 2.5), '#ECEFF1', {}, tr, x, 2.75, 0);
        for (let k = -1; k <= 1; k++) mesh(box(.9, .7, 2.45), '#BBDEFB', {}, tr, x + k * 1.4, 1.9, 0); for (const xx of [-1.6, 1.6]) for (const zz of [-1, 1]) mesh(new THREE.CylinderGeometry(.35, .35, .2, 10), '#212121', {}, tr, x + xx, .35, zz).rotation.x = Math.PI / 2;
        if (!i) { mesh(box(1.2, 1.2, 1.2), '#212121', {}, tr, 2.8, 1.2, 0); mesh(new THREE.CylinderGeometry(.3, .4, 1, 8), '#212121', {}, tr, 1.6, 3.3, 0); } });
      { const hx = mx + 36, hz = 46, hill = mesh(new THREE.CylinderGeometry(9, 26, 50, 9), '#8FA3BF', {}, rail, hx, 0, hz); hill.position.y = 0;  // обсерватория на холме у тоннеля
        const ob = new THREE.Group(); ob.position.set(hx, 25, hz); rail.add(ob); mesh(new THREE.CylinderGeometry(4.2, 4.6, 3.4, 18), '#ECEFF1', {}, ob, 0, 1.7, 0); mesh(new THREE.SphereGeometry(4.2, 18, 10, 0, 6.3, 0, Math.PI / 2), '#CFD8DC', { metalness: .5, roughness: .3 }, ob, 0, 3.4, 0);
        mesh(box(1.4, 3.6, .2), '#1d2340', {}, ob, 0, 5, 4); const tel = mesh(new THREE.CylinderGeometry(.5, .7, 5.5, 12), '#37474F', {}, ob, 0, 7.2, 2.4); tel.rotation.x = .7;
        mesh(new THREE.SphereGeometry(.6, 10, 8), '#FFF59D', { emissive: '#FFEB3B', emissiveIntensity: 1.4 }, ob, 0, 9.3, 4.4); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; mesh(box(.3, .3, .3), '#FFD21F', { emissive: '#FFB300', emissiveIntensity: 1 }, ob, Math.cos(a) * 4.5, .2, Math.sin(a) * 4.5); }
        sign(ob, 'ОБСЕРВАТОРИЯ', 0, 2.2, 4.7, 5, '#1d2340', '#FFD21F'); }
      tr.rotation.y = Math.PI; tr.position.set(x0, Y, 0); rail.add(tr); train = { tr, x0: x0 - 3, x1: px - 14, mt, Y }; } }
  const trainTick = t => { if (!train) return; const P = 26, k = (t % P) / P, run = k < .4 ? k / .4 : k < .5 ? 1 : k < .9 ? 1 - (k - .5) / .4 : 0, e = run * run * (3 - 2 * run);  // туда — пауза в деревне — обратно — стоянка у вокзала
    train.tr.position.x = train.x0 + (train.x1 - train.x0) * e; train.tr.rotation.y = k < .45 || k >= .9 ? Math.PI : 0; };
  const drops = [];
  const out = [], occupied = [], blds = [];
  for (const r of RES) {
    rnd = seeded(1000 + r.id * 7919);  // внешний вид дома и жителя зависит только от id
    const g = new THREE.Group(); g.position.set(r.x, 0, r.z); g.rotation.y = r.rot ?? Math.atan2(-r.x, -(r.z - 2)); g.userData.rid = r.id;  // rot: дом лицом к своей улице
    const guest = r.details && r.details.guest_of; const h = (r.details && r.details.zebra) ? cafeB(g, '#F5F5F0', '#FFFFFF') : (BUILD[r.kind] || BUILD['дом'])(g, r); world.add(g); blds.push(g); occupied.push([r.x, r.z, 5.5]);  // гость общего дома: ник выше ника хозяина
    if (r.details && r.details.winner) {  // победитель «Золотого ключика»: светящаяся открытая дверь и золотой ключ над крышей
      const dr = g.userData.door; if (dr) dr.material = new THREE.MeshStandardMaterial({ color: '#FFE08A', emissive: '#FFC928', emissiveIntensity: 1.4 });
      const gold = new THREE.MeshStandardMaterial({ color: '#FFC928', metalness: .6, roughness: .3, emissive: '#B8860B', emissiveIntensity: .9 }), key = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .15, 10, 24), gold); ring.position.y = 1.4; const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 2.4, 10), gold); shaft.position.y = -.1;
      const t1 = new THREE.Mesh(box(.7, .22, .2), gold); t1.position.set(.4, -1.1, 0); const t2 = new THREE.Mesh(box(.5, .22, .2), gold); t2.position.set(.3, -.65, 0);
      key.add(ring, shaft, t1, t2, new THREE.PointLight('#FFD36B', 8, 16)); key.position.y = h + 3; g.add(key); g.userData.key = key; }
    if (r.details && r.details.roof_dog) { const dg = dog(); dg.position.set(0, h, 0); g.add(dg); }
    { const dt = r.details || {};  // бизнес-здания по заказу: вывеска, флаг на крыше, зебра-тент
      if (dt.zebra) { for (let i = 0; i < 8; i++) { const st = mesh(box(.6, .22, 1.62), i % 2 ? '#111111' : '#FFFFFF', {}, g, -2.1 + i * .6, 2.22, 2.3); st.rotation.x = .25; } }
      if (dt.title) { const geo = dt.city && dt.country, T_ = geo ? dt.city + ' · ' + dt.country : dt.title, S_ = geo ? '' : (dt.sub || ''), FN = dt.country && FLAG_DRAW[dt.country],  // на бизнес-здании пишем только город, страну и флаг
          sg = new THREE.Mesh(box(4.6, 1.4, .15), new THREE.MeshStandardMaterial({ map: canvasTex(512, 160, (c, w, hh) => { c.fillStyle = '#FFD21F'; c.fillRect(0, 0, w, hh); c.fillStyle = '#1d2340'; c.textAlign = 'center'; const x0 = FN && geo ? 330 : 256;
          if (FN && geo) { c.save(); c.translate(20, 30); FN(c, 130, 100); c.restore(); }
          c.font = '900 ' + Math.min(60, Math.floor((geo ? 340 : 470) / (T_.length * .8))) + 'px "Arial Black",Arial'; c.fillText(T_, x0, S_ ? 80 : 100, geo ? 340 : 480); if (S_) { c.font = '700 ' + Math.min(34, Math.floor(480 / (S_.length * .55))) + 'px Arial'; c.fillText(S_, w / 2, 132, 490); } }) }));
        sg.position.set(-1.3, h + 1.5, 0); sg.castShadow = true; g.add(sg); mesh(box(.15, h + 1, .15), '#5D4037', {}, g, -1.3, (h + 1) / 2, 0); }
      if (dt.roof_flag && dt.flag) flagAt(g, dt.flag, 1.7, -.8, 4.2, h - .1);
      if (!dt.roof_flag && r.country && FLAG_DRAW[r.country]) { if (h > 20) flagAt(g, r.country, 5.4, 4, 4.6, 0); else flagAt(g, r.country, 1.2, -.5, 3.4, h - .1); }  // флаг страны каждому, кто назвал страну
      if (dt.blimp) blimpAt(g, h + 9);
      if (dt.private_jet33) { const jet=privateJet33();jet.position.set(0,h+6,0);g.add(jet);spinners.push([jet,t=>{jet.position.y=h+6+Math.sin(t)*.35;jet.rotation.z=Math.sin(t*.7)*.05;},0]); }
      if (dt.planet) planetAt(g, h + 16, dt.planet === 'уран' ? '#4DD0E1' : undefined);
      if (dt.plate) for (const ry of [0, Math.PI]) sign(g, dt.plate, 0, h + 2.2, 0, 3.6, '#FFD21F', '#1d2340', ry).translateZ(.05);  // табличка над крышей по желанию (серия «Что если…»)
      if (dt.cat) { const ct = new THREE.Group(); ct.scale.setScalar(.55); ct.position.set(-6, 0, -1); g.add(ct); catHouse(ct); }  // котик рядом с домом (@abievvv_01)
      if (dt.biz) { g.userData.drop = { t0: .7 + drops.length * .45, u: 0 }; drops.push(g); g.position.y = 60; } }  // здание бизнеса спускается сверху, как острова
    const dir = new THREE.Vector3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)), fr = FRONT[r.kind] || 3.4;
    const sd = (r.details && (r.details.extras || []).includes('машина')) ? -1.4 : 1.4, p = kfig((data.looks || {})[r.nick]) || person(r.prof); if (!p.userData.mx) p.scale.setScalar(PS); p.position.set(r.x + dir.x * fr + dir.z * sd, 0, r.z + dir.z * fr - dir.x * sd);  // у кого гараж — житель стоит с другой стороны от подъезда
    p.rotation.y = g.rotation.y; p.userData.rid = r.id; world.add(p);
    const dz = g.userData.doorZ ?? 1.5;
    p.userData.base = p.position.clone();
    out.push({ r, g, p, dir, top: new THREE.Vector3(r.x, h + .6, r.z), door: g.userData.door, front: new THREE.Vector3(r.x + dir.x * dz, 1.2, r.z + dir.z * dz) });
  }
  const hall = out.find(o => o.r.kind === 'мэрия'); let mayorFig = null;
  if (hall && data.mayor) { rnd = seeded(555); mayorFig = person('мэр'); mayorFig.scale.setScalar(PS); const side = new THREE.Vector3(hall.dir.z, 0, -hall.dir.x);
    mayorFig.position.copy(hall.p.position).addScaledVector(side, -3.2).addScaledVector(hall.dir, .4); mayorFig.rotation.y = hall.g.rotation.y; world.add(mayorFig); hall.mayor = mayorFig; }
  rnd = seeded(77);
  const lmTops = [];
  // ---------- ориентиры: школа и больница (по одной, с табличкой «ищем…») ----------
  for (const L of (data.landmarks || [])) {
    const g = new THREE.Group(); const gx = L.x + (L.kind === 'ферма' ? 13 : L.kind === 'парковка' ? 5 : 0); g.position.set(gx, 0, L.z); g.rotation.y = L.kind === 'парковка' ? 0 : (L.rot ?? Math.atan2(-gx, -(L.z - 2))); world.add(g);  // ферма: сарай сбоку от пастбища, чтобы не стоял на озере
    const top = (BUILD[L.kind] || BUILD['дом'])(g);
    if (L.flag) flagAt(g, L.flag, L.fx ?? 4.6, L.fz ?? 2.6, L.fh ?? 4.6);  // флаг страны подписчика у его здания
    if (L.roof_light) { const m = mesh(new THREE.SphereGeometry(.45, 14, 10), L.roof_light, { emissive: L.roof_light, emissiveIntensity: 2.2 }, g, 0, top + .5, 0); const pl = new THREE.PointLight(L.roof_light, 6, 14); pl.position.set(0, top + .6, 0); g.add(pl); }  // свет на крыше по просьбе владельца здания
    if (L.owner) lmTops.push({ owner: L.owner, kind: L.kind, g, v: new THREE.Vector3(gx, top + 2.6, L.z) });  // ник владельца над зданием
    const sign = new THREE.Mesh(box(4.6, 1.5, .15), new THREE.MeshStandardMaterial({ map: canvasTex(512, 170, (c, w, h) => { c.fillStyle = '#FFD21F'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d2340'; c.textAlign = 'center'; c.font = '900 ' + Math.min(56, Math.floor(470 / (L.title.length * .86))) + 'px "Arial Black",Arial'; c.fillText(L.title, w / 2, 76, 490); c.font = '700 ' + Math.min(40, Math.floor(480 / ((L.sub || '').length * .56 + 1))) + 'px Arial'; c.fillText(L.sub, w / 2, 140, 490); }) }));
    if (!L.nosign) { const bs = L.big ? 1.3 : 1; sign.scale.set(bs, bs, 1); const sy = top + 1.6 * bs + (L.kind === 'отель' ? 6 : 0); sign.position.set(0, sy, L.kind === 'отель' ? -3 : 0); sign.castShadow = true; g.add(sign); mesh(box(.15, sy - 1.6 * bs + 1, .15), '#5D4037', {}, g, 0, (sy - 1.6 * bs + 1) / 2, L.kind === 'отель' ? -3 : 0); }  // у отеля табличка выше крыши: бассейн на крыше виден; у аттракционов своя вывеска (nosign)
    occupied.push([L.x + (L.kind === 'парковка' ? 5 : 0), L.z, L.kind === 'аквариум' || L.kind === 'каток' || L.kind === 'горка' ? 16 : L.kind === 'колесо' ? 13 : L.kind === 'отель' || L.kind === 'парковка' ? 17 : 7]);  // отель занимает весь квартал: без деревьев на бассейнах
    blds.push(g);
  }
  // точные контуры зданий (по всем деталям, без табличек-ников): по ним убираем деревья, фонари и клумбы из зданий и разводим здания, если задели друг друга
  const foot = g => { g.updateMatrixWorld(true); const b = new THREE.Box3(); g.traverse(c => { if (c.isMesh && !c.isInstancedMesh && !(c.material && c.material.map && c.material.map.isCanvasTexture && c.geometry.type === 'PlaneGeometry')) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); b.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld)); } }); return b; };
  let rects = blds.map(g => [g, foot(g)]).filter(([, b]) => !b.isEmpty());
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {  // задели друг друга — меньшее здание чуть уменьшаем к своему центру
    const [ga, a] = rects[i], [gb, b] = rects[j], ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x), oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
    if (ox <= 0 || oz <= 0) continue; const k = (a.max.x - a.min.x) * (a.max.z - a.min.z) < (b.max.x - b.min.x) * (b.max.z - b.min.z) ? i : j, [g, bb] = rects[k];
    const sz = Math.min(bb.max.x - bb.min.x, bb.max.z - bb.min.z), f = Math.max(.7, 1 - 2 * (Math.min(ox, oz) + .5) / sz); g.scale.multiplyScalar(f); rects[k] = [g, foot(g)]; }
  const RECT = rects.map(([, b]) => [b.min.x, b.min.z, b.max.x, b.max.z]), inRect = (x, z, m) => RECT.some(r => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m);
  const W_animals = [];
  // пастбище: животные вокруг фермы (бродят)
  for (const L of (data.landmarks || [])) { if (L.kind !== 'ферма') continue;
    const pen = new THREE.Group(); pen.position.set(L.x, 0, L.z); world.add(pen);
    mesh(new THREE.CylinderGeometry(9, 9, .2, 24), '#9CCC65', {}, pen, 0, .1, 0);
    mesh(new THREE.CylinderGeometry(4.2, 4.6, .12, 28), '#4FC3F7', { emissive: '#1d6e9c', emissiveIntensity: .2 }, pen, 0, .26, 0);  // озеро на пастбище
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; mesh(box(.15, 1, .15), '#8D6E63', {}, pen, Math.cos(a) * 9, .5, Math.sin(a) * 9); }
    const kinds = (L.animals || ['овца', 'овца', 'лошадь', 'коза', 'коза', 'свинья']);
    kinds.forEach((k, i) => { const an = animal(k); const a = i / kinds.length * 6.283, rr = 5.8 + (i % 3) * 1.1; an.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); an.rotation.y = a + Math.PI / 2; an.userData.base = { a, rr, k }; pen.add(an); });
    W_animals.push(pen);
  }
  // дворовые собаки и кошки: по паре на район, бродят у домов (не на ферме и не на площади)
  for (const [, [cx, cz]] of Object.entries(centers)) { if (Math.hypot(cx, cz) < 22) continue;
    const pen = new THREE.Group(); pen.position.set(cx + (rnd() - .5) * 6, 0, cz + (rnd() - .5) * 6); world.add(pen);
    [['собака', 2.2], ['кошка', 1.6]].forEach(([k, rr], i) => { const an = animal(k); const a = rnd() * 6.283;
      an.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); an.rotation.y = a + Math.PI / 2; an.userData.base = { a, rr, k: k + i }; pen.add(an); });
    W_animals.push(pen); }
  // река: от озера на пастбище к краю острова (лента, шире к морю)
  { const farm = (data.landmarks || []).find(L => L.kind === 'ферма' || L.kind === 'парковка'), offRoad = v => Math.abs(v - 36 * Math.round(v / 36)), s0 = !farm || farm.kind !== 'парковка' ? 0 : 20;  // у парковки исток — пруд за кварталом
    if (farm) { const d0 = Math.hypot(farm.x, farm.z), ux = farm.x / d0, uz = farm.z / d0, nx = -uz, nz = ux, S = Math.max(20, R - 4 - d0), N = 60;
      const underRoad = (px, pz) => ((data.grid && data.grid.segs) || []).some(([x1, z1, x2, z2]) => x1 === x2 ? Math.abs(px - x1) < 6.4 && pz > Math.min(z1, z2) - 6.4 && pz < Math.max(z1, z2) + 6.4 : Math.abs(pz - z1) < 6.4 && px > Math.min(x1, x2) - 6.4 && px < Math.max(x1, x2) + 6.4);  // улица с тротуарами: вода под ней скрыта
      const cl = [], ribbon = (extra, y, m) => { const pos = [], idx = [];
        cl.forEach(([cx, cz, w], k) => { pos.push(cx + nx * (w + extra), y, cz + nz * (w + extra), cx - nx * (w + extra), y, cz - nz * (w + extra));
          if (k < N && !underRoad((cx + cl[k + 1][0]) / 2, (cz + cl[k + 1][1]) / 2)) { const b = k * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } });
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        const r = new THREE.Mesh(geo, m); r.receiveShadow = true; world.add(r); };
      for (let k = 0; k <= N; k++) { const t = k / N, s = s0 + t * Math.max(20, S - s0), o = Math.sin(t * 9) * 4 * t + Math.sin(t * 3) * 2;
        cl.push([farm.x + ux * s + nx * o, farm.z + uz * s + nz * o, (3.2 + 2 * t) / 2]); }
      ribbon(1.1, .24, new THREE.MeshStandardMaterial({ color: '#CDBB8E', roughness: 1, side: THREE.DoubleSide }));  // песчаный берег
      ribbon(.45, .26, new THREE.MeshStandardMaterial({ color: '#8C9A6B', roughness: 1, side: THREE.DoubleSide }));  // кромка с травой
      ribbon(0, .28, new THREE.MeshStandardMaterial({ color: '#4FC3F7', emissive: '#1d6e9c', emissiveIntensity: .25, transparent: true, opacity: .92, side: THREE.DoubleSide }));

    } }

  // площадь, дороги, проектор
  // ---------- центральная площадь: мощение, памятник Добряку, фонтан, клумбы, скамейки ----------
  const GR = data.grid;
  mesh(new THREE.CylinderGeometry(19.7, 19.7, .2, 48), '#B9A98A', {}, world, 0, .1, 2);  // бордюр
  { const pt = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#E9DEC8'; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2);
      for (let r = 252; r > 0; r -= 28) { c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.fillStyle = data.winter ? ((r / 28 | 0) % 2 ? '#F4F7FA' : '#E6ECF2') : ((r / 28 | 0) % 2 ? '#EADFCB' : '#D9C9AA'); c.fill(); }  // зимой площадь под снегом
      c.strokeStyle = 'rgba(140,120,90,.45)'; c.lineWidth = 2; for (let a = 0; a < 24; a++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a * .2618) * 256, Math.sin(a * .2618) * 256); c.stroke(); } });
    const pl = new THREE.Mesh(new THREE.CircleGeometry(19, 48), new THREE.MeshStandardMaterial({ map: pt, roughness: .9 })); pl.rotation.x = -Math.PI / 2; pl.position.set(0, .21, 2); pl.receiveShadow = true; world.add(pl); }
  const fountain = (x, z, s) => { const f = new THREE.Group(); f.position.set(x, 0, z); f.scale.setScalar(s); world.add(f); const wt = { emissive: '#1d6e9c', emissiveIntensity: .3 };
    mesh(new THREE.CylinderGeometry(3, 3.2, .6, 24), '#D8D0BE', {}, f, 0, .5, 0); mesh(new THREE.CylinderGeometry(2.7, 2.7, .1, 24), '#4FC3F7', wt, f, 0, .78, 0);
    mesh(new THREE.CylinderGeometry(.3, .4, 1.6, 10), '#D8D0BE', {}, f, 0, 1.4, 0); mesh(new THREE.CylinderGeometry(1.2, .5, .3, 16), '#D8D0BE', {}, f, 0, 2.2, 0);
    mesh(new THREE.CylinderGeometry(1.05, 1.05, .08, 16), '#4FC3F7', wt, f, 0, 2.36, 0); mesh(new THREE.ConeGeometry(.35, 1.1, 8), '#B3E5FC', { transparent: true, opacity: .8 }, f, 0, 2.9, 0); };
  const bench = (x, z, ry) => { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; world.add(b);
    mesh(box(1.8, .12, .5), '#8D6E63', {}, b, 0, .55, 0); mesh(box(1.8, .5, .1), '#8D6E63', {}, b, 0, .85, -.22); mesh(box(.1, .5, .4), '#455A64', {}, b, -.8, .28, 0); mesh(box(.1, .5, .4), '#455A64', {}, b, .8, .28, 0); };
  const bed = (x, z, r = 1.6) => { mesh(new THREE.CylinderGeometry(r, r + .15, .35, 14), '#8D6E63', {}, world, x, .4, z); mesh(new THREE.CylinderGeometry(r - .15, r - .15, .1, 14), '#5DA545', {}, world, x, .6, z);
    for (let i = 0; i < 7; i++) mesh(new THREE.IcosahedronGeometry(.28, 0), ['#F48FB1', '#FFD54F', '#E57373', '#FFFFFF'][i % 4], {}, world, x + Math.cos(i * .9) * r * .6, .78, z + Math.sin(i * .9) * r * .6); };
  { const mon = new THREE.Group(); mon.position.set(0, 0, 2); world.add(mon); const gold = mat('#D9A520', { metalness: .7, roughness: .35, flatShading: false });  // памятник Добряку
    mesh(new THREE.CylinderGeometry(3.2, 3.6, .5, 24), '#CFC6B4', {}, mon, 0, .45, 0); mesh(box(2.6, 1.6, 2.6), '#E6DFCF', {}, mon, 0, 1.5, 0);
    const tab = new THREE.Mesh(box(2.2, .7, .08), new THREE.MeshStandardMaterial({ map: canvasTex(256, 80, (c, w, h) => { c.fillStyle = '#3b3320'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFD21F'; c.textAlign = 'center'; c.font = '900 46px "Arial Black",Arial'; c.fillText('ДОБРЯК', w / 2, 56); }) })); tab.position.set(0, 1.5, 1.35); mon.add(tab);
    mesh(new THREE.CylinderGeometry(.55, .75, 1.6, 12), gold, {}, mon, 0, 3.1, 0); mesh(new THREE.SphereGeometry(.7, 16, 12), gold, {}, mon, 0, 4.5, 0); mesh(new THREE.ConeGeometry(1.1, 1.8, 12, 1, true), gold, {}, mon, 0, 3, -.25);
    mesh(new THREE.CylinderGeometry(.14, .14, 1.5, 8), gold, {}, mon, .75, 4.3, 0).rotation.z = -.6;
    mesh(new THREE.SphereGeometry(.28, 10, 8), gold, {}, mon, 1.08, 5.3, 0); mesh(new THREE.SphereGeometry(.28, 10, 8), gold, {}, mon, 1.48, 5.3, 0); mesh(new THREE.ConeGeometry(.5, .6, 4), gold, {}, mon, 1.28, 4.95, 0).rotation.x = Math.PI;  // сердце в руке
    fountain(0, 13, 1);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26, x = Math.sin(a) * 16.5, z = 2 + Math.cos(a) * 16.5;
      if (Math.hypot(x + 2, z + 12) < 12 || Math.hypot(x - 14, z + 6) < 9) continue;  // здесь стол народов и сцена
      i % 2 ? bench(x, z, a + Math.PI) : bed(x, z); }
    for (const [x, z] of [[-5, 2], [5, 2], [0, 7.2], [0, -3.2]]) bed(x, z, 1.1); }
  /* 🎄 Ёлка добра на площади (Новый год, идеи Владимира: новогодний апдейт + «кирпичи добра»): каждое доброе дело — золотой огонёк с ником, 100 дел — звезда горит в полную силу */
  let nyTick = null, NY = null;
  if (data.newyear) { const ny = data.newyear, TX = -10, TZ = 7, H = 17, tree = new THREE.Group(); tree.position.set(TX, 0, TZ); world.add(tree); occupied.push([TX, TZ, 6]);
    const sr = seeded(2026), rAt = y => 4.7 * (1 - (y - 1.2) / (H - 1.2));  // радиус кроны на высоте y
    mesh(new THREE.CylinderGeometry(.5, .65, 1.6, 10), '#6D4C41', {}, tree, 0, .8, 0);
    mesh(new THREE.CylinderGeometry(1.6, 1.9, .7, 16), '#C62828', {}, tree, 0, .55, 0);  // кадка
    const green = mat('#1C5A33', { flatShading: true }), green2 = mat('#246B3E', { flatShading: true });
    for (let k = 0; k < 7; k++) { const y0 = 1.2 + k * 2.05, r = rAt(y0) + .5, c = mesh(new THREE.ConeGeometry(r, 3.4, 18, 1), k % 2 ? green2 : green, {}, tree, 0, y0 + 1.7, 0); c.rotation.y = k * .45; }
    const snowM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.32, 1), mat('#FFFFFF', { emissive: '#DDE8F2', emissiveIntensity: .55 }), 90), d = new THREE.Object3D();
    for (let i = 0; i < 90; i++) { const k = i % 7, y = 1.2 + k * 2.05 + .25, a = sr() * 6.283, r = rAt(y) + .35; d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); d.scale.set(1.4, .55, 1.4); d.updateMatrix(); snowM.setMatrixAt(i, d.matrix); }
    tree.add(snowM);
    const onCone = (f, a, out = .25) => { const y = 1.6 + f * (H - 3.4), r = rAt(y) * .92 + out; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    // игрушки-шары: красные, золотые, синие, серебряные (металл)
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.36, 14, 10), new THREE.MeshStandardMaterial({ metalness: .75, roughness: .2 }), 70), BC = ['#E53935', '#FFC107', '#1E88E5', '#ECEFF1', '#AB47BC'].map(c => new THREE.Color(c));
    for (let i = 0; i < 70; i++) { d.position.set(...onCone(sr() * .95, sr() * 6.283, .3)); d.scale.setScalar(.8 + sr() * .6); d.updateMatrix(); balls.setMatrixAt(i, d.matrix); balls.setColorAt(i, BC[i % BC.length]); }
    tree.add(balls);
    // гирлянда: спираль мигающих лампочек (MeshBasic — светятся без освещения)
    const GN = 360, gar = new THREE.InstancedMesh(new THREE.SphereGeometry(.15, 8, 6), new THREE.MeshBasicMaterial(), GN), GC = ['#FF5252', '#FFD740', '#69F0AE', '#40C4FF', '#FF80AB', '#FFFFFF'].map(c => new THREE.Color(c));
    for (let i = 0; i < GN; i++) { const f = i / GN; d.position.set(...onCone(f, f * 6.283 * 9, .32)); d.scale.setScalar(1); d.updateMatrix(); gar.setMatrixAt(i, d.matrix); gar.setColorAt(i, GC[i % GC.length]); }
    tree.add(gar);
    // огоньки добра: золотой шар + ник (по одному на добрика, по порядку первых дел)
    const lights = (ny.lights || []).slice(0, 80), gold = new THREE.MeshBasicMaterial({ color: '#FFD54F' }), golds = [];
    lights.forEach((nick, i) => { const a = i * 2.39996, f = .12 + (i % 16) / 16 * .78, p = onCone(f, a, .6), b = mesh(new THREE.SphereGeometry(.5, 14, 10), gold, {}, tree, ...p); b.castShadow = false;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 64, (c, w, h) => { c.font = '800 30px Arial'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = 'rgba(60,30,0,.85)'; c.strokeText(nick, w / 2, 42); c.fillStyle = '#FFE082'; c.fillText(nick, w / 2, 42); }), depthWrite: false, transparent: true }));
      sp.scale.set(3.2, .8, 1); sp.position.set(p[0] * 1.25, p[1] + .7, p[2] * 1.25); tree.add(sp); golds.push([b, sp, nick, p]); });
    // игрушки добриков «ИГРУШКА: красная машинка» (agents/toy.py): своя фигурка + ник, по спирали ниже огоньков
    const TOYC = { car: '#E53935', cat: '#FB8C00', star: '#FFC107', bear: '#8D6E63', heart: '#E91E63', flake: '#E3F2FD', bell: '#FFC107', candy: '#E53935', gift: '#1E88E5', cone: '#795548', icicle: '#B3E5FC', rocket: '#ECEFF1', plane: '#42A5F5', ball: '#AB47BC' }, toys = [];
    const toyMesh = (kind, col) => { const g = new THREE.Group(), M = c => mat(c, { flatShading: false, metalness: .3, roughness: .35 }), m = M(col), w = M('#FFFFFF');
      if (kind === 'car') { mesh(box(.9, .3, .45), m, {}, g, 0, 0, 0); mesh(box(.5, .25, .4), m, {}, g, -.05, .25, 0); for (const [x, z] of [[-.3, .23], [.3, .23], [-.3, -.23], [.3, -.23]]) mesh(cyl(.12, .12, .08, 10), '#222', {}, g, x, -.15, z).rotation.x = Math.PI / 2; }
      else if (kind === 'cat' || kind === 'bear') { mesh(new THREE.SphereGeometry(.32, 12, 10), m, {}, g, 0, -.15, 0); mesh(new THREE.SphereGeometry(.26, 12, 10), m, {}, g, 0, .3, 0);
        for (const x of [-.15, .15]) kind === 'cat' ? mesh(new THREE.ConeGeometry(.08, .18, 6), m, {}, g, x, .55, 0) : mesh(new THREE.SphereGeometry(.09, 8, 6), m, {}, g, x, .52, 0); }
      else if (kind === 'star' || kind === 'flake') { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? (kind === 'star' ? .2 : .12) : .45, a = i / 10 * 6.283 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
        const e = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }), M(col)); e.geometry.center(); g.add(e); }
      else if (kind === 'heart') { const sh = new THREE.Shape(); sh.moveTo(0, -.4); sh.bezierCurveTo(.5, 0, .4, .45, 0, .2); sh.bezierCurveTo(-.4, .45, -.5, 0, 0, -.4); const e = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .15, bevelEnabled: false }), m); e.geometry.center(); g.add(e); }
      else if (kind === 'bell') { mesh(new THREE.ConeGeometry(.35, .5, 14, 1, true), m, {}, g, 0, 0, 0); mesh(new THREE.SphereGeometry(.1, 8, 6), m, {}, g, 0, -.28, 0); }
      else if (kind === 'candy') { mesh(cyl(.07, .07, .7, 8), w, {}, g, 0, 0, 0); const h = mesh(new THREE.TorusGeometry(.17, .07, 8, 12, Math.PI), m, {}, g, .17, .35, 0); }
      else if (kind === 'gift') { mesh(box(.55, .5, .55), m, {}, g); mesh(box(.57, .52, .12), '#FFD54F', {}, g); mesh(box(.12, .52, .57), '#FFD54F', {}, g); }
      else if (kind === 'cone' || kind === 'icicle') { const c_ = mesh(new THREE.ConeGeometry(kind === 'cone' ? .25 : .13, .7, 8), m, {}, g, 0, 0, 0); c_.rotation.x = Math.PI; }
      else if (kind === 'rocket' || kind === 'plane') { mesh(cyl(.13, .13, .7, 10), m, {}, g); mesh(new THREE.ConeGeometry(.13, .25, 10), '#E53935', {}, g, 0, .47, 0); if (kind === 'plane') mesh(box(.9, .05, .2), m, {}, g, 0, 0, 0); else for (const x of [-.15, .15]) mesh(box(.05, .25, .2), '#E53935', {}, g, x, -.3, 0); }
      else { mesh(new THREE.SphereGeometry(.42, 16, 12), m, {}, g); mesh(cyl(.08, .08, .12, 8), '#FFD54F', {}, g, 0, .45, 0); }
      return g; };
    (ny.toys || []).slice(0, 120).forEach((t, i) => { const a = i * 2.39996 + 1.2, f = .06 + (i % 20) / 20 * .74, p = onCone(f, a, .75), g = toyMesh(t.kind, t.color || TOYC[t.kind] || '#E53935');
      g.position.set(...p); g.rotation.y = -a + Math.PI / 2; g.scale.setScalar(1.6); tree.add(g);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 64, (c, w, h) => { c.font = '800 28px Arial'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.8)'; c.strokeText(t.nick, w / 2, 42); c.fillStyle = '#FFFFFF'; c.fillText(t.nick, w / 2, 42); }), depthWrite: false, transparent: true }));
      sp.scale.set(3, .75, 1); sp.position.set(p[0] * 1.22, p[1] - .9, p[2] * 1.22); tree.add(sp); toys.push([g, sp, t.nick, p]); });
    // звезда: яркость = доля от цели (100 дел); победила в голосовании за верхушку (ny.top = 'star') — горит полностью
    const k = ny.top === 'star' ? 1 : Math.min(1, (ny.total || 0) / (ny.goal || 100)), sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? .55 : 1.35, a = i / 10 * 6.283 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color: '#FFD54F', emissive: '#FFB300', emissiveIntensity: .6 + 1.6 * k, metalness: .4, roughness: .3 }));
    star.geometry.center(); star.position.y = H + .9; tree.add(star);
    const glow = canvasTex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,236,150,1)'); g.addColorStop(.35, 'rgba(255,200,80,.45)'); g.addColorStop(1, 'rgba(255,180,60,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); halo.position.y = H + .9; tree.add(halo);
    const pl = new THREE.PointLight('#FFC870', 30, 30, 1.6); pl.position.set(0, H * .55, 0); tree.add(pl);
    // искры, поднимающиеся вокруг ёлки
    const SN = 260, sp3 = new Float32Array(SN * 3), sph = []; for (let i = 0; i < SN; i++) sph.push([sr() * 6.283, sr(), 3 + sr() * 4]);
    const spark = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp3, 3)), new THREE.PointsMaterial({ map: glow, size: .55, color: '#FFE9A8', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); tree.add(spark);
    // подарки под ёлкой
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, r = 3.2 + (i % 2) * .7, s = .6 + (i % 3) * .2, g = new THREE.Group(); g.position.set(Math.cos(a) * r, s / 2 + .2, Math.sin(a) * r); g.rotation.y = a; tree.add(g);
      mesh(box(s * 1.4, s, s * 1.4), ['#E53935', '#1E88E5', '#43A047', '#8E24AA', '#FB8C00'][i % 5], {}, g); mesh(box(s * 1.45, s * 1.02, s * .22), '#FFF59D', {}, g); mesh(box(s * .22, s * 1.02, s * 1.45), '#FFF59D', {}, g); }
    // Дед Мороз и Снегурочка у ёлки, лицом к центру площади
    const hero = (ded) => { const g = new THREE.Group(), coat = ded ? '#C62828' : '#4FA3E0', fur = '#FFFFFF', M = (c, o) => mat(c, { flatShading: false, ...o });
      mesh(new THREE.CylinderGeometry(ded ? .55 : .45, ded ? .85 : .8, 1.9, 16), M(coat), {}, g, 0, .95, 0);       // шуба
      mesh(new THREE.CylinderGeometry(ded ? .87 : .82, ded ? .87 : .82, .16, 16), M(fur), {}, g, 0, .08, 0);           // опушка снизу
      mesh(new THREE.BoxGeometry(.14, 1.7, .08), M(fur), {}, g, 0, .95, ded ? .7 : .62);                            // полоса меха спереди
      mesh(new THREE.SphereGeometry(.36, 16, 12), M('#F3CBA5'), {}, g, 0, 2.18, 0);                                  // лицо
      for (const sx of [-.13, .13]) mesh(new THREE.SphereGeometry(.045, 8, 6), M('#2b2b2b'), {}, g, sx, 2.24, .32);   // глаза
      mesh(new THREE.SphereGeometry(.07, 8, 6), M(ded ? '#E57373' : '#F48FB1'), {}, g, 0, 2.13, .35);                 // нос / румянец
      for (const sx of [-1, 1]) { const arm = mesh(new THREE.CylinderGeometry(.13, .16, 1, 10), M(coat), {}, g, sx * (ded ? .7 : .6), 1.45, .1); arm.rotation.z = sx * .5; arm.rotation.x = -.35;
        mesh(new THREE.SphereGeometry(.13, 10, 8), M(fur), {}, g, sx * (ded ? .95 : .85), 1.02, .3); }
      if (ded) { mesh(new THREE.ConeGeometry(.42, 1.1, 14), M(fur), {}, g, 0, 1.6, .2).rotation.x = Math.PI + .25;     // борода
        mesh(new THREE.CylinderGeometry(.33, .42, .5, 14), M(coat), {}, g, 0, 2.55, 0); mesh(new THREE.TorusGeometry(.4, .09, 8, 18), M(fur), {}, g, 0, 2.33, 0).rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(.12, 8, 6), M(fur), {}, g, 0, 2.85, 0);
        const st = mesh(new THREE.CylinderGeometry(.05, .05, 2.6, 8), M('#B0BEC5', { metalness: .8, roughness: .25 }), {}, g, -1.05, 1.3, .25); st.rotation.z = .08;   // посох
        mesh(new THREE.OctahedronGeometry(.22), new THREE.MeshBasicMaterial({ color: '#BBDEFB' }), {}, g, -1.15, 2.65, .25);
        mesh(new THREE.SphereGeometry(.55, 14, 10), M('#8D2020'), {}, g, .85, .55, -.35).scale.set(1, 1.15, 1); }      // мешок с подарками
      else { mesh(new THREE.CylinderGeometry(.36, .38, .35, 16, 1, true), M('#1E6FB8', { side: THREE.DoubleSide, metalness: .4 }), {}, g, 0, 2.55, -.02);   // кокошник
        mesh(new THREE.SphereGeometry(.38, 14, 10, 0, 6.3, 0, 1.3), M('#E8C27A'), {}, g, 0, 2.22, -.03);                // волосы
        const br = mesh(new THREE.CylinderGeometry(.09, .05, 1.3, 8), M('#E8C27A'), {}, g, 0, 1.55, -.38); br.rotation.x = .12; }   // коса
      return g; };
    const face = Math.atan2(-TX, 2 - TZ);
    for (const [ded, side] of [[1, -1], [0, 1]]) { const g = hero(ded), a = face + side * .55; g.position.set(Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4); g.rotation.y = face; tree.add(g);
      const lb = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 64, (c, w, h) => { c.font = '900 30px Arial'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.7)'; const t = ded ? 'Дед Мороз' : 'Снегурочка'; c.strokeText(t, w / 2, 42); c.fillStyle = ded ? '#FFCDD2' : '#BBDEFB'; c.fillText(t, w / 2, 42); }), depthWrite: false, transparent: true }));
      lb.scale.set(3, .75, 1); lb.position.set(g.position.x, 3.4, g.position.z); tree.add(lb); }
    // табличка «Ёлка добра · N/100»
    const tab = new THREE.Mesh(box(5.4, 1.5, .12), new THREE.MeshStandardMaterial({ map: canvasTex(512, 140, (c, w, h) => { c.fillStyle = '#7B1E1E'; c.fillRect(0, 0, w, h); c.strokeStyle = '#FFD54F'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#FFE082'; c.textAlign = 'center'; c.font = '900 50px "Arial Black",Arial'; c.fillText('ЁЛКА ДОБРА', w / 2, 62); c.font = '700 36px Arial'; c.fillStyle = '#fff'; c.fillText(`добрых дел: ${ny.total || 0} из ${ny.goal || 100}`, w / 2, 112); }) }));
    const sign = new THREE.Group(); sign.rotation.y = Math.atan2(-TX, 2 - TZ); tree.add(sign);  // табличка смотрит на центр площади
    tab.position.set(0, 1.6, 5.6); sign.add(tab); mesh(box(.15, 1.6, .15), '#5D4037', {}, sign, -2, .8, 5.6); mesh(box(.15, 1.6, .15), '#5D4037', {}, sign, 2, .8, 5.6);
    let last = -1, litPrev = 1; const DARK = new THREE.Color('#2a2f3a');
    nyTick = t => { star.rotation.y = t * .8; halo.scale.setScalar(4 + 1.2 * k + Math.sin(t * 3) * .5); pl.intensity = 24 + Math.sin(t * 2.3) * 6;
      const step = Math.floor(t * 4), lit = NY.lit; if (step !== last || lit !== litPrev) { last = step; litPrev = lit; for (let i = 0; i < GN; i++) gar.setColorAt(i, i / GN < lit ? GC[(i + step) % GC.length] : DARK); gar.instanceColor.needsUpdate = true; }  // NY.lit 0..1 — доля горящих огней (для ролика)
      for (let i = 0; i < SN; i++) { const [a, f0, r] = sph[i], f = (f0 + t * .05) % 1, aa = a + t * .3; sp3[i * 3] = Math.cos(aa) * r * (1 - f * .7); sp3[i * 3 + 1] = 1 + f * (H + 2); sp3[i * 3 + 2] = Math.sin(aa) * r * (1 - f * .7); }
      spark.geometry.attributes.position.needsUpdate = true; };
    NY = { x: TX, z: TZ, h: H, total: ny.total || 0, goal: ny.goal || 100, group: tree, lit: 1, golds, toys, star, halo }; }
  // ---------- улицы: проезжая часть с разметкой, тротуары, перекрёстки с переходами, фонари ----------
  const lamps = [];
  for (let i = 0; i < 8; i++) lamps.push([Math.sin(i * .785 + .39) * 18.3, 2 + Math.cos(i * .785 + .39) * 18.3]);
  if (GR) { const rt = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#4A4F57'; c.fillRect(0, 0, w, h); c.fillStyle = '#F5F0E0'; c.fillRect(w / 2 - 2, 20, 4, 90); c.fillRect(w / 2 - 2, 148, 4, 90); c.fillStyle = '#C9C6BC'; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h); });
    rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(1, 3);
    const xt = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4A4F57'; c.fillRect(0, 0, w, h); c.fillStyle = '#F5F0E0';
      for (let i = 0; i < 6; i++) { const p = 48 + i * 29; c.fillRect(p, 8, 16, 34); c.fillRect(p, h - 42, 16, 34); c.fillRect(8, p, 34, 16); c.fillRect(w - 42, p, 34, 16); } });
    const many = (geo, m, list, f) => { const im = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D();  // сотни отрезков — четыре вызова отрисовки
      list.forEach((s, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); f(o, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.receiveShadow = true; world.add(im); };
    const pose = (o, [x1, z1, x2, z2], y) => { o.position.set((x1 + x2) / 2, y, (z1 + z2) / 2); if (z1 === z2) o.rotation.y = Math.PI / 2; };
    const rp = new THREE.PlaneGeometry(6, 27); rp.rotateX(-Math.PI / 2); const np = new THREE.PlaneGeometry(9, 9); np.rotateX(-Math.PI / 2);
    many(box(9, .16, 27), mat('#D6D0C2'), GR.segs, (o, s) => pose(o, s, .08)); many(rp, new THREE.MeshStandardMaterial({ map: rt, roughness: .95 }), GR.segs, (o, s) => pose(o, s, .175));
    many(box(9, .16, 9), mat('#4A4F57'), GR.nodes, (o, [x, z]) => o.position.set(x, .08, z)); many(np, new THREE.MeshStandardMaterial({ map: xt, roughness: .95 }), GR.nodes, (o, [x, z]) => o.position.set(x, .175, z));
    for (const [x1, z1, x2, z2] of GR.segs) { const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, v = x1 === x2; lamps.push([mx + (v ? 3.9 : -8), mz + (v ? -8 : 3.9)], [mx + (v ? -3.9 : 8), mz + (v ? 8 : -3.9)]); }
    for (const [x, z, w, d] of [[27.7, 2, 16, 6], [-27.7, 2, 16, 6], [0, -25.7, 6, 16]]) mesh(box(w, .14, d), '#E3D7BE', {}, world, x, .08, z).castShadow = false;  // аллеи от площади к улицам
    for (const [x, z] of GR.parks) { mesh(new THREE.CylinderGeometry(10, 10, .12, 32), '#E3D7BE', {}, world, x, .07, z).castShadow = false; mesh(new THREE.CylinderGeometry(8.2, 8.2, .14, 32), '#6FBF5A', {}, world, x, .08, z).castShadow = false;
      fountain(x, z, .7); for (let i = 0; i < 4; i++) bench(x + Math.sin(i * 1.571 + .785) * 6, z + Math.cos(i * 1.571 + .785) * 6, i * 1.571 + .785 + Math.PI); bed(x + 5.5, z, 1.2); bed(x - 5.5, z, 1.2); occupied.push([x, z, 10]); } }
  for (let i = lamps.length - 1; i >= 0; i--) if (inRect(lamps[i][0], lamps[i][1], .4)) lamps.splice(i, 1);  // фонарь не внутри здания
  { const o = new THREE.Object3D(), put = (geo, m, y) => { const im = new THREE.InstancedMesh(geo, m, lamps.length); lamps.forEach(([x, z], i) => { o.position.set(x, y, z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); world.add(im); };
    put(new THREE.CylinderGeometry(.07, .1, 3.6, 6), mat('#37474F'), 1.9); put(new THREE.SphereGeometry(.3, 8, 6), mat('#FFF3C4', { emissive: '#FFD86B', emissiveIntensity: 1.2 }), 3.85); }
  const projC = document.createElement('canvas'); projC.width = 900; projC.height = 520; const projTex = new THREE.CanvasTexture(projC); projTex.colorSpace = THREE.SRGBColorSpace;
  { const g = new THREE.Group(); g.position.set(14, 0, -6); world.add(g);  // проектор на сцене Тимофея mesh(new THREE.CylinderGeometry(.5, .7, 6, 10), '#455A64', {}, g, 0, 3, -1.2); mesh(box(9.4, 5.6, .5), '#263238', {}, g, 0, 7.6, -.2);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.2), new THREE.MeshBasicMaterial({ map: projTex, toneMapped: false })); scr.position.set(0, 7.6, .06); g.add(scr);
    const c = projC.getContext('2d'), w = 900, h = 520; c.fillStyle = '#06233a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#00E5FF'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24);
    c.textAlign = 'center'; c.fillStyle = '#00E5FF'; c.font = '900 64px "Arial Black",Arial'; c.fillText('ДОБРЫЙ МИР', w / 2, 120); c.fillText('СТРОИМ ВМЕСТЕ', w / 2, 200);
    c.fillStyle = '#fff'; c.font = '700 60px Arial'; c.fillText(`ДОБРИКОВ: ${RES.length}`, w / 2, 320); if (data.followers) c.fillText(`ПОДПИСЧИКОВ: ${data.followers}`, w / 2, 400);
    c.fillStyle = '#FFD21F'; c.font = '900 44px "Arial Black",Arial'; c.fillText('НАЗВАНИЕ ВЫБИРАЕТЕ ВЫ', w / 2, 475); projTex.needsUpdate = true; }
  occupied.push([0, 2, GR ? 21 : 10]);
  // поле, взлётка, самолёт — у своих районов
  let plane = null;
  if (centers['Спортивный луг']) { const [fx, fz] = (GR && GR.field) || [40, 48];
    const ft = canvasTex(512, 320, (g, w, h) => { for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#3E9B4F' : '#46AC58'; g.fillRect(i * w / 10, 0, w / 10, h); }
      g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.beginPath(); g.moveTo(w / 2, 10); g.lineTo(w / 2, h - 10); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 46, 0, 6.3); g.stroke(); });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshStandardMaterial({ map: ft })); f.rotation.x = -Math.PI / 2; f.position.set(fx, .08, fz); f.receiveShadow = true; world.add(f);
    for (const dx of [-7.8, 7.8]) mesh(box(.2, 1.6, 2.6), '#FFFFFF', {}, world, fx + dx, .8, fz); occupied.push([fx, fz, 10]); }
  if (centers['Лётное поле']) { const [x, rz] = (GR && GR.runway) || [centers['Лётное поле'][0], centers['Лётное поле'][1] + 9];
    const rt = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#4A4F57'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 20; i < w; i += 48) g.fillRect(i, h / 2 - 3, 26, 6); });
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(26, 5), new THREE.MeshStandardMaterial({ map: rt })); rw.rotation.x = -Math.PI / 2; rw.position.set(x, .08, rz); rw.receiveShadow = true; world.add(rw);
    plane = new THREE.Group(); mesh(new THREE.CylinderGeometry(.7, .5, 6, 10), '#FFFFFF', {}, plane).rotation.z = Math.PI / 2; mesh(box(1.6, .15, 8), '#D62839', {}, plane, .4, 0, 0);
    mesh(box(1, .1, 3), '#D62839', {}, plane, -2.6, .2, 0); mesh(box(.8, 1.4, .1), '#D62839', {}, plane, -2.7, .8, 0); mesh(new THREE.SphereGeometry(.5, 10, 8), '#5DA9E9', {}, plane, 1.2, .5, 0);
    plane.userData.pr = mesh(box(.12, 2.4, .25), '#333', {}, plane, 3.1, 0, 0); plane.position.set(x + 8, 1.2, rz); world.add(plane); occupied.push([x, rz, 16]); }
  // деревья и цветы — инстансами (мало вызовов отрисовки на телефоне)
  const roadDist = (px, pz) => GR ? Math.min(99, ...GR.segs.map(([x1, z1, x2, z2]) => x1 === x2 ? Math.hypot(px - x1, Math.max(0, Math.abs(pz - (z1 + z2) / 2) - 18)) : Math.hypot(pz - z1, Math.max(0, Math.abs(px - (x1 + x2) / 2) - 18)))) : roadDist0(px, pz);
  const roadDist0 = (px, pz) => Math.min(...Object.entries(centers).filter(([k]) => k !== 'Центр' && RES.some(r => r.district === k)).map(([, [x, z]]) => {
    const vx = x, vz = z - 2, L2 = vx * vx + vz * vz, t = Math.max(0, Math.min(1, (px * vx + (pz - 2) * vz) / L2)); return Math.hypot(px - vx * t, pz - 2 - vz * t); }), 99);
  const spots = [];
  for (let i = 0; i < 400 && spots.length < 160; i++) { const a = rnd() * 6.28, r = 9 + Math.sqrt(rnd()) * (R - 12), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (occupied.some(([ox, oz, rad]) => Math.hypot(x - ox, z - oz) < rad) || inRect(x, z, 1.3) || roadDist(x, z) < (GR ? 6.5 : 2.6)) continue; spots.push([x, z, .8 + rnd() * .7, rnd()]); }
  if (GR) for (const [x, z] of GR.green) if (!occupied.some(([ox, oz, rad]) => Math.hypot(x - ox, z - oz) < rad) && !inRect(x, z, 1.3)) spots.push([x, z, .9 + rnd() * .6, rnd()]);  // скверы в кварталах и парки
  const inst = (geo, col, list, f) => { const m = new THREE.InstancedMesh(geo, mat(col), list.length), o = new THREE.Object3D();
    list.forEach((s, i) => { f(o, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; world.add(m); return m; };
  const pine = spots.filter(s => s[3] < .6), round = spots.filter(s => s[3] >= .6);
  inst(new THREE.CylinderGeometry(.2, .3, 1.2, 6), '#6D4C41', spots, (o, [x, z, s]) => { o.position.set(x, .6 * s, z); o.scale.setScalar(s); });
  inst(new THREE.ConeGeometry(1.3, 2.6, 7), '#2E7D32', pine, (o, [x, z, s]) => { o.position.set(x, 2.3 * s, z); o.scale.setScalar(s); });
  inst(new THREE.ConeGeometry(1, 2, 7), '#43A047', pine, (o, [x, z, s]) => { o.position.set(x, 3.4 * s, z); o.scale.setScalar(s); });
  inst(new THREE.IcosahedronGeometry(1.4, 0), '#7CB342', round, (o, [x, z, s]) => { o.position.set(x, 2.3 * s, z); o.scale.setScalar(s); });
  const fl = []; for (let i = 0; i < 260; i++) { const a = rnd() * 6.28, r = 8 + rnd() * (R - 10), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!occupied.some(([ox, oz, rad]) => Math.hypot(x - ox, z - oz) < rad - 1) && !inRect(x, z, .3) && roadDist(x, z) > 1.8) fl.push([x, z]); }
  ['#FFEB3B', '#F48FB1', '#FFFFFF', '#E57373'].forEach((c, k) => { const m = inst(new THREE.IcosahedronGeometry(.18, 0), c, fl.filter((_, i) => i % 4 === k), (o, [x, z]) => o.position.set(x, .2, z)); m.castShadow = false; });
  // дым кузниц и кот
  const smokes = []; for (const o of out) if (o.g.userData.smoke) for (let i = 0; i < 5; i++) { const m = mesh(new THREE.IcosahedronGeometry(.45, 0), '#ECEFF1', { transparent: true, opacity: .8 }, world); m.castShadow = false; smokes.push({ m, o, i }); }
  const owner = out.find(o => data.cat_owner && o.r.nick === '@' + data.cat_owner); let CAT = null; if (owner) { CAT = cat(); world.add(CAT); }


  // ---------- небо: птицы, самолёты, летающая тарелка, воздушный шар ----------
  const sky = new THREE.Group(); scene.add(sky); const flyers = [];
  const wingGeo = new THREE.BufferGeometry(); wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.25, 0, 0, .25, 1.1, 0, 0], 3)); wingGeo.computeVertexNormals();
  for (let f = 0; f < 4; f++) { const flock = new THREE.Group(), n = 5 + Math.floor(rnd() * 5);
    for (let i = 0; i < n; i++) { const b = new THREE.Group(), col = f % 2 ? '#3b3f4a' : '#f4f4f0';
      mesh(new THREE.CapsuleGeometry(.12, .5, 2, 6), col, {}, b).rotation.z = Math.PI / 2;
      const wl = new THREE.Mesh(wingGeo, mat(col, { side: THREE.DoubleSide })), wr = wl.clone(); wr.scale.x = -1; b.add(wl, wr);
      b.position.set(-i * 1.4 + rnd(), (rnd() - .5) * 1.5, (i % 2 ? 1 : -1) * i * .9); b.userData = { wl, wr, ph: rnd() * 6 }; b.scale.setScalar(1.3); flock.add(b); }
    flock.userData = { kind: 'flock', r: R * (.45 + rnd() * .55), h: 14 + rnd() * 14, sp: (.05 + rnd() * .05) * (f % 2 ? 1 : -1), a0: rnd() * 6.28 }; sky.add(flock); flyers.push(flock); }
  function airplane(col) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(.9, .6, 8, 12), '#FFFFFF', {}, g).rotation.z = Math.PI / 2;
    mesh(box(2, .2, 11), col, {}, g, .6, 0, 0); mesh(box(1.2, .15, 4), col, {}, g, -3.5, .3, 0); mesh(box(1.1, 2, .15), col, {}, g, -3.6, 1.1, 0);
    mesh(new THREE.SphereGeometry(.65, 10, 8), '#5DA9E9', { metalness: .3, roughness: .2 }, g, 2.2, .55, 0); g.userData.pr = mesh(box(.15, 3.2, .3), '#333', {}, g, 4.1, 0, 0);
    g.userData.blink = mesh(new THREE.SphereGeometry(.22, 8, 6), '#ff3b3b', { emissive: '#ff0000', emissiveIntensity: 2 }, g, .6, 0, 5.6); return g; }
  for (let i = 0; i < 2; i++) { const pl = airplane(i ? '#3A57C4' : '#D62839'); pl.userData = { ...pl.userData, kind: 'plane', r: R * (1.15 + i * .3), h: 30 + i * 12, sp: .06 * (i ? -1 : 1), a0: i * 3 }; sky.add(pl); flyers.push(pl); }
  const UFO_STOPS = [[0, 2], ...Object.values(centers)].filter(p => Array.isArray(p) && p.length === 2);  // площадь + все районы — НЛО летает по кругу и садится на каждой
  for (let k = 0; k < 3; k++) { const u = new THREE.Group();  // три НЛО: разные цвета и фазы
    const body = mesh(new THREE.SphereGeometry(4, 28, 12), ['#C9D1DB', '#E3B8F5', '#B6F0B8'][k], { metalness: .85, roughness: .25, flatShading: false }, u); body.scale.y = .28;
    mesh(new THREE.SphereGeometry(1.7, 20, 12, 0, 6.3, 0, 1.6), '#9FE8FF', { transparent: true, opacity: .75, emissive: '#3fd0ff', emissiveIntensity: .6, flatShading: false }, u, 0, .8, 0);
    const lights = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; lights.push(mesh(new THREE.SphereGeometry(.28, 8, 6), '#ffe066', { emissive: '#ffcc00', emissiveIntensity: 2 }, u, Math.cos(a) * 3.6, -.15, Math.sin(a) * 3.6)); }
    const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2, 16, 24, 1, true), new THREE.MeshBasicMaterial({ color: ['#9ff3ff', '#ffb0f0', '#b6ffb0'][k], transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = -8.2; u.add(beam);
    u.userData = { kind: 'ufo', lights, beam, stop: 0, leg: 8, ph: k * 9 }; u.scale.setScalar(1.6); sky.add(u); flyers.push(u); }
  { const b = new THREE.Group(); const env = canvasTex(256, 64, (g, w, h) => { const c = ['#E53935', '#FFD21F', '#3A57C4', '#FFFFFF']; for (let i = 0; i < 8; i++) { g.fillStyle = c[i % 4]; g.fillRect(i * 32, 0, 32, h); } });
    const e = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 14), new THREE.MeshStandardMaterial({ map: env, roughness: .7 })); e.scale.y = 1.2; e.castShadow = true; b.add(e);
    mesh(box(1.4, 1, 1.4), '#8D6E63', {}, b, 0, -5.4, 0); for (const [x, z] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) mesh(new THREE.CylinderGeometry(.03, .03, 2.4), '#5D4037', {}, b, x, -4, z);
    b.scale.setScalar(1.5); b.userData = { kind: 'balloon', r: R * .75, h: 26, sp: .015, a0: 2 }; sky.add(b); flyers.push(b); }
  // машины едут по улицам (серия 10): настоящие модели, по своей полосе, разворачиваются на концах отрезков
  // светофоры: на каждом перекрёстке два столба по углам, у каждого две секции (для улиц вдоль Z и вдоль X); цикл 12 с, у улиц разных направлений сигналы противоположные
  const TL = { v: [], h: [] };
  if (GR && GR.nodes) { const poles = [], heads = { v: [], h: [] };
    for (const [x, z] of GR.nodes) for (const s of [1, -1]) { const px = x + s * 5.1, pz = z + s * 5.1; if (inRect(px, pz, .4)) continue; poles.push([px, pz]);
      heads.v.push([px, pz + s * .2, 0]); heads.h.push([px + s * .2, pz, Math.PI / 2]); }
    const o = new THREE.Object3D(), put = (geo, m, list, y, dz = 0) => { const im = new THREE.InstancedMesh(geo, m, list.length);
      list.forEach(([x, z, r], i) => { o.position.set(x, y, z); o.rotation.set(0, r || 0, 0); o.translateZ(dz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); world.add(im); return im; };
    put(new THREE.CylinderGeometry(.08, .1, 3.9, 6), mat('#2B2F33', { metalness: .5 }), poles, 1.95);
    const hb = box(.42, 1.15, .32), sph = new THREE.SphereGeometry(.13, 8, 6), DIM = ['#3a1010', '#3a3210', '#10301a'], ON = ['#FF2A1A', '#FFC400', '#21E06A'];
    for (const ax of ['v', 'h']) { const hs = heads[ax], sgn = l => l.map(([x, z, r]) => [x, z, r]);
      put(hb, mat('#1E2226'), hs, 3.5);
      // лампы чуть впереди корпуса, в сторону подъезжающих машин (обе стороны секции)
      for (let k = 0; k < 3; k++) { const m = new THREE.MeshBasicMaterial({ color: DIM[k] }), y = 3.85 - k * .35; put(sph, m, sgn(hs), y, .17); put(sph, m, sgn(hs), y, -.17); TL[ax].push([m, DIM[k], ON[k]]); } } }
  const LIGHT = (ax, t) => { const p = ((t % 12) + 12) % 12; return ax === 'v' ? (p < 5 ? 2 : p < 6 ? 1 : 0) : (p >= 6 && p < 11 ? 2 : p >= 11 ? 1 : 0); };  // 0 красный, 1 жёлтый, 2 зелёный
  let tPrev = null;
  const traffic = [];
  if (opts.cars && GR && GR.segs && GR.segs.length) { const rr = seeded(2026), KS = Object.keys(opts.cars).filter(k => k !== 'fly'), CK = KS.flatMap(k => ['sedan', 'coupe', 'suv', 'suv2', 'hatch', 'van'].includes(k) ? [k, k, k, k] : ['police', 'ambulance', 'firetruck'].includes(k) ? [k] : [k, k]) /* обычных машин больше, спецмашин мало */, C10 = ['#C9CED6', '#26282E', '#8E1B2A', '#1F3D78', '#F4F4F2', '#E0A800', '#2E5E4E', '#F4511E'];
    for (let i = 0; i < GR.segs.length * 1.3; i++) { const s = GR.segs[i % GR.segs.length], kind = CK[Math.floor(rr() * CK.length)], c = carBody(world, C10[i % C10.length], 0, 0, 0, opts.cars.hatch ? 1 : .9, kind); /* машины Kenney уже в натуральную величину */ traffic.push({ c, s, kind, ph: rr(), v: (kind.startsWith('super') ? .08 : .05) + rr() * .04, dir: rr() < .5 ? 1 : -1 }); } }
  const puffTex = canvasTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const fx = [];  // эффекты машин: [обновление(t)] — считаются в update, зависят только от t (ролики повторяемы)
  const puff = (col, op) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: col, transparent: true, opacity: op, depthWrite: false })); world.add(m); return m; };
  const fliers = [];  // летающие машины (без марок): летят над улицами туда-обратно, с подсветкой снизу
  if (opts.cars && opts.cars.fly && GR && GR.segs && GR.segs.length) { const rf = seeded(4242), N = opts.quality === 'low' ? 8 : 16;
    const jet = new THREE.MeshBasicMaterial({ color: '#7fe3ff', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }), cone = new THREE.ConeGeometry(.38, 1.8, 14, 1, true); cone.translate(0, -.9, 0); cone.rotateX(Math.PI);  // струя вниз из подушки
    for (let i = 0; i < N; i++) { const c = opts.cars.fly.clone(true); world.add(c); const q = { c, s: GR.segs[Math.floor(rf() * GR.segs.length)], ph: rf(), v: .09 + rf() * .05, h: 10 + rf() * 7, dir: rf() < .5 ? 1 : -1, jets: [], mist: [] };
      for (const [x, z] of [[-1.45, -.75], [-1.45, .75], [1.4, -.75], [1.4, .75]]) { const j = new THREE.Mesh(cone, jet); j.position.set(x, .25, z); j.rotation.x = Math.PI; c.add(j); q.jets.push(j); }
      for (let k = 0; k < (opts.quality === 'low' ? 3 : 7); k++) q.mist.push(puff('#e8f4ff', .5));  // клубы пара/тумана, остаются позади
      fliers.push(q); } }
  const flyPos = (q, t, v = new THREE.Vector3()) => { const [x1, z1, x2, z2] = q.s, L_ = Math.hypot(x2 - x1, z2 - z1), u = ((q.ph + t * q.v * 36 / (L_ * 3)) % 1 + 1) % 1, f = q.dir > 0 ? u : 1 - u, e = -1 + 3 * f;
    return v.set(x1 + (x2 - x1) * e, q.h + Math.sin(t * 1.3 + q.ph * 9) * .6, z1 + (z2 - z1) * e); };
  if (opts.cars) for (const q of traffic) {  // суперкары: красные стоп-огни и лёгкий выхлоп; электрокары: пульсирующая подсветка
    if (q.kind && q.kind.startsWith('super')) { const tl = puff('#ff2a2a', .9); tl.scale.setScalar(.9); const ex = [puff('#d9d9d9', .35), puff('#d9d9d9', .35)]; q.fx = { tl, ex }; }
    if (q.kind === 'ev') q.c.traverse(o => { if (o.isMesh && o.material.blending === THREE.AdditiveBlending) q.glow = o; }); }

  // прохожие (как в GTA): лёгкие фигуры ходят по тротуарам улиц туда-обратно; материалы и геометрия общие
  const crowd = [];
  if (GR && GR.segs && GR.segs.length) { const rc = seeded(777), N = opts.quality === 'low' ? 26 : 64, MC = {}, mc = c => MC[c] || (MC[c] = new THREE.MeshLambertMaterial({ color: c })), G = { l: box(.32, .9, .34), t: box(.8, .95, .5), h: new THREE.SphereGeometry(.42, 10, 8) },
      TOP = ['#E57373', '#64B5F6', '#81C784', '#FFB74D', '#BA68C8', '#4DB6AC', '#F06292', '#ECEFF1', '#212121'], LEG = ['#37474F', '#3E2723', '#1A237E', '#4E342E', '#263238'];
    const PP = opts.people && opts.clone && opts.people.filter(m => m.userData.anims && m.userData.anims.some(c => c.name === 'walk'));
    if (PP && PP.length) for (let i = 0; i < N; i++) {  // прохожие Kenney: настоящая анимация ходьбы, рост ~1,75 м
      const src = PP[i % PP.length], g = opts.clone(src), mx = new THREE.AnimationMixer(g), clip = src.userData.anims.find(c => c.name === 'walk');
      mx.clipAction(clip).play(); g.scale.setScalar(1.75 / (src.userData.h || 1)); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); world.add(g);
      crowd.push({ g, mx, dur: clip.duration, s: GR.segs[Math.floor(rc() * GR.segs.length)], ph: rc(), v: 1.1 + rc() * .5, dir: rc() < .5 ? 1 : -1, side: rc() < .5 ? 3.75 : -3.75 }); }
    else for (let i = 0; i < N; i++) { const g = new THREE.Group(), sk = mc(SKIN[i % 5]), lg = mc(LEG[i % 5]), L1 = new THREE.Mesh(G.l, lg), L2 = new THREE.Mesh(G.l, lg);
      L1.position.set(-.2, .45, 0); L2.position.set(.2, .45, 0); const T = new THREE.Mesh(G.t, mc(TOP[(i * 3) % 9])); T.position.y = 1.4; const H = new THREE.Mesh(G.h, sk); H.position.y = 2.25; g.add(L1, L2, T, H); g.scale.setScalar(1.25); world.add(g);
      crowd.push({ g, L1, L2, s: GR.segs[Math.floor(rc() * GR.segs.length)], ph: rc(), v: 1.4 + rc() * 1.2, dir: rc() < .5 ? 1 : -1, side: rc() < .5 ? 3.75 : -3.75 }); } }
  let snow = null;  /* зима (config/city.json winter, просьба @last_survivor17): падающий снег одним облаком точек над всем миром */
  if (data.winter) { const N = 30000, P = new Float32Array(N * 3), sr = seeded(4242); for (let i = 0; i < N; i++) { P[i * 3] = (sr() - .5) * R * 2; P[i * 3 + 1] = sr() * 120; P[i * 3 + 2] = (sr() - .5) * R * 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); snow = new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFFFFF', size: .6, transparent: true, opacity: .9, depthWrite: false })); snow.frustumCulled = false; world.add(snow); }
  /* Новогодний город (идея Владимира 06.12): снег на крышах, гирлянды по фасадам, снеговики и светящиеся олени у домов самых активных */
  let nyCity = null;
  if (data.newyear) { const ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), bx = new THREE.Box3(), sz = new THREE.Vector3(), ct = new THREE.Vector3(), wp = world.position, caps = [], bulbs = [];
    for (const o of out) { if (o.r.details && o.r.details.guest_of) continue; bx.setFromObject(o.g); if (bx.isEmpty()) continue; bx.getSize(sz); bx.getCenter(ct);
      if (sz.y < 2 || sz.x > 45 || sz.z > 45) continue;
      { const meshes = []; o.g.traverse(m => { if (m.isMesh && !m.isSprite) meshes.push(m); }); o.g.updateMatrixWorld(true);  // снег — пятнами на самой поверхности крыши (луч сверху), а не плитой по габариту
        for (let ix = 0; ix < 3; ix++) for (let iz = 0; iz < 3; iz++) { const px = bx.min.x + sz.x * (ix + .5) / 3, pz = bx.min.z + sz.z * (iz + .5) / 3;
          ray.set(new THREE.Vector3(px, bx.max.y + 5, pz), DOWN); const h = ray.intersectObjects(meshes, false)[0];
          if (h && h.point.y > bx.min.y + 1.5 && h.face) { const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.y > .8 && !h.object.userData.nosnow) caps.push([h.point.x - wp.x, h.point.y - wp.y, h.point.z - wp.z, sz.x / 3, sz.z / 3, n]); } } }
      const y = bx.min.y - wp.y + Math.min(sz.y * .62, 6.5), x0 = bx.min.x - wp.x - .15, x1 = bx.max.x - wp.x + .15, z0 = bx.min.z - wp.z - .15, z1 = bx.max.z - wp.z + .15;
      for (const [ax, az, bx_, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) { const L = Math.hypot(bx_ - ax, bz - az), n = Math.max(2, Math.round(L / 1.1));
        for (let i = 0; i < n; i++) { const f = i / n, sag = Math.sin(f * n % 1 * Math.PI) * .25; bulbs.push([ax + (bx_ - ax) * f, y - sag, az + (bz - az) * f]); } } }
    const d = new THREE.Object3D(), capM = new THREE.InstancedMesh(new THREE.SphereGeometry(.5, 10, 6), mat('#FFFFFF', { emissive: '#DCE6F0', emissiveIntensity: .35, flatShading: false }), caps.length);
    const UP = new THREE.Vector3(0, 1, 0);
    caps.forEach(([x, y, z, w, dd, n], i) => { d.position.set(x, y, z); d.quaternion.setFromUnitVectors(UP, n); d.scale.set(Math.min(w * 1.05, 4.5), .22, Math.min(dd * 1.05, 4.5));  /* пятно по наклону ската */ d.updateMatrix(); capM.setMatrixAt(i, d.matrix); }); d.quaternion.identity();
    capM.receiveShadow = true; world.add(capM);
    const GC2 = ['#FF5252', '#FFD740', '#69F0AE', '#40C4FF', '#FF80AB', '#FFFFFF'].map(c => new THREE.Color(c)), bul = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 6, 4), new THREE.MeshBasicMaterial(), bulbs.length);
    bulbs.forEach(([x, y, z], i) => { d.position.set(x, y, z); d.scale.setScalar(1); d.updateMatrix(); bul.setMatrixAt(i, d.matrix); bul.setColorAt(i, GC2[i % 6]); }); world.add(bul);
    // снеговик / светящийся олень у дома активного добрика (по очереди)
    const snowman = () => { const g = new THREE.Group(), W_ = mat('#FFFFFF', { flatShading: false });
      mesh(new THREE.SphereGeometry(.75, 14, 10), W_, {}, g, 0, .7, 0); mesh(new THREE.SphereGeometry(.55, 14, 10), W_, {}, g, 0, 1.7, 0); mesh(new THREE.SphereGeometry(.4, 14, 10), W_, {}, g, 0, 2.45, 0);
      mesh(new THREE.ConeGeometry(.08, .45, 8), '#FF7A1A', {}, g, 0, 2.45, .55).rotation.x = Math.PI / 2;
      for (const sx of [-.13, .13]) mesh(new THREE.SphereGeometry(.05, 6, 4), '#222', {}, g, sx, 2.56, .35);
      mesh(new THREE.CylinderGeometry(.28, .3, .45, 12), '#263238', {}, g, 0, 2.95, 0); mesh(new THREE.CylinderGeometry(.42, .42, .05, 14), '#263238', {}, g, 0, 2.74, 0);
      mesh(new THREE.TorusGeometry(.42, .1, 6, 14), '#D32F2F', {}, g, 0, 2.1, 0).rotation.x = Math.PI / 2; return g; };
    const deer = () => { const g = new THREE.Group(), L_ = new THREE.MeshBasicMaterial({ color: '#E3F2FD' }), wire = new THREE.MeshBasicMaterial({ color: '#FFE082' });
      mesh(new THREE.BoxGeometry(.55, .55, 1.4), L_, {}, g, 0, 1.25, 0); for (const [x, z] of [[-.2, -.5], [.2, -.5], [-.2, .5], [.2, .5]]) mesh(new THREE.BoxGeometry(.12, 1, .12), L_, {}, g, x, .5, z);
      mesh(new THREE.BoxGeometry(.18, .7, .2), L_, {}, g, 0, 1.75, .65).rotation.x = -.4; mesh(new THREE.BoxGeometry(.32, .3, .5), L_, {}, g, 0, 2.15, .85);
      for (const sx of [-1, 1]) { const a1 = mesh(new THREE.BoxGeometry(.05, .6, .05), wire, {}, g, sx * .16, 2.55, .75); a1.rotation.z = -sx * .45; const a2 = mesh(new THREE.BoxGeometry(.05, .3, .05), wire, {}, g, sx * .3, 2.6, .9); a2.rotation.x = .6; }
      return g; };
    const pl2 = []; (data.newyear.active || []).forEach((nick, i) => { const o = out.find(q => q.r.nick === nick); if (!o) return;
      const side = new THREE.Vector3(-o.dir.z, 0, o.dir.x), p = o.front.clone().add(side.multiplyScalar(2.2)), g = i % 2 && i < 12 ? deer() : snowman();  /* после 12 самых активных — снеговики тем, кто попросил */
      g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(o.dir.x, o.dir.z); g.traverse(m => { m.castShadow = true; }); world.add(g); pl2.push(g); });
    let lastB = -1; nyCity = t => { const s = Math.floor(t * 2); if (s === lastB) return; lastB = s; for (let i = 0; i < bulbs.length; i++) bul.setColorAt(i, GC2[(i + s) % 6]); bul.instanceColor.needsUpdate = true; }; }
  // Состояние мира (FOUNDATION.md §4): дома добриков, выбравших «1» (команда Добряка), светятся золотым нимбом над крышей
  let teamTick = null;
  if (data.state && (data.state.team || []).length) { const ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), bx = new THREE.Box3(), sz = new THREE.Vector3(), wp = world.position, halos = [];
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; { const x = gc.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(.3, 'rgba(255,200,90,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
    const gt = new THREE.CanvasTexture(gc), ringM = new THREE.MeshBasicMaterial({ color: '#FFD54F' });
    for (const nick of data.state.team) { const o = out.find(q => q.r.nick === nick); if (!o) continue; bx.setFromObject(o.g); if (bx.isEmpty()) continue; bx.getSize(sz);
      const cx = (bx.min.x + bx.max.x) / 2, cz = (bx.min.z + bx.max.z) / 2, meshes = []; o.g.traverse(m => { if (m.isMesh) meshes.push(m); }); o.g.updateMatrixWorld(true);
      let top = bx.min.y + Math.min(sz.y, 8);  /* высота крыши лучами сверху в 4 точках: флагшток/антенна по центру не поднимают нимб */
      for (const [fx, fz] of [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]]) { ray.set(new THREE.Vector3(cx + sz.x * fx, bx.max.y + 5, cz + sz.z * fz), DOWN); const h = ray.intersectObjects(meshes, false)[0]; if (h) top = Math.max(top, h.point.y); }
      const x = cx - wp.x, y = top - wp.y + 1.8, z = cz - wp.z, r = Math.min(3.2, Math.max(1.4, Math.max(sz.x, sz.z) * .3));
      const ring = mesh(new THREE.TorusGeometry(r, .14, 8, 32), ringM, {}, world, x, y, z); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: '#FFD38A', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(x, y, z); sp.scale.set(r * 5, r * 5, 1); world.add(sp);
      halos.push([ring, sp, y, r, cx, cz, sz.x, sz.z]); }
    let lifted = 0; const lift = () => {  /* новая графика ставит свои дома выше коробок: через 4 с пересчитываем крышу лучами по всей сцене (один раз) */
      const all = []; scene.traverse(m => { if (m.isMesh && !halos.some(h => h[0] === m)) all.push(m); }); scene.updateMatrixWorld(true);
      halos.forEach(h => { let top = h[2] + wp.y - 1.8; for (const [fx, fz] of [[0, 0], [-.25, -.25], [.25, .25], [-.25, .25], [.25, -.25]]) { ray.set(new THREE.Vector3(h[4] + h[6] * fx, 400, h[5] + h[7] * fz), DOWN); const q = ray.intersectObjects(all, false).find(q => q.point.y < h[2] + wp.y + 40); if (q) top = Math.max(top, q.point.y); }
        h[2] = top - wp.y + 1.8; h[1].position.y = h[2]; }); };
    teamTick = t => { if (!lifted && t > 4) { lifted = 1; lift(); } halos.forEach(([ring, sp, y, r], i) => { const k = Math.sin(t * 2 + i); ring.position.y = y + k * .25; sp.material.opacity = .65 + k * .25; sp.scale.setScalar(r * (5 + k * .6)); }); }; }
  function update(t) {
    trainTick(t);
    if (teamTick) teamTick(t);
    if (nyTick) nyTick(t);
    if (nyCity) nyCity(t);
    if (snow) snow.position.y = -((t * 2.2) % 60);  /* облако 0..120 м сдвигается на 0..60 м вниз: нижние 60 м всегда заполнены */
    for (const [o, ax, v] of spinners) { if (typeof ax === 'function') { ax(t); continue; } if (ax === 'path') { const P = o.userData.path; if (!P || P.length < 2) continue; const f = (((t * v) % 1) + 1) % 1, i = Math.floor(f * (P.length - 1)); o.position.copy(P[i]).y += .4; o.lookAt(P[(i + 1) % P.length].x, P[(i + 1) % P.length].y + .4, P[(i + 1) % P.length].z); } else o.rotation[ax] = t * v; if (ax === 'z') o.children.forEach(c => { if (c.userData.keepUp) c.rotation.z = -t * v; }); }
    for (const q of crowd) { const [x1, z1, x2, z2] = q.s, L_ = Math.hypot(x2 - x1, z2 - z1), f = ((q.ph + t * q.v / L_) % 1), ff = q.dir > 0 ? f : 1 - f, ux = (x2 - x1) / L_ * q.dir, uz = (z2 - z1) / L_ * q.dir, sw = Math.sin(t * q.v * 3 + q.ph * 9) * .55;
      q.g.position.set(x1 + (x2 - x1) * ff - uz * q.side, Math.abs(sw) * .08, z1 + (z2 - z1) * ff + ux * q.side); q.g.rotation.y = Math.atan2(ux, uz); if (q.mx) { q.g.position.y = 0; q.mx.setTime((t * q.v * .9 + q.ph * 3) % q.dur); } else { q.L1.rotation.x = sw; q.L2.rotation.x = -sw; } }
    const dt = tPrev === null ? 0 : Math.max(0, Math.min(.2, t - tPrev)); tPrev = t;
    for (const ax of ['v', 'h']) { const c = LIGHT(ax, t); TL[ax].forEach(([m, dim, on], k) => m.color.set(k === c ? on : dim)); }
    if (!traffic.lanes) { traffic.lanes = {}; for (const q of traffic) (traffic.lanes[q.s.join() + q.dir] ??= []).push(q); }  // полоса = улица + направление
    for (const k in traffic.lanes) { const L = traffic.lanes[k], [x1, z1, x2, z2] = L[0].s, L_ = Math.hypot(x2 - x1, z2 - z1), gap = 7.5 / L_;  // не въезжаем в переднюю машину: держим 7,5 м
      if (L[0].u === undefined) { for (const q of L) q.u = (q.ph + t * q.v * 36 / L_) % 1; L.sort((a, b) => b.u - a.u);  /* старт: разводим машины полосы на 7,5 м, иначе две едут друг в друге («двойник») */
        if (L.length * gap < 1) for (let i = 1; i < L.length; i++) if (L[i - 1].u - L[i].u < gap) L[i].u = L[i - 1].u - gap; for (const q of L) q.u = (q.u + 1) % 1; }
      L.sort((a, b) => b.u - a.u); let ahead = null;
      for (const q of L) { const stop = LIGHT(x1 === x2 ? 'v' : 'h', t) < 2 && q.u > .74 && q.u < .79;  /* красный/жёлтый — ждём у стоп-линии */
        let nu = stop ? q.u : q.u + dt * q.v * 36 / L_; if (ahead !== null && ahead >= q.u && nu > ahead - gap) nu = Math.max(q.u, ahead - gap);  /* передняя ушла на новый круг — не мешает */
        q.u = nu % 1; ahead = q.u; } }
    for (const q of traffic) { const [x1, z1, x2, z2] = q.s, L_ = Math.hypot(x2 - x1, z2 - z1);
      const u = q.u, f = q.dir > 0 ? u : 1 - u, ux = (x2 - x1) / L_ * q.dir, uz = (z2 - z1) / L_ * q.dir;
      q.c.position.set(x1 + (x2 - x1) * f - uz * 1.7, .05, z1 + (z2 - z1) * f + ux * 1.7); q.c.rotation.y = Math.atan2(-uz, ux); }
    for (const q of fliers) { const [x1, z1, x2, z2] = q.s, L_ = Math.hypot(x2 - x1, z2 - z1), u = (q.ph + t * q.v * 36 / (L_ * 3)) % 1, f = q.dir > 0 ? u : 1 - u, ux = (x2 - x1) / L_ * q.dir, uz = (z2 - z1) / L_ * q.dir;
      flyPos(q, t, q.c.position); q.c.rotation.set(0, Math.atan2(-uz, ux), Math.sin(t * .9 + q.ph * 5) * .12);  /* пролетает улицу и чуть дальше в обе стороны */
      q.jets.forEach((j, k) => { const fl = .85 + Math.sin(t * 37 + k * 2.1 + q.ph * 20) * .15; j.scale.set(1, fl, 1); });  // пламя дрожит
      q.mist.forEach((m, k) => { const n = q.mist.length, age = (((t * .7 + k / n + q.ph) % 1) + 1) % 1, p = flyPos(q, t - age * 1.6, m.position); p.y -= .6 + age * 2.2;
        m.scale.setScalar(1 + age * 4.5); m.material.opacity = .55 * (1 - age) * Math.min(1, age * 6); }); }
    for (const q of traffic) { if (q.fx) { const p = q.c.position, r = q.c.rotation.y, bx = -Math.cos(r), bz = Math.sin(r);  /* назад от машины */
        q.fx.tl.position.set(p.x + bx * 2.25, .75, p.z + bz * 2.25); q.fx.tl.material.opacity = .65 + Math.sin(t * 6) * .1;
        q.fx.ex.forEach((m, k) => { const age = ((t * 1.4 + k * .5 + q.ph) % 1 + 1) % 1; m.position.set(p.x + bx * (2.4 + age * 2.5), .35 + age * .5, p.z + bz * (2.4 + age * 2.5)); m.scale.setScalar(.4 + age * 1.6); m.material.opacity = .3 * (1 - age); }); }
      if (q.glow) q.glow.material.opacity = .35 + Math.sin(t * 3 + q.ph * 9) * .2; }
    for (const g_ of drops) { const d = g_.userData.drop, u = Math.min(1, Math.max(0, (t - d.t0) / 1.6)), e = 1 - Math.pow(1 - u, 3) + Math.sin(u * Math.PI) * .04; d.u = u; g_.position.y = (1 - e) * 60; }  // плавная посадка с лёгким пружинным касанием
    for (const cl of clouds) { const a = cl.userData.a + t * cl.userData.v * .1; cl.position.x = Math.cos(a) * cl.userData.r; cl.position.z = Math.sin(a) * cl.userData.r; }
    // жители ходят вокруг своих домов, парами встречаются, по очереди заходят в магазин
    out.forEach((o, i) => { const b = o.p.userData.base; if (!b || o.p.userData.walk) return; /* walk: жителем управляет игрок */ const ang = t * .22 + i * 1.7, rad = 1.6 + (i % 3) * .5;
      let x = b.x + Math.cos(ang) * rad, z = b.z + Math.sin(ang) * rad, face = ang + Math.PI / 2;
      const pi = i % 2 === 0 ? i + 1 : i - 1, q = out[pi];
      if (q && q.p.userData.base && Math.floor(t / 10) % 2 === 0 && Math.hypot(b.x - q.p.userData.base.x, b.z - q.p.userData.base.z) < 22) {
        const mx = (b.x + q.p.userData.base.x) / 2, mz = (b.z + q.p.userData.base.z) / 2; x = mx + (i % 2 ? -1.2 : 1.2); z = mz; face = i % 2 ? 0 : Math.PI; }
      o.p.position.set(x, Math.abs(Math.sin(t * 3 + i)) * .06, z); o.p.rotation.y = face;
      if (o.r.kind === 'магазин') o.p.visible = !(Math.floor(t / 9) % 3 === 0 && (t % 9) < 3) && o.r.consent_mention !== undefined;
    });
    for (const o of out) { const ud = o.p.userData, w = Math.sin(t * 4 + ud.ph); if (ud.mx) { if (!ud.walk) ud.mx.setTime((t * .8 + ud.ph) % ud.dur); continue; }  // модель Kenney: шаг из анимации; в прогулке шагом управляет игрок if (ud.L1) { ud.L1.rotation.x = Math.sin(t * 5 + ud.ph) * .5; ud.L2.rotation.x = -Math.sin(t * 5 + ud.ph) * .5; } ud.A2.rotation.z = o.r.prof === 'кузнец' ? 0 : 2.4 + w * .45;
      ud.A2.rotation.x = o.r.prof === 'кузнец' ? -Math.abs(Math.sin(t * 5 + ud.ph)) * 1.2 : 0; ud.A1.rotation.z = -.15; ud.head.rotation.y = Math.sin(t * 1.1 + ud.ph) * .3; }
    for (const s of smokes) { const ph = ((t * .4 + s.i / 5) % 1), b = s.o.g.localToWorld(s.o.g.userData.smoke.clone()); s.m.position.set(b.x + ph * 1.5, b.y + ph * 4, b.z); s.m.scale.setScalar(.6 + ph * 1.6); s.m.material.opacity = .7 * (1 - ph); }
    for (const f of flyers) { const d = f.userData, a = d.a0 + t * (d.sp || 0);
      if (d.kind === 'flock') { f.position.set(Math.cos(a) * d.r, d.h + Math.sin(t * .7 + d.a0) * 3, Math.sin(a) * d.r); f.rotation.y = -a + (d.sp > 0 ? Math.PI : 0);
        for (const b of f.children) { const w = Math.sin(t * 9 + b.userData.ph) * .7; b.userData.wl.rotation.x = w; b.userData.wr.rotation.x = -w; } }
      else if (d.kind === 'plane') { f.position.set(Math.cos(a) * d.r, d.h + Math.sin(t * .4) * 2, Math.sin(a) * d.r); f.rotation.set(0, -a + (d.sp > 0 ? Math.PI : 0), (d.sp > 0 ? -1 : 1) * .25);
        f.userData.pr.rotation.x = t * 40; f.userData.blink.visible = (t * 1.5) % 1 < .25; }
      else if (d.kind === 'ufo') {  // транспорт: летит от одной остановки (район/площадь) к следующей, на месте снижается и «забирает» пассажиров лучом
        const N = UFO_STOPS.length || 1, tp = t + (d.ph || 0), cyc = (tp % d.leg) / d.leg, i0 = Math.floor(tp / d.leg) % N, i1 = (i0 + 1) % N;
        const [x0, z0] = UFO_STOPS[i0] || [0, 0], [x1, z1] = UFO_STOPS[i1] || [0, 0], u2 = cyc < .7 ? cyc / .7 : 1, hover = cyc >= .7;  // 70% времени в пути, 30% — посадка/взлёт
        const ease = u2 * u2 * (3 - 2 * u2), hx = x0 + (x1 - x0) * ease, hz = z0 + (z1 - z0) * ease;
        const land = hover ? 1 - Math.abs((cyc - .85) / .15) : 0;  // плавно садится в середине остановки
        f.position.set(hx, 34 - Math.max(0, land) * 24 + Math.sin(t * 1.3) * 1.2, hz); f.rotation.y = Math.atan2(x1 - x0, z1 - z0) + Math.PI; f.rotation.z = Math.sin(t * 1.1) * .08;
        d.beam.material.opacity = hover ? .1 + .35 * Math.max(0, land) : .06;  // луч ярче во время посадки — «посадка и высадка пассажиров»
        d.lights.forEach((l, i) => l.visible = ((t * 6 + i) | 0) % 3 !== 0); }
      else if (d.kind === 'balloon') { f.position.set(Math.cos(a) * d.r, d.h + Math.sin(t * .5) * 3, Math.sin(a) * d.r); f.rotation.y = t * .1; } }
    if (plane) plane.userData.pr.rotation.x = t * 30;
    if (CAT) { const a = t * .6, q = owner.g.position; CAT.position.set(q.x + Math.cos(a) * 3.2 + owner.dir.x * 3, 0, q.z + Math.sin(a) * 3.2 + owner.dir.z * 3); CAT.rotation.y = -a; }
    for (const pen of W_animals) pen.children.forEach((an, i) => { if (!an.userData.base) return; const b = an.userData.base, a = b.a + t * .05 * (i % 2 ? 1 : -1); an.position.x = Math.cos(a) * b.rr; an.position.z = Math.sin(a) * b.rr; an.rotation.y = a + (i % 2 ? -Math.PI / 2 : Math.PI / 2); });
    wfTex.offset.y = -t * .6; world.position.y = Math.sin(t * .6) * .5;
  }
  // стол народов на площади: блюда, флаги ЕАЭС, скамьи с жителями, гирлянда
  { const tbl = new THREE.Group(); tbl.position.set(-2, 0, -12); world.add(tbl);
    const clothTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.fillStyle = '#F2A800'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 4); });
    mesh(box(20, .3, 4), new THREE.MeshStandardMaterial({ map: clothTex }), {}, tbl, 0, 1.2, 0);
    for (const x of [-9, 9]) for (const z of [-1.6, 1.6]) mesh(box(.3, 1.2, .3), '#795548', {}, tbl, x, .6, z);
    const DISH = [['Строганина', '#D9E8F0'], ['Бешбармак', '#E8C27A'], ['Борщ', '#C62828'], ['Плов', '#D98E2B'], ['Хачапури', '#F2C14E'], ['Нарын', '#C9A36A'], ['Манты', '#E8D9B8']];
    DISH.forEach(([name, col], i) => { const x = -8.6 + i * 2.9;
      mesh(new THREE.CylinderGeometry(.62, .5, .2, 20), '#FAFAFA', {}, tbl, x, 1.42, 0);
      mesh(new THREE.CylinderGeometry(.46, .4, .22, 16), col, {}, tbl, x, 1.5, 0);
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .32), new THREE.MeshStandardMaterial({ map: canvasTex(220, 64, (c, w, h) => { c.fillStyle = '#1d2340'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFD21F'; c.textAlign = 'center'; c.font = '700 30px Arial'; c.fillText(name, w / 2, 42); }) }));
      lbl.position.set(x, 1.95, 0); lbl.rotation.x = -Math.PI / 2.4; tbl.add(lbl); });
    const FL = {  // страны ЕАЭС: Россия, Казахстан, Кыргызстан, Беларусь, Армения
      'Россия': g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 55); g.fillStyle = '#0039A6'; g.fillRect(0, 55, 256, 50); g.fillStyle = '#D52B1E'; g.fillRect(0, 105, 256, 55); },
      'Казахстан': g => { g.fillStyle = '#00AFCA'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#FEC50C'; g.beginPath(); g.arc(128, 80, 26, 0, 6.283); g.fill(); },
      'Кыргызстан': g => { g.fillStyle = '#E8112D'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#FFEF00'; g.beginPath(); g.arc(128, 80, 30, 0, 6.283); g.fill(); },
      'Беларусь': g => { g.fillStyle = '#CF101A'; g.fillRect(0, 0, 256, 107); g.fillStyle = '#007C30'; g.fillRect(0, 107, 256, 53); g.fillStyle = '#fff'; g.fillRect(0, 0, 22, 160); },
      'Армения': g => { g.fillStyle = '#D90012'; g.fillRect(0, 0, 256, 53); g.fillStyle = '#0033A0'; g.fillRect(0, 53, 256, 54); g.fillStyle = '#F2A800'; g.fillRect(0, 107, 256, 53); },
    };
    Object.keys(FL).forEach((name, i) => { const x = -9 + i * 3;
      mesh(new THREE.CylinderGeometry(.08, .08, 5, 6), '#5D4037', {}, tbl, x, 2.5, -4);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshStandardMaterial({ map: canvasTex(256, 160, FL[name]), side: THREE.DoubleSide }));
      f.position.set(x + 1.3, 4.1, -4); f.castShadow = true; tbl.add(f); });
    const sg = new THREE.Mesh(box(6, 1, .15), new THREE.MeshStandardMaterial({ map: canvasTex(512, 130, (c, w, h) => { c.fillStyle = '#FFD21F'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d2340'; c.textAlign = 'center'; c.font = '900 64px "Arial Black",Arial'; c.fillText('СТОЛ НАРОДОВ', w / 2, 88); }) }));
    sg.position.set(0, 2.1, 1.8); tbl.add(sg);
    for (const z of [-2.3, 2.3]) mesh(box(19, .25, .6), '#8D6E63', {}, tbl, 0, .55, z);  // скамьи
    for (const x of [-8, -5, -2, 1, 4, 7]) mesh(box(.25, .55, .5), '#5D4037', {}, tbl, x, .27, -2.3);
    for (const x of [-8, -5, -2, 1, 4, 7]) mesh(box(.25, .55, .5), '#5D4037', {}, tbl, x, .27, 2.3);
    for (let i = 0; i < 6; i++) { const guest = person(null), x = -7.5 + i * 3, z = i % 2 ? 2.1 : -2.1;  // подписчики за столом
      guest.position.set(x, .78, z); guest.rotation.y = z > 0 ? 0 : Math.PI; guest.scale.setScalar(.82); tbl.add(guest); }
    for (let i = 0; i < 5; i++) { const x = -8 + i * 4;  // гирлянда из тёплых лампочек над столом
      const bulb = mesh(new THREE.SphereGeometry(.12, 8, 6), '#FFE27A', { emissive: '#FFB300', emissiveIntensity: 1.2 }, tbl, x, 3.1 - Math.abs(Math.sin(i)) * .3, 1.8); }
  }
  // ---------- серия 12: космический лайнер DOBRO ONE (двухпалубный, ники в иллюминаторах), НЛО-охрана ----------
  function makeLiner(top = [], all = [], pilots = []) {  // top: первые по «БИЛЕТ» (верхняя палуба, первые 10 — бизнес), all: все добрики (нижняя палуба)
    const g = new THREE.Group(), L = 64, R0 = 3.4, pearl = matG('#F7F4EC', { metalness: .35, roughness: .28 }), gold = matG('#D9A520', { metalness: .9, roughness: .25 });
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(R0, L - 2 * R0, 12, 32), pearl); hull.rotation.z = Math.PI / 2; hull.scale.set(1.25, 1, 1); hull.castShadow = true; g.add(hull);  // ось X, высота ×1.25
    const nose = new THREE.Mesh(new THREE.SphereGeometry(R0, 32, 16), pearl); nose.scale.set(2.2, 1.25, 1); nose.position.x = L / 2 - R0; g.add(nose);
    const can = new THREE.Mesh(new THREE.SphereGeometry(2.1, 24, 12, 0, 6.3, 0, 1.3), new THREE.MeshStandardMaterial({ color: '#0d1b2a', metalness: .9, roughness: .05, transparent: true, opacity: .3, emissive: '#2a7fff', emissiveIntensity: .15, depthWrite: false }));
    can.scale.set(1.6, .8, 1.15); can.position.set(L / 2 + 1.2, 1.9, 0); can.rotation.z = -.35; g.add(can);
    // иллюминаторы с никами: изогнутая вставка по обшивке на каждом борту, две палубы (верхняя — крупные окна с никами «БИЛЕТ», нижняя — все добрики)
    const Lb = L - 2 * R0 - 3;
    const strip = (upRow, lowRow, side) => { const CW = 1024, CH = 8192;  // CW — вокруг корпуса (низ→верх), CH — вдоль (нос внизу холста)
      const t = canvasTex(CW, CH, (c, w, h) => { c.fillStyle = '#F7F4EC'; c.fillRect(0, 0, w, h);
        const row = (list, cx, per, big) => { const gap = (h - 1750) / per; for (let i = 0; i < per; i++) { const cy = h - 1550 - (i + .5) * gap, nick = list[i], biz = big && i < 10;
          c.fillStyle = nick ? (biz ? '#FFD21F' : '#CFEFFF') : '#2b3a55'; c.beginPath(); c.ellipse(cx, cy, big ? 150 : 110, Math.min(gap * .4, big ? 120 : 60), 0, 0, 7); c.fill(); c.strokeStyle = biz ? '#B8860B' : '#7f9aa8'; c.lineWidth = big ? 10 : 5; c.stroke();
          if (nick) { c.fillStyle = '#14183a'; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = big ? 56 : 30; c.font = `900 ${fs}px Arial`; while (c.measureText(nick).width > (big ? 280 : 210) && fs > 10) { fs--; c.font = `900 ${fs}px Arial`; } if (side < 0) { c.save(); c.translate(cx, cy); c.scale(-1, 1); c.fillText(nick, 0, 0); c.restore(); } else c.fillText(nick, cx, cy); } } };  // борт −z: текстура зеркальная, ники пишем зеркально, чтобы читались
        row(upRow, 800, Math.max(18, upRow.length), true); row(lowRow, 505, Math.max(70, lowRow.length), false);  // нижний ряд выше крыла
        c.save(); c.translate(500, h - 780); c.rotate(Math.PI / 2); if (side < 0) c.scale(-1, 1); c.fillStyle = '#B8860B'; c.font = '900 260px "Arial Black",Arial'; c.textAlign = 'center'; c.fillText('DOBRO ONE', 0, 90); c.restore(); });
      if (side < 0) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; }
      const th = side > 0 ? -1 : Math.PI - 1;  // θ=0 — борт +z, θ растёт вверх
      const m = new THREE.Mesh(new THREE.CylinderGeometry(R0 + .03, R0 + .03, Lb, 24, 1, true, th, 2), new THREE.MeshStandardMaterial({ map: t, metalness: .2, roughness: .35, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .22 }));
      m.position.y = -1.5; hull.add(m); return m; };
    const up = top.map(n => '@' + n.replace(/^@/, '')), low = all.map(n => '@' + n.replace(/^@/, '')).filter(n => !up.includes(n)), half = a => [a.filter((_, i) => i % 2 === 0), a.filter((_, i) => i % 2)];
    const [u1, u2] = half(up), [l1, l2] = half(low); strip(u1, l1, 1); strip(u2, l2, -1);
    // крылья-дельты, кили, двигатели с синим пламенем
    const wing = new THREE.Shape(); wing.moveTo(8, 0); wing.lineTo(-14, 22); wing.lineTo(-20, 22); wing.lineTo(-16, 0); wing.closePath();
    for (const sd of [1, -1]) { const w = new THREE.Mesh(new THREE.ExtrudeGeometry(wing, { depth: .6, bevelEnabled: true, bevelSize: .2, bevelThickness: .2 }), pearl); w.rotation.x = sd * Math.PI / 2; w.position.set(0, -1.6, sd * .3); w.scale.z = sd; g.add(w);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, .4), gold); tip.position.set(-17, -.2, sd * 22.2); g.add(tip);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(9, 9, .45), pearl); fin.position.set(-26, 6, sd * 2.2); fin.rotation.z = .45; fin.rotation.x = sd * -.25; g.add(fin);
      for (const k of [0, 1]) { const ez = sd * (7 + k * 7), e = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 9, 20), matG('#CFD3DA', { metalness: .9, roughness: .3 })); e.rotation.z = Math.PI / 2; e.position.set(-6 - k * 3, -3.4, ez); g.add(e);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(1.3, 7, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); fl.rotation.z = Math.PI / 2; fl.position.set(-14 - k * 3, -3.4, ez); g.add(fl); (g.userData.flames = g.userData.flames || []).push(fl); } }
    const main = new THREE.Mesh(new THREE.ConeGeometry(2.8, 12, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#a8e8ff', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); main.rotation.z = Math.PI / 2; main.position.set(-L / 2 - 6, 0, 0); g.add(main); g.userData.flames.push(main);
    // огни на концах крыльев и шасси (для стоянки)
    for (const [z, c] of [[22.6, '#21E06A'], [-22.6, '#FF2A1A']]) { const l = new THREE.Mesh(new THREE.SphereGeometry(.45, 10, 8), new THREE.MeshBasicMaterial({ color: c })); l.position.set(-17, 1.5, z); g.add(l); }
    const gear = new THREE.Group(); for (const [x, z] of [[24, 0], [-6, 4], [-6, -4], [-12, 4], [-12, -4]]) { const s_ = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 3, 8), gold); s_.position.set(x, -4.6, z); gear.add(s_);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .9, 16), matG('#1c1c1c')); wh.rotation.x = Math.PI / 2; wh.position.set(x, -6.1, z); gear.add(wh); } g.add(gear); g.userData.gear = gear;
    // пилоты в кабине и таблички
    pilots.forEach((p, i) => { const f = person('пилот'); f.scale.setScalar(.55); f.position.set(L / 2 + .9, 1.05, (i ? -1 : 1) * .8); f.rotation.y = Math.PI / 2; g.add(f); });
    g.userData.L = L; return g; }
  function makeRoadster(nick = '') {  // летающий красный родстер без логотипов: водитель-добрик, ник над машиной, реактивные сопла
    const g = new THREE.Group(), c = carBody(g, '#C8102E', 0, 0, 0, 2.4, 'coupe'); c.position.y = -1;
    const d = person(''); d.scale.setScalar(.75); d.position.set(-.2, .7, .5); g.add(d);
    for (const z of [-1.4, 1.4]) { const f = new THREE.Mesh(new THREE.ConeGeometry(.45, 3, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); f.rotation.z = Math.PI / 2; f.position.set(-7, -.4, z); g.add(f); (g.userData.flames = g.userData.flames || []).push(f); }
    if (nick) { const t = canvasTex(512, 96, (x, w, h) => { x.fillStyle = 'rgba(255,210,31,.97)'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 30); x.fill(); x.fillStyle = '#1d2340'; x.textAlign = 'center'; let fs = 46; x.font = `900 ${fs}px Arial`; while (x.measureText(nick).width > w - 40 && fs > 18) { fs--; x.font = `900 ${fs}px Arial`; } x.fillText(nick, w / 2, 64); });
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); sp.scale.set(12, 2.3, 1); sp.position.set(0, 6, 0); sp.renderOrder = 10; g.add(sp); }
    return g; }
  function makeUfo(k = 0) { const u = new THREE.Group(); const body = mesh(new THREE.SphereGeometry(4, 28, 12), ['#C9D1DB', '#E3B8F5', '#B6F0B8'][k % 3], { metalness: .85, roughness: .25, flatShading: false }, u); body.scale.y = .28;
    mesh(new THREE.SphereGeometry(1.7, 20, 12, 0, 6.3, 0, 1.6), '#9FE8FF', { transparent: true, opacity: .75, emissive: '#3fd0ff', emissiveIntensity: .6, flatShading: false }, u, 0, .8, 0);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; mesh(new THREE.SphereGeometry(.28, 8, 6), '#ffe066', { emissive: '#ffcc00', emissiveIntensity: 2 }, u, Math.cos(a) * 3.6, -.15, Math.sin(a) * 3.6); } return u; }
  // ---------- 🎈 дирижабль «С НОВЫМ 2027 ГОДОМ!» летает по кругу над городом ----------
  function addCityBlimp() {
    const b = new THREE.Group(); b.name = 'airship'; world.add(b);
    const hull = mesh(new THREE.SphereGeometry(5, 32, 20), matG('#1E5BC6', { metalness: .3, roughness: .3 }), {}, b); hull.scale.set(3.4, 1, 1);
    mesh(new THREE.SphereGeometry(4.5, 28, 16), matG('#2F6FDD', { metalness: .25, roughness: .35 }), {}, b).scale.set(3.0, .6, .84);
    mesh(new THREE.ConeGeometry(1.2, 3.4, 14), '#FFD21F', {}, b, 18.4, 0, 0).rotation.z = -Math.PI / 2;  // нос
    mesh(box(7, 2.1, 2.8), '#FFFFFF', {}, b, 0, -5.9, 0); mesh(box(7.6, .35, 3.2), '#FFD21F', {}, b, 0, -4.8, 0);  // гондола
    for (let i = -2; i <= 2; i++) mesh(box(.8, .7, .12), '#9ADCF0', { emissive: '#3E7FB0', emissiveIntensity: .35 }, b, i * 1.3, -5.8, 1.42);
    for (const x of [-2.4, 2.4]) for (const z of [-1, 1]) mesh(cyl(.07, .07, 3.4, 6), '#445466', {}, b, x, -3.2, z);
    mesh(box(3.8, 5.4, .28), '#FFD21F', {}, b, -14, 0, 0).rotation.z = -.1; mesh(box(3.8, .28, 6.4), '#FFD21F', {}, b, -14, 0, 0).rotation.z = -.1;  // хвостовые плавники
    for (const z of [-5.5, 5.5]) { const pr = new THREE.Group(); pr.position.set(-10.5, 0, z); b.add(pr); mesh(box(2.8, .32, .1), '#ECEFF1', {}, pr); mesh(box(.32, 2.8, .1), '#ECEFF1', {}, pr); mesh(cyl(.28, .28, .5, 10), '#455A64', {}, pr).rotation.x = Math.PI / 2; spinners.push([pr, t => { pr.rotation.z = t * 9; }, 0]); }  // пропеллеры
    // баннер «С НОВЫМ 2027 ГОДОМ!» + синее сердечко
    const bw = 2048, bh = 420;
    const tex = canvasTex(bw, bh, (c, w, h) => {
      c.fillStyle = '#FFFDF5'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#FFD21F'; c.fillRect(0, 0, w, 26); c.fillRect(0, h - 26, w, 26);
      c.fillStyle = '#1E5BC6'; c.fillRect(0, 26, w, 10); c.fillRect(0, h - 36, w, 10);
      const txt = 'С НОВЫМ 2027 ГОДОМ!';
      c.font = '900 100px "Arial Black",Arial'; const m0 = c.measureText(txt).width, hs = 168, gap = 44, avail = w - 110;
      const fs = Math.min(196, Math.floor(100 * (avail - hs - gap) / m0));
      c.font = '900 ' + fs + 'px "Arial Black",Arial'; c.textBaseline = 'middle'; c.textAlign = 'left';
      const tw = c.measureText(txt).width, x0 = Math.max(24, (w - (tw + gap + hs)) / 2), cy = h / 2 + 8;
      c.fillStyle = '#1d2340'; c.fillText(txt, x0, cy);
      const hx = x0 + tw + gap + hs / 2, hy = cy - 4, s = hs;
      c.save(); c.translate(hx, hy); c.beginPath(); c.moveTo(0, .42 * s); c.bezierCurveTo(-.52 * s, .05 * s, -.58 * s, -.45 * s, -.28 * s, -.48 * s); c.bezierCurveTo(-.12 * s, -.5 * s, 0, -.36 * s, 0, -.24 * s); c.bezierCurveTo(0, -.36 * s, .12 * s, -.5 * s, .28 * s, -.48 * s); c.bezierCurveTo(.58 * s, -.45 * s, .52 * s, .05 * s, 0, .42 * s); c.closePath(); c.fillStyle = '#1E88E5'; c.fill(); c.restore();
    });
    const pm = new THREE.MeshBasicMaterial({ map: tex });
    const pl = new THREE.PlaneGeometry(34, 34 * bh / bw);
    const bn = new THREE.Mesh(pl, pm); bn.position.set(0, -11.6, .06); b.add(bn);
    const bn2 = new THREE.Mesh(pl, pm); bn2.position.set(0, -11.6, -.06); bn2.rotation.y = Math.PI; b.add(bn2);
    for (const x of [-5, 5]) mesh(cyl(.06, .06, 1.4, 6), '#334455', {}, b, x, -7.6, 0);
    // полёт по кругу над горами (гряда на радиусе R+120…R+210, вершины до y=135)
    spinners.push([b, t => { const a = t * .05 + .8, rad = R + 160; b.position.set(Math.cos(a) * rad, 158 + Math.sin(t * .3) * 1.6, Math.sin(a) * rad); b.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); b.rotation.z = Math.sin(t * .3) * .025; }, 0]);
  }
  addCityBlimp();
  return { tree: NY, winter: !!data.winter, PS, kfig, fliers, animal, makeLiner, makeUfo, makeRoadster, FLAG_DRAW, traffic, crowd, person, scene, sun, world, residents: out, landmarks: lmTops, centers, update, R, dropsActive: () => drops.some(g_ => g_.userData.drop.u < 1) };
}
