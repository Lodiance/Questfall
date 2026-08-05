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
// v1.3.0 §4.2:[里程碑] 已成為相容別名 → 解析為一次性;母任務身分由「有子任務」決定
assert(parent && parent.類型 === '一次性', '母任務已建立(里程碑別名 → 一次性)');
assert(T.hasChildren(parent), '有子任務 → 即為母任務');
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

// ---- 防重複:名稱+截止日+母任務 三鍵 ----
S.newSave('重複匯入'); c = S.char();
T.create({ 名稱: '固定任務', 難度: '白銀', 類型: '一次性', 截止日: '2026-08-01' });
// helper 直測
assert(T.exactDuplicate('固定任務', '2026-08-01', null), 'exactDuplicate:三鍵皆同 → 命中');
assert(!T.exactDuplicate('固定任務', '2099-01-01', null), 'exactDuplicate:截止日不同 → 不命中');
assert(T.sameNameActive('固定任務'), 'sameNameActive:同名命中');
// 完全相同 → exact,一律不建
const pvE = I.preview('[黃金] 固定任務 @2026-08-01 #研究');
assert(pvE.rows[0].dupType === 'exact', '名稱+截止日+母任務皆同 → exact');
assert(I.commit(pvE.rows).length === 0, 'exact 完全重複 → 一律不建立');
// 同名但截止日不同 → soft(name),預設仍建
const pvN = I.preview('[黃金] 固定任務 @2026-09-09 #研究');
assert(pvN.rows[0].dupType === 'name', '同名但截止日不同 → name(soft)');
assert(I.commit(pvN.rows).length === 1, 'soft 預設仍建立(交由使用者)');
// soft 可略過
const pvN2 = I.preview('[黃金] 固定任務 @2026-10-10 #研究\n[白銀] 全新任務 #研究');
const cSkip = I.commit(pvN2.rows, { skipExisting: true });
assert(cSkip.length === 1 && cSkip[0].名稱 === '全新任務', 'skipExisting → 略過 soft 同名,只建全新');

// ---- 母任務(非里程碑)不可手動完成;子任務全完成才自動結算 ----
S.newSave('母完成'); c = S.char();
const mpar = T.create({ 名稱: '母', 難度: '鑽石', 類型: '一次性' });
const ca = T.create({ 名稱: '子甲', 難度: '白銀', 母任務id: mpar.id });
const cb = T.create({ 名稱: '子乙', 難度: '白銀', 母任務id: mpar.id });
assert(T.hasChildren(mpar) && T.complete(mpar.id) === null, '有子任務的母任務不可手動完成');
assert(mpar.狀態 === '待辦', '被擋後母任務仍待辦');
T.complete(ca.id);
assert(mpar.狀態 !== '完成', '僅一個子完成 → 母未結算');
T.complete(cb.id);
assert(mpar.狀態 === '完成', '子任務全完成 → 母自動結算');

// ---- 多層自動結算(孫完成 → 父、祖層層結算)----
S.newSave('多層結算'); c = S.char();
const g = T.create({ 名稱: '祖', 難度: '鑽石', 類型: '一次性' });
const m = T.create({ 名稱: '父', 難度: '鑽石', 類型: '一次性', 母任務id: g.id });
const s = T.create({ 名稱: '孫', 難度: '白銀', 母任務id: m.id });
T.complete(s.id);
assert(m.狀態 === '完成' && g.狀態 === '完成', '孫完成 → 父與祖層層自動結算');

// ---- 多層 cascade 刪除:頂層 → 所有後代一併刪(不留孤兒)----
S.newSave('多層刪除'); c = S.char();
const gg = T.create({ 名稱: '頂', 難度: '鑽石', 類型: '一次性' });
const pp = T.create({ 名稱: '中', 難度: '鑽石', 類型: '一次性', 母任務id: gg.id });
T.create({ 名稱: '底', 難度: '白銀', 類型: '一次性', 母任務id: pp.id });
const probe = T.remove(gg.id);
assert(!probe.ok && probe.descendantCount === 2, '刪頂層前偵測到 2 個後代(中+底)');
const rMulti = T.remove(gg.id, { cascade: true });
assert(rMulti.ok && rMulti.removed === 3 && c.tasks.length === 0, '多層 cascade → 中/底一併刪,不留孤兒');

// ---- 封存母子相依 + 封存不被「復活」----
S.newSave('封存母'); c = S.char();
const am = T.create({ 名稱: '封存母', 難度: '鑽石', 類型: '一次性' });
const ac = T.create({ 名稱: '其子', 難度: '白銀', 母任務id: am.id });
const ar = T.archive(am.id);
assert(!ar.ok && ar.hasChildren, '有子任務的母任務不可單獨封存(需一併)');
T.archive(am.id, { cascade: true });
assert(am.狀態 === '封存' && ac.狀態 === '封存', 'cascade 封存 → 母子一併封存');
assert(T.complete(ac.id) === null, '封存的子任務不可完成');
assert(am.狀態 === '封存', '封存母任務維持封存(settle 守衛)');

// ---- 母子級別/類型規則(relationViolation)----
S.newSave('級別規則'); c = S.char();
const par = T.create({ 名稱: '父任務', 難度: '黃金', 類型: '一次性' });
assert(T.relationViolation({ 難度: '鑽石', 類型: '一次性', 母任務id: par.id }, null), '子任務級別(鑽石)高於母任務(黃金)→ 擋');
assert(!T.relationViolation({ 難度: '白銀', 類型: '一次性', 母任務id: par.id }, null), '子任務級別(白銀)≤ 母任務 → 通過');
const dailyP = T.create({ 名稱: '每日父', 難度: '鑽石', 類型: '每日' });
assert(T.relationViolation({ 難度: '白銀', 類型: '一次性', 母任務id: dailyP.id }, null), '每日任務不可作為母任務 → 擋');
T.create({ 名稱: '高階子', 難度: '史詩', 母任務id: par.id });
assert(T.relationViolation({ 難度: '黃金', 類型: '一次性', 母任務id: null }, par.id), '母任務級別(黃金)低於子任務(史詩)→ 擋');
assert(T.relationViolation({ 難度: '鑽石', 類型: '每日', 母任務id: null }, par.id), '有子任務者不可設為每日 → 擋');

// ---- 匯入:級別/每日母任務/循環 阻擋 ----
S.newSave('匯入規則');
const pvHi = I.preview('[史詩][里程碑] 母M #x\n[神話] 過強子 >母M #x');
assert(pvHi.rows.find((r) => r.raw.includes('過強子')).ok === false, '匯入:子任務級別高於母任務 → 標錯');
const pvDaily = I.preview('[黃金][每日] 每日母 #x\n[白銀] 其子 >每日母 #x');
assert(pvDaily.rows.find((r) => r.raw.includes('其子')).ok === false, '匯入:每日任務作母任務 → 標錯');
const pvCyc = I.preview('[鑽石] A >B\n[鑽石] B >A');
assert(pvCyc.rows.every((r) => !r.ok), '匯入:A↔B 循環 → 兩列皆標錯');

console.log('\n任務匯入/刪除/相依/封存/描述/重複/母任務完成/多層/規則冒煙完成。');
