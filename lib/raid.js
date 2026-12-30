/* «Архитектурный рейд»: чистые правила (идея @mynameiskoven). Проверка: node tools/city3d/raid_test.mjs */
export const ROUND = 60, FINAL = 15, BOSS_HP = 30, BOSS_PTS = 2000;
export const KINDS = { sphere: { hp: 1, pts: 100 }, bot: { hp: 1, pts: 150 }, cube: { hp: 2, pts: 300 } };

export const init = (rng, houses, own) => ({ rng, houses, own, t: 0, next: .5, n: 0, items: [], combo: 0, score: 0, boss: null, over: false });
export const mult = c => c >= 15 ? 2 : c >= 10 ? 1.5 : c >= 5 ? 1.2 : 1;
export const rank = s => s <= 2500 ? 'Стажёр-наблюдатель' : s <= 6000 ? 'Защитник района' : s <= 10000 ? 'Агент антивируса' : 'Легенда Доброкарта';

const add = (s, pts) => { s.combo++; const p = Math.round(pts * mult(s.combo)); s.score += p; return p; };

/* t — секунды от старта раунда */
export function tick(s, t) {
  const spawned = [], hit = [];
  if (s.over) return { spawned, hit };
  s.t = t;
  while (s.next <= t && s.next < ROUND) {
    const at = s.next, r = s.rng();
    const [gap, fall] = at < 20 ? [1.5, 4] : at < 40 ? [1.1, 3.5] : [.8, 3];
    const kind = at < 20 ? 'sphere' : r < .5 ? 'sphere' : r < .8 ? 'bot' : 'cube';
    /* каждая 4-я цель летит на свой дом, чтобы было что защищать */
    const house = s.n % 4 === 3 ? s.own : s.houses[Math.floor(s.rng() * s.houses.length)];
    const it = { id: ++s.n, kind, house, born: at, land: at + fall, hp: KINDS[kind].hp };
    s.items.push(it); spawned.push(it); s.next += gap;
  }
  for (const it of s.items.filter(i => i.land <= t)) { hit.push(it); s.combo = 0; }
  s.items = s.items.filter(i => i.land > t);
  if (t >= ROUND && !s.boss) s.boss = { hp: BOSS_HP };
  if (t >= ROUND + FINAL) s.over = true;
  return { spawned, hit };
}

/* what: id цели, 'boss', 'core' (критическое ядро) или null — мимо */
export function tap(s, what) {
  if (s.over) return 0;
  if (what === 'boss' || what === 'core') {
    if (!s.boss) return 0;
    s.boss.hp -= what === 'core' ? 3 : 1;
    if (s.boss.hp > 0) return 0;
    s.over = true;
    return add(s, BOSS_PTS);
  }
  const it = s.items.find(i => i.id === what);
  if (!it) { s.combo = 0; return 0; }
  if (--it.hp > 0) return 0;
  s.items.splice(s.items.indexOf(it), 1);
  return add(s, KINDS[it.kind].pts * (it.house === s.own ? 2 : 1));
}
