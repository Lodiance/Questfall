const { S, K, P, T, assert } = require('../harness');
const PR=QF.systems.progression, X=QF.systems.classes;
S.newSave('收藏家'); let c=S.char();
// 隱藏職:c4 前不解鎖
c.stats.maxDayTasks=10; c.tower.clearedFloors=50;
PR.checkHiddenClassUnlock();
assert(c.hiddenClassesUnlocked.length===0,'c4 前不解鎖隱藏職');
// c4 後 → 月蝕解鎖
PR.ensureContinent('c4'); c.continents.c4.bossDefeated=true;
PR.checkHiddenClassUnlock();
assert(c.hiddenClassesUnlocked.includes('cls_eclipse'),'c4 後 + 單日10塔50 → 月蝕解鎖');
// bosses_killed 6 → 狂戰;has_item 緋色雙星 → 血劍魔
c.stats.bossesKilled=6; c.inventory.weapons.push({iid:'x',ref:'wp_crimson_twin',level:0,breakthrough:0});
PR.checkHiddenClassUnlock();
assert(c.hiddenClassesUnlocked.includes('cls_berserker') && c.hiddenClassesUnlocked.includes('cls_bloodsword'),'狂戰/血劍魔解鎖');
// 轉入隱藏職(清空職業技能,佔位無新技)
c.level=10; X.changeClass('cls_sword');
const r=X.changeClass('cls_eclipse');
assert(r.ok===false || c.class==='cls_eclipse','可轉入隱藏職(或需卷軸)');
// 圖鑑:未取得剪影;禁忌未得不顯示
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('codex');
const cells=qsa(byId['page-container'],'.codex-cell');
assert(cells.length>=9,'圖鑑武器格渲染');
assert(cells.some(el=>el.classList.contains('silh')),'未取得武器顯示剪影');
assert(!cells.some(el=>el.textContent.includes('緋色雙星')),'未取得禁忌不顯示於圖鑑');
// 稱號分頁
qsa(byId['page-container'],'.tab').find(t=>t.textContent==='稱號').click();
assert(qsa(byId['page-container'],'.card').length>=2,'稱號分頁:公會+征服');
console.log('\nP4c(圖鑑/隱藏職)冒煙完成。');
