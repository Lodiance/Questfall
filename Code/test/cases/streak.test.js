const { S, T, QF, assert } = require('../harness');
const U = QF.core.utils;
/* §4.4 Streak:當天完成任一任務(不限類型)即計入,不再要求當天所有每日任務都做完 */

// ---- 完成單一一次性任務(無任何每日任務排定)也要計入 Streak ----
S.newSave('Streak單次'); let c = S.char();
assert(c.streak === 0, '初始 Streak = 0');
const t1 = T.create({ 名稱: '倒垃圾', 難度: '青銅', 類型: '一次性' });
T.complete(t1.id);
assert(c.streak === 1, '完成一項一次性任務(無每日任務)→ Streak = 1(舊邏輯下會是 0)');

// ---- 同一天完成多個任務不重複累加 ----
const t2 = T.create({ 名稱: '回信', 難度: '青銅', 類型: '一次性' });
T.complete(t2.id);
assert(c.streak === 1, '同一天再完成一個任務 → Streak 維持 1(不重複累加)');

// ---- 只完成部分每日任務(未全數完成)也要計入 ----
S.newSave('Streak部分每日'); c = S.char();
T.create({ 名稱: '每日甲', 難度: '青銅', 類型: '每日' });
const d2 = T.create({ 名稱: '每日乙', 難度: '青銅', 類型: '每日' });
T.complete(d2.id); // 只完成其中一項,另一項(每日甲)未做
assert(c.streak === 1, '當天只完成部分每日任務 → 仍計入 Streak(舊邏輯下會是 0/凍結)');

// ---- 昨天有計入、今天再完成 → 接續 +1 ----
S.newSave('Streak接續'); c = S.char();
const today = U.todayStr();
const yesterday = U.addDays(today, -1);
c.streak = 5; c.lastStreakDate = yesterday;
const t3 = T.create({ 名稱: '接續任務', 難度: '青銅', 類型: '一次性' });
T.complete(t3.id);
assert(c.streak === 6 && c.lastStreakDate === today, '昨天有計入 → 今天完成任務接續 +1');

// ---- 中間斷過(相隔 > 1 天)→ 重新起算為 1 ----
S.newSave('Streak中斷重算'); c = S.char();
const threeDaysAgo = U.addDays(today, -3);
c.streak = 10; c.lastStreakDate = threeDaysAgo;
const t4 = T.create({ 名稱: '斷後任務', 難度: '青銅', 類型: '一次性' });
T.complete(t4.id);
assert(c.streak === 1 && c.lastStreakDate === today, '中間有整天沒完成任何任務 → Streak 歸零重新起算為 1');

// ---- dailyCheck:整天沒完成任何任務(相隔 > 1 天)→ 歸零 ----
S.newSave('Streak斷線檢查'); c = S.char();
c.streak = 7; c.lastStreakDate = threeDaysAgo;
c.lastDailyTzOffset = U.tzOffset(); // 避免被視為切換時區而寬鬆放過
T.dailyCheck();
assert(c.streak === 0, 'dailyCheck:與上次計入日相隔 > 1 天且期間無完成 → Streak 歸零');

// ---- dailyCheck:相隔恰好 1 天(尚未補做)不歸零,留給完成任務時接續 ----
S.newSave('Streak相隔一天不歸零'); c = S.char();
c.streak = 3; c.lastStreakDate = yesterday;
c.lastDailyTzOffset = U.tzOffset();
T.dailyCheck();
assert(c.streak === 3, 'dailyCheck:與上次計入日恰好相隔 1 天 → 不歸零(等待今天完成任務接續)');

console.log('\nStreak(連續達成:任一任務完成即計入)冒煙完成。');
