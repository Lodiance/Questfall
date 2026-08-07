const { S, K, P, T, assert } = require('../harness');
const G=QF.systems.gacha, F=QF.systems.forge;
S.newSave('探險家'); let c=S.char();
// 六池結構
['c1','c2','c3','c4','c5','c6'].forEach(id=>{ const pool=QF.data.GACHA_POOLS[id]; const w=pool.filter(x=>x.類型==='武器'&&x.稀有度!=='禁忌').length; const pet=pool.filter(x=>x.類型==='寵物').length; assert(w===9 && pet===3, id+' 池:9 武器 + 3 寵物(§10.1 v1.4.0:稀有/史詩/傳說各一)'); });
// 每池涵蓋 8 種子類型
['c2','c3','c4','c5','c6'].forEach(id=>{ const types=new Set(QF.data.GACHA_POOLS[id].filter(x=>x.類型==='武器'&&x.稀有度!=='禁忌').map(x=>x.子類型)); assert(types.size===8, id+' 涵蓋 8 種武器子類型'); });
// 解鎖:c2 需 Lv.10
assert(!P.isUnlocked('c2'),'Lv.1 時 c2 未解鎖');
assert(!P.setContinent('c2').ok,'未解鎖不可駐紮');
c.level=20;
assert(P.isUnlocked('c2')&&P.isUnlocked('c3'),'Lv.20 解鎖 c2/c3');
assert(P.setContinent('c3').ok && c.currentContinent==='c3','切換駐紮 c3');
// c3 池抽卡(用 c3 券/保底)
c.tickets.c3=10; let ok3=0; for(let i=0;i<10;i++){const r=G.draw('c3'); if(r.ok){ok3++; assert(!r.item||['c3'].includes(r.item.所屬大陸)||r.item.所屬大陸==='c3','抽到 c3 池條目');}}
assert(ok3===10 && c.pity.c3,'c3 獨立保底計數');
// c3 武器 ATK 套難度係數 2.2:精鋼類 base10 → round(10*2.2)=22
const w3=c.inventory.weapons.find(x=>{const it=F.itemRef(x.ref); return it&&it.所屬大陸==='c3'&&it.基礎ATK===10;});
if(w3) assert(F.weaponATK(w3)===22,'c3 普通武器 ATK=22(base10×2.2)');
// c3 Boss 可挑戰 + 獎勵含圖紙/材料
c.level=300; c.ap=80; c.continents.c3.explore=90; c.continents.c3.bossDefeated=false;
assert(K.start({kind:'continent',id:'boss_c3'}).ok,'開戰 c3 Boss');
let res=null; for(let i=0;i<60;i++){const r=K.useSkill('sk_heavy'); if(r.result==='win'){res=K.settleVictory();break;} if(!r.ok)break;}
assert(res&&res.result==='win','擊破 c3 玄冰魔像');
assert(c.inventory.blueprints.includes('bp_c3_epic'),'c3 Boss 掉落圖紙');
assert(c.continents.c3.bossDefeated,'c3 已征服');
// 全破 → 塔解鎖
['c1','c2','c4','c5','c6'].forEach(id=>{ P.ensureContinent(id); c.continents[id].bossDefeated=true; });
P.onBossDefeated({kind:'continent',id:'boss_c1'});
assert(c.tower.unlocked===true,'6 大陸全破 → 攻略塔解鎖');
// UI:world map 顯示解鎖狀態
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('worldmap');
assert(qsa(byId['page-container'],'.wm-card').length>=6,'世界地圖渲染 6 大陸');
console.log('\nP3a 冒煙完成。');
