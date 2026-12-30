// 🏪 Добрый бизнес (идея по игре «Бизнес улица», подсказал Oygen): айдл-игра на игровые 💛 монеты — без реальных денег и займов (аудитория — дети).
// Купи первую точку, она приносит монеты сама; покупай ещё и открывай следующие бизнесы. Хранится в localStorage браузера.
export const SHOPS = [  // [иконка, название, цена первой, доход в секунду за штуку]
  ['🍋', 'Лимонад', 10, .5], ['🍦', 'Мороженое', 100, 4], ['🥐', 'Пекарня', 1100, 35], ['☕', 'Кофейня', 12000, 300],
  ['💐', 'Цветы', 130000, 2600], ['📚', 'Книжный', 1.4e6, 23000], ['🎬', 'Кинотеатр', 2e7, 220000], ['🎡', 'Парк аттракционов', 3.3e8, 2.4e6]];
export const OFFLINE_MAX = 2 * 3600;  // пока сайт закрыт, бизнес работает не дольше 2 часов — чтобы заходили снова

export const init = () => ({ m: 15, n: SHOPS.map(() => 0), t: Date.now(), earned: 0 });
export const price = (s, i) => Math.ceil(SHOPS[i][2] * Math.pow(1.15, s.n[i]));
export const income = s => s.n.reduce((a, k, i) => a + k * SHOPS[i][3] * (k >= 25 ? 2 : 1) * (k >= 50 ? 2 : 1), 0);  // 25 и 50 точек — доход ×2
export const open = (s, i) => i === 0 || s.n[i - 1] > 0;  // следующий бизнес открывается, когда есть хотя бы одна точка предыдущего

export function tick(s, now = Date.now()) { const sec = Math.min(OFFLINE_MAX, Math.max(0, (now - s.t) / 1000)), add = income(s) * sec;
  s.m += add; s.earned += add; s.t = now; return add; }
export function buy(s, i) { const p = price(s, i); if (!open(s, i) || s.m < p) return false; s.m -= p; s.n[i]++; return true; }
export const fmt = x => x < 1e3 ? (x < 10 ? x.toFixed(1).replace('.0', '') : Math.floor(x) + '') : x < 1e6 ? (x / 1e3).toFixed(1).replace('.0', '') + ' тыс' : x < 1e9 ? (x / 1e6).toFixed(1).replace('.0', '') + ' млн' : (x / 1e9).toFixed(1).replace('.0', '') + ' млрд';
