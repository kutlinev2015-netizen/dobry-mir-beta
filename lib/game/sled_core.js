/* «Добрая горка»: трасса и физика санок (Jolt). Без three.js — проверяется тестом tools/city3d/gamelab/sled_test.mjs.
   J — модуль jolt-physics, noise(x, z) — шум simplex в [-1, 1]. Ось трассы +z (вниз по склону). */
export const L = 700, W = 80, ROUND = 90, R = 0.7;
export const RAMPS = [120, 260, 390, 520, 620];

export function height(noise, x, z) {
  let y = -0.32 * z + 3 * noise(x / 40, z / 40) + 1.2 * noise(x / 12, z / 12);
  const ax = Math.abs(x); if (ax > 38) y += (ax - 38) ** 2 * 0.09;   // борта трассы
  for (const zr of RAMPS) if (z > zr - 12 && z < zr && Math.abs(x) < 16) y += (z - zr + 12) / 12 * 3.2;  // трамплин с обрывом
  if (z < 0) y += z * z * 0.05;   // стенка за стартом
  return y;
}

/* Детерминированный генератор (одинаковая трасса у всех) */
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function course(noise, seed = 7) {
  const r = rng(seed), trees = [], gifts = [], nearRamp = z => RAMPS.some(zr => z > zr - 22 && z < zr + 14);
  while (trees.length < 85) { const x = (r() * 2 - 1) * 36, z = 30 + r() * (L - 60); if (!nearRamp(z) && Math.abs(x) > 3) trees.push([x, z]); }
  for (let i = 0; i < 40; i++) { const z = 25 + i * (L - 50) / 40, x = Math.sin(i * 1.7) * 22 * r(); gifts.push([x, z]); }
  return { trees, gifts };
}

/* Сетка поверхности: общая для физики и картинки */
export function grid(noise, x0 = -80, x1 = 80, dx = 2.5, z0 = -20, z1 = L + 40, dz = 2.5) {
  const nx = Math.round((x1 - x0) / dx) + 1, nz = Math.round((z1 - z0) / dz) + 1, pos = new Float32Array(nx * nz * 3), idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * dx, z = z0 + j * dz, k = (j * nx + i) * 3; pos[k] = x; pos[k + 1] = height(noise, x, z); pos[k + 2] = z; }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  return { pos, idx, nx, nz };
}

/* Физический мир: склон, ёлки, санки (шары с малым трением). riders: [{x, z}] */
export function physics(J, noise, crs, riders) {
  const s = new J.JoltSettings(), ovl = new J.ObjectLayerPairFilterTable(2); ovl.EnableCollision(0, 1); ovl.EnableCollision(1, 1);
  const bpi = new J.BroadPhaseLayerInterfaceTable(2, 2); bpi.MapObjectToBroadPhaseLayer(0, new J.BroadPhaseLayer(0)); bpi.MapObjectToBroadPhaseLayer(1, new J.BroadPhaseLayer(1));
  s.mObjectLayerPairFilter = ovl; s.mBroadPhaseLayerInterface = bpi; s.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bpi, 2, ovl, 2);
  const jolt = new J.JoltInterface(s), bi = jolt.GetPhysicsSystem().GetBodyInterface(), q = new J.Quat(0, 0, 0, 1);
  // склон — карта высот 256×256 (сетка треугольников давала NaN на высокой скорости)
  const N = 256, X0 = -60, Z0 = -20, SX = 120 / (N - 1), SZ = (L + 60) / (N - 1), hs = new J.HeightFieldShapeSettings();
  hs.mOffset.Set(X0, 0, Z0); hs.mScale.Set(SX, 1, SZ); hs.mSampleCount = N; hs.mHeightSamples.resize(N * N);
  const hv = new Float32Array(J.HEAPF32.buffer, J.getPointer(hs.mHeightSamples.data()), N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) hv[j * N + i] = height(noise, X0 + i * SX, Z0 + j * SZ);
  const ground = new J.BodyCreationSettings(hs.Create().Get(), new J.RVec3(0, 0, 0), q, J.EMotionType_Static, 0);
  ground.mFriction = 0.03; bi.AddBody(bi.CreateBody(ground).GetID(), J.EActivation_DontActivate);
  const trunk = new J.BoxShape(new J.Vec3(0.6, 3, 0.6));  // ствол (CylinderShape давал NaN при ударе на скорости)
  for (const [x, z] of crs.trees) { const b = new J.BodyCreationSettings(trunk, new J.RVec3(x, height(noise, x, z) + 2.5, z), q, J.EMotionType_Static, 0); bi.AddBody(bi.CreateBody(b).GetID(), J.EActivation_DontActivate); }
  const ball = new J.SphereShape(R), bodies = riders.map(({ x, z }) => {
    const b = new J.BodyCreationSettings(ball, new J.RVec3(x, height(noise, x, z) + R + 0.2, z), q, J.EMotionType_Dynamic, 1);
    b.mFriction = 0.03; b.mRestitution = 0.35; b.mLinearDamping = 0.05; b.mAngularDamping = 0.6;
    const body = bi.CreateBody(b); bi.AddBody(body.GetID(), J.EActivation_Activate); return body;
  });
  const v = new J.Vec3(0, 0, 0);
  return {
    jolt, bi, bodies,
    /* steer[i] ∈ [-1, 1]: боковая скорость к цели, вниз — не быстрее 28 м/с */
    step(dt, steer) {
      bodies.forEach((b, i) => { const lv = b.GetLinearVelocity(); let vx = lv.GetX() + ((steer[i] || 0) * 15 - lv.GetX()) * Math.min(1, dt * 2.5), vy = lv.GetY(), vz = lv.GetZ() + dt * 6;  // санки скользят: разгон под горку
        const sp = Math.hypot(vx, vz); if (sp > 28) { vx *= 28 / sp; vz *= 28 / sp; }
        v.Set(vx, vy, vz); bi.SetLinearVelocity(b.GetID(), v); });
      jolt.Step(dt, dt > 1 / 55 ? 2 : 1);
    },
    pos(i) { const p = bodies[i].GetPosition(); return [p.GetX(), p.GetY(), p.GetZ()]; },
    vel(i) { const p = bodies[i].GetLinearVelocity(); return [p.GetX(), p.GetY(), p.GetZ()]; },
    free() { J.destroy(jolt); }
  };
}

/* Очки: подарки ×10 + за место + за время */
export const score = (gifts, place, n, time) => gifts * 10 + Math.max(0, n + 1 - place) * 5 + Math.max(0, Math.round(ROUND - time));
