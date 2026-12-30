// Шахматы для Доброго мира (идея Владимира): правила без сторонних библиотек.
// Доска — 64 клетки, 0 = a8 (верх, чёрные), 63 = h1. Фигура: 'w'/'b' + P N B R Q K.
// shortcut: пешка всегда превращается в ферзя, ничья по 50 ходам/повтору не считается — добавить, если попросят.
const N = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], K = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]],
  B = [[-1, -1], [-1, 1], [1, -1], [1, 1]], R = [[-1, 0], [1, 0], [0, -1], [0, 1]], ok = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

export function init() { const b = Array(64).fill(''), back = 'RNBQKBNR'; for (let c = 0; c < 8; c++) { b[c] = 'b' + back[c]; b[8 + c] = 'bP'; b[48 + c] = 'wP'; b[56 + c] = 'w' + back[c]; } return { b, turn: 'w', ep: -1, cs: 'KQkq' }; }

export function attacked(b, sq, by) { const r = sq >> 3, c = sq & 7, at = (rr, cc) => ok(rr, cc) ? b[rr * 8 + cc] : null, pd = by === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) if (at(r + pd, c + dc) === by + 'P') return true;
  for (const [dr, dc] of N) if (at(r + dr, c + dc) === by + 'N') return true;
  for (const [dr, dc] of K) if (at(r + dr, c + dc) === by + 'K') return true;
  for (const [dirs, ps] of [[B, 'BQ'], [R, 'RQ']]) for (const [dr, dc] of dirs) { let rr = r + dr, cc = c + dc;
    while (ok(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p[0] === by && ps.includes(p[1])) return true; break; } rr += dr; cc += dc; } }
  return false; }

function pseudo(s, sq) { const b = s.b, p = b[sq]; if (!p) return []; const me = p[0], op = me === 'w' ? 'b' : 'w', t = p[1], r = sq >> 3, c = sq & 7, out = [];
  if (t === 'P') { const d = me === 'w' ? -1 : 1, start = me === 'w' ? 6 : 1;
    if (ok(r + d, c) && !b[(r + d) * 8 + c]) { out.push((r + d) * 8 + c); if (r === start && !b[(r + 2 * d) * 8 + c]) out.push((r + 2 * d) * 8 + c); }
    for (const dc of [-1, 1]) if (ok(r + d, c + dc)) { const to = (r + d) * 8 + c + dc; if ((b[to] && b[to][0] === op) || to === s.ep) out.push(to); } }
  else if (t === 'N' || t === 'K') { for (const [dr, dc] of t === 'N' ? N : K) if (ok(r + dr, c + dc)) { const to = (r + dr) * 8 + c + dc; if (!b[to] || b[to][0] === op) out.push(to); }
    if (t === 'K' && sq === (me === 'w' ? 60 : 4) && !attacked(b, sq, op)) { const [k, q] = me === 'w' ? ['K', 'Q'] : ['k', 'q'];
      if (s.cs.includes(k) && !b[sq + 1] && !b[sq + 2] && b[sq + 3] === me + 'R' && !attacked(b, sq + 1, op) && !attacked(b, sq + 2, op)) out.push(sq + 2);
      if (s.cs.includes(q) && !b[sq - 1] && !b[sq - 2] && !b[sq - 3] && b[sq - 4] === me + 'R' && !attacked(b, sq - 1, op) && !attacked(b, sq - 2, op)) out.push(sq - 2); } }
  else for (const [dr, dc] of t === 'B' ? B : t === 'R' ? R : [...B, ...R]) { let rr = r + dr, cc = c + dc;
    while (ok(rr, cc)) { const to = rr * 8 + cc; if (b[to]) { if (b[to][0] === op) out.push(to); break; } out.push(to); rr += dr; cc += dc; } }
  return out; }

export function apply(s, f, t) { const b = s.b.slice(), p = b[f], me = p[0]; let ep = -1, cs = s.cs;
  if (p[1] === 'P' && t === s.ep) b[t + (me === 'w' ? 8 : -8)] = '';  // взятие на проходе
  if (p[1] === 'P' && Math.abs(t - f) === 16) ep = (f + t) / 2;
  if (p[1] === 'K') { if (t - f === 2) { b[f + 1] = b[f + 3]; b[f + 3] = ''; } if (f - t === 2) { b[f - 1] = b[f - 4]; b[f - 4] = ''; } cs = cs.replace(me === 'w' ? /[KQ]/g : /[kq]/g, ''); }
  for (const [sq, ch] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (f === sq || t === sq) cs = cs.replace(ch, '');
  b[t] = p; b[f] = ''; if (p[1] === 'P' && (t < 8 || t > 55)) b[t] = me + 'Q';
  return { b, turn: me === 'w' ? 'b' : 'w', ep, cs }; }

export function legal(s, f) { const me = s.b[f] && s.b[f][0]; if (me !== s.turn) return [];
  return pseudo(s, f).filter(t => { const n = apply(s, f, t); return !attacked(n.b, n.b.indexOf(me + 'K'), me === 'w' ? 'b' : 'w'); }); }

export function status(s) { const any = s.b.some((p, i) => p && p[0] === s.turn && legal(s, i).length), chk = attacked(s.b, s.b.indexOf(s.turn + 'K'), s.turn === 'w' ? 'b' : 'w');
  return !any ? (chk ? 'mate' : 'stalemate') : chk ? 'check' : ''; }

export const sq = n => (8 - +n[1]) * 8 + n.charCodeAt(0) - 97;  // 'e2' → 52 (для самопроверки)
