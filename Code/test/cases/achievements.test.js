/* v1.3.0 §20 成就系統:回溯型 / 時序型 / 系列 / 發放 */
const { S, T, P, K, assert } = require('../harness');
const A = QF.systems.achievements;

S.newSave('成就'); let c = S.char();

// ---- 狀態型可回溯:直接把 stats 灌高,refresh 就該補領 ----
c.stats.tasksCompleted = 120;
A.refresh();
assert(A.isDone('ach_task_1'), '完成 10 個任務(回溯補領)');
assert(A.isDone('ach_task_2'), '完成 100 個任務(回溯補領)');
assert(!A.isDone('ach_task_3'), '500 個任務尚未達成');
assert(S.save.codex.badges.includes('ach:ach_task_1'), '徽章已寫入圖鑑');
assert(S.save.codexMeta['ach:ach_task_1'].at, '§13.2 codexMeta 記錄取得時間');

// 有 title 獎勵的成就會同時發稱號
c.level = 50; A.refresh();
assert(A.isDone('ach_lv50') && S.save.codex.titles.includes('ach:ach_lv50'), 'Lv.50 成就發出稱號');

// 抽卡券獎勵
const before = c.tickets.c1 || 0;
c.stats.bossesKilled = 6; A.refresh();
assert(A.isDone('ach_boss_6'), '擊破 6 隻 Boss');
assert((c.tickets.c1 || 0) === before + 2, '成就獎勵抽卡券入帳');

// ---- 系列:前置未達成前不判定,且清單只顯示當前階 ----
S.newSave('系列'); c = S.char();
const seriesIds = ['ach_task_1', 'ach_task_2', 'ach_task_3'];
let vis = A.visibleList().map((a) => a.id);
assert(vis.includes('ach_task_1') && !vis.includes('ach_task_2'), '系列只顯示當前階');
c.stats.tasksCompleted = 600; A.refresh();
assert(A.isDone('ach_task_1') && A.isDone('ach_task_2') && A.isDone('ach_task_3'),
  '一次 refresh 逐階解完整條系列(前置解開後續階才判定)');
vis = A.visibleList().map((a) => a.id);
assert(seriesIds.every((id) => vis.includes(id)), '已完成的階全部可見');

// ---- 時序型:自上線起算,由任務完成事件推進 ----
S.newSave('時序'); c = S.char();
const sprint = A.byId('ach_sprint');
assert(!A.isRetroactive(sprint), '「7 天內 10 個黃金以上」屬時序型(不可回溯)');
assert(A.isRetroactive(A.byId('ach_task_1')), '「完成 N 個任務」屬狀態型(可回溯)');
for (let i = 0; i < 9; i++) T.complete(T.create({ 名稱: 'g' + i, 類型: '一次性', 難度: '黃金' }).id);
assert(!A.isDone('ach_sprint'), '9 個尚未達標');
let p = A.progressOf(sprint);
assert(p.cur === 9 && p.target === 10, `進度回報 ${p.cur}/${p.target}`);
T.complete(T.create({ 名稱: 'g9', 類型: '一次性', 難度: '黃金' }).id);
assert(A.isDone('ach_sprint'), '第 10 個黃金任務 → 達成');

// 青銅任務不計入「黃金以上」
S.newSave('難度'); c = S.char();
for (let i = 0; i < 12; i++) T.complete(T.create({ 名稱: 'b' + i, 類型: '一次性', 難度: '青銅' }).id);
assert(!A.isDone('ach_sprint'), '青銅任務不計入黃金以上門檻');

// ---- 戰鬥事件型 ----
S.newSave('戰鬥'); c = S.char();
c.level = 99; c.ap = 300; P.ensureContinent('c1'); c.continents.c1.explore = 90;
K.start({ kind: 'continent', id: 'boss_c1' });
K.battle.maxHp = 1200; // 拉低基準值讓單招占比跨過 30%
K.useSkill('sk_heavy');
assert(A.isDone('ach_onehit'), '單招 ≥ 最大 HP 30% → 一擊必殺');
K.retreat();
assert(c.stats.bossFailedOnce, '撤退後標記「非首次成功」');

// ---- 進度與統計 ----
const sum = A.summary();
assert(sum.total > 0 && sum.done <= sum.total, `完成度 ${sum.done}/${sum.total}`);
assert(A.categories().length >= 5, '成就分類齊全');
const hidden = A.byId('ach_forbidden');
assert(hidden.隱藏 === true, '隱藏成就有標記');
assert(A.visibleList().some((a) => a.id === 'ach_forbidden'), '隱藏成就仍計入分母(完成度可達 100%)');

console.log('achievements.test 完成');
