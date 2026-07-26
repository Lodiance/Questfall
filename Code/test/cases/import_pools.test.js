const { S, G, assert } = require('../harness');
/* §9.5 匯入獎池 JSON */

S.newSave('匯入');
assert(!G.itemRef('wp_custom_1'), '匯入前無此條目');

const r = G.importPools(JSON.stringify({ c1: [
  { id: 'wp_custom_1', 名稱: '自訂劍', 類型: '武器', 子類型: '單手劍', 稀有度: '稀有', 所屬大陸: 'c1', 圖示: '🗡️', 基礎ATK: 20 },
] }));
assert(r.ok && r.added === 1 && r.updated === 0, '匯入成功:新增 1');
assert(G.itemRef('wp_custom_1') && G.itemRef('wp_custom_1').名稱 === '自訂劍', '匯入後 itemRef 找得到');
assert((S.save.importedPools || []).length === 1, '存檔保留匯入紀錄');

// 同 id 覆蓋(接受物件也接受 { pools:{…} })
const r2 = G.importPools({ pools: { c1: [
  { id: 'wp_custom_1', 名稱: '自訂劍改', 類型: '武器', 子類型: '單手劍', 稀有度: '史詩', 所屬大陸: 'c1', 圖示: '🗡️', 基礎ATK: 40 },
] } });
assert(r2.ok && r2.updated === 1 && r2.added === 0, '同 id 覆蓋(updated=1)');
assert(G.itemRef('wp_custom_1').基礎ATK === 40, '覆蓋後數值更新為 40');

// 錯誤處理
assert(!G.importPools('{ bad json').ok, 'JSON 格式錯誤被拒');
assert(!G.importPools({}).ok, '空物件(無有效條目)被拒');
assert(!G.importPools([]).ok, '陣列格式被拒');

// 開機重載冪等
G.applyImportedPools();
assert(G.itemRef('wp_custom_1') && G.itemRef('wp_custom_1').基礎ATK === 40, 'applyImportedPools 重載後條目仍在');

console.log('\n匯入獎池冒煙完成。');
