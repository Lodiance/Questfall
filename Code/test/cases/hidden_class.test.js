const { S, K, P, assert } = require('../harness');
const X = QF.systems.classes, F = QF.systems.forge;
/* §8.5 隱藏職業:技能線 + 月蝕鐮刀 */

S.newSave('隱藏職'); let c = S.char();
c.level = 100;

// 解鎖三隱藏職(c4 後 + 各自條件)
P.ensureContinent('c4'); c.continents.c4.bossDefeated = true;
c.stats.maxDayTasks = 10; c.tower.clearedFloors = 50;
c.stats.bossesKilled = 6; c.inventory.weapons.push({ iid: 'ct', ref: 'wp_crimson_twin', level: 0, breakthrough: 0 });
P.checkHiddenClassUnlock();
assert(['cls_eclipse', 'cls_bloodsword', 'cls_berserker'].every((id) => c.hiddenClassesUnlocked.includes(id)), '三隱藏職全解鎖');
assert((c.inventory.blueprints || []).includes('bp_eclipse_scythe'), '月蝕解鎖 → 給蝕月鐮圖紙');

// 轉入月蝕:技1 到手、combat 已索引、發見習鐮刀並裝備
const r = X.changeClass('cls_eclipse');
assert(r.ok && c.class === 'cls_eclipse', '轉入月蝕');
assert(c.skillsOwned.class.includes('sk_ecl_1'), '月蝕技1(蝕月斬)轉入即得');
assert(K.skillById('sk_ecl_1') && K.skillById('sk_ecl_1').名稱 === '蝕月斬', '隱藏職技能已被 combat 索引');
assert(X.ownedSkills().some((s) => s.id === 'sk_ecl_1'), 'ownedSkills 含月蝕技1');
const eqItem = F.itemRef(c.inventory.weapons.find((w) => w.iid === c.equippedWeapon).ref);
assert(eqItem && eqItem.子類型 === '鐮刀', '月蝕發見習鐮刀並裝備');
assert(F.isMainClassWeapon(), '裝備鐮刀 = 本職武器(被動/加成生效)');

// 月蝕特色:全技能 −1 AP(sk_ecl_1 base2 → 1);ap=1 仍可出招
X.setLoadout(['sk_ecl_1']);
c.ap = 1;
assert(K.start({ kind: 'continent', id: (QF.data.BOSSES || []).find((b) => b.大陸 === 'c1').id }).ok, '開戰(c1 Boss)');
const before = K.battle.apSpent;
const u = K.useSkill('sk_ecl_1');
assert(u.ok !== false && (K.battle ? K.battle.apSpent : 1) - before === 1, '月蝕折扣:sk_ecl_1 花 1 AP(原 2)');

// 三職技能特效皆為 combat 已支援的 type(不會靜默失效)
const HANDLED = ['none', 'combo_stack', 'combo_consume', 'debuff_amp', 'ap_spent_scaling', 'ap_refund', 'self_stun', 'low_ap_mult', 'first_strike_mult', 'follow_up', 'buff_synergy', 'once_per_battle', 'vs_tower_bonus', 'vs_elite_bonus'];
(QF.data.HIDDEN_CLASSES || []).forEach((h) => (h.skills || []).forEach((s) => {
  assert(HANDLED.includes((s.效果 || { type: 'none' }).type), `${h.名稱} 技能「${s.名稱}」效果 type 已被 combat 支援`);
}));

// 製作蝕月鐮(異種鐮刀)
S.newSave('鐮匠'); c = S.char();
c.inventory.blueprints = ['bp_eclipse_scythe'];
c.inventory.materials = { mat_iron: 40, mat_leather: 14, mat_essence: 6 }; c.gold = 999999;
const cr = F.craft('bp_eclipse_scythe');
assert(cr.ok && c.inventory.weapons.some((w) => w.ref === 'wp_eclipse_scythe'), '製作蝕月鐮成功');
assert(F.itemRef('wp_eclipse_scythe').子類型 === '鐮刀', '蝕月鐮為鐮刀(itemRef 找得到異種武器)');

console.log('\n隱藏職業冒煙完成。');
