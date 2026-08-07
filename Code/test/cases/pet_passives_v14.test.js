/* v1.4.0 §10.1 新增 4 種寵物被動(atk_pct/mat/explore/pierce)的接線驗證:
 * 各自接進 progression.totalATK / tasks.applyRewards(材料掉率) / tasks.computeRewards(探索度) / combat.defFactor(穿透)。 */
const { S, T, assert } = require('../harness');
const PET = QF.systems.pets, P = QF.systems.progression, K = QF.systems.combat, CFG = QF.data.CONFIG;

function givePet(c, iid, ref) {
  c.inventory.pets.push({ iid, ref, level: 1, exp: 0, star: 0, dupProgress: 0 });
  PET.setActive(iid);
}

// ---- atk_pct:熔蛇(pet_c5_r,+3%)----
S.newSave('atk_pct測試'); let c = S.char();
const atkBefore = P.totalATK();
givePet(c, 'pAtk', 'pet_c5_r');
const atkAfter = P.totalATK();
assert(atkAfter > atkBefore, '寵物 atk_pct 被動提高總攻擊力');

// ---- explore:霧蝶(pet_c4_e,+5%)。用神話難度(探索度基礎 50)避免小基數被 floor 吃掉差異 ----
S.newSave('explore測試'); c = S.char();
c.explorePoints = 0;
T.complete(T.create({ 名稱: '無寵物', 類型: '一次性', 難度: '神話' }).id);
const noPetExplore = c.explorePoints;
S.newSave('explore測試2'); c = S.char();
givePet(c, 'pExp', 'pet_c4_e');
c.explorePoints = 0;
T.complete(T.create({ 名稱: '有寵物', 類型: '一次性', 難度: '神話' }).id);
const withPetExplore = c.explorePoints;
assert(withPetExplore > noPetExplore, `寵物 explore 被動提高探索度獲得(${noPetExplore}→${withPetExplore})`);

// ---- mat:雪獾(pet_c3_e,+5%)。用固定 Math.random 讓「原本不會掉」的機率剛好被寵物加成推過門檻 ----
S.newSave('mat測試'); c = S.char();
givePet(c, 'pMat', 'pet_c3_e');
const origRandom = Math.random;
Math.random = () => CFG.craftMatDropRate + 0.01; // 略高於基礎掉率、略低於「基礎+寵物5%」
try {
  const before = (c.inventory.materials || {}).mat_iron || 0;
  T.complete(T.create({ 名稱: '材料測試', 類型: '一次性', 難度: '白銀' }).id);
  const after = (c.inventory.materials || {}).mat_iron || 0;
  assert(after > before, '固定隨機值下,寵物 mat 被動把原本不會掉的材料機率推過門檻');
} finally { Math.random = origRandom; }

// ---- pierce:毒蛛(pet_c4_r,+3%)。對有防禦力的目標,穿透應降低有效減傷、提高預估傷害。
// 3% 對單次估傷的影響在四捨五入下可能被吃掉,故拉滿等級/星級放大效果(同 pet_star.test 的作法),
// 只為了讓差異穩定超過取整誤差,不代表正常遊玩會有這個數值。 ----
S.newSave('pierce測試'); c = S.char();
c.level = 99; c.ap = 80;
c.continents.c1 = { explore: 90, bossDefeated: false, instructorTrialProgress: {}, challenge: { active: false } };
K.start({ kind: 'continent', id: 'boss_c1' });
const noPetDmg = K.estimate('sk_swift');
K.retreat();
c.inventory.pets.push({ iid: 'pPierce', ref: 'pet_c4_r', level: 1000, exp: 0, star: CFG.pet.starMax, dupProgress: 0 });
PET.setActive('pPierce');
c.continents.c1 = { explore: 90, bossDefeated: false, instructorTrialProgress: {}, challenge: { active: false } };
K.start({ kind: 'continent', id: 'boss_c1' });
const withPetDmg = K.estimate('sk_swift');
K.retreat();
assert(withPetDmg > noPetDmg, `寵物 pierce 被動提高預估傷害(${noPetDmg}→${withPetDmg})`);

console.log('pet_passives_v14.test 完成');
