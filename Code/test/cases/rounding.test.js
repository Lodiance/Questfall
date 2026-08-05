/* v1.3.0 §6.3 傷害取整 + §9.6.1 強化收益累積取整 */
const { S, K, P, T, assert } = require('../harness');
const F = QF.systems.forge, CFG = QF.data.CONFIG;

// 多段測試技能:必須在任何 combat 呼叫之前註冊(技能索引是首次使用時建立並快取的)
const multi = { id: 'tmp_multi', 名稱: '試段', 來源: '通用', AP消耗: 1, 倍率: 0.33, hits: 6, 效果: { type: 'none' } };
QF.data.SKILLS.common.push(multi);

S.newSave('勇者'); const c = S.char();

// ---- 強化累計係數 M(L):每 5 級 +0.01,起始 0.06 ----
const m = (n) => Math.round(CFG.forge.atkMultAtLevel(n) * 100) / 100;
assert(m(5) === 0.30, 'M(5) = 0.30');
assert(m(10) === 0.65, 'M(10) = 0.65');
assert(m(15) === 1.05, 'M(15) = 1.05');
assert(m(20) === 1.50, 'M(20) = 1.50');
assert(m(25) === 2.00, 'M(25) = 2.00');
assert(CFG.forge.atkMultAtLevel(6) - CFG.forge.atkMultAtLevel(5) > CFG.forge.atkMultAtLevel(1),
  '第 6 級的單級收益高於第 1 級(分段遞增)');

// ---- 「同強化等級、同突破數下,稀有度越高越強」由比例關係自動成立 ----
const pool = (QF.data.GACHA_POOLS.c1 || []).filter((i) => i.類型 === '武器');
const common = pool.find((i) => i.稀有度 === '普通');
const rare = pool.find((i) => i.稀有度 === '稀有');
[0, 5, 10].forEach((lv) => {
  const a = F.weaponATK({ ref: common.id, level: lv, breakthrough: 0 });
  const b = F.weaponATK({ ref: rare.id, level: lv, breakthrough: 0 });
  assert(b > a, `+${lv} 時稀有(${b})強於普通(${a})`);
});
// 滿突破的普通仍弱於同等級滿突破的稀有
assert(F.weaponATK({ ref: rare.id, level: 10, breakthrough: 5 })
     > F.weaponATK({ ref: common.id, level: 10, breakthrough: 5 }), '滿突破下排序不變');

// ---- 強化每一級都必須換到 ATK 成長(不再被取整吃掉) ----
let prev = F.weaponATK({ ref: rare.id, level: 0, breakthrough: 0 });
for (let lv = 1; lv <= 10; lv++) {
  const now = F.weaponATK({ ref: rare.id, level: lv, breakthrough: 0 });
  assert(now > prev, `稀有武器 +${lv} 的 ATK 高於 +${lv - 1}`);
  prev = now;
}

// ---- 傷害:單次四捨五入,邊際 ATK 不再被丟掉 ----
c.level = 99; c.ap = 200; P.ensureContinent('c1'); c.continents.c1.explore = 90;
assert(K.start({ kind: 'continent', id: 'boss_c1' }).ok, '開戰成功');
const atk = P.totalATK();
const swift = K.skillById('sk_swift');
const MIT = 1 - QF.data.CONFIG.combat.mitigation(QF.data.BOSSES.find((b) => b.id === 'boss_c1').def);
const expect = Math.max(1, Math.round(atk * swift.倍率 * MIT));
assert(K.estimate('sk_swift') === expect, `疾斬預估 = round(ATK×倍率) = ${expect}`);
assert(K.useSkill('sk_swift').dmg === expect, '實際傷害與預估一致(共用同一函式)');

// 多段技能:先乘段數再取整(舊制先取整再乘,會被段數放大損失)
c.skillLoadout = ['sk_swift', 'sk_break', 'sk_heavy', 'sk_charge', 'tmp_multi'];
K.retreat(); c.ap = 200; K.start({ kind: 'continent', id: 'boss_c1' });
const atk2 = P.totalATK();
assert(K.estimate('tmp_multi') === Math.round(atk2 * 0.33 * 6 * MIT), '多段傷害 = round(ATK×倍率×段數×減傷)');
assert(K.estimate('tmp_multi') > Math.floor(atk2 * 0.33 * MIT) * 6, '不再因先取整而短少');
K.retreat();

console.log('rounding.test 完成');
