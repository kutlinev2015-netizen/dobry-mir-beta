/* Процедурные здания с PBR-фасадами для демо-квартала.
   Окна, рамы, балконы, кондиционеры, деревья и фонари — InstancedMesh (по 1 вызову отрисовки на тип). */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from '../jsm/utils/BufferGeometryUtils.js';

const T = './lib/demo/tex/';
const tl = new THREE.TextureLoader();
function tex(name, srgb) { const t = tl.load(T + name); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LITE ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
export function wallMat(name, tint, tile = 3) {
  const m = new THREE.MeshStandardMaterial({ map: tex(name + '_Diffuse.jpg', true), roughnessMap: tex(name + '_Rough.jpg'), normalMap: tex(name + '_nor_gl.jpg'), color: tint, roughness: 1 });
  m.userData.tile = tile; return m;
}
/* UV коробки в метрах: текстура повторяется каждые tile м, а не растягивается */
export function boxM(w, h, d, tile = 3) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
  return g;
}

const SHOPS = [['АПТЕКА', '#1f9d55'], ['КОФЕ', '#7b4a2a'], ['ПРОДУКТЫ', '#c0392b'], ['ПЕКАРНЯ', '#d68910'], ['КНИГИ', '#2e5c8a'], ['ЦВЕТЫ', '#b03a7a'], ['ДОБРО-МАРКЕТ', '#e0a800'], ['ОПТИКА', '#34495e'], ['СПОРТ', '#16a085'], ['ЧАЙХАНА', '#a0522d']];
function signTex(text, bg) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, 512, 96); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(0, 0, 512, 10);
  c.fillStyle = '#fff'; c.font = '800 56px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 52);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* фотофасады ambientCG (CC0): дневной цвет + карта свечения окон для ночи */
const NIGHT = []; let LITE = false; export function setLite(v) { LITE = v; }
export function photoMat(id, glow, tile = 13, tint = 0xffffff) {
  const T2 = 'acg/' + id + '_', m = LITE ? new THREE.MeshStandardMaterial({ map: tex(T2 + 'Color.jpg', true), color: tint, roughness: .85 })   /* телефон: только цвет — экономим видеопамять */
    : new THREE.MeshStandardMaterial({ map: tex(T2 + 'Color.jpg', true), normalMap: tex(T2 + 'NormalGL.jpg'), roughnessMap: tex(T2 + 'Roughness.jpg'), color: tint, roughness: 1 });
  if (/Facade00[16]/.test(id) && !LITE) { m.metalnessMap = tex(T2 + 'Metalness.jpg'); m.metalness = 1; m.envMapIntensity = 1.7; }
  if (glow && (!LITE || /[?&]night/.test(location.search))) { m.emissiveMap = tex('acg/' + glow + '_Emission.jpg', true); m.emissive.set(0xffe2b0); m.emissiveIntensity = 0; NIGHT.push([m, 1.15]); }
  m.userData.tile = tile; m.userData.photo = true; return m;
}
export function setNight(on) { for (const [m, k] of NIGHT) m.emissiveIntensity = on ? k : (m.userData.dayGlow || 0); }
export function nightMat(m, k) { NIGHT.push([m, k]); m.userData.dayGlow = m.emissiveIntensity; return m; }

