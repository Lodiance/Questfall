const { S, K, P, assert } = require('../harness');
/* §7 技能特效:vs_tower_bonus / vs_elite_bonus(combat 引擎)
 * 以 estimate() 比值隔離單一乘子(atk/寵物/本職武器等因子在比較兩次時相消)。 */

S.newSave('技能特效'); let c = S.char();
c.level = 3000; c.ap = 400;
['c1','c2','c3','c4','c5','c6'].forEach((id) => { P.ensureContinent(id); c.continents[id].bossDefeated = true; });
P.onBossDefeated({ kind: 'continent', id: 'boss_c1' });
assert(c.tower.unlocked, '前置:攻略塔已解鎖');

const boss = (cid) => (QF.data.BOSSES || []).find((b) => b.大陸 === cid);

// vs_tower_bonus(破魔箭 +20%):塔戰 / 大陸戰 = 1.2
K.start({ kind: 'tower', floor: 1 });
const towerDmg = K.estimate('sk_bow_3');
c.continents.c2.bossDefeated = false;
K.start({ kind: 'continent', id: boss('c2').id });
const contDmg = K.estimate('sk_bow_3');
assert(Math.abs(towerDmg / contDmg - 1.2) < 0.02, `vs_tower_bonus:塔戰為大陸的 1.2 倍(得 ${(towerDmg / contDmg).toFixed(3)})`);

// vs_elite_bonus(燼日爆 +25%):塔大 Boss(floor10)/ 塔層主(floor1)= 1.25
K.start({ kind: 'tower', floor: 1 });
const normalDmg = K.estimate('sk_ins_c2');
K.start({ kind: 'tower', floor: 10 });
const eliteDmg = K.estimate('sk_ins_c2');
assert(Math.abs(eliteDmg / normalDmg - 1.25) < 0.02, `vs_elite_bonus:大 Boss 為層主的 1.25 倍(得 ${(eliteDmg / normalDmg).toFixed(3)})`);

// vs_elite_bonus 在大陸戰不生效:兩技能傷害比 = 純倍率比(3.0 / 1.8,晨風步 v1.2 調整為 AP2·倍率1.8)
c.continents.c3.bossDefeated = false;
K.start({ kind: 'continent', id: boss('c3').id });
const rEliteVsBase = K.estimate('sk_ins_c2') / K.estimate('sk_ins_c1');
assert(Math.abs(rEliteVsBase - 3.0 / 1.8) < 0.03, 'vs_elite_bonus 在大陸戰不生效(僅吃基礎倍率)');

console.log('\n技能特效冒煙完成。');
