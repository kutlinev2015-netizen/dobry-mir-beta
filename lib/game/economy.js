// Экономика, задания и сохранение DOBROCARD CITY v0.1. Чистые функции без DOM: работают в браузере и в Node (тест game_test.mjs).
// DOBRO COIN = «добрые баллы»: не передаются, не выводятся в деньги, нет случайных наград и платных лутбоксов.
export const VERSION = 1;
export const CARS = { taxi: [0, 1], ev: [300, 1.15], super: [800, 1.3], fly: [2000, 1.45] };  // как в taxi_db.js: [цена, скорость]
export const FLATS = { room: [30, 'комната'], flat: [60, 'квартира'] };                        // аренда в игровые сутки
export const BIZ = { kiosk: [400, 12], shop: [1200, 40] };                                      // [цена открытия, доход в сутки]
export const HOMES = { house: 1500 };
export const DAY_JOB_CAP = 600;                                                                 // заработок с заданий в сутки: не даёт инфляции
export const LEVELS = [0, 50, 150, 400, 900, 2000];                                             // репутация → уровень (1..6)

export const init = (now = Date.now()) => ({ v: VERSION, coin: 20, rep: 0, job: 'taxi', cars: ['taxi'], car: 'taxi', rent: null, home: null,
  biz: [], day: Math.floor(now / 864e5), today: 0, deeds: 0, done: 0, quest: null });

export const level = s => LEVELS.filter(t => s.rep >= t).length;
export const speed = s => CARS[s.car][1];
const bad = n => !Number.isFinite(n) || n < 0;

export function earn(s, n, jobIncome = false) {                // jobIncome=true — считается в суточный потолок
  if (bad(n)) return 0; n = Math.floor(n);
  if (jobIncome) n = Math.min(n, Math.max(0, DAY_JOB_CAP - s.today)), s.today += n;
  s.coin += n; return n;
}
export function spend(s, n) { if (bad(n) || s.coin < n) return false; s.coin -= Math.floor(n); return true; }

export function buyCar(s, k) { const c = CARS[k]; if (!c || s.cars.includes(k) || !spend(s, c[0])) return false; s.cars.push(k); s.car = k; return true; }
export function useCar(s, k) { if (!s.cars.includes(k)) return false; s.car = k; return true; }
export function rentFlat(s, k) { const f = FLATS[k]; if (!f || s.rent || !spend(s, f[0])) return false; s.rent = k; return true; }  // первая оплата сразу, дальше — каждые сутки
export function buyHome(s, k) { const p = HOMES[k]; if (!p || s.home || level(s) < 3 || !spend(s, p)) return false; s.home = k; s.rent = null; return true; }
export function openBiz(s, k) { const b = BIZ[k]; if (!b || s.biz.includes(k) || level(s) < 2 || !spend(s, b[0])) return false; s.biz.push(k); return true; }

/** Игровые сутки: доход бизнесов, аренда. Не больше 3 суток за раз — чтобы длинный перерыв не копил бесконечно. Аренда не уводит в минус: нет денег — съезжаем. */
export function tickDay(s, now = Date.now()) {
  const d = Math.floor(now / 864e5), n = Math.min(3, Math.max(0, d - s.day)); s.day = Math.max(s.day, d); if (!n) return 0;
  s.today = 0; let net = 0;
  for (let i = 0; i < n; i++) {
    for (const k of s.biz) net += earn(s, BIZ[k][1]);
    if (s.rent) { const c = FLATS[s.rent][0]; if (spend(s, c)) net -= c; else s.rent = null; }
  }
  return net;
}

// ---- задания таксиста ----
/** Заказ: from/to — точки {x,z}; reward растёт с дальностью, но не больше 60. Бонус за скорость отдельно в finishFare. */
export function newFare(from, to) { const dist = Math.hypot(to.x - from.x, to.z - from.z); return { from, to, dist, reward: Math.min(60, Math.round(15 + dist / 10)) }; }
/** secs — сколько ехал. Быстрее dist/(8·скорость) секунд — бонус +3 и +1 репутация сверху. Возвращает {coin, rep}. */
export function finishFare(s, q, secs) {
  const fast = secs < q.dist / (8 * speed(s)), coin = earn(s, q.reward + (fast ? 3 : 0), true), rep = fast ? 2 : 1;
  s.rep += rep; s.done++; s.quest = null; return { coin, rep, fast };
}
export function goodDeed(s) { s.deeds++; s.rep += 3; earn(s, 5); return s.rep; }   // добрые дела: репутация и небольшая награда, без потолка заданий

// ---- сохранение ----
export const dump = s => JSON.stringify(s);
/** Читает сохранение; битый или чужой JSON → null. Сохранение старой версии дополняется полями init(). */
export function load(txt) {
  try { const o = JSON.parse(txt); if (!o || typeof o !== 'object' || !Number.isFinite(o.coin)) return null;
    const s = { ...init(), ...o, v: VERSION }; if (!CARS[s.car] || !s.cars.includes(s.car)) { s.car = 'taxi'; if (!s.cars.includes('taxi')) s.cars.push('taxi'); } return s;
  } catch (e) { return null; }
}