export function makeCity(world, colliders, env, STATIC) {
  const walls = { brick: photoMat('Facade018A', 'Facade018', 13), brick2: photoMat('Facade019A', 'Facade019', 13), office: photoMat('Facade020A', 'Facade020', 13), grid: photoMat('Facade006', null, 14), glass: photoMat('Facade001', null, 16),
    beige: wallMat('beige_wall_001', 0xf2e6d2), cream: wallMat('beige_wall_001', 0xffffff), pink: wallMat('beige_wall_001', 0xf6d7c8), conc: wallMat('concrete_wall_003', 0xd8d8d4, 4), dark: wallMat('concrete_wall_003', 0x8a8f96, 4) };
  const trim = new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: .7 });
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0x2c4256, metalness: .2, roughness: .05, envMapIntensity: 1.8, clearcoat: 1, clearcoatRoughness: .04 });
  const litM = nightMat(new THREE.MeshStandardMaterial({ color: 0x3a3022, emissive: 0xffc97a, emissiveIntensity: .55, roughness: .3 }), 2.2);
  const frameM = new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: .55 });
  const darkFrameM = new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: .45, metalness: .6 });
  const shopIn = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');   /* интерьер витрины: свет, стеллажи, товары */
    const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff1d6'); g.addColorStop(.35, '#a8865c'); g.addColorStop(1, '#2a2118'); c.fillStyle = g; c.fillRect(0, 0, 256, 128);
    for (let x = 10; x < 256; x += 64) { const r = c.createRadialGradient(x + 20, 8, 2, x + 20, 8, 46); r.addColorStop(0, 'rgba(255,248,225,.95)'); r.addColorStop(1, 'rgba(255,248,225,0)'); c.fillStyle = r; c.fillRect(x - 30, 0, 100, 70); }
    c.fillStyle = 'rgba(20,16,12,.55)'; for (let x = 0; x < 256; x += 85) c.fillRect(x + 30, 70, 26, 58);   /* силуэты витринных стоек */
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
  const shopGlass = nightMat(new THREE.MeshStandardMaterial({ color: 0x8a7a66, map: shopIn, emissiveMap: shopIn, emissive: 0xffffff, emissiveIntensity: .45, roughness: .08, metalness: .1, envMapIntensity: 1.2 }), 1.1);
  const balcM = new THREE.MeshStandardMaterial({ color: 0xdedbd2, roughness: .8 });
  const acM = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: .5, metalness: .3 });
  const roofM = new THREE.MeshStandardMaterial({ color: 0x8e4632, roughness: .75, flatShading: true });
  const I = { glass: [], lit: [], frame: [], dframe: [], balc: [], rail: [], ac: [], neon: [[], [], []] };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  const push = (arr, g, lx, ly, lz, sx, sy, sz, ry = 0) => { /* локальные координаты здания → мир */
    v.set(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y).add(g.position); q.setFromEuler(e.set(0, g.rotation.y + ry, 0)); s.set(sx, sy, sz); arr.push(m4.compose(v, q, s).clone()); };
  const built = [];
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* style: 'panel' (жилой с балконами), 'modern' (ленточные окна, тёмные рамы), 'classic' (карниз, белые рамы) */
  function building(x, z, w, d, floors, style, rotY, wallKey, shop = true) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
    const fh = 3.15, gh = 4.4, H = gh + floors * fh, wm = walls[wallKey];
    const body = new THREE.Mesh(boxM(w, H, d, wm.userData.tile), wm); body.position.y = H / 2; body.castShadow = shop; body.receiveShadow = true; g.add(body);
    /* цоколь и межэтажный пояс */
    const plinth = new THREE.Mesh(boxM(w + .3, gh, d + .3, 4), walls.dark); plinth.position.y = gh / 2; plinth.castShadow = plinth.receiveShadow = true; g.add(plinth);
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + .5, .35, d + .5), trim); band.position.y = gh; band.castShadow = true; g.add(band);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + .7, .6, d + .7), style === 'modern' ? darkFrameM : trim); cornice.position.y = H + .3; cornice.castShadow = true; g.add(cornice);
    if (style === 'classic' && !wm.userData.photo) { /* вальмовая черепичная крыша, как у алматинских «элиток» */
      const rg = new THREE.ConeGeometry(1, 1, 4, 1); rg.rotateY(Math.PI / 4); rg.translate(0, .5, 0);
      const roof = new THREE.Mesh(rg, roofM); roof.scale.set((w + 1) / Math.SQRT2, Math.min(w, d) * .3, (d + 1) / Math.SQRT2); roof.position.y = H + .6; roof.castShadow = true; g.add(roof);
    }
    /* витрины первого этажа на фасаде (+z) */
    if (shop) {
      const nShop = Math.max(1, Math.round(w / 9)), sw = w / nShop;
      for (let i = 0; i < nShop; i++) {
        const cx = -w / 2 + sw * (i + .5), [txt, col] = SHOPS[Math.floor(rnd() * SHOPS.length)];
        const gl = new THREE.Mesh(new THREE.BoxGeometry(sw - 1.4, 3.0, .12), shopGlass); gl.position.set(cx, 1.7, d / 2 + .12); g.add(gl);
        push(I.dframe, g, cx, 1.7, d / 2 + .1, sw - 1.1, 3.25, .16);
        const aw = new THREE.Mesh(new THREE.BoxGeometry(sw - 1, .12, 1.5), new THREE.MeshStandardMaterial({ color: col, roughness: .8 })); aw.position.set(cx, 3.55, d / 2 + .9); aw.rotation.x = .18; aw.castShadow = true; g.add(aw);
        for (const sx of [-1, 1]) push(I.neon[i % 3], g, cx + sx * (sw / 2 - .55), 1.7, d / 2 + .2, .35, 3.0, .08);
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(sw - 2, 6), 1.1), new THREE.MeshStandardMaterial({ map: signTex(txt, col), emissiveMap: null, emissive: 0x000000, roughness: .5 })); sg.position.set(cx, 4.1, d / 2 + .17); g.add(sg);
      }
    } else for (let cx = -w / 2 + 2; cx <= w / 2 - 2; cx += 3) { push(I.glass, g, cx, 2.2, d / 2 + .05, 1.5, 2, .1); push(I.dframe, g, cx, 2.2, d / 2 + .03, 1.7, 2.2, .1); }
    /* окна верхних этажей: четыре стороны */
    const faces = wm.userData.photo ? [] : [[0, d / 2, w], [Math.PI, -d / 2, w], [Math.PI / 2, w / 2, d], [-Math.PI / 2, -w / 2, d]];
    for (const [ry, off, len] of faces) {
      const step = style === 'modern' ? 2.2 : 3.0, n = Math.floor((len - 1.6) / step), x0 = -(n - 1) * step / 2;
      for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
        const lx0 = x0 + i * step, ly = gh + f * fh + fh * .5;
        const ww = style === 'modern' ? step - .25 : 1.45, wh = style === 'modern' ? 2.2 : 1.75;
        const loc = new THREE.Vector3(lx0, ly, off + .06).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
        push(rnd() < .14 ? I.lit : I.glass, g, loc.x, loc.y, loc.z, ww, wh, .06, ry);
        const lf = new THREE.Vector3(lx0, ly, off + .02).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
        push(style === 'modern' ? I.dframe : I.frame, g, lf.x, lf.y, lf.z, ww + .22, wh + .22, .1, ry);
        if (style === 'panel' && ry === 0 && i % 2 === 0 && f > 0) { /* балкон */
          const lb = new THREE.Vector3(lx0, ly - fh * .5 + .1, off + .65).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
          push(I.balc, g, lb.x, lb.y, lb.z, 2.6, .18, 1.3, ry);
          const lr = new THREE.Vector3(lx0, ly - fh * .5 + .65, off + 1.28).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
          push(I.rail, g, lr.x, lr.y, lr.z, 2.6, 1.0, .05, ry);
        }
        if (rnd() < .07 && ry !== 0) { const la = new THREE.Vector3(lx0 + .9, ly - .9, off + .35).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry); push(I.ac, g, la.x, la.y, la.z, .8, .55, .45, ry); }
      }
    }
    /* крыша: кондиционеры/выходы */
    for (let k = 0; k < 3; k++) push(I.ac, g, (rnd() - .5) * (w - 3), H + .9, (rnd() - .5) * (d - 3), 1.6 + rnd(), 1.2, 1.4 + rnd());
    world.add(g); if (STATIC) STATIC.push(g); built.push({ g, x, z, w, d, H, rotY, shop });
    const c = Math.abs(Math.cos(rotY)) > .5; colliders.push({ x, z, hx: (c ? w : d) / 2 + .5, hz: (c ? d : w) / 2 + .5 });
    return g;
  }
  const flush = () => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const mk = (arr, mat, cast) => { if (!arr.length) return; const im = new THREE.InstancedMesh(box, mat, arr.length); arr.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = cast; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); world.add(im); };
    mk(I.glass, glassM, false); mk(I.lit, litM, false); mk(I.frame, frameM, false); mk(I.dframe, darkFrameM, false); mk(I.balc, balcM, true); mk(I.rail, new THREE.MeshPhysicalMaterial({ color: 0x9fc3d6, transparent: true, opacity: .45, roughness: .05, envMapIntensity: 1.5 }), false); mk(I.ac, acM, true);
    [0xff3fb4, 0xffe14d, 0xf4f1ea].forEach((c, k) => mk(I.neon[k], nightMat(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .22, roughness: .4 }), 1.1), false));
  };
  return { building, flush, walls, rnd, built };
}

