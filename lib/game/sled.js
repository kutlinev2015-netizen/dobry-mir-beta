/* «Добрая горка» 🛷: новогодняя гора, санки с настоящей физикой (Jolt), подарки, ёлки, гонка с добриками.
   open({ renderer, nick, nicks, beep, onExit, auto, riders }) — renderer берём у карты (один WebGL на телефоне).
   Физика и правила — sled_core.js (тест tools/city3d/gamelab/sled_test.mjs). Рекорд — localStorage dc_sled. */
import * as THREE from 'three';
import * as S from './sled_core.js';

let JOLT = null;   // jolt.js 3,2 МБ: качаем только при первом запуске игры
const loadJolt = async () => JOLT || (JOLT = await (await import('jolt-physics')).default());

function label(text, col = '#fff') {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 64;
  x.font = 'bold 30px system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.65)'; x.strokeText(text, 128, 42); x.fillStyle = col; x.fillText(text, 128, 42);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, transparent: true })); s.scale.set(2.6, 0.65, 1); return s;
}

function rider(color) {   // санки + добрик в шапке
  const g = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color: c });
  const sled = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 2), m(0xd62f2f)); sled.position.y = 0.25; g.add(sled);
  for (const sx of [-0.45, 0.45]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.3), m(0xcfd6e0)); r.position.set(sx, 0.08, 0.05); g.add(r); }
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.9, 10), m(color)); body.position.set(0, 0.85, 0.25); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), m(0xf1c9a5)); head.position.set(0, 1.5, 0.25); g.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 10), m(0xd62f2f)); hat.position.set(0, 1.9, 0.25); g.add(hat);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), m(0xffffff)); pom.position.set(0, 2.2, 0.25); g.add(pom);
  return g;
}

function css() {
  if (document.getElementById('sledCss')) return; const st = document.createElement('style'); st.id = 'sledCss';
  st.textContent = `#sled{position:fixed;inset:0;z-index:60;pointer-events:none;font:600 16px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000}
#sled .top{position:absolute;top:max(12px,env(safe-area-inset-top));left:0;right:0;text-align:center;font-size:20px}
#sled .msg{position:absolute;top:36%;left:0;right:0;text-align:center;font-size:44px;font-weight:800}
#sled .hint{position:absolute;bottom:max(18px,env(safe-area-inset-bottom));left:0;right:0;text-align:center;opacity:.85}
#sled button{pointer-events:auto;font:700 17px system-ui;border:0;border-radius:12px;padding:12px 18px;margin:6px;background:#ffd23f;color:#222}
#sled .x{position:absolute;top:max(10px,env(safe-area-inset-top));right:10px;background:rgba(0,0,0,.45);color:#fff;padding:8px 12px}
#sled .end{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(10,20,40,.9);border-radius:18px;padding:22px;text-align:center;width:min(88vw,380px);pointer-events:auto}
#sled .end b{font-size:30px;color:#ffd23f;display:block;margin:6px 0}`;
  document.head.appendChild(st);
}

