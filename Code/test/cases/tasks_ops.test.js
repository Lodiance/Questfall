const { S, T, assert } = require('../harness');
const I = QF.systems.importer;
/* §5 母子同批匯入;§4 刪除母子相依 + 完成相依 */

// ---- #1 母子同批匯入(子任務排在母任務之前也可)----
S.newSave('匯入母子');
const text = ['[黃金] 子步驟一 >論文', '[史詩][里程碑] 論文', '[黃金] 子步驟二 >論文'].join('\n');
const pv = I.preview(text);
assert(pv.rows.length === 3 && pv.rows.every((r) => r.ok), '母子同批(子在母前)預覽全數有效');
I.commit(pv.rows);
let c = S.char();
const parent = c.tasks.find((t) => t.名稱 === '論文');
const kids = c.tasks.filter((t) => parent && t.母任務id === parent.id);
assert(parent && parent.類型 === '里程碑', '母任務已建立');
assert(kids.length === 2, '兩個子任務都正確關聯母任務(依母任務優先建立)');

// preview:母任務不存在也不在批次 → 該列標錯
const pv2 = I.preview('[黃金] 孤兒任務 >不存在的母');
assert(!pv2.rows[0].ok && /找不到母任務/.test(pv2.rows[0].error), '母任務缺失 → 預覽標錯');

// ---- #4 刪除:母任務不可早於子任務刪除 ----
S.newSave('刪除'); c = S.char();
const mp = T.create({ 名稱: '里程碑M', 難度: '史詩', 類型: '里程碑' });
const k1 = T.create({ 名稱: '子1', 難度: '白銀', 母任務id: mp.id });
T.create({ 名稱: '子2', 難度: '白銀', 母任務id: mp.id });
const rBlock = T.remove(mp.id);
assert(!rBlock.ok && rBlock.hasChildren && rBlock.childCount === 2, '母任務有子任務 → 直接刪除被擋');
assert(c.tasks.some((t) => t.id === mp.id), '被擋後母任務仍在');
const rChild = T.remove(k1.id);
assert(rChild.ok && !c.tasks.some((t) => t.id === k1.id), '子任務可單獨刪除');
const rCas = T.remove(mp.id, { cascade: true });
assert(rCas.ok && rCas.removed === 2 && !c.tasks.some((t) => t.id === mp.id || t.母任務id === mp.id), 'cascade 一併刪母 + 剩餘子');

// ---- #4 完成:母任務不可早於子任務結束(自動結算)----
S.newSave('完成相依'); c = S.char();
const mp2 = T.create({ 名稱: 'M2', 難度: '史詩', 類型: '里程碑' });
const a = T.create({ 名稱: 'A', 難度: '白銀', 母任務id: mp2.id });
const b = T.create({ 名稱: 'B', 難度: '白銀', 母任務id: mp2.id });
assert(T.complete(mp2.id) === null, '里程碑母任務不可直接完成');
T.complete(a.id);
assert(mp2.狀態 !== '完成', '僅部分子任務完成 → 母任務未結算');
T.complete(b.id);
assert(mp2.狀態 === '完成', '子任務全完成 → 母任務自動結算(母不早於子結束)');

// ---- 封存 / 解除封存 可逆 ----
S.newSave('封存'); c = S.char();
const z = T.create({ 名稱: '要封存的任務', 難度: '白銀', 類型: '一次性' });
T.archive(z.id);
assert(z.狀態 === '封存', '封存 → 狀態=封存');
assert(T.complete(z.id) === null, '封存任務不可完成');
T.unarchive(z.id);
assert(z.狀態 === '待辦' && z.完成時間 === null, '解除封存 → 還原為待辦(可再做)');

// ---- // → 描述(且不污染名稱/母任務)----
S.newSave('描述匯入');
const pvD = I.preview('[鑽石] 分析 #研究 >母任務X // 這是描述\n[史詩][里程碑] 母任務X #研究');
assert(pvD.rows.every((r) => r.ok), '母子 + // 描述 全部有效');
const rA = pvD.rows.find((r) => r.task.名稱 === '分析');
assert(rA.task.描述 === '這是描述' && rA.task.母任務名 === '母任務X', '// 後存成描述,母任務名不被污染');
I.commit(pvD.rows);
c = S.char();
const tA = c.tasks.find((t) => t.名稱 === '分析');
assert(tA.描述 === '這是描述' && c.tasks.find((t) => t.id === tA.母任務id).名稱 === '母任務X', '建立後描述與母子關聯皆正確');

// ---- 重複標示 + 略過 ----
S.newSave('重複匯入'); c = S.char();
T.create({ 名稱: '重複任務', 難度: '白銀', 類型: '一次性' });
const pvR = I.preview('[黃金] 重複任務 #研究\n[白銀] 新任務 #研究');
assert(pvR.rows.find((r) => r.task.名稱 === '重複任務').dup === true, '同名既有任務 → 標記 dup');
assert(pvR.rows.find((r) => r.task.名稱 === '新任務').dup === false, '不同名 → 非 dup');
const cSkip = I.commit(pvR.rows, { skipExisting: true });
assert(cSkip.length === 1 && cSkip[0].名稱 === '新任務', '略過已存在 → 只建新任務');
const cAll = I.commit(pvR.rows);
assert(cAll.length === 2, '不略過 → 兩筆都建(允許刻意重複)');

console.log('\n任務匯入/刪除/相依/封存/描述/重複冒煙完成。');