/* деревья: карагач (круглая крона) и тополь (узкий) — по одной объединённой геометрии с цветом в вершинах */
export function treeGeos() {
  const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c), tmp = new THREE.Color(); for (let i = 0; i < n; i++) { tmp.copy(cc).offsetHSL(0, 0, (Math.random() - .5) * .04); a.set([tmp.r, tmp.g, tmp.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const jit = (g, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) * (1 + (Math.random() - .5) * k), p.getY(i) * (1 + (Math.random() - .5) * k), p.getZ(i) * (1 + (Math.random() - .5) * k)); } g.computeVertexNormals(); return g; };
  const clean = g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  const trunk = (h, r) => { const g = new THREE.CylinderGeometry(r * .7, r, h, 7); g.translate(0, h / 2, 0); return col(clean(g), 0x5a4632); };
  const ico = (r, d) => { const g = new THREE.IcosahedronGeometry(r, d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g); };
  const blob = (r, x, y, z, c) => { const g = jit(ico(r, 1), .22); g.translate(x, y, z); return col(clean(g), c); };
  const W = 0xf2f2f2;
  const roundCrown = mergeGeometries([blob(2.2, 0, 4.6, 0, W), blob(1.7, 1.3, 4.0, .4, 0xe6e6e6), blob(1.6, -1.2, 4.2, -.5, 0xdddddd), blob(1.5, .2, 5.9, -.3, 0xffffff), blob(1.4, -.4, 4.1, 1.3, 0xe9e9e9)]);
  const pg = (r, y, sy, c) => { const g = jit(ico(r, 1), .18); g.scale(1, sy, 1); g.translate(0, y, 0); return col(clean(g), c); };
  const popCrown = mergeGeometries([pg(1.4, 5.5, 3.2, 0xe8e8e8), pg(1.1, 8.5, 2.6, 0xffffff), pg(1.0, 4.0, 2.0, 0xdcdcdc)]);
  return { roundCrown, roundTrunk: trunk(3.2, .22), popCrown, popTrunk: trunk(2.4, .2) };

}
/* современный фонарь: столб + консоль + плафон (светящийся низ отдельной группой материалов) */
export function lampGeo() {
  const pole = new THREE.CylinderGeometry(.07, .11, 7.5, 10); pole.translate(0, 3.75, 0);
  const arm = new THREE.BoxGeometry(.1, .1, 1.9); arm.translate(0, 7.35, .9);
  const head = new THREE.BoxGeometry(.42, .14, .9); head.translate(0, 7.3, 1.8);
  const base = new THREE.CylinderGeometry(.2, .24, .5, 10); base.translate(0, .25, 0);
  const metal = mergeGeometries([pole, arm, head, base].map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
  const lens = new THREE.PlaneGeometry(.36, .8); lens.rotateX(Math.PI / 2); lens.translate(0, 7.225, 1.8);
  return { metal, lens };
}

/* статический батчинг: все неподвижные Mesh внутри roots сливаются по материалу → меньше вызовов отрисовки */
export function batchStatic(world, roots) {
  const groups = new Map(), dead = [];
  for (const r of roots) { r.updateMatrixWorld(true); r.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh) return;
    let g = m.geometry.clone().applyMatrix4(m.matrixWorld); if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const key = m.material.uuid + (m.castShadow ? 's' : '');
    if (!groups.has(key)) groups.set(key, { mat: m.material, cast: m.castShadow, geos: [] });
    groups.get(key).geos.push(g); dead.push(m); }); }
  dead.forEach(m => m.parent.remove(m));
  let n = 0; for (const { mat, cast, geos } of groups.values()) { const mm = new THREE.Mesh(mergeGeometries(geos), mat); mm.castShadow = cast; mm.receiveShadow = true; world.add(mm); n++; }
  return { before: dead.length, after: n };
}