export async function open(o = {}) {
  css(); const el = document.createElement('div'); el.id = 'sled';
  el.innerHTML = '<div class="top"></div><div class="msg">⏳ Готовим горку…</div><div class="hint"></div><button class="x" aria-label="Выйти из игры">✕</button>'; document.body.appendChild(el);
  const hidden = [...document.body.children].filter(e => e !== el && e.tagName !== 'CANVAS' && e.tagName !== 'SCRIPT' && e.style.visibility !== 'hidden');
  hidden.forEach(e => e.style.visibility = 'hidden');
  const [top, msg, hint] = el.querySelectorAll('div'), [J, { createNoise2D }] = await Promise.all([loadJolt(), import('simplex-noise')]);
  const noise = createNoise2D(S.rng(7)), crs = S.course(noise, 7);
  const own = !o.renderer, renderer = o.renderer || new THREE.WebGLRenderer({ antialias: true });
  if (own) { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); document.body.appendChild(renderer.domElement); }
  const prevLoop = o.loop, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.5, 900);
  scene.background = new THREE.Color(0x9fc4e8); scene.fog = new THREE.Fog(0xb9d3ec, 60, 330);
  scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x8aa0c0, 1.6)); const sun = new THREE.DirectionalLight(0xfff1dc, 1.4); sun.position.set(-40, 80, -20); scene.add(sun);

  // склон
  const g = S.grid(noise), geo = new THREE.BufferGeometry(), col = new Float32Array(g.pos.length);
  for (let i = 0; i < col.length; i += 3) { const k = 0.9 + noise(g.pos[i] / 7, g.pos[i + 2] / 7) * 0.06; col[i] = k; col[i + 1] = k + 0.03; col[i + 2] = k + 0.08; }
  geo.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(g.idx); geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })));

  // ёлки: на трассе (с физикой) и вдоль бортов (декор) — одной отрисовкой
  const deco = [], rr = S.rng(3); for (let i = 0; i < 260; i++) { const sx = rr() < 0.5 ? -1 : 1, z = -10 + rr() * (S.L + 40); deco.push([sx * (42 + rr() * 36), z]); }
  const allT = [...crs.trees, ...deco], tg = new THREE.ConeGeometry(2.2, 6, 8), dummy = new THREE.Object3D();
  const tm = new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ color: 0x1f6b3a }), allT.length * 2);
  allT.forEach(([x, z], i) => { const y = S.height(noise, x, z), s = 0.8 + ((i * 37) % 10) / 20;
    dummy.position.set(x, y + 3.2 * s, z); dummy.scale.setScalar(s); dummy.updateMatrix(); tm.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.y = y + 5.8 * s; dummy.scale.setScalar(s * 0.7); dummy.updateMatrix(); tm.setMatrixAt(i * 2 + 1, dummy.matrix); });
  scene.add(tm);
  const capM = new THREE.InstancedMesh(new THREE.ConeGeometry(1.05, 1.4, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), allT.length);  // снег на верхушках
  allT.forEach(([x, z], i) => { const s = 0.8 + ((i * 37) % 10) / 20; dummy.position.set(x, S.height(noise, x, z) + 7.6 * s, z); dummy.scale.setScalar(s); dummy.updateMatrix(); capM.setMatrixAt(i, dummy.matrix); });
  scene.add(capM);

  // подарки
  const gifts = crs.gifts.map(([x, z], i) => { const c = [0xff3b6b, 0x3fb4ff, 0xffd23f, 0x7dff6b, 0xb45cff][i % 5];
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 }));
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 0.25), new THREE.MeshLambertMaterial({ color: 0xffffff })); m.add(rib);
    m.position.set(x, S.height(noise, x, z) + 1.4, z); scene.add(m); return { m, x, z, got: false }; });

  // трамплины — флажки по краям, финишная арка
  for (const zr of S.RAMPS) for (const sx of [-17, 17]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 4), new THREE.MeshLambertMaterial({ color: 0xff7a1a })); f.position.set(sx, S.height(noise, sx, zr) + 1.2, zr); scene.add(f); }
  const zf = S.L - 15, yf = S.height(noise, 0, zf), arch = new THREE.Group();
  for (const sx of [-14, 14]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, 10, 1), new THREE.MeshLambertMaterial({ color: 0xd62f2f })); p.position.set(sx, 5, 0); arch.add(p); }
  const ban = label('🏁 ФИНИШ', '#ffd23f'); ban.scale.set(22, 5.5, 1); ban.position.y = 10; arch.add(ban); arch.position.set(0, yf, zf); scene.add(arch);

  // снегопад
  const SN = 1600, sp = new Float32Array(SN * 3); for (let i = 0; i < SN * 3; i++) sp[i] = (Math.random() - 0.5) * 80;
  const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.85 })); scene.add(snow);

  // гонщики: 0 — игрок, остальные — добрики с никами
  const pool = (o.nicks || []).filter(Boolean).sort(() => Math.random() - 0.5), N = Math.max(2, Math.min(o.riders || 12, pool.length + 1 || 12));
  const rs = [];
  for (let i = 0; i < N; i++) { const row = Math.floor(i / 6), x = ((i % 6) - 2.5) * 4.5, z = 4 - row * 3.5;
    const mesh = rider(i ? new THREE.Color().setHSL((i * 0.137) % 1, 0.65, 0.5).getHex() : 0xffd23f), tag = label(i ? pool[i - 1] || 'добрик' : (o.nick || 'Ты'), i ? '#fff' : '#ffd23f');
    tag.position.y = 2.8; mesh.add(tag); scene.add(mesh); rs.push({ x, z, mesh, steer: 0, aim: (Math.random() - 0.5) * 30, fin: 0 }); }
  const ph = S.physics(J, noise, crs, rs);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 4), new THREE.MeshBasicMaterial({ color: 0xffd23f })); arrow.rotation.x = Math.PI; arrow.position.y = 3.9; rs[0].mesh.add(arrow);  // «это ты»

  // управление: стрелки/A-D или держать левую/правую половину экрана
  const keys = {}, touch = { x: null };
  const kd = e => { keys[e.key] = true; }, ku = e => { keys[e.key] = false; };
  const pd = e => { touch.x = e.clientX; }, pm = e => { if (touch.x !== null) touch.x = e.clientX; }, pu = () => { touch.x = null; };
  addEventListener('keydown', kd); addEventListener('keyup', ku); renderer.domElement.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu);
  const input = () => { if (keys.ArrowLeft || keys.a || keys['ф']) return -1; if (keys.ArrowRight || keys.d || keys['в']) return 1; if (touch.x !== null) return touch.x < innerWidth / 2 ? -1 : 1; return 0; };
  // авто-пилот (для ролика и для ботов): к ближайшему подарку впереди, мимо ёлок
  const pilot = (i, x, z) => { const r = rs[i]; let tx = r.aim;
    if (!i || o.auto === 'all') { const gf = gifts.find(q => !q.got && q.z > z + 6 && q.z < z + 70); if (gf) tx = gf.x; }
    for (const [ex, ez] of crs.trees) if (ez > z && ez < z + 22 && Math.abs(ex - x) < 3) tx = x + (ex > x ? -6 : 6);
    return Math.max(-1, Math.min(1, (tx - x) / 5)); };

  const cpos = new THREE.Vector3(0, 10, -12), look = new THREE.Vector3();
  let vt = 0; const clock = o.manual ? () => vt : () => performance.now();  // manual — покадровая запись ролика (tick)
  let t0 = 0, t = 0, last = clock(), got = 0, hits = 0, done = false, prevV = 0, msgT = 0, place = 1;
  const say = (s, d = 1.2) => { msg.textContent = s; msgT = t + d; };
  const bp = (f, d, ty) => o.beep && o.beep(f, d, ty);
  hint.textContent = o.auto ? '' : 'Держи палец слева или справа · ← → на клавиатуре';
  const startAt = clock() + (o.countdown ?? 3000);

  function frame() {
    const now = clock(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    const pre = now < startAt;
    if (pre) { const c = Math.ceil((startAt - now) / 1000); if (msg.textContent !== String(c)) { msg.textContent = c; bp(440, 0.1); } }
    else if (!t0) { t0 = now; say('🛷 ПОЕХАЛИ!', 1); bp(880, 0.2); }
    if (!pre && !done) {
      t += dt;
      const steer = rs.map((r, i) => { const [x, , z] = ph.pos(i); return i === 0 && !o.auto ? input() : pilot(i, x, z); });
      ph.step(dt, steer);
      rs.forEach((r, i) => { const [, , z] = ph.pos(i); if (!r.fin && z > zf) r.fin = t; });
      const [px, , pz] = ph.pos(0), sp0 = Math.hypot(...ph.vel(0));
      for (const q of gifts) if (!q.got && Math.hypot(q.x - px, q.z - pz) < 2.6) { q.got = true; q.m.visible = false; got++; bp(1200, 0.06); say('🎁 +10', 0.6); }
      if (prevV - sp0 > 7) { hits++; bp(110, 0.2, 'sawtooth'); say('💥 Ёлка!', 0.9); }
      prevV = sp0;
      place = 1 + rs.filter((r, i) => i && (r.fin ? (!rs[0].fin || r.fin < rs[0].fin) : ph.pos(i)[2] > pz)).length;
      top.textContent = `🎁 ${got}   ⏱ ${t.toFixed(1)}   🏁 ${place}/${N}   ${Math.round(sp0 * 3.6)} км/ч`;
      if (t > msgT && msg.textContent && !msg.textContent.match(/^\d$/)) msg.textContent = '';
      if (rs[0].fin || t > S.ROUND) end();
    }
    rs.forEach((r, i) => { const [x, y, z] = ph.pos(i), [vx, , vz] = ph.vel(i); r.mesh.position.set(x, y - S.R, z);
      if (Math.hypot(vx, vz) > 1) r.mesh.rotation.y = Math.atan2(vx, vz); });
    gifts.forEach(q => { q.m.rotation.y += dt * 2; });
    const [px, py, pz] = ph.pos(0), yaw = rs[0].mesh.rotation.y;
    cpos.lerp(new THREE.Vector3(px - Math.sin(yaw) * 11, py + 7, pz - Math.cos(yaw) * 11), Math.min(1, dt * 4));
    rs.forEach((r, i) => { if (i) r.mesh.visible = r.mesh.position.distanceTo(cpos) > 6; });  // соседи не закрывают камеру
    arrow.position.y = 3.9 + Math.sin(t * 6) * 0.2;
    cam.position.copy(cpos); look.set(px, py + 0.5, pz + 6); cam.lookAt(look);
    const a = snow.geometry.attributes.position; for (let i = 0; i < SN; i++) { a.array[i * 3 + 1] -= dt * 4; if (a.array[i * 3 + 1] < -20) a.array[i * 3 + 1] += 40; }
    a.needsUpdate = true; snow.position.set(px, py + 8, pz + 10);
    renderer.render(scene, cam);
  }

  function end() {
    done = true; const time = rs[0].fin || S.ROUND, sc = S.score(got, place, N, time), best = +(localStorage.getItem('dc_sled') || 0);
    if (sc > best) try { localStorage.setItem('dc_sled', sc); } catch (e) {}
    bp(660, 0.15); bp(990, 0.25);
    const end = document.createElement('div'); end.className = 'end';
    end.innerHTML = `${rs[0].fin ? '🏁 Финиш!' : '⏱ Время вышло'}<b>${sc} очков</b>🏁 место ${place} из ${N} · 🎁 ${got} · ⏱ ${time.toFixed(1)} с${hits ? ' · 💥 ' + hits : ''}<br>${sc > best ? '🏆 Новый рекорд!' : '🏆 Рекорд ' + best}<br><button data-a="1">🛷 Ещё раз</button><button data-x="1">Выйти</button>`;
    el.appendChild(end); end.onclick = e => { if (e.target.dataset.a) { close(); open(o); } if (e.target.dataset.x) close(); };
    if (o.onResult) o.onResult({ score: sc, place, gifts: got, time });
  }

  function close() {
    renderer.setAnimationLoop(prevLoop || null); el.remove(); ph.free(); hidden.forEach(e => e.style.visibility = '');
    removeEventListener('keydown', kd); removeEventListener('keyup', ku); renderer.domElement.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu);
    scene.traverse(m => { m.geometry && m.geometry.dispose(); if (m.material) { m.material.map && m.material.map.dispose(); m.material.dispose(); } });
    if (own) renderer.domElement.remove();
    o.onExit && o.onExit();
  }
  el.querySelector('.x').onclick = close;
  msg.textContent = '';
  if (!o.manual) renderer.setAnimationLoop(frame);
  return { tick(dt) { vt += dt * 1000; frame(); }, rs, ph, gifts, close, get state() { return { t, got, place, done, pos: ph.pos(0) }; }, cam, scene };
}
