/* «Новая графика» поверх настоящего Доброго мира (index.html?ng): мир, дома, ники, игры и мультиплеер остаются,
   меняется вид — небо, свет, горы, фото-асфальт/плитка/газон, деревья-импосторы, фото-фасады обычных домов,
   реалистичный персонаж (MPFB/MakeHuman, CC0) и суперкар у игрока, звук улицы, шагов и мотора. */
import { Sky } from './jsm/objects/Sky.js';
import { GLTFLoader } from './jsm/loaders/GLTFLoader.js';
import { clone as skClone } from './jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from './jsm/utils/BufferGeometryUtils.js';
import { photoMat, boxM, setLite } from './demo/facades.js';
import * as SND from './demo/audio.js';

const T = './lib/demo/tex/', M = './lib/demo/models/';
export const PEOPLE = [['man', '🧥', 'Куртка'], ['man_tee', '👕', 'Футболка'], ['man_suit', '🤵', 'Костюм'], ['man_shirt', '👔', 'Рубашка'], ['woman', '👚', 'Джинсы'], ['woman_sport', '🏃‍♀️', 'Спорт'], ['woman_elegant', '👗', 'Деловой']];

export async function upgrade({ THREE, W, renderer, LITE, mobile, getWalk, getCam }) {
  const { scene } = W, world = W.world, tl = new THREE.TextureLoader(), gl = new GLTFLoader();
  setLite(!!(mobile || LITE)); const MOB_ = !!(mobile || LITE);
  const MOB = !!(mobile || LITE);
  const tex = (p, srgb, rep) => { const t = tl.load(T + p); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MOB ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.repeat.set(rep, rep); return t; };

  /* ---------- небо, свет, туман ---------- */
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = MOB_ ? .8 : .9; if (MOB_) renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  const sky = new Sky(); sky.scale.setScalar(6000); scene.add(sky); scene.background = null;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 13), THREE.MathUtils.degToRad(248));
  const su = sky.material.uniforms; su.turbidity.value = 7; su.rayleigh.value = 2.2; su.mieCoefficient.value = .008; su.mieDirectionalG.value = .9; su.sunPosition.value.copy(sunDir);
  { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), s2 = new Sky(); s2.scale.setScalar(1000); es.add(s2);   /* отражения неба и на телефоне: без них стены при низком солнце чёрные */
    for (const k in su) s2.material.uniforms[k].value = su[k].value && su[k].value.clone ? su[k].value.clone() : su[k].value; scene.environment = pm.fromScene(es, 0, .1, 1000).texture; scene.environmentIntensity = MOB ? .45 : .45; pm.dispose(); }
  if (scene.fog) { scene.fog.color.set(0xe6d3b8); }   /* тёплая дымка вечера */
  scene.traverse(o => { if (o.isHemisphereLight) { o.intensity = MOB ? .5 : .38; o.color.set(0xbcd2f0); o.groundColor.set(0x5a4630); } });
  W.sun.color.set(0xffbf78); W.sun.intensity = 4.2; W.sun.position.copy(sunDir).multiplyScalar(220);
  scene.traverse(o => { if (o.isDirectionalLight && o !== W.sun) o.intensity = .35; });

  /* ---------- горы Алатау вокруг острова ---------- */
  { const R = W.R, hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    const rid = (x, y) => { let s = 0, a = .55, f = 1; for (let i = 0; i < 6; i++) { s += a * (1 - Math.abs(vn(x * f, y * f) * 2 - 1)) ** 2; f *= 2.05; a *= .5; } return s; };
    const N = 720, rows = 36, R0 = R * 2.8, R1 = R * 5, pos = [], col = [], idx = [], c = new THREE.Color(), rock = new THREE.Color(0x6e6b69), forest = new THREE.Color(0x3b4f36), snow = new THREE.Color(0xf4f7fb);
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, t = j / rows, r = R0 + (R1 - R0) * t;
      const south = .45 + .55 * Math.max(0, Math.cos(a - 4.2)) ** 1.5;   /* выше всего — с юга, как в Алматы */
      const h = Math.max(0, rid(Math.cos(a) * 9, Math.sin(a) * 9 + t * 2) * Math.sin(t * Math.PI) ** .8 * R * .75 * south - 10);
      pos.push(Math.cos(a) * r, h - 30, Math.sin(a) * r); const k = h / (R * .75); c.copy(forest).lerp(rock, Math.min(1, k * 3)).lerp(snow, Math.min(1, Math.max(0, (k - .38) * 5))); col.push(c.r, c.g, c.b); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.frustumCulled = false; scene.add(m); }

  /* ---------- земля, улицы, тротуары ---------- */
  const img = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const asph = await img(T + 'acg/Asphalt031_Color.jpg');
  const roadCanvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if (asph) for (let y = 0; y < h; y += w) g.drawImage(asph, 0, y, w, w); else { g.fillStyle = '#4a4f57'; g.fillRect(0, 0, w, h); }
    g.fillStyle = 'rgba(30,32,36,.25)'; g.fillRect(0, 0, w, h); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MOB ? 2 : 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const conc = tex('concrete_pavement_02_diff.jpg', true), concN = MOB ? null : tex('concrete_pavement_02_nor.jpg');
  const grass = tex('aerial_grass_rock_Diffuse.jpg', true), grassN = MOB ? null : tex('aerial_grass_rock_nor_gl.jpg');
  world.traverse(o => {
    if (!o.isMesh) return; const p = o.geometry.parameters || {}, m = o.material;
    if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - W.R) < .01) {            /* остров: газон */
      const g = grass.clone(); g.needsUpdate = true; g.repeat.set(W.R / 5, W.R / 5); o.material = W.winter ? new THREE.MeshStandardMaterial({ normalMap: grassN, color: 0xeef3f7, roughness: .9 }) : new THREE.MeshStandardMaterial({ map: g, normalMap: grassN, color: 0xb9cba0, roughness: 1 });  /* зима: снежный остров */
      if (grassN) { o.material.normalMap = grassN.clone(); o.material.normalMap.needsUpdate = true; o.material.normalMap.repeat.set(W.R / 5, W.R / 5); } }
    if (o.isInstancedMesh && o.geometry.type === 'PlaneGeometry' && p.width === 6 && p.height === 27) {   /* проезжая часть: фото-асфальт + разметка */
      const t = roadCanvas(256, 1152, (g, w, h) => { g.fillStyle = '#f2efe4'; for (let y = 16; y < h; y += 128) g.fillRect(w / 2 - 3, y, 6, 70); g.fillStyle = 'rgba(242,239,228,.85)'; g.fillRect(4, 0, 5, h); g.fillRect(w - 9, 0, 5, h); });
      o.material = new THREE.MeshStandardMaterial({ map: t, roughness: .92 }); }
    if (o.isInstancedMesh && o.geometry.type === 'PlaneGeometry' && p.width === 9 && p.height === 9) {    /* перекрёсток с зебрами */
      const t = roadCanvas(384, 384, (g, w, h) => { g.fillStyle = '#f2efe4'; for (let i = 0; i < 7; i++) { const q = 70 + i * 36; g.fillRect(q, 10, 20, 48); g.fillRect(q, h - 58, 20, 48); g.fillRect(10, q, 48, 20); g.fillRect(w - 58, q, 48, 20); } });
      o.material = new THREE.MeshStandardMaterial({ map: t, roughness: .92 }); }
    if (o.isInstancedMesh && o.geometry.type === 'BoxGeometry' && p.width === 9 && p.depth === 27) {      /* тротуары: плитка */
      const c = conc.clone(); c.needsUpdate = true; c.repeat.set(3, 9); o.material = new THREE.MeshStandardMaterial({ map: c, roughness: .9, color: 0xd8d4cc }); }
    if (o.isInstancedMesh && o.geometry.type === 'BoxGeometry' && p.width === 9 && p.depth === 9 && m.color && m.color.getHexString() === '4a4f57') o.material = new THREE.MeshStandardMaterial({ color: 0x3b3e44, roughness: .95 });
  });

  /* ---------- деревья: старые конусы → фотореалистичные импосторы (рендер Poly Haven в Blender) ---------- */
  { const trunks = [], hide = []; const mat4 = new THREE.Matrix4(), pp = new THREE.Vector3(), qq = new THREE.Quaternion(), ss = new THREE.Vector3();
    world.traverse(o => { if (!o.isInstancedMesh) return; const p = o.geometry.parameters || {}, t = o.geometry.type;
      if (t === 'CylinderGeometry' && p.radiusTop === .2 && p.radiusBottom === .3 && p.height === 1.2) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mat4); mat4.decompose(pp, qq, ss); trunks.push([pp.x, pp.z, ss.x]); } hide.push(o); }
      if ((t === 'ConeGeometry' && (p.radius === 1.3 || p.radius === 1)) || (t === 'IcosahedronGeometry' && p.radius === 1.4)) hide.push(o); });
    hide.forEach(o => o.visible = false);
    const mk = (file, list, Wd, H) => { if (!list.length) return; const t = tl.load(T + 'trees/' + file); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0x555555, alphaTest: .45, side: THREE.DoubleSide, roughness: .9 }), g1 = new THREE.PlaneGeometry(Wd, H);   /* лёгкая подсветка: плоскости не темнеют сбоку */ g1.translate(0, H / 2, 0);
      const geo = mergeGeometries([g1, g1.clone().rotateY(Math.PI / 2)]), im = new THREE.InstancedMesh(geo, m, list.length), e = new THREE.Euler();
      list.forEach(([x, z, s], i) => im.setMatrixAt(i, mat4.compose(pp.set(x, 0, z), qq.setFromEuler(e.set(0, (x * 13.1 + z * 7.7) % 6.28, 0)), ss.setScalar(s)))); im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); world.add(im); };
    const big = trunks.filter((_, i) => i % 3); mk('island_tree_02.png', big, 8.5, 6.9);
    { const t = tl.load(T + 'trees/island_tree_02_top.png'); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(8, 8); g.rotateX(-Math.PI / 2); g.translate(0, 5.2, 0);   /* крона сверху: на общем плане дерево, а не «звёздочка» */
      const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0x444444, alphaTest: .45, side: THREE.DoubleSide, roughness: .9 }), big.length), e = new THREE.Euler();
      big.forEach(([x, z, s_], i) => im.setMatrixAt(i, mat4.compose(pp.set(x, 0, z), qq.setFromEuler(e.set(0, (x * 13.1 + z * 7.7) % 6.28, 0)), ss.setScalar(s_)))); im.castShadow = true; im.computeBoundingSphere(); world.add(im); } mk('searsia.png', trunks.filter((_, i) => !(i % 3)), 6, 3); }

  /* ---------- обычные дома: фото-фасады (дома по личным заказам — цвет, этажи, бассейн и т.п. — не трогаем) ---------- */
  { const walls = [photoMat('Facade018A', 'Facade018', 9), photoMat('Facade019A', 'Facade019', 9), photoMat('Facade020A', 'Facade020', 10)], roofM = new THREE.MeshStandardMaterial({ color: 0x8e4632, roughness: .75, flatShading: true }),
      doorM = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: .6 }), parts = new Map(), add = (geo, mat, m4) => { geo.applyMatrix4(m4); if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(geo); };
    const plain = o => o.r.kind === 'дом' && !Object.keys(o.r.details || {}).some(k => ['color', 'floors', 'big', 'extras', 'zebra', 'title', 'winner', 'blimp', 'biz', 'castle'].includes(k));
    let n = 0;
    for (const o of W.residents) { if (!plain(o)) continue; const g = o.g, ry = g.rotation.y; g.rotation.y = 0; g.updateMatrixWorld(true);
      const b = new THREE.Box3(), h = o.top.y - .6; g.traverse(x => { if (x.isMesh && x !== g.userData.door) { const bb = new THREE.Box3().setFromObject(x); if (bb.max.y <= h + .3) b.union(bb); } });
      g.rotation.y = ry; g.updateMatrixWorld(true); if (b.isEmpty()) continue;
      const sz = b.getSize(new THREE.Vector3()), w = Math.max(5, sz.x + .2), d = Math.max(5, sz.z + .2), H = Math.max(6, h + .2);
      g.traverse(x => { if (x.isMesh && x !== g.userData.door) { const bb = new THREE.Box3().setFromObject(x); if (bb.max.y <= h + .3) x.visible = false; } });
      const m4 = new THREE.Matrix4().compose(new THREE.Vector3(g.position.x, 0, g.position.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
      const body = boxM(w, H, d, 9); body.translate(0, H / 2, 0); add(body, walls[o.r.id % 3], m4);
      const rg = new THREE.ConeGeometry(1, 1, 4, 1); rg.rotateY(Math.PI / 4); rg.translate(0, .5, 0); rg.scale((w + .8) / Math.SQRT2, Math.min(w, d) * .32, (d + .8) / Math.SQRT2); rg.translate(0, H, 0); rg.deleteAttribute('uv'); add(rg.toNonIndexed(), roofM, m4);
      const dg = new THREE.BoxGeometry(1.1, 2.1, .15); dg.translate(0, 1.15, d / 2 + .05); dg.deleteAttribute('uv'); add(dg.toNonIndexed(), doorM, m4); n++; }
    for (const [mat, geos] of parts) { const fix = geos.map(g => { const x = g.index ? g.toNonIndexed() : g; if (!x.attributes.uv) x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); return x; });
      const mm = new THREE.Mesh(mergeGeometries(fix), mat); mm.castShadow = mm.receiveShadow = true; world.add(mm); }
    console.log('[ng] фото-фасадов', n); }

  /* ---------- поток машин: 327 реалистичных машин инстансами (≈9 вызовов отрисовки на все) ---------- */
  const TR = W.traffic || []; let trafficIM = null;
  if (TR.length) { const src = (await gl.loadAsync(M + 'hero/supercar_xs.glb')).scene; src.updateMatrixWorld(true);
    const byMat = new Map(); src.traverse(o => { if (!o.isMesh) return; const k = o.material.name; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a); if (!byMat.has(k)) byMat.set(k, { m: o.material, g: [] }); byMat.get(k).g.push(g.index ? g.toNonIndexed() : g); });
    const tmpB = new THREE.Box3(); for (const v of byMat.values()) for (const g of v.g) { g.computeBoundingBox(); tmpB.union(g.boundingBox); }
    const sz = tmpB.getSize(new THREE.Vector3()), ctr = tmpB.getCenter(new THREE.Vector3()), fix = new THREE.Matrix4().makeTranslation(-ctr.x, -tmpB.min.y, -ctr.z); if (sz.x > sz.z) fix.premultiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    const PAL = [0xf2f2f2, 0x15171b, 0xb9bdc2, 0x1d3557, 0x8c1c1c, 0x5b6770, 0xe8e1d0, 0x2b2d31, 0xc9a227].map(c => new THREE.Color(c));
    trafficIM = []; for (const [k, v] of byMat) { const geo = mergeGeometries(v.g); geo.applyMatrix4(fix); const mat = v.m.clone(); if (/^Paint/.test(k)) { mat.color.set(0xffffff); mat.roughness = .2; mat.metalness = .45; }
      const im = new THREE.InstancedMesh(geo, mat, TR.length); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; if (/^Paint/.test(k)) TR.forEach((_, i) => im.setColorAt(i, PAL[i % PAL.length])); world.add(im); trafficIM.push(im); }
    for (const q of TR) { q.c.traverse(o => { if (o.isMesh) o.visible = false; }); q.ngP = q.c.getWorldPosition(new THREE.Vector3()); q.ngH = q.c.rotation.y; } }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _y = new THREE.Vector3(0, 1, 0);
  const grid = new Map(), _z = new THREE.Vector3(0, 0, 0);
  function trafficTick() { if (!trafficIM) return; for (let i = 0; i < TR.length; i++) { const q = TR[i]; q.c.getWorldPosition(_p); const dx = _p.x - q.ngP.x, dz = _p.z - q.ngP.z;
      if (dx * dx + dz * dz > 1e-4) q.ngH = Math.atan2(dx, dz); q.ngP.copy(_p);
      /* машины потока не уступают друг другу на перекрёстках: вторую в «сцепке» прячем, пока не разъедутся. shortcut: прячем, а не тормозим — если надо честно, уступку делать в world.js traffic */
      const key = Math.round(_p.x / 5) + ',' + Math.round(_p.z / 5); let hit = false;
      for (let ox = -1; ox <= 1 && !hit; ox++) for (let oz = -1; oz <= 1 && !hit; oz++) { const L = grid.get((Math.round(_p.x / 5) + ox) + ',' + (Math.round(_p.z / 5) + oz)); if (L) for (const o of L) { const d2 = (o.x - _p.x) ** 2 + (o.z - _p.z) ** 2; if (d2 < 9 || (d2 < 30 && Math.abs(Math.sin(o.h - q.ngH)) > .5)) { hit = true; break; } } }  /* поперёк (на перекрёстке) — шире, встречные полосы не трогаем */
      if (!hit) { const L = grid.get(key); const e_ = { x: _p.x, z: _p.z, h: q.ngH }; L ? L.push(e_) : grid.set(key, [e_]); }
      _m.compose(_p, _q.setFromAxisAngle(_y, q.ngH), hit ? _z : _s); for (const im of trafficIM) im.setMatrixAt(i, _m); }
    grid.clear(); for (const im of trafficIM) im.instanceMatrix.needsUpdate = true; }

  /* ---------- фонари: шар на палке → современный уличный фонарь ---------- */
  { const pos = []; const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), qq = new THREE.Quaternion(), ss = new THREE.Vector3();
    world.traverse(o => { if (!o.isInstancedMesh) return; const p = o.geometry.parameters || {};
      if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === .07 && p.radiusBottom === .1 && p.height === 3.6) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.decompose(v, qq, ss); pos.push([v.x, v.z]); } o.visible = false; }
      if (o.geometry.type === 'SphereGeometry' && p.radius === .3 && o.material.emissive && o.material.emissive.getHex() === 0xffd86b) o.visible = false; });
    if (pos.length) { const pole = new THREE.CylinderGeometry(.06, .1, 6, 8); pole.translate(0, 3, 0); const head = new THREE.CylinderGeometry(.42, .32, .18, 12); head.translate(0, 6.05, 0); const base = new THREE.CylinderGeometry(.16, .2, .5, 8); base.translate(0, .25, 0);
      const metal = mergeGeometries([pole, base, head].map(g => { g.deleteAttribute('uv'); return g.toNonIndexed(); })), lens = new THREE.CircleGeometry(.3, 12); lens.rotateX(Math.PI / 2); lens.translate(0, 5.95, 0);
      const put = (geo, mat, cast) => { const im = new THREE.InstancedMesh(geo, mat, pos.length); pos.forEach(([x, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, 0, z))); im.castShadow = cast; im.computeBoundingSphere(); world.add(im); };
      put(metal, new THREE.MeshStandardMaterial({ color: 0x2f343a, roughness: .45, metalness: .7 }), true); put(lens, new THREE.MeshStandardMaterial({ color: 0xfff4e0, emissive: 0xffe2b0, emissiveIntensity: 1.3 }), false); } }

  /* ---------- особые здания и ориентиры: фото-фактура (трипланар) в их собственном цвете — форма и смысл те же ---------- */
  { const plaster = tex('beige_wall_001_Diffuse.jpg', true), concrete = tex('concrete_wall_003_Diffuse.jpg', true), done = new Set();
    const tri = (m, t, S, gain) => { m.onBeforeCompile = sh => { sh.uniforms.tTri = { value: t };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTP; varying vec3 vTN;')
          .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_INSTANCING\n vTP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);\n#else\n vTP = (modelMatrix * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(modelMatrix) * objectNormal);\n#endif');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tTri; varying vec3 vTP; varying vec3 vTN;')
          .replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 bw = abs(normalize(vTN)); bw = pow(bw, vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
            vec3 tx = texture2D(tTri, vTP.zy / ${S.toFixed(1)}).rgb * bw.x + texture2D(tTri, vTP.xz / ${S.toFixed(1)}).rgb * bw.y + texture2D(tTri, vTP.xy / ${S.toFixed(1)}).rgb * bw.z;
            diffuseColor.rgb *= tx * ${gain.toFixed(2)}; }`); };
      m.customProgramCacheKey = () => 'tri' + S + gain + t.uuid; m.flatShading = false; m.roughness = Math.max(m.roughness ?? .8, .7); m.needsUpdate = true; };
    const skip = o => o.userData.ng || o.isSprite || o.isPoints || o.isSkinnedMesh;
    let n = 0;
    world.traverse(o => { if (!o.isMesh || skip(o)) return; const m = o.material; if (!m || Array.isArray(m) || done.has(m) || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return;
      if (m.map || m.transparent || (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > .05) || m.metalness > .5 || m.vertexColors) return;
      let anc = o, ng = false; while (anc) { if (anc.userData && anc.userData.ng) { ng = true; break; } anc = anc.parent; } if (ng) return;
      const hsl = {}; m.color.getHSL(hsl); const light = hsl.l > .55 && hsl.s < .6;
      tri(m, light ? plaster : concrete, light ? 2.5 : 3.2, light ? 1.25 : 1.6); done.add(m); n++; });
    console.log('[ng] фактура на материалах', n); }

  renderer.shadowMap.needsUpdate = true;

  /* ---------- игрок: реалистичный персонаж и суперкар ---------- */
  const AN = { idle: 'Idle_Loop', walk: 'Walk_Loop', run: 'Jog_Fwd_Loop' };
  let CHAR = localStorage.getItem('dc_char'); if (!PEOPLE.some(p => p[0] === CHAR)) CHAR = 'man';
  const gltfCache = {}; const loadChar = async k => { const g = await (gltfCache[k] ??= gl.loadAsync(M + 'people2/' + k + (MOB ? '_m' : '') + '.glb')), o = skClone(g.scene);
    o.traverse(m => { if (!m.isMesh) return; m.material = m.material.clone(); const mt = m.material, n = mt.name; mt.transparent = false; mt.depthWrite = true;
      mt.alphaTest = /eyebrow|eyelash|ponytail|short|bob|afro|long/.test(n) ? .35 : /suit|shoes/.test(n) ? .5 : 0; mt.side = /eyebrow|eyelash|ponytail|short|bob|afro|long/.test(n) ? THREE.DoubleSide : THREE.FrontSide;
      if (/female_casualsuit01/.test(n)) { mt.map = null; mt.color.set(0x2f5d8a); } m.castShadow = true; m.frustumCulled = false; });
    const mixer = new THREE.AnimationMixer(o), acts = {}; for (const [a, c] of Object.entries(AN)) { const cl = g.animations.find(x => x.name === c); if (cl) acts[a] = mixer.clipAction(cl); }
    return { o, mixer, acts, cur: '' }; };
  let carSrc = null; const loadCar = async () => carSrc ??= (await gl.loadAsync(M + 'hero/' + (MOB ? 'supercar_m' : 'supercar_lod') + '.glb')).scene;
  let me = null, meFor = null, car = null, carFor = null, last = new THREE.Vector3(), stepT = 0, loading = false;
  const setA = (c, n) => { if (c.cur === n || !c.acts[n]) return; const nx = c.acts[n], pv = c.acts[c.cur]; nx.reset().play(); if (pv) pv.crossFadeTo(nx, .25, false); c.cur = n; };
  const hideOld = (p, v) => p.traverse(x => { if (x.isMesh && !x.userData.ng) x.visible = v; });
  async function attachMe(p) { loading = true; const c = await loadChar(CHAR); loading = false; const k = 1 / (p.scale.x || 1); c.o.scale.setScalar(k); c.o.traverse(x => x.userData.ng = 1); p.add(c.o); hideOld(p, false); me = c; meFor = p; setA(me, 'idle'); }
  function detachMe() { if (!me) return; meFor.remove(me.o); me = null; meFor = null; }
  async function attachCar(p) { loading = true; const src = await loadCar(); loading = false; const o = src.clone(true);
    const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()); if (sz.x > sz.z) o.rotation.y = Math.PI / 2; const b2 = new THREE.Box3().setFromObject(o), c = b2.getCenter(new THREE.Vector3()); o.position.set(-c.x, -b2.min.y, -c.z);
    const w = new THREE.Group(); w.add(o); w.scale.setScalar(1 / (p.scale.x || 1)); w.traverse(x => { x.userData.ng = 1; if (x.isMesh) { x.castShadow = true; if (/^Paint/.test(x.material.name)) { x.material = x.material.clone(); x.material.color.set(0xf2c230); } } });
    p.add(w); hideOld(p, false); car = w; carFor = p; }
  function detachCar() { if (!car) return; carFor.remove(car); hideOld(carFor, true); car = null; carFor = null; }

  /* ---------- добрики рядом с игроком: 6 реалистичных моделей переходят к ближайшим (остальные — прежние фигурки) ---------- */
  const crowd = W.crowd || [];
  for (const c of crowd) c.g.traverse(x => { if (x.isMesh) x.visible = false; });
  for (const o of W.residents) if (o.p) o.p.traverse(x => { if (x.isMesh && !x.userData.ng) x.visible = false; });
  const pool = [], stageFigs = []; let poolT = 0;
  (async () => { const kinds = PEOPLE.map(p => p[0]).filter(k => k !== CHAR).sort(() => Math.random() - .5).slice(0, MOB ? 2 : 3);
    for (let i = 0; i < (MOB ? 5 : 8); i++) { const c = await loadChar(kinds[i % kinds.length]); c.o.visible = false; c.o.traverse(x => x.userData.ng = 1); world.add(c.o); setA(c, 'idle'); c.acts.idle && c.acts.idle.setDuration(2 + i * .13); pool.push({ c, p: null }); } })();
  const focus = new THREE.Vector3(), ray = new THREE.Vector3();
  function poolTick(dt, me_) { for (const s_ of pool) s_.c.mixer.update(dt); for (const c of stageFigs) c.mixer.update(dt);
    if (me_) focus.copy(me_.position); else { const cam = getCam && getCam(); if (cam) { cam.getWorldDirection(ray); const t = ray.y < -.05 ? -cam.position.y / ray.y : 60; focus.copy(cam.position).addScaledVector(ray, Math.min(t, 140)); } }
    for (const s_ of pool) if (s_.t) { if (s_.t.walker) { const g = s_.t.g; g.getWorldPosition(_p); const dx = _p.x - s_.lp.x, dz = _p.z - s_.lp.z; if (dx * dx + dz * dz > 1e-5) s_.c.o.rotation.y = Math.atan2(dx, dz); s_.lp.copy(_p); s_.c.o.position.set(_p.x, 0, _p.z); } }
    poolT -= dt; if (poolT > 0) return; poolT = .6;
    const cand = [...W.residents.filter(o => o.p && o.p !== me_ && o.p.parent).map(o => ({ g: o.p, walker: false })), ...crowd.map(c => ({ g: c.g, walker: true, key: c }))]
      .map(t => { t.g.getWorldPosition(_p); return [t, _p.distanceTo(focus)]; }).filter(([, d]) => d < 60).sort((a, b) => a[1] - b[1]).slice(0, pool.length).map(([t]) => t);
    const same = (a, b) => a && b && a.g === b.g;
    for (const s_ of pool) if (s_.t && !cand.some(t => same(t, s_.t))) { s_.t = null; s_.c.o.visible = false; }
    for (const t of cand) { if (pool.some(s_ => same(s_.t, t))) continue; const s_ = pool.find(s_ => !s_.t); if (!s_) break; s_.t = t; s_.lp = t.g.getWorldPosition(new THREE.Vector3()); s_.c.o.visible = true;
      setA(s_.c, t.walker ? 'walk' : 'idle'); if (!t.walker) { s_.c.o.position.set(s_.lp.x, 0, s_.lp.z); s_.c.o.rotation.y = t.g.rotation.y; } } }
  const freePool = () => {};

  /* ---------- фигурки вне домов (мэр, помощник, сцена) → реалистичные люди; остальные мультяшные фигурки прячем ---------- */
  (async () => { const resP = new Set(W.residents.map(o => o.p)), crowdG = new Set((W.crowd || []).map(c => c.g)), figs = [];
    world.traverse(o => { if (o.isGroup && o.userData && o.userData.head && o.userData.L1 && !resP.has(o) && !crowdG.has(o)) figs.push(o); });
    const kinds = ['man_suit', 'man', 'woman_elegant', 'man_tee', 'woman', 'man_shirt'];
    for (const [i, f] of figs.entries()) { f.traverse(x => { if (x.isMesh) x.visible = false; }); if (i >= (MOB ? 6 : 12)) continue;
      const c = await loadChar(i === 0 ? 'man_suit' : kinds[i % kinds.length]); const k = 1 / (f.scale.x || 1); c.o.scale.setScalar(k); c.o.traverse(x => x.userData.ng = 1); f.add(c.o);
      setA(c, 'idle'); stageFigs.push(c); }
    console.log('[ng] фигурок заменено', Math.min(figs.length, MOB ? 6 : 12), 'из', figs.length); })();

  /* ---------- звук ---------- */
  addEventListener('pointerdown', () => SND.start()); addEventListener('keydown', () => SND.start());
  SND.setRadio(false);   /* у карты своя музыка — радио не дублируем */

  /* ---------- каждый кадр: анимация, звук, столкновения с машинами потока ---------- */
  /* ---------- столкновения: здания добриков и крупные постройки — коробки; изнутри выйти можно ---------- */
  { const boxes = [], resG = new Set(W.residents.map(o => o.g)), tmp = new THREE.Box3();
    const addBox = (o, shrink) => { tmp.setFromObject(o); if (tmp.isEmpty()) return; const sx = tmp.max.x - tmp.min.x, sz = tmp.max.z - tmp.min.z, sy = tmp.max.y - tmp.min.y; if (sx > 140 || sz > 140 || sy < 1.6 || (sx < 1.2 && sz < 1.2)) return;
      boxes.push([tmp.min.x + shrink, tmp.min.z + shrink, tmp.max.x - shrink, tmp.max.z - shrink, tmp.max.y]); };
    for (const o of W.residents) addBox(o.g, .5);
    for (const c of world.children) if (!resG.has(c) && c.isGroup && !c.userData.ng) addBox(c, .6);
    const inside = (x, z, b, m) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m;
    window.__ngBlock = (nx, nz, x, z, car) => { const m = car ? 1.2 : .35; for (const b of boxes) if (inside(nx, nz, b, m) && !inside(x, z, b, m)) return true; return false; };
    /* камера не залезает в здания: укорачиваем плечо до первого препятствия */
    window.__ngCamClip = (tg, want) => { const d = want.clone().sub(tg), L = d.length(); for (let t = .5; t <= L; t += .35) { const q = tg.clone().addScaledVector(d, t / L);
        for (const b of boxes) if (q.y < b[4] && inside(q.x, q.z, b, .25) && !inside(tg.x, tg.z, b, 0)) return tg.clone().addScaledVector(d, Math.max(.9, t - .5) / L); } return want; };
    window.__ngCam = true; console.log('[ng] препятствий', boxes.length); }

  window.__ngState = () => { const wp = me && me.o.getWorldPosition(new THREE.Vector3()); let vis = 0, all = 0; me && me.o.traverse(x => { if (x.isMesh) { all++; let v = true, q = x; while (q) { if (!q.visible) v = false; q = q.parent; } if (v) vis++; } }); return { me: !!me, car: !!car, loading, wp: wp && wp.toArray().map(v => +v.toFixed(1)), vis, all, pool: pool.filter(s_ => s_.t).length, poolN: pool.length, parentInScene: !!(meFor && meFor.parent) }; };
  let tPrev = performance.now();
  (function tick() { requestAnimationFrame(tick); const now = performance.now(), dt = Math.min(.05, (now - tPrev) / 1000); tPrev = now;
    const walk = getWalk(), p = walk && walk.o && walk.o.p, inCar = !!(walk && walk.taxi);
    trafficTick();
    if (!walk) { detachMe(); detachCar(); poolTick(dt, null); SND.engine(false); return; }
    poolTick(dt, walk.o.p);
    if (inCar) { if (me) detachMe(); if (carFor !== p && !loading) { detachCar(); attachCar(p); } }
    else { if (car) detachCar(); if (meFor !== p && !loading) { detachMe(); attachMe(p); } }
    const v = last.distanceTo(p.position) / Math.max(dt, 1e-3); last.copy(p.position);
    if (me) { setA(me, v > 3.2 ? 'run' : v > .25 ? 'walk' : 'idle'); me.mixer.update(dt); if (v > .25) { stepT += dt; if (stepT > (v > 3.2 ? .3 : .5)) { stepT = 0; SND.step(v > 3.2); } } }
    SND.engine(inCar, v, inCar && v > .5 ? .6 : 0);
    /* машины потока не проезжают сквозь игрока: отталкиваем игрока от ближайших */
    const r0 = inCar ? 2.4 : .8; for (const q of W.traffic || []) { const c = q.c.position, dx = p.position.x - c.x, dz = p.position.z - c.z, d = Math.hypot(dx, dz); if (d < r0 + 1.6 && d > .01) { const k = (r0 + 1.6 - d) / d; p.position.x += dx * k; p.position.z += dz * k; } }
  })();

  /* ---------- кнопка выбора персонажа в прогулке ---------- */
  { const st = document.createElement('style'); st.textContent = `#ngP{position:fixed;right:10px;top:calc(240px + env(safe-area-inset-top));z-index:31;display:none;border:0;border-radius:50%;width:46px;height:46px;background:rgba(14,22,34,.7);color:#fff;font-size:22px}
    body.walking #ngP{display:block}#ngD{border:0;border-radius:18px;padding:14px;max-width:min(92vw,380px);font:15px system-ui}#ngD .g{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}
    #ngD .g button{border:0;border-radius:12px;padding:8px 2px;background:#eef2f7;font:700 11px system-ui}#ngD .g button span{display:block;font-size:24px}#ngD .g button.on{background:#ffd23f}#ngD .x{border:0;border-radius:10px;padding:8px 14px;background:#ffd23f;font:800 14px system-ui}`;
    document.head.appendChild(st);
    const b = document.createElement('button'); b.id = 'ngP'; b.textContent = '👤'; b.setAttribute('aria-label', 'Выбрать персонажа'); document.body.appendChild(b);
    const d = document.createElement('dialog'); d.id = 'ngD'; document.body.appendChild(d);
    const draw = () => { d.innerHTML = `<b>👤 Твой персонаж</b><div class="g">${PEOPLE.map(([k, e, t]) => `<button data-c="${k}" class="${k === CHAR ? 'on' : ''}"><span>${e}</span>${t}</button>`).join('')}</div>
      <p style="font-size:12px;color:#667;margin:4px 0 10px">Новая графика: реалистичные люди, суперкар, звук улицы. <a href="?ng=0">Вернуть обычную</a></p><button class="x">Готово</button>`; };
    b.onclick = () => { draw(); d.showModal(); };
    d.onclick = e => { const c = e.target.closest('[data-c]'); if (c) { CHAR = c.dataset.c; localStorage.setItem('dc_char', CHAR); if (meFor) { const p = meFor; detachMe(); attachMe(p); } draw(); } if (e.target.classList.contains('x')) d.close(); }; }

  return { PEOPLE, setChar: k => { CHAR = k; localStorage.setItem('dc_char', k); if (meFor) { const p = meFor; detachMe(); attachMe(p); } }, getChar: () => CHAR, SND };
}
