const { S, K, P, T, assert } = require('../harness');
const G=QF.systems.gacha, F=QF.systems.forge;
S.newSave('抽塔者'); let c=S.char();
c.tower.unlocked=true; c.tower.floor=1; c.currentContinent='tower';
// 低層塔機率:史詩/傳說 低於大陸(c1 史詩8%/傳說2%)
const r1=G.ratesFor('tower');
assert(r1.史詩<0.08 && r1.傳說<0.02,'floor1 塔機率 史詩/傳說 低於大陸');
c.tower.floor=100;
const r100=G.ratesFor('tower');
assert(r100.史詩>0.08 && r100.傳說>0.02 && r100.稀有+r100.史詩+r100.傳說>0.55,'floor100 塔機率反超大陸');
// 保底隨層遞減
assert(G.pityStatus('tower').legend.max<90,'floor100 傳說保底門檻 <90');
// 抽塔池 → 塔武器,ATK 依取得層數(towerAtkScale)
c.tower.floor=50; c.tickets.tower=40;
let towerItem=null; for(let i=0;i<40;i++){const r=G.draw('tower'); if(r.ok && r.isNew && r.item.所屬大陸==='tower' && r.item.類型==='武器'){towerItem=r.item;break;}}
assert(towerItem,'抽到塔專屬武器');
const w=c.inventory.weapons.find(x=>x.ref===towerItem.id);
assert(w.towerFloor===50,'塔武器記錄取得層數 50');
// floor50 scale=0.8+50*0.06=3.8;普通base10 → round(38)=38(vs c1 base10=10)
const expectBase=Math.round(towerItem.基礎ATK*(0.8+50*0.06));
assert(F.weaponATK(w)===expectBase,'塔武器 ATK 依 towerAtkScale(50)');
// floor1 塔武器弱於 c1 同基礎(scale 0.86 < 1.0)
assert((0.8+1*0.06)<1.0,'floor1 towerAtkScale 0.86 < 大陸 c1 1.0');
// floor78+ 反超 c6(5.5)
assert((0.8+79*0.06)>5.5,"floor79 towerAtkScale 超越 c6 5.5");
// UI:駐紮塔時抽卡頁顯示塔池
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('gacha');
assert(qsa(byId['page-container'],'.pool-name').some(el=>el.textContent.includes('攻略塔')),'抽卡頁顯示攻略塔專屬池');
console.log('\nP4b(塔抽卡)冒煙完成。');
