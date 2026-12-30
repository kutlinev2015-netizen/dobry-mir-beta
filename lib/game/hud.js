/* HUD и диалог ИИ-персонажей DOBROCARD CITY. Сохранение: localStorage dc_game. Ключей и сети нет — только локальная логика npc.js. */
import * as E from './economy.js';
import { NPCS, JOBS, ask } from './npc.js';

const KEY = 'dc_game';
const css = `#gHud{display:none;position:fixed;top:calc(184px + env(safe-area-inset-top));right:10px;z-index:30;background:#fff;border-radius:14px;padding:6px 10px;font:800 13px/1.35 system-ui;box-shadow:0 4px 12px rgba(0,0,0,.2);cursor:pointer;text-size-adjust:100%}
body.walking #gHud{display:block}
#gDlg{border:0;border-radius:18px;padding:14px;max-width:min(92vw,420px);font:15px/1.4 system-ui}
#gDlg::backdrop{background:rgba(0,0,0,.45)}
#gLog{max-height:38vh;overflow:auto;margin:8px 0}
#gLog p{margin:4px 0;padding:6px 10px;border-radius:12px;background:#eef6ff}
#gLog p.me{background:#fff3c4;text-align:right}
#gDlg input{width:100%;box-sizing:border-box;padding:9px;border:1px solid #ccd;border-radius:10px;font:16px system-ui}
#gDlg .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
#gDlg button{border:0;border-radius:10px;padding:7px 11px;background:#ffd23f;font:800 14px system-ui}`;

export function install(host) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  let s = E.load(localStorage.getItem(KEY) || '') || E.init(), npc = 'dobryak';
  const save = () => { try { localStorage.setItem(KEY, E.dump(s)); } catch (e) { /* приватный режим — играем без сохранения */ } };
  const hud = document.createElement('div'); hud.id = 'gHud'; hud.setAttribute('role', 'button'); hud.setAttribute('aria-label', 'Кошелёк и Добряк'); document.body.appendChild(hud);
  const dlg = document.createElement('dialog'); dlg.id = 'gDlg';
  dlg.innerHTML = '<b id="gT"></b><div id="gStat"></div><div id="gLog"></div><input id="gIn" maxlength="120" placeholder="Напиши: правила, работа, задание…" autocomplete="off"><div class="row"><button id="gSend">Отправить</button><button id="gDeed">💛 Сделал доброе дело</button><button id="gX">Закрыть</button></div><div class="row" id="gWho"></div><p style="font-size:12px;color:#667">Монеты DOBRO COIN — игровые: не продаются и не выводятся.</p>';
  document.body.appendChild(dlg);
  const q = i => dlg.querySelector('#' + i);
  const draw = () => { const j = JOBS[s.job] || s.job;
    hud.innerHTML = `💰 ${s.coin} · ⭐ ур. ${E.level(s)} · 🤝 ${s.rep}<br><small>${j} · 💬 Добряк</small>`;
    q('gStat').innerHTML = `💰 ${s.coin} DOBRO COIN · ур. ${E.level(s)} · репутация ${s.rep} · ${j}` + (s.today >= E.DAY_JOB_CAP ? '<br><small>Дневной лимит заданий выполнен — отдохни или сделай доброе дело.</small>' : ''); };
  const say = (t, me) => { const p = document.createElement('p'); if (me) p.className = 'me'; p.textContent = t; const l = q('gLog'); l.appendChild(p); l.scrollTop = 1e6; };
  const who = () => { q('gWho').innerHTML = Object.entries(NPCS).map(([k, n]) => `<button data-n="${k}" style="background:${k === npc ? '#ffd23f' : '#eee'}">${n.name}</button>`).join(''); q('gT').textContent = NPCS[npc].name + ' · ' + NPCS[npc].role; };
  const open = k => { if (k) npc = k; q('gLog').innerHTML = ''; who(); draw(); say(NPCS[npc].greet); dlg.showModal(); };
  async function send() { const inp = q('gIn'), t = inp.value.trim(); if (!t) return; inp.value = ''; say(t, true);
    const r = await ask(npc, t, { coin: s.coin, rep: s.rep, quest: !!s.quest }); say(r.text);
    if (r.action === 'quest') { dlg.close(); host.openTaxi && host.openTaxi(); } }
  q('gSend').onclick = send; q('gIn').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') send(); }; q('gIn').onkeyup = e => e.stopPropagation();
  q('gX').onclick = () => dlg.close(); hud.onclick = () => open();
  q('gWho').onclick = e => { const b = e.target.closest('[data-n]'); if (b) open(b.dataset.n); };
  q('gDeed').onclick = () => { /* доброе дело — раз в сутки в игре, чтобы не копить репутацию кликами */
    const d = Math.floor(Date.now() / 864e5); if (s.deedDay === d) return say('Сегодня доброе дело уже засчитано. Приходи завтра 💛');
    s.deedDay = d; E.goodDeed(s); save(); draw(); say('Засчитано! +3 репутации и +5 монет 💛'); };
  const net = E.tickDay(s); if (net) { save(); host.toast && host.toast(`💰 За время отсутствия: ${net > 0 ? '+' : ''}${net} монет`); }
  draw();
  return {
    open, state: () => s,
    /* завершён рейс такси: secs — сколько ехали, from/to — точки {x,z} */
    fare(secs, from, to) { const f = E.newFare(from, to), r = E.finishFare(s, f, secs); save(); draw();
      return r.coin ? `+${r.coin} DOBRO COIN${r.fast ? ' ⚡' : ''}, репутация +${r.rep}` : `лимит заданий на сегодня, репутация +${r.rep}`; } };
}
