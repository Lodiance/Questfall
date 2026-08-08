/* v1.3.5 §9.5 重複武器/防具改一律保留(不再自動轉素材);
 * 拆解一律補發通用突破石(不分是否重複);autoDismantleDupe 選配(預設關)、批次分解。 */
const { S, G, F, assert } = require('../harness');
const CFG = QF.data.CONFIG;

S.newSave('重複保留'); const c = S.char();

// ---- 重複武器保留在背包(不再自動轉素材)----
const weaponPool = QF.data.GACHA_POOLS.c1.filter((i) => i.類型 === '武器');
weaponPool.forEach((it) => {
  if (!c.inventory.weapons.some((w) => w.ref === it.id)) c.inventory.weapons.push({ iid: QF.core.utils.uuid(), ref: it.id, level: 0, breakthrough: 0 });
});
const before1 = c.inventory.weapons.length;
c.tickets.c1 = 5;
const r1 = G.draw('c1', 'weapon');
assert(r1.ok && r1.dup === true, '已擁有全部武器類型時,任何成功抽卡皆為重複');
assert(c.inventory.weapons.length === before1 + 1, '重複武器保留:背包多一把(新 iid、同 ref),不再轉素材');
assert(!r1.autoDismantled, '預設關閉自動分解 → 這次不應被自動分解');

// ---- 重複防具保留在背包 ----
const armorPool = (QF.data.ARMOR || []).filter((a) => a.所屬大陸 === 'c1');
armorPool.forEach((it) => {
  if (!c.inventory.armorBag.some((a) => a.ref === it.id)) c.inventory.armorBag.push({ iid: QF.core.utils.uuid(), ref: it.id, level: 0, breakthrough: 0 });
});
const beforeA = c.inventory.armorBag.length;
c.tickets.c1 = 5;
// c1 防具只有「稀有」一階(見 data/armor.js);強制稀有保底,避免這次剛好擲出「普通」時
// 級聯(candidatesFor 只往下找)找不到任何防具條目而退成素材,讓斷言不穩定。
c.pity['c1:armor'] = { rare: CFG.gacha.pity.c1.rare - 1, epic: 0, legend: 0 };
const rA = G.draw('c1', 'armor');
assert(rA.ok && rA.dup === true, '已擁有全部防具部件時,任何成功抽卡皆為重複');
assert(c.inventory.armorBag.length === beforeA + 1, '重複防具保留:背包多一件');

// ---- 開啟自動分解:重複武器立即分解,不留在背包 ----
QF.core.state.save.settings.autoDismantleDupe = { enabled: true, maxRarity: '傳說' };
const before2 = c.inventory.weapons.length;
c.tickets.c1 = 5;
const r2 = G.draw('c1', 'weapon');
assert(r2.ok && r2.dup === true && r2.autoDismantled === true, '開啟自動分解 → 重複武器標記已分解');
assert(c.inventory.weapons.length === before2, '開啟自動分解 → 背包數量淨增 0(先加後拆)');
QF.core.state.save.settings.autoDismantleDupe = { enabled: false, maxRarity: '稀有' }; // 還原

// ---- 拆解一律補發通用突破石(不分是否重複,§9.5)----
c.inventory.materials = {};
const wRef = weaponPool.find((i) => i.稀有度 === '稀有');
const dupIid = c.inventory.weapons.find((w) => w.ref === wRef.id && w.iid !== c.equippedWeapon).iid;
const before3 = { mat: c.inventory.materials['bt_uni_coarse'] || 0 };
const dr = F.dismantle(dupIid);
assert(dr.ok, '拆解成功');
const expectCnt = CFG.forge.btDupeStone['稀有'];
assert((c.inventory.materials['bt_uni_coarse'] || 0) === before3.mat + expectCnt, `拆解稀有武器補發 ${expectCnt} 顆通用粗製突破石(不限重複品)`);

// ---- 批次分解:只清未裝備+未強化+未收藏的素體 ----
S.newSave('批次分解'); const c3 = S.char();
weaponPool.forEach((it) => { if (!c3.inventory.weapons.some((w) => w.ref === it.id)) c3.inventory.weapons.push({ iid: QF.core.utils.uuid(), ref: it.id, level: 0, breakthrough: 0 }); });
const leveledIid = c3.inventory.weapons.find((w) => w.ref === weaponPool[1].id).iid;
c3.stones = 999; c3.gold = 999999;
F.enhance(leveledIid); // 這把已強化,批次分解不該動到它
const starredIid = c3.inventory.weapons.find((w) => w.ref === weaponPool[2].id).iid;
(c3.inventory.starred || (c3.inventory.starred = {}))[starredIid] = true; // 這把收藏了,批次分解不該動到它

const preview = F.batchEligible('weapon');
assert(!preview.some((w) => w.iid === leveledIid), '已強化的武器不在批次分解名單內');
assert(!preview.some((w) => w.iid === starredIid), '已收藏的武器不在批次分解名單內');
assert(!preview.some((w) => w.iid === c3.equippedWeapon), '裝備中的武器不在批次分解名單內');

const beforeCount = c3.inventory.weapons.length;
const eligibleCount = preview.length;

// ---- v1.4.1:批次分解預覽的逐項明細(items[])須與總量統計(totals)自洽 ----
const previewFull = F.batchDismantlePreview('weapon');
assert(previewFull.count === eligibleCount, '批次分解預覽 count 與 batchEligible 數量一致');
const groupCountSum = previewFull.items.reduce((s, g) => s + g.count, 0);
assert(groupCountSum === previewFull.count, '批次分解逐項明細的件數加總等於總件數');
const matKeys = new Set(Object.keys(previewFull.totals.mats)
  .concat(...previewFull.items.map((g) => Object.keys(g.mats))));
matKeys.forEach((m) => {
  const sum = previewFull.items.reduce((s, g) => s + (g.mats[m] || 0), 0);
  assert(sum === (previewFull.totals.mats[m] || 0), `批次分解逐項明細材料 ${m} 加總與總量一致`);
});
assert(previewFull.items.reduce((s, g) => s + g.stones, 0) === previewFull.totals.stones, '批次分解逐項明細突破石加總與總量一致');
assert(previewFull.items.reduce((s, g) => s + g.rareStones, 0) === previewFull.totals.rareStones, '批次分解逐項明細稀有石加總與總量一致');
assert(previewFull.items.reduce((s, g) => s + g.gold, 0) === previewFull.totals.gold, '批次分解逐項明細金幣加總與總量一致');

const res = F.batchDismantle('weapon');
assert(res.ok && res.count === eligibleCount, `批次分解處理 ${eligibleCount} 把`);
assert(c3.inventory.weapons.length === beforeCount - eligibleCount, '批次分解後背包數量正確減少');
assert(c3.inventory.weapons.some((w) => w.iid === leveledIid), '已強化的武器仍在背包');
assert(c3.inventory.weapons.some((w) => w.iid === starredIid), '已收藏的武器仍在背包');
assert(c3.inventory.weapons.some((w) => w.iid === c3.equippedWeapon), '裝備中的武器仍在背包');

console.log('dup_keep.test 完成');
