/* v1.3.1 §CONFIG.grants 一次性發放:全服 / 指定帳號(owners)/ 有效期限(expiresAt) */
const { S, assert } = require('../harness');
const CFG = QF.data.CONFIG;

/** 造一份「還沒領過任何補償」的既有存檔(新存檔會把所有 grant 標成已發,測不到發放) */
function oldSave() {
  const raw = JSON.parse(JSON.stringify(S.newSave('領獎者')));
  raw.grants = {};
  return raw;
}

// ---- 全服補償:沒有 owners → 每個帳號都發,且與登入狀態無關 ----
CFG.grants.push({ id: 'test_all', 說明: '全服測試', gold: 1000 });
S.setCloudUid(null);
S.replaceSave(oldSave());
assert(!!S.save.grants.test_all, '全服補償:未登入也照發');
const allGold = S.char().gold;
assert(allGold >= 1000, '全服補償金幣入帳');
S.applyGrantsNow('uid-A');
assert(S.char().gold === allGold, '同一筆補償不會發第二次');

// ---- 指定帳號:owners 命中才發 ----
CFG.grants.push({ id: 'test_target', 說明: '個人補償測試', owners: ['uid-A'], gold: 5000 });
S.setCloudUid(null);
S.replaceSave(oldSave());
assert(!('test_target' in S.save.grants),
  '未登入 → 指定帳號的補償跳過,且**不標記已發**(標記下去就永遠發不出來了)');

const before = S.char().gold;
S.applyGrantsNow('uid-B');
assert(!('test_target' in S.save.grants), '不是目標帳號 → 仍不發、仍不標記');
assert(S.char().gold === before, '不是目標帳號 → 金幣不變');

S.applyGrantsNow('uid-A');
assert(!!S.save.grants.test_target, '目標帳號登入 → 補發');
assert(S.char().gold === before + 5000, '目標帳號金幣入帳');

const afterTarget = S.char().gold;
S.applyGrantsNow('uid-A');
assert(S.char().gold === afterTarget, '指定帳號的補償同樣只發一次');

// ---- 有效期限 ----
CFG.grants.push({ id: 'test_expired', 說明: '過期測試', expiresAt: '2020-01-01', gold: 999 });
CFG.grants.push({ id: 'test_future', 說明: '未過期測試', expiresAt: '2999-12-31', gold: 7 });
S.setCloudUid(null);
S.replaceSave(oldSave());
assert(!('test_expired' in S.save.grants), '過期的補償不發放,也不標記(讓它單純消失)');
assert(!!S.save.grants.test_future, '未過期的補償照常發放');

// ---- 多個目標帳號 ----
CFG.grants.push({ id: 'test_multi', 說明: '多人補償', owners: ['uid-X', 'uid-Y'], gold: 300 });
S.setCloudUid(null);
S.replaceSave(oldSave());
const multiBefore = S.char().gold;
S.applyGrantsNow('uid-Y');
assert(!!S.save.grants.test_multi && S.char().gold === multiBefore + 300, 'owners 陣列內任一帳號都發得到');

// ---- stones(強化石):角色欄位,與 materials 是分開存的,不要跟材料混在一起發錯地方 ----
CFG.grants.push({ id: 'test_stones', 說明: '強化石補償測試', stones: 8, materials: { mat_iron: 2, bt_uni_coarse: 2 } });
S.setCloudUid(null);
S.replaceSave(oldSave());
assert(S.char().stones === 8, '強化石發到角色欄位 c.stones,不是 materials');
assert((S.char().inventory.materials || {}).mat_iron === 2, '材料照常發到 inventory.materials');
assert((S.char().inventory.materials || {}).bt_uni_coarse === 2, '突破石(bt_uni_coarse)一樣走 materials');

// ---- statsAdjust:校正舊版 bug 造成的歷史髒數字,下限夾 0 ----
CFG.grants.push({ id: 'test_stats_fix', 說明: '數據校正測試', owners: ['uid-Z'], statsAdjust: { bossesKilled: -1 } });
S.setCloudUid(null);
S.replaceSave(oldSave());
S.char().stats.bossesKilled = 3;
S.applyGrantsNow('uid-Z');
assert(S.char().stats.bossesKilled === 2, 'statsAdjust 對指定帳號扣減對應欄位');

CFG.grants.push({ id: 'test_stats_floor', 說明: '數據校正下限測試', owners: ['uid-Z2'], statsAdjust: { bossesKilled: -5 } });
S.setCloudUid(null);
S.replaceSave(oldSave());
S.char().stats.bossesKilled = 1;
S.applyGrantsNow('uid-Z2');
assert(S.char().stats.bossesKilled === 0, 'statsAdjust 扣過頭時夾在 0,不會變負數');

// ---- 離線版(永遠沒有 uid)拿不到指定帳號的補償,但全服的照常 ----
S.setCloudUid(null);
S.replaceSave(oldSave());
assert(!!S.save.grants.test_all, '離線版:全服補償照常');
assert(!('test_target' in S.save.grants), '離線版:指定帳號的補償拿不到(無 uid)');

console.log('grants.test 完成');
