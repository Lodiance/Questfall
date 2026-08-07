/* v1.3.5 §10 寵物星級:重複寵物自動升星(不詢問玩家),滿星後改發通用突破石;
 * 等級係數上限(levelCoeffCap)避免疊上星級後遠超套裝/詞條同量級。
 * v1.4.0 §10.1:被動改陣列(可有主+副),傳說主被動基礎值 0.04→0.07。 */
const { S, G, assert } = require('../harness');
const PET = QF.systems.pets, CFG = QF.data.CONFIG;

S.newSave('寵物星級'); const c = S.char();

// ---- onDuplicate 逐星推進(星0→5 共需 1+2+3+4+5=15 隻重複)----
c.inventory.pets.push({ iid: 'p1', ref: 'pet_grass_wolf', level: 1, exp: 0, star: 0, dupProgress: 0 });
const p = c.inventory.pets.find((x) => x.iid === 'p1');
let totalDup = 0;
for (let star = 0; star < CFG.pet.starMax; star++) {
  const need = CFG.pet.starDupNeed(star);
  for (let i = 1; i < need; i++) {
    const r = PET.onDuplicate('pet_grass_wolf'); totalDup++;
    assert(r.starred === false, `★${star}→${star + 1} 累積中(${i}/${need})不升星`);
  }
  const r = PET.onDuplicate('pet_grass_wolf'); totalDup++;
  assert(r.starred === true && r.star === star + 1, `累積滿 ${need} 隻 → 升至 ★${star + 1}`);
  assert(p.dupProgress === 0, '升星後進度歸零');
}
assert(totalDup === 15, `滿星共消耗 15 隻重複(實際 ${totalDup})`);
assert(p.star === CFG.pet.starMax, '已達星級上限');

// ---- 滿星後重複 → 呼叫端應改發通用突破石(不再升星)----
const maxed = PET.onDuplicate('pet_grass_wolf');
assert(maxed.maxed === true && maxed.starred === false, '滿星後重複 → maxed=true,不再升星');

// ---- 被動加成:等級係數封頂 + 星級係數(§10)----
c.activePet = 'p1';
p.level = 1; p.star = 0;
const base = 0.07; // pet_grass_wolf 主被動基礎值(exp,§10.1 v1.4.0 由 0.04 調升)
const subBase = 0.035; // 副被動基礎值(explore)
const bonus0 = PET.passiveBonus('exp');
assert(Math.abs(bonus0 - base * (1 + 1 * CFG.pet.passiveGrowth) * 1) < 1e-9, 'Lv.1 ★0 主被動 = 基礎值 × 等級係數');

p.level = 1000; p.star = CFG.pet.starMax; // 極端等級,驗證封頂生效
const bonusCap = PET.passiveBonus('exp');
const expectCap = base * CFG.pet.levelCoeffCap * (1 + CFG.pet.starMax * CFG.pet.starBonus);
assert(Math.abs(bonusCap - expectCap) < 1e-9, `等級係數封頂於 ${CFG.pet.levelCoeffCap}(未封頂會遠超此值)`);

// ---- §10.1 v1.4.0:副被動(不同 type)獨立計算,同一套等級/星級係數 ----
const subCap = PET.passiveBonus('explore');
const expectSubCap = subBase * CFG.pet.levelCoeffCap * (1 + CFG.pet.starMax * CFG.pet.starBonus);
assert(Math.abs(subCap - expectSubCap) < 1e-9, '副被動(explore)獨立於主被動(exp)正確計算');
assert(PET.passiveBonus('gold') === 0, '未持有的被動 type 回傳 0');

const detail = PET.passiveDetail(p);
assert(detail.length === 2 && detail.some((d) => d.type === 'exp') && detail.some((d) => d.type === 'explore'),
  'passiveDetail 回傳主+副兩條被動明細');

// ---- gacha 整合:寵物保底命中 + 重複自動升星(不跳彈窗、不需玩家選擇)----
S.newSave('寵物整合'); const c2 = S.char();
c2.inventory.pets.push({ iid: 'p2', ref: 'pet_grass_wolf', level: 1, exp: 0, star: 0, dupProgress: 0 });
c2.tickets.c1 = 5;
c2.pity['c1:pet'] = { rare: 0, epic: 0, legend: CFG.gacha.petPool.pity.legend - 1 }; // 下一抽必觸發保底
let r1 = G.draw('c1', 'pet');
assert(r1.ok && r1.item.id === 'pet_grass_wolf', '寵物分池保底命中傳說');
assert(r1.dup === true && r1.petStarred === true && r1.petStar === 1, '已持有 → 重複自動升星至 ★1,無需玩家選擇');
assert(c2.inventory.pets.filter((x) => x.ref === 'pet_grass_wolf').length === 1, '重複寵物不會變成第二隻背包物品,只會升星');

// ---- gacha 整合:滿星後重複 → 改發通用突破石 ----
const p2 = c2.inventory.pets.find((x) => x.iid === 'p2'); p2.star = CFG.pet.starMax;
c2.tickets.c1 = 5;
c2.pity['c1:pet'] = { rare: 0, epic: 0, legend: CFG.gacha.petPool.pity.legend - 1 };
c2.inventory.materials = {};
let r2 = G.draw('c1', 'pet');
assert(r2.ok && r2.petMaxed === true, '滿星後重複 → petMaxed=true');
const tier = CFG.forge.btTierByRarity['傳說']; const cnt = CFG.forge.btDupeStone['傳說'];
assert((c2.inventory.materials['bt_uni_' + tier] || 0) === cnt, `滿星重複改發 ${cnt} 顆通用${tier}突破石`);

console.log('pet_star.test 完成');
