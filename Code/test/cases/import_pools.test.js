const { S, G, assert } = require('../harness');
/* §9.5 匯入獎池 JSON —— 多人連線版已停用,改為驗證「擋得住」+「舊存檔仍相容」 */

S.newSave('匯入');
assert(!G.itemRef('wp_custom_1'), '匯入前無此條目');

const custom = { id: 'wp_custom_1', 名稱: '自訂劍', 類型: '武器', 子類型: '單手劍', 稀有度: '稀有', 所屬大陸: 'c1', 圖示: '🗡️', 基礎ATK: 20 };

// 停用後一律拒絕,且不得寫入存檔
assert(!G.importPools(JSON.stringify({ c1: [custom] })).ok, '字串 JSON 被拒');
assert(!G.importPools({ pools: { c1: [custom] } }).ok, '物件格式被拒');
assert(!G.itemRef('wp_custom_1'), '被拒後獎池未被汙染');
assert(!(S.save.importedPools || []).length, '被拒後存檔未留下匯入紀錄');

// 舊存檔相容:先前已匯入過的條目,開機仍須併回獎池,否則玩家背包裡的東西會查無定義
S.save.importedPools = [{ c1: [custom] }];
G.applyImportedPools();
assert(G.itemRef('wp_custom_1') && G.itemRef('wp_custom_1').基礎ATK === 20, 'applyImportedPools 仍可重載舊存檔條目');

console.log('\n匯入獎池冒煙完成(功能已停用)。');
