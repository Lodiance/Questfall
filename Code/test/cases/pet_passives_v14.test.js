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

/* ---- v1.4.3 §10 顯示精度:被動每升一級,面板數字都必須改變 ----
 * 舊制用 Math.round(v*100) 顯示整數,基礎值 3.5% 的被動會連續 14 級卡在「4%」,
 * 玩家誤判「升級沒變強」。這裡直接鎖住「相鄰等級的顯示字串不得相同」。 */
const U = QF.core.utils;
assert(U.pctStr(0.035) === '3.50', `pctStr 預設 2 位小數(得到 ${U.pctStr(0.035)})`);
assert(U.pctStr(0.035, 1) === '3.5', 'pctStr 可指定小數位數');
assert(U.pctStr(null) === '0.00', 'pctStr 對 null 回傳 0.00 而非 NaN');

// 最嚴苛的兩個基礎值(稀有 3%、傳說副 3.5%);等級係數在 Lv50 封頂,只檢查會成長的區間
S.newSave('顯示精度'); c = S.char();
['pet_c1_r', 'pet_grass_wolf'].forEach((ref) => {
  c.inventory.pets.length = 0;
  c.inventory.pets.push({ iid: 'pFmt', ref, level: 1, exp: 0, star: 0, dupProgress: 0 });
  const pet = c.inventory.pets[0];
  const shown = (lv) => { pet.level = lv; return PET.passiveDetail(pet).map((b) => U.pctStr(b.value)).join('|'); };
  for (let lv = 1; lv < 50; lv++) {
    assert(shown(lv) !== shown(lv + 1), `${ref} Lv${lv}→${lv + 1} 顯示值必須變化(${shown(lv)} → ${shown(lv + 1)})`);
  }
});

/* ---- v1.4.4 §10.3:寵物升級事件(補上原本沒接的通知)----
 * pets.js 原本就有 emit('pet:levelup', …),但整個 repo 沒有任何監聽端 —— 升級是
 * 靜音發生的,玩家得自己跑去背包才會發現。這裡鎖住兩件事:
 * 1. 事件確實會發,且 payload 帶 from/to 讓 UI 能算出「舊值 → 新值」。
 * 2. 大筆 EXP 一次跨多級時只 emit 一次(比照 progression.gainExp 的整段 summary 作法),
 *    不會每級各發一次造成 UI 疊多個提示。 */
S.newSave('寵物升級事件'); c = S.char();
c.inventory.pets.push({ iid: 'pLvl', ref: 'pet_grass_wolf', level: 1, exp: 0, star: 0, dupProgress: 0 });
PET.setActive('pLvl');
let lvEvents = [];
QF.core.events.on('pet:levelup', (e) => lvEvents.push(e));

// 小量 EXP,只夠升 1 級
const petBefore = c.inventory.pets[0];
const need1 = Math.ceil(CFG.expToNext(1) / CFG.pet.expRatio) + 1;
PET.gainExp(need1);
assert(lvEvents.length === 1, `小量 EXP 只跨 1 級 → 只 emit 1 次(實際 ${lvEvents.length} 次)`);
assert(lvEvents[0].from === 1 && lvEvents[0].to === petBefore.level && petBefore.level > 1, 'pet:levelup payload 的 from/to 正確反映跨級範圍');
assert(lvEvents[0].ref === 'pet_grass_wolf' && lvEvents[0].iid === 'pLvl', 'pet:levelup payload 帶 ref/iid 供 UI 查回寵物實例');

// 大量 EXP,一次跨多級 → 仍只 emit 一次(summary,不逐級發)
lvEvents = [];
const fromBig = petBefore.level;
PET.gainExp(need1 * 50);
assert(petBefore.level > fromBig + 1, '大量 EXP 確實一次跨了超過 1 級(前提成立才能驗證下一條)');
assert(lvEvents.length === 1, `大筆 EXP 跨多級仍只 emit 1 次,不逐級發(實際 ${lvEvents.length} 次)`);
assert(lvEvents[0].from === fromBig && lvEvents[0].to === petBefore.level, 'summary 事件的 from/to 涵蓋整段跨級範圍');

console.log('pet_passives_v14.test 完成');
