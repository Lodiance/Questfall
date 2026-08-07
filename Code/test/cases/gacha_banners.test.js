const { S, G, assert } = require('../harness');
/* §9 抽卡分池:裝備/防具/寵物/素材(券共用、各池獨立保底)*/

S.newSave('分池'); let c = S.char();
const bans = G.bannerCategories('c1').map((b) => b.key);
assert(['weapon', 'armor', 'pet', 'material'].every((k) => bans.includes(k)), 'c1 提供四種分池');

// 素材池:必得突破資源
c.tickets.c1 = 5; let matHits = 0;
for (let i = 0; i < 5; i++) { const r = G.draw('c1', 'material'); if (r.ok && r.kind === 'material') matHits++; }
assert(matHits === 5, '素材池每抽必得突破資源');
assert(Object.keys(c.inventory.materials || {}).some((k) => k.startsWith('bt_uni_')), '素材池累積通用突破石');

// 防具池:靠稀有保底抽到防具部件並記圖鑑
c.tickets.c1 = 30; let gotArmor = false;
for (let i = 0; i < 30; i++) { const r = G.draw('c1', 'armor'); if (r.ok && r.item && r.item.類型 === '防具') gotArmor = true; }
assert(gotArmor, '防具池可抽到防具部件');
assert((S.save.codex.armor || []).length >= 1, '抽到防具記入圖鑑 codex.armor');

// 寵物池:§10.1 v1.4.0 起稀有/史詩皆有實際命中率,不必再靠保底,200 抽內幾乎必中
c.tickets.c1 = 200; let gotPet = false;
for (let i = 0; i < 200 && !gotPet; i++) { const r = G.draw('c1', 'pet'); if (r.ok && r.item && r.item.類型 === '寵物') gotPet = true; }
assert(gotPet, '寵物池最終抽到寵物(稀有/史詩/傳說皆算)');

// 獨立保底:weapon 與 armor 各自計數
S.newSave('保底'); c = S.char();
c.tickets.c1 = 1; G.draw('c1', 'weapon');
c.tickets.c1 = 1; G.draw('c1', 'armor');
assert(c.pity['c1'] && c.pity['c1:armor'], 'weapon 與 armor 各自獨立保底計數');
assert(c.pity['c1'].rare !== undefined && c.pity['c1:armor'].rare !== undefined, '兩池保底結構獨立');

console.log('\n分池抽卡冒煙完成。');
