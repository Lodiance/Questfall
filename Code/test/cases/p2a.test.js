const { S, K, P, T, F, G, assert } = require('../harness');

S.newSave('測試');
let c=S.char();
assert(c.inventory.weapons.length===1 && c.equippedWeapon===c.inventory.weapons[0].iid,'新角色有起始武器並已裝備');
assert(F.weaponATK(c.inventory.weapons[0])===10,'起始鐵劍 ATK=10');

// 探險值轉券
c.explorePoints=250; G.convertExplorePoints();
assert(c.tickets.c1===2 && c.explorePoints===50,'探險值 250 → 2 券,溢出 50 保留');

// 抽卡(給足券)
c.tickets.c1=30; let got=0,dup=0;
for(let i=0;i<30;i++){const r=G.draw('c1');if(r.ok){got++;if(r.dup)dup++;}}
assert(got===30 && c.tickets.c1===0,'抽 30 次扣光券');
assert(c.inventory.weapons.length>1 || dup>0,'抽卡有取得武器(重複亦保留於背包,見 dup_keep.test)');
assert(S.save.codex.weapons.length>=1,'圖鑑有記錄');

// 保底:連抽必出稀有↑(rare 計數不會超過門檻)
assert(c.pity.c1.rare<=10,'稀有保底計數在門檻內');

// 強化
c.stones=200;c.gold=2000;c.rareStones=10;
const w=c.inventory.weapons[0];
const r=F.enhance(w.iid);
assert(r.ok && w.level===1 && F.weaponATK(w)===11,'強化 +1 成功,ATK 10→11');

// 突破新制:需對應「類型突破石」(劍石) + 基礎材料,不再需要同款重複武器(§9.5)
c.inventory.materials={};
assert(!F.breakthrough(w.iid).ok,'無突破石時突破被拒');
c.inventory.materials['bt_sword_coarse']=1; c.inventory.materials['mat_iron']=20;
// §9.6.2「強化撞牆 → 突破 → 再強化」:備料齊全,但尚未強化至當前上限,突破仍應被拒
assert(!F.breakthrough(w.iid).ok,'未強化至上限時突破被拒');
while(w.level<F.enhanceCap(w)) assert(F.enhance(w.iid).ok,'強化至上限 +'+(w.level+1));
assert(F.breakthrough(w.iid).ok && w.breakthrough===1,'強化滿上限、備齊劍石+鐵料時突破成功');
assert((c.inventory.materials['bt_sword_coarse']||0)===0,'突破消耗 1 顆粗製劍石');
// 通用石 → 類型石 合成
c.inventory.materials['bt_uni_coarse']=2;
assert(F.convertStone('sword','coarse').ok && c.inventory.materials['bt_sword_coarse']===1,'通用石合成劍石成功');

// UI:boot + 背包頁
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('inventory');
assert(qsa(byId['page-container'],'.inv-group').length>=1,'武器以摺疊群組渲染');


// 換裝:塞一把新武器,點其卡片的裝備鈕
c.inventory.weapons=[c.inventory.weapons.find(x=>x.iid===c.equippedWeapon),{iid:'w_test',ref:'wp_steel_sword',level:0,breakthrough:0}];
QF.ui.router.goto('inventory');
qsa(byId['page-container'],'.inv-head')[0].click();
const eqBtns=qsa(byId['page-container'],'.act-equip');
assert(eqBtns.length>=1,'展開武器後有裝備鈕');
eqBtns[0].click();
assert(c.equippedWeapon==='w_test','展開 → 點裝備 → 換裝成功');

// UI:抽卡頁 + 單抽
c.tickets.c1=5;
QF.ui.router.goto('gacha');
assert(qsa(byId['page-container'],'.pool-card').length===1,'抽卡頁渲染');
const drawBtns=qsa(byId['page-container'],'.btn');
drawBtns[0].click();
assert(c.tickets.c1===4 && qsa(byId['page-container'],'.gres').length>=1,'單抽 → 扣券並顯示結果');

console.log('\nP2a 冒煙完成。');
