/* v1.3.0 §9.6.2 突破三層意義 + §9.8.2 拆解投入返還 */
const { S, assert } = require('../harness');
const F = QF.systems.forge, CFG = QF.data.CONFIG;

S.newSave('鐵匠'); const c = S.char();
const pool = (QF.data.GACHA_POOLS.c1 || []).filter((i) => i.類型 === '武器');
const rare = pool.find((i) => i.稀有度 === '稀有');
const add = (ref) => { const iid = QF.core.utils.uuid(); c.inventory.weapons.push({ iid, ref, level: 0, breakthrough: 0 }); return iid; };

// ---- 突破打開天花板(舊制完全沒動 enhanceCap)----
const w = { ref: rare.id, level: 0, breakthrough: 0 };
const base = F.baseCap(w);
assert(F.enhanceCap(w) === base, '未突破 → 上限 = 稀有度原始上限');
w.breakthrough = 1; assert(F.enhanceCap(w) === base + CFG.forge.breakthroughCapBonus, '突破 1 次 → 上限 +2');
w.breakthrough = 5; assert(F.enhanceCap(w) === base + 5 * CFG.forge.breakthroughCapBonus, '滿突破 → 上限 +10');

// ---- 稀有強化石門檻改相對值 ----
assert(F.rareStoneFrom(w) === Math.ceil(base * CFG.forge.rareStoneCapRatio), '稀有石門檻 = 原始上限 × 比例');
assert(F.rareStoneFrom(w) < base, '門檻低於原始上限(高階強化才吃稀有石)');
const commonW = { ref: pool.find((i) => i.稀有度 === '普通').id, level: 0, breakthrough: 5 };
assert(F.rareStoneFrom(commonW) < F.rareStoneFrom(w), '普通武器的門檻低於稀有(相對各自上限)');

// ---- 強化會記帳(spent),拆解依帳本返還 ----
const iid = add(rare.id);
c.stones = 9999; c.gold = 999999; c.rareStones = 99;
const inst = c.inventory.weapons.find((x) => x.iid === iid);
let expStones = 0, expGold = 0;
for (let i = 0; i < 8; i++) { const cost = F.enhanceCost(inst); expStones += cost.stones; expGold += cost.gold; assert(F.enhance(iid).ok, `強化 +${i + 1}`); }
assert(inst.spent.stones === expStones, `投入帳本記錄強化石(${inst.spent.stones})`);
assert(inst.spent.gold === expGold, '投入帳本記錄金幣');

add(rare.id); // 保留第二把,避免「至少保留一把」擋住拆解
const y = F.dismantleYield(inst);
assert(y.stones === Math.floor(expStones * CFG.dismantleRefund.stones), '強化石返還 = 投入 × 回收率');
assert(y.gold === 0, '金幣不返還(不開回收通道,金幣是轉職卷軸門檻)');
assert(y.stones < expStones, '返還必定小於投入 —— 無循環套利');

const before = { s: c.stones, iron: (c.inventory.materials || {}).mat_iron || 0 };
const r = F.dismantle(iid);
assert(r.ok && c.stones === before.s + y.stones, '拆解實際返還強化石');

// 已強化 vs 未強化:拆解結果必須不同(舊制兩者完全一樣)
const a1 = add(rare.id), a2 = add(rare.id);
const i1 = c.inventory.weapons.find((x) => x.iid === a1);
F.enhance(a1); F.enhance(a1); F.enhance(a1);
const y1 = F.dismantleYield(i1);
const y2 = F.dismantleYield(c.inventory.weapons.find((x) => x.iid === a2));
assert(y1.stones > y2.stones, '強化過的武器拆解返還更多(依投入程度)');

// ---- 保底:+0 低階武器拆解也不空手 ----
assert(y2.stones >= CFG.dismantleRefund.floor.stones, '+0 武器保底返還強化石 ≥ 1');
assert((y2.total.mat_iron || 0) >= CFG.dismantleRefund.floor.mat_iron, '+0 武器保底返還基礎材料 ≥ 1');

// ---- 詞條槽:每 2 次突破解一格 ----
const t = { ref: rare.id, level: 0, breakthrough: 0, affixes: [] };
assert(F.affixSlots(t) === 0, '突破 0 → 無詞條槽');
t.breakthrough = 2; assert(F.affixSlots(t) === 1, '突破 2 → 1 格');
t.breakthrough = 4; assert(F.affixSlots(t) === 2, '突破 4 → 2 格');
t.breakthrough = 5; assert(F.affixSlots(t) === 2, '突破 5 → 仍 2 格');

// ---- 遷移補記帳本:用 v1.2 舊公式回推(對既有強化投入的補償)----
const raw = JSON.parse(JSON.stringify(S.save));
raw.characters[0].inventory.weapons.forEach((x) => { delete x.spent; });
raw.characters[0].inventory.weapons.push({ iid: 'legacy', ref: rare.id, level: 5, breakthrough: 0 });
const migrated = S.replaceSave(raw);
const legacy = migrated.characters[0].inventory.weapons.find((x) => x.iid === 'legacy');
const oldStones = [1, 2, 3, 4, 5].reduce((s, n) => s + n * 2, 0);   // v1.2 stoneCost = n*2
const oldGold = [1, 2, 3, 4, 5].reduce((s, n) => s + n * 30, 0);    // v1.2 goldCost = n*30
assert(legacy.spent && legacy.spent.stones === oldStones, `舊武器補記強化石投入 ${oldStones}`);
assert(legacy.spent.gold === oldGold, `舊武器補記金幣投入 ${oldGold}`);

console.log('forge_v13.test 完成');
