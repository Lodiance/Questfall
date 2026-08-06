/* v1.3.3 §6.6.2 大陸關主重複挑戰:前緣鎖 + 只給消耗品 + 後段大陸獎勵調高 */
const { S, K, P, assert } = require('../harness');
const CFG = QF.data.CONFIG;
const bossOf = (cid) => QF.data.BOSSES.find((b) => b.大陸 === cid);

S.newSave('重複'); let c = S.char();

/** 直接把某大陸標記為已擊破(略過實戰,本檔只驗重複挑戰規則) */
function markDefeated(cid) { P.ensureContinent(cid); c.continents[cid].bossDefeated = true; }
/** 打贏一場重複挑戰,回傳結算結果 */
function winRepeat(cid) {
  c.level = 999; c.ap = 999;
  assert(K.start({ kind: 'continent', id: bossOf(cid).id }).ok, `開戰 ${cid}`);
  for (let i = 0; i < 200 && K.battle && !K.battle.result; i++) if (!K.useSkill('sk_heavy').ok) break;
  return K.settleVictory();
}

// ---- 前緣鎖:只有最後擊破的那個大陸可重複打 ----
assert(P.frontierContinent() === null, '尚未擊破任何關主 → 無前緣');
markDefeated('c1');
assert(P.frontierContinent() === 'c1', 'c1 擊破後 → 前緣 = c1');
assert(P.canRepeatBoss('c1'), 'c1 可重複挑戰');
assert(!P.canRepeatBoss('c2'), '未擊破的 c2 不算可重複');

markDefeated('c2');
assert(P.frontierContinent() === 'c2', 'c2 擊破後 → 前緣推進到 c2');
assert(!P.canRepeatBoss('c1'), '推進到 c2 後,c1 關閉重複挑戰(不能挑軟柿子)');
assert(P.canRepeatBoss('c2'), 'c2 接手成為唯一可重複的大陸');
assert(/更後面的大陸/.test(P.repeatBlockedReason('c1') || ''), 'c1 被擋下時說明原因');
assert(!K.start({ kind: 'continent', id: bossOf('c1').id }).ok, '已關閉的 c1 無法開戰');

// ---- 踏入攻略塔 → 所有大陸關閉(使用者指定的字面規則:第 1 層通關就鎖)----
['c3', 'c4', 'c5', 'c6'].forEach(markDefeated);
assert(P.canRepeatBoss('c6'), '六大陸全破 → 前緣 = c6,仍可重複');
c.tower.clearedFloors = 1;
assert(P.frontierContinent() === null, '塔第 1 層通關後 → 大陸全數關閉');
assert(!P.canRepeatBoss('c6'), 'c6 亦關閉重複挑戰');
assert(/攻略塔/.test(P.repeatBlockedReason('c6') || ''), '塔關閉時說明原因');
c.tower.clearedFloors = 0; // 還原,後續驗獎勵

// ---- 重複獎勵:只給消耗品,不給圖紙/防具/抽卡券 ----
const r6 = K.bossRepeatRewards(bossOf('c6'));
assert(r6.tickets == null && r6.blueprint == null && r6.armorSet == null,
  '重複獎勵不含抽卡券/圖紙/防具(進度物件不可重複取得)');
assert(r6.gold > 0 && r6.stones > 0, '重複獎勵給金幣與強化石');
const base6 = bossOf('c6').獎勵;
assert(r6.gold < base6.gold && r6.stones < base6.stones, '重複獎勵必定低於首殺');
assert(r6.chance.mat_essence > 0 && r6.chance.rareStones > 0, '精魂與稀有強化石為機率型掉落');
assert(r6.materials.mat_essence == null, '精魂不走比例給予(只由機率決定)');
assert(r6.materials.mat_iron > 0, '鐵料按比例給予');

// ---- bossDropLabel 對非材料 id(rareStones/stones/gold/tickets)要顯示中文,不能漏成英文原始 key ----
const CP = QF.ui.components;
assert(CP.bossDropLabel('rareStones') === '💠 稀有強化石', 'rareStones 顯示為中文,不是英文 key(玩家回報過的 bug)');
assert(CP.bossDropLabel('stones') === '🪨 強化石', 'stones 顯示為中文');
assert(CP.bossDropLabel('gold') === '💰 金幣', 'gold 顯示為中文');
assert(!/^(rareStones|stones|gold|tickets)$/.test(CP.bossDropLabel('mat_essence')), '精魂本身查得到材料表,不會退回原始 id');

// ---- 後段大陸的重複獎勵相對調高 ----
const r1 = K.bossRepeatRewards(bossOf('c1'));
assert(r6.gold > r1.gold && r6.stones > r1.stones, 'c6 重複獎勵高於 c1');
const ratio1 = r1.gold / bossOf('c1').獎勵.gold, ratio6 = r6.gold / base6.gold;
assert(ratio6 > ratio1, '不只基數變大,比例本身也隨大陸序遞增');
assert(r6.chance.mat_essence > r1.chance.mat_essence, '機率型掉落率同樣隨大陸序遞增');
assert(r6.chance.rareStones <= CFG.bossRepeat.chanceMax, '機率不超過上限');

// ---- 實戰:重複挑戰入帳,且不重跑世界進度 ----
c = S.char();
c.tower.clearedFloors = 0;
const before = { gold: c.gold, tickets: c.tickets.c6 || 0, kills: c.stats.bossesKilled, bp: (c.inventory.blueprints || []).length };
const res = winRepeat('c6');
assert(res && res.result === 'win' && res.repeat === true, '重複挑戰勝利,結果標記 repeat');
assert(c.gold === before.gold + res.rewards.gold, '重複獎勵金幣實際入帳');
assert((c.tickets.c6 || 0) === before.tickets, '重複挑戰不發抽卡券');
assert((c.inventory.blueprints || []).length === before.bp, '重複挑戰不發圖紙');
// 重複擊破不可計入 bossesKilled:成就「擊破 6 個 Boss」與隱藏職條件都靠它當「六個不同大陸」的門檻
assert(c.stats.bossesKilled === before.kills, '重複擊破不計入 bossesKilled(否則可刷開成就/隱藏職)');
assert(c.stats.bossRepeatKills === 1, '重複擊破另計於 bossRepeatKills');
assert(res.rewards.rareStones === 0 || res.rewards.rareStones === 1, '稀有石為 0/1 顆(機率型)');

// 可連續重複打,獎勵不遞減(使用者指定:不限次數、不降低連續獎勵)
const g1 = K.bossRepeatRewards(bossOf('c6')).gold;
winRepeat('c6'); winRepeat('c6');
assert(K.bossRepeatRewards(bossOf('c6')).gold === g1, '連續重複挑戰的獎勵不遞減');
assert(c.stats.bossRepeatKills === 3, '三場重複挑戰各自計數');

// ---- 刷不開隱藏職:bosses_killed 條件必須靠不同大陸的首殺 ----
const S2 = require('../harness').S;
S2.newSave('刷子'); const c2 = S2.char();
P.ensureContinent('c4'); c2.continents.c4.bossDefeated = true; // 隱藏職判定的前置
c2.stats.bossesKilled = 4; c2.stats.bossRepeatKills = 50;      // 重複打了 50 場
P.checkHiddenClassUnlock();
const hid = (QF.data.HIDDEN_CLASSES || []).find((h) => (h.條件 || {}).type === 'bosses_killed');
if (hid) assert(!c2.hiddenClassesUnlocked.includes(hid.id), '重複擊破再多也刷不開 bosses_killed 隱藏職');

console.log('boss_repeat.test 完成');
