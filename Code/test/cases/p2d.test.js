const { S, K, P, T, assert } = require('../harness');
const F=QF.systems.forge;
S.newSave('工匠'); let c=S.char();
assert((c.inventory.blueprints||[]).includes('bp_steel_sword'),'新角色已知精鋼闊劍圖紙');
// 材料不足 → 製作失敗
assert(!F.craft('bp_steel_sword').ok,'材料不足時製作被拒');
// 給材料+金幣 → 製作成功
c.inventory.materials={mat_iron:8,mat_leather:2}; c.gold=1000;
const cr=F.craft('bp_steel_sword');
assert(cr.ok && cr.ref==='wp_steel_sword','材料足夠 → 製作精鋼闊劍');
assert(c.inventory.weapons.some(w=>w.ref==='wp_steel_sword'),'製作品進入背包');
assert(c.inventory.materials.mat_iron===0 && c.gold===700,'製作扣除材料與金幣');
assert(S.save.codex.weapons.includes('wp_steel_sword'),'製作品進圖鑑');
// 拆解:剛做的武器 → 材料
const w=c.inventory.weapons.find(x=>x.ref==='wp_steel_sword');
const dm=F.dismantle(w.iid);
assert(dm.ok && c.inventory.materials.mat_iron===4,'拆解稀有武器 → 得 4 鐵料');
// 裝備中不可拆
assert(!F.dismantle(c.equippedWeapon).ok,'裝備中武器不可拆解');
// Boss 勝利給圖紙 + 材料
c.level=99; c.ap=80; c.continents.c1={explore:90,bossDefeated:false,instructorTrialProgress:{},challenge:{active:false}};
QF.systems.combat.start({kind:'continent',id:'boss_c1'});
let res=null; for(let i=0;i<20;i++){const r=QF.systems.combat.useSkill('sk_heavy'); if(r.result==='win'){res=QF.systems.combat.settleVictory();break;} if(!r.ok)break;}
assert(res && res.result==='win','擊破 c1 Boss');
assert(c.inventory.blueprints.includes('bp_dawn_blade'),'Boss 掉落史詩圖紙');
assert((c.inventory.materials.mat_essence||0)>=1,'Boss 掉落精魂材料');
// UI:製作分頁
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('inventory');
const tabs=qsa(byId['page-container'],'.tab'); tabs[3].click();
assert(qsa(byId['page-container'],'.inv-card').length>=1,'製作分頁列出圖紙配方');
console.log('\nP2d(製作/拆解)冒煙完成。');
