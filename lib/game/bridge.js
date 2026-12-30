// Тестовый интерфейс интеграции с экосистемой DOBROCARD (Instagram, Telegram, реестр добриков, Almaty, карта участника, партнёры, добрые дела).
// ТОЛЬКО dry-run: ничего не отправляет и не пишет, базы не объединяет. Возвращает пакет, который владелец может посмотреть и утвердить.
export const TARGETS = ['instagram', 'telegram', 'registry', 'almaty', 'member_card', 'partner', 'deeds'];

/** Пакет регистрации ОДНОГО добрика. Без согласия (consent !== true) → null. Личное (ig_user_id, телефон и т.п.) не включаем никогда. */
export function registrationPacket(resident, state, targets = TARGETS) {
  if (!resident || resident.consent !== true) return null;
  const t = targets.filter(x => TARGETS.includes(x));
  return { dryRun: true, send: false, resident: { id: resident.id, nick: resident.nick, profession: resident.profession || null },
    game: { level: state.rep, coin: state.coin, deeds: state.deeds, jobs: state.done }, targets: t };
}
/** Любая попытка реальной отправки отклоняется, пока владелец явно не включит режим. */
export const commit = () => { throw new Error('Интеграция в режиме dry-run: отправка отключена до решения владельца'); };
