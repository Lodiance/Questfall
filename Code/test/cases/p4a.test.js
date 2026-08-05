const { S, K, P, T, assert } = require('../harness');
/* K,P from head */
S.newSave('登塔者'); let c=S.char();
// 塔 Boss 階級與 HP
const f1=K.towerBossInfo(1), f5=K.towerBossInfo(5), f10=K.towerBossInfo(10), f100=K.towerBossInfo(100);
assert(f1.tier==='normal' && f5.tier==='mid' && f10.tier==='big' && f100.tier==='final','層 1/5/10/100 = 層主/中/大/最終王');
const HPADJ = (tier) => QF.data.CONFIG.combat.hpAdjust(QF.data.CONFIG.towerBossDef[tier]);
assert(f10.hp===Math.round(QF.data.CONFIG.tower.bossHp(10)*1.6*HPADJ('big')),'大 Boss HP ×1.6 × DEF 補償係數');
assert(f5.hp===Math.round(QF.data.CONFIG.tower.bossHp(5)*1.3*HPADJ('mid')),'中 Boss HP ×1.3 × DEF 補償係數');
assert(f10.def>f5.def && f5.def>f1.def,'§6.8 DEF 依階級遞增');
assert(f1.tickets===1 && f5.tickets===2 && f10.tickets===3 && f100.tickets===10,'塔券獎勵分階');
// 未解鎖不可駐紮/挑戰
assert(!P.setContinent('tower').ok,'塔未解鎖不可駐紮');
assert(!K.start({kind:'tower',floor:1}).ok,'塔未解鎖不可開戰');
// 解鎖(全破 6 陸)
['c1','c2','c3','c4','c5','c6'].forEach(id=>{ P.ensureContinent(id); c.continents[id].bossDefeated=true; });
P.onBossDefeated({kind:'continent',id:'boss_c1'});
assert(c.tower.unlocked && c.tower.floor===1,'6 全破 → 塔解鎖、floor=1');
assert(P.setContinent('tower').ok && c.currentContinent==='tower','駐紮攻略塔');
// 塔探索度累積(駐紮塔)
T.complete(T.create({名稱:'塔任務',難度:'鑽石'}).id);
assert(c.tower.floorExplore===16,'塔任務累積本層探索度(鑽石=16)');
// 擊破第 1 層 → 推進
c.level=2000; c.ap=400; c.tower.floorExplore=60;
assert(K.start({kind:'tower',floor:1}).ok,'開戰第 1 層');
let res=null; for(let i=0;i<80;i++){const r=K.useSkill('sk_heavy'); if(r.result==='win'){res=K.settleVictory();break;} if(!r.ok)break;}
assert(res&&res.result==='win','擊破第 1 層層主');
assert(c.tower.floor===2 && c.tower.floorExplore===0,'推進到第 2 層、探索度歸零');
assert((c.tickets.tower||0)>=1,'獲得塔券');
// 失敗損耗依階級(中 Boss 18%)
c.ap=200; c.tower.floor=5; c.tower.floorExplore=60;
K.start({kind:'tower',floor:5});
K.useSkill('sk_swift');
const spent=K.battle.apSpent;
const dr=K.settleDefeat();
assert(dr.loss===Math.floor(spent*0.18),'中 Boss 失敗損耗 18%');
// UI
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('tower');
assert(qsa(byId['page-container'],'.boss-card').length>=1,'攻略塔頁層主卡渲染');
console.log('\nP4a(攻略塔)冒煙完成。');
