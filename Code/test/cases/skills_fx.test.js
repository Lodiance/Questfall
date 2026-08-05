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

// v1.3.0 §19.5:燼日爆已由「對精英加成」改為灼傷 DoT,以下改驗新效果引擎(§7.1)
c.continents.c3.bossDefeated = false;

// dot:命中後每回合追加基礎攻擊力 15% 的持續傷害
c.ap = 200; c.skillLoadout = ['sk_ins_c2', 'sk_swift'];
K.start({ kind: 'continent', id: boss('c3').id });
const b1 = K.battle;
b1.bossHp = b1.maxHp = 9e6; // 高等級測試角色會一招秒殺,拉高 HP 才看得到多回合效果
const r1 = K.useSkill('sk_ins_c2');
assert(r1.dot > 0, `灼傷在施放當回合就開始跳傷害(${r1.dot})`);
assert(b1.dots.length === 1, '灼傷狀態掛在目標身上');
const r2 = K.useSkill('sk_swift');
assert(r2.dot > 0, '灼傷持續到下一回合');
assert(K.battle.dots.length === 0, '2 回合後灼傷結束');
K.retreat();

// pierce:熔火怒無視防禦力
c.ap = 200; c.skillLoadout = ['sk_ins_c5', 'sk_heavy'];
K.start({ kind: 'continent', id: boss('c3').id });
const atk = P.totalATK();
assert(K.estimate('sk_ins_c5') === Math.round(atk * 6.5), 'pierce:傷害完全不吃 DEF 減傷');
assert(K.estimate('sk_heavy') < Math.round(atk * 2.5), '一般技能仍受 DEF 減傷');
K.retreat();

// conditional_crit:冰封後下一招強制暴擊
c.ap = 200; c.skillLoadout = ['sk_ins_c3', 'sk_swift'];
K.start({ kind: 'continent', id: boss('c3').id });
const plain = K.estimate('sk_swift');
K.useSkill('sk_ins_c3');
assert(K.battle.critMark === 1.5, '冰封標記已施加');
const crit = K.estimate('sk_swift');
assert(Math.abs(crit / plain - 1.5) < 0.02, `冰封後下一招 ×1.5(得 ${(crit / plain).toFixed(3)})`);
K.useSkill('sk_swift');
assert(!K.battle.critMark, '暴擊觸發後標記消失');
K.retreat();

// post_debuff_mult:霧隱襲需先削弱過目標
c.ap = 200; c.skillLoadout = ['sk_ins_c4', 'sk_break'];
K.start({ kind: 'continent', id: boss('c3').id });
const before = K.estimate('sk_ins_c4');
K.useSkill('sk_break');
const after = K.estimate('sk_ins_c4');
assert(after > before * 1.9, `先破甲再伏擊 → ×2(${before} → ${after})`);
K.retreat();

// CD:蓄力斬用完進冷卻,冷卻中不可再放
c.ap = 200; c.skillLoadout = ['sk_charge', 'sk_heavy'];
K.start({ kind: 'continent', id: boss('c3').id });
K.useSkill('sk_charge');
assert(K.cdLeft('sk_charge') === 2, '蓄力斬進入 2 招冷卻');
assert(K.useSkill('sk_charge').ok === false, '冷卻中不可再施放');
assert(Math.abs(K.estimate('sk_heavy') / (P.totalATK() * 2.5 * (1 - QF.data.CONFIG.combat.mitigation(boss('c3').def))) - 2) < 0.05,
  '蓄勢後下一招 ×2');
K.retreat();

console.log('skills_fx.test 完成');
