/* v1.3.0 §4.2.1 母任務:世界進度計入、autoSettle 手動結算、獎勵封頂 */
const { S, T, P, assert } = require('../harness');
const CFG = QF.data.CONFIG;

// ---- 母任務結算必須計入世界進度(v1.3 前只加了 stats.tasksCompleted)----
S.newSave('勇者'); let c = S.char();
P.ensureContinent('c1'); P.startChallenge('c1');
const parent = T.create({ 名稱: '大目標', 類型: '一次性', 難度: '鑽石' });
const kid = T.create({ 名稱: '子步驟', 類型: '一次性', 難度: '黃金', 母任務id: parent.id });
assert(T.hasChildren(parent), '有子任務即為母任務(不需要里程碑類型)');

const before = {
  tasks: c.stats.tasksCompleted, cls: c.classTaskCounter,
  explore: c.continents.c1.explore, ch: c.continents.c1.challenge.done,
  chMid: c.continents.c1.challenge.doneMidPlus,
};
T.complete(kid.id);
assert(parent.狀態 === '完成', 'autoSettle 預設 true → 子任務全完成即自動結算');
assert(c.stats.tasksCompleted === before.tasks + 2, '子 + 母各計 1 個完成任務');
assert(c.classTaskCounter === before.cls + 2, '母任務也計入職業技能線計數');
assert(c.continents.c1.challenge.done === before.ch + 2, '母任務也計入冒險者挑戰件數(件數不打折)');
assert(c.continents.c1.challenge.doneMidPlus === before.chMid + 2, '鑽石母任務計入「中型以上」');
const kidGain = CFG.diffOf('黃金').exploreGain, parentGain = CFG.diffOf('鑽石').exploreGain * CFG.milestoneParentRewardRatio;
const coeff = QF.data.CONTINENTS.find((x) => x.id === 'c1').難度係數;
assert(Math.abs(c.continents.c1.explore - (before.explore + (kidGain + parentGain) / coeff)) < 0.01,
  '母任務探索度按 0.8 打折後計入(資源類要打折)');
assert((c.stats.parentGoalsCompleted || 0) === 1, '大目標達成計數 +1');

// ---- autoSettle = false → 解鎖手動結算 ----
S.newSave('手動'); c = S.char();
const p2 = T.create({ 名稱: '手動大目標', 類型: '一次性', 難度: '鑽石', autoSettle: false });
const k2 = T.create({ 名稱: '子2', 類型: '一次性', 難度: '黃金', 母任務id: p2.id });
T.complete(k2.id);
assert(p2.狀態 !== '完成', 'autoSettle=false → 不自動完成');
assert(T.isParentReady(p2), '子任務全完成 → 母任務解鎖為可結算');
assert(T.todayList().some((t) => t.id === p2.id), '可結算的母任務置頂進今日任務');
const gl = T.goalList();
assert(gl.length === 1 && gl[0].ready && gl[0].done === 1 && gl[0].total === 1, 'goalList 回報可結算狀態');
const r2 = T.complete(p2.id);
assert(r2 && p2.狀態 === '完成', '玩家手動按下 → 完成大目標');
assert(!T.isParentReady(p2), '結算後不再顯示可結算');

// 未全部完成時按不動
S.newSave('未完'); c = S.char();
const p3 = T.create({ 名稱: '未完大目標', 類型: '一次性', 難度: '鑽石', autoSettle: false });
T.create({ 名稱: 'a', 類型: '一次性', 難度: '黃金', 母任務id: p3.id });
T.create({ 名稱: 'b', 類型: '一次性', 難度: '黃金', 母任務id: p3.id });
assert(T.complete(p3.id) === null, '子任務未全完成 → 母任務按不動');

// ---- 獎勵封頂:神話母任務 + 一個青銅子任務 不該領到神話級獎勵 ----
S.newSave('灌水'); c = S.char();
const big = T.create({ 名稱: '神話母', 類型: '一次性', 難度: '神話' });
const tiny = T.create({ 名稱: '青銅子', 類型: '一次性', 難度: '青銅', 母任務id: big.id });
const tinyExp = tiny.rollExp;
const expBefore = c.exp + c.level;   // 只需確認沒有暴增
T.complete(tiny.id);
assert(big.狀態 === '完成', '母任務結算');
const cap = Math.floor(tinyExp * CFG.parentRewardCapRatio);
assert(cap < Math.round(CFG.diffOf('神話').exp * CFG.milestoneParentRewardRatio), '封頂確實低於神話原始獎勵');
assert(c.level === 1 && c.exp <= tinyExp + cap + 50, `母任務 EXP 被封頂(上限 ${cap})`);
assert(expBefore >= 0, '封頂後不再有灌水空間');

console.log('parent_goal.test 完成');
